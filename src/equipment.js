// 装备：生成、穿戴（每位角色各 6 格，装备通用）、套装、强化、分解
import {
  SLOTS, BASES, QUALITY, SUBS, LEGENDS, SETS, SET_IDS, ENH_MAX, enhRate, enhCost, mainStat, lvScale,
} from './equipdefs.js';

const KEY = 'ssfml.equip.v1';
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const pickW = (ws) => { let r = Math.random() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) return i; } return 0; };
const round = (v) => Math.round(v * 1000) / 1000;

/**
 * 随机生成一件装备
 * @param {object} o lv 装备等级；qw 品阶权重 [凡,灵,仙,神]；setChance 套装几率；slot 指定部位
 */
export function rollEquip(o = {}) {
  const lv = Math.max(1, Math.round(o.lv || 1));
  const slot = o.slot || pick(SLOTS).id;
  const isSet = o.set || (Math.random() < (o.setChance || 0) ? pick(SET_IDS) : null);
  const q = isSet ? 4 : (o.q ?? pickW(o.qw || [60, 30, 9, 1]));
  const base = pick(BASES[slot]);
  const main = {};
  for (const [k, v] of Object.entries(mainStat(slot, base))) main[k] = round(v * lvScale(k, lv) * QUALITY[q].mul);
  const subs = {};
  const keys = Object.keys(SUBS).filter((k) => !(k in main));
  for (let i = 0; i < QUALITY[q].subs; i++) {
    const k = keys.splice(Math.floor(Math.random() * keys.length), 1)[0];
    subs[k] = round(SUBS[k] * lvScale(k, lv) * (0.7 + Math.random() * 0.6));
  }
  const it = { kind: 'equip', slot, base: base.id, lv, q, main, subs, enh: 0 };
  if (isSet) it.set = isSet;
  if (q === 3 && slot === 'treasure') it.legend = pick(LEGENDS).id;
  return it;
}

export const quality = (it) => QUALITY[it.q];
export function baseOf(it) { return BASES[it.slot].find((b) => b.id === it.base) || BASES[it.slot][0]; }
export function itemName(it) {
  if (it.set) return SETS[it.set].names[it.slot];
  return baseOf(it).name;
}
export function legendOf(it) { return it.legend ? LEGENDS.find((l) => l.id === it.legend) : null; }
/** 外观（只有兵器、头冠、法袍） */
export function itemLook(it) {
  if (!it) return null;
  if (it.set) return SETS[it.set].looks[it.slot] || null;
  return baseOf(it).look || null;
}

/** 含强化的全部属性 */
export function itemStats(it) {
  const out = {};
  const k = 1 + it.enh * 0.1;
  for (const [s, v] of Object.entries(it.main)) out[s] = (out[s] || 0) + v * k;
  for (const [s, v] of Object.entries(it.subs)) out[s] = (out[s] || 0) + v;
  const L = legendOf(it);
  if (L) for (const [s, v] of Object.entries(L.fx)) out[s] = (out[s] || 0) + v;
  return out;
}

/** 粗略战力分：用于比较 */
const W = { dmg_all: 600, crit_all: 500, critDmg: 150, cd_all: 600, hp: 2, hpPct: 300, dr: 700, regen: 40, healKill: 25, shield: 1.2, thorns: 0.6 };
export function itemScore(it) {
  let s = 0;
  for (const [k, v] of Object.entries(itemStats(it))) s += v * (W[k] ?? (k.startsWith('dmg_') ? 250 : k.startsWith('area_') ? 150 : 0));
  if (it.legend) s += 60;
  if (it.set) s += 30;
  return Math.round(s);
}

