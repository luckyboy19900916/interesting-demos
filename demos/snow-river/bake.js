// Everything that never moves against its parent is poured into as few meshes as its materials allow.
import * as THREE from 'three';
import { weather } from './land.js';

/** Merge the meshes under `root` into it, leaving whatever hangs from an object in `keep` alone. */
export function bake(root, keep = []) {
  root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert(); const bins = new Map(); const gone = [];
  (function walk(o) {
    if (keep.includes(o)) return; for (const c of o.children) walk(c);
    if (!o.isMesh || o.isInstancedMesh || o.material.transparent) return; const m = o.material;
    const plain = m.isMeshStandardMaterial && !m.map && !m.bumpMap && !m.vertexColors && !m.emissive.getHex() && !m.metalness;
    const w = m.userData.weather; const key = plain ? `${JSON.stringify(w || null)}|${Math.round(m.roughness * 5)}|${m.side}|${o.castShadow}` : `${m.uuid}|${o.castShadow}`;
    if (!bins.has(key)) bins.set(key, { plain, m, w, cast: o.castShadow, get: o.receiveShadow, list: [] }); bins.get(key).list.push(o); gone.push(o);
  })(root);
  for (const b of bins.values()) {
    const pos = []; const nor = []; const uv = []; const col = []; const idx = []; const v = new THREE.Vector3(); const nm = new THREE.Matrix3(); const mat = new THREE.Matrix4();
    for (const o of b.list) {
      const g = o.geometry; const p = g.attributes.position; const n = g.attributes.normal; const t = g.attributes.uv; const base = pos.length / 3; mat.multiplyMatrices(back, o.matrixWorld); nm.getNormalMatrix(mat); const c = o.material.color; const flip = mat.determinant() < 0;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mat); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); if (t) uv.push(t.getX(i), t.getY(i)); else uv.push(0, 0); col.push(c.r, c.g, c.b); }
      const ix = g.index; const count = ix ? ix.count : p.count; for (let i = 0; i < count; i += 3) { const a = [0, 1, 2].map((k) => base + (ix ? ix.getX(i + k) : i + k)); if (flip) a.reverse(); idx.push(...a); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    let m = b.m; if (b.plain) { g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: b.m.roughness, side: b.m.side }); if (b.w) weather(m, b.w); } else g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const o = new THREE.Mesh(g, m); o.castShadow = b.cast; o.receiveShadow = b.get; root.add(o);
  }
  for (const o of gone) o.removeFromParent(); return root;
}
