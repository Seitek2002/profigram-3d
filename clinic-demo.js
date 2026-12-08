'use strict';

{
  const bookingForm = document.querySelector('#clinic-booking');
  const bookedRecord = document.querySelector('#clinic-booked');
  const bookedStatus = document.querySelector('#clinic-booked-status');
  const noVisit = document.querySelector('#clinic-no-visit');
  const exam = document.querySelector('#clinic-exam');
  const examStatus = document.querySelector('#clinic-exam-status');
  const conclusionForm = document.querySelector('#clinic-conclusion');
  const completedExam = document.querySelector('#clinic-exam-done');
  const noBill = document.querySelector('#clinic-no-bill');
  const bill = document.querySelector('#clinic-bill');
  const invoice = document.querySelector('#clinic-invoice');
  const paymentForm = document.querySelector('#clinic-payment');
  const paymentStatus = document.querySelector('#clinic-payment-status');
  const amountInput = document.querySelector('#clinic-amount');
  const ledger = document.querySelector('#clinic-ledger');
  const payments = document.querySelector('#clinic-payments');
  const reportPeriod = document.querySelector('#clinic-period');
  const income = document.querySelector('#clinic-income');
  const expenses = document.querySelector('#clinic-expenses');
  const due = document.querySelector('#clinic-due');
  const feedback = document.querySelector('#clinic-feedback');
  const reset = document.querySelector('#clinic-reset');
  const progress = [...document.querySelectorAll('[data-visit-step]')];
  const recordValues = [...document.querySelectorAll('[data-visit-value]')];
  const formatNumber = new Intl.NumberFormat('ru-RU');
  const reportBase = {
    today: { income: 18400, expenses: 5200 },
    week: { income: 84500, expenses: 21300 },
  };
  let visit = null;

  function money(amount) {
    return `${formatNumber.format(amount)} сом`;
  }

  function paymentTotals() {
    const paid = visit?.payments.reduce((sum, payment) => sum + payment.amount, 0) ?? 0;
    return { paid, balance: visit?.outcome ? visit.price - paid : 0 };
  }

  function renderReport({ paid, balance }) {
    const base = reportBase[reportPeriod.value];
    income.textContent = money(base.income + paid);
    expenses.textContent = money(base.expenses);
    due.textContent = money(balance);
  }

  function renderVisit() {
    const hasVisit = Boolean(visit);
    const complete = Boolean(visit?.outcome);
    const totals = paymentTotals();
    const { paid, balance } = totals;
    const settled = complete && balance === 0;
    const nextStep = settled ? 4 : complete ? 3 : hasVisit ? 2 : 1;

    for (const step of progress) {
      const position = Number(step.dataset.visitStep);
      step.dataset.phase = position < nextStep ? 'complete' : position === nextStep ? 'current' : 'pending';
      if (position === nextStep) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
      step.firstElementChild.textContent = position < nextStep ? '✓' : position;
    }
    for (const field of recordValues) {
      field.textContent = visit?.[field.dataset.visitValue] ?? '';
    }

    reset.disabled = !hasVisit;
    bookingForm.hidden = hasVisit;
    bookedRecord.hidden = !hasVisit;
    noVisit.hidden = hasVisit;
    exam.hidden = !hasVisit;
    conclusionForm.hidden = complete;
    completedExam.hidden = !complete;
    noBill.hidden = complete;
    bill.hidden = !complete;
    paymentForm.hidden = settled;
    ledger.hidden = paid === 0;
    const examLabel = complete ? 'Завершён' : 'Запланирован';
    applyDemoStatus(bookedStatus, complete ? examLabel : 'Записан', 'status-green');
    applyDemoStatus(examStatus, examLabel, complete ? 'status-green' : '');

    if (complete) {
      invoice.textContent = `Начислено ${money(visit.price)} · Оплачено ${money(paid)}`;
      const status = settled ? 'Оплачено' : paid ? 'Частично оплачено' : 'Ожидает оплаты';
      applyDemoStatus(paymentStatus, status, settled ? 'status-green' : 'status-amber');
      amountInput.max = balance;
      amountInput.value = balance || '';
    }

    payments.replaceChildren(...(visit?.payments ?? []).map(({ method, amount }) => {
      const row = document.createElement('li');
      const name = document.createElement('span');
      const value = document.createElement('strong');
      name.textContent = method;
      value.textContent = money(amount);
      row.append(name, value);
      return row;
    }));
    renderReport(totals);
  }

  bookingForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (visit) return;

    const slot = bookingForm.elements.slot.value;
    const service = bookingForm.elements.service.selectedOptions[0];
    visit = {
      slot,
      service: service.textContent.split(' · ')[0],
      price: Number(service.dataset.price),
      outcome: '',
      payments: [],
    };
    renderVisit();
    feedback.textContent = `Пациент А. записан на ${slot}.`;
    bookedRecord.querySelector('button').focus();
  });

  conclusionForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!visit || visit.outcome) return;

    visit.outcome = conclusionForm.elements.outcome.value;
    renderVisit();
    feedback.textContent = 'Приём завершён. Сумма передана в кассу.';
    completedExam.querySelector('button').focus();
  });

  paymentForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const { balance } = paymentTotals();
    const amount = amountInput.valueAsNumber;
    if (!visit?.outcome || !Number.isInteger(amount) || amount < 1 || amount > balance) return;

    visit.payments.push({ method: paymentForm.elements.method.value, amount });
    renderVisit();
    feedback.textContent = balance === amount
      ? 'Оплата учтена полностью.'
      : `Платёж учтён. Остаток к оплате ${money(balance - amount)}.`;
    if (balance === amount) document.querySelector('#clinic-ledger-title').focus();
    else amountInput.focus();
  });

  reportPeriod.addEventListener('change', () => renderReport(paymentTotals()));

  reset.addEventListener('click', () => {
    visit = null;
    bookingForm.reset();
    conclusionForm.reset();
    paymentForm.reset();
    reportPeriod.value = 'today';
    renderVisit();
    activateTab(document.querySelector('#role-desk'));
    bookingForm.querySelector('input:checked').focus();
    feedback.textContent = 'Учебный визит сброшен.';
  });

  renderVisit();
}
