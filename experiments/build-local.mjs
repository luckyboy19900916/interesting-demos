// Assemble offline demos next to the existing video folders. No original media is embedded.
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const local=resolve(process.argv[2]);
const root=fileURLToPath(new URL('./',import.meta.url));
const read=name=>readFileSync(join(root,name),'utf8');
const clips=read('../docs/REFERENCE-VIDEOS.md').split('\n');
const files={};
for (const [,kind,post] of read('compare.js').matchAll(/^  (\w+): \{[^}]*?post:'([^']+)'/gm)) {
  const row=clips.find(line=>line.includes(post));
  const [,file]=row.match(/`([^`]+\.mp4)`/);
  const folder=readdirSync(local).find(d=>existsSync(join(local,d,file)));
  assert(folder,'缺少本机原片 '+file);
  files[kind]=folder+'/'+file;
  const sha=createHash('sha256').update(readFileSync(join(local,files[kind]))).digest('hex');
  assert(row.includes(sha),'原片校验不符 '+file);
}
assert.equal(Object.keys(files).length,3);
console.log('已核对 3 个视频的 SHA-256');
for(const [entry,target] of [['index.html','交互试验.html'],['office.html','会议室时间轴.html']]){
  const page=read(entry).replace(/<script src="([\w-]+.js)"><\/script>/g,(_,name)=>{
    const src=read(name).replace('const localFiles = {};',()=> 'const localFiles = '+JSON.stringify(files)+';');
    return '<script>\n'+src+'\n</script>';
  });
  const output=join(local,target);
  writeFileSync(output,page);
  console.log('已写入 '+output);
}
