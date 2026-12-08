/*
 * Фигуры людей для макета клиники.
 * Пропорции взрослого человека, одежда, причёски и позы. Каждая фигура собирается
 * из гладких «оболочек» на простом скелете: статичные запекаются в геометрию этажа,
 * Алина и прохожие — скиннинг-меши, которым можно менять позу на лету.
 * Фигура смотрит в +z, начало координат — между стоп на полу.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const BONES = ['root', 'pelvis', 'torso', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'thighR', 'shinR', 'skirt'];
const PARENT = {
  pelvis: 'root',
  torso: 'pelvis',
  head: 'torso',
  armL: 'torso',
  foreL: 'armL',
  armR: 'torso',
  foreR: 'armR',
  thighL: 'pelvis',
  shinL: 'thighL',
  thighR: 'pelvis',
  shinR: 'thighR',
  skirt: 'pelvis',
};

/* ——— Палитра ——— */

export const SKIN = { light: '#efd2b8', warm: '#dfb38f', tan: '#c28f6a', deep: '#8f6246' };
export const HAIR = { dark: '#2b2622', brown: '#4f3a2b', chestnut: '#70503a', light: '#b59b77', gray: '#a6a19a' };
export const CLOTH = {
  coat: '#f6f5f1',
  scrub: '#9fb5c2',
  scrubDeep: '#7f9aaa',
  graphite: '#3d4441',
  charcoal: '#2e3431',
  oat: '#ded2be',
  stone: '#bfb6a8',
  slate: '#7e8b93',
  denim: '#6d7f91',
  jeans: '#8fa2b4',
  tan: '#b9a283',
  cream: '#efe8dc',
  sneaker: '#efeee9',
  sage: '#5d8c69',
  clay: '#b9978a',
};

/* ——— Геометрия ——— */

/* Гладкая оболочка по кольцам: каждое кольцо — эллипс в плоскости XZ на высоте y.
   Кольца идут снизу вверх; концы закрываются «полюсами» (tip — насколько полюс выступает). */
