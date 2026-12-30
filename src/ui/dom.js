import { CATS } from './assets/sprites.js';

export const $ = id => document.getElementById(id);

/** Builds an element. Text always goes in as text, so a note can never become HTML. */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [name, value] of Object.entries(v)) el.style.setProperty(name, value);
    else el.setAttribute(k, v);
  }
  el.append(...children.filter(c => c != null && c !== false));
  return el;
}
export const icon = id => h('img', { src: `assets/icons/${id}.png`, alt: '' });

/** Category bars. With onPick they are buttons that filter the list. */
export function bars(groups, money, picked, onPick) {
  return groups.map(g => {
    const c = CATS.find(x => x.id === g.id);
    return h(onPick ? 'button' : 'div', onPick ? { type: 'button', class: 'bar', 'data-key': `bar-${g.id}`, 'aria-pressed': String(picked === g.id), onclick: () => onPick(g.id) } : { class: 'bar' },
      icon(g.id),
      h('span', {}, h('span', { class: 'words' }, h('span', {}, c.name), h('span', {}, `${money(g.amount)} · ${g.percent}%`)),
        h('i', {}, h('u', { style: { width: `${(g.amount / groups[0].amount) * 100}%`, background: `var(--c-${g.id})` } }))));
  });
}
export const nothingYet = text => h('div', { class: 'empty' }, h('div', {}, icon('food'), icon('home'), icon('fun')), h('p', {}, text));

/** Shows or clears a message under one or more fields. */
export function setError(message, box, ...fields) {
  box.hidden = !message;
  box.textContent = message || '';
  for (const f of fields) if (message) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid');
}
