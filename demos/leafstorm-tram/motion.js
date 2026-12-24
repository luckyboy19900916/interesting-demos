/* Autumn Quay — free-standing, deterministic movement pass (no source footage used).
   The dynamic sprites below are authored with small pixel polygons, not sampled from film.
   Resolution space: 640 x 360; public interface converts it to the scene's 960 x 540. */
(() => {
"use strict";
const W=640,H=360,TAU=Math.PI*2,step=1/120;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,v)=>a+(b-a)*v,mod=(a,b)=>((a%b)+b)%b;
const track=x=>520/1.5-.43*x, shore=x=>737/1.5-.54*x, street=x=>200-.355*x;
const ease=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)};
function random(s){let a=(typeof s==='number'?s:14)>>>0;return ()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296}}
function poly(c,p,col){c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()}
function line(c,x,y,X,Y,col,w=1){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function box(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
function canvas(w,h){const v=document.createElement('canvas');v.width=w;v.height=h;return v}
const colors=[['#d78e10','#ffe55a','#8f551c'],['#e9ad2b','#fff177','#b36a19'],['#c87a0b','#f8bd32','#78511d'],['#e7c240','#fff88c','#ad7a23'],['#b35911','#ed9624','#783e26'],['#be4222','#fb7430','#742d31'],['#8f3030','#d44a27','#602833'],['#e3661d','#ffad37','#9a4424'],['#9f7b23','#d6b547','#706033'],['#c58e4c','#f3bc6a','#876841']];
let atlas,tram,boat;
const tile=20,rotN=12;
function assets(){
 if(atlas)return;atlas=canvas(rotN*tile,colors.length*4*tile);const c=atlas.getContext('2d');
 const shapes=[[-6,-2,-3,-2,-5,-5,-2,-4,-2,-6,0,-4,1,-8,3,-5,4,-5,4,-2,7,-3,5,0,7,0,4,3,1,4,0,6,-1,4,-4,4,-3,2,-7,1,-4,0],[-6,-1,-4,-2,-4,-5,-1,-4,1,-7,2,-4,5,-5,4,-2,7,-2,4,1,5,3,2,3,0,6,-2,2,-5,2],[-2,5,-6,1,-7,-3,-5,-6,-3,-7,-1,-6,0,-7,3,-7,6,-5,7,-3,5,0,1,5],[-1,6,-3,4,-4,0,-3,-5,-1,-7,3,-5,5,-2,4,0,2,3]];
 for(let shade=0;shade<colors.length;shade++)for(let shape=0;shape<4;shape++)for(let r=0;r<rotN;r++){
   const [base,hi,lo]=colors[shade],row=(shade*4+shape)*tile;c.save();c.translate(r*tile+10,row+10);c.rotate(r*TAU/rotN);
   poly(c,shapes[shape],base);poly(c,shape===2?[-6,-4,-3,-6,-1,-5,1,3,-3,-1]:[-2,-3,1,-6,3,-3,1,2,-1,3],hi);
   line(c,-1,5,2,-3,lo,.82);line(c,-1,5,-2,8,lo,.85);c.restore();
 }
 tram=makeTram();boat=makeBoat();
}
// AIR FOLDS v2: original, independently drawn book-fold sprites, not sampled from footage.
let foldAtlas=null;
function airAtlas(){
 if(foldAtlas)return foldAtlas;
 const T=24;foldAtlas=canvas(rotN*T,colors.length*4*2*T);const g=foldAtlas.getContext('2d');
 // 4 original silhouettes: broad plane, three-lobed maple, notched fan and lance.
 const outline=[
 [-1,7,-2,4,-5,3,-7,1,-5,0,-7,-4,-3,-3,-3,-6,-1,-5,1,-9,2,-6,3,-5,6,-6,5,-2,8,-2,6,1,3,2,1,5],
 [-2,7,-2,3,-6,2,-8,-2,-4,-2,-5,-5,-2,-4,0,-9,2,-6,3,-4,6,-6,5,-2,8,-2,6,1,3,2,0,5],
 [0,7,-3,3,-6,0,-8,-4,-6,-7,-2,-8,0,-6,2,-8,6,-7,8,-5,7,-2,3,3,1,5],
 [-1,7,-4,3,-5,-1,-4,-4,-1,-8,2,-7,4,-3,4,0,3,3,1,5]];
 const split=[[-1,6,1,-8,2,-5,4,-3,2,0,3,1,1,4],[-2,5,0,-8,1,-5,4,-2,2,0,3,1,0,3],[0,6,0,-6,2,-7,3,-5,2,-2,3,0,1,3],[-1,6,0,-6,2,-7,2,-3,3,-2,1,2]];
 const v=(s,k,t)=>{let a=parseInt(s.slice(1),16),b=parseInt(k.slice(1),16);return 'rgb('+[16,8,0].map(i=>Math.round(((a>>i)&255)*(1-t)+((b>>i)&255)*t)).join(',')+')'};
 for(let i=0;i<10;i++)for(let h=0;h<4;h++)for(let back=0;back<2;back++)for(let r=0;r<rotN;r++){
   const [mid,hi,lo]=colors[i],warm=i>=5&&i<=7, y=((i*4+h)*2+back)*T;
   g.save();g.translate(r*T+12,y+12);g.rotate(r*TAU/rotN);
   const shell=back?v(mid,warm?'#433144':'#504044',.43):v(mid,warm?'#7d4030':'#957451',.14);
   poly(g,outline[h],shell);poly(g,split[h],back?v(lo,'#71544b',.39):v(mid,hi,.56));
   line(g,-1,6,1,-5,back?v(lo,'#8d6153',.26):v(lo,mid,.32),.8);
   if(h===0||h===2)line(g,0,1,-3,-2,back?v(lo,'#775647',.22):v(mid,hi,.30),.7);
   line(g,-1,5,-2,8,back?'#73513d':lo,.78);g.restore();
 }
 return foldAtlas;
}
function leaf(c,x,y,px,r,shade,shape,flip=1,airFold=false){
 if(px<.48)return;
 if(!airFold){const h=px*clamp(Math.abs(flip),.17,1);c.drawImage(atlas,mod(Math.floor(r*rotN/TAU+.5),rotN)*tile,(shade*4+shape)*tile,tile,tile,Math.round(x-px/2),Math.round(y-h/2),Math.max(1,px),Math.max(1,h));return}
 // Edge-on leaves collapse to a dark, angled sliver; non-airborne sprites stay byte-for-byte unchanged.
 const k=Math.abs(flip),w=Math.max(.6,px),h=Math.max(.7,w*clamp(k,.075,1)),back=flip<0?1:0,T=24;
 if(h<1.35&&w<3.3){c.fillStyle=back?'#855843':colors[shade][0];c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w*.52)),1);return}
 const rot=mod(Math.round(r*rotN/TAU),rotN);
 c.drawImage(airAtlas(),rot*T,((shade*4+shape)*2+back)*T,T,T,Math.round(x-w/2),Math.round(y-h/2),w,h);
}
function makeTram(){
 // Reference was inspected for proportions, never loaded here. Coordinates are around the front wheel contact.
 const v=canvas(268,242),g=v.getContext('2d');g.scale(2,2);g.translate(31,111);
 const L=(x,y,X,Y,col,w=1)=>line(g,x,y,X,Y,col,w),P=(arr,col)=>poly(g,arr,col);
 const grad=(x,y,X,Y,st)=>{const h=g.createLinearGradient(x,y,X,Y);for(const [p,c] of st)h.addColorStop(p,c);return h};
 const path=(cmd,fill,stroke=null,width=1)=>{g.beginPath();cmd();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}};
 const M=(x,y)=>g.moveTo(x,y),LN=(x,y)=>g.lineTo(x,y),Q=(x,y,X,Y)=>g.quadraticCurveTo(x,y,X,Y),B=(x,y,X,Y,xx,yy)=>g.bezierCurveTo(x,y,X,Y,xx,yy),Z=()=>g.closePath();
 function E(x,y,rx,ry,fill,stroke=null,w=.7){g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}
 const rng=random(109604);
 // Running gear at the railhead. Two separate bogies, grease, iron hoops, axle pins, brace and sprung steps.
 P([-23,-13,19,-3,86,-34,86,-45,60,-35,16,-20],'#28262c');
 for(let k of [0,1]){const x=31+k*39,y=-8-k*17;
  P([x-7,y-3,x+9,y-11,x+10,y-5,x-6,y+3],'#241f28');
  for(let dx of [-4.0,5.3]){const Y=y-.425*dx;E(x+dx,Y,3.8,4.5,'#28262f','#191921',.8);E(x+dx+.4,Y-.1,2.35,3.1,'#38333d','#4b4248',.65);E(x+dx+.4,Y-.2,.63,.93,'#786e66');L(x+dx-1.5,Y+3.8,x+dx+.9,Y+3.3,'#675b5e',.63)}
  L(x-5,y+.2,x+6,y-4.3,'#76645e',1.5);L(x-3,y-5,x+5,y-8.3,'#aa8171',.8);for(let j=0;j<4;j++)L(x+1,y-6+j*.75,x+4,y-7.5+j*.75,'#513f43',.7)
 }
 const side=x=>-.435*(x-23);
 // Lower rail, apron and soft bevel around the cream-colored front.
 path(()=>{M(20,-39);LN(86,-69);LN(86,-38);Q(84,-35,81,-34);LN(19,-6);Z()},grad(0,-4,65,-52,[[0,'#334045'],[.27,'#303e41'],[.73,'#25373d'],[.92,'#354044'],[1,'#516062']]),'#342e35',1);
 for(let j=0;j<93;j++){let x=24+rng()*60,y=side(x)-12-rng()*21;L(x,y,x+(.2+rng()*2),y-.3,rng()<.5?'rgba(150,169,139,.15)':'rgba(10,26,35,.14)',.5)}
 L(23,-11,84,-37.2,'#9e8870',1.35);L(24,-9,83,-34.8,'#342b33',2.1);
 for(let x of [29,40,59,76,83]){let y=side(x);L(x,y-34,x,y-11,'#202d31',.65);L(x+.5,y-31,x+.6,y-13,'rgba(168,153,119,.25)',.55)}
 path(()=>{M(-24,-44);Q(-23,-42,-20,-41);Q(-9,-36,6,-36);Q(17,-36,24,-40);LN(24,-11);Q(21,-7,14,-6);Q(4,-3,-9,-7);Q(-23,-10,-25,-13);Z()},grad(-25,-24,26,-23,[[0,'#655044'],[.10,'#515450'],[.24,'#61605a'],[.49,'#5a5652'],[.74,'#4c4e51'],[.93,'#344045'],[1,'#252f36']]),'#413b3f',.7);
 path(()=>{M(-23,-13);Q(-9,-7,5,-7);Q(17,-6,23,-11);LN(23,-7);Q(18,-3,6,-3);Q(-10,-3,-22,-9);Z()},grad(-25,-10,24,-9,[[0,'#756361'],[.28,'#85746b'],[.65,'#857069'],[.92,'#4f454a'],[1,'#3e3840']]),'#3e343b',.65);
 L(-18,-8,-9,-5.9,'#ac978d',.8);L(-4,-4.8,9,-4.8,'#8f7f72',.6);L(18,-8,20,-8.5,'#b8a398',.7);
 P([-9,-3,7,-1.2,10,-2,10,-.2,3,1.1,-8,-1],'#2d2830');
 // Five curved cab panes wrap the front. Their upper/lower rims dip across the outward bow.
 const arc=x=>-5*Math.pow((x+1)/27,2)+.015*x+1.9;
 path(()=>{M(-25,-66);Q(-7,-59,9,-60);Q(21,-60,25,-66);LN(25,-37);Q(5,-28,-16,-36);Q(-24,-38,-25,-41);Z()},grad(-25,-50,26,-46,[[0,'#997247'],[.10,'#d8a25c'],[.24,'#efd19a'],[.5,'#ffdf91'],[.78,'#f6c66c'],[1,'#a87540']]),'#b18b59',.65);
 const panes=[[-23.1,-19.4],[-17.8,-8.4],[-6.6,5.25],[7.05,16.1],[17.8,21.6]];
 for(let j=0;j<panes.length;j++){const [a,b]=panes[j],yt=x=>-60.8+arc(x),yb=x=>-39.35+arc(x),ga=grad(a,yt(a),b,yb(b),[[0,'#31282d'],[.13,'#65432e'],[.27,'#c18a4a'],[.35,'#71452e'],[.63,'#5a372c'],[1,'#8e512b']]);
  path(()=>{M(a,yt(a)+1.2);Q(a+.1,yt(a),a+1.45,yt(a));LN(b-.8,yt(b));Q(b,yt(b),b,yt(b)+1.5);LN(b,yb(b)-1.1);Q(b-.1,yb(b),b-1.5,yb(b));LN(a+.6,yb(a));Q(a,yb(a)-.2,a,yb(a)-1.4);Z()},ga,'#9c7544',.55);
  g.save();g.clip();const m=(a+b)/2,y=yt(m),h=yb(m)-y;
  L(a+.6,y+h*.20,b-.5,y+h*.18,'#e9b968',1.15);L(m-1,y+2.5,m-1.3,y+7,'#4e423c',.8);
  // Opposite windows and frames; foreground dark seat backs or driver's control shelf, not painted people.
  if(j===2||j===3){P([a+.7,y+5,a+4,y+5.4,a+4,y+11,a+.8,y+10.8],'#6f4e3c');P([a+1.25,y+5.7,a+3.6,y+6,a+3.6,y+8.2,a+1.5,y+8.1],'#d49a59');L(m+.4,y+2.6,m+.4,y+16.5,'#b98a4f',.8)}
  if(j===1||j===2){const u=(b-a)*.24;P([a+u,y+h*.78,b-1,y+h*.74,b-.6,y+h*.88,a+u+.3,y+h*.94],'#40302d');L(a+u,y+h*.78,b-1,y+h*.73,'#b77d48',.8)}
  L(a+.8,y+3,a+2.5,y+8,'rgba(255,230,167,.29)',.75);g.restore();
 }
 // Side framing contains two narrow vestibule lights and six unequal main bays. Fixtures/benches vary by depth.
 path(()=>{M(22,-62);LN(85,-91);LN(85,-62);LN(23,-34);Z()},grad(29,-55,72,-72,[[0,'#e2ad66'],[.20,'#f3cb77'],[.65,'#f6cd7b'],[1,'#c89256']]),'#937550',.75);
 const bays=[[23.5,26.3],[27.6,31.5],[33.3,40.4],[42.2,50.1],[52,59.6],[61.3,68.8],[70.6,77.7],[79.7,83.4]];
 for(let j=0;j<bays.length;j++){const [a,b]=bays[j],m=(a+b)/2,top=x=>-63+side(x),bot=x=>-39+side(x),y=top(m),w=b-a;
  path(()=>{M(a,top(a)+1.1);Q(a,top(a),a+.9,top(a)-.2);LN(b-.9,top(b));Q(b,top(b)-.1,b,top(b)+1.4);LN(b,bot(b)-.8);Q(b,bot(b),b-.8,bot(b)+.1);LN(a,bot(a));Z()},grad(a,top(a),b,bot(b),[[0,'#47322d'],[.12,'#a67139'],[.24,'#b37b42'],[.40,'#b3743b'],[.65,'#7b492d'],[.98,'#402e2b']]),'#966c40',.45);
  g.save();g.clip();if(w>4){
   P([a+.25,y+5.5,b-.6,y+2,b-.65,y+8.8,a+.3,y+11],'#604532');P([a+.75,y+6.1,b-1.2,y+3.2,b-1.2,y+6.5,a+.75,y+9.3],j%3===0?'#e3b262':'#c6924f');
   L(m+.2,y+3,m+.3,y+10,'#5d4331',.64);L(a+.2,y+1.7,b,y-.8,'#edba68',.85);
   const seatY=y+13+(j%3)*1.55;path(()=>{M(a+.35,seatY+1.8);Q(a+1.1,seatY-.2,m,seatY-.6);LN(b-1,seatY-2);LN(b-.65,seatY+2.3);LN(a+.45,seatY+5);Z()},'#56352b');L(a+.4,seatY+1.2,b-1,seatY-1.8,'#c78642',.7);
   // Brass handrail is offset from the frame so the cabin reads as a volume.
   L(m+1,y+.8,m+1,y+19,'#cea159',.73);L(a+.7,y+4,a+2.2,y+7,'rgba(255,235,165,.40)',.6)
  }else{L(a+1.15,y+2,a+1.15,y+19,'#4e332c',.8);L(a+.4,y+17,b-.4,y+15.5,'#b68545',.6)}g.restore();
  if(j%2===0)L(a-.78,top(a)-.6,a-.78,bot(a)+.95,'#ffe295',.63);
 }
 path(()=>{M(-24,-40);Q(-10,-33,5,-33);Q(16,-32,24,-36);LN(85,-63)},null,'#f1d18a',1.55);
 path(()=>{M(-24,-38.5);Q(-10,-31.8,5,-31.9);Q(16,-31,24,-34.55);LN(85,-61.6)},null,'#a88965',.7);
 // Luminous, rounded all-metal glazing beads follow each cab facet; the cabin is recessed behind them.
 for(let j=0;j<panes.length;j++){const [a,b]=panes[j];const yu=-60.3+arc(a),yb=-39.3+arc(a);L(a-.32,yu+.4,a-.32,yb+.25,j<3?'#ffe29a':'#f2ce83',1.15);
  L(a+.65,yu+1,b-.8,-60+arc(b),'#eac483',.68);L(a+.6,yb+.65,b-.55,-38.8+arc(b),'#f0bc73',.72)}
 for(let j=0;j<bays.length;j++){const [a,b]=bays[j];L(a-.77,-63.4+side(a),a-.77,-38.1+side(a),j<4?'#ffe8a3':'#ffe09a',1.26);
  L(a+.2,-61.3+side(a),b-.3,-61.3+side(b),'#f8c76b',1.02);L(a+.5,-55.6+side(a),b-.6,-55.6+side(b),'#bc853e',.70)}
 // Enamel aging and bronze trim in the strong side light; keep the rail-car front from reading as an empty rounded slab.
 for(let j=0;j<132;j++){let x=-21+rng()*40,y= -12-rng()*21+arc(x)*.22;if(Math.abs(x+15)<4&&Math.abs(y+25)<4)continue;L(x,y,x+.38+rng(),y+.14,rng()<.45?'rgba(221,194,155,.18)':'rgba(31,36,46,.19)',.55)}
 for(let x of [-22.8,19.5]){L(x,-34,x+.15,-12,x<0?'#777169':'#797169',.8);L(x+.9,-33,x+.9,-13,'#393c3c',.55)}
 path(()=>{M(-23.2,-13.3);Q(-12,-9,6.5,-8.9);Q(12.5,-9,16.2,-10.1);LN(16.2,-6.35);Q(2,-3.8,-14.7,-8.0);LN(-23,-10.2);Z()},grad(-22,-10,18,-8,[[0,'#695855'],[.18,'#a58c79'],[.42,'#766263'],[.8,'#987e75'],[1,'#655055']]),'#4e4046',.85);
 path(()=>{M(-20,-12.4);Q(-5,-7.6,14.2,-9.2)},null,'#c4a591',.82);for(let xx of [-18,-10,8,14])E(xx,-9+(xx<0?xx*.12:0),.46,.52,'#62504e');
 // Lantern yellow rim, heavy layered glass and wrap-around posts; two distinct tones under the lens.
 for(const [x,y] of [[-15.4,-25.8],[10.8,-21.95]]){E(x,y+.6,5.1,5.7,'#383535');E(x,y,4.7,5.3,'#a18a59','#d7b477',.6);E(x-.2,y-.15,3.73,4.12,'#ffe9a7');E(x-.4,y-.55,2.45,2.65,'#fffde9');L(x-3.5,y-2.7,x-2.1,y-4.0,'#f0d390',.6)}
 // Layered bow roof. Distinct charcoal lip, shallow barrel crown, lavender-black eaves and seam glints.
 path(()=>{M(-25,-63);Q(-24,-68,-18,-71);LN(60,-100);Q(69,-103,77,-99);Q(84,-98,88,-94);Q(90,-91,87,-88);LN(23,-61);Q(19,-58,9,-57);Q(-9,-55,-21,-60);Q(-24,-61,-25,-63);Z()},grad(-4,-94,8,-56,[[0,'#6e5262'],[.72,'#5c4156'],[.9,'#614556'],[1,'#463545']]),'#493647',.72);
 path(()=>{M(-24,-64);Q(-23,-69,-17,-71);LN(60,-99);Q(69,-102,76,-99);Q(84,-97,86,-93);Q(87,-91,83,-89);LN(20,-62);Q(13,-58,2,-59);Q(-14,-58,-23,-63);Z()},grad(4,-94,17,-58,[[0,'#614b60'],[.20,'#7b6275'],[.50,'#ac8395'],[.69,'#a07b8b'],[.86,'#8c687a'],[1,'#614b5c']]));
 // A mild barrel vault: long variable-width reflected bands wrap the curved roof without changing its silhouette.
 g.save();path(()=>{M(-24,-64);Q(-23,-69,-17,-71);LN(60,-99);Q(69,-102,76,-99);Q(84,-97,86,-93);Q(87,-91,83,-89);LN(20,-62);Q(13,-58,2,-59);Q(-14,-58,-23,-63);Z()},null);g.clip();
 for(let j=0;j<28;j++){const u=j/27,uu=(j+1)/27,front=z=>[-22+43*z,-70.4+9.3*z-1.25*Math.sin(z*3.14)],back=z=>[59+27*z,-100.4+9.9*z-.8*Math.sin(z*3.14)],a=front(u),b=back(u),d=front(uu),e=back(uu);
 const shine=Math.exp(-((u-.59)**2)/.052),edge=Math.min(1,Math.abs(u-.5)*1.8),br=(.1+.9*shine);P([...a,...b,...e,...d],'rgba('+Math.round(112+85*br)+','+Math.round(80+61*br)+','+Math.round(104+57*br)+','+(.32+edge*.18)+')')}
 g.restore();
 path(()=>{M(-21,-63);Q(-2,-55,18,-61);LN(83,-89)},null,'#af8995',.6);
 for(let j=0;j<8;j++){let x=6+j*8.1,y=-74-j*3.18;path(()=>{M(x-8,y);Q(x+1,y+2.9,x+9,y+3)},null,'rgba(77,57,74,.30)',.65)}
 for(let j=0;j<175;j++){const x=-9+rng()*83,y=-71-.425*x+(rng()-.5)*4.8;L(x,y,x+.25+rng()*.85,y-.13,rng()<.55?'rgba(237,197,188,.19)':'rgba(41,31,47,.22)',.4)}
 // Cast shadows bind the separate ventilators and the graphite current collector to the roof crown.
 P([-8,-72,-5,-76,3,-78,9,-76,7,-72,1,-70],'#594752');P([-8,-74,-5,-78,2,-80,8,-78,7,-74,1,-72],'#524657');P([-5,-77.5,2,-79.5,7,-78,0,-75.5],'#8b7183');L(-5,-77.5,1,-79.2,'#ab8d9b',.63);
 P([6,-78,10,-84,38,-95,45,-93,48,-89,17,-76],'#4f4050');P([6,-80,10,-85,37,-95.5,44,-94,45,-90,16,-77.5],'#524453');P([10,-84.5,35,-94,40,-94,42,-92.5,16,-82],'#786274');L(8,-81,12,-84,'#9b8290',.7);for(let j=0;j<10;j++){const x=14+j*2.6,y=-83-j*1.03;L(x,y,x+.8,y+2,'#3d3543',.7)}
 // Near and far edge of each rooftop box differ in value; satin weather streaks catch the upper edge.
 path(()=>{M(5,-78.9);Q(4.5,-83,10.7,-86.7);LN(34.7,-96);Q(37.8,-97.4,41.1,-96);LN(45,-94);LN(15,-81.5);Q(10,-83.8,5,-78.9);Z()},'#655264');L(11.4,-85.8,34.3,-94.9,'#92798b',.75);L(16.1,-81.1,44,-92.5,'#3c303e',.88);
 for(let j=0;j<5;j++){const x=19+j*4,y=-86-j*1.55;L(x,y,x+3,y+.5,'#4c3e50',.58)}
 // Collector remains a fine open set of rods; its diagonal does not read as a giant raised slab.
 for(const [x,y] of [[37,-93],[50,-97],[43,-92],[57,-97]]){E(x,y,1.3,.95,'#302c39');E(x,y-.6,.76,.65,'#a4959b')}
 L(38,-93,58,-102,'#332a39',1.0);L(56,-96,43,-105,'#352d40',.9);L(43,-105,57,-109,'#4f4254',1);L(44,-105,58,-101,'#453744',.75);L(56,-108.7,64,-110.2,'#534757',.8);L(62,-99,72,-102,'#6e596b',.8);
 return v;
}
function makeBoat(){
 const v=canvas(123,63),c=v.getContext('2d');c.scale(1.5,1.5);const p=(s,k)=>poly(c,s,k);
 p([2,9,7,6,15,4,24,3,36,6,58,13,72,20,80,22,74,29,66,32,51,31,30,24,14,17],'#37262e');p([3,9,10,6,22,4,36,7,60,15,75,22,72,25,62,27,43,23,23,16],'#b27b68');
 p([7,9,13,7,22,6,34,8,55,15,70,22,65,25,58,25,43,21,21,15],'#442c32');
 p([8,12,20,17,46,25,65,29,73,27,69,30,61,31,48,28,29,22,13,16],'#85504d');
 p([10,10,13,9,28,14,58,23,66,23,65,25,58,24,29,15],'#71443a');
 p([21,14,29,6,34,8,27,16],'#986454');p([46,22,54,14,59,16,51,24],'#a57161');line(c,62,25,72,23,'#d1a079',1);
 return v;
}
function spriteRandColor(r,x){const v=r();return x>425&&v<.67?(v<.25?6:5):v>.94?8:v>.84?7:v>.75?4:Math.floor(r()*4)}
function create(seed=1){
 assets();const r=random(seed),leaves=[],floating=[],depths=[],N=2650;
 for(let i=0;i<N;i++){const x=-20+r()*700,top=street(x)+4,bottom=Math.min(385,shore(x)-3);const y=mix(top,bottom,r());const d=.52+.66*clamp(y/H,0,1);
  const nearKerb=i%7===0, tree=i%14===0;const xx=tree?mix(25,540,r()):x,yy=tree?mix(25,120,r()):nearKerb?shore(xx)-r()*8:y;
  leaves.push({x:xx,y:yy,z:tree?15+r()*38:0,vx:0,vy:0,vz:0,spin:r()*TAU,size:(tree?6.9+r()*8.4:5.8+r()*8.7)*d,base:spriteRandColor(r,xx),shape:(r()*4)|0,k:r(),freq:1.4+r()*2.2,phi:r()*TAU,s:tree?1:0,
   d,release:tree?.1+r()*10.7:nearKerb?18: Math.pow(r(),1.3)*2.9+(640-x)/640*.67,pin:r(),slot:i%35,restx:xx,resty:yy});
 }
 for(let i=1;i<leaves.length;i+=9){const q=leaves[i],group=i%19,along=(group*47+28)+Math.sin(i*72.71)*15, x=Math.max(-6,Math.min(660,along)),edge=group%5===0?street(x)+5+q.k*12:track(x)+(group%2===0?1:-1)*(12+7*Math.sin(i*.95));q.x=q.restx=x;q.y=q.resty=edge;q.z=q.vz=q.vx=q.vy=0;q.s=0;q.release=30;q.base=spriteRandColor(r,x);q.size*=.84}
 for(let i=0;i<122;i++){const x=mix(215,680,r()),y=mix(Math.max(shore(x)+10,190),385,r()); floating.push({x,y,k:r(),phase:r()*TAU,shape:Math.floor(r()*4),color:spriteRandColor(r,x),size:1.6+r()*3.4})}
 for(let i=0;i<108;i++)depths.push({x:r()*685-20,y:r()*330-10,phase:r()*TAU,k:r(),size:1+r()*3,shape:Math.floor(r()*4),color:spriteRandColor(r,r()*640)});
 const n=256,grid=new Float32Array(n*n),prev=new Float32Array(n*n),next=new Float32Array(n*n);
 return {seed,leaves,floating,depths,grid,prev,next,ticks:0,t:0,lastKey:undefined,quality:1,rippleTick:0,phase:0,drawn:null,events:{impacts:0,tramWakes:0},pointerLast:null};
}

