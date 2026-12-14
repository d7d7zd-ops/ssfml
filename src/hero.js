// 御剑剑客：Q 版仙侠角色，全部由几何体拼装
import * as THREE from 'three';
import { toon, basic, glow, part, radialTexture, shadowBlob, collectToonMats } from './toon.js';

const C = {
  skin: 0xffe2cb,
  hair: 0x2e2b50,
  robe: 0xf8f5ee,
  robeShade: 0xe4edf5,
  blue: 0x3f8fd6,
  deepBlue: 0x2a5d9e,
  light: 0xa8def7,
  gold: 0xf2c14e,
  jade: 0x4fcf9f,
  red: 0xe04a3c,
  boot: 0x2c2c3e,
  cape: 0xe8f4ff,
  shawl: 0x7cc8f0,
};
// 天师配色：靛青道袍、金边、朱红腰带
const TAO = { hair: 0x1a1824, robe: 0x2e3a6e, blue: 0xf2c14e, deepBlue: 0xb0302a, light: 0xf2d27a, cape: 0x24305a, shawl: 0xf2c14e, boot: 0x1a1a24 };

/** 一把剑（剑尖朝 +y） */
export function makeSword(scale = 1, bladeGlow = 0x3aa8e0, o = {}) {
  const col = { blade: 0xe8f6ff, spine: 0x8fdcff, guard: C.gold, gem: C.jade, hilt: 0x5a2a2a, pommel: C.gold, tassel: C.red, glowK: 0.45, ...o };
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-0.11, 0);
  s.lineTo(0.11, 0);
  s.lineTo(0.09, 2.0);
  s.lineTo(0, 2.38);
  s.lineTo(-0.09, 2.0);
  s.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(s, {
    depth: 0.035, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1,
  });
  bladeGeo.translate(0, 0, -0.0175);
  part(bladeGeo, toon(col.blade, { emissive: bladeGlow, emissiveIntensity: col.glowK }), { parent: g, outline: 0.02 });
  // 剑脊
  part(new THREE.BoxGeometry(0.03, 1.9, 0.08), basic(col.spine), { parent: g, pos: [0, 1.0, 0], outline: false });
  // 护手
  part(new THREE.BoxGeometry(0.46, 0.09, 0.12), col.guard, { parent: g, pos: [0, -0.02, 0], outline: 0.02 });
  part(new THREE.SphereGeometry(0.07, 10, 8), col.gem, { parent: g, pos: [0, -0.02, 0.05], outline: 0.015 });
  // 剑柄
  part(new THREE.CylinderGeometry(0.045, 0.05, 0.45, 8), col.hilt, { parent: g, pos: [0, -0.28, 0], outline: 0.02 });
  part(new THREE.SphereGeometry(0.075, 10, 8), col.pommel, { parent: g, pos: [0, -0.53, 0], outline: 0.02 });
  // 剑穗
  part(new THREE.ConeGeometry(0.07, 0.3, 8), col.tassel, { parent: g, pos: [0, -0.72, 0], rot: [Math.PI, 0, 0], outline: 0.015 });
  g.scale.setScalar(scale);
  return g;
}

/** 随风飘动的丝带（发带、披帛、腰带） */
export class Ribbon {
  constructor({ length = 1.5, width = 0.16, segs = 14, color = C.light, opacity = 0.92, droop = 0.6,
    sway = 0.3, phase = 0, side = 0, twist = 0.7 } = {}) {
    Object.assign(this, { length, width, segs, droop, sway, phase, side, twist });
    const n = (segs + 1) * 2;
    this.pos = new Float32Array(n * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    const idx = [];
    for (let i = 0; i < segs; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setIndex(idx);
    // 顶点色：根部深、末梢浅
    const col = new Float32Array(n * 3);
    const c0 = new THREE.Color(color);
    const c1 = new THREE.Color(0xffffff);
    for (let i = 0; i <= segs; i++) {
      const c = c0.clone().lerp(c1, (i / segs) * 0.55);
      for (let k = 0; k < 2; k++) col.set([c.r, c.g, c.b], (i * 2 + k) * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity,
    }));
    this.mesh.frustumCulled = false;
    this.update(0);
  }

  update(t, wind = 1) {
    const { segs, length, width, droop, sway, phase, side, twist } = this;
    for (let i = 0; i <= segs; i++) {
      const s = i / segs;
      const w = Math.sin(t * 4.2 + phase - s * 5.5);
      const x = side * s * 0.35 + w * sway * s * wind;
      const y = -droop * s * s * length + Math.sin(t * 3.1 + phase - s * 4) * 0.12 * s;
      const z = s * length * (0.75 + 0.25 * wind);
      const tw = Math.sin(t * 3.3 + phase - s * 3) * twist * s;
      const hw = (width / 2) * (1 - 0.35 * s);
      const dx = Math.cos(tw) * hw;
      const dy = Math.sin(tw) * hw;
      this.pos.set([x - dx, y - dy, z, x + dx, y + dy, z], i * 6);
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}

// 男剑客配色：粗布麻衣、斗笠、酒葫芦
const M = {
  skin: 0xf2c79c,
  hair: 0x2a2220,
  linen: 0xd2bb8c,
  linenDark: 0xa88c5e,
  patch: 0x8c7150,
  pants: 0x6b5a48,
  wrap: 0xe6d9b8,
  boot: 0x4e3c2e,
  rope: 0xb8955a,
  straw: 0xe0b866,
  strawDark: 0xa9813f,
  cord: 0xc8452f,
  gourd: 0xdc923e,
  gourdDark: 0x9a5a22,
  bundle: 0x5f7590,
};

/** 换装时法袍的主色 / 镶边对应的原色 */
const ROBE_ROLES = {
  female: { main: [0xf8f5ee, 0xe4edf5, 0xe8f4ff], trim: [0x3f8fd6, 0x2a5d9e, 0x7cc8f0, 0xa8def7] },
  male: { main: [0xd2bb8c, 0xa88c5e, 0x8c7150, 0xe6d9b8], trim: [0xc8452f, 0x6b5a48] },
  taoist: { main: [0x2e3a6e, 0x24305a], trim: [0xb0302a, 0xf2d27a] },
};

/** 头冠：ring 玉冠 / tall 紫金冠 / feather 凤翎冠 / lotus 青莲冠 */
function makeCrown(L) {
  const g = new THREE.Group();
  const gold = toon(L.c, { emissive: L.c, emissiveIntensity: 0.15 });
  part(new THREE.CylinderGeometry(0.2, 0.23, 0.17, 16), gold, { parent: g, outline: 0.02 });
  part(new THREE.TorusGeometry(0.215, 0.025, 6, 20), L.gem, { parent: g, pos: [0, -0.07, 0], rot: [Math.PI / 2, 0, 0], outline: false });
  part(new THREE.SphereGeometry(0.06, 10, 8), toon(L.gem, { emissive: L.gem, emissiveIntensity: 0.4 }), { parent: g, pos: [0, 0.02, -0.22], outline: 0.012 });
  if (L.type === 'ring') {
    part(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 6), L.gem, { parent: g, pos: [0, 0.06, 0.02], rot: [0, 0, Math.PI / 2], outline: 0.012 });
  } else if (L.type === 'tall') {
    for (const a of [-0.9, 0, 0.9]) {
      const pr = part(new THREE.ConeGeometry(0.06, 0.3, 6), gold, { parent: g, pos: [Math.sin(a) * 0.17, 0.2, -Math.cos(a) * 0.17], rot: [-Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35], outline: 0.015 });
      part(new THREE.SphereGeometry(0.035, 8, 6), L.gem, { parent: pr, pos: [0, 0.16, 0], outline: false });
    }
  } else if (L.type === 'feather') {
    for (const sd of [-1, 1]) {
      const f = new THREE.Group();
      f.position.set(sd * 0.16, 0.05, 0.06);
      f.rotation.set(0.7, 0, -sd * 0.5);
      g.add(f);
      part(new THREE.CapsuleGeometry(0.05, 0.6, 4, 8), L.f, { parent: f, pos: [0, 0.34, 0], scale: [1, 1, 0.45], outline: 0.012 });
      part(new THREE.SphereGeometry(0.05, 8, 6), L.gem, { parent: f, pos: [0, 0.66, 0], outline: false });
    }
  } else if (L.type === 'lotus') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      part(new THREE.SphereGeometry(0.1, 8, 6), L.c, { parent: g, pos: [Math.cos(a) * 0.17, 0.14, Math.sin(a) * 0.17], scale: [0.55, 1.5, 0.55], rot: [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55], outline: 0.012 });
    }
    part(new THREE.SphereGeometry(0.07, 10, 8), toon(L.gem, { emissive: L.gem, emissiveIntensity: 0.4 }), { parent: g, pos: [0, 0.2, 0], outline: 0.012 });
  }
  return g;
}

