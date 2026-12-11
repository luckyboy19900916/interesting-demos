// The story's own cut-paper cards (the leaf, the star, what hides behind the snow bushes, the last tree).
// Same look as the engine's animals: alpha-tested, lit with a normal tipped to the sky, casting a real shadow.
import * as THREE from 'three';

export async function loadCards({ scene, renderer }) {
  const json = await (await fetch('./textures/story.json')).json();
  const tex = await new THREE.TextureLoader().loadAsync('./textures/story.webp');
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  const lit = (glow, map = tex) => {
    // a glowing card is also lit a little from inside, so that it keeps its colour at night
    const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.45, color: glow ? 0xffffff : 0xeeeeee });
    if (glow) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = map; m.emissiveIntensity = 0; }
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n\ttransformedNormal = normalize( ( viewMatrix * vec4( 0.0, 0.72, 0.7, 0.0 ) ).xyz );');
    };
    m.customProgramCacheKey = () => 'story-card' + (glow ? '-glow' : '');
    return m;
  };
  /** One sprite with a wide cream edge, the way a sticker is cut out, so that it reads on any ground. */
  function sticker([x, y, w, h], edge) {
    const c = document.createElement('canvas'); c.width = w + edge * 2; c.height = h + edge * 2;
    const q = c.getContext('2d');
    for (let i = 0; i < 40; i++) q.drawImage(tex.image, x, y, w, h, edge + Math.cos(i / 40 * 6.2832) * edge * 0.9, edge + Math.sin(i / 40 * 6.2832) * edge * 0.9, w, h);
    q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fffaf0'; q.fillRect(0, 0, c.width, c.height);
    q.globalCompositeOperation = 'source-over'; q.drawImage(tex.image, x, y, w, h, edge, edge, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = tex.anisotropy;
    return t;
  }
  const plain = lit(false);
  const depth = new THREE.MeshDepthMaterial({ map: tex, alphaTest: 0.45 });

  const list = [];
  /** A standing card `h` units high, hinged at its foot (or at its middle). It lies flat until show(). */
  function make(name, h, { x = 0, z = 0, flip = false, glow = false, middle = false, spring = 130, damp = 11, shade = true, edge = 0 } = {}) {
    const cut = edge ? sticker(json.sprites[name], edge) : null;
    const [px, py, pw, ph] = cut ? [0, 0, cut.image.width, cut.image.height] : json.sprites[name];
    const [W, H] = cut ? [pw, ph] : json.size;
    const w = h * pw / ph;
    const g = new THREE.PlaneGeometry(flip ? -w : w, h);
    if (!middle) g.translate(0, h / 2, 0);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (px + uv.getX(i) * pw) / W, 1 - (py + (1 - uv.getY(i)) * ph) / H);
    const mesh = new THREE.Mesh(g, glow ? lit(true, cut || tex) : plain);
    mesh.castShadow = true; mesh.receiveShadow = shade; mesh.customDepthMaterial = cut ? new THREE.MeshDepthMaterial({ map: cut, alphaTest: 0.45 }) : depth; mesh.visible = false;
    const group = new THREE.Group();
    group.add(mesh); group.position.set(x, 0.004, z); scene.add(group);
    let p = 0; let v = 0; let want = 0;
    const card = {
      group, mesh, name, height: h,
      get shown() { return want === 1; },
      at(nx, nz) { group.position.x = nx; group.position.z = nz; return card; },
      show(on = true) { want = on ? 1 : 0; return card; },
      snap(on) { want = p = on ? 1 : 0; v = 0; mesh.visible = !!on; if (!middle) mesh.rotation.x = -(1 - p) * Math.PI / 2; return card; },
      update(dt) {
        if (p === want && v === 0) return;
        for (let i = 0; i < 2; i++) { v += ((want - p) * spring - v * damp) * dt / 2; p += v * dt / 2; }
        if (Math.abs(want - p) < 0.002 && Math.abs(v) < 0.01) { p = want; v = 0; }
        mesh.visible = p > 0.03;
        if (middle) mesh.scale.setScalar(Math.max(0.001, p)); else mesh.rotation.x = -(1 - p) * Math.PI / 2;
      },
    };
    list.push(card);
    return card;
  }
  return { make, update(dt) { for (const c of list) c.update(dt); } };
}
