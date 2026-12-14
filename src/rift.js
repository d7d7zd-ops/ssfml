// 终局玩法 · 幻境：幻境地图（等级、区域、词缀）的生成、效果汇总、关卡脚本与奖励
import { CHAPTERS } from './story.js';
import { BOSSES } from './bestiary.js';

export const RIFT_MAX_LV = 20;

const REGION_NAMES = {
  town: '青溪烟雨', ghost: '幽冥鬼市', forest: '万妖迷林', desert: '楼兰黄沙', ice: '蓬莱冰原',
  deepsea: '归墟龙渊', lava: '赤焰熔狱', stars: '碎星天宫', blood: '九幽血海',
};

/** 幻境区域：取自九章的场景、魔怪与首领 */
export const REGIONS = CHAPTERS.map((ch) => {
  const mix = {};
  const raids = new Set();
  const minis = [], finals = [];
  for (const s of ch.steps) {
    if (s.t === 'waves') {
      for (const [k, v] of Object.entries(s.mix)) mix[k] = (mix[k] || 0) + v;
      if (s.raid) raids.add(s.raid);
    }
    if (s.t === 'boss') (BOSSES[s.id].mini ? minis : finals).push(s.id);
  }
  const tot = Object.values(mix).reduce((a, b) => a + b, 0);
  for (const k in mix) mix[k] /= tot;
  return { id: ch.scene, no: ch.no, name: REGION_NAMES[ch.scene] || ch.name, color: ch.color, mix, raids: [...raids], minis, finals };
});
function regionOf(id) { return REGIONS.find((r) => r.id === id) || REGIONS[0]; }

/**
 * 词缀：bad 削弱玩家（奖励 +30%），good 强化玩家（奖励 +15%）。
 * fx 中的数值会被累加进 riftFx() 的结果。
 */
export const AFFIXES = {
  yaoqu: { name: '妖躯', bad: true, desc: '魔怪气血 +40%', fx: { hp: 0.4 } },
  xiongli: { name: '凶戾', bad: true, desc: '魔怪伤害 +30%', fx: { dmg: 0.3 } },
  jixing: { name: '疾行', bad: true, desc: '魔怪移速 +25%', fx: { spd: 0.25 } },
  qunmo: { name: '群魔', bad: true, desc: '魔怪数量 +35%', fx: { rate: 0.35 } },
  bawang: { name: '霸主', bad: true, desc: '首领气血 +60%', fx: { bossHp: 0.6 } },
  linggu: { name: '灵枯', bad: true, desc: '气血回复效果 -50%', fx: { heal: -0.5 } },
  zhise: { name: '滞涩', bad: true, desc: '法术冷却 +20%', fx: { cd: 0.2 } },
  xuebo: { name: '血薄', bad: true, desc: '气血上限 -25%', fx: { maxHp: -0.25 } },
  mizhang: { name: '迷障', bad: true, desc: '每隔一阵幻雾遮眼', fx: { fog: 1 } },
  jianyi: { name: '剑意', bad: false, desc: '法术伤害 +25%', fx: { power: 0.25 } },
  lingyong: { name: '灵涌', bad: false, desc: '法术冷却 -15%', fx: { cd: -0.15 } },
  huti: { name: '护体', bad: false, desc: '每重开始获得 60 点护盾', fx: { shield: 60 } },
  huichun: { name: '回春', bad: false, desc: '每秒回复 2 点气血', fx: { regen: 2 } },
  jinshen: { name: '金身', bad: false, desc: '受到伤害 -15%', fx: { dr: 0.15 } },
  fuyuan: { name: '福缘', bad: false, desc: '幻境奖励额外 +30%', fx: { reward: 0.3 } },
};
const BAD = Object.keys(AFFIXES).filter((k) => AFFIXES[k].bad);
const GOOD = Object.keys(AFFIXES).filter((k) => !AFFIXES[k].bad);

/** 品阶：按词缀数 */
export const RARITY = [
  { name: '凡品', color: '#8a8070' },
  { name: '灵品', color: '#3a8ad8' },
  { name: '仙品', color: '#9a4ad8' },
  { name: '神品', color: '#e08a10' },
];
export const rarityOf = (n) => RARITY[n >= 6 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0];

const pickW = (ws) => { let r = Math.random() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) return i; } return 0; };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** 随机生成一张幻境地图 */
export function rollMap(lv, opts = {}) {
  lv = Math.max(1, Math.min(RIFT_MAX_LV, Math.round(lv)));
  const region = opts.region || REGIONS[Math.floor(Math.random() * REGIONS.length)].id;
  const n = opts.affixes ?? pickW([10, 20, 22, 20, 14, 9, 5]);
  const bad = shuffle([...BAD]), good = shuffle([...GOOD]);
  const affixes = [];
  for (let i = 0; i < n; i++) affixes.push((Math.random() < 0.65 && bad.length) || !good.length ? bad.pop() : good.pop());
  return { kind: 'riftmap', lv, region, affixes };
}

