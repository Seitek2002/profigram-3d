import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/*
 * Материалы архитектурного макета: белый «гипс», светлый дуб, шалфей,
 * графит для тонких профилей и стекло фасадов.
 */
export function createMaterials() {
  const std = (color, roughness = 0.86, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  return {
    plaster: std('#f4f3f0', 0.9),
    wall: std('#f6f5f2', 0.92),
    wallCut: std('#e6e5e1', 0.95),
    floor: std('#ecebe7', 0.84),
    stone: std('#e2e0db', 0.8),
    plinth: std('#d7d5cf', 0.92),
    cap: std('#8b8a85', 0.8),
    trunk: std('#75716a', 0.8),
    frame: std('#4f5651', 0.42, 0.35),
    oak: std('#dccaab', 0.66),
    oakDeep: std('#b9a083', 0.64),
    deck: std('#d3bf9f', 0.78),
    sage: std('#a9c39e', 0.94),
    sageDeep: std('#7e9e77', 0.92),
    linen: std('#dedad3', 0.96),
    leaf: std('#9db592', 0.96),
    leafLight: std('#bccbb0', 0.96),
    leafDeep: std('#7f9876', 0.96),
    graphite: std('#2d3330', 0.5, 0.25),
    steel: std('#c9cdca', 0.3, 0.85),
    ceramic: std('#fbfbf8', 0.35),
    screen: std('#202825', 0.28, 0.15, { emissive: new THREE.Color('#9fd5b8'), emissiveIntensity: 0.1 }),
    glow: new THREE.MeshBasicMaterial({ color: '#cfe8d3', toneMapped: false }),
    glowSoft: new THREE.MeshBasicMaterial({ color: '#9ec9a9', toneMapped: false }),
    glass: new THREE.MeshStandardMaterial({
      color: '#e4eeec',
      roughness: 0.05,
      metalness: 0.15,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      envMapIntensity: 1.7,
    }),
    /* Люди: цвет одежды, кожи и волос хранится в вершинах. */
    figure: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }),
  };
}

const NO_SHADOW_CAST = new Set(['glass', 'glow', 'glowSoft']);

/*
 * Builder собирает примитивы и в конце сливает их в один меш на материал.
 * Координаты: (x, z) — центр в плане, y — низ объекта («ставим на пол»).
 */
export class Builder {
  constructor(materials) {
    this.m = materials;
    this.parts = new Map();
    this.stack = [new THREE.Matrix4()];
    this.tmp = new THREE.Object3D();
    this.cache = new Map();
  }

  get matrix() {
    return this.stack[this.stack.length - 1];
  }

  push(x = 0, y = 0, z = 0, ry = 0) {
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)),
      new THREE.Vector3(1, 1, 1),
    );
    this.stack.push(this.matrix.clone().multiply(local));
    return this;
  }

  pop() {
    if (this.stack.length > 1) this.stack.pop();
    return this;
  }

  geometry(key, make) {
    let geo = this.cache.get(key);
    if (!geo) {
      geo = make();
      if (geo.index) geo = geo.toNonIndexed();
      for (const name of Object.keys(geo.attributes)) {
        if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name);
      }
      this.cache.set(key, geo);
    }
    return geo;
  }

  place(mat, geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const t = this.tmp;
    t.position.set(x, y, z);
    t.rotation.set(rx, ry, rz);
    t.scale.set(sx, sy, sz);
    t.updateMatrix();
    const g = geo.clone();
    g.applyMatrix4(this.matrix.clone().multiply(t.matrix));
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
    return this;
  }

  /* Готовая геометрия (например, фигура человека) в текущей системе координат. */
  add(mat, geo) {
    geo.applyMatrix4(this.matrix);
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(geo);
    return this;
  }

  /* Блок: центр (x, z), низ на высоте y. r — скругление рёбер. */
  blk(mat, x, y, z, w, h, d, { r = 0, ry = 0, seg = 1 } = {}) {
    const radius = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
    const geo =
      radius > 0.004
        ? this.geometry(`rb:${w}:${h}:${d}:${radius}:${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, radius))
        : this.geometry(`b:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d));
    return this.place(mat, geo, x, y + h / 2, z, 0, ry, 0);
  }

  /* Блок по двум углам в плане — удобно для стен и плит. */
  span(mat, x0, z0, x1, z1, y, h, opts) {
    const w = Math.abs(x1 - x0);
    const d = Math.abs(z1 - z0);
    return this.blk(mat, (x0 + x1) / 2, y, (z0 + z1) / 2, w, h, d, opts);
  }

  cyl(mat, x, y, z, rTop, rBottom, h, seg = 20, { rx = 0, rz = 0 } = {}) {
    const geo = this.geometry(`c:${rTop}:${rBottom}:${h}:${seg}`, () =>
      new THREE.CylinderGeometry(rTop, rBottom, h, seg),
    );
    return this.place(mat, geo, x, y + h / 2, z, rx, 0, rz);
  }

  ball(mat, x, y, z, r, seg = 18, sy = 1) {
    const geo = this.geometry(`s:${r}:${seg}`, () => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)));
    return this.place(mat, geo, x, y, z, 0, 0, 0, 1, sy, 1);
  }

  capsule(mat, x, y, z, r, len, { rx = 0, ry = 0, rz = 0 } = {}) {
    const geo = this.geometry(`cap:${r}:${len}`, () => new THREE.CapsuleGeometry(r, len, 6, 14));
    return this.place(mat, geo, x, y, z, rx, ry, rz);
  }

  build(name = 'part') {
    const group = new THREE.Group();
    group.name = name;
    for (const [matKey, geos] of this.parts) {
      const merged = mergeGeometries(geos, false);
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, this.m[matKey]);
      mesh.name = `${name}:${matKey}`;
      mesh.castShadow = !NO_SHADOW_CAST.has(matKey);
      mesh.receiveShadow = matKey !== 'glow' && matKey !== 'glowSoft';
      if (matKey === 'glass') mesh.renderOrder = 2;
      group.add(mesh);
      for (const g of geos) g.dispose();
    }
    this.parts.clear();
    return group;
  }
}
