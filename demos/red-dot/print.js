// Print primitives. All measurements, including tap positions, use CSS pixels.
export const ink = '#171d26', ivory = '#fff5d9', red = '#ed341a';
export const tau = Math.PI * 2;
export const clamp = x => Math.max(0, Math.min(1, x));
export const mix = (a,b,k) => a + (b-a)*k;
export function ease(a,b,x) {
  const k = clamp((x-a)/(b-a));
  return k*k*(3-2*k);
}
export function random(seed) {
  return () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296);
}
export function layer(w,h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  return c.getContext('2d');
}
export function oval(c,x,y,rx,ry,fill,stroke,width=1) {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,tau);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(); }
}
export function glow(c,x,y,r,color) {
  const g = c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle = g; c.fillRect(x-r,y-r,2*r,2*r);
}
export function star(c,x,y,r,color) {
  c.save(); c.translate(x,y); c.scale(.82,1);
  c.fillStyle = color; c.beginPath(); c.moveTo(0,-r);
  const a=.1*r;
  c.quadraticCurveTo(a,-a,r,0);
  c.quadraticCurveTo(a,a,0,r);
  c.quadraticCurveTo(-a,a,-r,0);
  c.quadraticCurveTo(-a,-a,0,-r);
  c.fill(); c.restore();
}
export function words(c,s,x,y,size,color,tracking=.04,bold=.018) {
  c.save(); c.font = size+'px Book, serif'; c.textAlign='center'; c.textBaseline='middle';
  c.fillStyle = c.strokeStyle = color; c.lineWidth = size*bold; c.lineJoin='round';
  // Place ideographs individually so spacing is the same on older phones.
  const dx = size*(1+tracking);
  for (let i=0;i<s.length;i++) {
    const xx = x + dx*(i-(s.length-1)/2);
    if (bold) c.strokeText(s[i],xx,y);
    c.fillText(s[i],xx,y);
  }
  c.restore();
}

// Seeded paper fibres and flecks of missing ink stay still between frames.
function stock(rgb,seed,grain) {
  const c = layer(512,512), p = c.createImageData(512,512), rand = random(seed);
  for (let i=0;i<p.data.length;i+=4) {
    const n = (rand()+rand()-1)*grain + (rand()<.019 ? (rand()-.4)*grain*4 : 0);
    for (let j=0;j<3;j++) p.data[i+j] = rgb[j]+n;
    p.data[i+3] = 255;
  }
  c.putImageData(p,0,0);
  for (let i=0;i<2200;i++) {
    const x=rand()*512, y=rand()*512;
    oval(c,x,y,.3+rand()*1.9,.2+rand()*.65,rand()<.55?'#ffeed33a':'#51280415');
  }
  return c;
}
const paper = stock([248,239,213],42,17);
const pigment = stock([242,53,21],28,28);
const shade = pigment.createLinearGradient(0,0,0,512);
shade.addColorStop(0,'#d80b151f'); shade.addColorStop(1,'#ff9e0022');
pigment.fillStyle=shade; pigment.fillRect(0,0,512,512);

export function dot(c,x,y,r,squash=1,rotation=0) {
  c.save(); c.translate(x,y); c.rotate(rotation); c.scale(squash,1/squash);
  c.beginPath(); c.arc(0,0,r,0,tau); c.clip();
  c.drawImage(pigment.canvas,-r,-r,2*r,2*r);
  c.restore();
}

export function cue(c,x,y,r,u,t,onPaper=false) {
  const k=u/390, R=r+k*(3+3*Math.sin(t*3.3));
  c.save();
  if(onPaper) {
    c.shadowColor='#4b301d80'; c.shadowBlur=8*k;
    c.shadowOffsetY=2*k;
  }
  oval(c,x,y,R,R,null,ink,(onPaper?15:11)*k);
  c.shadowColor='transparent';
  oval(c,x,y,R,R,null,onPaper?'#fffcf0':ivory,(onPaper?9:7)*k);
  c.restore();
}

export function paperFill(c,w,h) {
  c.fillStyle=c.createPattern(paper.canvas,'repeat'); c.fillRect(0,0,w,h);
}
export function makeCover(w,h,u,wide,dpr,top) {
  const c = layer(w*dpr,h*dpr);
  c.scale(dpr,dpr);
  paperFill(c,w,h);
  const x=wide?w*.266:w/2, y=wide?h*.39:Math.max(h*.155,top+u*.16);
  const size = wide?Math.min(w*.062,u*.115):u*.116;
  words(c,'小红点去哪儿',x,y,size,ink,.115,.038);
  words(c,'它想找个地方住下来',x,y+size*1.28,size*.47,ink,.15,.026);
  words(c,'点点小红点',wide?w*.722:w/2,h*.511+u*.334,28*u/390,ink,.115,.027);
  return c.canvas;
}
