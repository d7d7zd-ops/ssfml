// 三个法术：闪电术 / 火球术 / 飞剑术
import * as THREE from 'three';
import { radialTexture, bake } from './toon.js';
import { makeSword, makeGourd } from './hero.js';

export const SKILLS = [
  { id: 'lightning', name: '闪电术', short: '雷', color: '#6fc8ff', cd: 0.6, desc: '天雷瞬落，连锁弹射' },
  { id: 'fireball', name: '火球术', short: '火', color: '#ff8a3a', cd: 1.3, desc: '烈焰爆裂，范围伤害' },
  { id: 'sword', name: '飞剑术', short: '剑', color: '#8ff0e0', cd: 0.95, desc: '三剑齐发，贯穿一线' },
  // 男剑客专属
  { id: 'gourd', name: '醉仙壶', short: '酒', color: '#ffb44a', cd: 6, desc: '掷壶成池，醉倒群妖，遇火即燃', hero: 'male' },
];

/** 某角色可用的法术 */
export function skillsFor(style) { return SKILLS.filter((s) => !s.hero || s.hero === style); }

const POOL_R = 2.7;      // 酒池半径
const POOL_LIFE = 5.5;   // 酒池持续
const BURN_LIFE = 3.2;   // 燃烧持续

class PolyCurve extends THREE.Curve {
  constructor(pts) { super(); this.pts = pts; }
  getPoint(t, out = new THREE.Vector3()) {
    const n = this.pts.length - 1;
    const f = Math.min(t * n, n - 0.0001);
    const i = Math.floor(f);
    return out.lerpVectors(this.pts[i], this.pts[i + 1], f - i);
  }
}

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const rnd = (a, b) => a + Math.random() * (b - a);

export class SkillSystem {
  constructor(scene, fx, monsters, hero) {
    this.scene = scene;
    this.fx = fx;
    this.monsters = monsters;
    this.hero = hero;
    this.list = skillsFor('female');
    this.cd = this.list.map(() => 0);
    this.current = 0;
    this.active = []; // 进行中的效果（闪电残影、火球、飞剑、酒壶）
    this.pools = []; // 酒池
    this.mul = 1;
  }

  setHero(hero) {
    this.hero = hero;
    this.list = skillsFor(hero.style);
    this.cd = this.list.map(() => 0);
    this.current = 0;
  }

  ready(i = this.current) { return this.cd[i] <= 0; }

  cast(target) {
    const i = this.current;
    if (!this.ready(i)) return false;
    const s = this.list[i];
    this.cd[i] = s.cd;
    this.hero.cast(s.id, target);
    if (s.id === 'lightning') this.lightning(target);
    else if (s.id === 'fireball') this.fireball(target);
    else if (s.id === 'gourd') this.throwGourd(target);
    else this.swords(target);
    return true;
  }

  // ---------------- 闪电术 ----------------
  lightning(target) {
    const M = this.monsters;
    let first = M.nearest(target, 1.8);
    const hitPos = first ? first.center(new THREE.Vector3()) : target.clone().setY(0.2);
    // 手中雷光
    this.fx.spark(this.hero.getHandPos(_v), 10, { color: 0xbfe8ff, speed: 3, size: 0.35 });
    this.bolt(new THREE.Vector3(hitPos.x + rnd(-1.5, 1.5), 16, hitPos.z - 5), hitPos, 0.13, 3);
    this.fx.ring(_v.set(hitPos.x, 0, hitPos.z), { color: 0x7fd0ff, from: 0.4, to: 3, life: 0.35 });
    this.fx.spark(hitPos, 26, { color: 0xbfe8ff, speed: 8, size: 0.4, up: 2, gravity: 8 });
    this.fx.flash(hitPos, 0x9fd8ff, 90, 0.2);
    this.fx.shake(0.18);
    M.breakShots(hitPos, 1.4);
    this.igniteAt(hitPos, 0.8);
    const dmg = 60 * this.mul;
    for (const m of M.inRadius(hitPos, 1.0)) if (m !== first) M.damage(m, dmg * 0.5, { kind: 'thunder' });
    if (!first) return;
    M.damage(first, dmg, { kind: 'thunder' });
    // 连锁
    const hit = new Set([first]);
    let from = first;
    for (let k = 0; k < 2; k++) {
      const nx = M.nearest(from.root.position, 5, hit);
      if (!nx) break;
      hit.add(nx);
      const a = from.center(new THREE.Vector3());
      const b = nx.center(new THREE.Vector3());
      this.bolt(a, b, 0.08, 1, 0.07 * (k + 1));
      setTimeout(() => {
        M.damage(nx, dmg * (0.6 - k * 0.15), { kind: 'thunder' });
        this.fx.spark(b, 10, { color: 0xbfe8ff, speed: 5, size: 0.35 });
      }, 70 * (k + 1));
      from = nx;
    }
  }

