// Pixel drawing kit, taken from OpenPixel "水洼倒影" (works/puddle-worlds/source.js).
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 喵老弟 / MarkMFFF — full text in vendor/LICENSE-openpixel.
// Kept as written; only the canvas-only helpers L() and ring() were left out, and exports added.
// ================= helpers =================
const fl=Math.floor, rd=Math.round, PI=Math.PI, D2R=PI/180;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;


function hash(a,b,c){let h=Math.imul(a|0,374761393)^Math.imul((b|0)+0x9e37,668265263)^Math.imul((c|0)+0x7f4a,1274126177);
  h=Math.imul(h^(h>>>13),1103515245);h^=h>>>16;h=Math.imul(h,0x45d9f3b);h^=h>>>15;return (h>>>0)/4294967296}

const hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];

const U=h=>{const a=hx(h);return((255<<24)|(a[2]<<16)|(a[1]<<8)|a[0])>>>0};




// ================= creative ideas: shared drawing kit =================
// A frame is painted into a Uint32 framebuffer (exact pixels, no blending), then canvas ops may add strokes on top.
const UC=new Map();function UU(h){let v=UC.get(h);if(v===undefined){v=U(h);UC.set(h,v)}return v}
function FB(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');const im=x.createImageData(w,h);
  return{w,h,c,x,im,d:new Uint32Array(im.data.buffer)}}
function fbPut(F,g){g.putImageData(F.im,0,0)}

// pixel / span / rect in the framebuffer (colours are hex strings or U ints)
const cu=c=>typeof c==='number'?c:UU(c);
function fp(F,x,y,c){x|=0;y|=0;if(x<0||y<0||x>=F.w||y>=F.h)return;F.d[y*F.w+x]=cu(c)}
function fr(F,x,y,w,h,c){c=cu(c);let x0=Math.max(0,fl(x)),y0=Math.max(0,fl(y)),x1=Math.min(F.w,fl(x)+fl(w)),y1=Math.min(F.h,fl(y)+fl(h));for(let j=y0;j<y1;j++)F.d.fill(c,j*F.w+x0,j*F.w+x1)}
function fdisc(F,cx,cy,r,c){c=cu(c);for(let y=-Math.ceil(r);y<=Math.ceil(r);y++){const yy=y;const w=Math.sqrt(Math.max(0,r*r-yy*yy));if(r*r-yy*yy<0)continue;const a=rd(cx-w),b=rd(cx+w);const Y=rd(cy)+y;if(Y<0||Y>=F.h)continue;
  const x0=Math.max(0,a),x1=Math.min(F.w-1,b);if(x1>=x0)F.d.fill(c,Y*F.w+x0,Y*F.w+x1+1)}}
function fell(F,cx,cy,rx,ry,c){c=cu(c);const Y0=Math.ceil(cy-ry),Y1=fl(cy+ry);for(let Y=Y0;Y<=Y1;Y++){if(Y<0||Y>=F.h)continue;const t=(Y+0.5-cy)/ry;if(Math.abs(t)>1)continue;const w=rx*Math.sqrt(1-t*t);const x0=Math.max(0,rd(cx-w)),x1=Math.min(F.w,rd(cx+w));if(x1>x0)F.d.fill(c,Y*F.w+x0,Y*F.w+x1)}}
function fpoly(F,pts,c){c=cu(c);let y0=1e9,y1=-1e9;for(const p of pts){if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1]}
  for(let y=Math.max(0,fl(y0));y<=Math.min(F.h-1,Math.ceil(y1));y++){const yc=y+0.5,xs=[];
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>yc)!==(b[1]>yc))xs.push(a[0]+(yc-a[1])/(b[1]-a[1])*(b[0]-a[0]))}
    xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2){const xa=Math.max(0,rd(xs[k])),xb=Math.min(F.w,rd(xs[k+1]));if(xb>xa)F.d.fill(c,y*F.w+xa,y*F.w+xb)}}}
