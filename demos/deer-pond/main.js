import { background, cover, cue, subtitle, ease, surface } from './scene.js';
import { pose, painter, touchdown, footprint } from './deer.js';
import { boat, fish, koi, leafArt, leafWake, mistTexture, fog, light, sunlight, waves, bubbles, contact, greeting, approach } from './pond.js';
import * as sound from './sound.js';

const $ = id => document.getElementById(id);
const canvas = $('c'), c = canvas.getContext('2d');
const q = new URLSearchParams(location.search);
const still = q.get('still') === '1', auto = q.get('auto') === '1';
async function load(src){
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}
const [portrait, landscape, deer] = await Promise.all([
  load('./art/pond.jpg'), load('./art/pond-wide.jpg'), load('./art/fawn.png'),
  document.fonts.load('24px Book')
]);
const paintDeer = painter(deer), mist = mistTexture();
let w,h,d,view,frame,state,muted;

// Each row begins with an action. At the last line the next tap is invited.
// The cover itself is the first invitation. Only auto mode supplies taps.
const lines = [
  [[2.8,'大圆盘盛满了雨水，\n变成了小池塘。'],[5.2,'点点小鹿']],
  [[0,'小鹿的蹄子落进水里，\n踩出一圈一圈的水纹。'],[5.2,'点点水面，谁来啦？']],
  [[0,'一条红的，一条橙的！'],[3.3,'绕着小鹿的腿，\n游了一圈，又一圈。'],[7.1,'咦，雾里有一点光。\n点一点。']],
  [[0,'太阳出来啦！'],[3.2,'一束光，又一束光，\n水面变成金色的了。'],[6.9,'点点圆盘边的那片叶子。']],
  [[0,'叶子飘呀，飘呀。'],[3.4,'扑通！一只小船！'],[5.9,'小船漂到了池塘中央。'],[8.5,'点点叶子小船。']],
  [[0,'两条小鱼游过来了！'],[approach,'小鱼推着小船，\n游到小鹿面前。'],[4.5,'小船到啦！'],[7,'点点小鹿，\n和小鱼打个招呼吧。']],
  [[0,'小鹿把头低了下来。'],[2.3,'鼻尖碰鼻尖。'],[4.1,'咕噜，咕噜，\n一串小泡泡！'],[7.8,'明天早上，再来玩。']]
];
const timings = [7.3,7.2,9.6,9.3,10.9,9.5,10.6];
function reset(n){
  // ?still=1 starts at frame 40, matching the project's 30 fps recorder.
  const act=n-1, t=act?lines[act].at(-1)[0]+.55:still?40/30:0;
  state={act,t,clock:t,swim:act>=2?9:0,react:-10,scatter:[null,null],
    from:null,leafStart:null,foam:[],wakes:[],over:false};
  sound.parts(act);
  $('again').hidden=true;
  $('title').hidden=!!act;
}
function ready(){
  const {act,t}=state;
  return act<6 && (!act || t>=lines[act].at(-1)[0]);
}
function where(){
  const {act,t,clock,react,leafStart}=state;
  const p=pose(act,t,clock,clock-react);
  const leaf=boat(act,t,view.wide,leafStart);
  const school=act>=2?[0,1].map(i=>fish(i,state,leaf)):[];
  const target=[[p.x-17,p.y-169],[363,846],sunlight(view.wide),leaf,leaf,[p.x-16,p.y-133]][act];
  return {p,leaf,school,target};
}
function goal(){
  if(!ready())return null;
  const [x,y]=where().target;
  return [view.x+x*view.sx,view.y+y*view.sy];
}
function line(){
  return lines[state.act].findLast(([at])=>at<=state.t);
}
function wake(x,y,size=120,hoof=false){
  if(state.wakes.length>=32)state.wakes.shift();
  state.wakes.push([x,y,state.clock,size,hoof]);
}
function next(){
  if(!ready())return;
  const {school,leaf}=where();
  state.from=school.length?school:null;
  state.leafStart=leaf;
  state.scatter=[null,null];
  state.act++;
  state.t=0;
  $('title').hidden=true;
  sound.parts(state.act);
  switch(state.act){
    case 1: state.react=state.clock; break;
    case 6: state.react=state.clock; sound.drop(); break;
    case 2: wake(363,846,173); sound.tail(); break;
    case 3: sound.sun(); break;
    case 4: sound.rustle(); break;
    case 5: sound.tail(); break;
  }
}
function update(dt){
  const s=state, act=s.act, old=s.t;
  s.clock+=dt; s.t+=dt;
  if(act>=2)s.swim+=dt;
  const crosses=at=>old<at && s.t>=at;
  if(act===1 && crosses(touchdown)){wake(...footprint,238,true);sound.hoof();}
  if(act===2 && crosses(1.15))sound.tail();
  if(act===4 && crosses(3.4)){wake(...boat(act,3.4,view.wide),141);sound.leaf();}
  if(act===5 && crosses(approach))sound.drop();
  if(act===6){
    if(crosses(2.35)){wake(...contact,104);sound.drop();}
    for(let i=0;i<12;i++){
      if(crosses(2.35+.31*i)){
        s.foam.push([contact[0]-6+17*Math.sin(4*i),contact[1],s.clock,10+(i*7)%13]);
        sound.bubble(i);
      }
    }
    if(crosses(7.8))sound.end();
    if(s.t>=timings[6])s.over=true;
  }
  while(s.wakes.length && s.clock-s.wakes[0][2]>5.6)s.wakes.shift();
  if(auto && act<6 && s.t>=timings[act]-1e-8)next();
}
function step(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  // Bound substeps so manual scrubbing cannot skip impacts or taps.
  while(dt>1e-8){
    const delta=Math.min(dt,1/30);
    update(delta); dt-=delta;
  }
  sound.tick();
}
// The background, animated layers and hit tests share the same portrait camera.
function camera(){
  const {act,t}=state;
  const zoom=act===6 && !view.wide?1+.54*ease(t/2.1)*(1-ease((t-5.1)/2.65)):1;
  return {zoom,x:w*.49*(1-zoom),y:h*.54*(1-zoom)};
}
function draw(){
  const {act,t,clock,wakes,foam,over}=state;
  const {p,leaf,school}=where();
  const end=act===6?ease((t-6)/4.5):0;
  const sun=act<3?0:act===3?ease(t/2.65):1-end*.62;
  const cam=camera();
  c.setTransform(d*cam.zoom,0,0,d*cam.zoom,d*cam.x,d*cam.y);
  c.drawImage(frame,0,0,w,h);
  c.save();
  c.translate(view.x,view.y); c.scale(view.sx,view.sy);
  fog(c,mist,clock,.27*(1-sun)+.05);
  light(c,clock,sun,act===2 && t>=6.5,view.wide,act>=4?1:sun);
  paintDeer(c,p,view.sx/view.sy,()=>{
    waves(c,wakes,clock);
    if(act>4 || act===4 && t>=3.4)leafWake(c,leaf,clock,act===5?t:0);
    for(const [i,f] of school.entries())koi(c,f,i,clock);
  });
  if(act>3 || act===3 && t>5.5){
    c.save();c.globalAlpha=act===3?ease((t-5.5)/1.25):1;
    leafArt(c,leaf,act,t,clock);c.restore();
  }
  bubbles(c,foam,clock);
  if(act===6)greeting(c,t);
  if(end)fog(c,mist,clock,.52*end);
  c.restore();
  c.setTransform(d,0,0,d,0,0);
  const caption=line();
  const words=caption?.[1]||'';
  if(!act && !words)cover(c,w,h);
  if(words)subtitle(c,words,w,h);
  if($('say').textContent!==words)$('say').textContent=words;
  if($('again').hidden===over)$('again').hidden=!over;
  const pt=goal();
  if(pt)cue(c,...pt,clock,Math.min(30,w*.075,h*.07));
}
function resize(){
  w=innerWidth;h=innerHeight;d=Math.min(devicePixelRatio,2);
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  frame=surface(canvas.width,canvas.height);
  const base=frame.getContext('2d');
  base.scale(d,d);
  view=background(base,w>h?landscape:portrait,w,h);
  draw();
}
function tap(cx,cy){
  const cam=camera();
  const x=((cx-cam.x)/cam.zoom-view.x)/view.sx;
  const y=((cy-cam.y)/cam.zoom-view.y)/view.sy;
  const {p,school}=where();
  const g=goal(), a=state.act;
  const near=(x1,y1,r=42)=>Math.hypot(cx-x1,cy-y1)<r;
  const onDeer=((x-p.x)/148)**2+((y-p.y+116)/112)**2<1 ||
    (x>p.x-160 && x<p.x-36 && y>p.y-288+140*p.dip && y<p.y-138+131*p.dip) ||
    (x>p.x-74 && x<p.x+134 && y>p.y-83 && y<p.y);
  const onWater=((x-524)/405)**2+((y-850)/165)**2<1;
  // Prefer the closest center when a fish nudges the glowing boat.
  const i=school.findIndex(([fx,fy,,alpha])=>{
    const dist=Math.hypot((fx-x)*view.sx,(fy-y)*view.sy);
    return alpha>.2 && dist<Math.max(25/cam.zoom,61*view.sx) &&
      (!g || dist+9<Math.hypot(cx-g[0],cy-g[1]));
  });
  if(i>=0){
    const [fx,fy,heading]=school[i];
    const dx=86*Math.cos(heading), dy=39*Math.sin(heading);
    state.scatter[i]={start:state.clock,
      dx:fx+dx>770||fx+dx<228?-dx:dx,dy:fy+dy>934||fy+dy<765?-dy:dy};
    wake(fx,fy,92);sound.tail();
  }else if(g && (near(...g) || (a===0||a===5)&&onDeer || a===1&&onWater&&!onDeer)){
    next();
  }else if(onDeer){
    state.react=state.clock;
    sound.drop();
  }else if(onWater){
    wake(x,y);sound.drop();
  }else{
    state.foam=state.foam.filter(f=>state.clock-f[2]<4).slice(-22);
    state.foam.push([x,y,state.clock,16]);sound.bubble(0);
  }
  draw();
}
function mute(value){
  muted=value;
  sound.mute(value);
  $('note').setAttribute('aria-pressed',String(!value));
}
canvas.addEventListener('pointerup',e=>{
  if(!e.isPrimary||e.button!==0)return;
  sound.start();
  tap(e.clientX,e.clientY);
});
$('note').addEventListener('click',()=>{mute(!muted);sound.start();});
function replay(){reset(1);draw();}
$('again').addEventListener('click',()=>{sound.start();replay();canvas.focus();});
addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.code==='KeyM'){mute(!muted);sound.start();}
  if((e.code==='Space'||e.code==='Enter') && document.activeElement?.tagName!=='BUTTON'){
    e.preventDefault();sound.start();
    if(state.over)replay();else{next();draw();}
  }
});
addEventListener('resize',resize);
mute(q.get('mute')==='1');
const act=Number(q.get('act'));
reset(Number.isInteger(act)&&act>=1&&act<=6?act:1);
resize();
window.__WALK__ = {
  step, draw,
  get said(){return line()?.[1].replaceAll('\n','')||'';},
  get over(){return state.over;},
  get goal(){return goal();}
};
let last=performance.now();
function animate(now){
  if(!document.hidden){step(Math.min(.1,(now-last)/1000));draw();}
  last=now;
  requestAnimationFrame(animate);
}
if(!still)requestAnimationFrame(animate);
