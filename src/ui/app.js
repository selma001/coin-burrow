// Starts the app, owns the data, and draws whatever every screen shares.
import { drawScene } from './assets/sprites.js';
import { entriesIn, isoDay, monthName, monthOf, monthYear, shiftMonth } from './logic.js';
import { $, h } from './dom.js';
import { initMonth, renderMonth, monthMoved } from './month.js';
import { initYear, renderYear } from './year.js';
import { initSettings, openSettings } from './settings.js';
import { askSalary, openPayday } from './payday.js';
import { play, updateSound } from './sound.js';
import { initCursors, speaker } from './pixels.js';
import { openWelcome } from './welcome.js';

const today = () => isoDay(new Date());

/** Shared by all screens. `data` is only ever replaced through change(). */
export const app = {
  data: null, view: 'month', month: monthOf(today()), today,
  change, toast, show, render, setTheme, play,
  newId: () => crypto.randomUUID(),
};

let saving = Promise.resolve(), saved = null;
/** Applies edit(data) to a copy, shows it at once, then saves. A failed save puts the last saved data back. */
function change(edit) {
  const next = structuredClone(app.data);
  edit(next);
  app.data = next;
  render();
  saving = saving.then(async () => {
    try { await window.burrow.save(next); saved = next; } catch (e) {
      console.error(e);
      // If a newer change is already waiting, it holds this one too and gets its own try.
      if (app.data !== next) return;
      app.data = saved;
      render();
      toast('That didn’t save, so nothing was changed. Check that your disk isn’t full.');
    }
  });
  return saving;
}

let toastTimer, undoAction = null;
function toast(text, undo = null) {
  $('toastText').textContent = text;
  undoAction = undo;
  $('undo').hidden = !undo;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(closeToast, 8000);
}
function closeToast() { $('toast').hidden = true; undoAction = null; }
function undo() { const action = undoAction; closeToast(); if (action) { play('drop'); action(); } }

function show(month, view = app.view) {
  app.month = month; app.view = view;
  monthMoved();
  render();
}

/** Colours only. Also used to preview a theme before it is saved. */
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  draw();
}

/** Sound and cursor follow the saved settings. The song waits until the welcome screen is done. */
let drawnMute = null;
function applySenses() {
  const s = app.data.settings;
  updateSound({ music: s.music && !s.muted && !!s.name, sounds: s.sounds && !s.muted });
  document.documentElement.dataset.cursor = s.pixelCursor ? 'pixel' : 'normal';
  if (drawnMute === isQuiet()) return;
  drawnMute = isQuiet();
  $('mute').replaceChildren(speaker(drawnMute));
  $('mute').setAttribute('aria-pressed', drawnMute);
  $('mute').title = drawnMute ? 'Turn sound on (Ctrl+M)' : 'Mute (Ctrl+M)';
}
const isQuiet = () => { const s = app.data.settings; return s.muted || (!s.music && !s.sounds); };
function toggleMute() {
  const quiet = isQuiet();
  app.change(d => {
    d.settings.muted = !quiet;
    // Everything was switched off in Settings, so "sound on" has to mean both.
    if (quiet && !d.settings.music && !d.settings.sounds) d.settings.music = d.settings.sounds = true;
  });
}

let scene = {};
function render() {
  const isMonth = app.view === 'month';
  document.documentElement.dataset.theme = app.data.settings.theme;
  applySenses();
  // Redrawing replaces buttons, so put the keyboard focus back on the same one afterwards.
  const key = document.activeElement?.dataset?.key;
  $('when').textContent = isMonth ? monthYear(app.month) : app.month.slice(0, 4);
  $('prev').setAttribute('aria-label', isMonth ? 'Previous month' : 'Previous year');
  $('next').setAttribute('aria-label', isMonth ? 'Next month' : 'Next year');
  $('viewMonth').setAttribute('aria-pressed', isMonth);
  $('viewYear').setAttribute('aria-pressed', !isMonth);
  $('monthView').hidden = !isMonth;
  $('yearView').hidden = isMonth;
  const s = isMonth ? renderMonth() : renderYear();
  $('caption').textContent = s.caption;
  $('hero').textContent = s.hero;
  $('hero').style.setProperty('--chars', Math.max(9, s.hero.length));
  $('line').textContent = s.line;
  $('salaryButton').hidden = !s.button;
  $('salaryButton').textContent = s.button || '';
  // Until there is a salary, setting it is the main thing to do.
  const paid = s.button === 'Change salary';
  $('paidButton').hidden = !paid;
  $('salaryButton').classList.toggle('btn-main', !paid);
  $('totals').replaceChildren(...s.totals.map(([label, value]) => h('div', {}, label, h('b', {}, value))));
  const hasSalary = s.cameIn > 0;
  scene = {
    hasSalary, left: s.left, frac: hasSalary ? Math.max(0, Math.min(1, s.left / s.cameIn)) : 0,
    items: [...new Set(s.entries.filter(e => e.kind === 'out').map(e => e.category))],
  };
  $('canvas').setAttribute('aria-label', !hasSalary ? 'A hamster beside an empty jar' : s.left < 0 ? 'A worried hamster beside an empty jar'
    : `A hamster beside a jar that is ${Math.round(scene.frac * 100)}% full of coins`);
  draw();
  if (key && document.activeElement?.dataset?.key !== key) document.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}

/* ---------- the hamster ---------- */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let tick = 0;
const draw = () => drawScene($('canvas'), { ...scene, theme: document.documentElement.dataset.theme, tick, still: calm.matches });

/* ---------- the clock: follow today, even when left open overnight ---------- */
let day = today();
function checkDay() {
  if (today() === day) return;
  const wasNow = app.month === monthOf(day);
  day = today();
  if (wasNow && app.view === 'month') show(monthOf(day)); else render();
  askSalary(app);
}

async function start() {
  const { data, notice } = await window.burrow.load();
  app.data = saved = data;
  initMonth(app); initYear(app); initSettings(app);
  const step = by => show(shiftMonth(app.month, app.view === 'month' ? by : by * 12));
  $('prev').onclick = () => step(-1);
  $('next').onclick = () => step(1);
  $('viewMonth').onclick = () => show(app.month, 'month');
  $('viewYear').onclick = () => show(app.month, 'year');
  $('settings').onclick = $('salaryButton').onclick = openSettings;
  $('undo').onclick = undo;
  $('paidButton').onclick = () => openPayday(app);
  $('mute').onclick = toggleMute;
  initCursors();
  addEventListener('keydown', e => {
    if (e.ctrlKey && e.key.toLowerCase() === 'm' && !e.repeat) { e.preventDefault(); toggleMute(); }
    if (e.ctrlKey && e.key.toLowerCase() === 'z' && undoAction && !e.target.matches('input')) { e.preventDefault(); undo(); }
  });
  render();
  new ResizeObserver(draw).observe($('canvas'));
  calm.addEventListener('change', draw);
  setInterval(() => { if (!document.hidden && !calm.matches) { tick++; draw(); } }, 170);
  setInterval(checkDay, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkDay(); draw(); } });
  requestAnimationFrame(() => window.burrow.ready());
  if (!data.settings.name) openWelcome(app); else askSalary(app);
  if (notice === 'restored') toast('Your data file was damaged, so the backup copy was opened. Your very last change may be missing.');
  if (notice === 'damaged') toast('Your data file could not be read. It was kept beside the new one.');
}
start();
