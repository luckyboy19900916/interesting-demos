import { getPuddleRadii, packSmoothPuddleVertsFloat32, SMOOTH_VERTEX_COUNT } from './puddle-geometry.js';

const VERTEX = `#version 300 es
precision highp float;
out vec2 vUV;
void main(){
  vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  vUV=vec2(p.x,1.-p.y); gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 fragColor;
uniform sampler2D uRain,uLantern,uStone,uNormal,uTraveler,uBoat,uManta;
uniform vec2 uResolution;
uniform float uTime,uWorld,uFocus,uExpand,uDepth,uZoom,uSweep,uSeq,uTransition,uReduced,uCarry,uFrame,uTravelerAlpha,uCrossfade;
uniform vec2 uTravelerPos;
uniform vec4 uPuddleMetrics; // rx, ry, cy, steadyTopY
uniform vec4 uStage; // horizonY, art centre x, art scale, traveler px
uniform vec2 uPuddleVerts[${SMOOTH_VERTEX_COUNT}];
uniform vec4 uRipples[12];
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
// Pixel distances keep the damp halo and meniscus independent of aspect/DPR.
float sdPolygon(vec2 p){
  float d=1e6; bool inside=false;
  for(int i=0,j=${SMOOTH_VERTEX_COUNT - 1};i<${SMOOTH_VERTEX_COUNT};j=i++){
    vec2 a=uPuddleVerts[j],b=uPuddleVerts[i],e=(b-a)*uResolution,w=(p-a)*uResolution;
    vec2 q=w-e*clamp(dot(w,e)/dot(e,e),0.,1.); d=min(d,dot(q,q));
    if((a.y>p.y)!=(b.y>p.y)){
      if(p.x<a.x+(p.y-a.y)*(b.x-a.x)/(b.y-a.y)) inside=!inside;
    }
  }
  return sqrt(d)*(inside?-1.:1.);
}
vec3 worldTex(vec2 p,float world){
  p=clamp(p,vec2(.001),vec2(.999));
  return mix(texture(uRain,p).rgb,texture(uLantern,p).rgb,world);
}
vec4 sprite(sampler2D tex,vec2 p,vec2 center,vec2 size, bool invert){
  vec2 q=(p-center)/size+.5;
  if(any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1)))) return vec4(0);
  if(invert) q.y=1.-q.y;
  return texture(tex,q);
}
vec3 over(vec3 base,vec4 s,float opacity){return mix(base,s.rgb,s.a*opacity);}
vec4 traveler(vec2 p,vec2 foot,float size,bool inverted){
  vec2 q=(p-foot)*uResolution/size+vec2(.5,118./128.);
  if(inverted) q.y=118./128.-(p.y-foot.y)*uResolution.y/size;
  if(any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1)))) return vec4(0);
  q.x=(q.x+uFrame)*.25;
  return texture(uTraveler,q);
}
void main(){
  float aspect=uResolution.x/uResolution.y;
  float horizon=uStage.x,scale=uStage.z;
  vec2 p=(vUV-vec2(.5,.83))/uZoom+vec2(.5,.83);
  vec2 wp=vec2((p.x-.5)*uResolution.x/scale+uStage.y,480.+(p.y-horizon)*uResolution.y/scale)/vec2(1280.,560.);
  float world=uWorld;
  if(uReduced>.5 && uTransition>.5) world=uCrossfade;
  vec3 color=worldTex(wp,world);
  float ground=smoothstep(horizon+24.*scale/uResolution.y,horizon+72.*scale/uResolution.y,p.y);
  float floorDepth=max(0.,(p.y-horizon)/(1.-horizon));
  float perspective=.48+.88*floorDepth;
  vec2 stoneUV=vec2((p.x-.5)*uResolution.x/perspective,log(1.+floorDepth*2.2)*uResolution.y*(1.-horizon)*1.35)/vec2(512.,256.)/max(.55,scale*.85);
  vec3 albedo=texture(uStone,stoneUV).rgb;
  vec3 normal=normalize(texture(uNormal,stoneUV).rgb*2.-1.);
  vec3 cool=mix(vec3(.24,.43,.66),vec3(.55,.20,.13),world);
  vec3 warm=mix(vec3(.93,.55,.23),vec3(1.,.56,.19),world);
  float spec=pow(max(dot(normal,normalize(vec3(.3,.7,1.8))),0.),24.);
  float lamps=exp(-pow((p.x-.18)*6.,2.))+exp(-pow((p.x-.84)*6.,2.));
  vec3 stone=albedo*(.49+cool*.55)+spec*(cool*.17+warm*lamps*.19);
  stone+=warm*lamps*.018*(.65+.35*sin(stoneUV.y*37.+normal.x*3.));
  color=mix(color,stone,ground);
  // The 96-edge contour is the costliest term: run it only beside the puddle.
  vec2 away=max(abs(p-vec2(.5,uPuddleMetrics.z))-uPuddleMetrics.xy,0.)*uResolution;
  float sd=dot(away,away)>2304.?length(away):sdPolygon(p);
  // Rain settles between the cobbles, so the lip is a few px rough. Hit-testing
  // keeps the smooth contour.
  sd+=clamp((dot(albedo,vec3(.3333))-.30)*22.,-3.5,3.5);
  float aa=clamp(fwidth(sd),.65,2.);
  float water=1.-smoothstep(-aa,aa,sd);
  vec2 refract=vec2(0); float crest=0.;
  if(sd<4.) for(int i=0;i<12;i++){
    float age=uTime-uRipples[i].z;
    vec2 delta=(p-uRipples[i].xy)*uResolution*vec2(1.,2.6)/max(uResolution.x,480.);
    float dist=length(delta),radius=age*.075;
    float envelope=exp(-pow((dist-radius)*100.,2.))*exp(-age*1.45)*step(0.,age)*uRipples[i].w;
    float wave=sin((dist-radius)*530.);
    refract+=delta/max(dist,.001)*envelope*wave*.009;
    crest+=envelope*max(wave,0.)*.15;
  }
  refract+=vec2(sin(p.y*170.+uTime*.65),cos(p.x*80.-uTime*.6))*.00085;
  float focusNear=max(-uFocus,0.),focusFar=max(uFocus,0.);
  // Fit the opposite street across the portal independently of the world crop,
  // adapting smoothly to both desktop and aspect-compensated portrait puddles.
  float puddleTop=uPuddleMetrics.z-uPuddleMetrics.y;
  float puddleSpanY=max(.04,2.*uPuddleMetrics.y);
  float puddleSpanX=max(.20,2.*uPuddleMetrics.x);
  float waterDepth=sat((p.y-puddleTop)/puddleSpanY);
  float reflectionY=.86-waterDepth*.72+focusNear*.06-focusFar*.07;
  // Mirrored left to right, so the pagoda and lighthouse stay clear of the
  // child's own reflection instead of showing through it.
  float reflectionX=.5-(p.x-.5)/puddleSpanX*clamp(aspect*1.7,.74,1.);
  vec2 reflectionUV=vec2(reflectionX,reflectionY)+refract*vec2(1.,3.);
  vec3 reflected=worldTex(reflectionUV,1.-world)*mix(1.06,.90,waterDepth);
  float fresnel=pow(1.-waterDepth,4.);
  reflected+=mix(vec3(.035,.050,.065),vec3(.06,.045,.025),world)*fresnel;
  // Water gets deeper immediately inside the lip; retain street detail below it.
  reflected*=1.-.22*exp(-max(-sd,0.)/6.);
  reflected+=crest*vec3(.45,.65,.75);
  float puddlePxH=uPuddleMetrics.y*uResolution.y;
  float boatX=.35+.016*sin(uTime*.31);
  float boatPx=min(max(76.*min(scale,1.25),.08*uResolution.x),puddlePxH*1.25);
  vec2 boatSize=vec2(boatPx)/uResolution;
  vec4 boat=sprite(uBoat,p+refract,vec2(boatX,uPuddleMetrics.z+.001),boatSize,true);
  reflected=over(reflected,boat,focusNear*.94);
  reflected+=vec3(.29,.15,.035)*exp(-length((p-vec2(boatX,uPuddleMetrics.z+.001))*vec2(10.,35.)))*focusNear;
  float mantaX=.64+.055*sin(uTime*.18);
  float mantaPxW=min(.20*uResolution.x,puddlePxH*1.55/.625);
  vec2 mantaSize=vec2(mantaPxW/uResolution.x,mantaPxW*.625/uResolution.y);
  vec4 manta=sprite(uManta,p+refract,vec2(mantaX,uPuddleMetrics.z-.001),mantaSize,true);
  reflected=over(reflected,manta,focusFar*.95);
  // A carried sky creature is also physically reflected in the portal surface.
  float glide=.5+.19*sin(uTime*.085);
  if(uCarry>1.5){
    reflected=over(reflected,sprite(uManta,p+refract,vec2(glide,uPuddleMetrics.z+.015),mantaSize,true),.64);
  }
  float shoreNoise=.5+.5*sin(p.x*73.+sin(p.y*89.)*1.7);
  float damp=1.-smoothstep(0.,mix(16.,24.,shoreNoise),max(sd,0.));
  color*=1.-.32*damp*(1.-water);
  // The other world's light spills onto the wet stones around it.
  float ring=length((p-vec2(.5,uPuddleMetrics.z))/uPuddleMetrics.xy);
  float spill=exp(-max(ring-.9,0.)*2.4)*ground*(.88+.12*sin(uTime*.9));
  color+=(albedo*1.5+spec*.9+.04)*spill*mix(vec3(.95,.40,.13),vec3(.12,.36,.60),world);
  color=mix(color,reflected,water);
  float meniscusWidth=mix(.55,1.15,shoreNoise);
  float rim=exp(-pow((sd+.25)/meniscusWidth,2.))*.19;
  color+=rim*mix(vec3(.36,.59,.72),vec3(.82,.56,.31),world);
  // Quiet, diegetic invitations on the two shore edges.
  float glintY=uPuddleMetrics.z-uPuddleMetrics.y*.32;
  float glint=(exp(-length((p-vec2(.28,glintY))*vec2(90.,180.)))+exp(-length((p-vec2(.72,glintY-.006))*vec2(90.,180.))));
  color+=glint*vec3(.52,.65,.61)*(.42+.16*sin(uTime*1.4));
  if(uCarry>.5 && uCarry<1.5){
    for(int i=0;i<2;i++){
      float bx=.46+float(i)*.115+.014*sin(uTime*.22+float(i)*2.);
      float by=horizon-(88.+float(i)*22.)*scale/uResolution.y+sin(uTime*.9+float(i))*.002;
      vec2 sz=vec2(clamp(62.*scale,40.,84.))/uResolution;
      vec2 center=vec2(bx,by)-(vec2(0.,84./128.-.5)*sz);
      color=over(color,sprite(uBoat,p,center,sz,false),1.);
      vec2 glowD=(p-vec2(bx,by+.025))*vec2(12.,22.);
      color+=exp(-dot(glowD,glowD))*vec3(.09,.043,.009);
      color=over(color,sprite(uBoat,p,vec2(bx,by+sz.y*.22),sz*vec2(1.,.55),true),.15);
      color+=exp(-length((p-vec2(bx,horizon+.085))*vec2(16.,13.)))*vec3(.026,.012,.003);
    }
  }
  if(uCarry>1.5){
    vec2 size=vec2(min(250.*scale/uResolution.x,.32),0.); size.y=size.x*aspect*.625;
    vec2 center=vec2(glide,.26+.045*sin(uTime*.13));
    color+=exp(-length((p-center)/size)*3.)*vec3(.035,.085,.09);
    color=over(color,sprite(uManta,p,center-vec2(.14,-.065),size*.44,false),.36);
    color=over(color,sprite(uManta,p,center,size,false),.92);
  }
  float spriteSize=uStage.w;
  vec2 foot=uTravelerPos;
  float bob=sin(uTime*1.6)*.75*(1.-uReduced);
  vec2 shadow=(p-foot)*uResolution/vec2(spriteSize*.23,spriteSize*.035);
  color*=1.-exp(-dot(shadow,shadow))*uTravelerAlpha*.47;
  color=over(color,traveler(p+refract,vec2(foot.x,max(foot.y,uPuddleMetrics.w+.011)),spriteSize,true),water*.30*uTravelerAlpha);
  foot.y+=bob/uResolution.y;
  color=over(color,traveler(p,foot,spriteSize,false),uTravelerAlpha);
  // A continuous submerged volume, rather than a screen-covering flash.
  if(uDepth>.001){
    vec2 q=vUV;
    vec3 deep=mix(vec3(.05,.27,.36),vec3(.016,.055,.14),smoothstep(0.,1.,q.y));
    float shafts=pow(.5+.5*sin(q.x*27.+sin(q.y*5.+uTime*.5)*1.5+uTime*.22),8.);
    shafts+=pow(.5+.5*sin(q.x*47.-q.y*7.+uTime*.31),16.)*.4;
    deep+=vec3(.09,.26,.28)*shafts*(1.-q.y)*.8;
    vec2 ceiling=vec2(q.x+sin(q.y*25.+uTime)*.008,1.-q.y*1.7);
    float ceilingWorld=1.-world;
    if(uSeq>.64 && uSeq<.78){
      float origin=uSeq>=.70?1.-uWorld:uWorld;
      float front=q.y-(uSweep*1.45-.22)+sin(q.x*12.+uTime)*.014;
      ceilingWorld=mix(1.-origin,origin,1.-smoothstep(-.035,.035,front));
    }
    deep+=worldTex(ceiling,ceilingWorld)*exp(-q.y*3.6)*.80;
    deep+=mix(vec3(.04,.12,.18),vec3(.30,.13,.05),ceilingWorld)*exp(-q.y*2.6)*.55;
    float caustic=pow(max(0.,sin(q.x*36.+sin(q.y*21.+uTime)*2.)*sin(q.y*32.-uTime*.7+sin(q.x*18.))),6.);
    deep+=caustic*vec3(.035,.10,.11)*(1.-q.y*.6);
    for(int i=0;i<3;i++){
      float fi=float(i);
      vec2 center=vec2(fract(.22+fi*.39+uTime*(.015+fi*.003))*1.5-.25,.35+fi*.19+.035*sin(uTime*.3+fi));
      vec2 size=vec2(.30-fi*.055,(.30-fi*.055)*aspect*.625);
      deep=over(deep,sprite(uManta,q,center,size,false),.46-fi*.10);
    }
    // The child sinks through the light and turns one slow somersault.
    float there=smoothstep(.30,.40,uSeq)*(1.-smoothstep(.78,.88,uSeq));
    if(there>.001){
      float turn=smoothstep(.40,.76,uSeq)*6.283185,kidPx=uStage.w*1.35;
      vec2 at=vec2(.5+.018*sin(uTime*1.1),mix(.34,.52,smoothstep(.32,.76,uSeq)));
      vec2 d=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*((q-at)*uResolution);
      deep+=exp(-dot(d,d)/(kidPx*kidPx*.5))*vec3(.16,.22,.17)*there;
      vec4 kid=traveler((d-vec2(0.,kidPx*.422)*1.)/uResolution*(uStage.w/kidPx),vec2(0.),uStage.w,false);
      kid.rgb=mix(kid.rgb,kid.rgb*vec3(.62,.95,1.02)+vec3(0.,.02,.04),.45);
      deep=over(deep,kid,there);
    }
    float submerged=smoothstep(.12,.78,uDepth);
    color=mix(color,deep,submerged);
    if(uSeq>.64 && uSeq<.80){
      float sweep=uSweep*1.45-.22;
      float wave=q.y-sweep+sin(q.x*12.+uTime)*.014;
      color+=exp(-abs(wave)*80.)*vec3(.10,.22,.23);
      color+=exp(-abs(wave)*24.)*vec3(.045,.035,.07);
    }
  }
  if(uReduced>.5 && uTransition>.5) color+=sin(uSeq*3.141593)*vec3(.018,.016,.012);
  float vignette=1.-.17*pow(length((vUV-.5)*vec2(1.,.8)),1.6);
  color*=vignette;
  color+=(hash(gl_FragCoord.xy)-.5)/255.;
  fragColor=vec4(color,1.);
}`;

