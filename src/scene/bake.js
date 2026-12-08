/*
 * Запечённые контактные тени.
 * Один раз при загрузке этаж фотографируется снизу: чем ниже над полом предмет, тем темнее
 * его след. После размытия получается мягкое затенение у стен, мебели и людей, как от
 * ambient occlusion, но во время прокрутки оно ничего не стоит — это одна текстура.
 */

import * as THREE from 'three';

const QUAD_VS = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const HEIGHT_VS = /* glsl */ `
varying float vY;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vY = w.y;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const HEIGHT_FS = /* glsl */ `
uniform float uFloor;
uniform float uHeight;
varying float vY;
void main() {
  float h = clamp((vY - uFloor) / uHeight, 0.0, 1.0);
  float d = (1.0 - h) * (1.0 - h);
  gl_FragColor = vec4(d, d, d, 1.0);
}`;

const BLUR_FS = /* glsl */ `
uniform sampler2D tMap;
uniform vec2 uStep;
uniform float uSigma;
varying vec2 vUv;
void main() {
  float stride = max(1.0, uSigma / 8.0);
  float sum = 0.0;
  float wsum = 0.0;
  for (int i = -24; i <= 24; i++) {
    float x = float(i) * stride;
    float w = exp(-0.5 * x * x / (uSigma * uSigma));
    sum += texture2D(tMap, vUv + uStep * x).r * w;
    wsum += w;
  }
  float v = sum / wsum;
  gl_FragColor = vec4(v, v, v, 1.0);
}`;

const MIX_FS = /* glsl */ `
uniform sampler2D tNear;
uniform sampler2D tFar;
uniform float uMix;
varying vec2 vUv;
void main() {
  float v = mix(texture2D(tFar, vUv).r, texture2D(tNear, vUv).r, uMix);
  gl_FragColor = vec4(v, v, v, 1.0);
}`;

export function createBaker(renderer) {
  const heightMat = new THREE.ShaderMaterial({
    uniforms: { uFloor: { value: 0 }, uHeight: { value: 1 } },
    vertexShader: HEIGHT_VS,
    fragmentShader: HEIGHT_FS,
    side: THREE.DoubleSide,
  });
  const blurMat = new THREE.ShaderMaterial({
    uniforms: { tMap: { value: null }, uStep: { value: new THREE.Vector2() }, uSigma: { value: 1 } },
    vertexShader: QUAD_VS,
    fragmentShader: BLUR_FS,
    depthTest: false,
    depthWrite: false,
  });
  const mixMat = new THREE.ShaderMaterial({
    uniforms: { tNear: { value: null }, tFar: { value: null }, uMix: { value: 0.5 } },
    vertexShader: QUAD_VS,
    fragmentShader: MIX_FS,
    depthTest: false,
    depthWrite: false,
  });
  const quadScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMat);
  quad.frustumCulled = false;
  quadScene.add(quad);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const pass = (material, target) => {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quadScene, quadCam);
  };

  /*
   * scene — вся сцена; show — объекты верхнего уровня, которые участвуют в съёмке;
   * bounds — [x0, z0, x1, z1] в мировых координатах; floorY — уровень пола;
   * clip — всё ниже floorY + clip не учитывается (сам пол, ковры).
   */
  function bake(scene, { show, hide = [], bounds, floorY, clip = 0.035, height = 1.2, texel = 0.025, near = 0.06, far = 0.3, mix = 0.55 }) {
    const [x0, z0, x1, z1] = bounds;
    const w = x1 - x0;
    const d = z1 - z0;
    const rx = Math.min(2048, Math.round(w / texel));
    const rz = Math.min(2048, Math.round(d / texel));
    const opts = { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false };
    const raw = new THREE.WebGLRenderTarget(rx, rz, { ...opts, depthBuffer: true });
    const tmp = new THREE.WebGLRenderTarget(rx, rz, opts);
    const nearRT = new THREE.WebGLRenderTarget(rx, rz, opts);
    const farRT = new THREE.WebGLRenderTarget(rx, rz, opts);
    const out = new THREE.WebGLRenderTarget(rx, rz, opts);

    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const cam = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, 10 + clip, 10 + height);
    cam.position.set(cx, floorY - 10, cz);
    cam.up.set(0, 0, 1);
    cam.lookAt(cx, floorY, cz);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();

    const saved = scene.children.map((c) => [c, c.visible]);
    for (const [c] of saved) c.visible = show.includes(c);
    const hidden = hide.map((o) => [o, o.visible]);
    for (const [o] of hidden) o.visible = false;
    const prevTarget = renderer.getRenderTarget();
    const prevColor = renderer.getClearColor(new THREE.Color());
    const prevAlpha = renderer.getClearAlpha();
    const prevOverride = scene.overrideMaterial;

    heightMat.uniforms.uFloor.value = floorY;
    heightMat.uniforms.uHeight.value = height;
    scene.overrideMaterial = heightMat;
    renderer.setClearColor(0x000000, 1);
    renderer.setRenderTarget(raw);
    renderer.clear();
    renderer.render(scene, cam);
    scene.overrideMaterial = prevOverride;
    for (const [c, v] of saved) c.visible = v;
    for (const [o, v] of hidden) o.visible = v;

    const blur = (src, dst, sigmaMeters) => {
      blurMat.uniforms.uSigma.value = sigmaMeters / texel;
      blurMat.uniforms.tMap.value = src.texture;
      blurMat.uniforms.uStep.value.set(1 / rx, 0);
      pass(blurMat, tmp);
      blurMat.uniforms.tMap.value = tmp.texture;
      blurMat.uniforms.uStep.value.set(0, 1 / rz);
      pass(blurMat, dst);
    };
    blur(raw, nearRT, near);
    blur(raw, farRT, far);
    mixMat.uniforms.tNear.value = nearRT.texture;
    mixMat.uniforms.tFar.value = farRT.texture;
    mixMat.uniforms.uMix.value = mix;
    pass(mixMat, out);

    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevColor, prevAlpha);
    for (const rt of [raw, tmp, nearRT, farRT]) rt.dispose();
    return { texture: out.texture, target: out, width: w, depth: d, cx, cz };
  }

  /* Полупрозрачная плоскость с тенью: кладётся чуть выше пола. */
  function overlay(result, { y, strength = 0.5, color = '#2a2620' }) {
    const geo = new THREE.PlaneGeometry(result.width, result.depth);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    const mat = new THREE.MeshBasicMaterial({
      color,
      alphaMap: result.texture,
      transparent: true,
      opacity: strength,
      depthWrite: false,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(result.cx, y, result.cz);
    mesh.renderOrder = 0;
    mesh.name = 'contact-shadow';
    return mesh;
  }

  function dispose() {
    heightMat.dispose();
    blurMat.dispose();
    mixMat.dispose();
    quad.geometry.dispose();
  }

  return { bake, overlay, dispose };
}
