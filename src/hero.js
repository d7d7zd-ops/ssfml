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
};

/** 一把剑（剑尖朝 +y） */
export function makeSword(scale = 1, bladeGlow = 0x3aa8e0) {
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
  part(bladeGeo, toon(0xe8f6ff, { emissive: bladeGlow, emissiveIntensity: 0.45 }), { parent: g, outline: 0.02 });
  // 剑脊
  part(new THREE.BoxGeometry(0.03, 1.9, 0.08), basic(0x8fdcff), { parent: g, pos: [0, 1.0, 0], outline: false });
  // 护手
  part(new THREE.BoxGeometry(0.46, 0.09, 0.12), C.gold, { parent: g, pos: [0, -0.02, 0], outline: 0.02 });
  part(new THREE.SphereGeometry(0.07, 10, 8), C.jade, { parent: g, pos: [0, -0.02, 0.05], outline: 0.015 });
  // 剑柄
  part(new THREE.CylinderGeometry(0.045, 0.05, 0.45, 8), 0x5a2a2a, { parent: g, pos: [0, -0.28, 0], outline: 0.02 });
  part(new THREE.SphereGeometry(0.075, 10, 8), C.gold, { parent: g, pos: [0, -0.53, 0], outline: 0.02 });
  // 剑穗
  part(new THREE.ConeGeometry(0.07, 0.3, 8), C.red, { parent: g, pos: [0, -0.72, 0], rot: [Math.PI, 0, 0], outline: 0.015 });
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

export class Hero {
  constructor() {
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

    this.buildSword();
    this.buildBody();
    this.buildHead();
    this.buildHalo();

    this.shadow = shadowBlob(2.6, 0.4);
    this.shadow.scale.set(0.8, 1.4, 1);
    this.root.add(this.shadow);

    this.mats = collectToonMats(this.root);
    this.mats.forEach((m) => { m.userData.baseEmissive = m.emissive.clone(); m.userData.baseEI = m.emissiveIntensity; });
    this.handWorld = new THREE.Vector3();
  }

  buildSword() {
    const sword = makeSword(1.15);
    sword.rotation.x = -Math.PI / 2; // 剑尖朝前（-z）
    sword.position.set(0, -0.06, 1.0);
    this.bob.add(sword);
    this.rideSword = sword;
    // 剑下光晕
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3.6),
      new THREE.MeshBasicMaterial({ map: radialTexture(), color: 0x6fd4ff, transparent: true, opacity: 0.75,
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
    const cape = new Ribbon({ length: 1.5, width: 0.72, segs: 12, color: 0xe8f4ff, opacity: 0.97, droop: 0.75, sway: 0.12, phase: 0.5, side: 0, twist: 0.12 });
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
      const r = new Ribbon({ length: 1.7, width: 0.15, color: 0x7cc8f0, opacity: 0.8, droop: 0.45, sway: 0.3, phase: sd * 2.1, side: sd * 0.6 });
      r.mesh.position.set(sd * 0.5, 1.05, 0.1);
      f.add(r.mesh);
      this.ribbons.push(r);
    }
  }

  makeArm(sd) {
    const pivot = new THREE.Group();
    pivot.position.set(sd * 0.33, 1.38, 0);
    this.figure.add(pivot);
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

  buildHalo() {
    // 背后剑阵：三柄灵剑 + 光环，代表飞剑术
    const halo = new THREE.Group();
    halo.position.set(0, 3.25, 0.35);
    this.bob.add(halo);
    this.halo = halo;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.022, 6, 40), glow(0x7fe0ff, 0.6));
    halo.add(ring);
    this.haloRing = ring;
    this.haloSwords = [];
    for (let i = 0; i < 3; i++) {
      const pv = new THREE.Group();
      const sw = makeSword(0.3, 0x5fd0ff);
      sw.position.y = 0.3;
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

  hit() { this.hitT = 0.25; }

  update(dt) {
    this.time += dt;
    const t = this.time;
    this.bob.position.y = 1.0 + Math.sin(t * 2) * 0.12;
    this.bob.rotation.z = Math.sin(t * 1.3) * 0.05;
    this.bob.rotation.x = 0.12 + Math.sin(t * 2 + 0.5) * 0.03; // 微微后仰，便于镜头看到身形
    this.shadow.scale.set(0.8 - Math.sin(t * 2) * 0.05, 1.4, 1);
    this.swordGlow.material.opacity = 0.6 + Math.sin(t * 6) * 0.15;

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
    } else if (this.castKind === 'lightning' && k > 0) {
      this.armR.rotation.set(2.7 * k, 0, idleR + 0.2 * k);
      this.armL.rotation.set(0.9, 0, -idleR);
    } else {
      this.armR.rotation.set(1.9 * k, 0, idleR);
      // 左手剑诀置于胸前
      this.armL.rotation.set(0.9 + Math.sin(t * 2) * 0.05, 0, -idleR);
    }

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

    // 受击闪红
    if (this.hitT > 0) this.hitT -= dt;
    const h = Math.max(0, this.hitT) / 0.25;
    for (const m of this.mats) {
      if (h > 0) { m.emissive.setRGB(1, 0.15, 0.1); m.emissiveIntensity = h * 0.8; }
      else { m.emissive.copy(m.userData.baseEmissive); m.emissiveIntensity = m.userData.baseEI; }
    }
  }
}
