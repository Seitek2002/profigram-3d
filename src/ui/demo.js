/* Учебные рабочие экраны: одна история визита Алины проходит через регистратуру,
   кабинет врача и кассу и отражается в отчёте руководителя. Состояние живёт в sessionStorage,
   чтобы не терялось при переходе на страницу «Интерактивная смена» и обратно. */

import { drawTooth } from './teeth.js';

const VISIT_KEY = 'profigram-v3-demo-visit-1';
const STOCK_KEY = 'profigram-v3-demo-stock-1';
const STAGES = ['waiting', 'booked', 'treated', 'paid'];
const PRICE = 1500;
const BASE_INCOME = 2900;
const BASE_BANK = 1200;
const CASH = 1700;
const STOCK = { warehouse: 39, cabinet: 2, minimum: 8, transfer: 7, scale: 12 };
const WORKERS = { nurse: [15, 160], doctor: [16, 240], desk: [16, 155] };

const REPORT_VISIT = [
  { detail: 'В листе ожидания', action: 'Записать', href: '#reception' },
  { detail: 'Записана на 10:40', action: 'Открыть приём', href: '#doctor' },
  { detail: `К оплате ${fmt(PRICE)} сом`, action: 'Открыть счёт', href: '#finance' },
  { detail: `Оплачено картой, ${fmt(PRICE)} сом`, action: 'Сверить кассу', href: '#finance' },
];

function fmt(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

const read = (key) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* Хранилище недоступно (приватный режим) — демо работает без запоминания. */
  }
};

