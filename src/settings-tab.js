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
