// 小狗陪我回家 · All geometry below is in the original painting's pixels.
import * as sound from './sound.js';

const query = new URLSearchParams(location.search);
const still = query.has('still'), auto = query.has('auto');
const $ = id => document.getElementById(id);
const canvas = $('c'), g = canvas.getContext('2d');
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(x, hi));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const fade = (t, a, b) => smooth(clamp((t - a) / (b - a)));
const pi = Math.PI;
const PLATES = {
  tall: [
    {focus:[498,840], path:[[130,1155,.66],[320,1140,.65],[545,1096,.62],[730,1040,.59],[920,976,.55]],
      start:[373,604]},
    {focus:[512,768], path:[[82,892,.44],[277,884,.44],[519,883,.44],[756,884,.44],[940,892,.44]],
      stones:[99,99,96]},
    {focus:[640,880], path:[[120,1076,.61],[307,1065,.60],[525,1042,.58],[737,1004,.55],[916,963,.53]],
      start:[401,577], flower:[856,1301,100,83], leaves:[674,1407]},
    {focus:[590,832], path:[[109,1214,.55],[325,1201,.54],[515,1172,.51],[615,1146,.49],[762,1109,.47]],
      door:[634,567,256,472], window:[376,707,295,262], mom:[762,1050,.7], lamp:[655,510]},
  ],
  wide: [
    {focus:[752,598], path:[[104,807,.52],[420,804,.51],[780,779,.49],[1140,738,.46],[1444,685,.43]],
      start:[476,804]},
    {focus:[768,503], path:[[136,654,.48],[442,636,.48],[767,635,.48],[1093,636,.48],[1400,654,.48]],
      stones:[125,124,125]},
    {focus:[785,665], path:[[105,757,.50],[435,750,.50],[780,731,.48],[1134,691,.46],[1440,649,.44]],
      start:[329,550], flower:[1334,894,82,65], leaves:[1110,956]},
    {focus:[845,554], path:[[92,854,.45],[380,842,.44],[685,829,.43],[936,810,.41],[1110,785,.39]],
      door:[986,340,248,380], window:[703,451,285,222], mom:[1110,730,.56], lamp:[1008,300]},
  ],
};
const art = {};
async function load(name) {
  const img = new Image();
  img.src = './art/' + name + (name.startsWith('ch') ? '.jpg' : '.png');   // backdrops are JPEG, characters keep their alpha
  await img.decode();
  art[name] = img;
}
await Promise.all(['girl-1','girl-2','girl-wave','dog-1','dog-2','dog-sit','mom',
  ...[1,2,3,4].flatMap(i => ['ch'+i, 'ch'+i+'-wide'])].map(load));
await document.fonts.load('24px Book', '小禾').catch(() => {});

