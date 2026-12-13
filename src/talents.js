// 角色等级与天赋盘：七个扇区（金木水火土 + 体魄 + 奇术），自中心“道心”向外自由连通点亮
const SECTORS = [
  { key: 'metal', name: '金', color: '#f0c94a' },
  { key: 'wood', name: '木', color: '#4fc85c' },
  { key: 'water', name: '水', color: '#3fa6ff' },
  { key: 'fire', name: '火', color: '#ff5a2a' },
  { key: 'earth', name: '土', color: '#c48440' },
  { key: 'body', name: '体', color: '#d0d0d8' },
  { key: 'mystic', name: '奇', color: '#c070ff' },
];
export { SECTORS };

const E = { metal: '金', wood: '木', water: '水', fire: '火', earth: '土' };

// 小节点（循环取用）
function minors(sec) {
  if (E[sec]) {
    const n = E[sec];
    return [
      { name: `${n}灵`, desc: `${n}系伤害 +6%`, fx: { [`dmg_${sec}`]: 0.06 } },
      { name: `${n}息`, desc: `${n}系冷却 -4%`, fx: { [`cd_${sec}`]: 0.04 } },
      { name: `${n}芒`, desc: `${n}系暴击率 +4%`, fx: { [`crit_${sec}`]: 0.04 } },
      { name: `${n}域`, desc: `${n}系范围 +6%`, fx: { [`area_${sec}`]: 0.06 } },
    ];
  }
  if (sec === 'body') {
    return [
      { name: '强身', desc: '气血上限 +10', fx: { hp: 10 } },
      { name: '护体', desc: '受到伤害 -3%', fx: { dr: 0.03 } },
      { name: '调息', desc: '每秒回复 0.3 气血', fx: { regen: 0.3 } },
      { name: '筑基', desc: '气血上限 +8，受到伤害 -2%', fx: { hp: 8, dr: 0.02 } },
    ];
  }
  return [
    { name: '灵动', desc: '全部法术冷却 -3%', fx: { cd_all: 0.03 } },
    { name: '慧眼', desc: '全暴击率 +3%', fx: { crit_all: 0.03 } },
    { name: '道韵', desc: '全伤害 +4%', fx: { dmg_all: 0.04 } },
    { name: '悟性', desc: '角色经验 +10%', fx: { xp: 0.1 } },
  ];
}

