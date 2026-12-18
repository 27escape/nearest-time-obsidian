import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeFormat } from './load.mjs';

const { timeText, nowText, DEFAULT_FORMAT } = load(['timeText', 'nowText', 'DEFAULT_FORMAT']);
const at = (h, m, s = 0) => new Date(2026, 11, 18, h, m, s);

test('the prefix and suffix go round the time exactly as typed', () => {
  assert.equal(timeText(at(10, 15), { format: 'HH:mm', prefix: '**', suffix: '**' }, fakeFormat), '**10:15**');
  assert.equal(timeText(at(10, 15), { format: 'HH:mm', prefix: '- ', suffix: ' ' }, fakeFormat), '- 10:15 ');
  assert.equal(timeText(at(9, 5), { format: 'HH:mm', prefix: '', suffix: '' }, fakeFormat), '09:05');
});

test('an empty or missing format means HH:mm', () => {
  assert.equal(DEFAULT_FORMAT, 'HH:mm');
  assert.equal(timeText(at(9, 5), { format: '', prefix: '', suffix: '' }, fakeFormat), '09:05');
  assert.equal(timeText(at(9, 5), { format: '   ', prefix: '', suffix: '' }, fakeFormat), '09:05');
  assert.equal(timeText(at(9, 5), {}, fakeFormat), '09:05');
});

test('the format is passed on (12-hour, with a date)', () => {
  assert.equal(timeText(at(21, 15), { format: 'h:mm a' }, fakeFormat), '9:15 pm');
  assert.equal(timeText(at(9, 15), { format: 'YYYY-MM-DD HH:mm' }, fakeFormat), '2026-12-18 09:15');
});

test('nowText rounds then formats', () => {
  const s = { interval: 15, format: 'HH:mm', prefix: '**', suffix: '**' };
  assert.equal(nowText(s, 'nearest', at(10, 8), fakeFormat), '**10:15**');
  assert.equal(nowText(s, 'down', at(10, 8), fakeFormat), '**10:00**');
  assert.equal(nowText(s, 'up', at(10, 1), fakeFormat), '**10:15**');
});

test('a date in the format follows a round-up past midnight', () => {
  const s = { interval: 15, format: 'YYYY-MM-DD HH:mm' };
  assert.equal(nowText(s, 'nearest', at(23, 53), fakeFormat), '2026-12-19 00:00');
});
