// 技能成长：熟练度、境界、感悟选择、突破、出战配置。保存在本机 localStorage。
import { SKILLS, SKILL_MAP, XP_NEED, LEVEL_NAMES, DEFAULT_LOADOUT } from './skilldefs.js';
import { applyGems, socketCount } from './gems.js';

const KEY = 'ssfml.skills.v1';
const SLOTS = 4;

export class SkillBook {
  constructor() {
    this.state = { xp: {}, picks: {}, broken: {}, pages: 0, fast: true, loadout: { ...DEFAULT_LOADOUT }, gems: {} };
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved) Object.assign(this.state, saved);
    } catch { /* 忽略 */ }
    this.onLevel = null;
  }

  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch { /* 忽略 */ }
  }

  xp(id) { return this.state.xp[id] || 0; }

  /** 当前境界 1..6 */
  level(id) {
    if (this.state.broken[id]) return 6;
    const x = this.xp(id);
    let lv = 1;
    for (let i = 1; i < XP_NEED.length; i++) if (x >= XP_NEED[i]) lv = i + 1;
    return lv;
  }

  levelName(id) { return LEVEL_NAMES[this.level(id) - 1]; }

  /** 升到下一境的进度 0..1（Lv5 满后为 1，等待突破） */
  progress(id) {
    const lv = this.level(id);
    if (lv >= 5) return 1;
    const a = XP_NEED[lv - 1], b = XP_NEED[lv];
    return (this.xp(id) - a) / (b - a);
  }

  /** 增加熟练度；测试加速开启时 ×10。返回是否升级 */
  addXp(id, n) {
    if (!SKILL_MAP[id]) return false;
    const before = this.level(id);
    if (before >= 5) return false;
    this.state.xp[id] = Math.min(XP_NEED[4], this.xp(id) + n * (this.state.fast ? 10 : 1));
    const after = this.level(id);
    if (after > before) {
      // 新解锁的感悟默认选第一项，可在技能页随时改选
      const picks = this.picks(id);
      for (let lv = before + 1; lv <= after; lv++) if (picks[lv - 2] == null) picks[lv - 2] = 0;
      this.save();
      this.onLevel?.(SKILL_MAP[id], after);
      return true;
    }
    return false;
  }

  /** 感悟选择：[Lv2, Lv3, Lv4, Lv5, 突破] 各自的选项序号 */
  picks(id) {
    if (!this.state.picks[id]) this.state.picks[id] = [null, null, null, null, null];
    return this.state.picks[id];
  }

  pick(id, tier, idx) {
    const lv = this.level(id);
    if (tier < 4 && lv < tier + 2) return false;
    if (tier === 4 && lv < 6) return false;
    this.picks(id)[tier] = idx;
    this.save();
    return true;
  }

  canBreak(id) { return this.level(id) === 5 && this.xp(id) >= XP_NEED[4] && this.state.pages > 0; }

  breakthrough(id) {
    if (!this.canBreak(id)) return false;
    this.state.pages--;
    this.state.broken[id] = true;
    this.picks(id)[4] = 0;
    this.save();
    this.onLevel?.(SKILL_MAP[id], 6);
    return true;
  }

  /** 合成实际参数：基础值 × 境界成长 + 已选感悟 */
  params(id) {
    const def = SKILL_MAP[id];
    const p = { ...def.base, cd: def.cd, crit: 0.15 };
    const lv = this.level(id);
    p.dmg = (p.dmg || 0) * (1 + 0.12 * (lv - 1));
    if (p.heal) p.heal *= 1 + 0.08 * (lv - 1);
    const picks = this.picks(id);
    const opts = [];
    def.tiers.forEach((tier, i) => {
      if (lv >= i + 2 && picks[i] != null) opts.push(tier[picks[i]]);
    });
    if (lv >= 6 && picks[4] != null) opts.push(def.breaks[picks[4]]);
    for (const opt of opts) applyMods(p, opt.mods);
    applyGems(p, this.sockets(id).slice(0, socketCount(lv)));
    p.n = Math.round(p.n || 0) || p.n;
    p.level = lv;
    return p;
  }

  // ---------- 出战配置 ----------
  loadout(style) {
    const ids = (this.state.loadout[style] || DEFAULT_LOADOUT[style] || DEFAULT_LOADOUT.female)
      .filter((id) => SKILL_MAP[id] && (!SKILL_MAP[id].hero || SKILL_MAP[id].hero === style));
    return ids.slice(0, SLOTS);
  }

  setSlot(style, slot, id) {
    const ids = [...this.loadout(style)];
    const old = ids.indexOf(id);
    if (old >= 0) ids[old] = ids[slot]; // 已在别的槽位：两者交换
    ids[slot] = id;
    this.state.loadout[style] = ids;
    this.save();
  }

  // ---------- 灵石镶嵌 ----------
  /** 三个孔位（null 为空）；孔数由境界决定：socketCount(level) */
  sockets(id) {
    if (!this.state.gems) this.state.gems = {};
    if (!this.state.gems[id]) this.state.gems[id] = [null, null, null];
    return this.state.gems[id];
  }
  socketCount(id) { return socketCount(this.level(id)); }
  /** 同一技能同种灵石只能镶一颗 */
  canSocket(id, i, gem) {
    if (i >= this.socketCount(id)) return false;
    return !this.sockets(id).some((g, j) => g && j !== i && g.gem === gem.gem);
  }
  socket(id, i, gem) {
    if (!this.canSocket(id, i, gem)) return null;
    const s = this.sockets(id);
    const old = s[i];
    s[i] = { gem: gem.gem, lv: gem.lv };
    this.save();
    return old;
  }
  unsocket(id, i) {
    const s = this.sockets(id);
    const old = s[i];
    s[i] = null;
    this.save();
    return old;
  }

  // ---------- 测试工具 ----------
  setFast(on) { this.state.fast = on; this.save(); }
  addPages(n) { this.state.pages += n; this.save(); }
  levelUp(id) {
    const lv = this.level(id);
    if (lv >= 5) return;
    const before = this.state.fast;
    this.state.fast = false;
    this.addXp(id, XP_NEED[lv] - this.xp(id));
    this.state.fast = before;
    this.save();
  }
  maxAll() {
    for (const s of SKILLS) {
      this.state.xp[s.id] = XP_NEED[4];
      this.state.broken[s.id] = true;
      const p = this.picks(s.id);
      for (let i = 0; i < 5; i++) if (p[i] == null) p[i] = 0;
    }
    this.save();
  }
  reset() {
    this.state.xp = {}; this.state.picks = {}; this.state.broken = {}; this.state.pages = 0;
    this.save();
  }
}

function applyMods(p, mods = {}) {
  for (const [k, v] of Object.entries(mods.m || {})) {
    if (k === 'cd' || k === 'tick' || k === 'delay') p[k] = (p[k] ?? 1) * v;
    else if (Array.isArray(p[k])) p[k] = [p[k][0] * v, p[k][1]];
    else p[k] = (p[k] ?? 0) * v;
  }
  for (const [k, v] of Object.entries(mods.a || {})) p[k] = (p[k] ?? 0) + v;
  for (const [k, v] of Object.entries(mods.s || {})) {
    if (k === 'burnK' && p.burn) p.burn = [p.burn[0] * v, p.burn[1]];
    else if (k === 'burnK') p.burn = [10 * v, 3];
    else p[k] = v;
  }
}
