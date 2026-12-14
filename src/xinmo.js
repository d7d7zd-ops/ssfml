// 终局玩法 · 心魔劫：连续渡过六重劫难（气血不回满），每渡一劫从三张“心念”里择一强化本局；
// 部分心念是“心魔低语”——力量更强但附带代价。最后一劫是照着你自己生出来的心魔本相。
import { REGIONS, AFFIXES } from './rift.js';
import { BOSSES } from './bestiary.js';
import { ELEMENTS, ELEM_ORDER, KE } from './skilldefs.js';
import { rollEquip } from './equipment.js';
import { rollGem } from './gems.js';

const KEY = 'ssfml.xinmo.v1';
export const JIE = ['风劫', '火劫', '幻劫', '雷劫', '魔劫', '心魔本相'];

/** 劫境强度：等价幻境等级 */
export const xinmoLv = (L) => 2 + (L - 1) * 2;

// ---------------- 心念（本局强化） ----------------
const EN = (e) => ELEMENTS[e].name;
export const BOONS = [
  { id: 'jianyi', name: '剑意', w: 3, desc: '法术伤害 +15%', fx: { dmg_all: 0.15 } },
  { id: 'jifeng', name: '疾风', w: 3, desc: '法术冷却 -10%', fx: { cd_all: 0.1 } },
  { id: 'huti', name: '护体', w: 3, desc: '每劫开始获得 40 护盾（立即获得一次）', fx: { shield: 40 } },
  { id: 'huichun', name: '回春', w: 3, desc: '每秒回复 1 气血', fx: { regen: 1 } },
  { id: 'jinshen', name: '金身', w: 3, desc: '受到伤害 -8%', fx: { dr: 0.08 } },
  { id: 'huixin', name: '会心', w: 3, desc: '暴击率 +10%，暴击伤害 +30%', fx: { crit_all: 0.1, critDmg: 0.3 } },
  { id: 'qiangshen', name: '强身', w: 3, desc: '气血上限 +15%', fx: { hpPct: 0.15 } },
  ...ELEM_ORDER.map((e) => ({ id: 'jing_' + e, name: `${EN(e)}行精通`, w: 1.2, desc: `${EN(e)}系伤害 +30%`, fx: { [`dmg_${e}`]: 0.3 } })),
  { id: 'echo', name: '一气化三清', w: 1, rare: true, desc: '所有法术 12% 几率再施放一次', fx: { echo_all: 0.12 } },
  { id: 'proj', name: '万剑', w: 1, rare: true, desc: '飞剑类法术额外 +1 道', fx: { proj_metal: 1 } },
  { id: 'chain', name: '雷霆', w: 1, rare: true, desc: '闪电类连锁 +2', fx: { chain: 2 } },
  { id: 'burn', name: '星火', w: 1, rare: true, desc: '火系法术附带灼烧（15/秒）', fx: { burnAdd: 15 } },
  { id: 'familiar', name: '剑灵', w: 1, rare: true, once: true, desc: '召唤剑灵随身作战', fx: { familiar: 1 } },
  { id: 'healKill', name: '生生不息', w: 1, rare: true, desc: '每斩杀一只魔怪回复 2 气血', fx: { healKill: 2 } },
  // 心魔低语：强力 + 代价（代价沿用幻境词缀效果）
  { id: 'fenshen', name: '焚身', w: 1.2, whisper: true, desc: '法术伤害 +40%', cost: '气血上限 -20%', fx: { dmg_all: 0.4 }, curse: { maxHp: -0.2 } },
  { id: 'shixin', name: '噬心', w: 1.2, whisper: true, desc: '法术伤害 +15%，斩杀回复 3 气血', cost: '魔怪伤害 +25%', fx: { dmg_all: 0.15, healKill: 3 }, curse: { dmg: 0.25 } },
  { id: 'kuangbei', name: '狂悖', w: 1.2, whisper: true, desc: '法术冷却 -20%', cost: '魔怪移速 +20%', fx: { cd_all: 0.2 }, curse: { spd: 0.2 } },
  { id: 'tannian', name: '贪念', w: 1.2, whisper: true, desc: '本局奖励 +60%', cost: '魔怪气血 +30%', fx: {}, curse: { hp: 0.3, reward: 0.6 } },
  { id: 'nixing', name: '血脉逆行', w: 1.2, whisper: true, desc: '暴击率 +20%，暴击伤害 +50%', cost: '气血回复效果 -50%', fx: { crit_all: 0.2, critDmg: 0.5 }, curse: { heal: -0.5 } },
];
/** 抽三张不同的心念 */
export function drawBoons(taken = []) {
  const pool = BOONS.filter((b) => !(b.once && taken.includes(b.id)));
  const out = [];
  while (out.length < 3 && pool.length) {
    let r = Math.random() * pool.reduce((a, b) => a + b.w, 0);
    let i = 0;
    for (; i < pool.length; i++) { r -= pool[i].w; if (r <= 0) break; }
    out.push(pool.splice(Math.min(i, pool.length - 1), 1)[0]);
  }
  return out;
}

