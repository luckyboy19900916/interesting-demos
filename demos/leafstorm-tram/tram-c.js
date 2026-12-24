/* C-tram: an original alpha-painted vehicle fitted to the independent sampled trajectory.
 * This module consumes one transparent PNG; it does not paint or reuse the B vector body.
 * Scene-space canvas is 960×540 and the tram can be suppressed without touching the scene.
 */
(()=>{'use strict';
 const lim=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),S=(v,l,h)=>lim((v-l)/(h-l));
 const HEX='rgba';let glow;
 function pose(st){const tx=st.tramX,near=lim(st.tramNear??Math.exp(-.5*((st.time-6.15)/2.05)**2)),k=.75+.33*near;return {x:tx,y:520-.43*tx+(.09*Math.sin((st.time??0)*15.4))*1.5,scale:k*1.5,heave:5.55*(near-.58)}}
 function polygon(c,a,fill){c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath();c.fillStyle=fill;c.fill()}
 function halo(){if(glow)return glow;const a=document.createElement('canvas');a.width=a.height=72;const b=a.getContext('2d'),g=b.createRadialGradient(36,36,0,36,36,35.6);
 for(const [n,v] of [[0,'rgba(255,255,244,1)'],[.11,'rgba(255,251,216,.94)'],[.23,'rgba(255,229,170,.83)'],[.36,'rgba(255,207,129,.53)'],[.56,'rgba(249,173,83,.16)'],[.78,'rgba(248,160,80,.04)'],[1,'rgba(253,155,61,0)']])g.addColorStop(n,v);b.fillStyle=g;b.fillRect(0,0,72,72);return glow=a}
 function draw(c,img,s,d){
  if(!c||!img||!d||s.showTram===false||s.layers?.[4]===false||s.layers?.[4]===0||!Number.isFinite(s.tramX)||s.tramX< -170||s.tramX>1040)return false;
  const P=pose(s),t=s.time||0,lit=.35+.65*lim(s.dusk??1),lights=d.frontLights,a=d.logicalOrigin,sz=d.logicalSize;
  c.save();c.translate(P.x,P.y);c.scale(P.scale,P.scale);
  // Wide umbra and two small tyre contact cores live on the wet street, not in the painted vehicle alpha.
  polygon(c,[-25,-8,-27,-4,-21,2,-10,4.9,4,4,16,.6,85,-29,89,-33,82,-36,12,-12],'rgba(24,18,29,.34)');
  polygon(c,[-21,-5,-10,1,6,1,83,-32,83,-35,21,-11],'rgba(22,20,29,.53)');
  for(let [xx,yy] of [[38,-4],[74,-20]]){c.beginPath();c.ellipse(xx,yy,7.2,1.45,-.39,0,Math.PI*2);c.fillStyle='rgba(15,17,26,.43)';c.fill()}
  for(let j=0;j<41;j++){const u=j/40,wet=.5+.5*Math.cos(j*2.13+Math.sin(t*2.2+j*.09))**2;
   for(let n=0;n<2;n++){const phase=j*2.27+n*4+t*1.9,ww=(.85+4.1*Math.cos(phase)**2)*(1+u*.91),dy=3+u*44,yy=dy+P.heave*.46+(n?2.4:-.8),xx=lights[n][0]-dy*.206+Math.sin(phase*.83)*(1+u*3.3);if(Math.sin(j*2.24+n+t*.44)<-.76)continue;
   let f=(1-u*.82)*wet*lit;c.fillStyle='rgba(212,117,77,'+(f*.43)+')';c.fillRect(xx-ww*1.42,yy,ww*2.82,1.4+u*.61);
   c.fillStyle='rgba(255,208,129,'+(f*.83)+')';c.fillRect(xx-ww*.81,yy-.2,ww*1.64,1.05);
   if(wet>.79){c.fillStyle='rgba(255,245,207,'+(f*.89)+')';c.fillRect(xx-ww*.29,yy-.33,.8+ww*.59,.78)}
  }}
  c.translate(0,P.heave);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(img,a[0],a[1],sz[0],sz[1]);
  for(const [x,y] of lights){c.drawImage(halo(),x-16.9,y-16.9,33.8,33.8);c.fillStyle='#fffef1';c.beginPath();c.ellipse(x-.26,y-.29,2.10,2.48,0,0,Math.PI*2);c.fill()}
  c.restore();return true
 }
 window.CTram={draw,pose};
})();