/** 可选角色 */
export const HEROES = {
  female: { name: '剑仙 · 凌云', short: '凌', desc: '白衣御剑，剑心通明', color: '#3f8fd6' },
  male: { name: '剑客 · 萧然', short: '萧', desc: '斗笠麻衣 · 专属「醉仙壶」', color: '#b07a3a' },
  taoist: { name: '天师 · 玄机', short: '玄', desc: '八卦为舟 · 专属「镇妖符」', color: '#3a4a9a' },
};

/** 酒葫芦模型（原点在葫芦颈，壶身朝 -y） */
export function makeGourd() {
    const g = new THREE.Group();
    part(new THREE.CylinderGeometry(0.035, 0.05, 0.09, 8), 0x8a6a40, { parent: g, pos: [0, 0.08, 0], outline: 0.01 }); // 塞子
    part(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 10), M.gourd, { parent: g, pos: [0, 0, 0], outline: 0.012 });
    part(new THREE.SphereGeometry(0.12, 14, 10), M.gourd, { parent: g, pos: [0, -0.12, 0], outline: 0.02 });
    part(new THREE.TorusGeometry(0.075, 0.022, 5, 14), M.cord, { parent: g, pos: [0, -0.22, 0], rot: [Math.PI / 2, 0, 0], outline: 0.008 });
    part(new THREE.SphereGeometry(0.19, 16, 12), M.gourd, { parent: g, pos: [0, -0.4, 0], scale: [1, 0.95, 1], outline: 0.02 });
    part(new THREE.SphereGeometry(0.05, 8, 6), toon(0xffe3a8), { parent: g, pos: [-0.08, -0.32, -0.13], outline: false }); // 高光
    // 葫芦上的“酒”字签
    const c = document.createElement('canvas');
    c.width = 64; c.height = 80;
    const cg = c.getContext('2d');
    cg.fillStyle = '#f6ead0'; cg.fillRect(0, 0, 64, 80);
    cg.strokeStyle = '#8a5a2a'; cg.lineWidth = 4; cg.strokeRect(2, 2, 60, 76);
    cg.fillStyle = '#7a2010'; cg.font = 'bold 50px "STKaiti","KaiTi","楷体",serif';
    cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.fillText('酒', 32, 42);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.19), new THREE.MeshBasicMaterial({ map: tex }));
    label.position.set(0, -0.4, -0.19);
    label.rotation.y = Math.PI;
    g.add(label);
    // 红绳穗
    part(new THREE.ConeGeometry(0.035, 0.18, 6), M.cord, { parent: g, pos: [0.08, -0.3, 0.02], rot: [0, 0, 0.3], outline: false });
  return g;
}

/** 符箓纸（黄纸朱砂），竖直平面 */
let _talTex = null;
export function talismanTexture() {
  if (_talTex) return _talTex;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f6d860'; g.fillRect(0, 0, 64, 128);
  g.strokeStyle = '#c0302a'; g.lineWidth = 3; g.strokeRect(4, 4, 56, 120);
  g.fillStyle = '#c0302a'; g.font = 'bold 30px "STKaiti","KaiTi","楷体",serif'; g.textAlign = 'center';
  g.fillText('敕', 32, 40); g.fillText('令', 32, 74);
  g.strokeStyle = '#c0302a'; g.lineWidth = 3; g.beginPath();
  g.moveTo(32, 84); g.bezierCurveTo(10, 96, 54, 104, 26, 120); g.stroke();
  _talTex = new THREE.CanvasTexture(c);
  _talTex.colorSpace = THREE.SRGBColorSpace;
  return _talTex;
}
export function talismanMesh(s = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4 * s, 0.8 * s), new THREE.MeshBasicMaterial({ map: talismanTexture(), side: THREE.DoubleSide }));
  return m;
}

