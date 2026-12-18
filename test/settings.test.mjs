import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const { DEFAULT_SETTINGS, loadSettings, settingValue, settingItems, settingsLint, settingsKeys } = load(['DEFAULT_SETTINGS', 'loadSettings', 'settingValue', 'settingItems', 'settingsLint', 'settingsKeys']);
const plain = (o) => JSON.parse(JSON.stringify(o));

test('the defaults', () => {
  assert.deepEqual(plain(DEFAULT_SETTINGS), { interval: 5, direction: 'nearest', format: 'HH:mm', prefix: '', suffix: '', trigger: '/now', notesSeen: '' });
});

test('loading: nothing saved gives the defaults', () => {
  assert.deepEqual(plain(loadSettings(null)), plain(DEFAULT_SETTINGS));
  assert.deepEqual(plain(loadSettings(undefined)), plain(DEFAULT_SETTINGS));
});

test('loading keeps what was saved, spaces included, and unknown keys', () => {
  const s = loadSettings({ interval: 15, direction: 'up', prefix: '** ', suffix: ' **', trigger: '', later: 1 });
  assert.equal(s.interval, 15);
  assert.equal(s.direction, 'up');
  assert.equal(s.prefix, '** ');
  assert.equal(s.suffix, ' **');
  assert.equal(s.trigger, '');
  assert.equal(s.later, 1);
});

test('loading repairs bad values', () => {
  const s = loadSettings({ interval: 7, direction: 'sideways', format: 3, prefix: null });
  assert.equal(s.interval, 5);
  assert.equal(s.direction, 'nearest');
  assert.equal(s.format, 'HH:mm');
  assert.equal(s.prefix, '');
});

test('values from the page: dropdowns give strings, text is kept as typed', () => {
  assert.equal(settingValue('interval', '30'), 30);
  assert.equal(settingValue('interval', 'x'), 5);
  assert.equal(settingValue('direction', 'down'), 'down');
  assert.equal(settingValue('prefix', '  '), '  ');
  assert.equal(settingValue('suffix', undefined), '');
});

test('every control on the page is a saved setting, and every user setting is on the page', () => {
  const keys = settingsKeys(settingItems(() => {}));
  for (const k of keys) assert.ok(k in DEFAULT_SETTINGS, `${k} has no default`);
  for (const k of Object.keys(DEFAULT_SETTINGS).filter((k) => k !== 'notesSeen')) assert.ok(keys.includes(k), `${k} is not on the page`);
});

test('the page wording follows the settings guidelines', () => {
  assert.deepEqual(plain(settingsLint(settingItems(() => {}))), []);
});

test('the lint finds wording problems', () => {
  const p = settingsLint([{ name: 'round To', desc: 'One. Two.' }, { heading: 'Format Settings', items: [] }]);
  // lower-case start, two sentences, and the heading is not in sentence case and says "settings"
  assert.equal(p.length, 4);
});
