// Local packs add relative MP4 links here. Nothing is uploaded or fetched from a third party.
const localFiles = {};
const localReviews = {};
const options=new URLSearchParams(location.search);
// An explicit zero freezes the opening frame. An unmarked visit starts live.
const requestedMark=options.has('mark')?Number(options.get('mark')):null;
const el=id=>document.getElementById(id);
const video=document.querySelector('video');
const canvas=el('canvas');
let current, preview, removeCanvas, objectURL;
const scenes={day:daylight,ticket:(_,reduce)=>ticket(reduce),game:(_,reduce)=>shards(reduce),
  trip,vector,beacon,pulse,hearth,sprig,glade,grid,mosaic,loft,leap,reach};
const handoff={
  day:'已定位到示例日程，预约仅本次有效。点「复位」可返回个人日程。',
  ticket:'按住船票可从当前姿态接手拖动，或按空格继续。',
  game:'在当前阶段按住画面接球，或按空格继续。',
  trip:'接手模拟行程，点画面或按空格继续。这里的订单不会写入个人行程。',
  vector:'可以从当前步骤继续编辑、撤销和导出。画板背景仅供预览。',
  beacon:'点镜面数字继续解谜。这里的关卡进度不会覆盖个人存档。',
  pulse:'点地面走位，或按空格继续。数字 1–4 可引爆已就绪的装置。',
  hearth:'继续拖动、点标签或操作当前面板。0 返回院外，Z 撤销设备操作。',
  sprig:'点地面移动，或继续装扮。开车时按住加速，观察收星和回家后的累计。',
  glade:'点网边的亮结继续，或从灯下拖出光束。点桥面可改变行走方向，Z 回退。',
  grid:'空格继续计时，已熄灯可直接点发车。比赛中横拖走线，按住 S 刹车。',
  mosaic:'点各格继续操作，＋加水，左右键切换藏品，Z 可撤销。',
  loft:'拖动或按空格继续，点实物调亮度，T 定时，Z 撤销灯光。',
  leap:'点赛道或按空格接手，拖动下道缓冲重跑。Enter 复测，R 重置。',
  reach:'方向键或点地面继续，E 操作，空格跳跃，R 回到检查点。'
};
for(const category of ['App 开发','游戏开发']){
  const group=document.createElement('div'),title=document.createElement('span'),menu=document.createElement('optgroup');
  title.textContent=menu.label=category;
  group.append(title);
  for(const [key,item] of Object.entries(prototypes)){
    if(!item.category.startsWith(category))continue;
    const link=document.createElement('a');
    link.href='#'+key;link.textContent=item.heading;
    group.append(link);
    menu.append(new Option(item.heading+' · '+item.category.split('/')[1].trim(),key));
  }
  document.querySelector('nav').append(group);
  el('switcher').append(menu);
}
el('switcher').onchange=e=>{location.hash=e.target.value;};
function run(auto=false, moment=-1) {
  removeCanvas?.();
  preview=auto;
  el('replay').textContent=auto?'自己试':'看演示';
  el('reset').textContent=current==='day'?'复位':current==='beacon'?'读档':'重置';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let store;
  const sample=moment>=0;
  if(localReviews[current]){
    const mark=sample&&prototypes[current].marks[moment][0];
    const originalMark=mark===requestedMark;
    const pair=originalMark&&Number(options.get('pair'));
    const first=originalMark&&options.get('first')==='1'?'&first=1':'';
    el('local-review').querySelector('a').href=localReviews[current]+(sample?'#mark='+(pair||mark)+first:'');
  }
  if(!sample){
    for(const btn of el('marks').children)btn.setAttribute('aria-pressed','false');
    el('moment').textContent='';
  }
  el('how').textContent=sample?handoff[current]:prototypes[current].how;
  if(!auto&&!sample) {
    try {store=window.localStorage;} catch { /* private browsing, keep in memory */ }
  }
  // Load the three distant views only on first entry. A paused handoff needs one paint after decoding.
  if(current==='reach'&&!window.reachArt){
    window.reachArt=['art/glen.webp','art/fjord.webp','art/tide.webp'].map(src=>{
      const image=new Image();
      image.src=src;
      return image;
    });
    Promise.allSettled(window.reachArt.map(image=>image.decode())).then(()=>{
      if(current==='reach')window.dispatchEvent(new Event('resize'));
    });
  }
  const view=scenes[current](store,reduce&&!(sample&&current==='ticket'));
  el('layout').classList.toggle('adaptive',!!view.replay);
  if(sample) {
    view.resize?.(sceneWidth(canvas.parentElement));
    jumpToMoment(current,view,moment);
    if(current==='ticket')view.state.reduced=reduce;
    if(current!=='day') {
      let frozen=true;
      const {tick,down,key,blur}=view;
      view.tick=dt=>!frozen && tick(dt);
      view.down=p=>{frozen=false;down(p);};
      view.blur=()=>{if(!frozen)blur();};
      view.key=(k,repeat,e)=>{
        if(frozen && k===' '&&!['beacon','sprig','glade','leap','reach'].includes(current)&&(current!=='grid'||view.state.mode!=='go')){frozen=false;return true;}
        const handled=key(k,repeat,e);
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
  el('switcher').value=current;
  el('evaluation').hidden=!item.assessment;
  el('evaluation').textContent=item.assessment||'';
  el('layout').classList.toggle('portrait',!!item.portrait);
  el('name').textContent=item.heading;
  canvas.setAttribute('aria-label',item.heading+'交互原型');
  for(const k of ['category','keys','rating','result','gap'])el(k).textContent=item[k];
  el('source').textContent=item.credit;
  el('code').href=item.source;
  el('review').href='README.md#'+current;
  el('implementation').hidden=!!localFiles[current];
  el('local-review').hidden=!localReviews[current];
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
      if(window.innerWidth>965){
        canvas.focus({preventScroll:true});
        if(canvas.getBoundingClientRect().bottom>window.innerHeight)canvas.scrollIntoView({block:'nearest'});
      }
    };
    el('marks').append(btn);
  }
  const selected=item.marks.findIndex(([time])=>time===requestedMark);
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