  bolt(a, b, radius, branches = 0, delay = 0) {
    const pts = [];
    const n = Math.max(6, Math.round(a.distanceTo(b) / 1.2));
    const side = new THREE.Vector3().subVectors(b, a).cross(_v2.set(0, 0, 1)).normalize();
    if (side.lengthSq() < 0.01) side.set(1, 0, 0);
    for (let i = 0; i <= n; i++) {
      const p = new THREE.Vector3().lerpVectors(a, b, i / n);
      if (i > 0 && i < n) {
        const j = (1 - Math.abs(i / n - 0.5) * 1.2) * 0.9;
        p.x += rnd(-j, j); p.z += rnd(-j, j) * 0.6; p.y += rnd(-j, j) * 0.4;
      }
      pts.push(p);
    }
    const curve = new PolyCurve(pts);
    const segs = n * 3;
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 5),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
    const glow = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius * 3.2, 6),
      new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    const g = new THREE.Group();
    g.add(glow, core);
    g.renderOrder = 6;
    g.visible = delay <= 0;
    this.scene.add(g);
    this.active.push({ kind: 'bolt', g, t: -delay, life: 0.28 });
    for (let k = 0; k < branches; k++) {
      const i = Math.floor(rnd(1, n - 1));
      const s = pts[i];
      const e = s.clone().add(_v.set(rnd(-2.5, 2.5), rnd(-2.5, -0.5), rnd(-1.5, 1.5)));
      this.bolt(s, e, radius * 0.5, 0, delay);
    }
  }

  // ---------------- 火球术 ----------------
  fireball(target) {
    const from = this.hero.getHandPos(new THREE.Vector3());
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), new THREE.MeshBasicMaterial({ color: 0xfff2b0 }));
    const s1 = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0xff8a2a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    s1.scale.setScalar(2.2);
    const s2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0xffd040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    s2.scale.setScalar(1.2);
    g.add(core, s1, s2);
    g.position.copy(from);
    this.scene.add(g);
    const dist = from.distanceTo(target);
    this.active.push({ kind: 'fireball', g, from, to: target.clone().setY(0.3), t: 0, life: 0.25 + dist * 0.022, arc: 1.5 + dist * 0.08 });
    this.fx.spark(from, 12, { color: 0xffa040, speed: 3, size: 0.4 });
  }

  explode(p) {
    const M = this.monsters;
    const R = 2.7;
    this.fx.spark(p, 50, { color: 0xff7a20, speed: 10, size: 0.7, up: 3, gravity: 6, life: 0.6 });
    this.fx.spark(p, 30, { color: 0xffe070, speed: 6, size: 0.5, up: 4, gravity: 4, life: 0.5 });
    this.fx.puff(p, 10, { color: 0x6a5048, size: 1.8, speed: 2.5, alpha: 0.6, up: 2 });
    this.fx.ring(p, { color: 0xffa040, from: 0.5, to: R * 2.4, life: 0.45 });
    this.fx.ring(p, { color: 0xff5010, from: 0.3, to: R * 1.6, life: 0.3 });
    this.fx.scorch(p, R * 1.6);
    this.fx.flash(p, 0xff9040, 120, 0.3);
    this.fx.shake(0.4);
    M.breakShots(p, R);
    this.igniteAt(p, R * 0.6);
    for (const m of M.inRadius(p, R)) {
      const k = _v.subVectors(m.root.position, p).setY(0);
      const d = k.length();
      k.normalize().multiplyScalar(4 * (1 - Math.min(1, d / (R + 1))));
      k.z -= 1.2;
      M.damage(m, 90 * this.mul * (d < 1.2 ? 1.2 : 1), { kind: 'fire', knock: k });
    }
  }

  // ---------------- 飞剑术 ----------------
  swords(target) {
    const hp = this.hero.root.position;
    const base = Math.atan2(target.x - hp.x, target.z - hp.z);
    for (let i = 0; i < 3; i++) {
      const start = this.hero.getHaloSwordPos(i, new THREE.Vector3());
      const ang = base + (i - 1) * 0.11;
      const dir = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang));
      const g = new THREE.Group();
      const sw = projSword();
      sw.rotation.x = Math.PI / 2; // 剑尖朝 +z，再整体朝向 dir
      g.add(sw);
      const tr = new THREE.Mesh(trailGeo,
        new THREE.MeshBasicMaterial({ map: trailTex(), color: 0x6fe8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      tr.rotation.x = Math.PI / 2;
      tr.rotation.y = 0;
      g.add(tr);
      g.position.copy(start);
      this.scene.add(g);
      this.active.push({ kind: 'sword', g, dir, t: -i * 0.05, life: 1.2, start, hit: new Set(), launched: false, y0: start.y });
    }
    this.fx.spark(_v.copy(this.hero.halo.getWorldPosition(_v2)), 16, { color: 0x9ff4ff, speed: 3, size: 0.35 });
  }

  // ---------------- 醉仙壶（男剑客专属） ----------------
  throwGourd(target) {
    const from = this.hero.getGourdPos(new THREE.Vector3());
    this.hero.setGourdInHand(false);
    const g = makeGourd();
    g.scale.setScalar(1.5);
    g.position.copy(from);
    this.scene.add(g);
    const to = target.clone().setY(0.4);
    const dist = from.distanceTo(to);
    this.active.push({ kind: 'gourd', g, from, to, t: 0, life: 0.35 + dist * 0.018, arc: 2.5 + dist * 0.08, phase: 'fly' });
    this.fx.spark(from, 8, { color: 0xffd080, speed: 3, size: 0.3 });
  }

  /** 壶落地：泼洒成池 */
  splash(p) {
    const M = this.monsters;
    this.fx.spark(p.clone().setY(0.6), 40, { color: 0xffc050, speed: 7, size: 0.4, up: 5, gravity: 14, life: 0.8, drag: 0.5 });
    this.fx.spark(p.clone().setY(0.4), 16, { color: 0xfff0c0, speed: 4, size: 0.3, up: 3, gravity: 10, life: 0.6 });
    this.fx.ring(p, { color: 0xffb040, from: 0.5, to: POOL_R * 2.3, life: 0.4 });
    this.fx.shake(0.2);
    this.fx.number(p.clone().setY(2.2), '醉', 'drunk big');
    M.breakShots(p, POOL_R * 0.8);
    for (const m of M.inRadius(p, 1.6)) M.damage(m, 60 * this.mul, { kind: 'wine', knock: _v.subVectors(m.root.position, p).setY(0).normalize().multiplyScalar(3) });
    // 若落在燃烧中的酒池上：再添一把火
    for (const pl of this.pools) if (pl.burning && pl.pos.distanceTo(p.clone().setY(0)) < pl.r + 1) { pl.t = 0; pl.burnT = 0; }

    const mat = new THREE.MeshBasicMaterial({ map: poolTex(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(p.x, 0.06, p.z);
    mesh.renderOrder = 2;
    mesh.scale.setScalar(0.1);
    this.scene.add(mesh);
    this.pools.push({ mesh, pos: new THREE.Vector3(p.x, 0, p.z), r: POOL_R, t: 0, burning: false, burnT: 0, tick: 0 });
  }

  /** 雷火落在酒池范围内即点燃 */
  igniteAt(p, r) {
    for (const pl of this.pools) {
      if (pl.burning) continue;
      const dx = pl.pos.x - p.x, dz = pl.pos.z - p.z;
      if (dx * dx + dz * dz < (pl.r + r) ** 2) this.ignite(pl);
    }
  }

  ignite(pl) {
    const M = this.monsters;
    pl.burning = true;
    pl.burnT = 0;
    pl.tick = 0;
    pl.mesh.material.map = fireTex();
    pl.mesh.material.blending = THREE.AdditiveBlending;
    pl.mesh.material.needsUpdate = true;
    const c = pl.pos.clone().setY(0.3);
    this.fx.spark(c, 70, { color: 0xff7a20, speed: 9, size: 0.8, up: 5, gravity: 3, life: 0.8 });
    this.fx.spark(c, 30, { color: 0xffe070, speed: 5, size: 0.6, up: 6, gravity: 2, life: 0.7 });
    this.fx.ring(c, { color: 0xff6010, from: 1, to: pl.r * 2.8, life: 0.5 });
    this.fx.flash(c, 0xff8030, 160, 0.4);
    this.fx.shake(0.5);
    this.fx.number(c.clone().setY(3), '酒火燎原', 'warn big');
    for (const m of M.inRadius(pl.pos, pl.r + 0.3)) M.damage(m, 130 * this.mul, { kind: 'fire' });
  }

  updatePools(dt, scroll) {
    const M = this.monsters;
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const pl = this.pools[i];
      pl.t += dt;
      pl.pos.z += scroll * dt; // 酒池随地面后移
      pl.mesh.position.z = pl.pos.z;
      const m = pl.mesh.material;
      let done = false;
      if (!pl.burning) {
        const grow = Math.min(1, pl.t / 0.25);
        pl.mesh.scale.setScalar(pl.r * 2 * (0.4 + 0.6 * (1 - (1 - grow) ** 3)));
        m.opacity = Math.min(1, pl.t * 6) * Math.min(1, (POOL_LIFE - pl.t) / 0.8) * 0.85;
        m.rotation += dt * 0.2;
        for (const mo of M.inRadius(pl.pos, pl.r)) { mo.slowT = 0.25; mo.drunkT = 2.5; }
        if (Math.random() < dt * 10) {
          const a = Math.random() * Math.PI * 2, rr = Math.random() * pl.r * 0.8;
          this.fx.glow.emit(_v.set(pl.pos.x + Math.cos(a) * rr, 0.15, pl.pos.z + Math.sin(a) * rr), _v2.set(0, 0.6, 0), { color: 0xffd080, life: 0.6, size: 0.25, alpha: 0.7 });
        }
        done = pl.t >= POOL_LIFE;
      } else {
        pl.burnT += dt;
        pl.tick -= dt;
        m.opacity = Math.min(1, (BURN_LIFE - pl.burnT) / 0.6) * (0.75 + Math.sin(pl.burnT * 20) * 0.1);
        pl.mesh.scale.setScalar(pl.r * 2.1 * (1 + Math.sin(pl.burnT * 9) * 0.03));
        // 火焰粒子
        for (let k = 0; k < 4; k++) {
          const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * pl.r;
          this.fx.glow.emit(_v.set(pl.pos.x + Math.cos(a) * rr, 0.2, pl.pos.z + Math.sin(a) * rr), _v2.set(rnd(-0.3, 0.3), rnd(2, 4), rnd(-0.3, 0.3)),
            { color: Math.random() < 0.5 ? 0xff6a10 : 0xffc040, life: rnd(0.4, 0.7), size: rnd(0.5, 0.9), size1: 0.1, alpha: 0.9 });
        }
        if (Math.random() < dt * 3) this.fx.puff(_v.set(pl.pos.x + rnd(-1, 1), 1.5, pl.pos.z + rnd(-1, 1)), 1, { color: 0x5a4a48, size: 1.4, alpha: 0.4 });
        if (pl.tick <= 0) {
          pl.tick = 0.5;
          for (const mo of M.inRadius(pl.pos, pl.r)) { M.damage(mo, 32 * this.mul, { kind: 'fire', critRate: 0 }); mo.slowT = 0.5; }
        }
        done = pl.burnT >= BURN_LIFE;
      }
      if (done) {
        this.scene.remove(pl.mesh);
        pl.mesh.geometry.dispose();
        pl.mesh.material.dispose();
        this.pools.splice(i, 1);
      }
    }
  }

  update(dt, scroll = 0) {
    for (let i = 0; i < this.cd.length; i++) this.cd[i] = Math.max(0, this.cd[i] - dt);
    this.updatePools(dt, scroll);
    const M = this.monsters;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const a = this.active[i];
      a.t += dt;
      let done = a.t >= a.life;
      if (a.kind === 'bolt') {
        if (a.t >= 0) {
          a.g.visible = Math.random() > 0.15 || a.t < 0.05;
          const k = 1 - a.t / a.life;
          a.g.children[0].material.opacity = 0.55 * k;
          a.g.children[1].material.opacity = Math.min(1, k * 1.5);
        }
      } else if (a.kind === 'gourd') {
        done = false;
        if (a.phase === 'fly') {
          const k = Math.min(1, a.t / a.life);
          a.g.position.lerpVectors(a.from, a.to, k);
          a.g.position.y += Math.sin(Math.PI * k) * a.arc;
          a.g.rotation.x += dt * 14;
          a.g.rotation.z += dt * 5;
          if (Math.random() < 0.7) this.fx.trail(a.g.position, { color: 0xffc060, life: 0.3, size: 0.35, alpha: 0.7 });
          if (k >= 1) {
            this.splash(a.to.clone().setY(0));
            a.phase = 'back';
            a.t = 0;
            a.from = a.g.position.clone();
          }
        } else {
          // 飞回手中
          const k = Math.min(1, a.t / 0.55);
          const hand = this.hero.getHandPos(_v);
          a.g.position.lerpVectors(a.from, hand, k * k);
          a.g.position.y += Math.sin(Math.PI * k) * 1.8;
          a.g.rotation.x -= dt * 10;
          if (k >= 1) { done = true; this.hero.setGourdInHand(true); }
        }
      } else if (a.kind === 'fireball') {
        const k = Math.min(1, a.t / a.life);
        a.g.position.lerpVectors(a.from, a.to, k);
        a.g.position.y += Math.sin(Math.PI * k) * a.arc;
        a.g.children[1].material.rotation += dt * 6;
        a.g.scale.setScalar(1 + Math.sin(a.t * 30) * 0.08);
        this.fx.trail(a.g.position, { color: 0xff7a20, life: 0.35, size: 1.0 });
        if (Math.random() < 0.5) this.fx.spark(a.g.position, 1, { color: 0xffc040, speed: 1.5, size: 0.35, life: 0.4 });
        if (done) this.explode(a.to.clone().setY(0.2));
      } else if (a.kind === 'sword') {
        if (a.t < 0) continue;
        const g = a.g;
        if (a.t < 0.12) {
          // 出鞘：先在背后升起并转向
          g.position.y = a.y0 + a.t * 4;
          _v.copy(g.position).add(a.dir);
          g.lookAt(_v);
        } else {
          if (!a.launched) { a.launched = true; g.lookAt(_v.copy(g.position).add(a.dir)); }
          const sp = 34;
          g.position.addScaledVector(a.dir, sp * dt);
          g.position.y += (1.2 - g.position.y) * Math.min(1, dt * 10);
          if (Math.random() < 0.8) this.fx.trail(g.position, { color: 0x7fe8ff, life: 0.25, size: 0.6 });
          for (const m of M.list) {
            if (m.dead || a.hit.has(m)) continue;
            const dx = m.root.position.x - g.position.x, dz = m.root.position.z - g.position.z;
            const r = m.radius + 0.45;
            if (dx * dx + dz * dz < r * r) {
              a.hit.add(m);
              M.damage(m, 46 * this.mul, { kind: 'sword', knock: _v2.copy(a.dir).multiplyScalar(2) });
              this.fx.spark(m.center(_v), 10, { color: 0xbff8ff, speed: 6, size: 0.35 });
            }
          }
          M.breakShots(g.position, 0.6);
          if (g.position.z < -32 || Math.abs(g.position.x) > 14) done = true;
        }
        if (a.t > a.life - 0.15) g.scale.setScalar(Math.max(0.01, (a.life - a.t) / 0.15));
      }
      if (done) {
        this.scene.remove(a.g);
        const own = a.kind === 'sword' ? a.g.children[1] : a.kind === 'gourd' ? new THREE.Group() : a.g;
        own.traverse((o) => {
          if (o.geometry && o.geometry !== trailGeo) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
        this.active.splice(i, 1);
      }
    }
  }

  clear() {
    for (const a of this.active) this.scene.remove(a.g);
    this.active.length = 0;
    for (const pl of this.pools) this.scene.remove(pl.mesh);
    this.pools.length = 0;
    this.cd.fill(0);
    this.hero?.setGourdInHand?.(true);
  }
}

const trailGeo = new THREE.PlaneGeometry(0.5, 3.2).translate(0, -1.6, 0);
let swordProto;
function projSword() {
  if (!swordProto) swordProto = bake(makeSword(0.55, 0x40c8ff));
  return swordProto.clone();
}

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

// 酒池 / 火池贴图
const _texCache = {};
function blobTex(name, inner, mid, outer) {
  if (_texCache[name]) return _texCache[name];
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  // 不规则泼洒形状：若干重叠圆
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
    // 酒面高光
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