// One clock drives both real-time play and frame-by-frame recording.
const S = {};
const chapters = [1,2,2,2,3,4];
const enter = [0,1.2,2.6,2.7,4.8];
const duration = [8.9,3.8,3.8,6.65,10.75,8];
// Each jump starts with a lift and ends on a stone or on the far bank.
const hops = [[.16,1.12],[1.38,2.27]];
const lastHops = [[.1,.72],[.76,1.32],[1.38,1.9],[1.94,2.36]];   // both are on the bank before the 2.5 s mark
const prompts = ['豆包，我们走吧！', '点点第一块石头。','再跳一块。','最后一块啦！','点点蒲公英。','点点门，敲一敲。'];
let W, H, dpr, wide, P, plate, s, ox, oy, goal, diameter;
function phase(name) {
  S.phase = name;
  S.t = 0;
}
function begin(skip = 0) {
  const index = [0,1,4,5][clamp(Math.trunc(+skip) || 0, 0, 3)];
  Object.assign(S, {time:0, index, ch:chapters[index], taps:0, night:0, door:0});
  phase('enter');
  $('again').hidden = true;
  update();
  draw();
}
function accept() {
  if (S.phase !== 'wait' && S.phase !== 'cover') return;
  S.taps++;
  phase('move');
  sound.song(S.index);
  if (S.ch === 1) sound.bark();
  if (S.ch === 3) sound.wind();
  if (S.ch === 4) sound.openDoor();
  update();
}
function advance() {
  if (S.phase === 'enter') return phase(S.ch === 1 ? 'cover' : 'wait');
  if (S.phase === 'cover') return phase('wait');
  if (S.phase === 'wait') return accept();
  if (S.phase === 'turn') {
    S.index++;
    S.ch = chapters[S.index];
    return phase('enter');
  }
  if (S.ch === 4) {
    phase('end');
    $('again').hidden = false;
  } else if (S.ch === chapters[S.index + 1]) {
    S.index++;
    phase('wait');
  } else phase('turn');
}
function step(dt) {
  if (!Number.isFinite(dt) || dt <= 0) return;
  while (dt > 0) {
    const limit = {enter:enter[S.ch], cover:auto ? 1.4 : Infinity, wait:auto ? .95 : Infinity, move:duration[S.index], turn:1, end:Infinity}[S.phase];
    const slice = Math.min(limit - S.t, dt);
    const was = S.t;
    S.time += slice;
    S.t += slice;
    dt -= slice;
    if (S.ch === 2 && S.phase === 'move') {
      for (const [lift,land] of S.index === 3 ? lastHops : hops) {
        if (was < lift && S.t >= lift) sound.jump();
        if (was < land && S.t >= land) sound.land(lift >= lastHops[2][0]);
      }
    }
    if (S.t >= limit) advance();
  }
  update();
}
function caption() {
  if (S.phase === 'turn' || S.phase === 'cover') return '';
  if (S.phase === 'end') return '晚安，小禾。晚安，豆包。';
  if (S.phase === 'wait') return prompts[S.index];
  if (S.phase === 'enter') return ['', '', '小溪，哗啦啦。','风从山坡上吹来。','看，家里的灯亮了。'][S.ch];
  const t = S.t;
  switch (S.index) {
    case 0: return t < .8 ? '' : t < 3.8 ? '汪！小禾，跟我来！' : '竹叶沙沙，送我们回家。';
    case 1: return '一，跳！';
    case 2: return '二，跳！';
    case 3: return t < 1.36 ? '三，跳！' : t < 2.4 ? '再一跳，上岸啦！' : '小脚丫，没湿呀！';
    case 4: return t < 4.7 ? '呼，小伞飞起来了！' : '我们跟着小伞走。';
    case 5: return t < 2.25 ? '妈妈！' : t < 4.25 ? '到家啦。' : '晚安，小禾。晚安，豆包。';
  }
}
const movingTime = () => S.phase === 'move' ? S.t : S.phase === 'turn' || S.phase === 'end' ? duration[S.index] : 0;
function update() {
  P = PLATES[wide ? 'wide' : 'tall'][S.ch - 1];
  plate = art['ch' + S.ch + (wide ? '-wide' : '')];
  const t = movingTime();
  S.door = S.ch === 4 ? fade(t, .24, 1.96) : 0;
  S.night = S.ch === 4 ? fade(t, 1.2, 7.3) : 0;
  let [fx,fy] = P.focus;
  if (S.ch === 1 && !wide) fx = mix(fx,658,fade(t,0,5.6));
  const zoom = S.ch === 1 ? 1 + .10 * (1 - fade(t,0,4)) : 1;
  s = Math.max(W / plate.width, H / plate.height) * zoom;
  if (S.ch === 2 && !wide) s = W / plate.width;
  ox = clamp(W/2 - fx*s, W - plate.width*s, 0);
  oy = clamp(H/2 - fy*s, H - plate.height*s, 0);
  if (S.ch === 2 && H > plate.height*s) oy = (H-plate.height*s)*.56;
  const text = caption();
  if ($('say').textContent !== text) $('say').textContent = text;
  $('say').classList.toggle('on', !!text);
  $('title').classList.toggle('gone', S.ch !== 1 || !['enter','cover'].includes(S.phase));
  $('hint').hidden = S.phase !== 'cover';
  goal = null;
  if (S.phase === 'wait' || S.phase === 'cover') {
    let x,y,r;
    if (S.ch === 1) {
      const dog = onPath(P.start[1]);
      x = dog[0] + 7*dog[2]; y = dog[1] - 130*dog[2]; r = 159*dog[2];
    } else if (S.ch === 2) {
      [x,y] = P.path[S.index]; r = P.stones[S.index-1] * .81;
    } else if (S.ch === 3) {
      [x,y,r] = P.flower; r *= 1.28;
    } else {
      const [left,top,width,height] = P.door;
      x = left+width/2; y = top+height/2; r = width*.41;
    }
    diameter = clamp(2*r*s, 70, Math.min(138,W*.44,H*.42));
    const pad = diameter*.54 + 5;
    goal = [clamp(ox+x*s,pad,W-pad), clamp(oy+y*s,pad,H-pad)];
    $('ring').style.transform = 'translate('+goal[0]+'px,'+goal[1]+'px)';
    $('ring').style.setProperty('--d', diameter+'px');
    if (S.phase === 'cover') {
      $('hint').style.left = clamp(goal[0],96,W-96)+'px';
      $('hint').style.top = Math.min(H-42,goal[1]+diameter*.55+10)+'px';
    }
  }
  $('ring').classList.toggle('on', !!goal);
}
function size() {
  W = innerWidth; H = innerHeight; wide = W >= H;
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(W*dpr); canvas.height = Math.round(H*dpr);
  canvas.style.width = W+'px'; canvas.style.height = H+'px';
  if (S.ch) { update(); draw(); }
}

