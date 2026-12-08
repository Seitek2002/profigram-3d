/* Главы презентации и ракурсы камеры для каждой из них.
   target — точка внимания в локальных координатах этажа, radius — сколько метров вокруг неё
   должно поместиться в свободную часть экрана, lift — насколько приподнят второй этаж.
   az и el — с какой стороны и под каким углом смотрит камера (az 0 — с фасада, 90 — с востока),
   fov — угол объектива: в кабинетах шире, чтобы чувствовалась глубина. У каждой главы свой ракурс,
   поэтому переход между ними — облёт здания, а не сдвиг одной и той же картинки. */

const PI = Math.PI;

export const CHAPTERS = [
  { id: 'opening', room: null },
  { id: 'reception', room: 'reception' },
  { id: 'doctor', room: 'doctor' },
  { id: 'procedures', room: 'procedures' },
  { id: 'finance', room: 'finance' },
  { id: 'stock', room: 'stock' },
  { id: 'team', room: 'team' },
  { id: 'reports', room: 'reports' },
  { id: 'discussion', room: null },
];

export const ROOM_CHAPTER = Object.fromEntries(
  CHAPTERS.map((c, i) => [c.room, i]).filter(([room]) => room),
);

export function makeShots({ phone, wide }) {
  return [
    /* Общий план: клиника целиком, второй этаж чуть приподнят. */
    {
      layout: 'hero',
      floor: 1,
      target: [0, 2.3, 0.4],
      az: 36,
      el: 31,
      radius: phone ? 15 : 17.4,
      lift: 4.8,
      drift: phone ? 0 : 1,
      alina: { floor: 1, pose: 'stand', x: -5.4, z: 6.2, ry: PI },
    },
    /* Регистратура — взгляд входящего пациента: через стеклянный фасад, на уровне человека. */
    {
      layout: 'chapter',
      floor: 1,
      target: [-6.0, 1.0, 2.8],
      az: -28,
      el: 26,
      fov: 34,
      radius: 5.6,
      lift: 40,
      room: 'reception',
      alina: { floor: 1, pose: 'stand', x: -5.4, z: 3.3, ry: PI },
    },
    /* Стоматология — крупно, со стороны врача: видно лица врача, ассистента и Алины в кресле. */
    {
      layout: 'chapter',
      floor: 2,
      target: [-8.7, 0.9, 4.1],
      az: 64,
      el: 38,
      fov: 34,
      radius: 3.3,
      lift: 0,
      room: 'doctor',
      alina: { floor: 2, pose: 'dental', x: -8.2, z: 4.4, ry: PI / 2 },
    },
    /* Процедурный — снаружи, сквозь восточную стеклянную стену; за ним виден холл. */
    {
      layout: 'chapter',
      floor: 1,
      target: [7.9, 0.9, 4.5],
      az: 100,
      el: 23,
      fov: 34,
      radius: 3.5,
      lift: 40,
      room: 'procedures',
      alina: { floor: 1, pose: 'couch', x: 8.2, z: 4.8, ry: PI / 2 },
    },
    /* Касса — низко и в профиль: Алина и кассир лицом друг к другу. */
    {
      layout: 'chapter',
      floor: 1,
      target: [0.0, 1.0, 4.6],
      az: 8,
      el: 20,
      fov: 36,
      radius: 3.4,
      lift: 40,
      room: 'finance',
      alina: { floor: 1, pose: 'stand', x: -0.85, z: 4.6, ry: PI / 2 },
    },
    /* Склад — почти сверху, ряды стеллажей уходят по диагонали. */
    {
      layout: 'chapter',
      floor: 1,
      target: [7.4, 0.6, -4.6],
      az: -26,
      el: 60,
      fov: 30,
      radius: 4.4,
      lift: 40,
      room: 'stock',
    },
    /* Команда — из угла, на доску расписания и стол планёрки. */
    {
      layout: 'chapter',
      floor: 2,
      target: [1.2, 0.9, 4.3],
      az: -48,
      el: 34,
      fov: 32,
      radius: 3.6,
      lift: 0,
      room: 'team',
    },
    /* Руководитель — с другой стороны здания: стена с отчётами за рабочим столом. */
    {
      layout: 'chapter',
      floor: 2,
      target: [8.4, 0.9, 3.8],
      az: 60,
      el: 30,
      fov: 32,
      radius: 4.0,
      lift: 0,
      room: 'reports',
    },
    /* Финал — собранное здание с другой стороны, от входа. */
    {
      layout: 'finale',
      floor: 1,
      target: wide ? [0.75, 2.0, 0.1] : [0, 2.0, 0.4],
      az: -32,
      el: 28,
      fov: 24,
      radius: phone ? 15 : wide ? 16 : 16.5,
      lift: 0,
      drift: phone ? 0 : 1,
      alina: { floor: 1, pose: 'stand', x: -4.6, z: 9.4, ry: PI * 0.15 },
    },
  ];
}