const PARTICLE_VERTEX=`#version 300 es
precision highp float;
layout(location=0) in vec4 aSeed;
out vec2 vLocal;
out float vAlpha;
out vec3 vColor;
uniform vec2 uResolution;
uniform float uTime,uWorld,uDepth,uSeq,uReduced,uTransition;
void main(){
  vec2 corner=vec2(float((gl_VertexID==1||gl_VertexID==2||gl_VertexID==4)?1:0),float((gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)?1:0))-.5;
  float t=uTime*(1.-uReduced);
  vec2 pos; vec2 size;
  float kind=aSeed.w;
  vAlpha=.0;vColor=vec3(.64,.77,.84);
  if(kind<.5){
    if(uWorld<.5){
      pos=vec2(fract(aSeed.x-t*(.035+aSeed.z*.025)),fract(aSeed.y+t*(.35+aSeed.z*.25)));
      size=vec2(.65,12.+aSeed.z*19.); vAlpha=(.06+aSeed.z*.12)*(1.-uDepth)*(1.-uReduced);
      vColor=mix(vec3(.47,.65,.76),vec3(.98,.73,.36),pow(abs(pos.x-.5)*2.,2.));
    }else{
      pos=vec2(fract(aSeed.x+sin(t*.16+aSeed.y*15.)*.025),fract(aSeed.y-t*(.012+aSeed.z*.013)));
      size=vec2(1.5+aSeed.z*2.7);vAlpha=(.18+.15*sin(t*.7+aSeed.x*22.))*(1.-uDepth);
      vColor=vec3(1.,.62,.22);
    }
  }else if(kind<1.5){
    pos=vec2(aSeed.x+sin(t*.5+aSeed.y*12.)*.015,fract(aSeed.y-t*(.055+aSeed.z*.045)));
    size=vec2(2.+aSeed.z*7.);vAlpha=uDepth*.31;vColor=vec3(.32,.81,.88);
  }else{
    float age=(uSeq-.18)*4.2;
    float angle=aSeed.x*6.283185;
    pos=vec2(.5,.83)+vec2(cos(angle)*age*(.1+aSeed.z*.15),-sin(aSeed.y*3.14159)*age*.5+age*age*.42);
    size=vec2(1.6,3.7);vAlpha=step(0.,age)*(1.-smoothstep(.15,.65,age))*uTransition*(1.-uReduced);vColor=vec3(.62,.86,.9);
  }
  vec2 offset=corner*size/uResolution;
  if(kind<.5&&uWorld<.5) offset.x-=offset.y*.24*uResolution.y/uResolution.x;
  vec2 p=pos+offset;
  gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);vLocal=corner*2.;
}`;
const PARTICLE_FRAGMENT=`#version 300 es
precision highp float;
in vec2 vLocal;in float vAlpha;in vec3 vColor;out vec4 fragColor;
void main(){float a=1.-smoothstep(.1,1.,length(vLocal));fragColor=vec4(vColor,a*vAlpha);}`;

