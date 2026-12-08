/*
 * Мебель и детали интерьера. Каждая функция строит предмет в локальной системе
 * координат строителя: начало — центр предмета на полу, «лицо» смотрит в +z.
 * Расставляем так: b.push(x, y, z, ry); sofa(b); b.pop();
 */

import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PI = Math.PI;

export function sofa(b, len = 2.2, mat = 'sage') {
  b.blk(mat, 0, 0.1, 0.02, len, 0.3, 0.84, { r: 0.07, seg: 2 });
  b.blk(mat, 0, 0.1, -0.33, len, 0.72, 0.2, { r: 0.08, seg: 2 });
  b.blk(mat, -len / 2 + 0.1, 0.1, 0.02, 0.2, 0.52, 0.84, { r: 0.08, seg: 2 });
  b.blk(mat, len / 2 - 0.1, 0.1, 0.02, 0.2, 0.52, 0.84, { r: 0.08, seg: 2 });
  const cushion = (len - 0.44) / 2;
  b.blk(mat, -cushion / 2 - 0.01, 0.4, 0.06, cushion, 0.13, 0.62, { r: 0.06, seg: 2 });
  b.blk(mat, cushion / 2 + 0.01, 0.4, 0.06, cushion, 0.13, 0.62, { r: 0.06, seg: 2 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.blk('graphite', sx * (len / 2 - 0.12), 0, sz * 0.32, 0.05, 0.1, 0.05);
}

export function armchair(b, mat = 'linen') {
  b.blk(mat, 0, 0.12, 0.03, 0.78, 0.28, 0.74, { r: 0.08, seg: 2 });
  b.blk(mat, 0, 0.12, -0.28, 0.78, 0.62, 0.18, { r: 0.08, seg: 2 });
  b.blk(mat, -0.34, 0.12, 0.03, 0.12, 0.46, 0.74, { r: 0.05, seg: 2 });
  b.blk(mat, 0.34, 0.12, 0.03, 0.12, 0.46, 0.74, { r: 0.05, seg: 2 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.blk('oakDeep', sx * 0.3, 0, sz * 0.27, 0.05, 0.12, 0.05);
}

export function roundTable(b, r = 0.5, h = 0.42, top = 'oak') {
  b.cyl(top, 0, h - 0.05, 0, r, r, 0.05, 32);
  b.cyl('graphite', 0, 0, 0, 0.05, 0.05, h - 0.05, 12);
  b.cyl('graphite', 0, 0, 0, r * 0.5, r * 0.5, 0.03, 20);
}

export function rug(b, w, d, mat = 'linen') {
  b.blk(mat, 0, 0.01, 0, w, 0.018, d, { r: 0.008 });
}

export function plant(b, size = 1, pot = 'ceramic') {
  b.cyl(pot, 0, 0, 0, 0.24 * size, 0.19 * size, 0.46 * size, 20);
  b.ball('leafDeep', 0, 0.78 * size, 0, 0.34 * size, 14);
  b.ball('leaf', 0.13 * size, 0.98 * size, 0.08 * size, 0.27 * size, 14);
  b.ball('leafLight', -0.1 * size, 1.08 * size, -0.06 * size, 0.22 * size, 14);
}

export function tallPlant(b, size = 1) {
  b.cyl('ceramic', 0, 0, 0, 0.26 * size, 0.22 * size, 0.55 * size, 20);
  b.cyl('oakDeep', 0, 0.5 * size, 0, 0.025, 0.03, 0.9 * size, 8);
  b.ball('leaf', 0.05, 1.45 * size, 0.04, 0.38 * size, 14, 1.25);
  b.ball('leafLight', -0.12, 1.75 * size, -0.05, 0.28 * size, 14, 1.2);
}

export function monitor(b, w = 0.56, h = 0.34) {
  b.blk('graphite', 0, 0, 0, 0.18, 0.02, 0.14, { r: 0.006 });
  b.blk('graphite', 0, 0.02, -0.02, 0.04, 0.2, 0.03);
  b.blk('screen', 0, 0.16, 0, w, h, 0.03, { r: 0.008 });
}

export function officeChair(b, mat = 'graphite') {
  b.cyl('graphite', 0, 0, 0, 0.28, 0.28, 0.03, 5);
  b.cyl('steel', 0, 0.03, 0, 0.03, 0.03, 0.36, 8);
  b.blk(mat, 0, 0.4, 0, 0.5, 0.09, 0.48, { r: 0.04, seg: 2 });
  b.blk(mat, 0, 0.48, -0.24, 0.46, 0.5, 0.07, { r: 0.04, seg: 2 });
}

export function chair(b, mat = 'sage') {
  b.blk(mat, 0, 0.43, 0, 0.44, 0.06, 0.44, { r: 0.03, seg: 2 });
  b.blk(mat, 0, 0.49, -0.2, 0.44, 0.38, 0.05, { r: 0.025, seg: 2 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.blk('graphite', sx * 0.19, 0, sz * 0.19, 0.03, 0.43, 0.03);
}

export function stool(b) {
  b.cyl('graphite', 0, 0, 0, 0.24, 0.24, 0.03, 5);
  b.cyl('steel', 0, 0.03, 0, 0.025, 0.025, 0.46, 8);
  b.cyl('sage', 0, 0.48, 0, 0.21, 0.21, 0.08, 20);
}

export function desk(b, w = 1.8, d = 0.8, top = 'oak') {
  b.blk(top, 0, 0.71, 0, w, 0.04, d, { r: 0.012 });
  b.blk('plaster', -w / 2 + 0.04, 0, 0, 0.05, 0.71, d - 0.08);
  b.blk('plaster', w / 2 - 0.04, 0, 0, 0.05, 0.71, d - 0.08);
  b.blk('plaster', 0, 0.35, -d / 2 + 0.06, w - 0.1, 0.36, 0.02);
}

/* Стойка регистратуры: деревянный фасад к посетителям, белая столешница. */
export function receptionDesk(b, len = 3.2) {
  b.blk('oak', 0, 0, 0.12, len, 1.0, 0.16, { r: 0.03 });
  b.blk('plaster', 0, 1.0, 0.06, len + 0.08, 0.05, 0.38, { r: 0.012 });
  b.blk('plaster', 0, 0, -0.18, len - 0.1, 0.74, 0.5, { r: 0.01 });
  b.blk('plaster', 0, 0.74, -0.22, len - 0.06, 0.035, 0.62, { r: 0.01 });
  for (const sx of [-1, 1]) b.blk('oak', sx * (len / 2 - 0.08), 0, -0.24, 0.16, 1.0, 0.64, { r: 0.03 });
  /* Мониторы повёрнуты экраном к сотруднику, подставкой к посетителям. */
  b.push(-0.7, 0.775, -0.3, PI);
  monitor(b, 0.5, 0.3);
  b.pop();
  b.push(0.75, 0.775, -0.3, PI);
  monitor(b, 0.5, 0.3);
  b.pop();
}

export function cashCounter(b, len = 2.6) {
  b.blk('oak', 0, 0, 0.12, len, 1.0, 0.16, { r: 0.03 });
  b.blk('plaster', 0, 1.0, 0.04, len + 0.08, 0.05, 0.4, { r: 0.012 });
  b.blk('plaster', 0, 0, -0.2, len - 0.06, 0.74, 0.52, { r: 0.01 });
  b.blk('plaster', 0, 0.74, -0.24, len, 0.035, 0.6, { r: 0.01 });
  b.push(-0.55, 0.775, -0.3, 0);
  monitor(b, 0.48, 0.3);
  b.pop();
  b.blk('graphite', 0.6, 0.775, -0.25, 0.12, 0.05, 0.2, { r: 0.015 });
  b.blk('screen', 0.6, 0.825, -0.28, 0.1, 0.01, 0.1);
  b.blk('graphite', 0.25, 1.05, 0.1, 0.1, 0.035, 0.17, { r: 0.012 });
}

export function cabinetRun(b, len, { sink = false, top = 'ceramic', upper = true } = {}) {
  b.blk('plaster', 0, 0.08, 0, len, 0.8, 0.58, { r: 0.012 });
  b.blk('graphite', 0, 0, 0.04, len - 0.04, 0.08, 0.5);
  b.blk(top, 0, 0.88, 0.01, len + 0.02, 0.04, 0.62, { r: 0.01 });
  const doors = Math.max(1, Math.round(len / 0.6));
  for (let i = 1; i < doors; i++) b.blk('wallCut', -len / 2 + (i * len) / doors, 0.12, 0.292, 0.008, 0.7, 0.004);
  if (sink) {
    b.blk('steel', len * 0.22, 0.9, 0.02, 0.46, 0.022, 0.36, { r: 0.01 });
    b.cyl('steel', len * 0.22, 0.92, -0.2, 0.015, 0.015, 0.26, 8);
  }
  if (upper) b.blk('plaster', 0, 1.55, -0.12, len, 0.66, 0.34, { r: 0.012 });
}

export function treatmentCouch(b) {
  b.blk('graphite', 0, 0, 0, 0.5, 0.08, 0.36, { r: 0.02 });
  b.blk('steel', 0, 0.08, 0, 0.14, 0.38, 0.14);
  b.blk('plaster', 0, 0.46, 0, 1.9, 0.12, 0.7, { r: 0.04, seg: 2 });
  b.blk('sage', 0.08, 0.58, 0, 1.6, 0.08, 0.66, { r: 0.04, seg: 2 });
  b.place('sage', b.geometry('couchHead', () => roundedSlab(0.5, 0.08, 0.66)), -0.78, 0.72, 0, 0, 0, -0.38);
}

function roundedSlab(w, h, d) {
  return new RoundedBoxGeometry(w, h, d, 2, 0.035);
}

export function ivStand(b) {
  b.cyl('graphite', 0, 0, 0, 0.24, 0.24, 0.03, 5);
  b.cyl('steel', 0, 0.03, 0, 0.018, 0.018, 1.75, 8);
  b.blk('steel', 0, 1.76, 0, 0.36, 0.02, 0.02);
  b.blk('glowSoft', 0.12, 1.5, 0, 0.1, 0.22, 0.05, { r: 0.02 });
}

export function cart(b) {
  b.blk('plaster', 0, 0.1, 0, 0.62, 0.7, 0.46, { r: 0.02 });
  b.blk('steel', 0, 0.8, 0, 0.66, 0.025, 0.5, { r: 0.008 });
  for (let i = 0; i < 3; i++) b.blk('wallCut', 0, 0.22 + i * 0.2, 0.232, 0.56, 0.006, 0.004);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl('graphite', sx * 0.26, 0, sz * 0.18, 0.04, 0.04, 0.1, 10);
}

export function shelving(b, len = 2.6, h = 2.1, depth = 0.56, rows = 4, seed = 1) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.blk('graphite', sx * (len / 2 - 0.02), 0, sz * (depth / 2 - 0.02), 0.04, h, 0.04);
  let rnd = seed * 9301 + 49297;
  const rand = () => {
    rnd = (rnd * 9301 + 49297) % 233280;
    return rnd / 233280;
  };
  for (let r = 0; r < rows; r++) {
    const y = 0.12 + (r * (h - 0.2)) / (rows - 1);
    b.blk('plaster', 0, y, 0, len - 0.04, 0.03, depth - 0.02);
    if (r === rows - 1) continue;
    let x = -len / 2 + 0.1;
    while (x < len / 2 - 0.3) {
      const w = 0.28 + rand() * 0.3;
      const bh = 0.2 + rand() * 0.22;
      const mat = rand() > 0.78 ? 'sage' : rand() > 0.45 ? 'linen' : 'ceramic';
      if (x + w > len / 2 - 0.08) break;
      b.blk(mat, x + w / 2, y + 0.03, 0, w - 0.04, bh, depth - 0.12, { r: 0.012 });
      x += w + 0.02;
    }
  }
}

export function fridge(b) {
  b.blk('ceramic', 0, 0, 0, 0.7, 1.9, 0.66, { r: 0.03 });
  b.blk('glass', 0, 0.15, 0.335, 0.6, 1.6, 0.01);
  b.blk('steel', 0.26, 0.9, 0.35, 0.03, 0.5, 0.03);
}

export function pallet(b) {
  b.blk('oakDeep', 0, 0, 0, 1.2, 0.14, 1.0);
  const boxes = [
    [-0.3, 0.14, -0.24, 0.56, 0.42, 0.46],
    [0.3, 0.14, -0.24, 0.56, 0.42, 0.46],
    [-0.3, 0.14, 0.24, 0.56, 0.42, 0.46],
    [0.3, 0.14, 0.24, 0.56, 0.42, 0.46],
    [-0.15, 0.56, 0, 0.56, 0.36, 0.46],
  ];
  for (const [x, y, z, w, h, d] of boxes) b.blk('linen', x, y, z, w, h, d, { r: 0.015 });
}

/* Стоматологическая установка: спинка откинута на 30°, сиденье и подножка
   повторяют положение тела пациента; светильник висит над изголовьем. */
export function dentalUnit(b) {
  b.blk('plaster', 0.1, 0, 0, 1.0, 0.12, 0.62, { r: 0.04, seg: 2 });
  b.blk('plaster', 0.08, 0.12, 0, 0.36, 0.3, 0.36, { r: 0.08, seg: 2 });
  b.place('sage', b.geometry('dentSeat', () => new RoundedBoxGeometry(0.5, 0.11, 0.6, 2, 0.05)), -0.06, 0.52, 0, 0, 0, 0.16);
  b.place('sage', b.geometry('dentBack', () => new RoundedBoxGeometry(0.7, 0.11, 0.58, 2, 0.05)), -0.55, 0.7, 0, 0, 0, -0.5);
  b.place('sage', b.geometry('dentHead', () => new RoundedBoxGeometry(0.27, 0.09, 0.3, 2, 0.04)), -0.99, 0.92, 0, 0, 0, -0.3);
  b.place('sage', b.geometry('dentLeg', () => new RoundedBoxGeometry(0.62, 0.1, 0.52, 2, 0.045)), 0.48, 0.41, 0, 0, 0, -0.41);
  b.cyl('plaster', 0.3, 0, -0.62, 0.17, 0.2, 0.72, 20);
  b.cyl('ceramic', 0.3, 0.72, -0.62, 0.16, 0.1, 0.12, 20);
  b.cyl('steel', 0.62, 0, 0.52, 0.03, 0.03, 0.82, 8);
  b.blk('plaster', 0.4, 0.82, 0.62, 0.62, 0.06, 0.4, { r: 0.02 });
  b.blk('graphite', 0.4, 0.88, 0.62, 0.5, 0.02, 0.3);
  b.cyl('steel', -1.32, 0, 0.5, 0.035, 0.035, 2.12, 8);
  b.blk('steel', -1.03, 2.06, 0.25, 0.8, 0.04, 0.05, { ry: 0.71 });
  b.blk('plaster', -0.74, 1.84, 0.0, 0.42, 0.14, 0.26, { r: 0.05, seg: 2 });
  b.blk('glow', -0.74, 1.82, 0.0, 0.32, 0.02, 0.16, { r: 0.008 });
  b.cyl('steel', -0.74, 1.97, 0.0, 0.02, 0.02, 0.12, 6);
}

export function lockerRow(b, count = 4) {
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 0.5;
    b.blk(i % 3 === 1 ? 'sage' : 'plaster', x, 0.06, 0, 0.47, 1.9, 0.5, { r: 0.015 });
    b.blk('graphite', x + 0.16, 1.0, 0.252, 0.02, 0.14, 0.01);
  }
  b.blk('graphite', 0, 0, 0.02, count * 0.5, 0.06, 0.44);
}

/* Доска смен: сетка блоков, как в графике команды. */
export function scheduleBoard(b, w = 3.0, h = 1.3) {
  b.blk('ceramic', 0, 0.9, 0, w, h, 0.04, { r: 0.015 });
  const cols = 7;
  const rows = 4;
  const cw = (w - 0.3) / cols;
  const rh = (h - 0.26) / rows;
  const pattern = [
    [1, 1, 0, 1, 1, 0, 2],
    [0, 1, 1, 2, 1, 1, 0],
    [1, 2, 1, 1, 0, 1, 1],
    [2, 0, 1, 1, 1, 2, 0],
  ];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = pattern[r][c];
      if (!v) continue;
      b.blk(v === 2 ? 'sageDeep' : 'sage', -w / 2 + 0.15 + cw * (c + 0.5), 0.9 + 0.13 + rh * r + 0.03, 0.03, cw - 0.05, rh - 0.07, 0.015);
    }
  }
}

/* Настенный экран с отчётом: столбики графика светятся. */
export function reportWall(b, w = 2.6, h = 1.4) {
  b.blk('graphite', 0, 0.85, 0, w + 0.06, h + 0.06, 0.06, { r: 0.02 });
  b.blk('screen', 0, 0.88, 0.035, w, h, 0.01);
  const bars = [0.35, 0.5, 0.42, 0.66, 0.58, 0.8, 0.7, 0.92];
  const bw = (w - 0.5) / bars.length;
  bars.forEach((v, i) => {
    b.blk(i === bars.length - 1 ? 'glow' : 'glowSoft', -w / 2 + 0.25 + bw * (i + 0.5), 0.88 + 0.18, 0.045, bw * 0.5, (h - 0.45) * v, 0.006);
  });
  b.blk('glowSoft', -w / 2 + 0.55, 0.88 + h - 0.2, 0.045, 0.6, 0.05, 0.006);
}

export function bookshelf(b, w = 1.8, h = 1.9) {
  b.blk('oak', 0, 0, 0, w, h, 0.36, { r: 0.012 });
  for (let i = 1; i < 4; i++) b.blk('plaster', 0, (i * h) / 4 - 0.02, 0.01, w - 0.08, 0.03, 0.34);
  const items = [
    [-0.5, 0.06, 0.34, 0.3],
    [0.2, 0.06, 0.5, 0.24],
    [-0.3, h / 4 + 0.02, 0.6, 0.28],
    [0.45, h / 4 + 0.02, 0.3, 0.32],
    [0.0, h / 2 + 0.02, 0.8, 0.26],
  ];
  for (const [x, y, ww, hh] of items) b.blk('linen', x, y, 0.02, ww, hh, 0.26, { r: 0.01 });
}

export function bench(b, len = 1.8, mat = 'oak') {
  b.blk(mat, 0, 0.4, 0, len, 0.06, 0.42, { r: 0.015 });
  b.blk('graphite', -len / 2 + 0.15, 0, 0, 0.05, 0.4, 0.36);
  b.blk('graphite', len / 2 - 0.15, 0, 0, 0.05, 0.4, 0.36);
}

export function planter(b, len = 2.4, depth = 0.6, h = 0.55) {
  b.blk('plaster', 0, 0, 0, len, h, depth, { r: 0.03 });
  b.blk('leaf', 0, h - 0.05, 0, len - 0.12, 0.44, depth - 0.1, { r: 0.17, seg: 3 });
}

/* Дерево как на архитектурных макетах: тонкий ствол, крона из нескольких объёмов. */
export function tree(b, h = 4.6, s = 1) {
  b.cyl('trunk', 0, 0, 0, 0.045, 0.085, h * 0.62, 8);
  const crown = [
    [0, 0.64, 0, 1.0, 'leafDeep'],
    [0.6, 0.7, 0.28, 0.76, 'leaf'],
    [-0.55, 0.73, -0.18, 0.74, 'leaf'],
    [0.12, 0.8, -0.5, 0.68, 'leafLight'],
    [-0.2, 0.86, 0.45, 0.64, 'leaf'],
    [0.22, 0.95, 0.08, 0.6, 'leafLight'],
  ];
  for (const [x, y, z, r, m] of crown) b.ball(m, x * s, h * y, z * s, r * s, 18);
}

export function shrub(b, r = 0.55) {
  b.ball('leafDeep', 0, r * 0.7, 0, r, 14, 0.8);
  b.ball('leaf', r * 0.5, r * 0.6, r * 0.3, r * 0.62, 12, 0.85);
}
