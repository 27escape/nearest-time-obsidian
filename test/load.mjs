// Load the plugin's real source files in a sandbox with a tiny Obsidian stand-in and return the named top-level
// values. Each file runs as its own script in one shared context (as in the one-file build), under its own file name,
// so stack traces and coverage name the file. (From Neon Work's test/load.mjs.)
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const o = JSON.parse(fs.readFileSync(new URL('../tools/files.json', import.meta.url), 'utf8'));
class Stub {}
const obsidian = new Proxy({ moment: () => ({ format: () => '' }) }, { get: (t, k) => (k in t ? t[k] : Stub) });

/**
 * names: the top-level names wanted, e.g. ['roundTime']. Loads every source file in build order.
 * over: Obsidian classes and functions to use instead of the stand-ins (test/plugin.test.mjs).
 */
export function load(names, over = null) {
  const ob = over ? new Proxy(over, { get: (t, k) => (k in t ? t[k] : obsidian[k]) }) : obsidian;
  const require = (r) => {
    if (r === 'obsidian') return ob;
    throw new Error('no ' + r);
  };
  const ctx = vm.createContext({ require, module: {}, console, Date, setTimeout, clearTimeout });
  for (const f of [o.header, ...o.files]) {
    const url = new URL(`../${f}`, import.meta.url);
    vm.runInContext(fs.readFileSync(url, 'utf8'), ctx, { filename: fileURLToPath(url) });
  }
  return vm.runInContext(`({ ${names.join(', ')} })`, ctx);
}

/** A small stand-in for moment's format: YYYY MM DD HH H hh h mm a A, other text as is, [literal] kept. */
export function fakeFormat(date, pattern) {
  const pad = (n) => String(n).padStart(2, '0');
  const h12 = date.getHours() % 12 || 12;
  const tokens = {
    YYYY: String(date.getFullYear()),
    MM: pad(date.getMonth() + 1),
    DD: pad(date.getDate()),
    HH: pad(date.getHours()),
    H: String(date.getHours()),
    hh: pad(h12),
    h: String(h12),
    mm: pad(date.getMinutes()),
    a: date.getHours() < 12 ? 'am' : 'pm',
    A: date.getHours() < 12 ? 'AM' : 'PM',
  };
  return pattern.replace(/\[([^\]]*)\]|YYYY|MM|DD|HH|H|hh|h|mm|a|A/g, (m, lit) => (lit !== undefined ? lit : tokens[m]));
}
