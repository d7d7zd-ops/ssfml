// 技能配置页：出战法轮、五行技能一览、境界与感悟、突破、测试工具
import { SKILLS, SKILL_MAP, ELEMENTS, ELEM_ORDER, LEVEL_NAMES, XP_NEED, PAGE_NAME } from './skilldefs.js';
import { skillIcon } from './icons.js';

const STAT_LABELS = [
  ['dmg', '伤害', (v) => Math.round(v)],
  ['cd', '冷却', (v) => v.toFixed(2) + '秒'],
  ['r', '范围', (v) => v.toFixed(1)],
  ['n', '数量', (v) => Math.round(v)],
  ['chain', '连锁', (v) => Math.round(v)],
  ['heal', '回复', (v) => Math.round(v)],
  ['hp', '耐久', (v) => Math.round(v)],
  ['dur', '持续', (v) => v.toFixed(1) + '秒'],
  ['freeze', '冰封', (v) => v.toFixed(1) + '秒'],
  ['root', '束缚', (v) => v.toFixed(1) + '秒'],
  ['stun', '眩晕', (v) => v.toFixed(1) + '秒'],
];

export class SkillPage {
  constructor(root, book) {
    this.root = root;
    this.book = book;
    this.style = 'female';
    this.tab = 'metal';
    this.sel = 'sword';
    this.slot = 0;
    this.onClose = null;
    root.addEventListener('click', (e) => this.onClick(e));
  }

  open(style) {
    this.style = style;
    const lo = this.book.loadout(style);
    if (!lo.includes(this.sel) || !this.available(this.sel)) this.sel = lo[0];
    this.tab = SKILL_MAP[this.sel].elem;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    this.root.classList.add('hidden');
    this.onClose?.();
  }

  available(id) {
    const s = SKILL_MAP[id];
    return s && (!s.hero || s.hero === this.style);
  }

  onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    const B = this.book;
    if (a === 'close') return this.close();
    if (a === 'slot') this.slot = +b.dataset.i;
    else if (a === 'tab') this.tab = b.dataset.e;
    else if (a === 'skill') this.sel = b.dataset.id;
    else if (a === 'equip') B.setSlot(this.style, this.slot, this.sel);
    else if (a === 'pick') B.pick(this.sel, +b.dataset.t, +b.dataset.o);
    else if (a === 'break') B.breakthrough(this.sel);
    else if (a === 'fast') B.setFast(!B.state.fast);
    else if (a === 'lvup') B.levelUp(this.sel);
    else if (a === 'pages') B.addPages(3);
    else if (a === 'maxall') B.maxAll();
    else if (a === 'reset') B.reset();
    this.render();
  }

  render() {
    const B = this.book;
    const lo = B.loadout(this.style);
    const def = SKILL_MAP[this.sel];
    const lv = B.level(def.id);
    const p = B.params(def.id);
    const picks = B.picks(def.id);
    const E = ELEMENTS[def.elem];
    const orb = (s, cls = '') => `<span class="sp-orb ${cls}" style="--c:${ELEMENTS[s.elem].color}">${skillIcon(s.id, s.elem)}</span>`;
    const inSlot = lo.indexOf(def.id);
    const xpNow = B.xp(def.id);
    const xpNext = lv < 5 ? XP_NEED[lv] : XP_NEED[4];

    const stats = STAT_LABELS.filter(([k]) => p[k] != null && p[k] !== 0 && !(k === 'dmg' && !def.base.dmg))
      .map(([k, label, f]) => `<span><em>${label}</em>${f(p[k])}</span>`).join('');

    const tierRows = def.tiers.map((tier, i) => {
      const need = i + 2;
      const locked = lv < need;
      return `<div class="sp-tier ${locked ? 'locked' : ''}">
        <div class="sp-tier-name">${LEVEL_NAMES[i + 1]}<small>Lv${need}</small></div>
        <div class="sp-opts">${tier.map((o, j) => `
          <button data-act="pick" data-t="${i}" data-o="${j}" class="sp-opt ${picks[i] === j && !locked ? 'on' : ''}" ${locked ? 'disabled' : ''}>
            <b>${o.name}</b><small>${o.desc}</small></button>`).join('')}</div>
      </div>`;
    }).join('');

    const broken = lv >= 6;
    const breakRow = `<div class="sp-tier break ${broken ? '' : 'locked'}">
      <div class="sp-tier-name">${LEVEL_NAMES[5]}<small>突破</small></div>
      <div class="sp-opts two">${def.breaks.map((o, j) => `
        <button data-act="pick" data-t="4" data-o="${j}" class="sp-opt ${broken && picks[4] === j ? 'on' : ''}" ${broken ? '' : 'disabled'}>
          <b>${o.name}</b><small>${o.desc}</small></button>`).join('')}</div>
      ${broken ? '' : `<button class="sp-break" data-act="break" ${B.canBreak(def.id) ? '' : 'disabled'}>
        突破 · 消耗${PAGE_NAME}×1（现有 ${B.state.pages}）${lv < 5 ? ' · 需先修至化境' : ''}</button>`}
    </div>`;

    const cards = SKILLS.filter((s) => s.elem === this.tab && this.available(s.id)).map((s) => {
      const l = B.level(s.id);
      const slot = lo.indexOf(s.id);
      return `<button class="sp-card ${s.id === this.sel ? 'on' : ''}" data-act="skill" data-id="${s.id}">
        ${orb(s)}<b>${s.name}</b><small>${LEVEL_NAMES[l - 1]}${slot >= 0 ? ' · 出战' + (slot + 1) : ''}</small>
        ${s.hero ? '<i class="sp-tag">专属</i>' : ''}</button>`;
    }).join('');

    this.root.innerHTML = `<div class="sp panel">
      <div class="sp-head"><b>五行道法</b><button class="sp-x" data-act="close">✕</button></div>
      <div class="sp-ke">${ELEM_ORDER.map((e) => `<i style="color:${ELEMENTS[e].color}">${ELEMENTS[e].name}</i>`).join('')}
        <span>金克木 · 木克土 · 土克水 · 水克火 · 火克金　克制 ×1.5，被克 ×0.5</span></div>
      <div class="sp-sec">出战法轮 <small>先点槽位，再给选中的技能点“装配”</small></div>
      <div class="sp-slots">${lo.map((id, i) => `<button data-act="slot" data-i="${i}" class="sp-slot ${i === this.slot ? 'on' : ''}">
        ${orb(SKILL_MAP[id])}<small>${i + 1}·${SKILL_MAP[id].name}</small></button>`).join('')}</div>
      <div class="sp-tabs">${ELEM_ORDER.map((e) => `<button data-act="tab" data-e="${e}" class="${e === this.tab ? 'on' : ''}" style="--c:${ELEMENTS[e].color}">${ELEMENTS[e].name}</button>`).join('')}</div>
      <div class="sp-cards">${cards}</div>
      <div class="sp-detail" style="--c:${E.color}">
        <div class="sp-title">${orb(def, 'big')}
          <div><b>${def.name}</b><span class="sp-el">${E.name}</span><span class="sp-lv">${LEVEL_NAMES[lv - 1]}</span>
            <div class="sp-xp"><i style="width:${lv >= 5 ? 100 : Math.round(B.progress(def.id) * 100)}%"></i><em>${lv >= 6 ? '已突破' : lv >= 5 ? '已至化境 · 待突破' : `熟练度 ${xpNow}/${xpNext}`}</em></div>
          </div>
          ${inSlot >= 0 ? `<span class="sp-in">已在法轮第 ${inSlot + 1} 位</span>` : `<button class="sp-equip" data-act="equip">装配到第 ${this.slot + 1} 槽</button>`}
        </div>
        <div class="sp-desc">${def.desc}</div>
        <div class="sp-stats">${stats}</div>
        ${tierRows}${breakRow}
      </div>
      <div class="sp-test">
        <span>测试</span>
        <button data-act="fast" class="${B.state.fast ? 'on' : ''}">熟练度×10 ${B.state.fast ? '开' : '关'}</button>
        <button data-act="lvup">本技能 +1 境</button>
        <button data-act="pages">${PAGE_NAME} +3</button>
        <button data-act="maxall">全部通神</button>
        <button data-act="reset">重置修为</button>
      </div>
    </div>`;
  }
}
