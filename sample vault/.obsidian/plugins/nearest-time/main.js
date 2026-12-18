/*
 * Nearest Time: insert the current time, rounded to an interval, with a prefix and suffix.
 * Built by tools/build.mjs from the files in src/ (order in tools/files.json): edit those, not this file.
 * https://github.com/27escape/nearest-time-obsidian (MIT licence)
 */
'use strict';
const obsidian = require('obsidian');
const { Plugin, PluginSettingTab, EditorSuggest, Modal, Notice, MarkdownRenderer } = obsidian;
/* @src src/round.js */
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
/* @src src/format.js */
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
/* @src src/settings-defs.js */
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
/* @src src/settings-tab.js */
/* ---- the settings page: drawn by Obsidian from settingItems() (declarative settings API, Obsidian 1.13.1+) ---- */

class NearestTimeSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
    // Obsidian finds a plugin's settings by the plugin's own id
    this.id = plugin.manifest.id;
    this.name = plugin.manifest.name;
    this.previewEl = null;
  }
  getSettingDefinitions() {
    const p = this.plugin;
    return [
      ...settingItems((s) => this.drawPreview(s)),
      { name: 'Version', render: (s) => s.setName('Version').setDesc(`${p.manifest.name} ${p.manifest.version}`).addButton((b) => b.setButtonText("What's new").onClick(() => p.showNotes())) },
    ];
  }
  /** The preview row: what each direction would insert now. */
  drawPreview(s) {
    s.setName('Preview');
    this.previewEl = s.descEl;
    this.previewEl.addClass('nearest-time-preview');
    this.refreshPreview();
  }
  refreshPreview() {
    if (!this.previewEl) return;
    const st = this.plugin.settings;
    const now = new Date();
    this.previewEl.setText(DIRECTIONS.map(([k, label]) => `${label}: ${nowText(st, k, now)}`).join('   ·   '));
  }
  getControlValue(key) {
    const v = this.plugin.settings[key];
    return key === 'interval' ? String(v) : v;
  }
  async setControlValue(key, value) {
    const p = this.plugin;
    p.settings[key] = settingValue(key, value);
    await p.saveSettings();
    // a text box keeps its focus: only the preview line is redrawn (a full update would redraw the box being typed in)
    this.refreshPreview();
  }
}
/* @src src/suggest.js */
/* ---- the /now menu as you type ------------------------------------------------------------------------------------
 * Typing the trigger text (default /now) at the start of a line or after a space opens a menu with the three
 * roundings; choosing one replaces the trigger text with the time. findTrigger is pure (test/suggest.test.mjs). */

/**
 * before: the line's text up to the cursor; trigger: the trigger text. Returns where the trigger starts (its
 * column), or -1 when the text before the cursor doesn't end with the trigger at the start of the line or after a
 * space (so https://a/now and /nowhere don't open the menu).
 */
function findTrigger(before, trigger) {
  if (typeof trigger !== 'string' || !trigger || typeof before !== 'string') return -1;
  if (!before.endsWith(trigger)) return -1;
  const at = before.length - trigger.length;
  return at === 0 || /\s/.test(before[at - 1]) ? at : -1;
}

/**
 * Obsidian shows one menu as you type: the first in its list that opens. Its own Slash commands menu opens on any
 * "/" and is listed before plugins, so it hid the /now menu (0.1.0 testing). Ours opens only on the exact trigger,
 * so moving it to the front leaves Slash commands working for everything else. list: Obsidian's internal list
 * (app.workspace.editorSuggest.suggests), not in its API: when it isn't there, nothing changes. Returns true when
 * ours is first.
 */
function suggestFirst(list, suggest) {
  if (!Array.isArray(list)) return false;
  const i = list.indexOf(suggest);
  if (i < 0) return false;
  if (i > 0) {
    list.splice(i, 1);
    list.unshift(suggest);
  }
  return true;
}

/** The menu's choices: the default direction first, then the others in their usual order. */
function menuOrder(direction) {
  const first = cleanDirection(direction);
  return [first, ...DIRECTIONS.map(([k]) => k).filter((k) => k !== first)];
}

class NowSuggest extends EditorSuggest {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
  }
  onTrigger(cursor, editor) {
    const trigger = this.plugin.settings.trigger;
    const before = editor.getLine(cursor.line).slice(0, cursor.ch);
    const at = findTrigger(before, trigger);
    if (at < 0) return null;
    return { start: { line: cursor.line, ch: at }, end: cursor, query: '' };
  }
  getSuggestions() {
    const s = this.plugin.settings;
    const now = new Date();
    const label = Object.fromEntries(DIRECTIONS);
    return menuOrder(s.direction).map((dir) => ({ dir, label: label[dir], text: nowText(s, dir, now) }));
  }
  renderSuggestion(item, el) {
    el.addClass('nearest-time-choice');
    el.createSpan({ cls: 'nearest-time-choice-text', text: item.text });
    el.createSpan({ cls: 'nearest-time-choice-label', text: item.label });
  }
  selectSuggestion(item) {
    const c = this.context;
    if (!c) return;
    // the time when chosen (the menu may have been open across a minute)
    const text = nowText(this.plugin.settings, item.dir);
    c.editor.replaceRange(text, c.start, c.end);
    c.editor.setCursor({ line: c.start.line, ch: c.start.ch + text.length });
    this.close();
  }
}
/* @src src/whats-new.js */
/* ---- What's new -----------------------------------------------------------------------------------------------------
 * The last few releases' notes are built into main.js as NT_NOTES by tools/build.mjs (tools/release-notes.mjs):
 * [{ version, md, url }], newest first. After an update (a development build X.Y.Z-beta.N counts too) a notice says so;
 * clicking it opens the notes. Nothing is shown on the first install. The pure parts are tested in
 * test/whats-new.test.mjs. */

