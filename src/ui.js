// 界面：左下角法轮（左手拨动切换法术）+ HUD
import { ELEMENTS } from './skilldefs.js';
const ICONS = {
  lightning: `<svg viewBox="0 0 64 64"><path d="M36 4 L14 36 H29 L24 60 L50 24 H34 Z" fill="#fff6a8" stroke="#2a4a8a" stroke-width="3.5" stroke-linejoin="round"/></svg>`,
  fireball: `<svg viewBox="0 0 64 64"><path d="M34 6 C38 18 52 22 50 40 C49 52 40 60 30 60 C18 60 12 50 14 40 C15 32 21 28 22 20 C27 26 28 30 28 34 C32 28 34 18 34 6 Z" fill="#ffd24a" stroke="#8a2a10" stroke-width="3.5" stroke-linejoin="round"/><path d="M31 34 C36 40 40 44 38 50 C36 55 26 55 24 50 C22 45 27 42 31 34 Z" fill="#fff4c0"/></svg>`,
  gourd: `<svg viewBox="0 0 64 64"><path d="M29 6 h6 v6 h-6 z" fill="#8a6a40" stroke="#3a2010" stroke-width="2.5"/><path d="M27 12 h10 c0 4 5 6 5 12 c0 5-4 7-4 8 c6 2 12 8 12 16 c0 9-8 14-18 14 s-18-5-18-14 c0-8 6-14 12-16 c0-1-4-3-4-8 c0-6 5-8 5-12 z" fill="#ffb347" stroke="#6a3410" stroke-width="3" stroke-linejoin="round"/><path d="M24 31 h16" stroke="#c8452f" stroke-width="4" stroke-linecap="round"/><rect x="25" y="40" width="14" height="16" rx="2" fill="#f6ead0" stroke="#6a3410" stroke-width="2"/><path d="M29 45 h6 M32 43 v11 M29 50 h6" stroke="#7a2010" stroke-width="2"/></svg>`,
  sword: `<svg viewBox="0 0 64 64"><g transform="rotate(35 32 32)"><path d="M32 3 L37 12 L36 42 H28 L27 12 Z" fill="#eafcff" stroke="#1e5a6a" stroke-width="3" stroke-linejoin="round"/><rect x="21" y="41" width="22" height="5" rx="2" fill="#f2c14e" stroke="#6a4a10" stroke-width="2.5"/><rect x="29.5" y="46" width="5" height="10" fill="#7a2a2a" stroke="#3a1a1a" stroke-width="2"/><circle cx="32" cy="58" r="3.5" fill="#f2c14e" stroke="#6a4a10" stroke-width="2"/></g></svg>`,
};

const wrap = (a) => ((a % 360) + 540) % 360 - 180;

export class SkillWheel {
  constructor(el, skills, onChange) {
    this.el = el;
    this.onChange = onChange;
    this.R = 64;
    this.mirror = false;
    this.slot = 42;
    this.bind();
    this.setSkills(skills);
  }

  /** 换角色时重建法轮（3 或 4 个法术） */
  setSkills(skills) {
    const el = this.el;
    this.skills = skills;
    this.step = 360 / skills.length;
    this.rot = this.slot;
    this.sel = -1;
    el.innerHTML = `
      <div class="wheel-base"></div>
      <div class="wheel-disk">${skills.map((s, i) => `
        <div class="wheel-item" data-i="${i}" style="--c:${ELEMENTS[s.elem].color}">
          <div class="orb"><span class="orb-char">${s.char}</span><i class="orb-el">${ELEMENTS[s.elem].name}</i></div>
          <div class="cd"></div><b class="cdt"></b>
        </div>`).join('')}
      </div>
      <div class="wheel-pointer"></div>
      <div class="wheel-hub"><span class="hub-char"></span><span class="hub-name"></span></div>
      <div class="wheel-tip">拨动切换</div>`;
    this.disk = el.querySelector('.wheel-disk');
    this.items = [...el.querySelectorAll('.wheel-item')];
    this.pointer = el.querySelector('.wheel-pointer');
    this.hubChar = el.querySelector('.hub-char');
    this.hubName = el.querySelector('.hub-name');
    this.cdEls = this.items.map((it) => [it.querySelector('.cd'), it.querySelector('.cdt')]);
    this.items.forEach((it, i) => {
      const a = (i * this.step * Math.PI) / 180;
      it.style.left = `calc(50% + ${Math.sin(a) * this.R}px)`;
      it.style.top = `calc(50% - ${Math.cos(a) * this.R}px)`;
    });
    this.render(true);
  }

