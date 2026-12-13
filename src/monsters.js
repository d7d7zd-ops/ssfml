// 魔怪与首领
import * as THREE from 'three';
import { toon, basic, part, bake, shadowBlob, radialTexture } from './toon.js';

export const HERO_Z = 6.6;
export const DEF_LINE = 5.0; // 防线：魔怪越过即对剑客造成伤害
export const SPAWN_Z = -27;
export const LANE = 4.4;

const rnd = (a, b) => a + Math.random() * (b - a);

// ---------------- 造型 ----------------
function eyes(g, { y, z, x = 0.18, r = 0.13, pupil = 0x221a2a, white = 0xffffff, brow = true, angry = 0.35 }) {
  for (const sd of [-1, 1]) {
    part(new THREE.SphereGeometry(r, 12, 10), basic(white), { parent: g, pos: [sd * x, y, z], scale: [1, 1.15, 0.6], outline: 0.02 });
    part(new THREE.SphereGeometry(r * 0.5, 10, 8), basic(pupil), { parent: g, pos: [sd * x * 0.9, y - r * 0.1, z + r * 0.45], outline: false });
    if (brow) part(new THREE.BoxGeometry(r * 1.9, r * 0.35, 0.06), basic(0x2a1a22), { parent: g, pos: [sd * x, y + r * 1.25, z + 0.02], rot: [0, 0, sd * angry], outline: false });
  }
}

function buildImp() {
  const g = new THREE.Group();
  const hue = [0x9b6ad9, 0x6cbf5a, 0x5aa0d9][Math.floor(Math.random() * 3)];
  const belly = new THREE.Color(hue).lerp(new THREE.Color(0xffffff), 0.55).getHex();
  part(new THREE.SphereGeometry(0.55, 18, 14), hue, { parent: g, pos: [0, 0.6, 0], scale: [1, 0.92, 1] });
  part(new THREE.SphereGeometry(0.36, 14, 10), belly, { parent: g, pos: [0, 0.48, 0.3], scale: [1, 0.9, 0.5], outline: false });
  for (const sd of [-1, 1]) {
    part(new THREE.ConeGeometry(0.11, 0.38, 8), 0xfff0cf, { parent: g, pos: [sd * 0.26, 1.12, 0], rot: [0, 0, -sd * 0.35], outline: 0.02 });
    part(new THREE.SphereGeometry(0.13, 10, 8), hue, { parent: g, pos: [sd * 0.25, 0.1, 0.05], scale: [1, 0.6, 1.3] });
    part(new THREE.SphereGeometry(0.11, 10, 8), hue, { parent: g, pos: [sd * 0.55, 0.55, 0.1] });
  }
  eyes(g, { y: 0.72, z: 0.44, x: 0.18, r: 0.13 });
  part(new THREE.BoxGeometry(0.22, 0.05, 0.05), basic(0x4a1a2a), { parent: g, pos: [0, 0.46, 0.53], outline: false });
  part(new THREE.ConeGeometry(0.04, 0.1, 4), basic(0xffffff), { parent: g, pos: [0.06, 0.42, 0.54], rot: [Math.PI, 0, 0], outline: false });
  return g;
}

function buildBrute() {
  const g = new THREE.Group();
  const skin = 0xe0643f, belly = 0xf6c79a;
  part(new THREE.SphereGeometry(0.85, 20, 16), skin, { parent: g, pos: [0, 0.95, 0], scale: [1.1, 1, 0.95] });
  part(new THREE.SphereGeometry(0.58, 14, 12), belly, { parent: g, pos: [0, 0.78, 0.45], scale: [1, 0.95, 0.5], outline: false });
  for (const sd of [-1, 1]) {
    part(new THREE.ConeGeometry(0.16, 0.65, 8), 0xfff0cf, { parent: g, pos: [sd * 0.45, 1.78, -0.05], rot: [0, 0, -sd * 0.55], outline: 0.025 });
    part(new THREE.ConeGeometry(0.06, 0.2, 6), basic(0xffffff), { parent: g, pos: [sd * 0.18, 0.88, 0.85], outline: 0.012 });
    part(new THREE.SphereGeometry(0.2, 10, 8), skin, { parent: g, pos: [sd * 0.38, 0.15, 0.05], scale: [1, 0.6, 1.3] });
    part(new THREE.SphereGeometry(0.26, 12, 10), skin, { parent: g, pos: [sd * 0.98, 0.85, 0.15] });
  }
  eyes(g, { y: 1.22, z: 0.72, x: 0.24, r: 0.15, white: 0xfff27a, angry: 0.5 });
  part(new THREE.BoxGeometry(0.42, 0.08, 0.06), basic(0x5a1a1a), { parent: g, pos: [0, 0.93, 0.83], outline: false });
  // 狼牙棒
  const club = new THREE.Group();
  club.position.set(1.05, 0.95, 0.3);
  club.rotation.set(0.4, 0, -0.5);
  g.add(club);
  part(new THREE.CylinderGeometry(0.1, 0.24, 1.5, 10), 0x8a5a32, { parent: club, pos: [0, 0.7, 0] });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    part(new THREE.ConeGeometry(0.06, 0.2, 5), 0xdedede, { parent: club, pos: [Math.cos(a) * 0.22, 1.2, Math.sin(a) * 0.22], rot: [Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5], outline: 0.012 });
  }
  return g;
}

