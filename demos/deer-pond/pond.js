import { between, clamp, ease, glow, mix, oval, surface } from './scene.js';

const {sin,cos,PI}=Math;
const tau=PI*2;
const wrap=a=>Math.atan2(sin(a),cos(a));
const turn=(a,b,k)=>a+wrap(b-a)*k;
export const sprout=wide=>wide?[200,666]:[255,620];
export const sunlight=wide=>wide?[785,575]:[746,477];
export const contact=[487,868];
const landing=[331,870], center=[414,889], destination=[426,810];
export const approach=1.3;
const travel=t=>ease((t-approach)/2.8);
const leafAngle=clock=>-.17+.14*sin(clock*2);

export function boat(act,t,wide,leafStart){
  const edge=sprout(wide);
  if(act<4)return edge;
  if(act===4){
    const u=clamp(t/3.4), f=t-3.4;
    if(u<1)return [mix(edge[0],landing[0],u)+57*sin(u*tau),mix(edge[1],landing[1],u)-46*sin(PI*u)];
    const [x,y]=between(landing,center,ease(f/3.5));
    return [x+5*sin(f*1.7),y+3*sin(f*2.1)];
  }
  if(act===5)return between(leafStart||destination,destination,travel(t));
  return between(destination,[316,778],ease(t/3.1));
}

// Use two points on the painted quadratic lower edge, after the same tilt
// and foreshortening as the leaf. Turn each koi around its mouth.
function push(i,leaf,clock,progress){
  const a=leafAngle(clock);
  const [u,v]=i?[34.37,12.07]:[-39.86,12.31];
  const mx=leaf[0]+u*cos(a)-v*.77*sin(a);
  const my=leaf[1]+u*sin(a)+v*.77*cos(a);
  const heading=(i?mix(-2.63,-1.84,progress):mix(-.48,-.62,progress))+.09*sin(clock*3+i*PI);
  const nose=51*(i?.92:1);
  return [mx-nose*cos(heading),my-nose*sin(heading),heading,1];
}

// [center x, center y, heading in radians, visibility]. The nose of a koi
// lies 52 pond units ahead of its center. Targets always use the live center.
function fishPath(i,act,t,swim,leaf,clock){
  const phase=swim*1.04+i*PI;
  const rx=i?160:190, ry=i?52:70;
  const orbit=[558+rx*cos(phase),858+ry*sin(phase)];
  const facing=Math.atan2(ry*cos(phase),-rx*sin(phase));
  if(act===2){
    const u=ease((t-i*.85)/3.3);
    const start=i?[285,810]:[310,925];
    return [...between(start,orbit,u),turn(i?.29:-.26,facing,u),ease((t-i*.85)/1.3)];
  }
  if(act===3)return [...orbit,facing,1];
  if(act===4){
    // Leave an open patch of water around the waiting boat.
    const sway=sin(clock*1.5+i);
    return i?[738+13*sway,839+12*cos(clock),PI-.32+.12*sway,1]
            :[216+13*sway,819+12*sin(clock),.32+.12*sway,1];
  }
  if(act===5)return push(i,leaf,clock,travel(t));
  if(!i){
    const u=ease(t/2.35), v=ease((t-5.1)/3.8);
    const f=Math.max(0,t-8.9)*.72;
    const angle=-.28;
    return [mix(mix(355,contact[0]-52*cos(angle),u),475-44*sin(f),v),
      mix(mix(898,contact[1]-52*sin(angle),u),912+21*cos(f),v),
      turn(-.6,angle,u)+v*(PI+.36*sin(f)),1];
  }
  const f=t*.82;
  return [312+51*cos(f),851+26*sin(f),Math.atan2(26*cos(f),-51*sin(f)),1];
}

export function fish(i,state,leaf){
  const {act,t,swim,clock,scatter,from}=state;
  let [x,y,a,alpha]=fishPath(i,act,t,swim,leaf,clock);
  if(act>=4 && from){
    const duration=act===4?3.4:act===5?approach:i?2.35:1.55;
    const k=ease(t/duration);
    const p=from[i];
    [x,y]=between(p,[x,y],k);
    if(act===5)y+=(i?47:27)*sin(k*PI);
    if(act===6 && i)y+=68*sin(k*PI);
    a=turn(p[2],a,k);
  }
  const escape=scatter[i];
  const s=escape?clock-escape.start:2;
  const dart=s<2?sin(Math.sqrt(s/2)*PI)**2:0;
  if(dart){
    x=Math.max(228,Math.min(770,x+dart*escape.dx));
    y=Math.max(761,Math.min(936,y+dart*escape.dy));
  }
  return [x,y,a,alpha,dart];
}

