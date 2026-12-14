// 终局地图「太虚幻海」与行囊界面
import { AFFIXES, mapName, mapRegion, rarityOf, rewardMul, riftMods } from './rift.js';
import { BAG_CAP } from './items.js';

const INK = '#2b1d14';

/** 幻境地图卡片（行囊与终局共用） */
function mapCard(it) {
  const r = rarityOf(it.affixes.length);
  const reg = mapRegion(it);
  const dots = it.affixes.map((a) => `<i class="${AFFIXES[a].bad ? 'bad' : 'good'}"></i>`).join('');
  return `<button class="eg-card" data-uid="${it.uid}" style="--rc:${r.color};--gc:${reg.color}">
    <span class="eg-scroll">${mapIcon(reg.color)}<b>Lv${it.lv}</b></span>
    <span class="eg-cname">${reg.name}</span>
    <span class="eg-dots">${dots || '<em>无词缀</em>'}</span>
    <span class="eg-rar">${r.name} · 奖励 ×${rewardMul(it).toFixed(2)}</span>
  </button>`;
}
/** 手绘卷轴图标 */
function mapIcon(c) {
  return `<svg viewBox="-30 -24 60 48"><g filter="url(#hd-rough)">
    <rect x="-20" y="-15" width="40" height="30" rx="3" fill="#f6e8c8" stroke="${INK}" stroke-width="2"/>
    <path d="M-14 6 Q-6 -8 0 2 Q6 -10 14 4" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="8" cy="-7" r="3" fill="${c}" opacity=".8"/>
    <rect x="-25" y="-18" width="6" height="36" rx="3" fill="#a0603a" stroke="${INK}" stroke-width="2"/>
    <rect x="19" y="-18" width="6" height="36" rx="3" fill="#a0603a" stroke="${INK}" stroke-width="2"/></g></svg>`;
}

function mapDetail(it, opts) {
  const r = rarityOf(it.affixes.length);
  const reg = mapRegion(it);
  const md = riftMods(it);
  const aff = it.affixes.length
    ? it.affixes.map((a) => { const A = AFFIXES[a]; return `<div class="eg-aff ${A.bad ? 'bad' : 'good'}"><b>${A.bad ? '凶' : '吉'}</b><span>${A.name}</span><small>${A.desc}</small></div>`; }).join('')
    : '<div class="eg-aff none">此幻境平静无波，没有词缀</div>';
  return `<div class="wm-card panel eg-detail" style="--cc:${r.color}"><button class="sp-x" data-act="sheet-close">✕</button>
    <div class="wm-ch">${r.name} · 词缀 ${it.affixes.length}/6</div>
    <div class="wm-sec">${mapName(it)} <span class="eg-lv">Lv${it.lv}</span></div>
    <div class="wm-scene" style="color:${reg.color}">区域：${reg.name} · 魔怪气血 ×${md.hpMul.toFixed(1)} · 伤害 ×${md.dmgMul.toFixed(1)}</div>
    <div class="eg-affs">${aff}</div>
    <div class="wm-reward">奖励倍率 ×${rewardMul(it).toFixed(2)}：修为、法术熟练度、心法残页、更高阶的幻境地图</div>
    <div class="eg-acts">
      <button class="btn-sub small" data-act="drop">丢弃</button>
      ${opts.canEnter ? '<button class="btn-main" data-act="enter">开启幻境</button>' : '<span class="eg-locked">通关第九章后，于太虚幻海开启</span>'}
    </div>
    ${opts.canEnter ? '<div class="eg-note">开启将消耗这张地图，失败不返还</div>' : ''}
  </div>`;
}

/** 行囊：列出物品，点开查看详情 */
export class BagView {
  /**
   * @param {HTMLElement} root 容器（内含 .eg-list、.eg-count、.wm-sheet）
   * @param {Inventory} inv
   * @param {object} opts { canEnter(), onEnter(item), pages() }
   */
  constructor(root, inv, opts) {
    this.root = root; this.inv = inv; this.opts = opts;
    this.sort = 'lv';
    this.sheet = root.querySelector('.wm-sheet');
    root.addEventListener('click', (e) => {
      const card = e.target.closest('.eg-card');
      if (card) { this.openSheet(+card.dataset.uid); return; }
      const s = e.target.closest('[data-sort]');
      if (s) { this.sort = s.dataset.sort; this.render(); return; }
      if (e.target.closest('[data-act=enter]')) { const it = this.inv.get(this.sel); this.closeSheet(); if (it) this.opts.onEnter(it); return; }
      if (e.target.closest('[data-act=drop]')) {
        const b = e.target.closest('[data-act=drop]');
        if (b.dataset.sure) { this.inv.remove(this.sel); this.closeSheet(); this.render(); } else { b.dataset.sure = 1; b.textContent = '确认丢弃'; }
        return;
      }
      if (e.target.closest('[data-act=sheet-close]') || e.target === this.sheet) this.closeSheet();
    });
  }
  render() {
    const maps = this.inv.list('riftmap').slice();
    if (this.sort === 'lv') maps.sort((a, b) => b.lv - a.lv || b.affixes.length - a.affixes.length);
    else maps.sort((a, b) => b.affixes.length - a.affixes.length || b.lv - a.lv);
    const list = this.root.querySelector('.eg-list');
    list.innerHTML = maps.length ? maps.map(mapCard).join('')
      : '<div class="eg-empty">行囊里还没有幻境地图。<br>第五章起的首领有几率掉落，章末首领必掉。</div>';
    this.root.querySelector('.eg-count').innerHTML = `幻境地图 <b>${maps.length}</b> · 心法残页 <b>${this.opts.pages()}</b>${this.opts.extra?.() || ''} · 容量 ${this.inv.items.length}/${BAG_CAP}`;
    this.root.querySelectorAll('[data-sort]').forEach((b) => b.classList.toggle('on', b.dataset.sort === this.sort));
  }
  openSheet(uid) {
    const it = this.inv.get(uid);
    if (!it) return;
    this.sel = uid;
    this.sheet.innerHTML = mapDetail(it, { canEnter: this.opts.canEnter() });
    this.sheet.classList.remove('hidden');
  }
  closeSheet() { this.sheet.classList.add('hidden'); }
}

