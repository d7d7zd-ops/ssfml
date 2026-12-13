// 天赋盘界面：可拖动、双指缩放的大型天赋盘
import { TREE, SECTORS, xpNeed, MAX_LEVEL } from './talents.js';

const SEC_COLOR = Object.fromEntries(SECTORS.map((s) => [s.key, s.color]));
SEC_COLOR.bridge = '#e8d8b0';
const R = { root: 20, minor: 9, notable: 15, key: 21 };

const STAT_NAMES = {
  dmg_all: '全伤害', cd_all: '全冷却', crit_all: '暴击率', critDmg: '暴击伤害', hp: '气血上限', dr: '减伤', regen: '每秒回复',
  xp: '经验加成', shield: '每节护盾', thorns: '反伤', healKill: '斩杀回复',
};

export class TalentPage {
  constructor(root, talents) {
    this.root = root;
    this.T = talents;
    this.style = 'female';
    this.view = { x: 0, y: 0, s: 0.55 };
    this.sel = null;
    this.onClose = null;
    this.ptrs = new Map();
    this.heroName = () => '';
    root.addEventListener('click', (e) => this.onClick(e));
  }

  open(style) {
    this.style = style;
    this.sel = 'root';
    this.view = { x: 0, y: 0, s: 0.55 };
    this.root.classList.remove('hidden');
    this.render();
  }

  close() { this.root.classList.add('hidden'); this.onClose?.(); }

  onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act, T = this.T, st = this.style;
    if (a === 'close') return this.close();
    if (a === 'alloc') T.alloc(st, this.sel);
    else if (a === 'free') T.free(st, this.sel);
    else if (a === 'reset') T.resetNodes(st);
    else if (a === 'fast') T.setFast(!T.state.fast);
    else if (a === 'lv5') T.addLevels(st, 5);
    else if (a === 'zin') this.zoom(1.3);
    else if (a === 'zout') this.zoom(1 / 1.3);
    else if (a === 'sum') this.root.querySelector('.tp-sum').classList.toggle('hidden');
    this.render(true);
  }

  zoom(k, cx = 0, cy = 0) {
    const v = this.view;
    const ns = Math.min(2.2, Math.max(0.3, v.s * k));
    // 以 (cx, cy)（相对画面中心的像素）为缩放中心
    v.x = cx - (cx - v.x) * (ns / v.s);
    v.y = cy - (cy - v.y) * (ns / v.s);
    v.s = ns;
    this.applyView();
  }

  applyView() {
    const g = this.root.querySelector('.tp-world');
    if (g) g.setAttribute('transform', `translate(${this.view.x} ${this.view.y}) scale(${this.view.s})`);
  }

  bindBoard() {
    const svg = this.root.querySelector('.tp-svg');
    const rect = () => svg.getBoundingClientRect();
    let moved = 0, last = null, pinch = null, downNode = null;
    svg.addEventListener('pointerdown', (e) => {
      // 指针捕获后松手事件的目标会变成整张 svg，所以按下时就记住点中的节点
      downNode = e.target.closest?.('[data-id]') || null;
      svg.setPointerCapture(e.pointerId);
      this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
      last = { x: e.clientX, y: e.clientY };
      if (this.ptrs.size === 2) {
        const [a, b] = [...this.ptrs.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: this.view.s };
      }
    });
    svg.addEventListener('pointermove', (e) => {
      if (!this.ptrs.has(e.pointerId)) return;
      this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.ptrs.size === 2 && pinch) {
        const [a, b] = [...this.ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const r = rect();
        const cx = (a.x + b.x) / 2 - r.left - r.width / 2, cy = (a.y + b.y) / 2 - r.top - r.height / 2;
        this.zoom((pinch.s * d) / pinch.d / this.view.s, cx, cy);
        moved = 99;
        return;
      }
      const dx = e.clientX - last.x, dy = e.clientY - last.y;
      moved += Math.abs(dx) + Math.abs(dy);
      last = { x: e.clientX, y: e.clientY };
      if (moved > 6) { this.view.x += dx; this.view.y += dy; this.applyView(); }
    });
    const up = (e) => {
      this.ptrs.delete(e.pointerId);
      if (this.ptrs.size < 2) pinch = null;
      if (moved <= 6 && this.ptrs.size === 0 && downNode) {
        this.sel = downNode.dataset.id;
        downNode = null;
        this.render(true);
      }
    };
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
    svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = rect();
      this.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
    }, { passive: false });
  }

  render(keepView = false) {
    const T = this.T, st = this.style;
    const h = T.hero(st);
    const pts = T.points(st);
    const on = (id) => T.isOn(st, id);
    // 连线
    let edges = '';
    const done = new Set();
    for (const n of Object.values(TREE)) {
      for (const l of n.links) {
        const key = n.id < l ? n.id + '|' + l : l + '|' + n.id;
        if (done.has(key)) continue;
        done.add(key);
        const m = TREE[l];
        const both = on(n.id) && on(l);
        const half = on(n.id) !== on(l);
        edges += `<line x1="${n.x}" y1="${n.y}" x2="${m.x}" y2="${m.y}" class="tp-edge ${both ? 'on' : half ? 'half' : ''}"/>`;
      }
    }
    // 扇区大字
    let labels = '';
    SECTORS.forEach((S, i) => {
      const a = (i / SECTORS.length) * Math.PI * 2;
      labels += `<text x="${Math.sin(a) * 640}" y="${-Math.cos(a) * 640 + 22}" class="tp-sec" fill="${S.color}">${S.name}</text>`;
    });
    // 节点
    let nodes = '';
    for (const n of Object.values(TREE)) {
      const isOn = on(n.id);
      const can = T.canAlloc(st, n.id);
      const col = n.kind === 'root' ? '#fff3c0' : SEC_COLOR[n.sec];
      const r = R[n.kind];
      nodes += `<g data-id="${n.id}" class="tp-node ${n.kind} ${isOn ? 'on' : ''} ${can ? 'can' : ''} ${this.sel === n.id ? 'sel' : ''}" transform="translate(${n.x} ${n.y})">
        ${n.kind === 'key' ? `<rect x="${-r}" y="${-r}" width="${r * 2}" height="${r * 2}" rx="6" transform="rotate(45)" class="tp-shape" style="--c:${col}"/>` : `<circle r="${r}" class="tp-shape" style="--c:${col}"/>`}
        ${n.kind !== 'minor' ? `<text y="${r + 18}" class="tp-name">${n.name}</text>` : ''}
        ${n.kind === 'root' ? '<text y="7" class="tp-root">道</text>' : ''}
      </g>`;
    }
    const s = this.sel && TREE[this.sel];
    const can = s && T.canAlloc(st, s.id);
    const free = s && T.canFree(st, s.id);
    const status = !s ? '' : on(s.id) ? (s.id === 'root' ? '起点' : '已点亮') : can ? '可点亮' : pts <= 0 ? '天赋点不足' : '需先点亮相邻天赋';
    const sum = Object.entries(T.stats(st)).filter(([k]) => STAT_NAMES[k] || k.startsWith('dmg_') || k.startsWith('cd_'))
      .map(([k, v]) => {
        const name = STAT_NAMES[k] || (k.startsWith('dmg_') ? { metal: '金', wood: '木', water: '水', fire: '火', earth: '土' }[k.slice(4)] + '系伤害' : { metal: '金', wood: '木', water: '水', fire: '火', earth: '土' }[k.slice(3)] + '系冷却');
        const pct = Math.abs(v) < 2 && !['hp', 'shield', 'thorns', 'healKill', 'regen'].includes(k);
        return `<span>${name} ${v > 0 && !k.startsWith('cd') ? '+' : k.startsWith('cd') ? '-' : ''}${pct ? Math.round(Math.abs(v) * 100) + '%' : Math.round(v * 10) / 10}</span>`;
      }).join('');
    const keys = h.nodes.filter((id) => TREE[id].kind !== 'minor').map((id) => `<span class="k">${TREE[id].name}</span>`).join('');
    this.root.innerHTML = `
      <div class="tp-head">
        <div><b>天赋 · ${this.heroName()}</b><span class="tp-lv">Lv${h.lv}${h.lv >= MAX_LEVEL ? '（满级）' : ''}</span>
          <div class="tp-xp"><i style="width:${Math.min(100, (h.xp / xpNeed(h.lv)) * 100)}%"></i><em>经验 ${Math.floor(h.xp)}/${xpNeed(h.lv)}</em></div></div>
        <div class="tp-pts"><b>${pts}</b><small>可用天赋点</small></div>
        <button class="sp-x" data-act="close">✕</button>
      </div>
      <svg class="tp-svg" viewBox="-400 -500 800 1000" preserveAspectRatio="xMidYMid meet">
        <defs><radialGradient id="tp-bg"><stop offset="0" stop-color="#3a2a5a"/><stop offset="1" stop-color="#140c22"/></radialGradient></defs>
        <rect x="-2000" y="-2000" width="4000" height="4000" fill="url(#tp-bg)"/>
        <g class="tp-world">
          ${[1, 2, 3, 4, 5, 6, 7].map((k) => `<circle r="${k * 78}" class="tp-ring"/>`).join('')}
          ${labels}${edges}${nodes}
        </g>
      </svg>
      <div class="tp-zoom"><button data-act="zin">＋</button><button data-act="zout">－</button><button data-act="sum">汇总</button></div>
      <div class="tp-sum hidden panel"><b>天赋汇总</b><div>${sum || '<span>尚未点亮天赋</span>'}</div><div class="tp-keys">${keys}</div></div>
      <div class="tp-info panel" style="--c:${s ? (s.kind === 'root' ? '#f2c14e' : SEC_COLOR[s.sec]) : '#888'}">
        ${s ? `<div class="tp-ititle"><i>${{ root: '道心', minor: '天赋', notable: '要诀', key: '真意' }[s.kind]}</i><b>${s.name}</b><span>${status}</span></div>
          <div class="tp-idesc">${s.desc}</div>
          <div class="tp-btns">
            ${can ? '<button class="btn-main small" data-act="alloc">点亮（1 点）</button>' : ''}
            ${free ? '<button class="btn-sub" data-act="free">取消</button>' : ''}
          </div>` : '<div class="tp-idesc">点击天赋查看详情</div>'}
      </div>
      <div class="tp-foot">
        <button class="btn-sub" data-act="reset">洗点</button>
        <span class="tp-test">测试</span>
        <button class="wm-tb ${T.state.fast ? 'on' : ''}" data-act="fast">经验×10 ${T.state.fast ? '开' : '关'}</button>
        <button class="wm-tb" data-act="lv5">+5 级</button>
      </div>`;
    this.bindBoard();
    if (!keepView) this.view = { x: 0, y: 0, s: 0.55 };
    this.applyView();
  }
}
