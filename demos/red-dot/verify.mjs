// node demos/red-dot/verify.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const read=f=>fs.readFileSync(path.join(here,f));
const files=['index.html',...fs.readdirSync(here).filter(f=>f.endsWith('.js'))];
const source=files.map(f=>[f,read(f).toString()]);

test('所有模块、图片和字体都在本地，底图尺寸正确，蝴蝶带透明通道',()=>{
  for (const [f,s] of source) {
    const refs=/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\bsrc\s*=\s*|\b(?:url|imageFrom)\(\s*)['"]([^'"\s)]+)/g;
    for(const [,ref] of s.matchAll(refs)) {
      if(ref.startsWith('data:')) continue;
      assert.ok(ref.startsWith('./') && fs.statSync(path.join(here,ref)).isFile(),f+' -> '+ref);
    }
  }
  for(const [file,w,h] of [['lake',1024,1536],['lake-wide',1536,1024]]) {   // JPEG: walk the markers to the frame header
    const jpg=read('art/'+file+'.jpg'); let i=2; assert.equal(jpg.readUInt16BE(0),0xffd8);
    while(i<jpg.length&&!(jpg[i+1]>=0xc0&&jpg[i+1]<=0xc2)) i+=2+jpg.readUInt16BE(i+2);
    assert.deepEqual([jpg.readUInt16BE(i+7),jpg.readUInt16BE(i+5)],[w,h]);
  }
  const png=read('art/butterfly.png');
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[768,512]); assert.equal(png[25],6);
});

test('网页和程序没有外部请求',()=>{
  for(const [f,s] of source) {
    assert.doesNotMatch(s,/https?:\/\/|['"`(]\s*\/\/|\b(?:fetch|WebSocket|XMLHttpRequest|EventSource)\s*\(/i,f);
  }
});

test('字体包含画面中的每个汉字和标点',()=>{
  const font=charset(read('fonts/book.woff2'));
  const shown=source.map(([,s])=>s.replace(/\/\/.*$/gm,'')).join('');
  const missing=[...new Set(shown.match(/[　-ヿ一-鿿＀-￯]/g))].filter(c=>!font.has(c.codePointAt(0)));
  assert.deepEqual(missing,[]);
});

test('附有完整的字体许可',()=>{
  const ofl=read('fonts/OFL.txt').toString();
  assert.match(ofl,/SIL OPEN FONT LICENSE Version 1\.1/);
  assert.match(ofl,/DISCLAIMER/);
  assert.ok(ofl.length>4000);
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
