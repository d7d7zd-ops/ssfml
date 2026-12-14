// 终局玩法 · 镇妖塔：逐层攀登。每层魔怪五行固定、带“塔规”；五层一强敌，十层一镇守首领。
// 无需消耗道具；首通奖励丰厚（玄晶、灵石、装备），重复挑战奖励较少。
import { REGIONS, AFFIXES, riftMods, bossMods } from './rift.js';
import { BOSSES } from './bestiary.js';
import { ELEMENTS, ELEM_ORDER } from './skilldefs.js';
import { rollEquip } from './equipment.js';
import { rollGem } from './gems.js';
import { rollMap } from './rift.js';
import { MAT_NAME } from './equipdefs.js';

const KEY = 'ssfml.tower.v1';
const BAD = Object.keys(AFFIXES).filter((k) => AFFIXES[k].bad);
/** 可复现的随机数：同一层每次都一样 */
function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** 第 f 层的配置 */
export function towerFloor(f) {
  const rnd = seeded(f * 9973 + 17);
  const region = REGIONS[Math.floor((f - 1) / 10) % REGIONS.length];
  const kind = f % 10 === 0 ? 'boss' : f % 5 === 0 ? 'elite' : 'horde';
  const lv = 1 + (f - 1) * 0.35;
  const elem = ELEM_ORDER[Math.floor(rnd() * 5)];
  const nRules = f <= 3 ? 0 : Math.min(4, 1 + Math.floor(f / 25));
  const pool = [...BAD];
  const rules = [];
  for (let i = 0; i < nRules; i++) rules.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  const boss = kind === 'boss' ? region.finals[Math.floor(rnd() * region.finals.length)]
    : kind === 'elite' ? region.minis[Math.floor(rnd() * region.minis.length)] : null;
  return { f, region, kind, lv, elem, rules, boss };
}

/** 奖励：首通 / 重复 */
export function towerLoot(f, first) {
  const out = { xp: 20 + 4 * f, mats: first ? 10 + 3 * f : Math.round(3 + f * 0.5), gems: [], gear: [], maps: [] };
  if (first && f % 5 === 0) out.gems.push(rollGem(Math.min(5, 1 + Math.floor(f / 20))));
  if (first && f % 10 === 0) out.gear.push(rollEquip({ lv: Math.round(8 + f * 0.6), qw: [0, 30, 50, 20], setChance: f % 20 === 0 ? 1 : 0.2 }));
  if (Math.random() < 0.15) out.maps.push(rollMap(Math.max(1, Math.round(1 + (f - 1) * 0.35))));
  return out;
}
/** 首通奖励说明 */
export function firstRewardText(f) {
  const t = [`${MAT_NAME} ×${10 + 3 * f}`];
  if (f % 5 === 0) t.push(`灵石（${['一', '二', '三', '四', '五'][Math.min(4, Math.floor(f / 20))]}品）`);
  if (f % 10 === 0) t.push(f % 20 === 0 ? '套装装备' : '仙品以上装备');
  return t.join(' · ');
}

const W = (dur, rate, mix, o = {}) => ({ t: 'waves', dur, rate, mix, ...o });
/** 把一层变成关卡脚本 */
export function towerChapter(f) {
  const F = towerFloor(f);
  const r = F.region;
  const fake = { lv: F.lv, affixes: F.rules, region: r.id };
  const fx = F.rules.reduce((o, a) => { for (const [k, v] of Object.entries(AFFIXES[a].fx)) o[k] = (o[k] || 0) + v; return o; }, {});
  const rk = 1 / (1 + (fx.rate || 0));
  const raid = r.raids[0] || Object.keys(r.mix)[0];
  const E = ELEMENTS[F.elem].name;
  const ruleTxt = F.rules.length ? F.rules.map((a) => `${AFFIXES[a].name}（${AFFIXES[a].desc}）`).join('，') : '无';
  const steps = [
    { t: 'scene', id: r.id },
    { t: 'title', text: `镇妖塔 · 第${f}层`, sub: `魔怪五行：${E}${F.rules.length ? ' · 塔规 ' + F.rules.map((a) => AFFIXES[a].name).join('·') : ''}` },
    { t: 'hint', text: `本层魔怪皆属「${E}」，换上克制它的法术！塔规：${ruleTxt}` },
  ];
  if (F.kind === 'horde') steps.push(W(26, 0.8 * rk, r.mix, { raid }));
  else {
    steps.push(W(14, 0.9 * rk, r.mix));
    steps.push({ t: 'title', text: F.kind === 'boss' ? '镇守首领' : '守层强敌', sub: BOSSES[F.boss].name });
    steps.push({ t: 'boss', id: F.boss });
  }
  return {
    no: 9, name: `镇妖塔·第${f}层`, scene: r.id, color: r.color,
    tower: f, rift: fake,
    mods: { ...riftMods(fake), elem: F.elem },
    bossMods: F.boss ? { [F.boss]: bossMods(fake, F.boss) } : {},
    sectionTitle: `镇妖塔 · 第${f}层`,
    steps,
  };
}