export class Hero {
  constructor(style = 'female') {
    this.style = style;
    this.trailColor = style === 'male' ? 0xbff0c8 : style === 'taoist' ? 0xffe08a : 0x8fe4ff;
    this.root = new THREE.Group();
    this.bob = new THREE.Group();
    this.root.add(this.bob);
    this.figure = new THREE.Group();
    this.bob.add(this.figure);
    this.ribbons = [];
    this.castT = 0;
    this.castKind = null;
    this.idleYaw = 0.6; // 待机时侧身，让镜头看到侧脸
    this.yaw = this.idleYaw;
    this.targetYaw = 0;
    this.hitT = 0;
    this.time = 0;

    this.drinkT = 0; // 男剑客待机喝酒计时
    if (style === 'male') {
      this.buildSword({ blade: 0xd5dde0, spine: 0xa9c4cc, guard: 0x9a7438, gem: 0x3a3030, hilt: 0x2a2420, pommel: 0x9a7438, tassel: M.cord, glowK: 0.25 }, 0x8fe8c0);
      this.buildBodyMale();
      this.buildHeadMale();
    } else if (style === 'taoist') {
      // 复用剑仙身形，临时换上天师配色
      const saved = { ...C };
      Object.assign(C, TAO);
      this.buildDisk();
      this.buildBody();
      this.buildHead();
      Object.assign(C, saved);
      this.buildTaoistExtras();
    } else {
      this.buildSword();
      this.buildBody();
      this.buildHead();
    }
    this.buildHalo();

    this.shadow = shadowBlob(2.6, 0.4);
    this.shadow.scale.set(0.8, 1.4, 1);
    this.root.add(this.shadow);

    // 记录原色，换装时可还原
    this.root.traverse((o) => { const m = o.material; if (m && m.color && !m.isShaderMaterial) m.userData.orig = m.color.getHex(); });
    this.defLook = { ring: this.haloRing.material.color.getHex(), glow: this.swordGlow.material.color.getHex() };
    this.collectMats();
    this.handWorld = new THREE.Vector3();
  }

  collectMats() {
    this.mats = collectToonMats(this.root);
    this.mats.forEach((m) => { if (!m.userData.baseEmissive) { m.userData.baseEmissive = m.emissive.clone(); m.userData.baseEI = m.emissiveIntensity; } });
  }

  /**
   * 装备外观：兵器（坐骑剑、背后剑阵与光晕颜色）、头冠、法袍配色
   * @param {{weapon?:object, crown?:object, robe?:object}} looks 为空则还原
   */
  applyLook(looks = {}) {
    // ---- 法袍：按原色分主色 / 镶边重新着色，保留明暗关系 ----
    const roles = ROBE_ROLES[this.style];
    const ref = new THREE.Color(roles.main[0]);
    const lum = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
    const tmp = new THREE.Color();
    this.root.traverse((o) => {
      const m = o.material;
      if (!m || m.userData.orig === undefined || m.userData.equip) return;
      m.color.setHex(m.userData.orig);
      const R = looks.robe;
      if (!R) return;
      const orig = m.userData.orig;
      if (roles.main.includes(orig)) {
        const k = lum(tmp.setHex(orig)) / Math.max(0.05, lum(ref));
        m.color.setHex(R.main).multiplyScalar(Math.min(1.25, k));
        m.color.r = Math.min(1, m.color.r); m.color.g = Math.min(1, m.color.g); m.color.b = Math.min(1, m.color.b);
      } else if (roles.trim.includes(orig)) m.color.setHex(orig === roles.trim[0] ? R.trim : tmp.setHex(R.trim).multiplyScalar(0.75).getHex());
    });
    // ---- 兵器 ----
    const W = looks.weapon;
    const glowCol = W ? W.glow : null;
    this.haloRing.material.color.setHex(glowCol ?? this.defLook.ring);
    this.swordGlow.material.color.setHex(glowCol ?? this.defLook.glow);
    if (this.style !== 'taoist') {
      const cols = W || this.defSwordCols;
      const old = this.rideSword;
      const sw = makeSword(1.15, W ? W.glow : this.defSwordGlow, cols);
      sw.position.copy(old.position); sw.rotation.copy(old.rotation);
      old.parent.add(sw); old.parent.remove(old);
      this.rideSword = sw;
      for (const pv of this.haloSwords) {
        const o = pv.children[0];
        const n = makeSword(0.3, W ? W.glow : 0x5fd0ff, W || undefined);
        n.position.copy(o.position);
        pv.remove(o); pv.add(n);
      }
    }
    // ---- 头冠 ----
    if (this.crown) { this.crown.parent.remove(this.crown); this.crown = null; }
    if (looks.crown) {
      const c = makeCrown(looks.crown);
      if (this.style === 'male') { c.position.set(0, 0.42, 0); c.scale.setScalar(0.75); this.hat.add(c); }
      else { c.position.set(0, 1.07, 0.07); this.head.add(c); }
      c.traverse((o) => { if (o.material && !o.material.isShaderMaterial) o.material.userData.equip = true; });
      this.crown = c;
    }
    this.collectMats();
  }

