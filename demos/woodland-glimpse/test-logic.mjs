import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { OWL_METRICS, TARGETS, RIGID_DX, RIGID_DY, deformOwlVertex as deform,
  createPose, stepPose, blinkCurve, parseQueryParams, getStageLayout } from './d05-logic.mjs';
const close = (a,b,tol=1e-12) => assert.ok(Math.abs(a-b)<tol, `${a} ≠ ${b}`);
const delta = (u,v,p,m) => {const q=deform(u,v,p,m);return {x:q.u-u,y:q.v-v};};
const poses=[];
for(const look of [-1,0,1])for(const nod of [-1,0,1])for(const breath of [-1,0,1])poses.push({look,nod,breath,blink:1});

test('verified sprite and background landmarks are locked',()=>{
  close(OWL_METRICS.leftEye.x,.3953125);close(OWL_METRICS.leftEye.y,.2701171875);
  close(OWL_METRICS.rightEye.x,.61015625);close(OWL_METRICS.rightEye.y,.2677734375);
  assert.deepEqual(OWL_METRICS.sprite,{width:512,height:512});
  close(OWL_METRICS.background.perchY,.75);assert.ok(Object.isFrozen(OWL_METRICS.leftEye));
});
test('all cardinal targets have bounded coordinates, gaze and Chinese labels',()=>{
  assert.deepEqual(Object.keys(TARGETS),['up','left','right','down','center']);
  for(const t of Object.values(TARGETS)){
    assert.ok(t.x>0&&t.x<1&&t.y>0&&t.y<1);assert.ok(Math.abs(t.look)<=1&&Math.abs(t.nod)<=1);
    assert.match(t.label,/[\u4e00-\u9fff]/);assert.ok(t.status.length>0);
  }
});
test('neutral displacement is exactly zero for all 625 vertices, both modes',()=>{
  for(let y=0;y<=24;y++)for(let x=0;x<=24;x++)for(const mode of ['mesh','flat']){
    const u=x/24,v=y/24;assert.deepEqual(delta(u,v,{look:0,nod:0,breath:0},mode),{x:0,y:0});
  }
});
test('rigid mode is uniform across all heights, independent of breath and blink',()=>{
  for(const p of poses)for(const v of [0,.088,.27,.445,.6,.84,.88,.945,1]){
    const d=delta(.4,v,p,'flat');close(d.x,p.look*RIGID_DX);close(d.y,p.nod*RIGID_DY);
  }
});
test('talons stay exactly anchored under every extreme pose',()=>{
  for(const p of poses)for(const u of [0,.25,.4,.5,.6,.75,1])for(const v of [.84,.88,.945,1]){
    assert.deepEqual(delta(u,v,p,'mesh'),{x:0,y:0});
  }
});
test('both eyes and beak show significantly more parallax than either head rim',()=>{
  for(const look of [-1,1])for(const feature of [OWL_METRICS.leftEye,OWL_METRICS.rightEye,OWL_METRICS.beak]){
    const f=delta(feature.x,feature.y,{look,nod:1},'mesh');
    for(const u of [.19,.81]){
      const rim=delta(u,feature.y,{look,nod:1},'mesh');
      assert.ok(Math.abs(f.x)>Math.abs(rim.x)*1.7);assert.ok(f.y>rim.y*1.7);
    }
  }
});
test('breathing expands torso while shoulders carry only a small head lean',()=>{
  const b=delta(.75,.65,{breath:1},'mesh');assert.ok(b.x>0&&b.y<0);
  const shoulder=delta(.5,.56,{look:1},'mesh'), face=delta(.5,.29,{look:1},'mesh');
  assert.ok(shoulder.x>0&&shoulder.x<face.x*.15);
});
test('ear tufts perk asymmetrically and mirror with yaw',()=>{
  const left=delta(.295,.088,{look:1},'mesh'),right=delta(.705,.088,{look:1},'mesh');
  assert.ok(left.y>0&&right.y<0);
  close(left.y,delta(.705,.088,{look:-1},'mesh').y);
});
test('neck and anchor transitions are continuous, with continuous derivatives',()=>{
  for(const p of poses)for(const u of [.2,.4,.5,.6,.8])for(const v of [.39,.4,.445,.48,.52,.55,.64,.84]){
    const a=deform(u,v-1e-6,p),b=deform(u,v+1e-6,p),c=deform(u,v,p);
    assert.ok(Math.hypot(a.u-b.u,a.v-b.v)<.00001);
    assert.ok(Math.hypot(a.u+b.u-2*c.u,a.v+b.v-2*c.v)<1e-8);
  }
});
test('no triangle flips or collapses anywhere in the 24×24 mesh',()=>{
  for(const p of poses)for(let y=0;y<24;y++)for(let x=0;x<24;x++){
    const a=deform(x/24,y/24,p),b=deform((x+1)/24,y/24,p),c=deform(x/24,(y+1)/24,p),d=deform((x+1)/24,(y+1)/24,p);
    for(const [p0,p1,p2] of [[a,b,c],[c,b,d]]){
      const area=(p1.u-p0.u)*(p2.v-p0.v)-(p2.u-p0.u)*(p1.v-p0.v);
      assert.ok(area>0.0005,`triangle collapsed: ${area}`);
    }
  }
});
test('spring settles monotonically without overshoot and does not mutate its input',()=>{
  let s=createPose();const original={...s};const first=stepPose(s,{look:1,nod:-1},1/60,false);assert.deepEqual(s,original);s=first;
  for(let i=0;i<180;i++){const n=stepPose(s,{look:1,nod:-1},1/60,false);assert.ok(n.look>=s.look&&n.look<=1);assert.ok(n.nod<=s.nod&&n.nod>=-1);s=n;}
  close(s.look,1);close(s.nod,-1);
});
test('analytic spring is frame-rate independent',()=>{
  let a=createPose(),b=createPose();
  for(let i=0;i<30;i++)a=stepPose(a,{look:-1,nod:.7},1/60,false);
  for(let i=0;i<72;i++)b=stepPose(b,{look:-1,nod:.7},1/144,false);
  close(a.look,b.look);close(a.nod,b.nod);
});
test('pointer blends before interpolation; reduced motion settles instantly',()=>{
  const s=stepPose(createPose(),{look:-1,nod:0,pointer:{look:1,nod:1},pointerWeight:.75},1/60,true);
  close(s.look,.5);close(s.nod,.75);assert.equal(s.breath,0);assert.equal(s.lookVelocity,0);
});
test('manual blink closes fully then opens smoothly; no blink under paused idle',()=>{
  let s=stepPose(createPose(),{blinkRequested:true},1/120,false),max=0;
  for(let i=0;i<45;i++){s=stepPose(s,{},1/120,false);max=Math.max(max,s.blink);}
  assert.equal(max,1);assert.equal(s.blink,0);assert.equal(s.blinkTime,-1);
  close(blinkCurve(.105),1);close(blinkCurve(.32),0);
  const paused=createPose({paused:true});assert.deepEqual(stepPose(paused,{},.1,false),paused);
});
test('autonomous blink repeats within 4.5–6.5 seconds; reduced motion suppresses idle',()=>{
  let s=createPose(),elapsed=0,last=0,intervals=[];
  for(let i=0;i<2400;i++){
    const n=stepPose(s,{},1/60,false);elapsed+=1/60;
    if(n.blinkCount>s.blinkCount){intervals.push(elapsed-last);last=elapsed;}s=n;
  }
  assert.ok(intervals.length>=6);for(const n of intervals)assert.ok(n>=4.5&&n<=6.5);
  let reduced=createPose();for(let i=0;i<1000;i++)reduced=stepPose(reduced,{},.1,true);assert.equal(reduced.blinkCount,0);
});
test('query parser validates and clamps deterministic QA captures',()=>{
  const p=parseQueryParams('?target=left&mode=flat&blink=1&still=1&reducedMotion=1');
  assert.deepEqual(p,{target:'left',mode:'flat',blink:1,hasBlink:true,still:true,reducedMotion:true});
  assert.equal(parseQueryParams('?target=__proto__&mode=nope').target,'center');
  assert.equal(parseQueryParams('?blink=abc').hasBlink,false);
  assert.equal(parseQueryParams('?blink=9').blink,1);assert.equal(parseQueryParams('?blink=-1').blink,0);
});
test('desktop and mobile cover fill the viewport and seat talons exactly on perch',()=>{
  for(const [w,h] of [[1280,900],[390,844],[768,1024],[844,390]]){
    const l=getStageLayout(w,h);
    assert.ok(l.bgX<=0&&l.bgY<=0);assert.ok(l.bgX+l.bgWidth>=w-1e-9&&l.bgY+l.bgHeight>=h-1e-9);
    close(l.bgY+l.bgHeight*.75,l.perch,1e-9);close(l.owlY+l.owlSize*.945,l.perch,1e-9);
    for(const t of Object.values(TARGETS))assert.ok(t.x*w>=24&&t.x*w<=w-24&&t.y*h>=24&&t.y*h<=h-24);
  }
  const mobile=getStageLayout(390,844);const silhouette=mobile.owlSize*.68/390;
  assert.ok(silhouette>=.55&&silhouette<=.65);
});
test('625-vertex CPU benchmark (informational, actual reusable vertex buffer)',()=>{
  const pose={look:.8,nod:-.4,breath:.5,blink:0};
  const vertices=new Float32Array(2500), uv=new Float64Array(1250);
  for(let i=0;i<625;i++){uv[i*2]=(i%25)/24;uv[i*2+1]=Math.floor(i/25)/24;}
  const run=()=>{for(let i=0;i<625;i++){const p=deform(uv[i*2],uv[i*2+1],pose,'mesh');vertices[i*4]=p.u;vertices[i*4+1]=p.v;}};
  for(let i=0;i<5000;i++)run();
  const samples=[];
  for(let j=0;j<7;j++){const start=performance.now();for(let i=0;i<500;i++)run();samples.push((performance.now()-start)/500);}
  samples.sort((a,b)=>a-b);
  console.log(`625 vertices + Float32 writes: median ${samples[3].toFixed(4)} ms/frame (Node, unthrottled)`);
  assert.ok(vertices.every(Number.isFinite));
});