// Linear interpolation keeps the boots on the trail, even while turning the phone.
function onPath(x) {
  const p = P.path;
  let i = 1;
  while (i < p.length-1 && p[i][0] < x) i++;
  const a = p[i-1], b = p[i], f = clamp((x-a[0])/(b[0]-a[0]));
  const coverScale = S.ch === 1 && !wide ? 1+.30*(1-fade(movingTime(),0,3.4)) : 1;
  return [x, mix(a[1],b[1],f), mix(a[2],b[2],f)*coverScale];
}
function ellipse(x,y,rx,ry,color) {
  g.fillStyle = color;
  g.beginPath(); g.ellipse(x,y,rx,ry,0,0,pi*2); g.fill();
}
function glow(x,y,rx,ry,color) {
  g.save(); g.translate(x,y); g.scale(rx,ry);
  const light = g.createRadialGradient(0,0,0,0,0,1);
  light.addColorStop(0,color); light.addColorStop(1,'rgba(255,186,69,0)');
  g.fillStyle = light; g.fillRect(-1,-1,2,2);
  g.restore();
}
function polygon(vertices) {
  g.beginPath();
  for (const [x,y] of vertices) g.lineTo(x,y);
  g.closePath();
}
// Draw the tail or waving hand on a hinge, leaving the rest of the pose still.
function joint(img, vertices, x, y, angle) {
  g.save();
  polygon(vertices); g.rect(0,0,img.width,img.height);
  g.clip('evenodd'); g.drawImage(img,0,0);
  g.restore();
  g.save(); g.translate(x,y); g.rotate(angle); g.translate(-x,-y);
  polygon(vertices); g.clip(); g.drawImage(img,0,0); g.restore();
}
function actor(name, [x,y,k], lift = 0, flip = false) {
  const dog = name.startsWith('dog');
  const img = art[name];
  g.save(); g.translate(x,y); g.scale(flip ? -k : k,k);
  glow(0,-3,dog ? 143 : 159,26,'rgba(66,37,24,.39)');
  g.translate(-img.width/2,-img.height+12-lift/k);
  if (name === 'dog-sit') {
    joint(img, [[91,187],[124,187],[128,211],[122,239],[91,239]],125,221, .28*Math.sin(S.time*13));
  } else if (name === 'girl-wave') {
    const wave = Math.sin(S.time*8);
    joint(img, [[104,122],[140,122],[144,140],[155,140],[148,167],[147,175],[119,175],[104,157]],133,171,.12*wave-.09);
  } else g.drawImage(img,0,0);
  g.restore();
}
function walk(dog,x,clock,walking = true) {
  const a = onPath(x), cycle = clock * (dog ? 3.15 : 2.05);
  const frame = walking && cycle%1 < .5 ? 1 : 2;
  const lift = walking ? Math.max(0,Math.sin(2*pi*cycle)) * (dog ? 26 : 13) * a[2] : 0;
  actor((dog ? 'dog-' : 'girl-') + frame,a,lift);
}
function trail() {
  const hill = S.ch === 3, t = movingTime();
  const progress = S.phase === 'enter' ? fade(S.t,0,enter[S.ch]) : 1;
  for (const dog of [false,true]) {
    const x0 = P.start[+dog];
    const from = -ox/s - (dog ? 110 : 225);
    const delay = hill ? 1.15 : (dog ? .16 : .62);
    const speed = hill ? (dog ? 8.25 : 9.44) : (dog ? 7.85 : 8.1);
    const u = clamp((t-delay)/speed);
    const x = mix(mix(from,x0,progress),plate.width+128,u);
    if (dog && progress === 1 && u === 0) actor('dog-sit',onPath(x),0,true);
    else walk(dog,x, progress < 1 ? S.t : u*speed,progress < 1 || u>0);
  }
}