function compileProgram(gl, vertex, fragment) {
  const program=gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type); gl.shaderSource(shader,source); gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) { const log=gl.getShaderInfoLog(shader); gl.deleteShader(shader); throw new Error(log); }
    gl.attachShader(program,shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
}
function uniforms(gl, program, names) {
  const out={}; for(const name of names.split(' ')) out[name]=gl.getUniformLocation(program,name); return out;
}
/**
 * Where the painted street sits. Landscape keeps the centred full-bleed crop.
 * Portrait raises the horizon (more ground, larger puddle) and slides the crop
 * to the lamp, stall and pagoda: a centred crop shows nothing but open water.
 */
export function getStageLayout(width, height, out = [0, 0, 0, 0]) {
  const aspect=width/Math.max(1,height);
  const portrait=Math.max(0,Math.min(1,(1-aspect)/.54));
  const horizon=.67-.125*portrait;
  const scale=Math.max(width/1280,horizon*height/480);
  out[0]=horizon;
  out[1]=640-128*portrait;
  out[2]=scale;
  out[3]=Math.max(78,Math.min(144,115*scale))*(1+.22*portrait);
  return out;
}
async function loadTexture(gl, path, repeat) {
  const image=new Image(); image.src=new URL(path,import.meta.url).href; await image.decode();
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
  return tex;
}

