// Month screen: form, category bars, money for Mom and Dad, and the list.
import { CATS } from './assets/sprites.js';
import * as L from './logic.js';
import { $, bars, h, icon, nothingYet, setError } from './dom.js';

let app, kind = 'out', category = 'food', editing = null, dateTouched = false, filter = null, giftDraft = {};
const money = n => L.formatMoney(n, app.data.settings.currency);
const defaultDate = () => (app.month === L.monthOf(app.today()) ? app.today() : `${app.month}-01`);
const AMOUNT_HELP = 'Type an amount above zero, like 1200.';
const inOtherMonth = date => (L.monthOf(date) !== app.month ? ` in ${L.monthYear(L.monthOf(date))}` : '');
const addEntries = (...list) => app.change(d => { d.entries.push(...list); });
const removeEntries = (...ids) => app.change(d => { d.entries = d.entries.filter(e => !ids.includes(e.id)); });

export function monthMoved() {
  filter = null; giftDraft = {};
  $('search').value = '';
  if (!editing) dateTouched = false;
}

/* ---------- drawing ---------- */
export function renderMonth() {
  const { data, month } = app, now = L.monthOf(app.today());
  const s = L.monthSums(data, month), goal = data.settings.goal, you = data.settings.name, name = L.monthName(month);
  if (filter && !s.entries.some(e => e.kind === 'out' && e.category === filter)) filter = null;
  if (editing && !data.entries.some(e => e.id === editing)) resetForm();
  drawForm();

  const cmp = L.comparison(data, month, app.today());
  $('compare').hidden = !cmp || !s.spent;
  if (cmp) $('compare').textContent = `${cmp.diff ? `${money(Math.abs(cmp.diff))} ${cmp.diff > 0 ? 'more' : 'less'} than` : 'The same as'} ${cmp.partial ? 'at this point in' : 'in'} ${L.monthName(cmp.before)}.`;
  const groups = L.byCategory(s.entries);
  $('bars').classList.toggle('few', groups.length < 6);
  $('bars').replaceChildren(...(groups.length ? bars(groups, money, filter, id => { filter = filter === id ? null : id; app.render(); })
    : [nothingYet('Nothing spent yet. Your categories line up here, and their icons land on the hamster’s shelf.')]));

  drawGifts(month <= now && s.cameIn > 0);
  drawList(s.entries);

  const has = s.cameIn > 0;
  let caption = 'An empty jar, for now', hero = you ? `Hello, ${you}!` : 'Hello!', line = 'Tell the hamster your salary and it will fill the jar.';
  if (!has && s.spent) hero = `${money(s.spent)} spent`;
  if (has) {
    caption = `${you ? `${s.left < 0 ? 'Careful' : 'Hi'} ${you}! ` : ''}${s.left < 0 ? 'Overspent' : 'Left'} in ${name}`;
    hero = money(Math.abs(s.left));
    if (s.left < 0) line = 'The jar is empty and the hamster is worried.';
    else if (month === now) {
      const each = L.perDay(s.left, goal, app.today()), last = L.lastDay(month);
      const until = Number(app.today().slice(8)) === last ? 'for today, the last day' : `a day until the ${last}${last === 31 ? 'st' : 'th'}`;
      if (each > 0) line = `${money(each)} ${until}${goal ? ', and your savings stay safe' : ''}.`;
      else line = goal ? `Spending more dips into the ${money(goal)} you want to save.` : 'The jar is down to its last coins.';
    } else if (goal) line = s.left >= goal ? 'Savings goal reached. Cheeks full!' : `${money(goal - s.left)} short of your savings goal.`;
    else line = s.left > 0 ? 'Safely stashed in the burrow.' : 'Spent to the last coin.';
  }
  return {
    ...s, caption, hero, line, button: L.salaryFor(data, month) ? 'Change salary' : 'Set my salary',
    totals: [['Came in', money(s.cameIn)], ['Spent', money(s.spent)], ['Savings goal', goal ? money(goal) : 'Not set']],
  };
}

