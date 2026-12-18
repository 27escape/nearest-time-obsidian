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
