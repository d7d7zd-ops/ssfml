// 装备数据：六个部位、底材、词条、三套套装、法宝特效、强化
import { ELEMENTS } from './skilldefs.js';

export const SLOTS = [
  { id: 'weapon', name: '兵器', show: true },
  { id: 'crown', name: '头冠', show: true },
  { id: 'robe', name: '法袍', show: true },
  { id: 'jade', name: '玉佩' },
  { id: 'charm', name: '护符' },
  { id: 'treasure', name: '法宝' },
];
export const SLOT_MAP = Object.fromEntries(SLOTS.map((s) => [s.id, s]));

/** 品阶：0 凡 1 灵 2 仙 3 神，4 套装 */
export const QUALITY = [
  { name: '凡品', color: '#8a8070', mul: 1, subs: 0, salvage: 2 },
  { name: '灵品', color: '#3a8ad8', mul: 1.3, subs: 1, salvage: 5 },
  { name: '仙品', color: '#9a4ad8', mul: 1.7, subs: 2, salvage: 12 },
  { name: '神品', color: '#e08a10', mul: 2.2, subs: 3, salvage: 30 },
  { name: '套装', color: '#2a9a5a', mul: 1.9, subs: 2, salvage: 20 },
];

/** 属性展示：fmt 'pct' 百分比 / 'int' 整数 / 'f1' 一位小数 */
const EN = (e) => ELEMENTS[e].name;
export const STAT_INFO = {
  dmg_all: ['法术伤害', 'pct'], crit_all: ['暴击率', 'pct'], critDmg: ['暴击伤害', 'pct'], cd_all: ['法术冷却缩减', 'pct'],
  hp: ['气血上限', 'int'], hpPct: ['气血上限', 'pct'], dr: ['受到伤害降低', 'pct'], regen: ['每秒回复气血', 'f1'],
  healKill: ['斩杀回复气血', 'f1'], shield: ['每节护盾', 'int'], thorns: ['近战反伤', 'int'],
  ...Object.fromEntries(['metal', 'wood', 'water', 'fire', 'earth'].flatMap((e) => [
    [`dmg_${e}`, [`${EN(e)}系伤害`, 'pct']], [`area_${e}`, [`${EN(e)}系范围`, 'pct']],
  ])),
};
export function fmtStat(k, v) {
  const [name, f] = STAT_INFO[k] || [k, 'f1'];
  const val = f === 'pct' ? `${Math.round(v * 1000) / 10}%` : f === 'int' ? Math.round(v) : (Math.round(v * 10) / 10);
  return `${name} +${val}`;
}