/** 地图展示名 */
export function mapName(m) { return `${regionOf(m.region).name}·幻境`; }
export function mapRegion(m) { return regionOf(m.region); }

/** 奖励倍率：词缀越多越高 */
export function rewardMul(m) {
  let k = 1;
  for (const a of m.affixes) k += AFFIXES[a].bad ? 0.3 : 0.15;
  return k + (riftFx(m).reward || 0);
}

/** 汇总地图词缀效果 */
export function riftFx(m) {
  const o = { hp: 0, dmg: 0, spd: 0, rate: 0, bossHp: 0, heal: 0, cd: 0, maxHp: 0, fog: 0, power: 0, shield: 0, regen: 0, dr: 0, reward: 0 };
  for (const a of m?.affixes || []) for (const [k, v] of Object.entries(AFFIXES[a].fx)) o[k] += v;
  return o;
}

/** 幻境等级对应的魔怪强度（Lv1 约等于第七章，之后每级递增） */
export function riftMods(m) {
  const f = riftFx(m);
  const n = 6 + m.lv;
  return {
    hpMul: (1 + (n - 1) * 0.3) * (1 + f.hp),
    dmgMul: (1 + (n - 1) * 0.12) * (1 + f.dmg),
    spdMul: 1 + f.spd,
  };
}
/** 首领气血：按幻境等级换算到统一强度，不论原本出自哪一章 */
export function bossMods(m, id) {
  const f = riftFx(m);
  const spec = BOSSES[id];
  const target = (spec.mini ? 4800 : 15000) * (1 + (m.lv - 1) * 0.22) * (1 + f.bossHp);
  return { hpMul: target / spec.hp, dmgMul: (1 + (5 + m.lv) * 0.08) * (1 + f.dmg) };
}

const W = (dur, rate, mix, o = {}) => ({ t: 'waves', dur, rate, mix, ...o });
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/** 把幻境地图变成一份关卡脚本（与剧情章节同一套导演） */
export function riftChapter(m) {
  const r = regionOf(m.region);
  const f = riftFx(m);
  const rk = 1 / (1 + f.rate);
  const mini = pick(r.minis.length ? r.minis : r.finals);
  const fin = pick(r.finals.length ? r.finals : r.minis);
  const raid = r.raids[0] || Object.keys(r.mix)[0];
  const affTxt = m.affixes.length ? m.affixes.map((a) => AFFIXES[a].name).join('·') : '无词缀';
  return {
    no: Math.min(9, 6 + m.lv), name: mapName(m), scene: r.id, color: r.color,
    rift: m,
    mods: riftMods(m),
    bossMods: { [mini]: bossMods(m, mini), [fin]: bossMods(m, fin) },
    sectionTitle: `${mapName(m)} Lv${m.lv}`,
    steps: [
      { t: 'scene', id: r.id },
      { t: 'title', text: '幻境 · 初重', sub: `Lv${m.lv} · ${affTxt}` },
      { t: 'hint', text: m.affixes.length ? '幻境词缀：' + m.affixes.map((a) => `${AFFIXES[a].name}（${AFFIXES[a].desc}）`).join('，') : '此幻境平静无波，没有词缀。' },
      W(22, 1.0 * rk, r.mix),
      { t: 'title', text: '幻境 · 二重', sub: '幻象凝成强敌' },
      W(22, 0.9 * rk, r.mix, { raid }),
      { t: 'boss', id: mini },
      { t: 'title', text: '幻境 · 三重', sub: '幻境之主将现' },
      W(18, 0.85 * rk, r.mix),
      { t: 'title', text: '幻境之主', sub: BOSSES[fin].name },
      { t: 'boss', id: fin },
    ],
  };
}

/** 主线首领掉落：第五章起 */
export function storyDrop(chNo, mini) {
  if (chNo < 5) return null;
  if (Math.random() > (mini ? 0.35 : 1)) return null;
  const lv = { 5: 1, 6: 1, 7: 2, 8: 2, 9: 3 }[chNo] + (Math.random() < 0.25 ? 1 : 0);
  return rollMap(lv);
}

/** 破除幻境的奖励 */
export function riftLoot(m) {
  const k = rewardMul(m);
  const f = riftFx(m);
  const bad = m.affixes.filter((a) => AFFIXES[a].bad).length;
  const maps = [];
  const upChance = 0.3 + bad * 0.08;
  maps.push(rollMap(m.lv + (Math.random() < upChance ? 1 : 0)));
  let extra = (k - 1) * 0.6; // 词缀越多，额外地图越多
  while (extra > 0) { if (Math.random() < Math.min(1, extra)) maps.push(rollMap(m.lv + (Math.random() < upChance ? 1 : 0) - (Math.random() < 0.3 ? 1 : 0))); extra -= 1; }
  return {
    mul: k,
    xp: Math.round((40 + 20 * m.lv) * k),
    skillXp: Math.round((15 + 5 * m.lv) * k),
    pages: Math.max(1, Math.floor((1 + m.lv * 0.25) * k * (0.8 + Math.random() * 0.4))),
    maps,
    lucky: f.reward > 0,
  };
}
