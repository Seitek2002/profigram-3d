/* Контуры зубов для схемы в карте пациента (вид на жевательную поверхность). */

const KINDS = [
  ['incisor', 1],
  ['incisor', 0.85],
  ['canine', 0.93],
  ['premolar', 0.94],
  ['premolar', 1],
  ['molar', 1.12],
  ['molar', 1.02],
  ['thirdMolar', 0.95],
];

const SHAPES = {
  incisor: {
    outline: 'M4 9 Q4 6 8 6 Q16 3 24 6 Q28 6 28 10 Q27 13 23 17 Q22 20 20 24 Q16 29 12 24 Q10 20 9 17 Q5 14 4 9Z',
    creases: 'M8 10 Q16 13 24 10 M13 16 Q16 19 19 16',
  },
  canine: {
    outline: 'M4 13 Q5 10 11 7 L15 4 Q16 3 18 5 L23 8 Q29 11 28 15 Q26 20 21 23 Q16 28 11 24 Q5 20 4 13Z',
    creases: 'M9 14 Q14 11 16 8 Q18 11 23 14 M16 8 Q14 17 17 22',
  },
  premolar: {
    outline:
      'M4 15 Q3 10 7 7 Q11 3 16 6 Q22 3 26 8 Q30 13 27 18 Q28 23 23 26 Q18 29 15 26 Q9 29 5 23 Q3 20 4 15Z',
    creases: 'M8 15 Q12 13 16 16 Q20 18 24 16 M17 8 Q14 13 16 16 Q13 22 16 25 M10 11 L12 13 M21 19 L23 22',
  },
  molar: {
    outline:
      'M3 11 Q2 6 7 5 Q10 2 15 5 Q20 2 23 5 Q29 4 29 10 Q31 14 28 17 Q31 21 27 25 Q24 29 19 27 Q15 30 12 27 Q6 29 3 24 Q1 20 4 16 Q2 14 3 11Z',
    creases:
      'M6 12 Q11 10 15 16 Q20 12 25 13 M14 7 Q11 11 15 16 Q16 22 14 25 M15 16 Q11 17 8 20 M15 16 Q20 18 23 24 M22 7 Q21 11 19 13',
  },
  thirdMolar: {
    outline:
      'M4 11 Q3 6 9 5 Q14 3 17 6 Q24 3 27 10 Q30 14 27 19 Q27 25 22 26 Q19 29 15 26 Q9 29 6 24 Q2 21 5 17 Q2 15 4 11Z',
    creases: 'M8 12 Q13 10 16 16 Q21 12 24 14 M15 8 Q15 12 16 16 Q13 20 10 22 M16 16 Q18 21 21 23',
  },
};

/* Цвета: светлая эмаль, контур, бороздки. План лечения — тёплый, выполнено — шалфей. */
const PALETTE = {
  normal: ['#fffffd', '#e8e7e2', '#7b807c', '#a5a9a4'],
  plan: ['#fff9ec', '#efd5a4', '#99702f', '#b78f55'],
  done: ['#f7fbf4', '#c6ddbc', '#3d6b50', '#6d9a79'],
};

const cache = new Map();
const path = (d) => {
  if (!cache.has(d)) cache.set(d, new Path2D(d));
  return cache.get(d);
};

export function drawTooth(canvas, number, state) {
  const g = canvas.getContext('2d');
  if (!g) return;
  const [kind, scale] = KINDS[(number % 10) - 1];
  const { outline, creases } = SHAPES[kind];
  const [top, bottom, line, crease] = PALETTE[state];
  const size = canvas.width;
  g.setTransform(1, 0, 0, 1, 0, 1);
  g.clearRect(0, -1, size, size + 1);
  g.translate(size / 2, size / 2);
  g.scale((size * scale) / 34, (size * scale) / 34);
  g.translate(-16, -16);
  const fill = g.createLinearGradient(7, 5, 27, 28);
  fill.addColorStop(0, top);
  fill.addColorStop(0.3, top);
  fill.addColorStop(1, bottom);
  const shape = path(outline);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.fillStyle = fill;
  g.fill(shape);
  g.strokeStyle = line;
  g.lineWidth = 1.15;
  g.stroke(shape);
  g.strokeStyle = crease;
  g.lineWidth = 0.92;
  g.stroke(path(creases));
}
