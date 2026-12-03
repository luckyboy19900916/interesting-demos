/** DOM-free numerical core. Matrices are column-major, OpenGL right-handed. */
export const CAMERA_PRESETS = Object.freeze({
  overview: Object.freeze({ target: Object.freeze([-0.10, 0.90, 0]), distance: 7.4, yaw: 0.63, pitch: 0.34 }),
  lantern: Object.freeze({ target: Object.freeze([-0.15, 1.85, -0.10]), distance: 3.4, yaw: -0.45, pitch: 0.16 }),
  arch: Object.freeze({ target: Object.freeze([0.15, 0.72, -0.25]), distance: 6.2, yaw: 2.55, pitch: 0.28 }),
  cove: Object.freeze({ target: Object.freeze([0.20, 0.68, 0.16]), distance: 6.8, yaw: 0.96, pitch: 0.66 }),
});
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export function parseSplatBuffer(arrayBuffer) {
  if (!(arrayBuffer instanceof ArrayBuffer) || !arrayBuffer.byteLength || arrayBuffer.byteLength % 32) {
    throw new RangeError('Splat data must be a nonempty ArrayBuffer of 32-byte records.');
  }
  const count = arrayBuffer.byteLength / 32;
  const data = new DataView(arrayBuffer);
  const positions = new Float32Array(count * 3), colors = new Uint8Array(count * 4);
  const covariances = new Float32Array(count * 6);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count; i++) {
    const b = i * 32;
    for (let j = 0; j < 3; j++) {
      const p = data.getFloat32(b + j * 4, true);
      if (!Number.isFinite(p)) throw new RangeError(`Nonfinite position at record ${i}`);
      positions[i * 3 + j] = p;
      min[j] = Math.min(min[j], p); max[j] = Math.max(max[j], p);
    }
    const sx = data.getFloat32(b + 12, true), sy = data.getFloat32(b + 16, true), sz = data.getFloat32(b + 20, true);
    if (![sx, sy, sz].every(s => Number.isFinite(s) && s >= 0)) throw new RangeError(`Invalid scale at record ${i}`);
    let w = (data.getUint8(b + 28) - 128) / 128, x = (data.getUint8(b + 29) - 128) / 128;
    let y = (data.getUint8(b + 30) - 128) / 128, z = (data.getUint8(b + 31) - 128) / 128;
    const norm = Math.hypot(w, x, y, z);
    if (norm === 0) { w = 1; } else { w /= norm; x /= norm; y /= norm; z /= norm; }
    const r00 = 1 - 2*(y*y+z*z), r01 = 2*(x*y-w*z), r02 = 2*(x*z+w*y);
    const r10 = 2*(x*y+w*z), r11 = 1 - 2*(x*x+z*z), r12 = 2*(y*z-w*x);
    const r20 = 2*(x*z-w*y), r21 = 2*(y*z+w*x), r22 = 1 - 2*(x*x+y*y);
    const a = sx*sx, c = sy*sy, d = sz*sz, k = i*6;
    covariances[k] = a*r00*r00+c*r01*r01+d*r02*r02;
    covariances[k+1] = a*r00*r10+c*r01*r11+d*r02*r12;
    covariances[k+2] = a*r00*r20+c*r01*r21+d*r02*r22;
    covariances[k+3] = a*r10*r10+c*r11*r11+d*r12*r12;
    covariances[k+4] = a*r10*r20+c*r11*r21+d*r12*r22;
    covariances[k+5] = a*r20*r20+c*r21*r21+d*r22*r22;
    for (let j = 0; j < 4; j++) colors[i*4+j] = data.getUint8(b+24+j);
  }
  const center = min.map((v, i) => (v + max[i]) / 2);
  let radius = 0;
  for (let i = 0; i < count; i++) radius = Math.max(radius, Math.hypot(positions[3*i]-center[0], positions[3*i+1]-center[1], positions[3*i+2]-center[2]));
  return { count, positions, colors, covariances, bounds: { min, max, center, radius } };
}

/** Two 8-bit radix passes; exact in-bucket refinement makes depth order strict.
 * All storage and closures are allocated here, never in sortBackToFront. */
