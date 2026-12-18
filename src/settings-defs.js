/* ---- settings: defaults, loading and the page's items (pure) -------------------------------------------------------
 * Saved in data.json. Keys never change once released (users' saved settings use them); when a default changes,
 * loadSettings keeps what the user saved. Tested in test/settings.test.mjs. */

const DEFAULT_SETTINGS = {
  interval: 5, // minutes: one of INTERVALS
  direction: 'nearest', // the default rounding: nearest | down | up
  format: DEFAULT_FORMAT, // Moment.js format
  prefix: '', // before the time, exactly as typed
  suffix: '', // after the time, exactly as typed
  trigger: '/now', // the menu's trigger text; empty turns the menu off
  notesSeen: '', // the last version whose What's new was shown ('' before the first start)
};

/** Saved data (or nothing) -> settings: defaults filled in, values checked, unknown keys kept. */
function loadSettings(saved) {
  const s = Object.assign({}, DEFAULT_SETTINGS, saved && typeof saved === 'object' ? saved : {});
  s.interval = cleanInterval(s.interval);
  s.direction = cleanDirection(s.direction);
  for (const k of ['format', 'prefix', 'suffix', 'trigger', 'notesSeen']) if (typeof s[k] !== 'string') s[k] = DEFAULT_SETTINGS[k];
  return s;
}

/** A value from the settings page -> the value stored (dropdowns give strings). */
function settingValue(key, value) {
  if (key === 'interval') return cleanInterval(value);
  if (key === 'direction') return cleanDirection(value);
  return typeof value === 'string' ? value : String(value ?? '');
}

/** The settings page's items, for Obsidian's declarative settings API. preview(setting): draws the preview line. */
function settingItems(preview) {
  const intervals = Object.fromEntries(INTERVALS.map((n) => [String(n), n === 1 ? '1 minute' : n === 60 ? '1 hour' : `${n} minutes`]));
  return [
    { name: 'Round to', desc: 'The interval the time is rounded to.', control: { type: 'dropdown', key: 'interval', options: intervals } },
    { name: 'Default rounding', desc: 'Used by Insert time and listed first in the menu.', control: { type: 'dropdown', key: 'direction', options: Object.fromEntries(DIRECTIONS) } },
    {
      type: 'group',
      heading: 'Format',
      items: [
        { name: 'Time format', desc: 'A Moment.js format, such as HH:mm or h:mm a; empty means HH:mm.', control: { type: 'text', key: 'format', placeholder: DEFAULT_FORMAT } },
        { name: 'Prefix', desc: 'Text before the time, spaces included, such as ** for bold.', control: { type: 'text', key: 'prefix', placeholder: '**' } },
        { name: 'Suffix', desc: 'Text after the time, spaces included.', control: { type: 'text', key: 'suffix', placeholder: '**' } },
        { name: 'Preview', render: preview },
      ],
    },
    {
      type: 'group',
      heading: 'Menu as you type',
      items: [{ name: 'Menu trigger', desc: 'Typing this opens the time menu; empty turns the menu off.', control: { type: 'text', key: 'trigger', placeholder: '/now' } }],
    },
  ];
}

/** Proper names allowed a capital inside a sentence-case label. */
const LINT_PROPER = new Set(['Moment', 'Obsidian', 'Nearest', 'Time', 'Insert', 'HH', 'mm']);

/** Problems with the items' wording (sentence case, one short sentence per description): from Neon Work. */
function settingsLint(items) {
  const problems = [];
  const sentence = (text, where) => {
    const words = String(text).split(/\s+/).filter(Boolean);
    if (/^[a-z]/.test(words[0] || '')) problems.push(`${where}: "${text}" does not start with a capital`);
    else if (words.slice(1).some((w) => /^[A-Z][a-z]/.test(w) && !LINT_PROPER.has(w.replace(/[^A-Za-z]/g, '')))) problems.push(`${where}: "${text}" is not in sentence case`);
  };
  for (const it of items || []) {
    const label = it.heading || it.name;
    if (it.heading) {
      sentence(it.heading, 'heading');
      if (/settings/i.test(it.heading)) problems.push(`heading: "${it.heading}" says "settings"`);
    } else if (it.name) sentence(it.name, 'name');
    if (typeof it.desc === 'string') {
      if (it.desc.length > 120) problems.push(`${label}: desc is ${it.desc.length} characters (max 120)`);
      if (/[.!?]\s+\S/.test(it.desc)) problems.push(`${label}: desc has more than one sentence`);
    }
    if (Array.isArray(it.items)) problems.push(...settingsLint(it.items));
  }
  return problems;
}

/** Every control key in the items, deep. */
function settingsKeys(items) {
  const out = [];
  for (const it of items || []) {
    if (it.control && it.control.key !== undefined) out.push(it.control.key);
    if (Array.isArray(it.items)) out.push(...settingsKeys(it.items));
  }
  return out;
}