function buildWisp() {
  const g = new THREE.Group();
  const col = 0x7fe3d0;
  part(new THREE.SphereGeometry(0.55, 18, 14), toon(col, { emissive: 0x2a8a7a, emissiveIntensity: 0.4 }), { parent: g, pos: [0, 0.55, 0] });
  part(new THREE.ConeGeometry(0.45, 1.0, 12), toon(col, { emissive: 0x2a8a7a, emissiveIntensity: 0.4 }), { parent: g, pos: [0, -0.15, -0.15], rot: [Math.PI + 0.5, 0, 0] });
  for (const sd of [-1, 1]) {
    part(new THREE.SphereGeometry(0.11, 10, 8), basic(0x1a3a3a), { parent: g, pos: [sd * 0.18, 0.62, 0.48], scale: [1, 1.5, 0.5], outline: false });
    part(new THREE.SphereGeometry(0.15, 10, 8), toon(col), { parent: g, pos: [sd * 0.55, 0.35, 0.15], scale: [0.6, 1, 0.6] });
  }
  part(new THREE.TorusGeometry(0.08, 0.025, 6, 12), basic(0x1a3a3a), { parent: g, pos: [0, 0.38, 0.52], outline: false });
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0x66ffd8, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  fl.position.set(0, 1.25, 0);
  fl.scale.set(0.6, 0.9, 1);
  g.add(fl);
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0x55ffd0, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  aura.position.set(0, 0.5, 0);
  aura.scale.setScalar(2.4);
  g.add(aura);
  return g;
}

function buildBoss() {
  const g = new THREE.Group();
  const skin = 0x5d3f93, plate = 0xe0a83a, dark = 0x2a1d40;
  part(new THREE.SphereGeometry(1.0, 24, 18), skin, { parent: g, pos: [0, 1.15, 0], scale: [1.15, 1.05, 0.95] });
  part(new THREE.SphereGeometry(0.66, 16, 12), 0x9a7ad0, { parent: g, pos: [0, 0.95, 0.5], scale: [1, 0.9, 0.45], outline: false });
  part(new THREE.CylinderGeometry(1.05, 1.1, 0.28, 20), plate, { parent: g, pos: [0, 0.55, 0], outline: 0.02 });
  part(new THREE.SphereGeometry(0.16, 10, 8), toon(0xff4040, { emissive: 0xff2020, emissiveIntensity: 0.8 }), { parent: g, pos: [0, 0.55, 1.05], outline: 0.015 });
  for (const sd of [-1, 1]) {
    // 肩甲
    part(new THREE.SphereGeometry(0.5, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), plate, { parent: g, pos: [sd * 1.05, 1.55, 0], rot: [0, 0, -sd * 0.4] });
    part(new THREE.ConeGeometry(0.12, 0.5, 6), 0xf5eedc, { parent: g, pos: [sd * 1.25, 2.0, 0], rot: [0, 0, -sd * 0.5], outline: 0.02 });
    // 巨角
    part(new THREE.ConeGeometry(0.22, 1.2, 10), 0xf1e3c4, { parent: g, pos: [sd * 0.62, 2.45, -0.1], rot: [0.15, 0, -sd * 0.7], outline: 0.03 });
    part(new THREE.ConeGeometry(0.1, 0.35, 8), toon(0xff5a3a, { emissive: 0xff3a1a, emissiveIntensity: 0.8 }), { parent: g, pos: [sd * 1.03, 2.86, -0.05], rot: [0.15, 0, -sd * 0.7], outline: false });
    // 眼
    part(new THREE.SphereGeometry(0.17, 12, 10), basic(0xffe14a), { parent: g, pos: [sd * 0.32, 1.55, 0.83], scale: [1.2, 0.8, 0.5], outline: 0.02 });
    part(new THREE.SphereGeometry(0.08, 10, 8), basic(0xff2a2a), { parent: g, pos: [sd * 0.3, 1.53, 0.92], outline: false });
    part(new THREE.BoxGeometry(0.42, 0.09, 0.08), basic(dark), { parent: g, pos: [sd * 0.32, 1.78, 0.84], rot: [0, 0, sd * 0.45], outline: false });
    // 獠牙 / 手 / 脚
    part(new THREE.ConeGeometry(0.07, 0.24, 6), basic(0xffffff), { parent: g, pos: [sd * 0.2, 1.1, 0.95], rot: [Math.PI, 0, 0], outline: 0.012 });
    part(new THREE.SphereGeometry(0.32, 12, 10), skin, { parent: g, pos: [sd * 1.35, 0.85, 0.35] });
    part(new THREE.SphereGeometry(0.3, 12, 10), dark, { parent: g, pos: [sd * 0.5, 0.15, 0.1], scale: [1, 0.6, 1.3] });
  }
  part(new THREE.BoxGeometry(0.6, 0.1, 0.08), basic(0x3a0a1a), { parent: g, pos: [0, 1.15, 0.93], outline: false });
  // 魔刃
  const glaive = new THREE.Group();
  glaive.position.set(1.5, 1.0, 0.4);
  glaive.rotation.set(0.2, 0, -0.25);
  g.add(glaive);
  part(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 8), 0x3a2a2a, { parent: glaive, pos: [0, 0.6, 0] });
  part(new THREE.TorusGeometry(0.7, 0.13, 6, 16, Math.PI), toon(0xb03050, { emissive: 0x6a0a2a, emissiveIntensity: 0.6 }), { parent: glaive, pos: [0, 2.1, 0], rot: [0, 0, Math.PI / 2] });
  // 魔焰
  for (const [x, y, s] of [[0, 2.35, 1.6], [-0.5, 2.15, 1.0], [0.5, 2.15, 1.0]]) {
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0xc060ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    f.position.set(x, y, 0);
    f.scale.set(s * 0.8, s * 1.4, 1);
    g.add(f);
  }
  g.scale.setScalar(2.0);
  return g;
}

