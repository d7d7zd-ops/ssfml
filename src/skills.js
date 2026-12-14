// 技能系统：五行十五法（+ 男剑客专属醉仙壶）。数值与感悟见 skilldefs.js，成长见 skillbook.js
import * as THREE from 'three';
import { radialTexture, ringTexture, bake, toon, part } from './toon.js';
import { makeSword, makeGourd, talismanTexture } from './hero.js';
import { SKILL_MAP, ELEMENTS } from './skilldefs.js';
import { DEF_LINE, HERO_Z } from './monsters.js';

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const rnd = (a, b) => a + Math.random() * (b - a);
const UP = new THREE.Vector3(0, 1, 0);

class PolyCurve extends THREE.Curve {
  constructor(pts) { super(); this.pts = pts; }
  getPoint(t, out = new THREE.Vector3()) {
    const n = this.pts.length - 1;
    const f = Math.min(t * n, n - 0.0001);
    const i = Math.floor(f);
    return out.lerpVectors(this.pts[i], this.pts[i + 1], f - i);
  }
}

// ---------- 共享资源 ----------
const sphereGeo = new THREE.SphereGeometry(1, 14, 10);
const planeGeo = new THREE.PlaneGeometry(1, 1);
const trailGeo = new THREE.PlaneGeometry(0.5, 3.2).translate(0, -1.6, 0);
const glowSprite = (color, scale, opacity = 1) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(scale);
  s.userData.dm = true;
  return s;
};
let swordProto;
function projSword() {
  if (!swordProto) swordProto = bake(makeSword(0.55, 0x40c8ff));
  return swordProto.clone();
}
let goldSwordProto;
function goldSword() {
  if (!goldSwordProto) goldSwordProto = bake(makeSword(0.55, 0xffc040, { blade: 0xfff4c8, spine: 0xffe080 }));
  return goldSwordProto.clone();
}
let rockProto;
function rockMesh() {
  if (!rockProto) {
    const g = new THREE.Group();
    part(new THREE.DodecahedronGeometry(1, 0), toon(0x9a7a5a), { parent: g, outline: 0.05 });
    part(new THREE.DodecahedronGeometry(0.55, 0), toon(0x7a6048), { parent: g, pos: [0.55, 0.35, 0.2], outline: 0.04 });
    part(new THREE.DodecahedronGeometry(0.45, 0), toon(0xb08a62), { parent: g, pos: [-0.5, 0.3, -0.3], outline: 0.04 });
    part(new THREE.CylinderGeometry(0.9, 1, 0.3, 7), toon(0x7aa85a), { parent: g, pos: [0, 0.8, 0], outline: 0.04 });
    rockProto = bake(g, { flat: true });
  }
  return rockProto.clone();
}
let sealProto;
function sealMesh() {
  if (!sealProto) {
    const g = new THREE.Group();
    part(new THREE.BoxGeometry(2, 0.7, 2), toon(0xc9963a), { parent: g, outline: 0.05 });
    part(new THREE.BoxGeometry(1.7, 0.25, 1.7), toon(0xe8b84a), { parent: g, pos: [0, 0.45, 0], outline: 0.04 });
    part(new THREE.CylinderGeometry(0.25, 0.35, 0.5, 8), toon(0xa8741a), { parent: g, pos: [0, 0.8, 0], outline: 0.04 });
    part(new THREE.SphereGeometry(0.4, 10, 8), toon(0xe8b84a), { parent: g, pos: [0, 1.2, 0], scale: [1, 0.8, 1.3], outline: 0.04 });
    sealProto = bake(g);
    // 印面“镇”字（朝上，镜头可见）
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#8a1a10'; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = '#ffd870'; x.lineWidth = 8; x.strokeRect(6, 6, 116, 116);
    x.fillStyle = '#ffe9a0'; x.font = 'bold 84px "STKaiti","KaiTi","楷体",serif';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('镇', 64, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    face.rotation.x = -Math.PI / 2;
    face.position.set(0, 0.585, 0.55);
    face.scale.setScalar(0.9);
    sealProto.add(face);
  }
  return sealProto.clone();
}
function iceSpike(len = 1.4) {
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), new THREE.MeshToonMaterial({ color: 0xcfeeff, emissive: 0x3a8ad0, emissiveIntensity: 0.45, transparent: true, opacity: 0.9 }));
  m.scale.set(0.5, len, 0.5);
  m.userData.dm = true; m.userData.dg = true;
  return m;
}
const leafMat = new THREE.MeshToonMaterial({ color: 0x4fb04a });
const leafMat2 = new THREE.MeshToonMaterial({ color: 0x7fd060 });
const vineSpikeGeo = new THREE.ConeGeometry(0.22, 1.6, 6);

function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.userData.dm) o.material?.dispose();
    if (o.userData.dg) o.geometry?.dispose();
  });
}

export class SkillSystem {
  constructor(scene, fx, monsters, hero, book) {
    this.scene = scene;
    this.fx = fx;
    this.monsters = monsters;
    this.hero = hero;
    this.book = book;
    this.list = [];
    this.cd = [];
    this.cdMax = [];
    this.current = 0;
    this.tasks = [];
    this.timers = [];
    this.pools = [];
    this.guardT = 0;
    this.gourdsOut = 0;
    this.dmgBonus = 1; // 主线成长带来的全伤害加成
    this.T = {}; // 天赋效果
    this.lowHp = false;
    this.rot = { elem: null, stacks: 0 };
    this.castCount = 0;
    this.leechAcc = 0;
    this.harmony = false;
    this.onHeal = null; // (n) => void
    monsters.on('wallHit', (w, m) => this.wallHit(w, m));
    monsters.on('nova', (m) => this.explosion(m.center(new THREE.Vector3()), 2.2, 60, SKILL_MAP.frost, { freeze: 1 }, { color: 0xbfe8ff, ring: 0x9fdcff }));
  }

  setHero(hero) {
    this.hero = hero;
    this.refresh();
  }

  /** 按出战配置重建法轮技能 */
  refresh() {
    if (!this.hero) return;
    this.list = this.book.loadout(this.hero.style).map((id) => SKILL_MAP[id]);
    this.cd = this.list.map(() => 0);
    this.cdMax = this.list.map((d) => d.cd);
    this.locked = this.list.map(() => 0);
    this.refreshHarmony();
    this.current = Math.min(this.current, this.list.length - 1);
  }

  /** 设置天赋效果 */
  setTalents(T) {
    this.T = T || {};
    this.refreshHarmony();
  }

  refreshHarmony() {
    this.harmony = new Set(this.list.map((d) => d.elem)).size >= 4;
  }

  /** 把天赋叠加到技能参数上 */
  applyTalents(def, p) {
    const T = this.T, e = def.elem;
    const cdCut = (T.cd_all || 0) + (T['cd_' + e] || 0) + (this.lowHp ? T.cdLow || 0 : 0);
    p.cd *= Math.max(0.35, 1 - cdCut) * (this.cdMul || 1);
    p.crit = (p.crit || 0) + (T.crit_all || 0) + (T['crit_' + e] || 0);
    const area = 1 + (T['area_' + e] || 0);
    if (p.r) p.r *= area;
    if (p.w) p.w *= area;
    if (T['ke_' + e]) p.keBonus = (p.keBonus || 0) + T['ke_' + e];
    if (T.proj_metal && e === 'metal' && p.n) p.n += T.proj_metal * (def.id === 'swordrain' ? 4 : 1);
    if (T.chain && def.id === 'lightning') p.chain += T.chain;
    const dur = 1 + (T['dur_' + e] || 0);
    if (dur > 1) {
      if (p.root) p.root *= dur;
      if (p.freeze) p.freeze *= dur;
      if (p.stun) p.stun *= dur;
      if (p.slow) p.slow = [p.slow[0], p.slow[1] * dur];
    }
    if (e === 'fire') {
      if (T.burnAdd && !p.burn) p.burn = [T.burnAdd, 3];
      if (T.burnMul && p.burn) p.burn = [p.burn[0] * (1 + T.burnMul), p.burn[1]];
      if (T.spread) p.spread = true;
    }
    if (T.nova && e === 'water') p.nova = true;
    if (T.freezeOnSlow && p.slow && !p.freeze) p.freeze = T.freezeOnSlow;
    return p;
  }

  /** 天赋带来的伤害倍率 */
  dmgMul(elem) {
    const T = this.T;
    let k = this.dmgBonus * (this.autoK || 1) * (1 + (T.dmg_all || 0) + (T['dmg_' + elem] || 0));
    if (T.rotation) k *= 1 + this.rot.stacks * T.rotation;
    if (T.harmony && this.harmony) k *= 1 + T.harmony;
    return k;
  }

  ready(i = this.current) { return this.cd[i] <= 0 && !(this.locked?.[i] > 0); }

  /** 首领“封法”：锁住某个槽位若干秒 */
  lock(slot, t) { if (this.locked) this.locked[slot] = Math.max(this.locked[slot], t); }