function ripples(index, age) {
  if (age < 0 || age > 1.48) return;
  const [x,y] = P.path[index], r = P.stones[index-1];
  g.save();
  for (const start of [0,.26]) {
    const f = (age-start)/1.2;
    if (f<0 || f>1) continue;
    g.strokeStyle = 'rgba(242,255,246,'+(.95*(1-f))+')';
    g.lineWidth = 4-2*f;
    g.beginPath(); g.ellipse(x,y+35,r+9+f*110,32+f*43,0,0,2*pi); g.stroke();
  }
  const f = age/.66;
  if (f < 1) for (let i=0;i<12;i++) {
    const side = i%2 ? 1 : -1;
    const h = 23+46*Math.abs(Math.sin(i*5));
    ellipse(x+side*(r+(23+i*5)*f),y+34-4*h*f*(1-f),4*(1-f),7*(1-f),'#edffff');
  }
  g.restore();
}
function stream() {
  const t = movingTime(), i = S.index;
  const jumps = i === 3 ? lastHops : hops;
  ripples(i,t-jumps[0][1]); ripples(i,t-jumps[1][1]);
  const bank = i === 3 && t >= lastHops[2][0];
  for (const dog of [false,true]) {
    const pos = j => {
      const [x,y,k] = P.path[j];
      const dx = dog ? (j === 0 && !wide ? -36 : -48) : j===4 ? 19 : 36;
      return [x+dx, y+(dog ? 10 : -2), k];
    };
    if (S.phase === 'enter') {
      const a = pos(0), u = fade(S.t,dog ? .55 : 0,2.6);
      a[0] = mix(-141,a[0],u);
      actor((dog ? 'dog-' : 'girl-')+(S.t*4%2<1 ? 1 : 2),a,Math.abs(Math.sin(S.t*7))*4);
      continue;
    }
    const [start,land] = jumps[(bank ? 2 : 0) + Number(dog)];
    const j = bank ? 4 : i;
    const u = clamp((t-start)/(land-start));
    const a = pos(j-1), b = pos(j);
    const spot = a.map((v,k) => mix(v,b[k],u));
    const leave = dog ? 5.25 : 5;
    if (bank && t > leave) {
      const f = fade(t,leave,6.62);
      walk(dog, mix(b[0],plate.width+120,f), t);
    } else if (dog && (u === 0 || u === 1)) {
      actor('dog-sit',spot);
    } else {
      const air = Math.sin(pi*u);
      actor((dog ? 'dog-' : 'girl-')+(air > .26 ? 1 : 2),spot,air*(dog ? 81 : 112));
    }
  }
}

