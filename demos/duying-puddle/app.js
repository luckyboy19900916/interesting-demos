import { classifyWaterZone, getPuddleRadii, packSmoothPuddleVertsFloat32, SMOOTH_VERTEX_COUNT, canonicalPhaseSeq, sampleDiveState, createDiveStateMachine } from './puddle-geometry.js';
import { createRenderer } from './webgl-renderer.js';
import { createFriends } from './friends.js';
import { createAudioEngine } from '../../shared/audio-engine.js';
import { createFeelEngine, createCornerControls } from '../../shared/feel-engine.js';
import { createRainHarborSoundscape } from '../../shared/soundscapes/d01-rain-harbor.js';

const canvas=document.querySelector('#world');
const whisper=document.querySelector('#whisper');
const status=document.querySelector('#status');
const error=document.querySelector('#error');
const veil=document.querySelector('#veil');
// The page's spoken line, in picture-book voice. Keyed by the world we stand in.
const INVITE='用手指，在空中画一个朋友';
const FELL='它掉进水洼啦！点水洼，跳下去找它';
const TOGETHER={rain:'它跟你一起回家啦',lantern:'找到啦，它会飞！'};
const MORE='再画一个，给它作伴吧';
const ARRIVE={rain:'回到雨港啦',lantern:'呀，水的那一边是灯市'};
const FOUND={near:'一只小纸船，想跟你去对岸',far:'一条发光的大鱼，想看看天空'};
const CAME={near:'小纸船也跟来啦',far:'看，大鱼游到天上去了'};
const params=new URLSearchParams(location.search);
const initialWorld=params.get('world')==='lantern'?'lantern':'rain';
const validFocus=value=>value==='near'||value==='far'?value:'none';
const initialFocus=validFocus(params.get('focus'));
const initialDiscovery=validFocus(params.get('discovery'));
const phaseNames=['steady','approach','enter','underwater','flip','emerge'];
const requestedPhase=phaseNames.includes(params.get('phase'))?params.get('phase'):'steady';
const hasSeq=params.has('seq')&&Number.isFinite(Number(params.get('seq')));
const hasTimeline=hasSeq||requestedPhase!=='steady';
const requestedSeq=hasSeq?Math.max(0,Math.min(1,Number(params.get('seq')))):canonicalPhaseSeq(requestedPhase);
const initialTime=Number.isFinite(Number(params.get('t')))?Math.max(0,Number(params.get('t'))):0;
let frozen=params.get('freeze')==='1'||(hasTimeline&&params.get('freeze')!=='0');
const audioEngine=createAudioEngine();
const feelEngine=createFeelEngine(params.has('reducedMotion')?{initialReducedMotion:params.get('reducedMotion')==='1'}:{});
const soundscape=createRainHarborSoundscape(audioEngine,{initialWorld});
let machine=createDiveStateMachine({world:initialWorld,focus:initialFocus,discovery:initialDiscovery,reducedMotion:feelEngine.isReducedMotion()});
let state=machine.state;
let fixture=null;
if(hasTimeline){
  machine.cross();machine.update(requestedSeq*state.durationMs);
  if(frozen){
    // Pure timeline sampling provides exact, immediate QA frames, even at seq=1.
    fixture=sampleDiveState(requestedSeq,feelEngine.isReducedMotion());
    fixture.world=fixture.worldFlipped?(initialWorld==='rain'?'lantern':'rain'):initialWorld;
    fixture.focus=fixture.worldFlipped?'none':initialFocus;
    fixture.discovery=params.has('discovery')?initialDiscovery:fixture.worldFlipped?initialFocus:initialDiscovery;
    fixture.seq=requestedSeq;fixture.transitioning=true;fixture.durationMs=state.durationMs;
    fixture.reducedMotion=feelEngine.isReducedMotion();state=fixture;
  }
}
let renderer=null;
let time=initialTime;
let expand=Math.max(state.focus==='none'?0:1,state.reducedMotion?0:state.diveDepth);
let focusAmount=state.focus==='near'?-1:state.focus==='far'?1:0;
let frameId=0,lastTime=0,accumulator=0,ambientClock=0,hoverClock=0,audioClock=0;
let pointerX=-1,pointerY=-1,hovering=false;
let lastPhase='',lastWorld='',lastFocus='',lastDiscovery='',lastReduced='';
let hintTimer=0,interacted=false,knocking=true,disposed=false;
let inviteClock=1.2,slowMs=0,slowFrames=0;
let randomSeed=120201;
let press=null,drawing=false,swallowClick=false;
const rect={left:0,top:0,width:1,height:1};
const qaVertices=new Float32Array(SMOOTH_VERTEX_COUNT*2);
function random(){randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0;return randomSeed/4294967296;}
function carryName(value){return value==='near'?'boat':value==='far'?'manta':'none';}
function currentAspect(){return rect.width/Math.max(1,rect.height);}
function updateRect(){const r=canvas.getBoundingClientRect();rect.left=r.left;rect.top=r.top;rect.width=r.width;rect.height=r.height;}
function syncState(){
  if(state.phase!==lastPhase){
    const arrived=state.phase==='steady'&&lastPhase!=='';
    if(state.phase==='enter'&&!state.reducedMotion) renderer?.ripple(.5,.83,time,2.4);
    document.body.dataset.phase=state.phase;lastPhase=state.phase;
    if(arrived) arrive();
  }
  if(state.phase!=='steady'){whisper.classList.remove('nudge');hideHint();whisper.hidden=true;}
  else{whisper.hidden=false;}
  if(state.world!==lastWorld){
    document.body.dataset.side=state.world;soundscape.setWorld(state.world);lastWorld=state.world;
    status.textContent=state.world==='rain'?'已抵达雨港。':'已抵达灯市。';
  }
  if(state.focus!==lastFocus){document.body.dataset.focus=state.focus;lastFocus=state.focus;}
  if(state.discovery!==lastDiscovery){document.body.dataset.discovery=state.discovery;soundscape.setCarryAmbiance(carryName(state.discovery));lastDiscovery=state.discovery;}
  const reduced=state.reducedMotion?'true':'false';
  if(reduced!==lastReduced){document.body.dataset.reducedMotion=reduced;lastReduced=reduced;}
}
function say(text,hold=0,next=null){
  clearTimeout(hintTimer);whisper.textContent=text;whisper.hidden=false;whisper.classList.remove('quiet');
  placeHint();
  if(hold) hintTimer=setTimeout(()=>next?next():hideHint(),hold);
}
// Below the puddle if there is room; otherwise out of its way.
function placeHint(){
  whisper.dataset.place='below';
  const radii=getPuddleRadii(state.focus==='none'?0:1,currentAspect());
  const lip=rect.top+(radii.cy+radii.ry)*rect.height;
  const box=whisper.getBoundingClientRect();
  if(box.height&&box.top<lip+3) whisper.dataset.place=currentAspect()<1?'top':rect.height<480?'top-left':'corner';
}
function arrive(){
  if(friends.count) say(TOGETHER[state.world],3600,()=>say(MORE,5200));
  else say(CAME[state.discovery]||ARRIVE[state.world],3000,()=>say(INVITE));
}
function hideHint(){whisper.classList.remove('nudge');whisper.classList.add('quiet');}
function firstInteraction(){
  if(!interacted){interacted=true;hideHint();}
  audioEngine.unlock();
  if(frozen){
    frozen=false;
    if(fixture){
      machine=createDiveStateMachine({world:state.world,focus:state.focus,discovery:state.discovery,reducedMotion:feelEngine.isReducedMotion()});
      fixture=null;state=machine.state;
    }
    lastTime=0;
  }
}
function peek(zone){
  if(!machine.toggleFocus(zone)) return;
  state=machine.state;
  const active=state.focus!=='none';
  if(active){
    renderer.ripple(zone==='near'?.28:.72,.83,time,.95);
    soundscape.triggerDiscovery(carryName(zone));
    say(FOUND[zone],4600);
    status.textContent=zone==='near'?'发现小纸船。去对岸时，它会跟着你。':'发现发光的大鱼。去对岸时，它会游到天上。';
  }else{hideHint();status.textContent='微影归于水中。';}
  syncState();
}
function cross(){
  if(!machine.cross()) return;
  state=machine.state;hideHint();whisper.hidden=true;clearTimeout(hintTimer);knocking=false;friends.hush();
  soundscape.setHoverWater(false,0);hovering=false;canvas.style.cursor='default';
  renderer.ripple(.5,.83,time,1.2);soundscape.triggerRipple(.65,0);
  status.textContent='正渡往对岸。';syncState();
}
function reset(){
  frozen=false;fixture=null;interacted=false;knocking=true;inviteClock=1.2;friends.reset();time=initialTime;randomSeed=120201;
  machine=createDiveStateMachine({world:initialWorld,focus:initialFocus,discovery:initialDiscovery,reducedMotion:feelEngine.isReducedMotion()});
  state=machine.state;expand=initialFocus==='none'?0:1;focusAmount=initialFocus==='near'?-1:initialFocus==='far'?1:0;
  accumulator=0;lastTime=0;ambientClock=0;audioClock=0;hoverClock=0;pointerX=-1;pointerY=-1;hovering=false;canvas.style.cursor='default';
  renderer?.clearRipples();soundscape.setHoverWater(false,0);soundscape.setDiveProgress(0,'idle');
  syncState();say(INVITE);
  status.textContent='水面已复归宁静。';
}
const friends=createFriends(document.querySelector('#friends'),{
  onWake(){soundscape.triggerDiscovery('manta');status.textContent='你画的朋友醒过来了。';},
  onSplash(way){
    renderer.ripple(.5,.83,time,2.4);soundscape.triggerRipple(1,0);
    if(way==='in'&&state.phase==='steady'){knocking=true;inviteClock=.6;say(FELL);status.textContent='它掉进了水洼。点击水洼，跳下去找它。';}
  },
});
const controls=createCornerControls({audioEngine,feelEngine,onReset:reset,position:'top-right',theme:'dark',toolbarLabel:'声音与动态',labels:{mute:'关闭声音',unmute:'打开声音',motionReduced:'减弱动态',motionFull:'恢复动态',reset:'重新开始'}});
const unsubscribeMotion=feelEngine.onReducedMotionChange(reduced=>{
  // Reconstruct at the same normalized instant; the immutable shared machine
  // deliberately has no mutable duration or reduced-motion setter.
  const old=state;
  const origin=old.transitioning&&old.worldFlipped?(old.world==='rain'?'lantern':'rain'):old.world;
  const focus=old.transitioning&&old.worldFlipped?old.discovery:old.focus;
  machine=createDiveStateMachine({world:origin,focus,discovery:old.discovery,reducedMotion:reduced});
  if(old.transitioning){machine.cross();machine.update(old.seq*(reduced?450:4200));}
  fixture=null;state=machine.state;syncState();
});

