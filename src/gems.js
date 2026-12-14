// 灵石：镶嵌在技能上的辅助石，只改变所镶的那个技能。1~5 级，三颗同级可合成高一级。
import { ELEMENTS } from './skilldefs.js';

export const GEM_MAX = 5;
export const GEM_LV_COLOR = ['#9a9080', '#3aa84a', '#3a8ad8', '#9a4ad8', '#e08a10'];
export const GEM_LV_NAME = ['一品', '二品', '三品', '四品', '五品'];

const pct = (v) => `${Math.round(v * 100)}%`;
/**
 * 每种灵石：apply(p, L) 修改技能参数；desc(L) 说明。部分灵石有代价。
 */
export const GEMS = {
  ruijin: { name: '锐金石', tag: '精进', elem: 'metal', glyph: '锐',
    desc: (L) => `伤害 +${pct(0.12 + 0.04 * L)}`,
    apply: (p, L) => { p.dmg *= 1.12 + 0.04 * L; if (p.burst) p.burst *= 1.12 + 0.04 * L; } },
  jifeng: { name: '疾风石', tag: '迅捷', elem: 'wood', glyph: '疾',
    desc: (L) => `冷却 -${pct(0.08 + 0.03 * L)}`,
    apply: (p, L) => { p.cd *= 0.92 - 0.03 * L; } },
  fenguang: { name: '分光石', tag: '分光', elem: 'metal', glyph: '分',
    desc: (L) => `在落点周围多施放 1 次，伤害 -${pct(0.5 - 0.06 * L)}`,
    apply: (p, L) => { p.multi = p.multi ? { ...p.multi, k: p.multi.k + 1 } : { k: 2, spread: 2.2 }; p.dmg *= 0.5 + 0.06 * L; } },
  huixiang: { name: '回响石', tag: '回响', elem: 'water', glyph: '响',
    desc: (L) => `片刻后原地再施放一次，伤害 -${pct(0.5 - 0.08 * L)}`,
    apply: (p, L) => { p.repeat = (p.repeat || 0) + 1; p.dmg *= 0.5 + 0.08 * L; } },
  yanxin: { name: '炎心石', tag: '灼烧', elem: 'fire', glyph: '炎',
    desc: (L) => `命中附带灼烧 ${6 + 5 * L}/秒，持续 3 秒`,
    apply: (p, L) => { const b = 6 + 5 * L; p.burn = p.burn ? [p.burn[0] + b, Math.max(3, p.burn[1])] : [b, 3]; } },
  hansui: { name: '寒髓石', tag: '寒髓', elem: 'water', glyph: '寒',
    desc: (L) => `命中减速 ${pct(0.2 + 0.06 * L)}（2 秒）${L >= 5 ? '，并冰封 0.4 秒' : ''}`,
    apply: (p, L) => { const s = 0.2 + 0.06 * L; p.slow = p.slow ? [Math.max(p.slow[0], s), Math.max(p.slow[1], 2)] : [s, 2]; if (L >= 5) p.freeze = Math.max(p.freeze || 0, 0.4); } },
  zhenlei: { name: '震雷石', tag: '震慑', elem: 'wood', glyph: '震',
    desc: (L) => `命中眩晕 +${(0.12 + 0.06 * L).toFixed(2)} 秒，冷却 +10%`,
    apply: (p, L) => { p.stun = (p.stun || 0) + 0.12 + 0.06 * L; p.cd *= 1.1; } },
  pojun: { name: '破军石', tag: '破甲', elem: 'earth', glyph: '破',
    desc: (L) => `命中使魔怪易伤 ${pct(0.08 + 0.04 * L)}（3 秒）`,
    apply: (p, L) => { const v = 0.08 + 0.04 * L; p.vuln = p.vuln ? [Math.max(p.vuln[0], v), 3] : [v, 3]; } },
  huixin: { name: '会心石', tag: '会心', elem: 'fire', glyph: '心',
    desc: (L) => `暴击率 +${pct(0.06 + 0.04 * L)}`,
    apply: (p, L) => { p.crit = (p.crit || 0) + 0.06 + 0.04 * L; } },
  lingquan: { name: '灵泉石', tag: '汲取', elem: 'wood', glyph: '泉',
    desc: (L) => `每次命中回复 ${(0.2 + 0.2 * L).toFixed(1)} 气血`,
    apply: (p, L) => { p.leech = (p.leech || 0) + 0.2 + 0.2 * L; } },
  wuxing: { name: '五行石', tag: '克制', elem: 'earth', glyph: '克',
    desc: (L) => `克制魔怪时伤害倍率再 +${(0.15 + 0.1 * L).toFixed(2)}`,
    apply: (p, L) => { p.keBonus = (p.keBonus || 0) + 0.15 + 0.1 * L; } },
};
export const GEM_IDS = Object.keys(GEMS);

/** 技能境界对应的孔数：小成 1、圆满 2、通神 3 */
export const socketCount = (lv) => (lv >= 6 ? 3 : lv >= 4 ? 2 : lv >= 2 ? 1 : 0);
export const SOCKET_NEED = ['小成（Lv2）', '圆满（Lv4）', '通神（Lv6）'];

/** 把镶嵌的灵石作用到技能参数上 */
export function applyGems(p, gems) {
  for (const g of gems) if (g && GEMS[g.gem]) GEMS[g.gem].apply(p, g.lv);
  return p;
}

export function rollGem(lv = 1) {
  return { kind: 'gem', gem: GEM_IDS[Math.floor(Math.random() * GEM_IDS.length)], lv: Math.max(1, Math.min(GEM_MAX, Math.round(lv))) };
}
export const gemName = (g) => `${GEM_LV_NAME[g.lv - 1]}·${GEMS[g.gem].name}`;

/** 手绘灵石图标：多面宝石 + 篆字 + 品级点 */
export function gemIcon(g, size = 40) {
  const G = GEMS[g.gem];
  const c = ELEMENTS[G.elem].color;
  const rim = GEM_LV_COLOR[g.lv - 1];
  const pips = Array.from({ length: g.lv }, (_, i) => `<circle cx="${(i - (g.lv - 1) / 2) * 7}" cy="27" r="2.6" fill="${rim}" stroke="#2b1d14" stroke-width="1"/>`).join('');
  return `<svg class="gem-ico" width="${size}" height="${size}" viewBox="-30 -30 60 62"><g filter="url(#hd-rough)">
    <path d="M0 -24 L20 -10 L20 10 L0 24 L-20 10 L-20 -10 Z" fill="${c}" stroke="#2b1d14" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M0 -24 L0 -10 L20 -10 M0 -10 L-20 -10 M-20 10 L0 2 L20 10 M0 2 L0 24" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.6"/>
    <path d="M-12 -14 L-4 -20" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>
    <text x="0" y="6" text-anchor="middle" class="gem-glyph">${G.glyph}</text>${pips}</svg>`;
}
