// Five cats, each a different shape, as seen from above while they lie on the rug looking up at you.
import * as THREE from 'three';
import { Kit, V, FUR, EYE, INK } from './kit.js';

const UP = V(0, 1, 0);
const tq = new THREE.Quaternion(); const yq = new THREE.Quaternion();
/** Puts a small flat thing on the top of a head, lying along the head's curve. */
function onHead(h, dx, dz, lift = 0) {
  const { c, r, yaw } = h; const ax = 1.12; const ay = 0.80; const s = 1 - (dx / ax) ** 2 - dz ** 2; const y = ay * Math.sqrt(Math.max(0.02, s));
  const p = V(dx * r, y * r, dz * r); const n = V(dx / (ax * ax), y / (ay * ay), dz).normalize();
  yq.setFromAxisAngle(UP, yaw); p.applyQuaternion(yq); n.applyQuaternion(yq); p.addScaledVector(n, lift).add(c);
  tq.setFromUnitVectors(UP, n).multiply(yq); return { p, q: tq.clone(), n };
}
const disc = (k, h, dx, dz, lift, rr, colour, what, s = [1, 0.3, 1]) => { const { p, q } = onHead(h, dx, dz, lift); k.add(new THREE.SphereGeometry(rr, 18, 10), colour, new THREE.Matrix4().compose(p, q, V(...s)), what); };
const line = (k, h, pts, lift, rad, colour) => k.tube(pts.map(([dx, dz]) => onHead(h, dx, dz, lift).p), pts.map(() => rad), colour, INK, 5);

