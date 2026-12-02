// The scene is reconstructed from calibrated public reference views of Eddie Lee's "heavy rain in LA tonight".
const T = THREE;
const host = document.querySelector('main');
const canvas = document.querySelector('#film');
let renderer;
try {renderer = new T.WebGLRenderer({canvas, antialias:false, alpha:false, powerPreference:'high-performance',preserveDrawingBuffer:true});}
catch(error){document.querySelector('#loading').innerHTML='此浏览器未能启动 WebGL 2。<br><a href="rain-in-la.mp4" style="color:#f0b4d5">播放 MP4 版本</a>';throw error;}
renderer.outputColorSpace = T.LinearSRGBColorSpace;
renderer.setClearColor(0x080811,0);
const scene = new T.Scene();
const camera = new T.OrthographicCamera(-5,5,5,-5,.05,100);
const frames = SCENE_DATA.ids;
const cameras = SCENE_DATA.cams;
const views = [];
const targetA = new T.WebGLRenderTarget(1,1,{depthBuffer:true,generateMipmaps:false});
const targetB = targetA.clone();
const clock = {value:0};
const carX = {value:100};
function random(seed) {
  let state = seed;
  return () => { state = (Math.imul(1664525,state)+1013904223)>>>0; return state/4294967296; };
}
function axes(p) {
  const [theta,elev] = p;
  const c=Math.cos(theta), s=Math.sin(theta), h=Math.cos(elev), v=Math.sin(elev);
  return [new T.Vector3(c,0,s),new T.Vector3(-s*v,-h,c*v),new T.Vector3(-s*h,v,c*h)];
}
function loadImage(url) {
  return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=url;});
}
const groundVertex = `
varying vec2 vUv;
varying vec3 vPoint;
uniform float uTime;
void main(){
  vUv=uv;
  vec3 p=position;
  float breathe=exp(-dot((p-vec3(-1.25,1.08,-2.02))*vec3(4.,4.,4.),(p-vec3(-1.25,1.08,-2.02))*vec3(4.,4.,4.)));
  p.y+=breathe*.007*sin(uTime*1.8);
  vPoint=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const waterFunctions = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float wave(vec2 p,float t){
 return sin(p.x*27.+p.y*19.+t*3.2)+.55*sin(p.y*47.-p.x*15.-t*5.6)+.28*sin(p.x*81.+p.y*64.+t*7.);
}
float drops(vec2 p,float t){
 vec2 cell=floor(p), local=fract(p);
 float rnd=hash(cell),phase=fract(t*1.57+rnd*15.);
 vec2 center=.3+.4*vec2(rnd,hash(cell+15.));
 float r=length(local-center);
 float ring=exp(-abs(r-phase*.47)*75.);
 return ring*(1.-phase)*smoothstep(.01,.13,phase);
}`;
const groundFragment = `
uniform sampler2D photo;
uniform float uTime;
uniform float uCarX;
varying vec2 vUv;
varying vec3 vPoint;
`+waterFunctions+`
void main(){
 vec3 p=vPoint;
 float street=smoothstep(-1.15,-.78,p.z+.061*p.x)*(1.-smoothstep(.01,.20,p.y));
 float t=uTime;
 float a=wave(p.xz,t),b=wave(p.zx*1.16+2.,t*.94);
 vec3 c=texture2D(photo,vUv+street*vec2(a,b)*.00090).rgb;
 float pink=max(0.,c.r-c.g)*3.1;
 float sheen=clamp(pink+c.r*.5,0.,1.);
 float rings=drops(p.xz*2.8,t)+.5*drops(p.zx*4.+11.,t*.92);
 c+=street*(.023*a*sheen*vec3(1.,.31,.73)+rings*mix(vec3(.032,.034,.049),vec3(.14,.055,.115),sheen));
 vec2 car=vec2(uCarX,4.25); float dx=p.x-car.x;
 float lane=p.z-car.y;
 float visibility=1.-smoothstep(12.,15.,abs(car.x));
 float shade=exp(-pow(abs(dx)/2.12,4.)-pow(abs(lane)/.96,4.));
 c*=1.-.58*street*shade*visibility;
 float forward=-dx-1.93;
 float beam=exp(-pow(abs(abs(lane)-.61)/(.17+.18*max(forward,0.)),2.))*exp(-max(forward,0.)*.75)*smoothstep(-.05,.18,forward);
 float tail=exp(-pow(abs(abs(lane)-.67)/.26,2.)-pow(abs(dx-2.32)/.88,2.));
 c+=street*visibility*(beam*vec3(.33,.258,.15)+tail*vec3(.21,.027,.063))*(.83+.12*a);
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
}`;
async function makeView(i) {
  const [im,di] = await Promise.all([loadImage(SCENE_DATA.photos[i]),loadImage(SCENE_DATA.depths[i])]);
  const buf=document.createElement('canvas'); buf.width=di.width; buf.height=di.height;
  const ctx=buf.getContext('2d',{willReadFrequently:true});ctx.drawImage(di,0,0);
  const rgba=ctx.getImageData(0,0,buf.width,buf.height).data;
  const n=di.width, last=n-1;
  const positions=new Float32Array(n*n*3),uv=new Float32Array(n*n*2);
  const p=cameras[i],[right,down,normal]=axes(p);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const j=y*n+x, u=x/last,v=y/last;
    const row=Math.min(last,Math.floor(v*n)),col=Math.min(last,Math.floor(u*n)),off=4*(row*n+col);
    const d=(rgba[off]*256+rgba[off+1])/2047-16;
    const edgeX=x===0?-34:x===last?34:0,edgeY=y===0?-34:y===last?34:0;
    const px=(800*u+edgeX-p[3])/p[2],py=(800*v+edgeY-p[4])/p[2];
    positions.set([right.x*px+down.x*py+normal.x*d,down.y*py+normal.y*d,right.z*px+down.z*py+normal.z*d],3*j);
    uv.set([u,1-v],2*j);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(gridIndices);
  const photo=new T.Texture(im);photo.minFilter=T.LinearFilter;photo.magFilter=T.LinearFilter;photo.generateMipmaps=false;photo.needsUpdate=true;
  const material=new T.ShaderMaterial({vertexShader:groundVertex,fragmentShader:groundFragment,side:T.DoubleSide,uniforms:{photo:{value:photo},uTime:clock,uCarX:carX}});
  const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=-10;scene.add(mesh);return mesh;
}
function grid(n) {
 const ids=new Uint16Array(6*(n-1)*(n-1));let k=0;
 for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const j=y*n+x;ids.set([j,j+1,j+n,j+1,j+n+1,j+n],k);k+=6;}
 return new T.BufferAttribute(ids,1);
}
const gridIndices=grid(240);
function makeRain(){
 const rng=random(19281),count=23000;
 const seeds=new Float32Array(count*8), positions=new Float32Array(count*6),ends=new Float32Array(count*2);
 for(let i=0;i<count;i++){
   const a=[rng(),rng(),rng(),rng()];
   seeds.set(a,i*8);seeds.set(a,i*8+4);ends[i*2+1]=1;
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('aSeed',new T.BufferAttribute(seeds,4));geo.setAttribute('aEnd',new T.BufferAttribute(ends,1));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uTime:clock,uCarX:carX},
 vertexShader:`
 attribute vec4 aSeed;attribute float aEnd;
 uniform float uTime;uniform float uCarX;
 varying vec3 tint;varying float alpha;
 void main(){
 float h=mod(aSeed.y*8.-uTime*(5.5+3.2*aSeed.w),8.);
 vec3 p=vec3(aSeed.x*25.-12.+.075*h,h-.13,aSeed.z*19.-4.5+.021*h);
 float z=p.z+.061*p.x;
 float mask=step(-3.39,z);
 if(p.x>-2.2&&p.x<.63&&z>-3.4&&z<-1.30&&h<2.31)mask=0.;
 if(p.x>-1.24&&p.x<3.4&&z>-.84&&z<1.1&&h<.92)mask=0.;
 if(abs(p.x-uCarX)<1.96&&abs(p.z-4.25)<.76&&h<1.01)mask=0.;
 float lamp=exp(-dot((p.xz-vec2(3.07,-1.5))*vec2(.91,.78),(p.xz-vec2(3.07,-1.5))*vec2(.91,.78)));
 float neon=exp(-.44*length(p-vec3(.95,2.5,-2.5)));
 float beam=exp(-pow(abs(p.z-4.25)/1.16,2.)-pow(abs(p.x-uCarX+3.6)/3.1,2.)-pow(abs(p.y-.52)/.53,2.));
 tint=vec3(.32,.34,.46)+lamp*vec3(1.1,.73,.26)+neon*vec3(.57,.06,.32)+beam*vec3(.96,.74,.38);
 float len=.042+.15*aSeed.w*aSeed.w;
 p+=aEnd*vec3(.08*len,len,.024*len);
 alpha=(.072+.32*aSeed.w*aSeed.w+.45*lamp+.36*beam)*mask*(.42+.58*aEnd);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,fragmentShader:'varying vec3 tint;varying float alpha;void main(){gl_FragColor=vec4(tint,alpha);}'});
 const rain=new T.LineSegments(geo,mat);rain.frustumCulled=false;rain.renderOrder=5;scene.add(rain);
}
function headlightMist(){
 const rng=random(906),count=1080,a=new Float32Array(count*4);
 for(let j=0;j<a.length;j++) a[j]=rng();
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));geo.setAttribute('aSeed',new T.BufferAttribute(a,4));
 const mat=new T.ShaderMaterial({blending:T.AdditiveBlending,depthWrite:false,transparent:true,uniforms:{uCarX:carX,uTime:clock,px:{value:1}},
 vertexShader:`attribute vec4 aSeed;uniform float uCarX,uTime,px;varying float alpha;
 void main(){float t=aSeed.x;float side=aSeed.y>.5?1.:-1.;
 float radius=.045+.35*t;float theta=aSeed.z*6.2831853;
 vec3 p=vec3(uCarX-2.07-3.1*t,.49-.25*t+sin(theta)*radius*sqrt(aSeed.w)*.52,4.32+side*.67+cos(theta)*radius*sqrt(aSeed.w)+.22*t);
 alpha=(.008+.018*(1.-t))*(1.-t)*(.85+.15*sin(uTime*6.+aSeed.z*63.));
 gl_PointSize=px*(6.+24.*t);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying float alpha;void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(.99,.79,.51,alpha*exp(-dot(q,q)*12.)*(1.-smoothstep(.33,.5,length(q))));}`});
 const mist=new T.Points(geo,mat);mist.frustumCulled=false;mist.renderOrder=3;scene.add(mist);return mat;
}
function puffCloud(count, spray) {
 const rng=random(spray?612:65),seeds=new Float32Array(count*4);
 for(let i=0;i<seeds.length;i++)seeds[i]=rng();
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));geo.setAttribute('aSeed',new T.BufferAttribute(seeds,4));
 const mat=new T.ShaderMaterial({depthWrite:false,transparent:true,uniforms:{uTime:clock,uCarX:carX,px:{value:1}},vertexShader:`
 attribute vec4 aSeed;uniform float uTime,uCarX,px;varying float alpha;varying vec3 tint;
 void main(){
 float t=fract(uTime*`+(spray?'1.6':'.49')+`+aSeed.x);
 vec3 p;`+(spray?`
 float side=aSeed.y>.5?1.:-1.;
 p=vec3(uCarX+mix(-1.30,1.35,step(.53,aSeed.z))+2.40*t,.02+sin(t*3.14)*(.10+.32*aSeed.w),4.25+side*(.76+t*(.45+aSeed.z*.73)));
 tint=mix(vec3(.38,.37,.43),vec3(.72,.39,.56),smoothstep(.3,2.,p.x-uCarX));alpha=(1.-t)*.33;
 gl_PointSize=px*(5.+15.*t);`:`
 p=vec3(-1.06+t*.58,1.00+t*.18+sin(t*7.+uTime)*.033,-1.95+.045*sin(9.*t+aSeed.z*2.));
 p+=.10*t*(aSeed.yzw-.5);alpha=.047*(1.-t)*smoothstep(0.,.13,t);
 tint=vec3(.64,.57,.69);gl_PointSize=px*(1.7+15.*t);`)+`
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,fragmentShader:`varying float alpha;varying vec3 tint;void main(){vec2 q=gl_PointCoord-.5;float k=exp(-dot(q,q)*13.)*(1.-smoothstep(.22,.5,length(q)));gl_FragColor=vec4(tint,alpha*k);}`});
 const particles=new T.Points(geo,mat);particles.renderOrder=4;particles.frustumCulled=false;scene.add(particles);return mat;
}
async function makeCar() {
  const d=SCENE_DATA.vehicle;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(d.positions.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute(d.uv.flat(),2));g.setIndex(d.indices);
  const image=await loadImage(SCENE_DATA.carPhoto);
  const tex=new T.Texture(image);tex.needsUpdate=true;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{photo:{value:tex},uTime:clock,uCarX:carX},vertexShader:`
  varying vec2 vUv;varying vec3 wp;
  void main(){vUv=uv;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:`uniform sampler2D photo;uniform float uTime,uCarX;varying vec2 vUv;varying vec3 wp;
  void main(){
   vec2 uv=vUv;
   vec2 wh=vec2(786.,440.);
   vec2 at=uv.x<.58?vec2(284.,440.-363.):vec2(645.,440.-282.);
   vec2 rad=uv.x<.58?vec2(34.,40.):vec2(31.,38.);
   vec2 q=(vUv*wh-at)/rad;
   float r=length(q);
   if(r<1.){float a=-uTime*16.5;vec2 rotated=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
      uv=mix((at+rotated*rad)/wh,vUv,smoothstep(.79,1.,r));}
   vec3 c=texture2D(photo,uv).rgb;
   float paint=smoothstep(.54,.9,wp.y);
   float wet=exp(-pow(abs(wp.x-.72)/1.22,2.))*(.85+.15*sin(wp.z*69.+sin(wp.x*42.)+uTime*5.4));
   c+=paint*wet*vec3(.05,.007,.035);
   gl_FragColor=vec4(c,1.);
  }`});
  const car=new T.Mesh(g,mat);car.frustumCulled=false;car.renderOrder=0;scene.add(car);return car;
}
const blendScene=new T.Scene(), flatCamera=new T.Camera();
const blend=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{a:{value:targetA.texture},b:{value:targetB.texture},weight:{value:0}},vertexShader:
 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:
 'uniform sampler2D a,b;uniform float weight;varying vec2 vUv;void main(){vec4 l=texture2D(a,vUv),r=texture2D(b,vUv);float k=weight;if(weight>0.0001){if(r.a<.01)k=0.;else if(l.a<.01)k=1.;}gl_FragColor=vec4(mix(l.rgb,r.rgb,k),1.);}'});
blendScene.add(new T.Mesh(new T.PlaneGeometry(2,2),blend));
const state={time:0,look:0,elevation:0,zoom:1,playing:true,manual:false};
const duration=25;
function sampleCam(frame) {
 const i=Math.min(48,Math.floor(frame)),f=Math.min(1,frame-i);
 return cameras[i].map((v,k)=>v+(cameras[i+1][k]-v)*f);
}
let car,smoke,spray,beams;
function resize(fixed=0){
 const s=fixed||Math.min(1120,Math.max(250,Math.round(host.clientWidth*Math.min(devicePixelRatio,1.5))));
 renderer.setSize(s,s,false);targetA.setSize(s,s);targetB.setSize(s,s);
 if(beams)beams.uniforms.px.value=s/800;if(smoke)smoke.uniforms.px.value=s/800;if(spray)spray.uniforms.px.value=s/800;
}
function render() {
 const frame=Math.min(49,Math.max(0,state.look*2));
 const p=sampleCam(frame);
 const [right,down]=axes(p);
 const center=right.clone().multiplyScalar((400-p[3])/p[2]).addScaledVector(down,(400-p[4])/p[2]);
 const tilted=[...p];tilted[1]+=state.elevation;
 const direction=axes(tilted)[2];
 const half=400/p[2]/(1.025*state.zoom);
 Object.assign(camera,{left:-half,right:half,top:half,bottom:-half});camera.updateProjectionMatrix();
 camera.position.copy(center).addScaledVector(direction,35);camera.lookAt(center);camera.updateMatrixWorld(true);
 clock.value=state.time;
 carX.value=state.time>=5.6&&state.time<=11.15?-.266-(state.time-8.25)*5.7:100;
 car.position.x=carX.value;car.visible=Math.abs(carX.value)<15;
 let i=0;while(i<frames.length-2 && frames[i+1]<frame)i++;
 let w=(frame-frames[i])/(frames[i+1]-frames[i]);w=Math.max(0,Math.min(1,w));w=w*w*(3-2*w);
 views[i].visible=true;renderer.setRenderTarget(targetA);renderer.render(scene,camera);views[i].visible=false;
 if(w>.0001){
  views[i+1].visible=true;renderer.setRenderTarget(targetB);renderer.render(scene,camera);views[i+1].visible=false;
 }
 blend.uniforms.weight.value=w;renderer.setRenderTarget(null);renderer.render(blendScene,flatCamera);
}
const play=document.querySelector('#play'),seek=document.querySelector('#seek'),timeLabel=document.querySelector('#time'),full=document.querySelector('#full');
let lastUI=-1,fadeTimer,previous=performance.now(),offscreen=false;
function setPlaying(on){state.playing=on;play.setAttribute('aria-label',on?'暂停':'播放');play.innerHTML=on?'&#10074;&#10074;':'&#9654;';host.classList.toggle('paused',!on);}
function showControls(){host.classList.add('active');clearTimeout(fadeTimer);fadeTimer=setTimeout(()=>host.classList.remove('active'),1700);}
function updateUI(){
 const t=Math.floor(state.time*10);
 if(t===lastUI)return;lastUI=t;seek.value=state.time;
 timeLabel.textContent='0:'+String(Math.floor(state.time)).padStart(2,'0')+' / 0:25';
}
function jump(t){state.time=Math.max(0,Math.min(24.999,t));state.look=state.time;state.elevation=0;state.manual=false;host.classList.remove('exploring');updateUI();render();}
function animate(now){
 const dt=Math.min(.15,(now-previous)/1000);previous=now;
 if(!offscreen&&!document.hidden&&state.playing){
  state.time=(state.time+dt)%duration;
  if(!state.manual)state.look=state.time;
  render();updateUI();
 }
 requestAnimationFrame(animate);
}
function toggle(){setPlaying(!state.playing);showControls();}
play.onclick=toggle;
seek.oninput=()=>{jump(Number(seek.value));showControls();};
function resetCamera(){state.manual=false;state.look=state.time;state.elevation=0;state.zoom=1;host.classList.remove('exploring');render();showControls();}
document.querySelector('#resume').onclick=resetCamera;
full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await host.requestFullscreen();}catch{host.classList.toggle('expanded');}showControls();};
let drag=null;
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,look:state.look,elev:state.elevation,moved:false};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{
 if(!drag){showControls();return;}
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)<3)return;
 drag.moved=true;state.manual=true;host.classList.add('exploring');
 state.look=Math.max(0,Math.min(24.5,drag.look+dx/host.clientWidth*29));
 state.elevation=Math.max(-.045,Math.min(.055,drag.elev+dy/host.clientWidth*.25));
 render();showControls();
});
canvas.addEventListener('pointerup',()=>{showControls();drag=null;});
canvas.addEventListener('pointercancel',()=>{drag=null;});
canvas.addEventListener('dblclick',resetCamera);
canvas.addEventListener('wheel',e=>{e.preventDefault();state.zoom=Math.max(1,Math.min(1.65,state.zoom*Math.exp(-e.deltaY*.001)));render();showControls();},{passive:false});
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='BUTTON'||e.target.tagName==='INPUT')return;
 if(e.code==='Space'){e.preventDefault();toggle();}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump((state.time+(e.key==='ArrowRight'?1:-1)+25)%25);showControls();}
 if(e.key.toLowerCase()==='r')resetCamera();
});
window.addEventListener('resize',()=>{if(car){resize();render();}});
document.addEventListener('visibilitychange',()=>{previous=performance.now();});
async function start(){
 makeRain();beams=headlightMist();smoke=puffCloud(32,false);spray=puffCloud(810,true);
 const [meshes,vehicle]=await Promise.all([Promise.all(frames.map(makeView)),makeCar()]);
 views.push(...meshes);car=vehicle;resize();render();
 document.querySelector('#loading').hidden=true;setPlaying(true);showControls();
 previous=performance.now();requestAnimationFrame(animate);
 // The same deterministic renderer drives both the interactive piece and the exported film.
 window.rainScene={renderAt(t,size){offscreen=true;if(size&&canvas.width!==size)resize(size);state.time=t;state.look=t;state.manual=false;state.elevation=0;state.zoom=1;render();},state};
}
start().catch(error=>{document.querySelector('#loading').textContent='场景载入失败，请用支持 WebGL 2 的浏览器重新打开。';console.error(error);});