/** 终局地图：太虚幻海（幻境 + 尚未开放的玩法） */
export function endgameArt() {
  const isle = (x, y, s, body, label, cls, act) => `<g class="eg-isle ${cls}" ${act ? `data-act="${act}"` : ''} transform="translate(${x} ${y}) scale(${s})">
    <path d="M-60 6 Q-50 46 -10 64 Q0 70 10 64 Q50 46 60 6 Z" fill="#8a6a58" stroke="${INK}" stroke-width="2.6"/>
    <path d="M-62 6 Q0 -10 62 6 Q0 18 -62 6 Z" fill="#9ad07a" stroke="${INK}" stroke-width="2.4"/>
    ${body}
    <g class="eg-label" transform="translate(0 92)"><rect x="-46" y="-15" width="92" height="28" rx="14" fill="${cls === 'lock' ? '#7a6a7a' : '#7a3aa8'}" stroke="#f2d070" stroke-width="2.4"/>
    <text y="6" text-anchor="middle">${label}</text></g></g>`;
  const portal = `<g class="eg-swirl">${[0, 1, 2, 3].map((i) => `<ellipse cx="0" cy="-34" rx="${34 - i * 7}" ry="${40 - i * 8}" fill="none" stroke="${['#c080ff', '#80d0ff', '#ffb0f0', '#ffffff'][i]}" stroke-width="${5 - i}" transform="rotate(${i * 30} 0 -34)"/>`).join('')}</g>
    <path d="M-40 6 L-40 -70 M40 6 L40 -70" stroke="#c8402f" stroke-width="8"/><path d="M-40 6 L-40 -70 M40 6 L40 -70" fill="none" stroke="${INK}" stroke-width="1.6"/>
    <path d="M-54 -70 L54 -70 L46 -80 L-46 -80 Z" fill="#2f2a4a" stroke="${INK}" stroke-width="2"/><path d="M-30 -60 h60" stroke="${INK}" stroke-width="3"/>`;
  const tower = `<path d="M-16 6 L-12 -78 L12 -78 L16 6 Z" fill="#d8c8a8" stroke="${INK}" stroke-width="2.2"/>
    ${[0, 1, 2, 3].map((i) => `<path d="M-24 ${-8 - i * 22} L0 ${-22 - i * 22} L24 ${-8 - i * 22} Z" fill="#3a3c48" stroke="${INK}" stroke-width="2"/>`).join('')}
    <path d="M0 -90 v-14" stroke="${INK}" stroke-width="3"/>`;
  const heart = `<circle cx="0" cy="-36" r="30" fill="#3a2440" stroke="${INK}" stroke-width="2.4"/>
    <path d="M-14 -40 Q0 -56 14 -40 Q0 -20 -14 -40 Z" fill="#e0304a" stroke="${INK}" stroke-width="2"/>
    <path d="M-30 -36 Q-46 -50 -40 -66 M30 -36 Q46 -50 40 -66" fill="none" stroke="#e0304a" stroke-width="3" stroke-linecap="round"/>`;
  return `<svg class="eg-art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="egsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a6a"/><stop offset="0.6" stop-color="#9a6ab8"/><stop offset="1" stop-color="#f0c8d8"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#egsky)"/>
    ${Array.from({ length: 26 }, (_, i) => `<circle class="eg-star" cx="${(i * 97) % 400}" cy="${(i * 53) % 140}" r="${1 + (i % 3) * 0.6}" fill="#fff8d0" style="animation-delay:${(i % 7) * 0.3}s"/>`).join('')}
    <path d="M0 250 Q50 230 100 248 T200 246 T300 244 T400 250 L400 300 L0 300 Z" fill="#fff" opacity=".85"/>
    <path d="M0 268 Q60 254 120 268 T240 266 T400 268 L400 300 L0 300 Z" fill="#f6e8f8"/>
    ${isle(70, 150, 0.62, tower, '镇妖塔', 'lock')}
    ${isle(330, 150, 0.62, heart, '心魔劫', 'lock')}
    ${isle(200, 140, 0.95, portal, '幻境', 'open', 'rift')}
    <text class="eg-soon" x="70" y="226" text-anchor="middle">未开放</text><text class="eg-soon" x="330" y="226" text-anchor="middle">未开放</text>
  </svg>`;
}
