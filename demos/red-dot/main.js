import {clamp, ease, ink, ivory, oval, dot, words, cue, makeCover} from './print.js';
import {landscape, pathOfLight, roadDepth, stars, boat} from './lake.js';
import {page, launch, pose, wingPrint, butterfly, splash} from './motion.js';
import * as sound from './sound.js';

const $=id=>document.getElementById(id);
const canvas=$('c'), c=canvas.getContext('2d',{alpha:false});
const q=new URLSearchParams(location.search);
const auto=q.get('auto')==='1', still=q.get('still')==='1';
let muted=q.get('mute')==='1';
async function imageFrom(src) {
  const img=new Image();
  img.src=src; await img.decode();
  return img;
}
const [lake,wideLake,wings]=await Promise.all([
  imageFrom('./art/lake.jpg'),imageFrom('./art/lake-wide.jpg'),imageFrom('./art/butterfly.png').then(wingPrint),
  document.fonts.load('24px Book','小红点去哪儿')
]);

// In seconds after tapping the sun, then after tapping the butterfly.
const landAt=1.9, settledAt=2.46;
const flightEnd=6, sunsetStart=flightEnd+.25;
const wait=[0,6.5,7.2,7.6,7.6,settledAt+1,16.34];
const invite=['点点小红点','点点天空。','点点湖上的红路。','点点岸边的红花。','点点太阳。','点点蝴蝶。'];
const lines=[
  [],
  [[.35,'一跳，两跳。'],[1.9,'纸翻开了！'],[4.5,'哇，雪山和湖！']],
  [[0,'小红点，飞呀飞！'],[3.2,'变成太阳啦！'],[5.2,'湖上亮起一条红路。']],
  [[0,'谁顺着红路来了？'],[2.4,'一只小纸船。'],[5,'晚霞也来了。']],
  [[0,'花丛里，扑扇，扑扇。'],[2.2,'飞出一只小蝴蝶！'],[5.4,'咦，翅膀上少了一个点。']],
  [[0,'太阳送来一个小红点。'],[landAt,'正好，住在这里！']],
  [[0,'我们一起飞吧！'],[sunsetStart,'太阳下山了。'],[10.6,'湖里也有了星星。'],[13,'小红点找到家啦。晚安。']]
];
let L, time, act, elapsed, flutter, ripples;
const waiting=()=>act<6 && elapsed>=wait[act];
const over=()=>act===6 && elapsed>=wait[6];
function said() {
  if(waiting()) return invite[act];
  let text='';
  for(const [start,line] of lines[act]) if(elapsed>=start) text=line;
  return text;
}
function box(button,x,y,w,h) {
  Object.assign(button.style,{left:x-w/2+'px',top:y-h/2+'px',width:w+'px',height:h+'px'});
}
function resize() {
  const w=innerWidth,h=innerHeight,wide=w>=h*1.12,u=Math.min(w,h,680);
  const scale=Math.min(devicePixelRatio||1,2.5,Math.sqrt(3200000/(w*h)));
  canvas.width=Math.round(w*scale); canvas.height=Math.round(h*scale);
  c.setTransform(scale,0,0,scale,0,0);
  const {top,right,left,bottom}=$('safe').getBoundingClientRect();
  const button=Math.max(44,u*.11), note=[right-.5*button-14,top+.5*button+14];
  const again=[w/2,Math.min(h*.817,bottom-u*.1)];
  box($('note'),...note,button,button);
  box($('again'),...again,.49*u,Math.max(46,.138*u));
  L={w,h,wide,u,scale,top,left,note,again,button};
  Object.assign(L,landscape(L,wide?wideLake:lake));
  L.origin=[wide?w*.722:w*.5,h*.511];
  L.rest=[wide?w*.295:w*.257,L.horizon-u*.074];
  L.sx=wide?Math.max(w*.53,w*.46+L.u*.144):w*.5; L.sy=h*(wide?.235:.266);
  L.sr=wide?Math.min(u*.213,w*.135):Math.min(u*.207,h*.117);
  L.road=[L.sx,L.horizon+.5*roadDepth(L)];
  L.cover=makeCover(w,h,u,wide,scale,top);
  draw();
}