// ---------------- 心魔本相：按角色生成的镜像首领 ----------------
const LOOKS = {
  female: { body: 'humanoid', c: 0x2a1a3a, robe: 0x2a2040, skin: 0xb8a8c8, hair: 0xf0f0f8, weapon: 'sword', weaponC: 0xff2a60, horns: 'small', hornC: 0x1a0a1a, aura: 0xb020ff, eyes: { glow: true } },
  male: { body: 'humanoid', c: 0x3a2a1a, robe: 0x2a2018, skin: 0xa89070, hat: 'tall', hatC: 0x1a1410, weapon: 'blade', weaponC: 0xff4020, aura: 0xff3020, eyes: { glow: true } },
  taoist: { body: 'humanoid', c: 0x1a1a3a, robe: 0x14142a, skin: 0xa8a8c8, hat: 'crown', hatC: 0x8a6a1a, weapon: 'staff', weaponC: 0xffd060, aura: 0xffb020, eyes: { glow: true } },
};
/** 克制某五行（对它有抗性）的五行 */
const resisterOf = (e) => Object.keys(KE).find((k) => KE[k] === e);
/** 生成/刷新镜像首领：二三阶段的五行专门抵抗你最常用的两种五行 */
export function makeMirror(style, heroName, elems) {
  const count = {};
  for (const e of elems) count[e] = (count[e] || 0) + 1;
  const top = Object.keys(count).sort((a, b) => count[b] - count[a]);
  const e1 = resisterOf(top[0] || 'metal'), e2 = resisterOf(top[1] || top[0] || 'fire');
  const id = 'xinmo_' + style;
  BOSSES[id] = {
    name: `心魔·${heroName.split('·').pop().trim()}`, title: '你心中的另一个自己', elem: top[0] || 'metal', hp: 22000, scale: 2.0, z: -9, shot: LOOKS[style].aura,
    look: LOOKS[style],
    phases: [
      { at: 1, idle: 1.5, acts: ['volley', 'barrage', 'lock', 'charge'], say: '你的剑招……我全都会。' },
      { at: 0.66, elem: e1, idle: 1.25, acts: ['clone', 'barrage', 'fog', 'charge', 'volley'], say: `你最倚仗${EN(top[0] || 'metal')}行？那我便化为${EN(e1)}。` },
      { at: 0.33, elem: e2, idle: 1.0, acts: ['summon', 'charge', 'barrage', 'lock', 'quake'], say: '放下吧……执念越深，我越强。' },
    ],
    summon: ['heartshade', 'heartshade'], clone: 'heartshade', say: '我是你不敢面对的那一半。',
  };
  return id;
}

const MINIS = Object.keys(BOSSES).filter((k) => BOSSES[k].mini);
const FINALS = Object.keys(BOSSES).filter((k) => !BOSSES[k].mini && !BOSSES[k].legacy && k !== 'demonlord' && !k.startsWith('xinmo_'));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const W = (dur, rate, mix, o = {}) => ({ t: 'waves', dur, rate, mix, ...o });

/**
 * 一局心魔劫的关卡脚本
 * @param {number} L 劫境
 * @param {string} mirror 镜像首领 id
 * @param {() => object} curse 读取本局累计代价（魔怪强度随之变化）
 */
