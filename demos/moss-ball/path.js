// The way round the world: one lap at about the height of the snail's home, a little higher where the mushrooms are.
import { V } from './kit.js';
import { facing, surface } from './moss.js';

const LAP = Math.PI * 2; const START = Math.atan2(-0.58, 0.48); const RAD = Math.PI / 180;
const near = (u, c, w) => { const d = Math.abs(u - c - Math.round(u - c)) / w; return d < 1 ? (1 - d * d) ** 2 : 0; };
/** Which way, seen from the middle of the world, the place lies that is `u` of a lap from home and `up` degrees above the path. */
export function dirAt(u, up = 0) { const lat = (43.5 + 8.5 * near(u, 0.25, 0.17) + up) * RAD; const a = START + u * LAP; return V(Math.sin(a) * Math.cos(lat), Math.sin(lat), Math.cos(a) * Math.cos(lat)); }
/** How high the moss is under something as long as a snail. */
export const level = (u) => (surface(dirAt(u - 0.045)) + surface(dirAt(u)) * 2 + surface(dirAt(u + 0.045))) / 4;
/** Stand there, upright, looking towards another such place. */
export function perch(o, d, to, r) { o.position.copy(d).multiplyScalar(r); o.quaternion.copy(facing(d, to.clone().sub(d).projectOnPlane(d).normalize())); return o; }
export const onTop = (u, up = 0, h = 0) => { const d = dirAt(u, up); return d.multiplyScalar(surface(d) + h); };