/** 底材：每个部位几种外观，主属性固定 */
export const BASES = {
  weapon: [
    { id: 'qingfeng', name: '青锋剑', look: { blade: 0xe8f6ff, glow: 0x3aa8e0, guard: 0xf2c14e, tassel: 0xe04a3c } },
    { id: 'chixiao', name: '赤霄剑', look: { blade: 0xffe0d0, glow: 0xff5020, guard: 0x8a2a1a, tassel: 0xffb030 } },
    { id: 'zidian', name: '紫电剑', look: { blade: 0xf0e0ff, glow: 0xa050ff, guard: 0x3a2a5a, tassel: 0xc080ff } },
    { id: 'biluo', name: '碧落剑', look: { blade: 0xe0fff0, glow: 0x30d090, guard: 0x2a6a4a, tassel: 0x80ffc0 } },
    { id: 'xuantie', name: '玄铁重剑', look: { blade: 0x5a5a6a, glow: 0x8a8aa0, guard: 0x2a2a30, tassel: 0x9a2a2a, glowK: 0.15 } },
  ],
  crown: [
    { id: 'yuguan', name: '白玉冠', look: { type: 'ring', c: 0xf4f4ec, gem: 0x4fcf9f } },
    { id: 'zijin', name: '紫金冠', look: { type: 'tall', c: 0xe0b040, gem: 0xa050ff } },
    { id: 'fengling', name: '凤翎冠', look: { type: 'feather', c: 0xf2c14e, gem: 0xe04a3c, f: 0xff7a30 } },
    { id: 'qinglian', name: '青莲冠', look: { type: 'lotus', c: 0x7ad8c0, gem: 0xf2c14e } },
  ],
  robe: [
    { id: 'yunwen', name: '云纹法袍', look: { main: 0xf8f5ee, trim: 0x3f8fd6 } },
    { id: 'chixia', name: '赤霞羽衣', look: { main: 0xf8e0d0, trim: 0xd0402a } },
    { id: 'mozhu', name: '墨竹长衫', look: { main: 0xdfe8d8, trim: 0x2a4a3a } },
    { id: 'zishou', name: '紫绶仙衣', look: { main: 0xece0f8, trim: 0x7a3aa8 } },
    { id: 'xuanqing', name: '玄青道袍', look: { main: 0x3a4660, trim: 0xf2c14e } },
  ],
  jade: ['metal', 'wood', 'water', 'fire', 'earth'].map((e) => ({ id: 'jade_' + e, name: `${EN(e)}灵玉佩`, elem: e })),
  charm: [
    { id: 'pingan', name: '平安符', main: { hpPct: 0.05 } },
    { id: 'huichun', name: '回春符', main: { regen: 0.5 } },
    { id: 'jingang', name: '金刚符', main: { shield: 25 } },
  ],
  treasure: [
    { id: 'bagua', name: '八卦镜' }, { id: 'zijinling', name: '紫金铃' }, { id: 'kunxian', name: '捆仙绳' }, { id: 'baoping', name: '玉净瓶' },
  ],
};

/** 主属性（Lv1 凡品数值） */
export function mainStat(slot, base) {
  switch (slot) {
    case 'weapon': return { dmg_all: 0.08 };
    case 'crown': return { crit_all: 0.03, critDmg: 0.1 };
    case 'robe': return { hp: 25, dr: 0.02 };
    case 'jade': return { [`dmg_${base.elem}`]: 0.12 };
    case 'charm': return base.main;
    case 'treasure': return { cd_all: 0.04 };
    default: return {};
  }
}

/** 副词条池（Lv1 数值） */
export const SUBS = {
  dmg_all: 0.03, crit_all: 0.015, critDmg: 0.06, cd_all: 0.015, hp: 12, hpPct: 0.025, dr: 0.015, regen: 0.2, healKill: 0.4, shield: 10, thorns: 12,
  dmg_metal: 0.05, dmg_wood: 0.05, dmg_water: 0.05, dmg_fire: 0.05, dmg_earth: 0.05,
  area_metal: 0.04, area_wood: 0.04, area_water: 0.04, area_fire: 0.04, area_earth: 0.04,
};
/** 数值随装备等级成长；减伤、冷却等上限类属性成长更慢 */
const SLOW = new Set(['dr', 'cd_all', 'crit_all', 'hpPct', 'regen', 'healKill']);
export const lvScale = (k, lv) => 1 + (lv - 1) * (SLOW.has(k) ? 0.04 : 0.1);

/** 神品法宝特效 */
export const LEGENDS = [
  { id: 'echo', name: '一气化三清', desc: '所有法术 8% 几率再施放一次', fx: { echo_all: 0.08 } },
  { id: 'chain', name: '雷公鼓', desc: '闪电类连锁 +1', fx: { chain: 1 } },
  { id: 'proj', name: '万剑匣', desc: '飞剑类法术额外 +1 道', fx: { proj_metal: 1 } },
  { id: 'rock', name: '翻天印', desc: '土系法术 20% 几率额外落下一块巨石', fx: { extraRock: 0.2 } },
  { id: 'burn', name: '三昧真火', desc: '火系法术附带灼烧（10/秒）', fx: { burnAdd: 10 } },
  { id: 'freeze', name: '玄冰珠', desc: '你造成的减速附带 0.4 秒冰封', fx: { freezeOnSlow: 0.4 } },
  { id: 'familiar', name: '剑灵葫芦', desc: '召唤剑灵随身作战', fx: { familiar: 1 } },
  { id: 'phoenix', name: '凤凰翎', desc: '气血归零时浴火重生一次', fx: { phoenix: 1 } },
];