Object.defineProperty(window,'__D01_STATE__',{configurable:false,enumerable:false,get(){
  packSmoothPuddleVertsFloat32(expand,qaVertices,currentAspect());
  let minX=1,minY=1,maxX=0,maxY=0;
  for(let i=0;i<qaVertices.length;i+=2){minX=Math.min(minX,qaVertices[i]);maxX=Math.max(maxX,qaVertices[i]);minY=Math.min(minY,qaVertices[i+1]);maxY=Math.max(maxY,qaVertices[i+1]);}
  // Report the rendered boundary, including deterministic zoomed QA frames.
  minX=(minX-.5)*state.cameraZoom+.5;maxX=(maxX-.5)*state.cameraZoom+.5;
  minY=(minY-.83)*state.cameraZoom+.83;maxY=(maxY-.83)*state.cameraZoom+.83;
  const puddleRect=Object.freeze({x:rect.left+minX*rect.width,y:rect.top+minY*rect.height,left:rect.left+minX*rect.width,top:rect.top+minY*rect.height,right:rect.left+maxX*rect.width,bottom:rect.top+maxY*rect.height,width:(maxX-minX)*rect.width,height:(maxY-minY)*rect.height});
  return Object.freeze({phase:state.phase,side:state.world,world:state.world,focus:state.focus,discovery:state.discovery,reducedMotion:state.reducedMotion,seq:state.seq,transitioning:state.transitioning,expand01:expand,currentExpand01:expand,time,frozen,dpr:renderer?.dpr||1,friends:friends.modes,cameraZoom:state.cameraZoom,diveDepth:state.diveDepth,flipSweep:state.flipSweep,travelerPos:Object.freeze({x:state.travelerPos.x,y:state.travelerPos.y}),puddleRect,puddleScreenRect:puddleRect});
}});
function pointerPosition(event){
  // Match the shader's normalized canvas coordinates and camera transform.
  const nx=(event.clientX-rect.left)/rect.width,ny=(event.clientY-rect.top)/rect.height;
  pointerX=(nx-.5)/state.cameraZoom+.5;pointerY=(ny-.83)/state.cameraZoom+.83;
}
function updateHover(){
  const wet=!state.transitioning&&classifyWaterZone(pointerX,pointerY,expand,currentAspect())!=='';
  if(wet!==hovering){hovering=wet;canvas.style.cursor=wet?'pointer':'default';soundscape.setHoverWater(wet,pointerX*2-1);}
}
function onPointerDown(event){
  if(!renderer||state.transitioning||!event.isPrimary||event.button>0) return;
  press={id:event.pointerId,x:event.clientX,y:event.clientY};drawing=false;swallowClick=false;
}
function onPointerMove(event){
  pointerPosition(event);updateHover();
  if(!press||event.pointerId!==press.id) return;
  // A still finger taps; a moving one draws.
  if(!drawing&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>9){
    drawing=true;firstInteraction();clearTimeout(hintTimer);hideHint();
    canvas.setPointerCapture?.(press.id);friends.begin(press.x-rect.left,press.y-rect.top);
  }
  if(drawing) for(const e of event.getCoalescedEvents?.()||[event]) friends.extend(e.clientX-rect.left,e.clientY-rect.top);
}
function onPointerUp(event){
  if(!press||event.pointerId!==press.id) return;
  if(drawing){friends.end();swallowClick=true;audioEngine.unlock();}
  press=null;drawing=false;
}
function onPointerLeave(){pointerX=-1;pointerY=-1;hovering=false;canvas.style.cursor='default';soundscape.setHoverWater(false,0);}
function onClick(event){
  if(!renderer) return;
  if(swallowClick){swallowClick=false;return;}
  pointerPosition(event);
  // Classify before thawing a QA fixture, and reject dry pixels unconditionally.
  const zone=classifyWaterZone(pointerX,pointerY,expand,currentAspect());
  if(!zone){
    audioEngine.unlock();
    soundscape.playDryShoreReject(pointerX*2-1);
    if(!interacted&&state.phase==='steady'){
      whisper.classList.remove('quiet');
      whisper.classList.remove('nudge');
      void whisper.offsetWidth;
      whisper.classList.add('nudge');
    }
    return;
  }
  if(state.transitioning&&!frozen) return;
  firstInteraction();canvas.focus({preventScroll:true});
  cross();
}
function isInteractiveControl(el){
  return Boolean(el&&typeof el==='object'&&(el.isContentEditable||/^(BUTTON|A|INPUT|TEXTAREA|SELECT)$/.test(el.tagName||'')||(typeof el.closest==='function'&&el.closest('button,[role="button"],a,input,textarea,select'))));
}
function onKeyDown(event){
  if(isInteractiveControl(event.target)||isInteractiveControl(document.activeElement)||event.altKey||event.metaKey||event.ctrlKey) return;
  const key=event.key.toLowerCase();
  if(!['enter',' ','arrowleft','arrowright','r','m'].includes(key)) return;
  event.preventDefault();if(event.repeat||!renderer) return;
  if(key==='m'){audioEngine.unlock();audioEngine.toggleMuted();controls.sync();return;}
  if(key==='r'){reset();return;}
  firstInteraction();
  if(key==='enter'||key===' ') cross();else peek(key==='arrowleft'?'near':'far');
}
function resize(){renderer?.resize();updateRect();friends.resize(rect.width,rect.height);placeHint();}
function visibility(){lastTime=0;accumulator=0;if(document.hidden){cancelAnimationFrame(frameId);frameId=0;}else if(renderer&&!frameId&&!disposed) frameId=requestAnimationFrame(frame);}
const STEP=1/60;
function tick(dt){
  time+=dt;state=machine.update(dt*1000);
  const target=Math.max(state.focus==='none'?0:1,state.reducedMotion?0:state.diveDepth);
  expand+=(target-expand)*Math.min(1,dt*5.5);
  if(Math.abs(target-expand)<.0001) expand=target;
  const targetFocus=state.focus==='near'?-1:state.focus==='far'?1:0;
  focusAmount+=(targetFocus-focusAmount)*Math.min(1,dt*4.5);
  syncState();updateHover();
  ambientClock+=dt;hoverClock+=dt;audioClock+=dt;
  // While there is somewhere to go, the puddle knocks: one ring from its centre.
  if(knocking&&!state.reducedMotion&&!state.transitioning&&(inviteClock+=dt)>2.4){inviteClock=0;renderer.ripple(.5,.83,time,1.5);}
  if(ambientClock>.38){
    ambientClock=0;
    if(state.world==='rain'&&!state.reducedMotion&&!state.transitioning){
      const x=.23+random()*.54,y=.765+random()*.13;
      if(classifyWaterZone(x,y,expand,currentAspect())) renderer.ripple(x,y,time,.2+random()*.22);
    }
  }
  if(hovering&&hoverClock>.30){hoverClock=0;if(!state.reducedMotion)renderer.ripple(pointerX,pointerY,time,.26);soundscape.setHoverWater(true,pointerX*2-1);}
  if(audioClock>.05){audioClock=0;soundscape.setDiveProgress(state.transitioning?state.seq:0,state.reducedMotion&&state.transitioning?'reduced':state.phase==='steady'?'idle':state.phase==='flip'?'invert':state.phase==='emerge'?'surface':'submerge');}
}
function frame(now){
  if(disposed||document.hidden){frameId=0;return;}
  // Sustained slow frames: trade sharpness for smoothness, down to 1.25x.
  const gap=lastTime?now-lastTime:0;
  if(!frozen&&gap>0&&gap<250){slowMs+=gap;if(++slowFrames===60){if(slowMs>60*22)renderer.soften();slowMs=slowFrames=0;}}
  const dt=lastTime?Math.min(.05,Math.max(0,(now-lastTime)/1000)):0;lastTime=now;
  if(!frozen){accumulator+=dt;while(accumulator>=STEP){tick(STEP);accumulator-=STEP;}friends.update(dt,state,expand);}
  renderer.render(state,time,expand,focusAmount);friends.render(state,expand);
  frameId=requestAnimationFrame(frame);
}
function onContextLost(event){event.preventDefault();cancelAnimationFrame(frameId);frameId=0;error.hidden=false;error.textContent='水面的光暂时散去了。图形环境恢复后，将重新映亮。';}
async function onContextRestored(){
  try{renderer?.dispose();renderer=await createRenderer(canvas);error.hidden=true;resize();lastTime=0;frameId=requestAnimationFrame(frame);}catch(e){showError(e);}
}
function showError(e){veil.classList.add('gone');console.error('D01:',e);error.textContent=e.message?.includes('WebGL')?e.message:'水面的光未能点亮。请检查本地素材与图形加速后重新打开。';error.hidden=false;whisper.classList.add('quiet');}
function dispose(){
  disposed=true;cancelAnimationFrame(frameId);clearTimeout(hintTimer);unsubscribeMotion();controls.destroy();soundscape.dispose();audioEngine.dispose();feelEngine.dispose();renderer?.dispose();
  window.removeEventListener('resize',resize);window.removeEventListener('keydown',onKeyDown);document.removeEventListener('visibilitychange',visibility);
  canvas.removeEventListener('pointerdown',onPointerDown);canvas.removeEventListener('pointerup',onPointerUp);canvas.removeEventListener('pointercancel',onPointerUp);canvas.removeEventListener('pointermove',onPointerMove);canvas.removeEventListener('pointerleave',onPointerLeave);canvas.removeEventListener('click',onClick);canvas.removeEventListener('webglcontextlost',onContextLost);canvas.removeEventListener('webglcontextrestored',onContextRestored);
}
async function start(){
  syncState();updateRect();
  try{
    renderer=await createRenderer(canvas);resize();soundscape.startAmbience();
    // Pre-warm the ripple field at deterministic ages for stable still captures.
    if(state.world==='rain'&&!state.reducedMotion) for(let i=0;i<5;i++)renderer.ripple(.3+random()*.4,.79+random()*.085,time-random()*1.4,.22);
    if(state.phase==='enter'&&!state.reducedMotion) renderer.ripple(.5,.83,time-.18,2.4);
    canvas.addEventListener('pointerdown',onPointerDown);canvas.addEventListener('pointerup',onPointerUp);canvas.addEventListener('pointercancel',onPointerUp);
    canvas.addEventListener('pointermove',onPointerMove);canvas.addEventListener('pointerleave',onPointerLeave);canvas.addEventListener('click',onClick);
    canvas.addEventListener('webglcontextlost',onContextLost);canvas.addEventListener('webglcontextrestored',onContextRestored);
    window.addEventListener('keydown',onKeyDown);window.addEventListener('resize',resize);document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pagehide',event=>{if(!event.persisted)dispose();});
    renderer.render(state,time,expand,focusAmount);veil.classList.add('gone');frameId=requestAnimationFrame(frame);
  }catch(e){showError(e);}
}
start();