  cast(target) {
    const i = this.current;
    if (!this.ready(i)) return false;
    const def = this.list[i];
    const p = this.applyTalents(def, this.book.params(def.id));
    this.cd[i] = p.cd;
    this.cdMax[i] = p.cd;
    this.hero.cast(def.anim, target);
    // 五行轮转：换五行施法叠层
    if (this.T.rotation) this.rot = def.elem !== this.rot.elem ? { elem: def.elem, stacks: Math.min(5, this.rot.stacks + 1) } : { elem: def.elem, stacks: 0 };
    this.fire(def, p, target.clone());
    const T = this.T;
    // 再施放：万剑朝宗 / 一气化三清
    const echo = (T.echo_all || 0) + (T['echo_' + def.elem] || 0);
    if (echo && Math.random() < echo) {
      this.after(0.3, () => this.run(def, p, target.clone(), { rep: true }));
      this.fx.number(this.hero.getChestPos(new THREE.Vector3()).setY(3.6), '再施放', 'warn');
    }
    // 潮生潮落：水系冷却重置
    if (def.elem === 'water' && T.reset_water && Math.random() < T.reset_water) this.cd[i] = 0;
    // 泰山压顶：土系额外落石
    if (def.elem === 'earth' && T.extraRock && Math.random() < T.extraRock) {
      const rp = this.applyTalents(SKILL_MAP.rock, this.book.params('rock'));
      this.after(0.25, () => this.dropRock(SKILL_MAP.rock, rp, target.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2))));
    }
    // 震卦天雷：每施法若干次自动劈最强敌人
    this.castCount++;
    if (T.thunderEvery && this.castCount % Math.round(T.thunderEvery) === 0) {
      const M = this.monsters;
      const tgt = (M.boss && !M.boss.dead && M.boss.state !== 'enter') ? M.boss : M.list.filter((m) => !m.dead).sort((a, b) => b.hp - a.hp)[0];
      if (tgt) {
        const lp = this.applyTalents(SKILL_MAP.lightning, this.book.params('lightning'));
        this.after(0.2, () => this.sk_lightning(SKILL_MAP.lightning, { ...lp, dmg: lp.dmg * 1.5 }, tgt.root.position.clone()));
      }
    }
    this.book.addXp(def.id, 1);
    return true;
  }

  /** 处理“一次落下多个”（multi）与“再施放”（repeat），然后执行技能本体 */
  fire(def, p, target, flags = {}) {
    if (p.multi && !flags.multi) {
      for (let k = 0; k < p.multi.k; k++) {
        const t = k === 0 ? target.clone() : target.clone().add(_v.set(rnd(-1, 1), 0, rnd(-1, 1)).normalize().multiplyScalar(rnd(0.4, 1) * p.multi.spread));
        this.after(k * 0.09, () => this.run(def, p, t, { multi: true }));
      }
    } else this.run(def, p, target, flags);
    if (p.repeat && !flags.rep && !flags.multi) {
      const gap = { vine: p.root || 1, frost: 0.8, swordrain: 0.6, lotus: (p.delay || 1) + 0.3, gourd: 1.2, wave: 0.5 }[def.id] ?? 0.3;
      for (let r = 1; r <= p.repeat; r++) this.after(gap * r, () => this.run(def, p, target, { rep: true }));
    }
  }

  run(def, p, target, flags) {
    const fn = this['sk_' + def.id];
    if (fn) fn.call(this, def, p, target, flags);
  }

  after(t, fn) { this.timers.push({ t, fn }); }

  task(obj) { obj.t = 0; this.tasks.push(obj); return obj; }

  // ================= 通用：命中、爆炸、持续区域、溅射 =================
  /** 对单个魔怪造成五行伤害并施加状态 */
  hit(m, dmg, def, p, extra = {}) {
    const M = this.monsters;
    if (m.dead) return;
    M.damage(m, dmg * this.dmgMul(def.elem), { elem: def.elem, src: def.id, critRate: p.crit, critMul: 2 + (this.T.critDmg || 0), keBonus: p.keBonus, knock: extra.knock, quiet: extra.quiet });
    // 春风化雨：木系命中回复
    if (this.T.leech_wood && def.elem === 'wood') {
      this.leechAcc += this.T.leech_wood;
      if (this.leechAcc >= 1) { const n = Math.floor(this.leechAcc); this.leechAcc -= n; this.onHeal?.(n); }
    }
    if (!extra.noStatus) {
      M.applyStatus(m, {
        slow: p.slow, stun: p.stun, freeze: p.freeze, root: p.root, vuln: p.vuln, nova: p.nova, spread: p.spread, src: def.id,
        burn: p.burn,
      }, def.elem === 'wood' ? 'wood' : 'fire');
    }
    if (p.leech && !extra.noLeech) this.onHeal?.(p.leech);
  }

  /** 圆形爆炸 */
  explosion(pos, r, dmg, def, p, o = {}) {
    const M = this.monsters;
    const E = ELEMENTS[def.elem];
    const c = pos.clone().setY(0.3);
    this.fx.spark(c, o.sparks ?? 30, { color: o.color ?? E.hex, speed: 6 + r * 1.5, size: 0.55, up: 2, gravity: 6, life: 0.55 });
    this.fx.spark(c, 12, { color: E.glow, speed: 4, size: 0.4, up: 3, gravity: 4 });
    this.fx.ring(c, { color: o.ring ?? E.hex, from: 0.4, to: r * 2.3, life: 0.4 });
    if (o.shake !== 0) this.fx.shake(o.shake ?? 0.25);
    M.breakShots(c, r);
    const hits = M.inRadius(c, r);
    for (const m of hits) {
      let knock;
      if (o.knock) {
        knock = _v2.subVectors(m.root.position, c).setY(0);
        const d = knock.length();
        knock.normalize().multiplyScalar(o.knock * (1 - Math.min(1, d / (r + 1))));
        knock.z -= o.knock * 0.3;
        knock = knock.clone();
      }
      this.hit(m, dmg, def, o.status || p, { knock });
    }
    return hits;
  }

  /** 落地后的通用附加：持续区域、溅射 */
  aftermath(def, p, pos) {
    if (p.field) this.field(def, p, pos, p.field);
    if (p.scatter) this.scatter(def, p, pos, p.scatter);
  }

  /** 持续伤害区域（电场、焦土、冰面、莲火…） */
  field(def, p, pos, f, r = (p.r || 2) * 0.9) {
    const E = ELEMENTS[def.elem];
    const mat = new THREE.MeshBasicMaterial({ map: radialTexture(), color: E.hex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const disk = new THREE.Mesh(planeGeo, mat);
    disk.rotation.x = -Math.PI / 2;
    disk.position.set(pos.x, 0.07, pos.z);
    disk.scale.setScalar(r * 2.4);
    disk.renderOrder = 2;
    this.scene.add(disk);
    let tick = 0;
    const dmg = (p.dmg || 40) * f.dmgK;
    const status = { ...p, slow: p.slow || (def.elem === 'water' ? [0.4, 0.6] : null), stun: 0, freeze: 0, root: 0, leech: 0 };
    this.task({
      update: (dt, t) => {
        const k = Math.min(1, t * 5) * Math.min(1, (f.dur - t) / 0.4);
        mat.opacity = 0.55 * k + Math.sin(t * 12) * 0.05;
        tick -= dt;
        if (tick <= 0) {
          tick = f.tick;
          for (const m of this.monsters.inRadius(pos, r)) this.hit(m, dmg, def, status, { quiet: true, noLeech: true });
          if (def.id === 'lightning') {
            const a = rnd(0, Math.PI * 2), rr = rnd(0, r);
            const q = pos.clone().add(_v.set(Math.cos(a) * rr, 0.1, Math.sin(a) * rr));
            this.bolt(q.clone().setY(2.5), q, 0.05, 0);
          }
        }
        if (Math.random() < dt * 14) {
          const a = rnd(0, Math.PI * 2), rr = Math.sqrt(Math.random()) * r;
          this.fx.glow.emit(_v.set(pos.x + Math.cos(a) * rr, 0.15, pos.z + Math.sin(a) * rr), _v2.set(0, rnd(0.6, 1.8), 0), { color: E.hex, life: 0.5, size: 0.4, alpha: 0.85 });
        }
        return t >= f.dur;
      },
      end: () => { this.scene.remove(disk); mat.dispose(); },
    });
  }

  /** 溅射：向周围抛出若干小弹，各自小范围爆炸 */
  scatter(def, p, pos, s) {
    const E = ELEMENTS[def.elem];
    for (let i = 0; i < s.k; i++) {
      const a = (i / s.k) * Math.PI * 2 + rnd(-0.3, 0.3);
      const to = pos.clone().add(_v.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar(rnd(0.6, 1) * s.r));
      this.lob(pos.clone().setY(0.6), to, E.hex, 0.35, 0.35 + rnd(0, 0.1), 1.8, (q) => {
        this.explosion(q, 1.1, (p.dmg || 40) * s.dmgK, def, { ...p, burn: p.burn, stun: 0, freeze: 0, root: 0 }, { sparks: 10, shake: 0 });
      });
    }
  }

  /** 抛物线飞行的光球，落地回调 */
  lob(from, to, color, size, dur, arc, onLand) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    core.userData.dm = true;
    core.scale.setScalar(size * 0.55);
    g.add(core, glowSprite(color, size * 4));
    g.position.copy(from);
    this.scene.add(g);
    this.task({
      update: (dt, t) => {
        const k = Math.min(1, t / dur);
        g.position.lerpVectors(from, to, k);
        g.position.y += Math.sin(Math.PI * k) * arc;
        if (Math.random() < 0.6) this.fx.trail(g.position, { color, life: 0.25, size: size * 2 });
        if (k >= 1) { onLand(to.clone()); return true; }
        return false;
      },
      end: () => { this.scene.remove(g); disposeTree(g); },
    });
  }

  /** 牵引：把范围内魔怪拉向中心 */
  pull(pos, r, strength, dt) {
    for (const m of this.monsters.inRadius(pos, r)) {
      if (m.type === 'boss' || m.st.rootT > 0) continue;
      _v.subVectors(pos, m.root.position).setY(0);
      const d = _v.length();
      if (d > 0.4) m.root.position.addScaledVector(_v.normalize(), Math.min(d - 0.4, strength * dt));
    }
  }

  guard(t) {
    this.guardT = Math.max(this.guardT, t);
  }

  // ================= 金 =================
  /** 飞剑术 */
  sk_sword(def, p, target) {
    const hp = this.hero.root.position;
    const base = Math.atan2(target.x - hp.x, target.z - hp.z);
    const n = p.giant ? 1 : p.n;
    for (let i = 0; i < n; i++) {
      const start = this.hero.getHaloSwordPos(i % 3, new THREE.Vector3());
      const ang = base + (i - (n - 1) / 2) * (p.spread || 0.11) * (n > 5 ? 0.7 : 1);
      const dir = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang));
      const g = new THREE.Group();
      const sw = projSword();
      sw.rotation.x = Math.PI / 2;
      g.add(sw);
      const tr = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ map: trailTex(), color: 0x6fe8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      tr.userData.dm = true;
      tr.rotation.x = Math.PI / 2;
      g.add(tr);
      if (p.giant) g.scale.setScalar(3);
      g.position.copy(start);
      this.scene.add(g);
      const hitR = p.giant ? 1.8 : 0.45;
      const st = { hit: new Set(), launched: false, back: false, y0: start.y, dist: 0, split: false };
      this.task({
        update: (dt, t) => {
          const tt = t - i * 0.04;
          if (tt < 0) return false;
          if (tt < 0.12) {
            g.position.y = st.y0 + tt * 4;
            g.lookAt(_v.copy(g.position).add(dir));
            return false;
          }
          // 灵犀：微微转向最近的魔怪
          if (p.home) {
            const tgt = this.monsters.nearest(_v.copy(g.position).addScaledVector(dir, 3), 4, st.hit);
            if (tgt) {
              _v2.subVectors(tgt.root.position, g.position).setY(0).normalize();
              dir.lerp(_v2, Math.min(1, dt * 4)).normalize();
            }
          }
          g.lookAt(_v.copy(g.position).add(dir));
          const step = (p.speed || 34) * dt;
          g.position.addScaledVector(dir, step);
          st.dist += step;
          g.position.y += (1.2 - g.position.y) * Math.min(1, dt * 10);
          if (Math.random() < 0.8) this.fx.trail(g.position, { color: 0x7fe8ff, life: 0.25, size: p.giant ? 1.6 : 0.6 });
          for (const m of this.monsters.list) {
            if (m.dead || st.hit.has(m)) continue;
            const dx = m.root.position.x - g.position.x, dz = m.root.position.z - g.position.z;
            const r = m.radius + hitR;
            if (dx * dx + dz * dz < r * r) {
              st.hit.add(m);
              this.hit(m, p.dmg, def, p, { knock: _v2.copy(dir).multiplyScalar(p.knock || 2).clone() });
              this.fx.spark(m.center(_v), 10, { color: 0xbff8ff, speed: 6, size: 0.35 });
              if (p.scatter && !st.split) { st.split = true; this.swordQi(def, p, m.root.position, dir); }
            }
          }
          this.monsters.breakShots(g.position, hitR + 0.2);
          if (st.dist > 34 || Math.abs(g.position.x) > 14) {
            if (p.back && !st.back) { st.back = true; st.dist = 0; dir.multiplyScalar(-1); st.hit.clear(); return false; }
            return true;
          }
          return false;
        },
        end: () => { this.scene.remove(g); disposeTree(g); },
      });
    }
    this.fx.spark(this.hero.halo.getWorldPosition(_v2), 16, { color: 0x9ff4ff, speed: 3, size: 0.35 });
  }

  /** 剑气：向两侧斜飞的短程光刃 */
  swordQi(def, p, from, dir) {
    for (const sd of [-1, 1]) {
      const d = dir.clone().applyAxisAngle(UP, sd * 0.6);
      const to = from.clone().addScaledVector(d, p.scatter.r);
      this.lob(from.clone().setY(1), to, 0xbff8ff, 0.3, 0.2, 0.2, (q) => this.explosion(q, 1.0, p.dmg * p.scatter.dmgK, def, { ...p, scatter: null }, { sparks: 8, shake: 0 }));
    }
  }

  /** 万剑诀：剑雨自天而落 */
  sk_swordrain(def, p, target) {
    const n = Math.round(p.n);
    this.fx.ring(target, { color: 0xffe080, from: p.r * 2, to: p.r * 2.2, life: p.dur + 0.4, opacity: 0.8 });
    for (let i = 0; i < n; i++) {
      const t0 = (i / n) * p.dur;
      const a = rnd(0, Math.PI * 2), rr = Math.sqrt(Math.random()) * p.r;
      const land = target.clone().add(_v.set(Math.cos(a) * rr, 0, Math.sin(a) * rr));
      this.after(t0, () => this.fallingSword(def, p, land, 1, 0.8, p.dmg));
    }
    if (p.burst) this.after(p.dur + 0.15, () => this.fallingSword(def, p, target, 3.2, p.r * 0.8, p.burst, true));
  }

  fallingSword(def, p, land, scale, hitR, dmg, big = false) {
    const g = goldSword();
    g.rotation.z = Math.PI; // 剑尖朝下
    g.rotation.y = rnd(0, Math.PI);
    g.scale.setScalar(scale);
    g.position.set(land.x + rnd(-0.5, 0.5), 9 + scale * 2, land.z - 1.5);
    this.scene.add(g);
    const from = g.position.clone();
    const to = new THREE.Vector3(land.x, 0.6 * scale, land.z);
    let landed = false;
    this.task({
      update: (dt, t) => {
        if (!landed) {
          const k = Math.min(1, t / 0.22);
          g.position.lerpVectors(from, to, k * k);
          if (k >= 1) {
            landed = true;
            this.fx.spark(to.clone().setY(0.3), big ? 40 : 8, { color: 0xffe080, speed: big ? 9 : 4, size: 0.4, up: 2, gravity: 8 });
            if (big) { this.fx.ring(to, { color: 0xffd060, from: 1, to: hitR * 3, life: 0.5 }); this.fx.shake(0.5); }
            this.monsters.breakShots(to, hitR);
            for (const m of this.monsters.inRadius(to, hitR)) this.hit(m, dmg, def, p, { quiet: !big });
          }
          return false;
        }
        const k = (t - 0.22) / 0.35;
        g.scale.setScalar(scale * Math.max(0.01, 1 - k * k));
        return k >= 1;
      },
      end: () => this.scene.remove(g),
    });
  }

  /** 诛邪剑阵：回旋飞剑持续绞杀 */
  sk_swordring(def, p, target) {
    const g = new THREE.Group();
    const n = Math.round(p.n);
    const follow = !!p.guardRing;
    const r = follow ? Math.max(2.4, p.r) : p.r;
    for (let i = 0; i < n; i++) {
      const pv = new THREE.Group();
      pv.rotation.y = (i / n) * Math.PI * 2;
      const sw = goldSword();
      sw.position.set(r, 0, 0);
      sw.rotation.set(Math.PI / 2, 0, 0); // 剑尖沿切线
      pv.add(sw);
      g.add(pv);
    }
    const circle = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: ringTexture(), color: 0xffd860, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    circle.userData.dm = true;
    circle.rotation.x = -Math.PI / 2;
    circle.position.y = -0.9;
    circle.scale.setScalar(r * 2.4);
    g.add(circle);
    const center = () => (follow ? _v2.set(this.hero.root.position.x, 0, HERO_Z - 1.2) : target);
    g.position.copy(center()).setY(1);
    this.scene.add(g);
    let tick = 0;
    const dur = p.dur;
    this.task({
      update: (dt, t) => {
        const c = center();
        g.position.set(c.x, 1, c.z);
        g.rotation.y += dt * (6 / Math.max(0.3, p.tick / 0.35));
        const k = Math.min(1, t * 5);
        g.scale.setScalar(k);
        if (p.pull) this.pull(c, r + 1.5, p.pull, dt);
        tick -= dt;
        if (tick <= 0) {
          tick = p.tick;
          for (const m of this.monsters.inRadius(c, r + 0.4)) this.hit(m, p.dmg, def, p, { quiet: true });
          this.monsters.breakShots(c, r + 0.4);
        }
        return t >= dur;
      },
      end: () => {
        if (p.burst) this.explosion(center().clone(), r + 1, p.burst, def, { ...p, slow: null }, { color: 0xffe080 });
        this.scene.remove(g);
        disposeTree(g);
      },
    });
  }

  // ================= 木 =================
  /** 闪电术 */
  sk_lightning(def, p, target) {
    const M = this.monsters;
    const first = M.nearest(target, 1.8);
    const hitPos = first ? first.center(new THREE.Vector3()) : target.clone().setY(0.2);
    this.fx.spark(this.hero.getHandPos(_v), 10, { color: 0xbfe8ff, speed: 3, size: 0.35 });
    this.bolt(new THREE.Vector3(hitPos.x + rnd(-1.5, 1.5), 16, hitPos.z - 5), hitPos, 0.13, 3);
    this.fx.ring(_v.set(hitPos.x, 0, hitPos.z), { color: 0x7fd0ff, from: 0.4, to: 3 * p.r, life: 0.35 });
    this.fx.spark(hitPos, 26, { color: 0xbfe8ff, speed: 8, size: 0.4, up: 2, gravity: 8 });
    this.fx.flash(hitPos, 0x9fd8ff, 90, 0.2);
    this.fx.shake(0.18);
    M.breakShots(hitPos, 1.4 * p.r);
    this.igniteAt(hitPos, 0.8);
    for (const m of M.inRadius(hitPos, p.r)) if (m !== first) this.hit(m, p.dmg * 0.5, def, p);
    if (p.field) this.field(def, p, hitPos.clone().setY(0), p.field, 1.8);
    if (!first) return;
    this.hit(first, p.dmg, def, p);
    const hit = new Set([first]);
    let from = first;
    for (let k = 0; k < Math.round(p.chain); k++) {
      const nx = M.nearest(from.root.position, p.chainR, hit);
      if (!nx) break;
      hit.add(nx);
      this.bolt(from.center(new THREE.Vector3()), nx.center(new THREE.Vector3()), 0.08, 1, 0.07 * (k + 1));
      const mul = p.nofall ? 1 : Math.max(0.3, 0.6 - k * 0.15);
      this.after(0.07 * (k + 1), () => {
        this.hit(nx, p.dmg * mul, def, p);
        this.fx.spark(nx.center(_v), 10, { color: 0xbfe8ff, speed: 5, size: 0.35 });
      });
      from = nx;
    }
  }

  bolt(a, b, radius, branches = 0, delay = 0) {
    const pts = [];
    const n = Math.max(6, Math.round(a.distanceTo(b) / 1.2));
    for (let i = 0; i <= n; i++) {
      const q = new THREE.Vector3().lerpVectors(a, b, i / n);
      if (i > 0 && i < n) {
        const j = (1 - Math.abs(i / n - 0.5) * 1.2) * 0.9;
        q.x += rnd(-j, j); q.z += rnd(-j, j) * 0.6; q.y += rnd(-j, j) * 0.4;
      }
      pts.push(q);
    }
    const curve = new PolyCurve(pts);
    const segs = n * 3;
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
    const glow = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius * 3.2, 6), new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    core.userData.dm = core.userData.dg = glow.userData.dm = glow.userData.dg = true;
    const g = new THREE.Group();
    g.add(glow, core);
    g.visible = delay <= 0;
    this.scene.add(g);
    this.task({
      update: (dt, t) => {
        const tt = t - delay;
        if (tt < 0) return false;
        g.visible = Math.random() > 0.15 || tt < 0.05;
        const k = 1 - tt / 0.28;
        glow.material.opacity = 0.55 * k;
        core.material.opacity = Math.min(1, k * 1.5);
        return tt >= 0.28;
      },
      end: () => { this.scene.remove(g); disposeTree(g); },
    });
    for (let k = 0; k < branches; k++) {
      const s = pts[Math.floor(rnd(1, n - 1))];
      this.bolt(s, s.clone().add(_v.set(rnd(-2.5, 2.5), rnd(-2.5, -0.5), rnd(-1.5, 1.5))), radius * 0.5, 0, delay);
    }
  }

  /** 青藤缚：青藤破土缠缚 */
  sk_vine(def, p, target) {
    const g = new THREE.Group();
    g.position.set(target.x, 0, target.z);
    const n = 9 + Math.round(p.r * 3);
    const spikes = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(-0.2, 0.2);
      const rr = p.r * rnd(0.3, 1);
      const sp = new THREE.Mesh(vineSpikeGeo, Math.random() < 0.5 ? leafMat : leafMat2);
      sp.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
      sp.rotation.set(rnd(-0.4, 0.4), 0, rnd(-0.4, 0.4));
      sp.userData.h = rnd(0.6, 1.2) * (p.big ? 1.6 : 1);
      sp.scale.set(1, 0.01, 1);
      g.add(sp);
      spikes.push(sp);
    }
    this.scene.add(g);
    this.fx.ring(target, { color: 0x6fe060, from: 0.5, to: p.r * 2.4, life: 0.4 });
    this.fx.spark(target.clone().setY(0.3), 24, { color: 0x9fff80, speed: 5, size: 0.4, up: 3, gravity: 6 });
    for (const m of this.monsters.inRadius(target, p.r)) this.hit(m, p.dmg, def, p);
    const dur = Math.max(1.2, p.root);
    this.task({
      update: (dt, t) => {
        for (const sp of spikes) {
          const grow = Math.min(1, t * 6);
          const fade = Math.min(1, (dur - t) / 0.4);
          sp.scale.set(1, sp.userData.h * grow * fade + 0.01, 1);
          sp.position.y = (sp.userData.h * 0.8 * grow * fade) / 2;
        }
        if (p.pull) this.pull(target, p.r + 1, p.pull, dt);
        return t >= dur;
      },
      end: () => this.scene.remove(g),
    });
  }

  /** 回春术：种下青木灵根 */
  sk_bloom(def, p, target) {
    const g = new THREE.Group();
    g.position.set(target.x, 0, target.z);
    const s = p.big ? 2 : 1;
    part(new THREE.CylinderGeometry(0.12, 0.2, 1.4, 7), toon(0x7a4b2a), { parent: g, pos: [0, 0.7, 0] });
    for (const [x, y, z, r, c] of [[0, 1.6, 0, 0.7, 0x5fc85a], [0.45, 1.3, 0.2, 0.45, 0x7fd86a], [-0.4, 1.35, -0.15, 0.5, 0x4fb04a], [0.1, 2.0, -0.1, 0.42, 0x8fe07a]]) {
      part(new THREE.IcosahedronGeometry(r, 1), toon(c), { parent: g, pos: [x, y, z], outline: 0.04 });
    }
    for (let i = 0; i < 5; i++) part(new THREE.SphereGeometry(0.09, 6, 5), toon(0xffb0d0), { parent: g, pos: [rnd(-0.6, 0.6), rnd(1.3, 2.1), rnd(-0.5, 0.5)], outline: false });
    g.scale.setScalar(0.01);
    g.traverse((o) => { if (o.isMesh) { o.userData.dg = true; if (!o.material.isShaderMaterial) o.userData.dm = true; } });
    this.scene.add(g);
    this.onHeal?.(Math.round(p.heal));
    if (p.guard) this.guard(p.guard);
    this.fx.spark(this.hero.getChestPos(_v), 20, { color: 0x9fff9a, speed: 3, size: 0.4, up: 2 });
    let tick = p.tick;
    this.task({
      update: (dt, t) => {
        g.scale.setScalar(s * Math.min(1, t * 3) * (1 + Math.sin(t * 4) * 0.03));
        g.rotation.y += dt * 0.5;
        tick -= dt;
        if (tick <= 0) {
          tick = p.tick;
          this.onHeal?.(Math.round(p.pulse));
          this.fx.ring(target, { color: 0x7fff70, from: 0.5, to: p.r * 2.3, life: 0.5 });
          for (const m of this.monsters.inRadius(target, p.r)) this.hit(m, p.dmg, def, { ...p, leech: 0 }, { quiet: true });
          if (p.shots) this.monsters.breakShots(target, p.r);
          // 灵光飞向剑客
          this.lob(target.clone().setY(1.6), this.hero.getChestPos(new THREE.Vector3()), 0x9fff9a, 0.25, 0.4, 1.2, () => {});
        }
        return t >= p.dur;
      },
      end: () => {
        if (p.burst) this.explosion(target, p.r + 0.6, p.burst, def, { ...p, leech: 0 }, {});
        this.fx.spark(target.clone().setY(1.2), 20, { color: 0xb0ffb0, speed: 3, size: 0.4 });
        this.scene.remove(g);
        disposeTree(g);
      },
    });
  }

  // ================= 水 =================
  /** 冰锥术 */
  sk_icicle(def, p, target) {
    const hand = this.hero.getHandPos(new THREE.Vector3());
    const n = Math.round(p.n);
    const base = Math.atan2(target.x - hand.x, target.z - hand.z);
    const dist = Math.hypot(target.x - hand.x, target.z - hand.z);
    for (let i = 0; i < n; i++) {
      const ang = base + (i - (n - 1) / 2) * 0.12;
      const dir = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang));
      const spike = iceSpike(p.big ? 2.6 : 1.5);
      if (p.big) spike.scale.multiplyScalar(1.6);
      spike.position.copy(hand);
      this.scene.add(spike);
      spike.quaternion.setFromUnitVectors(UP, dir.clone().setY(-0.08).normalize());
      const hit = new Set();
      let traveled = 0;
      const maxDist = p.pierce ? 34 : dist + 0.5;
      const shatter = (pos, primary) => {
        const splash = p.dmg * 0.45 * (1 + (p.splashK || 0));
        this.fx.spark(pos.clone().setY(0.8), 20, { color: 0xcff0ff, speed: 6, size: 0.35, gravity: 8 });
        this.fx.ring(pos, { color: 0x9fdcff, from: 0.3, to: p.r * 2.2, life: 0.3 });
        for (const m of this.monsters.inRadius(pos, p.r)) if (m !== primary) this.hit(m, splash, def, p, { quiet: true });
        this.monsters.breakShots(pos, p.r);
        if (p.field) this.field(def, p, pos.clone().setY(0), p.field, p.r);
      };
      this.task({
        update: (dt, t) => {
          if (t < i * 0.05) return false;
          const step = (p.speed || 30) * dt;
          spike.position.addScaledVector(dir, step);
          spike.position.y += (1.0 - spike.position.y) * Math.min(1, dt * 8);
          traveled += step;
          if (Math.random() < 0.7) this.fx.trail(spike.position, { color: 0xbfe8ff, life: 0.25, size: 0.5 });
          for (const m of this.monsters.list) {
            if (m.dead || hit.has(m)) continue;
            const dx = m.root.position.x - spike.position.x, dz = m.root.position.z - spike.position.z;
            if (dx * dx + dz * dz < (m.radius + 0.4) ** 2) {
              hit.add(m);
              this.hit(m, p.dmg, def, p);
              if (!p.pierce) { shatter(spike.position.clone(), m); return true; }
              this.fx.spark(m.center(_v), 8, { color: 0xcff0ff, speed: 4, size: 0.3 });
            }
          }
          this.monsters.breakShots(spike.position, 0.5);
          if (traveled >= maxDist) { shatter(spike.position.clone(), null); return true; }
          return false;
        },
        end: () => { this.scene.remove(spike); disposeTree(spike); },
      });
    }
  }

  /** 玄冰封：一片冰封 */
  sk_frost(def, p, target) {
    const g = new THREE.Group();
    g.position.set(target.x, 0, target.z);
    const n = 8 + Math.round(p.r * 4);
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), rr = Math.sqrt(Math.random()) * p.r;
      const sp = iceSpike(rnd(0.8, 1.8));
      sp.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
      sp.rotation.set(rnd(-0.4, 0.4), rnd(0, 3), rnd(-0.4, 0.4));
      sp.userData.s = sp.scale.clone();
      sp.scale.multiplyScalar(0.01);
      g.add(sp);
    }
    this.scene.add(g);
    this.fx.ring(target, { color: 0xbfe8ff, from: p.r * 2.4, to: p.r * 2.4, life: p.freeze + 0.5, opacity: 0.5, tex: radialTexture() });
    this.fx.ring(target, { color: 0x9fdcff, from: 0.5, to: p.r * 2.6, life: 0.4 });
    let applied = false;
    const dur = p.freeze + 0.3;
    this.task({
      update: (dt, t) => {
        const grow = Math.min(1, t * 5), fade = Math.min(1, (dur - t) / 0.3);
        g.children.forEach((sp) => sp.scale.copy(sp.userData.s).multiplyScalar(Math.max(0.01, grow * fade)));
        if (!applied && t > 0.2) {
          applied = true;
          this.fx.shake(0.25);
          this.fx.spark(target.clone().setY(0.5), 30, { color: 0xe0f6ff, speed: 6, size: 0.4, up: 2, gravity: 4 });
          for (const m of this.monsters.inRadius(target, p.r)) this.hit(m, p.dmg, def, p);
          if (p.shots) this.monsters.breakShots(target, p.r + 1);
          if (p.guard) this.guard(p.guard);
        }
        return t >= dur;
      },
      end: () => {
        if (p.burst) this.explosion(target, p.r + 0.5, p.burst, def, { ...p, freeze: 0 }, { color: 0xcff0ff });
        this.scene.remove(g);
        disposeTree(g);
      },
    });
  }

  /** 沧浪诀：巨浪向前推去 */
  sk_wave(def, p, target) {
    const cx = THREE.MathUtils.clamp(target.x, -2, 2);
    const w = p.w;
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ map: waveTex(), color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.4, 16, 1), mat);
    wall.userData.dm = wall.userData.dg = true;
    wall.position.y = 1.1;
    wall.rotation.x = -0.35;
    g.add(wall);
    const foam = glowSprite(0xcff0ff, 3, 0.6);
    foam.scale.set(w * 1.1, 1.4, 1);
    foam.position.y = 2.1;
    g.add(foam);
    g.position.set(cx, 0, DEF_LINE + 0.5);
    this.scene.add(g);
    const hit = new Set();
    const z0 = DEF_LINE + 0.5;
    const len = p.len;
    let tideAt = 0;
    this.fx.shake(0.3);
    this.task({
      update: (dt, t) => {
        const z = z0 - Math.min(len, t * p.speed);
        g.position.z = z;
        const k = Math.min(1, t * 4) * Math.min(1, (len - (z0 - z)) / 2 + 0.3);
        g.scale.set(1, Math.max(0.05, k), 1);
        mat.opacity = Math.min(1, k + 0.2);
        // 卷起魔怪向后推
        for (const m of this.monsters.list) {
          if (m.dead || m.type === 'boss') continue;
          const mp = m.root.position;
          if (Math.abs(mp.x - cx) < w / 2 + m.radius * 0.5 && mp.z > z - 0.8 && mp.z < z + 1.4) {
            if (!hit.has(m)) {
              hit.add(m);
              this.hit(m, p.dmg, def, p);
              m.atkPhase = null;
              this.monsters.showAlert(m, false);
            }
            if (m.st.freezeT <= 0) mp.z = Math.min(mp.z, z - 0.7);
          }
        }
        this.monsters.breakShots(_v.set(cx, 1, z), w / 2);
        for (let i = 0; i < 3; i++) this.fx.glow.emit(_v.set(cx + rnd(-w / 2, w / 2), rnd(1, 2.4), z + 0.3), _v2.set(0, rnd(0.5, 2), rnd(0.5, 2)), { color: 0xdff4ff, life: 0.5, size: 0.5, alpha: 0.8 });
        if (p.tide && z0 - z > tideAt) {
          tideAt += 3;
          this.field(def, { ...p, slow: [0.5, 0.6], stun: 0 }, new THREE.Vector3(cx, 0, z), { dur: 3, tick: 0.5, dmgK: 0.08 }, Math.min(3, w / 3));
        }
        return z0 - z >= len;
      },
      end: () => {
        this.scene.remove(g);
        disposeTree(g);
        if (p.back) this.after(0.1, () => this.sk_wave(def, { ...p, back: false }, target));
      },
    });
  }

  /** 醉仙壶（男剑客专属） */
  sk_gourd(def, p, target) {
    const from = this.hero.getGourdPos(new THREE.Vector3());
    this.gourdsOut++;
    this.hero.setGourdInHand(false);
    const g = makeGourd();
    g.scale.setScalar(1.5);
    g.position.copy(from);
    this.scene.add(g);
    const to = target.clone().setY(0.4);
    const dist = from.distanceTo(to);
    const life = 0.35 + dist * 0.018, arc = 2.5 + dist * 0.08;
    let phase = 'fly', back = null, t0 = 0;
    this.fx.spark(from, 8, { color: 0xffd080, speed: 3, size: 0.3 });
    this.task({
      update: (dt, t) => {
        if (phase === 'fly') {
          const k = Math.min(1, t / life);
          g.position.lerpVectors(from, to, k);
          g.position.y += Math.sin(Math.PI * k) * arc;
          g.rotation.x += dt * 14;
          g.rotation.z += dt * 5;
          if (Math.random() < 0.7) this.fx.trail(g.position, { color: 0xffc060, life: 0.3, size: 0.35, alpha: 0.7 });
          if (k >= 1) { this.splash(def, p, to.clone().setY(0)); phase = 'back'; back = g.position.clone(); t0 = t; }
          return false;
        }
        const k = Math.min(1, (t - t0) / 0.55);
        g.position.lerpVectors(back, this.hero.getHandPos(_v), k * k);
        g.position.y += Math.sin(Math.PI * k) * 1.8;
        g.rotation.x -= dt * 10;
        return k >= 1;
      },
      end: () => {
        this.scene.remove(g);
        this.gourdsOut = Math.max(0, this.gourdsOut - 1);
        if (!this.gourdsOut) this.hero.setGourdInHand(true);
      },
    });
  }

  splash(def, p, pos) {
    const M = this.monsters;
    const R = p.r;
    this.fx.spark(pos.clone().setY(0.6), 40, { color: 0xffc050, speed: 7, size: 0.4, up: 5, gravity: 14, life: 0.8, drag: 0.5 });
    this.fx.ring(pos, { color: 0xffb040, from: 0.5, to: R * 2.3, life: 0.4 });
    this.fx.shake(0.2);
    this.fx.number(pos.clone().setY(2.2), '醉', 'drunk big');
    M.breakShots(pos, R * 0.8);
    for (const m of M.inRadius(pos, 1.6)) this.hit(m, p.dmg, def, { ...p, burn: null }, { knock: _v.subVectors(m.root.position, pos).setY(0).normalize().multiplyScalar(3).clone() });
    for (const pl of this.pools) if (pl.burning && pl.pos.distanceTo(pos) < pl.r + 1) { pl.burnT = 0; }
    if (p.scatter) this.scatter(def, p, pos, p.scatter);
    const mat = new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, opacity: 0, depthWrite: false });
    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, 0.06, pos.z);
    mesh.renderOrder = 2;
    mesh.scale.setScalar(0.1);
    this.scene.add(mesh);
    this.pools.push({ mesh, pos: new THREE.Vector3(pos.x, 0, pos.z), r: R, t: 0, life: p.dur, burning: false, burnT: 0, tick: 0, p, def });
  }

  /** 雷、火落入酒池即点燃（水火相激） */
  igniteAt(pos, r) {
    for (const pl of this.pools) {
      if (pl.burning) continue;
      const dx = pl.pos.x - pos.x, dz = pl.pos.z - pos.z;
      if (dx * dx + dz * dz < (pl.r + r) ** 2) this.ignite(pl);
    }
  }

  ignite(pl) {
    pl.burning = true;
    pl.burnT = 0;
    pl.tick = 0;
    pl.mesh.material.map = fireTex();
    pl.mesh.material.blending = THREE.AdditiveBlending;
    pl.mesh.material.needsUpdate = true;
    const c = pl.pos.clone().setY(0.3);
    this.fx.spark(c, 70, { color: 0xff7a20, speed: 9, size: 0.8, up: 5, gravity: 3, life: 0.8 });
    this.fx.ring(c, { color: 0xff6010, from: 1, to: pl.r * 2.8, life: 0.5 });
    this.fx.flash(c, 0xff8030, 160, 0.4);
    this.fx.shake(0.5);
    this.fx.number(c.clone().setY(3), '水火相激', 'warn big');
    const fireDef = { ...pl.def, elem: 'fire', id: 'gourd' };
    for (const m of this.monsters.inRadius(pl.pos, pl.r + 0.3)) this.hit(m, pl.p.ignite, fireDef, { ...pl.p, stun: 0, burn: [20, 2] });
  }

  updatePools(dt, scroll) {
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const pl = this.pools[i];
      pl.t += dt;
      pl.pos.z += scroll * dt;
      pl.mesh.position.z = pl.pos.z;
      const m = pl.mesh.material;
      let done = false;
      if (!pl.burning) {
        const grow = Math.min(1, pl.t / 0.25);
        pl.mesh.scale.setScalar(pl.r * 2 * (0.4 + 0.6 * (1 - (1 - grow) ** 3)));
        m.opacity = Math.min(1, pl.t * 6) * Math.min(1, (pl.life - pl.t) / 0.8) * 0.85;
        m.rotation += dt * 0.2;
        for (const mo of this.monsters.inRadius(pl.pos, pl.r)) { mo.slowT = 0.25; mo.drunkT = 2.5; mo.drunkK = pl.p.drunkK || 0.3; }
        if (pl.p.autoIgnite && pl.t > 2) this.ignite(pl);
        done = pl.t >= pl.life;
      } else {
        pl.burnT += dt;
        pl.tick -= dt;
        m.opacity = Math.min(1, (3.2 - pl.burnT) / 0.6) * (0.75 + Math.sin(pl.burnT * 20) * 0.1);
        for (let k = 0; k < 4; k++) {
          const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * pl.r;
          this.fx.glow.emit(_v.set(pl.pos.x + Math.cos(a) * rr, 0.2, pl.pos.z + Math.sin(a) * rr), _v2.set(rnd(-0.3, 0.3), rnd(2, 4), rnd(-0.3, 0.3)),
            { color: Math.random() < 0.5 ? 0xff6a10 : 0xffc040, life: rnd(0.4, 0.7), size: rnd(0.5, 0.9), size1: 0.1, alpha: 0.9 });
        }
        if (pl.tick <= 0) {
          pl.tick = 0.5;
          for (const mo of this.monsters.inRadius(pl.pos, pl.r)) this.monsters.damage(mo, 32, { elem: 'fire', src: 'gourd', critRate: 0, quiet: true });
        }
        done = pl.burnT >= 3.2;
      }
      if (done) {
        this.scene.remove(pl.mesh);
        pl.mesh.material.dispose();
        this.pools.splice(i, 1);
      }
    }
  }

  // ================= 天师专属：镇妖符 =================
  sk_talisman(def, p, target) {
    const M = this.monsters;
    const n = Math.round(p.n);
    const picked = new Set();
    for (let i = 0; i < n; i++) {
      let m = M.nearest(target, 3 + i, picked);
      if (m) picked.add(m);
      const to = m ? m.center(new THREE.Vector3()) : target.clone().add(new THREE.Vector3((i - (n - 1) / 2) * 1.4, 0.8, 0));
      this.after(i * 0.08, () => this.throwTalisman(def, p, this.hero.getHandPos(new THREE.Vector3()), to, m, p.chain || 0));
    }
  }

  throwTalisman(def, p, from, to, target, chain) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: talismanTexture(), transparent: true }));
    sp.userData.dm = true;
    sp.scale.set(0.45, 0.9, 1);
    sp.position.copy(from);
    this.scene.add(sp);
    let stuck = false, t0 = 0;
    const dur = 0.22 + from.distanceTo(to) * 0.012;
    const boom = (pos) => {
      this.fx.flash(pos, 0xffd060, 120, 0.25);
      this.fx.ring(pos.clone().setY(0), { color: 0xffd060, from: 0.4, to: p.r * 2.4, life: 0.4 });
      this.fx.spark(pos, 30, { color: 0xffe080, speed: 7, size: 0.5, up: 2, gravity: 6 });
      this.explosion(pos.clone().setY(0), p.r, p.dmg, def, { ...p, stun: 0.4 }, { color: 0xffd060, shake: 0.3 });
      if (p.field) this.field(def, p, pos.clone().setY(0), p.field);
      if (p.thunder5) {
        for (let k = 0; k < 5; k++) {
          const q = pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 5, 0, (Math.random() - 0.5) * 4)).setY(0.3);
          this.after(k * 0.08, () => {
            this.bolt(new THREE.Vector3(q.x, 14, q.z - 4), q, 0.1, 1);
            for (const m of this.monsters.inRadius(q, 1.2)) this.hit(m, p.dmg * 0.4, { ...def, elem: 'wood' }, p);
          });
        }
      }
      if (chain > 0) {
        const nx = this.monsters.nearest(pos, 5, new Set(target ? [target] : []));
        if (nx) this.throwTalisman(def, p, pos.clone().setY(1.5), nx.center(new THREE.Vector3()), nx, chain - 1);
      }
    };
    this.task({
      update: (dt, t) => {
        if (!stuck) {
          const k = Math.min(1, t / dur);
          sp.position.lerpVectors(from, target && !target.dead ? target.center(_v) : to, k);
          sp.position.y += Math.sin(Math.PI * k) * 1.2;
          sp.material.rotation += dt * 12;
          if (Math.random() < 0.6) this.fx.trail(sp.position, { color: 0xffd060, life: 0.25, size: 0.4 });
          if (k >= 1) {
            stuck = true;
            t0 = t;
            sp.material.rotation = 0;
            if (target && !target.dead) {
              this.hit(target, p.dmg * 0.25, def, { ...p, stun: p.stun });
              this.fx.number(target.center(_v).setY(target.height + 0.4), '镇', 'warn');
            }
          }
          return false;
        }
        // 贴在魔怪身上，闪烁倒计时
        if (target && !target.dead) sp.position.copy(target.center(_v)).add(_v2.set(0, 0.2, 0.6));
        const left = p.delay - (t - t0);
        sp.material.color.setScalar(left < 0.4 && Math.sin(t * 40) > 0 ? 2 : 1);
        if (left <= 0 || (target && target.dead)) { boom(sp.position.clone()); return true; }
        return false;
      },
      end: () => { this.scene.remove(sp); sp.material.dispose(); },
    });
  }

  // ================= 火 =================
  /** 火球术 */
  sk_fireball(def, p, target) {
    const from = this.hero.getHandPos(new THREE.Vector3());
    const dist = from.distanceTo(target);
    const g = new THREE.Group();
    const core = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: 0xfff2b0 }));
    core.userData.dm = true;
    core.scale.setScalar(0.32);
    g.add(core, glowSprite(0xff8a2a, 2.2), glowSprite(0xffd040, 1.2));
    g.position.copy(from);
    this.scene.add(g);
    const to = target.clone().setY(0.3);
    const life = (0.25 + dist * 0.022) * (p.fast ? 0.55 : 1), arc = 1.5 + dist * 0.08;
    this.task({
      update: (dt, t) => {
        const k = Math.min(1, t / life);
        g.position.lerpVectors(from, to, k);
        g.position.y += Math.sin(Math.PI * k) * arc;
        g.scale.setScalar(1 + Math.sin(t * 30) * 0.08);
        this.fx.trail(g.position, { color: 0xff7a20, life: 0.35, size: 1.0 });
        if (k >= 1) {
          const c = to.clone().setY(0.2);
          this.fx.spark(c, 40, { color: 0xff7a20, speed: 10, size: 0.7, up: 3, gravity: 6, life: 0.6 });
          this.fx.puff(c, 10, { color: 0x6a5048, size: 1.8, speed: 2.5, alpha: 0.6, up: 2 });
          this.fx.scorch(c, p.r * 1.6);
          this.fx.flash(c, 0xff9040, 120, 0.3);
          this.igniteAt(c, p.r * 0.6);
          this.explosion(c, p.r, p.dmg, def, p, { color: 0xffa040, knock: p.knock, shake: 0.4 });
          this.aftermath(def, p, c.setY(0));
          return true;
        }
        return false;
      },
      end: () => { this.scene.remove(g); disposeTree(g); },
    });
    this.fx.spark(from, 12, { color: 0xffa040, speed: 3, size: 0.4 });
  }

  /** 火龙术：蜿蜒飞行的火龙 */
  sk_dragon(def, p, target) {
    const hand = this.hero.getHandPos(new THREE.Vector3());
    const n = Math.round(p.n);
    const base = Math.atan2(target.x - hand.x, target.z - hand.z);
    const size = p.big ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const ang = base + (i - (n - 1) / 2) * 0.22;
      const dir = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang));
      const side = new THREE.Vector3(dir.z, 0, -dir.x);
      const head = new THREE.Group();
      const core = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: 0xffe0a0 }));
      core.userData.dm = true;
      core.scale.set(0.4 * size, 0.35 * size, 0.6 * size);
      head.add(core, glowSprite(0xff5010, 3 * size), glowSprite(0xffc040, 1.6 * size));
      // 龙角
      for (const sd of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08 * size, 0.5 * size, 5), new THREE.MeshBasicMaterial({ color: 0xffd060 }));
        horn.userData.dm = horn.userData.dg = true;
        horn.position.set(sd * 0.2 * size, 0.3 * size, 0.1 * size);
        horn.rotation.set(-0.8, 0, sd * 0.4);
        head.add(horn);
      }
      head.position.copy(hand);
      this.scene.add(head);
      const hit = new Set();
      let back = false, dist = 0;
      const origin = hand.clone().setY(1.2);
      const path = new THREE.Vector3();
      const prev = new THREE.Vector3();
      this.task({
        update: (dt, t) => {
          if (t < i * 0.08) return false;
          dist += (p.speed || 16) * dt;
          const d = back ? p.len * 2 - dist : dist;
          path.copy(origin).addScaledVector(dir, d).addScaledVector(side, Math.sin(d * 0.45 + i) * 1.2);
          path.y = 1.2 + Math.sin(d * 0.6) * 0.3;
          prev.copy(head.position);
          head.position.copy(path);
          head.lookAt(_v.copy(path).add(_v2.subVectors(path, prev)));
          for (let k = 0; k < 3; k++) {
            this.fx.glow.emit(_v.copy(path).add(_v2.set(rnd(-0.3, 0.3), rnd(-0.2, 0.2), rnd(-0.3, 0.3)).multiplyScalar(size)), _v2.set(0, rnd(0.3, 1.2), 0), { color: k ? 0xff6a10 : 0xffc040, life: 0.45, size: 0.9 * size, size1: 0.2, alpha: 0.9 });
          }
          for (const m of this.monsters.list) {
            if (m.dead || hit.has(m)) continue;
            const dx = m.root.position.x - path.x, dz = m.root.position.z - path.z;
            if (dx * dx + dz * dz < (m.radius + p.w) ** 2) {
              hit.add(m);
              this.hit(m, p.dmg, def, p);
            }
          }
          if (p.shots) this.monsters.breakShots(path, p.w + 0.3);
          this.igniteAt(path, 0.5);
          if (!back && dist >= p.len) {
            if (p.burst) this.explosion(path.clone().setY(0), 2.4, p.burst, def, p, { color: 0xff7a20 });
            if (p.back) { back = true; hit.clear(); return false; }
            return true;
          }
          return back && dist >= p.len * 2;
        },
        end: () => { this.scene.remove(head); disposeTree(head); },
      });
    }
  }

  /** 红莲业火：红莲绽放 */
  sk_lotus(def, p, target) {
    const g = new THREE.Group();
    g.position.set(target.x, 0.1, target.z);
    const s = p.big ? 1.7 : 1;
    const petals = [];
    for (let layer = 0; layer < 2; layer++) {
      const k = layer ? 6 : 8;
      for (let i = 0; i < k; i++) {
        const pv = new THREE.Group();
        pv.rotation.y = (i / k) * Math.PI * 2 + layer * 0.3;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshToonMaterial({ color: layer ? 0xff7aa0 : 0xff3a5a, emissive: 0xff2040, emissiveIntensity: 0.35 }));
        petal.userData.dm = petal.userData.dg = true;
        petal.scale.set(0.35, 0.15, 0.9);
        petal.position.set(0, 0.2, 0.5 - layer * 0.15);
        pv.add(petal);
        pv.userData.layer = layer;
        g.add(pv);
        petals.push(pv);
      }
    }
    const pod = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: 0xffe070 }));
    pod.userData.dm = true;
    pod.scale.set(0.3, 0.18, 0.3);
    pod.position.y = 0.3;
    g.add(pod, glowSprite(0xff4030, 3));
    g.scale.setScalar(s);
    this.scene.add(g);
    const delay = p.delay;
    let bloomed = false;
    this.fx.ring(target, { color: 0xff4060, from: p.r * 2.2, to: p.r * 2.3, life: delay, opacity: 0.6 });
    this.task({
      update: (dt, t) => {
        const k = Math.min(1, t / delay);
        petals.forEach((pv) => { pv.rotation.x = -1.2 * (1 - k) + (pv.userData.layer ? -0.4 : -0.15) * k; });
        g.rotation.y += dt * (0.5 + k * 3);
        if (p.pull) this.pull(target, p.r + 1.5, p.pull, dt);
        if (Math.random() < 0.5) this.fx.glow.emit(_v.set(target.x + rnd(-0.5, 0.5), 0.3, target.z + rnd(-0.5, 0.5)), _v2.set(0, 2, 0), { color: 0xff6040, life: 0.5, size: 0.5 });
        if (!bloomed && t >= delay) {
          bloomed = true;
          this.fx.spark(target.clone().setY(0.5), 70, { color: 0xff3a3a, speed: 12, size: 0.8, up: 4, gravity: 4, life: 0.7 });
          this.fx.spark(target.clone().setY(0.5), 40, { color: 0xffc040, speed: 8, size: 0.6, up: 6, gravity: 3 });
          this.fx.flash(target, 0xff5040, 180, 0.4);
          this.fx.scorch(target, p.r * 1.8);
          this.igniteAt(target, p.r);
          this.explosion(target, p.r, p.dmg, def, p, { color: 0xff4060, ring: 0xff3050, shake: 0.6 });
          this.aftermath(def, p, target);
        }
        return t >= delay + 0.35;
      },
      end: () => { this.scene.remove(g); disposeTree(g); },
    });
  }

  // ================= 土 =================
  /** 落石术 */
  sk_rock(def, p, target) {
    const n = Math.round(p.n);
    for (let i = 0; i < n; i++) {
      const land = i === 0 ? target.clone() : target.clone().add(_v.set(rnd(-1.5, 1.5), 0, rnd(-1.5, 1.5)));
      this.after(i * 0.25, () => this.dropRock(def, p, land));
    }
  }

  dropRock(def, p, land) {
    const s = p.r * 0.55 * (p.big ? 1.3 : 1);
    const g = rockMesh();
    g.scale.setScalar(s);
    g.position.set(land.x, 14, land.z - 3);
    this.scene.add(g);
    this.fx.ring(land, { color: 0x000000, from: 0.2, to: p.r * 2, life: 0.45, opacity: 0.5, additive: false, tex: radialTexture() });
    const from = g.position.clone();
    const to = new THREE.Vector3(land.x, s * 0.8, land.z);
    let landed = false, roll = null;
    this.task({
      update: (dt, t) => {
        if (!landed) {
          const k = Math.min(1, t / 0.45);
          g.position.lerpVectors(from, to, k * k);
          g.rotation.x += dt * 6;
          if (k >= 1) {
            landed = true;
            this.fx.puff(land, 10, { color: 0x9a7a5a, size: 2, speed: 3, alpha: 0.6 });
            this.fx.scorch(land, p.r * 1.4);
            this.explosion(land, p.r, p.dmg, def, p, { color: 0xc8a070, shake: 0.45 * (p.big ? 2 : 1), knock: p.knock });
            this.aftermath(def, p, land);
            if (p.roll) roll = { hit: new Set(), dist: 0 };
          }
          return false;
        }
        if (roll) {
          // 滚石：向前（远离剑客方向）碾压
          const step = 9 * dt;
          g.position.z -= step;
          g.rotation.x -= step / s;
          roll.dist += step;
          for (const m of this.monsters.inRadius(g.position, s)) {
            if (roll.hit.has(m)) continue;
            roll.hit.add(m);
            this.hit(m, p.dmg * 0.6, def, p);
          }
          if (Math.random() < 0.5) this.fx.puff(_v.set(g.position.x, 0.2, g.position.z + s), 1, { color: 0x9a7a5a, size: 1 });
          if (roll.dist > 12) roll = null;
          return false;
        }
        g.scale.multiplyScalar(Math.max(0, 1 - dt * 4));
        return g.scale.x < 0.05;
      },
      end: () => this.scene.remove(g),
    });
  }

  /** 镇岳印 */
  sk_seal(def, p, target) {
    const g = sealMesh();
    const s = p.r * 0.75;
    g.scale.setScalar(s);
    g.position.set(target.x, 16, target.z - 2);
    g.rotation.y = rnd(-0.2, 0.2);
    this.scene.add(g);
    const from = g.position.clone();
    const to = new THREE.Vector3(target.x, 0.35 * s, target.z);
    const shadow = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ color: 0x2a1a0a, transparent: true, opacity: 0, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(target.x, 0.08, target.z);
    shadow.scale.setScalar(2 * s);
    this.scene.add(shadow);
    let landed = false;
    this.task({
      update: (dt, t) => {
        if (!landed) {
          const k = Math.min(1, t / 0.7);
          g.position.lerpVectors(from, to, k * k * k);
          shadow.material.opacity = 0.45 * k;
          if (p.pull) this.pull(target, p.r + 1.5, p.pull, dt);
          if (k >= 1) {
            landed = true;
            this.fx.shake(p.big ? 1.2 : 0.8);
            this.fx.flash(target, 0xffd080, 150, 0.35);
            this.fx.puff(target, 16, { color: 0xa88a62, size: 2.5, speed: 4, alpha: 0.6 });
            this.fx.ring(target, { color: 0xffd060, from: 1, to: p.r * 3.4, life: 0.55 });
            this.explosion(target, p.r, p.dmg, def, p, { color: 0xffc060, shake: 0 });
            if (p.allShots) for (const sh of this.monsters.shots) if (!sh.big) this.monsters.breakShots(sh.pos, 0.1);
            if (p.guard) this.guard(p.guard);
            for (let a = 1; a <= (p.after || 0); a++) {
              this.after(a * 0.45, () => this.explosion(target, p.r * 1.2, p.dmg * 0.35, def, { ...p, stun: 0.3 }, { color: 0xc8a070, shake: 0.3 }));
            }
          }
          return false;
        }
        const k = (t - 0.7) / 0.8;
        g.position.y = to.y - k * s * 0.8;
        shadow.material.opacity = 0.45 * (1 - k);
        return k >= 1;
      },
      end: () => { this.scene.remove(g); this.scene.remove(shadow); shadow.material.dispose(); },
    });
  }

  /** 岩壁术：升起挡路的岩壁 */
  sk_wall(def, p, target) {
    const z = THREE.MathUtils.clamp(target.z, -16, DEF_LINE - 1.5);
    const x = THREE.MathUtils.clamp(target.x, -3, 3);
    this.raiseWall(def, p, x, z, false);
  }

  raiseWall(def, p, x, z, rebuilt) {
    const hw = p.w / 2;
    const g = new THREE.Group();
    const cols = [0x9a7a5a, 0x8a6a4a, 0xae8a62];
    const k = Math.max(3, Math.round(p.w / 0.9));
    for (let i = 0; i < k; i++) {
      part(new THREE.DodecahedronGeometry(rnd(0.55, 0.8), 0), toon(cols[i % 3]), {
        parent: g, pos: [-hw + (i + 0.5) * (p.w / k), rnd(0.5, 0.9), rnd(-0.2, 0.2)], scale: [1, rnd(1.3, 1.9), 0.8], rot: [rnd(0, 3), rnd(0, 3), 0], outline: 0.04,
      });
    }
    const mesh = bake(g, { flat: true });
    mesh.position.set(x, -2, z);
    this.scene.add(mesh);
    const w = { x, z, hw, hp: p.hp, maxHp: p.hp, thorns: p.thorns || 0, mesh, shakeT: 0 };
    this.monsters.walls.push(w);
    this.fx.puff(_v.set(x, 0.2, z), 14, { color: 0xa88a62, size: 2, speed: 3, alpha: 0.6 });
    this.fx.shake(0.35);
    // 升起时的地刺伤害
    for (const m of this.monsters.list) {
      if (m.dead) continue;
      const mp = m.root.position;
      if (Math.abs(mp.x - x) < hw + 0.5 && Math.abs(mp.z - z) < 1.4) {
        this.hit(m, p.dmg, def, p, { knock: new THREE.Vector3(0, 0, -6) });
      }
    }
    let crumbled = false;
    const crumble = () => {
      if (crumbled) return;
      crumbled = true;
      this.fx.puff(_v.set(w.x, 0.5, w.z), 18, { color: 0x9a7a5a, size: 2, speed: 4, alpha: 0.7 });
      this.fx.spark(_v.set(w.x, 0.8, w.z), 20, { color: 0xc8a070, speed: 6, size: 0.4, gravity: 8 });
      if (p.burst) {
        for (const m of this.monsters.list) {
          if (m.dead) continue;
          const mp = m.root.position;
          if (Math.abs(mp.x - w.x) < hw + 1.5 && Math.abs(mp.z - w.z) < 2.5) this.hit(m, p.burst, def, { ...p, stun: p.stun || 0.5 });
        }
        this.fx.ring(_v.set(w.x, 0, w.z), { color: 0xffc060, from: 1, to: p.w * 1.6, life: 0.5 });
        this.fx.shake(0.5);
      }
    };
    this.task({
      update: (dt, t) => {
        if (p.push && t > 0.4 && w.hp > 0) w.z = Math.max(-18, w.z - 0.7 * dt);
        const rise = Math.min(1, t / 0.35);
        const hpk = 0.55 + 0.45 * Math.max(0, w.hp / w.maxHp);
        w.shakeT = Math.max(0, w.shakeT - dt);
        mesh.position.set(w.x + (w.shakeT > 0 ? rnd(-0.08, 0.08) : 0), -2 + 2 * rise, w.z);
        mesh.scale.set(1, hpk, 1);
        if (p.slow) for (const m of this.monsters.list) {
          if (!m.dead && Math.abs(m.root.position.x - w.x) < hw + 1 && Math.abs(m.root.position.z - w.z) < 2.5) this.monsters.applyStatus(m, { slow: p.slow });
        }
        return w.hp <= 0 || t >= p.dur;
      },
      end: () => {
        crumble();
        this.scene.remove(mesh);
        const i = this.monsters.walls.indexOf(w);
        if (i >= 0) this.monsters.walls.splice(i, 1);
        if (p.rebuild && !rebuilt && w.hp <= 0) this.after(0.4, () => this.raiseWall(def, p, w.x, w.z, true));
      },
    });
  }

  wallHit(w, m) {
    w.hp -= m.dmg * 2.5;
    w.shakeT = 0.15;
    this.fx.spark(_v.set(m.root.position.x, 1, w.z - 0.5), 8, { color: 0xc8a070, speed: 4, size: 0.35, gravity: 8 });
    if (w.thorns) this.monsters.damage(m, w.thorns, { elem: 'earth', src: 'wall', critRate: 0, quiet: true });
  }

  // ================= 帧更新 =================
  update(dt, scroll = 0) {
    for (let i = 0; i < this.cd.length; i++) this.cd[i] = Math.max(0, this.cd[i] - dt);
    if (this.locked) for (let i = 0; i < this.locked.length; i++) this.locked[i] = Math.max(0, this.locked[i] - dt);
    if (this.guardT > 0) {
      this.guardT -= dt;
      if (Math.random() < dt * 20) {
        const a = rnd(0, Math.PI * 2);
        const hp = this.hero.root.position;
        this.fx.glow.emit(_v.set(hp.x + Math.cos(a) * 1.3, rnd(0.8, 2.6), hp.z + Math.sin(a) * 1.3), _v2.set(0, 0.8, 0), { color: 0xffe9a0, life: 0.5, size: 0.35, alpha: 0.9 });
      }
    }
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const tm = this.timers[i];
      tm.t -= dt;
      if (tm.t <= 0) { this.timers.splice(i, 1); tm.fn(); }
    }
    for (let i = this.tasks.length - 1; i >= 0; i--) {
      const tk = this.tasks[i];
      if (!tk) continue;
      tk.t += dt;
      let done = false;
      try { done = tk.update(dt, tk.t); } catch (e) { console.error(e); done = true; }
      if (done) {
        const idx = this.tasks.indexOf(tk);
        if (idx >= 0) this.tasks.splice(idx, 1);
        tk.end?.();
      }
    }
    this.updatePools(dt, scroll);
  }

  clear() {
    for (const tk of [...this.tasks]) tk.end?.();
    this.tasks.length = 0;
    this.timers.length = 0;
    for (const pl of this.pools) this.scene.remove(pl.mesh);
    this.pools.length = 0;
    this.cd.fill(0);
    this.locked?.fill(0);
    this.guardT = 0;
    this.gourdsOut = 0;
    this.hero?.setGourdInHand?.(true);
    this.monsters.walls.length = 0;
  }
}

