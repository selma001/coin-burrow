// "I got paid": works on any day, for this month or the next. Also opens by itself as a reminder.
import * as L from './logic.js';
import { $, h, setError } from './dom.js';

/** The reminder: around the end of a month, or later if that month's salary is still missing. */
export function askSalary(app) {
  const ask = L.salaryToConfirm(app.data, app.today());
  if (ask && !document.querySelector('dialog[open]')) openPayday(app, ask.month);
}

/** With no month given (the button), picks the first of this month and next that has no salary of its own. */
export function openPayday(app, asked = null) {
  const now = L.monthOf(app.today()), months = [now, L.shiftMonth(now, 1)];
  const own = m => app.data.salaries.find(s => s.month === m);
  let month = asked ?? L.salaryToConfirm(app.data, app.today())?.month ?? months.find(m => !own(m)) ?? months[1], typed = false;
  const clear = () => setError('', $('paydayError'), $('paydayAmount'));
  const pick = m => {
    month = m;
    for (const b of $('paydayMonths').children) b.setAttribute('aria-pressed', b.dataset.month === m);
    if (!typed) $('paydayAmount').value = L.formatNumber(L.salaryFor(app.data, m)?.amount ?? 0);
    $('paydayHelp').textContent = own(m) ? `${L.monthName(m)} already has ${L.formatMoney(own(m).amount, app.data.settings.currency)}. Saving replaces it.` : `Your last salary is filled in. Keep it, or type the new amount. Months before ${L.monthName(m)} don’t change.`;
    clear();
  };
  $('paydayTitle').textContent = asked ? `Did you get paid, ${app.data.settings.name}?` : `Payday, ${app.data.settings.name}!`;
  $('paydayMonths').replaceChildren(...months.map(m => h('button', { type: 'button', class: 'btn', 'data-month': m, 'aria-label': L.monthYear(m), onclick: () => pick(m) }, L.monthName(m))));
  $('paydayLater').textContent = asked ? 'Not yet' : 'Cancel';
  $('paydayLater').onclick = () => $('payday').close();
  $('paydayAmount').oninput = () => { typed = true; clear(); };
  pick(month);
  $('paydayForm').onsubmit = e => {
    e.preventDefault();
    const amount = L.parseAmount($('paydayAmount').value);
    if (amount === null) { setError('Type your salary, like 85000, or 0 for no salary.', $('paydayError'), $('paydayAmount')); $('paydayAmount').focus(); return; }
    const before = own(month);
    $('payday').close();
    app.change(d => L.setSalary(d, month, amount));
    app.play('coin');
    app.toast(`${L.monthName(month)} salary: ${L.formatMoney(amount, app.data.settings.currency)}`, () => app.change(d => {
      d.salaries = d.salaries.filter(s => s.month !== month);
      if (before) L.setSalary(d, month, before.amount);
    }));
  };
  $('payday').showModal();
  $('paydayAmount').focus();
  $('paydayAmount').select();
}
