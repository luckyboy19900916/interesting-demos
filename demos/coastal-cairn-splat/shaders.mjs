// Kept as pure strings so numerical/static QA can inspect the exact GPU program.
export const splatVertex = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec2 aQuad;
layout(location=1) in uint aSplatIndex;
uniform sampler2D uTexPosCovA;
uniform sampler2D uTexCovB;
uniform sampler2D uTexCovC;
uniform sampler2D uTexColor;
uniform mat4 uView;
uniform mat4 uProjection;
uniform vec2 uViewport;
uniform vec2 uFocal;
uniform vec2 uTanFov;
uniform float uCovScale;
uniform float uMaxRadiusPx;
out vec2 vCoord;
out vec4 vColor;
void main() {
  vCoord = aQuad * 3.0;
  vColor = vec4(0.0);
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  ivec2 uv = ivec2(int(aSplatIndex % 256u), int(aSplatIndex / 256u));
  vec4 pa = texelFetch(uTexPosCovA, uv, 0);
  vec4 cb = texelFetch(uTexCovB, uv, 0);
  float c22 = texelFetch(uTexCovC, uv, 0).r;
  vec3 pView = (uView * vec4(pa.xyz, 1.0)).xyz;
  if (pView.z > -0.15 || pView.z < -150.0) return;
  // GLSL constructor arguments are COLUMNS; symmetry makes these columns
  // (c00,c01,c02), (c01,c11,c12), (c02,c12,c22).
  mat3 SigmaWorld = mat3(pa.w, cb.x, cb.y, cb.x, cb.z, cb.w, cb.y, cb.w, c22);
  mat3 W = mat3(uView);
  mat3 SigmaCam = W * SigmaWorld * transpose(W);
  vec2 clampedRatio = clamp(pView.xy / pView.z, -1.3*uTanFov, 1.3*uTanFov);
  vec2 t = clampedRatio * pView.z;
  float z2 = pView.z * pView.z;
  // RH perspective: pixel x = -fx*x/z, pixel y = -fy*y/z.
  vec3 Jx = vec3(-uFocal.x/pView.z, 0.0, uFocal.x*t.x/z2);
  vec3 Jy = vec3(0.0, -uFocal.y/pView.z, uFocal.y*t.y/z2);
  float c00 = (dot(Jx, SigmaCam*Jx) + 0.3) * uCovScale;
  float c01 = dot(Jx, SigmaCam*Jy) * uCovScale;
  float c11 = (dot(Jy, SigmaCam*Jy) + 0.3) * uCovScale;
  float mid = 0.5*(c00+c11);
  float delta = length(vec2(0.5*(c00-c11), c01));
  float lambda1 = max(mid+delta, 0.000001);
  float lambda2 = max(mid-delta, 0.000001);
  float angle = delta > 0.00000001 ? 0.5*atan(2.0*c01, c00-c11) : 0.0;
  vec2 direction = vec2(cos(angle), sin(angle));
  vec2 axis1 = direction * min(uMaxRadiusPx, 3.0*sqrt(lambda1));
  vec2 axis2 = vec2(-direction.y, direction.x) * min(uMaxRadiusPx, 3.0*sqrt(lambda2));
  vec4 clip = uProjection * vec4(pView, 1.0);
  vec2 ndcCenter = clip.xy / clip.w;
  vec2 extent = (abs(axis1)+abs(axis2)) * (2.0/uViewport);
  if (any(greaterThan(abs(ndcCenter), vec2(1.0)+extent))) return;
  vec2 offset = (aQuad.x*axis1 + aQuad.y*axis2) * (2.0/uViewport);
  gl_Position = vec4(ndcCenter+offset, 0.0, 1.0);
  vColor = texelFetch(uTexColor, uv, 0);
}`;
export const splatFragment = `#version 300 es
precision highp float;
in vec2 vCoord;
in vec4 vColor;
uniform float uPixelMode;
out vec4 outColor;
void main() {
  float r2 = dot(vCoord, vCoord);
  if (r2 > 9.0) discard;
  float weight = exp(-0.5*r2);
  float alpha = min(0.99, vColor.a*weight);
  if (uPixelMode > 0.5) {
    if (alpha < 0.22) discard;
    alpha = min(0.99, smoothstep(0.18, 0.54, alpha));
  }
  if (alpha < 1.0/255.0) discard;
  outColor = vec4(vColor.rgb*alpha, alpha);
}`;
export const fullscreenVertex = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vUv = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(vUv*2.0-1.0, 0.0, 1.0);
}`;
export const backdropFragment = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec3 sea = vec3(0.1019608, 0.1921569, 0.2509804);
  vec3 sky = vec3(0.0509804, 0.0980392, 0.1333333);
  vec3 color = mix(sea, sky, smoothstep(0.0, 1.0, vUv.y));
  // Alpha=0 tags empty backdrop in the pixel FBO so Bayer quantization targets the 3D diorama only.
  outColor = vec4(color, 0.0);
}`;
export const pixelFragment = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene;
out vec4 outColor;
void main() {
  ivec2 size = textureSize(uScene, 0);
  ivec2 p = clamp(ivec2(vUv*vec2(size)), ivec2(0), size-1);
  vec4 sampleTex = texelFetch(uScene, p, 0);
  vec3 color = sampleTex.rgb;
  // Ordered 4x4 Bayer dithering + crisp 18-band retro palette quantization in SOURCE pixels.
  int bx = p.x & 3;
  int by = p.y & 3;
  int idx = by * 4 + bx;
  float bayer = 0.0;
  if (idx == 0) bayer = 0.0; else if (idx == 1) bayer = 8.0; else if (idx == 2) bayer = 2.0; else if (idx == 3) bayer = 10.0;
  else if (idx == 4) bayer = 12.0; else if (idx == 5) bayer = 4.0; else if (idx == 6) bayer = 14.0; else if (idx == 7) bayer = 6.0;
  else if (idx == 8) bayer = 3.0; else if (idx == 9) bayer = 11.0; else if (idx == 10) bayer = 1.0; else if (idx == 11) bayer = 9.0;
  else if (idx == 12) bayer = 15.0; else if (idx == 13) bayer = 7.0; else if (idx == 14) bayer = 13.0; else bayer = 5.0;
  float levels = 18.0;
  vec3 dithered = clamp(color + (bayer / 16.0 - 0.5) * (0.68 / levels), 0.0, 1.0);
  vec3 quantized = floor(dithered * levels + 0.5) / levels;
  quantized = clamp((quantized - 0.5) * 1.08 + 0.5, 0.0, 1.0);
  float dioramaMask = smoothstep(0.02, 0.14, sampleTex.a);
  outColor = vec4(mix(color, quantized, dioramaMask), 1.0);
}`;
