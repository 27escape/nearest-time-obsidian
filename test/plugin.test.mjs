// The plugin as a whole, against a small Obsidian: commands, the /now menu, the settings page and What's new.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeFormat } from './load.mjs';

/** A one-line-per-entry editor: the lines, the selections, and what was done to it. */
function fakeEditor(lines, cursor) {
  return {
    lines,
    cursor,
    getLine(n) {
      return this.lines[n];
    },
    replaceSelection(text) {
      const l = this.lines[this.cursor.line];
      this.lines[this.cursor.line] = l.slice(0, this.cursor.ch) + text + l.slice(this.cursor.ch);
      this.cursor = { line: this.cursor.line, ch: this.cursor.ch + text.length };
    },
    replaceRange(text, from, to) {
      const l = this.lines[from.line];
      this.lines[from.line] = l.slice(0, from.ch) + text + l.slice(to.ch);
    },
    setCursor(c) {
      this.cursor = c;
    },
  };
}

/** A small Obsidian: the classes the plugin extends and the calls it makes. */
function fakeObsidian(saved) {
  const notices = [];
  class Plugin {
    constructor() {
      // Obsidian's own Slash commands menu is already in the list, ahead of plugins
      this.app = { workspace: { onLayoutReady: (f) => (this.ready = f), editorSuggest: { suggests: [{ core: 'slash-commands' }] } } };
      this.manifest = { id: 'nearest-time', name: 'Nearest Time', version: '0.2.0' };
      this.commands = {};
      this.data = saved;
    }
    addCommand(c) {
      this.commands[c.id] = c;
    }
    registerEditorSuggest(s) {
      this.suggest = s;
      this.app.workspace.editorSuggest.suggests.push(s); // as Obsidian does: at the end
    }
    addSettingTab(t) {
      this.tab = t;
    }
    async loadData() {
      return this.data;
    }
    async saveData(d) {
      this.data = JSON.parse(JSON.stringify(d));
    }
  }
  class EditorSuggest {
    constructor(app) {
      this.app = app;
    }
    close() {
      this.closed = true;
    }
  }
  class PluginSettingTab {
    constructor(app, plugin) {
      this.app = app;
      this.plugin = plugin;
    }
  }
  class Modal {
    open() {
      this.opened = true;
    }
  }
  class Notice {
    constructor(text) {
      notices.push(text);
      this.messageEl = { addEventListener: (ev, f) => (this.click = f) };
    }
  }
  // moment: only format is used, through timeText's formatter
  const moment = (d) => ({ format: (p) => fakeFormat(d, p) });
  return { ob: { Plugin, EditorSuggest, PluginSettingTab, Modal, Notice, moment }, notices };
}

async function start(saved) {
  const { ob, notices } = fakeObsidian(saved);
  const { NearestTimePlugin } = load(['NearestTimePlugin'], ob);
  const p = new NearestTimePlugin();
  await p.onload();
  return { p, notices };
}
const hhmm = /^\*\*\d\d:\d\d\*\*$/;

test('the commands are there, with no default hotkeys', async () => {
  const { p } = await start({});
  assert.deepEqual(Object.keys(p.commands).sort(), ['insert-time', 'insert-time-down', 'insert-time-up', 'whats-new']);
  for (const c of Object.values(p.commands)) assert.equal(c.hotkeys, undefined);
});

test('Insert time puts the formatted time in at the cursor', async () => {
  const { p } = await start({ prefix: '**', suffix: '**', interval: 15 });
  const ed = fakeEditor(['- '], { line: 0, ch: 2 });
  p.commands['insert-time'].editorCallback(ed);
  assert.match(ed.lines[0].slice(2), hhmm);
  assert.equal(Number(ed.lines[0].slice(7, 9)) % 15, 0);
});

