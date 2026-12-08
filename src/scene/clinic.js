import * as THREE from 'three';
import { Builder } from './kit.js';
import * as F from './furniture.js';
import { personGeometry, createActor, SKIN, HAIR, CLOTH } from './people.js';

/*
 * Двухэтажная клиника 26 × 16 м. Единица — метр.
 * 1 этаж: холл с регистратурой, касса, процедурный кабинет, склад, служебная, лестница.
 * 2 этаж: стоматология, комната команды, кабинет руководителя, терраса.
 */
export const X0 = -13;
export const X1 = 13;
export const Z0 = -8;
export const Z1 = 8;
export const WALL_H = 2.55;
export const FACADE_H = 3.0;
export const STOREY = 3.42;
const T = 0.16;
const TE = 0.3;
const DOOR_H = 2.1;
const PI = Math.PI;

/*
 * Свободный монитор на стойке регистратуры (левый, x = −6.1). На нём «живёт» страница всех сценариев:
 * камера подлетает к нему со стороны сотрудника и ныряет в экран. Экран смотрит в −z,
 * az — азимут камеры, которая смотрит прямо в экран. Координаты — мировые, первый этаж.
 */
export const PORTAL_SCREEN = {
  center: [-6.1, 1.085, 2.0835],
  width: 0.5,
  height: 0.3,
  bezel: 0.012,
  az: 180,
};

export const ROOMS = {
  reception: { floor: 1, rect: [-13, -1, -3, 8], pin: [-5.4, 3.6], label: 'Регистратура' },
  doctor: { floor: 2, rect: [-13, 0, -3, 8], pin: [-8.2, 4.4], label: 'Стоматология' },
  procedures: { floor: 1, rect: [3, 1, 13, 8], pin: [8.2, 4.8], label: 'Процедурный' },
  finance: { floor: 1, rect: [-3, 1, 3, 8], pin: [-0.6, 4.6], label: 'Касса' },
  stock: { floor: 1, rect: [2, -8, 13, -1], pin: [7.4, -4.6], label: 'Склад' },
  team: { floor: 2, rect: [-3, 0, 4, 8], pin: [0.5, 4.6], label: 'Команда' },
  reports: { floor: 2, rect: [4, 0, 13, 8], pin: [8.8, 4.2], label: 'Руководитель' },
};

function capX(b, z, a, c, top, t) {
  b.span('cap', a, z - t / 2 - 0.004, c, z + t / 2 + 0.004, top, 0.012);
}

function capZ(b, x, a, c, top, t) {
  b.span('cap', x - t / 2 - 0.004, a, x + t / 2 + 0.004, c, top, 0.012);
}

function wallX(b, z, x0, x1, { y = 0, h = WALL_H, t = T, mat = 'wall', doors = [] } = {}) {
  capX(b, z, x0, x1, y + h, t);
  let cursor = x0;
  for (const [a, c] of [...doors].sort((p, q) => p[0] - q[0])) {
    if (a > cursor + 0.01) b.span(mat, cursor, z - t / 2, a, z + t / 2, y, h, { r: 0.02 });
    if (h > DOOR_H + 0.05) b.span(mat, a, z - t / 2, c, z + t / 2, y + DOOR_H, h - DOOR_H, { r: 0.02 });
    cursor = c;
  }
  if (x1 > cursor + 0.01) b.span(mat, cursor, z - t / 2, x1, z + t / 2, y, h, { r: 0.02 });
}

function wallZ(b, x, z0, z1, { y = 0, h = WALL_H, t = T, mat = 'wall', doors = [] } = {}) {
  capZ(b, x, z0, z1, y + h, t);
  let cursor = z0;
  for (const [a, c] of [...doors].sort((p, q) => p[0] - q[0])) {
    if (a > cursor + 0.01) b.span(mat, x - t / 2, cursor, x + t / 2, a, y, h, { r: 0.02 });
    if (h > DOOR_H + 0.05) b.span(mat, x - t / 2, a, x + t / 2, c, y + DOOR_H, h - DOOR_H, { r: 0.02 });
    cursor = c;
  }
  if (z1 > cursor + 0.01) b.span(mat, x - t / 2, cursor, x + t / 2, z1, y, h, { r: 0.02 });
}