  buildSword(swordCol, glowCol = 0x6fd4ff) {
    this.defSwordCols = swordCol;
    this.defSwordGlow = swordCol ? 0x4a8a7a : 0x3aa8e0;
    const sword = makeSword(1.15, this.defSwordGlow, swordCol);
    sword.rotation.x = -Math.PI / 2; // 剑尖朝前（-z）
    sword.position.set(0, -0.06, 1.0);
    this.bob.add(sword);
    this.rideSword = sword;
    // 剑下光晕
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3.6),
      new THREE.MeshBasicMaterial({ map: radialTexture(), color: glowCol, transparent: true, opacity: 0.75,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    g.rotation.x = -Math.PI / 2;
    g.position.set(0, -0.12, -0.1);
    this.bob.add(g);
    this.swordGlow = g;
  }

  buildBody() {
    const f = this.figure;
    // 靴
    for (const x of [-0.13, 0.13]) {
      part(new THREE.CapsuleGeometry(0.09, 0.14, 4, 8), C.boot, { parent: f, pos: [x, 0.08, -0.03], rot: [Math.PI / 2, 0, 0] });
    }
    // 下摆长袍
    const skirt = new THREE.LatheGeometry([
      new THREE.Vector2(0.5, 0.14), new THREE.Vector2(0.47, 0.32), new THREE.Vector2(0.38, 0.7), new THREE.Vector2(0.3, 0.98),
    ], 24);
    part(skirt, C.robe, { parent: f });
    part(new THREE.TorusGeometry(0.49, 0.045, 6, 28), C.blue, { parent: f, pos: [0, 0.16, 0], rot: [Math.PI / 2, 0, 0], outline: 0.015 });
    // 前襟蓝色衣带
    part(new THREE.BoxGeometry(0.16, 0.8, 0.04), C.blue, { parent: f, pos: [0, 0.56, -0.43], rot: [-0.2, 0, 0], outline: 0.015 });
    // 上身
    const torso = new THREE.LatheGeometry([
      new THREE.Vector2(0.3, 0.96), new THREE.Vector2(0.33, 1.15), new THREE.Vector2(0.29, 1.38), new THREE.Vector2(0.15, 1.5),
    ], 24);
    part(torso, C.robe, { parent: f });
    // 交领
    part(new THREE.BoxGeometry(0.075, 0.42, 0.03), C.blue, { parent: f, pos: [0.08, 1.27, -0.29], rot: [-0.25, 0, -0.5], outline: 0.012 });
    part(new THREE.BoxGeometry(0.075, 0.42, 0.03), C.blue, { parent: f, pos: [-0.08, 1.27, -0.29], rot: [-0.25, 0, 0.5], outline: 0.012 });
    // 腰带 + 玉佩
    part(new THREE.CylinderGeometry(0.335, 0.33, 0.13, 22), C.deepBlue, { parent: f, pos: [0, 1.0, 0], outline: 0.015 });
    part(new THREE.TorusGeometry(0.07, 0.025, 6, 14), C.jade, { parent: f, pos: [0.14, 0.85, -0.33], outline: 0.01 });
    part(new THREE.ConeGeometry(0.035, 0.18, 6), C.red, { parent: f, pos: [0.14, 0.72, -0.33], rot: [Math.PI, 0, 0], outline: false });
    // 腰带飘带
    for (const sd of [-1, 1]) {
      const r = new Ribbon({ length: 1.0, width: 0.1, color: C.deepBlue, droop: 0.9, sway: 0.18, phase: sd * 1.7, side: sd * 0.3 });
      r.mesh.position.set(sd * 0.12, 1.0, 0.32);
      f.add(r.mesh);
      this.ribbons.push(r);
    }
    // 披风：白底蓝边，从背后垂落飘动
    const cape = new Ribbon({ length: 1.5, width: 0.72, segs: 12, color: C.cape, opacity: 0.97, droop: 0.75, sway: 0.12, phase: 0.5, side: 0, twist: 0.12 });
    cape.mesh.position.set(0, 1.4, 0.24);
    f.add(cape.mesh);
    this.ribbons.push(cape);
    const capeEdge = new Ribbon({ length: 1.52, width: 0.8, segs: 12, color: C.blue, opacity: 1, droop: 0.75, sway: 0.12, phase: 0.5, side: 0, twist: 0.12 });
    capeEdge.mesh.position.set(0, 1.4, 0.235);
    f.add(capeEdge.mesh);
    this.ribbons.push(capeEdge);
    // 手臂
    this.armR = this.makeArm(1);
    this.armL = this.makeArm(-1);
    // 披帛：从双肘向后飘
    for (const sd of [-1, 1]) {
      const r = new Ribbon({ length: 1.7, width: 0.15, color: C.shawl, opacity: 0.8, droop: 0.45, sway: 0.3, phase: sd * 2.1, side: sd * 0.6 });
      r.mesh.position.set(sd * 0.5, 1.05, 0.1);
      f.add(r.mesh);
      this.ribbons.push(r);
    }
  }

  makeArm(sd) {
    const pivot = new THREE.Group();
    pivot.position.set(sd * 0.33, 1.38, 0);
    this.figure.add(pivot);
    if (this.style === 'male') return this.fillArmMale(pivot, sd);
    part(new THREE.SphereGeometry(0.12, 12, 10), C.robe, { parent: pivot });
    // 宽袖
    part(new THREE.CylinderGeometry(0.1, 0.25, 0.62, 16), C.robe, { parent: pivot, pos: [0, -0.32, 0] });
    part(new THREE.TorusGeometry(0.245, 0.035, 6, 18), C.blue, { parent: pivot, pos: [0, -0.62, 0], rot: [Math.PI / 2, 0, 0], outline: 0.012 });
    const hand = part(new THREE.SphereGeometry(0.09, 10, 8), C.skin, { parent: pivot, pos: [0, -0.66, 0], outline: 0.015 });
    pivot.userData.hand = hand;
    pivot.rotation.z = sd * 0.28;
    return pivot;
  }

  buildHead() {
    const head = new THREE.Group();
    head.position.y = 1.5;
    head.scale.setScalar(0.92);
    this.figure.add(head);
    this.head = head;
    part(new THREE.CylinderGeometry(0.09, 0.11, 0.14, 10), C.skin, { parent: head, pos: [0, 0.04, 0], outline: false });
    const hy = 0.5; // 头部中心
    part(new THREE.SphereGeometry(0.5, 28, 22), C.skin, { parent: head, pos: [0, hy, 0], outline: 0.03 });
    // 五官（朝 -z）
    for (const sd of [-1, 1]) {
      part(new THREE.SphereGeometry(0.1, 12, 10), basic(0x23182a), { parent: head, pos: [sd * 0.17, hy - 0.05, -0.45], scale: [0.85, 1.3, 0.5], outline: false });
      part(new THREE.SphereGeometry(0.035, 8, 6), basic(0xffffff), { parent: head, pos: [sd * 0.17 + 0.03, hy, -0.49], outline: false });
      part(new THREE.BoxGeometry(0.15, 0.03, 0.03), basic(0x23182a), { parent: head, pos: [sd * 0.18, hy + 0.12, -0.46], rot: [0, 0, sd * -0.28], outline: false });
      part(new THREE.SphereGeometry(0.06, 10, 8), basic(0xffb3b3, { transparent: true, opacity: 0.7 }), { parent: head, pos: [sd * 0.29, hy - 0.13, -0.38], scale: [1, 0.6, 0.4], outline: false });
    }
    part(new THREE.BoxGeometry(0.08, 0.02, 0.02), basic(0x8a3a3a), { parent: head, pos: [0, hy - 0.2, -0.46], outline: false });
    // 头发：发顶（前低后高地包住头）
    const capGeo = new THREE.SphereGeometry(0.54, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52);
    part(capGeo, C.hair, { parent: head, pos: [0, hy + 0.02, 0.02], rot: [0.42, 0, 0], outline: 0.03 });
    // 刘海
    const bangs = [[-0.3, -0.36, 0.45], [-0.12, -0.45, 0.15], [0.1, -0.46, -0.1], [0.3, -0.37, -0.45]];
    for (const [x, z, rz] of bangs) {
      part(new THREE.ConeGeometry(0.12, 0.34, 6), C.hair, { parent: head, pos: [x, hy + 0.24, z], rot: [0.35, 0, Math.PI + rz], outline: 0.02 });
    }
    // 鬓发
    for (const sd of [-1, 1]) {
      part(new THREE.CapsuleGeometry(0.07, 0.45, 4, 8), C.hair, { parent: head, pos: [sd * 0.44, hy - 0.22, -0.16], rot: [0.15, 0, sd * 0.1], outline: 0.02 });
    }
    // 后脑：半球包住后脑勺
    part(new THREE.SphereGeometry(0.535, 24, 16, 0, Math.PI, 0, Math.PI * 0.78), C.hair, { parent: head, pos: [0, hy + 0.01, 0.02], outline: 0.03 });
    // 后脑长发
    part(new THREE.CapsuleGeometry(0.36, 0.7, 6, 14), C.hair, { parent: head, pos: [0, hy - 0.4, 0.3], rot: [0.22, 0, 0], scale: [1.15, 1, 0.55] });
    // 头发高光环
    part(new THREE.TorusGeometry(0.4, 0.035, 6, 30, Math.PI * 1.2), basic(0x7a78b8), { parent: head, pos: [0, hy + 0.3, 0.12], rot: [Math.PI / 2 + 0.42, 0, -Math.PI * 0.1], outline: false });
    // 发髻 + 金冠 + 玉簪
    part(new THREE.SphereGeometry(0.19, 14, 12), C.hair, { parent: head, pos: [0, hy + 0.56, 0.08] });
    part(new THREE.CylinderGeometry(0.13, 0.17, 0.17, 14), toon(C.gold, { emissive: 0x553300, emissiveIntensity: 0.3 }), { parent: head, pos: [0, hy + 0.55, 0.08], outline: 0.02 });
    part(new THREE.SphereGeometry(0.05, 8, 6), C.jade, { parent: head, pos: [0, hy + 0.56, -0.08], outline: 0.012 });
    part(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 6), C.jade, { parent: head, pos: [0, hy + 0.6, 0.08], rot: [0, 0, Math.PI / 2], outline: 0.012 });
    // 马尾
    this.ponytail = new THREE.Group();
    this.ponytail.position.set(0, hy + 0.5, 0.25);
    head.add(this.ponytail);
    part(new THREE.CapsuleGeometry(0.12, 0.7, 4, 10), C.hair, { parent: this.ponytail, pos: [0, -0.35, 0.18], rot: [0.5, 0, 0] });
    // 发带
    for (const sd of [-1, 1]) {
      const r = new Ribbon({ length: 1.7, width: 0.12, color: C.blue, droop: 0.55, sway: 0.35, phase: sd * 1.3, side: sd * 0.5 });
      r.mesh.position.set(sd * 0.1, hy + 0.55, 0.22);
      head.add(r.mesh);
      this.ribbons.push(r);
    }
  }

