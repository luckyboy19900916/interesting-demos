// 在本目录或任意工作目录运行 node /path/to/verify.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('.',import.meta.url));
const read = f => readFileSync(new URL(f,import.meta.url));
const files = ['index.html',...readdirSync(dir).filter(f=>f.endsWith('.js'))];
const code = files.map(f=>read(f).toString()).join('\n');

test('入口、脚本、底图和字体引用都能在本目录解析', () => {
  const refs = [...code.matchAll(/(?:(?:\bsrc\s*=\s*|\bfrom\s+|\bimport\s*\(?\s*)['"]|url\(\s*['"]?)([^'")\s>]+)/g)].map(m=>m[1]);
  for (const f of [...files.slice(1),'art/window.png','art/window-wide.png','fonts/book.woff2']) assert.ok(refs.includes('./'+f),f);
  for (const ref of refs) {
    assert.match(ref,/^\.\/[\w./-]+$/);
    assert.ok(!ref.includes('..') && read(ref).length>0,ref);
  }
  for (const [path,w,h] of [['art/window.png',1024,1536],['art/window-wide.png',1536,1024]]) {
    const png = read(path);
    assert.equal(png.toString('ascii',1,4),'PNG',path);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h],path);
  }
  for (const file of files.slice(1)) new Script(read(file).toString(),{filename:file});
});

test('页面和程序没有外部资源或网络请求', () => {
  assert.match(code,/default-src 'none'/);
  assert.doesNotMatch(code,/https?:\/\/|['"(]\s*\/\/|\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|@import|sendBeacon/i);
});

test('霞鹜文楷子集含所有画面用字', () => {
  const covered = fontCoverage(read('fonts/book.woff2'));
  const shown = code.replace(/\/\/.*$/gm,'').match(/[　-ヿ一-鿿＀-￯]/g) ?? [];
  assert.deepEqual([...new Set(shown)].filter(c => !covered.has(c.codePointAt(0))),[]);
});

test('随附字体的完整许可', () => {
  const licence = read('fonts/OFL.txt');
  assert.ok(licence.length>4000);
  assert.match(licence.toString(),/SIL OPEN FONT LICENSE Version 1.1/);
  assert.match(licence.toString(),/Copyright .*LXGW/);
  assert.match(licence.toString(),/DISCLAIMER/);
});

// 解压 WOFF2 的 cmap，用实际字形编号检查覆盖范围。只需 Node 内置模块。
function fontCoverage(font) {
  assert.equal(font.toString('ascii',0,4),'wOF2');
  let pos=48, offset=0, cmap;
  function base128() {
    let n=0;
    for (let i=0; i<5; i++) {
      const b=font.readUInt8(pos++);
      n=n*128+(b&127);
      if (b<128) return n;
    }
    throw new Error('invalid UIntBase128');
  }
  for (let i=0; i<font.readUInt16BE(12); i++) {
    const flags=font[pos++], index=flags&63, version=flags>>6;
    let tag = {0:'cmap',10:'glyf',11:'loca'}[index];
    if (index===63) {
      tag=font.toString('ascii',pos,pos+4);
      pos+=4;
    }
    const original=base128();
    const transformed = tag==='glyf' || tag==='loca' ? version!==3 : version!==0;
    const size=transformed ? base128() : original;
    if (tag==='cmap') cmap=[offset,offset+size];
    offset+=size;
  }
  assert.ok(cmap,'missing cmap');
  const data=brotliDecompressSync(font.subarray(pos,pos+font.readUInt32BE(20))).subarray(...cmap);
  const covered=new Set();
  for (let i=0; i<data.readUInt16BE(2); i++) {
    const table=data.subarray(data.readUInt32BE(8+i*8));
    const word=at=>table.readUInt16BE(at);
    if (word(0)===4) {
      const count=word(6)/2;
      for (let j=0; j<count; j++) {
        const end=word(14+j*2), start=word(16+2*count+j*2);
        const delta=word(16+4*count+j*2), at=16+6*count+j*2;
        const range=word(at);
        for (let u=start; u<=end && u<65535; u++) {
          const gid=range ? word(at+range+2*(u-start)) : u;
          if ((!range || gid) && ((gid+delta)&65535)) covered.add(u);
        }
      }
    } else if (word(0)===12) {
      for (let j=0; j<table.readUInt32BE(12); j++) {
        const at=16+j*12, start=table.readUInt32BE(at), end=table.readUInt32BE(at+4);
        const gid=table.readUInt32BE(at+8);
        for (let u=start; u<=end; u++) if (gid+u-start) covered.add(u);
      }
    }
  }
  return covered;
}