/* Остеклённый фасад вдоль X. fins — выносные белые ламели (2 этаж). */
function glazingX(b, z, x0, x1, { y = 0, h = FACADE_H, step = 1.6, fins = 0, out = 1 } = {}) {
  b.span('frame', x0, z - 0.04, x1, z + 0.04, y, 0.05);
  b.span('frame', x0, z - 0.04, x1, z + 0.04, y + h - 0.05, 0.05);
  const n = Math.max(1, Math.round((x1 - x0) / step));
  for (let i = 0; i <= n; i++) {
    const x = x0 + (i * (x1 - x0)) / n;
    b.blk('frame', x, y, z, 0.04, h, 0.08);
    if (fins) b.blk('plaster', x, y - 0.02, z + out * (fins / 2 + 0.05), 0.09, h + 0.02, fins, { r: 0.015 });
  }
  b.span('glass', x0, z - 0.012, x1, z + 0.012, y + 0.05, h - 0.1);
}

function glazingZ(b, x, z0, z1, { y = 0, h = FACADE_H, step = 1.6, fins = 0, out = 1 } = {}) {
  b.span('frame', x - 0.04, z0, x + 0.04, z1, y, 0.05);
  b.span('frame', x - 0.04, z0, x + 0.04, z1, y + h - 0.05, 0.05);
  const n = Math.max(1, Math.round((z1 - z0) / step));
  for (let i = 0; i <= n; i++) {
    const z = z0 + (i * (z1 - z0)) / n;
    b.blk('frame', x, y, z, 0.08, h, 0.04);
    if (fins) b.blk('plaster', x + out * (fins / 2 + 0.05), y - 0.02, z, fins, h + 0.02, 0.09, { r: 0.015 });
  }
  b.span('glass', x - 0.012, z0, x + 0.012, z1, y + 0.05, h - 0.1);
}

function railingX(b, z, x0, x1, y = 0) {
  b.span('glass', x0, z - 0.01, x1, z + 0.01, y, 1.05);
  b.span('graphite', x0, z - 0.03, x1, z + 0.03, y + 1.05, 0.05);
}

function railingZ(b, x, z0, z1, y = 0) {
  b.span('glass', x - 0.01, z0, x + 0.01, z1, y, 1.05);
  b.span('graphite', x - 0.03, z0, x + 0.03, z1, y + 1.05, 0.05);
}

function at(b, x, z, ry, fn, y = 0) {
  b.push(x, y, z, ry);
  fn();
  b.pop();
}

/* ——— Люди ——— */

const CAST = {
  receptionist: { body: 'f', h: 1.66, skin: SKIN.warm, hair: ['bob', HAIR.brown], top: CLOTH.cream, bottom: CLOTH.graphite },
  waitingF: { body: 'f', h: 1.63, skin: SKIN.tan, hair: ['pony', HAIR.dark], top: CLOTH.oat, bottom: CLOTH.denim, shoes: CLOTH.sneaker },
  waitingM: { body: 'm', h: 1.78, skin: SKIN.light, hair: ['short', HAIR.light], top: CLOTH.slate, bottom: CLOTH.stone },
  cashier: { body: 'm', h: 1.75, skin: SKIN.warm, hair: ['short', HAIR.dark], top: CLOTH.graphite, bottom: CLOTH.stone },
  nurse: { body: 'f', h: 1.65, skin: SKIN.light, hair: ['bun', HAIR.chestnut], top: CLOTH.scrub, bottom: CLOTH.scrub, shoes: CLOTH.sneaker, short: true },
  stock: { body: 'm', h: 1.8, skin: SKIN.deep, hair: ['short', HAIR.dark], top: CLOTH.tan, bottom: CLOTH.charcoal },
  dentist: { body: 'm', h: 1.77, skin: SKIN.light, hair: ['short', HAIR.gray], top: CLOTH.scrub, coat: CLOTH.coat, bottom: CLOTH.graphite, shoes: CLOTH.sneaker },
  assistant: { body: 'f', h: 1.64, skin: SKIN.tan, hair: ['bun', HAIR.dark], top: CLOTH.scrubDeep, bottom: CLOTH.scrubDeep, shoes: CLOTH.sneaker, short: true },
  teamA: { body: 'f', h: 1.66, skin: SKIN.warm, hair: ['pony', HAIR.light], top: CLOTH.scrub, bottom: CLOTH.scrub, shoes: CLOTH.sneaker, short: true },
  teamB: { body: 'm', h: 1.76, skin: SKIN.tan, hair: ['short', HAIR.brown], top: CLOTH.scrub, coat: CLOTH.coat, bottom: CLOTH.graphite },
  teamC: { body: 'f', h: 1.68, skin: SKIN.light, hair: ['bob', HAIR.chestnut], top: CLOTH.slate, bottom: CLOTH.charcoal },
  manager: { body: 'f', h: 1.68, skin: SKIN.warm, hair: ['bun', HAIR.brown], top: CLOTH.charcoal, bottom: CLOTH.charcoal },
};