export function xinmoChapter(L, mirror, curse) {
  const lv = xinmoLv(L);
  const regs = [...REGIONS].sort(() => Math.random() - 0.5);
  const mini = pick(MINIS), fin = pick(FINALS);
  const steps = [];
  const add = (...s) => steps.push(...s);
  add({ t: 'scene', id: regs[0].id },
    { t: 'say', lines: [['narr', '灵台之中，雾气翻涌。一道与你一模一样的身影，在雾的另一端睁开了眼睛。'], ['mirror', '渡过六重劫难，你才有资格见我。']] });
  add({ t: 'title', text: `第一劫 · ${JIE[0]}`, sub: `劫境 ${L}` }, W(20, 0.95, regs[0].mix), { t: 'boon' });
  add({ t: 'scene', id: regs[1].id }, { t: 'title', text: `第二劫 · ${JIE[1]}`, sub: '妖群自四方扑来' }, W(22, 0.9, regs[1].mix, { raid: regs[1].raids[0] }), { t: 'boon' });
  add({ t: 'scene', id: regs[2].id }, { t: 'title', text: `第三劫 · ${JIE[2]}`, sub: BOSSES[mini].name }, W(8, 1.0, regs[2].mix), { t: 'boss', id: mini }, { t: 'boon' });
  add({ t: 'scene', id: regs[3].id }, { t: 'title', text: `第四劫 · ${JIE[3]}`, sub: '天雷每隔数息劈落，敌我不分' },
    { t: 'hint', text: '劫雷会劈中魔怪，也会劈中你——速战速决！' }, W(22, 0.95, regs[3].mix, { thunder: true }), { t: 'boon' });
  add({ t: 'scene', id: regs[4].id }, { t: 'title', text: `第五劫 · ${JIE[4]}`, sub: BOSSES[fin].name }, W(8, 1.0, regs[4].mix), { t: 'boss', id: fin }, { t: 'boon' });
  add({ t: 'scene', id: 'blood' }, { t: 'title', text: `第六劫 · ${JIE[5]}`, sub: '斩断心魔' },
    { t: 'say', lines: [['mirror', '你终于来了。'], ['hero', '你是我的执念。今日，我来了断它。'], ['mirror', '那就试试看——用我们共同的剑。']] },
    { t: 'boss', id: mirror });

  const cf = () => curse();
  return {
    no: 9, name: `心魔劫·劫境${L}`, scene: regs[0].id, color: '#a040e0',
    xinmo: L, rift: { lv, affixes: [] },
    sectionTitle: `心魔劫 · 劫境 ${L}`,
    modsFn: () => {
      const c = cf();
      const n = 6 + lv;
      return { hpMul: (1 + (n - 1) * 0.3) * (1 + (c.hp || 0)), dmgMul: (1 + (n - 1) * 0.12) * (1 + (c.dmg || 0)), spdMul: 1 + (c.spd || 0) };
    },
    bossModsFn: (id) => {
      const c = cf();
      const spec = BOSSES[id];
      const base = id.startsWith('xinmo_') ? 22000 : spec.mini ? 4800 : 15000;
      const target = base * (1 + (lv - 1) * 0.22) * (1 + (c.hp || 0) * 0.5);
      return { hpMul: target / spec.hp, dmgMul: (1 + (5 + lv) * 0.08) * (1 + (c.dmg || 0)) };
    },
    steps,
  };
}

/** 结算：按渡过的劫数给奖励；全部渡过额外奖励，首次渡过该劫境必得套装 */
export function xinmoLoot(L, cleared, win, first, mul) {
  const k = mul;
  const out = {
    xp: Math.round((30 + 10 * L) * cleared * k),
    mats: Math.round((8 + 4 * L) * cleared * k),
    gems: [], gear: [],
  };
  for (let i = 0; i < Math.floor(cleared / 2 * k); i++) out.gems.push(rollGem(Math.min(5, 1 + Math.floor(L / 3) + (Math.random() < 0.2 ? 1 : 0))));
  const ilv = Math.round(10 + L * 3);
  if (cleared >= 3) out.gear.push(rollEquip({ lv: ilv, qw: [0, 40, 45, 15 + L * 2], setChance: 0.1 }));
  if (win) out.gear.push(rollEquip({ lv: ilv, qw: [0, 10, 50, 40 + L * 3], setChance: first ? 1 : 0.25 }));
  return out;
}

