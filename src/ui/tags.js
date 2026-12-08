/* Подписи кабинетов на макете: тёмные «пилюли» с выноской, привязанные к точкам в 3D.
   В обзоре видны все кабинеты, в главе — только текущий и тот, на который наведён курсор. */

import { ROOMS, STOREY } from '../scene/clinic.js';
import { CHAPTERS, ROOM_CHAPTER } from '../chapters.js';

const ICONS = {
  reception: 'i-calendar',
  doctor: 'i-tooth',
  procedures: 'i-pulse',
  finance: 'i-card',
  stock: 'i-box',
  team: 'i-users',
  reports: 'i-chart',
};

const PRIORITY = ['reception', 'doctor', 'finance', 'procedures', 'reports', 'team', 'stock'];

export function createTags(container) {
  const tags = {};
  for (const id of Object.keys(ROOMS)) {
    const a = document.createElement('a');
    a.className = 'tag';
    a.href = `#${CHAPTERS[ROOM_CHAPTER[id]].id}`;
    a.tabIndex = -1;
    a.dataset.room = id;
    a.innerHTML = `<span class="tag-ico"><svg><use href="#${ICONS[id]}"/></svg></span><span><b></b><small></small></span>`;
    a.querySelector('b').textContent = ROOMS[id].label;
    container.append(a);
    tags[id] = { el: a, small: a.querySelector('small'), w: 0, h: 0, shown: false, x: -1e4, y: -1e4 };
  }

  let active = null;
  let compact = false;

  function measure() {
    for (const t of Object.values(tags)) {
      t.w = t.el.offsetWidth;
      t.h = t.el.offsetHeight;
    }
  }

  function setText(map) {
    for (const [id, text] of Object.entries(map)) if (tags[id]) tags[id].small.textContent = text;
    measure();
  }

  function show(t, on) {
    if (t.shown === on) return;
    t.shown = on;
    t.el.classList.toggle('is-shown', on);
  }

  /* Вызывается после каждого кадра сцены. */
  function update(stage, { phone }) {
    const pose = stage.currentPose;
    if (!pose) return;
    const n = stage.shots.length;
    const near = Math.round(stage.p);
    const settled = !stage.flight && Math.abs(stage.p - near) < 0.18 && stage.intro > 0.85;
    const overview = settled && (near === 0 || near === n - 1);
    const lift = stage.clinic.f2.position.y - STOREY;
    const r = pose.rect;
    const W = stage.width;
    const H = stage.height;

    const wanted = new Set();
    if (settled) {
      if (overview && !phone) for (const id of Object.keys(ROOMS)) wanted.add(id);
      else if (overview && phone) ['reception', 'doctor', 'stock'].forEach((id) => wanted.add(id));
      else if (active) wanted.add(active);
      if (stage.hover) wanted.add(stage.hover);
    }

    const placed = [];
    const order = [...wanted].sort((a, b) => rank(a) - rank(b));
    function rank(id) {
      if (id === active) return -2;
      if (id === stage.hover) return -1;
      return PRIORITY.indexOf(id);
    }

    for (const id of order) {
      const room = ROOMS[id];
      const t = tags[id];
      const floorOk = room.floor === 1 ? lift > 3 : stage.clinic.f2.visible && lift < 14;
      if (!floorOk) continue;
      const height = room.floor === 2 ? 2.9 : overview ? 2.4 : 2.9;
      const p = stage.anchor(id, height);
      if (!p.visible) continue;
      const left = p.x - t.w / 2;
      const top = p.y - t.h - 22;
      const margin = phone ? 8 : 20;
      if (left < margin || left + t.w > W - margin || top < r.y - 30 || p.y > Math.min(H, r.y + r.h + 30)) continue;
      if (!phone && (p.x < r.x - 30 || p.x > r.x + r.w + 30)) continue;
      const box = { l: left - 6, t: top - 6, r: left + t.w + 6, b: p.y + 6 };
      if (placed.some((q) => box.l < q.r && box.r > q.l && box.t < q.b && box.b > q.t)) continue;
      placed.push(box);
      t.x = left;
      t.y = top;
      t.el.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
      t.el.classList.toggle('is-active', id === active && !overview);
      t.keep = true;
    }

    for (const t of Object.values(tags)) {
      show(t, !!t.keep);
      t.keep = false;
    }
  }

  function setActive(id) {
    active = id;
  }

  function setCompact(on) {
    if (compact === on) return;
    compact = on;
    container.classList.toggle('is-compact', on);
    measure();
  }

  function hideAll() {
    for (const t of Object.values(tags)) show(t, false);
  }

  return { measure, setText, update, setActive, setCompact, hideAll };
}