test('rounded down is never later than rounded up', async () => {
  const { p } = await start({ interval: 60 });
  const a = fakeEditor([''], { line: 0, ch: 0 });
  const b = fakeEditor([''], { line: 0, ch: 0 });
  p.commands['insert-time-down'].editorCallback(a);
  p.commands['insert-time-up'].editorCallback(b);
  assert.match(a.lines[0], /^\d\d:00$/);
  assert.match(b.lines[0], /^\d\d:00$/);
  assert.ok(a.lines[0] <= b.lines[0] || b.lines[0] === '00:00');
});

test('the /now menu: opens after a space, lists three times, replaces the trigger', async () => {
  const { p } = await start({ prefix: '**', suffix: '**', direction: 'down' });
  const s = p.suggest;
  const ed = fakeEditor(['- Call with Priya Shah /now'], { line: 0, ch: 27 });
  const ctx = s.onTrigger(ed.cursor, ed);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx)), { start: { line: 0, ch: 23 }, end: { line: 0, ch: 27 }, query: '' });
  const items = s.getSuggestions();
  assert.deepEqual(JSON.parse(JSON.stringify(items.map((i) => i.dir))), ['down', 'nearest', 'up']);
  for (const i of items) assert.match(i.text, hhmm);
  s.context = { editor: ed, start: ctx.start, end: ctx.end };
  s.selectSuggestion(items[0]);
  assert.match(ed.lines[0], /^- Call with Priya Shah \*\*\d\d:\d\d\*\*$/);
  assert.deepEqual(JSON.parse(JSON.stringify(ed.cursor)), { line: 0, ch: ed.lines[0].length });
  assert.equal(s.closed, true);
});

test('the /now menu goes ahead of Obsidian\u2019s Slash commands menu (0.1.0 bug)', async () => {
  const { p } = await start({});
  const list = p.app.workspace.editorSuggest.suggests;
  assert.equal(list[0], p.suggest);
  assert.equal(list.length, 2);
});

test('the /now menu stays shut inside a link and when turned off', async () => {
  const { p } = await start({});
  const ed = fakeEditor(['see https://example.com/now'], { line: 0, ch: 27 });
  assert.equal(p.suggest.onTrigger(ed.cursor, ed), null);
  p.settings.trigger = '';
  const ed2 = fakeEditor(['/now'], { line: 0, ch: 4 });
  assert.equal(p.suggest.onTrigger(ed2.cursor, ed2), null);
});

test('the settings page: values in and out, saved, and the preview follows', async () => {
  const { p } = await start({});
  const tab = p.tab;
  assert.equal(tab.id, 'nearest-time');
  const defs = tab.getSettingDefinitions();
  assert.ok(defs.length >= 4);
  assert.equal(tab.getControlValue('interval'), '5');
  // draw the preview row, as Obsidian would
  const row = { descEl: { text: '', addClass() {}, setText(t) { this.text = t; } }, setName() { return this; } };
  const fmt = defs.find((d) => d.heading === 'Format');
  fmt.items.find((i) => i.name === 'Preview').render(row);
  assert.match(row.descEl.text, /^Nearest: \d\d:\d\d .*Rounded down: \d\d:\d\d .*Rounded up: \d\d:\d\d$/);
  await tab.setControlValue('interval', '30');
  await tab.setControlValue('prefix', '** ');
  assert.equal(p.data.interval, 30);
  assert.equal(p.data.prefix, '** ');
  assert.match(row.descEl.text, /^Nearest: \*\* \d\d:[03]0 /);
});

test("What's new: nothing on a first install, a notice after an update", async () => {
  const first = await start({});
  await first.p.ready();
  assert.equal(first.notices.length, 0);
  assert.equal(first.p.data.notesSeen, '0.2.0');

  const updated = await start({ notesSeen: '0.1.0' });
  await updated.p.ready();
  assert.equal(updated.notices.length, 1);
  assert.match(updated.notices[0], /Nearest Time is now 0\.2\.0/);
  assert.equal(updated.p.data.notesSeen, '0.2.0');

  const same = await start({ notesSeen: '0.2.0' });
  await same.p.ready();
  assert.equal(same.notices.length, 0);
});
