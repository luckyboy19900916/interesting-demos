// The block of river: its shape, and the two things every surface in it has to know - how deep it lies, and how much
// snow is on it.
import * as THREE from 'three';

let seed = 11;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const R = (a, b) => a + (b - a) * rnd();
export const HALF = 8; export const FLOOR = -2.75;
export const T = { value: 0 };
/** How high the water stands: 0 when the river is full, LOW when it has run out. */
export const LEVEL = { value: 0 }; export const LOW = -2.16;
/** Where the plug is, and the pool the koi are left with. */
export const HOLE = new THREE.Vector2(4.55, 2.0); const POOL = [5.0, 5.2];
/** The creatures' homes, and room to move in: x, z, radius. */
export const CRABS = [[2.5, 1.5], [4.75, 0.75], [5.5, 2.3]]; export const CLAM = [3.35, 2.55];
const CLEAR = [[HOLE.x, HOLE.y, 0.55], ...CRABS.map(([x, z]) => [x, z, 0.6]), [...CLAM, 0.45], [2.5, -0.9, 0.9], [4.2, -0.3, 0.75]];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How far inland a point is: positive on the bank, negative out in the river. */
export const inland = (x, z) => 0.9 - 6.4 * (x + HALF) / (2 * HALF) + 0.32 * Math.sin(x * 1.1) + 0.18 * Math.sin(x * 2.7 + 1) - z;
export function ground(x, z) {
  const s = inland(x, z);
  const bump = 0.05 * Math.sin(x * 2.3 + z) * Math.sin(z * 1.9 - x * 0.7);
  if (s > 0) return 0.04 + 0.62 * smooth(0, 1.0, s) + 0.35 * smooth(1.5, 6, s) + bump;
  return 0.04 - 2.2 * (1 - Math.exp(s / 2.3)) + bump * 2.0 - 0.46 * Math.exp(-((x - POOL[0]) ** 2 + (z - POOL[1]) ** 2) / 2.4);
}

/** Teach a standard material about the river: below the water it is seen through it, where the water has been it is wet,
 *  and `snow` settles on what faces up. */
