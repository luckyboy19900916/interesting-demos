// node verify.mjs - is everything the book needs in its folder?
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(here, f));
const code = fs.readdirSync(here).filter((f) => f.endsWith('.js'));

test('the book has its modules, both sets of plates, transparent poses and preview', () => {
  assert.match(read('index.html').toString(), /src="\.\/main\.js"/);
  assert.ok(code.includes('main.js'));
  for (const f of code) for (const [, spec] of read(f).toString().matchAll(/from '(\.[^']+)'/g)) assert.ok(fs.existsSync(path.join(here, spec)), `${f} -> ${spec}`);
  function png(name, width, height, alpha = false) {
    const b = read('art/' + name + '.png');
    assert.equal(b.readUInt32BE(0), 0x89504e47, name);
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [width,height], name);
    if (alpha) assert.equal(b[25], 6, name);
  }
  function jpg(name, width, height) {   // walk the JPEG markers to the frame header
    const b = read('art/' + name + '.jpg'); let i = 2;
    assert.equal(b.readUInt16BE(0), 0xffd8, name);
    while (i < b.length && !(b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2)) i += 2 + b.readUInt16BE(i + 2);
    assert.deepEqual([b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)], [width,height], name);
  }
  for (let i=1; i<=4; i++) {
    jpg('ch'+i,1024,1536);
    jpg('ch'+i+'-wide',1536,1024);
  }
  for (const name of ['girl-1','girl-2','girl-wave']) png(name,408,544,true);
  for (const name of ['dog-1','dog-2','dog-sit']) png(name,384,284,true);
  png('mom',416,624,true);
  assert.equal(read('preview.jpg').readUInt16BE(0),0xffd8);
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
  for (const f of ['fonts/OFL.txt']) assert.ok(read(f).length > 500, f);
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