// Wind carries the first seeds up from a single puffball, then across the hill.
let seed = 39;
function random() { seed = seed*16807%2147483647; return seed/2147483647; }
const fluff = Array.from({length:104},(_,i)=>({
  first:i<54, phase:random()*pi*2, x:random(), y:random(), size:7+random()*21,
  delay:i<54 ? i*.079 : 3.2+random()*4.8, span:4.5+random()*4
}));
function puffball(t) {
  const [x,y,rx,ry] = P.flower;
  const bare = fade(t,.2,3.75);
  // Sample the same painting for a soft edge where the seeds lift off.
  function patch([cx,cy],sourceRadius,radius,alpha) {
    for (let j=0;j<4;j++) {
      const k = radius*(1.09-.052*j);
      g.save();
      g.globalAlpha = alpha/(4-j);
      g.beginPath(); g.ellipse(x,y,rx*k,ry*k,0,0,2*pi); g.clip();
      g.drawImage(plate,cx-rx*sourceRadius,cy-ry*sourceRadius,2*rx*sourceRadius,2*ry*sourceRadius,
        x-rx*radius*1.1,y-ry*radius*1.1,rx*radius*2.2,ry*radius*2.2);
      g.restore();
    }
  }
  if (bare>0) {
    patch(P.leaves,.58,1.12,Math.min(1,bare*2));
    g.save(); g.globalAlpha = Math.min(1,bare*2);
    g.beginPath(); g.moveTo(x-rx*.33,y+ry*1.17); g.lineTo(x,y);
    g.strokeStyle='#74943c'; g.lineWidth=rx*.11; g.stroke();
    g.strokeStyle='#c7cb61'; g.lineWidth=rx*.056; g.stroke();
    g.restore();
  }
  const size = 1.14-.83*bare;
  patch(P.flower,1.05,size,1);
  glow(x,y,rx*1.48,ry*1.58,'rgba(255,254,208,'+(.51*(1-bare))+')');
}
function breeze(t) {
  const [cx,cy,r] = P.flower;
  puffball(t);
  for (const a of fluff) {
    const u = (t-a.delay)/a.span;
    if (u<=0 || u>=1) continue;
    const theta = a.phase+t*1.5;
    const spread = fade(u,0,.48);
    const x = a.first ? cx+(a.x-.5)*r*.44 - u*plate.width*(.72+spread*(a.x-.32)) : plate.width*(1.1-1.25*u);
    const y = a.first ? cy-r*.15 - (cy-140+a.y*290)*Math.pow(u,.96) : (a.y*.7+.26-u*.34)*plate.height;
    const k = a.size;
    g.save();
    g.globalAlpha = fade(u,0,.008)*(1-fade(u,.78,1))*(1-fade(t,9.7,10.75));
    g.translate(x+Math.sin(theta)*67*spread,y+Math.cos(theta*.78)*36*spread);
    g.rotate(.62*Math.sin(theta)-.26);
    g.beginPath(); g.moveTo(0,0); g.lineTo(0,k*1.09);
    for (let j=-4;j<=4;j++) {
      g.moveTo(0,0); g.quadraticCurveTo(j*k*.15,-k*.08,j*k*.21,-k*(.78-.026*j*j));
    }
    g.strokeStyle='rgba(102,78,28,.31)'; g.lineWidth=k*.16; g.stroke();
    g.strokeStyle='#fffef0'; g.lineWidth=k*.082; g.stroke();
    ellipse(0,k*1.16,k*.092,k*.22,'#b67836');
    g.restore();
  }
}
function motes() {
  for (let i=0;i<28;i++) {
    const a = fluff[i], t = S.time*.58+a.phase;
    ellipse(a.x*plate.width+20*Math.sin(t), a.y*plate.height+26*Math.cos(t),
      a.size*.12,a.size*.12,'rgba(255,253,180,'+(.38+.29*Math.sin(t*2))+')');
  }
}