  setMirror(m) {
    this.mirror = m;
    const old = this.slot;
    this.slot = m ? -42 : 42;
    this.rot += this.slot - old;
    this.render(true);
  }

  bind() {
    const el = this.el;
    let drag = null;
    const angleOf = (e) => {
      const r = el.getBoundingClientRect();
      return (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
    };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      el.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, a0: angleOf(e), rot0: this.rot, moved: 0, t: performance.now(), target: e.target };
      el.classList.add('dragging');
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = wrap(angleOf(e) - drag.a0);
      drag.moved = Math.max(drag.moved, Math.abs(d));
      this.rot = drag.rot0 + d;
      this.render(false);
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      el.classList.remove('dragging');
      if (drag.moved < 8 && performance.now() - drag.t < 400) {
        const item = drag.target.closest?.('.wheel-item');
        if (item) this.select(+item.dataset.i);
        else this.select((this.sel + 1) % this.skills.length);
      } else {
        this.select(this.nearest());
      }
      drag = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  nearest() {
    let best = 0, bd = 1e9;
    for (let i = 0; i < this.skills.length; i++) {
      const d = Math.abs(wrap(i * this.step + this.rot - this.slot));
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  select(i) {
    const target = this.slot - i * this.step;
    this.rot = this.rot + wrap(target - this.rot);
    this.render(true);
  }

  render(snap) {
    this.disk.classList.toggle('snap', snap);
    this.disk.style.transform = `rotate(${this.rot}deg)`;
    this.items.forEach((it) => { it.style.transform = `translate(-50%,-50%) rotate(${-this.rot}deg)`; it.classList.toggle('snap', snap); });
    this.pointer.style.transform = `rotate(${this.slot}deg)`;
    const n = this.nearest();
    if (n !== this.sel || snap) {
      if (n !== this.sel && this.sel >= 0) navigator.vibrate?.(8);
      this.sel = n;
      this.items.forEach((it, i) => it.classList.toggle('on', i === n));
      const s = this.skills[n];
      this.hubChar.textContent = s.char;
      this.hubName.textContent = s.name;
      this.el.style.setProperty('--sel', ELEMENTS[s.elem].color);
      this.onChange(n);
    }
  }

  /** 冷却显示 */
  updateCd(cd, cdMax = []) {
    cd.forEach((v, i) => {
      const max = cdMax[i] || this.skills[i].cd;
      const k = v > 0 ? Math.min(1, v / max) : 0;
      const [m, t] = this.cdEls[i];
      m.style.setProperty('--k', (k * 100).toFixed(1) + '%');
      m.style.opacity = k > 0 ? 1 : 0;
      t.textContent = v > 0.25 ? v.toFixed(1) : '';
    });
  }

  pulse(i) {
    const it = this.items[i];
    it.classList.remove('fire');
    void it.offsetWidth;
    it.classList.add('fire');
  }
}

export class HUD {
  constructor() {
    const $ = (id) => document.getElementById(id);
    this.$ = $;
    this.hpFill = document.querySelector('#hero-panel .hp i');
    this.hpGhost = document.querySelector('#hero-panel .hp .ghost');
    this.heroPanel = $('hero-panel');
    this.lowEl = $('lowhp');
    this.hpText = $('hp-text');
    this.waveNo = $('wave-no');
    this.waveTotal = $('wave-total');
    this.waveSub = $('wave-sub');
    this.prog = document.querySelector('#progress i');
    this.progText = $('prog-text');
    this.yq = document.querySelector('#yaoqi i');
    this.yqText = $('yq-text');
    this.boss = $('boss-bar');
    this.bossFill = document.querySelector('#boss-bar .boss i');
    this.bossText = $('boss-text');
    this.charge = $('charge');
    this.chargeFill = document.querySelector('#charge .ct i');
    this.breakFill = document.querySelector('#charge .cb i');
    this.kills = $('kill-no');
    this.banner = $('banner');
    this.bannerText = $('banner-text');
    this.bannerSub = $('banner-sub');
    this.combo = $('combo');
    this.vignette = $('vignette');
    this.flashEl = $('flash');
  }

  setHP(hp, max) {
    const k = Math.max(0, hp / max);
    this.hpFill.style.width = k * 100 + '%';
    this.hpGhost.style.width = k * 100 + '%'; // 残影条延迟跟随，显示刚掉的那一截
    this.hpFill.classList.toggle('low', k < 0.3);
    this.lowEl.classList.toggle('on', k < 0.35 && hp > 0);
    this.hpText.textContent = `${Math.max(0, Math.ceil(hp))}/${max}`;
  }

  setWave(n, total, sub) {
    this.waveNo.textContent = n;
    this.waveTotal.textContent = total;
    this.waveSub.textContent = sub;
  }

  setProgress(k) {
    this.prog.style.width = Math.min(100, k * 100) + '%';
    this.progText.textContent = `前行 ${Math.floor(Math.min(1, k) * 100)}%`;
  }

  setYaoqi(v, max) {
    const k = Math.min(1, v / max);
    this.yq.style.width = k * 100 + '%';
    this.yqText.textContent = `妖气 ${v}`;
    this.vignette.style.opacity = (Math.max(0, k - 0.3) * 1.1).toFixed(2);
  }

  showBoss(on, name) {
    this.boss.classList.toggle('hidden', !on);
    if (name) this.boss.querySelector('.boss-name').textContent = name;
  }

  setBoss(hp, max) {
    this.bossFill.style.width = Math.max(0, (hp / max) * 100) + '%';
    this.bossText.textContent = `${Math.max(0, Math.ceil(hp))} / ${max}`;
  }

  showCharge(on) { this.charge.classList.toggle('hidden', !on); }
  setCharge(t, b) {
    this.chargeFill.style.width = Math.min(100, t * 100) + '%';
    this.breakFill.style.width = Math.min(100, b * 100) + '%';
  }

  setKills(n) { this.kills.textContent = n; }

  showBanner(text, sub = '', ms = 2200) {
    this.bannerText.textContent = text;
    this.bannerSub.textContent = sub;
    this.banner.classList.remove('show');
    void this.banner.offsetWidth;
    this.banner.classList.add('show');
    clearTimeout(this._bt);
    this._bt = setTimeout(() => this.banner.classList.remove('show'), ms);
  }

  showCombo(n) {
    if (n < 3) return;
    this.combo.innerHTML = `<b>${n}</b>连斩`;
    this.combo.classList.remove('pop');
    void this.combo.offsetWidth;
    this.combo.classList.add('pop');
  }

  /** 受伤：头像面板抖动 */
  hurtShake(big) {
    this.heroPanel.classList.remove('hurt', 'hurt-big');
    void this.heroPanel.offsetWidth;
    this.heroPanel.classList.add(big ? 'hurt-big' : 'hurt');
  }

  flash(color = 'rgba(255,40,40,0.45)') {
    this.flashEl.style.background = `radial-gradient(ellipse at center, transparent 40%, ${color})`;
    this.flashEl.classList.remove('on');
    void this.flashEl.offsetWidth;
    this.flashEl.classList.add('on');
  }
}
