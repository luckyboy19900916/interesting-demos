import {ease, mix, oval, star, glow, dot, ivory, red, tau, paperFill, layer} from './print.js';

// A turned corner has a shaded underside and a curved free edge. Slow the turn
// in the middle so both the sheet and the mountains can be seen together.
function turn(c,w,h,p) {
  const fold=.51*ease(1.53,2.45,p)+.49*ease(2.83,4.46,p);
  if(!fold) { paperFill(c,w,h); return; }
  if(fold===1) return;
  const x=w*(1.36-1.75*fold), slant=w*.35;
  const curl=w*.31*Math.sin(fold*Math.PI);
  const top=x+slant, base=x-slant;
  c.save();
  c.beginPath(); c.moveTo(-w,0); c.lineTo(top,0);
  c.quadraticCurveTo(x+.13*curl,h*.49,base,h);
  c.lineTo(-w,h); c.closePath();
  c.shadowColor='#23170e80'; c.shadowBlur=.055*w; c.shadowOffsetX=.022*w;
  c.fillStyle=ivory; c.fill(); c.shadowColor='transparent';
  c.clip(); paperFill(c,w,h); c.restore();

  c.save();
  const corner=x-1.21*curl;
  const shade=c.createLinearGradient(x-curl,h*.5,x,h*.5+curl*2*slant/h);
  for(const [stop,color] of [[0,'#bea985'],[.23,'#ede0c2'],[.58,'#fffae9'],[.86,'#fff3d1'],[1,'#d9bd91']])
    shade.addColorStop(stop,color);
  c.beginPath(); c.moveTo(top,0);
  c.quadraticCurveTo(x+.13*curl,h*.49,base,h);
  c.quadraticCurveTo(base+.04*curl,h*.8,corner,h*.59);
  c.bezierCurveTo(x-.82*curl,h*.52,top-.32*curl,h*.29,top,0);
  c.closePath(); c.fillStyle=shade; c.shadowColor='#3a25164d';
  c.shadowBlur=.04*w; c.shadowOffsetX=-.017*w; c.fill(); c.restore();
}

export function page(c,L,t,p) {
  const {w,h,u,cover,origin:[x,y],rest:[a,b]}=L;
  const r=u*.164;
  if (!p) {
    c.drawImage(cover,0,0,w,h);
    dot(c,x,y,r*(1+.013*Math.sin(t*3.3)));
    return;
  }
  turn(c,w,h,p);
  if(p<.35) {
    c.save(); c.globalAlpha=1-ease(0,.35,p);
    c.drawImage(cover,0,0,w,h); c.restore();
  }
  const roll=ease(1.28,1.94,p), landing=ease(1.94,4.83,p);
  const arc=(from,to)=>{ const s=Math.max(0,Math.min(1,(p-from)/(to-from))); return 4*s*(1-s); };
  const bounce=arc(.12,.8)+.66*arc(.82,1.39);
  const press=[.08,.81,1.4].reduce((n,t)=>n+.24*Math.exp(-(((p-t)/.083)**2)),0);
  const small=mix(r,u*.052,ease(.24,1.9,p));
  const edge=w-u*.07;
  const X=mix(mix(x,edge,roll),a,landing);
  const Y=mix(y+r-small-u*.263*bounce,b,landing)-u*.22*Math.sin(landing*Math.PI);
  dot(c,X,Y,small,1+press-.11*bounce+.21*Math.sin(landing*Math.PI),-landing*Math.PI);
  if(p>5.9) oval(c,X,Y,small,small,'rgba(40,28,37,'+(.45*ease(5.9,6.5,p))+')');
}

export function launch(c,L,t,p) {
  const {u,rest:[x,y],sx,sy,sr}=L;
  const k=ease(.15,3.08,p), wave=Math.sin(Math.PI*k);
  const X=mix(x,sx,k)+u*.2*wave, Y=mix(y,sy,k);
  const r=mix(.052*u,sr,ease(1.8,3.08,p));
  for(let i=0;i<8;i++) {
    const a=ease(.15,3.08,p-.09*i);
    star(c,mix(x,sx,a)+u*.2*Math.sin(Math.PI*a),mix(y,sy,a),wave*(9-i)*u*.002,ivory);
  }
  dot(c,X,Y,r,1-.36*wave,Math.atan2((sx-x)+.2*u*Math.PI*Math.cos(k*Math.PI),y-sy));
  if(p<.15) oval(c,X,Y,r,r,'rgba(40,28,37,'+(.45*(1-ease(0,.15,p)))+')');
}

// Warm the ink once, keeping the transparent silhouette. Mask both printed
// medallions so that neither wing carries the outline of a tap cue.
const spotX=.215, spotY=.161, spotR=.072;
export function wingPrint(img) {
  const c=layer(img.width,img.height);
  c.drawImage(img,0,0);
  c.globalCompositeOperation='source-atop';
  c.fillStyle='#ffb67340'; c.fillRect(0,0,img.width,img.height);
  for (const side of [-1,1]) {
    oval(c,(.5+side*spotX)*img.width,img.height/2+spotY*img.width,
      img.width*.098,img.width*.098,'#ffe9c6');
  }
  return c.canvas;
}

