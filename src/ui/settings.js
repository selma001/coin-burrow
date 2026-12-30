// Settings dialog: salary, goal, currency, monthly money for Mom and Dad, and the CSV export.
import * as L from './logic.js';
import { $, setError } from './dom.js';

let app;
const AMOUNTS = ['goal', 'momGift', 'dadGift'], TEXTS = ['momFor', 'dadFor'];
const clearError = () => setError('', $('settingsError'), $('salary'), ...AMOUNTS.map($));

export function openSettings() {
  const salary = L.salaryFor(app.data, app.month), s = app.data.settings;
  $('salaryLabel').textContent = `Salary for ${L.monthYear(app.month)}`;
  $('salary').value = salary ? L.formatNumber(salary.amount) : '';
  for (const id of AMOUNTS) $(id).value = s[id] ? L.formatNumber(s[id]) : '';
  for (const id of TEXTS) $(id).value = s[id];
  $('currency').value = s.currency;
  clearError();
  $('dialog').showModal();
  $('salary').focus();
}

function submit(ev) {
  ev.preventDefault();
  clearError();
  const read = id => ($(id).value.trim() ? L.parseAmount($(id).value) : 0);
  const old = L.salaryFor(app.data, app.month), blankSalary = !$('salary').value.trim();
  const values = Object.fromEntries(['salary', ...AMOUNTS].map(id => [id, read(id)]));
  const bad = Object.keys(values).find(id => values[id] === null) ?? (blankSalary && old ? 'salary' : null);
  if (bad) {
    setError(values[bad] === null ? 'Use numbers only, like 85000.' : 'Type your salary, or 0 for no salary.', $('settingsError'), $(bad));
    $(bad).focus();
    return;
  }
  app.change(d => {
    if (!blankSalary && values.salary !== old?.amount) L.setSalary(d, app.month, values.salary);
    for (const id of AMOUNTS) d.settings[id] = values[id];
    for (const id of TEXTS) d.settings[id] = $(id).value.trim();
    d.settings.currency = $('currency').value.trim() || 'DA';
  });
  $('dialog').close();
}

export function initSettings(shared) {
  app = shared;
  $('settingsForm').onsubmit = submit;
  $('settingsForm').oninput = clearError;
  $('settingsCancel').onclick = () => $('dialog').close();
  $('csv').onclick = async () => {
    try { if (await window.burrow.exportCSV(L.toCSV(app.data))) { $('dialog').close(); app.toast('Saved everything as CSV'); } }
    catch { setError('That file couldn’t be saved. It may be open in another program.', $('settingsError')); }
  };
}
