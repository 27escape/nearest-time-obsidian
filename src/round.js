/* ---- rounding: pure, no Obsidian -------------------------------------------------------------------------------
 * The time is counted in minutes from local midnight (seconds included), rounded to a multiple of the interval, and
 * turned back into a Date with the local clock, so 60 minutes gives whole hours in every time zone and 24:00 becomes
 * the next day's 00:00 (the Date constructor carries the overflow). Tested in test/round.test.mjs. */

/** The intervals offered, in minutes. */
const INTERVALS = [1, 5, 10, 15, 30, 60];

/** The rounding directions: [key, label]. */
const DIRECTIONS = [
  ['nearest', 'Nearest'],
  ['down', 'Rounded down'],
  ['up', 'Rounded up'],
];

/** A known interval, or the default (5) for anything else. */
function cleanInterval(v) {
  const n = Number(v);
  return INTERVALS.includes(n) ? n : 5;
}

/** A known direction, or 'nearest'. */
function cleanDirection(v) {
  return DIRECTIONS.some(([k]) => k === v) ? v : 'nearest';
}

/**
 * date: a Date; interval: minutes; direction: 'nearest' | 'down' | 'up'. Returns a new Date on a multiple of the
 * interval, with no seconds. Nearest: exactly halfway rounds up. Up: a time already on a multiple (to the
 * millisecond) stays.
 */
function roundTime(date, interval, direction) {
  const step = cleanInterval(interval);
  const dir = cleanDirection(direction);
  const minutes = date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60 + date.getMilliseconds() / 60000;
  const below = Math.floor(minutes / step) * step;
  let r;
  if (dir === 'down') r = below;
  else if (dir === 'up') r = minutes === below ? below : below + step;
  else r = minutes - below >= step / 2 ? below + step : below;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, r, 0, 0);
}
