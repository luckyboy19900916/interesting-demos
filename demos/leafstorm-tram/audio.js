/*
 * LeafAudio — hand-built, offline Web Audio soundscape. No samples, speech, music,
 * network or autoplay. The simulation clock controls cues, not wall time.
 */
(() => {
'use strict';
const unit = (x,d=0) => Number.isFinite(+x) ? Math.min(1,Math.max(0,+x)) : d;
class LeafAudio {
 constructor() {
   this.ctx=null; this.interactive=false; this.sources=[];this.graph=[];
   this.state={time:0,wind:.32,tramNear:0,tramX:1,playing:true,muted:false,volume:.65,seed:1};
   this.last=null;this.armed=true;this.second=Infinity;this.nextRail=null;this.railIndex=0;this.gate=0;
 }
 async enable() {
   const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;
   if(!this.ctx||this.ctx.state==='closed') {this.ctx=new C();this._init();}
   if (this.ctx.state!=='running') await this.ctx.resume();
   this.interactive=true; this.update(this.state);return this.ctx.state==='running';
 }
 _init() {
   const c=this.ctx, hold=n=>(this.graph.push(n),n);
   const gain=(v,target)=>{const g=hold(c.createGain());g.gain.value=v;if(target)g.connect(target);return g};
   const filt=(type,f,q,target)=>{const n=hold(c.createBiquadFilter());n.type=type;n.frequency.value=f;n.Q.value=q;if(target)n.connect(target);return n};
   const pan=(p,target)=>{if(!c.createStereoPanner)return gain(1,target);const n=hold(c.createStereoPanner());n.pan.value=p;n.connect(target);return n};
   const osc=(type,f,target)=>{const n=c.createOscillator();n.type=type;n.frequency.value=f;n.connect(target);n.start();this.sources.push(n);return n};
   this.master=gain(0,c.destination);
   const lim=hold(c.createDynamicsCompressor());lim.threshold.value=-13;lim.knee.value=8;lim.ratio.value=5;lim.attack.value=.008;lim.release.value=.22;lim.connect(this.master);
   const out=filt('highpass',42,.64,lim);
   // Fixed reproducible, spectrally distinct noise beds. Soft splice avoids a hard loop seam.
   let rng=((this.state.seed|0)+0x7a91c3d5)>>>0;const r=()=>{rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/2147483648-1};
   const noise=(style,dur,targets)=>{
     const sr=c.sampleRate,n=Math.round(dur*sr),fade=Math.round(.16*sr),b=c.createBuffer(1,n,sr),a=b.getChannelData(0);let slow=0,p0=0,p1=0,p2=0;
     for(let i=0;i<n;i++){let v=r();slow=.985*slow+.015*v;p0=.996*p0+.077*v;p1=.935*p1+.19*v;p2=.595*p2+.37*v;a[i]=style==='red'?slow*4.4:style==='pink'?(p0+p1+p2+.15*v)*.39:v;}
     for(let i=0;i<fade;i++){const t=i/fade; a[n-fade+i]=a[n-fade+i]*(1-t)+a[i]*t;}
     const s=c.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=fade/sr;s.loopEnd=dur;targets.forEach(t=>s.connect(t));s.start();this.sources.push(s);return s;
   };
   this.windBeds=[];
   for(const [p,d] of [[-.54,6.3],[.51,7.7]]){
     const g=gain(0,pan(p,out)),lo=filt('lowpass',1150,.54,g),hp=filt('highpass',65,.65,lo);
     noise('pink',d,[hp]);this.windBeds.push([g,lo]);
   }
   this.windLow=gain(0,out);noise('red',7.06,[filt('lowpass',330,.60,this.windLow)]);
   this.water=gain(0,pan(.68,out));noise('pink',8.12,[filt('bandpass',1350,.62,this.water)]);
   this.rollingPan=pan(.58,out);this.rail=gain(0,this.rollingPan);
   this.track=filt('bandpass',450,.67,this.rail);noise('pink',5.74,[this.track]);
   this.rattle=gain(0,this.rollingPan);noise('white',3.17,[filt('bandpass',1430,1.25,this.rattle)]);
   this.motor=gain(0,this.rollingPan);this.motorTone=osc('triangle',123,this.motor);
   this.axle=gain(0,this.rollingPan);this.axleTone=osc('sine',249,this.axle);
   this.bellOut=gain(1,this.rollingPan);this.railBus=gain(1,this.rollingPan);
   this.impact=c.createBuffer(1,Math.floor(c.sampleRate*.095),c.sampleRate);const a=this.impact.getChannelData(0);let prev=0;
   for(let i=0;i<a.length;i++){let t=i/c.sampleRate;prev=.51*prev+.49*r();a[i]=(prev*.62+Math.sin(t*2*Math.PI*248)*.17)*Math.min(1,t*850)*Math.exp(-61*t);}
 }
 _smooth(p,v,tau=.11){const t=this.ctx.currentTime;p.cancelScheduledValues(t);p.setTargetAtTime(v,t,tau)}
 _bell(strength){const c=this.ctx,now=c.currentTime; if(!this.bellOut)return;
   // A transient near 812 Hz with upper partials near 1.73 and 2.28 kHz recurs in the source.
   for(const [f,amp,tau] of [[812,.145,.33],[1734,.068,.22],[2280,.036,.15],[3392,.012,.10]]){
     const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(f*1.002,now);o.frequency.exponentialRampToValueAtTime(f,now+.18);g.gain.setValueAtTime(.00001,now);g.gain.exponentialRampToValueAtTime(Math.max(.0001,amp*strength),now+.004);g.gain.setTargetAtTime(.000005,now+.007,tau);o.connect(g);g.connect(this.bellOut);o.start(now);o.stop(now+2);o.onended=()=>{o.disconnect();g.disconnect()};
   }
 }
 _clack(near,alt) {const c=this.ctx,s=c.createBufferSource(),g=c.createGain();s.buffer=this.impact;s.playbackRate.value=alt?.82:1.04;g.gain.value=(.019+.115*near)*(alt?.64:1);s.connect(g);g.connect(this.railBus);s.start();s.onended=()=>{s.disconnect();g.disconnect()}}
 update(v={}) {
   const old=this.state;this.state={...old,...v};if(!this.ctx||!this.interactive)return;
   let {time:t,wind:w,tramNear:n,tramX:x,muted,playing,volume}=this.state;t=Number.isFinite(+t)?+t:0;n=unit(n);w=unit(w);x=Number.isFinite(+x)?+x:.5;
   const gate=!muted&&playing!==false?unit(volume,.65):0;const heard=gate>.0001;
   const prev=this.last;const seek=prev===null||t<prev.t-.03||t-prev.t>.70;
   if(!heard||seek){this.second=Infinity;this.nextRail=null;}
   if(seek) this.armed=n<.24;
   const c=this.ctx;
   if(gate!==this.gate){this._smooth(this.master.gain,gate*.89,gate?.06:.012);this.gate=gate;}
   const a=.62+.20*Math.sin(.71*t)+.11*Math.cos(1.43*t);
   this.windBeds.forEach(([g,lp],i)=>{this._smooth(g.gain,(.15+.56*Math.pow(w,1.23))*(.82+.16*Math.sin(t*.62+i*1.85))*.70,.18);this._smooth(lp.frequency,710+2100*w*a,.24)});
   this._smooth(this.windLow.gain,.042+.18*w,.25);this._smooth(this.water.gain,(.008+.009*(.5+.5*Math.cos(t*.88)))*(1-.42*w));
   if(this.rollingPan.pan)this._smooth(this.rollingPan.pan, Math.max(-.80,Math.min(.80,(x-.5)*1.35)),.08);
   this._smooth(this.track.frequency,235+610*n);this._smooth(this.rail.gain,.44*n*n);
   this._smooth(this.rattle.gain,.048*n*n*(.75+.20*Math.cos(12*t)));
   const approaching=prev?Math.tanh((n-prev.n)/Math.max(.008,t-prev.t)*4):0;
   this._smooth(this.motorTone.frequency,111+11*n+approaching*5,.17);this._smooth(this.axleTone.frequency,238+12*n+approaching*8,.16);
   this._smooth(this.motor.gain,.078*n*n,.1);this._smooth(this.axle.gain,.018*n*n);
   // The 12 s clean reference has its first matched metallic transient at 3.37 s, second at ~3.69 s.
   if(heard&&!seek&&prev){for(const [phase,strength] of [[3.37,.84],[3.69,.66]]){const hit=12*Math.floor((t-phase)/12)+phase;if(prev.t<hit&&hit<=t)this._bell(strength);}}
   if(heard&&!seek&&n>.06){
     if(this.nextRail===null)this.nextRail=t+.08;
     if(t>=this.nextRail){const alt=(this.railIndex++%2)!==0;this._clack(n,alt);this.nextRail=t+(alt?.37:.115)+(1-n)*.15;}
   }else this.nextRail=null;
   this.last={t,n};
 }
 reset(){this.second=Infinity;this.nextRail=null;this.railIndex=0;this.last=null;this.armed=true;if(this.ctx&&this.master){this._smooth(this.master.gain,0,.012);this.gate=0}}
 dispose(){if(!this.ctx)return;for(const n of this.sources){try{n.stop();n.disconnect()}catch(e){}}for(const n of this.graph){try{n.disconnect()}catch(e){}}this.ctx.close().catch(()=>{});this.ctx=null;this.graph=[];this.sources=[];this.interactive=false;this.last=null;this.gate=0}
}
window.LeafAudio=LeafAudio;
})();
