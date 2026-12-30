// Year screen: twelve pairs of columns and the year's categories.
import * as L from './logic.js';
import { $, bars, h, nothingYet } from './dom.js';

let app;
export const initYear = shared => { app = shared; };

export function renderYear() {
  const year = app.month.slice(0, 4), y = L.yearSums(app.data, year, app.today()), now = L.monthOf(app.today()), you = app.data.settings.name;
  const money = n => L.formatMoney(n, app.data.settings.currency);
  const tallest = Math.max(1, ...y.months.flatMap(m => [m.cameIn, m.spent]));
  const column = (kind, amount) => h('i', { class: kind, style: { height: `${(amount / tallest) * 100}%` } });
  $('yearTitle').textContent = `${year}, month by month`;
  $('columns').replaceChildren(...y.months.map(m => {
    const words = `${L.monthName(m.month)}: ${money(m.cameIn)} came in, ${money(m.spent)} spent`;
    return h('button', { type: 'button', class: m.month === now ? 'now' : '', title: words, 'aria-label': words, 'data-key': `month-${m.month}`,
      onclick: () => { app.show(m.month, 'month'); $('viewMonth').focus({ preventScroll: true }); scrollTo(0, 0); } },
    h('span', {}, column('in', m.cameIn), column('out', m.spent)), h('div', {}, L.monthName(m.month)[0], h('b', {}, L.monthName(m.month).slice(1, 3))));
  }));
  const groups = L.byCategory(y.entries);
  $('yearBars').replaceChildren(...(groups.length ? bars(groups, money) : [nothingYet(`Nothing spent in ${year}.`)]));
  return {
    entries: y.entries, cameIn: y.cameIn, left: y.kept, button: null,
    caption: `${you ? `${y.kept < 0 ? 'Careful' : 'Hi'} ${you}! ` : ''}${y.kept < 0 ? 'Overspent' : 'Kept'} in ${year}`, hero: money(Math.abs(y.kept)),
    line: y.hungriest ? `${L.monthName(y.hungriest.month)} was the hungriest month, with ${money(y.hungriest.spent)} spent.` : `Nothing spent in ${year}.`,
    totals: [['Came in', money(y.cameIn)], ['Spent', money(y.spent)], ['Spent per month', money(y.perMonth)]],
  };
}