function fill(c,d,color,edge,width=1){
  const p=new Path2D(d);
  c.fillStyle=color;c.fill(p);
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p);}
}
export function koi(c,[x,y,a,alpha,dart],i,clock){
  if(alpha<=0)return;
  c.save();
  c.globalAlpha=alpha*.93;
  c.translate(x,y);c.rotate(a);
  const z=i?.92:1;
  c.scale(z,z);
  const beat=clock*5.8+i*2+dart*7;
  const tail=sin(beat)*(16+dart*12);
  const fin=i?'#ffbe55':'#ffe3bf';
  const dark=i?'#ba5119':'#9e2620';
  const bright=i?'#ffad26':'#fc4124';
  glow(c,-4,10,90,'#082c29',.57,.42);
  c.save();
  c.translate(-41,tail*.6); c.rotate(-.46*sin(beat-.4));
  fill(c,'M4 -5 Q-17 -18 -36 -21 Q-33 -8 -20 0 Q-31 6 -40 20 Q-12 18 5 4Z',
    fin+'bc','#fff0c581',1.6);
  for(let j=-2;j<=2;j++){
    c.beginPath();c.moveTo(0,0);c.lineTo(-30,8*j);
    c.strokeStyle='#fff5cb85';c.lineWidth=1.3;c.stroke();
  }
  c.restore();
  for(const side of [-1,1]){
    c.save();c.scale(1,side);c.translate(18,12);c.rotate(.17*cos(beat));
    fill(c,'M8 0 Q-3 23 -21 23 Q-19 7 -9 -2Z',fin+'d6','#fff9ddaa',1.4);
    c.restore();
  }
  const skin=c.createLinearGradient(0,-22,0,22);
  skin.addColorStop(0,'#ffe8ae');skin.addColorStop(.27,bright);
  skin.addColorStop(.65,i?'#ff8c13':'#ea2918');skin.addColorStop(1,dark);
  const b=tail*.65;
  const body=new Path2D('M52 0 C50 -23 19 -25 -4 -18 Q-26 '+(-11+b)+' -46 '+(b-5)+
     ' L-46 '+(b+5)+' Q-26 '+(12+b)+' -4 18 C19 25 50 23 52 0Z');
  c.fillStyle=skin;c.fill(body);
  c.strokeStyle='#ffecbe9d';c.lineWidth=1.7;c.stroke(body);
  c.save();c.clip(body);
  const white=i?'#fff0bb':'#fff2de';
  fill(c,'M15 -25 C36 -10 11 -3 25 9 Q28 15 15 23 L0 23 C11 8 -13 6 4 -6 Q9 -12 -3 -21Z',white);
  oval(c,-23,b*.7-8,9,12,white);
  oval(c,-33,b+6,7,8,white);
  for(let j=0;j<14;j++)oval(c,35-j*5,-6+sin(j*8)*3,2.7,1.6,'#fff9cc71');
  fill(c,'M6 -5 Q-6 -11 -25 -3 Q-8 3 6 0Z','#fff5bfaa');
  oval(c,51,0,4,8,white);
  c.restore();
  for(const side of [-1,1]){
    oval(c,37,side*13,4.8,4.5,'#ffe9b4');
    oval(c,38,side*13,3.7,3.7,'#332219');
    oval(c,39,side*13-1,1.4,1.4,'#fff9d8');
  }
  c.restore();
}

