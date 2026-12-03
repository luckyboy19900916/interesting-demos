import { OWL_METRICS, TARGETS, deformOwlVertex, createPose, stepPose, parseQueryParams, getStageLayout, getLanternAnchor, clamp } from './d05-logic.mjs';
import { createAudioEngine } from '../../shared/audio-engine.js';
import { createFeelEngine, createCornerControls } from '../../shared/feel-engine.js';
import { createOwlGlimpseSoundscape } from '../../shared/soundscapes/d05-owl-glimpse.js';

const root = document.querySelector('#stage-root');
let canvas = document.querySelector('#stage');
const gaze = document.querySelector('#gaze');
const lanternButtons = [...document.querySelectorAll('.lantern-btn')];
const modeButtons = [...document.querySelectorAll('.mode-switch button')];
const names = ['up', 'left', 'right', 'down'];
const query = parseQueryParams(location.search);
const audioEngine = createAudioEngine({ initialMuted: true });
const feelEngine = createFeelEngine();
const soundscape = createOwlGlimpseSoundscape(audioEngine);
soundscape.startAmbience();
let targetName = query.target, mode = query.mode, still = query.still;
let locked = query.still || new URLSearchParams(location.search).has('target');
let heldBlink = query.hasBlink ? query.blink : null;
let pose = createPose({ ...TARGETS[targetName], blink: query.blink });
let pointer = null, hover = null, manualBlink = false, ready = false, renderer = null;
let layout = getStageLayout(innerWidth, innerHeight), lastTime = 0, sceneTime = 0, raf = 0;
let frameCount = 0, meshMs = 0, renderMs = 0;
const lights = names.map(name => ({ name, x: 0, y: 0, brightness: targetName === name ? 1 : 0.28 }));

function syncUI() {
  root.dataset.target = targetName;
  root.dataset.mode = mode;
  root.dataset.blink = pose.blink.toFixed(4);
  root.dataset.reducedMotion = String(feelEngine.isReducedMotion());
  root.dataset.still = String(still);
  root.dataset.locked = String(locked);
  const status = targetName === 'pointer' ? '目光，随你而动' : TARGETS[targetName].status;
  if (gaze.textContent !== status) gaze.textContent = status;
  for (const btn of lanternButtons) btn.setAttribute('aria-pressed', String(btn.dataset.target === targetName));
  for (const btn of modeButtons) btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode));
}
function selectTarget(name) {
  if (!Object.hasOwn(TARGETS, name)) return;
  const changed = targetName !== name;
  targetName = name; locked = true; pointer = null; hover = null;
  if (still || feelEngine.isReducedMotion()) pose = createPose({ ...TARGETS[name], blink: heldBlink ?? 0 });
  if (changed) {
    soundscape.playGazeShift(name, { reducedMotion: feelEngine.isReducedMotion() });
    if (name !== 'center') soundscape.playLanternToggle(true, TARGETS[name].look * 0.58);
  }
  syncUI(); requestFrame();
}
function setMode(nextMode) {
  if (!['mesh', 'flat'].includes(nextMode) || mode === nextMode) return;
  mode = nextMode; soundscape.playModeSwitch(); syncUI(); requestFrame();
}
function triggerBlink() {
  heldBlink = null; manualBlink = true;
  soundscape.playBlink(); requestFrame();
}
function recenter() {
  targetName = 'center'; locked = false; pointer = null; hover = null;
  // Reset pointer intent as well as the selected lantern. Only a NEW movement steers again.
  if (still || feelEngine.isReducedMotion()) pose = createPose();
  soundscape.playGazeShift('center', { reducedMotion: feelEngine.isReducedMotion() });
  syncUI(); requestFrame();
}
function reset() {
  still = false; heldBlink = null; manualBlink = false; mode = 'mesh'; pose = createPose();
  sceneTime = 0; recenter();
}
function setStaticPose({ target = 'center', mode: nextMode = 'mesh', blink = 0 } = {}) {
  if (!Object.hasOwn(TARGETS, target) || !['mesh', 'flat'].includes(nextMode)) return;
  targetName = target; mode = nextMode; still = true; locked = true; pointer = null; hover = null;
  heldBlink = clamp(blink, 0, 1); manualBlink = false; sceneTime = 0;
  pose = createPose({ ...TARGETS[target], blink: heldBlink });
  for (const light of lights) light.brightness = light.name === target ? 1 : .28;
  syncUI(); requestFrame();
}
window.__D05__ = {
  getState: () => ({ target: targetName, mode, pose: { ...pose }, blink: pose.blink,
    still, locked, reducedMotion: feelEngine.isReducedMotion(), ready: root.dataset.ready === 'true',
    renderer: root.dataset.renderer, layout: { ...layout },
    lanterns: lights.map(light => ({ ...light })),
    metrics: OWL_METRICS, triangles: 1152, vertices: 625,
    performance: { frames: frameCount, meshUpdateMs: meshMs, renderMs } }),
  selectTarget, setMode, triggerBlink, setStaticPose, reset,
};
createCornerControls({ audioEngine, feelEngine, onReset: reset, position: 'top-right', theme: 'dark',
  showSound: true, showReducedMotion: true, toolbarLabel: '声音与舒适设置',
  labels: { unmute: '开启林间声音', mute: '关闭声音', motionFull: '恢复自然动态', motionReduced: '减少动态', reset: '重新开始' } });
