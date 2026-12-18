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