export async function createRenderer(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
  if(!gl) throw new Error('此处的水面需要 WebGL 2。请在支持硬件加速的现代浏览器中打开《渡影》。');
  const program=compileProgram(gl,VERTEX,FRAGMENT);
  const particles=compileProgram(gl,PARTICLE_VERTEX,PARTICLE_FRAGMENT);
  const u=uniforms(gl,program,'uResolution uTime uWorld uFocus uExpand uDepth uZoom uSweep uSeq uTransition uReduced uCarry uFrame uTravelerPos uTravelerAlpha uCrossfade uPuddleMetrics uStage uPuddleVerts[0] uRipples[0]');
  const pu=uniforms(gl,particles,'uResolution uTime uWorld uDepth uSeq uReduced uTransition');
  const files=['harbor-world.webp','lantern-world.webp','cobblestone-albedo.webp','cobblestone-normal.png','traveler-sheet.png','origami-boat.png','luminous-manta.png'];
  const textures=await Promise.all(files.map((name,i)=>loadTexture(gl,`./assets/${name}`,i===2||i===3)));
  gl.useProgram(program);
  ['uRain','uLantern','uStone','uNormal','uTraveler','uBoat','uManta'].forEach((name,i)=>gl.uniform1i(gl.getUniformLocation(program,name),i));
  const verts=new Float32Array(SMOOTH_VERTEX_COUNT*2);
  const metrics={rx:.31,ry:.086,cy:.83,steadyTopY:.744};
  const stage=[0,0,0,0];
  const ripples=new Float32Array(12*4); for(let i=0;i<12;i++) ripples[i*4+2]=-100;
  let rippleIndex=0;
  // Static, deterministic seeds. All motion is evaluated by the GPU.
  const count=280,seeds=new Float32Array(count*4);
  let seed=4017;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<count;i++) { seeds[i*4]=random();seeds[i*4+1]=random();seeds[i*4+2]=random();seeds[i*4+3]=i<190?0:i<248?1:2; }
  const vao=gl.createVertexArray(),buffer=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,seeds,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);gl.vertexAttribDivisor(0,1);gl.bindVertexArray(null);
  let width=1,height=1,dpr=1,dprCap=2;
  function resize(){width=canvas.clientWidth;height=canvas.clientHeight;dpr=Math.min(window.devicePixelRatio||1,dprCap);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);gl.viewport(0,0,canvas.width,canvas.height);}
  /** One step down in sharpness for a GPU that cannot keep up. */
  function soften(){if(dpr<=1.25)return false;dprCap=Math.max(1.25,dpr-.5);resize();return true;}
  function ripple(x,y,time,intensity=.6){const i=rippleIndex*4;ripples[i]=x;ripples[i+1]=y;ripples[i+2]=time;ripples[i+3]=intensity;rippleIndex=(rippleIndex+1)%12;}
  function clearRipples(){for(let i=0;i<12;i++) ripples[i*4+2]=-100;}
  function render(state,time,expand,focus){
    const world=state.world==='lantern'?1:0;
    const reduced=state.reducedMotion?1:0;
    gl.disable(gl.BLEND);gl.useProgram(program);gl.bindVertexArray(null);
    for(let i=0;i<textures.length;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[i]);}
    const viewAspect=width/Math.max(1,height);
    getPuddleRadii(expand,viewAspect,metrics);
    packSmoothPuddleVertsFloat32(expand,verts,viewAspect);
    gl.uniform4f(u.uPuddleMetrics,metrics.rx,metrics.ry,metrics.cy,metrics.steadyTopY);
    getStageLayout(width,height,stage);gl.uniform4f(u.uStage,stage[0],stage[1],stage[2],stage[3]);
    gl.uniform2fv(u['uPuddleVerts[0]'],verts);gl.uniform4fv(u['uRipples[0]'],ripples);
    gl.uniform2f(u.uResolution,width,height);gl.uniform1f(u.uTime,reduced?0:time);gl.uniform1f(u.uWorld,world);
    gl.uniform1f(u.uFocus,focus);gl.uniform1f(u.uExpand,expand);gl.uniform1f(u.uDepth,state.diveDepth);
    gl.uniform1f(u.uZoom,state.cameraZoom);gl.uniform1f(u.uSweep,state.flipSweep);gl.uniform1f(u.uSeq,state.seq);
    gl.uniform1f(u.uTransition,state.transitioning?1:0);gl.uniform1f(u.uReduced,reduced);
    gl.uniform1f(u.uCarry,state.discovery==='near'?1:state.discovery==='far'?2:0);
    gl.uniform1f(u.uFrame,state.phase==='approach'?2:state.phase==='enter'||state.phase==='underwater'||state.phase==='flip'?3:reduced?0:Math.floor(time*.65)%2);
    const leap=state.phase==='enter'&&!reduced?Math.sin(state.progress*Math.PI)*.055:0;
    const portraitStandShift=Math.max(0,metrics.steadyTopY-.744)*(1-Math.min(1,Math.max(0,(state.travelerPos.y-.732)/.098)));
    gl.uniform2f(u.uTravelerPos,state.travelerPos.x,state.travelerPos.y+portraitStandShift-leap);gl.uniform1f(u.uTravelerAlpha,reduced?1:state.travelerAlpha);
    const origin=state.worldFlipped?1-world:world;
    const blend=state.seq*state.seq*(3-2*state.seq);
    gl.uniform1f(u.uCrossfade,origin+(1-2*origin)*blend);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.useProgram(particles);gl.bindVertexArray(vao);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform2f(pu.uResolution,width,height);gl.uniform1f(pu.uTime,time);gl.uniform1f(pu.uWorld,world);
    gl.uniform1f(pu.uDepth,state.diveDepth);gl.uniform1f(pu.uSeq,state.seq);gl.uniform1f(pu.uReduced,reduced);gl.uniform1f(pu.uTransition,state.transitioning?1:0);
    gl.drawArraysInstanced(gl.TRIANGLES,0,6,count);gl.bindVertexArray(null);gl.disable(gl.BLEND);
  }
  function dispose(){textures.forEach(t=>gl.deleteTexture(t));gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);gl.deleteProgram(program);gl.deleteProgram(particles);}
  resize();return {render,resize,soften,ripple,clearRipples,dispose,get dpr(){return dpr;}};
}
