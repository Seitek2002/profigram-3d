/* Profigram — презентация на 3D-макете клиники.
   Скролл ведёт камеру от кабинета к кабинету, панели с текстом и учебными экранами лежат поверх макета. */

import { Stage } from './scene/stage.js';
import { CHAPTERS, ROOM_CHAPTER, makeShots } from './chapters.js';
import { createTags } from './ui/tags.js';
import { initDemo } from './ui/demo.js';
import { createPortal } from './ui/portal.js';
import { createTheme } from './ui/theme.js';

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

const main = $('main');
const sections = CHAPTERS.map((c) => document.getElementById(c.id));
const n = sections.length;
const canvas = $('#scene');
const menu = $('#menu');
const menuOpen = $('.menu-open');
const progressBar = $('.progress i');
const dockLinks = $$('.dock-steps a');
const segmentLinks = $$('.segments a');
const menuLinks = $$('#menu nav a[href^="#"]');
const prevBtn = $('.dock-prev');
const nextBtn = $('.dock-next');
const motionBtn = $('.motion-toggle');

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

const modeOf = () => (innerWidth >= 1200 ? 'wide' : innerWidth >= 880 ? 'split' : 'phone');
let mode = modeOf();

/* ——— Геометрия страницы ——— */

const m = { W: innerWidth, H: innerHeight, topH: 78, dockH: 78, tops: [], wins: [], ranges: [], rects: {}, maxScroll: 1 };

function docRect(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height, right: r.right };
}

function measure() {
  mode = modeOf();
  root.dataset.layout = mode;
  m.W = innerWidth;
  m.H = innerHeight;
  const css = getComputedStyle(root);
  m.topH = parseFloat(css.getPropertyValue('--top-h')) || 78;
  m.dockH = parseFloat(css.getPropertyValue('--dock-h')) || 78;
  const side = mode === 'phone' ? 12 : clamp(m.W * 0.022, 16, 40);
  m.tops = sections.map((s) => docRect(s).y);
  m.maxScroll = Math.max(1, root.scrollHeight - m.H);

  /* Свободная часть экрана, в которую камера вписывает кабинет. */
  const y = m.topH + 6;
  const h = m.H - m.topH - m.dockH - 12;
  const hero = $('.hero-copy').getBoundingClientRect();
  const story = $('#reception .story').getBoundingClientRect();
  const finalCopy = $('.final-copy').getBoundingClientRect();
  if (mode === 'wide') {
    const demo = $('#reception .demo').getBoundingClientRect();
    const contact = $('.contact').getBoundingClientRect();
    m.rects.hero = { x: hero.right + 24, y, w: m.W - side - hero.right - 24, h };
    m.rects.chapter = { x: story.right + 10, y, w: demo.left - story.right - 20, h };
    m.rects.finale = { x: finalCopy.right + 10, y, w: contact.left - finalCopy.right - 20, h };
  } else if (mode === 'split') {
    m.rects.hero = { x: hero.right + 20, y, w: m.W - side - hero.right - 20, h };
    m.rects.chapter = { x: story.right + 16, y, w: m.W - side - story.right - 16, h };
    m.rects.finale = m.rects.chapter;
  }

  /* Телефон: макет живёт в «окнах» над каждой главой и прокручивается вместе с ними. */
  if (mode === 'phone') {
    const heroTop = m.tops[0] + m.topH;
    const heroCopyTop = hero.top + scrollY;
    m.wins = sections.map((s, i) => {
      if (i === 0) return { x: 0, y: heroTop, w: m.W, h: Math.max(160, heroCopyTop - 14 - heroTop) };
      const r = docRect($('.window', s));
      const shift = Math.min(r.h * 0.3, m.topH * 0.6);
      return { x: r.x, y: r.y + shift, w: r.w, h: r.h - shift };
    });
    m.clips = sections.map((s, i) => (i === 0 ? null : docRect($('.window', s))));
  }

  /* Участки прокрутки, на которых камера переходит к следующей главе. */
  m.ranges = [null];
  for (let i = 1; i < n; i++) {
    const A = m.tops[i];
    let a;
    let b;
    if (mode === 'phone') {
      if (i === 1) {
        a = 0;
        b = m.wins[1].y - m.wins[0].y;
      } else {
        a = A - 0.9 * m.H;
        b = A - 0.2 * m.H;
      }
    } else if (mode === 'wide') {
      a = A - 0.95 * m.H;
      b = A - 0.05 * m.H;
    } else {
      a = A - 0.85 * m.H;
      b = A - 0.12 * m.H;
    }
    const prevEnd = i > 1 ? m.ranges[i - 1][1] : 0;
    a = Math.max(a, prevEnd);
    b = Math.max(b, a + 1);
    m.ranges.push([a, b]);
  }
}

