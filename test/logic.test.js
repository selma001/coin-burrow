import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/ui/logic.js';

let n = 0;
const entry = (date, amount, more = {}) => ({ id: `e${++n}`, kind: 'out', amount, category: 'food', note: '', date, repeats: false, createdAt: n, ...more });
const make = (entries = [], salaries = [], settings = {}) => ({ ...L.emptyData(), entries, salaries, settings: { ...L.emptyData().settings, ...settings } });

test('amounts: every accepted way of typing', () => {
  for (const [text, want] of [['1200', 1200], ['1 200', 1200], ['1\u00a0200', 1200], ['1\u202f200', 1200], ['1.200', 1200], ['1,200', 1200], ['1200,50', 1200.5], ['1200.5', 1200.5],
    ['1.200,50', 1200.5], ['1,200.50', 1200.5], ['1 200,50', 1200.5], ['1.200.000', 1200000], ['0,5', 0.5], ['0', 0]]) assert.equal(L.parseAmount(text), want, text);
});
test('amounts: unclear text is refused, not guessed', () => {
  for (const text of ['', 'abc', '-5', '12abc', '1.2.3', '1200,555', '0,500', '1,200.50.10', '1,200,50', '.', '<b>1</b>', '1e5', '9999999999999']) assert.equal(L.parseAmount(text), null, text);
});
test('amounts: shown with non-breaking spaces and at most 2 decimals', () => {
  assert.equal(L.formatMoney(1200, 'DA'), '1\u00a0200\u00a0DA');
  assert.equal(L.formatNumber(1234567.891), '1\u00a0234\u00a0567,89');
  assert.equal(L.formatNumber(-50), '\u221250');
  assert.equal(L.parseAmount(L.formatNumber(90000.5)), 90000.5);
});
test('salary carries forward and never changes earlier months', () => {
  const d = make([], [{ month: '2026-01', amount: 85000 }]);
  assert.equal(L.salaryFor(d, '2025-12'), null);
  assert.equal(L.salaryFor(d, '2026-09').amount, 85000);
  L.setSalary(d, '2026-10', 90000);
  assert.equal(L.salaryFor(d, '2026-09').amount, 85000);
  assert.equal(L.salaryFor(d, '2027-03').amount, 90000);
  L.setSalary(d, '2026-10', 95000);
  assert.equal(d.salaries.length, 2);
});
test('salary is asked for at the end of a month, for the next one', () => {
  const d = make([], [{ month: '2026-12', amount: 90000 }]);
  assert.equal(L.salaryToConfirm(make(), '2026-12-30'), null);
  assert.equal(L.salaryToConfirm(d, '2026-12-24'), null);
  assert.deepEqual(L.salaryToConfirm(d, '2026-12-25'), { month: '2027-01', amount: 90000, payday: true });
  assert.deepEqual(L.salaryToConfirm(d, '2027-01-03'), { month: '2027-01', amount: 90000, payday: false });
  L.setSalary(d, '2027-01', 95000);
  assert.equal(L.salaryToConfirm(d, '2026-12-31'), null);
  assert.equal(L.salaryToConfirm(d, '2027-01-10'), null);
  assert.deepEqual(L.salaryToConfirm(d, '2027-02-22'), { month: '2027-03', amount: 95000, payday: true });
  assert.equal(L.monthSums(d, '2026-12').cameIn, 90000);
  assert.equal(L.yearSums(d, '2027', '2026-12-31').cameIn, 0);
});
test('came in, spent and left', () => {
  const d = make([entry('2026-12-01', 30000), entry('2026-12-21', 5000, { kind: 'in' }), entry('2026-11-30', 999)], [{ month: '2026-12', amount: 90000 }]);
  const s = L.monthSums(d, '2026-12');
  assert.deepEqual([s.cameIn, s.spent, s.left], [95000, 30000, 65000]);
});
test('per day counts today and rounds down', () => {
  assert.equal(L.perDay(38600, 15000, '2026-12-30'), 11800);
  assert.equal(L.perDay(100, 0, '2026-12-29'), 33);
  assert.equal(L.perDay(100, 0, '2026-12-31'), 100);
  assert.ok(L.perDay(10000, 15000, '2026-12-30') <= 0);
});
test('comparison: same point last month for now, whole month for the past', () => {
  const d = make([entry('2026-12-10', 500), entry('2026-11-10', 200), entry('2026-11-25', 1000), entry('2026-10-05', 100)]);
  assert.deepEqual(L.comparison(d, '2026-12', '2026-12-15'), { diff: 300, partial: true, before: '2026-11' });
  assert.deepEqual(L.comparison(d, '2026-11', '2026-12-15'), { diff: 1100, partial: false, before: '2026-10' });
  assert.equal(L.comparison(d, '2026-10', '2026-12-15'), null);
  assert.equal(L.comparison(d, '2027-01', '2026-12-15'), null);
});
test('repeats: only the missing ones, with day 31 moved to the end of a short month', () => {
  const rent = entry('2027-01-31', 30000, { category: 'home', note: 'Rent', repeats: true });
  const phone = entry('2027-01-05', 2500, { category: 'phone', note: 'Phone', repeats: true });
  const d = make([rent, phone, entry('2027-02-03', 2600, { category: 'phone', note: 'phone' })]);
  assert.deepEqual(L.missingRepeats(d, '2027-02'), [rent]);
  assert.equal(L.copyInto(rent, '2027-02', 'x', 1).date, '2027-02-28');
  assert.equal(L.copyInto(rent, '2028-02', 'x', 1).date, '2028-02-29');
  assert.equal(L.copyInto(rent, '2027-04', 'x', 1).date, '2027-04-30');
});
test('year: carried salary stops at the current month', () => {
  const d = make([entry('2026-03-02', 400), entry('2026-05-02', 100)], [{ month: '2026-03', amount: 1000 }]);
  const y = L.yearSums(d, '2026', '2026-05-20');
  assert.deepEqual([y.cameIn, y.spent, y.kept, y.perMonth, y.hungriest.month], [3000, 500, 2500, 167, '2026-03']);
  assert.equal(L.yearSums(d, '2027', '2026-05-20').cameIn, 0);
});
test('gifts: each parent is tracked every month and only counts once given', () => {
  const d = make([], [{ month: '2026-12', amount: 50000 }], { momGift: 6000, dadGift: 4000, momFor: 'Books' });
  assert.equal(L.monthSums(d, '2026-12').spent, 0);
  d.entries.push(L.giftEntry(L.giftRows(d, '2026-12')[0], 6000, '2026-12-05', 'g1', 1));
  const [mom, dad] = L.giftRows(d, '2026-12');
  assert.deepEqual([mom.given.length, dad.given.length], [1, 0]);
  assert.equal(L.monthSums(d, '2026-12').spent, 6000);
  assert.equal(L.byCategory(d.entries)[0].id, 'gift');
  assert.ok(L.giftRows(d, '2027-01').every(r => !r.given.length));
  d.entries[0].repeats = true;
  assert.deepEqual(L.missingRepeats(d, '2027-01'), []);
  assert.equal(d.entries[0].note, 'Mom: Books');
  assert.equal(L.giftEntry(dad, 1, '2026-12-05', 'g2', 2).note, 'Gift for Dad');
});
test('search matches note, category and amount', () => {
  const a = entry('2026-12-01', 1200.5, { note: 'Taxi', category: 'go' }), b = entry('2026-12-02', 50, { kind: 'in', note: 'Tutoring' });
  const find = (q, c = null) => L.filterEntries([a, b], c, q);
  assert.deepEqual(find('TAX'), [a]); assert.deepEqual(find('transp'), [a]); assert.deepEqual(find('1 200'), [a]);
  assert.deepEqual(find('1200,50'), [a]); assert.deepEqual(find('received'), [b]); assert.deepEqual(find('', 'go'), [a]); assert.deepEqual(find(''), [b, a]);
});
test('CSV keeps notes as text', () => {
  const csv = L.toCSV(make([entry('2026-12-01', 12.5, { note: '=1+1' }), entry('2026-12-02', 5, { note: 'a "b"; c' })]));
  assert.ok(csv.includes(`"'=1+1";"-12,5"`)); assert.ok(csv.includes('"a ""b""; c"'));
});