export function initDemo({ onChange, onReplay }) {
  const $ = (id) => document.getElementById(id);
  const status = $('status');
  const say = (text) => {
    status.textContent = '';
    requestAnimationFrame(() => (status.textContent = text));
  };

  const saved = STAGES.indexOf(read(VISIT_KEY));
  let visit = saved >= 0 ? saved : location.hash === '#finance' ? 2 : location.hash === '#doctor' ? 1 : 0;
  let tooth = 16;
  let perHour = false;
  let performed = false;
  let replenished = read(STOCK_KEY) === 'replenished';
  let worker = 'nurse';
  write(VISIT_KEY, STAGES[visit]);

  const act = (name) => document.querySelector(`[data-act="${name}"]`);
  const nextOf = (id) => document.querySelector(`#${id} [data-next]`);
  const teeth = [...document.querySelectorAll('[data-tooth]')];

  function salary() {
    const [h, r] = WORKERS[worker];
    return h * r;
  }

  function metrics() {
    const booked = visit >= 1;
    const treated = visit >= 2;
    const income = BASE_INCOME + (visit === 3 ? PRICE : 0);
    const room = STOCK.cabinet + (replenished ? STOCK.transfer : 0);
    return {
      reception: booked ? 'Алина записана на 10:40' : 'Свободное окно в 10:40',
      doctor: treated ? 'Зуб 16, этап завершён' : booked ? 'Приём Алины в 10:40' : 'Зуб 16 в плане лечения',
      procedures: performed ? 'Выполнение отмечено' : '3 процедуры в очереди',
      finance: `${fmt(income)} сом за смену`,
      stock: room < STOCK.minimum ? `Перчатки: ${room} из ${STOCK.minimum}` : `Перчатки: ${room} уп., норма`,
      team: `Начислено ${fmt(salary())} сом`,
      reports: `Итог смены ${fmt(income)} сом`,
    };
  }

  function renderTeeth() {
    const treated = visit >= 2;
    for (const btn of teeth) {
      const n = Number(btn.dataset.tooth);
      btn.setAttribute('aria-pressed', String(n === tooth));
      drawTooth(btn.querySelector('canvas'), n, n === 16 ? (treated ? 'done' : 'plan') : 'normal');
    }
    const planned = tooth === 16;
    $('tooth-label').textContent = `Зуб ${tooth}, ` + (planned ? (treated ? 'выполнено' : 'в плане лечения') : 'без отметок');
    $('tooth-plan').textContent = planned ? 'Восстановление пломбой' : 'Лечение не запланировано';
    $('tooth-price').textContent = planned ? `${fmt(PRICE)} сом` : '';
    const btn = act('treat');
    btn.textContent =
      visit === 0 ? 'Начать с готовой записи' : planned ? (treated ? 'Этап завершён' : 'Завершить этап') : 'Перейти к зубу 16';
    btn.disabled = planned && treated;
  }

  function renderBars() {
    const a = 8 + (visit >= 1 ? 1 : 0);
    const valA = perHour ? a / 8 : a;
    const valB = perHour ? 1.5 : 6;
    const max = Math.max(valA, valB);
    const f = (v) => v.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
    $('val-a').textContent = f(valA);
    $('val-b').textContent = f(valB);
    $('bar-a').style.width = `${(100 * valA) / max}%`;
    $('bar-b').style.width = `${(100 * valB) / max}%`;
  }

  function renderVisit() {
    const booked = visit >= 1;
    const treated = visit >= 2;
    const paid = visit === 3;
    const income = BASE_INCOME + (paid ? PRICE : 0);

    const book = act('book');
    book.disabled = booked;
    book.textContent = booked ? 'Запись подтверждена' : 'Записать Алину на 10:40';
    $('slot-open').classList.toggle('is-booked', booked);
    $('slot-name').textContent = booked ? 'Алина Демо' : 'Свободное окно';
    $('slot-meta').textContent = booked ? 'Пломбирование, из листа ожидания' : '30 минут';
    const chip = $('slot-chip');
    chip.textContent = booked ? 'Записана' : 'Свободно';
    chip.className = booked ? 'chip chip-done' : 'chip chip-accent';
    $('waitlist').classList.toggle('is-placed', booked);
    $('waitlist-meta').textContent = booked ? 'Записана на 10:40, лист ожидания закрыт' : 'Лист ожидания, удобно 09:00–12:00';
    $('doctor-visit').textContent = booked ? 'Алина Демо, сегодня в 10:40' : 'Алина Демо, в листе ожидания';

    $('invoice-service').textContent = treated ? `Восстановление зуба 16, ${fmt(PRICE)} сом` : 'Ожидает приёма';
    const inv = $('invoice-status');
    inv.textContent = paid ? 'Оплачено картой' : treated ? 'К оплате' : 'Услуга не выполнена';
    inv.className = paid ? 'chip chip-done' : treated ? 'chip chip-wait' : 'chip';
    const pay = act('pay');
    pay.textContent = paid ? 'Оплата учтена' : treated ? `Принять ${fmt(PRICE)} сом картой` : 'Открыть готовый учебный счёт';
    pay.disabled = paid;

    for (const el of document.querySelectorAll('[data-income]')) el.textContent = fmt(income);
    $('bank-sum').textContent = `${fmt(BASE_BANK + (paid ? PRICE : 0))} сом`;
    $('cash-share').style.width = `${((CASH / income) * 100).toFixed(1)}%`;

    const rv = REPORT_VISIT[visit];
    $('report-visit').textContent = rv.detail;
    $('report-visit-action').textContent = rv.action;
    $('report-visit-link').setAttribute('href', rv.href);
    act('replay').hidden = !booked;

    nextOf('reception').hidden = !booked;
    nextOf('doctor').hidden = !treated;
    nextOf('finance').hidden = !paid;

    renderTeeth();
    renderBars();
  }

  function renderStock() {
    const moved = replenished ? STOCK.transfer : 0;
    const room = STOCK.cabinet + moved;
    const ok = room >= STOCK.minimum;
    $('main-stock').textContent = STOCK.warehouse - moved;
    $('room-stock').textContent = room;
    $('stock-log').hidden = !replenished;
    $('level-fill').style.width = `${Math.min(100, (room / STOCK.scale) * 100).toFixed(1)}%`;
    $('level-fill').parentElement.classList.toggle('is-ok', ok);
    document.querySelector('.level-min').style.left = `${((STOCK.minimum / STOCK.scale) * 100).toFixed(1)}%`;
    $('level-state').textContent = ok ? 'Минимум выполнен' : 'Ниже минимума';
    const btn = act('transfer');
    btn.textContent = `${replenished ? 'Передано' : 'Передать'} ${STOCK.transfer} упаковок`;
    btn.disabled = replenished;
    $('report-stock').textContent = `${room} уп. при минимуме ${STOCK.minimum}`;
    $('report-stock-action').textContent = ok ? 'К остаткам' : 'Пополнить';
    $('report-stock-link').dataset.attention = String(!ok);
  }

  function renderProcedure() {
    const state = $('procedure-state');
    state.textContent = performed ? 'Выполнено' : 'В очереди';
    state.className = performed ? 'chip chip-done' : 'chip chip-accent';
    const btn = act('perform');
    btn.textContent = performed ? 'Выполнение отмечено' : 'Отметить выполнение';
    btn.disabled = performed;
    nextOf('procedures').hidden = !performed;
  }

  function renderTeam() {
    const [h, r] = WORKERS[worker];
    $('hours').textContent = `${h} ч`;
    $('rate').textContent = `${r} сом`;
    $('salary').textContent = `${fmt(h * r)} сом`;
  }

  function render() {
    renderVisit();
    renderStock();
    renderProcedure();
    renderTeam();
    if (onChange) onChange(metrics());
  }

  function setVisit(v) {
    visit = v;
    write(VISIT_KEY, STAGES[visit]);
  }

  /* После действия фокус переходит на ссылку «Дальше», чтобы не терялся на отключённой кнопке. */
  function focusNext(sectionId, fallback) {
    const next = nextOf(sectionId);
    const target = next && !next.hidden ? next : fallback;
    if (target) target.focus({ preventScroll: true });
  }

  document.addEventListener('click', (event) => {
    const btn = event.target.closest('button');
    if (!btn || btn.disabled) return;

    if (btn.dataset.tooth) {
      tooth = Number(btn.dataset.tooth);
      renderTeeth();
      return;
    }
    if (btn.dataset.metric) {
      perHour = btn.dataset.metric === 'hour';
      for (const b of document.querySelectorAll('[data-metric]')) b.setAttribute('aria-pressed', String(b === btn));
      renderBars();
      say(`${perHour ? 'Записи за час' : 'Записи за смену'}: Тимур ${$('val-a').textContent}, Мээрим ${$('val-b').textContent}.`);
      return;
    }

    switch (btn.dataset.act) {
      case 'book':
        setVisit(1);
        render();
        say('Алина записана на 10:40.');
        focusNext('reception');
        break;
      case 'treat':
        if (visit === 0) {
          setVisit(1);
          render();
          say('Открыта учебная запись Алины на 10:40.');
          break;
        }
        if (tooth !== 16) {
          tooth = 16;
          renderTeeth();
          return;
        }
        setVisit(2);
        render();
        say('Восстановление зуба 16 выполнено. Счёт передан в кассу.');
        focusNext('doctor');
        break;
      case 'perform':
        performed = true;
        render();
        say('В журнале процедур сохранена отметка о выполнении.');
        focusNext('procedures');
        break;
      case 'pay':
        if (visit < 2) {
          setVisit(2);
          render();
          say('Открыт учебный счёт за восстановление зуба 16.');
          break;
        }
        setVisit(3);
        render();
        say(`Оплата учтена. Поступления за смену: ${fmt(BASE_INCOME + PRICE)} сом.`);
        focusNext('finance');
        break;
      case 'transfer':
        replenished = true;
        write(STOCK_KEY, 'replenished');
        render();
        say(`В процедурной ${STOCK.cabinet + STOCK.transfer} упаковок, минимум выполнен.`);
        focusNext('stock', document.getElementById('stock-log'));
        break;
      case 'replay':
        tooth = 16;
        performed = false;
        setVisit(0);
        render();
        say('Начат новый учебный визит. Окно на 10:40 свободно.');
        if (onReplay) onReplay();
        break;
    }
  });

  document.addEventListener('change', (event) => {
    if (event.target.name !== 'worker') return;
    worker = event.target.value;
    renderTeam();
    if (onChange) onChange(metrics());
    say(`Расчёт обновлён: ${$('salary').textContent}.`);
  });

  const checked = document.querySelector('input[name="worker"]:checked');
  if (checked) worker = checked.value;
  render();
  return { metrics };
}