function progressAt(s) {
  if (s >= m.maxScroll - 2 && m.ranges[n - 1][0] < m.maxScroll) return n - 1;
  let p = 0;
  for (let i = 1; i < n; i++) {
    const [a, b] = m.ranges[i];
    if (s <= a) break;
    if (s < b) return i - 1 + (s - a) / (b - a);
    p = i;
  }
  return p;
}

function anchorTop(i) {
  return clamp(i === 0 ? 0 : m.tops[i], 0, m.maxScroll);
}

function phoneRect() {
  const s = scrollY;
  const p = progressAt(s);
  const i = clamp(Math.ceil(p - 1e-4), 0, n - 1);
  const win = (k) => {
    const w = m.wins[k];
    return { x: w.x, y: w.y - s, w: w.w, h: w.h };
  };
  if (i === 1 && p < 1) {
    const a = win(0);
    const b = win(1);
    return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), w: lerp(a.w, b.w, p), h: lerp(a.h, b.h, p) };
  }
  return win(i);
}

function getRect(layout) {
  if (mode === 'phone') return phoneRect();
  return m.rects[layout] || m.rects.chapter;
}

/* На телефоне макет виден только сквозь «окно» главы; над первой главой — весь экран обзора. */
function getClip() {
  if (mode !== 'phone') return null;
  const s = scrollY;
  const i = clamp(Math.ceil(progressAt(s) - 1e-4), 0, n - 1);
  let clip;
  if (i <= 1) {
    const c = m.clips[1];
    clip = { y: -1e4, h: c.y + c.h - s + 1e4 };
  } else {
    const c = m.clips[i];
    clip = { y: c.y - s, h: c.h };
  }
  /* По дороге к монитору регистратуры «окно» раскрывается на весь экран. */
  const u = stage ? stage.portalU : 0;
  if (u > 0) {
    const e = smooth(u / 0.04);
    const top = lerp(clamp(clip.y, 0, m.H), 0, e);
    const bottom = lerp(clamp(clip.y + clip.h, 0, m.H), m.H, e);
    return { y: top, h: bottom - top };
  }
  return clip;
}

measure();

/* ——— Сцена ——— */

let stage = null;
let tags = null;
let ready = false;

/* «Все сценарии» открываются на мониторе регистратуры, без перезагрузки презентации. */
/* ?debug&slow=10 — замедлить переходы, чтобы рассмотреть их по кадрам. */
const SLOW = /[?&]debug/.test(location.search) ? Number(new URLSearchParams(location.search).get('slow')) || 1 : 1;
/* Светлая и тёмная темы: макет меняет свет, страница сценариев во фрейме — оформление. */
const theme = createTheme();
const portal = createPortal({ root, getStage: () => stage, slow: SLOW, theme });
theme.onChange((t) => {
  if (stage) stage.setTheme(t);
});

/* Экран загрузки: пока он виден, сцена строится, тени запекаются, шейдеры компилируются,
   все ракурсы прогреваются и подбирается качество — зато потом ничего не подтормаживает. */
const loader = $('.loader');
const loaderBar = loader && $('.loader-bar i', loader);
const loaderStep = loader && $('.loader-step', loader);
const loaderPct = loader && $('.loader-pct', loader);
const STEP_TEXT = {
  build: 'Запекаем мягкие тени',
  shadows: 'Готовим материалы и свет',
  shaders: 'Проходим по кабинетам',
  views: 'Проходим по кабинетам',
  calibrate: 'Подбираем качество под ваш экран',
  ready: 'Готово',
};

function setLoad(p, step) {
  if (!loader) return;
  const v = clamp(p, 0, 1);
  if (loaderBar) loaderBar.style.transform = `scaleX(${v.toFixed(3)})`;
  if (loaderPct) loaderPct.textContent = `${Math.round(v * 100)}%`;
  const key = step === 'views' && v > 0.83 ? 'calibrate' : step;
  if (loaderStep && STEP_TEXT[key]) loaderStep.textContent = STEP_TEXT[key];
}