  // ================= 男剑客：斗笠、粗布麻衣、酒葫芦 =================
  buildBodyMale() {
    const f = this.figure;
    for (const sd of [-1, 1]) {
      // 布鞋 + 绑腿 + 裤腿
      part(new THREE.CapsuleGeometry(0.095, 0.14, 4, 8), M.boot, { parent: f, pos: [sd * 0.15, 0.08, -0.03], rot: [Math.PI / 2, 0, 0] });
      part(new THREE.CylinderGeometry(0.1, 0.095, 0.3, 10), M.wrap, { parent: f, pos: [sd * 0.15, 0.3, 0], outline: 0.015 });
      for (const y of [0.22, 0.32, 0.42]) {
        part(new THREE.TorusGeometry(0.1, 0.012, 4, 12), M.linenDark, { parent: f, pos: [sd * 0.15, y, 0], rot: [Math.PI / 2, 0, sd * 0.2], outline: false });
      }
      part(new THREE.CylinderGeometry(0.14, 0.12, 0.3, 10), M.pants, { parent: f, pos: [sd * 0.15, 0.56, 0] });
    }
    // 短褐下摆（及膝）
    const skirt = new THREE.LatheGeometry([
      new THREE.Vector2(0.43, 0.5), new THREE.Vector2(0.41, 0.62), new THREE.Vector2(0.36, 0.82), new THREE.Vector2(0.33, 0.98),
    ], 20);
    part(skirt, M.linen, { parent: f });
    part(new THREE.TorusGeometry(0.425, 0.03, 5, 22), M.linenDark, { parent: f, pos: [0, 0.51, 0], rot: [Math.PI / 2, 0, 0], outline: 0.012 });
    // 上身
    const torso = new THREE.LatheGeometry([
      new THREE.Vector2(0.33, 0.96), new THREE.Vector2(0.37, 1.15), new THREE.Vector2(0.33, 1.38), new THREE.Vector2(0.17, 1.5),
    ], 20);
    part(torso, M.linen, { parent: f });
    // 交领（深色粗布）
    part(new THREE.BoxGeometry(0.09, 0.44, 0.03), M.linenDark, { parent: f, pos: [0.09, 1.27, -0.32], rot: [-0.25, 0, -0.5], outline: 0.012 });
    part(new THREE.BoxGeometry(0.09, 0.44, 0.03), M.linenDark, { parent: f, pos: [-0.09, 1.27, -0.32], rot: [-0.25, 0, 0.5], outline: 0.012 });
    // 补丁
    part(new THREE.BoxGeometry(0.16, 0.14, 0.03), M.patch, { parent: f, pos: [0.2, 0.72, -0.33], rot: [-0.25, 0.5, 0.15], outline: 0.01 });
    part(new THREE.BoxGeometry(0.17, 0.15, 0.03), M.patch, { parent: f, pos: [-0.16, 1.2, 0.33], rot: [0.1, -0.45, -0.2], outline: 0.01 });
    part(new THREE.BoxGeometry(0.13, 0.12, 0.03), M.patch, { parent: f, pos: [-0.3, 0.68, 0.24], rot: [0.2, -1.0, 0.1], outline: 0.01 });
    // 草绳腰带 + 绳结 + 绳尾
    part(new THREE.TorusGeometry(0.35, 0.045, 6, 22), M.rope, { parent: f, pos: [0, 1.0, 0], rot: [Math.PI / 2, 0, 0], outline: 0.012 });
    part(new THREE.TorusGeometry(0.352, 0.02, 4, 22), M.strawDark, { parent: f, pos: [0, 1.03, 0], rot: [Math.PI / 2, 0, 0.3], outline: false });
    part(new THREE.SphereGeometry(0.07, 8, 6), M.rope, { parent: f, pos: [-0.22, 0.99, -0.27], outline: 0.012 });
    for (const sd of [-1, 1]) {
      const r = new Ribbon({ length: 0.7, width: 0.06, color: M.rope, droop: 1.1, sway: 0.15, phase: sd * 1.4, side: sd * 0.15, twist: 0.2 });
      r.mesh.position.set(-0.22 + sd * 0.03, 0.97, -0.3);
      r.mesh.rotation.y = Math.PI; // 绳尾垂在身前侧
      f.add(r.mesh);
      this.ribbons.push(r);
    }
    // 背后包袱 + 斜挎布带
    part(new THREE.SphereGeometry(0.3, 14, 10), M.bundle, { parent: f, pos: [0.04, 1.2, 0.4], scale: [1.2, 0.9, 0.62] });
    part(new THREE.SphereGeometry(0.08, 8, 6), M.bundle, { parent: f, pos: [0.3, 1.42, 0.34], outline: 0.012 });
    const strap = new THREE.Group();
    strap.position.set(0, 1.2, 0.02);
    strap.rotation.z = 0.75;
    f.add(strap);
    part(new THREE.TorusGeometry(0.39, 0.035, 5, 24), M.bundle, { parent: strap, rot: [Math.PI / 2, 0, 0], scale: [1, 1.05, 1], outline: 0.01 });
    // 手臂
    this.armR = this.makeArm(1);
    this.armL = this.makeArm(-1);
    this.buildGourd(this.armL);
  }