function drawForm() {
  if (!dateTouched && !editing) $('date').value = defaultDate();
  $('dateText').textContent = L.isDay($('date').value) ? L.fieldDate($('date').value) : '';
  $('amountLabel').textContent = `Amount in ${app.data.settings.currency}`;
  $('formTitle').textContent = editing ? 'Edit this entry' : 'Add to this month';
  $('save').textContent = editing ? 'Save changes' : 'Add it';
  $('cancel').hidden = $('remove').hidden = !editing;
  $('kindOut').setAttribute('aria-pressed', kind === 'out');
  $('kindIn').setAttribute('aria-pressed', kind === 'in');
  $('whatFor').hidden = kind === 'in';
  for (const b of $('cats').children) b.setAttribute('aria-pressed', b.dataset.cat === category);
}

function drawGifts(visible) {
  const rows = L.giftRows(app.data, app.month);
  $('giftCard').hidden = !visible && !rows.some(r => r.given.length);
  const waiting = rows.filter(r => r.planned && !r.given.length);
  $('giftLine').textContent = waiting.length ? `${money(waiting.reduce((t, r) => t + r.planned, 0))} still to give in ${L.monthName(app.month)}.`
    : rows.every(r => r.given.length) ? `Both looked after in ${L.monthName(app.month)}.` : 'Type an amount to give, or set a monthly one in Settings.';
  $('gifts').replaceChildren(...rows.map(r => {
    const error = h('p', { class: 'error', id: `error-${r.id}`, role: 'alert', hidden: 'hidden' });
    const input = h('input', {
      class: 'input', 'data-key': `gift-amount-${r.id}`, 'aria-label': `Amount for ${r.name}`, 'aria-describedby': `error-${r.id}`, inputmode: 'decimal', autocomplete: 'off', placeholder: '0',
      oninput: e => { giftDraft[r.id] = e.target.value; setError('', error, input); },
      onkeydown: e => { if (e.key === 'Enter') give(); },
    });
    input.value = giftDraft[r.id] ?? (r.planned && !r.given.length ? L.formatNumber(r.planned) : '');
    const give = () => {
      const amount = L.parseAmount(input.value);
      if (!(amount > 0)) { setError(AMOUNT_HELP, error, input); input.focus(); return; }
      const entry = L.giftEntry(r, amount, defaultDate(), app.newId(), Date.now());
      delete giftDraft[r.id];
      addEntries(entry);
      app.play('coin');
      app.toast(`Gave ${r.name} ${money(amount)}`, () => removeEntries(entry.id));
    };
    const last = r.given.reduce((a, e) => (!a || e.date > a.date ? e : a), null);
    return h('div', { class: 'gift' }, icon('gift'),
      h('div', { class: 'who' }, h('div', {}, r.name), h('div', { class: 'label' }, [r.for || 'Gift', last && `${money(r.givenTotal)} given, ${L.listDate(last.date)}`].filter(Boolean).join(' · '))),
      h('div', { class: 'give' }, input, h('button', { type: 'button', class: 'btn', 'data-key': `gift-${r.id}`, 'aria-label': `${last ? 'Give more to' : 'Give to'} ${r.name}`, onclick: give }, last ? 'Give more' : 'Give')),
      error);
  }));
}

function drawList(entries) {
  const missing = L.missingRepeats(app.data, app.month), from = L.monthName(L.shiftMonth(app.month, -1));
  $('listCard').hidden = !entries.length && !missing.length;
  $('bring').hidden = !missing.length;
  $('bring').textContent = `Add ${missing.length} repeating from ${from}`;
  const rows = L.filterEntries(entries, filter, $('search').value);
  $('list').hidden = !rows.length;
  $('noRows').hidden = !!rows.length;
  $('noRows').textContent = entries.length ? 'Nothing matches that.' : `Nothing in ${L.monthYear(app.month)} yet.`;
  $('rows').replaceChildren(...rows.map(e => {
    const cat = L.categoryName(e), date = L.listDate(e.date), title = e.note || cat;
    return h('tr', {},
      h('th', { scope: 'row' }, h('div', { class: 'what' }, icon(e.kind === 'in' ? 'received' : e.category),
        h('div', {}, title, e.repeats && ' ', e.repeats && h('span', { class: 'tag' }, 'repeats'), h('span', { class: 'sub' }, `${cat} · ${date.replaceAll(' ', '\u00a0')}`)))),
      h('td', { class: 'cell-cat' }, cat), h('td', { class: 'cell-date' }, date),
      h('td', { class: `num${e.kind === 'in' ? ' in' : ''}` }, `${e.kind === 'in' ? '+' : '\u2212'}${money(e.amount)}`),
      h('td', { class: 'num' }, h('button', { type: 'button', class: 'btn-text', 'data-key': `edit-${e.id}`, 'aria-label': `Edit ${title}, ${date}`, onclick: () => edit(e.id) }, 'Edit')));
  }));
}

