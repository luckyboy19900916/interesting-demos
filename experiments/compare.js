// Local packs add relative MP4 links here. Nothing is uploaded or fetched from a third party.
const localFiles = {};
const cases = {
  day: {
    heading:'会议室时间轴', category:'App 开发   /   数据与信息展示',
    source:'@leoglisteningx  ·  会议室占用时间轴',
    post:'https://x.com/leoglisteningx/status/2136326944614727907',
    site:'https://app.teable.ai/t/tplFUnI3my3t081at6h',
    how:'拖动太阳或时间线。14:00 点 2703 预约，冲突后改订隔壁 2702。左侧叠层键查看三层空闲情况，Room view 放大房间。',
    keys:'← → 调时间　↑ ↓ 换楼层　空格播放　1–5 选房　Enter 确认　Esc 返回',
    marks:[[13,'全层','09:30 两间空闲、三间使用中。核对工位、会议室和下方时间块。'],[17.3,'讲解','2702 的会议到 11:30。点房间查看，或点 Back 回到楼层。'],[24.3,'冲突','14:00 的 2703 已占用。等 Nina 指向旁边，点 2702，保留原时段提交。'],[33,'11:00','11:00 三间空闲、两间使用中。'],[37.8,'三层','15:00 共 8 间空闲、6 间使用中。点楼层或在热力图上拖动查看。'],[43,'夜景','19:33 仅 2706 在使用。时间表收起后，把指针移回下方即可展开。']],
    rating:'三层预约可操作',
    result:'人物、房间提示、逐室日程和楼层使用率使用同一份数据。可在右侧填写主题和姓名，冲突后直接换房，再查看、取消预约。',
    gap:'楼层为手工编排，未接入平面图自动识别或多人预约服务。手动预约保存在当前浏览器，时间标记与演示使用独立示例状态。'
  },
  ticket: {
    heading:'晚风到岸',category:'App 开发   /   可打断动效',
    source:'@philipcdavis  ·  面板展开中接手拖转',
    post:'https://x.com/philipcdavis/status/1516445200213716996',
    how:'点票价展开。可开启慢动作，中途按住拖动。横向拖动会倾斜，双指可转动。上拉收起，下拉展开。',
    keys:'Enter 展开或收起　S 慢放　M 减少动态　Esc 收起',
    marks:[[1.5,'票价','观察收起时的胶囊与展开后的价格是否属于同一张卡片。'],[3.1,'展开','注意价格、背景和明细逐渐展开的顺序。'],[7.25,'接手','手指改变卡片的位置与角度。可用演示观察第二个触点加入和离开的瞬间。'],[8.5,'松手','原片的胶囊仍保留旋转。本仓在松手后回到正向以便阅读。']],
    rating:'手势逻辑可复用',
    result:'中途按下可停在当前姿态。双指按中点拖动、绕中点旋转，移开一指后重新计算锚点。减少动态模式直接落位。',
    gap:'原片只展示操作效果。这里选用阻尼弹簧和单指倾斜，回正方式与原片不同。触屏是否跟手仍需真机确认。'
  },
  game: {
    heading:'琉璃潮汐', category:'游戏开发   /   核心玩法与反馈',
    source:'@python_spaces  ·  多球破砖与清屏节奏',
    post:'https://x.com/python_spaces/status/2136519393626722422',
    site:'https://afizs.github.io/ai-space/games/gatecrash',
    how:'在海面拖动，松开发球。再按住左右滑动，用挡板中部接球。热身满 10 秒后可触发分裂。青色十字加球，金色亮点加宽挡板。五次发球共用清除进度。',
    keys:'方向键移动　空格发球或继续　P 暂停　R 重开',
    marks:[[10.5,'单球','原片和原型在 10.5 秒都是单球。对照反弹、残影和挡板。'],[15.5,'分裂','原片第 15.5 秒有 16 球，原型发球后第 15.5 秒有 13 球。对照出射方向和破坏范围。'],[30.5,'连锁','原片第 30.5 秒有 41 球。原型在 22.9 秒有 48 球，连锁更集中。看看球、剩余目标和挡板是否容易分辨。'],[35.5,'收尾','原片剩 16 块。原型发球后 25.4 秒剩 20 块，最后 105 块给居中回球加瞄准辅助。']],
    rating:'整局可玩，手感待测',
    result:'15 个位置各发球三局。每 100 毫秒跟球和每 300 毫秒带偏差跟球，各清屏 15 局。固定挡板全部失败。居中发球、每 100 毫秒跟球时，28.6 秒清完 1,249 块，峰值 48 球。',
    gap:'对照分裂、清屏和重开。原片使用圆形窄口，本仓采用开放海面、五次机会和收尾辅助，难度和时长不能直接对等。'
  }
};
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
  el('how').textContent=sample?(current==='day'?'已定位到示例日程，预约仅本次有效。点「复位」可返回个人日程。':current==='ticket'?'按住船票可从当前姿态接手拖动，或按空格继续。':'在当前阶段按住画面接球，或按空格继续。'):cases[current].how;
  if(current==='day' && !auto && !sample) {
    try {store=window.localStorage;} catch { /* private browsing, keep in memory */ }
  }
  const view=current==='day'?daylight(store,reduce):current==='ticket'?ticket(reduce):shards(reduce);
  if(sample) {
    jumpToMoment(current,view,moment);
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
  current=Object.hasOwn(cases,key)?key:'day';
  const item=cases[current];
  for (const a of document.querySelectorAll('nav a'))a.setAttribute('aria-current',String(a.hash==='#'+current));
  el('layout').classList.toggle('portrait',current!=='day');
  el('name').textContent=item.heading;
  canvas.setAttribute('aria-label',item.heading+'交互原型');
  for(const k of ['category','source','keys','rating','result','gap'])el(k).textContent=item[k];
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
    if(i===0)select();
  }
  run();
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