// ---------- 贴图 ----------
let _trail;
function trailTex() {
  if (_trail) return _trail;
  const c = document.createElement('canvas');
  c.width = 32; c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, 'rgba(255,255,255,0.95)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 32, 128);
  const h = g.getImageData(0, 0, 32, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 32; x++) {
    const k = 1 - Math.abs(x - 15.5) / 16;
    h.data[(y * 32 + x) * 4 + 3] *= k * k;
  }
  g.putImageData(h, 0, 0);
  _trail = new THREE.CanvasTexture(c);
  return _trail;
}

let _wave;
function waveTex() {
  if (_wave) return _wave;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, 'rgba(255,255,255,0.95)');
  grd.addColorStop(0.25, 'rgba(150,215,255,0.9)');
  grd.addColorStop(1, 'rgba(40,120,220,0.15)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = 'rgba(255,255,255,0.9)';
  for (let x = 0; x < 256; x += 32) { g.beginPath(); g.arc(x + 16, 14, 16, Math.PI, 0); g.fill(); }
  _wave = new THREE.CanvasTexture(c);
  _wave.colorSpace = THREE.SRGBColorSpace;
  return _wave;
}

const _texCache = {};
function blobTex(name, inner, mid, outer) {
  if (_texCache[name]) return _texCache[name];
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.3;
    const r = 40 + Math.random() * 45;
    const x = 128 + Math.cos(a) * (50 + Math.random() * 25), y = 128 + Math.sin(a) * (50 + Math.random() * 25);
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, mid); rg.addColorStop(0.7, mid); rg.addColorStop(1, outer);
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const rg = g.createRadialGradient(128, 128, 0, 128, 128, 100);
  rg.addColorStop(0, inner); rg.addColorStop(1, outer);
  g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  _texCache[name] = t;
  return t;
}
function poolTex() {
  const t = blobTex('pool', 'rgba(255,214,120,0.95)', 'rgba(214,140,50,0.8)', 'rgba(214,140,50,0)');
  if (!t.userData.gloss) {
    const g = t.image.getContext('2d');
    g.fillStyle = 'rgba(255,255,230,0.55)';
    g.beginPath(); g.ellipse(100, 95, 34, 12, -0.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(160, 150, 16, 6, -0.5, 0, Math.PI * 2); g.fill();
    t.userData.gloss = true;
    t.needsUpdate = true;
  }
  return t;
}
function fireTex() { return blobTex('fire', 'rgba(255,240,150,1)', 'rgba(255,110,20,0.85)', 'rgba(255,60,0,0)'); }
