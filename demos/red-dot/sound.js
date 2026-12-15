// Auld Lang Syne, the Scottish air paired with the words in 1799.
// All sounds, including the rustle of the paper, are synthesized locally.
let ctx, bus, music, noise, muted=false, parts=0, next=0, pulse=0;
export function wake() {
  if(document.hidden || muted) return;
  const Audio=window.AudioContext || window.webkitAudioContext;
  if(!Audio) return;
  if(!ctx) {
    ctx=new Audio();
    bus=ctx.createGain(); music=ctx.createGain(); music.connect(bus);
    music.gain.value=parts===6?.55:1;
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-15; limiter.ratio.value=7;
    bus.connect(limiter).connect(ctx.destination);
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const a=noise.getChannelData(0);
    for(let i=0;i<a.length;i++) a[i]=Math.random()*2-1;
  }
  if(ctx.state!=='running') ctx.resume();
  tick();
}
document.addEventListener('visibilitychange',()=>{
  if(!ctx) return;
  if(document.hidden) ctx.suspend();
  else if(!muted) wake();
});
export function mute(v) {
  muted=v;
  if(bus) bus.gain.setTargetAtTime(v?0:1,ctx.currentTime,.018);
}
const hz=n=>440*2**((n-69)/12);
function note(freq,dur,vol,delay=0,end=freq,attack=.01,channel=bus,rustle=false) {
  if(!ctx || muted || document.hidden) return;
  const start=ctx.currentTime+delay;
  const source=rustle?ctx.createBufferSource():ctx.createOscillator();
  const gain=ctx.createGain();
  let tone=source;
  if(rustle) {
    source.buffer=noise; source.loop=true;
    tone=ctx.createBiquadFilter(); tone.type='bandpass'; tone.Q.value=.92; source.connect(tone);
  }
  tone.frequency.setValueAtTime(freq,start);
  tone.frequency.exponentialRampToValueAtTime(end,start+dur*.72);
  gain.gain.setValueAtTime(.00001,start);
  gain.gain.linearRampToValueAtTime(vol,start+attack);
  gain.gain.exponentialRampToValueAtTime(.00001,start+dur);
  tone.connect(gain).connect(channel); source.start(start); source.stop(start+dur+.01);
}
function soft(f,end,duration,delay,vol) {
  note(f,duration,vol,delay,end,duration*.22,bus,true);
}
export function bounce() {
  note(243,.32,.2,0,645,.035);
  note(515,.19,.04,.05,1010);
}
export function page() {
  soft(650,3700,.94,0,.14); soft(2100,470,.8,.45,.092);
  soft(540,280,.44,1.32,.08);
}
export function rise() {
  [60,64,67,72,76,79].forEach((n,i)=>note(hz(n),1.26,.06,.33*i,hz(n+1),.16));
  soft(380,1470,2.4,0,.048);
}
export function water() {
  soft(940,330,.94,0,.07);
  [382,543,720].forEach((f,i)=>note(f,.27,.083/(1+i*.3),.125*i,f*1.7,.03));
}
export function wings() {
  for(const t of [0,.24,.47]) {
    soft(1140,3650,.21,t,.075); soft(740,360,.18,t+.092,.05);
  }
}
export function echo() {
  for(let i=0;i<3;i++) note(392,.84,.102/(1+i*1.6),i*.29,389,.071);
}
export function chime() {
  note(1046,1,.053); note(1568,1.18,.032,.105);
}

// One entry per half beat. The pickup is at the end of the last bar.
const melody=[
  [60,0,0,60,60,0,64,0], [62,0,0,60,62,0,64,0],
  [60,0,0,60,64,0,67,0], [69,0,0,0,0,0,69,0],
  [67,0,0,64,64,0,60,0], [62,0,0,60,62,0,64,0],
  [60,0,0,57,57,0,55,0], [60,0,0,0,0,0,55,0]
];
const chords=[[48,52,55],[43,47,50],[45,48,52],[41,45,48]];
const progression=[0,0,1,1,0,0,3,2,0,0,1,1,3,1,0,0];
export function song(n,restart=false) {
  parts=n;
  if(restart) { next=0; pulse=-2; }
  if(music) music.gain.setTargetAtTime(n?(n===6?.55:1):0,ctx.currentTime,n?.36:.8);
}
function bell(n,v,d,t) {
  const f=hz(n);
  note(f,d,v,t,f,.012,music);
  note(2.002*f,d*.52,v*.17,t,2*f,.007,music);
}
export function tick() {
  if(!ctx || !parts || muted || document.hidden) return;
  const now=ctx.currentTime;
  if(next<now) next=now+.025;
  const beat=parts===6?.46:.343;
  while(next<=now+.18) {
    const t=next-now, p=(pulse+64)%64, bar=p>>3, i=p%8;
    const chord=chords[progression[p>>2]];
    const n=melody[bar][i];
    if(n) bell(n+5,.122,beat*5.8,t);
    if(parts>=2 && ! (i%4)) note(hz(chord[0]-7),beat*7,.084,t, hz(chord[0]-7),.094,music);
    if(parts>=3 && i%4===2) bell(chord[2]+5,.046,beat*4,t);
    if(parts>=4 && i%4===0) note(hz(chord[1]+5),beat*8,.045,t,hz(chord[1]+5),.38,music);
    if(parts>=5 && i%4===3) bell(chord[1]+17,.024,beat*3.7,t);
    if(parts>=6 && i===0) bell(chord[0]+29,.023,beat*8,t);
    pulse++; next+=beat;
  }
}