// 各扇区的要点（notable）与基石（keystone）
const SPECIAL = {
  metal: {
    n: [
      { name: '剑气纵横', desc: '金系伤害 +15%；飞剑类法术额外 +1 道', fx: { dmg_metal: 0.15, proj_metal: 1 } },
      { name: '锋芒毕露', desc: '暴击率 +8%，暴击伤害 +30%', fx: { crit_all: 0.08, critDmg: 0.3 } },
      { name: '金石为开', desc: '金系克制时伤害倍率再 +0.3', fx: { ke_metal: 0.3 } },
      { name: '百炼', desc: '金系冷却 -12%', fx: { cd_metal: 0.12 } },
    ],
    k: [
      { name: '万剑朝宗', desc: '金系法术有 25% 几率立即再施放一次', fx: { echo_metal: 0.25 } },
      { name: '庚金之体', desc: '金系伤害 +40%，其他五行伤害 -15%', fx: { dmg_metal: 0.4, dmg_wood: -0.15, dmg_water: -0.15, dmg_fire: -0.15, dmg_earth: -0.15 } },
    ],
  },
  wood: {
    n: [
      { name: '雷霆万钧', desc: '闪电类连锁 +2', fx: { chain: 2, dmg_wood: 0.08 } },
      { name: '春风化雨', desc: '木系每次命中回复 0.4 气血', fx: { leech_wood: 0.4 } },
      { name: '枯木逢春', desc: '每秒回复 1 气血', fx: { regen: 1 } },
      { name: '藤萝', desc: '木系束缚、减速时长 +40%', fx: { dur_wood: 0.4 } },
    ],
    k: [
      { name: '生生不息', desc: '每斩杀一只魔怪回复 2 气血', fx: { healKill: 2 } },
      { name: '震卦天雷', desc: '每施法 6 次，自动降下一道天雷劈向最强敌人', fx: { thunderEvery: 6 } },
    ],
  },
  water: {
    n: [
      { name: '凝冰', desc: '冰封、减速时长 +40%', fx: { dur_water: 0.4 } },
      { name: '寒魄', desc: '冰封中被击杀的魔怪会冰爆', fx: { nova: 1 } },
      { name: '上善若水', desc: '水系冷却 -12%，范围 +15%', fx: { cd_water: 0.12, area_water: 0.15 } },
      { name: '润物', desc: '水系伤害 +12%', fx: { dmg_water: 0.12 } },
    ],
    k: [
      { name: '玄冰之心', desc: '你造成的所有减速都会附带 0.6 秒冰封', fx: { freezeOnSlow: 0.6 } },
      { name: '潮生潮落', desc: '水系法术施放后有 20% 几率立刻冷却完毕', fx: { reset_water: 0.2 } },
    ],
  },
  fire: {
    n: [
      { name: '燎原', desc: '灼烧中被击杀的魔怪会把火传给身边同伴', fx: { spread: 1 } },
      { name: '烈焰', desc: '火系伤害 +15%，灼烧伤害 +50%', fx: { dmg_fire: 0.15, burnMul: 0.5 } },
      { name: '离火', desc: '火系克制时伤害倍率再 +0.3', fx: { ke_fire: 0.3 } },
      { name: '星火', desc: '火系法术附带灼烧（12/秒，3 秒）', fx: { burnAdd: 12 } },
    ],
    k: [
      { name: '焚身以火', desc: '火系伤害 +50%，气血上限 -20%', fx: { dmg_fire: 0.5, hpPct: -0.2 } },
      { name: '凤凰涅槃', desc: '每节一次：气血归零时浴火重生，回复 50% 气血并焚烧四周', fx: { phoenix: 1 } },
    ],
  },
  earth: {
    n: [
      { name: '厚土', desc: '气血上限 +30', fx: { hp: 30 } },
      { name: '镇岳', desc: '眩晕时长 +50%', fx: { dur_earth: 0.5 } },
      { name: '山河', desc: '土系范围 +25%', fx: { area_earth: 0.25 } },
      { name: '磐石', desc: '土系伤害 +12%，受到伤害 -5%', fx: { dmg_earth: 0.12, dr: 0.05 } },
    ],
    k: [
      { name: '不动明王', desc: '受到伤害 -15%；被眩晕的魔怪受到伤害 +25%', fx: { dr: 0.15, stunVuln: 0.25 } },
      { name: '泰山压顶', desc: '土系法术有 30% 几率额外落下一块巨石', fx: { extraRock: 0.3 } },
    ],
  },
  body: {
    n: [
      { name: '铁骨', desc: '气血上限 +25', fx: { hp: 25 } },
      { name: '金钟罩', desc: '受到伤害 -8%', fx: { dr: 0.08 } },
      { name: '剑气护体', desc: '剑气反震冷却 -40%，伤害 ×2', fx: { repelCd: 0.4, repelDmg: 1 } },
      { name: '回元', desc: '每节开始时获得 30 点护盾', fx: { shield: 30 } },
    ],
    k: [
      { name: '金刚不坏', desc: '每节一次：受到致命伤害时免死，保留 1 点气血并无敌 2 秒', fx: { deathless: 1 } },
      { name: '以血还血', desc: '被近战攻击时，对攻击者造成 40 点反伤', fx: { thorns: 40 } },
    ],
  },
  mystic: {
    n: [
      { name: '一气化三清', desc: '所有法术有 12% 几率再施放一次', fx: { echo_all: 0.12 } },
      { name: '剑灵', desc: '召唤一柄剑灵随身作战', fx: { familiar: 1 } },
      { name: '因果轮回', desc: '每斩杀一只魔怪，全部法术冷却减少 0.25 秒', fx: { cdKill: 0.25 } },
      { name: '五行轮转', desc: '连续用不同五行施法，伤害每次 +8%（最多 5 层）', fx: { rotation: 0.08 } },
    ],
    k: [
      { name: '道法自然', desc: '法轮上的法术凑齐 4 种五行时，全伤害 +25%', fx: { harmony: 0.25 } },
      { name: '逍遥游', desc: '全部冷却 -20%；气血低于一半时再 -20%', fx: { cd_all: 0.2, cdLow: 0.2 } },
    ],
  },
};