function doorway() {
  const [x,y,w,h] = P.door;
  const [wx,wy,ww,wh] = P.window;
  const t = movingTime(), f = S.door;
  const night = S.night;
  if (f<1) {
    g.fillStyle = 'rgba(43,30,56,'+(.45*(1-f))+')';
    g.fillRect(wx-ww/2,wy-wh/2,ww,wh);
  }
  if (night) {
    g.fillStyle = 'rgba(17,22,70,'+night*.54+')';
    g.fillRect(0,0,plate.width,plate.height);
    g.drawImage(plate,wx-ww/2,wy-wh/2,ww,wh,wx-ww/2,wy-wh/2,ww,wh);
    g.save(); g.globalCompositeOperation='screen';
    g.globalAlpha = night*.43;
    g.drawImage(plate,wx-ww/2,wy-wh/2,ww,wh,wx-ww/2,wy-wh/2,ww,wh);
    glow(wx,wy,ww,wh,'#ffae37');
    glow(...P.lamp,105,108,'#ffdd7a');
    glow(wx,y+h+148,308,68,'#ffb849');
    g.restore();
    for (const a of fluff.slice(0,30)) {
      const sx = a.x*plate.width*.7, sy = a.y*(wide ? 101 : 167);
      ellipse(sx,sy,2,2,'rgba(255,254,217,'+night*(.55+.42*Math.sin(S.time*2+a.phase))+')');
    }
  }
  if (f<=0) return;
  // The original painted door swings inward about its left jamb.
  g.save();
  g.beginPath(); g.rect(x,y,w,h); g.clip();
  const light = g.createLinearGradient(x,y,x,y+h);
  light.addColorStop(0,'#d68435'); light.addColorStop(.28,'#ffe6a1');
  light.addColorStop(.77,'#ffce76'); light.addColorStop(1,'#cd7f41');
  g.fillStyle=light; g.fillRect(x,y,w,h);
  g.fillStyle='#b4673170'; g.fillRect(x,y+h*.78,w,8);
  for (let i=1;i<=3;i++) g.fillRect(x,y+h*(.78+.021*i*i),w,2);
  const angle = f*pi/2;
  const edge = a => a*w*Math.cos(angle)/(1+.28*a*Math.sin(angle));
  for (let i=0;i<64 && f<1;i++) {
    const a = i/64, left = edge(a), dh = h/(1+.28*a*Math.sin(angle));
    g.drawImage(plate,x+w*a,y,w/64,h,x+left,y+(h-dh)*.5,edge(a+1/64)-left+1,dh);
  }
  g.restore();
  // The lit patch spreads from the opening at the right-hand edge of the door.
  const edgeX = x+edge(1), sill = y+h, spill = f*w*.69;
  g.save();
  g.globalCompositeOperation='screen';
  const beam = g.createLinearGradient(0,sill,0,sill+spill);
  beam.addColorStop(0,'rgba(255,182,62,'+(.64*f)+')');
  beam.addColorStop(1,'rgba(255,173,60,0)');
  polygon([[edgeX,sill],[x+w,sill],[x+w+spill*.39,sill+spill],[edgeX-spill,sill+spill]]);
  g.fillStyle=beam; g.fill();
  glow((edgeX+x+w)/2,sill+30,325,116,'rgba(255,195,84,'+(.53*f)+')');
  g.restore();
  g.save();
  g.globalAlpha=fade(t,1.32,2.16);
  const [mx,my,mk] = P.mom;
  actor('mom',[mx,my-18*(1-g.globalAlpha),mk*(.89+.11*g.globalAlpha)]);
  g.restore();
}
function home() {
  doorway();
  const t = movingTime();
  for (const dog of [true,false]) {
    const end = P.path[dog ? 2 : 3][0];
    const u = S.phase === 'enter' ? fade(S.t,dog ? .58 : 0,4.8) : 1;
    const x = mix(-ox/s-(dog ? 140 : 100),end,u);
    if (t >= (dog ? 1.88 : 2.16)) actor(dog ? 'dog-sit' : 'girl-wave',onPath(x));
    else walk(dog,x,S.t,u<1);
  }
}
function draw() {
  g.setTransform(dpr*s,0,0,dpr*s,dpr*ox,dpr*oy);
  if (S.ch === 2 && oy>0) {
    // Keep the entire crossing at one scale. Only extend the distant trees
    // and the foreground water vertically on especially tall screens.
    const top = 620, bottom = 1040, w = plate.width, h = plate.height;
    const overlap = 1/s;
    g.drawImage(plate,0,0,w,top+overlap,0,-oy/s,w,top+oy/s+overlap);
    g.drawImage(plate,0,bottom-overlap,w,h-bottom+overlap,0,bottom-overlap,w,(H-oy)/s-bottom+overlap);
    g.drawImage(plate,0,top,w,bottom-top,0,top,w,bottom-top);
  } else g.drawImage(plate,0,0);
  if (S.ch === 1) { motes(); trail(); }
  if (S.ch === 2) stream();
  if (S.ch === 3) { trail(); breeze(movingTime()); }
  if (S.ch === 4) home();
  g.setTransform(dpr,0,0,dpr,0,0);
  if (S.ch === 1) {
    const top = g.createLinearGradient(0,0,0,H*.49);
    top.addColorStop(0,'rgba(12,45,38,.62)'); top.addColorStop(1,'rgba(12,45,38,0)');
    g.fillStyle = top;
    g.globalAlpha = 1-fade(movingTime(),0,1.5);
    g.fillRect(0,0,W,H); g.globalAlpha = 1;
  }
  const veil = S.phase === 'turn' ? fade(S.t,0,1) :
    S.ch>1 && S.phase === 'enter' ? 1-fade(S.t,0,.8) : 0;
  if (veil) { g.fillStyle = 'rgba(255,241,202,'+veil+')'; g.fillRect(0,0,W,H); }
}

