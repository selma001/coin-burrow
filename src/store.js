// Keeps everything in one local JSON file, with one backup copy beside it.
import fs from 'node:fs';
import path from 'node:path';
import { CATEGORY_NAMES, THEMES, emptyData, isDay } from './ui/logic.js';

const FILE = 'coin-burrow-data.json';
const amount = n => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const text = s => typeof s === 'string';

export function isValid(d) {
  return !!d && d.version === 1 && !!d.settings && amount(d.settings.goal) && text(d.settings.currency)
    && [d.settings.momGift, d.settings.dadGift].every(n => n === undefined || amount(n))
    && (d.settings.theme === undefined || THEMES.includes(d.settings.theme))
    && ['music', 'sounds', 'muted', 'pixelCursor'].every(k => d.settings[k] === undefined || typeof d.settings[k] === 'boolean')
    && [d.settings.name, d.settings.momFor, d.settings.dadFor].every(s => s === undefined || text(s))
    && Array.isArray(d.salaries) && d.salaries.every(s => s && /^\d{4}-(0[1-9]|1[0-2])$/.test(s.month) && amount(s.amount))
    && Array.isArray(d.entries) && d.entries.every(e => e && text(e.id) && (e.kind === 'out' || e.kind === 'in') && amount(e.amount)
      && text(e.note) && text(e.date) && isDay(e.date) && typeof e.repeats === 'boolean' && typeof e.createdAt === 'number'
      && (e.kind === 'in' || Object.hasOwn(CATEGORY_NAMES, e.category)));
}

export function createStore(folder) {
  const file = path.join(folder, FILE), backup = file.replace('.json', '.backup.json'), temp = file + '.tmp';
  const read = f => {
    let raw;
    try { raw = fs.readFileSync(f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return { state: 'missing' }; throw e; }
    try { const data = JSON.parse(raw); if (isValid(data)) return { state: 'ok', data }; } catch { /* damaged: handled below */ }
    return { state: 'damaged' };
  };
  return {
    file,
    /** notice: null, "restored" (backup used) or "damaged" (nothing readable, started empty). */
    load() {
      const main = read(file);
      const withDefaults = d => ({ ...d, settings: { ...emptyData().settings, ...d.settings } });
      if (main.state === 'ok') return { data: withDefaults(main.data), notice: null };
      // Never throw a damaged file away: it may still be readable by hand.
      if (main.state === 'damaged') fs.renameSync(file, file.replace('.json', `.damaged-${Date.now()}.json`));
      const old = read(backup);
      if (old.state === 'ok') return { data: withDefaults(old.data), notice: 'restored' };
      if (old.state === 'damaged') fs.renameSync(backup, backup.replace('.json', `.damaged-${Date.now()}.json`));
      return { data: emptyData(), notice: main.state === 'damaged' || old.state === 'damaged' ? 'damaged' : null };
    },
    save(data) {
      if (!isValid(data)) throw new Error('Refusing to save data that does not look right');
      fs.mkdirSync(folder, { recursive: true });
      const fd = fs.openSync(temp, 'w');
      try { fs.writeFileSync(fd, JSON.stringify(data, null, 1)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
      if (fs.existsSync(file)) fs.copyFileSync(file, backup);
      fs.renameSync(temp, file);
    },
  };
}
