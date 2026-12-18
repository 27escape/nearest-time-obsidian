#!/usr/bin/env node
// Checks the source and the build against the project's rules. No dependencies (Node 18+).
//   node tools/check.mjs dist     (after node tools/build.mjs)
// Prints each problem and a last line "✓ …" or "N failure(s)"; exits 1 on failures. Warnings don't fail.
// The slim version of Neon Work's check runner: the rules that apply to any of Kevin's plugins.
import fs from 'node:fs';
import path from 'node:path';

const o = JSON.parse(fs.readFileSync('tools/files.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync(o.manifest, 'utf8'));
const distRoot = process.argv[2] || 'dist';
const dist = path.join(distRoot, manifest.id);
const fails = [];
const warns = [];
const fail = (m) => fails.push(m);
const warn = (m) => warns.push(m);

// ---- 100% local, safe DOM: never in the source or the build
const BANNED = [
  [/\bfetch\s*\(/, 'fetch() (no network)'],
  [/\bXMLHttpRequest\b/, 'XMLHttpRequest (no network)'],
  [/\bWebSocket\b/, 'WebSocket (no network)'],
  [/\brequestUrl\b/, 'requestUrl (no network)'],
  [/\bnew\s+Notification\b/, 'system notifications (froze Obsidian on Linux)'],
  [/\bchild_process\b/, 'child_process'],
  [/\beval\s*\(/, 'eval()'],
  [/\bnew\s+Function\s*\(/, 'new Function()'],
  [/\.(innerHTML|outerHTML)\s*=/, 'innerHTML / outerHTML'],
  [/\binsertAdjacentHTML\b/, 'insertAdjacentHTML'],
  [/\bdocument\.write\b/, 'document.write'],
  [/\bconsole\.log\s*\(/, 'console.log (use console.error for real errors only)'],
  [/\bhotkeys\s*:/, 'a default hotkey (Obsidian guidelines: users assign their own)'],
];
const srcFiles = [o.header, ...o.files];
for (const f of srcFiles) {
  const text = fs.readFileSync(f, 'utf8');
  const lines = text.split('\n');
  lines.forEach((l, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(l)) return; // comments may name what is banned
    for (const [re, what] of BANNED) if (re.test(l)) fail(`${f}:${i + 1}: ${what}`);
  });
  // one job per file: target under 400 lines, soft cap 500
  if (lines.length > 500) fail(`${f}: ${lines.length} lines (cap 500): split it`);
  else if (lines.length > 400) warn(`${f}: ${lines.length} lines (target 400)`);
}

// ---- every source file is in the build, and only those
const listed = new Set(srcFiles);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name).replace(/\\/g, '/')]));
for (const f of walk('src')) if (f.endsWith('.js') && !listed.has(f)) fail(`${f}: not in tools/files.json (it would not be built)`);
for (const f of [...srcFiles, ...(o.css || [])]) if (!fs.existsSync(f)) fail(`${f}: listed in tools/files.json but missing`);

// ---- the manifest (Obsidian's community rules) and versions.json
const id = manifest.id || '';
if (!/^[a-z0-9-]+$/.test(id)) fail(`manifest id "${id}": lower-case letters, digits and dashes only`);
if (/obsidian/i.test(id)) fail(`manifest id "${id}" must not contain "obsidian"`);
if (/obsidian/i.test(manifest.name || '')) fail('manifest name must not contain "Obsidian"');
const desc = manifest.description || '';
if (desc.length > 250) fail(`manifest description is ${desc.length} characters (max 250)`);
if (!/[.?!)]$/.test(desc)) fail('manifest description must end with a full stop');
if (/^this plugin/i.test(desc) || /obsidian/i.test(desc)) fail('manifest description: no "This plugin" and no "Obsidian"');
if (!/^\d+\.\d+\.\d+$/.test(manifest.version || '')) fail(`manifest version "${manifest.version}" is not X.Y.Z`);
const root = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
if (JSON.stringify(root) !== JSON.stringify(manifest)) fail('manifest.json at the root differs from src/manifest.json: run node tools/build.mjs');
const versions = JSON.parse(fs.readFileSync('versions.json', 'utf8'));
if (versions[manifest.version] !== undefined && versions[manifest.version] !== manifest.minAppVersion) fail(`versions.json says ${manifest.version} needs ${versions[manifest.version]}, the manifest ${manifest.minAppVersion}`);
for (const f of ['LICENSE', 'README.md']) if (!fs.existsSync(f)) fail(`${f} is missing`);

// ---- the build
if (!fs.existsSync(dist)) fail(`${dist}: no build (run node tools/build.mjs)`);
else {
  for (const f of ['main.js', 'manifest.json', 'styles.css']) if (!fs.existsSync(path.join(dist, f))) fail(`${dist}/${f} is missing`);
  const main = fs.existsSync(path.join(dist, 'main.js')) ? fs.readFileSync(path.join(dist, 'main.js'), 'utf8') : '';
  for (const [re, what] of BANNED.filter(([, w]) => !/console|hotkey/.test(w))) if (re.test(main.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ''))) fail(`${dist}/main.js: ${what}`);
  if (!/module\.exports = \w+;\s*$/.test(main)) fail(`${dist}/main.js: does not end by exporting the plugin class`);
  const built = JSON.parse(fs.readFileSync(path.join(dist, 'manifest.json'), 'utf8'));
  if (!/^\d+\.\d+\.\d+(-beta\.\d+)?$/.test(String(built.version))) fail(`${dist}/manifest.json version "${built.version}" is not X.Y.Z or X.Y.Z-beta.N`);
  const css = fs.existsSync(path.join(dist, 'styles.css')) ? fs.readFileSync(path.join(dist, 'styles.css'), 'utf8') : '';
  if (/!important/.test(css)) warn('styles.css uses !important');
  if (/#[0-9a-f]{3,8}\b|rgba?\(/i.test(css.replace(/\/\*[\s\S]*?\*\//g, ''))) warn('styles.css has fixed colours: use the theme variables');
}

// ---- the release notes for the manifest's version
if (!fs.existsSync(`docs/release-notes/${manifest.version}.md`)) warn(`no docs/release-notes/${manifest.version}.md yet (needed to release it)`);

for (const w of warns) console.log(`warning: ${w}`);
for (const f of fails) console.log(`FAIL: ${f}`);
if (fails.length) {
  console.log(`${fails.length} failure(s)`);
  process.exit(1);
}
console.log(`✓ ${srcFiles.length} source files and ${dist} pass the checks${warns.length ? ` (${warns.length} warning(s))` : ''}`);