export const DEFS = {
  // atkCd：贴身后每次攻击间隔；dmg：每次攻击伤害（威能越高越痛）
  imp: { name: '小妖', hp: 115, speed: 2.8, wn: 1, dmg: 2, atkCd: 1.6, radius: 0.65, build: buildImp, height: 1.5, scale: 1.3 },
  wisp: { name: '幽魂', hp: 150, speed: 2.1, wn: 2, dmg: 5, radius: 0.65, build: buildWisp, height: 2.2, ranged: true, scale: 1.3 },
  brute: { name: '山魈', hp: 440, speed: 1.4, wn: 3, dmg: 8, atkCd: 2.4, radius: 1.05, build: buildBrute, height: 2.4, scale: 1.35 },
  boss: { name: '镇山魔君', hp: 6000, speed: 3, wn: 10, dmg: 25, radius: 2.4, build: buildBoss, height: 6.4, scale: 1.4 },
};

// ---------- 血条 / 威能徽记 ----------
const barGeo = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0);
const barBg = new THREE.MeshBasicMaterial({ color: 0x2a1a1a, depthTest: false, transparent: true, opacity: 0.8 });
const barFg = new THREE.MeshBasicMaterial({ color: 0xf04a3a, depthTest: false });
const badgeTex = {};
function badgeTexture(n) {
  if (badgeTex[n]) return badgeTex[n];
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = n >= 3 ? '#b8336a' : '#7b4fd0';
  g.strokeStyle = '#ffe9a8';
  g.lineWidth = 7;
  g.beginPath(); g.arc(48, 48, 40, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#fff';
  g.font = 'bold 34px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('威' + n, 48, 50);
  badgeTex[n] = new THREE.CanvasTexture(c);
  badgeTex[n].colorSpace = THREE.SRGBColorSpace;
  return badgeTex[n];
}

const modelCache = {};

// 红色叹号（敌人蓄势出手的预警）
let _alertMat = null;
function alertMat() {
  if (_alertMat) return _alertMat;
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#ff2a2a';
  g.strokeStyle = '#fff2c0';
  g.lineWidth = 8;
  g.beginPath(); g.arc(48, 48, 38, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#fff';
  g.font = 'bold 60px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('!', 48, 52);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  _alertMat = new THREE.SpriteMaterial({ map: t, depthTest: false });
  return _alertMat;
}

// 妖云坐骑（御剑飞行场景下魔怪踏云而来）
let mountProto = null;
function makeMount() {
  if (!mountProto) {
    const g = new THREE.Group();
    const m = toon(0x9a86c0);
    [[0, 0, 0, 0.75], [0.62, -0.05, 0.12, 0.5], [-0.62, -0.05, 0.05, 0.52], [0.2, 0.05, -0.45, 0.45], [-0.25, 0.02, 0.45, 0.45]].forEach(([x, y, z, r]) => {
      part(new THREE.SphereGeometry(r, 12, 9), m, { parent: g, pos: [x, y, z], outline: 0.04, outlineColor: 0x4a3a6a });
    });
    g.scale.set(1, 0.45, 1);
    mountProto = bake(g, { outlineColor: 0x4a3a6a });
  }
  return mountProto.clone();
}

export class Monster {
  constructor(type, x, z, mods = {}) {
    const d = DEFS[type];
    this.type = type;
    this.def = d;
    this.maxHp = this.hp = Math.round(d.hp * (mods.hpMul || 1));
    this.speed = d.speed * rnd(0.9, 1.1);
    this.wn = d.wn;
    this.dmg = d.dmg;
    this.radius = d.radius * d.scale;
    this.height = d.height * d.scale;
    this.dead = false;
    this.t = Math.random() * 10;
    this.flashT = 0;
    this.spawnT = 0;
    this.knock = new THREE.Vector3();
    this.slowT = 0; // 酒池减速
    this.drunkT = 0; // 醉酒：受到伤害提高

    this.root = new THREE.Group();
    this.root.position.set(x, 0, z);
    this.root.scale.setScalar(d.scale);
    this.anim = new THREE.Group();
    this.root.add(this.anim);
    // 每类造型烘焙一次后共享几何体，各自克隆材质用于受击闪光
    if (!modelCache[type] || type === 'imp') {
      const baked = bake(d.build());
      if (type !== 'imp') modelCache[type] = baked;
      this.model = baked;
    } else {
      this.model = modelCache[type].clone();
    }
    const body = this.model.children[0];
    this.mat = body.material.clone();
    body.material = this.mat;
    this.model.traverse((o) => { if (o.isSprite) o.material = o.material.clone(); });
    this.anim.add(this.model);
    this.shadow = shadowBlob(d.radius * 2.6, 0.35);
    this.root.add(this.shadow);

    // 血条（受伤后显示）
    this.bar = new THREE.Group();
    this.bar.position.y = d.height + 0.3;
    const w = type === 'boss' ? 0 : Math.max(0.9, d.radius * 1.5);
    const bg = new THREE.Mesh(barGeo, barBg);
    bg.scale.set(w + 0.08, 0.2, 1);
    bg.position.x = -(w + 0.08) / 2;
    this.fg = new THREE.Mesh(barGeo, barFg);
    this.fg.scale.set(w, 0.13, 1);
    this.fg.position.set(-w / 2, 0, 0.01);
    this.barW = w;
    bg.renderOrder = 20; this.fg.renderOrder = 21;
    this.bar.add(bg, this.fg);
    this.bar.visible = false;
    this.root.add(this.bar);
    if (this.wn >= 2 && type !== 'boss') {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTexture(this.wn), depthTest: false }));
      sp.scale.setScalar(0.55);
      sp.position.set(0, d.height + 0.75, 0);
      sp.renderOrder = 22;
      this.root.add(sp);
    }

    // 近战：到达防线后原地缠斗，蓄势→出手→冷却
    this.engageZ = DEF_LINE - rnd(0, 1.4) * (d.radius > 0.9 ? 1.3 : 1);
    this.atkPhase = null;
    this.atkT = 0;
    this.lungeT = 0;
    this.dashT = 0;
    this.dashed = false;
    // 远程怪：停在中场放妖弹
    if (d.ranged) {
      this.stopZ = rnd(-6, -1.5);
      this.shotT = rnd(1.5, 2.5);
    }
  }

  center(out = new THREE.Vector3()) {
    return out.set(this.root.position.x, this.height * 0.45, this.root.position.z);
  }
}

