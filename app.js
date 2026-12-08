'use strict';

const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('#site-nav');

function setMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  menuToggle.querySelector('use').setAttribute('href', open ? '#icon-x' : '#icon-menu-2');
  siteNav.toggleAttribute('data-open', open);
}

menuToggle.addEventListener('click', () => setMenu(!siteNav.hasAttribute('data-open')));
siteNav.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && siteNav.hasAttribute('data-open')) {
    setMenu(false);
    menuToggle.focus();
  }
});
window.matchMedia('(max-width: 1080px)').addEventListener('change', () => setMenu(false));

function activateTab(tab) {
  const tabs = tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]');
  for (const item of tabs) {
    const active = item === tab;
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
  }
}

for (const button of document.querySelectorAll('[data-demo-tab]')) {
  button.addEventListener('click', () => {
    const tab = document.getElementById(button.dataset.demoTab);
    activateTab(tab);
    document.getElementById(tab.getAttribute('aria-controls')).focus();
  });
}

function applyDemoStatus(element, label, style = '') {
  element.textContent = label;
  element.className = style ? `status ${style}` : 'status';
}

for (const tablist of document.querySelectorAll('[data-tabs]')) {
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const vertical = tablist.getAttribute('aria-orientation') === 'vertical';
  const nextKey = vertical ? 'ArrowDown' : 'ArrowRight';
  const previousKey = vertical ? 'ArrowUp' : 'ArrowLeft';

  tablist.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) activateTab(tab);
  });
  tablist.addEventListener('keydown', (event) => {
    const current = tabs.indexOf(event.target);
    if (current === -1) return;

    let next;
    if (event.key === nextKey) next = (current + 1) % tabs.length;
    if (event.key === previousKey) next = (current - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next === undefined) return;

    event.preventDefault();
    activateTab(tabs[next]);
    tabs[next].focus();
  });
}

const positions = [
  [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28],
  [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38],
];
// From the midline to the back of the upper right quadrant, in chart coordinates.
// The other three quadrants mirror it. Label offsets point towards the inside of the arch.
const arch = [
  [144, 27, 4, 3, 79], [114, 31, 15, 23, 76], [88, 40, 27, 41, 68],
  [66, 55, 41, 57, 58], [48, 75, 54, 69, 43], [35, 99, 67, 78, 27],
  [27, 125, 80, 83, 12], [27, 153, 87, 83, 0],
];
const toothKinds = [
  ['Центральный резец', 'incisor', 1], ['Боковой резец', 'incisor', .85],
  ['Клык', 'canine', .93], ['Первый премоляр', 'premolar', .94],
  ['Второй премоляр', 'premolar', 1], ['Первый моляр', 'molar', 1.12],
  ['Второй моляр', 'molar', 1.02], ['Третий моляр', 'thirdMolar', .95],
];
const crowns = {
  incisor: {
    outline: 'M4 9 Q4 6 8 6 Q16 3 24 6 Q28 6 28 10 Q27 13 23 17 Q22 20 20 24 Q16 29 12 24 Q10 20 9 17 Q5 14 4 9Z',
    creases: 'M8 10 Q16 13 24 10 M13 16 Q16 19 19 16',
  },
  canine: {
    outline: 'M4 13 Q5 10 11 7 L15 4 Q16 3 18 5 L23 8 Q29 11 28 15 Q26 20 21 23 Q16 28 11 24 Q5 20 4 13Z',
    creases: 'M9 14 Q14 11 16 8 Q18 11 23 14 M16 8 Q14 17 17 22',
  },
  premolar: {
    outline: 'M4 15 Q3 10 7 7 Q11 3 16 6 Q22 3 26 8 Q30 13 27 18 Q28 23 23 26 Q18 29 15 26 Q9 29 5 23 Q3 20 4 15Z',
    creases: 'M8 15 Q12 13 16 16 Q20 18 24 16 M17 8 Q14 13 16 16 Q13 22 16 25 M10 11 L12 13 M21 19 L23 22',
  },
  molar: {
    outline: 'M3 11 Q2 6 7 5 Q10 2 15 5 Q20 2 23 5 Q29 4 29 10 Q31 14 28 17 Q31 21 27 25 Q24 29 19 27 Q15 30 12 27 Q6 29 3 24 Q1 20 4 16 Q2 14 3 11Z',
    creases: 'M6 12 Q11 10 15 16 Q20 12 25 13 M14 7 Q11 11 15 16 Q16 22 14 25 M15 16 Q11 17 8 20 M15 16 Q20 18 23 24 M22 7 Q21 11 19 13',
  },
  thirdMolar: {
    outline: 'M4 11 Q3 6 9 5 Q14 3 17 6 Q24 3 27 10 Q30 14 27 19 Q27 25 22 26 Q19 29 15 26 Q9 29 6 24 Q2 21 5 17 Q2 15 4 11Z',
    creases: 'M8 12 Q13 10 16 16 Q21 12 24 14 M15 8 Q15 12 16 16 Q13 20 10 22 M16 16 Q18 21 21 23',
  },
};
const palettes = {
  normal: ['#fffffb', '#e6ebe4', '#748b7b', '#98aa9d'],
  plan: ['#fff8e7', '#f1cf91', '#9b6e2d', '#b4894b'],
  done: ['#f7fff4', '#b7dcb9', '#45865a', '#61966d'],
};
const statuses = {
  normal: { label: 'Без отметок', style: '' },
  plan: { label: 'В плане', style: 'status-amber' },
  done: { label: 'Выполнено', style: 'status-green' },
};
const treatmentInPlan = { state: 'plan', description: 'Восстановление пломбой', tab: 'demo-plan', action: 'Открыть план лечения' };
const treatmentFinished = { state: 'done', description: 'Восстановление завершено. Далее контрольный осмотр.', tab: 'demo-history', action: 'Открыть историю визитов' };
const toothNotes = {
  16: treatmentInPlan,
  24: { state: 'done', description: 'Восстановление завершено', tab: 'demo-history', action: 'Открыть историю визитов' },
};
const defaultNote = { state: 'normal', description: 'В учебной карте записей по этому зубу нет' };
const chart = document.querySelector('#tooth-chart');
const toothDetail = document.querySelector('#tooth-detail');
const toothTitle = document.querySelector('#tooth-title');
const toothKind = document.querySelector('#tooth-kind');
const toothLocation = document.querySelector('#tooth-location');
const toothDescription = document.querySelector('#tooth-description');
const toothStatus = document.querySelector('#tooth-status');
const toothPortrait = document.querySelector('#tooth-portrait');
const toothAction = document.querySelector('#tooth-action');
const chartTab = document.querySelector('#demo-chart');

