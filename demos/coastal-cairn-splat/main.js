import { parseSplatBuffer, createDepthSorter, createOrbitCamera, computeViewMatrix,
  computeProjectionMatrix, effectiveCameraDistance, parseQueryParams, CAMERA_PRESETS, clamp } from './splat-core.mjs';
import { splatVertex, splatFragment, fullscreenVertex, backdropFragment, pixelFragment } from './shaders.mjs';
import { createAudioEngine } from '../../shared/audio-engine.js';
import { createFeelEngine, createCornerControls } from '../../shared/feel-engine.js';
import { createTideWeatherSoundscape } from '../../shared/soundscapes/d08-d13-tide-weather.js';

const root = document.querySelector('#stage-root'), canvas = document.querySelector('#splat-canvas');
const loading = document.querySelector('#loading'), playButton = document.querySelector('#play-toggle');
const modeButtons = document.querySelectorAll('button[data-mode]'), presetButtons = document.querySelectorAll('button[data-preset]');
const query = parseQueryParams(location.search);
const audioEngine = createAudioEngine({ initialMuted: true, volumes: { master: 0.5, ambience: 0.35, music: 0.3, ui: 0.4 } });
// Leave absent URL override undefined so OS reduced-motion remains live.
const feelEngine = createFeelEngine(query.reducedMotion ? { initialReducedMotion: true } : {});
const soundscape = createTideWeatherSoundscape(audioEngine, { initialPhase: 0.85 });
soundscape.start();
const camera = createOrbitCamera(query), desired = createOrbitCamera(query);
let mode = query.mode, preset = query.preset, paused = query.still, reducedMotion = feelEngine.isReducedMotion();
let scene = null, renderer = null, ready = false, frameId = 0, lastTime = 0, dirty = true, sortDirty = true, contextLost = false, disposed = false;
const projection = new Float32Array(16), pointers = new Map();
const interactiveSelector = 'button, [role="button"], a, input, textarea, select, [contenteditable="true"]';

function syncUI() {
  root.dataset.mode = mode; root.dataset.preset = preset;
  root.dataset.still = String(paused || reducedMotion); root.dataset.reducedMotion = String(reducedMotion);
  root.dataset.ready = String(ready); root.dataset.splatCount = String(scene?.count ?? 0);
  for (const button of modeButtons) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  for (const button of presetButtons) button.setAttribute('aria-pressed', String(button.dataset.preset === preset));
  const playing = !paused && !reducedMotion;
  playButton.setAttribute('aria-pressed', String(playing));
  playButton.setAttribute('aria-label', reducedMotion ? '减少动态已开启，环绕已暂停' : playing ? '暂停环绕' : '继续环绕');
  playButton.querySelector('span').textContent = playing ? 'Ⅱ' : '▷';
  playButton.disabled = reducedMotion;
  soundscape.setStill(paused || reducedMotion);
}
function requestFrame() {
  if (!frameId && renderer && !contextLost && !document.hidden && !disposed) frameId = requestAnimationFrame(frame);
}
function invalidate(needsSort = false) { dirty = true; sortDirty ||= needsSort; requestFrame(); }
function pause() { paused = true; syncUI(); }
function snapCamera() {
  camera.yaw = desired.yaw; camera.pitch = desired.pitch; camera.distance = desired.distance;
  for (let i=0;i<3;i++) camera.target[i] = desired.target[i];
}
function setMode(value) {
  if (value !== 'smooth' && value !== 'pixel') return false;
  mode = value; syncUI(); soundscape.playScrubTick(value === 'pixel' ? 0.7 : 0.3); invalidate(); return true;
}
function setPreset(name) {
  if (!Object.hasOwn(CAMERA_PRESETS, name)) return false;
  const p = CAMERA_PRESETS[name]; preset = name;
  desired.yaw = camera.yaw + Math.atan2(Math.sin(p.yaw-camera.yaw),Math.cos(p.yaw-camera.yaw));
  desired.pitch = p.pitch; desired.distance = p.distance;
  for (let i=0;i<3;i++) desired.target[i] = p.target[i];
  if (reducedMotion) snapCamera();
  syncUI(); soundscape.playScrubTick(Object.keys(CAMERA_PRESETS).indexOf(name)/3); invalidate(true); return true;
}
function clampTarget() {
  const center = scene?.bounds.center || CAMERA_PRESETS.overview.target, radius = scene?.bounds.radius || 3;
  const t=desired.target, dx=t[0]-center[0], dy=t[1]-center[1], dz=t[2]-center[2], distance=Math.hypot(dx,dy,dz);
  if (distance>radius) { const s=radius/distance; t[0]=center[0]+dx*s; t[1]=center[1]+dy*s; t[2]=center[2]+dz*s; }
}
function setCamera(values = {}) {
  for (const key of ['yaw','pitch','distance']) if (Number.isFinite(values[key])) desired[key] = values[key];
  desired.pitch=clamp(desired.pitch,-0.12,1.38); desired.distance=clamp(desired.distance,2.2,14);
  if (values.target?.length === 3 && Array.from(values.target).every(Number.isFinite)) {
    for (let i=0;i<3;i++) desired.target[i]=values.target[i];
  }
  clampTarget(); preset='custom'; pause(); snapCamera(); syncUI(); invalidate(true);
}
function togglePlay() { if (reducedMotion) return false; paused=!paused; syncUI(); invalidate(); return !paused; }
function reset() {
  paused=query.still; mode=query.mode; setPreset(query.preset); feelEngine.reset();
  if (query.yaw !== undefined) desired.yaw=query.yaw;
  if (query.pitch !== undefined) desired.pitch=query.pitch;
  if (query.distance !== undefined) desired.distance=query.distance;
  if (reducedMotion) snapCamera();
  syncUI(); invalidate(true);
}
window.__D12__ = {
  getState: () => ({ mode, preset, splatCount: scene?.count ?? 0, renderer: renderer ? 'webgl2' : null,
    ready, still: paused || reducedMotion, paused, reducedMotion, contextLost,
    camera: { yaw: camera.yaw, pitch: camera.pitch, distance: camera.distance, target: [...camera.target],
      aspect: camera.aspect, effectiveDistance: effectiveCameraDistance(camera), fovYDeg: camera.fovYDeg },
    viewport: { width: canvas.width, height: canvas.height, renderWidth: renderer?.renderWidth ?? 0, renderHeight: renderer?.renderHeight ?? 0 } }),
  setMode, setPreset, setCamera, togglePlay, reset,
};
const cornerControls = createCornerControls({ audioEngine, feelEngine, onReset: reset, position: 'top-right', theme: 'dark',
  showSound: true, showReducedMotion: true,
  labels: { mute: '关闭海岸声音', unmute: '开启海岸声音', motionReduced: '开启减少动态', motionFull: '关闭减少动态', reset: '重置景观 · R' } });
