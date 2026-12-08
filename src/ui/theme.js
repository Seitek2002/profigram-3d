/*
 * Светлая и тёмная темы — общие для презентации и страницы сценариев.
 * Выбор хранится в localStorage; пока человек ничего не выбрал, тема следует настройке системы.
 * Начальную тему ставит маленький скрипт в <head>, ещё до первой отрисовки, — здесь только смена.
 *
 * Новая тема раскрывается кругом от нажатой кнопки (View Transitions API): старая картинка
 * замирает, а новая — живая, поэтому 3D-макет под кругом продолжает двигаться уже в новом свете.
 * Без поддержки API и при «уменьшить движение» тема меняется сразу.
 */

export const THEME_KEY = 'profigram-theme';
/* Цвет строки браузера на телефоне — фон страницы в каждой теме. */
const BAR = { light: '#e9e8e4', dark: '#121715' };
/* ?debug&slow=10 замедляет раскрытие, чтобы рассмотреть его по кадрам. */
const SLOW = /[?&]debug/.test(location.search) ? Number(new URLSearchParams(location.search).get('slow')) || 1 : 1;
const REVEAL_MS = 700 * SLOW;
const REVEAL_EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';

const valid = (t) => t === 'dark' || t === 'light';

function readStored() {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return valid(t) ? t : null;
  } catch {
    return null;
  }
}

function store(t) {
  try {
    localStorage.setItem(THEME_KEY, t);
  } catch {
    /* Хранилище недоступно (приватный режим, file://) — тема живёт до перезагрузки. */
  }
}

/*
 * followStorage — повторять смену темы из соседних вкладок. Страница сценариев внутри
 * презентации его выключает: тему ей передаёт сама презентация, в удобный момент.
 */
export function createTheme({ followStorage = true } = {}) {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new Set();
  const get = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');
  /* Раскрытие, которое сейчас идёт, и тема, к которой всё придёт (её применяет и само раскрытие). */
  let running = null;
  let wanted = get();

  function sync() {
    const dark = get() === 'dark';
    for (const button of document.querySelectorAll('[data-theme-toggle]')) button.setAttribute('aria-pressed', String(dark));
    const bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.setAttribute('content', BAR[get()]);
  }

  /* Меняем тему одним махом: на это мгновение переходы цветов выключены, иначе внутри
     раскрывающегося круга кнопки и панели ещё доли секунды перетекали бы из старых цветов. */
  function apply(theme, source) {
    if (theme === get()) return;
    root.classList.add('is-theming');
    try {
      root.dataset.theme = theme;
      sync();
      for (const fn of listeners) {
        try {
          fn(theme, source);
        } catch (err) {
          console.warn('Смена темы:', err);
        }
      }
      void document.body.offsetHeight;
    } finally {
      root.classList.remove('is-theming');
    }
  }

  /*
   * theme — 'light' | 'dark'.
   * from — точка, из которой раскрывается круг ({ x, y } в координатах окна); без неё — сразу.
   * remember — сохранить выбор (false для смены по системе или по сигналу другой страницы).
   */
  function set(theme, { from = null, remember = true, source = 'user' } = {}) {
    if (!valid(theme)) return;
    if (remember) store(theme);
    if (running) {
      /* Круг уже раскрывается к этой теме (например, соседняя страница повторила смену) — не мешаем. */
      if (theme === wanted) return;
      /* Нажали ещё раз, пока круг раскрывается: дорисовываем сразу и переключаем без анимации. */
      wanted = theme;
      running.skipTransition();
      apply(theme, source);
      return;
    }
    wanted = theme;
    if (theme === get()) {
      sync();
      return;
    }
    const animate =
      from && !reduce.matches && typeof document.startViewTransition === 'function' && document.visibilityState === 'visible';
    if (!animate) {
      apply(theme, source);
      return;
    }
    const { x, y } = from;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    let transition;
    try {
      transition = document.startViewTransition(() => apply(wanted, source));
    } catch {
      apply(theme, source);
      return;
    }
    running = transition;
    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: REVEAL_MS, easing: REVEAL_EASE, pseudoElement: '::view-transition-new(root)' },
        );
      })
      .catch(() => {});
    transition.finished
      .catch(() => {})
      .then(() => {
        if (running === transition) running = null;
      });
  }

  function toggle(button) {
    const r = button.getBoundingClientRect();
    set(wanted === 'dark' ? 'light' : 'dark', { from: { x: r.left + r.width / 2, y: r.top + r.height / 2 } });
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest && event.target.closest('[data-theme-toggle]');
    if (button) toggle(button);
  });

  /* Пока выбора нет, следуем за системой. */
  system.addEventListener('change', () => {
    if (!readStored()) set(system.matches ? 'dark' : 'light', { remember: false, source: 'system' });
  });

  /* Тему сменили в другой вкладке или на соседней странице того же сайта. */
  if (followStorage) {
    addEventListener('storage', (event) => {
      if (event.key === THEME_KEY && valid(event.newValue)) set(event.newValue, { remember: false, source: 'storage' });
    });
  }

  sync();

  return {
    get,
    set,
    toggle,
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
