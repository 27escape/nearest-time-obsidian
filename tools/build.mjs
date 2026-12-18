// Build Nearest Time: join the src/ files (order in tools/files.json) into dist/<manifest id>/{main.js,styles.css,manifest.json}.
// No dependencies. node tools/build.mjs [--release]  (without --release: a development build X.Y.Z-beta.N, tools/version.mjs)
// A "/* @src <path> */" line before every file leads from a main.js line back to its file. (From Neon Work's build.)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process'; // build tool only, never in the plugin
import { releaseNotes } from './release-notes.mjs';
import { betaVersion, gitInfo } from './version.mjs';

const o = JSON.parse(fs.readFileSync('tools/files.json', 'utf8'));
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r/g, '').replace(/\n$/, '');
const part = (f) => `/* @src ${f} */\n${read(f)}`;
const manifest = JSON.parse(fs.readFileSync(o.manifest, 'utf8'));
const RELEASE = process.argv.includes('--release');
const notesDir = 'docs/release-notes';
const noteVersions = fs.readdirSync(notesDir).filter((f) => /^\d+\.\d+\.\d+\.md$/.test(f)).map((f) => f.slice(0, -3));
const version = RELEASE ? manifest.version : betaVersion({ ...gitInfo(), manifest: manifest.version, notes: noteVersions });

const js = [read(o.header), ...o.files.map(part)];
// the last few release notes, for What's new (they link to GitHub at each release's tag)
const noteFiles = Object.fromEntries(fs.readdirSync(notesDir).map((f) => [f, read(`${notesDir}/${f}`)]));
js.push(`/* @src docs/release-notes (tools/release-notes.mjs) */\nconst NT_NOTES = ${JSON.stringify(releaseNotes(noteFiles, o.repo))};`);
js.push(`module.exports = ${o.main};`);
const css = (o.css || []).map((f) => `/* @css ${f} */\n${read(f)}`).join('\n');

const dir = `dist/${manifest.id}`;
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}/main.js`, js.join('\n') + '\n');
fs.writeFileSync(`${dir}/styles.css`, css + '\n');
fs.writeFileSync(`${dir}/manifest.json`, JSON.stringify({ ...manifest, version }, null, 2) + '\n');
fs.copyFileSync(o.manifest, 'manifest.json'); // the community list reads manifest.json at the repo root
execFileSync(process.execPath, ['--check', `${dir}/main.js`]);
console.log(`built ${dir} (${version}, ${js.join('\n').split('\n').length} lines)`);