function tap(x,y) {
  if (!goal) return;
  if (S.ch === 4) {
    const [left,top,w,h] = P.door;
    const px = (x-ox)/s, py = (y-oy)/s;
    if (px >= left && px <= left+w && py >= top && py <= top+h) { accept(); draw(); }
    return;
  }
  const radius = Math.max(54,diameter*.66);
  if (Math.hypot(x-goal[0],y-goal[1]) <= radius) { accept(); draw(); }
}
canvas.addEventListener('pointerup', e => tap(e.clientX,e.clientY));
canvas.addEventListener('click', e => tap(e.clientX,e.clientY));
$('hint').addEventListener('click', () => { if (S.phase === 'cover') { accept(); draw(); } });
let muted = query.has('mute');
function setMuted(value) {
  muted = value;
  sound.mute(value);
  $('note').classList.toggle('off',value);
  $('note').setAttribute('aria-pressed',String(!value));
}
$('note').addEventListener('click', () => setMuted(!muted));
$('again').addEventListener('click', () => { $('again').blur(); begin(); });
addEventListener('keydown', e => {
  if (e.repeat) return;
  if (e.code === 'KeyM') { sound.wake(); setMuted(!muted); }
  if (['Space','Enter'].includes(e.code) && document.activeElement?.tagName !== 'BUTTON') {
    e.preventDefault(); sound.wake();
    if (goal) accept(); else if (S.phase === 'end') begin();
  }
});
addEventListener('resize',size);
setMuted(muted);
size();
begin(query.get('act'));
let last;
function frame(now) {
  if (last != null) step(Math.min(.1,(now-last)/1000));
  last = now; draw(); requestAnimationFrame(frame);
}
if (still) { step(40/30); draw(); }
else requestAnimationFrame(frame);
window.__WALK__ = {
  step, draw, begin, sound, S,
  // Automatic recording shows the cover before exposing the first waiting shot.
  get goal() { return auto && S.phase === 'cover' ? null : goal; },
  get over() { return S.phase === 'end'; },
  get said() { return $('say').textContent; }
};