export function createDepthSorter(count) {
  if (!Number.isInteger(count) || count < 0) throw new RangeError('Invalid splat count');
  const indices = new Uint32Array(count), scratch = new Uint32Array(count);
  const keys = new Uint16Array(count), depths = new Float64Array(count), histogram = new Uint32Array(256);
  const greater = (a, b) => depths[a] > depths[b] || (depths[a] === depths[b] && a > b);
  function sift(start, size, root) {
    const value = indices[start + root];
    for (let child = root*2+1; child < size; child = root*2+1) {
      if (child+1 < size && greater(indices[start+child+1], indices[start+child])) child++;
      if (!greater(indices[start+child], value)) break;
      indices[start+root] = indices[start+child]; root = child;
    }
    indices[start+root] = value;
  }
  function sortBackToFront(positions, viewMatrix) {
    if (positions.length !== count*3 || viewMatrix.length !== 16) throw new RangeError('Invalid sorter input');
    let minDepth = Infinity, maxDepth = -Infinity;
    for (let i=0; i<count; i++) {
      const z = viewMatrix[2]*positions[i*3]+viewMatrix[6]*positions[i*3+1]+viewMatrix[10]*positions[i*3+2]+viewMatrix[14];
      depths[i] = z; indices[i] = i;
      minDepth = Math.min(minDepth, z); maxDepth = Math.max(maxDepth, z);
    }
    const scale = maxDepth > minDepth ? 65535/(maxDepth-minDepth) : 0;
    for (let i=0; i<count; i++) keys[i] = Math.min(65535, (depths[i]-minDepth)*scale);
    for (let pass=0; pass<2; pass++) {
      const source = pass === 0 ? indices : scratch, dest = pass === 0 ? scratch : indices, shift = pass*8;
      histogram.fill(0);
      for (let i=0; i<count; i++) histogram[(keys[source[i]] >>> shift)&255]++;
      let sum=0;
      for (let b=0; b<256; b++) { const n=histogram[b]; histogram[b]=sum; sum+=n; }
      for (let i=0; i<count; i++) { const id=source[i]; dest[histogram[(keys[id] >>> shift)&255]++]=id; }
    }
    // Radix bins are monotonic but quantized; refine only collisions.
    for (let start=0; start<count;) {
      let end=start+1;
      while (end<count && keys[indices[end]] === keys[indices[start]]) end++;
      const size=end-start;
      if (size <= 32) {
        for (let i=start+1; i<end; i++) {
          const id=indices[i]; let j=i;
          while (j>start && greater(indices[j-1], id)) { indices[j]=indices[j-1]; j--; }
          indices[j]=id;
        }
      } else {
        // Bounded O(n log n), even for adversarial bins; no recursive stack.
        for (let i=(size>>>1)-1; i>=0; i--) sift(start,size,i);
        for (let n=size-1; n>0; n--) {
          const id=indices[start]; indices[start]=indices[start+n]; indices[start+n]=id; sift(start,n,0);
        }
      }
      start=end;
    }
    return indices;
  }
  return { sortBackToFront };
}

/** W = column-major world-to-view rotation. Projection is in screen pixels.
 * J rows = [-fx/z, 0, fx*tx/z²], [0, -fy/z, fy*ty/z²].
 * This sign convention matches RH clip projection, including off-diagonal terms.
 * The low-pass 0.3 I is added BEFORE covScale, identically to the shader. */
export function projectCovariance2D(cov3D6, viewPos, viewRot9, fx, fy, tanFovX, tanFovY, covScale = 1.0) {
  const [x,y,z] = viewPos;
  if (!(z < 0)) throw new RangeError('Projection requires a point in front of the RH camera');
  const tx=clamp(x/z,-1.3*tanFovX,1.3*tanFovX)*z, ty=clamp(y/z,-1.3*tanFovY,1.3*tanFovY)*z;
  const [a,b,c,d,e,f]=cov3D6, W=viewRot9;
  const jx=[-fx/z,0,fx*tx/(z*z)], jy=[0,-fy/z,fy*ty/(z*z)];
  const u=[0,0,0], v=[0,0,0];
  for (let k=0;k<3;k++) {
    u[k]=jx[0]*W[k*3]+jx[1]*W[k*3+1]+jx[2]*W[k*3+2];
    v[k]=jy[0]*W[k*3]+jy[1]*W[k*3+1]+jy[2]*W[k*3+2];
  }
  const bilinear=(p,q)=>p[0]*(a*q[0]+b*q[1]+c*q[2])+p[1]*(b*q[0]+d*q[1]+e*q[2])+p[2]*(c*q[0]+e*q[1]+f*q[2]);
  const c00=(bilinear(u,u)+0.3)*covScale, c01=bilinear(u,v)*covScale, c11=(bilinear(v,v)+0.3)*covScale;
  const mid=(c00+c11)*0.5, delta=Math.hypot((c00-c11)*0.5,c01);
  const lambda1=Math.max(mid+delta,1e-6), lambda2=Math.max(mid-delta,1e-6);
  const angle=delta>1e-8 ? 0.5*Math.atan2(2*c01,c00-c11) : 0;
  const axis1=[Math.cos(angle),Math.sin(angle)], axis2=[-axis1[1],axis1[0]];
  return { covariance: [c00,c01,c11], lambda1, lambda2, axis1, axis2 };
}