feelEngine.onReducedMotionChange(() => {
  pose = stepPose(pose, TARGETS[targetName] ?? { pointer, pointerWeight: 1 }, 0, feelEngine.isReducedMotion());
  syncUI(); requestFrame();
});
for (const button of lanternButtons) {
  const name = button.dataset.target;
  button.addEventListener('click', () => selectTarget(name));
  button.addEventListener('focus', () => selectTarget(name));
  button.addEventListener('pointerenter', () => { if (!still) { hover = name; requestFrame(); } });
  button.addEventListener('pointerleave', () => { hover = null; requestFrame(); });
}
for (const button of modeButtons) button.addEventListener('click', () => setMode(button.dataset.mode));
document.querySelector('#blink').addEventListener('click', triggerBlink);
document.querySelector('#recenter').addEventListener('click', recenter);
function onPointerMove(event) {
  if (still || locked || event.pointerType === 'touch') return;
  const bounds = canvas.getBoundingClientRect();
  pointer = { look: clamp((event.clientX - bounds.left - layout.width / 2) / (layout.width * .38)),
    nod: clamp((event.clientY - bounds.top - (layout.owlY + layout.owlSize * .29)) / (layout.height * .3)) };
  if (targetName !== 'pointer') { targetName = 'pointer'; syncUI(); }
  requestFrame();
}
function bindCanvas() {
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', () => { if (!locked && !still) recenter(); });
}
bindCanvas();
const ARROW_TARGETS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable) return;
  if (Object.hasOwn(ARROW_TARGETS, event.key)) { event.preventDefault(); selectTarget(ARROW_TARGETS[event.key]); return; }
  if (event.code === 'KeyM') { event.preventDefault(); setMode(mode === 'mesh' ? 'flat' : 'mesh'); }
  else if (event.code === 'KeyR' || event.code === 'Home') { event.preventDefault(); recenter(); }
  // Preserve native Space activation for focused buttons (no double activation).
  else if (event.code === 'Space' && event.target.tagName !== 'BUTTON') { event.preventDefault(); triggerBlink(); }
});