/* Пациентка, которая проходит путь от записи до оплаты. */
export const ALINA = { body: 'f', h: 1.65, skin: SKIN.light, hair: ['pony', HAIR.chestnut], top: CLOTH.sage, bottom: CLOTH.jeans, shoes: CLOTH.sneaker };

/* Прохожие в холле и коридорах. */
export const VISITORS = [
  { body: 'm', h: 1.79, skin: SKIN.warm, hair: ['short', HAIR.light], top: '#6f7a74', bottom: '#cbc3b5' },
  { body: 'f', h: 1.64, skin: SKIN.deep, hair: ['bob', HAIR.dark], top: CLOTH.clay, bottom: CLOTH.charcoal },
  { body: 'f', h: 1.66, skin: SKIN.light, hair: ['bun', HAIR.chestnut], top: CLOTH.scrub, bottom: CLOTH.scrub, shoes: CLOTH.sneaker, short: true },
];

function person(b, x, z, ry, spec, pose, opts) {
  at(b, x, z, ry, () => b.add('figure', personGeometry(spec, pose, opts)));
}

/* ——— Участок: подиум, ступени, навес, деревья ——— */
function buildSite(b) {
  b.span('plinth', -14.6, -9.6, 14.6, 10.9, -0.56, 0.56, { r: 0.06 });
  b.span('plinth', -7.0, 10.9, -2.8, 11.45, -0.56, 0.37, { r: 0.03 });
  b.span('plinth', -7.0, 11.45, -2.8, 12.0, -0.56, 0.18, { r: 0.03 });

  b.span('plaster', -7.7, 8.1, -2.1, 10.55, 2.78, 0.16, { r: 0.04 });
  b.blk('graphite', -7.45, 0, 10.3, 0.07, 2.78, 0.07);
  b.blk('graphite', -2.35, 0, 10.3, 0.07, 2.78, 0.07);

  at(b, -11.0, 9.75, 0, () => F.planter(b, 5.6, 0.8, 0.5));
  at(b, 3.2, 9.75, 0, () => F.planter(b, 4.6, 0.8, 0.5));
  at(b, 9.9, 9.75, 0, () => F.planter(b, 5.2, 0.8, 0.5));

  /* Пилон со знаком клиники у входа */
  b.blk('plaster', -8.55, 0, 10.35, 0.62, 2.3, 0.14, { r: 0.04 });
  b.place('glowSoft', b.geometry('totemDisc', () => new THREE.CylinderGeometry(0.17, 0.17, 0.02, 32)), -8.55, 1.85, 10.43, PI / 2, 0, 0);

  const g = -0.56;
  at(b, 16.2, 6.6, 0, () => F.tree(b, 5.6, 1.08), g);
  at(b, 16.6, -4.8, 0, () => F.tree(b, 4.6, 0.9), g);
  at(b, -16.3, -6.4, 0, () => F.tree(b, 5.2, 1.0), g);
  at(b, -16.0, 8.6, 0, () => F.tree(b, 4.2, 0.82), g);
  at(b, 15.4, 9.9, 0, () => F.shrub(b, 0.6), g);
  at(b, 16.9, 1.2, 0, () => F.shrub(b, 0.7), g);
  at(b, -16.6, 1.6, 0, () => F.shrub(b, 0.62), g);
  at(b, -15.4, -9.6, 0, () => F.shrub(b, 0.5), g);
}

