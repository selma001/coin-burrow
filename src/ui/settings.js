// Settings dialog: name, theme, sound, cursor, salary, goal, currency, monthly money for Mom and Dad, and the CSV export.
import * as L from './logic.js';
import { $, setError } from './dom.js';

let app, theme, heard;
const AMOUNTS = ['goal', 'momGift', 'dadGift'], TEXTS = ['momFor', 'dadFor'];
function pickTheme(t) {
  theme = t;
  for (const b of $('themes').children) b.setAttribute('aria-pressed', b.dataset.theme === t);
  app.setTheme(t);
}
const clearError = () => setError('', $('settingsError'), $('name'), $('salary'), ...AMOUNTS.map($));

export function openSettings() {
  const salary = L.salaryFor(app.data, app.month), s = app.data.settings;
  $('salaryLabel').textContent = `Salary for ${L.monthYear(app.month)}`;
  $('salary').value = salary ? L.formatNumber(salary.amount) : '';
  for (const id of AMOUNTS) $(id).value = s[id] ? L.formatNumber(s[id]) : '';
  for (const id of TEXTS) $(id).value = s[id];
  $('currency').value = s.currency;
  $('name').value = s.name;
  pickTheme(s.theme);
  // Shows what you actually hear, so both are off while muted.
  heard = { music: s.music && !s.muted, sounds: s.sounds && !s.muted };
  $('music').checked = heard.music; $('sounds').checked = heard.sounds; $('pixelCursor').checked = s.pixelCursor;
  clearError();
  $('dialog').showModal();
  $('salary').focus();
}

function submit(ev) {
  ev.preventDefault();
  clearError();
  if (!$('name').value.trim()) { setError('Type your name.', $('settingsError'), $('name')); $('name').focus(); return; }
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
    d.settings.name = $('name').value.trim();
    d.settings.theme = theme;
    d.settings.pixelCursor = $('pixelCursor').checked;
    const now = { music: $('music').checked, sounds: $('sounds').checked };
    // Left alone, a mute stays just a mute and what was on before comes back with it.
    if (now.music !== heard.music || now.sounds !== heard.sounds) Object.assign(d.settings, now, { muted: false });
    d.settings.currency = $('currency').value.trim() || 'DA';
  });
  $('dialog').close();
}

export function initSettings(shared) {
  app = shared;
  $('settingsForm').onsubmit = submit;
  $('settingsForm').oninput = clearError;
  for (const b of $('themes').children) b.onclick = () => pickTheme(b.dataset.theme);
  // Leaving without saving also undoes the theme preview.
  $('dialog').onclose = () => app.setTheme(app.data.settings.theme);
  $('settingsCancel').onclick = () => $('dialog').close();
  $('csv').onclick = async () => {
    try { if (await window.burrow.exportCSV(L.toCSV(app.data))) { $('dialog').close(); app.toast('Saved everything as CSV'); } }
    catch { setError('That file couldn’t be saved. It may be open in another program.', $('settingsError')); }
  };
}