const vertexSource = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPosition;
layout(location=1) in vec2 aUV;
uniform vec4 uRect;
uniform vec2 uResolution;
uniform float uAngle;
out vec2 vUV;
out vec2 vScreen;
void main() {
  vec2 p = (aPosition-.5)*uRect.zw;
  float c=cos(uAngle), s=sin(uAngle);
  p=mat2(c,s,-s,c)*p+uRect.xy+uRect.zw*.5;
  vScreen=p/uResolution; vUV=aUV;
  gl_Position=vec4(vScreen.x*2.-1.,1.-vScreen.y*2.,0.,1.);
}`;
const fragmentSource = `#version 300 es
precision highp float;
in vec2 vUV;
in vec2 vScreen;
out vec4 color;
uniform sampler2D uTexture;
uniform int uKind;
uniform float uBrightness, uBlink, uMesh;
uniform vec2 uGaze, uLight, uResolution;
uniform vec4 uEyes;
vec4 eye(vec4 base,vec2 center) {
  vec2 q=(vUV-center)/vec2(.052,.043);
  float r=length(q);
  if(r>1.34) return base;
  float socket=1.-smoothstep(.85,1.04,r);
  vec2 shift=uGaze*vec2(.011,.007)*(1.-smoothstep(.2,1.,r))*uMesh;
  vec4 iris=texture(uTexture,vUV-shift);
  base=mix(base,iris,socket);
  vec2 catchPos=vec2(-.23,-.30)+uGaze*vec2(.20,.16);
  float catchlight=(1.-smoothstep(.025,.09,length(q-catchPos)))*socket*uMesh*(1.-uBlink);
  base.rgb=mix(base.rgb,vec3(1.,.91,.64),catchlight*.9);
  if(uBlink>0.) {
    // Expand cover smoothly across the upper dark open-eye outline so no dark circular "plug" ring remains.
    float rimScaleY=q.y<0. ? mix(.92,.77,uBlink) : .96;
    float rLid=length(vec2(q.x*.88,q.y*rimScaleY));
    float lidMask=1.-smoothstep(.90,1.22,rLid);
    // Natural curved convex hood at half-blink -> gentle downturned sleeping crescent at full closure.
    float archShape=mix(-.18,.24,smoothstep(.35,.95,uBlink))*(1.-q.x*q.x);
    float upper=-1.18+1.54*uBlink+archShape;
    float lower=1.12-.72*uBlink+.16*(1.-q.x*q.x)*uBlink;
    float closedTop=1.-smoothstep(upper-.085,upper+.075,q.y);
    float closedBottom=smoothstep(lower-.085,lower+.075,q.y)*socket;
    float cover=clamp(max(closedTop*lidMask,closedBottom),0.,1.);
    // Sample real 2D brow plumage cleanly without 1D vertical stretching, blended with soft facial-disc cream.
    vec2 browUV=center+vec2(q.x*.050,clamp(q.y*.018-.062,-.082,-.048));
    vec2 discUV=center+vec2(q.x*.058,.062);
    vec3 browTex=texture(uTexture,browUV).rgb;
    vec3 discTex=texture(uTexture,discUV).rgb;
    float domeShade=smoothstep(-1.15,.55,q.y);
    vec3 feather=mix(browTex,discTex,.32+.26*domeShade);
    feather=mix(feather,vec3(.88,.74,.56),.24*(1.-domeShade*.45));
    // Soft upper-lid curvature highlight & subtle warm shadow right above the lash seam.
    float nearSeam=exp(-pow((q.y-upper+.14)/.22,2.));
    feather*=mix(1.03,.86,nearSeam*.65);
    float edgeTaper=1.-smoothstep(.20,1.08,abs(q.x));
    float seamY=mix(upper,min(upper,lower),.35*smoothstep(.75,1.,uBlink));
    float crease=(1.-smoothstep(.018,.082,abs(q.y-seamY)))*edgeTaper*smoothstep(.08,.45,uBlink);
    feather=mix(feather,vec3(.26,.16,.085),crease*.78);
    base.rgb=mix(base.rgb,feather,cover);
  }
  return base;
}
void main() {
  if(uKind==2 || uKind==3) {
    vec2 q=(vUV-.5)*2.; float r=dot(q,q);
    if(uKind==2) color=vec4(.015,.035,.032,exp(-r*3.6)*(1.-smoothstep(.6,1.,r))*.48);
    else color=vec4(1.,.65,.22,exp(-r*4.)*(1.-smoothstep(.65,1.,r))*uBrightness*.22);
    return;
  }
  if(uKind==4) { color=vec4(.55,.53,.35,.21); return; }
  vec4 tex=texture(uTexture,vUV);
  if(uKind==0) {
    vec2 d=(vScreen-uLight)*vec2(uResolution.x/uResolution.y,1.);
    float light=exp(-dot(d,d)*11.)*uBrightness;
    float vignette=1.-smoothstep(.22,.8,length((vScreen-.5)*vec2(.8,1.)));
    tex.rgb*=vec3(.57,.70,.76)*(.70+.30*vignette);
    tex.rgb+=vec3(.16,.095,.025)*light;
    color=tex;
  } else if(uKind==5) {
    tex=eye(tex,uEyes.xy); tex=eye(tex,uEyes.zw);
    vec2 direction=normalize((uLight-vec2(.5,.48))*vec2(uResolution.x/uResolution.y,1.)+vec2(.0001));
    float facing=dot(normalize(vUV-.5+vec2(.0001)),direction)*.5+.5;
    float rim=pow(facing,3.)*smoothstep(.15,.5,length(vUV-.5))*.22*uBrightness;
    tex.rgb*=vec3(.87,.89,.87);
    tex.rgb+=vec3(.75,.38,.08)*rim;
    color=tex;
  } else {
    tex.rgb*=.52+.56*uBrightness;
    color=tex;
  }
}`;
const moteVertex = `#version 300 es
precision highp float;
layout(location=0) in vec4 aMote;
uniform vec2 uResolution;
uniform float uDpr;
out float brightness;
void main(){gl_Position=vec4(aMote.x/uResolution.x*2.-1.,1.-aMote.y/uResolution.y*2.,0.,1.);gl_PointSize=aMote.z*uDpr;brightness=aMote.w;}`;
const moteFragment = `#version 300 es
precision highp float;
in float brightness;
out vec4 color;
void main(){float d=length(gl_PointCoord-.5)*2.;color=vec4(1.,.78,.36,(1.-smoothstep(.0,1.,d))*brightness);}`;

function createGLRenderer(gl, images) {
  const shaders = [];
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s); shaders.push(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  const p = program(vertexSource, fragmentSource), mp = program(moteVertex, moteFragment);
  shaders.forEach(s => gl.deleteShader(s));
  const uniforms = Object.fromEntries(['uRect','uResolution','uAngle','uTexture','uKind','uBrightness','uBlink','uMesh','uGaze','uLight','uEyes'].map(n=>[n,gl.getUniformLocation(p,n)]));
  const mu = Object.fromEntries(['uResolution','uDpr'].map(n=>[n,gl.getUniformLocation(mp,n)]));
  function geometry(data, indices, dynamic = false) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,16,0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,2,gl.FLOAT,false,16,8);
    const index = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    return { vao, buffer, count: indices.length };
  }
  const quad = geometry(new Float32Array([0,0,0,0, 1,0,1,0, 0,1,0,1, 1,1,1,1]), new Uint16Array([0,1,2,2,1,3]));
  const verts = new Float32Array(625*4), indices = new Uint16Array(24*24*6);
  // Exact double coordinates keep the pure function on its precomputed grid path.
  const coordinates = new Float64Array(625*2);
  for (let y=0;y<=24;y++) for(let x=0;x<=24;x++) {
    const i=(y*25+x)*4; verts[i]=verts[i+2]=x/24; verts[i+1]=verts[i+3]=y/24;
    coordinates[i/2]=x/24; coordinates[i/2+1]=y/24;
  }
  for(let y=0,k=0;y<24;y++) for(let x=0;x<24;x++) {
    const a=y*25+x; indices.set([a,a+1,a+25,a+25,a+1,a+26],k); k+=6;
  }
  const mesh=geometry(verts,indices,true);
  const textures=images.map(img=>{
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);return t;
  });
  const moteVAO=gl.createVertexArray(), moteBuffer=gl.createBuffer(), motes=new Float32Array(18*4);
  gl.bindVertexArray(moteVAO);gl.bindBuffer(gl.ARRAY_BUFFER,moteBuffer);gl.bufferData(gl.ARRAY_BUFFER,motes,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  function draw(kind, rect, texture=0, brightness=1, angle=0, shape=quad) {
    gl.uniform1i(uniforms.uKind,kind);gl.uniform4f(uniforms.uRect,...rect);
    gl.uniform1f(uniforms.uBrightness,brightness);gl.uniform1f(uniforms.uAngle,angle);
    gl.bindTexture(gl.TEXTURE_2D,textures[texture]);gl.bindVertexArray(shape.vao);
    gl.drawElements(gl.TRIANGLES,shape.count,gl.UNSIGNED_SHORT,0);
  }
  return {
    type:'webgl2',
    render(t) {
      gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.03,.08,.09,1);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(p);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(uniforms.uTexture,0);
      gl.uniform2f(uniforms.uResolution,layout.width,layout.height);
      gl.uniform2f(uniforms.uGaze,pose.look,pose.nod);gl.uniform1f(uniforms.uBlink,pose.blink);gl.uniform1f(uniforms.uMesh,mode==='mesh'?1:0);
      gl.uniform4f(uniforms.uEyes,OWL_METRICS.leftEye.x,OWL_METRICS.leftEye.y,OWL_METRICS.rightEye.x,OWL_METRICS.rightEye.y);
      const active=lights.find(l=>l.name===(hover??targetName));
      gl.uniform2f(uniforms.uLight,active?active.x/layout.width:.5,active?active.y/layout.height:.3);
      draw(0,[layout.bgX,layout.bgY,layout.bgWidth,layout.bgHeight],0,active?active.brightness:.12);
      draw(2,[layout.width/2-layout.owlSize*.22,layout.perch-layout.owlSize*.022,layout.owlSize*.44,layout.owlSize*.072]);
      for(const l of lights) {
        const wireTop=l.name==='down'?layout.perch+layout.owlSize*.04:0;
        const wireLen=Math.max(0,l.y-layout.lanternSize*.36-wireTop);
        if(wireLen>1) draw(4,[l.x-.4,wireTop,.8,wireLen]);
        const halo=layout.lanternSize*2.35;
        draw(3,[l.x-halo/2,l.y-halo/2,halo,halo],0,l.brightness);
      }
      const start=performance.now();
      for(let i=0;i<verts.length;i+=4) {
        const v=deformOwlVertex(coordinates[i/2],coordinates[i/2+1],pose,mode);verts[i]=v.u;verts[i+1]=v.v;
      }
      meshMs=meshMs*.95+(performance.now()-start)*.05;
      gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,verts);
      draw(5,[layout.owlX,layout.owlY,layout.owlSize,layout.owlSize],1,active?.brightness??.2,0,mesh);
      for(let i=0;i<lights.length;i++) {
        const l=lights[i], size=layout.lanternSize;
        draw(1,[l.x-size/2,l.y-size/2,size,size],2,l.brightness,(still||feelEngine.isReducedMotion())?0:Math.sin(t*.7+i*1.6)*.028);
      }
      for(let i=0;i<18;i++) {
        const k=i*4, seed=i*2.399963;
        motes[k]=layout.width*(.08+.84*((i*.6180339)%1))+Math.sin(t*.22+seed)*12;
        motes[k+1]=layout.height*(.24+.56*((i*.381966)%1))+Math.cos(t*.18+seed)*17;
        motes[k+2]=i%4===0?5:3;
        motes[k+3]=.25+.4*(.5+.5*Math.sin(t*.7+seed));
      }
      gl.useProgram(mp);gl.uniform2f(mu.uResolution,layout.width,layout.height);gl.uniform1f(mu.uDpr,canvas.width/layout.width);
      gl.bindVertexArray(moteVAO);gl.bindBuffer(gl.ARRAY_BUFFER,moteBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,motes);gl.drawArrays(gl.POINTS,0,18);
    }
  };
}

// Graceful software path. The same mathematical field drives every textured triangle.
// WebGL2 remains the primary renderer; fallback retains gaze, A/B, lids and accessibility.
function createCanvasRenderer(images) {
  const ctx=canvas.getContext('2d');
  const owlCanvas=document.createElement('canvas');owlCanvas.width=owlCanvas.height=512;
  const oc=owlCanvas.getContext('2d');
  const lidCanvas=document.createElement('canvas');lidCanvas.width=lidCanvas.height=96;
  const lc=lidCanvas.getContext('2d');
  function triangle(src, dst) {
    const [a,b,c]=src, [p,q,r]=dst;
    const det=(b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y);
    const aa=((q.x-p.x)*(c.y-a.y)-(r.x-p.x)*(b.y-a.y))/det;
    const bb=((q.y-p.y)*(c.y-a.y)-(r.y-p.y)*(b.y-a.y))/det;
    const cc=((r.x-p.x)*(b.x-a.x)-(q.x-p.x)*(c.x-a.x))/det;
    const dd=((r.y-p.y)*(b.x-a.x)-(q.y-p.y)*(c.x-a.x))/det;
    ctx.save();ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.lineTo(r.x,r.y);ctx.closePath();ctx.clip();
    ctx.transform(aa,bb,cc,dd,p.x-aa*a.x-cc*a.y,p.y-bb*a.x-dd*a.y);ctx.drawImage(owlCanvas,0,0);ctx.restore();
  }
  return {type:'canvas2d',render(t){
    const dpr=canvas.width/layout.width;ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.drawImage(images[0],layout.bgX,layout.bgY,layout.bgWidth,layout.bgHeight);
    ctx.fillStyle='#081b2859';ctx.fillRect(0,0,layout.width,layout.height);
    ctx.save();ctx.translate(layout.width/2,layout.perch);ctx.scale(1,.16);
    let shadow=ctx.createRadialGradient(0,0,0,0,0,layout.owlSize*.22);shadow.addColorStop(0,'#031918b0');shadow.addColorStop(1,'#03191800');ctx.fillStyle=shadow;ctx.fillRect(-layout.owlSize*.22,-layout.owlSize*.22,layout.owlSize*.44,layout.owlSize*.44);ctx.restore();
    oc.clearRect(0,0,512,512);oc.drawImage(images[1],0,0);
    if(pose.blink>0){
      const b=pose.blink, rx=31.7, ry=26.6;
      const uArch=Math.max(0,Math.min(1,(b-.35)/.60));
      const sArch=uArch*uArch*(3-2*uArch);
      const arch=-.24*(1-sArch)+.26*sArch;
      const edgeY=48+(-1.18+1.54*b)*ry, curve=arch*ry*2;
      const lowerEdgeY=48+(1.12-.72*b)*ry, lowerCurve=.32*b*ry;
      const seamBlend=.35*Math.max(0,Math.min(1,(b-.75)/.25));
      const seamY=edgeY*(1-seamBlend)+Math.min(edgeY,lowerEdgeY)*seamBlend;
      const seamCurve=curve*(1-seamBlend)+Math.min(curve,lowerCurve)*seamBlend;
      const creaseAlpha=Math.max(0,Math.min(1,(b-.08)/.37))*.86;
      for(const eye of [OWL_METRICS.leftEye,OWL_METRICS.rightEye]) {
        const cx=eye.x*512, cy=eye.y*512;
        lc.setTransform(1,0,0,1,0,0);lc.globalCompositeOperation='source-over';lc.globalAlpha=1;
        lc.clearRect(0,0,96,96);
        lc.save();lc.beginPath();lc.moveTo(48-rx*1.35,48-ry*1.55);lc.lineTo(48+rx*1.35,48-ry*1.55);
        lc.lineTo(48+rx*1.35,edgeY);lc.quadraticCurveTo(48,edgeY+curve,48-rx*1.35,edgeY);lc.closePath();lc.clip();
        const grad=lc.createLinearGradient(48,48-ry*1.2,48,edgeY+Math.max(6,curve*.55));
        grad.addColorStop(0,'#e8cfa6');grad.addColorStop(.68,'#d7b483');grad.addColorStop(1,'#b58858');
        lc.fillStyle=grad;lc.fillRect(0,0,96,96);
        lc.globalAlpha=.42;lc.drawImage(images[1],cx-rx*1.2,cy-ry*1.65,rx*2.4,ry*.95,48-rx*1.2,48-ry*1.45,rx*2.4,ry*1.95);
        lc.restore();
        if(b>.25){
          lc.save();lc.beginPath();lc.moveTo(48-rx*1.2,48+ry*1.45);lc.lineTo(48+rx*1.2,48+ry*1.45);
          lc.lineTo(48+rx*1.2,lowerEdgeY);lc.quadraticCurveTo(48,lowerEdgeY+lowerCurve,48-rx*1.2,lowerEdgeY);lc.closePath();
          lc.fillStyle='#dbb98a';lc.fill();lc.restore();
        }
        if(creaseAlpha>0){
          const hw=rx*.96, th=2.4+1.2*b;
          lc.save();lc.fillStyle=`rgba(63,38,20,${creaseAlpha.toFixed(3)})`;
          lc.beginPath();lc.moveTo(48-hw,seamY);lc.quadraticCurveTo(48,seamY+seamCurve-th,48+hw,seamY);
          lc.quadraticCurveTo(48,seamY+seamCurve+th,48-hw,seamY);lc.closePath();lc.fill();lc.restore();
        }
        lc.save();lc.globalCompositeOperation='destination-in';
        lc.translate(48,48-ry*.08*b);lc.scale(rx*1.28,ry*(1.16+.18*b));
        const mask=lc.createRadialGradient(0,0,0,0,0,1);
        mask.addColorStop(0,'rgba(0,0,0,1)');mask.addColorStop(.68,'rgba(0,0,0,1)');
        mask.addColorStop(.86,'rgba(0,0,0,.52)');mask.addColorStop(1,'rgba(0,0,0,0)');
        lc.fillStyle=mask;lc.fillRect(-1.1,-1.1,2.2,2.2);lc.restore();
        oc.drawImage(lidCanvas,cx-48,cy-48);
      }
    }
    const n=24, points=[], source=[];
    for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
      const v=deformOwlVertex(x/n,y/n,pose,mode);points.push({x:layout.owlX+v.u*layout.owlSize,y:layout.owlY+v.v*layout.owlSize});source.push({x:x/n*512,y:y/n*512});
    }
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const a=y*(n+1)+x;for(const ids of [[a,a+1,a+n+1],[a+n+1,a+1,a+n+2]])triangle(ids.map(i=>source[i]),ids.map(i=>points[i]));
    }
    for(const l of lights){
      const wireTop=l.name==='down'?layout.perch+layout.owlSize*.04:0;
      const wireBottom=l.y-layout.lanternSize*.36;
      if(wireBottom>wireTop+1){ctx.strokeStyle='#9b986b44';ctx.beginPath();ctx.moveTo(l.x,wireTop);ctx.lineTo(l.x,wireBottom);ctx.stroke();}
      const radius=layout.lanternSize;const halo=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,radius);halo.addColorStop(0,`rgba(255,179,61,${l.brightness*.25})`);halo.addColorStop(1,'#ffb33d00');ctx.fillStyle=halo;ctx.fillRect(l.x-radius,l.y-radius,radius*2,radius*2);
      ctx.globalAlpha=.6+.4*l.brightness;ctx.drawImage(images[2],l.x-radius/2,l.y-radius/2,radius,radius);ctx.globalAlpha=1;
    }
    for(let i=0;i<18;i++){ctx.fillStyle='#f7d88988';ctx.beginPath();ctx.arc(layout.width*(.08+.84*((i*.618)%1))+Math.sin(t*.22+i)*12,layout.height*(.24+.56*((i*.382)%1))+Math.cos(t*.18+i)*17,1.2,0,Math.PI*2);ctx.fill();}
  }};
}
function resize() {
  const box=root.getBoundingClientRect();layout=getStageLayout(box.width,box.height);
  const dpr=Math.min(devicePixelRatio||1,1.75);
  canvas.width=Math.round(box.width*dpr);canvas.height=Math.round(box.height*dpr);
  for(let i=0;i<lights.length;i++) {
    const anchor=getLanternAnchor(lights[i].name,layout);
    lanternButtons[i].style.left=anchor.x+'px';
    lanternButtons[i].style.top=anchor.y+'px';
  }
  updateLights(0);requestFrame();
}
function updateLights(dt) {
  const motion=!(still||feelEngine.isReducedMotion());
  for(let i=0;i<lights.length;i++) {
    const light=lights[i], anchor=getLanternAnchor(light.name,layout);
    light.x=anchor.x+(motion?Math.sin(sceneTime*.7+i*1.6)*2:0);
    light.y=anchor.y;
    const desired=(hover??targetName)===light.name?1:.28;
    light.brightness=motion?light.brightness+(desired-light.brightness)*(1-Math.exp(-dt*8)):desired;
  }
}
function requestFrame() { if (ready&&!raf&&!document.hidden) raf=requestAnimationFrame(frame); }
function frame(now) {
  raf=0;const dt=lastTime?Math.min((now-lastTime)/1000,.1):1/60;lastTime=now;
  const reduced=feelEngine.isReducedMotion();
  if(!still||manualBlink||pose.blinkTime>=0) {
    const desired=(!still&&hover)?TARGETS[hover]:(TARGETS[targetName]??TARGETS.center);
    const previous={...pose};
    pose=stepPose(pose,{...desired,pointer:(!locked&&!hover&&!still)?pointer:null,pointerWeight:1,
      blinkRequested:manualBlink,...(heldBlink!==null?{blink:heldBlink}:{})},dt,reduced);
    if(still) {pose.look=previous.look;pose.nod=previous.nod;pose.breath=0;}
    manualBlink=false;
  }
  if(!still&&!reduced)sceneTime+=dt;
  updateLights(dt);
  const start=performance.now();renderer.render(still||reduced?0:sceneTime);
  renderMs=renderMs*.95+(performance.now()-start)*.05;frameCount++;
  if(root.dataset.ready!=='true')root.dataset.ready='true';
  const blinkValue=pose.blink.toFixed(4);if(root.dataset.blink!==blinkValue)root.dataset.blink=blinkValue;
  if((!still&&!reduced)||pose.blinkTime>=0||manualBlink)requestFrame();
}
document.addEventListener('visibilitychange',()=>{lastTime=0;if(document.hidden){cancelAnimationFrame(raf);raf=0;}else requestFrame();});
new ResizeObserver(resize).observe(root);
window.addEventListener('pagehide',()=>{soundscape.stop();});
window.addEventListener('pageshow',()=>{soundscape.startAmbience();requestFrame();});
async function loadImage(src) {
  const img=new Image();img.src=src;await img.decode();return img;
}
async function start() {
  try {
    const images=await Promise.all(['twilight-woods.png','owl-portrait.png','firefly-lantern.png'].map(file=>loadImage('./assets/'+file)));
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',depth:false,stencil:false});
    try { renderer=gl?createGLRenderer(gl,images):createCanvasRenderer(images); }
    catch(error) {
      console.warn('D05: WebGL unavailable; using software renderer.',error);
      const replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement;bindCanvas();renderer=createCanvasRenderer(images);
    }
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();cancelAnimationFrame(raf);raf=0;ready=false;root.dataset.ready='false';});
    canvas.addEventListener('webglcontextrestored',()=>{renderer=createGLRenderer(gl,images);ready=true;resize();});
    root.dataset.renderer=renderer.type;ready=true;resize();syncUI();requestFrame();
  } catch(error) {
    console.error('D05 could not load',error);
    const note=document.querySelector('#error');note.hidden=false;note.textContent='森林暂未载入。请确认本地素材完整，然后刷新。';root.dataset.ready='error';
  }
}
syncUI();start();
