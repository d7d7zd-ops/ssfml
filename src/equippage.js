// 装备界面：上方展示角色（3D 场景透出），左右六格；下方背包 / 属性 / 套装；详情里穿戴、强化、分解
import { SLOTS, SLOT_MAP, QUALITY, SETS, STAT_INFO, fmtStat, ENH_MAX, enhRate, enhCost, MAT_NAME } from './equipdefs.js';
import { itemName, itemStats, itemScore, legendOf, quality } from './equipment.js';

const INK = '#2b1d14';
/** 手绘部位图标 */
export function slotIcon(slot, c = '#8a8070') {
  const k = `stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"`;
  const art = {
    weapon: `<path d="M-4 18 L-4 -20 L0 -28 L4 -20 L4 18 Z" fill="#eef6ff" ${k}/><path d="M0 -20 V14" stroke="${c}" stroke-width="2"/>
      <path d="M-12 18 H12" ${k} stroke-width="4"/><path d="M-12 18 H12" stroke="${c}" stroke-width="2"/><path d="M0 20 V28" ${k} stroke-width="4"/><circle cx="0" cy="31" r="3" fill="${c}" ${k}/>`,
    crown: `<path d="M-18 14 L-20 -6 L-10 4 L0 -14 L10 4 L20 -6 L18 14 Z" fill="${c}" ${k}/><circle cx="0" cy="6" r="4" fill="#fff6d0" ${k}/><path d="M-18 14 H18" ${k}/>`,
    robe: `<path d="M-8 -22 L-24 -12 L-18 2 L-12 -2 L-14 24 L14 24 L12 -2 L18 2 L24 -12 L8 -22 L0 -12 Z" fill="#fbf6ec" ${k}/><path d="M-8 -22 L0 -6 L8 -22 M-14 20 H14" stroke="${c}" stroke-width="3" fill="none"/>`,
    jade: `<path d="M0 -26 V-16" ${k}/><circle cx="0" cy="0" r="15" fill="${c}" ${k}/><circle cx="0" cy="0" r="5" fill="#fbf6ec" ${k}/><path d="M-4 16 L-6 28 M4 16 L6 28" stroke="#d0402a" stroke-width="3" stroke-linecap="round"/>`,
    charm: `<rect x="-12" y="-24" width="24" height="46" rx="2" fill="#f6d860" ${k}/><path d="M-6 -16 H6 M0 -16 V12 M-6 -4 Q0 2 6 -4 M-6 6 Q0 12 6 6" stroke="${c}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    treasure: `<path d="M-6 -24 H6 L4 -16 Q18 -10 16 6 Q14 24 0 24 Q-14 24 -16 6 Q-18 -10 -4 -16 Z" fill="${c}" ${k}/><path d="M-10 4 Q0 12 10 4" stroke="#fff6d0" stroke-width="2.4" fill="none"/><circle cx="0" cy="-6" r="3" fill="#fff6d0"/>`,
  }[slot];
  return `<svg viewBox="-32 -34 64 70"><g filter="url(#hd-rough)">${art}</g></svg>`;
}

const pctOrNum = (k, v) => fmtStat(k, v).replace(/^.* \+/, '+');

export class EquipPage {
  /**
   * @param {HTMLElement} root
   * @param {Equipment} eq
   * @param {object} o { style(), heroName(), onClose(), onOpen() }
   */
  constructor(root, eq, o) {
    this.root = root; this.eq = eq; this.o = o;
    this.tab = 'bag'; this.filter = 'all';
    root.innerHTML = `
      <div class="ep-head"><div><b>装备</b><span class="ep-hero"></span></div><span class="ep-mats"></span><button class="sp-x" data-act="close">✕</button></div>
      <div class="ep-stage"><div class="ep-col l"></div><div class="ep-col r"></div><div class="ep-power"></div></div>
      <div class="ep-panel">
        <div class="ep-tabs"><button data-tab="bag">背包</button><button data-tab="stats">属性</button><button data-tab="sets">套装</button></div>
        <div class="ep-body"></div>
        <div class="ep-foot"><span class="wm-test">测试</span><button class="wm-tb" data-act="t-gear">+10 装备</button><button class="wm-tb" data-act="t-set">+整套套装</button><button class="wm-tb" data-act="t-mat">+500 ${MAT_NAME}</button></div>
      </div>
      <div class="wm-sheet hidden"></div>`;
    this.sheet = root.querySelector('.wm-sheet');
    root.addEventListener('click', (e) => this.click(e));
  }

  open() { this.root.classList.remove('hidden'); this.closeSheet(); this.render(); this.o.onOpen?.(); }
  close() { this.root.classList.add('hidden'); this.o.onClose?.(); }
  closeSheet() { this.sheet.classList.add('hidden'); this.sel = null; }

  slotBtn(s) {
    const it = this.eq.wornItem(this.o.style(), s.id);
    const q = it ? quality(it) : null;
    return `<button class="ep-slot ${it ? 'on' : ''}" data-slot="${s.id}" style="--qc:${q ? q.color : '#b8a888'}">
      ${slotIcon(s.id, q ? q.color : '#c8b898')}<span>${it ? itemName(it) : s.name}</span>${it?.enh ? `<i>+${it.enh}</i>` : ''}${s.show ? '<em>外观</em>' : ''}</button>`;
  }

  render() {
    const st = this.o.style();
    this.root.querySelector('.ep-hero').textContent = this.o.heroName();
    this.root.querySelector('.ep-mats').innerHTML = `${MAT_NAME} <b>${this.eq.mats}</b>`;
    this.root.querySelector('.ep-col.l').innerHTML = SLOTS.slice(0, 3).map((s) => this.slotBtn(s)).join('');
    this.root.querySelector('.ep-col.r').innerHTML = SLOTS.slice(3).map((s) => this.slotBtn(s)).join('');
    let power = 0;
    for (const s of SLOTS) { const it = this.eq.wornItem(st, s.id); if (it) power += itemScore(it); }
    this.root.querySelector('.ep-power').innerHTML = `装备评分 <b>${power}</b>`;
    this.root.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === this.tab));
    const body = this.root.querySelector('.ep-body');
    if (this.tab === 'bag') body.innerHTML = this.bagHtml();
    else if (this.tab === 'stats') body.innerHTML = this.statsHtml();
    else body.innerHTML = this.setsHtml();
  }

  bagHtml() {
    const st = this.o.style();
    let list = this.eq.inv.list('equip');
    if (this.filter !== 'all') list = list.filter((it) => it.slot === this.filter);
    list = list.slice().sort((a, b) => itemScore(b) - itemScore(a));
    const chips = [['all', '全部'], ...SLOTS.map((s) => [s.id, s.name])].map(([k, n]) => `<button class="ep-chip ${this.filter === k ? 'on' : ''}" data-filter="${k}">${n}</button>`).join('');
    const cards = list.map((it) => {
      const q = quality(it);
      const w = this.eq.wearer(it.uid);
      const cur = this.eq.wornItem(st, it.slot);
      const up = !w && (!cur || itemScore(it) > itemScore(cur));
      return `<button class="ep-card" data-uid="${it.uid}" style="--qc:${q.color}">
        ${slotIcon(it.slot, q.color)}<span class="ep-cn">${itemName(it)}</span>
        <span class="ep-cl">Lv${it.lv}${it.enh ? ` +${it.enh}` : ''}</span>
        ${w ? `<i class="ep-worn">${w === st ? '穿戴中' : '他人'}</i>` : up ? '<i class="ep-up">▲</i>' : ''}</button>`;
    }).join('');
    return `<div class="ep-chips">${chips}</div>
      <div class="ep-grid">${cards || '<div class="eg-empty">还没有装备。主线首领与幻境都会掉落装备。</div>'}</div>
      <div class="ep-batch"><span>一键分解（不含穿戴中与套装）</span><button class="btn-sub small" data-batch="0">凡品</button><button class="btn-sub small" data-batch="1">灵品及以下</button></div>`;
  }

  statsHtml() {
    const s = this.eq.stats(this.o.style());
    const rows = Object.entries(s).filter(([k]) => STAT_INFO[k]).map(([k, v]) => `<div class="ep-row"><span>${STAT_INFO[k][0]}</span><b>${pctOrNum(k, v)}</b></div>`).join('');
    const special = [];
    for (const sl of SLOTS) { const it = this.eq.wornItem(this.o.style(), sl.id); const L = it && legendOf(it); if (L) special.push(`<div class="ep-legend"><b>${L.name}</b>${L.desc}</div>`); }
    return `<div class="ep-stats">${rows || '<div class="eg-empty">尚未穿戴装备</div>'}</div>${special.join('')}
      <div class="ep-tip">装备属性与天赋叠加生效；兵器、头冠、法袍会改变角色外观。</div>`;
  }

  setsHtml() {
    const cnt = this.eq.setCounts(this.o.style());
    return Object.entries(SETS).map(([id, S]) => {
      const n = cnt[id] || 0;
      return `<div class="ep-set" style="--sc:${S.color}"><div class="ep-set-h"><b>${S.name}</b><span>${n}/6</span></div>
        <div class="ep-set-parts">${SLOTS.map((sl) => `<i class="${this.eq.wornItem(this.o.style(), sl.id)?.set === id ? 'on' : ''}">${S.names[sl.id]}</i>`).join('')}</div>
        ${S.bonus.map((b) => `<div class="ep-bonus ${n >= b.n ? 'on' : ''}"><em>${b.n}件</em>${b.desc}</div>`).join('')}</div>`;
    }).join('') + '<div class="ep-tip">套装只在幻境掉落：幻境等级、凶词缀越多，几率越高。</div>';
  }

  detail(uid) {
    const it = this.eq.inv.get(uid);
    if (!it) return;
    this.sel = uid;
    const st = this.o.style();
    const q = quality(it);
    const w = this.eq.wearer(uid);
    const cur = this.eq.wornItem(st, it.slot);
    const stats = itemStats(it);
    const main = Object.keys(it.main).map((k) => `<div class="ep-main">${fmtStat(k, stats[k] - (it.subs[k] || 0))}${it.enh ? `<small>（强化 +${it.enh * 10}%）</small>` : ''}</div>`).join('');
    const subs = Object.entries(it.subs).map(([k, v]) => `<div class="ep-sub">◆ ${fmtStat(k, v)}</div>`).join('');
    const L = legendOf(it);
    const S = it.set && SETS[it.set];
    const cnt = S ? (this.eq.setCounts(st)[it.set] || 0) : 0;
    let cmp = '';
    if (cur && cur.uid !== uid) { const d = itemScore(it) - itemScore(cur); cmp = `<span class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d)}</span> 对比 ${itemName(cur)}`; }
    const canEnh = it.enh < ENH_MAX;
    this.sheet.innerHTML = `<div class="wm-card panel ep-detail" style="--cc:${q.color}"><button class="sp-x" data-act="sheet-close">✕</button>
      <div class="ep-d-top">${slotIcon(it.slot, q.color)}<div>
        <div class="wm-ch">${q.name} · ${SLOT_MAP[it.slot].name} · Lv${it.lv}${w ? ` · ${w === st ? '穿戴中' : '其他角色穿戴中'}` : ''}</div>
        <div class="wm-sec" style="color:${q.color}">${itemName(it)}${it.enh ? ` <span class="ep-enh">+${it.enh}</span>` : ''}</div>
        <div class="ep-score">评分 ${itemScore(it)} ${cmp}</div></div></div>
      ${main}${subs}
      ${L ? `<div class="ep-legend"><b>法宝 · ${L.name}</b>${L.desc}</div>` : ''}
      ${S ? `<div class="ep-set mini" style="--sc:${S.color}"><div class="ep-set-h"><b>${S.name}</b><span>${cnt}/6</span></div>${S.bonus.map((b) => `<div class="ep-bonus ${cnt >= b.n ? 'on' : ''}"><em>${b.n}件</em>${b.desc}</div>`).join('')}</div>` : ''}
      <div class="ep-acts">
        ${w === st ? '<button class="btn-sub small" data-act="unequip">卸下</button>' : '<button class="btn-main small" data-act="equip">穿戴</button>'}
        <button class="btn-sub small ep-enh-btn" data-act="enhance" ${canEnh ? '' : 'disabled'}>${canEnh ? `强化 +${it.enh + 1}<small>${MAT_NAME} ${enhCost(it)} · 成功率 ${Math.round(enhRate(it.enh) * 100)}%</small>` : '已满级'}</button>
        ${w ? '' : `<button class="btn-sub small" data-act="salvage">分解<small>+${this.eq.salvageValue(it)} ${MAT_NAME}</small></button>`}
      </div><div class="ep-msg"></div></div>`;
    this.sheet.classList.remove('hidden');
  }

  msg(text, cls = '') { const m = this.sheet.querySelector('.ep-msg'); if (m) { m.className = 'ep-msg ' + cls; m.textContent = text; void m.offsetWidth; m.classList.add('show'); } }

  click(e) {
    const t = e.target;
    const st = this.o.style();
    if (t.closest('[data-act=close]')) { this.close(); return; }
    const tab = t.closest('[data-tab]'); if (tab) { this.tab = tab.dataset.tab; this.render(); return; }
    const f = t.closest('[data-filter]'); if (f) { this.filter = f.dataset.filter; this.render(); return; }
    const slot = t.closest('[data-slot]');
    if (slot) {
      const it = this.eq.wornItem(st, slot.dataset.slot);
      if (it) this.detail(it.uid);
      else { this.tab = 'bag'; this.filter = slot.dataset.slot; this.render(); }
      return;
    }
    const card = t.closest('.ep-card'); if (card) { this.detail(+card.dataset.uid); return; }
    const batch = t.closest('[data-batch]');
    if (batch) {
      if (!batch.dataset.sure) { batch.dataset.sure = 1; batch.textContent = '确认？'; return; }
      const r = this.eq.salvageBatch(+batch.dataset.batch);
      this.render();
      this.toast(`分解 ${r.c} 件，获得 ${MAT_NAME} ${r.n}`);
      return;
    }
    if (t.closest('[data-act=sheet-close]') || t === this.sheet) { this.closeSheet(); return; }
    const uid = this.sel;
    if (t.closest('[data-act=equip]')) { this.eq.equip(st, uid); this.closeSheet(); this.render(); return; }
    if (t.closest('[data-act=unequip]')) { const it = this.eq.inv.get(uid); this.eq.unequip(st, it.slot); this.closeSheet(); this.render(); return; }
    if (t.closest('[data-act=enhance]')) {
      const r = this.eq.enhance(uid);
      if (r.err) { this.msg(r.err, 'bad'); return; }
      this.render(); this.detail(uid);
      this.msg(r.ok ? `强化成功！` : `强化失败，损失 ${r.cost} ${MAT_NAME}`, r.ok ? 'good' : 'bad');
      return;
    }
    const sv = t.closest('[data-act=salvage]');
    if (sv) {
      if (!sv.dataset.sure) { sv.dataset.sure = 1; sv.firstChild.textContent = '确认分解'; return; }
      const n = this.eq.salvage(uid);
      this.closeSheet(); this.render(); this.toast(`获得 ${MAT_NAME} ${n}`);
      return;
    }
    const test = t.closest('[data-act^=t-]');
    if (test) { this.o.test?.(test.dataset.act); this.render(); }
  }

  toast(text) {
    let el = this.root.querySelector('.ep-toast');
    if (!el) { el = document.createElement('div'); el.className = 'ep-toast'; this.root.appendChild(el); }
    el.textContent = text; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  }
}