/* ——— 1 этаж ——— */
function buildGround(b) {
  b.span('stone', X0, -1, 3, Z1, 0, 0.025);
  b.span('stone', X0, Z0, -8, -1, 0, 0.025);
  b.span('floor', -3, -1, X1, 1, 0, 0.025);
  b.span('floor', 3, 1, X1, Z1, 0, 0.025);
  b.span('floor', -8, Z0, X1, -1, 0, 0.025);

  /* Наружные стены и фасады */
  b.span('wall', X0, Z0, X1, Z0 + TE, 0, FACADE_H, { r: 0.03 });
  b.span('wall', X0, Z0 + TE, X0 + TE, Z1, 0, FACADE_H, { r: 0.03 });
  b.span('wall', X1 - TE, Z0 + TE, X1, -1, 0, FACADE_H, { r: 0.03 });
  b.span('cap', X0, Z0, X1, Z0 + TE, FACADE_H, 0.012);
  b.span('cap', X0, Z0 + TE, X0 + TE, Z1, FACADE_H, 0.012);
  b.span('cap', X1 - TE, Z0 + TE, X1, -1, FACADE_H, 0.012);
  glazingX(b, Z1, X0 + TE, X1, { step: 1.62 });
  glazingZ(b, X1, -1, Z1, { step: 1.5 });
  b.blk('graphite', -5.4, 0, Z1, 1.9, 2.3, 0.14, { r: 0.02 });
  b.blk('glass', -5.4, 0.04, Z1 + 0.09, 1.7, 2.2, 0.02);
  b.blk('steel', -5.45, 1.0, Z1 + 0.13, 0.03, 0.5, 0.03);
  b.blk('steel', -5.35, 1.0, Z1 + 0.13, 0.03, 0.5, 0.03);

  /* Перегородки */
  wallX(b, -1, -8, X1 - TE, { doors: [[-6.1, -5.0], [4.6, 5.8]] });
  wallX(b, 1, -3, X1, { doors: [[-0.6, 0.6], [4.0, 5.2]] });
  wallZ(b, 3, 1, Z1);
  wallZ(b, 2, Z0 + TE, -1);
  wallZ(b, -8, Z0 + TE, -1);

  /* Холл и регистратура */
  b.span('oak', -7.3, -0.92, -3.5, -0.88, 0.0, 2.4, { r: 0.01 });
  b.place('glowSoft', b.geometry('emblem', () => new THREE.CylinderGeometry(0.34, 0.34, 0.03, 40)), -5.4, 1.55, -0.86, PI / 2, 0, 0);
  b.place('graphite', b.geometry('emblemRing', () => new THREE.TorusGeometry(0.52, 0.018, 8, 64)), -5.4, 1.55, -0.85, 0, 0, 0);
  at(b, -5.4, 2.4, 0, () => F.receptionDesk(b, 3.2));
  person(b, -4.95, 1.66, 0, CAST.receptionist, 'counter');
  at(b, -6.58, 1.5, 0.45, () => F.officeChair(b, 'graphite'));

  at(b, -10.7, 4.6, 0, () => F.rug(b, 3.8, 3.2));
  at(b, -12.25, 4.6, PI / 2, () => F.sofa(b, 2.7, 'sage'));
  at(b, -9.15, 3.85, -PI / 2, () => F.armchair(b, 'linen'));
  at(b, -9.15, 5.45, -PI / 2, () => F.armchair(b, 'linen'));
  at(b, -10.75, 4.6, 0, () => F.roundTable(b, 0.46, 0.4));
  at(b, -10.75, 4.6, 0, () => F.plant(b, 0.42), 0.4);
  at(b, -12.25, 7.35, 0, () => F.tallPlant(b, 1.05));
  at(b, -12.2, 1.55, 0, () => F.tallPlant(b, 0.95));
  person(b, -12.2, 5.15, PI / 2, CAST.waitingF, 'sit', { seat: 0.53 });
  person(b, -9.27, 5.45, -PI / 2, CAST.waitingM, 'sit', { seat: 0.4 });

  /* Касса — открытая зона холла */
  at(b, 0.1, 4.6, -PI / 2, () => F.cashCounter(b, 2.8));
  person(b, 0.95, 4.35, -PI / 2, CAST.cashier, 'counter');
  at(b, 2.55, 2.6, -PI / 2, () => F.cabinetRun(b, 2.2, { upper: false }));
  b.blk('graphite', 2.45, 0, 6.3, 0.6, 1.1, 0.6, { r: 0.03 });
  at(b, 2.3, 7.35, 0, () => F.plant(b, 0.9));

  /* Процедурный кабинет */
  at(b, 8.2, 4.8, 0, () => F.treatmentCouch(b));
  at(b, 6.85, 4.0, 0, () => F.ivStand(b));
  at(b, 9.9, 3.5, 0, () => F.cart(b));
  at(b, 10.4, 1.45, 0, () => F.cabinetRun(b, 4.4, { sink: true }));
  at(b, 7.0, 5.95, 0, () => F.stool(b));
  person(b, 8.5, 5.62, PI, CAST.nurse, 'tablet');
  at(b, 12.3, 7.3, 0, () => F.tallPlant(b, 1.0));

  /* Склад */
  at(b, 4.1, -7.25, 0, () => F.shelving(b, 2.9, 2.15, 0.56, 4, 2));
  at(b, 7.1, -7.25, 0, () => F.shelving(b, 2.9, 2.15, 0.56, 4, 5));
  at(b, 10.1, -7.25, 0, () => F.shelving(b, 2.9, 2.15, 0.56, 4, 7));
  at(b, 7.6, -4.3, 0, () => F.shelving(b, 2.9, 1.8, 0.5, 4, 11));
  at(b, 10.6, -4.3, 0, () => F.shelving(b, 2.9, 1.8, 0.5, 4, 13));
  at(b, 7.6, -4.86, PI, () => F.shelving(b, 2.9, 1.8, 0.5, 4, 17));
  at(b, 10.6, -4.86, PI, () => F.shelving(b, 2.9, 1.8, 0.5, 4, 19));
  at(b, 3.9, -4.5, 0, () => F.pallet(b));
  at(b, 12.25, -2.1, -PI / 2, () => F.fridge(b));
  at(b, 4.2, -2.1, 0.3, () => F.cart(b));
  person(b, 5.6, -3.45, PI, CAST.stock, 'carry');

  /* Служебная и стерилизация */
  at(b, -3.0, -7.3, 0, () => F.cabinetRun(b, 6.0, { sink: true }));
  b.blk('graphite', -5.2, 0.92, -7.35, 0.62, 0.42, 0.46, { r: 0.03 });
  at(b, -3.2, -4.2, 0, () => F.desk(b, 1.7, 0.85, 'oak'));
  at(b, -3.6, -3.4, PI, () => F.chair(b, 'sage'));
  at(b, -2.8, -3.4, PI, () => F.chair(b, 'sage'));
  at(b, -3.6, -5.0, 0, () => F.chair(b, 'sage'));
  at(b, 1.55, -4.3, -PI / 2, () => F.lockerRow(b, 6));

  /* Лестница — монолитный марш */
  const steps = 17;
  const rise = STOREY / steps;
  const run = 5.3 / steps;
  for (let i = 0; i < steps; i++) {
    b.blk('plaster', -11.7, 0, -1.75 - (i + 0.5) * run, 1.8, (i + 1) * rise, run + 0.002, { r: 0.008 });
  }
  const railLen = Math.hypot(5.3, STOREY);
  b.place('graphite', b.geometry('rail', () => new THREE.BoxGeometry(0.05, 0.05, railLen)), -10.78, STOREY / 2 + 0.95, -1.75 - 2.65, Math.atan2(STOREY, 5.3), 0, 0);
  b.place('glass', b.geometry('railGlass', () => new THREE.BoxGeometry(0.02, 0.9, railLen)), -10.78, STOREY / 2 + 0.5, -1.75 - 2.65, Math.atan2(STOREY, 5.3), 0, 0);
  at(b, -8.55, -4.4, -PI / 2, () => F.bench(b, 2.0, 'oak'));
  at(b, -9.2, -7.2, 0, () => F.tallPlant(b, 1.1));
  at(b, -9.1, -2.0, 0, () => F.plant(b, 0.9));
}

