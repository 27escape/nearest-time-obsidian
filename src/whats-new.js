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