/** 进度存档：最高通关层 */
export class TowerProgress {
  constructor() {
    this.state = { best: 0 };
    try { Object.assign(this.state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* 忽略 */ }
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch { /* 忽略 */ } }
  get best() { return this.state.best; }
  /** 通关第 f 层，返回是否首通 */
  clear(f) { const first = f > this.state.best; if (first) { this.state.best = f; this.save(); } return first; }
}

// ---------------- 界面 ----------------
const INK = '#2b1d14';
const KIND = { horde: '妖群', elite: '强敌', boss: '镇守' };

/** 塔身：显示当前层附近的几层（自下而上） */
function towerSvg(best, sel) {
  const lo = Math.max(1, sel - 3), hi = lo + 7;
  const n = hi - lo + 1;
  const H = 64;
  const total = n * H + 120;
  let g = '';
  for (let f = lo; f <= hi; f++) {
    const i = f - lo;
    const y = total - 70 - (i + 1) * H;
    const w = 230 - i * 10;
    const F = towerFloor(f);
    const done = f <= best, cur = f === best + 1, s = f === sel;
    const wall = done ? '#e8d8b8' : cur ? '#fff4d0' : '#c8c0b0';
    const roof = F.kind === 'boss' ? '#b0302a' : F.kind === 'elite' ? '#7a3aa8' : '#3a3c48';
    g += `<g class="tw-floor ${done ? 'done' : ''} ${cur ? 'cur' : ''} ${s ? 'sel' : ''} ${f > best + 1 ? 'lock' : ''}" data-floor="${f}">
      <rect x="${200 - w / 2 + 12}" y="${y + 14}" width="${w - 24}" height="${H - 14}" fill="${wall}" stroke="${INK}" stroke-width="2.4"/>
      ${[-1, 1].map((sd) => `<rect x="${200 + sd * (w / 2 - 40) - 9}" y="${y + 26}" width="18" height="24" rx="8" fill="${done ? '#f6c860' : cur ? '#ffe080' : '#6a6050'}" stroke="${INK}" stroke-width="1.8"/>`).join('')}
      <path d="M${200 - w / 2 - 6} ${y + 18} Q200 ${y - 6} ${200 + w / 2 + 6} ${y + 18} L${200 + w / 2 - 14} ${y + 6} Q200 ${y - 12} ${200 - w / 2 + 14} ${y + 6} Z" fill="${roof}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="168" y="${y + 24}" width="64" height="26" rx="6" fill="${s ? '#f2c14e' : '#fff8e8'}" stroke="${INK}" stroke-width="1.8"/>
      <text x="200" y="${y + 42}" text-anchor="middle" class="tw-num">${f}层</text>
      ${F.kind !== 'horde' ? `<text x="${200 + w / 2 - 6}" y="${y + 50}" text-anchor="end" class="tw-kind">${KIND[F.kind]}</text>` : ''}
      ${done ? `<text x="${200 - w / 2 + 18}" y="${y + 50}" class="tw-done">✓</text>` : ''}
    </g>`;
  }
  const baseY = total - 70;
  return `<svg class="tw-svg" viewBox="0 0 400 ${total}" preserveAspectRatio="xMidYMax meet">
    <defs><linearGradient id="twsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a4a"/><stop offset="1" stop-color="#8a5a9a"/></linearGradient></defs>
    <rect width="400" height="${total}" fill="url(#twsky)"/>
    ${Array.from({ length: 18 }, (_, i) => `<circle cx="${(i * 89) % 400}" cy="${(i * 47) % (total - 160)}" r="${1 + (i % 3) * 0.5}" fill="#fff8d0" opacity=".7"/>`).join('')}
    <g filter="url(#hd-rough)">${g}
    <path d="M60 ${baseY} L340 ${baseY} L360 ${baseY + 30} L40 ${baseY + 30} Z" fill="#8a7a6a" stroke="${INK}" stroke-width="2.4"/></g>
    <path d="M0 ${baseY + 40} Q100 ${baseY + 24} 200 ${baseY + 40} T400 ${baseY + 40} L400 ${total} L0 ${total} Z" fill="#fff" opacity=".8"/>
  </svg>`;
}

export class TowerView {
  /**
   * @param {HTMLElement} root
   * @param {TowerProgress} prog
   * @param {object} o { onStart(f), onBack(), test(act) }
   */
  constructor(root, prog, o) {
    this.root = root; this.prog = prog; this.o = o;
    root.innerHTML = `
      <div class="wm-head"><div><b>镇妖塔</b><span class="wm-bonus tw-best"></span></div><button class="sp-x" data-act="back">✕</button></div>
      <div class="tw-body"><div class="tw-art"></div><div class="tw-card panel"></div></div>
      <div class="wm-foot"><span class="tw-tip">每十层换一处妖域，越往上塔规越多</span>
        <span class="wm-test">测试</span><button class="wm-tb" data-act="t-up">+10 层</button><button class="wm-tb" data-act="t-reset">重置</button></div>`;
    root.addEventListener('click', (e) => {
      const fl = e.target.closest('[data-floor]');
      if (fl) { const f = +fl.dataset.floor; if (f <= this.prog.best + 1) { this.sel = f; this.render(); } return; }
      if (e.target.closest('[data-act=back]')) { this.o.onBack(); return; }
      if (e.target.closest('[data-act=go]')) { this.o.onStart(this.sel); return; }
      const t = e.target.closest('[data-act^=t-]');
      if (t) { this.o.test?.(t.dataset.act); this.sel = this.prog.best + 1; this.render(); }
    });
  }
  open(sel) {
    this.sel = sel || this.prog.best + 1;
    this.root.classList.remove('hidden');
    this.render();
  }
  close() { this.root.classList.add('hidden'); }
  render() {
    const best = this.prog.best;
    const f = this.sel;
    const F = towerFloor(f);
    const md = riftMods({ lv: F.lv, affixes: F.rules });
    this.root.querySelector('.tw-best').textContent = `最高通关 第 ${best} 层`;
    this.root.querySelector('.tw-art').innerHTML = towerSvg(best, f);
    const E = ELEMENTS[F.elem];
    const rules = F.rules.length ? F.rules.map((a) => `<div class="eg-aff bad"><b>规</b><span>${AFFIXES[a].name}</span><small>${AFFIXES[a].desc}</small></div>`).join('')
      : '<div class="eg-aff none">本层无塔规</div>';
    const first = f > best;
    this.root.querySelector('.tw-card').innerHTML = `
      <div class="tw-top"><div><div class="wm-ch">${F.region.name} · ${KIND[F.kind]}${F.boss ? ' · ' + BOSSES[F.boss].name : ''}</div>
        <div class="wm-sec">第 ${f} 层</div></div>
        <div class="tw-elem" style="--ec:${E.color}"><b>${E.name}</b><small>魔怪五行</small></div></div>
      <div class="wm-scene">魔怪气血 ×${md.hpMul.toFixed(1)} · 伤害 ×${md.dmgMul.toFixed(1)}</div>
      <div class="eg-affs">${rules}</div>
      <div class="wm-reward">${first ? `首通奖励：${firstRewardText(f)}` : `已通关 · 重复挑战：修为、${MAT_NAME} ×${Math.round(3 + f * 0.5)}`}</div>
      <button class="btn-main" data-act="go">${first ? '挑战' : '再战'}第 ${f} 层</button>`;
  }
}
