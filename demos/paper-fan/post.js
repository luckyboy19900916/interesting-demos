// Seen through a lens set close: what is brightest spills over, and the table nearest and furthest is out of focus.
import * as THREE from 'three';

const VERT = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function lens(renderer) {
  const make = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace, depthBuffer: false, ...o }); const scene = new THREE.Scene(); const cam = new THREE.Camera(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad); const u = (v = null) => ({ value: v });
  const taken = make({ samples: 4, depthBuffer: true }); const half = [make(), make()]; const down = Array.from({ length: 5 }, () => make()); const up = down.map(() => make()); const uBand = u(new THREE.Vector2(0.36, 0.66));
  const shader = (frag, uniforms) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: VERT, fragmentShader: 'varying vec2 vU; uniform sampler2D uT; uniform vec2 uP;' + frag }); const two = () => u(new THREE.Vector2());
  const FOCUS = 'uniform vec2 uBand; float soft(float y) { return clamp(max((uBand.x - y) / .34, (y - uBand.y) / .30), 0., 1.); }';
  const blur = shader(`uniform vec2 uD; ${FOCUS} void main() { float r = soft(vU.y); vec3 c = vec3(0.); float k = 0.; for (int i = -7; i <= 7; i++) { float t = float(i) / 7.; float w = exp(-t * t * 2.2); c += texture2D(uT, vU + uD * t * r).rgb * w; k += w; } gl_FragColor = vec4(c / k, 1.); }`, { uT: u(), uP: two(), uD: two(), uBand });
  const shrink = shader('uniform float uFrom; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += texture2D(uT, vU + uP * vec2(float(i & 1) * 2. - 1., float(i >> 1) * 2. - 1.)).rgb * .25; if (uFrom >= 0.) { c = min(c, vec3(5.)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uFrom * .6, uFrom * 1.5, l); } gl_FragColor = vec4(c, 1.); }', { uT: u(), uP: two(), uFrom: u(-1) });
  const grow = shader('uniform sampler2D uB; void main() { vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture2D(uT, vU + uP * vec2(float(x), float(y))).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.) / 16.; gl_FragColor = vec4(c * .9 + texture2D(uB, vU).rgb, 1.); }', { uT: u(), uB: u(), uP: two() });
  const lay = shader(`uniform sampler2D uS, uB; uniform float uFade; ${FOCUS} float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } void main() { vec3 c = mix(texture2D(uT, vU).rgb, texture2D(uS, vU).rgb, smoothstep(.0, .22, soft(vU.y))); c += texture2D(uB, vU).rgb * .22; vec2 e = vU - .5; c *= 1. - dot(e, e) * .34; c = c / (1. + max(vec3(0.), c - .72) * .55); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.10); gl_FragColor = vec4(c * uFade + (h(gl_FragCoord.xy) - .5) / 140., 1.); }`, { uT: u(), uS: u(), uB: u(), uP: two(), uFade: u(1), uBand });
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(scene, cam); }; let far = 1;
  return { fade: lay.uniforms.uFade, band: uBand.value, taken, resize(w, h, px) { taken.setSize(w, h); for (const t of half) t.setSize(w >> 1, h >> 1); let a = w; let b = h; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); down[i].setSize(a, b); up[i].setSize(a, b); } far = px; blur.userData = { w, h }; },
    draw(world, camera) {
      renderer.setRenderTarget(taken); renderer.clear(); renderer.render(world, camera); const { w, h } = blur.userData;
      blur.uniforms.uT.value = taken.texture; blur.uniforms.uD.value.set(far / w, 0); pass(blur, half[0]); blur.uniforms.uT.value = half[0].texture; blur.uniforms.uD.value.set(0, far / h); pass(blur, half[1]);
      let src = taken; down.forEach((d, i) => { shrink.uniforms.uT.value = src.texture; shrink.uniforms.uP.value.set(1 / src.width, 1 / src.height); shrink.uniforms.uFrom.value = i ? -1 : 1.02; pass(shrink, d); src = d; }); src = down[4]; for (let i = 3; i >= 0; i--) { grow.uniforms.uT.value = src.texture; grow.uniforms.uB.value = down[i].texture; grow.uniforms.uP.value.set(1 / src.width, 1 / src.height); pass(grow, up[i]); src = up[i]; }
      lay.uniforms.uT.value = taken.texture; lay.uniforms.uS.value = half[1].texture; lay.uniforms.uB.value = src.texture; pass(lay, null);
    } };
}