export class EnemyShot {
  constructor(from, speed, dmg, big = false) {
    this.pos = from.clone();
    this.speed = speed;
    this.dmg = dmg;
    this.big = big;
    this.dead = false;
    this.radius = big ? 1.2 : 0.55;
    this.mesh = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(big ? 0.55 : 0.25, 12, 10), basic(big ? 0xffd0ff : 0xf3b8ff));
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: big ? 0xb040ff : 0xc050ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.scale.setScalar(big ? 3.2 : 1.4);
    this.mesh.add(core, gl);
    this.mesh.position.copy(this.pos);
  }
}

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();

export class MonsterManager {
  constructor(scene, fx, camera) {
    this.scene = scene;
    this.fx = fx;
    this.camera = camera;
    this.list = [];
    this.shots = [];
    this.boss = null;
    this.listeners = {};
    this.flying = false;
  }

  /** 切换为踏云飞行：给魔怪加/去妖云，隐藏地面阴影 */
  setFlying(f) {
    this.flying = f;
    for (const m of this.list) this.applyMount(m);
  }

  applyMount(m) {
    const need = this.flying && m.type !== 'wisp';
    if (need && !m.mount) {
      m.mount = makeMount();
      m.mount.scale.setScalar(m.def.radius * (m.type === 'boss' ? 0.95 : 1.4));
      m.mount.position.y = m.type === 'boss' ? -0.75 : 0.05;
      m.root.add(m.mount);
    } else if (!need && m.mount) {
      m.root.remove(m.mount);
      m.mount = null;
    }
    m.shadow.visible = !this.flying;
  }