/* ——— 2 этаж (локальный y = 0 — чистый пол этажа) ——— */
function buildUpper(b) {
  const o = 0.35;
  b.span('plaster', -8, Z0, X1 + o, Z1 + 0.45, -0.42, 0.42, { r: 0.04 });
  b.span('plaster', X0 - o, -1.5, -8, Z1 + 0.45, -0.42, 0.42, { r: 0.04 });
  b.span('plaster', X0 - o, Z0, -8, -7.15, -0.42, 0.42, { r: 0.03 });
  b.span('plaster', X0 - o, -7.15, -12.75, -1.5, -0.42, 0.42, { r: 0.03 });
  b.span('plaster', -10.65, -7.15, -8, -1.5, -0.42, 0.42, { r: 0.03 });

  b.span('floor', X0, 0, -3, Z1, 0, 0.025);
  b.span('stone', -3, 0, 4, Z1, 0, 0.025);
  b.span('oak', 4, 0, X1, Z1, 0, 0.025);
  b.span('floor', -8, -2, X1, 0, 0, 0.025);
  b.span('stone', X0, -1.5, -8, 0, 0, 0.025);
  b.span('stone', -10.65, -7.15, -8, -1.5, 0, 0.025);
  b.span('stone', X0, Z0, -8, -7.15, 0, 0.025);
  b.span('deck', -8, Z0, X1, -2, 0, 0.05);
  for (let x = -7.6; x < X1; x += 0.42) b.span('oakDeep', x, Z0 + 0.1, x + 0.012, -2.1, 0.05, 0.004);

  /* Фасады */
  b.span('wall', X0, Z0, X0 + TE, Z1, 0, FACADE_H, { r: 0.03 });
  b.span('wall', X0 + TE, Z0, -8, Z0 + TE, 0, FACADE_H, { r: 0.03 });
  b.span('cap', X0, Z0, X0 + TE, Z1, FACADE_H, 0.012);
  b.span('cap', X0 + TE, Z0, -8, Z0 + TE, FACADE_H, 0.012);
  glazingX(b, Z1, X0 + TE, X1, { step: 1.3, fins: 0.34, out: 1 });
  glazingZ(b, X1, -2, Z1, { step: 1.25, fins: 0.34, out: 1 });
  glazingX(b, -2, -8, 1.2, { step: 1.6 });
  glazingX(b, -2, 2.6, X1, { step: 1.6 });
  glazingZ(b, -8, Z0 + TE, -2, { step: 1.6 });
  railingX(b, Z0 + 0.05, -8, X1);
  railingZ(b, X1 - 0.05, Z0, -2);
  railingZ(b, -10.6, -7.15, -1.5);
  railingX(b, -1.5, -12.7, -10.6);

  /* Перегородки */
  wallX(b, 0, X0 + TE, X1, { doors: [[-6.6, -5.5], [-0.6, 0.5], [5.0, 6.1]] });
  wallZ(b, -3, 0, Z1);
  wallZ(b, 4, 0, Z1);

  /* Стоматология */
  at(b, -8.2, 4.4, 0, () => F.dentalUnit(b));
  at(b, -9.2, 0.45, 0, () => F.cabinetRun(b, 5.6, { sink: true }));
  at(b, -9.66, 4.12, 0, () => F.stool(b));
  person(b, -9.6, 4.15, 1.14, CAST.dentist, 'sitWork', { seat: 0.56 });
  person(b, -8.65, 3.68, -0.44, CAST.assistant, 'assist');
  b.blk('graphite', -5.0, 1.15, 0.12, 1.3, 0.8, 0.05, { r: 0.015 });
  b.blk('screen', -5.0, 1.19, 0.15, 1.2, 0.72, 0.01);
  b.blk('glowSoft', -5.3, 1.4, 0.16, 0.34, 0.28, 0.004, { r: 0.04 });
  b.blk('glowSoft', -4.75, 1.4, 0.16, 0.34, 0.28, 0.004, { r: 0.04 });
  at(b, -12.25, 7.3, 0, () => F.tallPlant(b, 1.0));
  at(b, -4.0, 7.2, -PI / 2, () => F.desk(b, 1.4, 0.7, 'oak'));
  at(b, -4.1, 7.2, -PI / 2, () => F.monitor(b, 0.5, 0.3), 0.75);

  /* Команда */
  at(b, 0.5, 4.6, 0, () => F.desk(b, 3.0, 1.15, 'oak'));
  for (const x of [-0.5, 0.5, 1.5]) {
    at(b, x, 3.75, 0, () => F.chair(b, 'sage'));
    at(b, x, 5.45, PI, () => F.chair(b, 'sage'));
  }
  person(b, -0.5, 3.75, 0, CAST.teamA, 'sitDesk', { seat: 0.49 });
  person(b, 1.5, 5.45, PI, CAST.teamB, 'sitDesk', { seat: 0.49 });
  at(b, -0.9, 0.45, 0, () => F.cabinetRun(b, 3.4, { sink: true }));
  b.blk('graphite', -2.3, 0.92, 0.36, 0.3, 0.38, 0.3, { r: 0.03 });
  at(b, 1.45, 0.5, 0, () => F.fridge(b));
  at(b, 3.88, 4.4, -PI / 2, () => F.scheduleBoard(b, 3.2, 1.3));
  person(b, 3.0, 3.75, 1.15, CAST.teamC, 'point');
  at(b, -2.5, 7.3, 0, () => F.plant(b, 0.85));

  /* Кабинет руководителя */
  at(b, 4.12, 4.2, PI / 2, () => F.reportWall(b, 2.8, 1.45));
  at(b, 9.3, 3.15, 0, () => F.desk(b, 2.2, 0.9, 'oak'));
  at(b, 8.85, 3.3, PI, () => F.monitor(b, 0.6, 0.36), 0.75);
  at(b, 9.75, 3.3, PI, () => F.monitor(b, 0.6, 0.36), 0.75);
  at(b, 9.3, 2.35, 0, () => F.officeChair(b, 'graphite'));
  person(b, 9.3, 2.3, 0, CAST.manager, 'sitDesk', { seat: 0.49 });
  at(b, 11.8, 6.3, 0, () => F.rug(b, 2.6, 2.2, 'linen'));
  at(b, 11.0, 6.7, PI * 0.8, () => F.armchair(b, 'sage'));
  at(b, 12.3, 5.7, -PI / 2, () => F.armchair(b, 'sage'));
  at(b, 11.7, 6.45, 0, () => F.roundTable(b, 0.34, 0.42));
  at(b, 11.3, 0.32, 0, () => F.bookshelf(b, 2.6, 1.9));
  at(b, 5.0, 7.3, 0, () => F.tallPlant(b, 1.05));
  at(b, 12.4, 1.2, 0, () => F.plant(b, 0.9));

  /* Площадка лестницы и коридор */
  at(b, -12.3, -0.6, 0, () => F.plant(b, 0.9));
  at(b, -9.0, -7.35, 0, () => F.tallPlant(b, 1.0));

  /* Терраса */
  at(b, -4.6, -7.4, 0, () => F.planter(b, 5.6, 0.7, 0.55));
  at(b, 3.6, -7.4, 0, () => F.planter(b, 5.6, 0.7, 0.55));
  at(b, 12.45, -5.0, PI / 2, () => F.planter(b, 4.6, 0.7, 0.55));
  at(b, -6.4, -4.4, 0, () => {
    b.blk('plaster', 0, 0.05, 0, 1.3, 0.6, 1.3, { r: 0.05 });
    F.tree(b, 3.4, 0.72);
  });
  at(b, 9.4, -4.6, 0, () => {
    b.blk('plaster', 0, 0.05, 0, 1.2, 0.6, 1.2, { r: 0.05 });
    F.tree(b, 3.1, 0.65);
  });
  at(b, -1.6, -4.7, 0, () => F.bench(b, 2.2, 'oak'), 0.05);
  at(b, 3.6, -4.7, 0, () => F.bench(b, 2.2, 'oak'), 0.05);
  at(b, 1.0, -4.6, 0, () => F.roundTable(b, 0.4, 0.45, 'plaster'), 0.05);
}