/** A head: round, a little wide, with ears, face and whiskers. */
function head(k, o) {
  const h = { c: o.c, r: o.r, yaw: o.yaw || 0 }; const r = o.r; const yawQ = new THREE.Quaternion().setFromAxisAngle(UP, h.yaw);
  k.add(new THREE.SphereGeometry(r, 28, 18), o.col, new THREE.Matrix4().compose(o.c, yawQ, V(1.12, 0.80, 1.0)), FUR, o.pat);
  // fluffy cheeks
  for (const sd of [-1, 1]) { const p = V(sd * r * 0.62, r * 0.05, r * 0.32).applyQuaternion(yawQ).add(o.c); k.add(new THREE.SphereGeometry(r * 0.48, 16, 12), o.col, new THREE.Matrix4().compose(p, yawQ, V(1, 0.75, 0.8)), FUR, o.pat); }
  for (const sd of [-1, 1]) {
    const a = V(sd * 0.55, 0.62, -0.62).normalize().applyQuaternion(yawQ); const { p } = onHead(h, sd * 0.56, -0.5, -r * 0.06); const q = new THREE.Quaternion().setFromUnitVectors(UP, a);
    k.add(new THREE.ConeGeometry(r * 0.30, r * 0.56, 16, 1).translate(0, r * 0.28, 0), o.col, new THREE.Matrix4().compose(p, q, V(1, 1, 0.75)), FUR, o.pat);
    const p2 = p.clone().addScaledVector(a, r * 0.06).addScaledVector(UP, r * 0.08); k.add(new THREE.ConeGeometry(r * 0.17, r * 0.36, 12, 1).translate(0, r * 0.18, 0), o.inner || 0xf2a2a6, new THREE.Matrix4().compose(p2, q, V(1, 1, 0.6)), EYE);
  }
  // eyes
  const eye = o.eye || 'open'; const ex = 0.40; const ez = 0.02;
  for (const sd of [-1, 1]) {
    if (eye === 'shut') { line(k, h, [[sd * ex - 0.17, ez + 0.03], [sd * ex - 0.09, ez - 0.05], [sd * ex, ez - 0.075], [sd * ex + 0.09, ez - 0.05], [sd * ex + 0.17, ez + 0.03]], 0.004, r * 0.035, o.lid || o.ink || 0x2a1a16); continue; }
    disc(k, h, sd * ex, ez, 0.0, r * 0.27, 0xfaf6ee, EYE, [1, 0.3, 1.14]);
    disc(k, h, sd * ex + sd * 0.01, ez + 0.02, 0.012, r * 0.22, o.iris, EYE, [1, 0.3, 1.1]);
    disc(k, h, sd * ex + sd * 0.01, ez + 0.03, 0.022, r * (o.pupil || 0.14), 0x120e10, EYE, [1, 0.3, o.slit ? 1.6 : 1.12]);
    disc(k, h, sd * ex - 0.08, ez - 0.09, 0.034, r * 0.065, 0xffffff, INK, [1, 0.3, 1]);
    disc(k, h, sd * ex + 0.07, ez + 0.10, 0.034, r * 0.032, 0xffffff, INK, [1, 0.3, 1]);
    if (eye === 'sleepy') { const { p, q } = onHead(h, sd * ex, ez - 0.12, 0.028); k.add(new THREE.SphereGeometry(r * 0.30, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), o.col, new THREE.Matrix4().compose(p, q, V(1.05, 0.5, 0.78)), FUR, o.pat); }
  }
  // nose, mouth, a little pink in the cheeks
  disc(k, h, 0, 0.29, 0.01, r * 0.085, o.nose || 0xf08a96, EYE, [1.3, 0.5, 0.85]);
  if (o.mouth !== false) { line(k, h, [[0, 0.33], [0, 0.40], [-0.07, 0.45], [-0.14, 0.41]], 0.006, r * 0.025, o.ink || 0x3a2018); line(k, h, [[0, 0.40], [0.07, 0.45], [0.14, 0.41]], 0.006, r * 0.025, o.ink || 0x3a2018); }
  for (const sd of [-1, 1]) disc(k, h, sd * 0.66, 0.30, 0.012, r * 0.13, 0xff9a9a, INK, [1, 0.2, 0.72]);
  // whiskers
  for (const sd of [-1, 1]) for (const t of [-1, 1]) { const a = onHead(h, sd * 0.62, 0.30 + t * 0.04, 0.01).p; const b = V(sd * r * 1.45, -r * 0.05, r * (0.30 + t * 0.12)).applyQuaternion(yawQ).add(o.c); k.tube([a, a.clone().lerp(b, 0.5).add(V(0, r * 0.06, 0)), b], [0.007, 0.006, 0.004], o.whisker || 0xfaf4ea, INK, 4); }
  return h;
}
const ball = (k, x, y, z, rx, ry, rz, colour, pat = 0, yaw = 0) => k.add(new THREE.SphereGeometry(1, 24, 16), colour, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), V(rx, ry, rz)), FUR, pat);
const tail = (k, pts, r0, r1, colour, pat) => k.tube(pts.map((p) => V(...p)), pts.map((_, i) => r0 + (r1 - r0) * i / (pts.length - 1)), colour, FUR, 12, pat);
const beans = (k, x, y, z, s) => { k.ball(x, y + s * 0.78, z + s * 0.15, s * 0.45, 0xf4a0a8, INK, 0, [1, 0.3, 0.8]); for (const [dx, dz] of [[-0.5, -0.45], [0, -0.62], [0.5, -0.45]]) k.ball(x + dx * s, y + s * 0.70, z + dz * s, s * 0.2, 0xf4a0a8, INK, 0, [1, 0.3, 1]); };