// ---------------- 生成天赋盘 ----------------
const RING = 78;
export const TREE = buildTree();

function buildTree() {
  const nodes = {};
  const add = (id, o) => { nodes[id] = { id, links: new Set(), ...o }; return nodes[id]; };
  const link = (a, b) => { nodes[a].links.add(b); nodes[b].links.add(a); };
  const pol = (deg, r) => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r];
  add('root', { x: 0, y: 0, kind: 'root', name: '道心', desc: '修行的起点。从这里向任意方向点亮天赋。', fx: {}, sec: null });
  const n = SECTORS.length;
  SECTORS.forEach((S, si) => {
    const a0 = (si / n) * 360;
    const mins = minors(S.key);
    const sp = SPECIAL[S.key];
    let mi = 0;
    const minor = () => mins[mi++ % mins.length];
    const mk = (id, deg, ring, kind, data) => {
      const [x, y] = pol(deg, ring * RING);
      return add(id, { x, y, kind, sec: S.key, ...data });
    };
    // 主干：7 环
    for (let k = 1; k <= 7; k++) {
      const kind = k === 7 ? 'key' : k === 3 || k === 5 ? 'notable' : 'minor';
      const data = kind === 'key' ? sp.k[0] : kind === 'notable' ? sp.n[k === 3 ? 0 : 1] : minor();
      mk(`${S.key}-s${k}`, a0, k, kind, data);
      link(k === 1 ? 'root' : `${S.key}-s${k - 1}`, `${S.key}-s${k}`);
    }
    // 左臂：从第 2 环分出
    const L = [[2, -11], [3, -15], [4, -17], [5, -17], [6, -16]];
    L.forEach(([ring, off], j) => {
      const kind = j === 2 ? 'notable' : j === 4 ? 'notable' : 'minor';
      const data = kind === 'notable' ? sp.n[j === 2 ? 2 : 3] : minor();
      mk(`${S.key}-l${j}`, a0 + off, ring + 0.35, kind, data);
      link(j === 0 ? `${S.key}-s2` : `${S.key}-l${j - 1}`, `${S.key}-l${j}`);
    });
    // 右臂：从第 3 环分出，末端为第二基石
    const Rr = [[3, 11], [4, 15], [5, 17], [6, 17], [7, 15]];
    Rr.forEach(([ring, off], j) => {
      const kind = j === 4 ? 'key' : 'minor';
      const data = kind === 'key' ? sp.k[1] : minor();
      mk(`${S.key}-r${j}`, a0 + off, ring + 0.35, kind, data);
      link(j === 0 ? `${S.key}-s3` : `${S.key}-r${j - 1}`, `${S.key}-r${j}`);
    });
    // 主干与右臂横连
    link(`${S.key}-s5`, `${S.key}-r2`);
  });
  // 扇区之间的桥：第 4、6 环
  SECTORS.forEach((S, si) => {
    const T = SECTORS[(si + 1) % n];
    const mid = ((si + 0.5) / n) * 360;
    [[4, 'r1', 'l2'], [6, 'r3', 'l4']].forEach(([ring, a, b]) => {
      const [x, y] = pol(mid, (ring + 0.5) * RING);
      const id = `bridge-${S.key}-${T.key}-${ring}`;
      const fx = {};
      const parts = [];
      for (const K of [S.key, T.key]) {
        if (E[K]) { fx[`dmg_${K}`] = 0.05; parts.push(`${E[K]}系伤害 +5%`); }
        else if (K === 'body') { fx.hp = (fx.hp || 0) + 10; parts.push('气血 +10'); }
        else { fx.cd_all = (fx.cd_all || 0) + 0.03; parts.push('冷却 -3%'); }
      }
      add(id, { x, y, kind: 'minor', sec: 'bridge', name: `${S.name}${T.name}相生`, desc: parts.join('，'), fx });
      link(`${S.key}-${a}`, id);
      link(id, `${T.key}-${b}`);
    });
  });
  return nodes;
}

