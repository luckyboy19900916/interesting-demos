// The last stage: what shines is let spill over, and the whole picture is gone over once more with a small brush, so that it looks painted.
import * as THREE from 'three';
import { NOISE } from './kit.js';

const VERT = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function post(renderer, { strength = 0.8, from = 0.95, samples = 4 } = {}) {
  const half = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace, depthBuffer: false, ...o }); const scene = new THREE.Scene(); const cam = new THREE.Camera(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const hdr = half({ samples, depthBuffer: true }); const down = Array.from({ length: 5 }, () => half()); const up = down.map(() => half());
  const shader = (frag, uniforms) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: VERT, fragmentShader: 'varying vec2 vU;' + frag });
  const shrink = shader('uniform sampler2D uT; uniform vec2 uP; uniform float uFrom; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += texture2D(uT, vU + uP * vec2(float(i & 1) * 2. - 1., float(i >> 1) * 2. - 1.)).rgb * .25; if (uFrom >= 0.) { c = min(c, vec3(4.)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uFrom, uFrom * 1.5, l); } gl_FragColor = vec4(c, 1.); }', { uT: { value: null }, uP: { value: new THREE.Vector2() }, uFrom: { value: -1 } });
  const grow = shader('uniform sampler2D uT, uB; uniform vec2 uP; void main() { vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture2D(uT, vU + uP * vec2(float(x), float(y))).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.) / 16.; gl_FragColor = vec4(c * .85 + texture2D(uB, vU).rgb, 1.); }', { uT: { value: null }, uB: { value: null }, uP: { value: new THREE.Vector2() } });
  // the brush: of the four corners round a point, the one that is most of one colour is the one that is painted
  const lay = shader(`uniform sampler2D uT, uB; uniform vec2 uP; uniform float uK, uDab, uDark, uFade; ${NOISE}
    void main() { vec2 at = vU / uP / uDab; vec2 u = vU + (vec2(vn(at / 5.5), vn(at / 5.5 + 31.)) - .5) * uP * uDab * 1.1; vec3 m[4]; vec3 s[4]; for (int i = 0; i < 4; i++) { m[i] = vec3(0.); s[i] = vec3(0.); }
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec3 c = min(texture2D(uT, u + vec2(float(x), float(y)) * uP * uDab * .5).rgb, vec3(1.6)); vec3 q = c * c; if (x <= 0 && y <= 0) { m[0] += c; s[0] += q; } if (x >= 0 && y <= 0) { m[1] += c; s[1] += q; } if (x <= 0 && y >= 0) { m[2] += c; s[2] += q; } if (x >= 0 && y >= 0) { m[3] += c; s[3] += q; } }
      vec3 c = vec3(0.); float all = 0.; for (int i = 0; i < 4; i++) { vec3 a = m[i] / 9.; vec3 v = abs(s[i] / 9. - a * a); float k = 1. / (1e-5 + pow(v.r + v.g + v.b, 1.6)); c += a * k; all += k; } c /= all;
      c += texture2D(uB, vU).rgb * uK; float n = vn(vec2(at.x * .9 + at.y * .5, at.y * .12 - at.x * .1) * .6) - .5; c *= 1. + n * .05;
      vec2 e = vU - .5; c *= 1. - dot(e, e) * uDark; c = c / (1. + max(vec3(0.), c - .85) * .5); c = mix(vec3(.012, .030, .10), c, uFade); gl_FragColor = vec4(c + (h2(gl_FragCoord.xy) - .5) / 200., 1.); }`, { uT: { value: null }, uB: { value: null }, uP: { value: new THREE.Vector2() }, uK: { value: strength }, uDab: { value: 1 }, uDark: { value: 0.5 }, uFade: { value: 1 } });
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(scene, cam); };
  return { hdr, lay, fade: lay.uniforms.uFade, resize(w, h, dab) { hdr.setSize(w, h); lay.uniforms.uP.value.set(1 / w, 1 / h); lay.uniforms.uDab.value = dab; let a = w; let b = h; for (let i = 0; i < down.length; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); down[i].setSize(a, b); up[i].setSize(a, b); } },
    draw(world, camera) {
      renderer.setRenderTarget(hdr); renderer.clear(); renderer.render(world, camera); let src = hdr;
      down.forEach((d, i) => { shrink.uniforms.uT.value = src.texture; shrink.uniforms.uP.value.set(1 / src.width, 1 / src.height); shrink.uniforms.uFrom.value = i ? -1 : from; pass(shrink, d); src = d; });
      src = down[down.length - 1]; for (let i = down.length - 2; i >= 0; i--) { grow.uniforms.uT.value = src.texture; grow.uniforms.uB.value = down[i].texture; grow.uniforms.uP.value.set(1 / src.width, 1 / src.height); pass(grow, up[i]); src = up[i]; }
      lay.uniforms.uT.value = hdr.texture; lay.uniforms.uB.value = src.texture; pass(lay, null);
    } };
}
