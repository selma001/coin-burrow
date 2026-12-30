// Drives the real app in throwaway data folders, and saves pictures to test-output/.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { _electron } from 'playwright-core';
import electron from 'electron';
import { emptyData } from '../src/ui/logic.js';

const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'test-output');
fs.mkdirSync(out, { recursive: true });
const NOW = new Date(2026, 11, 30, 10, 0), DATA = 'coin-burrow-data.json';
const nb = s => s.replaceAll(' ', '\u00a0');

/* Made-up numbers from the design screens. */
let n = 0;
const e = (date, category, amount, note, more = {}) => ({ id: `s${++n}`, kind: 'out', amount, category, note, date, repeats: false, createdAt: 1000 - n, ...more });
function sample(extra = []) {
  const d = emptyData();
  Object.assign(d.settings, { goal: 15000, name: 'Sam' });
  d.salaries = [{ month: '2026-01', amount: 85000 }, { month: '2026-10', amount: 90000 }, { month: '2026-12', amount: 90000 }, { month: '2027-01', amount: 90000 }];
  d.entries = [...extra,
    e('2026-12-24', 'gift', 2900, 'Birthday present'), e('2026-12-24', 'bills', 2000, 'Electricity bill'), e('2026-12-24', 'care', 2000, 'Pharmacy'), e('2026-12-24', 'wear', 2000, 'Scarf'),
    e('2026-12-23', 'fun', 4100, 'Game night'), e('2026-12-22', 'go', 1800, 'Taxi'), e('2026-12-21', 'other', 5000, 'Tutoring', { kind: 'in' }), e('2026-12-20', 'out', 3200, 'Pizza with friends'),
    e('2026-12-14', 'food', 8400, 'Market'), e('2026-12-01', 'home', 30000, 'Rent', { repeats: true }),
    e('2026-11-01', 'home', 30000, 'Rent', { repeats: true }), e('2026-11-05', 'phone', 2500, 'Internet', { repeats: true }), e('2026-11-12', 'food', 9000, 'Market'),
    e('2026-07-01', 'home', 30000, 'Rent', { repeats: true }), e('2026-07-09', 'food', 36000, 'Family lunch')];
  return d;
}
async function open(dir, now = NOW) {
  const env = { ...process.env, COIN_BURROW_DATA: dir };
  delete env.ELECTRON_RUN_AS_NODE;
  const app = await _electron.launch({ executablePath: process.env.COIN_BURROW_EXE || electron, args: [...(process.env.COIN_BURROW_EXE ? [] : [root]), '--mute-audio'], env });
  const page = await app.firstWindow(), problems = [];
  page.on('console', m => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', x => problems.push(String(x)));
  await page.clock.setFixedTime(now);
  await page.reload();
  await page.waitForFunction(() => document.querySelector('#hero').textContent);
  const size = async (w, h = 820) => { await app.evaluate(({ BrowserWindow }, s) => { const b = BrowserWindow.getAllWindows()[0]; b.setMinimumSize(1, 1); b.setContentSize(...s); }, [w, h]); await page.waitForFunction(x => Math.abs(innerWidth - x) < 3, w); };
  const text = id => page.locator('#' + id).innerText();
  const shot = async name => { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(250); await page.screenshot({ path: path.join(out, name + '.png'), fullPage: true, scale: 'css' }); };
  const fits = async what => assert.deepEqual(await page.evaluate(() => {
    const bad = [];
    if (document.documentElement.scrollWidth > innerWidth) bad.push('page scrolls sideways');
    for (const el of document.querySelectorAll('header *, main *, .say *, .totals *, dialog[open] *')) {
      const r = el.getBoundingClientRect();
      if (r.width && !el.closest('.sr, thead') && (r.right > document.documentElement.clientWidth + 1 || r.left < -1)) bad.push(`${el.tagName}#${el.id}.${el.className} ${el.textContent.slice(0, 30)}`);
    }
    return bad;
  }), [], what);
  return { app, page, size, text, shot, fits, close: async () => { assert.deepEqual(problems, []); await app.close(); } };
}
const folder = (name, data) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), `burrow-${name}-`)); if (data) fs.writeFileSync(path.join(d, DATA), JSON.stringify(data)); return d; };
const saved = dir => JSON.parse(fs.readFileSync(path.join(dir, DATA), 'utf8'));

