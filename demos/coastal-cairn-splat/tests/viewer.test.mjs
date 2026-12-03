/** Host/API smoke tests, not a substitute for GPU shader compilation or visual QA. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as core from '../splat-core.mjs';
import * as shaders from '../shaders.mjs';

class Element {
  constructor(tag='div',dataset={}) { this.tagName=tag; this.dataset=dataset; this.listeners=new Map(); this.attributes={}; this.child={textContent:''}; this.hidden=false; }
  addEventListener(type,fn) { if (!this.listeners.has(type)) this.listeners.set(type,[]); this.listeners.get(type).push(fn); }
  emit(type,event={}) { for (const fn of this.listeners.get(type)||[]) fn({target:this,...event}); }
  setAttribute(name,value) { this.attributes[name]=value; }
  removeAttribute(name) { delete this.attributes[name]; if(name==='data-error') delete this.dataset.error; }
  querySelector() { return this.child; }
  closest() { return ['button','a','input','textarea','select'].includes(this.tagName)?this:null; }
  setPointerCapture() {}
  focus() {}
}
function mockGL() {
  let next=1; const calls=[];
  const gl=new Proxy({ calls },{get(target,key){
    if(key in target) return target[key];
    if (/^[A-Z_0-9]+$/.test(key)) return target[key]=next++;
    return target[key]=(...args)=>{
      calls.push({name:key,args});
      if(key.startsWith('create')) return {kind:key,id:next++};
      if(key==='getShaderParameter' || key==='getProgramParameter') return true;
      if(key==='getUniformLocation') return args[1];
      if(key==='getParameter') return 4096;
      if(key==='checkFramebufferStatus') return gl.FRAMEBUFFER_COMPLETE;
      return null;
    };
  }});
  return gl;
}
async function boot(search='?still=1',osReduced=false) {
  const gl=mockGL(),root=new Element(),canvas=new Element('canvas'),loading=new Element(),play=new Element('button');
  canvas.clientWidth=1280; canvas.clientHeight=900; canvas.getContext=()=>gl;
  const modes=['smooth','pixel'].map(mode=>new Element('button',{mode}));
  const presets=Object.keys(core.CAMERA_PRESETS).map(preset=>new Element('button',{preset}));
  const document=new Element(),window=new Element(); document.hidden=false; document.activeElement=null;
  document.querySelector=s=>({'#stage-root':root,'#splat-canvas':canvas,'#loading':loading,'#play-toggle':play})[s];
  document.querySelectorAll=s=>s.includes('data-mode')?modes:presets; window.devicePixelRatio=2;
  let reduced=osReduced, motionCallback=()=>{}, id=0,time=0; const frames=new Map(),errors=[];
  const feel={isReducedMotion:()=>reduced,onReducedMotionChange:fn=>{motionCallback=fn;return()=>{};},reset(){},dispose(){}};
  const sound={still:false,start(){},setStill(v){this.still=v;},playScrubTick(){},dispose(){}};
  const bytes=readFileSync(new URL('../assets/coastal-cairn.splat',import.meta.url));
  const context=vm.createContext({window,document,location:{search},console:{error:(...args)=>errors.push(args)},
    Float32Array,Uint32Array,Uint8Array,ArrayBuffer,Map,Math,Number,Object,Array,Error,
    ResizeObserver:class {observe(){} disconnect(){}},
    requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id),
    fetch:async()=>({ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}),
  });
  const exports={
    './splat-core.mjs':core,'./shaders.mjs':shaders,
    '../../shared/audio-engine.js':{createAudioEngine:()=>({dispose(){}})},
    '../../shared/feel-engine.js':{createFeelEngine:options=>{reduced=options.initialReducedMotion ?? osReduced;return feel;},createCornerControls:options=>{
      assert.equal(options.position,'top-right'); assert.equal(options.showSound,true); assert.equal(options.showReducedMotion,true); return {destroy(){}};
    }},
    '../../shared/soundscapes/d08-d13-tide-weather.js':{createTideWeatherSoundscape:(_audio,options)=>{assert.equal(options.initialPhase,.85);return sound;}},
  };
  const module=new vm.SourceTextModule(readFileSync(new URL('../main.js',import.meta.url),'utf8'),{context});
  await module.link(specifier=>new vm.SyntheticModule(Object.keys(exports[specifier]),function(){
    for (const [name,value] of Object.entries(exports[specifier])) this.setExport(name,value);
  },{context}));
  await module.evaluate(); await new Promise(resolve=>setImmediate(resolve));
  function frame() { const entry=frames.entries().next().value; if(!entry) return false; frames.delete(entry[0]); entry[1](time+=16.6667); return true; }
  return {gl,root,canvas,loading,play,document,window,modes,presets,sound,errors,frames,frame,api:window.__D12__,
    reduced:v=>{reduced=v;motionCallback(v);}};
}

test('first-frame readiness; static attribute textures; index-only upload; both framebuffer paths',async()=>{
  const h=await boot(); assert.equal(h.api.getState().ready,false); assert.equal(h.root.dataset.renderer,'webgl2');
  assert.equal(h.frame(),true); assert.equal(h.api.getState().ready,true); assert.equal(h.loading.hidden,true);
  assert.equal(h.root.dataset.splatCount,'16300'); assert.equal(h.frames.size,0);
  const uploads=()=>h.gl.calls.filter(c=>c.name==='bufferSubData');
  assert.equal(uploads().length,1); assert.equal(uploads()[0].args[2].byteLength,65200);
  assert.equal(h.canvas.width,2560); assert.equal(h.canvas.height,1800);
  const attributeUploads=()=>h.gl.calls.filter(c=>c.name==='texImage2D' && c.args[8]!==null);
  assert.equal(attributeUploads().length,4);
  assert.ok(h.gl.calls.some(c=>c.name==='vertexAttribIPointer' && c.args[2]===h.gl.UNSIGNED_INT));
  assert.ok(h.gl.calls.some(c=>c.name==='blendFunc' && c.args[0]===h.gl.ONE && c.args[1]===h.gl.ONE_MINUS_SRC_ALPHA));
  h.api.setMode('pixel'); h.frame();
  assert.equal(h.api.getState().viewport.renderWidth,208); assert.equal(h.api.getState().viewport.renderHeight,146);
  assert.equal(uploads().length,1); assert.equal(attributeUploads().length,4);
  h.api.setCamera({yaw:1.1}); h.frame(); assert.equal(uploads().length,2); assert.equal(attributeUploads().length,4);
  h.canvas.clientWidth=390; h.canvas.clientHeight=844; h.window.emit('resize'); h.frame();
  assert.equal(h.api.getState().viewport.renderWidth,136); assert.equal(h.api.getState().viewport.renderHeight,294);
  h.api.setMode('smooth'); h.frame(); assert.equal(h.api.getState().viewport.renderWidth,780);
  assert.equal(h.api.getState().viewport.renderHeight,1688); assert.equal(attributeUploads().length,4);
  assert.deepEqual(h.errors,[]);
});
test('keyboard guard respects both target and active element; ordinary shortcuts work',async()=>{
  const h=await boot(); h.frame(); let prevented=0;
  for (const key of [' ','p','r','1','2','3','4','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_','w','a','s','d']) {
    h.window.emit('keydown',{target:h.play,key,preventDefault:()=>prevented++});
    h.document.activeElement=h.modes[0]; h.window.emit('keydown',{target:h.canvas,key,preventDefault:()=>prevented++});
    h.document.activeElement=null;
  }
  assert.equal(prevented,0); assert.equal(h.api.getState().mode,'smooth'); assert.equal(h.api.getState().still,true);
  h.window.emit('keydown',{target:h.canvas,key:'p',preventDefault:()=>prevented++}); h.frame();
  assert.equal(h.api.getState().mode,'pixel'); assert.equal(prevented,1);
  // Keyboard zoom (+/-) and pan (WASD / Shift+Arrow)
  const d0=h.api.getState().camera.distance;
  h.window.emit('keydown',{target:h.canvas,key:'+',preventDefault:()=>prevented++});
  for (let i=0;i<60 && h.frame();i++) {}
  assert.ok(h.api.getState().camera.distance < d0 - 0.3);
  h.window.emit('keydown',{target:h.canvas,key:'-',preventDefault:()=>prevented++});
  for (let i=0;i<60 && h.frame();i++) {}
  assert.ok(Math.abs(h.api.getState().camera.distance - d0) < 0.15);
  const t0=[...h.api.getState().camera.target];
  h.window.emit('keydown',{target:h.canvas,key:'ArrowRight',shiftKey:true,preventDefault:()=>prevented++});
  for (let i=0;i<60 && h.frame();i++) {}
  assert.ok(Math.hypot(h.api.getState().camera.target[0]-t0[0], h.api.getState().camera.target[2]-t0[2]) > 0.05);
  h.play.emit('click'); assert.equal(h.api.getState().still,false); assert.equal(h.sound.still,false);
  h.window.emit('keydown',{target:h.canvas,key:' ',repeat:false,preventDefault(){}}); assert.equal(h.api.getState().still,true);
  h.window.emit('keydown',{target:h.canvas,key:'3',preventDefault(){}});
  for (let i=0;i<100 && h.frame();i++) {}
  assert.equal(h.api.getState().preset,'arch'); closeCamera(h.api.getState().camera,core.CAMERA_PRESETS.arch);
});
function closeCamera(a,b) { for (const key of ['distance','pitch','yaw']) assert.ok(Math.abs(a[key]-b[key])<1e-4); }
test('OS and live reduced motion, drag pause, clamps, context recovery, and cleanup',async()=>{
  const h=await boot('',true); h.frame();
  assert.equal(h.api.getState().reducedMotion,true); assert.equal(h.frames.size,0); assert.equal(h.play.disabled,true);
  assert.equal(h.api.togglePlay(),false); h.api.setPreset('lantern'); h.frame(); closeCamera(h.api.getState().camera,core.CAMERA_PRESETS.lantern);
  h.reduced(false); h.frame(); assert.ok(h.frames.size>0);
  h.canvas.emit('pointerdown',{pointerType:'mouse',button:0,pointerId:1,clientX:100,clientY:100});
  assert.equal(h.api.getState().still,true); assert.equal(h.sound.still,true);
  h.canvas.emit('pointermove',{pointerId:1,clientX:500,clientY:-10000}); h.canvas.emit('pointerup',{pointerId:1});
  for (let i=0;i<100 && h.frame();i++) {}
  assert.equal(h.api.getState().camera.pitch,-.12);
  h.api.setCamera({distance:100,target:[100,100,100],pitch:5}); h.frame();
  assert.equal(h.api.getState().camera.distance,14); assert.equal(h.api.getState().camera.pitch,1.38);
  assert.ok(Math.hypot(...h.api.getState().camera.target)<5);
  h.canvas.emit('webglcontextlost',{preventDefault(){}}); assert.equal(h.api.getState().ready,false);
  h.canvas.emit('webglcontextrestored'); h.frame(); assert.equal(h.api.getState().ready,true);
  h.window.emit('pagehide',{persisted:false}); assert.ok(h.gl.calls.some(c=>c.name==='deleteProgram'));
  assert.deepEqual(h.errors,[]);
});
