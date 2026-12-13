// 剧情地图：每个小节是地图上的一个节点，每章区域有手绘风标志物
import { CHAPTERS, sectionsOf } from './story.js';
import { BOSSES } from './bestiary.js';
import { THEMES } from './world.js';

const CN = '〇一二三四五六七八九十';
const W = 400;
const REGION = 560;
const PAD_TOP = 110;
const PAD_BOTTOM = 140;
const H = CHAPTERS.length * REGION + PAD_TOP + PAD_BOTTOM;
const INK = '#2b1d14';
const ink = (w = 2.4) => `stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

// ---------------- 各章标志物（约 140×140，原点为中心） ----------------
const LANDMARKS = {
  town: () => `
    <path d="M-70 40 Q0 -10 70 40" fill="none" stroke="#bfb8a8" stroke-width="9"/><path d="M-70 40 Q0 -10 70 40" fill="none" ${ink(2)}/>
    <path d="M-80 52 Q0 44 80 52" fill="none" stroke="#5aa8a0" stroke-width="6" opacity="0.8"/>
    <g transform="translate(-30 -18)"><rect x="-24" y="-16" width="48" height="34" fill="#f6f2e8" ${ink(2)}/>
      <path d="M-32 -14 L0 -40 L32 -14 Z" fill="#3a3c48" ${ink(2)}/><rect x="-6" y="2" width="12" height="16" fill="#4a3424"/></g>
    <g transform="translate(26 -30) scale(.8)"><rect x="-22" y="-14" width="44" height="32" fill="#f6f2e8" ${ink(2)}/>
      <path d="M-30 -12 L0 -36 L30 -12 Z" fill="#3a3c48" ${ink(2)}/><circle cx="16" cy="4" r="5" fill="#e04030" ${ink(1.2)}/></g>
    <path d="M58 30 L58 -40 M64 30 L66 -30 M52 30 L50 -34" stroke="#5aa04a" stroke-width="3" stroke-linecap="round"/>
    <path d="M58 -40 l-10 -6 M58 -26 l10 -6 M66 -30 l-9 -7" stroke="#5aa04a" stroke-width="4" stroke-linecap="round"/>`,
  shushan: () => `
    <path d="M-50 40 L-26 -30 L-6 10 L12 -54 L40 40 Z" fill="#9aa8bc" ${ink()}/>
    <path d="M-26 -30 L-18 -6 L-10 -16 M12 -54 L18 -28 L28 -36" fill="none" stroke="#e8eef6" stroke-width="3"/>
    <g transform="translate(12 -60)"><path d="M-14 0 L14 0 L10 -10 L-10 -10 Z" fill="#c8402f" ${ink(1.8)}/><path d="M-20 -10 L0 -24 L20 -10 Z" fill="#2f6a8a" ${ink(1.8)}/></g>
    <path d="M-70 44 Q-40 30 -10 44 Q20 30 50 44 Q70 36 80 46" fill="#ffffff" ${ink(1.6)}/>
    <g transform="translate(-50 -40) rotate(40)"><path d="M0 -20 L3 -14 L3 14 L-3 14 L-3 -14 Z" fill="#e8f6ff" ${ink(1.6)}/><path d="M-7 14 h14" ${ink(2)}/></g>`,
  ghost: () => `
    <g transform="translate(-16 0)"><path d="M-20 50 L-20 -20 L20 -20 L20 50 Z" fill="#f2e2b8" ${ink()}/><path d="M-26 -18 L0 -42 L26 -18 Z" fill="#3a2440" ${ink()}/>
      <path d="M-20 0 h40 M-20 22 h40" ${ink(1.4)}/><rect x="-10" y="-14" width="20" height="10" fill="#c0392b"/></g>
    <path d="M-70 -50 Q0 -30 70 -54" fill="none" ${ink(1.4)}/>
    ${[-50, -20, 12, 44].map((x, i) => `<ellipse cx="${x}" cy="${-46 + Math.sin(i) * 6}" rx="7" ry="9" fill="#e83a2a" ${ink(1.4)}/>`).join('')}
    <path d="M40 30 C30 18 46 12 40 0 C52 10 54 22 46 30 Z" fill="#5ff0d8" ${ink(1.6)}/>
    <path d="M56 46 C50 38 60 34 56 26 C64 32 66 40 60 46 Z" fill="#5ff0d8" ${ink(1.4)}/>`,
  forest: () => `
    <path d="M-12 56 L-8 -10 L8 -10 L12 56 Z" fill="#4a3428" ${ink()}/>
    <path d="M-60 -4 Q-60 -40 -20 -44 Q-10 -70 20 -62 Q56 -66 60 -30 Q72 -6 40 -2 Z" fill="#40d8b8" ${ink()}/>
    <path d="M-40 -14 Q-30 -30 -10 -30 M10 -40 Q30 -50 44 -30" fill="none" stroke="#c8fff0" stroke-width="3" stroke-linecap="round"/>
    <g transform="translate(40 44)"><path d="M-4 10 L-3 -6 L3 -6 L4 10 Z" fill="#f0e8d0" ${ink(1.6)}/><path d="M-16 -4 Q0 -22 16 -4 Z" fill="#ff60c0" ${ink(1.6)}/></g>
    <circle cx="-44" cy="30" r="3" fill="#c8ff60"/><circle cx="-30" cy="14" r="2" fill="#c8ff60"/><circle cx="54" cy="10" r="2.5" fill="#c8ff60"/>`,
  desert: () => `
    <circle cx="44" cy="-46" r="16" fill="#ffd060" ${ink(1.6)}/>
    <path d="M-70 50 Q-20 30 20 44 Q50 54 80 40 L80 60 L-70 60 Z" fill="#e8c080" ${ink(2)}/>
    <g transform="translate(-14 10)"><path d="M-26 36 Q-30 -20 0 -26 Q30 -20 26 36 Z" fill="#d8b880" ${ink()}/>
      <path d="M-30 -22 L0 -40 L30 -22 Z" fill="#f2c14e" ${ink(2)}/><path d="M-12 -4 h8 M4 -4 h8" ${ink(2.4)}/><path d="M-2 4 v12" ${ink(1.6)}/></g>
    <g transform="translate(46 20)"><path d="M-8 34 L-6 -24 L6 -24 L8 34 Z" fill="#e0c08a" ${ink(1.8)}/><path d="M-12 -24 h24" ${ink(2.4)}/></g>`,
  ice: () => `
    <path d="M-80 -40 Q-40 -60 0 -44 Q40 -28 80 -50" fill="none" stroke="#7affc8" stroke-width="8" opacity="0.6"/>
    <path d="M-80 -30 Q-30 -48 10 -32 Q50 -18 80 -38" fill="none" stroke="#b08aff" stroke-width="6" opacity="0.5"/>
    <path d="M-40 50 L-26 -30 L-12 50 Z M-14 50 L4 -12 L20 50 Z M16 50 L34 -40 L50 50 Z" fill="#d8f2ff" ${ink()}/>
    <path d="M-26 -30 L-22 20 M34 -40 L38 10" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M-70 52 Q0 44 70 52" fill="none" ${ink(2)}/>`,
  deepsea: () => `
    <path d="M-76 -54 q10 -8 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#3a8ad8" stroke-width="3"/>
    <g transform="translate(0 8)"><path d="M-40 44 L-40 -14 M40 44 L40 -14" stroke="#2a6a8a" stroke-width="9"/><path d="M-40 44 L-40 -14 M40 44 L40 -14" fill="none" ${ink(1.6)}/>
      <path d="M-54 -16 h108 l-8 -10 h-92 Z" fill="#e8c050" ${ink(2)}/><path d="M-58 -26 L0 -46 L58 -26 Z" fill="#2a6a8a" ${ink(2)}/></g>
    <path d="M-66 54 C-70 40 -60 34 -64 24 M-56 54 C-54 44 -48 40 -50 30" stroke="#ff7aa0" stroke-width="4" stroke-linecap="round"/>
    <path d="M60 54 C56 40 66 34 62 22" stroke="#40e0d0" stroke-width="4" stroke-linecap="round"/>
    <circle cx="20" cy="-20" r="3" fill="#cff4ff" ${ink(1)}/><circle cx="26" cy="-34" r="2" fill="#cff4ff" ${ink(1)}/>`,
  lava: () => `
    <path d="M-70 50 L-24 -30 L-8 -24 L8 -32 L24 -28 L70 50 Z" fill="#4a3038" ${ink()}/>
    <path d="M-8 -24 Q0 0 -10 20 Q0 34 -4 50 M8 -30 Q14 -8 20 50" fill="none" stroke="#ff7a20" stroke-width="4" stroke-linecap="round"/>
    <path d="M-12 -34 Q-6 -56 -16 -70 M4 -34 Q12 -60 6 -76 M18 -32 Q26 -50 22 -64" fill="none" stroke="#ff9a40" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
    <path d="M-80 54 Q0 44 80 54" fill="none" stroke="#ff5010" stroke-width="7"/>
    ${[-60, -48, -36].map((x, i) => `<ellipse cx="${x}" cy="${-20 + i * 9}" rx="5" ry="3" fill="none" ${ink(1.6)}/>`).join('')}`,
  stars: () => `
    <path d="M-50 10 L50 10 L30 50 L-30 50 Z" fill="#8a6aa0" ${ink()}/>
    <path d="M-50 10 Q0 0 50 10" fill="#9ac86a" ${ink(1.8)}/>
    <path d="M-30 10 L-30 -40 M-14 10 L-14 -24 M24 10 L24 -46" stroke="#f0e8d8" stroke-width="7"/><path d="M-30 10 L-30 -40 M-14 10 L-14 -24 M24 10 L24 -46" fill="none" ${ink(1.4)}/>
    <path d="M-38 -40 h16 M16 -46 h16" ${ink(2.4)}/>
    ${[[-60, -50], [50, -60], [64, -20], [-66, -10], [0, -64]].map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z" fill="#fff8c0" ${ink(1)}/>`).join('')}`,
  blood: () => `
    <g transform="translate(0 -30)">${[0, 1, 2, 3].map((i) => `<ellipse cx="0" cy="0" rx="${48 - i * 11}" ry="${20 - i * 4}" fill="none" stroke="#e02040" stroke-width="3" transform="rotate(${i * 25})"/>`).join('')}<circle r="5" fill="#2a0008"/></g>
    <path d="M-60 54 L-50 0 L-40 54 Z M40 54 L52 -6 L62 54 Z" fill="#e8dcc8" ${ink(2)}/>
    <g transform="translate(0 36)"><circle r="18" fill="#e0d4c0" ${ink(2)}/><circle cx="-7" cy="-2" r="5" fill="#2a0408"/><circle cx="7" cy="-2" r="5" fill="#2a0408"/><path d="M-6 12 h12" ${ink(1.6)}/></g>
    <path d="M-80 58 Q0 50 80 58" fill="none" stroke="#a01020" stroke-width="7"/>`,
};

/** 节点坐标（第 c 章第 k 节），第一章在最下面，往上通往九幽 */
function nodePos(c, k) {
  const base = H - PAD_BOTTOM - c * REGION;
  const left = c % 2 === 0;
  const xs = left ? [120, 280, 140] : [280, 120, 260];
  const ys = [0.17, 0.46, 0.74];
  return { x: xs[k], y: base - ys[k] * REGION };
}

export class WorldMap {
  constructor(root, opts) {
    this.root = root;
    this.opts = opts; // { isCleared(no,k), isUnlocked(no,k), onStart(ch, k), heroChar }
    this.scroll = root.querySelector('.wm-scroll');
    this.sheet = root.querySelector('.wm-sheet');
    this.sections = CHAPTERS.map((ch) => sectionsOf(ch));
    this.root.addEventListener('click', (e) => {
      const n = e.target.closest('[data-node]');
      if (n) { const [no, k] = n.dataset.node.split('-').map(Number); this.openSheet(no, k); return; }
      if (e.target.closest('[data-act=go]')) { const { no, k } = this.sel; this.closeSheet(); this.opts.onStart(CHAPTERS[no - 1], k); return; }
      if (e.target.closest('[data-act=sheet-close]') || e.target === this.sheet) this.closeSheet();
    });
  }

  /** 下一个可挑战的节点 */
  frontier() {
    for (let c = 0; c < CHAPTERS.length; c++) {
      for (let k = 0; k < this.sections[c].length; k++) {
        if (!this.opts.isCleared(c + 1, k)) return { no: c + 1, k };
      }
    }
    return { no: CHAPTERS.length, k: 2 };
  }

  render() {
    const fr = this.frontier();
    let svg = `<svg class="wm-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMin meet">
      <defs>
        <pattern id="wm-paper" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="#f3e4c4"/>
          <circle cx="12" cy="20" r="1.2" fill="#d8c49a"/><circle cx="56" cy="44" r="1" fill="#d8c49a"/><circle cx="30" cy="66" r="1.4" fill="#e0cca4"/></pattern>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#wm-paper)"/>`;
    // 区域底色 + 云带
    CHAPTERS.forEach((ch, c) => {
      const y0 = H - PAD_BOTTOM - (c + 1) * REGION;
      svg += `<rect x="0" y="${y0}" width="${W}" height="${REGION}" fill="${ch.color}" opacity="0.16"/>
        <ellipse cx="${c % 2 ? 90 : 310}" cy="${y0 + REGION / 2}" rx="160" ry="200" fill="${ch.color}" opacity="0.14" filter="url(#hd-wash)"/>`;
      if (c > 0) svg += this.cloudBand(H - PAD_BOTTOM - c * REGION);
    });
    // 山路
    const pts = [];
    CHAPTERS.forEach((ch, c) => this.sections[c].forEach((s, k) => pts.push(nodePos(c, k))));
    let d = `M ${pts[0].x} ${pts[0].y + 120}`;
    let prev = { x: pts[0].x, y: pts[0].y + 120 };
    for (const p of pts) {
      const dy = prev.y - p.y;
      d += ` C ${prev.x} ${prev.y - dy * 0.55} ${p.x} ${p.y + dy * 0.55} ${p.x} ${p.y}`;
      prev = p;
    }
    svg += `<path d="${d}" fill="none" stroke="#b08a5a" stroke-width="16" stroke-linecap="round" opacity="0.35"/>
      <path d="${d}" fill="none" stroke="#7a5a34" stroke-width="3.5" stroke-dasharray="10 9" stroke-linecap="round"/>`;
    // 标志物与章节标题
    CHAPTERS.forEach((ch, c) => {
      const mid = nodePos(c, 1);
      const lx = mid.x < 200 ? 300 : 100;
      const ly = H - PAD_BOTTOM - c * REGION - REGION * 0.5;
      const keys = c === 0 ? ['town', 'shushan'] : [ch.scene];
      keys.forEach((key, i) => {
        const yy = keys.length > 1 ? ly + (i ? -150 : 120) : ly;
        const xx = keys.length > 1 ? (i ? 300 : 290) : lx;
        svg += `<g transform="translate(${xx} ${yy}) scale(1.15)" filter="url(#hd-rough)">${LANDMARKS[key]()}</g>
          <text x="${xx}" y="${yy + 86}" text-anchor="middle" class="wm-place">${THEMES[key === 'shushan' ? 'clouds' : key].name.replace('云海仙峰', '蜀山云海')}</text>`;
      });
      const ty = H - PAD_BOTTOM - (c + 1) * REGION + 34;
      const ok = this.opts.isUnlocked(c + 1, 0);
      svg += `<g transform="translate(${W / 2} ${ty})" class="wm-banner ${ok ? '' : 'dim'}">
        <path d="M-150 -18 H150 L138 0 L150 18 H-150 L-138 0 Z" fill="${ch.color}" stroke="#5a3418" stroke-width="2.5"/>
        <text y="6" text-anchor="middle">第${CN[ch.no]}章 · ${ch.name}</text></g>`;
    });
    // 节点
    CHAPTERS.forEach((ch, c) => this.sections[c].forEach((sec, k) => {
      const p = nodePos(c, k);
      const done = this.opts.isCleared(ch.no, k);
      const open = this.opts.isUnlocked(ch.no, k);
      const last = k === this.sections[c].length - 1;
      const cur = fr.no === ch.no && fr.k === k;
      const r = last ? 26 : 21;
      const cls = done ? 'done' : open ? 'open' : 'lock';
      svg += `<g class="wm-node ${cls} ${cur ? 'cur' : ''}" data-node="${ch.no}-${k}" transform="translate(${p.x} ${p.y})">
        ${cur ? `<circle r="${r + 10}" class="wm-pulse" fill="none" stroke="#ffd040" stroke-width="4"/>` : ''}
        <circle r="${r + 3}" fill="#5a3418"/>
        <circle r="${r}" class="wm-dot" fill="${done ? '#f2c14e' : open ? '#fffaf0' : '#b8ad98'}" stroke="${last ? '#c0392b' : ch.color}" stroke-width="4"/>
        <text y="${last ? 8 : 7}" text-anchor="middle" class="wm-num">${done ? '✓' : last ? '首' : `${ch.no}-${k + 1}`}</text>
        <text y="${r + 20}" text-anchor="middle" class="wm-label">${sec.title}</text>
        ${cur ? `<g transform="translate(0 ${-r - 26})"><g class="wm-hero"><circle r="15" fill="#3f8fd6" stroke="#f2c14e" stroke-width="3"/><text y="6" text-anchor="middle">${this.opts.heroChar()}</text></g></g>` : ''}
      </g>`;
    }));
    svg += `<text x="${W / 2}" y="${H - 40}" text-anchor="middle" class="wm-place">起点 · 青溪古镇</text>
      <text x="${W / 2}" y="60" text-anchor="middle" class="wm-place">终点 · 九幽魔殿</text></svg>`;
    this.scroll.innerHTML = svg;
    this.svg = this.scroll.querySelector('svg');
  }

  cloudBand(y) {
    let s = '';
    for (let i = 0; i < 6; i++) {
      const x = i * 80 - 20 + (i % 2) * 20;
      s += `<ellipse cx="${x}" cy="${y + (i % 2 ? 8 : -6)}" rx="${54 + (i % 3) * 10}" ry="20" fill="#ffffff" opacity="0.85" filter="url(#hd-wash)"/>`;
    }
    return s;
  }

  /** 滚动到某节点（默认当前进度） */
  focus(no, k, smooth = false) {
    const t = no ? { no, k: k ?? 0 } : this.frontier();
    const p = nodePos(t.no - 1, t.k);
    const scale = this.svg.getBoundingClientRect().width / W;
    const y = p.y * scale - this.scroll.clientHeight * 0.55;
    this.scroll.scrollTo({ top: Math.max(0, y), behavior: smooth ? 'smooth' : 'auto' });
  }

  openSheet(no, k) {
    const ch = CHAPTERS[no - 1];
    const sec = this.sections[no - 1][k];
    const open = this.opts.isUnlocked(no, k);
    const done = this.opts.isCleared(no, k);
    this.sel = { no, k };
    const bosses = sec.bosses.map((id) => `<span class="${BOSSES[id].mini ? '' : 'big'}">${BOSSES[id].mini ? '强敌' : '首领'} · ${BOSSES[id].name}</span>`).join('');
    this.sheet.innerHTML = `<div class="wm-card panel" style="--cc:${ch.color}">
      <button class="sp-x" data-act="sheet-close">✕</button>
      <div class="wm-ch">第${CN[no]}章 · ${ch.name}</div>
      <div class="wm-sec">${k + 1}. ${sec.title}</div>
      <div class="wm-scene">${sec.sub || ''} · ${THEMES[sec.scene].name}</div>
      <div class="wm-teaser">${sec.teaser.replace(/\n/g, ' ')}</div>
      <div class="wm-boss">${bosses}</div>
      ${k === this.sections[no - 1].length - 1 ? `<div class="wm-reward">章末奖励 · ${ch.reward.title}</div>` : ''}
      <button class="btn-main" data-act="go" ${open ? '' : 'disabled'}>${open ? (done ? '再次挑战' : '出发') : '尚未解锁'}</button>
    </div>`;
    this.sheet.classList.remove('hidden');
  }

  closeSheet() { this.sheet.classList.add('hidden'); }

  /** 新解锁节点：闪光并平滑滚动过去 */
  unlockFx(no, k) {
    const el = this.scroll.querySelector(`[data-node="${no}-${k}"]`);
    if (!el) return;
    this.focus(no, k, true);
    el.classList.add('unlocking');
  }

  open(focusNo, focusK) {
    this.root.classList.remove('hidden');
    this.closeSheet();
    this.render();
    requestAnimationFrame(() => this.focus(focusNo, focusK));
  }

  close() { this.root.classList.add('hidden'); this.closeSheet(); }
}
