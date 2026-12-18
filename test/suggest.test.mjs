import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const { findTrigger, menuOrder, suggestFirst } = load(['findTrigger', 'menuOrder', 'suggestFirst']);
const plain = (o) => JSON.parse(JSON.stringify(o));

test('the trigger at the start of a line or after a space opens the menu', () => {
  assert.equal(findTrigger('/now', '/now'), 0);
  assert.equal(findTrigger('- /now', '/now'), 2);
  assert.equal(findTrigger('Met Sam Taylor at /now', '/now'), 18);
  assert.equal(findTrigger('\t/now', '/now'), 1);
});

test('the trigger inside other text does not', () => {
  assert.equal(findTrigger('https://example.com/now', '/now'), -1);
  assert.equal(findTrigger('x/now', '/now'), -1);
  assert.equal(findTrigger('/no', '/now'), -1);
  assert.equal(findTrigger('', '/now'), -1);
});

test('an empty trigger turns the menu off', () => {
  assert.equal(findTrigger('/now', ''), -1);
  assert.equal(findTrigger('anything', undefined), -1);
});

test('a trigger of the user\u2019s own', () => {
  assert.equal(findTrigger('Call ;t', ';t'), 5);
  assert.equal(findTrigger(';t', ';t'), 0);
});

test('the menu lists the default rounding first', () => {
  assert.deepEqual(plain(menuOrder('nearest')), ['nearest', 'down', 'up']);
  assert.deepEqual(plain(menuOrder('down')), ['down', 'nearest', 'up']);
  assert.deepEqual(plain(menuOrder('up')), ['up', 'nearest', 'down']);
  assert.deepEqual(plain(menuOrder('?')), ['nearest', 'down', 'up']);
});

test('suggestFirst moves the menu to the front, keeping the others in order', () => {
  const ours = { ours: true };
  const list = ['slash', 'other', ours];
  assert.equal(suggestFirst(list, ours), true);
  assert.deepEqual(list, [ours, 'slash', 'other']);
  assert.equal(suggestFirst(list, ours), true); // already first: unchanged
  assert.deepEqual(list, [ours, 'slash', 'other']);
});

test('suggestFirst changes nothing when Obsidian\u2019s list is not there', () => {
  assert.equal(suggestFirst(undefined, {}), false);
  const list = ['slash'];
  assert.equal(suggestFirst(list, {}), false);
  assert.deepEqual(list, ['slash']);
});