export class Equipment {
  /** @param {Inventory} inv */
  constructor(inv) {
    this.inv = inv;
    this.state = { worn: {} };
    try { Object.assign(this.state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* 忽略 */ }
    if (!this.inv.state.mats) this.inv.state.mats = {};
    this.onChange = null;
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch { /* 忽略 */ } this.inv.save(); }
  worn(style) {
    if (!this.state.worn[style]) this.state.worn[style] = {};
    const w = this.state.worn[style];
    for (const s in w) if (!this.inv.get(w[s])) delete w[s]; // 已分解/丢失
    return w;
  }
  wornItem(style, slot) { const uid = this.worn(style)[slot]; return uid ? this.inv.get(uid) : null; }
  /** 某件装备被谁穿着 */
  wearer(uid) {
    for (const [st, w] of Object.entries(this.state.worn)) for (const s in w) if (w[s] === uid) return st;
    return null;
  }
  equip(style, uid) {
    const it = this.inv.get(uid);
    if (!it || it.kind !== 'equip') return false;
    const other = this.wearer(uid);
    if (other) delete this.state.worn[other][it.slot];
    this.worn(style)[it.slot] = uid;
    this.save();
    this.onChange?.(style);
    return true;
  }
  unequip(style, slot) { delete this.worn(style)[slot]; this.save(); this.onChange?.(style); }

  setCounts(style) {
    const c = {};
    for (const s of SLOTS) { const it = this.wornItem(style, s.id); if (it?.set) c[it.set] = (c[it.set] || 0) + 1; }
    return c;
  }
  /** 汇总属性（含套装），与天赋属性同一套键 */
  stats(style) {
    const out = {};
    const add = (fx) => { for (const [k, v] of Object.entries(fx)) out[k] = (out[k] || 0) + v; };
    for (const s of SLOTS) { const it = this.wornItem(style, s.id); if (it) add(itemStats(it)); }
    for (const [id, n] of Object.entries(this.setCounts(style))) for (const b of SETS[id].bonus) if (n >= b.n) add(b.fx);
    return out;
  }
  looks(style) {
    return { weapon: itemLook(this.wornItem(style, 'weapon')), crown: itemLook(this.wornItem(style, 'crown')), robe: itemLook(this.wornItem(style, 'robe')) };
  }

  get mats() { return this.inv.state.mats.xuanjing || 0; }
  addMats(n) { this.inv.state.mats.xuanjing = this.mats + n; this.inv.save(); }

  /** 强化：返回 { ok, cost, rate } 或 { err } */
  enhance(uid) {
    const it = this.inv.get(uid);
    if (!it) return { err: '装备不存在' };
    if (it.enh >= ENH_MAX) return { err: '已强化至满级' };
    const cost = enhCost(it);
    if (this.mats < cost) return { err: `玄晶不足（需 ${cost}）` };
    const rate = enhRate(it.enh);
    this.inv.state.mats.xuanjing -= cost;
    const ok = Math.random() < rate;
    if (ok) it.enh++;
    this.save();
    if (ok && this.wearer(uid)) this.onChange?.(this.wearer(uid));
    return { ok, cost, rate };
  }
  salvageValue(it) {
    let n = QUALITY[it.q].salvage * (1 + it.lv * 0.05);
    for (let e = 0; e < it.enh; e++) n += enhCost({ ...it, enh: e }) * 0.5; // 返还一半强化消耗
    return Math.max(1, Math.round(n));
  }
  /** 分解：穿戴中的不可分解 */
  salvage(uid) {
    const it = this.inv.get(uid);
    if (!it || this.wearer(uid)) return 0;
    const n = this.salvageValue(it);
    this.inv.remove(uid);
    this.addMats(n);
    return n;
  }
  /** 一键分解：品阶 ≤ maxQ 的未穿戴非套装装备 */
  salvageBatch(maxQ) {
    let n = 0, c = 0;
    for (const it of this.inv.list('equip').slice()) {
      if (it.q <= maxQ && !it.set && !this.wearer(it.uid) && !it.lock) { n += this.salvage(it.uid); c++; }
    }
    return { n, c };
  }
}

/** 掉落：主线首领 */
export function storyEquipDrop(chNo, mini) {
  if (Math.random() > (mini ? 0.5 : 1)) return null;
  const q = [70, 25, 5, 0.5].map((w, i) => (i ? w * (1 + chNo * 0.12) : w));
  return rollEquip({ lv: chNo, qw: q, setChance: chNo >= 5 ? 0.04 : 0 });
}
/** 掉落：幻境（等级、词缀越多越好） */
export function riftEquipDrops(lv, mul, bad) {
  const n = 2 + Math.floor((mul - 1) * 2 + Math.random() * 1.5);
  const out = [];
  for (let i = 0; i < n; i++) {
    const g = lv * 0.15 + (mul - 1);
    out.push(rollEquip({ lv: 8 + Math.round(lv * 1.5), qw: [40, 36 + g * 8, 18 + g * 10, 4 + g * 5], setChance: 0.08 + bad * 0.025 }));
  }
  return out;
}