/** 三套套装：每套 6 件，2/4/6 件生效 */
export const SETS = {
  qingming: {
    name: '青冥剑冢', color: '#3aa8e0', elem: 'metal',
    names: { weapon: '青冥剑', crown: '青冥冠', robe: '青冥剑袍', jade: '青冥剑佩', charm: '青冥剑符', treasure: '青冥剑匣' },
    looks: { weapon: { blade: 0xdff4ff, glow: 0x40c8ff, guard: 0xc0d8e8, tassel: 0x3aa8e0, glowK: 0.7 }, crown: { type: 'tall', c: 0xc0d8e8, gem: 0x40c8ff }, robe: { main: 0xeef6ff, trim: 0x2a7ab8 } },
    bonus: [
      { n: 2, desc: '金系伤害 +20%', fx: { dmg_metal: 0.2 } },
      { n: 4, desc: '飞剑类法术额外 +1 道，暴击率 +8%', fx: { proj_metal: 1, crit_all: 0.08 } },
      { n: 6, desc: '万剑归宗：金系法术 25% 几率再施放一次', fx: { echo_metal: 0.25 } },
    ],
  },
  lihuo: {
    name: '离火焚天', color: '#ff6a30', elem: 'fire',
    names: { weapon: '焚天剑', crown: '离火冠', robe: '离火羽衣', jade: '离火玉', charm: '离火符', treasure: '离火葫芦' },
    looks: { weapon: { blade: 0xfff0d0, glow: 0xff4010, guard: 0x5a1a10, tassel: 0xffc040, glowK: 0.8 }, crown: { type: 'feather', c: 0xd04020, gem: 0xffd040, f: 0xff8030 }, robe: { main: 0xfbe6d6, trim: 0xc0301a } },
    bonus: [
      { n: 2, desc: '火系伤害 +20%', fx: { dmg_fire: 0.2 } },
      { n: 4, desc: '火系法术附带灼烧（15/秒），灼烧伤害 +50%', fx: { burnAdd: 15, burnMul: 0.5 } },
      { n: 6, desc: '燎原：灼烧中的魔怪死亡时火势蔓延；火系克制倍率 +0.4', fx: { spread: 1, ke_fire: 0.4, dmg_fire: 0.2 } },
    ],
  },
  xuanwu: {
    name: '玄武镇岳', color: '#8a7a40', elem: 'earth',
    names: { weapon: '镇岳重剑', crown: '玄武冠', robe: '玄武甲衣', jade: '镇岳石佩', charm: '玄武符', treasure: '镇岳印' },
    looks: { weapon: { blade: 0x8a8070, glow: 0xd0a040, guard: 0x3a3020, tassel: 0x2a6a4a, glowK: 0.3 }, crown: { type: 'ring', c: 0x5a5040, gem: 0x4fcf9f }, robe: { main: 0x6a6450, trim: 0x2a5a3a } },
    bonus: [
      { n: 2, desc: '气血上限 +15%', fx: { hpPct: 0.15 } },
      { n: 4, desc: '受到伤害 -12%，近战反伤 60', fx: { dr: 0.12, thorns: 60 } },
      { n: 6, desc: '玄武不坏：每节免死一次，每节开始获得 80 护盾', fx: { deathless: 1, shield: 80 } },
    ],
  },
};
export const SET_IDS = Object.keys(SETS);

/** 强化：最高 +15，每级主属性 +10%；+6 起有失败几率（失败只损失玄晶） */
export const ENH_MAX = 15;
export const enhRate = (e) => (e < 5 ? 1 : [0.8, 0.7, 0.6, 0.5, 0.4, 0.35, 0.3, 0.25, 0.2, 0.15][e - 5]);
export const enhCost = (it) => Math.ceil((3 + it.enh * 2) * (1 + it.lv * 0.06) * (it.q >= 3 ? 1.5 : 1));
export const MAT_NAME = '玄晶';