  fillArmMale(pivot, sd) {
    part(new THREE.SphereGeometry(0.13, 12, 10), M.linen, { parent: pivot });
    // 挽起的短袖
    part(new THREE.CylinderGeometry(0.12, 0.17, 0.36, 12), M.linen, { parent: pivot, pos: [0, -0.2, 0] });
    part(new THREE.TorusGeometry(0.16, 0.04, 5, 14), M.linenDark, { parent: pivot, pos: [0, -0.37, 0], rot: [Math.PI / 2, 0, 0], outline: 0.012 });
    // 小臂 + 护腕缠布
    part(new THREE.CylinderGeometry(0.075, 0.07, 0.26, 10), M.skin, { parent: pivot, pos: [0, -0.48, 0], outline: 0.015 });
    part(new THREE.CylinderGeometry(0.085, 0.08, 0.13, 10), M.wrap, { parent: pivot, pos: [0, -0.56, 0], outline: 0.012 });
    const hand = part(new THREE.SphereGeometry(0.095, 10, 8), M.skin, { parent: pivot, pos: [0, -0.66, 0], outline: 0.015 });
    pivot.userData.hand = hand;
    pivot.rotation.z = sd * 0.28;
    return pivot;
  }

  /** 左手提着的酒葫芦（握在葫芦颈） */
  buildGourd(arm) {
    const g = makeGourd();
    g.position.set(0, -0.68, -0.02);
    g.scale.setScalar(1.2);
    arm.add(g);
    this.gourd = g;
  }

  /** 酒壶是否在手（掷出后飞回前为 false） */
  setGourdInHand(v) { if (this.gourd) this.gourd.visible = v; }

  getGourdPos(out = new THREE.Vector3()) {
    return (this.gourd || this.armL.userData.hand).getWorldPosition(out);
  }