function drawTooth(canvas, number, state) {
  const context = canvas.getContext('2d');
  if (!context) return;

  const [, name, scale] = toothKinds[number % 10 - 1];
  const { outline, creases } = crowns[name];
  const [light, shade, edge, groove] = palettes[state];
  const size = canvas.width;
  context.setTransform(1, 0, 0, 1, 0, 1);
  context.clearRect(0, 0, size, size);
  context.translate(size / 2, size / 2);
  context.scale(size * scale / 34, size * scale / 34);
  context.translate(-16, -16);

  const enamel = context.createLinearGradient(7, 5, 27, 28);
  enamel.addColorStop(0, light);
  enamel.addColorStop(.3, light);
  enamel.addColorStop(1, shade);
  const silhouette = new Path2D(outline);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.fillStyle = enamel;
  context.fill(silhouette);
  context.strokeStyle = edge;
  context.lineWidth = 1.15;
  context.stroke(silhouette);
  context.strokeStyle = groove;
  context.lineWidth = .92;
  context.stroke(new Path2D(creases));
}

function makeTooth(number) {
  const { state } = toothNotes[number] ?? defaultNote;
  const [x, y, angle, labelX, labelY] = arch[number % 10 - 1];
  const upper = number < 30;
  const left = number < 20 || number >= 40;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tooth';
  button.tabIndex = -1;
  button.dataset.number = number;
  button.dataset.state = state;
  button.setAttribute('aria-label', `Зуб ${number}. ${statuses[state].label}`);
  button.setAttribute('aria-pressed', 'false');
  button.style.setProperty('--x', `${(left ? x : 320 - x) / 3.2}%`);
  button.style.setProperty('--y', `${(upper ? y : 336 - y) / 3.36}%`);
  button.style.setProperty('--angle', `${(upper ? 0 : 180) + (left === upper ? -angle : angle)}deg`);
  button.style.setProperty('--label-x', `${left ? labelX : -labelX}%`);
  button.style.setProperty('--label-y', `${upper ? labelY : -labelY}%`);

  const crown = document.createElement('canvas');
  crown.width = 96;
  crown.height = 96;
  crown.setAttribute('aria-hidden', 'true');
  drawTooth(crown, number, state);
  const label = document.createElement('span');
  label.className = 'tooth-number';
  label.textContent = number;
  label.setAttribute('aria-hidden', 'true');
  button.append(crown, label);
  return button;
}

let selectedTooth;
function selectTooth(button) {
  if (button !== selectedTooth) {
    if (selectedTooth) {
      selectedTooth.tabIndex = -1;
      selectedTooth.setAttribute('aria-pressed', 'false');
    }
    selectedTooth = button;
    button.tabIndex = 0;
    button.setAttribute('aria-pressed', 'true');
  }
  const number = Number(button.dataset.number);
  const { state, description, action } = toothNotes[number] ?? defaultNote;
  const { label, style } = statuses[state];
  toothTitle.textContent = `Зуб ${number}`;
  toothKind.textContent = toothKinds[number % 10 - 1][0];
  const jaw = number < 30 ? 'Верхняя' : 'Нижняя';
  const side = number < 20 || number >= 40 ? 'справа' : 'слева';
  toothLocation.textContent = `${jaw} челюсть, ${side}`;
  toothDescription.textContent = description;
  applyDemoStatus(toothStatus, label, style);
  toothDetail.dataset.state = state;
  drawTooth(toothPortrait, number, state);
  toothAction.textContent = action ?? '';
  toothAction.hidden = !action;
}

