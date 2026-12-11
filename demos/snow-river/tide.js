// The joke of the piece: what the panda hooks is the river's plug. Pull it and the river runs out; drop it and it comes back.
import * as THREE from 'three';
import { T, LEVEL, LOW, HOLE, CRABS, CLAM, ground } from './land.js';
import { bake } from './bake.js';
import { plug, drain, crab, clam } from './things.js';
import * as sound from './sound.js';

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const OUT = 6.5; const BACK = 5.5; const REST = 34;

export function tide({ scene, skiff, bob, floatAt, tipOf, splash, say }) {
  const me = { state: 'calm', t: 0, low: 0, rush: 0, whirl: 0, hole: new THREE.Vector3() };
  scene.add(bake(drain())); const cork = plug(); scene.add(cork);
  me.hole.set(HOLE.x, ground(HOLE.x, HOLE.y) + 0.38, HOLE.y); const hang = new THREE.Vector3(); const swing = new THREE.Vector3(); const tip = new THREE.Vector3();
  const go = (s) => { me.state = s; me.t = 0; };
  // who lives down there
  const crabs = CRABS.map(([x, z], i) => { const g = crab(); for (const a of g.userData.arms) bake(a); bake(g, g.userData.arms); g.scale.setScalar(1.15); scene.add(g); return { g, x, z, at: 0, to: 0, wait: i * 0.7, hop: 0, ph: i * 2.1 }; });
  const pearl = clam(); pearl.position.set(CLAM[0], ground(...CLAM) - 0.03, CLAM[1]); pearl.rotation.y = 0.8; pearl.scale.setScalar(1.35); scene.add(pearl); let open = 0; let wide = 0;

  me.pull = () => { if (me.state === 'calm') { go('tug'); sound.drop(1); sound.next(0.5); } else if (me.state === 'low') { go('drop'); sound.tick(); } };
  me.empty = () => { go('low'); LEVEL.value = LOW; };
  me.touch = (pick) => { // pick(world position, reach in px) -> near the finger?
    if (me.low < 0.9) return false; const p = new THREE.Vector3();
    for (const c of crabs) if (pick(p.copy(c.g.position).setY(c.g.position.y + 0.15), 40)) { if (c.hop <= 0) { c.hop = 1; c.wait = 0; sound.tick(); sound.next(0.4, 0.1); } return true; }
    if (pick(p.copy(pearl.position).setY(pearl.position.y + 0.2), 46)) { wide = wide > 0.6 ? 0 : 1; if (wide) sound.chime(); else sound.tick(); return true; }
    return false;
  };
  let puffs = 0;
  me.step = (dt) => {
    me.t += dt; const t = me.t; let dip = 0; me.rush = 0; let whirl = 0;
    tipOf(tip); hang.copy(tip); hang.y -= 0.62;
    if (me.state === 'calm') { LEVEL.value = 0; bob.position.set(floatAt.x, LEVEL.value + Math.sin(T.value * 2.1) * 0.02, floatAt.z); }
    if (me.state === 'tug') {
      const pullIn = smooth(t / 0.4); dip = 0.42 * pullIn + 0.06 * Math.sin(t * 34) * pullIn; bob.position.set(floatAt.x, -0.06 - 0.12 * Math.abs(Math.sin(t * 13)), floatAt.z);
      if (t > puffs * 0.22) { splash(floatAt.x, floatAt.z, 1.1); puffs++; }
      if (t > 1.25) { go('out'); puffs = 0; sound.pop(); sound.rush(OUT + 0.6); say('咦？钓上来一个塞子！'); splash(floatAt.x, floatAt.z, 2); }
    }
    if (me.state === 'out') { // up it comes, and down goes the river
      const k = smooth(t / 0.7); dip = 0.42 * (1 - k) - 0.10 * Math.sin(Math.min(1, t / 0.7) * 3.14); cork.position.lerpVectors(me.hole, hang, k); cork.position.y += Math.sin(k * 3.14) * 0.9; if (t < 0.7) cork.rotation.z = t * 9; 
      const d = t / OUT; LEVEL.value = LOW * (0.25 * d + 0.75 * smooth(d)); whirl = smooth(t / 0.5) * (1 - smooth((d - 0.8) / 0.2)); me.rush = Math.sin(Math.min(1, d) * Math.PI) * 0.7;
      if (d >= 1) { go('low'); LEVEL.value = LOW; say('江水全流走啦。'); }
    }
    if (me.state === 'low' && t > REST) { go('drop'); }
    if (me.state === 'drop') {
      const k = Math.min(1, t / 0.75); cork.position.lerpVectors(hang, me.hole, k * k); cork.position.y += Math.sin(k * 3.14) * 0.7; dip = 0.3 * k;
      if (k >= 1) { go('back'); sound.thump(); sound.rush(BACK + 1, true); say('快塞回去，水又来啦！'); }
    }
    if (me.state === 'back') { const d = t / BACK; LEVEL.value = LOW * (1 - smooth(d)); me.rush = Math.sin(Math.min(1, d) * Math.PI); bob.position.set(floatAt.x, Math.max(ground(floatAt.x, floatAt.z) + 0.1, LEVEL.value), floatAt.z); if (d >= 1) { go('calm'); splash(floatAt.x, floatAt.z, 1.2); sound.next(0.5); say('小熊猫接着钓鱼。'); } }
    if (me.state === 'calm' || me.state === 'tug' || me.state === 'back') { cork.position.copy(me.hole); cork.rotation.set(0, 0, 0); } else { if (me.state === 'low' || (me.state === 'out' && t > 0.7)) { swing.set(Math.sin(t * 2.3) * 0.07, 0, Math.cos(t * 1.9) * 0.05); cork.position.copy(hang).add(swing); cork.rotation.set(Math.cos(t * 1.9) * 0.12, 0, Math.sin(t * 2.3) * 0.16); } bob.position.copy(cork.position).y += 0.12; }
    me.low = LEVEL.value / LOW; me.whirl += (whirl - me.whirl) * Math.min(1, dt * 6); me.dip = dip;

    for (const c of crabs) { // sideways, as crabs go
      const awake = me.low > 0.85; if (awake) { c.wait -= dt; if (c.wait < 0) { c.to = (Math.random() * 2 - 1) * 0.55; c.wait = 1.4 + Math.random() * 2; } }
      const v = Math.max(-1, Math.min(1, (c.to - c.at) * 5)) * (awake ? 0.5 : 0); c.at += v * dt; c.hop = Math.max(0, c.hop - dt * 2.2);
      const x = c.x + c.at * 0.7; const z = c.z - c.at * 0.7; c.g.position.set(x, ground(x, z) + 0.02 + Math.sin(c.hop * 3.14) * 0.4, z); c.g.rotation.y = 0.78 + Math.sin(c.hop * 3.14) * 1.2;
      c.g.userData.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (0.2 + 0.35 * Math.max(0, Math.sin(T.value * (c.hop > 0 ? 22 : 2.4) + c.ph)) * (awake ? 1 : 0)); }); c.g.rotation.z = Math.sin(T.value * 18) * 0.1 * Math.min(1, Math.abs(v) * 2);
    }
    const want = me.low < 0.9 ? 0 : wide ? 1 : 0.22 + 0.10 * Math.sin(T.value * 1.5); if (me.low < 0.5) wide = 0; open += (want - open) * Math.min(1, dt * 6); pearl.lid.rotation.x = -open * 1.15; pearl.glow.material.opacity = Math.max(0, open - 0.15) * 0.9;
  };
  return me;
}
