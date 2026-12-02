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
// All surface lookups use the same world-space XZ domain as the impact buffer.
const waterBounds = new T.Vector4(-13, -3.55, 26, 19.5);
const dropResolution = {value:1};
const impactTarget = new T.WebGLRenderTarget(1536, 1152, {
  minFilter:T.LinearFilter, magFilter:T.LinearFilter, generateMipmaps:false,
  depthBuffer:false, stencilBuffer:false
});

function makeWetnessMap() {
  const width=640, height=480, data=new Uint8Array(width*height*4);
  const rng=random(1507), noise=Float32Array.from({length:128*128},rng);
  const ease=t=>t*t*(3-2*t);
  function sample(x,z){
    const i=Math.floor(x),j=Math.floor(z),u=ease(x-i),v=ease(z-j);
    const at=(a,b)=>noise[(a&127)+128*(b&127)];
    return (1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1));
  }
  // Surveyed street coordinates: the gutter, two shallow hollows under the sign
  // and separated pools in the traffic lane. Break the shorelines at two scales.
  const hollows=[
    [-2.75,2.15,1.98,.78,-.20],[-.19,4.65,2.0,.85,.16],
    [-3.8,-.54,2.25,.26,-.055],[2.75,-.47,1.88,.23,-.07],
    [2.2,2.70,1.38,.59,-.09],[-4.6,5.55,1.44,.60,.21],
    [1.45,7.7,2.55,.81,-.30],[-5.6,8.6,1.53,.63,.18],
    [5.8,5.4,1.66,.53,-.23]
  ].map(([x,z,a,b,angle])=>({x,z,a,b,c:Math.cos(angle),s:Math.sin(angle)}));
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=waterBounds.x+(i+.5)*waterBounds.z/width;
    const z=waterBounds.y+(j+.5)*waterBounds.w/height;
    const wx=x+.50*(sample(x*1.02,z*.97)-.5);
    const wz=z+.39*(sample(x*.9+35,z*1.17)-.5);
    let basin=-4;
    for(const h of hollows){
      const dx=wx-h.x,dz=wz-h.z;
      const a=(dx*h.c+dz*h.s)/h.a,b=(-dx*h.s+dz*h.c)/h.b;
      basin=Math.max(basin,1-a*a-b*b);
    }
    basin+=.31*(sample(x*4.1,z*4.1)-.5)+.11*(sample(x*10,z*10)-.5);
    const depth=ease(T.MathUtils.clamp((basin+.07)/.72,0,1));
    const o=4*(j*width+i);
    data[o]=Math.round(255*depth);data[o+1]=Math.round(255*sample(x*2.3,z*2.3));
    data[o+2]=Math.round(255*sample(x*.81,z*.81));data[o+3]=255;
  }
  const tex=new T.DataTexture(data,width,height);
  tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
}
const wetnessMap=makeWetnessMap();
const surfaceUniforms={
  uWetness:{value:wetnessMap},uImpact:{value:impactTarget.texture},
  uWaterBounds:{value:waterBounds},uEye:{value:new T.Vector3()}
};
const surfaceLookup = `
uniform sampler2D uWetness,uImpact;
uniform vec4 uWaterBounds;
uniform vec3 uEye;
vec2 waterUv(vec2 xz){return (xz-uWaterBounds.xy)/uWaterBounds.zw;}
vec2 impactSlope(vec2 xz){
 vec4 field=texture2D(uImpact,waterUv(xz));
 return field.rb-field.ga;
}
`;
const vehicleWater = `
float waterHash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
// A refracting cap has a dark lower lip and a small offset highlight. Filtering
// by footprint keeps the finer beads stable at the shallow final camera angle.
vec4 beadCaps(vec2 p,float t,float density){
 vec2 id=floor(p),local=fract(p);
 float seed=waterHash(id);
 vec2 center=.24+.52*vec2(waterHash(id+13.5),waterHash(id+7.2));
 float age=fract(t*(.24+.44*seed)+waterHash(id+32.1));
 float grow=smoothstep(.0,.19,age)*(1.-smoothstep(.87,1.,age));
 float radius=(.13+.22*seed)*(.28+.72*grow);
 vec2 q=(local-center)*vec2(1.,.89);
 float r=length(q),aa=clamp(.50*max(fwidth(p.x),fwidth(p.y)),.035,.19);
 float cap=(1.-smoothstep(radius-aa,radius+aa,r))*smoothstep(.02,.25,grow)*step(1.-density,seed);
 float glint=1.-smoothstep(.045,.085+aa,length(q-radius*vec2(-.36,.39)));
 return vec4(q/max(radius,.035)*cap,cap,glint*cap);
}
vec3 wetPanels(sampler2D photo,vec2 uv,vec3 base,vec2 surface,float glass,float mask,
               vec3 world,float time,vec2 disturbance){
 mat2 tilt=mat2(.93,-.37,.37,.93);
 vec4 caps=beadCaps(tilt*surface*10.4,time,.43);
 caps+=.41*beadCaps(mat2(.56,.83,-.83,.56)*surface*21.5+8.,time+.7,.34);
 // Glass coordinates run downhill. Individual beads move at different speeds,
 // briefly leaving fine wet tracks behind them.
 float lane=floor(surface.x*13.);
 float runSeed=waterHash(vec2(lane,17.));
 float fall=mod(time*(.17+.22*runSeed)+runSeed*2.,1.40);
 float dy=mod(surface.y-fall+.70,1.40)-.70;
 float trackX=(lane+.32+.35*runSeed)/13.+.006*sin(surface.y*24.+runSeed*15.);
 float dx=surface.x-trackX;
 float line=glass*step(.48,runSeed)*exp(-abs(dx)*315.)*smoothstep(-.27,-.015,dy)*(1.-smoothstep(.0,.014,dy));
 vec2 runner=vec2(dx/.016,dy/.034);
 float drop=glass*step(.48,runSeed)*(1.-smoothstep(.50,1.40,length(runner)));
 caps.xy+=clamp(runner,-1.,1.)*drop;caps.z+=drop;caps.w+=drop*.8;
 float neon=exp(-length((world.xz-vec2(.98,-2.25))*vec2(.31,.39)));
 float warm=exp(-length((world.xz-vec2(3.0,-1.3))*.74));
 float reflectedPink=clamp((base.r-base.g)*2.6,0.,1.);
 vec3 light=mix(vec3(.53,.64,.82),vec3(1.,.41,.74),clamp(neon*.8+reflectedPink,0.,1.));
 light+=warm*vec3(.29,.15,.026);
 vec2 bend=caps.xy*.0027+disturbance*.0057;
 vec3 refracted=texture2D(photo,uv+bend*mask).rgb;
 float gleam=caps.w*.24+max(0.,dot(caps.xy,vec2(-.58,.48)))*.17+line*.13;
 vec3 result=refracted*(1.-clamp(caps.z*.17+line*.10,0.,.35))+light*gleam;
 result+=light*max(0.,dot(disturbance,vec2(-.73,.51)))*.43;
 return mix(base,result,mask);
}`;
const groundFragment = `
uniform sampler2D photo;
uniform float uTime,uCarX;
uniform vec2 uImageRight,uImageDown;
varying vec2 vUv;
varying vec3 vPoint;
`+surfaceLookup+vehicleWater+`
void main(){
 vec3 p=vPoint;
 float along=p.z+.061*p.x;
 vec3 c=texture2D(photo,vUv).rgb;
 float road=(1.-smoothstep(-.025,.10,p.y))*smoothstep(-.95,-.77,along);
 float walk=(1.-smoothstep(.055,.13,abs(p.y-.035)))*smoothstep(-2.98,-2.84,along)*(1.-smoothstep(-.85,-.78,along));
 float shelter=(1.-smoothstep(1.25,1.38,abs(p.x+.86)))*(1.-smoothstep(-1.67,-1.55,along));
 float ground=max(road,walk*(1.-shelter));
 if(ground>.001){
   vec2 uv=waterUv(p.xz);
   vec3 material=texture2D(uWetness,uv).rgb;
   float pool=material.r*road;
   vec2 slope=impactSlope(p.xz);
   // Fine wind wrinkles are weakest at the sheltered edges of a pool.
   vec2 wind=vec2(sin(p.z*20.+p.x*6.4+uTime*2.7),sin(p.z*34.-p.x*4.7-uTime*3.4));
   slope+=pool*.049*wind;
   float dx=p.x-uCarX, side=abs(p.z-4.25);
   float wakeAge=(dx+1.30)/5.7;
   float trail=exp(-max(wakeAge,0.)*2.)*smoothstep(.01,.15,wakeAge)*(1.-smoothstep(1.6,2.2,wakeAge));
   float wakeDistance=abs(side-.77)-.55*wakeAge;
   float wake=trail*exp(-abs(wakeDistance)*5.5)*sin(wakeDistance*57.);
   slope.y+=.32*pool*wake;
   vec2 bend=vec2(dot(slope,uImageRight),-dot(slope,uImageDown));
   vec3 reflected=texture2D(photo,vUv+bend*mix(.0018,.012,pool)).rgb;
   float pink=clamp((reflected.r-reflected.g)*3.8,0.,1.);
   // Intersection of the mirrored sign with the horizontal road, for this eye direction.
   vec2 signFoot=vec2(1.01,-2.2)+uEye.xz*2.62/max(.17,uEye.y);
   float neon=exp(-length((p.xz-signFoot)*vec2(.91,.57)));
   vec2 lampFoot=vec2(3.06,-1.4)+uEye.xz*4.65/max(.17,uEye.y);
   float amber=exp(-length((p.xz-lampFoot)*vec2(1.0,.70)));
   float forward=-dx-1.93;
   float beam=exp(-pow(abs(side-.61)/(.19+.19*max(forward,0.)),2.))*exp(-max(forward,0.)*.70)*smoothstep(-.08,.16,forward);
   float rear=exp(-pow(abs(side-.67)/.25,2.)-pow(abs(dx-2.32)/.90,2.));
   float shade=exp(-pow(abs(dx)/2.12,4.)-pow((side/.96),4.));
   vec3 light=mix(vec3(.39,.48,.63),vec3(1.,.32,.72),clamp(.23+pink*.67+neon*.65,0.,1.));
   light+=amber*vec3(.67,.37,.11)+beam*vec3(.78,.62,.30);
   vec2 toGlow=normalize(signFoot-p.xz+vec2(.20,.62));
   float facing=dot(slope,mix(vec2(-.50,.86),toGlow,.50));
   float slopeMag=length(slope);
   float ridge=max(0.,facing)*(.39+.87*neon+.78*beam)+(.063+.08*neon)*slopeMag;
   // Shallow water has a reflecting skin and an irregular, narrow meniscus.
   vec3 mirror=reflect(-uEye,normalize(vec3(-slope.x*.15,1.,-slope.y*.15)));
   vec2 struck=p.xz+mirror.xz*2.62/max(.14,mirror.y)-vec2(1.01,-2.2);
   float signSpec=exp(-min(24.,dot(struck*vec2(2.1,1.33),struck*vec2(2.1,1.33))));
   vec3 pooled=reflected*(.81+.09*material.b)+vec3(.013,.022,.036);
   pooled+=signSpec*vec3(.19,.017,.106)+amber*vec3(.041,.027,.015);
   pooled+=pink*vec3(.04,.004,.025)+vec3(.016,.018,.024)*(1.-smoothstep(.25,.75,material.r));
   vec3 surface=mix(reflected,pooled,pool);
   surface*=1.-.52*shade+.43*mix(.45,1.,pool)*min(0.,facing);
   surface+=light*ridge*mix(.27,.90,pool);
   surface+=pool*trail*exp(-abs(wakeDistance)*12.)*vec3(.044,.046,.061);
   surface+=(beam*vec3(.30,.234,.145)+rear*vec3(.19,.024,.055))*(.83+.32*pool+.48*facing);
   c=mix(c,surface,ground);
 }
 float carFoot=smoothstep(-1.26,-1.13,p.x)*(1.-smoothstep(3.23,3.44,p.x))
    *smoothstep(-.88,-.67,along)*(1.-smoothstep(.89,1.06,along))*smoothstep(.41,.65,p.y);
 if(carFoot>.001){
   float sideGlass=smoothstep(.66,.84,abs(along-.035))*smoothstep(.76,.98,p.y);
   float front=smoothstep(-.10,.25,p.x)*(1.-smoothstep(.77,.98,p.x));
   float back=smoothstep(2.03,2.29,p.x)*(1.-smoothstep(2.82,2.93,p.x));
   float glass=max(sideGlass,max(front,back)*smoothstep(.79,1.01,p.y));
   vec2 panel=mix(p.xz,vec2(p.z,-p.y*1.24),max(front,back)*glass);
   panel=mix(panel,vec2(p.x,-p.y),sideGlass);
   float exposed=mix(.67,1.,smoothstep(.59,.85,p.y));
   c=wetPanels(photo,vUv,c,panel,glass,carFoot*exposed,p,uTime,impactSlope(p.xz));
 }
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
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
  const material=new T.ShaderMaterial({vertexShader:groundVertex,fragmentShader:groundFragment,side:T.DoubleSide,uniforms:{...surfaceUniforms,photo:{value:photo},uTime:clock,uCarX:carX,
    uImageRight:{value:new T.Vector2(right.x,right.z)},uImageDown:{value:new T.Vector2(down.x,down.z)}}});
  const mesh=new T.Mesh(g,material);mesh.userData.roof=makeRoofHeights(positions,gridIndices.array,parkedBounds,.061);
  mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=-10;scene.add(mesh);return mesh;
}
function grid(n) {
 const ids=new Uint16Array(6*(n-1)*(n-1));let k=0;
 for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const j=y*n+x;ids.set([j,j+1,j+n,j+1,j+n+1,j+n],k);k+=6;}
 return new T.BufferAttribute(ids,1);
}
const gridIndices=grid(240);
// A streak, its rebound and its travelling waves share one landing point and
// timestamp, even after seeking. The next cycle picks a new spot inside the cell.
const parkedBounds=new T.Vector4(-1.35,-.91,4.90,1.99);
const hatchBounds=new T.Vector4(-2.28,3.18,4.49,2.19);
const parkedHeights={value:null},hatchHeights={value:null};

// Rasterise the reconstructed body's exposed faces from above. The red channel
// stores height and the green channel coverage for filtering along roof edges.
function makeRoofHeights(vertices,indices,bounds,shear){
  const width=96,height=44,levels=new Uint8Array(width*height*4);
  const vertexCount=vertices.length/3;
  const xs=new Float32Array(vertexCount),zs=new Float32Array(vertexCount);
  for(let v=0;v<vertexCount;v++){
    const x=vertices[3*v],z=vertices[3*v+2]+shear*x;
    xs[v]=(x-bounds.x)*width/bounds.z-.5;zs[v]=(z-bounds.y)*height/bounds.w-.5;
  }
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    const ay=vertices[3*a+1],by=vertices[3*b+1],cy=vertices[3*c+1];
    if(Math.min(ay,by,cy)<.42||Math.max(ay,by,cy)>1.62)continue;
    const x0=Math.max(0,Math.ceil(Math.min(xs[a],xs[b],xs[c]))),x1=Math.min(width-1,Math.floor(Math.max(xs[a],xs[b],xs[c])));
    const z0=Math.max(0,Math.ceil(Math.min(zs[a],zs[b],zs[c]))),z1=Math.min(height-1,Math.floor(Math.max(zs[a],zs[b],zs[c])));
    if(x1<x0||z1<z0)continue;
    const ux=xs[b]-xs[a],uz=zs[b]-zs[a],vx=xs[c]-xs[a],vz=zs[c]-zs[a];
    const det=ux*vz-uz*vx;if(Math.abs(det)<.0001)continue;
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      const dx=x-xs[a],dz=z-zs[a];
      const u=(dx*vz-dz*vx)/det,v=(ux*dz-uz*dx)/det;
      if(u<0||v<0||u+v>1)continue;
      const o=4*(z*width+x),y=ay+u*(by-ay)+v*(cy-ay);
      levels[o]=Math.max(levels[o],Math.round(y*127.5));levels[o+1]=255;levels[o+3]=255;
    }
  }
  const tex=new T.DataTexture(levels,width,height);
  tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
}

const contactScene=new T.Scene(), contactCamera=new T.Camera();
const rainEvent = `
attribute vec4 eventSeed;
uniform float uTime,uCarX;
uniform sampler2D uWetness;
uniform vec4 uWaterBounds;
vec2 hashPair(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.xx+q.yz)*q.zy);
}
uniform sampler2D uParkedRoof,uHatchRoof;
uniform vec4 uParkedBounds,uHatchBounds;
float measuredHeight(sampler2D heights,vec4 bounds,vec2 pos,float estimate){
 vec2 uv=(pos-bounds.xy)/bounds.zw;
 vec2 rg=texture2D(heights,uv).rg;
 float y=clamp(2.*rg.r/max(.001,rg.g),estimate-.19,estimate+.19);
 return mix(estimate,y,smoothstep(.32,.83,rg.g));
}
struct Hit { vec3 pos; float age; float kind; float pool; float energy; };
Hit getHit(float next){
 float rate=.79+.66*eventSeed.w;
 float timer=uTime*rate+eventSeed.z;
 float cycle=floor(timer)+next;
 float age=(fract(timer)-next)/rate;
 vec2 jitter=hashPair(eventSeed.xy+cycle*vec2(7.13,13.71));
 vec2 xz=uWaterBounds.xy+(eventSeed.xy+jitter)*uWaterBounds.zw/vec2(108.,80.);
 float along=xz.y+.061*xz.x;
 float kind=0.;
 float top=along<-.81?.035:-.105;
 if(along < -3.02)kind=4.;
 if(xz.x>-2.17 && xz.x<.44 && along>-3.04 && along < -1.60){
   top=1.56-.37*along;kind=3.;
 }
 if(xz.x>-1.22 && xz.x<3.40 && along>-.76 && along<.94){
   float cabin=min(min(.70+.75*xz.x,3.68-1.04*xz.x),min(1.96-.92*along,1.85+.98*along));
   top=measuredHeight(uParkedRoof,uParkedBounds,vec2(xz.x,along),max(.78,min(1.34,cabin)));kind=1.;
 }
 float localX=xz.x-(uCarX+5.7*age);
 if(localX>-2.04 && localX<1.80 && abs(xz.y-4.35)<.78){
   float cabin=min(1.36,min(1.60+1.07*localX,3.16-1.30*localX));
   top=measuredHeight(uHatchRoof,uHatchBounds,vec2(localX,xz.y),max(.69,cabin));kind=2.;
   if(age>0.)xz.x-=min(age,.75)*5.7;
 }
 float pool=texture2D(uWetness,(xz-uWaterBounds.xy)/uWaterBounds.zw).r;
 return Hit(vec3(xz.x,top,xz.y),age,kind,kind<.5?pool:0.,.46+.53*jitter.x);
}
vec3 rainLight(vec3 p){
 float neon=exp(-.48*length(p-vec3(1.,2.58,-2.1)));
 float lamp=exp(-dot((p.xz-vec2(3.08,-1.4))*vec2(.91,.74),(p.xz-vec2(3.08,-1.4))*vec2(.91,.74)));
 float beam=exp(-pow(abs(p.z-4.25)/1.1,2.)-pow(abs(p.x-uCarX+3.0)/2.4,2.)-pow(abs(p.y-.4)/.55,2.));
 return vec3(.39,.43,.56)+neon*vec3(.88,.08,.46)+lamp*vec3(1.1,.72,.31)+beam*vec3(1.,.80,.47);
}`;
function makeSurfaceRain(){
  const rng=random(44829), seeds=[];
  for(let z=0;z<80;z++)for(let x=0;x<108;x++)seeds.push(x,z,rng(),rng());
  const instances=new T.InstancedBufferAttribute(new Float32Array(seeds),4);
  const uniforms={uTime:clock,uCarX:carX,uWaterBounds:surfaceUniforms.uWaterBounds,
    uWetness:surfaceUniforms.uWetness,uParkedRoof:parkedHeights,uHatchRoof:hatchHeights,
    uParkedBounds:{value:parkedBounds},uHatchBounds:{value:hatchBounds},px:dropResolution};
  function geometry(vertices){
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('eventSeed',instances);
    g.instanceCount=instances.count;return g;
  }
  const waveGeo=geometry([-1,-1,0,1,-1,0,1,1,0,-1,1,0]);waveGeo.setIndex([0,1,2,0,2,3]);
  const waveMat=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,transparent:true,
    blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    vertexShader:rainEvent+`
    varying vec2 offset;
    varying float radius,width,amplitude,depth,orientation;
    void main(){
     Hit h=getHit(0.);
     depth=h.pool;orientation=6.28318*eventSeed.z;
     float life=h.kind<.5?mix(.19,.81,depth):.19;
     if(h.age>=life || h.kind>=3.){gl_Position=vec4(2.,2.,0.,1.);return;}
     float a=h.age/life;
     float speed=h.kind<.5?mix(.26,.53,depth):.36;
     radius=.012+speed*h.age*(.83+.29*h.energy);
     width=mix(.019,.031,a);
     amplitude=(1.-a)*(1.-.42*a)*h.energy*smoothstep(0.,.040,h.age)*mix(.72,1.21,depth);
     offset=position.xy*(radius+.058);
     vec2 uv=(h.pos.xz+offset-uWaterBounds.xy)/uWaterBounds.zw;
     gl_Position=vec4(uv*2.-1.,0.,1.);
    }`,fragmentShader:`
    varying vec2 offset;
    varying float radius,width,amplitude,depth,orientation;
    float crest(float x){return x*exp(-x*x*1.4);}
    void main(){
     vec2 direction=offset/max(.001,length(offset));
     float asymmetry=dot(direction,vec2(cos(orientation),sin(orientation)));
     float d=length(offset)*(1.+.027*asymmetry),q=(d-radius)/width;
     float slope=(crest(q)*2.7+.86*depth*crest(q+2.95))*amplitude;
     vec2 n=direction*slope*(.74+.26*asymmetry);
     gl_FragColor=vec4(max(0.,n.x),max(0.,-n.x),max(0.,n.y),max(0.,-n.y));
    }`});
  const rings=new T.Mesh(waveGeo,waveMat);rings.frustumCulled=false;contactScene.add(rings);

  const lineMat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:rainEvent+`
    varying vec3 tint;varying float alpha;
    void main(){
     Hit h=getHit(1.);float speed=6.8+3.4*h.energy;
     float height=-h.age*speed;
     float tail=position.x*(.042+.147*h.energy*h.energy);
     vec3 p=h.pos+(height+tail)*vec3(.058,1.,.018);
     tint=rainLight(p);
     alpha=(.11+.24*h.energy*h.energy)*(.42+.58*position.x)*(1.-smoothstep(7.8,8.6,height));
     if(h.kind>3.5)alpha=0.;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,fragmentShader:'varying vec3 tint;varying float alpha;void main(){gl_FragColor=vec4(tint,alpha);}'});
  const rain=new T.LineSegments(geometry([0,0,0,1,0,0]),lineMat);rain.frustumCulled=false;rain.renderOrder=5;scene.add(rain);

  // Three rebound beads and a short, low crown at the point of contact.
  const sprayMat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:rainEvent+`
    uniform float px;varying vec3 tint;varying float alpha,foot;
    void main(){
     Hit h=getHit(0.);
     float strand=position.x;foot=step(2.5,strand);
     vec2 k=hashPair(eventSeed.xy+vec2(36.7*strand,eventSeed.w*128.));
     float life=mix(.085,.183,k.x)*mix(.82,1.2,h.pool);
     if(foot>.5)life=.075;
     if(h.age>life || h.kind>3.5){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;return;}
     float a=h.age/life,angle=k.y*6.283185;
     float lift=(.029+.083*k.x)*(h.kind<.5?mix(.72,1.35,h.pool):1.08)*4.*a*(1.-a);
     float span=(.035+.084*k.y)*a;
     vec3 p=h.pos+vec3(cos(angle)*span,lift+.006,sin(angle)*span)*(1.-foot);
     p.y+=h.kind<.5?.008:.020;
     tint=rainLight(p)+vec3(.06,.05,.05);
     float intensity=(.31+.52*h.energy)*(h.kind<.5?mix(.85,1.29,h.pool):1.23);
     alpha=intensity*(1.-a)*smoothstep(0.,.075,a);
     gl_PointSize=px*mix(1.25+1.49*k.x,3.2+3.1*a,foot);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,fragmentShader:`
    varying vec3 tint;varying float alpha,foot;
    void main(){vec2 q=(gl_PointCoord-.5)*2.;float d=dot(q,q);
     float bead=exp(-d*2.4)*(1.-smoothstep(.57,1.,d));
     float crown=exp(-4.*abs(length(q*vec2(1.,1.7))-.57));
     gl_FragColor=vec4(tint,alpha*mix(bead,.70*crown,foot));
    }`});
  const spray=new T.Points(geometry([0,0,0,1,0,0,2,0,0,3,0,0]),sprayMat);
  spray.frustumCulled=false;spray.renderOrder=4;scene.add(spray);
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
 const mat=new T.ShaderMaterial({depthWrite:false,transparent:true,uniforms:{uTime:clock,uCarX:carX,uWetness:surfaceUniforms.uWetness,uWaterBounds:surfaceUniforms.uWaterBounds,px:{value:1}},vertexShader:`
 attribute vec4 aSeed;uniform float uTime,uCarX,px;uniform vec4 uWaterBounds;uniform sampler2D uWetness;varying float alpha;varying vec3 tint;
 void main(){
 float t=fract(uTime*`+(spray?'1.6':'.49')+`+aSeed.x);
 vec3 p;`+(spray?`
 float side=aSeed.y>.5?1.:-1.;
 float axle=mix(-1.30,1.35,step(.53,aSeed.z));
 vec2 contact=vec2(uCarX+5.7*t/1.6+axle,4.25+side*.76);
 float puddle=texture2D(uWetness,(contact-uWaterBounds.xy)/uWaterBounds.zw).r;
 p=vec3(uCarX+axle+(.98+1.34*aSeed.w+1.11*puddle)*t,
        -.085+4.*t*(1.-t)*(.041+.15*aSeed.w)*(.66+.82*puddle),
        4.25+side*(.75+t*(.34+.56*aSeed.w+.28*puddle)));
 tint=mix(vec3(.38,.37,.43),vec3(.72,.39,.56),smoothstep(.3,2.,p.x-uCarX));float mist=step(.66,fract(aSeed.w*8.91));alpha=(1.-t)*(.27+.45*puddle)*mix(1.45,.44,mist);
 gl_PointSize=px*mix(1.6+2.*aSeed.z,5.+13.*t,mist);`:`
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
  hatchHeights.value=makeRoofHeights(g.attributes.position.array,g.index.array,hatchBounds,0);
  const image=await loadImage(SCENE_DATA.carPhoto);
  const tex=new T.Texture(image);tex.needsUpdate=true;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...surfaceUniforms,photo:{value:tex},uTime:clock,uCarX:carX},vertexShader:`
  varying vec2 vUv;varying vec3 wp;
  void main(){vUv=uv;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:`uniform sampler2D photo;uniform float uTime,uCarX;varying vec2 vUv;varying vec3 wp;
  `+surfaceLookup+vehicleWater+`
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
   vec3 local=wp-vec3(uCarX,0.,4.25);
   float side=smoothstep(.39,.73,local.z)*smoothstep(.62,.86,wp.y);
   float windshield=smoothstep(-1.20,-.92,local.x)*(1.-smoothstep(-.44,-.24,local.x))*smoothstep(.72,.94,wp.y);
   vec2 panel=mix(local.xz,vec2(local.z,-wp.y*1.27),windshield);
   panel=mix(panel,vec2(local.x,-wp.y),side);
   c=wetPanels(photo,uv,c,panel,max(side,windshield),smoothstep(.53,.72,wp.y),wp,uTime,impactSlope(wp.xz));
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
 dropResolution.value=s/800;renderer.setSize(s,s,false);targetA.setSize(s,s);targetB.setSize(s,s);
 if(beams)beams.uniforms.px.value=s/800;if(smoke)smoke.uniforms.px.value=s/800;if(spray)spray.uniforms.px.value=s/800;
}
function render() {
 const frame=Math.min(49,Math.max(0,state.look*2));
 const p=sampleCam(frame);
 const [right,down]=axes(p);
 const center=right.clone().multiplyScalar((400-p[3])/p[2]).addScaledVector(down,(400-p[4])/p[2]);
 const tilted=[...p];tilted[1]+=state.elevation;
 const direction=axes(tilted)[2];surfaceUniforms.uEye.value.copy(direction);
 const half=400/p[2]/(1.025*state.zoom);
 Object.assign(camera,{left:-half,right:half,top:half,bottom:-half});camera.updateProjectionMatrix();
 camera.position.copy(center).addScaledVector(direction,35);camera.lookAt(center);camera.updateMatrixWorld(true);
 clock.value=state.time;
 carX.value=state.time>=5.6&&state.time<=11.15?-.266-(state.time-8.25)*5.7:100;
 car.position.x=carX.value;car.visible=Math.abs(carX.value)<15;
 let i=0;while(i<frames.length-2 && frames[i+1]<frame)i++;
 let w=(frame-frames[i])/(frames[i+1]-frames[i]);w=Math.max(0,Math.min(1,w));w=w*w*(3-2*w);
 parkedHeights.value=views[i].userData.roof;
 renderer.setClearColor(0x000000,0);renderer.setRenderTarget(impactTarget);renderer.render(contactScene,contactCamera);
 renderer.setClearColor(0x080811,0);
 views[i].visible=true;renderer.setRenderTarget(targetA);renderer.render(scene,camera);views[i].visible=false;
 if(w>.0001){
  parkedHeights.value=views[i+1].userData.roof;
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
 makeSurfaceRain();beams=headlightMist();smoke=puffCloud(32,false);spray=puffCloud(1580,true);
 const [meshes,vehicle]=await Promise.all([Promise.all(frames.map(makeView)),makeCar()]);
 views.push(...meshes);car=vehicle;resize();render();
 document.querySelector('#loading').hidden=true;setPlaying(true);showControls();
 previous=performance.now();requestAnimationFrame(animate);
 // The same deterministic renderer drives both the interactive piece and the exported film.
 window.rainScene={renderAt(t,size){offscreen=true;if(size&&canvas.width!==size)resize(size);state.time=t;state.look=t;state.manual=false;state.elevation=0;state.zoom=1;render();},state};
}
start().catch(error=>{document.querySelector('#loading').textContent='场景载入失败，请用支持 WebGL 2 的浏览器重新打开。';console.error(error);});
