// Small things in the air: sparks, hearts, puffs, notes from the towers, and the sound of sleeping.
import * as THREE from 'three';

export const SPARK = 0; export const HEART = 1; export const RING = 2; export const PUFF = 3; export const ZED = 4; export const LEAF = 5; export const NOTE = 6;
export function bits(n = 260) {
  const pos = new Float32Array(n * 3); const col = new Float32Array(n * 4); const how = new Float32Array(n * 2); const g = new THREE.BufferGeometry(); const A = new THREE.BufferAttribute(pos, 3); const B = new THREE.BufferAttribute(col, 4); const C = new THREE.BufferAttribute(how, 2); for (const a of [A, B, C]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', A); g.setAttribute('aCol', B); g.setAttribute('aHow', C); const uPx = { value: 800 };
  const mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uPx }, vertexShader: 'attribute vec4 aCol; attribute vec2 aHow; uniform float uPx; varying vec4 vC; varying float vK; varying vec2 vP; void main() { vP = position.xy; vC = aCol; vK = aHow.x; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = aHow.y * uPx / -p.z; if (aHow.y <= 0.) gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: `varying vec4 vC; varying float vK; varying vec2 vP; void main() { vec2 q = gl_PointCoord * 2. - 1.; float a; float r = length(q);
    if (vK < .5) { vec2 p = abs(q); a = smoothstep(.06, -.04, pow(p.x, .6) + pow(p.y, .6) - .95); }
    else if (vK < 1.5) { vec2 p = vec2(abs(q.x), -q.y) * 1.12 + vec2(0., -.10); p.y += .18; float d = length(p - vec2(.36, .28)) - .42; vec2 e = vec2(p.x + p.y * 0. , p.y); d = min(d, max(dot(vec2(e.x, -e.y), vec2(.74, .67)) - .56, max(e.y - .30, e.x - .80))); a = smoothstep(.05, -.05, d); }
    else if (vK < 2.5) a = smoothstep(.12, .04, abs(r - .84));
    else if (vK < 3.5) a = smoothstep(.96, .86, r);
    else if (vK < 4.5) { vec2 p = q * 1.25; float d = min(min(max(abs(p.y - .62) - .13, abs(p.x) - .66), max(abs(p.y + .62) - .13, abs(p.x) - .66)), max(abs(p.x + p.y) * .7 - .13, abs(p.y) - .62)); a = smoothstep(.06, -.04, d); }
    else if (vK < 5.5) { float t = vC.r * 40. + vP.x * 3. + vP.y * 2.; vec2 p = mat2(cos(t), sin(t), -sin(t), cos(t)) * q; a = smoothstep(.05, -.03, length(vec2(p.x, abs(p.y) + .55)) - .98) ; }
    else { vec2 p = q * 1.2; float d = length((p - vec2(-.22, -.52)) * vec2(1., 1.3)) - .30; d = min(d, max(abs(p.x - .05) - .07, abs(p.y + .02) - .55)); d = min(d, max(max(abs(p.x - .28) - .26, abs(p.y - .42 + (p.x - .05) * .5) - .09), -p.x + .05)); a = smoothstep(.05, -.04, d); }
    gl_FragColor = vec4(vC.rgb, min(1., a) * vC.a); }` })); mesh.frustumCulled = false; mesh.renderOrder = 20;
  const all = Array.from({ length: n }, () => ({ t: 1 })); let at = 0; const COL = [[1.6, 1.25, 0.62], [1.5, 0.52, 0.48], [0.95, 0.9, 0.75], [0.80, 0.86, 1.0], [1.3, 1.18, 0.86], [0.42, 0.52, 0.36], [1.55, 1.12, 0.52]]; const SIZE = [0.20, 0.30, 0.3, 0.30, 0.30, 0.17, 0.34];
  return { mesh, uPx,
    add(kind, x, y, z, o = {}) { Object.assign(all[at], { kind, x, y, z, vx: 0, vy: 0, vz: 0, life: 1, size: SIZE[kind], grow: 0, pull: 0, drag: 0, alpha: 1, col: COL[kind], t: 0 }, o); at = (at + 1) % n; },
    step(dt) { all.forEach((s, i) => { if (s.t >= 1) { how[i * 2 + 1] = 0; return; } s.t = Math.min(1, s.t + dt / s.life); s.vy -= s.pull * dt; const k = Math.exp(-s.drag * dt); s.vx *= k; s.vy *= k; s.vz *= k; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; pos.set([s.x, s.y, s.z], i * 3); const f = Math.min(1, s.t * 8) * Math.min(1, (1 - s.t) * 2.2); col.set([...s.col, s.alpha * f], i * 4); how[i * 2] = s.kind; how[i * 2 + 1] = s.t >= 1 ? 0 : s.size + s.grow * s.t; }); A.needsUpdate = B.needsUpdate = C.needsUpdate = true; } };
}