/** Each cat: its shape on the rug in squares (column, row from its top-left), and how to build it, centred on that shape. */
export const CATS = {
  // a long black cat, stretched out on its back: one square wide, four long
  black: { o: [0.5, 2], cells: [[0, 0], [0, 1], [0, 2], [0, 3]], build(k, sleep) {
    const C = 0x1c1a21; const P = 5;
    ball(k, 0, 0.22, 0.10, 0.38, 0.24, 1.12, C, P); ball(k, 0, 0.27, -0.85, 0.34, 0.24, 0.40, C, P);
    for (const sd of [-1, 1]) { tail(k, [[sd * 0.30, 0.25, -0.98], [sd * 0.24, 0.38, -0.80]], 0.10, 0.09, C, P); ball(k, sd * 0.22, 0.42, -0.72, 0.11, 0.09, 0.13, C, P); tail(k, [[sd * 0.26, 0.20, 0.85], [sd * 0.30, 0.20, 1.30]], 0.11, 0.09, C, P); ball(k, sd * 0.30, 0.20, 1.36, 0.11, 0.09, 0.13, C, P); }
    tail(k, [[0, 0.12, 1.15], [0.12, 0.10, 1.52], [0.32, 0.10, 1.74], [0.22, 0.10, 1.92], [-0.08, 0.10, 1.90], [-0.30, 0.10, 1.74], [-0.36, 0.10, 1.56]], 0.085, 0.06, C, P);
    head(k, { c: V(0, 0.30, -1.45), r: 0.40, col: C, pat: P, iris: 0xf6cc3e, pupil: 0.15, inner: 0x6a4a52, nose: 0x5a3a42, ink: 0x0a0808, lid: 0xc8b4a8, whisker: 0xe8e2da, mouth: false, eye: sleep ? 'shut' : 'open' });
  } },
  // a calico on her back with one paw stretched out to the side: a column of three and one square to the left
  calico: { o: [1.5, 1.5], cells: [[1, 0], [0, 1], [1, 1], [1, 2]], build(k, sleep) {
    const C = 0xf8f2ea; const P = 2;
    ball(k, 0, 0.24, 0.20, 0.42, 0.26, 0.76, C, P); ball(k, 0, 0.28, -0.55, 0.36, 0.25, 0.36, C, P);
    tail(k, [[0.25, 0.27, -0.60], [0.22, 0.42, -0.42]], 0.10, 0.09, C, P); ball(k, 0.20, 0.44, -0.36, 0.11, 0.09, 0.13, C, 0);
    tail(k, [[-0.28, 0.26, -0.50], [-0.62, 0.22, -0.22], [-0.90, 0.20, -0.06]], 0.10, 0.095, C, P); ball(k, -1.0, 0.20, 0.0, 0.14, 0.10, 0.16, C, 0); beans(k, -1.0, 0.20, 0.0, 0.13);
    for (const sd of [-1, 1]) { tail(k, [[sd * 0.24, 0.24, 0.85], [sd * 0.32, 0.30, 1.12]], 0.11, 0.10, C, P); ball(k, sd * 0.32, 0.32, 1.18, 0.11, 0.09, 0.13, C, 0); }
    tail(k, [[0.05, 0.12, 0.95], [0.28, 0.10, 1.25], [0.40, 0.10, 1.42], [0.20, 0.10, 1.47], [-0.05, 0.12, 1.40]], 0.08, 0.065, C, 2);
    // a red collar with a little bell
    k.add(new THREE.TorusGeometry(0.30, 0.04, 8, 24).rotateX(Math.PI / 2), 0xd8443e, new THREE.Matrix4().compose(V(0, 0.30, -0.80), new THREE.Quaternion(), V(1.05, 1, 0.75)), FUR, 0); k.ball(0, 0.40, -0.66, 0.065, 0xf4c84a, FUR, 0);
    head(k, { c: V(0, 0.32, -1.08), r: 0.40, col: C, pat: P, iris: 0x7ab850, pupil: 0.15, yaw: 0.08, ink: 0x3a2018, eye: sleep ? 'shut' : 'open' });
  } },
  // a round white cat curled up asleep: two squares by two
  snow: { o: [1, 1], cells: [[0, 0], [1, 0], [0, 1], [1, 1]], build(k) {
    const C = 0xfbf6ee; const P = 4;
    ball(k, 0.08, 0.26, 0.12, 0.80, 0.32, 0.74, C, P);
    for (let i = 0; i < 9; i++) { const a = -0.4 + i * 0.36; ball(k, 0.08 + Math.cos(a) * 0.62, 0.22, 0.12 + Math.sin(a) * 0.55, 0.26, 0.22, 0.26, C, P); }
    const pts = []; for (let i = 0; i <= 10; i++) { const a = 0.25 + i / 10 * 2.5; pts.push([0.08 + Math.cos(a) * 0.80, 0.16 + Math.sin(i / 10 * 3.14) * 0.06, 0.12 + Math.sin(a) * 0.74]); } tail(k, pts, 0.17, 0.12, C, P);
    for (const [x, z] of [[-0.12, -0.56], [0.12, -0.50]]) ball(k, x, 0.34, z, 0.12, 0.09, 0.14, C, P);
    head(k, { c: V(-0.35, 0.48, -0.38), r: 0.42, col: C, pat: P, yaw: -0.45, eye: 'shut', inner: 0xf4b2b4, ink: 0x4a2a20, whisker: 0xc8b8a8 });
  } },
  // a grey tabby, sleepy: head and body down one column, a long striped tail out to the side
  tabby: { o: [1, 1], cells: [[0, 0], [1, 0], [0, 1]], build(k, sleep) {
    const C = 0xb0b0b8; const P = 1;
    ball(k, -0.5, 0.26, 0.42, 0.42, 0.28, 0.62, C, P);
    for (const x of [-0.66, -0.34]) ball(k, x, 0.22, -0.12, 0.11, 0.09, 0.14, 0xf2eee8, 0);
    tail(k, [[-0.30, 0.14, 0.95], [0.08, 0.13, 0.98], [0.42, 0.13, 0.66], [0.55, 0.13, 0.18], [0.50, 0.13, -0.30], [0.30, 0.13, -0.62]], 0.12, 0.085, C, P);
    head(k, { c: V(-0.50, 0.34, -0.55), r: 0.40, col: C, pat: P, yaw: 0.25, eye: sleep ? 'shut' : 'sleepy', iris: 0x9ac86a, pupil: 0.13, ink: 0x2a2228 });
  } },
  // a little ginger kitten, one square, sitting up with big round eyes
  kit: { o: [0.5, 0.5], cells: [[0, 0]], build(k, sleep) {
    const C = 0xf6a64a; const P = 3;
    ball(k, 0, 0.28, 0.26, 0.26, 0.26, 0.30, C, P);
    for (const sd of [-1, 1]) ball(k, sd * 0.13, 0.12, 0.08, 0.08, 0.07, 0.10, 0xfaf0e2, 0);
    tail(k, [[0.12, 0.10, 0.50], [0.36, 0.10, 0.48], [0.46, 0.10, 0.22], [0.40, 0.10, 0.02]], 0.07, 0.055, C, P);
    head(k, { c: V(0, 0.52, -0.12), r: 0.34, col: C, pat: P, iris: 0x5ab0e0, pupil: 0.16, ink: 0x4a2010, whisker: 0xfff8ee, eye: sleep ? 'shut' : 'open' });
  } },
};

/** A cat as its own little group, so it can breathe and move about; built twice, awake and asleep, and one of the two is shown. */
export function cat(name) {
  const make = (sleep) => { const k = new Kit(); CATS[name].build(k, sleep); return k.mesh(0.018); };
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body); const awake = make(false); body.add(awake); let asleep = awake;
  if (name !== 'snow') { asleep = make(true); asleep.visible = false; body.add(asleep); }
  g.userData = { name, body, awake, asleep, cells: CATS[name].cells, o: CATS[name].o, squash: 0 }; return g;
}
/** Shut a cat's eyes, or open them. */
export function doze(c, v = true) { const u = c.userData; if (u.asleep === u.awake) return; u.awake.visible = !v; u.asleep.visible = v; }
