import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const { roundTime, cleanInterval, cleanDirection, INTERVALS } = load(['roundTime', 'cleanInterval', 'cleanDirection', 'INTERVALS']);

/** A local time on 18 Dec 2026. */
const at = (h, m, s = 0, ms = 0) => new Date(2026, 11, 18, h, m, s, ms);
/** 'HH:mm' of a Date, plus ' +1d' when it is the next day. */
const hm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}${d.getDate() !== 18 ? ` +${d.getDate() - 18}d` : ''}`;

test('nearest: below halfway rounds down, halfway and above round up', () => {
  assert.equal(hm(roundTime(at(10, 7, 29), 15, 'nearest')), '10:00');
  assert.equal(hm(roundTime(at(10, 7, 30), 15, 'nearest')), '10:15');
  assert.equal(hm(roundTime(at(10, 22), 15, 'nearest')), '10:15');
  assert.equal(hm(roundTime(at(10, 23), 15, 'nearest')), '10:30');
  assert.equal(hm(roundTime(at(14, 23), 5, 'nearest')), '14:25');
  assert.equal(hm(roundTime(at(14, 22, 29), 5, 'nearest')), '14:20');
});

test('down: to the multiple at or before now', () => {
  assert.equal(hm(roundTime(at(10, 14, 59), 15, 'down')), '10:00');
  assert.equal(hm(roundTime(at(10, 15), 15, 'down')), '10:15');
  assert.equal(hm(roundTime(at(10, 59), 60, 'down')), '10:00');
});

test('up: to the multiple at or after now; a time on a multiple stays', () => {
  assert.equal(hm(roundTime(at(10, 1), 15, 'up')), '10:15');
  assert.equal(hm(roundTime(at(10, 0), 15, 'up')), '10:00');
  assert.equal(hm(roundTime(at(10, 0, 0, 1), 15, 'up')), '10:15'); // a millisecond past counts
  assert.equal(hm(roundTime(at(10, 0, 1), 30, 'up')), '10:30');
});

test('every interval gives a multiple of itself, with no seconds', () => {
  for (const step of INTERVALS) {
    for (const dir of ['nearest', 'down', 'up']) {
      for (let m = 0; m < 24 * 60; m += 7) {
        const d = roundTime(at(Math.floor(m / 60), m % 60, 41), step, dir);
        const mins = d.getHours() * 60 + d.getMinutes();
        assert.equal(mins % step, 0, `${step} ${dir} at minute ${m}`);
        assert.equal(d.getSeconds() + d.getMilliseconds(), 0);
      }
    }
  }
});

test('1 minute: seconds round the minute', () => {
  assert.equal(hm(roundTime(at(10, 7, 29), 1, 'nearest')), '10:07');
  assert.equal(hm(roundTime(at(10, 7, 30), 1, 'nearest')), '10:08');
  assert.equal(hm(roundTime(at(10, 7, 59), 1, 'down')), '10:07');
});

test('midnight: rounding up passes into the next day', () => {
  assert.equal(hm(roundTime(at(23, 53), 15, 'nearest')), '00:00 +1d');
  assert.equal(hm(roundTime(at(23, 59, 1), 60, 'up')), '00:00 +1d');
  assert.equal(hm(roundTime(at(23, 53), 15, 'down')), '23:45');
  assert.equal(hm(roundTime(at(0, 7), 15, 'nearest')), '00:00');
});

test('the input date is not changed', () => {
  const d = at(10, 7, 30);
  roundTime(d, 15, 'up');
  assert.equal(d.getMinutes(), 7);
  assert.equal(d.getSeconds(), 30);
});

test('unknown intervals and directions fall back to 5 and nearest', () => {
  assert.equal(cleanInterval(7), 5);
  assert.equal(cleanInterval('15'), 15);
  assert.equal(cleanInterval(undefined), 5);
  assert.equal(cleanDirection('sideways'), 'nearest');
  assert.equal(cleanDirection('up'), 'up');
  assert.equal(hm(roundTime(at(10, 8), 'x', 'x')), '10:10');
});
