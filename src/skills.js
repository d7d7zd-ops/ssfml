// 三个法术：闪电术 / 火球术 / 飞剑术
import * as THREE from 'three';
import { radialTexture, bake } from './toon.js';
import { makeSword } from './hero.js';

export const SKILLS = [
  { id: 'lightning', name: '闪电术', short: '雷', color: '#6fc8ff', cd: 0.45, desc: '天雷瞬落，连锁弹射' },
  { id: 'fireball', name: '火球术', short: '火', color: '#ff8a3a', cd: 1.1, desc: '烈焰爆裂，范围伤害' },
  { id: 'sword', name: '飞剑术', short: '剑', color: '#8ff0e0', cd: 0.8, desc: '三剑齐发，贯穿一线' },
];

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
    this.cd = SKILLS.map(() => 0);
    this.current = 0;
    this.active = []; // 进行中的效果（闪电残影、火球、飞剑）
    this.mul = 1;
  }

  ready(i = this.current) { return this.cd[i] <= 0; }

  cast(target) {
    const i = this.current;
    if (!this.ready(i)) return false;
    const s = SKILLS[i];
    this.cd[i] = s.cd;
    this.hero.cast(s.id, target);
    if (s.id === 'lightning') this.lightning(target);
    else if (s.id === 'fireball') this.fireball(target);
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
    const dmg = 75 * this.mul;
    for (const m of M.inRadius(hitPos, 1.0)) if (m !== first) M.damage(m, dmg * 0.5, { kind: 'thunder' });
    if (!first) return;
    M.damage(first, dmg, { kind: 'thunder' });
    // 连锁
    const hit = new Set([first]);
    let from = first;
    for (let k = 0; k < 3; k++) {
      const nx = M.nearest(from.root.position, 5.5, hit);
      if (!nx) break;
      hit.add(nx);
      const a = from.center(new THREE.Vector3());
      const b = nx.center(new THREE.Vector3());
      this.bolt(a, b, 0.08, 1, 0.07 * (k + 1));
      setTimeout(() => {
        M.damage(nx, dmg * (0.7 - k * 0.1), { kind: 'thunder' });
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
    for (const m of M.inRadius(p, R)) {
      const k = _v.subVectors(m.root.position, p).setY(0);
      const d = k.length();
      k.normalize().multiplyScalar(7 * (1 - Math.min(1, d / (R + 1))));
      k.z -= 2.5;
      M.damage(m, 95 * this.mul * (d < 1.2 ? 1.2 : 1), { kind: 'fire', knock: k });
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

  update(dt) {
    for (let i = 0; i < this.cd.length; i++) this.cd[i] = Math.max(0, this.cd[i] - dt);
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
              M.damage(m, 52 * this.mul, { kind: 'sword', knock: _v2.copy(a.dir).multiplyScalar(2) });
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
        const own = a.kind === 'sword' ? a.g.children[1] : a.g;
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
    this.cd.fill(0);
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