export class XinmoProgress {
  constructor() {
    this.state = { best: 0, runs: 0 };
    try { Object.assign(this.state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* 忽略 */ }
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch { /* 忽略 */ } }
  get best() { return this.state.best; }
  clear(L) { const first = L > this.state.best; if (first) this.state.best = L; this.save(); return first; }
}

// ---------------- 界面 ----------------
function art() {
  return `<svg class="xm-art" viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice">
    <defs><radialGradient id="xmbg" cx="50%" cy="55%" r="70%"><stop offset="0" stop-color="#6a2a8a"/><stop offset="1" stop-color="#140a20"/></radialGradient></defs>
    <rect width="400" height="230" fill="url(#xmbg)"/>
    <g class="xm-swirl">${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="200" cy="120" rx="${150 - i * 26}" ry="${70 - i * 11}" fill="none" stroke="${i % 2 ? '#ff3060' : '#b040ff'}" stroke-width="2" opacity="${0.25 + i * 0.12}" transform="rotate(${i * 18} 200 120)"/>`).join('')}</g>
    <g filter="url(#hd-rough)">
      <path d="M200 52 Q244 54 250 104 Q254 150 200 176 Q146 150 150 104 Q156 54 200 52 Z" fill="#f6efe6" stroke="#2b1d14" stroke-width="3"/>
      <path d="M200 52 Q244 54 250 104 Q254 150 200 176 Z" fill="#1a0a24" stroke="#2b1d14" stroke-width="3"/>
      <path d="M170 100 Q178 92 186 100" stroke="#2b1d14" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M214 98 L232 94 L226 106 Z" fill="#ff2a50"/>
      <path d="M180 140 Q190 146 200 142" stroke="#2b1d14" stroke-width="3" fill="none"/><path d="M200 142 Q212 150 224 136" stroke="#ff2a50" stroke-width="3" fill="none"/>
    </g>
    <text x="200" y="214" text-anchor="middle" class="xm-quote">“我是你不敢面对的那一半。”</text>
  </svg>`;
}

export class XinmoView {
  /** @param {object} o { onStart(L), onBack(), test(act) } */
  constructor(root, prog, o) {
    this.root = root; this.prog = prog; this.o = o;
    root.innerHTML = `
      <div class="wm-head"><div><b>心魔劫</b><span class="wm-bonus xm-best"></span></div><button class="sp-x" data-act="back">✕</button></div>
      <div class="eg-body"><div class="xm-top">${art()}</div><div class="xm-card panel"></div></div>
      <div class="wm-foot"><span class="tw-tip">死亡也会按已渡过的劫数结算</span><span class="wm-test">测试</span><button class="wm-tb" data-act="t-up">+3 劫境</button><button class="wm-tb" data-act="t-reset">重置</button></div>`;
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-act=back]')) { this.o.onBack(); return; }
      if (e.target.closest('[data-act=go]')) { this.o.onStart(this.L); return; }
      const d = e.target.closest('[data-dl]');
      if (d) { this.L = Math.max(1, Math.min(this.prog.best + 1, this.L + +d.dataset.dl)); this.render(); return; }
      const t = e.target.closest('[data-act^=t-]');
      if (t) { this.o.test?.(t.dataset.act); this.L = this.prog.best + 1; this.render(); }
    });
  }
  open(L) { this.L = L || this.prog.best + 1; this.root.classList.remove('hidden'); this.render(); }
  close() { this.root.classList.add('hidden'); }
  render() {
    const L = this.L, best = this.prog.best;
    this.root.querySelector('.xm-best').textContent = `最高渡过 劫境 ${best}`;
    this.root.querySelector('.xm-card').innerHTML = `
      <div class="xm-sel"><button data-dl="-1" ${L <= 1 ? 'disabled' : ''}>◀</button><div><small>劫境</small><b>${L}</b></div><button data-dl="1" ${L > best ? 'disabled' : ''}>▶</button></div>
      <div class="wm-scene">魔怪强度约等于幻境 Lv${xinmoLv(L)} · 气血不会在劫与劫之间回满</div>
      <div class="xm-jie">${JIE.map((j, i) => `<span class="${i === 5 ? 'last' : ''}"><em>${'一二三四五六'[i]}</em>${j}</span>`).join('')}</div>
      <div class="xm-rule">每渡一劫，从三张<b>心念</b>中择一，强化只在本局有效。<b class="w">心魔低语</b>力量更强，但会让魔怪变强或削弱自身。第六劫的心魔照你而生，会化为抵抗你最常用五行的属性。</div>
      <div class="wm-reward">奖励：按渡过劫数给修为、玄晶、灵石、装备；渡完六劫额外装备${L > best ? '，<b>首次渡过必得套装</b>' : ''}</div>
      <button class="btn-main" data-act="go">入劫</button>`;
  }
}

/** 心念卡片 HTML */
export function boonCard(b, i) {
  const tag = b.whisper ? '心魔低语' : b.rare ? '稀有' : '心念';
  return `<button class="xm-boon ${b.whisper ? 'whisper' : b.rare ? 'rare' : ''}" data-boon="${i}">
    <i>${tag}</i><b>${b.name}</b><span class="good">${b.desc}</span>${b.cost ? `<span class="bad">代价：${b.cost}</span>` : ''}</button>`;
}
export { AFFIXES };
