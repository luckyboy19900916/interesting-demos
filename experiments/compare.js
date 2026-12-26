// Local packs add relative MP4 links here. Nothing is uploaded or fetched from a third party.
const localFiles = {};
const localReviews = {};
const options=new URLSearchParams(location.search);
const el=id=>document.getElementById(id);
const video=document.querySelector('video');
const canvas=el('canvas');
let current, preview, removeCanvas, objectURL;
function run(auto=false, moment=-1) {
  removeCanvas?.();
  preview=auto;
  el('replay').textContent=auto?'自己试':'看演示';
  el('reset').textContent=current==='day'?'复位':'重置';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let store;
  const sample=moment>=0;
  if(!sample){
    for(const btn of el('marks').children)btn.setAttribute('aria-pressed','false');
    el('moment').textContent='';
  }
  el('how').textContent=sample?(current==='day'?'已定位到示例日程，预约仅本次有效。点「复位」可返回个人日程。':current==='ticket'?'按住船票可从当前姿态接手拖动，或按空格继续。':'在当前阶段按住画面接球，或按空格继续。'):prototypes[current].how;
  if(current==='day' && !auto && !sample) {
    try {store=window.localStorage;} catch { /* private browsing, keep in memory */ }
  }
  const view=current==='day'?daylight(store,reduce):current==='ticket'?ticket(reduce&&!sample):shards(reduce);
  if(sample) {
    jumpToMoment(current,view,moment);
    if(current==='ticket')view.state.reduced=reduce;
    if(current!=='day') {
      let frozen=true;
      const {tick,down,key,blur}=view;
      view.tick=dt=>!frozen && tick(dt);
      view.down=p=>{frozen=false;down(p);};
      view.blur=()=>{if(!frozen)blur();};
      view.key=(k,repeat)=>{
        if(frozen && k===' '){frozen=false;return true;}
        const handled=key(k,repeat);
        if(handled)frozen=false;
        return handled;
      };
    }
  }
  if (auto) {
    let step=0,acc=0,finished=false;
    const tick=view.tick, name=current;
    removeCanvas=mount(canvas,{
      get w(){return view.w;}, get h(){return view.h;},
      resize:view.resize, draw:view.draw, describe:view.describe,
      down(){run();},move(){},up(){},blur(){},
      key(k){if(k==='Escape')run();return true;},
      tick(dt) {
        if(finished)return false;
        acc+=dt;
        while(acc>=1/60 && !finished) {
          finished=replay(name,view,step++);
          tick(1/60);acc-=1/60;
        }
        return true;
      }
    });
  } else removeCanvas=mount(canvas,view);
}
function display() {
  const key=location.hash.slice(1);
  current=Object.hasOwn(prototypes,key)?key:'day';
  const item=prototypes[current];
  for (const a of document.querySelectorAll('nav a'))a.setAttribute('aria-current',String(a.hash==='#'+current));
  el('layout').classList.toggle('portrait',current!=='day');
  el('name').textContent=item.heading;
  canvas.setAttribute('aria-label',item.heading+'交互原型');
  for(const k of ['category','keys','rating','result','gap'])el(k).textContent=item[k];
  el('source').textContent=item.credit;
  el('code').href=item.source;
  el('review').href='README.md#'+current;
  el('implementation').hidden=!!localFiles[current];
  el('local-review').hidden=!localReviews[current];
  if(localReviews[current])el('local-review').querySelector('a').href=localReviews[current];
  el('post').href=item.post;
  el('site').hidden=!item.site;
  if(item.site)el('site').href=item.site;
  if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null;}
  video.pause();video.removeAttribute('src');video.load();
  video.hidden=!localFiles[current];el('picker').hidden=!video.hidden;
  if(localFiles[current])video.src=localFiles[current];
  el('marks').replaceChildren();
  for(const [i,[time,title,caption]] of item.marks.entries()){
    const btn=document.createElement('button');
    btn.textContent=time+'s · '+title;
    const select=()=>{
      for(const other of el('marks').children)other.setAttribute('aria-pressed',String(btn===other));
      el('moment').textContent=caption;
      if(!video.hidden){video.pause();video.currentTime=time;}
    };
    btn.onclick=()=>{
      select();run(false,i);
      if(window.innerWidth>965)canvas.focus({preventScroll:true});
    };
    el('marks').append(btn);
  }
  const selected=item.marks.findIndex(([time])=>time===Number(options.get('mark')));
  if(selected>=0)el('marks').children[selected].click();
  else run();
}
el('file').onchange=()=>{
  const file=el('file').files[0];if(!file)return;
  if(objectURL)URL.revokeObjectURL(objectURL);
  objectURL=URL.createObjectURL(file);
  video.hidden=false;el('picker').hidden=true;video.src=objectURL;
  el('marks').firstElementChild.click();
  el('file').value='';
};
video.onerror=()=>{video.hidden=true;el('picker').hidden=false;};
el('pick').onclick=()=>el('file').click();
el('return').onclick=()=>{
  el('layout').scrollIntoView({block:'start'});
  canvas.focus({preventScroll:true});
};
el('replay').onclick=()=>{run(!preview);canvas.focus({preventScroll:true});};
el('solo').onclick=()=>{
  const open=document.body.classList.toggle('solo');
  el('solo').textContent=open?'对照':'单独试';
  el('solo').setAttribute('aria-pressed',String(open));
  if(open) video.pause();
  window.scrollTo(0,0);
  window.dispatchEvent(new Event('resize'));
  canvas.focus({preventScroll:true});
};
el('reset').onclick=()=>{run();canvas.focus({preventScroll:true});};
window.addEventListener('hashchange',display);
display();
if(options.has('solo'))el('solo').click();