  buildHeadMale() {
    const head = new THREE.Group();
    head.position.y = 1.5;
    head.scale.setScalar(0.92);
    this.figure.add(head);
    this.head = head;
    part(new THREE.CylinderGeometry(0.1, 0.12, 0.14, 10), M.skin, { parent: head, pos: [0, 0.04, 0], outline: false });
    const hy = 0.5;
    part(new THREE.SphereGeometry(0.5, 28, 22), M.skin, { parent: head, pos: [0, hy, 0], outline: 0.03 });
    // 醉眼：弯弯的闭眼弧线
    for (const sd of [-1, 1]) {
      part(new THREE.TorusGeometry(0.075, 0.02, 6, 14, Math.PI), basic(0x2a1a14), { parent: head, pos: [sd * 0.18, hy - 0.06, -0.47], rot: [0.1, 0, 0], outline: false });
      // 浓眉
      part(new THREE.BoxGeometry(0.17, 0.045, 0.04), basic(0x2a1a14), { parent: head, pos: [sd * 0.19, hy + 0.1, -0.455], rot: [0, 0, sd * 0.18], outline: false });
      // 微醺红晕
      part(new THREE.SphereGeometry(0.075, 10, 8), basic(0xff8a7a, { transparent: true, opacity: 0.75 }), { parent: head, pos: [sd * 0.3, hy - 0.15, -0.37], scale: [1, 0.6, 0.4], outline: false });
    }
    // 咧嘴笑 + 小胡子
    part(new THREE.TorusGeometry(0.07, 0.016, 6, 12, Math.PI), basic(0x6a2a1a), { parent: head, pos: [0, hy - 0.17, -0.47], rot: [0, 0, Math.PI], outline: false });
    part(new THREE.ConeGeometry(0.045, 0.12, 6), M.hair, { parent: head, pos: [0, hy - 0.33, -0.38], rot: [Math.PI - 0.4, 0, 0], outline: 0.01 });
    // 头发：发顶 + 后脑
    part(new THREE.SphereGeometry(0.535, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), M.hair, { parent: head, pos: [0, hy + 0.02, 0.02], rot: [0.45, 0, 0], outline: 0.03 });
    part(new THREE.SphereGeometry(0.53, 24, 16, 0, Math.PI, 0, Math.PI * 0.75), M.hair, { parent: head, pos: [0, hy + 0.01, 0.02], outline: 0.03 });
    // 斗笠下支棱出的乱发
    const tufts = [[-0.48, 0.02, -0.1, 0.9], [0.48, 0.02, -0.1, -0.9], [-0.42, -0.05, 0.25, 0.7], [0.42, -0.05, 0.25, -0.7], [-0.15, 0.12, -0.46, 0.3], [0.14, 0.12, -0.46, -0.25], [0, -0.05, 0.5, 0]];
    for (const [x, y, z, rz] of tufts) {
      part(new THREE.ConeGeometry(0.09, 0.3, 5), M.hair, { parent: head, pos: [x, hy + y, z], rot: [z > 0.3 ? 0.9 : z < -0.3 ? -0.6 : 0, 0, Math.PI + rz], outline: 0.018 });
    }
    // 后脑短马尾（红绳束发）
    this.ponytail = new THREE.Group();
    this.ponytail.position.set(0, hy - 0.05, 0.45);
    head.add(this.ponytail);
    part(new THREE.TorusGeometry(0.07, 0.03, 5, 12), M.cord, { parent: this.ponytail, rot: [0.3, 0, 0], outline: 0.01 });
    part(new THREE.ConeGeometry(0.12, 0.45, 7), M.hair, { parent: this.ponytail, pos: [0, -0.22, 0.08], rot: [Math.PI - 0.35, 0, 0], outline: 0.018 });
    // ---------- 斗笠 ----------
    const hat = new THREE.Group();
    hat.position.set(0, hy + 0.3, 0.02);
    hat.rotation.set(-0.28, 0, 0.1); // 前压帽檐、后檐上翘，镜头在身后也能看到身形
    head.add(hat);
    this.hat = hat;
    const R = 0.88, H = 0.4;
    part(new THREE.ConeGeometry(R, H, 28, 1), M.straw, { parent: hat, pos: [0, H / 2, 0], outline: 0.03 });
    // 编织纹：同心圈 + 放射纹
    for (const r of [0.26, 0.48, 0.68]) {
      part(new THREE.TorusGeometry(r, 0.014, 4, 28), M.strawDark, { parent: hat, pos: [0, H * (1 - r / R) + 0.01, 0], rot: [Math.PI / 2, 0, 0], outline: false });
    }
    const slope = Math.atan2(H, R);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const len = Math.hypot(R, H) * 0.92;
      const rib = new THREE.Group();
      rib.rotation.y = a;
      hat.add(rib);
      part(new THREE.BoxGeometry(0.018, 0.012, len), M.strawDark, { parent: rib, pos: [0, H / 2 + 0.012, len / 2 * Math.cos(slope) * 0.98], rot: [slope, 0, 0], outline: false });
    }
    part(new THREE.TorusGeometry(R - 0.01, 0.035, 5, 32), M.strawDark, { parent: hat, pos: [0, 0.005, 0], rot: [Math.PI / 2, 0, 0], outline: 0.012 });
    part(new THREE.CylinderGeometry(0.06, 0.09, 0.08, 10), M.strawDark, { parent: hat, pos: [0, H + 0.02, 0], outline: 0.012 });
    // 笠内暗面
    part(new THREE.CircleGeometry(R - 0.02, 28), toon(0x6a4a26, { side: THREE.DoubleSide }), { parent: hat, pos: [0, 0.0, 0], rot: [Math.PI / 2, 0, 0], outline: false });
    // 斗笠系绳：从两侧垂下随风飘
    for (const sd of [-1, 1]) {
      const r = new Ribbon({ length: 1.25, width: 0.07, color: M.cord, droop: 0.7, sway: 0.3, phase: sd * 1.6, side: sd * 0.4, twist: 0.5 });
      r.mesh.position.set(sd * 0.42, -0.05, 0.15);
      hat.add(r.mesh);
      this.ribbons.push(r);
    }
  }

  /** 天师坐骑：旋转的八卦盘 */
  buildDisk() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#2a1a3a'; g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#f2c14e'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.stroke();
    // 八卦爻
    const tri = ['111', '110', '101', '100', '011', '010', '001', '000'];
    tri.forEach((t, i) => {
      g.save(); g.translate(128, 128); g.rotate((i / 8) * Math.PI * 2);
      for (let k = 0; k < 3; k++) {
        const y = -100 + k * 11;
        g.fillStyle = '#f6d87a';
        if (t[k] === '1') g.fillRect(-22, y, 44, 7);
        else { g.fillRect(-22, y, 18, 7); g.fillRect(4, y, 18, 7); }
      }
      g.restore();
    });
    // 太极
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 48, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1a1424'; g.beginPath(); g.arc(128, 128, 48, -Math.PI / 2, Math.PI / 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 152, 24, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1a1424'; g.beginPath(); g.arc(128, 104, 24, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 104, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1a1424'; g.beginPath(); g.arc(128, 152, 7, 0, Math.PI * 2); g.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const disk = new THREE.Group();
    disk.position.set(0, -0.08, 0);
    this.bob.add(disk);
    part(new THREE.CylinderGeometry(1.0, 0.92, 0.14, 32), toon(0x3a2a4a), { parent: disk, outline: 0.03 });
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.98, 32), new THREE.MeshBasicMaterial({ map: tex }));
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.075;
    disk.add(top);
    part(new THREE.TorusGeometry(1.0, 0.05, 6, 40), toon(0xf2c14e, { emissive: 0x8a5a00, emissiveIntensity: 0.4 }), { parent: disk, rot: [Math.PI / 2, 0, 0], outline: 0.015 });
    this.rideSword = disk;
    this.disk = disk;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: radialTexture(), color: 0xffd060, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.rotation.x = -Math.PI / 2;
    gl.position.y = -0.2;
    this.bob.add(gl);
    this.swordGlow = gl;
  }

  /** 天师：莲花冠、拂尘 */
  buildTaoistExtras() {
    const head = this.head;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      part(new THREE.SphereGeometry(0.1, 8, 6), toon(0xf2c14e, { emissive: 0x6a4a00, emissiveIntensity: 0.3 }), { parent: head, pos: [Math.cos(a) * 0.16, 1.2, 0.08 + Math.sin(a) * 0.16], scale: [0.6, 1.4, 0.6], rot: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], outline: 0.012 });
    }
    // 拂尘：握在左手
    const g = new THREE.Group();
    g.position.set(0, -0.68, 0);
    g.rotation.x = -0.95; // 抵消手臂前抬，让拂尘自然下垂
    this.armL.add(g);
    part(new THREE.CylinderGeometry(0.03, 0.035, 0.5, 6), 0x6a3a1a, { parent: g, pos: [0, 0.15, 0], outline: 0.012 });
    part(new THREE.SphereGeometry(0.05, 8, 6), 0xf2c14e, { parent: g, pos: [0, -0.1, 0], outline: 0.01 });
    // 拂尘丝：一束细长白丝
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      part(new THREE.CylinderGeometry(0.035, 0.012, 0.75, 4), toon(0xffffff), { parent: g, pos: [Math.cos(a) * 0.04, -0.5, Math.sin(a) * 0.04], rot: [Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12], outline: false });
    }
    this.whisk = g;
  }

  buildHalo() {
    // 背后剑阵：三柄灵剑 + 光环，代表飞剑术（天师为三道符箓）
    const halo = new THREE.Group();
    halo.position.set(0, 3.25, 0.35);
    this.bob.add(halo);
    this.halo = halo;
    const tao = this.style === 'taoist';
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.022, 6, 40), glow(tao ? 0xffd060 : 0x7fe0ff, 0.6));
    halo.add(ring);
    this.haloRing = ring;
    this.haloSwords = [];
    for (let i = 0; i < 3; i++) {
      const pv = new THREE.Group();
      const sw = tao ? talismanMesh(0.55) : makeSword(0.3, 0x5fd0ff);
      sw.position.y = tao ? 0.45 : 0.3;
      pv.add(sw);
      halo.add(pv);
      this.haloSwords.push(pv);
    }
  }

  /** 世界坐标：施法手 */
  getHandPos(out = new THREE.Vector3()) {
    return this.armR.userData.hand.getWorldPosition(out);
  }

  getHaloSwordPos(i, out = new THREE.Vector3()) {
    return this.haloSwords[i].children[0].getWorldPosition(out);
  }

  getChestPos(out = new THREE.Vector3()) {
    return this.figure.localToWorld(out.set(0, 1.3, 0));
  }

  cast(kind, target) {
    this.castKind = kind;
    this.castT = 0.45;
    const p = this.root.position;
    this.targetYaw = Math.atan2(-(target.x - p.x), -(target.z - p.z));
    this.targetYaw = THREE.MathUtils.clamp(this.targetYaw, -1.2, 1.2);
  }

  /** 受击：闪红 + 后仰 + 被击退再弹回；k 为力度（0.5~2） */
  hit(k = 1) {
    this.hitT = 0.3;
    this.recoilT = 0.45;
    this.recoilK = Math.min(2, k);
  }

  /** 男剑客：闲时举葫芦喝一口 */
  updateDrink(dt, castK) {
    this.drinkT += dt;
    const D = 1.6; // 一口酒的时长
    const period = 6.5;
    let w = 0;
    if (!this.gourd.visible) this.drinkT = Math.min(this.drinkT, period - 1);
    if (castK <= 0 && this.drinkT > period) {
      const u = (this.drinkT - period) / D;
      if (u >= 1) this.drinkT = 0;
      else w = Math.min(1, u * 4, (1 - u) * 4);
    }
    if (castK > 0 && this.drinkT > period) this.drinkT = 0; // 施法打断喝酒
    if (w > 0) {
      const a = this.armL.rotation;
      a.x = a.x + (2.55 - a.x) * w;
      a.z = a.z + (0.55 - a.z) * w;
    }
    this.head.rotation.x = 0.35 * w;
    this.gourd.rotation.z = Math.sin(this.time * 2.3) * 0.15 * (1 - w);
  }

  update(dt) {
    this.time += dt;
    const t = this.time;
    this.bob.position.y = 1.0 + Math.sin(t * 2) * 0.12;
    this.bob.rotation.z = Math.sin(t * 1.3) * 0.05;
    this.bob.rotation.x = 0.12 + Math.sin(t * 2 + 0.5) * 0.03; // 微微后仰，便于镜头看到身形
    this.shadow.scale.set(0.8 - Math.sin(t * 2) * 0.05, 1.4, 1);
    this.swordGlow.material.opacity = 0.6 + Math.sin(t * 6) * 0.15;
    if (this.disk) this.disk.rotation.y += dt * 0.8;
    if (this.whisk) this.whisk.rotation.z = Math.sin(t * 2.4) * 0.25;

    // 施法动作
    if (this.castT > 0) this.castT -= dt;
    const k = this.castT > 0 ? Math.min(1, (0.45 - this.castT) * 12, this.castT * 6) : 0;
    if (this.castT <= 0) this.targetYaw = this.idleYaw;
    this.yaw += (this.targetYaw - this.yaw) * Math.min(1, dt * 10);
    this.figure.rotation.y = this.yaw;

    const idleR = 0.28 + Math.sin(t * 2) * 0.04;
    if (this.castKind === 'sword' && k > 0) {
      this.armR.rotation.set(1.55 * k, 0, idleR * (1 - k) + 0.15 * k);
      this.armL.rotation.set(1.3 * k, 0, -idleR * (1 - k) - 0.2 * k);
    } else if (this.castKind === 'gourd' && k > 0) {
      // 左手抡壶甩出
      const swing = Math.min(1, (0.45 - this.castT) * 5);
      this.armL.rotation.set(2.6 * k - swing * 0.8, 0, -idleR - 0.5 * k);
      this.armR.rotation.set(0.6 * k, 0, idleR);
    } else if (this.castKind === 'lightning' && k > 0) {
      this.armR.rotation.set(2.7 * k, 0, idleR + 0.2 * k);
      this.armL.rotation.set(0.9, 0, -idleR);
    }
    if (!(k > 0 && ['sword', 'lightning', 'gourd'].includes(this.castKind))) {
      this.armR.rotation.set(1.9 * k, 0, idleR);
      if (this.style === 'male') this.armL.rotation.set(0.15 + Math.sin(t * 2) * 0.05, 0, -idleR - 0.3);
      // 左手剑诀置于胸前
      else this.armL.rotation.set(0.9 + Math.sin(t * 2) * 0.05, 0, -idleR);
    }
    if (this.style === 'male') this.updateDrink(dt, k);

    this.ponytail.rotation.x = 0.3 + Math.sin(t * 3) * 0.12;
    this.ponytail.rotation.z = Math.sin(t * 2.2) * 0.15;
    for (const r of this.ribbons) r.update(t);

    // 剑阵
    this.halo.rotation.z = Math.sin(t * 0.8) * 0.1;
    this.haloSwords.forEach((pv, i) => {
      pv.rotation.z = (i - 1) * 0.65 + Math.sin(t * 1.5 + i) * 0.05;
      pv.position.y = Math.sin(t * 2.4 + i * 1.3) * 0.06;
    });
    this.haloRing.material.opacity = 0.45 + Math.sin(t * 3) * 0.15;

    // 受击后仰与击退
    if (this.recoilT > 0) {
      this.recoilT -= dt;
      const u = 1 - Math.max(0, this.recoilT) / 0.45;
      const e = Math.sin(u * Math.PI) * (1 - u * 0.5) * this.recoilK; // 先猛退后回弹
      this.bob.rotation.x += 0.35 * e;
      this.bob.position.z = 0.55 * e;
      this.figure.position.x = Math.sin(u * 70) * 0.06 * (1 - u) * this.recoilK;
    } else {
      this.bob.position.z = 0;
      this.figure.position.x = 0;
    }
    // 受击闪红
    if (this.hitT > 0) this.hitT -= dt;
    const h = Math.max(0, this.hitT) / 0.3;
    for (const m of this.mats) {
      if (h > 0) { m.emissive.setRGB(1, 0.15, 0.1); m.emissiveIntensity = h * 0.8; }
      else { m.emissive.copy(m.userData.baseEmissive); m.emissiveIntensity = m.userData.baseEI; }
    }
  }
}
