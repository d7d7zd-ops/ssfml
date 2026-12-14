// 魔怪与首领
import * as THREE from 'three';
import { toon, basic, part, bake, shadowBlob, radialTexture, ringTexture } from './toon.js';
import { ELEMENTS, ELEM_ORDER, baseResist } from './skilldefs.js';
import { makeCreature } from './creatures.js';
import { SPECIES, BOSSES } from './bestiary.js';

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

// 五行徽记（头顶一个字）
const elemTex = {};
function elemBadge(elem) {
  if (elemTex[elem]) return elemTex[elem];
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = ELEMENTS[elem].color;
  g.strokeStyle = '#fff6d8';
  g.lineWidth = 7;
  g.beginPath(); g.arc(48, 48, 40, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#fff';
  g.strokeStyle = 'rgba(40,20,10,0.8)';
  g.lineWidth = 5;
  g.font = 'bold 54px "STKaiti","KaiTi","楷体",serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.strokeText(ELEMENTS[elem].name, 48, 52);
  g.fillText(ELEMENTS[elem].name, 48, 52);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  elemTex[elem] = new THREE.SpriteMaterial({ map: t, depthTest: false });
  return elemTex[elem];
}
const ringGeo = new THREE.PlaneGeometry(1, 1);
const ringMats = {};
function elemRingMat(elem) {
  ringMats[elem] ||= new THREE.MeshBasicMaterial({ map: ringTexture(), color: ELEMENTS[elem].hex, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending });
  return ringMats[elem];
}
// 冰封：半透明冰块；束缚：脚下青藤圈；眩晕：头顶金星
const iceMat = new THREE.MeshToonMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.55, emissive: 0x4aa8ff, emissiveIntensity: 0.35 });
const iceGeo = new THREE.IcosahedronGeometry(1, 0);
const vineMat = new THREE.MeshToonMaterial({ color: 0x4fb04a });
const vineGeo = new THREE.TorusGeometry(0.75, 0.12, 5, 14);
let starMat = null;
function starMaterial() {
  if (starMat) return starMat;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffe050'; g.strokeStyle = '#7a4a00'; g.lineWidth = 4;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 12 : 28;
    g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  g.closePath(); g.fill(); g.stroke();
  starMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false });
  return starMat;
}

/** 各类魔怪的默认五行 */
function defaultElem(type) {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  if (type === 'boss') return 'earth';
  if (type === 'brute') return pick(['earth', 'metal']);
  if (type === 'wisp') return pick(['water', 'wood']);
  return pick(ELEM_ORDER);
}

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

/** 根据图鉴合成魔怪定义（含烘焙后的造型缓存） */
function resolveDef(type, mods) {
  if (mods.boss) {
    const b = BOSSES[mods.boss];
    if (b.legacy) return { type: 'boss', d: { ...DEFS.boss, name: b.name, hp: b.hp }, key: 'boss', spec: b };
    const key = 'B_' + mods.boss;
    if (!modelCache[key]) {
      const c = makeCreature(b.look);
      modelCache[key] = { baked: bake(c.group), h: c.h, r: c.r, floats: c.floats };
    }
    const mc = modelCache[key];
    return {
      type: 'boss', key, spec: b,
      d: { ...DEFS.boss, name: b.name, hp: b.hp * (b.mini ? 1.1 : 1.2), scale: b.scale, radius: mc.r, height: mc.h, floats: mc.floats, dmg: b.dmg ?? (b.mini ? 14 : 22) },
    };
  }
  if (mods.species) {
    const sp = SPECIES[mods.species];
    const beh = sp.behavior === 'totem' ? 'brute' : sp.behavior;
    const base = DEFS[beh];
    const key = 'S_' + mods.species;
    if (!modelCache[key]) {
      const c = makeCreature(sp.look);
      modelCache[key] = { baked: bake(c.group), h: c.h, r: c.r, floats: c.floats };
    }
    const mc = modelCache[key];
    return {
      type: sp.behavior, key, spec: sp,
      d: {
        ...base, name: sp.name, hp: base.hp * (sp.hpK || 1), speed: sp.behavior === 'totem' ? 0 : base.speed * (sp.spd || 1),
        dmg: base.dmg * (sp.dmgK || 1), scale: sp.scale ?? 1.25, radius: mc.r, height: mc.h, floats: mc.floats,
        ranged: sp.behavior === 'wisp',
      },
    };
  }
  return { type, d: DEFS[type], key: type };
}

