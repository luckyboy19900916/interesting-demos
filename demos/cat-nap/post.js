// The picture is drawn once more on top of itself: what is brightest spills a soft glow round it, as sunlight does in a warm room, and the corners go a little darker. Between one telling and the next it fades to a warm cream.
import * as THREE from 'three';

const VERT = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function glow(renderer) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }); const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; const a = new THREE.WebGLRenderTarget(1, 1, opt); const b = new THREE.WebGLRenderTarget(1, 1, opt);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const scene = new THREE.Scene(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const pick = new THREE.ShaderMaterial({ uniforms: { uT: { value: null }, uPx: { value: new THREE.Vector2() } }, vertexShader: VERT, fragmentShader: 'uniform sampler2D uT; uniform vec2 uPx; varying vec2 vU; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i - (i / 2) * 2) - .5, float(i / 2) - .5) * uPx * 2.; c += texture2D(uT, vU + o).rgb; } c /= 4.; float l = dot(c, vec3(.3, .5, .2)); gl_FragColor = vec4(c * smoothstep(1.0, 1.5, l), 1.); }' });
  const blur = new THREE.ShaderMaterial({ uniforms: { uT: { value: null }, uD: { value: new THREE.Vector2() } }, vertexShader: VERT, fragmentShader: 'uniform sampler2D uT; uniform vec2 uD; varying vec2 vU; void main() { vec3 c = texture2D(uT, vU).rgb * .2270; c += (texture2D(uT, vU + uD * 1.385).rgb + texture2D(uT, vU - uD * 1.385).rgb) * .3162; c += (texture2D(uT, vU + uD * 3.231).rgb + texture2D(uT, vU - uD * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }' });
  const lay = new THREE.ShaderMaterial({ uniforms: { uT: { value: rt.texture }, uG: { value: a.texture }, uAsp: { value: 1 }, uF: { value: 1 } }, vertexShader: VERT, fragmentShader: 'uniform sampler2D uT, uG; uniform float uAsp, uF; varying vec2 vU; void main() { vec3 c = texture2D(uT, vU).rgb; vec3 g = texture2D(uG, vU).rgb; c += g * vec3(1., .86, .66) * .45; vec2 p = (vU - vec2(.5, .46)) * 2.; c *= mix(vec3(1.), vec3(.82, .64, .56), smoothstep(.75, 1.5, length(p))); gl_FragColor = vec4(mix(vec3(.99, .88, .74), c, uF), 1.); }' });
  const pass = (mat, to) => { quad.material = mat; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  return { fade: lay.uniforms.uF,
    resize(w, h) { rt.setSize(w, h); const q = [Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 4))]; a.setSize(...q); b.setSize(...q); pick.uniforms.uPx.value.set(1 / w, 1 / h); lay.uniforms.uAsp.value = w / h; this.q = q; },
    draw(world, camera) {
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(world, camera);
      pick.uniforms.uT.value = rt.texture; pass(pick, a);
      for (let i = 0; i < 2; i++) { const s = 1 + i * 1.5; blur.uniforms.uT.value = a.texture; blur.uniforms.uD.value.set(s / this.q[0], 0); pass(blur, b); blur.uniforms.uT.value = b.texture; blur.uniforms.uD.value.set(0, s / this.q[1]); pass(blur, a); }
      pass(lay, null);
    },
  };
}