// 8 coherent traveling surface-wave terms; horizontal displacements provide the Gerstner crest shape.
// Four virtual keel samples feed heave/pitch/roll, independent of the image frame rate.
const waves=[[.33,.047,1.18,.9,.20],[.23,.085,-.73,.61,.38],[.17,.105,2.12,-.51,.47],[.29,.037,1.36,.12,.42],[.19,.063,1.75,-.76,.56],[.15,.120,-2.11,.86,.66],[.13,.147,-.92,-.31,.73],[.09,.171,2.46,.26,.82]];
function sea(x,y,t){
 let h=0,sx=0,sy=0;for(let i=0;i<8;i++){let [a,k,w,dx,ph]=waves[i],dy=Math.sqrt(1-dx*dx);let theta=k*(dx*x+dy*y)-w*t+ph*TAU;const co=Math.cos(theta);sx+=.55*a*dx*co;sy+=.55*a*dy*co;h+=a*Math.sin(theta+k*(sx*dx+sy*dy))}return h
}
function waveHeight(sim,x,y){const X=Math.floor((x-175)*.50),Y=Math.floor((y-115)*.91);return X>0&&X<255&&Y>0&&Y<255?sim.grid[(Y<<8)+X]:0}
function impulse(sim,x,y,p){const X=Math.round((x-175)*.50),Y=Math.round((y-115)*.91);if(X<2||X>253||Y<2||Y>253)return;const i=(Y<<8)+X;sim.grid[i]+=p;sim.grid[i-1]+=p*.27;sim.grid[i+1]+=p*.27;sim.grid[i-256]+=p*.27;sim.grid[i+256]+=p*.27}
function waveStep(s,t){
 const a=s.grid,b=s.prev,c=s.next;
 for(let j=1;j<255;j++){
  const i0=(j<<8)+1,end=i0+254;for(let i=i0;i<end;i++)c[i]=(2*a[i]-b[i]+.173*(a[i-1]+a[i+1]+a[i-256]+a[i+256]-4*a[i]))*.995;
 }
 s.prev=a;s.grid=c;s.next=b;s.rippleTick++;
 if(s.rippleTick%8===0){impulse(s,591+Math.cos(t*1.71)*1.5,222,Math.sin(t*1.8)*.42);impulse(s,622,233,.2*Math.sin(t*.85))}
}
function getTrainX(t){return 534-3.65*t-7.2*t*t}
function simStep(s,t,st,tx){
 const leaves=s.leaves,near=st.showTram!==false,scaleW=clamp(st.wind??.74,0,2),manual=st.pointer,px=manual?manual.x/1.5:1e5,py=manual?manual.y/1.5:1e5,force=Math.max(0,manual?.power||0);
 const sweep=.52+.48*Math.sin(t*.79+.55),gbase=(.4+.68*sweep)*(.4+scaleW*.73);
 const cos=Math.cos,sin=Math.sin,dt=step,dir=st.direction===-1?-1:1;
 const field=s.windCells||(s.windCells=new Float32Array(9*5));
 if((s.ticks%4)===0){
  for(let j=0;j<5;j++)for(let i=0;i<9;i++){
   const fx=st.windAt?st.windAt((i*82+41)*1.5,(j*85+42)*1.5,t):gbase;
   field[j*9+i]=clamp(Number.isFinite(fx)?fx:gbase,0,1);
  }
 }
 for(let i=0;i<leaves.length;i++){
  const q=leaves[i],u=q.k,windFront=(.1+.9*ease(q.release-.10,q.release+.34,t)),ph=q.phi;
  const distx=q.x-px,disty=(q.y-q.z)-py,dist2=distx*distx+disty*disty,manualF=force>0&&dist2<7200?(1-dist2/7200)*force:0;
  const txd=q.x-tx,tyd=q.y-track(tx),front=near&&txd<22&&txd>-48&&Math.abs(tyd)<29?Math.max(0,1-Math.abs(txd+9)/41)*Math.max(0,1-Math.abs(tyd)/29):0;
  const back=near&&txd>18&&txd<124&&Math.abs(q.y-track(q.x))<30?Math.max(0,1-Math.abs(txd-69)/55):0;
  const key=q.s,curb=shore(q.x),sample=field[Math.max(0,Math.min(4,(q.y/85)|0))*9+Math.max(0,Math.min(8,(q.x/82)|0))],pressure=scaleW*(.13+.42*gbase+.64*sample);
  if(key===0){
   if((t>=q.release&&pressure>.11)||manualF>.06||front>.12){
    if(u<.83||front>.10||manualF>.06){q.s=1;q.vz=10+u*30+front*30+manualF*30;q.vx=4+u*16;q.vy=3+u*11;}
    else {q.s=2;q.vx=5+u*13;q.vy=4+u*8}
   }
  }else if(key===1||key===2){
   const depth=.75+q.d*.5,eddy=sin(t*1.86+q.x*.019+ph*.48),lift= pressure*windFront*(.76+.20*eddy)*depth;
   let destX=dir*(1.2+lift*(22+u*44))+sin(t*2.52+ph)*5, destY=dir*(1+lift*(10+u*26))+(cos(t*1.7+ph)*3);
   if(front>.02){if(q.lastTram===undefined){q.lastTram=t;s.events.tramWakes++}destX-=front*85;destY+=front*(q.y>track(q.x)?87:-63)}
   if(back>.008){const ed=clamp((q.y-track(q.x))/13,-1,1);destX+=back*(13+ed*41);destY-=back*ed*(26+Math.abs(txd)*.22);if(ed*eddy>.33)q.vz+=back*dt*22}
   if(manualF){const length=Math.sqrt(dist2)+.6;destX+=manualF*(distx/length*.9+.42)*140;destY+=manualF*(disty/length*.6+.3)*69;q.vz+=manualF*dt*48}
   const friction=key===2?1.9:2.8;
   q.vx+=(destX-q.vx)*dt*friction;q.vy+=(destY-q.vy)*dt*friction;
   if(key===1){
    q.vz+=(-31+lift*(13+11*sin(ph+t*q.freq))+front*37)*dt;q.vz*=.9995;q.z+=q.vz*dt;
    if(q.z<.5&&q.vz<0){q.z=0;q.s=2;q.vz=0;}
   }else if((front>.22||manualF>.21||(q.pin<.07&&eddy>.94))&&q.z===0){q.s=1;q.vz=7+u*14+front*16}
   q.x+=q.vx*dt;q.y+=q.vy*dt;q.spin+=(key===1?1.5+u*5.3:.7+u)*dt;
   // Lateral street curb: dissipate speed and retain the leaf at the nearest brick catchment.
   if(q.y>shore(q.x)-.8&&q.z<9&&q.pin>.21&&q.resty<curb+8){
    const knot=clamp(Math.round((q.x-226)/12.4),0,34),center=226+knot*12.4;
    const capture=Math.abs(q.x-center)<4.1||q.s===2;
    if(capture){q.slot=knot;q.x=mix(q.x,center+(q.pin-.5)*6.9,.15+.28*u);q.y=shore(q.x)-.45-(3.5+5.1*Math.sin(knot*1.93)**2)*(1-u);q.z=0;q.s=3;q.vx=q.vy=q.vz=0}
   }
   if(q.y>shore(q.x)+8&&q.z<2.5){q.s=4;q.z=0;impulse(s,q.x,q.y,.8+q.size*.08);s.events.impacts++}
   if(q.x>695||q.x< -45||q.y>400||q.y< -45){q.s=6}
  }else if(key===3&&manualF>.43){q.s=1;q.vz=27;q.y-=3;q.z=3;q.vx=9}
  else if(key===4){
   q.x+=dt*(2.6+u*2+cos(t+ph));q.y+=dt*(.9+sin(t*.7+ph)*.7);q.spin+=dt*.24;
   if(q.x>684||q.y>395)q.s=6;
  }
 }
 s.ticks++;if(s.ticks%4===0)waveStep(s,t);
}
function ensure(st){
 let s=st.sim;if(!s)return null;
 const key=st.time,wind=st.wind??.7;
 if(s.lastKey===key)return s;s.lastKey=key;
 const goal=Math.max(0,Math.round(key*120));
 if(goal<s.ticks){
  const newer=create(st.seed??s.seed),cached=Object.assign({},s._cache);Object.assign(s,newer);s._cache=cached;s.lastKey=key;
 }
 const oldCount=s.ticks; const tx=(st.tramX??getTrainX(key)*1.5)/1.5;
 // During regular playback use the actual train pose; on seek use the same normalized
 // start and end plus the original film acceleration rather than instant teleporting the leaves.
 while(s.ticks<goal){const t=(s.ticks+1)*step;const tt=typeof st.tramAt==="function"?st.tramAt(t)/1.5:(goal-oldCount<6?tx:getTrainX(t)+(tx-getTrainX(key))*Math.min(1,t/(key||1)));simStep(s,t,st,tt)}
 s.t=key;s.quality=clamp(st.quality??1,.45,1);s.wind=wind;s.gust=st.gust??.6;
 return s;
}
function getBoat(s,t){
 const x=895/1.5,y=335/1.5;
 const samples=[[-26,-10],[27,7],[-20,-4],[20,12]].map(([dx,dy])=>sea(x+dx,y+dy,t)+waveHeight(s,x+dx,y+dy)*.42);
 const heave=(samples[0]+samples[1]+samples[2]+samples[3])/4,pitch=(samples[1]+samples[3]-samples[0]-samples[2])*.008,roll=(samples[2]+samples[3]-samples[0]-samples[1])*.012;
 s.boatSamples=samples; return {x:x+.83*Math.sin(t*.81),y:y-heave*.72,pitch,roll}
}
function water(s,c,st){
 const t=st.time,b=getBoat(s,t);c.save();c.beginPath();c.moveTo(0,shore(0)+7);c.lineTo(W,shore(W)+7);c.lineTo(W,H);c.lineTo(0,H);c.closePath();c.clip();
 // Broken wind streaks with cell edges from the two nearest moving ripple sites.
 const field=s.grid,quality=s.quality;let count=quality<.8?127:220;
 c.lineWidth=.9;
 for(let i=0;i<count;i++){
  const h=mod(i*83.37+Math.sin(i*5.321)*23.53,1),x=188+mod(i*63.129+Math.sin(i*.871)*45+t*(.7+h),475),y=184+mod(i*41.937+i*i*.19,181);
  if(y<shore(x)+7)continue;
  const cX=x*.062+t*.13,cY=y*.14-t*.12,ix=Math.floor(cX),iy=Math.floor(cY);let d1=99,d2=99;
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const nx=ix+k,ny=iy+j,n=nx*617+ny*439;const dx=nx+.5+.35*Math.sin(n*1.279+t*.29)-cX,dy=ny+.5+.35*Math.sin(n*.893-t*.31)-cY,dd=dx*dx+dy*dy;if(dd<d1){d2=d1;d1=dd}else if(dd<d2)d2=dd}
  const ridge=clamp(1-(d2-d1)*4,0,1),sw=.5+.5*Math.sin(x*.084+y*.105+t*1.6),edge=.3+.7*ridge*sw;
  if(edge<.47)continue;
  const w=2+edge*(1.5+5*h);c.fillStyle='rgba(137,179,197,'+(.08+edge*.16)+')';c.fillRect(Math.floor(x),Math.floor(y),w, .65+edge*.55);
 }
 // The live height grid contributes explicit rippling around impacts; shade by gradient rather than a painted circle.
 c.lineWidth=1;for(let yy=183;yy<360;yy+=quality<.8?4:3){const x0=Math.max(220,Math.ceil((737/1.5+7-yy)/.54));for(let xx=x0;xx<641;xx+=5){const ix=Math.floor((xx-175)*.5),iy=Math.floor((yy-115)*.91),k=(iy<<8)+ix;if(ix<1||ix>254||iy<1||iy>254)continue;const slope=(field[k+1]-field[k-1])*.9+(field[k+256]-field[k-256])*.65;if(Math.abs(slope)<.048)continue;c.globalAlpha=Math.min(.47,Math.abs(slope)*.42);c.fillStyle=slope>0?'#b0d9df':'#15334e';c.fillRect(xx,yy,3.2,1);}}
 c.globalAlpha=1;
 // Lamplight paths: eight-direction crest normals vary the broken gold columns over the water.
 // Four along-quay lamps are behind the bank; keep their phase and widths distinct.
 const dusk=st.dusk??1;
 if(dusk>.1&&(!st.layers||st.layers[6])){
  for(let k=0;k<4;k++){
   const l=(st.customLight?.[k]?.[0]??[435,586,735,873][k])/1.5,start=shore(l)+8;
   for(let j=0;j<52;j++){
    const dy=j*1.75,yy=start+dy;if(yy>361)break;
    const ph=k*3.4+j*.79,crest=.5+.5*Math.sin(j*1.24+t*(1.6+k*.09)+.9*Math.sin(j*.52-t*1.3));
    if(crest<.34)continue;
    const widen=1.9+dy*.10,dx=Math.sin(ph+Math.sin(t*1.3+j*.52))*widen*.53+Math.cos(j*.45+t*1.43)*widen*.30;
    const lum=dusk*(1-j/84)*crest,ww=(1.05+2.8*crest+dy*.045)*(.44+.56*Math.abs(Math.sin(j*.81+t*.46)));
    c.fillStyle='rgba(234,153,66,'+lum*.65+')';c.fillRect((l+dx-ww)|0,yy|0,ww*2.65,1.15);
    if(crest>.57){c.fillStyle='rgba(255,225,134,'+lum*.83+')';c.fillRect((l+dx-ww*.55)|0,yy|0,Math.max(1,ww*1.38),.96)}
   }
  }
 }
 // Initially floating and newly waterborne leaves retain original seeded hues.
 if(!st.layers||st.layers[5])for(let i=0;i<s.floating.length;i++){let f=s.floating[i],x=f.x+2.9*Math.sin(f.phase+t*.35)+t*(.55+f.k*.42),y=f.y+.7*Math.cos(f.phase+t*.8),angle=f.phase+t*.17;leaf(c,x,y,f.size,angle,f.color,f.shape,.57)}
 if(!st.layers||st.layers[5])for(let q of s.leaves)if(q.s===4)leaf(c,q.x,q.y,q.size*.87,q.spin,q.base,q.shape,.5);
 if(st.customBoat){c.restore();return}
 // Hull footprint / translucent reflected clinker seams broken by water; no stock boat artwork.
 c.save();c.translate(b.x,b.y+4);c.rotate(b.pitch);c.scale(1,1+b.roll);c.globalAlpha=.54;c.fillStyle='#101627';c.beginPath();c.ellipse(0,3,33,6,.29,0,TAU);c.fill();c.globalAlpha=.15;c.translate(0,8);c.scale(1,-.45);c.drawImage(boat,-33,-13,71,36);c.restore();
 c.save();c.translate(b.x,b.y);c.rotate(b.pitch);c.scale(1,1+b.roll);c.drawImage(boat,-34,-15,72,37);c.restore();
 // Mooring line has slight slack and follows hull heave. Fixed point is the near bollard, not the boat.
 c.strokeStyle='rgba(68,45,52,.92)';c.lineWidth=1;c.beginPath();c.moveTo(548,193);c.quadraticCurveTo(554,211,b.x-30,b.y-6);c.stroke();c.restore();
}
// Two-scale granular street litter: a seed-built mass layer, separate from the 2,650 simulated visible leaves.
// A low-res pressure-retention field advects the base mass; single cells respond independently to the wind front.
const carpetW=80,carpetH=45,carpetBanks=new Map();
function maskWave(x,y){return .46*Math.sin(.027*x+.014*y)+.29*Math.sin(.051*y-.038*x)+.16*Math.cos(.081*x+.043*y)+.09*Math.sin(.16*x-.09*y)}
function buildCarpet(s){
 const key=s.seed>>>0;let tex=carpetBanks.get(key);
 if(!tex){
  tex=canvas(W,H);const ct=tex.getContext('2d'),data=ct.createImageData(W,H),px=data.data,r=random(key^39721),surface=new Float32Array(W*H);
  const palette=[[78,49,32],[113,68,27],[139,83,24],[161,96,23],[175,111,27],[199,132,38],[213,153,47],[234,181,60],[244,204,79],[250,225,107]];
  // Broad pools of sparse, wet stone are visible even before the gust. Color varies at canopy, patch and leaf scales.
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=y*W+x,yy=street(x),sh=shore(x),dy=y-track(x);if(y<yy||y>sh-1)continue;
   const d=maskWave(x,y),red=Math.max(0,Math.min(.78,(x-445)*.012+d*.36)),fine=r(),grain=r();
   const mid=.47+.18*d+.14*Math.sin(yy*.025+x*.067)+.17*(grain-.5)+.12*Math.sin(x*.012+y*.047);
   const patch=.13+.15*d+.08*Math.sin(x*.105-y*.083)+.07*Math.cos(y*.15+x*.045);
   let coverage=.85+.24*d+.09*Math.sin(y*.052-x*.011),rail=Math.min(Math.abs(dy-10),Math.abs(dy+10));
   if(rail<1.9)coverage*=.51+.24*d;const edge=y>sh-9?1.18:1,alpha=Math.min(.98,Math.max(.02,(coverage-.25)*edge));
   const col=palette[Math.max(0,Math.min(9,Math.floor((mid+(fine-.5)*.43)*10)))],z=i*4,k=(fine-.5)*17;
   surface[i]=mid;px[z]=col[0]+red*12+k;px[z+1]=col[1]*(1-red*.59)+k*.65;px[z+2]=col[2]*(1-red*.28)+k*.31;
   px[z+3]=Math.round(255*(grain<.12+Math.max(0,-patch)?alpha*.25:alpha));
  }
  ct.putImageData(data,0,0);
  // Fully overlapping autumn stars, wedge leaves, stems and crinkled edges. These are synthetic sprites from this module's atlas.
  for(let i=0;i<51500;i++){
   const x=r()*W,y=r()*H;if(y<street(x)+1||y>shore(x)-1)continue;const row=(y|0)*W+(x|0),m=surface[row],d=maskWave(x,y);
   if(!m||r()<.15-.12*d)continue;
   const rail=Math.min(Math.abs(y-track(x)-10),Math.abs(y-track(x)+10));if(rail<2.4&&r()<.55)continue;
   let shade=spriteRandColor(r,x),sz=(1.55+r()*4.6)*(.65+y*.0016);
   if(m<.40&&r()<.63)shade=[2,4,6,8][r()*4|0];else if(m>.56&&r()<.55)shade=r()<.6?1:3;
   const rot=r()*TAU,flip=.32+r()*.57;leaf(ct,x,y,sz,rot,shade,r()*4|0,flip);
  }
  // Grade the leaf bed itself (not the scene) to dark russet underlayers. Café forecourt and massive roots
  // shunt litter around their contours, leaving irregular damp apertures; thin rail crowns also stay legible.
  const rgba=ct.getImageData(0,0,W,H),z=rgba.data,late=canvas(W,H),lc=late.getContext('2d'),li=lc.createImageData(W,H),lp=li.data,roll=random(key^88421);
  const tab=(power,weight)=>Array.from({length:256},(_,v)=>Math.min(255,Math.round(255*weight*Math.pow(v/255,power))));
  const rtab=tab(1.19,.86),gtab=tab(1.20,.76),btab=tab(1.08,.91);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let i=(y*W+x)*4;if(z[i+3]===0)continue;
   const sx=x+5*Math.sin(y*.18),nn=maskWave(x,y),d=y-street(x),off=10+6*Math.sin(x*.031)+9*Math.sin(x*.073+y*.012),wig=3.5*Math.sin(x*.14+y*.064);
   const e=1-ease(190,253,x),opening=e*(1-ease(3,19,Math.abs(d-off+wig)))*(.58+.37*Math.sin(x*.043+1)**2);
   const rt=Math.abs(Math.abs(y-track(x))-10),rail=(1-ease(.3,1.8,rt))*(.22+.6*(.5+.5*Math.sin(x*.025+y*.031)));
   const baseA=z[i+3],dither=(roll()-.5)*.45,redSwatch=Math.max(0,.15+.68*Math.sin(sx*.033-y*.088)*Math.sin(y*.028+x*.027)+.29*nn);
   z[i]=rtab[z[i]];z[i+1]=gtab[z[i+1]]*(1-.14*redSwatch);z[i+2]=btab[z[i+2]];
   z[i+3]=Math.round(baseA*Math.max(.03,1-opening-rail));
   // The residue is broken into overlapping chips, not smoke-like alpha blobs: sparse between grains, sharp at their edges.
   lp[i]=Math.min(255,z[i]*1.11);lp[i+1]=Math.min(255,z[i+1]*1.18);lp[i+2]=z[i+2]*1.04;
   const fleck=Math.sin(x*.69-y*.41)*.22+Math.sin(x*.37+y*.81)*.22+Math.cos(x*.086+y*.47)*.20+Math.sin(x*.21+y*.055)*.13+dither;
   lp[i+3]=fleck<-.11?0:z[i+3]*Math.min(1,1.25+fleck);
  }
  ct.putImageData(rgba,0,0);lc.putImageData(li,0,0);tex._residue=late;
  carpetBanks.set(key,tex);if(carpetBanks.size>3)carpetBanks.delete(carpetBanks.keys().next().value);
 }
 const out=canvas(W,H),mask=canvas(carpetW,carpetH),mc=mask.getContext('2d'),mi=mc.createImageData(carpetW,carpetH),cells=[];
 for(let j=0;j<carpetH;j++)for(let i=0;i<carpetW;i++){
  const x=i*8+4,y=j*8+4,d=maskWave(x,y),curb=shore(x)-y;
  const initial=.93+.07*d,rt=y-track(x),root=y-street(x),localPatch=.41*d+.31*Math.sin(x*.114-y*.069)+.21*Math.cos(x*.053+y*.121)+.17*Math.sin(x*.16+y*.012);
  const pockets=ease(.19,.65,localPatch+.14*Math.cos(x*.037-y*.082)),protectedCatch=(.36+.64*pockets)*Math.max(0,1-Math.abs(Math.abs(rt)-13)/7.8);
  const rootBank=root>0&&root<27?(.37+.63*pockets)*(1-root/29):0;
  const ret=clamp(.03+.04*d+.71*pockets+.42*protectedCatch+.60*rootBank+(curb>=0&&curb<12?.40:0),.01,.91);
  cells.push({x,y,initial,ret,d,front:.17+.82*x/640+.22*d+.13*Math.sin(y*.051+x*.032)});
  const k=(j*carpetW+i)*4;mi.data[k]=mi.data[k+1]=mi.data[k+2]=255;
 }
 s.mass={tex,out,mask,mc,mi,cells,maxt:undefined};return s.mass;
}
function carpet(s,c,st){
 const a=s.mass||buildCarpet(s),t=st.time,w=clamp(st.wind??.78,0,1),ptr=st.pointer,dir=st.direction===-1?-1:1;
 if(a.maxt!==t||a.wind!==w||a.dir!==dir||ptr){
 const strength=Math.max(.17,w),threshold=.76/strength,a0=a.mi.data;let avg=0;
 for(let i=0;i<a.cells.length;i++){const l=a.cells[i];
  let arrival=(dir<0?(1.20-l.front):l.front)*threshold;
  const p=s.windCells?s.windCells[Math.max(0,Math.min(4,(l.y/85)|0))*9+Math.max(0,Math.min(8,(l.x/82)|0))]:.5;
  const mag=1.1+1.00*w+.32*p,local=(ptr?Math.max(0,1-Math.hypot(l.x-ptr.x/1.5,l.y-ptr.y/1.5)/60)*(ptr.power||0):0);
  // At 0 wind with no local force the carpet remains; with strong default wind the sweep reaches the far verge around 2s.
  const erosion=ease(arrival-.11,arrival+(1.48+.39*l.d)/mag,t)*(w<.025?0:Math.min(1,w*1.42));
  const kept=clamp(l.ret+(l.initial-l.ret)*(1-erosion)*(1-.9*local),0,1);a0[i*4+3]=255*kept;avg+=kept;
 }
 s.massRetention=avg/a.cells.length;a.mc.putImageData(a.mi,0,0);const oc=a.out.getContext('2d');oc.clearRect(0,0,W,H);oc.globalCompositeOperation='source-over';const uncovered=ease(.62,1.75,t)*Math.min(1,w*1.44);oc.drawImage(a.tex,0,0);if(uncovered>.001){oc.globalCompositeOperation='destination-out';oc.globalAlpha=uncovered;oc.fillRect(0,0,W,H);oc.globalCompositeOperation='source-over';oc.drawImage(a.tex._residue,0,0);oc.globalAlpha=1}
 oc.globalCompositeOperation='destination-in';oc.imageSmoothingEnabled=true;oc.drawImage(a.mask,0,0,W,H);oc.globalCompositeOperation='source-over';a.maxt=t;a.wind=w;a.dir=dir;
 }
 c.drawImage(a.out,0,0);
}
function ground(s,c,st){
 const tx=(st.tramX??999)/1.5,tramy=track(tx),quality=s.quality;
 c.save();c.beginPath();c.moveTo(-20,street(-20)-16);c.lineTo(660,street(660)-16);c.lineTo(660,shore(660)+2);c.lineTo(-20,shore(-20)+2);c.closePath();c.clip();
 carpet(s,c,st);
 for(let i=0,n=s.leaves.length;i<n;i++){const q=s.leaves[i];if(q.s===6||q.s===4||q.z>1)continue;if(quality<.71&&i%8===0)continue;
  if(st.showTram!==false&&Math.abs(q.x-tx)<22&&Math.abs(q.y-tramy)<9)continue;
  const flip=.64+.20*Math.sin(q.spin+q.phi),shade=q.base;leaf(c,q.x,q.y,q.size,q.spin,shade,q.shape,flip);
 }
 c.restore();
}
function air(s,c,st,near){
 const t=st.time;
 for(let i=0;i<s.leaves.length;i++){
   const q=s.leaves[i];if(q.s!==1||q.z<=.9)continue;
   // Keep the existing train depth test: a leaf on the far side must never paint over a window.
   const front=q.y>track(q.x)+3;if(front!==near)continue;
   const slow=Math.sin(q.phi+t*q.freq*.56),rot=q.spin+.45*slow;
   const flip=Math.cos(q.phi+t*(q.freq+1.38)+.23*Math.sin(t*2+q.k*5));
   // Several depths and sizes, not a uniformly inflated field; only an occasional near leaf opens fully.
   const u=q.pin,hero=front&&u>.946,scale=hero?.94+(u-.946)*4.4:.38+.40*u*u+(front?.075:0);
   const at=clamp(q.z*.46,0,1),gain=1+at*(scale-1);
   const size=q.size*(.80+q.d*.16)*(1+q.z*.0023)*gain;
   const shade=(q.base<4&&u<.17)?8:q.base;
   leaf(c,q.x,q.y-q.z,size,rot,shade,q.shape,flip,true);
 }
 // Seven persistent close subjects follow gust paths starting under the tree branch, rather than
 // a uniform screen-space overlay. Projected angle and fold evolve continuously over the shot.
 // The first leaf crosses readable bark at 2–6 s, the third passes behind the streetcar.
 const closePaths=[[96,66,11.4,12.1,.27,0,3,.4],[270,59,10.8,9.0,1.64,2,1,2.2],
 [205,106,12.1,10.6,2.47,1,5,1.3],[23,142,16.5,8.5,3.85,0,4,3.8],
 [111,98,11.5,8.8,3.18,0,1,.7],[29,97,11.4,6.5,4.7,2,0,.8],[122,79,13.2,11.5,1.9,1,7,1.15]];
 for(let j=0;j<closePaths.length;j++){
    const [bx,by,dx,dy,ph,sh,tint,start]=closePaths[j],age=t-start;if(age<0||age>8)continue;
    const rise=ease(0,.9,age)*(1-ease(6.0,8,age));if(rise<.01)continue;
    const breeze=clamp(st.wind??.78,0,1),travel=(.53+.53*breeze)*age,tx=bx+dx*travel+4.4*Math.sin(age*.88+ph),ty=by+dy*age+3.0*Math.cos(age*1.3+ph);
    const inFront=j!==2&&j!==1;if(inFront!==near)continue;
    const angle=ph+.36*age+.51*Math.sin(age*1.12+ph),fl=Math.cos(.98*age+ph+.33*Math.sin(age*1.34));
    const px=(j===0?18.1:j===4?19.6:j===5?16.3:j===6?14.6:j===2?15.3:12.5)*(.78+.22*rise);
    c.save();c.globalAlpha*=rise;leaf(c,tx,ty,px,angle,tint,sh,fl,true);c.restore();
 }
 for(let i=0;i<s.depths.length;i++){
   const a=s.depths[i];if((i%6===0)!==near)continue;
   const speed=near?29:12,move=t*(.65+s.wind*.56)*speed*(.6+a.k*.9);
   const x=mod(a.x+move*(st.direction===-1?-1:1)+Math.sin(a.phase+t*1.3)*4,685)-20,y=mod(a.y+t*(4+a.k*4)+Math.sin(a.phase+t*2.5)*3.8,378)-10;
   const hero=near&&a.k>.79,scale=hero?2.85:near?1.25+.59*a.k:.62+.31*a.k,phase=a.phase+t*(near?2.28:1.92);
   leaf(c,x,y,a.size*scale,a.phase+t*(hero?2.28:1.4),a.color,a.shape,Math.cos(phase+.23*Math.sin(phase*.55)),true);
 }
}
function train(s,c,st){
 if(st.showTram===false)return;
 const x=(st.tramX??getTrainX(st.time)*1.5)/1.5,y=track(x),t=st.time,near=clamp(st.tramNear??(1-x/640),0,1),k=.75+.33*near;
 if(x< -145||x>680)return;
 const px=x,py=y+Math.sin(t*15.4)*.09,poseY=5.55*(near-.58);
 c.save();c.translate(px,py);c.scale(k,k);
 // Rail-level cast/contact shadow. Broken edges expose the wheels between the body and the rail.
 poly(c,[-27,-5,-22,1,-6,5,9,4,88,-31,91,-35,80,-38,9,-8],'rgba(21,19,31,.35)');
 poly(c,[-23,-5,-10,1,6,1,84,-34,83,-37,23,-14],'rgba(27,23,32,.57)');
 // Light caught in two *separate* columns of fragmented wet paving beneath the corresponding lamp.
 const dims=st.dusk??1;for(let j=0;j<43;j++){const u=j/42,dy=3+45*u,wet=.48+.52*Math.sin(j*1.89+t*2.35)**2;
 for(let h=0;h<2;h++){const phase=j*2.61+h*3+t*1.55,ax=h?10.8:-15.4,xx=ax-dy*.205+Math.sin(phase)*(1.1+u*2.8),yy=dy+poseY*.45+(h?2.8:-1.2),a=(1-u*.83)*wet*(.39+.61*dims),w=(.95+4.45*Math.sin(phase*.83)**2)*(1+u*.8);
 if(Math.sin(phase-.5)>-.73){c.fillStyle='rgba(218,137,79,'+a*.47+')';c.fillRect(xx-w*1.22,yy,w*2.75,1.8);c.fillStyle='rgba(255,220,139,'+a*.84+')';c.fillRect(xx-w*.86,yy-.18,w*1.72,1+u*.35);if(wet>.75){c.fillStyle='rgba(255,247,207,'+a*.91+')';c.fillRect(xx-w*.36,yy-.35,.8+w*.58,.78)}}}}
 c.translate(0,poseY);
 c.drawImage(tram,-31,-111,134,121);
 if(!s.glow){s.glow=canvas(80,80);const gc=s.glow.getContext('2d'),gr=gc.createRadialGradient(40,40,0,40,40,39.7);gr.addColorStop(0,'rgba(255,255,249,1)');gr.addColorStop(.095,'rgba(255,255,236,.97)');gr.addColorStop(.17,'rgba(255,249,205,.92)');gr.addColorStop(.27,'rgba(255,221,140,.72)');gr.addColorStop(.42,'rgba(255,182,90,.34)');gr.addColorStop(.65,'rgba(247,155,88,.12)');gr.addColorStop(1,'rgba(250,160,80,0)');gc.fillStyle=gr;gc.fillRect(0,0,80,80)}
 for(const [ax,ay] of [[-15.4,-25.8],[10.8,-21.95]]){c.drawImage(s.glow,ax-18,ay-18,36,36);c.fillStyle='#fffef2';c.beginPath();c.ellipse(ax-.25,ay-.35,2.25,2.75,0,0,TAU);c.fill()}

 c.restore();
}
function inspect(s){
 const n=new Uint32Array(7),slots=new Set();for(const q of s.leaves){n[q.s]++;if(q.s===3)slots.add(q.slot)}
 return {litterMassRetention:s.massRetention??null,particles:s.leaves.length,activeLeafCount:s.leaves.length-n[6],canopyMotes:s.depths.length,stepHz:120,elapsedSteps:s.ticks,curbCatchments:35,occupiedCatchments:slots.size,tramInfluenced:s.events.tramWakes,windVersion:'sampled traveling pressure (9×5), 120Hz lag',rippleField:[256,256],waveTerms:8,fourKeelSamples:s.boatSamples||[],lastWaterHits:s.events.impacts,settled:n[3],floating:n[4],airborne:n[1],sliding:n[2]};
}
function render(ctx,st,layer){
 if(!st||!ctx)return;const s=ensure(st);if(!s)return;
 ctx.save();ctx.scale(1.5,1.5);ctx.imageSmoothingEnabled=false;
 if(layer==='water')water(s,ctx,st);else if(layer==='ground')ground(s,ctx,st);else if(layer==='tram')train(s,ctx,st);else if(layer==='farAir'||layer==='air')air(s,ctx,st,layer==='air');ctx.restore();
}
window.LeafMotion={create,render,inspect,shipPose:(s,t)=>{if(!s)return {x:0,y:0,pitch:0,roll:0};const q=getBoat(s,t);return {x:(q.x-895/1.5)*1.5,y:(q.y-335/1.5)*1.5,pitch:q.pitch,roll:q.roll}}};
})();