// Keep the right wing still from the end of the approach until take-off.
export function pose(L,t,lift,emerge,cross,flap) {
  const {w,h,u,wide,flower}=L;
  const span=.75*(wide?Math.min(.682,.407*w/u):.85*Math.min(.676,.42*h/u));
  const perch=wide?Math.min(flower[0]-.047*u,w-.56*u*span):w*.5;
  const arc=Math.sin(cross*Math.PI), swing=Math.sin(cross*tau);
  const flying=Math.sin(emerge*Math.PI)+arc;
  const motion=1-emerge+arc, tilt=motion*Math.sin(t*1.55)*.065;
  const approach=mix(flower[0]-.028*u*lift,perch,emerge)
    -u*(wide?.017:.11)*Math.sin(emerge*Math.PI);
  const x=wide?mix(approach,w*.285,cross):approach+w*(.27*swing+.025*cross);
  const height=wide
    ? .077*arc-.014*swing-.065*cross
    : .09*arc+.034*Math.sin(2*tau*cross)-.061*cross;
  const y=mix(flower[1]-.18*u*lift,wide?h*.56:h*.57,emerge)
    -u*(wide?.025:.107)*Math.sin(emerge*Math.PI)
    +h*height+motion*u*.009*Math.sin(t*2.1);
  const angle=tilt-.29*Math.sin(emerge*tau)+.22*swing;
  const pulse=Math.sin(t*3.6+tau*(3*lift+4*emerge+5*cross));
  const beat=1-(.084*motion+.37*flying)*(.5+.5*pulse)-flap*.33;
  const size=u*mix(.31*lift,span,emerge)*(1-.32*flying+.07*cross);
  const right=beat*(1-.13*swing), left=beat*(1+.13*swing);
  const dx=spotX*size*right, dy=spotY*size;
  const target=[x+dx*Math.cos(angle)-dy*Math.sin(angle),y+dy*Math.cos(angle)+dx*Math.sin(angle)];
  return {x,y,size,angle,left,right,target};
}

// Keep the trail anchored to the sun as the receiving wing moves.
function flight(c,L,from,to,k,fade,r) {
  const {u,wide}=L;
  const [x,y]=from, [a,b]=to;
  const bendX=wide?.35:.57, bendY=wide?-.495:-.13;
  const control=[(x+a)*.5+u*bendX,(y+b)*.5+u*bendY];
  const at=f=>[mix(x,a,f)+2*f*(1-f)*u*bendX,mix(y,b,f)+2*f*(1-f)*u*bendY];
  const [X,Y]=at(k);
  c.save(); c.globalAlpha=1-fade;
  const path=c.createLinearGradient(x,y,a,b);
  path.addColorStop(0,'#ffdf6480'); path.addColorStop(.45,'#ffbe58'); path.addColorStop(1,'#fff1b4');
  c.beginPath(); c.moveTo(x,y);
  c.quadraticCurveTo(mix(x,control[0],k),mix(y,control[1],k),X,Y);
  c.strokeStyle=path; c.lineWidth=.012*u; c.lineCap='round';
  c.shadowColor='#fa4919'; c.shadowBlur=.022*u; c.stroke();
  c.shadowBlur=0; c.strokeStyle='#fff7d5'; c.lineWidth=.004*u; c.stroke();
  for(let i=1;i<=19;i++) {
    const f=i/20;
    if(f>=k) break;
    const [px,py]=at(f);
    oval(c,px,py+Math.sin(i*8)*u*.017,u*.004,u*.004,ivory);
  }
  c.restore();
  if(k<1) {
    const radius=mix(u*.047,r,ease(.72,1,k))*ease(0,.07,k);
    const angle=Math.atan2(b-y+2*(1-2*k)*u*bendY,a-x+2*(1-2*k)*u*bendX);
    glow(c,X,Y,u*.092,'#ffcf76cb');
    dot(c,X,Y,radius,1+.21*Math.sin(Math.PI*k),angle);
  }
}

export function butterfly(c,L,img,P,t,k,from,landing,fade,blink) {
  const {x,y,size,angle,left,right,target}=P;
  const r=size*spotR;
  c.save(); c.translate(x,y); c.rotate(angle);
  glow(c,0,0,size*.65,'#ffe59449');
  for(const d of [-1,1]) {
    c.save(); c.scale(d<0?left:right,1);
    c.drawImage(img,d<0?0:img.width/2,0,img.width/2,img.height,
      d<0?-size/2:0,-size/3,size/2+.35,size*2/3);
    const X=d*spotX*size, Y=spotY*size;
    if(d<0) {
      oval(c,X,Y,r,r,'#e4ab48');
    } else if(k<1) {
      oval(c,X,Y,r,r,'#eac79f');
      oval(c,X,Y+.11*r,r*.95,r*.89,'#f6dcb5');
    }
    c.restore();
  }
  c.restore();
  if(k>0 && fade<1) flight(c,L,from,target,k,fade,r);
  if(k>=1) {
    // Use the exact endpoint of the trail, including the hinge and tilt.
    const bounce=Math.sin(Math.PI*landing);
    c.save(); c.translate(...target); c.rotate(angle); c.scale(right,1);
    glow(c,0,0,r*(2.1+bounce*2.6),'#ffae4566');
    dot(c,0,0,r*(1+.23*bounce),1+.18*Math.sin(tau*landing));
    c.globalAlpha=blink?.11*(1+Math.cos(t*3.2)):.35*bounce;
    oval(c,0,0,r,r,'#ffeb8e'); c.restore();
  }
}

export function splash(c,x,y,u,age,water) {
  c.save(); c.globalAlpha=1-age;
  if(water) {
    for(let i=0;i<3;i++) {
      const r=(age-i*.14)*u*.24;
      if(r>0) oval(c,x,y,r,.25*r,null,ivory,1.7);
    }
  } else {
    for(let j=0;j<6;j++) {
      const a=j*tau/6, r=(.025+.084*age)*u;
      star(c,x+r*Math.cos(a),y+r*Math.sin(a),u*.016,j%2?red:ivory);
    }
  }
  c.restore();
}