function start(n) {
  act=n; elapsed=wait[n]; time=0; flutter=-10; ripples=[];
  sound.song(over()?0:n,true); $('again').hidden=!over();
}
function progress(stage,from,to) {
  if(act!==stage) return act>stage?1:0;
  return ease(from,to,elapsed);
}
function state() {
  const {u,h,sx,sy,sr,wide}=L;
  const warmth=progress(3,.4,6.9), dark=progress(6,7.6,12.2);
  const sunY=sy+warmth*h*(wide?.098:.064)+progress(6,sunsetStart,11.75)*h*.325;
  const rise=progress(2,3.08,3.5);
  const landing=progress(5,landAt,settledAt);
  const flap=act===5 ? Math.sin(Math.PI*landing)**2
    : Math.sin((time-flutter)*11)**2*clamp(1-(time-flutter)/1.1);
  const cross=progress(6,0,flightEnd), lift=progress(4,0,1.9), emerge=progress(4,2.9,5.35);
  const P=pose(L,time,lift,emerge,cross,flap);
  const targets=[L.origin,[sx,sy],L.road,L.flower,[sx,sunY],[P.x,P.y]];
  const radii=[.213,.086,.112,.111,sr/u+.032,wide?.069:.052];
  return {warmth,dark,rise,sunY,lift,P,landing,goal:waiting()?targets[act]:null,r:u*radii[act]};
}
function advance() {
  if(!waiting()) return;
  act++; elapsed=0;
  if(act===5) flutter=-10;
  sound.song(act);
  [null,sound.bounce,sound.rise,sound.water,sound.wings,sound.chime,sound.wings][act]();
}
const sounds=[
  [],[[.81,sound.bounce],[1.54,sound.page]],
  [[3.6,sound.chime],[4.3,sound.water]],[[3,sound.water]],
  [[1.25,sound.wings],[2.8,sound.wings]],
  [[landAt,sound.chime],[landAt+.08,sound.wings]],
  [[1.5,sound.wings],[3.1,sound.wings],[10.6,sound.chime]]
];
function step(dt) {
  time+=dt;
  const prev=elapsed;
  elapsed+=dt;
  for(const [at,play] of sounds[act]) if(prev<at && elapsed>=at) play();
  if(auto && waiting() && elapsed>=wait[act]+2.05) advance();
  if(act===6 && prev<wait[6] && over()) { $('again').hidden=false; sound.song(0); }
  while(ripples.length && time-ripples[0].t>1.3) ripples.shift();
  sound.tick();
}

function caption(text,dark) {
  const {w,h,u,wide,left,top}=L;
  const size=wide?Math.min(u*.061,w*.38/text.length):Math.min(u*.061,h*.052,w*.8/text.length);
  const x=wide?Math.max(left+12,w*.047)+text.length*size*.525:w/2;
  const y=wide?Math.max(top+size,h*.102):Math.max(h*.097,top+size*1.12);
  c.save();
  c.shadowColor=dark>.4?'#07142a':'#fff6dc'; c.shadowBlur=9*L.scale;
  const color=dark>.4?ivory:ink;
  words(c,text,x,y,size,color,.045,.037);
  c.restore();
}
function controls() {
  const {note:[x,y],button,again,u}=L;
  c.save(); c.translate(x,y); c.scale(button/44,button/44);
  if(!act) { c.scale(.76,.76); c.globalAlpha=.55; }
  c.beginPath(); c.roundRect(-20,-20,40,40,10);
  c.fillStyle='#fff6dfcf'; c.fill();
  c.strokeStyle=c.fillStyle=ink; c.lineWidth=2.2; c.lineCap='round';
  c.beginPath(); c.moveTo(-1,6); c.lineTo(-1,-10); c.bezierCurveTo(3,-6,9,-6,7,1); c.stroke();
  oval(c,-4.6,6,4.9,3.6,ink);
  if(muted) {
    c.beginPath(); c.moveTo(-10,-9); c.lineTo(10,10); c.stroke();
  }
  c.restore();
  if(!over()) return;
  c.save(); c.translate(...again);
  c.fillStyle=ivory; c.beginPath(); c.roundRect(-u*.245,-u*.069,u*.49,u*.138,u*.07);
  c.fill(); words(c,'再看一遍',0,0,u*.057,ink,.13);
  c.restore();
}

