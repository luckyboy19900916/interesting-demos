// node demos/red-leaf-spring/verify.mjs - is everything the book needs in the box?
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { SEED, TILES, CHAPTERS } from './story/chapters.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(here, f));
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

test('every module import points at a file that exists', () => {
  for (const f of [...walk(path.join(here, 'engine')), ...walk(path.join(here, 'story'))].filter((f) => f.endsWith('.js'))) {
    for (const [, spec] of fs.readFileSync(f, 'utf8').matchAll(/^\s*(?:import|export)\b[^'"\n]*?(?:from\s*)?['"](\.[^'"]+)['"]/gm)) {
      assert.ok(fs.existsSync(path.resolve(path.dirname(f), spec)), `${path.relative(here, f)} -> ${spec}`);
    }
  }
});

test('textures, sprites and models are present', () => {
  for (const t of Object.values(JSON.parse(read('textures/manifest.json')))) if (t && t.file) assert.ok(fs.existsSync(path.join(here, 'textures', t.file)), t.file);
  const { sprites } = JSON.parse(read('textures/story.json'));
  const used = [...read('story/chapters.js').toString().matchAll(/'(hare|reindeer|snow\w+_\d|trees_\w+_\d)'/g)].map((m) => m[1]);
  for (const name of ['leaf', 'star', ...used]) assert.ok(sprites[name], `sprite ${name}`);
  assert.equal(zlib.gunzipSync(read('models/tiles.glb.bin')).subarray(0, 4).toString(), 'glTF');
  assert.equal(read('models/traveller.glb').subarray(0, 4).toString(), 'glTF');
});

test('the story: four chapters, hand-placed tiles that exist', () => {
  assert.ok(Number.isInteger(SEED));
  assert.deepEqual(CHAPTERS.map((c) => c.id), ['autumn', 'night', 'snow', 'spring']);
  const models = read('engine/core/models.js').toString();
  for (const t of Object.values(TILES)) assert.ok(new RegExp(`^  ${t.split(':')[0]}: \\{`, 'm').test(models), `tile ${t}`);
});

test('the book font has every character the book prints', () => {
  const font = charset(read('fonts/book.woff2'));
  const text = [read('index.html').toString(), ...['chapters', 'main'].map((f) => read(`story/${f}.js`).toString().replace(/^\s*(\/\/|\*).*$/gm, '').replace(/\/\/.*$/gm, ''))].join('');
  const missing = [...new Set(text.match(/[　-ヿ一-鿿＀-￯]/g))].filter((c) => !font.has(c.codePointAt(0)));
  assert.deepEqual(missing, []);
});

test('licences travel with the code', () => {
  for (const f of ['engine/LICENSE', 'vendor/three/LICENSE', 'fonts/OFL.txt']) assert.ok(read(f).length > 500, f);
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