const unsubscribeMotion = feelEngine.onReducedMotionChange(value => {
  reducedMotion=value;
  if (value) snapCamera();
  syncUI(); invalidate(true);
});
for (const button of modeButtons) button.addEventListener('click', () => setMode(button.dataset.mode));
for (const button of presetButtons) button.addEventListener('click', () => setPreset(button.dataset.preset));
playButton.addEventListener('click', togglePlay);
syncUI();

function createRenderer(gl, data) {
  const resources=[];
  function shader(type, source) {
    const s=gl.createShader(type); gl.shaderSource(s,source); gl.compileShader(s);
    if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) { const error=gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error(error); }
    return s;
  }
  function program(vs, fs, names) {
    const p=gl.createProgram(), v=shader(gl.VERTEX_SHADER,vs), f=shader(gl.FRAGMENT_SHADER,fs);
    gl.attachShader(p,v); gl.attachShader(p,f); gl.linkProgram(p); gl.deleteShader(v); gl.deleteShader(f);
    if (!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    resources.push(['Program',p]);
    const uniforms={}; for (const name of names) uniforms[name]=gl.getUniformLocation(p,name);
    return { p, u:uniforms };
  }
  const splats=program(splatVertex,splatFragment,['uTexPosCovA','uTexCovB','uTexCovC','uTexColor','uView','uProjection','uViewport','uFocal','uTanFov','uCovScale','uMaxRadiusPx','uPixelMode']);
  const background=program(fullscreenVertex,backdropFragment,[]), pixel=program(fullscreenVertex,pixelFragment,['uScene']);
  function texture(internal, format, type, width, height, pixels) {
    const t=gl.createTexture(); resources.push(['Texture',t]); gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,internal,width,height,0,format,type,pixels); return t;
  }
  const width=256, height=Math.ceil(data.count/width), length=width*height;
  if (height>gl.getParameter(gl.MAX_TEXTURE_SIZE)) throw new Error('Splat texture exceeds GPU limits');
  const a=new Float32Array(length*4), b=new Float32Array(length*4), c=new Float32Array(length), rgba=new Uint8Array(length*4);
  for (let i=0;i<data.count;i++) {
    a[i*4]=data.positions[i*3]; a[i*4+1]=data.positions[i*3+1]; a[i*4+2]=data.positions[i*3+2]; a[i*4+3]=data.covariances[i*6];
    b[i*4]=data.covariances[i*6+1]; b[i*4+1]=data.covariances[i*6+2]; b[i*4+2]=data.covariances[i*6+3]; b[i*4+3]=data.covariances[i*6+4];
    c[i]=data.covariances[i*6+5];
  }
  rgba.set(data.colors);
  const textures=[texture(gl.RGBA32F,gl.RGBA,gl.FLOAT,width,height,a), texture(gl.RGBA32F,gl.RGBA,gl.FLOAT,width,height,b),
    texture(gl.R32F,gl.RED,gl.FLOAT,width,height,c), texture(gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,width,height,rgba)];
  const vao=gl.createVertexArray(), fullscreenVao=gl.createVertexArray(); resources.push(['VertexArray',vao],['VertexArray',fullscreenVao]); gl.bindVertexArray(vao);
  const quad=gl.createBuffer(); resources.push(['Buffer',quad]); gl.bindBuffer(gl.ARRAY_BUFFER,quad);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const indexBuffer=gl.createBuffer(); resources.push(['Buffer',indexBuffer]); gl.bindBuffer(gl.ARRAY_BUFFER,indexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,data.count*4,gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1);
  gl.vertexAttribIPointer(1,1,gl.UNSIGNED_INT,0,0); gl.vertexAttribDivisor(1,1);
  const fbo=gl.createFramebuffer(); resources.push(['Framebuffer',fbo]);
  const sceneTexture=texture(gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,1,1,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,sceneTexture,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  const sorter=createDepthSorter(data.count);
  let lowWidth=0,lowHeight=0;
  const result = { renderWidth: 0, renderHeight: 0, draw, dispose };
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.DITHER);
  gl.useProgram(splats.p);
  gl.uniform1i(splats.u.uTexPosCovA,0); gl.uniform1i(splats.u.uTexCovB,1); gl.uniform1i(splats.u.uTexCovC,2); gl.uniform1i(splats.u.uTexColor,3);
  gl.useProgram(pixel.p); gl.uniform1i(pixel.u.uScene,0);
  function draw() {
    const cssWidth=canvas.clientWidth, cssHeight=canvas.clientHeight, dpr=Math.min(window.devicePixelRatio || 1,2);
    const fullWidth=Math.max(1,Math.round(cssWidth*dpr)), fullHeight=Math.max(1,Math.round(cssHeight*dpr));
    if (canvas.width!==fullWidth || canvas.height!==fullHeight) { canvas.width=fullWidth; canvas.height=fullHeight; }
    const aspect=cssWidth/Math.max(1,cssHeight);
    const shortLandscapeLift=(cssHeight<500 && aspect>1.3)?0.42:0;
    if (camera.aspect!==aspect || camera.shortLandscapeLift!==shortLandscapeLift) {
      camera.aspect=aspect; desired.aspect=aspect;
      camera.shortLandscapeLift=shortLandscapeLift; desired.shortLandscapeLift=shortLandscapeLift;
      sortDirty=true;
    }
    let w=fullWidth,h=fullHeight;
    if (mode==='pixel') {
      w=cssWidth<600?136:208; h=Math.max(1,Math.round(w/aspect));
      if (w!==lowWidth || h!==lowHeight) {
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,sceneTexture);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        lowWidth=w; lowHeight=h;
        gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw new Error('Pixel framebuffer is incomplete');
      }
    }
    result.renderWidth=w; result.renderHeight=h;
    const view=computeViewMatrix(camera), fov=camera.fovYDeg*Math.PI/180, tanY=Math.tan(fov/2), tanX=tanY*aspect;
    computeProjectionMatrix(fov,aspect,0.15,150,projection);
    if (sortDirty) {
      gl.bindBuffer(gl.ARRAY_BUFFER,indexBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,sorter.sortBackToFront(data.positions,view));
      sortDirty=false;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,mode==='pixel'?fbo:null); gl.viewport(0,0,w,h);
    gl.disable(gl.BLEND); gl.bindVertexArray(fullscreenVao); gl.useProgram(background.p); gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(vao); gl.useProgram(splats.p);
    for (let unit=0;unit<textures.length;unit++) { gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,textures[unit]); }
    const u=splats.u;
    gl.uniformMatrix4fv(u.uView,false,view); gl.uniformMatrix4fv(u.uProjection,false,projection);
    gl.uniform2f(u.uViewport,w,h); gl.uniform2f(u.uFocal,w/(2*tanX),h/(2*tanY)); gl.uniform2f(u.uTanFov,tanX,tanY);
    gl.uniform1f(u.uCovScale,mode==='pixel'?0.64:1); gl.uniform1f(u.uPixelMode,mode==='pixel'?1:0); gl.uniform1f(u.uMaxRadiusPx,Math.max(w,h));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,data.count);
    if (mode==='pixel') {
      gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,fullWidth,fullHeight); gl.disable(gl.BLEND);
      gl.useProgram(pixel.p); gl.bindVertexArray(fullscreenVao); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,sceneTexture); gl.drawArrays(gl.TRIANGLES,0,3);
    }
    gl.bindVertexArray(null);
  }
  function dispose() { for (const [kind,resource] of resources) gl[`delete${kind}`](resource); }
  return result;
}

