// Light that spills, and the ink lines: the picture is drawn once with room to spare above white, and what is brighter than the rest is spread and laid back over it.
import * as THREE from 'three';

const VERT = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function bloom(renderer, { strength = 0.9, from = 0.55, samples = 4 } = {}) {
  const make = (s = 0) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: s, colorSpace: THREE.NoColorSpace, depthBuffer: !!s || s === 0 }); const scene = new THREE.Scene(); const cam = new THREE.Camera(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const hdr = make(samples); const down = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })); const up = down.map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
  const shader = (frag, uniforms) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: VERT, fragmentShader: 'varying vec2 vU;' + frag });
  const shrink = shader('uniform sampler2D uT; uniform vec2 uP; uniform float uFrom; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += texture2D(uT, vU + uP * vec2(float(i & 1) * 2. - 1., float(i >> 1) * 2. - 1.)).rgb * .25; if (uFrom >= 0.) { c = min(c, vec3(6.)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uFrom * .5, uFrom * 1.6, l); } gl_FragColor = vec4(c, 1.); }', { uT: { value: null }, uP: { value: new THREE.Vector2() }, uFrom: { value: -1 } });
  const grow = shader('uniform sampler2D uT, uB; uniform vec2 uP; void main() { vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture2D(uT, vU + uP * vec2(float(x), float(y))).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.) / 16.; gl_FragColor = vec4(c * .85 + texture2D(uB, vU).rgb, 1.); }', { uT: { value: null }, uB: { value: null }, uP: { value: new THREE.Vector2() } });
  const lay = shader(`uniform sampler2D uT, uB; uniform float uK; uniform vec2 uP; float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() { vec4 t = texture2D(uT, vU); vec3 c = t.rgb; float e = 0.; for (int i = 0; i < 4; i++) { vec2 o = i == 0 ? vec2(1., 0.) : i == 1 ? vec2(0., 1.) : i == 2 ? vec2(1., 1.) : vec2(1., -1.); e = max(e, abs(texture2D(uT, vU + o * uP).a - texture2D(uT, vU - o * uP).a)); } float ink = smoothstep(.012, .05, e); float l = dot(c, vec3(.3, .5, .2)); vec3 line = mix(vec3(.070, .060, .120), c * vec3(.42, .36, .42), smoothstep(.45, 1.1, l)); c = mix(c, line, ink * .80);
      c += texture2D(uB, vU).rgb * uK; c = c / (1. + max(vec3(0.), c - .8) * .5); vec2 q = vU - .5; c *= 1. - dot(q, q) * .42; gl_FragColor = vec4(c + (h(gl_FragCoord.xy) - .5) / 170., 1.); }`, { uT: { value: null }, uB: { value: null }, uK: { value: strength }, uP: { value: new THREE.Vector2() } });
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(scene, cam); };
  return { hdr, lay, resize(w, h) { hdr.setSize(w, h); lay.uniforms.uP.value.set(0.5 / w, 0.5 / h); let a = w; let b = h; for (let i = 0; i < down.length; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); down[i].setSize(a, b); up[i].setSize(a, b); } },
    draw(world, camera) {
      renderer.setRenderTarget(hdr); renderer.render(world, camera); let src = hdr;
      down.forEach((d, i) => { shrink.uniforms.uT.value = src.texture; shrink.uniforms.uP.value.set(1 / src.width, 1 / src.height); shrink.uniforms.uFrom.value = i ? -1 : from; pass(shrink, d); src = d; });
      src = down[down.length - 1]; for (let i = down.length - 2; i >= 0; i--) { grow.uniforms.uT.value = src.texture; grow.uniforms.uB.value = down[i].texture; grow.uniforms.uP.value.set(1 / src.width, 1 / src.height); pass(grow, up[i]); src = up[i]; }
      lay.uniforms.uT.value = hdr.texture; lay.uniforms.uB.value = src.texture; pass(lay, null);
    } };
}