function markReady() {
  if (ready) return;
  ready = true;
  requestAnimationFrame(() => root.classList.add('is-ready'));
}

function fallback() {
  root.classList.add('no-webgl');
  root.classList.remove('has-stage');
  if (tags) tags.hideAll();
  if (stage) stage.stop();
  stage = null;
  markReady();
}

function createStage() {
  try {
    const phoneDevice = mode === 'phone' || matchMedia('(pointer: coarse)').matches;
    stage = new Stage(canvas, {
      shots: makeShots({ phone: mode === 'phone', wide: mode === 'wide' }),
      getRect,
      getClip,
      mobile: phoneDevice,
      motion: !reduce.matches,
      slow: SLOW,
      theme: theme.get(),
      onFrame: (st) => {
        if (tags) tags.update(st, { phone: mode === 'phone' });
        portal.sync(st);
      },
      onLost: fallback,
    });
    tags = createTags($('.tags'));
    tags.setText(demo.metrics());
    /* Открыли сразу на главе (#team): браузер прокрутил к ней раньше, чем появились подписи. */
    if (active >= 0) tags.setActive(CHAPTERS[active].room);
    root.classList.add('has-stage');
  } catch (err) {
    console.warn('3D-макет недоступен:', err);
    fallback();
  }
}

/* ——— Учебные экраны ——— */

const demo = initDemo({
  onChange: (metrics) => {
    if (tags) tags.setText(metrics);
    if (stage) stage.wake();
  },
  onReplay: () => navigate(1, { focus: true }),
});

/* ——— Текущая глава ——— */

let active = -1;
let jumping = null;

function setActive(i) {
  if (i === active) return;
  active = i;
  const sec = sections[i];
  const group = sec.dataset.group;
  for (const a of segmentLinks) a.setAttribute('aria-current', String(a.dataset.group === group));
  dockLinks.forEach((a, k) => {
    if (k === i) a.setAttribute('aria-current', 'step');
    else a.removeAttribute('aria-current');
    a.classList.toggle('is-past', k < i);
  });
  for (const a of menuLinks) a.setAttribute('aria-current', String(a.hash === `#${sec.id}`));
  $('#dock-name').textContent = sec.dataset.name;
  $('#dock-count').textContent = `${i + 1} из ${n}`;
  prevBtn.disabled = i === 0;
  nextBtn.disabled = i === n - 1;
  for (const s of sections) s.classList.toggle('is-current', s === sec);
  if (tags) tags.setActive(CHAPTERS[i].room);
  if (!jumping && !portal.active()) setHash(i, false);
}

function setHash(i, push) {
  const hash = i === 0 ? '' : `#${sections[i].id}`;
  if (location.hash === hash || (!location.hash && !hash)) return;
  const url = location.pathname + location.search + hash;
  try {
    history[push ? 'pushState' : 'replaceState'](null, '', url);
  } catch {
    /* file:// в некоторых браузерах не даёт менять адрес. */
  }
}

let scrollQueued = false;
function syncScroll() {
  scrollQueued = false;
  const s = scrollY;
  const p = progressAt(s);
  if (stage) stage.setProgress(p);
  setActive(jumping ? jumping.index : Math.round(p));
  if (progressBar) progressBar.style.transform = `scaleX(${clamp(s / m.maxScroll, 0, 1).toFixed(4)})`;
  /* Текст обзора растворяется, пока камера ныряет в клинику. */
  const fade = clamp(1 - s / (m.H * (mode === 'phone' ? 0.42 : 0.5)), 0, 1);
  if (fade !== heroFade) {
    heroFade = fade;
    heroCopy.style.opacity = fade < 1 ? fade.toFixed(3) : '';
    heroCopy.style.visibility = fade <= 0 ? 'hidden' : '';
  }
}
let heroFade = 1;
const heroCopy = $('.hero-copy');
function onScroll() {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(syncScroll);
}
addEventListener('scroll', onScroll, { passive: true });

/* ——— Переходы ——— */

let jumpTimers = [];

