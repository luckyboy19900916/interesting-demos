// Stephen Foster, Old Folks at Home (1851). Opening strain, in C.
// Pitches are semitones above C5. Each pair is [pitch, beats].
// The second line is split across the three stones so that each landing can breathe.
const opening = [[4,1.5],[2,.5],[0,1],[4,1],[2,1.5],[0,.5],[0,1],[-3,1],[0,2],[-5,2]];
const phrases = [
  opening,
  [[-8,1], [0,1], [2,2]],
  [[4,1.5], [2,.5], [0,2]],
  [[4,3], [7,1], [4,2]],
  opening,
  [[-8,1],[0,1],[2,1.5],[4,.5],[2,1],[0,1],[0,4]]
];
const hz = n => 523.251 * 2**(n/12);
let ctx, out, noise, muted = false;
export function wake(offline) {
  if (ctx && !offline) {
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    return;
  }
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Audio && !offline) return;
  ctx = offline || new Audio();
  out = ctx.createGain();
  out.gain.value = muted ? 0 : .85;
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -15;
  out.connect(limit).connect(ctx.destination);
  noise = ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let j=0;j<data.length;j++) data[j] = Math.random()*2-1;
  if (!offline && ctx.state === 'suspended') ctx.resume();
}
if (globalThis.document) {
  for (const name of ['pointerup','touchend','click']) {
    addEventListener(name, () => wake(), {capture:true,passive:true});
  }
  document.addEventListener('visibilitychange', () => {
    if (ctx && !ctx.startRendering) document.hidden ? ctx.suspend() : ctx.resume();
  });
}
export function mute(value) {
  muted = value;
  if (out) out.gain.setTargetAtTime(value ? 0 : .85,ctx.currentTime,.025);
}
function envelope(node,t,len,vol,rise) {
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0,t);
  amp.gain.linearRampToValueAtTime(vol,t+rise);
  amp.gain.exponentialRampToValueAtTime(.00001,t+len);
  node.connect(amp).connect(out);
}
function tone(f,len,vol,delay=0,end=f,type='sine',rise=.008) {
  if (!ctx || muted) return;
  const t = ctx.currentTime+delay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(f,t);
  osc.frequency.exponentialRampToValueAtTime(end,t+.8*len);
  envelope(osc,t,len,vol,rise);
  osc.start(t); osc.stop(t+len);
}
function air(f,end,len,vol,delay,rise,q=.85) {
  if (!ctx || muted) return;
  const t = ctx.currentTime+delay, source = ctx.createBufferSource();
  source.buffer=noise; source.loop=true;
  const band = ctx.createBiquadFilter();
  band.type='bandpass'; band.Q.value=q;
  band.frequency.setValueAtTime(f,t);
  band.frequency.exponentialRampToValueAtTime(end,t+len);
  source.connect(band);
  envelope(band,t,len,vol,rise);
  source.start(t); source.stop(t+len);
}
export function song(index) {
  const beat = [.61,.73,.73,.73,.71,.67][index];
  let when = index === 0 ? .52 : .12;
  for (const [pitch,beats] of phrases[index]) {
    const f=hz(pitch), len=1.14+beats*beat;
    tone(f,len,.14,when);
    tone(f*2.005,len*.54,.033,when);
    tone(f*3.015,.23,.017,when);
    if (beats >= 1) tone(f/2,len+.12,.058,when+.022);
    when += beats*beat;
  }
}
export function bark() {
  for (const [t,f] of [[0,435],[.26,386]]) {
    tone(f*.67,.085,.13,t,f,'triangle',.04);
    tone(f,.235,.22,t+.045,f*.47,'triangle',.018);
    tone(f*2,.16,.065,t+.05,f*.88);
    air(1360,510,.25,.19,t,.04);
  }
}
export function jump() {
  tone(320,.26,.068,0,760);
  air(800,1850,.3,.065,0,.06);
}
export function land(bank) {
  tone(174,.18,.16,0,78,'triangle');
  if (bank) return;
  air(1850,500,.55,.17,0,.009);
  for (let i=0;i<5;i++) tone(580+i*107,.13,.054,.04*i,995+i*142);
}
export function wind() {
  air(285,920,7.3,.18,0,1.55,.6);
  air(1300,390,5.6,.095,1.2,1.25);
  air(350,770,4.7,.12,4.6,1.1);
}
export function openDoor() {
  tone(740,.08,.12,0,290,'triangle');
  air(1900,550,.14,.19,.04,.005);
  tone(157,1.23,.063,.22,249,'triangle',.32);
  tone(325,1.18,.033,.26,515,'triangle',.31);
  air(440,205,.91,.076,.28,.19);
}
