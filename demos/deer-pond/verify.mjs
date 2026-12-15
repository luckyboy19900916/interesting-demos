// node verify.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(here, f));
const code = fs.readdirSync(here).filter((f) => f.endsWith('.js'));
const sources = ['index.html', ...code].map(f => [f, read(f).toString()]);

test('all modules, artwork and web fonts are present', () => {
  for (const [f, src] of sources) {
    for (const [, spec] of src.matchAll(/['"](\.\.?\/[^'"\s]+)['"]/g)) {
      const target = path.resolve(here, path.dirname(f), spec);
      assert.ok(target.startsWith(here + path.sep) && fs.statSync(target).isFile(), f + ' -> ' + spec);
    }
  }
  for (const [name, width, height] of [['pond',1024,1536], ['pond-wide',1536,1024]]) {
    const pond = read('art/' + name + '.jpg'); let i = 2;   // walk the JPEG markers to the frame header
    assert.equal(pond.readUInt16BE(0), 0xffd8, name);
    while (i < pond.length && !(pond[i + 1] >= 0xc0 && pond[i + 1] <= 0xc2)) i += 2 + pond.readUInt16BE(i + 2);
    assert.deepEqual([pond.readUInt16BE(i + 7), pond.readUInt16BE(i + 5)], [width,height], name);
  }
  assert.equal(read('art/fawn.png')[25], 6, 'fawn needs RGBA');
});

test('the book has no external URLs', () => {
  for (const [f, src] of sources) {
    assert.doesNotMatch(src, /(?:https?|wss?|ftp):|["'(]\s*\/\//i, f);
    assert.doesNotMatch(src, /original-frames|reference\//, f);
  }
});

test('the font has every character that is shown', () => {
  const font = charset(read('fonts/book.woff2'));
  const text = sources.map(([f, src]) => f.endsWith('.js') ? src.replace(/\/\/.*$/gm, '') : src).join('');
  const missing = [...new Set(text.match(/[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]/g))].filter((c) => !font.has(c.codePointAt(0)));
  assert.deepEqual(missing, []);
});

test('the font licence is included', () => {
  const licence = read('fonts/OFL.txt').toString();
  assert.match(licence, /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.match(licence, /DISCLAIMER/);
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
