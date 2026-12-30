import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../src/store.js';
import { emptyData } from '../src/ui/logic.js';

const folder = t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coin-burrow-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
};
const withGoal = goal => { const d = emptyData(); d.settings.goal = goal; return d; };

test('a new user starts empty', t => assert.deepEqual(createStore(folder(t)).load(), { data: emptyData(), notice: null }));

test('data survives reopening, with the previous save as backup', t => {
  const dir = folder(t);
  createStore(dir).save(withGoal(1)); createStore(dir).save(withGoal(2));
  assert.equal(createStore(dir).load().data.settings.goal, 2);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'coin-burrow-data.backup.json'))).settings.goal, 1);
  assert.deepEqual(fs.readdirSync(dir).filter(f => f.endsWith('.tmp')), []);
});
test('a damaged file falls back to the backup and is kept', t => {
  const dir = folder(t), s = createStore(dir);
  s.save(withGoal(1)); s.save(withGoal(2)); fs.writeFileSync(s.file, '{"version":1,');
  const got = createStore(dir).load();
  assert.equal(got.notice, 'restored'); assert.equal(got.data.settings.goal, 1);
  assert.ok(fs.readdirSync(dir).some(f => f.includes('damaged')));
  s.save(withGoal(3));
  assert.equal(createStore(dir).load().data.settings.goal, 3);
});
test('nonsense is never written over good data', t => {
  const s = createStore(folder(t));
  s.save(withGoal(5));
  assert.throws(() => s.save({ version: 1 }));
  assert.throws(() => s.save({ ...withGoal(6), entries: [{ id: 'x' }] }));
  assert.equal(s.load().data.settings.goal, 5);
});
