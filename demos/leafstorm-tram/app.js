/* Local UI controller. Pause and seek explicitly redraw this frame; no movie or captured audio resources. */
(()=>{'use strict';const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],q=id=>document.getElementById(id),cl=(n,a,b)=>Math.max(a,Math.min(b,n)),pad=n=>String(n).padStart(2,'0');
const can=q('scene'),ctx=can.getContext('2d',{alpha:false}),chart=q('chart').getContext('2d'),E=window.LeafEngine,snd=new LeafAudio();
const labels=['街区底画','紫暮染色','树冠花篷','湖面与船','刚体电车','落叶车流','灯晕反光'];
const chapters=[
[0,12,'重建干净底街','先辨认石板、车轨与岸线。蓝绿分区标记地面、湖岸和水体。'],
[12,22,'风不是全屏一起摇','看风箭依次响应。一道压力峰从咖啡馆的树梢移向岸边。'],
[22,34,'枝簇、花茎、布篷','树皮不动，树冠各有自己的支点。花枝迟一拍，布篷绕斜铰线翻动。'],
[34,46,'叶片会翻面，也会停下','比较前后景叶片；岸沿的小坑会收住叶片，越过岸线则落水。'],
[46,59,'轨道上的电车','近车时观察前端推流和车尾。车窗后的叶被车身挡住，车前的叶仍然可见。'],
[59,72,'岸边不是静态贴图','船身四处采样同一波面；留意细涟漪、系绳的松弛和漂浮叶。'],
[72,90,'七层变成一幕黄昏','最后独立叠入紫暮、草木、水面、电车、叶群和灯晕，交还完整画面。']];
const S={mode:'film',proof:false,stress:false,time:0,playing:!matchMedia('(prefers-reduced-motion: reduce)').matches,seed:1984,wind:.78,dusk:1,volume:.70,layers:Array(7).fill(true),nodes:false,enabled:false,wipe:.45,hits:[],runId:0,wall:0,rate:60,prev:0,lastTab:-1,simt:0,state:null,ready:false};
let apiReady,done,errd,lastUI=0,hudTimer=0,visible=true;apiReady=new Promise((r,j)=>{done=r;errd=j});const queued=[];
function limit(){return S.mode==='guide'?90:12}
function opts(){let layers=S.layers.slice(),time=S.time%12,d=S.dusk,nodes=S.nodes,windMap=false,mask=false,zoom=0,zc=[480,270],chapter=-1;if(S.mode==='guide'){
 chapter=chapters.findIndex(a=>S.time>=a[0]&&S.time<a[1]);if(chapter<0)chapter=6;const [start,end]=chapters[chapter],u=(S.time-start)/(end-start);time=u*11.985;
 if(chapter===0){layers=[1,0,0,0,0,0,0];mask=u>.30&&u<.82;}
 if(chapter===1){layers=[1,0,1,0,0,0,0];windMap=true;}
 if(chapter===2){layers=[1,0,1,0,0,0,0];nodes=true;if(u>.44){zoom=.52;zc=[294,177]}}
 if(chapter===3){layers=[1,1,1,1,0,1,0];d=.55;if(u>.62){zoom=.5;zc=[708,351]}}
 if(chapter===4){layers=[1,1,1,1,1,1,0];d=.70;time=u*8.9;}
 if(chapter===5){layers=[1,1,1,1,0,1,1];d=.85;zoom=.65;zc=[770,383]}
 if(chapter===6){const count=Math.min(7,Math.floor(u*10)+1);layers=layers.map((_,i)=>i<count);time=(u<.7?1.5+u*3:(u-.7)/.3*7.5);}
 }
 return {time:cl(time,0,11.999),d,opts:{seed:S.seed,wind:S.wind,dusk:d,layers,nodes,windMap,proof:S.mode==='lab'&&S.proof,stress:S.stress,hits:S.hits,quality:1,runId:S.runId,...(S.mode==='compare'?{compare:S.wipe}:{})},chapter,mask,zoom,zc}}
function drawSeg(c,a){c.save();c.font='bold 13px system-ui,sans-serif';const p=(xy,f,txt,xt,yt)=>{c.fillStyle=f;c.beginPath();c.moveTo(...xy[0]);for(const pt of xy.slice(1))c.lineTo(...pt);c.closePath();c.fill();c.fillStyle='#e6f1dd';c.fillText(txt,xt,yt)};
 p([[0,540],[0,302],[851,0],[960,0],[960,219],[430,540]],'rgba(131,185,120,.30)','01 / 湿石路',410,290);
 p([[382,540],[960,225],[960,245],[420,540]],'rgba(253,195,100,.57)','02 / 岸缘',707,332);
 p([[408,540],[960,245],[960,540]],'rgba(45,150,184,.33)','03 / 水面',810,468);c.restore()}
const buf=document.createElement('canvas');buf.width=960;buf.height=540;const bc=buf.getContext('2d',{alpha:false});
function paint(needUI=true){if(!S.ready)return;let o=opts(),dest=o.zoom?bc:ctx;S.simt=o.time;S.state=E.draw(dest,o.time,o.opts);if(o.mask)drawSeg(dest);if(o.zoom){let w=960/(1+o.zoom),h=540/(1+o.zoom),x=cl(o.zc[0]-w/2,0,960-w),y=cl(o.zc[1]-h/2,0,540-h);ctx.imageSmoothingEnabled=false;ctx.drawImage(buf,x,y,w,h,0,0,960,540)}
 const press=S.state.gust;snd.update({time:o.time,wind:press,tramX:S.state.tramX/960,tramNear:S.state.tramNear,playing:S.playing&&visible,muted:!S.enabled,volume:S.volume,seed:S.seed});if(needUI)sync(o,press);}
function sync(o,pressure){q('time').max=String(limit()-.01);q('time').value=S.time;q('clockRead').value=pad(Math.floor(S.time/60))+':'+pad(Math.floor(S.time%60))+'.'+Math.floor(S.time%1*10)+' / '+(S.mode==='guide'?'01:30':'00:12');q('clockRead').textContent=q('clockRead').value;
 q('play').textContent=S.playing?'Ⅱ':'▶';q('play').setAttribute('aria-label',S.playing?'暂停':'继续播放');q('windRead').textContent=pad(Math.round(100*pressure));
 q('chapter').hidden=S.mode!=='guide';q('wipe').hidden=S.mode!=='compare';q('wipe').style.left=(S.wipe*100)+'%';q('stage').style.touchAction=S.mode==='compare'?'none':'manipulation';
 if(o.chapter>=0){const a=chapters[o.chapter];q('chapterNum').textContent='STEP 0'+(o.chapter+1)+' / 07';q('chapterName').textContent=a[2];q('chapterText').textContent=a[3];}q('fps').textContent=S.playing?Math.round(S.rate)+' FPS · 本机实测':'PAUSED';
 chart.clearRect(0,0,186,48);chart.lineWidth=1;for(let g=10;g<48;g+=12){chart.strokeStyle='#42504a';chart.beginPath();chart.moveTo(1,g);chart.lineTo(184,g);chart.stroke()}chart.strokeStyle='#d5ad6b';chart.lineWidth=1.5;chart.beginPath();for(let j=0;j<75;j++){let a=E.windSample(455,330,o.time-(74-j)*.055,S.seed,S.wind),x=2+j*2.42,y=45-a*41;j?chart.lineTo(x,y):chart.moveTo(x,y);}chart.stroke();
}
const narrow=matchMedia('(max-width:760px)');function dockCaption(){const el=q('chapter'),home=narrow.matches&&!document.fullscreenElement?q('guideCaptionSlot'):q('stage');if(el.parentNode!==home)home.appendChild(el);}dockCaption();if(narrow.addEventListener)narrow.addEventListener('change',dockCaption);else if(narrow.addListener)narrow.addListener(dockCaption);document.addEventListener('fullscreenchange',dockCaption);
function fullControls(){for(const b of all('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===S.mode));const md={film:['LIVE SCENE','原景循环','轻点街面送来一阵风，或拖动时间轴观察车过后叶片的方向。'],compare:['BEFORE / AFTER','对照循环','左边是本作静止的白天底稿，不是原帖截图。左右拖动，观察同一街区如何进入黄昏。'],guide:['PROCESS STUDY','七章时序','这是一份独立实现的 90 秒拆解，不是原帖字幕回放。拖动时间轴可跳到任一章。'],lab:['FIELD CONTROLS','实验循环','改变风力、黄昏或分层，看同一个时间点的因果变化。换种子会重排落叶。']}[S.mode];q('hudMode').textContent=md[0];q('timelineLabel').textContent=md[1];q('viewHint').textContent=md[2];
 for(const b of all('#layerButtons button'))b.setAttribute('aria-pressed',String(S.layers[+b.dataset.id]));q('showNodes').setAttribute('aria-pressed',String(S.nodes));q('sound').setAttribute('aria-pressed',String(S.enabled));q('soundLabel').textContent=S.enabled?'关闭声音':'开启声音';q('seed').textContent='SEED '+S.seed;for(const [k,n] of [['wind','windOut'],['dusk','duskOut'],['volume','volOut']]){q(k).value=Math.round(S[k]*100);q(n).value=q(k).value+'%';q(n).textContent=q(k).value+'%';}}
function mark(msg){q('stageCaption').textContent=msg;clearTimeout(hudTimer);hudTimer=setTimeout(()=>q('stageCaption').textContent='',2100)}
function seek(n){if(!S.ready)return;const k=cl(Number(n)||0,0,limit()-.0001);if(k<S.time-.0001){S.hits=[];snd.reset()}S.time=k;S.wall=performance.now();paint();return S.time}
function play(v){S.playing=!!v;S.wall=performance.now();if(!v)snd.reset();paint();}
function changeMode(m){if(!['film','compare','guide','lab'].includes(m))return;let was=S.mode;S.mode=m;S.hits=[];if(m==='guide'||was==='guide'){S.time=0;S.runId++;snd.reset()}if(m==='lab')q('lab').open=true;fullControls();paint()}
function setLayer(i,v){if(i<0||i>6)return;S.layers[i]=v===undefined?!S.layers[i]:!!v;if(S.mode!=='lab')changeMode('lab');fullControls();paint()}
function gust(x=510,y=315){if(!S.playing){if(S.time>limit()-.5)seek(0);play(true)}S.hits.push({x,y,time:S.simt});S.hits=S.hits.slice(-5);mark('局部阵风已送达')}
function loop(now){if(S.ready&&S.playing&&visible){let dt=cl((now-(S.wall||now))*0.001,0,.18);if(dt>.002)S.rate=S.rate*.955+Math.min(120,1/dt)*.045;S.time+=dt;if(S.time>=limit()){S.time%=limit();S.hits=[];S.runId++;snd.reset()}paint(now-lastUI>100);if(now-lastUI>100)lastUI=now}S.wall=now;requestAnimationFrame(loop)}
for(const [i,name] of labels.entries()){let b=document.createElement('button');b.className='chip';b.type='button';b.dataset.id=i;b.textContent='0'+(i+1)+' '+name;b.onclick=()=>setLayer(i);q('layerButtons').appendChild(b)}
for(const b of all('[data-mode]'))b.onclick=()=>changeMode(b.dataset.mode);
q('play').onclick=()=>play(!S.playing);q('reset').onclick=()=>{S.hits=[];S.runId++;seek(0);mark('已回到起点')};q('time').addEventListener('input',e=>seek(e.target.value));
for(const k of ['wind','dusk','volume'])q(k).addEventListener('input',e=>{S[k]=Number(e.target.value)/100;if(k!=='volume'&&S.mode!=='lab')changeMode('lab');fullControls();paint()});
q('sound').onclick=async()=>{if(!S.enabled){try{S.enabled=await snd.enable()}catch(e){mark('本浏览器未能开启声音')}}else S.enabled=false;fullControls();paint()};
q('proofMode').onclick=()=>{S.proof=!S.proof;changeMode('lab');q('proofMode').setAttribute('aria-pressed',String(S.proof));paint()};q('stressMode').onclick=()=>{S.stress=!S.stress;changeMode('lab');q('stressMode').setAttribute('aria-pressed',String(S.stress));paint()};q('restoreLayers').onclick=()=>{S.layers.fill(true);fullControls();paint()};q('showNodes').onclick=()=>{S.nodes=!S.nodes;fullControls();paint()};q('sendWind').onclick=()=>gust();q('newSeed').onclick=()=>{S.seed=(Math.imul(S.seed,1664525)+1013904223)>>>0;S.runId++;S.hits=[];fullControls();paint()};
let down=false;function pt(e){let r=can.getBoundingClientRect();return [cl((e.clientX-r.left)/r.width,0,1),cl((e.clientY-r.top)/r.height,0,1)]}
q('stage').addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;let [x,y]=pt(e);if(S.mode==='compare'){down=true;q('stage').setPointerCapture(e.pointerId);S.wipe=x;paint()}else if(S.mode!=='guide')gust(x*960,y*540)});
q('stage').addEventListener('pointermove',e=>{if(down&&S.mode==='compare'){S.wipe=pt(e)[0];paint()}});q('stage').addEventListener('pointerup',()=>down=false);q('stage').addEventListener('pointercancel',()=>down=false);
q('full').onclick=async()=>{if(document.fullscreenElement){await document.exitFullscreen()}else if(q('stage').requestFullscreen){try{await q('stage').requestFullscreen()}catch(_){mark('当前浏览器未允许全屏')}}else mark('请横屏查看');};
q('capture').onclick=()=>{can.toBlob(blob=>{let u=URL.createObjectURL(blob),a=document.createElement('a');a.download='汀岸晚班车-'+S.time.toFixed(2)+'s.png';a.href=u;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)},'image/png')};
document.addEventListener('keydown',e=>{if(/INPUT|BUTTON|SUMMARY/.test(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();play(!S.playing)}if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(S.time+(e.key==='ArrowRight'?.5:-.5))}});
document.addEventListener('visibilitychange',()=>{visible=!document.hidden;S.wall=performance.now();if(S.ready)paint()});
window.LeafLab={ready:apiReady,seek,pause:()=>play(false),play:()=>play(true),setMode:changeMode,setLayer,proof:(v)=>{S.proof=!!v;changeMode('lab');paint()},stress:(v)=>{S.stress=!!v;paint()},setWind:(w)=>{S.wind=cl(w,0,1);fullControls();paint()},setDusk:(v)=>{S.dusk=cl(v,0,1);fullControls();paint()},gust,inspect:()=>E.inspect(),state:()=>({time:S.time,sceneTime:S.simt,mode:S.mode,playing:S.playing,seed:S.seed,wind:S.wind,dusk:S.dusk,layers:S.layers.slice(),fps:S.rate})};
fullControls();q('chapter').hidden=q('wipe').hidden=true;
E.start().then(()=>{S.ready=true;paint();q('splash').hidden=true;done(true);S.wall=performance.now();requestAnimationFrame(loop)}).catch(e=>{q('splash').textContent='画层载入失败：'+e.message;errd(e);console.error(e)});
})();
