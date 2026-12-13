// Drawn small and shown big, like a picture made of square dots: what is near and far goes soft, the lights spill a little, and the colours are laid down in a fine checker of dots.
import * as THREE from 'three';

const VERT = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function dots(renderer) {
  const make = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const low = make({ depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const ab = [make(), make()]; const glow = [make(), make()];
  const scene = new THREE.Scene(); const cam = new THREE.Camera(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad); const u = (v = null) => ({ value: v });
  const uBand = u(new THREE.Vector2(0.30, 0.62)); const uSize = u(new THREE.Vector2(1, 1));
  const shader = (frag, uniforms) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: VERT, fragmentShader: 'varying vec2 vU; uniform sampler2D uT; uniform vec2 uD;' + frag });
  // soft away from the middle band, or (uFrom >= 0) only what is brighter than uFrom, spread wide
  const blur = shader('uniform vec2 uBand; uniform float uFrom; void main() { float r = uFrom >= 0. ? 1. : clamp(max((uBand.x - vU.y) / .30, (vU.y - uBand.y) / .34), 0., 1.); vec3 c = vec3(0.); float k = 0.; for (int i = -5; i <= 5; i++) { float t = float(i) / 5.; float w = exp(-t * t * 2.); vec3 s = texture2D(uT, vU + uD * t * r).rgb; if (uFrom >= 0.) s = max(s - uFrom, 0.); c += s * w; k += w; } gl_FragColor = vec4(c / k, 1.); }', { uT: u(), uD: u(new THREE.Vector2()), uBand, uFrom: u(-1) });
  const lay = shader(`uniform sampler2D uG; uniform vec2 uSize; uniform float uFade, uLevels;
    float bayer(vec2 p) { vec2 q = mod(floor(p), 4.); float a = mod(q.x + q.y * 2., 4.); int i = int(q.x) + int(q.y) * 4; float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.; for (int j = 0; j < 16; j++) if (j == i) return m[j] / 16.; return 0.; }
    void main() { vec2 px = floor(vU * uSize) + .5; vec2 uv = px / uSize; vec3 c = texture2D(uT, uv).rgb + texture2D(uG, uv).rgb * .9; vec2 e = uv - .5; c *= 1. - dot(e, e) * .30; c = c / (1. + max(vec3(0.), c - .80) * .7); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.08);
      c = floor(c * uLevels + bayer(px) * .999) / uLevels; gl_FragColor = vec4(c * uFade, 1.); }`, { uT: u(), uG: u(), uD: u(new THREE.Vector2()), uSize, uFade: u(1), uLevels: u(14) });
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(scene, cam); };
  return { band: uBand.value, fade: lay.uniforms.uFade, levels: lay.uniforms.uLevels, low,
    resize(w, h) { low.setSize(w, h); for (const t of ab) t.setSize(w, h); for (const t of glow) t.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); uSize.value.set(w, h); },
    draw(world, camera) {
      renderer.setRenderTarget(low); renderer.clear(); renderer.render(world, camera); const w = low.width; const h = low.height;
      blur.uniforms.uFrom.value = -1; blur.uniforms.uT.value = low.texture; blur.uniforms.uD.value.set(3.2 / w, 0); pass(blur, ab[0]); blur.uniforms.uT.value = ab[0].texture; blur.uniforms.uD.value.set(0, 3.2 / h); pass(blur, ab[1]);
      blur.uniforms.uFrom.value = 0.95; blur.uniforms.uT.value = low.texture; blur.uniforms.uD.value.set(8 / w, 0); pass(blur, glow[0]); blur.uniforms.uFrom.value = 0; blur.uniforms.uT.value = glow[0].texture; blur.uniforms.uD.value.set(0, 8 / h); pass(blur, glow[1]);
      lay.uniforms.uT.value = ab[1].texture; lay.uniforms.uG.value = glow[1].texture; pass(lay, null);
    } };
}