/* ---------- form ---------- */
function clearErrors() { setError('', $('amountError'), $('amount')); setError('', $('dateError'), $('date')); }
function resetForm() {
  editing = null; dateTouched = false;
  $('amount').value = $('note').value = '';
  $('repeats').checked = false;
  clearErrors();
}
function edit(id) {
  const e = app.data.entries.find(x => x.id === id);
  editing = id; kind = e.kind;
  if (e.kind === 'out') category = e.category;
  $('amount').value = L.formatNumber(e.amount);
  $('date').value = e.date; $('note').value = e.note; $('repeats').checked = e.repeats;
  clearErrors();
  drawForm();
  $('form').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  $('amount').focus({ preventScroll: true });
}
function submit(ev) {
  ev.preventDefault();
  const amount = L.parseAmount($('amount').value), date = dateTouched || editing ? $('date').value : defaultDate();
  const badAmount = !(amount > 0), badDate = !L.isDay(date);
  setError(badAmount ? AMOUNT_HELP : '', $('amountError'), $('amount'));
  setError(badDate ? 'Pick a date.' : '', $('dateError'), $('date'));
  if (badAmount || badDate) { $(badAmount ? 'amount' : 'date').focus(); return; }
  const old = editing && app.data.entries.find(e => e.id === editing);
  const entry = { id: old?.id ?? app.newId(), kind, amount, category: kind === 'in' ? 'other' : category, note: $('note').value.trim(), date, repeats: $('repeats').checked, createdAt: old?.createdAt ?? Date.now() };
  // Still counts as given to Mom or Dad unless it was turned into something else.
  if (old?.gift && kind === 'out' && category === 'gift') entry.gift = old.gift;
  resetForm();
  const label = `${entry.note || L.categoryName(entry)}${inOtherMonth(date)}`;
  if (old) {
    app.change(d => { d.entries = d.entries.map(e => (e.id === old.id ? entry : e)); });
    app.toast(`Changed ${label}`, () => app.change(d => { d.entries = d.entries.map(e => (e.id === old.id ? old : e)); }));
  } else {
    addEntries(entry);
    app.play('coin');
    app.toast(`Added ${label}`, () => removeEntries(entry.id));
  }
  $('amount').focus({ preventScroll: true });
}

export function initMonth(shared) {
  app = shared;
  $('cats').append(...CATS.map(c => h('button', { type: 'button', class: 'cat', 'data-cat': c.id, onclick: () => { category = c.id; drawForm(); } }, icon(c.id), h('span', {}, c.name))));
  $('kindOut').onclick = () => { kind = 'out'; drawForm(); };
  $('kindIn').onclick = () => { kind = 'in'; drawForm(); };
  $('amount').oninput = () => setError('', $('amountError'), $('amount'));
  $('date').oninput = () => { dateTouched = true; setError('', $('dateError'), $('date')); drawForm(); };
  $('form').onsubmit = submit;
  $('cancel').onclick = () => { resetForm(); drawForm(); $('amount').focus({ preventScroll: true }); };
  $('remove').onclick = () => {
    const old = app.data.entries.find(e => e.id === editing);
    resetForm();
    removeEntries(old.id);
    app.play('drop');
    app.toast(`Deleted ${old.note || L.categoryName(old)}`, () => addEntries(old));
    $('amount').focus({ preventScroll: true });
  };
  $('search').oninput = () => drawList(L.entriesIn(app.data, app.month));
  $('bring').onclick = () => {
    const copies = L.missingRepeats(app.data, app.month).map(e => L.copyInto(e, app.month, app.newId(), Date.now()));
    addEntries(...copies);
    app.play('coin');
    app.toast(`Added ${copies.length} to ${L.monthName(app.month)}`, () => removeEntries(...copies.map(e => e.id)));
    $('search').focus({ preventScroll: true });
  };
}
