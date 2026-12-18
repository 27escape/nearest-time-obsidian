# Nearest Time — notes for AI agents

Obsidian plugin: inserts the current time rounded to an interval (nearest, down or up), with a format, prefix and
suffix. Plain JavaScript, no runtime dependencies, no bundler: `tools/build.mjs` joins the `src/` files in the order
listed in `tools/files.json`. Work on the `claudeai` branch; `main` only moves forward at a release.

## Read first
- `docs/spec.md`: what the plugin does and why. Change it when the behaviour changes.
- `MAP.md`: every source file with its functions and classes (regenerate: `node tools/map.mjs`).

## Where things are
- `src/_header.js`: the start of `main.js` (requires Obsidian).
- `src/round.js`: rounding, pure (`roundTime`, `INTERVALS`, `DIRECTIONS`).
- `src/format.js`: the text inserted, pure (`timeText`, `nowText`; the formatter is passed in).
- `src/settings-defs.js`: defaults, loading, the settings page's items, `settingsLint` (all pure).
- `src/settings-tab.js`: the settings page on Obsidian's declarative settings API (`getSettingDefinitions`,
  `getControlValue`, `setControlValue`; needs Obsidian 1.13.1).
- `src/suggest.js`: the `/now` menu (`findTrigger` is pure; `NowSuggest` is an `EditorSuggest`).
- `src/whats-new.js`: the notice after an update and the What's new window (`notesAction`, `notesFor` pure).
- `src/plugin.js`: the Plugin class: commands, the menu, settings, What's new.
- `src/styles.css`: theme variables only, no fixed colours.

## Build and test
- `node tools/build.mjs` → `dist/nearest-time/{main.js,styles.css,manifest.json}` (and copies the manifest to the
  repo root). Without `--release` the build is a development build `X.Y.Z-beta.N` (`tools/version.mjs`).
- `node --test test/*.test.mjs`: the unit tests (the real source files with a small Obsidian stand-in,
  `test/load.mjs`).
- `node tools/check.mjs dist`: no network, no `eval` / `innerHTML` / `child_process`, no default hotkeys, file sizes,
  every source file built, manifest and `versions.json` agree.
- `tools/install.sh [vault…]`: build and copy into the sample vault (default) or other vaults.

## Releasing
- Write `docs/release-notes/X.Y.Z.md` first (its text becomes the GitHub release notes and What's new), and add a
  line at the top of the README's `[!NOTE]` block: "**X.Y.Z:** what's new. See [the release notes](docs/release-notes/X.Y.Z.md)."
  The block holds only the current and the previous release (drop the oldest), then the "Earlier releases" line.
- `tools/release.sh patch | minor | major | X.Y.Z [--dry-run]` (`current` shows where releases stand; `retry`
  restarts GitHub's side; `--help` for the steps): it puts the sample vault's settings back as committed, checks,
  sets the version, builds, updates the sample vault, fast-forwards main, tags and pushes. GitHub Actions
  (`.github/workflows/release.yml`) then builds, tests, attests and drafts the release, which the script publishes.

## Rules
- **Change only the note being edited, only when the user asks** (a command or the menu), through the editor
  (`replaceSelection`, `replaceRange`) so one undo removes it. Read and write nothing else in the vault.
- 100% local: no network, no system notifications, no `child_process`, no `eval`, no `innerHTML` with data.
- No default hotkeys (Obsidian's guidelines).
- Keep settings keys and command ids once released; when a default changes, `loadSettings` keeps what users saved.
- UI text in British English, sentence case; `settingsLint` checks the settings page.
- Files: one job each, under 400 lines (soft cap 500). New file = entry in `tools/files.json` + `node tools/map.mjs`.
- Every bug fixed gets a unit test or a check.
- Examples, test data and sample notes use made-up names only (Contoso, Globex, Acme Widgets, Northwind Traders;
  Sam Taylor, Priya Shah, Alex Morgan, Jordan Lee), never names or content from a real vault.
- Commits have no Claude attribution lines (no "Co-Authored-By: Claude", no "Claude-Session"); the author is
  Kevin Mulholland <kevin@27escape.com>.
- Track to-dos in `NEXT-STEPS.md`.