let glowTex = null;
/* Мягкое свечение у краёв кабинета, к центру — почти прозрачно. */
function glowTexture() {
  if (glowTex) return glowTex;
  const s = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d');
  g.fillStyle = 'rgba(190, 224, 178, 0.32)';
  g.fillRect(0, 0, s, s);
  const edge = (x0, y0, x1, y1) => {
    const grd = g.createLinearGradient(x0, y0, x1, y1);
    grd.addColorStop(0, 'rgba(150, 205, 150, 0.75)');
    grd.addColorStop(1, 'rgba(150, 205, 150, 0)');
    return grd;
  };
  const band = s * 0.2;
  g.fillStyle = edge(0, 0, band, 0);
  g.fillRect(0, 0, band, s);
  g.fillStyle = edge(s, 0, s - band, 0);
  g.fillRect(s - band, 0, band, s);
  g.fillStyle = edge(0, 0, 0, band);
  g.fillRect(0, 0, s, band);
  g.fillStyle = edge(0, s, 0, s - band);
  g.fillRect(0, s - band, s, band);
  glowTex = new THREE.CanvasTexture(cv);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

function makeHighlight(id, room, floorY) {
  const [x0, z0, x1, z1] = room.rect;
  const inset = 0.28;
  const w = x1 - x0 - inset * 2;
  const d = z1 - z0 - inset * 2;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const group = new THREE.Group();
  group.name = `highlight-${id}`;

  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({
      map: glowTexture(),
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  fill.rotation.x = -PI / 2;
  fill.position.set(cx, floorY + 0.04, cz);
  fill.renderOrder = 1;

  const pts = [
    new THREE.Vector3(cx - w / 2, floorY + 0.06, cz - d / 2),
    new THREE.Vector3(cx + w / 2, floorY + 0.06, cz - d / 2),
    new THREE.Vector3(cx + w / 2, floorY + 0.06, cz + d / 2),
    new THREE.Vector3(cx - w / 2, floorY + 0.06, cz + d / 2),
    new THREE.Vector3(cx - w / 2, floorY + 0.06, cz - d / 2),
  ];
  const outline = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineDashedMaterial({ color: '#4f7f5d', dashSize: 0.32, gapSize: 0.2, transparent: true, opacity: 0, toneMapped: false }),
  );
  outline.computeLineDistances();
  outline.renderOrder = 2;

  const [px, pz] = room.pin;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.46, 48),
    new THREE.MeshBasicMaterial({ color: '#4f7f5d', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
  );
  ring.rotation.x = -PI / 2;
  ring.position.set(px, floorY + 0.07, pz);
  ring.renderOrder = 3;

  group.add(fill, outline, ring);
  group.userData.setWeight = (wgt) => {
    fill.material.opacity = wgt;
    outline.material.opacity = 0.9 * wgt;
    ring.material.opacity = 0.85 * wgt;
    group.visible = wgt > 0.002;
  };
  group.userData.setWeight(0);
  return group;
}

export function buildClinic(materials) {
  const site = new Builder(materials);
  buildSite(site);
  const siteGroup = site.build('site');

  const ground = new Builder(materials);
  buildGround(ground);
  const f1 = ground.build('floor-1');

  const upper = new Builder(materials);
  buildUpper(upper);
  const f2Inner = upper.build('floor-2');
  const f2 = new THREE.Group();
  f2.name = 'floor-2-pivot';
  f2.add(f2Inner);

  const highlights = {};
  const pickables = [];
  for (const [id, room] of Object.entries(ROOMS)) {
    const parent = room.floor === 1 ? f1 : f2;
    const hl = makeHighlight(id, room, 0.0);
    parent.add(hl);
    highlights[id] = hl;

    const [x0, z0, x1, z1] = room.rect;
    const pick = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshBasicMaterial({ visible: false }));
    pick.rotation.x = -PI / 2;
    pick.position.set((x0 + x1) / 2, 0.08, (z0 + z1) / 2);
    pick.userData.room = id;
    pick.userData.floor = room.floor;
    parent.add(pick);
    pickables.push(pick);
  }

  /* Алина — пациентка, которая проходит путь от записи до оплаты. */
  const alinaActor = createActor(ALINA, materials.figure);
  const alina = new THREE.Group();
  alina.name = 'alina';
  alina.add(alinaActor.mesh);
  alina.visible = false;
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.5, 40),
    new THREE.MeshBasicMaterial({ color: '#7fae86', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }),
  );
  halo.rotation.x = -PI / 2;
  halo.renderOrder = 3;
  alina.add(halo);

  /* Пунктирные направляющие между этажами в разнесённом виде. */
  const guideGeo = new THREE.BufferGeometry();
  guideGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(8 * 3), 3));
  const guides = new THREE.LineSegments(
    guideGeo,
    new THREE.LineDashedMaterial({ color: '#59605b', dashSize: 0.22, gapSize: 0.18, transparent: true, opacity: 0.45 }),
  );
  guides.frustumCulled = false;

  return { siteGroup, f1, f2, f2Inner, highlights, pickables, alina, alinaActor, halo, guides };
}

export function makeWalker(materials, index) {
  return createActor(VISITORS[index % VISITORS.length], materials.figure);
}