export function weather(m, { snow = 0, line = 0.12, patchy = 0 } = {}) {
  m.userData.weather = { snow, line, patchy };
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = T; s.uniforms.uLevel = LEVEL;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp4 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwp4 = instanceMatrix * wp4;\n#endif\nvWp = (modelMatrix * wp4).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; uniform float uTime, uLevel;
      vec2 hh(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
      float net(vec2 p, float t) { vec2 i = floor(p), f = fract(p); float a = 8.0, b = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 o = 0.5 + 0.42 * sin(t + 6.283 * hh(i + g)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return smoothstep(0.10, 0.0, b - a); }
    `).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${snow ? `{ vec3 wn = inverseTransformDirection(normal, viewMatrix); float n = hh(floor(vWp.xz * 9.0)).x * 0.10 + 0.12 * sin(vWp.x * 7.0 + vWp.z * 5.0);
        float k = smoothstep(${(0.75 - snow * 0.45).toFixed(2)}, ${(0.95 - snow * 0.45).toFixed(2)}, wn.y + n) * smoothstep(${line.toFixed(2)}, ${(line + 0.2).toFixed(2)}, vWp.y); ${patchy ? `k *= smoothstep(${patchy.toFixed(2)}, ${(patchy + 0.12).toFixed(2)}, 0.5 + 0.3 * sin(vWp.x * 4.1 + 1.3 * sin(vWp.z * 2.7)) * sin(vWp.z * 3.3 + vWp.x) + 0.2 * sin(vWp.x * 11.0) * sin(vWp.z * 9.0 + 2.0)); ` : ''}diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.91, 0.98), k); roughnessFactor = mix(roughnessFactor, 0.85, k); }` : ''}
      { float wet = smoothstep(0.1, -0.06, vWp.y) * step(uLevel, vWp.y); diffuseColor.rgb *= 1.0 - 0.22 * wet; roughnessFactor = mix(roughnessFactor, 0.3, wet * 0.85); }`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      if (vWp.y < uLevel) { float d = uLevel - vWp.y; float path = d * (0.55 + 0.75 / max(0.3, normalize(cameraPosition - vWp).y));
        vec2 p = vWp.xz + 0.12 * sin(vWp.zx * 2.1 + uTime * 0.7); float big = 0.5 + 0.5 * sin(p.x * 0.8 + uTime * 0.3) * sin(p.y * 0.7 - uTime * 0.2); big = smoothstep(0.15, 0.95, big); float c = net(p * 1.75 + 0.35 * sin(p.yx * 2.3 + 1.0), uTime * 0.8) * 0.85 * (0.12 + big) + net(p * 3.9 + 0.3 * sin(p.yx * 4.0) + 4.0, uTime) * 0.50 * (1.05 - big);
        gl_FragColor.rgb = gl_FragColor.rgb * exp(-vec3(0.40, 0.17, 0.18) * path) + vec3(0.001, 0.0085, 0.0145) * (1.0 - exp(-path * 0.5));
        gl_FragColor.rgb += (min(gl_FragColor.rgb, vec3(0.5)) * 1.7 + vec3(0.006, 0.030, 0.029)) * c * exp(-d * 0.22) * smoothstep(0.0, 0.25, d); }`);
  };
  m.customProgramCacheKey = () => `w${snow}|${line}|${patchy}`;
  return m;
}

export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function texture(w, h, draw, { repeat = null, colour = true } = {}) {
  const t = new THREE.CanvasTexture(canvas(w, h, draw));
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 4; return t;
}

/** The land and the river bed, and the cut earth round the edge. */
export function block() {
  const g = new THREE.Group(); const N = 190;
  const pebbles = texture(512, 512, (q) => {
    q.fillStyle = '#707070'; q.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) { const x = R(0, 512); const y = R(0, 512); const r = R(4, 17); for (const [ox, oy] of [[0, 0], [512, 0], [0, 512], [-512, 0], [0, -512]]) { const gr = q.createRadialGradient(x + ox - r * 0.2, y + oy - r * 0.2, 0, x + ox, y + oy, r); gr.addColorStop(0, '#b8b8b8'); gr.addColorStop(0.8, '#808080'); gr.addColorStop(1, '#3a3a3a'); q.fillStyle = gr; q.beginPath(); q.ellipse(x + ox, y + oy, r, r * 0.75, x, 0, 6.3); q.fill(); } }
  }, { repeat: [5, 5], colour: false });
  const geo = new THREE.PlaneGeometry(HALF * 2, HALF * 2, N, N); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position; const col = new Float32Array(p.count * 3); const c = new THREE.Color(); const d = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i); const z = p.getZ(i); p.setY(i, ground(x, z)); const s = inland(x, z);
    c.set(0x74604a).lerp(d.set(0x8a5836), smooth(-2.4, -0.3, s)).lerp(d.set(0xd9deea), smooth(0.0, 0.3, s + 0.12 * Math.sin(x * 6) * Math.sin(z * 5)));
    c.multiplyScalar(s > 0.4 ? R(0.97, 1.03) : R(0.75, 1.2)); col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const top = new THREE.Mesh(geo, weather(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, bumpMap: pebbles, bumpScale: 1.6 }))); top.receiveShadow = true; g.add(top);
  // the cut sides, uneven along the bottom
  const pos = []; const colr = []; const idx = []; const corners = [[-HALF, HALF, 1, 0], [HALF, HALF, 0, -1], [HALF, -HALF, -1, 0], [-HALF, -HALF, 0, 1]];
  for (const [x0, z0, dx, dz] of corners) for (let i = 0; i <= N; i++) {
    const x = x0 + dx * i / N * HALF * 2; const z = z0 + dz * i / N * HALF * 2; const y = ground(x, z); const low = FLOOR - 0.12 * Math.sin(i * 0.6) - R(0, 0.14); const b = pos.length / 3;
    for (let k = 0; k <= 4; k++) { pos.push(x, y + (low - y) * k / 4, z); c.set(k === 0 && y > 0.3 ? 0xcfd6e6 : 0x6b4c40).lerp(d.set(0x5c5563), k / 4).multiplyScalar(R(0.75, 1.15)); colr.push(c.r, c.g, c.b); }
    if (i) for (let k = 0; k < 4; k++) idx.push(b - 5 + k, b - 4 + k, b + k, b + k, b - 4 + k, b + 1 + k);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); sg.setIndex(idx); sg.computeVertexNormals();
  g.add(new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, flatShading: true, emissive: 0x15131c })));
  return g;
}

/** Boulders: a handful of shapes, scattered along the shore and over the bed. */
export function rocks() {
  const g = new THREE.Group(); const list = [];
  for (let i = 0; i < 62; i++) { const x = -HALF + 0.3 + (i + R(-0.4, 0.4)) / 62 * (HALF * 2 - 0.6); const s = R(-0.75, 0.55); const z = inland(x, 0) - s; if (Math.abs(x - 0.2) < 1.0 && s > -0.5) continue; list.push([x, z, R(0.22, 0.62)]); }
  for (const [cx, cz, n] of [[5.6, -2.2, 9], [-6, 2.6, 8], [-2.8, 0.6, 4], [6.6, 0.4, 5]]) for (let i = 0; i < n; i++) list.push([cx + R(-1.3, 1.3), cz + R(-1, 1), R(0.3, 0.72)]);
  for (let i = 0; i < 120; i++) { const x = R(-7.6, 7.6); const z = R(-2, 7.6); if (inland(x, z) < -1.6) list.push([x, z, R(0.1, 0.2) + Math.pow(rnd(), 4) * 0.5]); }
  for (let i = 0; i < 9; i++) { const x = R(-1, 6.5); const z = inland(x, 0) - R(0.9, 1.8); if (Math.abs(x - 0.2) > 0.9) list.push([x, z, R(0.18, 0.42)]); }
  // nothing on the plug, nor on what lives round it
  for (let i = list.length - 1; i >= 0; i--) if (CLEAR.some(([x, z, r]) => Math.hypot(list[i][0] - x, list[i][1] - z) < r + list[i][2])) list.splice(i, 1);
  const grit = texture(256, 256, (q) => { q.fillStyle = '#909090'; q.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = Math.floor(R(60, 200)); q.fillStyle = `rgba(${v},${v},${v},.16)`; q.beginPath(); q.arc(R(0, 256), R(0, 256), R(1, 7), 0, 6.3); q.fill(); } q.strokeStyle = 'rgba(20,16,16,.85)'; for (let i = 0; i < 22; i++) { let x = R(0, 256); let y = R(0, 256); q.lineWidth = R(1, 2.5); q.beginPath(); q.moveTo(x, y); for (let k = 0; k < 6; k++) { x += R(-22, 22); y += R(-16, 16); q.lineTo(x, y); } q.stroke(); } }, { repeat: [2, 1], colour: false });
  const mat = weather(new THREE.MeshStandardMaterial({ color: 0xb0a49c, map: grit, roughness: 0.6, bumpMap: grit, bumpScale: 3 }), { snow: 0.62 });
  for (let v = 0; v < 4; v++) {
    const geo = new THREE.SphereGeometry(1, 18, 13); const p = geo.attributes.position; const k = [R(0, 9), R(0, 9), R(0, 9)];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i); const y = p.getY(i); const z = p.getZ(i); const n = Math.sin(x * 2.1 + k[0]) * Math.sin(y * 2.6 + k[1]) * Math.sin(z * 2.3 + k[2]); const f = Math.abs(Math.sin(x * 5 + k[1]) + Math.sin(y * 6 + k[2]) + Math.sin(z * 5 + k[0])) * 0.05;
      const q = 1 + 0.24 * n + f; p.setXYZ(i, x * q, Math.max(-0.6, y * q * 0.72), z * q * 0.86);
    }
    geo.computeVertexNormals();
    const mine = list.filter((_, i) => i % 4 === v); const m = new THREE.InstancedMesh(geo, mat, mine.length); const o = new THREE.Object3D();
    mine.forEach(([x, z, r], i) => { o.position.set(x, ground(x, z) + r * 0.16, z); o.rotation.set(R(-0.15, 0.15), R(0, 6.28), R(-0.15, 0.15)); o.scale.set(r * R(0.9, 1.3), r * R(0.75, 1), r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m);
  }
  return g;
}

/** Firs: a few tiers of long drooping boughs, each a spray of needles with pillows of snow along its back. */
export function firs(spots) {
  const needles = texture(256, 192, (q) => {
    const tone = ['#2b3a22', '#3a4627', '#4c5230', '#22301f', '#5c5a33', '#1c2a1e'];
    for (let k = 0; k < 420; k++) { const x = R(0, 226); const side = rnd() < 0.5 ? -1 : 1; const l = R(34, 92) * (1 - 0.62 * x / 256); q.strokeStyle = tone[Math.floor(rnd() * 6)]; q.lineWidth = R(1.8, 3.6); q.beginPath(); q.moveTo(x, 96); q.quadraticCurveTo(x + l * 0.3, 96 + side * l * 0.6, x + l * 0.75, 96 + side * l); q.stroke(); }
    q.strokeStyle = '#3a2a20'; q.lineWidth = 6; q.beginPath(); q.moveTo(0, 96); q.lineTo(236, 96); q.stroke();
  });
  const rib = (x) => 0.16 * x - 0.60 * x * x;
  const spray = (() => {
    const pos = []; const uv = []; const idx = []; const S = 6; const w = 0.5;
    for (const roll of [0.5, -0.5, 1.45]) for (let i = 0; i <= S; i++) { const x = i / S; const b = pos.length / 3; for (const s of [-1, 1]) { pos.push(x, rib(x) + Math.sin(roll) * w * s * (roll > 1 ? 0.75 : 1) - (roll > 1 ? 0.06 : 0), s * w * Math.cos(roll)); uv.push(x, s * 0.5 + 0.5); } if (i) idx.push(b - 2, b - 1, b, b, b - 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    // lit as one soft mass rather than card by card
    const n = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) { const v = new THREE.Vector3(0.45 * pos[i], 0.8, pos[i + 2] * 1.1).normalize(); n.set([v.x, v.y, v.z], i); } g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g;
  })();
  const tongue = (() => {
    const pos = []; const idx = []; const S = 9; const V = 6;
    for (let i = 0; i <= S; i++) { const u = 0.04 + 0.94 * i / S; const w = (0.40 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * i / S)), 0.6)) * (1 + 0.22 * Math.sin(u * 21)); for (let k = 0; k <= V; k++) { const s = k / V * 2 - 1; pos.push(u, rib(u) + 0.07 + (0.13 + 0.035 * Math.sin(u * 17 + s * 2)) * Math.sqrt(Math.max(0, 1 - s * s)) * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * i / S)) - 0.10 * s * s * w / 0.3, s * w); if (i && k) { const b = i * (V + 1) + k; idx.push(b - V - 2, b - V - 1, b - 1, b - 1, b - V - 1, b); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  })();
  const at = []; const heaps = []; const o = new THREE.Object3D(); const h1 = new THREE.Object3D();
  for (const [x, z, h] of spots) {
    const y0 = ground(x, z); const tiers = Math.round(h * 1.75) + 1;
    for (let i = 0; i < tiers; i++) {
      const k = i / (tiers - 1); const r = (0.17 + 0.30 * h * Math.pow(1 - k, 0.8)) * R(0.92, 1.08); const n = Math.max(4, Math.round(9 - 5 * k));
      for (let j = 0; j < n; j++) {
        o.position.set(x, y0 + h * (0.16 + 0.80 * k) + R(-0.08, 0.08), z); o.rotation.set(0, (j + R(-0.25, 0.25)) / n * 6.283 + i * 0.9, R(-0.14, 0.12) + k * 0.2, 'YXZ'); const l = r * R(0.82, 1.14); o.scale.set(l, r * 0.95, r * 1.0); o.updateMatrix(); at.push(o.matrix.clone());
        if (rnd() < 0.86) { h1.position.set(0, R(0.0, 0.03), 0); h1.rotation.set(R(-0.12, 0.12), R(-0.1, 0.1), 0); h1.scale.set(R(0.74, 1.0), R(0.8, 1.2), R(0.55, 1.15) * (0.7 + 0.5 * k)); h1.updateMatrix(); heaps.push(o.matrix.clone().multiply(h1.matrix)); }
      }
    }
    
  }
  const g = new THREE.Group();
  const add = (geo, mat, list, shadow) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; g.add(m); };
  add(spray, new THREE.MeshStandardMaterial({ map: needles, alphaTest: 0.4, color: new THREE.Color(1.9, 1.75, 1.3), side: THREE.DoubleSide, roughness: 1 }), at, true);
  add(tongue, new THREE.MeshStandardMaterial({ color: 0xe9eef8, roughness: 0.85, side: THREE.DoubleSide }), heaps, false);
  const bark = new THREE.MeshStandardMaterial({ color: 0x2c1d17, roughness: 1 });
  for (const [x, z, h] of spots) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045 * h * 0.7, h * 0.95, 7), bark); t.position.set(x, ground(x, z) + h * 0.47, z); t.castShadow = true; g.add(t); }
  return g;
}
