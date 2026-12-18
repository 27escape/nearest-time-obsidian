/* ---- formatting: pure, the date formatter passed in ----------------------------------------------------------------
 * The text inserted: prefix + the time in the user's Moment.js format + suffix, the prefix and suffix exactly as
 * typed. The plugin passes Obsidian's moment; the tests pass a small stand-in. Tested in test/format.test.mjs. */

/** The format used when the setting is empty. */
const DEFAULT_FORMAT = 'HH:mm';

/** fmt(date, pattern) -> text. Uses Obsidian's moment (always there in Obsidian). */
const momentFormat = (date, pattern) => obsidian.moment(date).format(pattern);

/**
 * date: a Date (already rounded); s: { format, prefix, suffix }; fmt(date, pattern): the formatter.
 * Returns the text to insert.
 */
function timeText(date, s, fmt = momentFormat) {
  const pattern = typeof s.format === 'string' && s.format.trim() ? s.format : DEFAULT_FORMAT;
  const str = (v) => (typeof v === 'string' ? v : '');
  return `${str(s.prefix)}${fmt(date, pattern)}${str(s.suffix)}`;
}

/** The text for now, rounded in a direction: what every command and the menu insert. */
function nowText(s, direction, now = new Date(), fmt = momentFormat) {
  return timeText(roundTime(now, s.interval, direction), s, fmt);
}
