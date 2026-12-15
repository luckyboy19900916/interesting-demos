import { oval, glow, surface, ease, mix } from './scene.js';

// Source portrait 1254 x 1254. The shoulder is the pivot for the neck.
// Keep hooves under the waterline as the fawn wades deeper.
const scale=312/1254;
export const touchdown=.69;
// Center of the left foreleg where it intersects the water after the step.
export const footprint=[573+(419-627)*scale,875];
export function pose(act,t,clock,react){
  const time=act===0?0:act===1?t:2;
  const reach=ease(time/.76);
  const settle=ease((time-touchdown)/.58);
  const stride=Math.sin(Math.PI*2*ease(time/1.34));
  const dip=act===6?ease(t/2.35)-.39*ease((t-5.2)/3.4):0;
  const angle=-1.05*dip+.022*Math.sin(clock*2.1)*(1-dip);
  const water=1182-19*reach**6-119*settle-57*dip;
  const x=706-94*reach-39*settle,y=826+49*reach;
  const blink=Math.max(0,1-Math.abs(react-.17)*7,1-Math.abs((clock%5.7)-3.4)*9);
  const ear=.25*Math.sin(react*18)*Math.exp(-react*3)+.065*Math.sin(3.7*clock);
  return {x,y,water,angle,dip,stride,reach,settle,blink,ear,clock};
}
function part(c,img,points){
  c.save(); c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.closePath(); c.clip();
  c.drawImage(img,0,0);
  c.restore();
}
function leg(c,img,points,x,phase){
  c.save();
  c.translate(x,665);
  c.rotate(.156*phase);
  c.scale(1,1-.105*Math.max(0,phase));
  c.translate(-x,-665);
  part(c,img,points);
  c.restore();
}

// Bend at the carpus while waiting. Extend the hoof first and then let
// the shoulder move forward over the planted leg.
function foreleg(c,img,reach,settle){
  c.save();
  c.translate(515,665);
  c.rotate(1.08*(1-reach)+.24*reach*(1-settle));
  c.translate(-515,-665);
  part(c,img,[[378,633],[580,633],[575,730],[544,893],[368,893]]);
  c.translate(460,862);
  c.rotate(-1.65*(1-reach));
  c.translate(-460,-862);
  part(c,img,[[368,824],[544,824],[544,900],[455,1254],[240,1254]]);
  c.restore();
}

// Cache an articulated silhouette and use the same pose for its reflection.
export function painter(img){
  const layer=surface(570,504), g=layer.getContext('2d');
  return (c,p,aspect,paintWater)=>{
    const {x,y,water,angle,dip,stride,blink,ear,clock}=p;
    g.setTransform(.4,0,0,.4,60,0);
    g.clearRect(-150,0,1425,1260);
    foreleg(g,img,p.reach,p.settle);
    leg(g,img,[[592,624],[738,624],[721,1254],[461,1254],[541,915],[564,763]],640,-stride);
    leg(g,img,[[760,620],[866,625],[1010,847],[942,1254],[755,1254]],840,-stride);
    leg(g,img,[[855,521],[1065,521],[1095,600],[1220,629],[1254,1254],[1014,1254],[991,824],[867,690]],980,stride);
    part(g,img,[[420,498],[469,423],[519,387],[1254,228],[1254,615],[1170,719],[1005,719],
      [889,677],[803,699],[694,697],[640,721],[584,680],[453,694]]);
    g.translate(570,525);
    g.rotate(angle);
    g.scale(1+dip*.06,1+dip*.06);
    g.translate(-570,-525);
    part(g,img,[[0,146],[144,211],[234,169],[263,183],[360,235],[462,290],
      [598,401],[622,523],[534,655],[324,621],[0,616]]);
    g.save();
    g.translate(300,220);g.rotate(ear);g.translate(-300,-220);
    part(g,img,[[69,0],[507,0],[466,230],[357,261],[267,280],[252,189],[128,221]]);
    g.restore();
    if(blink>0){
      g.save();
      g.globalAlpha=blink;
      const fur=g.createLinearGradient(170,350,207,438);
      fur.addColorStop(0,'#ac5c27'); fur.addColorStop(1,'#f7c48b');
      oval(g,187,393,41,37,fur);
      g.beginPath();g.moveTo(151,392);g.quadraticCurveTo(190,423,228,378);
      g.lineWidth=8;g.strokeStyle='#4b271b';g.stroke();
      g.restore();
    }
    c.save();
    c.translate(x,y);
    c.scale(scale,scale*aspect);
    glow(c,-60,0,685,'#10302a',.68,.14);
    c.save();
    c.scale(1,-.57);
    for(let i=0;i<water-16;i+=16){
      c.globalAlpha=.39*(1-i/water);
      c.drawImage(layer,0,(water-i-16)*.4,570,6.4,-777+13*Math.sin(i/32-clock*3),-i-16,1425,17);
    }
    c.restore();
    c.restore();
    // Fish at the surface cover the reflection, but pass behind the legs.
    paintWater();
    c.save();
    c.translate(x,y);
    c.scale(scale,scale*aspect);
    c.drawImage(layer,0,0,570,.4*water,-777,-water,1425,water);
    for(const [i,dx] of [-242,-42,195,498].entries()){
      if(!i && p.reach<1)continue;
      const foot=i===0?(footprint[0]-x)/scale:dx+stride*(i===3?-69:69);
      if(water>1130 && stride*(i===0||i===3?1:-1)>.4) continue;
      const k=mix(75,145,(Math.sin(i+clock*2)+1)/2);
      oval(c,foot,0,82,13,'#fff5c597',4);
      oval(c,foot,0,k,k*.18,'#eaf9ee63',3);
    }
    c.restore();
  };
}