// ---------------- 等级与存档 ----------------
const KEY = 'ssfml.talents.v1';
export const MAX_LEVEL = 80;
export const xpNeed = (lv) => 30 + lv * 15;

export class Talents {
  constructor() {
    this.state = { heroes: {}, fast: true };
    try { Object.assign(this.state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* 忽略 */ }
    this.onLevel = null;
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch { /* 忽略 */ } }
  hero(style) {
    if (!this.state.heroes[style]) this.state.heroes[style] = { lv: 1, xp: 0, nodes: [] };
    return this.state.heroes[style];
  }
  /** 可用天赋点：每级 1 点（1 级即有 1 点） */
  points(style) { const h = this.hero(style); return h.lv - h.nodes.length; }

  addXp(style, n) {
    const h = this.hero(style);
    if (h.lv >= MAX_LEVEL) return;
    const k = (1 + (this.stats(style).xp || 0)) * (this.state.fast ? 10 : 1);
    h.xp += n * k;
    let up = 0;
    while (h.lv < MAX_LEVEL && h.xp >= xpNeed(h.lv)) { h.xp -= xpNeed(h.lv); h.lv++; up++; }
    this.save();
    if (up) this.onLevel?.(style, h.lv);
  }

  isOn(style, id) { return id === 'root' || this.hero(style).nodes.includes(id); }
  /** 可点亮：未点亮、有点数、且与已点亮节点相邻 */
  canAlloc(style, id) {
    if (this.isOn(style, id) || this.points(style) <= 0) return false;
    for (const l of TREE[id].links) if (this.isOn(style, l)) return true;
    return false;
  }
  alloc(style, id) {
    if (!this.canAlloc(style, id)) return false;
    this.hero(style).nodes.push(id);
    this.save();
    return true;
  }
  /** 可取消：取消后其余已点亮节点仍与道心连通 */
  canFree(style, id) {
    if (id === 'root' || !this.isOn(style, id)) return false;
    const on = new Set(this.hero(style).nodes.filter((x) => x !== id));
    const seen = new Set(['root']);
    const q = ['root'];
    while (q.length) {
      const c = q.pop();
      for (const l of TREE[c].links) if (on.has(l) && !seen.has(l)) { seen.add(l); q.push(l); }
    }
    return seen.size - 1 === on.size;
  }
  free(style, id) {
    if (!this.canFree(style, id)) return false;
    const h = this.hero(style);
    h.nodes = h.nodes.filter((x) => x !== id);
    this.save();
    return true;
  }
  resetNodes(style) { this.hero(style).nodes = []; this.save(); }

  /** 汇总当前角色所有天赋效果 */
  stats(style) {
    const out = {};
    for (const id of this.hero(style).nodes) {
      const fx = TREE[id]?.fx || {};
      for (const [k, v] of Object.entries(fx)) out[k] = (out[k] || 0) + v;
    }
    return out;
  }

  // 测试
  setFast(on) { this.state.fast = on; this.save(); }
  addLevels(style, n) { const h = this.hero(style); h.lv = Math.min(MAX_LEVEL, h.lv + n); this.save(); this.onLevel?.(style, h.lv); }
}
