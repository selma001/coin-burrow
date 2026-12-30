// All the money and date rules. No page or file access here, so every rule can be tested on its own.

export const CATEGORY_NAMES = {
  food: 'Groceries', out: 'Eating out', go: 'Transport', home: 'Rent & home', bills: 'Power & water',
  phone: 'Phone & internet', care: 'Health & beauty', wear: 'Clothes', fun: 'Fun', gift: 'Gifts & family', other: 'Other',
};
export const PARENTS = [
  { id: 'mom', name: 'Mom', setting: 'momGift', purpose: 'momFor' },
  { id: 'dad', name: 'Dad', setting: 'dadGift', purpose: 'dadFor' },
];
export const THEMES = ['pink', 'blue'];
export const emptyData = () => ({
  version: 1,
  settings: { name: '', theme: 'pink', music: true, sounds: true, muted: false, pixelCursor: true, goal: 0, currency: 'DA', momGift: 0, dadGift: 0, momFor: '', dadFor: '' },
  salaries: [],
  entries: [],
});

/* ---------- dates: months are "YYYY-MM", days are "YYYY-MM-DD" ---------- */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const p2 = n => String(n).padStart(2, '0');
export const isoDay = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const monthOf = day => day.slice(0, 7);
export const shiftMonth = (month, by) => {
  const [y, m] = month.split('-').map(Number);
  const n = y * 12 + (m - 1) + by;
  return `${String(Math.floor(n / 12)).padStart(4, '0')}-${p2((n % 12) + 1)}`;
};
export const lastDay = month => {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};
export const monthName = month => MONTHS[Number(month.slice(5, 7)) - 1];
export const monthYear = month => `${monthName(month)} ${month.slice(0, 4)}`;
export const listDate = day => {
  const [y, m, d] = day.split('-').map(Number);
  return `${DAYS[new Date(y, m - 1, d).getDay()]} ${d} ${MONTHS[m - 1].slice(0, 3)}`;
};
export const fieldDate = day => `${Number(day.slice(8))} ${monthName(day).slice(0, 3)} ${day.slice(0, 4)}`;
export const isDay = s => {
  if (!/^\d{4}-\d\d-\d\d$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  return y >= 1900 && m >= 1 && m <= 12 && d >= 1 && d <= new Date(y, m, 0).getDate();
};

/* ---------- money ---------- */
const cents = n => Math.round(n * 100) / 100;

/** Reads 1200, 1 200, 1.200, 1,200, 1200,50 and 1.200,50. Returns null for anything unclear. */
export function parseAmount(text) {
  const s = String(text).replace(/\s/g, '');
  if (!/^\d[\d.,]*$/.test(s)) return null;
  const marks = s.match(/[.,]/g) || [];
  const grouped = /^\d{1,3}([.,]\d{3})+$/;
  let whole = s, part = '';
  if (marks.length) {
    const at = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'));
    const head = s.slice(0, at), tail = s.slice(at + 1);
    const mixed = new Set(marks).size > 1;
    if (!mixed && grouped.test(s) && !s.startsWith('0')) whole = s;
    else {
      if (tail.length > 2) return null;
      if (marks.length > 1 && !(mixed && grouped.test(head) && !head.includes(s[at]))) return null;
      whole = head; part = tail;
    }
  }
  const n = Number(`${whole.replace(/[.,]/g, '')}.${part || 0}`);
  return Number.isFinite(n) && n < 1e12 ? n : null;
}

/** 1200.5 -> "1 200,5" with non-breaking spaces. */
export function formatNumber(n) {
  const [whole, part] = String(Math.abs(cents(n))).split('.');
  const text = whole.replace(/\B(?=(\d{3})+$)/g, '\u00a0') + (part ? ',' + part : '');
  return (cents(n) < 0 ? '\u2212' : '') + text;
}
export const formatMoney = (n, currency) => `${formatNumber(n)}\u00a0${currency}`;

/* ---------- sums ---------- */
export const entriesIn = (data, month) => data.entries.filter(e => monthOf(e.date) === month);
export const total = (entries, kind) => cents(entries.reduce((sum, e) => sum + (e.kind === kind ? e.amount : 0), 0));

/** The latest salary set in this month or earlier, or null. */
export function salaryFor(data, month) {
  let best = null;
  for (const s of data.salaries) if (s.month <= month && (!best || s.month > best.month)) best = s;
  return best;
}
/** Pay arrives at the end of a month and is for the month that follows. */
const PAYDAY_WINDOW = 7;
/** The month to ask a salary for and the last known amount, or null when there is nothing to ask. */
export function salaryToConfirm(data, today) {
  const now = monthOf(today), payday = Number(today.slice(8)) > lastDay(now) - PAYDAY_WINDOW;
  const month = payday ? shiftMonth(now, 1) : now, last = salaryFor(data, month);
  return last && last.month !== month ? { month, amount: last.amount, payday } : null;
}
export function setSalary(data, month, amount) {
  data.salaries = data.salaries.filter(s => s.month !== month);
  data.salaries.push({ month, amount });
  data.salaries.sort((a, b) => a.month.localeCompare(b.month));
}
export function monthSums(data, month) {
  const entries = entriesIn(data, month);
  const cameIn = cents((salaryFor(data, month)?.amount ?? 0) + total(entries, 'in'));
  const spent = total(entries, 'out');
  return { entries, cameIn, spent, left: cents(cameIn - spent) };
}
/** Whole currency units per remaining day, today included. */
export function perDay(left, goal, today) {
  const days = lastDay(monthOf(today)) - Number(today.slice(8)) + 1;
  return Math.floor(cents(left - goal) / days);
}
/** Spending against the month before, or null when there is nothing fair to compare. */
export function comparison(data, month, today) {
  const now = monthOf(today), before = shiftMonth(month, -1);
  if (month > now) return null;
  const previous = entriesIn(data, before);
  if (!total(previous, 'out')) return null;
  const partial = month === now;
  const upTo = list => (partial ? list.filter(e => e.date.slice(8) <= today.slice(8)) : list);
  return { diff: cents(total(upTo(entriesIn(data, month)), 'out') - total(upTo(previous), 'out')), partial, before };
}
export function byCategory(entries) {
  const sums = {};
  for (const e of entries) if (e.kind === 'out') sums[e.category] = cents((sums[e.category] || 0) + e.amount);
  const spent = total(entries, 'out');
  return Object.keys(CATEGORY_NAMES).filter(id => sums[id] > 0)
    .map(id => ({ id, amount: sums[id], percent: Math.round((sums[id] / spent) * 100) }))
    .sort((a, b) => b.amount - a.amount);
}
export function yearSums(data, year, today) {
  const now = monthOf(today);
  const months = Array.from({ length: 12 }, (_, i) => {
    const month = `${year}-${p2(i + 1)}`, s = monthSums(data, month);
    // The carried salary hasn't arrived yet in months that haven't started.
    return { month, entries: s.entries, spent: s.spent, cameIn: month <= now ? s.cameIn : total(s.entries, 'in') };
  });
  const cameIn = cents(months.reduce((t, m) => t + m.cameIn, 0));
  const spent = cents(months.reduce((t, m) => t + m.spent, 0));
  const active = months.filter(m => m.cameIn || m.spent).length;
  const hungriest = months.reduce((top, m) => (m.spent > (top?.spent ?? 0) ? m : top), null);
  return { months, entries: months.flatMap(m => m.entries), cameIn, spent, kept: cents(cameIn - spent), perMonth: active ? Math.round(spent / active) : 0, hungriest };
}

/* ---------- repeats and gifts ---------- */
const sameKey = e => JSON.stringify([e.kind, e.category, (e.note || '').trim().toLowerCase()]);

/** Repeating entries from last month with no match in this one. Parent gifts have their own button. */
export function missingRepeats(data, month) {
  const have = new Set(entriesIn(data, month).map(sameKey));
  return entriesIn(data, shiftMonth(month, -1)).filter(e => e.repeats && !e.gift && !have.has(sameKey(e)));
}
export const copyInto = (entry, month, id, createdAt) => ({
  ...entry, id, createdAt, date: `${month}-${p2(Math.min(lastDay(month), Number(entry.date.slice(8))))}`,
});

/** One row per parent: the planned amount, what it is for, and what was already given this month. */
export function giftRows(data, month) {
  const entries = entriesIn(data, month);
  return PARENTS.map(p => {
    const given = entries.filter(e => e.gift === p.id);
    return { id: p.id, name: p.name, planned: data.settings[p.setting] || 0, for: data.settings[p.purpose] || '', given, givenTotal: total(given, 'out') };
  });
}
export const giftEntry = (row, amount, date, id, createdAt) => ({
  id, kind: 'out', amount, category: 'gift', note: row.for ? `${row.name}: ${row.for}` : `Gift for ${row.name}`, date, repeats: false, createdAt, gift: row.id,
});

/* ---------- list and export ---------- */
export const categoryName = e => (e.kind === 'in' ? 'Received' : CATEGORY_NAMES[e.category] || CATEGORY_NAMES.other);
export function filterEntries(entries, category, search) {
  const tidy = s => s.toLowerCase().replace(/\s+/g, ' ').trim();
  const q = tidy(search), amount = parseAmount(search);
  return entries
    .filter(e => !category || (e.kind === 'out' && e.category === category))
    .filter(e => !q || e.amount === amount || tidy(`${e.note} ${categoryName(e)} ${e.amount} ${formatNumber(e.amount)}`).includes(q))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}
export function toCSV(data) {
  // A leading = + - or @ would run as a formula in a spreadsheet, so those notes get a quote in front.
  const note = s => (/^[=+\-@\t\r]/.test(s) ? "'" + s : s);
  const cell = v => `"${String(v).replace(/"/g, '""')}"`;
  const amount = n => String(n).replace('.', ',');
  const rows = [
    ...data.salaries.map(s => [`${s.month}-01`, 'Salary from this month', '', '', amount(s.amount)]),
    ...data.entries.map(e => [e.date, e.kind === 'in' ? 'Received' : 'Spent', e.kind === 'in' ? '' : categoryName(e), note(e.note), amount(e.kind === 'in' ? e.amount : -e.amount)]),
  ].sort((a, b) => a[0].localeCompare(b[0]));
  return '\ufeff' + [['Date', 'Type', 'Category', 'Note', `Amount ${data.settings.currency}`], ...rows].map(r => r.map(cell).join(';')).join('\r\n') + '\r\n';
}
