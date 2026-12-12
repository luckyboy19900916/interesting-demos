// Beams: what is brightest is drawn out in lines away from the sun; and it spills.
import * as THREE from 'three';

const VERT = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function beams(renderer) {
  const make = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace, depthBuffer: false, ...o }); const scene = new THREE.Scene(); const cam = new THREE.Camera(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad); const u = (v = null) => ({ value: v }); const two = () => u(new THREE.Vector2());
  const taken = make({ samples: 4, depthBuffer: true }); const small = make(); const ray = [make(), make()]; const down = Array.from({ length: 4 }, () => make()); const up = down.map(() => make()); const uSun2 = two();
  const shader = (frag, uniforms) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: VERT, fragmentShader: 'varying vec2 vU; uniform sampler2D uT; uniform vec2 uP;' + frag });
  const bright = shader('void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += texture2D(uT, vU + uP * vec2(float(i & 1) * 2. - 1., float(i >> 1) * 2. - 1.)).rgb * .25; float l = dot(c, vec3(.5, .4, .1)); gl_FragColor = vec4(c * smoothstep(.86, 1.12, l), 1.); }', { uT: u(), uP: two() });
  const streak = shader('uniform vec2 uS; uniform float uL; void main() { vec2 d = (uS - vU) * uL; vec3 c = vec3(0.); float k = 0.; for (int i = 0; i < 14; i++) { float t = float(i) / 14.; float w = 1. - t * .75; c += texture2D(uT, vU + d * t).rgb * w; k += w; } gl_FragColor = vec4(c / k, 1.); }', { uT: u(), uP: two(), uS: uSun2, uL: u(0.5) });
  const shrink = shader('void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += texture2D(uT, vU + uP * vec2(float(i & 1) * 2. - 1., float(i >> 1) * 2. - 1.)).rgb * .25; gl_FragColor = vec4(c, 1.); }', { uT: u(), uP: two() });
  const grow = shader('uniform sampler2D uB; void main() { vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture2D(uT, vU + uP * vec2(float(x), float(y))).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.) / 16.; gl_FragColor = vec4(c * .9 + texture2D(uB, vU).rgb, 1.); }', { uT: u(), uB: u(), uP: two() });
  const lay = shader('uniform sampler2D uB, uR; uniform float uFade; float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } void main() { vec3 c = texture2D(uT, vU).rgb; c += texture2D(uR, vU).rgb * vec3(.62, .38, .26) * .72; c += texture2D(uB, vU).rgb * .10; vec2 e = vU - vec2(.5, .48); c *= 1. - dot(e, e) * .85; c = c / (1. + max(vec3(0.), c - .72) * .55); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.06); gl_FragColor = vec4(c * uFade + (h(gl_FragCoord.xy) - .5) / 60., 1.); }', { uT: u(), uB: u(), uR: u(), uP: two(), uFade: u(1) });
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(scene, cam); };
  return { fade: lay.uniforms.uFade, sun: uSun2.value, taken, resize(w, h) { taken.setSize(w, h); small.setSize(w >> 2, h >> 2); for (const t of ray) t.setSize(w >> 2, h >> 2); let a = w >> 2; let b = h >> 2; for (let i = 0; i < 4; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); down[i].setSize(a, b); up[i].setSize(a, b); } },
    draw(world, camera) {
      renderer.setRenderTarget(taken); renderer.clear(); renderer.render(world, camera); bright.uniforms.uT.value = taken.texture; bright.uniforms.uP.value.set(1.5 / taken.width, 1.5 / taken.height); pass(bright, small);
      streak.uniforms.uT.value = small.texture; streak.uniforms.uL.value = 0.75; pass(streak, ray[0]); streak.uniforms.uT.value = ray[0].texture; streak.uniforms.uL.value = 0.09; pass(streak, ray[1]);
      let src = small; down.forEach((d) => { shrink.uniforms.uT.value = src.texture; shrink.uniforms.uP.value.set(1 / src.width, 1 / src.height); pass(shrink, d); src = d; }); src = down[3]; for (let i = 2; i >= 0; i--) { grow.uniforms.uT.value = src.texture; grow.uniforms.uB.value = down[i].texture; grow.uniforms.uP.value.set(1 / src.width, 1 / src.height); pass(grow, up[i]); src = up[i]; }
      lay.uniforms.uT.value = taken.texture; lay.uniforms.uB.value = src.texture; lay.uniforms.uR.value = ray[1].texture; pass(lay, null);
    } };
}
