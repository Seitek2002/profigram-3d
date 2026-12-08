/*
 * Страница всех сценариев («Интерактивная смена») открывается внутри макета: камера подлетает
 * к монитору регистратуры, страница ложится на его экран в перспективе и раскрывается на всё окно.
 * Презентация при этом не перезагружается — назад камера просто возвращается на прежний ракурс.
 * Страница загружается заранее, пока виден экран загрузки, поэтому переход не ждёт сети.
 */

/* v — версия страницы: после её правок адрес меняется и браузер не берёт старую копию из кэша. */
const SRC = './shift.html?embed=1&v=5';
const TITLE = 'Интерактивная смена в Profigram CRM';
const OPEN_MS = 2200;
const CLOSE_MS = 1800;

const smooth = (t) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

/*
 * CSS-матрица, которая кладёт прямоугольник w×h на четырёхугольник p
 * (углы по часовой стрелке от левого верхнего) — проективное отображение квадрата.
 */
function quadMatrix(w, h, p) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  let g = 0;
  let k = 0;
  if (Math.abs(sx) > 1e-9 || Math.abs(sy) > 1e-9) {
    const dx1 = x1 - x2;
    const dx2 = x3 - x2;
    const dy1 = y1 - y2;
    const dy2 = y3 - y2;
    const det = dx1 * dy2 - dx2 * dy1;
    if (Math.abs(det) < 1e-12) return null;
    g = (sx * dy2 - dx2 * sy) / det;
    k = (dx1 * sy - sx * dy1) / det;
  }
  const a = x1 - x0 + g * x1;
  const b = x3 - x0 + k * x3;
  const d = y1 - y0 + g * y1;
  const e = y3 - y0 + k * y3;
  return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${k / h},0,0,1,0,${x0},${y0},0,1)`;
}

export function createPortal({ root, getStage, slow = 1, theme = null }) {
  const box = document.createElement('div');
  box.className = 'portal';
  const frame = document.createElement('iframe');
  frame.className = 'portal-frame';
  frame.title = 'Интерактивная смена: все сценарии Profigram';
  frame.tabIndex = -1;
  box.append(frame);
  document.body.append(box);

  /* closed → opening → open → closing → closed */
  let state = 'closed';
  let loaded = false;
  let resolveLoaded;
  const whenLoaded = new Promise((resolve) => (resolveLoaded = resolve));
  let pendingRoute = null;
  let returnFocus = null;
  let backTimer = 0;
  let inerted = null;
  let pageTitle = document.title;

  const post = (message) => {
    if (frame.contentWindow) frame.contentWindow.postMessage({ from: 'profigram', ...message }, '*');
  };

  addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow) return;
    const data = event.data;
    if (!data || data.from !== 'profigram-shift') return;
    if (data.type === 'ready') {
      loaded = true;
      resolveLoaded();
      /* Тему могли сменить, пока страница загружалась. */
      if (theme) post({ type: 'theme', theme: theme.get() });
      if (pendingRoute !== null) post({ type: 'route', hash: pendingRoute });
      pendingRoute = null;
    } else if (data.type === 'close') {
      close();
    } else if (data.type === 'theme' && theme) {
      /* Тему переключили на самой странице сценариев: презентация под ней меняется сразу. */
      theme.set(data.theme, { remember: false, source: 'frame' });
    }
  });

  /* Тему сменили в презентации — страница сценариев меняется вместе с ней. Пока она скрыта,
     сообщаем чуть позже: её стили пересчитываются в том же потоке и не должны отнимать кадры
     у раскрывающегося круга. Если страницу открывают раньше — сообщаем сразу (open). */
  let themeTimer = 0;
  function sendTheme() {
    clearTimeout(themeTimer);
    themeTimer = 0;
    if (theme && loaded) post({ type: 'theme', theme: theme.get() });
  }
  if (theme) {
    theme.onChange((t, source) => {
      if (source === 'frame' || !loaded) return;
      clearTimeout(themeTimer);
      if (state === 'closed') themeTimer = setTimeout(sendTheme, 900);
      else sendTheme();
    });
  }

  /* Если страница загрузилась, но не ответила (старый кэш без скрипта встраивания), всё равно показываем её. */
  frame.addEventListener('load', () => {
    if (!frame.getAttribute('src')) return;
    setTimeout(() => {
      if (loaded) return;
      loaded = true;
      resolveLoaded();
    }, 1500);
  });

  function load() {
    if (!frame.getAttribute('src')) frame.src = theme ? `${SRC}&theme=${theme.get()}` : SRC;
    return whenLoaded;
  }

  function route(hash) {
    if (loaded) post({ type: 'route', hash });
    else pendingRoute = hash;
  }

  /* Пока камера летит, презентация под ней не должна прокручиваться. */
  const flying = () => state === 'opening' || state === 'closing';
  const SCROLL_KEYS = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown']);
  const blockScroll = (event) => {
    if (flying()) event.preventDefault();
  };
  const blockKeys = (event) => {
    if (flying() && SCROLL_KEYS.has(event.key)) event.preventDefault();
  };
  function holdScroll(on) {
    const method = on ? 'addEventListener' : 'removeEventListener';
    window[method]('wheel', blockScroll, { passive: false });
    window[method]('touchmove', blockScroll, { passive: false });
    window[method]('keydown', blockKeys);
  }

  /* Пока открыта страница сценариев, всё остальное недоступно ни мыши, ни клавиатуре, ни скринридеру. */
  function setInert(on) {
    if (on && !inerted) {
      inerted = [...document.body.children].filter((el) => el !== box && !el.inert && el.tagName !== 'SCRIPT');
      for (const el of inerted) el.inert = true;
    } else if (!on && inerted) {
      for (const el of inerted) el.inert = false;
      inerted = null;
    }
  }

  function resetBox() {
    box.style.transform = '';
    box.style.opacity = '';
    box.style.visibility = '';
  }

  function open({ hash = '', push = true, instant = false } = {}) {
    load();
    if (themeTimer) sendTheme();
    route(hash);
    if (state === 'open' || state === 'opening') return;
    if (state === 'closed') {
      returnFocus = document.activeElement;
      pageTitle = document.title;
    }
    clearTimeout(backTimer);
    if (push) {
      try {
        history.pushState({ portal: true }, '', `${location.pathname}${location.search}#scenarios`);
      } catch {
        /* file:// в некоторых браузерах не даёт менять адрес. */
      }
    }
    state = 'opening';
    document.title = TITLE;
    root.classList.add('is-portal');
    setInert(true);
    holdScroll(true);
    const stage = getStage();
    if (stage && stage.motion && !instant) {
      box.classList.add('is-flying');
      if (!stage.running) stage.start();
      stage.setPortal(1, { duration: OPEN_MS * slow, onDone: () => whenLoaded.then(finishOpen) });
    } else {
      if (stage) stage.setPortal(1, { instant: true });
      whenLoaded.then(finishOpen);
    }
  }

  function finishOpen() {
    if (state !== 'opening') return;
    state = 'open';
    holdScroll(false);
    box.classList.remove('is-flying');
    resetBox();
    box.classList.add('is-open');
    root.classList.add('is-portal-open');
    frame.removeAttribute('tabindex');
    /* Под страницей макет не виден — не тратим на него ни кадра. */
    const stage = getStage();
    if (stage) stage.stop();
    frame.focus();
  }

  /* Назад по истории до записи, с которой открыли страницу (внутри неё могли появиться свои записи). */
  function leaveHistory() {
    const own = history.state && history.state.portal;
    if (!own) {
      try {
        history.replaceState(null, '', `${location.pathname}${location.search}`);
      } catch {
        /* file:// */
      }
      return;
    }
    let tries = 0;
    const step = () => {
      if (!(history.state && history.state.portal) || tries++ > 8) return;
      history.back();
      backTimer = setTimeout(step, 320);
    };
    step();
  }

  function close({ fromHistory = false } = {}) {
    if (state === 'closed' || state === 'closing') return;
    if (!fromHistory) leaveHistory();
    const wasOpen = state === 'open';
    state = 'closing';
    root.classList.remove('is-portal-open');
    if (document.activeElement === frame) frame.blur();
    frame.tabIndex = -1;
    if (wasOpen) {
      /* Без этого на один кадр страница пропала бы до первого пересчёта перспективы. */
      box.style.transform = 'none';
      box.style.opacity = '1';
      box.style.visibility = 'visible';
    }
    box.classList.remove('is-open');
    holdScroll(true);
    const stage = getStage();
    if (stage && stage.motion) {
      box.classList.add('is-flying');
      stage.start();
      stage.setPortal(0, { duration: CLOSE_MS * slow, onDone: finishClose });
    } else {
      if (stage) {
        stage.start();
        stage.setPortal(0, { instant: true });
      }
      finishClose();
    }
  }

  function finishClose() {
    if (state !== 'closing') return;
    state = 'closed';
    holdScroll(false);
    box.classList.remove('is-flying');
    resetBox();
    root.classList.remove('is-portal');
    setInert(false);
    document.title = pageTitle;
    if (returnFocus && returnFocus.isConnected && returnFocus !== document.body) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }

  /* Каждый кадр перехода: страница повторяет экран монитора и проявляется по мере приближения. */
  function sync(stage) {
    if (!flying()) return;
    const q = stage.portalQuad();
    const matrix = q && quadMatrix(q.w, q.h, q.pts);
    const opacity = matrix && loaded ? smooth((q.s - 0.17) / 0.2) : 0;
    if (opacity > 0) {
      box.style.transform = matrix;
      box.style.opacity = opacity.toFixed(3);
      box.style.visibility = 'visible';
    } else {
      box.style.visibility = 'hidden';
    }
    /* На обратном пути интерфейс презентации возвращается, пока камера ещё летит. */
    if (state === 'closing' && stage.portalU < 0.5) root.classList.remove('is-portal');
  }

  return {
    load,
    open,
    close,
    sync,
    get state() {
      return state;
    },
    active: () => state !== 'closed',
  };
}
