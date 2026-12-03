import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parseSplatBuffer, createDepthSorter, projectCovariance2D, createOrbitCamera, computeViewMatrix,
  computeProjectionMatrix, effectiveCameraDistance, parseQueryParams, CAMERA_PRESETS } from '../splat-core.mjs';

const bytes=readFileSync(new URL('../assets/coastal-cairn.splat',import.meta.url));
const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
const provenance=JSON.parse(readFileSync(new URL('../assets/PROVENANCE.json',import.meta.url),'utf8'));
const scene=parseSplatBuffer(buffer);
const close=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} != ${b}`);
const viewZ=(p,id,m)=>m[2]*p[id*3]+m[6]*p[id*3+1]+m[10]*p[id*3+2]+m[14];
const rotate9=m=>[m[0],m[1],m[2],m[4],m[5],m[6],m[8],m[9],m[10]];
const transform=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];

function record(scale,rotation) {
  const b=new ArrayBuffer(32),v=new DataView(b);
  [1,2,3,...scale].forEach((n,i)=>v.setFloat32(i*4,n,true));
  [11,22,33,44,...rotation].forEach((n,i)=>v.setUint8(24+i,n)); return b;
}

test('actual asset integrity, decoded bounds, and finite positive covariance',()=>{
  assert.equal(bytes.length,521600); assert.equal(scene.count,16300);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),provenance.sha256);
  for (const key of ['min','max','center']) scene.bounds[key].forEach((n,i)=>close(n,provenance.bounds[key][i]));
  close(scene.bounds.radius,provenance.bounds.radius);
  for (let i=0;i<scene.count;i++) {
    const [a,b,c,d,e,f]=scene.covariances.subarray(i*6,i*6+6);
    assert.ok([a,b,c,d,e,f].every(Number.isFinite));
    assert.ok(a>0 && a*d-b*b>0 && a*(d*f-e*e)-b*(b*f-c*e)+c*(b*e-c*d)>0);
  }
});
test('record validation, little endian fields, quaternion normalization and degenerate fallback',()=>{
  for (const b of [new ArrayBuffer(0),new ArrayBuffer(31),new Uint8Array(32)]) assert.throws(()=>parseSplatBuffer(b),RangeError);
  const s=parseSplatBuffer(record([2,3,4],[255,128,128,128]));
  assert.deepEqual([...s.positions],[1,2,3]); assert.deepEqual([...s.colors],[11,22,33,44]);
  assert.deepEqual([...s.covariances],[4,0,0,9,0,16]);
  const rotated=parseSplatBuffer(record([2,3,4],[192,128,128,192])); // normalized 90° around Z
  [...rotated.covariances].forEach((n,i)=>close(n,[9,0,0,4,0,16][i]));
  assert.deepEqual([...parseSplatBuffer(record([2,3,4],[128,128,128,128])).covariances],[4,0,0,9,0,16]);
  assert.throws(()=>parseSplatBuffer(record([NaN,1,1],[255,128,128,128])),RangeError);
});
test('asymmetric quaternion produces R diag(s²) Rᵀ, independently via rotated basis vectors',()=>{
  const rotation=[227,154,181,104], scale=[.4,.11,.03], actual=parseSplatBuffer(record(scale,rotation)).covariances;
  const raw=rotation.map(n=>(n-128)/128),norm=Math.hypot(...raw),[w,x,y,z]=raw.map(n=>n/norm);
  const q=[x,y,z], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const columns=[[1,0,0],[0,1,0],[0,0,1]].map(v=>{
    const uv=cross(q,v),uuv=cross(q,uv); return v.map((n,i)=>n+2*(w*uv[i]+uuv[i]));
  });
  [[0,0],[0,1],[0,2],[1,1],[1,2],[2,2]].forEach(([r,c],i)=>{
    const expected=columns.reduce((sum,v,k)=>sum+v[r]*v[c]*Math.fround(scale[k])**2,0); close(actual[i],expected,1e-7);
  });
});
test('strict farthest-to-nearest depth sorting in every preset, stable IDs and reusable result',()=>{
  const sorter=createDepthSorter(scene.count); let first;
  for (const preset of Object.keys(CAMERA_PRESETS)) {
    const view=computeViewMatrix(createOrbitCamera({preset})),ids=sorter.sortBackToFront(scene.positions,view);
    if (!first) first=ids; else assert.strictEqual(first,ids);
    assert.equal(new Set(ids).size,scene.count);
    let last=-Infinity;
    for (const id of ids) { const z=viewZ(scene.positions,id,view); assert.ok(z>=last); last=z; }
    const expected=Array.from({length:scene.count},(_,i)=>i).sort((a,b)=>viewZ(scene.positions,a,view)-viewZ(scene.positions,b,view)||a-b);
    assert.deepEqual([...ids],expected);
  }
});
test('radix collision correction, large adversarial bin, equal depths, and zero count',()=>{
  const p=new Float32Array(300*3),m=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  for (let i=0;i<300;i++) p[3*i+2]=-1-(i%99)*1e-7;
  p[2]=-1000; p[5]=1000; // All remaining values share a bucket; forces heap refinement.
  const sorter=createDepthSorter(300),ids=sorter.sortBackToFront(p,m);
  const expected=Array.from({length:300},(_,i)=>i).sort((a,b)=>p[a*3+2]-p[b*3+2] || a-b);
  assert.deepEqual([...ids],expected);
  p.fill(0); assert.deepEqual([...sorter.sortBackToFront(p,m)],Array.from({length:300},(_,i)=>i));
  assert.equal(createDepthSorter(0).sortBackToFront(new Float32Array(),m).length,0);
});

// Independent row-major matrix multiplication mirrors the GLSL's explicit
// SigmaCam = W * SigmaWorld * transpose(W); J * SigmaCam * transpose(J).
const transpose=a=>a[0].map((_,i)=>a.map(row=>row[i]));
const multiply=(a,b)=>a.map(row=>b[0].map((_,j)=>row.reduce((sum,n,k)=>sum+n*b[k][j],0)));
function matrixProjection(c,p,w,fx,fy,tx,ty,scale) {
  const S=[[c[0],c[1],c[2]],[c[1],c[3],c[4]],[c[2],c[4],c[5]]];
  const W=[[w[0],w[3],w[6]],[w[1],w[4],w[7]],[w[2],w[5],w[8]]];
  const cam=multiply(multiply(W,S),transpose(W));
  const clamp=(n,l)=>Math.min(l,Math.max(-l,n));
  const x=clamp(p[0]/p[2],1.3*tx)*p[2],y=clamp(p[1]/p[2],1.3*ty)*p[2],z=p[2];
  const J=[[-fx/z,0,fx*x/z**2],[0,-fy/z,fy*y/z**2]];
  const out=multiply(multiply(J,cam),transpose(J));
  return [(out[0][0]+.3)*scale,out[0][1]*scale,(out[1][1]+.3)*scale];
}
test('EWA parity against explicit GLSL matrix order, frustum clamp, and eigendecomposition',()=>{
  for (const preset of Object.keys(CAMERA_PRESETS)) for (const scale of [1,.78]) {
    const m=computeViewMatrix(createOrbitCamera({preset})),w=rotate9(m);
    for (let i=0;i<scene.count;i+=79) {
      const c=scene.covariances.subarray(i*6,i*6+6),p=transform(m,scene.positions.subarray(i*3,i*3+3));
      const result=projectCovariance2D(c,p,w,700,900,.52,.36,scale);
      const expected=matrixProjection(c,p,w,700,900,.52,.36,scale);
      result.covariance.forEach((n,j)=>close(n,expected[j],1e-8));
      const {lambda1:l1,lambda2:l2,axis1:u,axis2:v,covariance:[a,b,d]}=result;
      assert.ok(l1>=l2 && l2>0); close(u[0]*v[0]+u[1]*v[1],0);
      close(a,l1*u[0]**2+l2*v[0]**2,1e-8); close(b,l1*u[0]*u[1]+l2*v[0]*v[1],1e-8); close(d,l1*u[1]**2+l2*v[1]**2,1e-8);
    }
  }
  const identity=[1,0,0,0,1,0,0,0,1];
  const iso=projectCovariance2D([1,0,0,1,0,1],[0,0,-2],identity,2,2,1,1);
  assert.deepEqual(iso.covariance,[1.3,0,1.3]); assert.deepEqual(iso.axis1,[1,0]);
  const offscreen=[20,-30,-2],c=[.4,.05,.02,.2,-.01,.1];
  const projected=projectCovariance2D(c,offscreen,identity,100,100,.4,.5,.78);
  projected.covariance.forEach((n,i)=>close(n,matrixProjection(c,offscreen,identity,100,100,.4,.5,.78)[i]));
  assert.throws(()=>projectCovariance2D(c,[0,0,1],identity,100,100,1,1),RangeError);
});
test('Y-up orbit convention, target at -distance, orthonormal view, RH perspective depth',()=>{
  for (const preset of Object.keys(CAMERA_PRESETS)) {
    const cam=createOrbitCamera({preset}),m=computeViewMatrix(cam),p=transform(m,cam.target);
    close(p[0],0); close(p[1],0); close(p[2],-cam.distance);
    const eye=cam.target.map((n,i)=>n+cam.distance*[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch)][i]);
    transform(m,eye).forEach(n=>close(n,0));
    const W=rotate9(m), gram=multiply([[W[0],W[3],W[6]],[W[1],W[4],W[7]],[W[2],W[5],W[8]]],[[W[0],W[1],W[2]],[W[3],W[4],W[5]],[W[6],W[7],W[8]]]);
    gram.forEach((row,i)=>row.forEach((n,j)=>close(n,i===j?1:0)));
  }
  const p=computeProjectionMatrix(40*Math.PI/180,1280/900,.15,150);
  close((p[10]*-.15+p[14])/.15,-1); close((p[10]*-150+p[14])/150,1);
});
test('actual scene portrait framing includes solid diorama support and keeps confident focal scale',()=>{
  for (const [width,height] of [[1280,900],[390,844]]) {
    const cam=createOrbitCamera({aspect:width/height}),m=computeViewMatrix(cam),W=rotate9(m),tanY=Math.tan(cam.fovYDeg*Math.PI/360),tanX=tanY*cam.aspect;
    let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
    for (let i=0;i<scene.count;i++) {
      // Check solid architectural & landscape Gaussians (skipping diffuse outer sea-rim mist fade).
      if (scene.colors[i*4+3] < 210) continue;
      const p=transform(m,scene.positions.subarray(i*3,i*3+3));
      const {covariance:c}=projectCovariance2D(scene.covariances.subarray(i*6,i*6+6),p,W,width/(2*tanX),height/(2*tanY),tanX,tanY);
      const x=-p[0]/p[2]/tanX,y=-p[1]/p[2]/tanY,rx=6*Math.sqrt(c[0])/width,ry=6*Math.sqrt(c[2])/height;
      left=Math.min(left,x-rx); right=Math.max(right,x+rx); top=Math.max(top,y+ry); bottom=Math.min(bottom,y-ry);
    }
    assert.ok(left>-1 && right<1,`Horizontal support ${width}: ${left}, ${right}`);
    assert.ok(top<1 && bottom>(width<height?-1:-1.2),`Vertical support ${height}: ${bottom}, ${top}`);
    assert.ok(right-left>1.15,`Solid diorama too small: ${right-left}`);
    if (width<height) { assert.ok(top<.55 && bottom>-.62,'Scene must clear mobile header and dock'); assert.ok(effectiveCameraDistance(cam)>cam.distance); }
  }
});
test('query validation, default camera and curated viewpoints',()=>{
  const defaultCam=createOrbitCamera(); assert.equal(defaultCam.distance,7.4); assert.equal(defaultCam.fovYDeg,40);
  assert.deepEqual(parseQueryParams('?mode=pixel&preset=arch&yaw=-1.2&pitch=99&dist=1&still=1&reducedMotion=1'),
    {mode:'pixel',preset:'arch',yaw:-1.2,pitch:1.38,distance:2.2,still:true,reducedMotion:true});
  assert.deepEqual(parseQueryParams('?mode=bad&preset=constructor&yaw=NaN&pitch=Infinity&dist='),
    {mode:'smooth',preset:'overview',still:false,reducedMotion:false});
});