  on(ev, fn) { this.listeners[ev] = fn; }
  emit(ev, ...a) { this.listeners[ev]?.(...a); }

  spawn(type, x, z, mods) {
    const m = new Monster(type, x, z, mods);
    this.scene.add(m.root);
    this.applyMount(m);
    this.list.push(m);
    if (type === 'boss') {
      this.boss = m;
      m.state = 'enter';
      m.stateT = 0;
      m.cycle = 0;
      m.chargeDmg = 0;
      m.root.position.set(0, 0, -40);
    } else {
      m.anim.scale.setScalar(0.01);
      this.fx.puff(_v.set(x, 0.3, z), 6, { color: 0x6a4a8a, size: 1.4, alpha: 0.5 });
    }
    return m;
  }

  /** 场上总威能（妖气） */
  totalWn() {
    let s = 0;
    for (const m of this.list) if (!m.dead && m.type !== 'boss') s += m.wn;
    return s;
  }

  nearest(p, maxDist, exclude) {
    let best = null, bd = maxDist * maxDist;
    for (const m of this.list) {
      if (m.dead || (exclude && exclude.has(m))) continue;
      const dx = m.root.position.x - p.x, dz = m.root.position.z - p.z;
      const d = dx * dx + dz * dz - m.radius * m.radius * 0.5;
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  }

  inRadius(p, r) {
    return this.list.filter((m) => {
      if (m.dead) return false;
      const dx = m.root.position.x - p.x, dz = m.root.position.z - p.z;
      const rr = r + m.radius * 0.6;
      return dx * dx + dz * dz < rr * rr;
    });
  }

  /** 击碎范围内的妖弹 */
  breakShots(p, r) {
    let n = 0;
    for (const s of this.shots) {
      if (s.dead) continue;
      const dx = s.pos.x - p.x, dz = s.pos.z - p.z;
      if (dx * dx + dz * dz < (r + s.radius) ** 2) {
        if (s.big) continue; // 魔君的蓄力魔焰只能靠打断
        s.dead = true;
        this.fx.spark(s.pos, 14, { color: 0xe080ff, speed: 5, size: 0.4 });
        this.fx.number(s.pos, '破', 'break');
        n++;
      }
    }
    return n;
  }

  damage(m, amount, o = {}) {
    if (m.dead) return;
    const crit = Math.random() < (o.critRate ?? 0.15);
    const amp = m.drunkT > 0 ? 1.3 : 1; // 醉酒易伤
    const dmg = Math.round(amount * amp * (crit ? 2 : 1) * rnd(0.9, 1.1));
    m.hp -= dmg;
    m.flashT = 0.12;
    m.bar.visible = true;
    if (o.knock && m.type !== 'boss') m.knock.add(o.knock);
    if (m.type === 'boss' && m.state === 'charge') m.chargeDmg += dmg;
    this.fx.number(_v.copy(m.root.position).setY(m.height * 0.8), String(dmg), (crit ? 'crit ' : '') + (o.kind || ''));
    this.emit('damage', m, dmg);
    if (m.hp <= 0) this.kill(m);
  }

  kill(m, silent = false) {
    if (m.dead) return;
    m.dead = true;
    m.dieT = 0;
    m.bar.visible = false;
    const c = m.center(_v);
    if (!silent) {
      const col = m.type === 'brute' ? 0xffa060 : m.type === 'wisp' ? 0x70ffd8 : 0xd0a0ff;
      this.fx.spark(c, m.type === 'boss' ? 120 : 22, { color: col, speed: m.type === 'boss' ? 12 : 6, size: 0.5, up: 2, gravity: 6 });
      this.fx.spark(c, 8, { color: 0xffe680, speed: 3, size: 0.3, up: 3, gravity: 5, life: 0.9 });
      this.fx.puff(c, 6, { color: 0x7a6a8a, size: 1.2 });
      this.emit('kill', m);
    }
  }

  clear() {
    for (const m of this.list) this.scene.remove(m.root);
    for (const s of this.shots) this.scene.remove(s.mesh);
    this.list.length = 0;
    this.shots.length = 0;
    this.boss = null;
  }

  fireShot(from, target, speed, dmg, big) {
    const s = new EnemyShot(from, speed, dmg, big);
    s.target = target.clone();
    this.scene.add(s.mesh);
    this.shots.push(s);
    return s;
  }

  update(dt, scroll, hero) {
    const heroChest = hero.getChestPos(_v2);
    const camQ = this.camera.quaternion;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const m = this.list[i];
      m.t += dt;
      const p = m.root.position;
      if (m.dead) {
        m.dieT += dt;
        const k = m.dieT / (m.type === 'boss' ? 1.5 : 0.3);
        m.anim.scale.setScalar(Math.max(0.001, (1 + k * 0.4) * (1 - k)));
        m.anim.rotation.y += dt * 8;
        if (k >= 1) { this.scene.remove(m.root); this.list.splice(i, 1); if (m === this.boss) this.boss = null; }
        continue;
      }
      // 出生
      if (m.spawnT < 1 && m.type !== 'boss') {
        m.spawnT = Math.min(1, m.spawnT + dt * 3);
        const s = m.spawnT;
        m.anim.scale.setScalar(s < 0.7 ? s / 0.7 * 1.15 : 1.15 - (s - 0.7) / 0.3 * 0.15);
      }
      if (m.type === 'boss') { this.updateBoss(m, dt, hero, heroChest); m.drunkT = Math.max(0, m.drunkT - dt); }
      else {
        // 行进
        let vz = m.speed;
        // 小妖靠近后猛扑
        if (m.type === 'imp' && !m.dashed && p.z > -13) {
          m.dashed = true;
          m.dashT = 0.7;
          this.fx.puff(_v.set(p.x, 0.2, p.z), 4, { color: 0x9a8aa0, size: 0.9 });
        }
        if (m.dashT > 0) { m.dashT -= dt; vz *= 3.2; }
        if (m.charging) vz *= 1.6;
        const ranged = m.def.ranged && !m.charging;
        if (!ranged && p.z >= m.engageZ) {
          vz = 0;
          p.z = m.engageZ;
          this.updateMelee(m, dt, hero);
        }
        if (ranged && p.z >= m.stopZ) {
          vz = 0;
          m.shotT -= dt;
          if (m.shotT <= 0) {
            m.shotT = rnd(3.8, 4.8);
            this.fireShot(m.center(_v).setY(1.2), heroChest, 3.6, m.dmg, false);
            // 放完 3 发妖弹后不再远程，直接冲上来近身
            m.fired = (m.fired || 0) + 1;
            if (m.fired >= 3) m.charging = true;
            this.fx.spark(_v, 8, { color: 0x80ffe0, speed: 3, size: 0.35 });
          }
        }
        const drunk = m.drunkT > 0;
        if (m.slowT > 0) vz *= 0.35;
        p.z += vz * dt;
        p.x += Math.sin(m.t * (drunk ? 4 : 1.3)) * (drunk ? 1.2 : 0.25) * dt;
        p.addScaledVector(m.knock, dt);
        m.knock.multiplyScalar(Math.max(0, 1 - dt * 6));
        p.x = THREE.MathUtils.clamp(p.x, -LANE - 0.6, LANE + 0.6);
        // 动画
        if (m.type === 'imp') {
          m.anim.position.y = Math.abs(Math.sin(m.t * 8)) * 0.28;
          m.model.scale.set(1, 0.9 + Math.abs(Math.cos(m.t * 8)) * 0.12, 1);
        } else if (m.type === 'brute') {
          m.anim.rotation.z = Math.sin(m.t * 4) * 0.09;
          m.anim.position.y = Math.abs(Math.sin(m.t * 4)) * 0.1;
        } else {
          m.anim.position.y = 1.0 + Math.sin(m.t * 2.5) * 0.2;
          m.anim.rotation.z = Math.sin(m.t * 1.8) * 0.15;
        }
        if (m.mount) {
          m.mount.position.y = 0.05 + Math.sin(m.t * 2.2) * 0.08;
          m.mount.rotation.y += dt * 0.5;
        }
        if (drunk) {
          // 醉态：东倒西歪、冒酒泡
          m.anim.rotation.z += Math.sin(m.t * 5) * 0.3;
          if (Math.random() < dt * 6) this.fx.glow.emit(_v.set(p.x + rnd(-0.3, 0.3), m.height + 0.2, p.z), _v3.set(0, 1.2, 0), { color: 0xffc860, life: 0.7, size: 0.3, alpha: 0.8 });
        }
        m.slowT = Math.max(0, m.slowT - dt);
        m.drunkT = Math.max(0, m.drunkT - dt);
        m.root.rotation.y = Math.atan2(hero.root.position.x - p.x, hero.root.position.z - p.z) * 0.6;
        // 出手前冲
        if (m.lungeT > 0) {
          m.lungeT -= dt;
          const k = Math.sin((1 - m.lungeT / 0.22) * Math.PI);
          m.anim.position.z = k * 0.7;
          m.anim.rotation.x = k * 0.5;
        } else if (m.atkPhase !== 'windup') {
          m.anim.position.z *= 0.8;
          m.anim.rotation.x *= 0.8;
        }
      }
      // 受击闪白
      if (m.flashT > 0) {
        m.flashT -= dt;
        m.mat.emissive.setRGB(1, 1, 1);
        m.mat.emissiveIntensity = 0.6;
        m.anim.scale.setScalar(m.type === 'boss' ? 1 : 1.08);
      } else {
        m.mat.emissiveIntensity = m.enraged ? 0.25 : 0;
        if (m.enraged) m.mat.emissive.setRGB(1, 0.1, 0.2);
        if (m.spawnT >= 1) m.anim.scale.setScalar(1);
      }
      // 血条朝向镜头
      if (m.bar.visible) {
        m.bar.quaternion.copy(camQ);
        if (m.root.rotation.y) m.bar.quaternion.premultiply(_q.setFromAxisAngle(_up, -m.root.rotation.y));
        m.fg.scale.x = Math.max(0, m.hp / m.maxHp) * m.barW;
      }
    }
    // 简单分离，避免重叠
    const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const a = L[i];
      if (a.dead || a.type === 'boss') continue;
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j];
        if (b.dead || b.type === 'boss') continue;
        const dx = b.root.position.x - a.root.position.x, dz = b.root.position.z - a.root.position.z;
        const r = (a.radius + b.radius) * 0.8;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r && d2 > 0.0001) {
          const d = Math.sqrt(d2), push = (r - d) * 0.5;
          a.root.position.x -= (dx / d) * push; a.root.position.z -= (dz / d) * push * 0.3;
          b.root.position.x += (dx / d) * push; b.root.position.z += (dz / d) * push * 0.3;
        }
      }
    }
    // 妖弹
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      if (!s.dead) {
        _v.copy(heroChest).sub(s.pos);
        const d = _v.length();
        s.pos.addScaledVector(_v.normalize(), Math.min(d, s.speed * dt));
        s.mesh.position.copy(s.pos);
        s.mesh.children[1].material.rotation += dt * 4;
        if (Math.random() < 0.6) this.fx.trail(s.pos, { color: s.big ? 0xa030ff : 0xd070ff, life: 0.35, size: s.big ? 1.2 : 0.5 });
        if (d < 0.6) {
          s.dead = true;
          this.emit('shotHit', s);
        }
      }
      if (s.dead) { this.scene.remove(s.mesh); this.shots.splice(i, 1); }
    }
  }

  /** 贴身缠斗：蓄势（头顶红色叹号）→ 扑击剑客 → 冷却 */
  updateMelee(m, dt, hero) {
    const p = m.root.position;
    // 向剑客收拢，但保持左右错开
    const tx = THREE.MathUtils.clamp(p.x, -3.6, 3.6);
    p.x += (tx - p.x) * Math.min(1, dt * 2);
    if (!m.atkPhase) {
      m.atkPhase = 'wait';
      m.atkT = rnd(0.2, 0.7);
    }
    m.atkT -= dt * (m.slowT > 0 ? 0.5 : 1); // 醉酒减速时出手也变慢
    if (m.atkPhase === 'wait' && m.atkT <= 0) {
      m.atkPhase = 'windup';
      m.atkT = m.type === 'brute' ? 0.7 : 0.45;
      this.showAlert(m, true);
      this.emit('windup', m);
    } else if (m.atkPhase === 'windup') {
      const k = 1 - Math.max(0, m.atkT) / (m.type === 'brute' ? 0.7 : 0.45);
      m.anim.rotation.x = -0.45 * k; // 后仰蓄力
      m.anim.position.z = -0.25 * k;
      if (m.alert) m.alert.scale.setScalar(0.7 + Math.sin(m.t * 30) * 0.08 + k * 0.25);
      if (m.atkT <= 0) {
        m.atkPhase = 'wait';
        m.atkT = (m.def.atkCd || 1.8) * rnd(0.85, 1.15);
        m.lungeT = 0.22;
        this.showAlert(m, false);
        this.emit('melee', m);
      }
    }
  }

  showAlert(m, on) {
    if (on && !m.alert) {
      m.alert = new THREE.Sprite(alertMat());
      m.alert.position.set(0, m.def.height + 0.9, 0);
      m.alert.renderOrder = 23;
      m.root.add(m.alert);
    }
    if (m.alert) m.alert.visible = on;
  }

  updateBoss(m, dt, hero, heroChest) {
    const p = m.root.position;
    m.stateT += dt;
    m.anim.position.y = Math.sin(m.t * 1.5) * 0.15;
    const phase2 = m.hp < m.maxHp * 0.5;
    if (phase2 && !m.enraged) { m.enraged = true; this.emit('bossEnrage', m); }
    const next = (s) => { m.state = s; m.stateT = 0; };
    switch (m.state) {
      case 'enter':
        p.z += 4 * dt;
        m.anim.rotation.z = Math.sin(m.t * 3) * 0.05;
        if (Math.random() < 0.3) this.fx.puff(_v.set(p.x + rnd(-2, 2), 0.2, p.z + 1), 1, { color: 0x8a6aa0, size: 2 });
        if (p.z >= -10) { p.z = -10; next('idle'); this.emit('bossArrive', m); }
        break;
      case 'idle':
        m.anim.rotation.z *= 0.9;
        p.x = Math.sin(m.t * 0.5) * 2.2;
        if (m.stateT > (phase2 ? 1.4 : 2.2)) {
          const seq = phase2 ? ['volley', 'charge', 'summon', 'volley', 'charge'] : ['volley', 'summon', 'charge'];
          next(seq[m.cycle++ % seq.length]);
          m.fired = 0;
          if (m.state === 'charge') { m.chargeDmg = 0; this.emit('chargeStart', m); }
          if (m.state === 'volley') this.fx.number(_v.copy(p).setY(7), '妖弹', 'warn');
        }
        break;
      case 'volley': {
        m.anim.rotation.x = -0.15;
        const n = phase2 ? 7 : 5;
        if (m.stateT > 0.6 && m.fired < n && m.stateT > 0.6 + m.fired * 0.16) {
          const a = (m.fired / (n - 1) - 0.5) * 1.6;
          const from = _v.set(p.x + Math.sin(a) * 2.5, 3.5, p.z + 2);
          const s = this.fireShot(from, heroChest, 5.2, 7, false);
          s.pos.x += Math.sin(a) * 1.5;
          m.fired++;
          this.fx.spark(from, 10, { color: 0xd070ff, speed: 4, size: 0.4 });
        }
        if (m.stateT > 0.6 + n * 0.16 + 0.4) { m.anim.rotation.x = 0; next('idle'); }
        break;
      }
      case 'summon':
        m.anim.rotation.z = Math.sin(m.stateT * 20) * 0.05;
        if (m.stateT > 0.8 && !m.fired) {
          m.fired = 1;
          const k = phase2 ? 4 : 3;
          for (let i = 0; i < k; i++) {
            const type = phase2 && i === 0 ? 'wisp' : 'imp';
            this.spawn(type, p.x + (i - (k - 1) / 2) * 2.4, p.z + 3.5);
          }
          this.fx.ring(_v.set(p.x, 0, p.z + 2), { color: 0xa060ff, from: 1, to: 9, life: 0.6 });
          this.fx.number(_v.copy(p).setY(7), '召唤', 'warn');
        }
        if (m.stateT > 1.4) next('idle');
        break;
      case 'charge': {
        const dur = 3.6;
        const need = m.chargeNeed = phase2 ? 520 : 420;
        m.anim.rotation.x = -0.1 - Math.min(0.3, m.stateT * 0.1);
        m.anim.position.x = Math.sin(m.t * 40) * 0.05 * m.stateT;
        if (Math.random() < 0.8) this.fx.spark(_v.set(p.x + rnd(-1.5, 1.5), rnd(2, 6), p.z + 1.5), 1, { color: 0xc050ff, speed: 1, up: -2, size: 0.6 });
        this.emit('chargeTick', m, m.stateT / dur, m.chargeDmg / need);
        if (m.chargeDmg >= need) {
          m.anim.rotation.x = 0.3;
          m.anim.position.x = 0;
          this.emit('chargeEnd', m, true);
          this.fx.number(_v.copy(p).setY(6), '打断！', 'big break');
          this.fx.ring(_v.set(p.x, 0, p.z), { color: 0x80e0ff, from: 1, to: 10, life: 0.5 });
          this.fx.shake(0.6);
          next('stagger');
        } else if (m.stateT >= dur) {
          m.anim.rotation.x = 0.2;
          m.anim.position.x = 0;
          this.emit('chargeEnd', m, false);
          this.fireShot(_v.set(p.x, 3.5, p.z + 2), heroChest, 22, m.dmg, true);
          this.fx.shake(0.4);
          next('idle');
        }
        break;
      }
      case 'stagger':
        m.anim.rotation.x = 0.35 * Math.max(0, 1 - m.stateT / 1.8);
        m.anim.rotation.z = Math.sin(m.stateT * 12) * 0.06 * Math.max(0, 1 - m.stateT / 1.8);
        if (m.stateT > 2.0) { m.anim.rotation.x = 0; next('idle'); }
        break;
    }
  }
}
const _q = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);