function fline(F,x0,y0,x1,y1,c,th){c=cu(c);th=th||1;x0=rd(x0);y0=rd(y0);x1=rd(x1);y1=rd(y1);const dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1;let e=dx+dy;const o=(th-1)>>1;
  for(let i=0;i<3000;i++){for(let a=0;a<th;a++)for(let b=0;b<th;b++){const X=x0-o+a,Y=y0-o+b;if(X>=0&&Y>=0&&X<F.w&&Y<F.h)F.d[Y*F.w+X]=c}if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}
// a thick stroke along a polyline (round-ish: discs at points)
function fstroke(F,pts,c,r){for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])));for(let k=0;k<=n;k++){const t=k/n;fdisc(F,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,r,c)}}}
// quadratic / cubic point helpers
const qb=(a,b,c,t)=>[(1-t)*(1-t)*a[0]+2*(1-t)*t*b[0]+t*t*c[0],(1-t)*(1-t)*a[1]+2*(1-t)*t*b[1]+t*t*c[1]];
function qpts(a,b,c,n){const o=[];for(let i=0;i<=n;i++)o.push(qb(a,b,c,i/n));return o}
// per-pixel painter over a box: f(x,y) returns colour (string/int) or null to keep
function fpaint(F,x0,y0,x1,y1,f){x0=Math.max(0,fl(x0));y0=Math.max(0,fl(y0));x1=Math.min(F.w,Math.ceil(x1));y1=Math.min(F.h,Math.ceil(y1));
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const c=f(x,y);if(c!=null)F.d[y*F.w+x]=cu(c)}}

const sm=t=>t<0?0:t>1?1:t*t*(3-2*t);
const lerp=(a,b,t)=>a+(b-a)*t;
const seg=(t,a,b)=>clamp((t-a)/(b-a),0,1);
// a capsule limb/finger with outline, base and a light stripe offset toward the light (lx,ly)
function cap(F,pts,r,o,b,l,lx,ly){fstroke(F,pts,o,r+1);fstroke(F,pts,b,r);if(l){const k=r*0.45;fstroke(F,pts.map(p=>[p[0]+lx*k,p[1]+ly*k]),l,Math.max(0.6,r*0.38))}}
const pack=(r,g,b)=>(0xff000000|(b<<16)|(g<<8)|r)>>>0;
const mixU=(v,w,a)=>pack(rd((v&255)+((w&255)-(v&255))*a),rd(((v>>8)&255)+(((w>>8)&255)-((v>>8)&255))*a),rd(((v>>16)&255)+(((w>>16)&255)-((v>>16)&255))*a));
const mulU=(v,m)=>pack(rd((v&255)*m),rd(((v>>8)&255)*m),rd(((v>>16)&255)*m));
function outl(S,c){c=cu(c);const w=S.w,h=S.h,d=S.d,o=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(d[i])continue;if(x>0&&d[i-1]||x<w-1&&d[i+1]||y>0&&d[i-w]||y<h-1&&d[i+w])o.push(i)}for(const i of o)d[i]=c}
// stepped glow: a few flat rings blended toward a colour (no dither)
function glow(B,cx,cy,r,col,a){col=cu(col);for(let y=fl(cy-r);y<=cy+r;y++)for(let x=fl(cx-r);x<=cx+r;x++){if(x<0||y<0||x>=B.w||y>=B.h)continue;const d=Math.hypot(x+0.5-cx,y+0.5-cy)/r;if(d>=1)continue;const s=d<0.4?1:d<0.7?0.6:0.3;const i=y*B.w+x;B.d[i]=mixU(B.d[i],col,a*s)}}
export {fl,rd,PI,clamp,hash,UU,FB,fbPut,cu,fp,fr,fdisc,fell,fpoly,fline,fstroke,qb,qpts,fpaint,sm,lerp,seg,cap,pack,mixU,mulU,outl,glow};