/** The notes in this build ([] when there are none, e.g. in unit tests). */
const notesList = () => (typeof NT_NOTES === 'object' && Array.isArray(NT_NOTES) ? NT_NOTES : []);

/** Compare two versions part by part as numbers: negative, 0 or positive. A beta is older than its release.
 * The same rule as cmpVersion in tools/release-notes.mjs: change both together. */
function notesCmp(a, b) {
  const parse = (v) => {
    const [main, pre] = String(v || '').split('-');
    return { p: main.split('.').map((x) => parseInt(x, 10) || 0), beta: pre === undefined ? null : parseInt(pre.replace(/^\D*/, ''), 10) || 0 };
  };
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < Math.max(x.p.length, y.p.length); i++) if ((x.p[i] || 0) !== (y.p[i] || 0)) return (x.p[i] || 0) - (y.p[i] || 0);
  if (x.beta === null || y.beta === null) return (x.beta === null ? 1 : 0) - (y.beta === null ? 1 : 0);
  return x.beta - y.beta;
}

/** What to do at start-up: 'first' (a new install: just remember the version), 'notice', or 'none'. */
function notesAction(installed, seen) {
  if (!seen) return 'first';
  return notesCmp(installed, seen) > 0 ? 'notice' : 'none';
}

/** The notes to open: the installed version's (without its beta), else the newest; null with none. */
function notesFor(notes, installed) {
  const base = String(installed || '').split('-')[0];
  return notes.find((n) => n.version === base) || notes[0] || null;
}

class NotesModal extends Modal {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
  }
  onOpen() {
    const p = this.plugin;
    this.modalEl.addClass('nearest-time-notes');
    this.titleEl.setText(`${p.manifest.name}: what's new`);
    const c = this.contentEl;
    const notes = notesList();
    if (!notes.length) {
      c.createEl('p', { text: 'No release notes in this build.' });
      return;
    }
    const start = notesFor(notes, p.manifest.version);
    for (const n of notes) {
      const box = c.createEl('details', { cls: 'nearest-time-release' });
      if (n === start) box.setAttr('open', '');
      box.createEl('summary', { text: n.version === start.version && p.manifest.version.startsWith(n.version) ? `${n.version} (yours)` : n.version });
      const body = box.createDiv();
      MarkdownRenderer.render(this.app, n.md, body, '', p);
      body.createEl('a', { text: 'On GitHub', href: n.url });
    }
  }
  onClose() {
    this.contentEl.empty();
  }
}
/* @src src/plugin.js */
/* ---- the plugin: commands, the /now menu, settings and What's new ------------------------------------------------ */

class NearestTimePlugin extends Plugin {
  async onload() {
    this.settings = loadSettings(await this.loadData());

    this.addCommand({ id: 'insert-time', name: 'Insert time', editorCallback: (editor) => this.insert(editor, this.settings.direction) });
    this.addCommand({ id: 'insert-time-down', name: 'Insert time rounded down', editorCallback: (editor) => this.insert(editor, 'down') });
    this.addCommand({ id: 'insert-time-up', name: 'Insert time rounded up', editorCallback: (editor) => this.insert(editor, 'up') });
    this.addCommand({ id: 'whats-new', name: "What's new", callback: () => this.showNotes() });

    const suggest = new NowSuggest(this);
    this.registerEditorSuggest(suggest);
    // ahead of Obsidian's Slash commands menu, which otherwise takes every "/" (suggest.js)
    const es = this.app.workspace.editorSuggest;
    suggestFirst(es && es.suggests, suggest);
    this.addSettingTab(new NearestTimeSettingTab(this.app, this));

    this.app.workspace.onLayoutReady(() => this.checkNotes());
  }

  /** Put the time in at every cursor, replacing any selection; one undo removes it. */
  insert(editor, direction) {
    editor.replaceSelection(nowText(this.settings, direction));
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  /** Another device changed the settings (sync): read them again. */
  async onExternalSettingsChange() {
    this.settings = loadSettings(await this.loadData());
  }

  /** After an update: a notice that opens What's new. A first install only remembers the version. */
  async checkNotes() {
    const installed = this.manifest.version;
    const action = notesAction(installed, this.settings.notesSeen);
    if (action === 'none') return;
    if (action === 'notice') {
      const n = new Notice(`${this.manifest.name} is now ${installed}: click to see what's new.`, 15000);
      const el = n.messageEl || n.noticeEl;
      if (el) el.addEventListener('click', () => this.showNotes());
    }
    this.settings.notesSeen = installed;
    await this.saveSettings();
  }

  showNotes() {
    new NotesModal(this).open();
  }
}
/* @src docs/release-notes (tools/release-notes.mjs) */
const NT_NOTES = [{"version":"0.1.0","md":"The first release.\n\n- **Type `/now`** at the start of a line or after a space for a menu with the time rounded to the nearest interval,\n  down or up; pick one and `/now` becomes the time.\n- **Three commands** for hotkeys and the mobile toolbar: *Insert time* (your default rounding), *Insert time\n  rounded down* and *Insert time rounded up*.\n- **Round to** 1, 5, 10, 15, 30 minutes or 1 hour.\n- **Your format**: any Moment.js time format, with a prefix and suffix such as `**` for bold.\n- A preview on the settings page, and this What's new after each update.","url":"https://github.com/27escape/nearest-time-obsidian/blob/0.1.0/docs/release-notes/0.1.0.md"}];
module.exports = NearestTimePlugin;
