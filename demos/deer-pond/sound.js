// Stephen Foster, Oh! Susanna (1848). An instrumental music-box arrangement.
// A quarter note lasts two ticks. The lead is followed by five quieter parts.
const verse = [0,2,4,null,7,7,9,null,7,null,4,null,0,null,2,null,
               4,4,2,0,2,null,null,null,0,2,4,null,7,7,9,null,
               7,null,4,null,0,null,2,null,4,4,2,2,0,null,null,null];
const refrain = [5,null,5,null,9,null,9,null,9,null,7,null,7,null,4,null,
                 0,null,2,null,null,null,null,null,...verse.slice(24)];
const melody=[...verse,...refrain];
const chords=[[0,4,7],[-5,-1,2],[-7,-3,0]];
const harmony=[0,0,0,1,0,1,0,0,0,1,0,0,2,2,0,0,0,1,0,0,0,1,0,0];
const hz=n=>293.665*2**(n/12);
let ctx, bus, music, hiss, muted=false, count=0, index=0, when=0, fading=false;

export function start(){
  if(document.hidden || muted)return;
  const Audio=globalThis.AudioContext || globalThis.webkitAudioContext;
  if(!Audio)return;
  if(!ctx){
    ctx=new Audio();
    const limit=ctx.createDynamicsCompressor();
    limit.threshold.value=-16;
    limit.ratio.value=6;
    limit.connect(ctx.destination);
    bus=ctx.createGain(); bus.gain.value=.8; bus.connect(limit);
    music=ctx.createGain();music.gain.value=count?.56:0;music.connect(bus);
    hiss=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const samples=hiss.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1;
  }
  if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
}
for(const k of ['pointerup','touchend','click'])addEventListener(k,start);
document.addEventListener('visibilitychange',()=>{
  if(!ctx)return;
  if(document.hidden)ctx.suspend().catch(()=>{});
  else start();
});
export function mute(value){
  muted=value;
  if(bus)bus.gain.setTargetAtTime(value?0:.8,ctx.currentTime,.025);
}
function play(node,output,time,dur,level,attack){
  const env=ctx.createGain();
  env.gain.setValueAtTime(.00001,time);
  env.gain.linearRampToValueAtTime(level,time+attack);
  env.gain.exponentialRampToValueAtTime(.00001,time+dur);
  output.connect(env).connect(bus);
  node.start(time);
  node.stop(time+dur+.03);
}
function tone(f,dur,level,delay=0,to=f){
  if(!ctx||muted||document.hidden)return;
  const t=ctx.currentTime+delay;
  const s=ctx.createOscillator();
  s.frequency.setValueAtTime(f,t);
  s.frequency.exponentialRampToValueAtTime(to,t+dur*.57);
  play(s,s,t,dur,level,.009);
}
function splash(f,to,dur,level,delay=0){
  if(!ctx||muted||document.hidden)return;
  const t=ctx.currentTime+delay;
  const n=ctx.createBufferSource();
  n.buffer=hiss;
  const b=ctx.createBiquadFilter();
  b.type='bandpass';b.Q.value=.72;
  b.frequency.setValueAtTime(f,t);
  b.frequency.exponentialRampToValueAtTime(to,t+dur);
  n.connect(b);
  play(n,b,t,dur,level,.027);
}
export function drop(){
  tone(510,.21,.17,0,1070);tone(1320,.18,.038,.026,1680);
}
export function hoof(){
  tone(158,.23,.22,0,78);splash(650,250,.42,.44);
  splash(3800,1100,.34,.16,.05);tone(420,.16,.08,.12,820);
}
export function tail(){
  splash(820,3500,.26,.23);splash(2300,550,.4,.19,.085);
  tone(370,.16,.065,.08,615);
}
export function sun(){
  [0,4,7,12,16,19,24].forEach((n,i)=>tone(hz(n),1.9,.072,i*.186));
}
export function rustle(){
  for(let i=0;i<4;i++)splash(4100,1600,.84,.074,i*.69);
}
export function leaf(){
  splash(1660,600,.33,.18);tone(380,.23,.125,0,920);tone(hz(19),1.26,.069,.1);
}
export function bubble(i){
  const f=385+((i*123)%438);
  tone(f,.19,.129,0,f*1.89);
}
export function parts(n){
  count=n;
  if(n===0){index=0;when=0;fading=false;}
  if(ctx)music.gain.setTargetAtTime(n?.56:0,ctx.currentTime,.26);
}
export function end(){
  fading=true;
  if(ctx)music.gain.setTargetAtTime(0,ctx.currentTime,1.25);
}
// A sinusoidal mallet, with one inharmonic partial for the music box.
function bell(n,t,v,d,attack=.016,ratio=0){
  const s=ctx.createOscillator(),g=ctx.createGain();
  s.frequency.value=hz(n);
  g.gain.setValueAtTime(.00001,t);
  g.gain.linearRampToValueAtTime(v,t+attack);
  g.gain.exponentialRampToValueAtTime(.00001,t+d);
  s.connect(g).connect(music);
  s.start(t);s.stop(t+d+.02);
  if(ratio)bell(n+12*Math.log2(ratio),t,v*.22,d*.46,.004);
}
export function tick(){
  if(!ctx||ctx.state!=='running'||document.hidden||muted||!count)return;
  const now=ctx.currentTime;
  if(!when||when<now-.35)when=now+.045;
  while(when<now+.16){
    const i=index%melody.length,k=i%4;
    const chord=chords[harmony[Math.floor(i/4)]], n=melody[i], root=chord[0];
    if(n!==null)bell(n+12,when,.18,1.55,.021,2.008);
    if(count>=2 && k===0)bell(root-12,when,.13,2.45,.06);
    if(count>=3 && k===2)bell(chord[2],when,.083,1.55,.04,3.02);
    if(count>=4 && k===0)bell(chord[1],when,.057,2.7,.26);
    if(count>=5 && k%2===1)bell(chord[k===1?0:1]+12,when,.045,.96,.025);
    if(count>=6 && i%8===0)bell(chord[2]+24,when,.034,2.2,.03,2.03);
    index++; when+=fading?.47:.318;
  }
  if(fading && music.gain.value<.002)count=0;
}