export function leafWake(c,[x,y],clock,t){
  c.save();
  c.translate(x,y);
  glow(c,0,10,82,'#1c3827',.61,.35);
  oval(c,2,6,63+6*sin(clock*2),18,'#fff6c998',1.9);
  const u=travel(t);
  if(u>0 && u<1){
    c.globalAlpha=Math.sin(Math.PI*u)**.55;
    c.lineCap='round';
    c.beginPath();
    c.moveTo(-52,-24);
    c.bezierCurveTo(-26,-48,53,-58,74,-18);
    c.lineWidth=7;c.strokeStyle='#33645994';c.stroke();
    c.lineWidth=3.8;c.strokeStyle='#fffad2';c.stroke();
  }
  c.restore();
}
export function leafArt(c,[x,y],act,t,clock){
  const falling=act===4&&t<3.4;
  const water=act>4||act===4&&!falling;
  c.save();
  c.translate(x,y);
  c.rotate(water?leafAngle(clock):-.47+.09*sin(clock*2)+(falling?sin(t*3.6):0));
  c.scale(1,water?.77:1);
  const leaf=c.createLinearGradient(-12,-28,9,32);
  leaf.addColorStop(0,'#fff4a0');leaf.addColorStop(.48,'#d3cb3d');leaf.addColorStop(1,'#639434');
  fill(c,'M-48 1 Q-33 -35 6 -25 Q38 -16 57 -10 Q21 32 -11 27 Q-35 24 -48 1Z',
    leaf,'#fdf1a8',2.6);
  c.lineCap='round';c.strokeStyle='#fff6ae';c.lineWidth=3;
  c.beginPath();c.moveTo(-65,12);c.quadraticCurveTo(-35,-6,53,-10);c.stroke();
  for(let j=-2;j<2;j++){
    c.beginPath();c.moveTo(j*15,-4-j*2);
    c.lineTo(j*15+14,-22+j*j*2);c.moveTo(j*15,-4-j*2);c.lineTo(j*15+17,16-j*5);
    c.lineWidth=1.6;c.stroke();
  }
  oval(c,9,-12,6,4,'#fffdcd');
  c.restore();
}

// The water mask stays inside the flowers even on the lower lip of the dish.
export function pool(c){
  c.beginPath();
  c.ellipse(524,850,399,161,0,0,tau);
  c.clip();
}
export function mistTexture(){
  const el=surface(512,170), c=el.getContext('2d');
  for(let i=0;i<44;i++){
    glow(c,90+(i*157)%326,81+sin(i*7)*31,54+29*cos(i*4),'#f9f9e8',.14,.55);
  }
  return el;
}
export function fog(c,img,time,amount){
  c.save();
  for(let j=0;j<5;j++){
    const x=210*sin(time*.13+j*7)+(j%2)*724-600;
    const y=265+j*93+56*cos(time*.21+j);
    c.globalAlpha=amount;
    c.drawImage(img,x,y,1590,437);
  }
  c.restore();
}
function star(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);
  fill(c,'M-1 0 Q0 -.055 0 -1.5 Q.04 -.07 1 0 Q.04 .06 0 1.5 Q-.06 .05 -1 0Z','#fffee2');
  c.restore();
}
// Soft edges on both axes keep the shafts of light from cutting across the dish.
function makeBeam(){
  const el=surface(80,512),g=el.getContext('2d');
  const beam=g.createLinearGradient(0,0,80,0);
  beam.addColorStop(0,'#ffd07000');beam.addColorStop(.48,'#ffd070');
  beam.addColorStop(1,'#ffd07000');
  g.fillStyle=beam;g.fillRect(0,0,80,512);
  g.globalCompositeOperation='destination-in';
  const fade=g.createLinearGradient(0,0,0,512);
  fade.addColorStop(0,'#fff0');fade.addColorStop(.5,'#fff');
  fade.addColorStop(.68,'#fffd');fade.addColorStop(1,'#fff0');
  g.fillStyle=fade;g.fillRect(0,0,80,512);
  return el;
}
const beam=makeBeam();
export function light(c,time,sun,waiting,wide,rise){
  const [x,origin]=sunlight(wide);
  const y=origin-rise*(wide?97:156);
  c.save();
  if(waiting){
    const pulse=.5+.5*sin(3*time);
    glow(c,x,y,25+pulse*9,'#fff7bd',.21+.21*pulse);
    oval(c,x,y,5+3*pulse,5+3*pulse,'#fffbe4ae');
  }
  c.globalCompositeOperation='screen';
  if(sun>0){
    const r=15+sun*138;
    glow(c,x,y,r*2.1,'#ffc868',.5*sun);
    glow(c,x,y,r,'#fff36d',.67*sun);
    c.save();c.translate(x,y);if(wide)c.scale(1,1.25);
    glow(c,0,0,14+sun*88,'#ffeda0',.95*sun);
    const radius=6+sun*(wide?40:51);
    c.globalAlpha=.55+.45*sun;
    oval(c,0,0,radius,radius,'#fff4ab');
    c.restore();
    c.save();
    c.translate(x,y);
    c.rotate(.64+.023*sin(time*.73));
    for(let i=0;i<7;i++){
      const offset=-235+78*i+10*sin(i+time);
      const w=45+29*sin(i*7.8);
      c.globalAlpha=.47*ease(sun*2-i*.16);
      c.drawImage(beam,offset-w,-485,w*2,1190+rise*160);
    }
    c.restore();
    c.save(); pool(c);
    glow(c,576,844,404,'#ffac25',.71*sun,.39);
    glow(c,405,870,223,'#ffc454',.44*sun,.56);
    glow(c,680,830,116,'#ffd34f',.47*sun,1);
    for(let i=1;i<98;i++){
      const v=sin(time*(1.6+i%3)+i*17.3);
      const u=462+(i*133%591)-233+7*sin(time+i);
      const h=718+((79*i)%251)+3*cos(i*4+time*2);
      c.globalAlpha=sun*(.42+.38*v);
      oval(c,u,h,3+(i%10)*1.65,1.1+.93*v,'#ffe29a');
      if(i%4===0 && v>.26)star(c,u,h,10*v);
    }
    c.restore();
  }
  for(let i=1;i<=39;i++){
    const a=sin(time*1.3+i);
    c.globalAlpha=(.4+.5*sun)*(.5+.49*a);
    oval(c,80+i*97%918+17*sin(time*.29+i),270+i*137%658+21*a,
      1+i%4,1+i%4,'#fff5ba');
  }
  c.restore();
}

