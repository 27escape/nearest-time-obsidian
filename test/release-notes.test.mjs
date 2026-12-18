import test from 'node:test';
import assert from 'node:assert/strict';
import { releaseNotes, notesLinks } from '../tools/release-notes.mjs';
import { betaVersion } from '../tools/version.mjs';

const REPO = 'https://github.com/27escape/nearest-time-obsidian';

test('release notes: newest first, title dropped, other files left out', () => {
  const n = releaseNotes({ '0.1.0.md': '# Nearest Time 0.1.0\n\nFirst.', '0.10.0.md': '# x\nTen.', '0.2.0.md': 'Two.', 'draft.md': 'no' }, REPO);
  assert.deepEqual(n.map((x) => x.version), ['0.10.0', '0.2.0', '0.1.0']);
  assert.equal(n[2].md, 'First.');
  assert.equal(n[2].url, `${REPO}/blob/0.1.0/docs/release-notes/0.1.0.md`);
});

test('release notes: at most five', () => {
  const files = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((i) => [`0.${i}.0.md`, 'x']));
  assert.equal(releaseNotes(files, REPO).length, 5);
});

test('relative links and pictures point at GitHub', () => {
  const base = `${REPO}/blob/0.1.0`;
  assert.equal(notesLinks('[spec](../spec.md)', base), `[spec](${base}/spec.md)`);
  assert.equal(notesLinks('[help](#settings)', base), `[help](${base}/README.md#settings)`);
  assert.equal(notesLinks('![menu](docs/menu.png)', base), `[🖼 Picture: menu ↗](${base}/docs/menu.png)`);
  assert.equal(notesLinks('[site](https://obsidian.md)', base), '[site](https://obsidian.md)');
});

test('development builds are the next version, beta N', () => {
  assert.equal(betaVersion({ lastTag: '', notes: [], commits: 4, manifest: '0.1.0' }), '0.1.0-beta.4');
  assert.equal(betaVersion({ lastTag: '0.1.0', notes: ['0.1.0'], commits: 0, manifest: '0.1.0' }), '0.1.0');
  assert.equal(betaVersion({ lastTag: '0.1.0', notes: ['0.1.0'], commits: 3, manifest: '0.1.0' }), '0.1.1-beta.3');
  assert.equal(betaVersion({ lastTag: '0.1.0', notes: ['0.1.0', '0.2.0'], commits: 3, manifest: '0.1.0' }), '0.2.0-beta.3');
});