export class Monster {
  constructor(type0, x, z, mods = {}) {
    const R = resolveDef(type0, mods);
    const d = R.d;
    const type = R.type;
    this.type = type;
    this.def = d;
    this.spec = R.spec || null;
    this.species = mods.species || null;
    this.bossId = mods.boss || null;
    this.maxHp = this.hp = Math.round(d.hp * (mods.hpMul || 1));
    this.speed = d.speed * rnd(0.9, 1.1) * (mods.spdMul || 1);
    this.wn = d.wn;
    this.dmg = d.dmg * (mods.dmgMul || 1);
    this.radius = d.radius * d.scale;
    this.height = d.height * d.scale;
    this.dead = false;
    this.t = Math.random() * 10;
    this.flashT = 0;
    this.spawnT = 0;
    this.knock = new THREE.Vector3();
    this.slowT = 0; // 酒池减速
    this.drunkT = 0; // 醉酒：受到伤害提高
    this.drunkK = 0.3;
    // 五行与抗性（以数值存储，后续装备/词条可直接修改）
    this.elem = mods.elem || this.spec?.elem || defaultElem(type);
    this.resist = baseResist(this.elem);
    // 状态：减速 / 眩晕 / 冰封 / 束缚 / 灼烧 / 易伤
    this.st = { slowK: 0, slowT: 0, stunT: 0, freezeT: 0, rootT: 0, burnDps: 0, burnT: 0, burnTick: 0, burnElem: 'fire', vulnK: 0, vulnT: 0 };
    this.lastSrc = null;

    this.root = new THREE.Group();
    this.root.position.set(x, 0, z);
    this.root.scale.setScalar(d.scale);
    this.anim = new THREE.Group();
    this.root.add(this.anim);
    // 每类造型烘焙一次后共享几何体，各自克隆材质用于受击闪光
    const key = R.key;
    if (modelCache[key]?.baked) {
      this.model = modelCache[key].baked.clone();
    } else if (!modelCache[key] || key === 'imp') {
      const baked = bake(d.build());
      if (key !== 'imp') modelCache[key] = baked;
      this.model = baked;
    } else {
      this.model = modelCache[key].clone();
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
      sp.position.set(0.3, d.height + 0.75, 0);
      sp.renderOrder = 22;
      this.root.add(sp);
    }
    // 五行徽记 + 脚下五行光环
    this.elemSp = new THREE.Sprite(elemBadge(this.elem));
    this.elemSp.scale.setScalar(type === 'boss' ? 0.9 : 0.55);
    this.elemSp.position.set(this.wn >= 2 && type !== 'boss' ? -0.3 : 0, d.height + (type === 'boss' ? 0.4 : 0.75), 0);
    this.elemSp.renderOrder = 22;
    this.root.add(this.elemSp);
    this.ring = new THREE.Mesh(ringGeo, elemRingMat(this.elem));
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.06;
    this.ring.scale.setScalar(d.radius * 2.6);
    this.ring.renderOrder = 2;
    this.root.add(this.ring);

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

  setElem(elem) {
    this.elem = elem;
    this.resist = baseResist(elem);
    this.elemSp.material = elemBadge(elem);
    this.ring.material = elemRingMat(elem);
  }

  center(out = new THREE.Vector3()) {
    return out.set(this.root.position.x, this.height * 0.45, this.root.position.z);
  }
}

export class EnemyShot {
  constructor(from, speed, dmg, big = false, color = null) {
    this.pos = from.clone();
    this.speed = speed;
    this.dmg = dmg;
    this.big = big;
    this.dead = false;
    this.radius = big ? 1.2 : 0.55;
    this.mesh = new THREE.Group();
    this.color = color ?? (big ? 0xb040ff : 0xc050ff);
    const core = new THREE.Mesh(new THREE.SphereGeometry(big ? 0.55 : 0.25, 12, 10), basic(big ? 0xffe8ff : 0xfff0ff));
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: this.color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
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
    this.walls = []; // 岩壁术立起的岩壁 { x, z, hw, hp }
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

  /** 生成图鉴中的小怪 */
  spawnSpecies(id, x, z, mods = {}) { return this.spawn(null, x, z, { ...mods, species: id }); }

  /** 生成首领 */
  spawnBoss(id, mods = {}) { return this.spawn('boss', 0, -40, { ...mods, boss: id }); }

  spawn(type, x, z, mods = {}) {
    if (!type && !mods.species && !mods.boss) type = 'imp';
    const m = new Monster(type, x, z, mods);
    this.scene.add(m.root);
    this.applyMount(m);
    this.list.push(m);
    if (m.type === 'boss') {
      this.boss = m;
      m.state = 'enter';
      m.stateT = 0;
      m.cycle = 0;
      m.chargeDmg = 0;
      m.phase = -1;
      m.power = mods.dmgMul || 1;
      m.standZ = m.spec?.z ?? -10;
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

  /**
   * 造成伤害
   * @param {object} o elem 五行 / src 技能 id / critRate / keBonus 克制额外倍率 / knock / quiet 小号数字
   */
  damage(m, amount, o = {}) {
    if (m.dead) return 0;
    if (m.shielded) {
      if (!o.quiet && Math.random() < 0.3) this.fx.number(_v.copy(m.root.position).setY(m.height * 0.8), '护体', 'weak');
      return 0;
    }
    const crit = Math.random() < (o.critRate ?? 0.15);
    let mult = 1;
    let ke = false, weak = false;
    if (o.elem) {
      const r = m.resist[o.elem] || 0;
      mult = 1 - r;
      if (r < 0) { ke = true; mult += o.keBonus || 0; }
      if (r >= 0.3) weak = true;
    }
    if (m.drunkT > 0) mult *= 1 + m.drunkK; // 醉酒易伤
    if (m.st.vulnT > 0) mult *= 1 + m.st.vulnK;
    if (m.st.freezeT > 0 && m.frozenVulnK) mult *= 1 + m.frozenVulnK;
    if (this.stunVuln && m.st.stunT > 0) mult *= 1 + this.stunVuln; // 不动明王
    const dmg = Math.max(1, Math.round(amount * mult * (crit ? (o.critMul || 2) : 1) * rnd(0.9, 1.1)));
    m.hp -= dmg;
    m.flashT = 0.12;
    m.bar.visible = true;
    if (o.src) m.lastSrc = o.src;
    if (o.knock && m.type !== 'boss' && m.st.rootT <= 0 && m.st.freezeT <= 0) m.knock.add(o.knock);
    if (m.type === 'boss' && m.state === 'charge') m.chargeDmg += dmg;
    const cls = [o.elem ? 'e-' + o.elem : (o.kind || ''), crit ? 'crit' : '', ke ? 'ke' : '', weak ? 'weak' : '', o.quiet ? 'dot' : ''].join(' ');
    this.fx.number(_v.copy(m.root.position).setY(m.height * 0.8), (ke && !o.quiet ? '克' : '') + dmg, cls);
    this.emit('damage', m, dmg);
    if (m.hp <= 0) this.kill(m);
    return dmg;
  }

  /** 施加状态。p 为技能参数：slow/stun/freeze/root/burn/vuln（首领免疫控制类） */
  applyStatus(m, p, elem) {
    if (m.dead) return;
    const st = m.st;
    const boss = m.type === 'boss';
    if (p.slow) { st.slowK = Math.max(st.slowK * (st.slowT > 0 ? 1 : 0), p.slow[0]); st.slowT = Math.max(st.slowT, p.slow[1]); }
    if (!boss) {
      if (p.stun) st.stunT = Math.max(st.stunT, p.stun);
      if (p.freeze) { st.freezeT = Math.max(st.freezeT, p.freeze); if (p.nova) m.nova = true; }
      if (p.root) st.rootT = Math.max(st.rootT, p.root);
    }
    if (p.burn) {
      st.burnDps = Math.max(st.burnT > 0 ? st.burnDps : 0, p.burn[0]);
      st.burnT = Math.max(st.burnT, p.burn[1]);
      st.burnElem = elem || 'fire';
      st.burnSrc = p.src;
      if (p.spread) st.spread = true;
    }
    if (p.vuln) { st.vulnK = Math.max(st.vulnT > 0 ? st.vulnK : 0, p.vuln[0]); st.vulnT = Math.max(st.vulnT, p.vuln[1]); }
    if (st.stunT > 0 || st.freezeT > 0) { m.atkPhase = m.atkPhase ? 'wait' : null; this.showAlert(m, false); }
  }

  /** 每帧更新状态与对应特效；返回 { hard: 不能动不能打, rooted: 不能动 , slowMul } */
  updateStatus(m, dt) {
    const st = m.st;
    for (const k of ['slowT', 'stunT', 'freezeT', 'rootT', 'burnT', 'vulnT']) st[k] = Math.max(0, st[k] - dt);
    // 灼烧 / 毒：每 0.5 秒跳一次
    if (st.burnT > 0) {
      st.burnTick -= dt;
      if (st.burnTick <= 0) {
        st.burnTick = 0.5;
        this.damage(m, st.burnDps * 0.5, { elem: st.burnElem, src: st.burnSrc, critRate: 0, quiet: true });
      }
      if (!m.dead && Math.random() < dt * 12) {
        const col = st.burnElem === 'wood' ? 0x8aff60 : 0xff7a20;
        this.fx.glow.emit(_v.set(m.root.position.x + rnd(-0.4, 0.4), rnd(0.2, m.height * 0.8), m.root.position.z), _v3.set(0, 1.5, 0), { color: col, life: 0.45, size: 0.45, alpha: 0.9 });
      }
    }
    // 冰封外观
    if (st.freezeT > 0) {
      if (!m.ice) {
        m.ice = new THREE.Mesh(iceGeo, iceMat);
        m.ice.scale.set(m.def.radius * 1.4, m.def.height * 0.6, m.def.radius * 1.4);
        m.ice.position.y = m.def.height * 0.45;
        m.root.add(m.ice);
      }
      m.ice.visible = true;
    } else if (m.ice?.visible) {
      m.ice.visible = false;
      this.fx.spark(m.center(_v), 12, { color: 0xcff0ff, speed: 5, size: 0.35, gravity: 6 });
    }
    // 束缚外观
    if (st.rootT > 0) {
      if (!m.vine) {
        m.vine = new THREE.Mesh(vineGeo, vineMat);
        m.vine.rotation.x = -Math.PI / 2;
        m.vine.position.y = 0.25;
        m.vine.scale.setScalar(m.def.radius * 1.2);
        m.root.add(m.vine);
      }
      m.vine.visible = true;
      m.vine.rotation.z += dt * 2;
    } else if (m.vine) m.vine.visible = false;
    // 眩晕金星
    if (st.stunT > 0) {
      if (!m.stars) {
        m.stars = new THREE.Group();
        for (let i = 0; i < 3; i++) {
          const sp = new THREE.Sprite(starMaterial());
          sp.scale.setScalar(0.32);
          sp.renderOrder = 24;
          m.stars.add(sp);
        }
        m.stars.position.y = m.def.height + 0.2;
        m.root.add(m.stars);
      }
      m.stars.visible = true;
      m.stars.children.forEach((sp, i) => {
        const a = m.t * 6 + (i / 3) * Math.PI * 2;
        sp.position.set(Math.cos(a) * 0.45, Math.sin(a * 2) * 0.05, Math.sin(a) * 0.45);
      });
    } else if (m.stars) m.stars.visible = false;
    const hard = st.stunT > 0 || st.freezeT > 0;
    return { hard, rooted: hard || st.rootT > 0, slowMul: st.slowT > 0 ? 1 - st.slowK : 1 };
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
      // 玄冰棺：冰封中被击杀 → 冰爆
      if (m.nova && m.st.freezeT > 0) this.emit('nova', m);
      // 三昧真火：烧死时把火传给身边同伴
      if (m.st.spread && m.st.burnT > 0) {
        for (const o of this.inRadius(m.root.position, 2.6)) {
          if (o !== m) this.applyStatus(o, { burn: [m.st.burnDps, 3], spread: true, src: m.st.burnSrc }, m.st.burnElem);
        }
        this.fx.spark(c, 20, { color: 0xff6020, speed: 6, size: 0.5 });
      }
      this.emit('kill', m);
    }
  }

  clear() {
    for (const m of this.list) this.scene.remove(m.root);
    for (const s of this.shots) this.scene.remove(s.mesh);
    this.list.length = 0;
    this.shots.length = 0;
    this.boss = null;
    this.walls.length = 0;
  }

  fireShot(from, target, speed, dmg, big, color) {
    const s = new EnemyShot(from, speed, dmg, big, color);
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
      if (m.type === 'boss') {
        this.updateStatus(m, dt);
        if (m.dead) continue;
        this.updateBoss(m, dt, hero, heroChest);
        m.drunkT = Math.max(0, m.drunkT - dt);
      }
      else {
        // 状态
        const sts = this.updateStatus(m, dt);
        if (m.dead) continue;
        // 行进
        let vz = m.speed * sts.slowMul;
        // 小妖靠近后猛扑
        if (m.type === 'imp' && !m.dashed && p.z > -13) {
          m.dashed = true;
          m.dashT = 0.7;
          this.fx.puff(_v.set(p.x, 0.2, p.z), 4, { color: 0x9a8aa0, size: 0.9 });
        }
        if (m.dashT > 0) { m.dashT -= dt; vz *= 3.2; }
        if (m.charging) vz *= 1.6;
        if (sts.rooted) vz = 0;
        const ranged = m.def.ranged && !m.charging;
        // 岩壁挡路：先攻打岩壁
        let wall = null;
        for (const w of this.walls) {
          if (w.hp > 0 && p.z < w.z && Math.abs(p.x - w.x) < w.hw + m.radius * 0.4) {
            const stopZ = w.z - 0.7 - m.radius * 0.4;
            if (p.z >= stopZ - 0.05 && (!wall || w.z < wall.z)) { wall = w; p.z = stopZ; }
          }
        }
        if (wall && !ranged) {
          vz = 0;
          if (!sts.hard) this.updateMelee(m, dt, hero, wall);
        } else if (!ranged && p.z >= m.engageZ) {
          vz = 0;
          p.z = m.engageZ;
          if (!sts.hard) this.updateMelee(m, dt, hero);
        } else if (m.atkPhase && !wall) {
          m.atkPhase = null;
          this.showAlert(m, false);
        }
        if (ranged && p.z >= m.stopZ) {
          vz = 0;
          if (!sts.hard) m.shotT -= dt;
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
        if (sts.hard) { m.knock.multiplyScalar(0); m.anim.rotation.z = 0; }
        p.addScaledVector(m.knock, dt);
        m.knock.multiplyScalar(Math.max(0, 1 - dt * 6));
        p.x = THREE.MathUtils.clamp(p.x, -LANE - 0.6, LANE + 0.6);
        // 动画（冰封、眩晕时静止）
        if (sts.hard) { /* 定住 */ } else if (m.type === 'imp') {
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
        if (Math.random() < 0.6) this.fx.trail(s.pos, { color: s.color, life: 0.35, size: s.big ? 1.2 : 0.5 });
        if (d < 0.6) {
          s.dead = true;
          this.emit('shotHit', s);
        }
      }
      if (s.dead) { this.scene.remove(s.mesh); this.shots.splice(i, 1); }
    }
  }

  /** 贴身缠斗：蓄势（头顶红色叹号）→ 扑击剑客 → 冷却 */
  updateMelee(m, dt, hero, wall = null) {
    const p = m.root.position;
    // 向剑客收拢，但保持左右错开
    if (!wall) {
      const tx = THREE.MathUtils.clamp(p.x, -3.6, 3.6);
      p.x += (tx - p.x) * Math.min(1, dt * 2);
    }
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
        if (wall) this.emit('wallHit', wall, m);
        else this.emit('melee', m);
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

  // ======================= 首领 AI =======================
  // 状态：enter 入场 → idle 间歇 → 当前技能 → idle …；阶段按血量切换，可改五行与技能组
  updateBoss(m, dt, hero, heroChest) {
    const p = m.root.position;
    const spec = m.spec;
    m.stateT += dt;
    if (!m.def.floats) m.anim.position.y = Math.sin(m.t * 1.5) * 0.15;
    else m.anim.position.y = 1 + Math.sin(m.t * 1.5) * 0.3;
    const next = (s) => { m.state = s; m.stateT = 0; m.fired = 0; };
    // 阶段切换
    const phases = spec.phases;
    let ph = 0;
    for (let i = 0; i < phases.length; i++) if (m.hp <= m.maxHp * phases[i].at + 0.5) ph = i;
    if (ph !== m.phase && m.state !== 'enter') {
      const first = m.phase < 0;
      m.phase = ph;
      const P = phases[ph];
      if (P.elem) m.setElem(P.elem);
      if (!first) {
        m.enraged = ph > 0;
        this.emit('bossPhase', m, P, ph);
        if (P.say) this.emit('bossSay', m, P.say);
        this.fx.ring(_v.set(p.x, 0, p.z), { color: ELEMENTS[m.elem].hex, from: 2, to: 14, life: 0.7 });
        this.fx.shake(0.6);
        if (m.state !== 'shield' && m.state !== 'qteWait') next('idle');
      }
    }
    const P = phases[Math.max(0, m.phase)];
    const shotDmg = Math.round((spec.shotDmg ?? (spec.mini ? 5 : 7)) * m.power);
    const color = spec.shot;
    const mouth = () => _v.set(p.x, m.height * (spec.mini ? 0.6 : 0.55), p.z + 1.5);
    switch (m.state) {
      case 'enter':
        p.z += 5 * dt;
        m.anim.rotation.z = Math.sin(m.t * 3) * 0.05;
        if (Math.random() < 0.3) this.fx.puff(_v.set(p.x + rnd(-2, 2), 0.2, p.z + 1), 1, { color: 0x8a6aa0, size: 2 });
        if (p.z >= m.standZ) {
          p.z = m.standZ;
          m.phase = 0;
          if (phases[0].elem) m.setElem(phases[0].elem);
          next('idle');
          this.emit('bossArrive', m);
          if (spec.say) this.emit('bossSay', m, spec.say);
        }
        break;
      case 'idle':
        m.anim.rotation.z *= 0.9;
        m.anim.rotation.x *= 0.9;
        p.x = Math.sin(m.t * 0.5) * (spec.mini ? 2.6 : 2.2);
        if (m.stateT > (P.idle ?? 2)) {
          const act = P.acts[m.cycle++ % P.acts.length];
          next(act);
          this.bossStart(m, act, heroChest);
        }
        break;
      case 'volley': {
        m.anim.rotation.x = -0.15;
        const n = (m.enraged ? 7 : 5);
        if (m.stateT > 0.6 && m.fired < n && m.stateT > 0.6 + m.fired * 0.14) {
          const a = (m.fired / (n - 1) - 0.5) * 1.6;
          const from = mouth().clone();
          from.x += Math.sin(a) * 2.5;
          this.fireShot(from, heroChest, 5.2, shotDmg, false, color);
          m.fired++;
          this.fx.spark(from, 10, { color, speed: 4, size: 0.4 });
        }
        if (m.stateT > 0.6 + n * 0.14 + 0.4) next('idle');
        break;
      }
      case 'barrage': {
        m.anim.rotation.x = -0.1;
        const n = m.enraged ? 6 : 4;
        if (m.stateT > 0.4 && m.fired < n && m.stateT > 0.4 + m.fired * 0.32) {
          const from = mouth().clone();
          from.x += rnd(-1.5, 1.5);
          this.fireShot(from, heroChest, 7, Math.max(3, shotDmg - 2), false, color);
          this.fx.spark(from, 8, { color, speed: 3, size: 0.35 });
          m.fired++;
        }
        if (m.stateT > 0.4 + n * 0.32 + 0.3) next('idle');
        break;
      }
      case 'summon':
        m.anim.rotation.z = Math.sin(m.stateT * 20) * 0.05;
        if (m.stateT > 0.8 && !m.fired) {
          m.fired = 1;
          const list = spec.summon || ['mudimp'];
          const k = list.length + (m.enraged ? 1 : 0);
          for (let i = 0; i < k; i++) {
            this.spawnSpecies(list[i % list.length], THREE.MathUtils.clamp(p.x + (i - (k - 1) / 2) * 2.4, -LANE, LANE), p.z + 3.5, { hpMul: m.minionHp || 1 });
          }
          this.fx.ring(_v.set(p.x, 0, p.z + 2), { color, from: 1, to: 9, life: 0.6 });
        }
        if (m.stateT > 1.4) next('idle');
        break;
      case 'clone':
        if (m.stateT > 0.6 && !m.fired) {
          m.fired = 1;
          const id = spec.clone || (spec.summon || ['mudimp'])[0];
          for (const sd of [-1, 1]) {
            const c = this.spawnSpecies(id, THREE.MathUtils.clamp(p.x + sd * 3.2, -LANE, LANE), p.z + 1.5, { hpMul: 1.5 * (m.minionHp || 1), elem: m.elem });
            c.isClone = true;
            this.fx.puff(c.root.position, 8, { color: 0x6a4a8a, size: 1.6 });
          }
        }
        if (m.stateT > 1.2) next('idle');
        break;
      case 'quake':
        m.anim.position.y = Math.abs(Math.sin(m.stateT * 18)) * 0.4;
        if (m.stateT > 0.5 && !m.fired) {
          m.fired = 1;
          this.fx.shake(0.8);
          this.fx.ring(_v.set(p.x, 0, p.z), { color, from: 2, to: 22, life: 0.8 });
          for (const o of this.list) if (!o.dead && o.type !== 'boss') { o.dashT = 0.9; o.dashed = true; }
        }
        if (m.stateT > 1.2) next('idle');
        break;
      case 'lock':
        if (m.stateT > 0.6 && !m.fired) {
          m.fired = 1;
          this.emit('lockSkill', m, m.enraged ? 5 : 4);
          this.fireShot(mouth().clone(), heroChest, 16, 0, false, color).noDmg = true;
        }
        if (m.stateT > 1.0) next('idle');
        break;
      case 'fog':
        if (m.stateT > 0.5 && !m.fired) {
          m.fired = 1;
          this.emit('fog', m, 5.5);
          this.fx.ring(_v.set(p.x, 0, p.z), { color, from: 1, to: 20, life: 1 });
        }
        if (m.stateT > 1.0) next('idle');
        break;
      case 'charge':
      case 'heal': {
        const heal = m.state === 'heal';
        const dur = heal ? 3.2 : 3.4;
        const need = m.chargeNeed;
        m.anim.rotation.x = -0.1 - Math.min(0.3, m.stateT * 0.1);
        m.anim.position.x = Math.sin(m.t * 40) * 0.05 * m.stateT;
        if (Math.random() < 0.8) this.fx.spark(_v.set(p.x + rnd(-1.5, 1.5), rnd(2, 6), p.z + 1.5), 1, { color: heal ? 0x80ff90 : color, speed: 1, up: -2, size: 0.6 });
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
          if (heal) {
            const h = Math.round(m.maxHp * 0.1);
            m.hp = Math.min(m.maxHp, m.hp + h);
            this.fx.number(_v.copy(p).setY(6), '+' + h, 'heal big');
            this.fx.spark(_v.set(p.x, 3, p.z), 40, { color: 0x80ff90, speed: 6, size: 0.6 });
            this.emit('damage', m, 0);
          } else {
            this.fireShot(mouth().clone(), heroChest, 22, Math.round(m.dmg * m.power), true, color);
            this.fx.shake(0.4);
          }
          next('idle');
        }
        break;
      }
      case 'shield': {
        // 护体：召出阵眼，阵眼全碎才破
        m.totems = m.totems.filter((t) => !t.dead);
        if (Math.random() < 0.3) this.fx.glow.emit(_v.set(p.x + rnd(-2, 2), rnd(0.5, m.height), p.z + rnd(-1, 1)), _v2.set(0, 1, 0), { color: 0xd090ff, life: 0.6, size: 0.7 });
        if (!m.totems.length || m.stateT > 14) {
          m.shielded = false;
          this.setShieldFx(m, false);
          this.emit('shield', m, false);
          this.fx.number(_v.copy(p).setY(6), '护体破！', 'big break');
          this.fx.shake(0.6);
          next('stagger');
        }
        break;
      }
      case 'qte':
        if (m.stateT > 0.8 && !m.fired) {
          m.fired = 1;
          m.state = 'qteWait';
          this.emit('qte', m);
        }
        break;
      case 'qteWait':
        m.anim.rotation.z = Math.sin(m.t * 3) * 0.05;
        if (Math.random() < 0.6) this.fx.spark(_v.set(p.x + rnd(-3, 3), rnd(2, 8), p.z), 1, { color, speed: 2, size: 0.8 });
        break;
      case 'stagger':
        m.anim.rotation.x = 0.35 * Math.max(0, 1 - m.stateT / 1.8);
        m.anim.rotation.z = Math.sin(m.stateT * 12) * 0.06 * Math.max(0, 1 - m.stateT / 1.8);
        if (m.stateT > 2.0) { m.anim.rotation.x = 0; next('idle'); }
        break;
      default:
        next('idle');
    }
  }

  /** 首领技能开场：提示、预警 */
  bossStart(m, act, heroChest) {
    const p = m.root.position;
    const tip = { volley: '妖弹', barrage: '连发', summon: '召唤', clone: '分身', quake: '震地', lock: '封法', fog: '幻雾', charge: '蓄力', heal: '回元', shield: '护体', qte: '' }[act];
    if (tip) this.fx.number(_v.copy(p).setY(m.height + 1.5), tip, 'warn');
    if (act === 'charge' || act === 'heal') {
      m.chargeDmg = 0;
      m.chargeNeed = Math.round(m.maxHp * (m.spec.mini ? 0.12 : 0.08));
      this.emit('chargeStart', m, act === 'heal');
    }
    if (act === 'shield') {
      m.shielded = true;
      m.totems = [];
      this.setShieldFx(m, true);
      const k = m.enraged ? 3 : 2;
      for (let i = 0; i < k; i++) {
        const x = (i - (k - 1) / 2) * 4.2;
        const t = this.spawnSpecies('totem', THREE.MathUtils.clamp(x, -LANE, LANE), p.z + 4 + (i % 2) * 2, { hpMul: m.maxHp / 4000 * 1.2, elem: ELEM_ORDER[(ELEM_ORDER.indexOf(m.elem) + 1 + i) % 5] });
        m.totems.push(t);
      }
      this.emit('shield', m, true);
    }
    void heroChest;
  }

  setShieldFx(m, on) {
    if (on && !m.shieldMesh) {
      m.shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xc080ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.shieldMesh.scale.set(m.def.radius * 1.6, m.def.height * 0.75, m.def.radius * 1.6);
      m.shieldMesh.position.y = m.def.height * 0.45;
      m.root.add(m.shieldMesh);
    }
    if (m.shieldMesh) m.shieldMesh.visible = on;
  }

  /** 终章封魔大阵结果 */
  qteResult(m, ok, heroChest) {
    if (!m || m.dead) return;
    m.state = 'stagger';
    m.stateT = 0;
    if (ok) {
      this.fx.shake(1.2);
      this.damage(m, m.maxHp * 0.22, { critRate: 0 });
    } else {
      this.fireShot(_v.set(m.root.position.x, 4, m.root.position.z + 2), heroChest, 22, Math.round(m.dmg * m.power * 1.4), true, m.spec.shot);
    }
  }
}
const _q = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);