export function waves(c,wakes,clock){
  c.save();pool(c);
  for(const [x,y,start,size,hoof] of wakes){
    const dt=clock-start;
    for(let i=0;i<3;i++){
      const f=(dt-i*(hoof?.47:.29))/(hoof?4.6:2.65);
      if(f<0||f>1)continue;
      const r=size*(.04+Math.sqrt(f));
      c.globalAlpha=hoof?.92*(1-f)**.92:.78*(1-f)**1.4;
      oval(c,x,y+3,r,r*.34,'#315953',hoof?5:3);
      oval(c,x,y,r,r*.34,'#fff4cf',hoof?4.3:2.9);
    }
    if(dt<.58){
      const f=dt/.58;
      c.globalAlpha=1-f*f;
      for(let j=0;j<7;j++){
        oval(c,x+cos(j*13)*f*58,y+sin(j*13)*f*15-(33+22*sin(j*5))*sin(f*PI),
          3,5,'#fff8d7');
      }
    }
  }
  c.restore();
}
export function greeting(c,t){
  const u=t-2.28;
  if(u<0 || u>2.9)return;
  c.save();
  c.globalAlpha=1-ease((u-1.8)/1.1);
  const up=ease(u/1.8);
  c.translate(contact[0]-77-29*up,contact[1]-38-90*up);
  const size=ease(u/.21)*(.9+.1*sin(u*6));
  c.scale(size,size);
  glow(c,0,0,45,'#fff5aa',.95);
  fill(c,'M0 15 C-5 8 -23 0 -17 -11 C-13 -19 -4 -16 0 -10 C6 -20 19 -17 18 -6 C17 2 6 11 0 15Z',
    '#f26947','#fff7ca',2.8);
  oval(c,-10,-9,3,2,'#fff9e0');
  c.restore();
}
export function bubbles(c,foam,clock){
  c.save();
  for(const [x,y,start,r] of foam){
    const f=(clock-start)/3.65;
    if(f<0||f>1)continue;
    const u=x+17*sin(f*10+r)-149*Math.sqrt(f), v=y-216*f;
    const size=r*ease(f*19);
    c.globalAlpha=1-ease((f-.69)/.31);
    oval(c,u,v,size,size,'#aff3f648');
    oval(c,u,v,size,size,'#fffacc',1.9);
    oval(c,u-size*.32,v-size*.43,size*.27,size*.17,'#ffffff');
    if(f>.72)star(c,u,v,16*(f-.72)*5);
  }
  c.restore();
}
