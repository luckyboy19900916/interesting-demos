import {clamp, ease, mix, random, layer, oval, star, glow, dot, ivory, ink} from './print.js';

// The central ridgeline of each print, in source pixels. The setting sun slips behind it.
const ridges = [
  [[0,380],[98,343],[178,459],[225,437],[260,488],[294,515],[316,558],[346,553],
   [390,604],[427,623],[482,608],[523,632],[554,641],[612,617],[655,629],[699,554],
   [751,528],[812,481],[842,485],[945,354],[1024,414]],
  [[0,275],[248,198],[437,366],[467,359],[483,371],[510,365],[539,393],[560,393],
   [601,447],[628,445],[666,459],[704,452],[756,475],[780,477],[803,487],[851,488],
   [875,472],[908,467],[951,449],[978,454],[1000,441],[1012,442],[1031,434],[1058,439],
   [1079,427],[1100,397],[1128,390],[1184,325],[1223,331],[1340,241],[1374,214],[1536,302]]
];
function wash(c,h,stops) {
  const g=c.createLinearGradient(0,0,0,h);
  for (const [at,color] of stops) g.addColorStop(at,color);
  c.fillStyle=g; c.fillRect(0,0,c.canvas.width,h);
}

export function landscape({w,h,wide,scale},img) {
  const base=layer(w*scale,h*scale), W=base.canvas.width,H=base.canvas.height;
  const sx=(img.width-w/Math.max(w/img.width,h/img.height))*.25;
  const sy=(img.height-h/Math.max(w/img.width,h/img.height))*.25;
  const X=x=>(x-sx)/(img.width-2*sx)*w;
  const Y=y=>(y-sy)/(img.height-2*sy)*h;
  base.drawImage(img,sx,sy,img.width-2*sx,img.height-2*sy,0,0,W,H);
  const ridge=ridges[+wide].map(([x,y])=>[X(x),Y(y)]);
  const horizon=Y(wide?616:906);
  const flower=wide?[X(1264),Y(760)]:[X(777),Y(1200)];
  const dusk=layer(W,H), night=layer(W,H);
  dusk.drawImage(base.canvas,0,0);
  dusk.globalCompositeOperation='multiply';
  wash(dusk,H,[[0,'#ceb2ce'],[.24,'#ffbf88'],[.4,'#ff9263'],[.57,'#f2b5a2'],[.8,'#edbdd0'],[1,'#e9c8c0']]);
  dusk.globalCompositeOperation='source-over';
  wash(dusk,H,[[0,'#ff938335'],[.32,'#ffae6052'],[.42,'#ff693722'],[.59,'#e9592125'],[.75,'#ffd48800']]);
  night.drawImage(base.canvas,0,0);
  night.globalCompositeOperation='multiply';
  wash(night,H,[[0,'#102143'],[.22,'#1c3260'],[.4,'#436197'],[.53,'#365080'],[.6,'#435d91'],[1,'#233460']]);
  night.globalCompositeOperation='source-over';
  wash(night,H,[[0,'#08132f77'],[.24,'#14284e64'],[.43,'#12204200'],[1,'#07153144']]);
  function paint(c,warm,dark) {
    if(dark===1) {
      c.drawImage(night.canvas,0,0,w,h);
      return;
    }
    if(warm<1) c.drawImage(base.canvas,0,0,w,h);
    if (warm) { c.globalAlpha=warm; c.drawImage(dusk.canvas,0,0,w,h); }
    if (dark) { c.globalAlpha=dark; c.drawImage(night.canvas,0,0,w,h); }
    c.globalAlpha=1;
  }
  function sun(c,x,y,r,t) {
    c.save(); c.beginPath(); c.moveTo(0,0);
    for (const p of ridge) c.lineTo(...p);
    c.lineTo(w,0); c.clip();
    glow(c,x,y,r*1.65,'#ffba42aa');
    dot(c,x,y,r);
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.clip();
    const g=c.createLinearGradient(0,y-r*.3,0,y+r);
    g.addColorStop(0,'#ff662200'); g.addColorStop(1,'#ffc343ab');
    c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2);
    for (let i=0;i<10;i++) {
      const a=i*.19, dx=Math.sin(i*7.6+t*.17);
      oval(c,x+r*dx,y+r*(a*.7-.48),r*(.22+.23*a),r*.006,'#ffe7b74a');
    }
    c.restore();
  }
  return {paint,sun,horizon,flower};
}