export function createOrbitCamera(options = {}) {
  const preset=Object.hasOwn(CAMERA_PRESETS,options.preset) ? CAMERA_PRESETS[options.preset] : CAMERA_PRESETS.overview;
  return { target: Array.from(options.target || preset.target), distance: clamp(options.distance ?? preset.distance,2.2,14),
    yaw: options.yaw ?? preset.yaw, pitch: clamp(options.pitch ?? preset.pitch,-0.12,1.38),
    fovYDeg: options.fovYDeg ?? 40, aspect: options.aspect ?? 1, viewMatrix: new Float32Array(16) };
}
export function effectiveCameraDistance(cam) {
  // Balanced portrait focal framing (confident gallery scale without side clipping).
  const a=Math.min(1,Math.max(0.1,cam.aspect ?? 1));
  return cam.distance * Math.sqrt(1 + 0.96*(1/(a*a)-1));
}
export function computeViewMatrix(cam, out = cam.viewMatrix || new Float32Array(16)) {
  const sy=Math.sin(cam.yaw), cy=Math.cos(cam.yaw), sp=Math.sin(cam.pitch), cp=Math.cos(cam.pitch);
  const d=effectiveCameraDistance(cam), t=cam.target;
  const ty=t[1] - (cam.shortLandscapeLift ?? 0);
  // Camera basis: right=(cy,0,-sy), up=(-sy*sp,cp,-cy*sp), back=(sy*cp,sp,cy*cp).
  out[0]=cy; out[1]=-sy*sp; out[2]=sy*cp; out[3]=0;
  out[4]=0; out[5]=cp; out[6]=sp; out[7]=0;
  out[8]=-sy; out[9]=-cy*sp; out[10]=cy*cp; out[11]=0;
  out[12]=-(cy*t[0]-sy*t[2]); out[13]=-(-sy*sp*t[0]+cp*ty-cy*sp*t[2]);
  out[14]=-(sy*cp*t[0]+sp*ty+cy*cp*t[2]+d); out[15]=1;
  return out;
}
export function computeProjectionMatrix(fovYRad, aspect, near, far, out = new Float32Array(16)) {
  if (!(fovYRad>0 && fovYRad<Math.PI && aspect>0 && near>0 && far>near)) throw new RangeError('Invalid perspective');
  out.fill(0); const f=1/Math.tan(fovYRad/2);
  out[0]=f/aspect; out[5]=f; out[10]=(far+near)/(near-far); out[11]=-1; out[14]=2*far*near/(near-far);
  return out;
}
export function parseQueryParams(search = '') {
  const q=new URLSearchParams(search), preset=Object.hasOwn(CAMERA_PRESETS,q.get('preset')) ? q.get('preset') : 'overview';
  const out={ mode:q.get('mode')==='pixel'?'pixel':'smooth', preset, still:q.get('still')==='1', reducedMotion:q.get('reducedMotion')==='1' };
  for (const [key,name,lo,hi] of [['yaw','yaw',-Infinity,Infinity],['pitch','pitch',-0.12,1.38],['dist','distance',2.2,14]]) {
    if (q.has(key) && q.get(key).trim() !== '' && Number.isFinite(Number(q.get(key)))) out[name]=clamp(Number(q.get(key)),lo,hi);
  }
  return out;
}
