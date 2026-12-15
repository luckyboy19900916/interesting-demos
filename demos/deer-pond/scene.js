const tau = Math.PI * 2;
export function oval(c,x,y,rx,ry,color,line=0){
  c.beginPath();
  c.ellipse(x,y,rx,ry,0,0,tau);
  if(line){ c.strokeStyle=color; c.lineWidth=line; c.stroke(); }
  else { c.fillStyle=color; c.fill(); }
}
export function glow(c,x,y,r,color,alpha=1,k=1){
  c.save();
  c.translate(x,y);
  c.scale(1,k);
  c.globalAlpha*=alpha;
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,color);
  g.addColorStop(1,color+'00');
  oval(c,0,0,r,r,g);
  c.restore();
}
export function cue(c,x,y,t,r){
  c.save();
  const p=(t*.59)%1;
  const a=r*(.92+.08*Math.sin(t*3));
  glow(c,x,y,a*1.6,'#fff2ab',.24);
  oval(c,x,y,a,a,'#613e229e',4.5);
  c.shadowColor='#ffb438'; c.shadowBlur=7;
  oval(c,x,y,a,a,'#fffac8',2.1);
  c.globalAlpha=.7*(1-p);
  oval(c,x,y,a*(1+p*.56),a*(1+p*.56),'#fff9cd',1.6);
  c.globalAlpha=1;
  for(let i=0;i<3;i++){
    const b=t*.58+i*2.09;
    const u=x+a*Math.cos(b),v=y+a*Math.sin(b);
    glow(c,u,v,10,'#fff3ae');
    oval(c,u,v,2.6,2.6,'#fffdea');
  }
  c.restore();
}
function lettering(c,str,x,y,size,spacing,ink,stroke=0,edge=ink){
  c.font=size+'px Book,serif';
  c.textAlign='center'; c.textBaseline='middle';
  c.fillStyle=ink;
  c.lineJoin='round';
  c.lineWidth=stroke||1; c.strokeStyle=edge;
  Array.from(str).forEach((ch,i)=>{
    const u=x+(i-(str.length-1)/2)*size*(1+spacing);
    if(stroke)c.strokeText(ch,u,y);
    c.fillText(ch,u,y);
  });
}
function sprig(c,x,y,r,side){
  c.save(); c.translate(x,y); c.scale(side*r,r);
  c.strokeStyle='#80522c'; c.lineWidth=.055;
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.8,.18,1.67,-.25);c.stroke();
  for(let i=0;i<5;i++){
    c.save();c.translate(.4+.27*i,.02-i*i*.013);
    c.rotate(i%2?.58:-.95);
    oval(c,.22,0,.29,.085,i%2?'#ad7036':'#5c7351');
    c.restore();
  }
  oval(c,1.98,-.35,.16,.16,'#c16c31');
  c.restore();
}
export function cover(c,w,h){
  if(w>h){
    const size=Math.min(w*.042,h*.088);
    c.save();
    c.shadowColor="#10281e"; c.shadowBlur=9;
    const x=w*.052+size*3.17;
    glow(c,x,h*.7,size*5,'#10281e',.83,.45);
    lettering(c,'圆盘里的小池塘',x,h*.64,size,.055,'#fff5d6');
    lettering(c,'小鹿每天清早都来这里',w*.052+size*2.19,h*.64+size*1.22,size*.46,.07,'#ffe3b1',.65);
    c.restore();
    return;
  }
  const size=Math.min(w*.106,h*.08);
  const y=Math.max(h*.137,66+size/2);
  c.save();
  glow(c,w/2,y+size*.5,w*.75,'#fff2d9',.78,.43);
  c.shadowColor='#fff5db'; c.shadowBlur=9;
  lettering(c,'圆盘里的小池塘',w/2,y,size,.06,'#173f35');
  const ty=y+size*1.23;
  lettering(c,'小鹿每天清早都来这里',w/2,ty,size*.435,.092,'#663919',.65);
  for(const side of [-1,1])sprig(c,w/2+side*size*2.5,ty,size*.4,side);
  c.restore();
}

// All moving objects share pond coordinates. Landscape has a shallower ellipse.
export function background(c,art,w,h){
  if(w>h){
    const s=Math.max(w/1536,h/1024), v=Math.min(s,h/700);
    const left=(w-1536*s)*.94;
    const top=Math.max(h-1024*v, Math.min(0,h*.5-540*v));
    c.drawImage(art,left,top,1536*s,1024*v);
    return {x:left+435*s,y:top-134*v,sx:s,sy:.8*v,wide:true};
  }
  const s=Math.max(w/1024,h/1830);
  const x=(w-1024*s)/2, y=h*.55-845*s;
  c.drawImage(art,x,y,1024*s,1536*s);
  if(y>0)c.drawImage(art,0,0,1024,350,x,0,1024*s,y+350*s);
  if(y+1536*s<h)c.drawImage(art,0,1250,1024,286,x,y+1250*s,1024*s,h-y-1250*s);
  return {x,y,sx:s,sy:s,wide:false};
}

export function subtitle(c,text,w,h){
  const lines=text.split('\n'), wide=w>h;
  const max=Math.max(...lines.map(line=>line.length));
  const size=Math.min(38,wide?w*.026:w*.058,w*(wide?.345:.88)/(max*1.04),h*.062);
  const x=wide?w*.051:w/2;
  const y=wide?h*.18:Math.max(72+size*.45,h*.137);
  c.save();
  if(wide){
    const width=max*size*1.04;
    const height=lines.length*size*1.56;
    c.fillStyle='#fff4d9ea';
    c.shadowColor='#fff4d9'; c.shadowBlur=12;
    c.beginPath();
    c.roundRect(x-size*1.2,y-size*1.06,width+size*1.4,height+size*.53,size*.86);
    c.fill();
  }else{
    glow(c,x,y+size*.6,w*.79,'#fff3da',.89,.43);
  }
  c.shadowColor='#fff6dd'; c.shadowBlur=6;
  lines.forEach((line,i)=>lettering(c,line,x+(wide?(line.length-1)*size*.52:0),
    y+i*size*1.56,size,.04,'#153d35',size*.11,'#fff7dd'));
  c.restore();
}

export const clamp=t=>Math.min(1,Math.max(0,t));
export function ease(t){t=clamp(t); return t*t*(3-2*t);}
export const mix=(a,b,k)=>a+(b-a)*k;
export const between=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k)];
export function surface(w,h){
  const el=document.createElement('canvas');
  el.width=w; el.height=h;
  return el;
}