function draw() {
  const {warmth,dark,rise,sunY,P,lift,landing,goal,r}=state();
  const {w,h,u,sx,sr}=L;
  L.paint(c,warmth,dark);
  if(act<2) page(c,L,time,act?Math.max(.001,elapsed):0);
  if(act===1 && goal) {
    const breath=.5+.5*Math.sin(time*3.3);
    c.save(); c.globalAlpha=.26+.18*breath;
    dot(c,...goal,u*(.041+.012*breath)); c.restore();
  }
  if(act===2 && rise<1) launch(c,L,time,elapsed);
  if(rise && dark<1) {
    c.globalAlpha=rise; L.sun(c,sx,sunY,sr,time); c.globalAlpha=1;
  }
  stars(c,L,time,dark);
  pathOfLight(c,L,time,progress(2,3.38,6.2),progress(6,7,11.5));
  boat(c,L,time,progress(3,.05,2.55),dark);
  if(lift) {
    butterfly(c,L,wings,P,time,progress(5,.06,landAt),[sx,sunY],landing,
      progress(5,2.54,3.36),act===6);
  }
  for(const {x,y,t,water} of ripples) splash(c,x*w,y*h,u,(time-t)/1.3,water);
  if(goal) cue(c,...goal,r,u,time,act===0);
  const text=said();
  if(text!==$('say').textContent) $('say').textContent=text;
  if(act && text) caption(text,dark);
  controls();
}

function tap(x,y) {
  const {u,w,h,horizon}=L, {goal,P,lift,r}=state();
  const near=(a,b)=>Math.hypot(a-x,b-y);
  const wing=lift && Math.hypot(P.x-x,1.38*(P.y-y))<P.size*.54;
  const road=act===2 && Math.abs(x-L.sx)<u*.11 && y>=horizon && y<h*.96;
  if(goal && (near(...goal)<=Math.max(45,r+u*.045) || road || (act===5 && wing))) {
    advance();
  } else {
    const water=act>0 && y>=horizon;
    if(wing) { flutter=time; sound.wings(); }
    else if(water) sound.water();
    else if(act && y>h*.28) sound.echo();
    else sound.chime();
    ripples.push({x:x/w,y:y/h,t:time,water:water&&!wing});
    if(ripples.length>16) ripples.shift();
  }
  draw();
}
function toggle() {
  muted=!muted; sound.mute(muted); if(!muted) sound.wake();
  $('note').setAttribute('aria-pressed',String(!muted)); draw();
}
function replay() { sound.wake(); start(0); draw(); }
canvas.addEventListener('pointerup',e=>{
  if(e.isPrimary && e.button===0) { sound.wake(); tap(e.clientX,e.clientY); }
});
$('note').addEventListener('click',toggle);
$('again').addEventListener('click',replay);
addEventListener('keydown',e=>{
  if(e.repeat) return;
  if(e.code==='KeyM') toggle();
  if(e.code==='Space' || (e.code==='Enter' && document.activeElement?.tagName!=='BUTTON')) {
    e.preventDefault(); sound.wake();
    if(over()) replay(); else { advance(); draw(); }
  }
});
sound.mute(muted);
$('note').setAttribute('aria-pressed',String(!muted));
start(Math.max(0,Math.min(6,(Math.trunc(Number(q.get('act')))||1)-1)));
resize();
addEventListener('resize',resize);
let last;
document.addEventListener('visibilitychange',()=>{ last=undefined; });
function tick(now) {
  if(!document.hidden) {
    step(last===undefined?0:Math.min(.1,(now-last)/1000)); last=now; draw();
  }
  requestAnimationFrame(tick);
}
window.__WALK__ = {
  step, draw,
  get said() { return said(); },
  get over() { return over(); },
  get goal() { return state().goal; }
};
if(!still) requestAnimationFrame(tick);
