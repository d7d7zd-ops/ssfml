// 卡通渲染工具：三阶色调材质 + 法线外扩描边
import * as THREE from 'three';

let gradientTex = null;
export function gradientMap() {
  if (!gradientTex) {
    const data = new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
    gradientTex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
    gradientTex.minFilter = THREE.NearestFilter;
    gradientTex.magFilter = THREE.NearestFilter;
    gradientTex.needsUpdate = true;
  }
  return gradientTex;
}

export function toon(color, opts = {}) {
  const { flatShading, ...rest } = opts; // toon 材质不支持 flatShading，平直着色在 bake 时通过法线实现
  return new THREE.MeshToonMaterial({ color, gradientMap: gradientMap(), ...rest });
}

export function basic(color, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, ...opts });
}

export function glow(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
  });
}

const outlineCache = new Map();
export function outlineMat(thickness = 0.035, color = 0x3a2216) {
  const key = thickness + '_' + color;
  if (outlineCache.has(key)) return outlineCache.get(key);
  const m = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uThick: { value: thickness } },
    vertexShader: /* glsl */ `
      uniform float uThick;
      void main() {
        vec3 p = position + normal * uThick;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() { gl_FragColor = vec4(uColor, 1.0); }`,
    side: THREE.BackSide,
  });
  outlineCache.set(key, m);
  return m;
}

/**
 * 创建一个带描边的部件
 * @param {THREE.BufferGeometry} geo
 * @param {THREE.Material|number} mat 材质或颜色
 */
export function part(geo, mat, o = {}) {
  const material = typeof mat === 'number' ? toon(mat) : mat;
  const mesh = new THREE.Mesh(geo, material);
  if (o.outline !== false) {
    const ol = new THREE.Mesh(geo, outlineMat(o.outline ?? 0.035, o.outlineColor ?? 0x3a2216));
    ol.raycast = () => {};
    mesh.add(ol);
  }
  if (o.pos) mesh.position.set(...o.pos);
  if (o.rot) mesh.rotation.set(...o.rot);
  if (o.scale) {
    if (typeof o.scale === 'number') mesh.scale.setScalar(o.scale);
    else mesh.scale.set(...o.scale);
  }
  if (o.parent) o.parent.add(mesh);
  return mesh;
}

// 柔光贴图（径向渐变），用于光晕、阴影
const texCache = {};
export function radialTexture(name = 'soft', stops) {
  if (texCache[name]) return texCache[name];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  (stops || [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0)']])
    .forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache[name] = t;
  return t;
}

export function ringTexture() {
  if (texCache.ring) return texCache.ring;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 60, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255,255,255,0)');
  grd.addColorStop(0.7, 'rgba(255,255,255,0.15)');
  grd.addColorStop(0.88, 'rgba(255,255,255,1)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  texCache.ring = t;
  return t;
}

export function shadowBlob(size = 1, opacity = 0.35) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({
      map: radialTexture('shadow', [[0, 'rgba(40,20,10,1)'], [0.5, 'rgba(40,20,10,0.6)'], [1, 'rgba(40,20,10,0)']]),
      transparent: true, opacity, depthWrite: false,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  m.renderOrder = 1;
  return m;
}

/** 收集对象内所有 toon 材质，用于受击闪白 */
export function collectToonMats(obj) {
  const out = [];
  obj.traverse((o) => {
    if (o.material && o.material.isMeshToonMaterial && !out.includes(o.material)) out.push(o.material);
  });
  return out;
}

// ---------- 合批：把一组静态部件烘焙为 1 个实体网格 + 1 个描边网格，减少手机端 draw call ----------
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _m4 = new THREE.Matrix4();
const _col = new THREE.Color();
const bakedOutlineMats = new Map();

function stripTo(geo, names) {
  for (const k of Object.keys(geo.attributes)) if (!names.includes(k)) geo.deleteAttribute(k);
  return geo;
}

/**
 * @param {THREE.Object3D} root 待烘焙对象（以其自身坐标系为准）
 * @param {object} o { flat, material, outlineColor }
 * @returns {THREE.Group} 新的组：body(合并网格) + outline + 未能合并的子对象(精灵等)
 */
export function bake(root, o = {}) {
  root.updateMatrixWorld(true);
  _m4.copy(root.matrixWorld).invert();
  const bodies = [], outlines = [], extras = [];
  root.traverse((obj) => {
    if (obj.isSprite) { extras.push(obj); return; }
    if (!obj.isMesh) return;
    const mat = obj.material;
    const rel = new THREE.Matrix4().multiplyMatrices(_m4, obj.matrixWorld);
    if (mat.isShaderMaterial && mat.uniforms?.uThick) {
      const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
      const p = g.attributes.position, n = g.attributes.normal;
      const th = mat.uniforms.uThick.value;
      for (let i = 0; i < p.count; i++) {
        p.setXYZ(i, p.getX(i) + n.getX(i) * th, p.getY(i) + n.getY(i) * th, p.getZ(i) + n.getZ(i) * th);
      }
      g.applyMatrix4(rel);
      outlines.push(stripTo(g, ['position']));
    } else if (mat.isMeshToonMaterial || mat.isMeshBasicMaterial || mat.isMeshLambertMaterial) {
      if (mat.transparent) { extras.push(obj); return; }
      const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
      g.applyMatrix4(rel);
      _col.copy(mat.color);
      if (mat.isMeshBasicMaterial) _col.multiplyScalar(1.35); // 自发光部件提亮
      if (mat.emissive && mat.emissiveIntensity > 0) _col.add(mat.emissive.clone().multiplyScalar(mat.emissiveIntensity * 0.5));
      const cols = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < cols.length; i += 3) { cols[i] = _col.r; cols[i + 1] = _col.g; cols[i + 2] = _col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      bodies.push(stripTo(g, ['position', 'normal', 'color']));
    }
  });
  const out = new THREE.Group();
  const bodyMat = o.material || toon(0xffffff, { vertexColors: true });
  if (!bodies.length) { // 空组（随机生成时一件装饰都没有）
    const out = new THREE.Group();
    out.add(new THREE.Mesh(new THREE.BufferGeometry(), bodyMat));
    return out;
  }
  const merged = mergeGeometries(bodies);
  if (o.flat) merged.computeVertexNormals(); // 非索引几何体 → 面法线，低多边形效果
  const body = new THREE.Mesh(merged, bodyMat);
  out.add(body);
  out.userData.body = body;
  if (outlines.length) {
    const oc = o.outlineColor ?? 0x3a2216;
    if (!bakedOutlineMats.has(oc)) bakedOutlineMats.set(oc, new THREE.MeshBasicMaterial({ color: oc, side: THREE.BackSide }));
    const ol = new THREE.Mesh(mergeGeometries(outlines), bakedOutlineMats.get(oc));
    out.add(ol);
  }
  for (const e of extras) {
    const rel = new THREE.Matrix4().multiplyMatrices(_m4, e.matrixWorld);
    e.parent.remove(e);
    rel.decompose(e.position, e.quaternion, e.scale);
    out.add(e);
  }
  bodies.forEach((g) => g.dispose());
  outlines.forEach((g) => g.dispose());
  return out;
}
