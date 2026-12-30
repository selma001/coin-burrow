// First opening: asks for a name and a theme.
import { ROOMS, drawIcon } from './assets/sprites.js';
import { $, h, setError } from './dom.js';
import { askSalary } from './new-month.js';

export function openWelcome(app) {
  let theme = app.data.settings.theme;
  const pick = t => {
    theme = t;
    for (const b of $('welcomeThemes').children) b.setAttribute('aria-pressed', b.dataset.theme === t);
    app.setTheme(t);
  };
  $('welcomeThemes').replaceChildren(...[['pink', 'Pink'], ['blue', 'Blue']].map(([id, label]) => {
    const picture = drawIcon(128, ROOMS[id].page);
    picture.setAttribute('aria-hidden', 'true');
    return h('button', { type: 'button', 'data-theme': id, onclick: () => pick(id) }, picture, label);
  }));
  pick(theme);
  const clear = () => setError('', $('welcomeError'), $('welcomeName'));
  $('welcomeName').oninput = clear;
  clear();
  // Escape can't skip this: if the browser closes it anyway, it comes straight back.
  let done = false;
  $('welcome').oncancel = e => e.preventDefault();
  $('welcome').onclose = () => { if (!done) $('welcome').showModal(); };
  $('welcomeForm').onsubmit = e => {
    e.preventDefault();
    const name = $('welcomeName').value.trim();
    if (!name) { setError('Type your name so the hamster knows you.', $('welcomeError'), $('welcomeName')); $('welcomeName').focus(); return; }
    done = true;
    $('welcome').close();
    app.change(d => { d.settings.name = name; d.settings.theme = theme; });
    $('salaryButton').focus({ preventScroll: true });
    askSalary(app);
  };
  $('welcome').showModal();
  $('welcomeName').focus();
}