const checks = {
  async 'first run, salary, gifts, reopening'(dir) {
    let w = await open(dir), { page } = w;
    await w.size(1280);
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.click('#welcomeForm .btn-main');
    assert.equal(await w.text('welcomeError'), 'Type your name so the hamster knows you.');
    await page.click('#welcomeThemes [data-theme=blue]'); assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'blue');
    await page.fill('#welcomeName', ' Alex '); await page.screenshot({ path: path.join(out, 'welcome.png'), scale: 'css' });
    await page.keyboard.press('Enter');
    assert.equal(await w.text('hero'), 'Hello, Alex!'); await w.shot('first-run-blue');
    await page.click('#settings'); await page.click('#themes [data-theme=pink]'); await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'blue', null, { timeout: 3000 });
    await page.click('#settings'); await page.click('#themes [data-theme=pink]'); await page.click('#settingsForm .btn-main');
    await w.shot('first-run');
    await page.click('#salaryButton');
    await page.fill('#salary', '90 000'); await page.fill('#goal', '15.000'); await page.fill('#momGift', 'x'); await page.keyboard.press('Enter');
    assert.equal(await w.text('settingsError'), 'Use numbers only, like 85000.');
    await page.fill('#name', 'Sam'); await page.fill('#momGift', '6000'); await page.fill('#dadGift', '4000'); await page.fill('#momFor', 'Example reason'); await w.shot('settings');
    await page.keyboard.press('Enter');
    assert.equal(await w.text('hero'), nb('90 000 DA'));
    assert.equal((await w.text('giftLine')).replaceAll('\u00a0', ' '), '10 000 DA still to give in December.');
    await page.click('[data-key=gift-mom]');
    assert.equal(await w.text('hero'), nb('84 000 DA')); assert.match(await w.text('toastText'), /^Gave Mom/);
    await page.click('#undo'); assert.equal(await w.text('hero'), nb('90 000 DA'));
    await page.fill('[data-key=gift-amount-mom]', '7 500'); await page.keyboard.press('Enter');
    await page.click('[data-key=gift-dad]'); await w.shot('gifts');
    assert.equal(await w.text('hero'), nb('78 500 DA')); assert.equal(await w.text('giftLine'), 'Both looked after in December.');
    await page.fill('#amount', 'abc'); await page.click('#save'); assert.ok(await page.isVisible('#amountError'));
    await page.fill('#amount', '1200,50'); await page.fill('#note', '<img src=x onerror=alert(1)>'); await page.click('#save');
    assert.ok((await w.text('rows')).includes('<img src=x')); assert.equal(await page.locator('#rows img[src=x]').count(), 0);
    await w.close();
    assert.equal(saved(dir).entries.length, 3);
    w = await open(dir); assert.equal(await w.text('hero'), nb('77 299,5 DA')); assert.equal(await w.text('caption'), 'Hi Sam! Left in December'); assert.ok(!await w.page.isVisible('#welcome'));
    // Payday on 30 December asks for January. After "Not yet" it asks again in January, and December stays alone.
    assert.equal(await w.page.getAttribute('#paydayMonths [aria-pressed=true]', 'data-month'), '2027-01'); await w.fits('payday'); await w.page.screenshot({ path: path.join(out, 'payday.png'), scale: 'css' });
    await w.page.click('#paydayLater'); await w.close();
    const january = new Date(2027, 0, 5, 10, 0);
    w = await open(dir, january); assert.ok(await w.page.isVisible('#payday')); assert.equal(await w.page.inputValue('#paydayAmount'), nb('90 000'));
    await w.page.click('#paydayLater'); assert.equal(await w.text('hero'), nb('90 000 DA')); await w.close();
    w = await open(dir, january); await w.fits('new month'); await w.page.screenshot({ path: path.join(out, 'new-month.png'), scale: 'css' });
    await w.page.fill('#paydayAmount', 'x'); await w.page.keyboard.press('Enter'); assert.ok(await w.page.isVisible('#paydayError'));
    await w.page.fill('#paydayAmount', '95 000'); await w.page.keyboard.press('Enter'); assert.equal(await w.text('hero'), nb('95 000 DA'));
    await w.page.click('#prev'); assert.equal(await w.text('hero'), nb('77 299,5 DA')); await w.close();
    assert.deepEqual(saved(dir).salaries, [{ month: '2026-12', amount: 90000 }, { month: '2027-01', amount: 95000 }]);
    w = await open(dir, january); assert.ok(!await w.page.isVisible('#payday')); await w.close();
    w = await open(dir, new Date(2027, 0, 29, 10, 0)); await w.page.keyboard.press('Enter'); assert.equal(await w.text('hero'), nb('95 000 DA')); await w.close();
    assert.deepEqual(saved(dir).salaries.at(-1), { month: '2027-02', amount: 95000 });
  },
  async 'month: list, filter, edit, delete, repeats'(dir) {
    const w = await open(dir), { page } = w;
    await w.size(1280); await w.shot('month');
    assert.equal(await w.text('hero'), nb('38 600 DA')); assert.equal((await w.text('line')).replaceAll('\u00a0', ' '), '11 800 DA a day until the 31st, and your savings stay safe.');
    assert.equal((await w.text('compare')).replaceAll('\u00a0', ' '), '14 900 DA more than at this point in November.');
    const rows = () => page.locator('#rows tr').count();
    await page.click('[data-key=bar-food]'); assert.equal(await rows(), 1); assert.equal(await page.evaluate(() => document.activeElement.dataset.key), 'bar-food');
    await page.click('[data-key=bar-food]'); assert.equal(await rows(), 10);
    await page.fill('#search', 'taxi'); assert.equal(await rows(), 1); await page.fill('#search', '');
    await page.click('#bring'); assert.equal(await rows(), 11); assert.ok(!await page.isVisible('#bring')); await page.click('#undo'); assert.equal(await rows(), 10);
    await page.click('#rows tr:nth-child(6) .btn-text'); assert.equal(await page.inputValue('#amount'), nb('1 800')); await w.shot('editing');
    await page.click('#remove'); assert.equal(await rows(), 9); await page.click('#undo'); assert.equal(await rows(), 10);
    await page.click('#rows tr:nth-child(6) .btn-text'); await page.fill('#amount', '2000'); await page.click('#save'); assert.equal(await w.text('hero'), nb('38 400 DA'));
    await page.click('#undo'); assert.equal(await w.text('hero'), nb('38 600 DA'));
    // "I got paid" on any day, for either month, and Undo puts the old salary back.
    await page.click('#paidButton'); await page.fill('#paydayAmount', '91 000'); await page.click('#paydayMonths [data-month="2026-12"]'); assert.equal(await page.inputValue('#paydayAmount'), '91 000');
    await page.screenshot({ path: path.join(out, 'paid.png'), scale: 'css' }); await page.keyboard.press('Escape'); assert.equal(await w.text('hero'), nb('38 600 DA'));
    await page.click('#paidButton'); await page.click('#paydayMonths [data-month="2026-12"]'); await page.fill('#paydayAmount', '91 000'); await page.keyboard.press('Enter'); assert.equal(await w.text('hero'), nb('39 600 DA'));
    await page.click('#undo'); assert.equal(await w.text('hero'), nb('38 600 DA'));
    await page.click('#next'); assert.equal(await w.text('when'), 'January 2027');
    await w.close();
  },
  async 'overspent and default window'(dir) {
    const w = await open(dir);
    assert.deepEqual(await w.app.evaluate(({ BrowserWindow, screen }) => { const b = BrowserWindow.getAllWindows()[0], room = screen.getPrimaryDisplay().workAreaSize; return [b.getSize()[0] === Math.min(1080, room.width), b.getSize()[1] === Math.min(820, room.height), ...b.getMinimumSize()]; }), [true, true, 380, 480]);
    await w.fits('default size'); await w.page.screenshot({ path: path.join(out, 'default-window.png'), scale: 'css' });
    await w.size(1280); assert.equal(await w.text('hero'), nb('13 400 DA')); assert.equal(await w.text('caption'), 'Careful Sam! Overspent in December'); await w.shot('overspent');
    // Offline: the app can't reach the internet even if something asks it to.
    assert.equal(await w.app.evaluate(({ session }) => session.defaultSession.fetch('https://example.com').then(() => 'online', () => 'blocked')), 'blocked');
    await w.close();
  },
  async 'year, narrow window and keyboard'(dir) {
    const w = await open(dir), { page } = w;
    await w.size(1280); await page.click('#viewYear'); await w.shot('year');
    assert.equal(await w.text('line').then(s => s.replaceAll('\u00a0', ' ')), 'July was the hungriest month, with 66 000 DA spent.');
    for (const width of [390, 610, 900]) { await w.size(width); await w.fits(`year ${width}`); }
    await w.size(390); await w.shot('year-narrow');
    await page.click('[data-key="month-2026-12"]'); assert.equal(await w.text('when'), 'December 2026');
    await w.shot('month-narrow'); await w.fits('month 390');
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('#rows .what')].every(x => x.clientWidth > 130)), 'names are squeezed');
    await page.click('#settings'); await w.fits('settings 390'); await page.screenshot({ path: path.join(out, 'settings-narrow.png'), scale: 'css' }); await page.keyboard.press('Escape');
    // Longest name on the narrowest window: the text must end above the hamster.
    await page.click('#settings'); await page.fill('#name', 'Wwwwwwwww Wwwwwwwwww'); await page.click('#themes [data-theme=blue]'); await page.click('#settingsForm .btn-main');
    await w.size(380); await w.fits('long name'); await w.shot('blue-narrow');
    assert.ok(await page.evaluate(() => document.querySelector('.scene').getBoundingClientRect().bottom - document.querySelector('#salaryButton').getBoundingClientRect().bottom > 165), 'text sits on the hamster');
    for (const width of [610, 760, 900]) { await w.size(width); await w.fits(`month ${width}`); }
    await page.click('#settings'); await page.fill('#name', 'Sam'); await page.click('#settingsForm .btn-main');
    await w.size(1280); await w.shot('month-blue');
    // Every control is reachable with Tab and shows the focus ring.
    await page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
    const want = await page.evaluate(() => [...document.querySelectorAll('button, input')].filter(x => x.checkVisibility()).length), seen = new Set();
    for (let i = 0; i < want + 25; i++) {
      await page.keyboard.press('Tab');
      const r = await page.evaluate(() => { const a = document.activeElement; if (a === document.body) return null; a.dataset.seen ??= String(Math.random()); return [a.dataset.seen, getComputedStyle(a).outlineStyle, a.id || a.dataset.key || a.dataset.cat]; });
      if (r) { assert.equal(r[1], 'solid', `no focus ring on ${r[2]}`); seen.add(r[0]); }
    }
    assert.equal(seen.size, want);
    await w.close();
  },
  async 'song, sounds, cursor and mute'(dir) {
    let w = await open(dir), { page } = w;
    const sound = () => page.evaluate(async () => (await import('app://burrow/sound.js')).soundState());
    const until = async (what, test) => { for (let i = 0; i < 60; i++) { if (test(await sound())) return; await page.waitForTimeout(100); } assert.fail(what + ' ' + JSON.stringify(await sound())); };
    await until('song starts by itself', s => s.started && s.running && s.level > 0.1);
    // The song: right length, quiet, never distorted, no silent hole and no click where it loops.
    const song = await page.evaluate(async () => {
      const a = await (await import('app://burrow/sound.js')).renderSong(), rms = (i, n) => Math.sqrt(a.slice(i, i + n).reduce((t, x) => t + x * x, 0) / n);
      const secs = Array.from({ length: Math.floor(a.length / 22050) }, (_, i) => rms(i * 22050, 22050));
      let step = 0; for (let i = 1; i < a.length; i++) step = Math.max(step, Math.abs(a[i] - a[i - 1]));
      return { seconds: a.length / 22050, peak: a.reduce((m, x) => Math.max(m, Math.abs(x)), 0), quietest: Math.min(...secs), loudest: Math.max(...secs), step, seam: Math.abs(a[0] - a.at(-1)) };
    });
    console.log('     song', JSON.stringify(song));
    assert.ok(Math.abs(song.seconds - 51.2) < 0.1 && song.peak < 1 && song.quietest > 0.005 && song.seam <= song.step);
    assert.match(await page.evaluate(() => getComputedStyle(document.querySelector('#save')).cursor), /^url\("data:image\/png/);
    await page.setViewportSize({ width: 900, height: 700 }).catch(() => {});
    await page.click('#mute'); await until('muted', s => !s.music && !s.sounds && s.level < 0.01);
    assert.equal(await page.getAttribute('#mute', 'aria-pressed'), 'true'); await page.screenshot({ path: path.join(out, 'muted.png'), scale: 'css' });
    await page.keyboard.press('Control+m'); await until('back on', s => s.music && s.sounds && s.level > 0.1);
    await page.click('#settings'); await page.uncheck('#music'); await page.uncheck('#pixelCursor'); await page.screenshot({ path: path.join(out, 'settings-sound.png'), scale: 'css' }); await page.click('#settingsForm .btn-main');
    await until('only sounds', s => !s.music && s.sounds);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#save')).cursor), 'pointer');
    await page.click('#mute'); await w.close();
    w = await open(dir); page = w.page; await until('mute is remembered', s => !s.music && !s.sounds && !s.started);
    await page.click('#mute'); await until('only what was on comes back', s => !s.music && s.sounds); await w.close();
  },
};
const data = [null, sample(), sample([e('2026-12-28', 'wear', 52000, 'Winter coat and boots')]), sample(), sample()];
const results = await Promise.allSettled(Object.entries(checks).map(async ([name, run], i) => {
  const dir = folder(i, data[i]);
  await run(dir);
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}));
results.forEach((r, i) => console.log(r.status === 'fulfilled' ? 'ok  ' : 'FAIL', Object.keys(checks)[i], r.reason?.stack?.slice(0, 900) ?? ''));
process.exit(results.some(r => r.status === 'rejected') ? 1 : 0);