function loft(rings, seg = 14) {
  const pos = [];
  const index = [];
  for (const r of rings) {
    const b = r.b ?? r.a;
    for (let i = 0; i < seg; i++) {
      const t = (i / seg) * TAU;
      pos.push((r.x || 0) + r.a * Math.cos(t), r.y, (r.c || 0) + b * Math.sin(t));
    }
  }
  const n = rings.length;
  for (let k = 0; k < n - 1; k++) {
    for (let i = 0; i < seg; i++) {
      const a = k * seg + i;
      const b = k * seg + ((i + 1) % seg);
      index.push(a, a + seg, b, b, a + seg, b + seg);
    }
  }
  const lo = rings[0];
  const hi = rings[n - 1];
  const s = pos.length / 3;
  pos.push(lo.x || 0, lo.y - (lo.tip || 0), lo.c || 0);
  pos.push(hi.x || 0, hi.y + (hi.tip || 0), hi.c || 0);
  const top = (n - 1) * seg;
  for (let i = 0; i < seg; i++) {
    index.push(s, i, (i + 1) % seg);
    index.push(s + 1, top + ((i + 1) % seg), top + i);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function paint(geo, hex) {
  for (const name of Object.keys(geo.attributes)) {
    if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name);
  }
  /* Все детали — индексированные, иначе их нельзя слить в одну сетку. */
  if (!geo.index) geo = mergeVertices(geo);
  const c = new THREE.Color(hex);
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/* ——— Формы тела (мужская и женская), в метрах для роста 1,72 ———
   Стыки устроены как у одежды: подол свитера или халата накрывает брюки,
   в плечах, локтях и коленях — шарниры-сферы, поэтому швы не видны при сгибе. */

const HIPS_M = [
  { y: -0.15, a: 0.07, b: 0.06, c: -0.004, tip: 0.01 },
  { y: -0.1, a: 0.13, b: 0.093, c: -0.008 },
  { y: -0.04, a: 0.156, b: 0.105, c: -0.01 },
  { y: 0.03, a: 0.152, b: 0.102, c: -0.006 },
  { y: 0.08, a: 0.138, b: 0.094 },
  { y: 0.12, a: 0.128, b: 0.088, tip: 0.01 },
];
const HIPS_F = [
  { y: -0.15, a: 0.072, b: 0.062, c: -0.006, tip: 0.01 },
  { y: -0.1, a: 0.14, b: 0.1, c: -0.012 },
  { y: -0.04, a: 0.166, b: 0.113, c: -0.016 },
  { y: 0.03, a: 0.155, b: 0.104, c: -0.01 },
  { y: 0.08, a: 0.13, b: 0.09 },
  { y: 0.12, a: 0.12, b: 0.085, tip: 0.01 },
];
const TORSO_M = [
  { y: -0.075, a: 0.164, b: 0.112, c: -0.004, tip: -0.03 },
  { y: -0.06, a: 0.162, b: 0.11, c: -0.003 },
  { y: -0.035, a: 0.152, b: 0.102 },
  { y: 0.03, a: 0.142, b: 0.096, c: 0.004 },
  { y: 0.13, a: 0.152, b: 0.104, c: 0.01 },
  { y: 0.23, a: 0.166, b: 0.112, c: 0.014 },
  { y: 0.3, a: 0.172, b: 0.108, c: 0.008 },
  { y: 0.345, a: 0.168, b: 0.098 },
  { y: 0.38, a: 0.148, b: 0.086 },
  { y: 0.408, a: 0.098, b: 0.066 },
  { y: 0.43, a: 0.056, b: 0.05, tip: 0.004 },
];
const TORSO_F = [
  { y: -0.075, a: 0.162, b: 0.11, c: -0.008, tip: -0.03 },
  { y: -0.06, a: 0.16, b: 0.108, c: -0.007 },
  { y: -0.035, a: 0.145, b: 0.097, c: -0.003 },
  { y: 0.03, a: 0.124, b: 0.087, c: 0.002 },
  { y: 0.13, a: 0.134, b: 0.098, c: 0.012 },
  { y: 0.22, a: 0.148, b: 0.118, c: 0.024 },
  { y: 0.29, a: 0.153, b: 0.104, c: 0.012 },
  { y: 0.338, a: 0.15, b: 0.092 },
  { y: 0.375, a: 0.13, b: 0.08 },
  { y: 0.405, a: 0.092, b: 0.063 },
  { y: 0.428, a: 0.052, b: 0.047, tip: 0.004 },
];
const NECK = [
  { y: -0.03, a: 0.05, b: 0.048 },
  { y: 0.075, a: 0.045, b: 0.045, c: 0.006 },
];
const HEAD = [
  { y: 0.052, a: 0.03, b: 0.028, c: 0.045, tip: 0.004 },
  { y: 0.07, a: 0.055, b: 0.062, c: 0.026 },
  { y: 0.1, a: 0.068, b: 0.08, c: 0.014 },
  { y: 0.14, a: 0.076, b: 0.092, c: 0.008 },
  { y: 0.18, a: 0.079, b: 0.097, c: 0.004 },
  { y: 0.215, a: 0.076, b: 0.094 },
  { y: 0.245, a: 0.065, b: 0.081, c: -0.004 },
  { y: 0.266, a: 0.042, b: 0.054, c: -0.006, tip: 0.006 },
];
const UPPER_ARM = [
  { y: -0.285, a: 0.037 },
  { y: -0.24, a: 0.041 },
  { y: -0.14, a: 0.047 },
  { y: -0.05, a: 0.052 },
  { y: 0.0, a: 0.05, tip: 0.01 },
];
const FOREARM = [
  { y: -0.255, a: 0.027, b: 0.024 },
  { y: -0.2, a: 0.032, b: 0.028 },
  { y: -0.09, a: 0.04, b: 0.036 },
  { y: -0.02, a: 0.038, b: 0.036 },
  { y: 0.0, a: 0.035, tip: 0.006 },
];
const HAND = [
  { y: -0.418, a: 0.011, b: 0.019, tip: 0.005 },
  { y: -0.395, a: 0.013, b: 0.032 },
  { y: -0.335, a: 0.0155, b: 0.038 },
  { y: -0.285, a: 0.0175, b: 0.034 },
  { y: -0.25, a: 0.02, b: 0.025 },
];
const THIGH = [
  { y: -0.42, a: 0.046, b: 0.048 },
  { y: -0.36, a: 0.052, b: 0.056 },
  { y: -0.2, a: 0.062, b: 0.067, c: 0.006 },
  { y: -0.06, a: 0.07, b: 0.074, c: 0.004 },
  { y: 0.02, a: 0.07, b: 0.074 },
  { y: 0.07, a: 0.055, b: 0.06, tip: 0.01 },
];
const SHIN = [
  { y: -0.4, a: 0.033, b: 0.037 },
  { y: -0.33, a: 0.036, b: 0.04 },
  { y: -0.16, a: 0.046, b: 0.053, c: -0.01 },
  { y: -0.05, a: 0.048, b: 0.05, c: -0.004 },
  { y: 0.0, a: 0.046, b: 0.048, tip: 0.008 },
];
/* Полы халата или платья: висят от бёдер до колен; сидя ложатся на колени. */
const SKIRT = [
  { y: -0.48, a: 0.2, b: 0.15, c: -0.014 },
  { y: -0.3, a: 0.19, b: 0.138, c: -0.01 },
  { y: -0.13, a: 0.176, b: 0.124, c: -0.007 },
  { y: -0.03, a: 0.166, b: 0.114, c: -0.004 },
  { y: 0.04, a: 0.156, b: 0.106 },
  { y: 0.07, a: 0.148, b: 0.1 },
];
const LAP = [
  { y: -0.4, a: 0.19, b: 0.088, c: 0.006 },
  { y: -0.26, a: 0.186, b: 0.09, c: 0.006 },
  { y: -0.1, a: 0.176, b: 0.096 },
  { y: -0.01, a: 0.166, b: 0.106, c: -0.004 },
  { y: 0.05, a: 0.152, b: 0.102 },
  { y: 0.07, a: 0.146, b: 0.1 },
];

/* Причёски: оболочка чуть больше головы, сдвинутая назад, — спереди остаётся лицо. */
const HAIR_CAP = [
  { y: 0.15, a: 0.083, b: 0.099, c: -0.013 },
  { y: 0.19, a: 0.086, b: 0.103, c: -0.009 },
  { y: 0.228, a: 0.081, b: 0.098, c: -0.006 },
  { y: 0.258, a: 0.066, b: 0.084, c: -0.008 },
  { y: 0.28, a: 0.038, b: 0.052, c: -0.01, tip: 0.005 },
];
const HAIR_BOB = [
  { y: 0.04, a: 0.092, b: 0.088, c: -0.034 },
  { y: 0.09, a: 0.097, b: 0.1, c: -0.022 },
  { y: 0.14, a: 0.094, b: 0.105, c: -0.015 },
  { y: 0.19, a: 0.089, b: 0.105, c: -0.009 },
  { y: 0.228, a: 0.082, b: 0.099, c: -0.006 },
  { y: 0.26, a: 0.067, b: 0.085, c: -0.008 },
  { y: 0.282, a: 0.038, b: 0.052, c: -0.01, tip: 0.005 },
];
const PONYTAIL = [
  { y: 0.02, a: 0.02, b: 0.018, c: -0.118, tip: 0.012 },
  { y: 0.09, a: 0.029, b: 0.025, c: -0.122 },
  { y: 0.165, a: 0.032, b: 0.028, c: -0.118 },
  { y: 0.212, a: 0.027, b: 0.025, c: -0.11, tip: 0.008 },
];

/* ——— Скелет ——— */

function bodyDef(spec) {
  const f = spec.body === 'f';
  const k = (spec.h || (f ? 1.65 : 1.76)) / 1.72;
  const sh = f ? 0.142 : 0.165;
  const hip = f ? 0.085 : 0.08;
  return {
    f,
    k,
    at: {
      root: [0, 0, 0],
      pelvis: [0, 0.92 * k, 0],
      torso: [0, 0.11 * k, 0],
      head: [0, 0.43 * k, 0.004],
      armL: [sh, (f ? 0.35 : 0.355) * k, -0.01],
      foreL: [0, -0.285 * k, 0],
      armR: [-sh, (f ? 0.35 : 0.355) * k, -0.01],
      foreR: [0, -0.285 * k, 0],
      thighL: [hip, -0.035 * k, 0],
      shinL: [0, -0.42 * k, 0],
      thighR: [-hip, -0.035 * k, 0],
      shinR: [0, -0.42 * k, 0],
      skirt: [0, -0.02 * k, 0],
    },
  };
}

/* Кольца масштабируются по высоте (k) и, для женской фигуры, по толщине рук. */
function shape(rings, k, w = 1) {
  return rings.map((r) => ({
    ...r,
    y: r.y * k,
    tip: (r.tip || 0) * k,
    a: r.a * w,
    b: (r.b ?? r.a) * w,
  }));
}

function ball(r, seg = 14) {
  return new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
}

function buildParts(spec, def, { seated = false, props = [] } = {}) {
  const { f, k } = def;
  const parts = [];
  const add = (bone, geo, color) => parts.push({ bone, geo: paint(geo, color) });

  const coat = spec.coat || null;
  const dress = spec.dress || null;
  const top = coat || dress || spec.top;
  const sleeve = coat || spec.top;
  const legs = dress ? spec.skin : spec.bottom;
  const forearm = spec.short ? spec.skin : sleeve;
  const limb = f ? 0.88 : 1;

  add('pelvis', loft(shape(f ? HIPS_F : HIPS_M, k), 20), coat || dress || spec.bottom);
  add('torso', loft(shape(f ? TORSO_F : TORSO_M, k), 22), top);
  add('head', loft(shape(NECK, k, f ? 0.92 : 1), 12), spec.skin);

  /* Голова чуть крупнее анатомической — так фигура читается на расстоянии, как в макетах. */
  const hs = 1.06;
  const head = (geo, color) => {
    geo.scale(hs, hs, hs);
    add('head', geo, color);
  };
  head(loft(shape(HEAD, k, f ? 0.95 : 1), 20), spec.skin);
  const nose = new THREE.SphereGeometry(1, 8, 6);
  nose.scale(0.011, 0.018, 0.012);
  nose.translate(0, 0.135 * k, 0.097 * (f ? 0.95 : 1));
  head(nose, spec.skin);

  const [style, hairColor] = spec.hair || ['short', HAIR.dark];
  const hw = f ? 0.96 : 1;
  head(loft(shape(style === 'bob' ? HAIR_BOB : HAIR_CAP, k, hw), 20), hairColor);
  if (style === 'bun') {
    const bun = ball(0.046, 12);
    bun.translate(0, 0.232 * k, -0.104);
    head(bun, hairColor);
  }
  if (style === 'pony') head(loft(shape(PONYTAIL, k), 10), hairColor);

  const shoulder = f ? 0.046 : 0.053;
  const elbow = f ? 0.034 : 0.039;
  const knee = f ? 0.046 : 0.049;
  for (const side of ['L', 'R']) {
    add(`arm${side}`, ball(shoulder, 16), sleeve);
    add(`arm${side}`, loft(shape(UPPER_ARM, k, limb), 12), sleeve);
    add(`fore${side}`, ball(elbow, 12), forearm);
    add(`fore${side}`, loft(shape(FOREARM, k, limb), 12), forearm);
    add(`fore${side}`, loft(shape(HAND, k, f ? 0.9 : 1), 10), spec.skin);
    add(`thigh${side}`, loft(shape(THIGH, k, f ? 1.03 : 1), 14), legs);
    add(`shin${side}`, ball(knee, 14), legs);
    add(`shin${side}`, loft(shape(SHIN, k, f ? 0.94 : 1), 12), legs);
    const shoe = new RoundedBoxGeometry(f ? 0.086 : 0.096, 0.068, f ? 0.235 : 0.258, 2, 0.026);
    shoe.translate(0, -0.47 * k + 0.034, 0.052);
    add(`shin${side}`, shoe, spec.shoes || CLOTH.charcoal);
  }
  if (coat || dress) add('skirt', loft(shape(seated ? LAP : SKIRT, k), 22), coat || dress);

  for (const p of props) add(p.bone || 'torso', p.geo, p.color);
  return parts;
}

function makeBones(def) {
  const bones = {};
  for (const name of BONES) {
    const b = new THREE.Bone();
    b.name = name;
    b.position.fromArray(def.at[name]);
    bones[name] = b;
    if (PARENT[name]) bones[PARENT[name]].add(b);
  }
  return bones;
}

/* ——— Позы ——— */

const Z3 = [0, 0, 0];

/* Сидя: бёдра на высоте сиденья, голени почти вертикально, стопы на полу. */
function sitBase(seat, k, feet = 0.12) {
  const hipY = seat + 0.075 - 0.035 * k;
  const kneeY = 0.47 * k * Math.cos(feet);
  const theta = Math.acos(clamp((hipY - kneeY) / (0.42 * k), -0.25, 0.75));
  return {
    pelvisAt: [0, seat + 0.075, -0.07],
    rot: {
      pelvis: [-0.06, 0, 0],
      thighL: [-theta, 0, 0.07],
      shinL: [theta - feet, 0, -0.05],
      thighR: [-theta, 0, -0.07],
      shinR: [theta - feet + 0.04, 0, 0.05],
    },
  };
}

export function makePose(name, o = {}) {
  const k = o.k || 1;
  const legs = {
    thighL: [0, 0, 0.028],
    thighR: [0.02, 0, -0.028],
    shinR: [0.04, 0, 0],
  };
  switch (name) {
    case 'counter':
      return {
        rot: { ...legs, torso: [0.07, 0, 0], head: [0.12, 0, 0], armL: [-0.42, 0, 0.12], foreL: [-0.78, 0, -0.26], armR: [-0.4, 0, -0.12], foreR: [-0.8, 0, 0.26] },
      };
    case 'assist':
      return {
        rot: { ...legs, torso: [0.2, 0, 0], head: [0.3, 0.05, 0], armL: [-0.12, 0, 0.12], foreL: [-1.5, 0, -0.45], armR: [-0.72, 0, -0.06], foreR: [-0.58, 0, 0.26] },
      };
    case 'tablet':
      return {
        rot: { ...legs, torso: [0.03, 0, 0], head: [0.36, 0, 0], armL: [-0.2, 0, 0.18], foreL: [-1.32, 0, -0.58], armR: [-0.28, 0, -0.14], foreR: [-1.2, 0, 0.5] },
      };
    case 'carry':
      return {
        rot: { ...legs, torso: [-0.05, 0, 0], head: [0.1, 0, 0], armL: [-0.3, 0, 0.04], foreL: [-1.22, 0, 0.0], armR: [-0.3, 0, -0.04], foreR: [-1.22, 0, 0.0] },
      };
    case 'point':
      return {
        rot: { ...legs, torso: [0, 0.12, 0], head: [-0.1, 0.1, 0], armR: [-1.5, 0, -0.18], foreR: [-0.12, 0, 0], armL: [0.04, 0, 0.1], foreL: [-0.55, 0, -0.18] },
      };
    case 'sit': {
      const base = sitBase(o.seat ?? 0.46, k, 0.14);
      return {
        pelvisAt: base.pelvisAt,
        rot: { ...base.rot, torso: [0.03, 0, 0], head: [0.08, 0, 0], armL: [-0.36, 0, 0.12], foreL: [-0.78, 0, -0.22], armR: [-0.36, 0, -0.12], foreR: [-0.78, 0, 0.22] },
      };
    }
    case 'sitDesk': {
      const base = sitBase(o.seat ?? 0.49, k, 0.1);
      return {
        pelvisAt: base.pelvisAt,
        rot: { ...base.rot, torso: [0.12, 0, 0], head: [0.2, 0, 0], armL: [-0.62, 0, 0.13], foreL: [-1.0, 0, -0.32], armR: [-0.6, 0, -0.13], foreR: [-1.02, 0, 0.32] },
      };
    }
    case 'sitWork': {
      const base = sitBase(o.seat ?? 0.56, k, 0.2);
      return {
        pelvisAt: base.pelvisAt,
        rot: { ...base.rot, torso: [0.3, 0, 0], head: [0.32, 0, 0], armL: [-0.95, 0, 0.22], foreL: [-0.85, 0, -0.38], armR: [-1.0, 0, -0.16], foreR: [-0.72, 0, 0.32] },
      };
    }
    /* Пациентка в стоматологическом кресле: спина откинута на 60°, ноги на подножке. */
    case 'dental':
      return {
        pelvisAt: [0, 0.655, -0.3],
        rot: {
          pelvis: [-0.5, 0, 0],
          torso: [-0.55, 0, 0],
          head: [-0.14, 0, 0],
          armL: [-0.2, 0, 0.2],
          foreL: [-0.72, 0, -0.34],
          armR: [-0.2, 0, -0.2],
          foreR: [-0.72, 0, 0.34],
          thighL: [-1.26, 0, 0.04],
          shinL: [0.54, 0, -0.02],
          thighR: [-1.26, 0, -0.04],
          shinR: [0.54, 0, 0.02],
        },
      };
    /* На кушетке: лёжа на спине, изголовье приподнято. */
    case 'couch':
      return {
        pelvisAt: [0, 0.765, -0.05],
        rot: {
          pelvis: [-PI / 2 + 0.05, 0, 0],
          torso: [0.24, 0, 0],
          head: [0.14, 0, 0],
          armL: [0.04, 0, 0.13],
          foreL: [-0.3, 0, -0.08],
          armR: [0.04, 0, -0.13],
          foreR: [-0.3, 0, 0.08],
          thighL: [-0.05, 0, 0.03],
          shinL: [0.08, 0, 0],
          thighR: [-0.05, 0, -0.03],
          shinR: [0.1, 0, 0],
        },
      };
    case 'walk': {
      const p = o.phase || 0;
      const s = Math.sin(p);
      const c = Math.cos(p);
      const swingL = Math.pow(Math.max(0, c), 1.6);
      const swingR = Math.pow(Math.max(0, -c), 1.6);
      return {
        pelvisAt: [0, 0.92 * k - 0.022 + 0.02 * Math.abs(c), 0],
        rot: {
          pelvis: [0, -0.07 * s, 0],
          torso: [0.03, 0.12 * s, 0],
          head: [0.05, -0.05 * s, 0],
          thighL: [-0.42 * s, 0, 0.02],
          shinL: [0.06 + 0.78 * swingL, 0, 0],
          thighR: [0.42 * s, 0, -0.02],
          shinR: [0.06 + 0.78 * swingR, 0, 0],
          armL: [0.32 * s, 0, 0.07],
          foreL: [-0.22 - 0.2 * Math.max(0, -s), 0, 0],
          armR: [-0.32 * s, 0, -0.07],
          foreR: [-0.22 - 0.2 * Math.max(0, s), 0, 0],
        },
      };
    }
    default:
      return {
        rot: { ...legs, torso: [-0.02, 0, 0], head: [0.05, 0, 0], armL: [0.05, 0, 0.09], foreL: [-0.22, 0, 0], armR: [0.03, 0, -0.09], foreR: [-0.18, 0, 0] },
      };
  }
}

function applyPose(bones, def, pose) {
  for (const name of BONES) {
    const b = bones[name];
    const r = (pose.rot && pose.rot[name]) || Z3;
    b.rotation.set(r[0], r[1], r[2]);
    b.position.fromArray(def.at[name]);
  }
  if (pose.pelvisAt) bones.pelvis.position.fromArray(pose.pelvisAt);
  /* Полы одежды следуют за бёдрами. */
  bones.skirt.rotation.set((bones.thighL.rotation.x + bones.thighR.rotation.x) / 2, 0, 0);
}

/* ——— Предметы в руках ——— */

function tabletProp(k) {
  const g = new RoundedBoxGeometry(0.2, 0.014, 0.27, 1, 0.006);
  g.rotateX(-1.0);
  g.translate(0.0, 0.17 * k, 0.29);
  return { bone: 'torso', geo: g, color: CLOTH.charcoal };
}

function boxProp(k) {
  const g = new RoundedBoxGeometry(0.4, 0.28, 0.32, 1, 0.012);
  g.translate(0, 0.02 * k, 0.33);
  return { bone: 'torso', geo: g, color: '#d9cbb3' };
}

const SEATED = new Set(['sit', 'sitDesk', 'sitWork', 'dental']);

/* Статичная фигура: готовая геометрия с цветами вершин, стоит в начале координат. */
export function personGeometry(spec, name = 'stand', opts = {}) {
  const def = bodyDef(spec);
  const props = [];
  if (name === 'tablet') props.push(tabletProp(def.k));
  if (name === 'carry') props.push(boxProp(def.k));
  const parts = buildParts(spec, def, { seated: SEATED.has(name), props });
  const bones = makeBones(def);
  applyPose(bones, def, makePose(name, { ...opts, k: def.k }));
  bones.root.updateMatrixWorld(true);
  const geos = parts.map((p) => p.geo.applyMatrix4(bones[p.bone].matrixWorld));
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return merged;
}

/* Подвижная фигура (Алина, прохожие): одна сетка на скелете, позы меняются без пересборки. */
export function createActor(spec, material) {
  const def = bodyDef(spec);
  const parts = buildParts(spec, def);
  const bones = makeBones(def);
  bones.root.updateMatrixWorld(true);
  const geos = parts.map((p) => {
    const g = p.geo.applyMatrix4(bones[p.bone].matrixWorld);
    const n = g.attributes.position.count;
    const idx = new Uint16Array(n * 4);
    const wt = new Float32Array(n * 4);
    const bi = BONES.indexOf(p.bone);
    for (let i = 0; i < n; i++) {
      idx[i * 4] = bi;
      wt[i * 4] = 1;
    }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wt, 4));
    return g;
  });
  const geo = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  const mesh = new THREE.SkinnedMesh(geo, material);
  mesh.add(bones.root);
  mesh.bind(new THREE.Skeleton(BONES.map((n) => bones[n])));
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const actor = {
    mesh,
    k: def.k,
    pose(name, opts = {}) {
      applyPose(bones, def, makePose(name, { ...opts, k: def.k }));
    },
  };
  actor.pose('stand');
  return actor;
}