function focusSection(i) {
  const heading = sections[i].querySelector('h1, h2');
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

function navigate(index, { focus = false, push = true } = {}) {
  index = clamp(index, 0, n - 1);
  const from = jumping ? jumping.index : active;
  const top = anchorTop(index);
  if (push) setHash(index, true);
  const animated = stage && stage.motion;
  if (animated && Math.abs(index - from) > 1) {
    jump(index, top, focus);
    return;
  }
  window.scrollTo({ top, behavior: animated || (!stage && !reduce.matches) ? 'smooth' : 'auto' });
  if (focus) focusSection(index);
}

/* Через несколько глав камера летит напрямую, а текст на время перелёта скрывается. */
function jump(index, top, focus) {
  jumpTimers.forEach(clearTimeout);
  jumping = { index };
  root.classList.add('is-jumping');
  main.inert = true;
  stage.flyTo(index);
  const duration = stage.flight ? stage.flight.duration : 900;
  jumpTimers = [
    setTimeout(() => {
      window.scrollTo({ top, behavior: 'auto' });
      syncScroll();
    }, 300),
    setTimeout(() => {
      root.classList.remove('is-jumping');
      main.inert = false;
      jumping = null;
      syncScroll();
      if (focus) focusSection(index);
    }, Math.max(720, duration - 220)),
  ];
  setActive(index);
}

document.addEventListener('click', (event) => {
  const a = event.target.closest('a[href^="#"]');
  if (!a || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const index = sections.findIndex((s) => `#${s.id}` === a.getAttribute('href'));
  if (index < 0) return;
  event.preventDefault();
  if (menu.open) menu.close();
  navigate(index, { focus: !a.closest('.dock') });
});

prevBtn.addEventListener('click', () => navigate((jumping ? jumping.index : active) - 1));
nextBtn.addEventListener('click', () => navigate((jumping ? jumping.index : active) + 1));

addEventListener('popstate', (event) => {
  if (event.state && event.state.portal) {
    if (booted) portal.open({ push: false });
    return;
  }
  if (portal.active()) {
    portal.close({ fromHistory: true });
    return;
  }
  const i = sections.findIndex((s) => `#${s.id}` === location.hash);
  navigate(Math.max(0, i), { push: false });
});

/* Ссылки на «Интерактивную смену» открывают её внутри макета. С модификаторами — как обычно, в новой вкладке. */
document.addEventListener('click', (event) => {
  const a = event.target.closest('a[href*="shift.html"]');
  if (!a || !booted || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (menu.open) menu.close();
  portal.open({ hash: new URL(a.href, location.href).hash });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && portal.active() && !menu.open) {
    portal.close();
    return;
  }
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || menu.open || portal.active()) return;
  if (event.target.closest('input, textarea, select, [role="group"], fieldset, [contenteditable="true"]')) return;
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    navigate((jumping ? jumping.index : active) + (event.key === 'ArrowRight' ? 1 : -1));
  }
});

/* ——— Меню на телефоне ——— */

menuOpen.addEventListener('click', () => {
  menu.showModal();
  menuOpen.setAttribute('aria-expanded', 'true');
});
$('.menu-close').addEventListener('click', () => menu.close());
menu.addEventListener('close', () => menuOpen.setAttribute('aria-expanded', 'false'));
menu.addEventListener('click', (event) => {
  if (event.target === menu) menu.close();
});
menuOpen.setAttribute('aria-expanded', 'false');

/* ——— Курсор и выбор кабинета на макете ——— */

