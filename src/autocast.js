// 自动施法：替玩家拨法轮、选落点。按“威胁 × 五行克制 × 覆盖数量”给每个可用法术的每个候选落点打分。
// 为保持手动操作的价值，自动施法有 0.6 秒的出手间隔，且大招只在值得时才放。
import * as THREE from 'three';
import { HERO_Z, DEF_LINE } from './monsters.js';

const GCD = 0.6;
/** 技能目标形态 */
const SHAPE = {
  sword: 'line', dragon: 'line', wave: 'wave', icicle: 'proj',
  swordrain: 'area', swordring: 'area', vine: 'area', frost: 'area', fireball: 'area', lotus: 'area',
  rock: 'area', seal: 'area', gourd: 'area', talisman: 'area', lightning: 'chain',
  bloom: 'heal', wall: 'wall',
};
const _p = new THREE.Vector3();

export class AutoCaster {
  constructor(skills, monsters) {
    this.skills = skills;
    this.M = monsters;
    this.t = 0;
  }

  /** 威胁权重：越近防线、威能越高、正在出手的越危险；首领护体时阵眼最优先 */
  weight(m) {
    const z = m.root.position.z;
    let w = (m.wn || 1) * (0.4 + Math.max(0, Math.min(1.4, (z + 22) / 22)));
    if (m.atkPhase === 'windup') w *= 1.8; else if (m.atkPhase) w *= 1.4;
    if (m.type === 'boss') w *= m.shielded ? 0.05 : 3;
    if (m.type === 'totem') w *= this.M.boss?.shielded ? 6 : 0.5;
    return w;
  }
  /** 五行系数：克制 1.5、被克 0.5 */
  elemK(m, elem) { return Math.max(0.2, 1 - (m.resist?.[elem] || 0)); }

  targets() {
    return this.M.list.filter((m) => !m.dead && m.state !== 'enter' && m.root.position.z > -26);
  }

  /** 以 c 为中心、半径 r 内的得分 */
  areaScore(ms, c, r, elem) {
    let s = 0, n = 0;
    for (const m of ms) {
      const p = m.root.position;
      const d = Math.hypot(p.x - c.x, p.z - c.z);
      if (d < r + (m.radius || 0.6) * 0.6) { s += this.weight(m) * this.elemK(m, elem); n++; }
    }
    return { s, n };
  }
  /** 从角色射向目标的直线上（宽 w）的得分 */
  lineScore(ms, tgt, w, elem) {
    const ax = 0, az = HERO_Z;
    const dx = tgt.x - ax, dz = tgt.z - az;
    const L = Math.hypot(dx, dz) || 1;
    const ux = dx / L, uz = dz / L;
    let s = 0, n = 0;
    for (const m of ms) {
      const px = m.root.position.x - ax, pz = m.root.position.z - az;
      const along = px * ux + pz * uz;
      if (along < 0) continue;
      const off = Math.abs(px * uz - pz * ux);
      if (off < w / 2 + (m.radius || 0.6) * 0.5) { s += this.weight(m) * this.elemK(m, elem); n++; }
    }
    return { s, n };
  }

  /** 为第 i 个法术找最佳落点 */
  plan(i, ms, ctx) {
    const def = this.skills.list[i];
    const p = this.skills.applyTalents(def, this.skills.book.params(def.id));
    const shape = SHAPE[def.id] || 'area';
    const elem = def.elem;
    let best = null;
    const consider = (pt, sc) => { if (!best || sc.s > best.s) best = { pt: pt.clone(), s: sc.s, n: sc.n }; };
    if (shape === 'heal') {
      // 回春：气血不足时才放，落在离角色最近的魔怪群
      if (ctx.hp > ctx.maxHp * 0.7) return null;
      const near = ms.filter((m) => m.root.position.z > DEF_LINE - 8);
      const c = near.length ? near[0].root.position.clone() : _p.set(0, 0, DEF_LINE - 2).clone();
      return { pt: c.setY(0), s: 10, n: 1, cd: p.cd };
    }
    if (shape === 'wall') {
      // 岩壁：有三只以上魔怪逼近防线时，立在它们前面
      const near = ms.filter((m) => m.type !== 'boss' && m.root.position.z > DEF_LINE - 9);
      if (near.length < 3 || this.M.walls.length) return null;
      const x = near.reduce((a, m) => a + m.root.position.x, 0) / near.length;
      return { pt: new THREE.Vector3(x, 0, DEF_LINE - 3), s: near.length * 2, n: near.length, cd: p.cd };
    }
    const lead = p.delay ? 1.2 : 0; // 红莲等延迟爆发：往防线方向预判
    for (const m of ms) {
      const c = m.root.position.clone().setY(0);
      if (lead && m.type !== 'boss') c.z = Math.min(DEF_LINE, c.z + (m.speed || 1.5) * p.delay * 0.7);
      if (shape === 'line') consider(c, this.lineScore(ms, c, def.id === 'dragon' ? (p.w || 1.3) * 1.4 : 0.6 + (p.n || 1) * 0.18, elem));
      else if (shape === 'wave') {
        // 沧浪：把逼近防线的魔怪推回去
        if (c.z < DEF_LINE - 10) continue;
        consider(c, this.lineScore(ms, c, p.w || 11, elem));
      } else if (shape === 'proj') consider(c, this.areaScore(ms, c, (p.r || 1.4) * 0.9, elem));
      else if (shape === 'chain') {
        const a = this.areaScore(ms, c, p.r || 1, elem);
        const b = this.areaScore(ms, c, p.chainR || 5, elem);
        consider(c, { s: a.s + Math.min(p.chain || 2, b.n - 1) * (b.s / Math.max(1, b.n)) * 0.6, n: b.n });
      } else consider(c, this.areaScore(ms, c, (p.r || 2) * 1.05, elem));
    }
    if (best) best.cd = p.cd;
    return best;
  }

  /**
   * 每帧调用；到了出手时机返回 { i, point }，否则 null
   * @param {{hp:number,maxHp:number}} ctx
   */
  update(dt, ctx) {
    this.t -= dt;
    if (this.t > 0) return null;
    const S = this.skills;
    const ms = this.targets();
    if (!ms.length && ctx.hp > ctx.maxHp * 0.7) { this.t = 0.1; return null; }
    let pick = null;
    for (let i = 0; i < S.list.length; i++) {
      if (!S.ready(i)) continue;
      const pl = this.plan(i, ms, ctx);
      if (!pl || pl.s <= 0) continue;
      // 长冷却法术要有足够的目标（或首领在范围内）才放
      const need = pl.cd >= 5 ? 4 : pl.cd >= 2.5 ? 2 : 0;
      const bossIn = ms.some((m) => m.type === 'boss' && !m.shielded && m.root.position.distanceTo(pl.pt) < 4);
      if (pl.s < need && !bossIn) continue;
      const v = pl.s * (1 + Math.min(pl.cd, 10) * 0.25);
      if (!pick || v > pick.v) pick = { i, point: pl.pt, v };
    }
    if (!pick) { this.t = 0.1; return null; }
    this.t = GCD;
    pick.point.z = Math.min(pick.point.z, DEF_LINE + 0.5);
    pick.point.x = THREE.MathUtils.clamp(pick.point.x, -9, 9);
    return pick;
  }
}
