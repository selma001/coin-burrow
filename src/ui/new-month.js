// Asks for the salary the first time the app is open in a new month.
import * as L from './logic.js';
import { $, setError } from './dom.js';

export function askSalary(app) {
  const month = L.monthOf(app.today()), last = L.salaryToConfirm(app.data, app.today());
  if (!last || document.querySelector('dialog[open]')) return;
  const name = L.monthName(month), clear = () => setError('', $('newSalaryError'), $('newSalary'));
  $('newMonthTitle').textContent = `Hello ${name}, hello ${app.data.settings.name}!`;
  $('newSalaryLabel').textContent = `Your salary for ${L.monthYear(month)}`;
  $('newSalary').value = L.formatNumber(last.amount);
  $('newMonthHelp').textContent = 'Your last salary is filled in. Keep it, or type the new amount. Earlier months don’t change.';
  $('newSalary').oninput = clear;
  clear();
  $('newMonthLater').onclick = () => $('newMonth').close();
  $('newMonthForm').onsubmit = e => {
    e.preventDefault();
    const amount = L.parseAmount($('newSalary').value);
    if (amount === null) { setError('Type your salary, like 85000, or 0 for no salary.', $('newSalaryError'), $('newSalary')); $('newSalary').focus(); return; }
    $('newMonth').close();
    app.change(d => L.setSalary(d, month, amount));
    app.play('coin');
    app.toast(`${name} salary: ${L.formatMoney(amount, app.data.settings.currency)}`, () => app.change(d => { d.salaries = d.salaries.filter(s => s.month !== month); }));
  };
  $('newMonth').showModal();
  $('newSalary').focus();
  $('newSalary').select();
}
