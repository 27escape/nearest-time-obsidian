import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
import { cmpVersion } from '../tools/release-notes.mjs';

const { notesCmp, notesAction, notesFor } = load(['notesCmp', 'notesAction', 'notesFor']);

test('a first install shows nothing', () => {
  assert.equal(notesAction('0.1.0', ''), 'first');
});

test('an update shows the notice; the same or an older version does not', () => {
  assert.equal(notesAction('0.2.0', '0.1.0'), 'notice');
  assert.equal(notesAction('0.1.0', '0.1.0'), 'none');
  assert.equal(notesAction('0.1.0', '0.2.0'), 'none');
});

test('each development build counts as an update', () => {
  assert.equal(notesAction('0.2.0-beta.3', '0.2.0-beta.2'), 'notice');
  assert.equal(notesAction('0.2.0-beta.3', '0.1.0'), 'notice');
  assert.equal(notesAction('0.2.0', '0.2.0-beta.9'), 'notice');
});

test('versions compare as numbers', () => {
  assert.ok(notesCmp('0.10.0', '0.9.0') > 0);
  assert.ok(notesCmp('1.0.0-beta.8', '1.0.0-beta.7') > 0);
  assert.ok(notesCmp('1.0.0-beta.8', '1.0.0') < 0);
});

test('the plugin and the build compare versions the same way', () => {
  const vs = ['0.1.0', '0.1.1', '0.2.0-beta.1', '0.2.0-beta.12', '0.2.0', '0.10.0', '1.0.0'];
  for (const a of vs) for (const b of vs) assert.equal(Math.sign(notesCmp(a, b)), Math.sign(cmpVersion(a, b)), `${a} vs ${b}`);
});

test('What\u2019s new opens at the installed version, else the newest', () => {
  const notes = [{ version: '0.2.0' }, { version: '0.1.0' }];
  assert.equal(notesFor(notes, '0.1.0').version, '0.1.0');
  assert.equal(notesFor(notes, '0.2.0-beta.4').version, '0.2.0');
  assert.equal(notesFor(notes, '0.3.0-beta.1').version, '0.2.0');
  assert.equal(notesFor([], '0.1.0'), null);
});
