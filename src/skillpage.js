// 技能配置页：出战法轮、五行技能一览、境界与感悟、突破、测试工具
import { SKILLS, SKILL_MAP, ELEMENTS, ELEM_ORDER, LEVEL_NAMES, XP_NEED, PAGE_NAME } from './skilldefs.js';
import { skillIcon } from './icons.js';
import { GEMS, GEM_MAX, GEM_LV_COLOR, SOCKET_NEED, gemIcon, gemName, rollGem } from './gems.js';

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
  constructor(root, book, inv) {
    this.root = root;
    this.book = book;
    this.inv = inv;
    this.gemSel = null; // 正在操作的孔位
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
    if (this.gemAct(a, b)) { this.render(); return; }
    if (a === 'slot') this.slot = +b.dataset.i;
    else if (a === 'tab') this.tab = b.dataset.e;
    else if (a === 'skill') { this.sel = b.dataset.id; this.gemSel = null; }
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

  // ---------------- 灵石 ----------------
  /** 行囊中的灵石，按种类 + 品级分组 */
  gemGroups() {
    const map = new Map();
    for (const it of this.inv?.list('gem') || []) {
      const k = it.gem + ':' + it.lv;
      if (!map.has(k)) map.set(k, { gem: it.gem, lv: it.lv, items: [] });
      map.get(k).items.push(it);
    }
    return [...map.values()].sort((a, b) => b.lv - a.lv || a.gem.localeCompare(b.gem));
  }
  fuse(gem, lv) {
    const items = this.inv.list('gem').filter((g) => g.gem === gem && g.lv === lv).slice(0, 3);
    if (items.length < 3 || lv >= GEM_MAX) return false;
    for (const it of items) this.inv.remove(it.uid);
    this.inv.add({ kind: 'gem', gem, lv: lv + 1 });
    return true;
  }
  gemAct(a, b) {
    const B = this.book, id = this.sel;
    switch (a) {
      case 'sock': this.gemSel = +b.dataset.i; return true;
      case 'gclose': this.gemSel = null; return true;
      case 'gput': {
        const [gem, lv] = b.dataset.k.split(':');
        const it = this.inv.list('gem').find((g) => g.gem === gem && g.lv === +lv);
        if (!it || !B.canSocket(id, this.gemSel, it)) return true;
        this.inv.remove(it.uid);
        const old = B.socket(id, this.gemSel, it);
        if (old) this.inv.add({ kind: 'gem', ...old });
        this.gemSel = null;
        return true;
      }
      case 'gtake': {
        const old = B.unsocket(id, +b.dataset.i);
        if (old) this.inv.add({ kind: 'gem', ...old });
        return true;
      }
      case 'gfuse': { const [gem, lv] = b.dataset.k.split(':'); this.fuse(gem, +lv); return true; }
      case 'gfuseall': {
        let again = true;
        while (again) { again = false; for (const g of this.gemGroups()) if (g.items.length >= 3 && g.lv < GEM_MAX && this.fuse(g.gem, g.lv)) again = true; }
        return true;
      }
      case 'gtest': for (let i = 0; i < 10; i++) this.inv.add(rollGem(1 + Math.floor(Math.random() * 3))); return true;
      default: return false;
    }
  }

  socketsHtml(def) {
    const B = this.book;
    const n = B.socketCount(def.id);
    const s = B.sockets(def.id);
    const cells = [0, 1, 2].map((i) => {
      const g = s[i];
      if (i >= n) {
        return `<div class="sp-sock locked">${g ? `${gemIcon(g, 30)}<span><b>${gemName(g)}</b><small>境界不足，未生效</small></span><button class="sp-gx" data-act="gtake" data-i="${i}">取下</button>` : `<i class="sp-lock">🔒</i><span><small>${SOCKET_NEED[i]}开启</small></span>`}</div>`;
      }
      return g
        ? `<button class="sp-sock on" data-act="sock" data-i="${i}" style="--gc:${GEM_LV_COLOR[g.lv - 1]}">${gemIcon(g, 34)}<span><b>${gemName(g)}</b><small>${GEMS[g.gem].desc(g.lv)}</small></span></button>`
        : `<button class="sp-sock empty" data-act="sock" data-i="${i}"><i>＋</i><span><small>空孔 · 点击镶嵌灵石</small></span></button>`;
    }).join('');
    return `<div class="sp-sec">灵石镶嵌 <small>只作用于本技能 · 同种灵石每技能限一颗</small></div><div class="sp-socks">${cells}</div>`;
  }

  gemSheetHtml(def) {
    const B = this.book;
    const i = this.gemSel;
    const cur = B.sockets(def.id)[i];
    const groups = this.gemGroups();
    const list = groups.map((g) => {
      const k = `${g.gem}:${g.lv}`;
      const ok = B.canSocket(def.id, i, g);
      return `<div class="sp-gem" style="--gc:${GEM_LV_COLOR[g.lv - 1]}">${gemIcon(g, 40)}
        <div class="sp-gem-t"><b>${gemName(g)}<em>×${g.items.length}</em></b><small>${GEMS[g.gem].tag} · ${GEMS[g.gem].desc(g.lv)}</small></div>
        <div class="sp-gem-b">${ok ? `<button data-act="gput" data-k="${k}">镶嵌</button>` : '<span>已镶同类</span>'}
        ${g.items.length >= 3 && g.lv < GEM_MAX ? `<button class="fuse" data-act="gfuse" data-k="${k}">3合1</button>` : ''}</div></div>`;
    }).join('');
    return `<div class="sp-gemsheet"><div class="sp-gemcard panel">
      <div class="sp-head"><b>镶嵌 · ${def.name} 第 ${i + 1} 孔</b><button class="sp-x" data-act="gclose">✕</button></div>
      ${cur ? `<div class="sp-gem cur" style="--gc:${GEM_LV_COLOR[cur.lv - 1]}">${gemIcon(cur, 40)}<div class="sp-gem-t"><b>当前：${gemName(cur)}</b><small>${GEMS[cur.gem].desc(cur.lv)}</small></div><div class="sp-gem-b"><button data-act="gtake" data-i="${i}">取下</button></div></div>` : ''}
      <div class="sp-gemlist">${list || '<div class="eg-empty">行囊里没有灵石。<br>第三章起的首领与幻境会掉落灵石。</div>'}</div>
      <div class="sp-gemfoot"><button class="btn-sub small" data-act="gfuseall">一键合成</button><span class="wm-test">测试</span><button class="wm-tb" data-act="gtest">+10 灵石</button></div>
    </div></div>`;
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
        ${this.socketsHtml(def)}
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
    </div>${this.gemSel != null ? this.gemSheetHtml(def) : ''}`;
  }
}
