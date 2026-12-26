// Place the offline prototypes beside the user's existing reference folders.
// Original media, operation recordings and reviewer notes never enter the HTML.
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import prototypes from './cases.js';
import recordings from './recordings.mjs';

const root=fileURLToPath(new URL('./',import.meta.url));
const read=name=>readFileSync(join(root,name),'utf8');
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c');
export function buildLocal(local){
  const clips=read('../docs/REFERENCE-VIDEOS.md').split('\n');
  const files={},reviews={},links={};
  for(const [key,item] of Object.entries(prototypes)){
    const row=clips.find(line=>line.includes(item.post));
    assert(row,'原帖未登记视频 '+item.id);
    const [,file]=row.match(/`([^`]+\.mp4)`/);
    const folder=readdirSync(local).find(d=>existsSync(join(local,d,file)));
    assert(folder,'缺少本机原片 '+file);
    files[key]=folder+'/'+file;
    assert(row.includes(sha(join(local,files[key]))),'原片校验不符 '+file);

    const title=item.heading,clip=title+'-实操.mp4',capture=recordings[key];
    const entry=key==='day'?'会议室时间轴.html':'交互试验.html?solo#'+key;
    const compare=item.compare.replace('index.html','交互试验.html');
    const link=links[item.id]={title,entry,compare};
    if(!capture || !existsSync(join(local,clip)))continue;
    if(sha(join(local,clip))!==capture.sha){
      console.warn('实操录屏版本不同，跳过同屏复核 '+clip);
      continue;
    }
    const extras=key==='day'?['会议室时间轴-触屏模拟.mp4','会议室时间轴-同屏对照.png'].filter(f=>existsSync(join(local,f))):[];
    const touch=title+'-触屏模拟.mp4';
    if(capture.touch&&existsSync(join(local,touch))){
      if(sha(join(local,touch))===capture.touch)extras.push(touch);
      else console.warn('触屏录屏版本不同，跳过链接 '+touch);
    }
    const config={...link,key,portrait:!!item.portrait,extras,clip,original:files[key],post:item.post,
      description:item.method,assessment:item.assessment,summary:capture.summary,pairs:capture.pairs,marks:item.marks.map(([time])=>time)};
    const first=title+'-初版实操.mp4';
    if(capture.first&&existsSync(join(local,first))){
      assert.equal(capture.first.shots.length,capture.pairs.length,title+' 初版时间点不全');
      if(sha(join(local,first))===capture.first.sha){
        config.first={clip:first,shots:capture.first.shots};
        extras.push(first);
      }else console.warn('初版录屏版本不同，只对照原片和本次实操 '+first);
    }
    link.review=reviews[key]=title+'-同屏复核.html';
    writeFileSync(join(local,link.review),read('review.html').replace('/*REVIEW*/',()=>json(config)));
  }
  for(const [entry,target] of [['index.html','交互试验.html'],['office.html','会议室时间轴.html']]){
    const page=read(entry).replace(/<script src="([\w-]+\.js)"><\/script>/g,(_,name)=>{
      const src=read(name)
        .replace(/'(art\/[\w-]+\.webp)'/g,(_,file)=>"'data:image/webp;base64,"+readFileSync(join(root,file)).toString('base64')+"'")
        .replace('const localFiles = {};',()=> 'const localFiles = '+json(files)+';')
        .replace('const localReviews = {};',()=> 'const localReviews = '+json(reviews)+';');
      return '<script>\n'+src+'\n</script>';
    });
    writeFileSync(join(local,target),page);
  }
  console.log('已核对 '+Object.keys(files).length+' 段原片，生成离线试验页及 '+Object.keys(reviews).length+' 份同屏复核。');
  return links;
}

if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  assert(process.argv[2],'请指定本机视频根目录');
  buildLocal(resolve(process.argv[2]));
}
