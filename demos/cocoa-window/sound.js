// 八音盒改编自 Thomas Haynes Bayly《多年以前》（Long, Long Ago，1843 年出版）的开头主题。
'use strict';

const sound = (() => {
  let ctx, out, music, noise;
  let muted = false, parts = 0, beat = 0, next = 0;
  function wake() {
    if (document.hidden || muted || document.body.classList.contains('still')) return;
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -16;
      limiter.ratio.value = 6;
      limiter.connect(ctx.destination);
      out = ctx.createGain();
      out.connect(limiter);
      music = ctx.createGain();
      music.gain.value = .55;
      music.connect(out);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random()*2 - 1;
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
  }
  for (const event of ['pointerup','touchend','click']) window.addEventListener(event, wake);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else wake();
  });
  function mute(value) {
    muted = value;
    if (ctx) out.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, .025);
  }

  // 音高、衰减和起音都用音频时钟，不依赖页面帧率。
  function voice(hz, length, level, delay=0, to=hz, bus=out, attack=.005, air=false) {
    const at = ctx.currentTime + delay;
    const source = air ? ctx.createBufferSource() : ctx.createOscillator();
    const env = ctx.createGain();
    let pitch;
    if (air) {
      source.buffer = noise;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.4;
      source.connect(filter).connect(env);
      pitch = filter.frequency;
    } else {
      source.connect(env);
      pitch = source.frequency;
    }
    pitch.setValueAtTime(hz,at);
    pitch.exponentialRampToValueAtTime(to, at + length*.75);
    env.gain.setValueAtTime(.0001,at);
    env.gain.exponentialRampToValueAtTime(level,at + attack);
    env.gain.exponentialRampToValueAtTime(.0001,at + length);
    env.connect(bus);
    source.start(at);
    source.stop(at + length + .02);
  }
  function bell(n,vol,delay,length=1.8,bus=out) {
    const f = 523.25 * 2 ** (n/12);
    voice(f,length,vol,delay,f,bus,.012);
    voice(f*2.01,length*.46,vol*.23,delay,f*2.01,bus);
    voice(f*3.96,length*.19,vol*.07,delay,f*3.96,bus,.002);
  }
  // 从点中心尖起计时。画面也按这组时刻让爪子贴上玻璃。
  const knocks = { near:[.08,.53], far:[1.78,2.40] };
  function knock(at,far) {
    const f = far ? 408 : 344, v = far ? .13 : .23;
    voice(f,.17,v,at,f*.76);
    voice(f*2.68,.105,v*.37,at);
    voice(f*4,.085,v*.8,at,490,out,.002,true);
    if (far) voice(228,.32,.11,at,166);
  }
  function action(step) {
    if (!ctx || muted || document.hidden) return;
    switch (step) {
      case 1:
        voice(1318,1.45,.14);
        voice(3185,.5,.038);
        voice(640,2,.09,.24,1200,out,.33,true);
        break;
      case 2: case 3:
        for (const [t,f,end] of [[.18,740,1080],[.98,940,590]]) {
          voice(f*.7,1.18,.15,t,end*.78,out,.24,true);
          voice(f, .74,.036,t+.08,end,out,.17);
          voice(f*1.025,.6,.012,t+.12,end,out,.15);
        }
        if (step === 3) bell(12,.06,2);
        break;
      case 4:
        voice(950,.09,.15,0,250,out,.001,true);
        voice(240,1.7,.1,.07,710,out,.21,true);
        [0,4,7,12].forEach((n,i) => bell(n,.064,.12+i*.16));
        break;
      case 5:
        [7,12,7,12].forEach((n,i) => bell(n,.065,.25+i*.38,1));
        break;
      case 6:
        for (const at of knocks.near) knock(at,false);
        for (const at of knocks.far) knock(at,true);
        [0,4,7,12,19].forEach((n,i) => bell(n,.067,3.25+i*.19,2.9));
        break;
    }
  }
  function touch(bear) {
    if (!ctx || muted || document.hidden) return;
    if (bear) { voice(330,.38,.09,0,510); voice(448,.42,.07,.21,292); }
    else bell([7,9,12,16][beat%4],.048,0,.8);
  }

  // 两句同起，前句停在属和弦，后句回到主音。null 表示延音。
  const phrase = [0,0,2,4,4,5,7,null,9,7];
  const tune = [
    ...phrase,4,null,7,5,2,null,
    ...phrase,4,2,0,null,null,null
  ];
  const chords = [0,0,0,0,5,0,-5,-5, 0,0,0,0,5,-5,0,0];
  function song(count) {
    parts = count;
    if (!parts) {
      beat = next = 0;
      if (music) music.gain.setTargetAtTime(0,ctx.currentTime,.18);
    }
  }
  function tick(ending) {
    if (!parts || !ctx || muted || ctx.state !== 'running' || document.hidden) return;
    const now = ctx.currentTime;
    if (next < now - .12 || !next) next = now + .12;
    const hush = Math.min(1,ending/11);
    const target = .56 * (1-hush*.8);
    if (ending >= 12) {
      song(0);
      return;
    }
    if (next > now+.25) return;
    music.gain.setTargetAtTime(target,now,.35);
    const i = beat % tune.length, root = chords[Math.floor(i/2)];
    const play = (n,v,offset=0,len=1.9) => bell(n,v,Math.max(0,next-now)+offset,len,music);
    if (tune[i] !== null) play(tune[i],.175);
    if (parts >= 2 && !(i%2)) play(root-24,.13,0,2.6);
    if (parts >= 3 && i%2) play(root-5,.064,.05);
    if (parts >= 4) play(root-8,.039,.31,1.5);
    if (parts >= 5 && i%4 === 2) play(root+12,.04,.14,2);
    if (parts >= 6 && i%2 === 0) play(root-12,.068,.25,3.1);
    beat++;
    next += .69 + hush*.28;
  }
  return { wake,mute,song,tick,action,touch,knocks };
})();