function wireStage() {
  if (!stage) return;
  let pickAt = null;
  let pickQueued = false;
  const doPick = () => {
    pickQueued = false;
    if (!stage) return;
    const room = pickAt && !jumping && !portal.active() ? stage.pick(pickAt[0], pickAt[1]) : null;
    stage.setHover(room);
    canvas.classList.toggle('is-pointing', !!room);
  };
  if (finePointer.matches) {
    addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType !== 'mouse' || !stage) return;
        if (stage.motion) stage.setPointer((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
        pickAt = event.target === canvas ? [event.clientX, event.clientY] : null;
        if (!pickQueued) {
          pickQueued = true;
          requestAnimationFrame(doPick);
        }
      },
      { passive: true },
    );
    document.documentElement.addEventListener('pointerleave', () => {
      pickAt = null;
      if (stage) {
        stage.setPointer(0, 0);
        doPick();
      }
    });
  }
  canvas.addEventListener('click', (event) => {
    if (!stage || jumping || portal.active()) return;
    const room = stage.pick(event.clientX, event.clientY);
    if (room) navigate(ROOM_CHAPTER[room], { focus: true });
  });

  /* Пауза фонового движения */
  if (stage.motion && mode !== 'phone') {
    motionBtn.hidden = false;
    motionBtn.title = 'Остановить движение на макете';
    motionBtn.addEventListener('click', () => {
      if (!stage) return;
      stage.ambient = !stage.ambient;
      motionBtn.setAttribute('aria-pressed', String(!stage.ambient));
      motionBtn.querySelector('use').setAttribute('href', stage.ambient ? '#i-pause' : '#i-play');
      motionBtn.title = stage.ambient ? 'Остановить движение на макете' : 'Включить движение на макете';
      stage.wake();
    });
  }
}

/* ——— Размеры и первая отрисовка ——— */

let userMoved = false;
for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
  addEventListener(type, () => (userMoved = true), { once: true, passive: true });
}

const hashIndex = sections.findIndex((s) => `#${s.id}` === location.hash);

function refresh() {
  measure();
  if (stage) stage.resize();
  if (tags) tags.measure();
  syncScroll();
}

let resizeQueued = 0;
function queueRefresh() {
  if (!booted) return;
  cancelAnimationFrame(resizeQueued);
  resizeQueued = requestAnimationFrame(refresh);
}
addEventListener('resize', queueRefresh);
new ResizeObserver(queueRefresh).observe(main);

reduce.addEventListener('change', () => location.reload());

/* ——— Запуск ——— */

let booted = false;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

async function boot() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  root.classList.add('is-loading');
  main.inert = true;
  /* Страница сценариев грузится параллельно с макетом, чтобы потом переход не ждал сети. */
  const shiftLoaded = portal.load();
  /* Даём экрану загрузки отрисоваться, прежде чем занять поток сборкой сцены. */
  await frame();
  await frame();

  if (!root.classList.contains('no-webgl')) createStage();
  wireStage();
  if (stage) {
    setLoad(0.08, 'build');
    try {
      await Promise.race([stage.prepare(setLoad), wait(20000)]);
    } catch (err) {
      console.warn('Подготовка макета прервана:', err);
    }
  }
  if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, wait(2500)]);
  await Promise.race([shiftLoaded, wait(3000)]);
  setLoad(1, 'ready');

  booted = true;
  measure();
  if (stage) stage.resize();
  if (tags) tags.measure();
  root.classList.remove('is-loading');
  root.classList.add('is-loaded');
  main.inert = false;
  if (hashIndex > 0 && !userMoved) window.scrollTo({ top: anchorTop(hashIndex), behavior: 'auto' });
  if (stage) {
    stage.p = stage.target = progressAt(scrollY);
    stage.start();
  }
  syncScroll();
  markReady();
  if (location.hash === '#scenarios') portal.open({ push: false, instant: true });
  /* ?debug — сведения о качестве рендера в атрибуте data-debug (для проверки производительности). */
  if (stage && /[?&]debug/.test(location.search)) {
    const info = () => {
      if (!stage) return;
      const r = stage.renderer;
      root.dataset.debug = JSON.stringify({ bench: stage.bench, dpr: r.getPixelRatio(), calls: r.info.render.calls, tris: r.info.render.triangles, programs: r.info.programs.length });
    };
    info();
    setInterval(info, 500);
    /* Подбор ракурсов на лету: data-cam='{"i":3,"az":90}' правит главу, '{"p":3.5}' замораживает тур в точке. */
    new MutationObserver(() => {
      let cmd = null;
      try {
        cmd = JSON.parse(root.dataset.cam || 'null');
      } catch {
        return;
      }
      if (!cmd || !stage) return;
      const { i, p, ...shot } = cmd;
      if (typeof i === 'number') Object.assign(stage.shots[i], shot);
      if (typeof p === 'number') {
        stage.flight = null;
        stage.p = stage.target = p;
      }
      stage.alinaKey = '';
      stage.wake();
    }).observe(root, { attributes: true, attributeFilter: ['data-cam'] });
  }
}

boot();