const rand=random(76);
const glints=Array.from({length:186},()=>[rand(),rand()-.5,rand(),rand()*8]);
const sparks=Array.from({length:134},()=>[rand(),rand(),rand(),rand()*7]);

// The cue and the centre of the folded boat share the same point on the reflection.
export const roadDepth=({h,horizon})=>(h-horizon)*.98;

export function pathOfLight(c,L,t,reach,fade) {
  if (!reach || fade>=1) return;
  const {u,horizon,sx}=L;
  c.save(); c.translate(sx,horizon);
  const depth=roadDepth(L), extent=reach*depth;
  c.globalAlpha=(1-fade)*ease(0,.12,reach);
  c.save(); c.scale(.36,1); glow(c,0,extent*.5,extent*.74,'#ff5522ed'); c.restore();
  const alpha=c.globalAlpha;
  for (const [v,j,k,a] of glints) {
    if(v>reach) continue;
    const s=u*(.048+.17*v);
    const y=v*depth, x=s*(j*(1+v)+.12*Math.sin(t*1.7+a*8));
    c.globalAlpha=alpha*clamp(12*(reach-v))*(1-v*.64)*(.79+.2*Math.cos(t*3+a));
    oval(c,x,y,s*(.1+.42*k),u*(.003+.004*k),k>.83?'#f52c11':'#ff5b22');
    oval(c,x-s*.022,y-u*.002,s*(.07+.33*k),u*.0018,k>.56?'#ffcb6a':ivory);
  }
  for(let i=0;i<8;i++) {
    const f=(t*.33+i*.381)%1, v=glints[i][0]*.75;
    if(v<reach) star(c,glints[i][1]*u*.25*v,v*depth,u*.021*Math.sin(Math.PI*f),ivory);
  }
  c.restore();
}

export function stars(c,{w,h,u,horizon},t,dark) {
  if(!dark) return;
  c.save();
  sparks.forEach(([x,y,r,a],i)=>{
    const lake=i%3===0, k=.61+.39*Math.sin(t*(.65+r)+a);
    const yy=lake?mix(horizon,h*.99,y):y*h*(.23+.14*Math.sin(x*Math.PI));
    const xx=w*x+(lake?Math.sin(t*1.2+i)*u*.008:0);
    if(!lake && yy<h*.15 && yy>h*.048 && (w<h || x<.46)) return;
    c.globalAlpha=ease(.1+r*.56,1,dark)*k;
    if(i%5===0 || (lake && i%4===0)) {
      const R=(.009+r*.017)*u;
      glow(c,xx,yy,R*2.8,'#ffdf864e');
      star(c,xx,yy,R,ivory);
      if(lake) oval(c,xx,yy+R*.5,2*R,.6,ivory);
    } else oval(c,xx,yy,(lake?3:1)*(.6+r)*u/390,(.6+r)*u/390,ivory);
  });
  c.restore();
}

export function boat(c,{u,horizon,road},t,k,dark) {
  if(!k || dark===1) return;
  const size=u*mix(.038,.268,k);
  const x=road[0]+Math.sin(k*Math.PI*2)*u*.012;
  const y=mix(horizon,road[1],k)+.244*size+Math.sin(t*2)*u*.004;
  c.save(); c.globalAlpha=ease(0,.07,k)*(1-dark); c.translate(x,y);
  c.scale(size/100,size/100);
  for (let i=0;i<3;i++) {
    const p=(t*.44+i/3)%1;
    oval(c,0,4+5*p,35+36*p,4+5*p,null,'rgba(255,235,180,'+(.8*(1-p))+')',1.3);
  }
  c.rotate(.055*Math.sin(t*2.1));
  const fold=(color,points)=>{
    c.fillStyle=color; c.beginPath();
    for(const [a,b] of points) c.lineTo(a,b);
    c.closePath(); c.fill(); c.strokeStyle=ink; c.lineWidth=2.2; c.lineJoin='round'; c.stroke();
  };
  fold('#e4a065',[[-51,-23],[0,-28],[51,-23],[0,-4]]);
  fold('#fffef7',[[-30,-12],[0,-49],[31,-12]]);
  fold('#f5d9ae',[[0,-49],[31,-12],[6,-9]]);
  fold(ivory,[[-51,-23],[29,0],[-31,0]]);
  fold('#fffef7',[[-31,0],[51,-23],[29,0]]);
  c.restore();
}