const teeth = positions.flat().map(makeTooth);
chart.append(...teeth);
const treatmentTooth = teeth.find((tooth) => tooth.dataset.number === '16');
selectTooth(treatmentTooth);

chart.addEventListener('click', (event) => {
  const button = event.target.closest('.tooth');
  if (button) selectTooth(button);
});
chart.addEventListener('keydown', (event) => {
  const index = teeth.indexOf(event.target);
  if (index === -1) return;
  const rowSize = positions[0].length;
  const direction = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -rowSize, ArrowDown: rowSize }[event.key];
  if (direction === undefined) return;

  event.preventDefault();
  const nextIndex = index + direction;
  if (Math.abs(direction) === 1 && Math.floor(index / rowSize) !== Math.floor(nextIndex / rowSize)) return;
  const next = teeth[nextIndex];
  if (next) {
    selectTooth(next);
    next.focus();
  }
});
toothAction.addEventListener('click', () => {
  const number = selectedTooth.dataset.number;
  const tab = document.getElementById(toothNotes[number].tab);
  activateTab(tab);
  const panel = document.getElementById(tab.getAttribute('aria-controls'));
  panel.querySelector(`[data-show-tooth="${number}"]`).focus();
});
for (const link of document.querySelectorAll('[data-show-tooth]')) {
  link.addEventListener('click', () => {
    const tooth = teeth.find((button) => button.dataset.number === link.dataset.showTooth);
    activateTab(chartTab);
    selectTooth(tooth);
    tooth.focus();
  });
}

const dentalComplete = document.querySelector('#dental-complete');
const dentalReset = document.querySelector('#dental-reset');
const dentalBookFollowup = document.querySelector('#dental-book-followup');
const dentalOpenHistory = document.querySelector('#dental-open-history');
const dentalProgress = document.querySelector('#dental-progress');
const dentalStepIcon = document.querySelector('#dental-step-icon');
const dentalStepStatus = document.querySelector('#dental-step-status');
const dentalFollowup = document.querySelector('#dental-followup');
const dentalFollowupStatus = document.querySelector('#dental-followup-status');
const dentalVisitStatus = document.querySelector('#dental-visit-status');
const dentalFollowupRow = document.querySelector('#dental-followup-row');
const dentalFeedback = document.querySelector('#dental-feedback');

function setDentalTreatment(completed, followupBooked = false) {
  const note = completed ? treatmentFinished : treatmentInPlan;
  toothNotes[16] = note;
  treatmentTooth.dataset.state = note.state;
  treatmentTooth.setAttribute('aria-label', `Зуб 16. ${statuses[note.state].label}`);
  drawTooth(treatmentTooth.querySelector('canvas'), 16, note.state);
  if (selectedTooth === treatmentTooth) selectTooth(treatmentTooth);

  dentalProgress.textContent = completed ? '2 из 3 этапов выполнено' : '1 из 3 этапов выполнен';
  dentalStepIcon.classList.toggle('step-planned', !completed);
  dentalStepIcon.querySelector('use').setAttribute('href', completed ? '#icon-check' : '#icon-dental');
  applyDemoStatus(dentalStepStatus, statuses[note.state].label, statuses[note.state].style);
  dentalFollowup.textContent = completed ? '10 декабря, 11:00' : 'После основного этапа';
  const followupLabel = followupBooked ? 'Записан' : completed ? 'К записи' : 'В плане';
  applyDemoStatus(dentalFollowupStatus, followupLabel, followupBooked ? 'status-amber' : '');
  applyDemoStatus(dentalVisitStatus, completed ? 'Завершён' : 'Записан', completed ? 'status-green' : 'status-amber');
  dentalFollowupRow.hidden = !followupBooked;
  dentalFeedback.textContent = completed
    ? (followupBooked ? 'Контрольный осмотр добавлен в визиты.' : 'Визит завершён. На схеме обновился статус зуба 16.')
    : 'Отметьте восстановление зуба 16, чтобы увидеть изменения в карте.';
  dentalComplete.hidden = completed;
  dentalBookFollowup.hidden = !completed || followupBooked;
  dentalOpenHistory.hidden = !completed;
  dentalReset.hidden = !completed;
  (followupBooked ? dentalOpenHistory : completed ? dentalBookFollowup : dentalComplete).focus();
}

dentalComplete.addEventListener('click', () => setDentalTreatment(true));
dentalBookFollowup.addEventListener('click', () => setDentalTreatment(true, true));
dentalReset.addEventListener('click', () => setDentalTreatment(false));