function frame(time) {
  frameId=0;
  if (!renderer || contextLost || disposed) return;
  const dt=lastTime ? Math.min((time-lastTime)/1000,0.05) : 1/60; lastTime=time;
  let moving=false;
  if (!paused && !reducedMotion && pointers.size===0) { desired.yaw+=0.08*dt; }
  const damping=reducedMotion?1:1-Math.exp(-12*dt);
  for (const key of ['yaw','pitch','distance']) {
    const delta=desired[key]-camera[key];
    if (delta!==0) { camera[key]=Math.abs(delta)<1e-5?desired[key]:camera[key]+delta*damping; moving=true; }
  }
  for (let i=0;i<3;i++) {
    const delta=desired.target[i]-camera.target[i];
    if (delta!==0) { camera.target[i]=Math.abs(delta)<1e-5?desired.target[i]:camera.target[i]+delta*damping; moving=true; }
  }
  if (moving) { dirty=true; sortDirty=true; }
  try {
    if (dirty) {
      renderer.draw(); dirty=false;
      if (!ready) {
        ready=true; root.dataset.ready='true'; loading.hidden=true; root.removeAttribute('data-error');
        // Draw is submitted in this RAF; the canvas and hidden shimmer paint together.
      }
    }
  } catch (error) { showError(error); return; }
  if (moving || (!paused && !reducedMotion)) requestFrame();
}
function showError(error) {
  console.error('D12 viewer:',error); ready=false; root.dataset.ready='false'; root.dataset.error='true'; loading.hidden=false;
  loading.querySelector('p').textContent='景观暂时无法呈现。请确认 WebGL2 可用，并通过 HTTP 打开此页面后重试。';
  paused=true; syncUI();
}
function pan(dx,dy) {
  const scale=2*effectiveCameraDistance(camera)*Math.tan(camera.fovYDeg*Math.PI/360)/Math.max(1,canvas.clientHeight);
  const sy=Math.sin(camera.yaw),cy=Math.cos(camera.yaw),sp=Math.sin(camera.pitch),cp=Math.cos(camera.pitch);
  desired.target[0]+=(-dx*cy-dy*sy*sp)*scale;
  desired.target[1]+=dy*cp*scale;
  desired.target[2]+=(dx*sy-dy*cy*sp)*scale;
  clampTarget();
}
function interact() { preset='custom'; pause(); if (reducedMotion) snapCamera(); invalidate(true); }
canvas.addEventListener('contextmenu',event=>event.preventDefault());
canvas.addEventListener('pointerdown',event=>{
  if (event.pointerType==='mouse' && event.button!==0 && event.button!==2) return;
  try { canvas.setPointerCapture(event.pointerId); } catch {}
  canvas.focus({ preventScroll:true });
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY,pan:event.button===2 || event.shiftKey});
  pause(); invalidate();
});
function movePointer(event) {
  const p=pointers.get(event.pointerId); if (!p) return;
  const dx=event.clientX-p.x,dy=event.clientY-p.y;
  if (dx===0 && dy===0) return;
  if (pointers.size>=2) {
    let other=null; for (const [id,point] of pointers) if (id!==event.pointerId) { other=point; break; }
    const before=Math.hypot(p.x-other.x,p.y-other.y), after=Math.hypot(event.clientX-other.x,event.clientY-other.y);
    if (before>4 && after>4) desired.distance=clamp(desired.distance*before/after,2.2,14);
    pan(dx/2,dy/2);
  } else if (p.pan || event.shiftKey) pan(dx,dy);
  else { desired.yaw-=dx*0.005; desired.pitch=clamp(desired.pitch+dy*0.004,-0.12,1.38); }
  p.x=event.clientX; p.y=event.clientY; interact();
}
function endPointer(event) {
  if (!pointers.has(event.pointerId)) return;
  try { canvas.releasePointerCapture(event.pointerId); } catch {}
  pointers.delete(event.pointerId);
}
canvas.addEventListener('pointermove',movePointer); window.addEventListener('pointermove',movePointer);
canvas.addEventListener('pointerup',endPointer); canvas.addEventListener('pointercancel',endPointer);
window.addEventListener('pointerup',endPointer); window.addEventListener('pointercancel',endPointer);
canvas.addEventListener('wheel',event=>{
  event.preventDefault(); const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?canvas.clientHeight:1);
  desired.distance=clamp(desired.distance*Math.exp(clamp(delta,-200,200)*0.0013),2.2,14); interact();
},{ passive:false });
window.addEventListener('keydown',event=>{
  if (event.target?.closest?.(interactiveSelector) || document.activeElement?.closest?.(interactiveSelector)) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key=event.key.toLowerCase();
  const valid=[' ','p','r','1','2','3','4','arrowleft','arrowright','arrowup','arrowdown','+','=','-','_','w','a','s','d'];
  if (!valid.includes(key)) return;
  event.preventDefault();
  if (key===' ') { if (!event.repeat) togglePlay(); }
  else if (key==='p') { if (!event.repeat) setMode(mode==='smooth'?'pixel':'smooth'); }
  else if (key==='r') reset();
  else if ('1234'.includes(key)) setPreset(['overview','lantern','arch','cove'][Number(key)-1]);
  else if (key==='+' || key==='=') { desired.distance=clamp(desired.distance*0.9,2.2,14); interact(); }
  else if (key==='-' || key==='_') { desired.distance=clamp(desired.distance*1.11,2.2,14); interact(); }
  else if (key==='w' || (event.shiftKey && key==='arrowup')) { pan(0,26); interact(); }
  else if (key==='s' || (event.shiftKey && key==='arrowdown')) { pan(0,-26); interact(); }
  else if (key==='a' || (event.shiftKey && key==='arrowleft')) { pan(26,0); interact(); }
  else if (key==='d' || (event.shiftKey && key==='arrowright')) { pan(-26,0); interact(); }
  else {
    if (key==='arrowleft') desired.yaw+=0.08; if (key==='arrowright') desired.yaw-=0.08;
    if (key==='arrowup') desired.pitch+=0.06; if (key==='arrowdown') desired.pitch-=0.06;
    desired.pitch=clamp(desired.pitch,-0.12,1.38); interact();
  }
});
window.addEventListener('blur',()=>pointers.clear());
window.addEventListener('resize',()=>invalidate(true));
const resizeObserver=new ResizeObserver(()=>invalidate(true)); resizeObserver.observe(canvas);
document.addEventListener('visibilitychange',()=>{
  lastTime=0;
  if (document.hidden) { cancelAnimationFrame(frameId); frameId=0; pointers.clear(); }
  else invalidate(true);
});
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault(); contextLost=true; ready=false; cancelAnimationFrame(frameId); frameId=0; syncUI();
  loading.hidden=false; loading.querySelector('p').textContent='正在重新连接海岸';
});
canvas.addEventListener('webglcontextrestored',()=>{
  contextLost=false;
  try { renderer=createRenderer(canvas.getContext('webgl2'),scene); invalidate(true); } catch (error) { showError(error); }
});
window.addEventListener('pagehide',event=>{
  if (event.persisted) return;
  disposed=true; cancelAnimationFrame(frameId); resizeObserver.disconnect(); unsubscribeMotion();
  renderer?.dispose(); soundscape.dispose(); cornerControls?.destroy(); feelEngine.dispose(); audioEngine.dispose();
});
async function initialize() {
  try {
    const gl=canvas.getContext('webgl2',{ alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'high-performance' });
    if (!gl) throw new Error('WebGL2 is unavailable');
    const response=await fetch('./assets/coastal-cairn.splat');
    if (!response.ok) throw new Error(`Splat HTTP ${response.status}`);
    scene=parseSplatBuffer(await response.arrayBuffer());
    renderer=createRenderer(gl,scene); root.dataset.renderer='webgl2'; syncUI(); invalidate(true);
  } catch (error) { showError(error); }
}
initialize();
