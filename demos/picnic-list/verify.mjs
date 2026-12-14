// node demos/picnic-list/verify.mjs - is everything the book needs in its folder?
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(here, f));
const code = fs.readdirSync(here).filter((f) => f.endsWith('.js'));

test('every module import points at a file that exists, the ink engine included', () => {
  const seen = new Set(); const todo = code.map((f) => path.join(here, f));
  while (todo.length) {
    const f = todo.pop(); if (seen.has(f)) continue; seen.add(f);
    for (const [, spec] of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*'(\.[^']+)'/g)) { const to = path.join(path.dirname(f), spec); assert.ok(fs.existsSync(to), `${path.relative(here, f)} -> ${spec}`); todo.push(to); }
  }
  assert.ok(seen.size > 30, 'the ink engine is reached');
});

test('nothing is fetched from anywhere else', () => {
  for (const f of ['index.html', ...code]) assert.ok(!/https?:\/\//.test(read(f).toString()), f);
});

test('the font has every character that is shown', () => {
  const font = charset(read('fonts/book.woff2'));
  const text = [read('index.html').toString(), ...code.map((f) => read(f).toString().replace(/\/\/.*$/gm, ''))].join('');
  const missing = [...new Set(text.match(/[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]/g))].filter((c) => !font.has(c.codePointAt(0)));
  assert.deepEqual(missing, []);
});

test('licences travel with the code', () => {
  for (const f of ['vendor/LICENSE-looseleaf', 'fonts/OFL.txt']) assert.ok(read(f).length > 400, f);
  assert.match(read('ll.css').toString(), /Looseleaf \(MIT/);
});

/** The code points a WOFF2 font covers (cmap format 4 and 12). */
function charset(buf) {
  const tags = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB'];
  let p = 48; let at = 0; let cmap = null;
  const base128 = () => { let v = 0; for (;;) { const b = buf[p++]; v = v * 128 + (b & 127); if (!(b & 128)) return v; } };
  for (let i = 0; i < buf.readUInt16BE(12); i++) {
    const flag = buf[p++]; let tag = tags[flag & 63];
    if ((flag & 63) === 63) { tag = buf.subarray(p, p + 4).toString(); p += 4; }
    let len = base128(); const version = flag >> 6;
    if ((tag === 'glyf' || tag === 'loca') ? version !== 3 : version !== 0) len = base128();
    if (tag === 'cmap') cmap = [at, len];
    at += len;
  }
  const c = zlib.brotliDecompressSync(buf.subarray(p, p + buf.readUInt32BE(20))).subarray(cmap[0], cmap[0] + cmap[1]);
  const out = new Set();
  for (let i = 0; i < c.readUInt16BE(2); i++) {
    const t = c.subarray(c.readUInt32BE(4 + i * 8 + 4)); const format = t.readUInt16BE(0);
    if (format === 4) {
      const n = t.readUInt16BE(6) / 2;
      for (let k = 0; k < n; k++) for (let u = t.readUInt16BE(16 + n * 2 + k * 2); u <= t.readUInt16BE(14 + k * 2) && u < 0xffff; u++) out.add(u);
    } else if (format === 12) {
      for (let k = 0; k < t.readUInt32BE(12); k++) for (let u = t.readUInt32BE(16 + k * 12); u <= t.readUInt32BE(20 + k * 12); u++) out.add(u);
    }
  }
  return out;
}
