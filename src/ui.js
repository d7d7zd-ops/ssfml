// 界面：左下角法轮（左手拨动切换法术）+ HUD
import { ELEMENTS } from './skilldefs.js';
import { skillIcon } from './icons.js';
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
          <div class="orb">${skillIcon(s.id, s.elem)}<i class="orb-el">${ELEMENTS[s.elem].name}</i></div>
          <div class="cd"></div><b class="cdt"></b>
        </div>`).join('')}
      </div>
      <div class="wheel-pointer"></div>
      <div class="wheel-hub"><span class="hub-icon"></span><span class="hub-name"></span></div>
      <div class="wheel-tip">拨动切换</div>`;
    this.disk = el.querySelector('.wheel-disk');
    this.items = [...el.querySelectorAll('.wheel-item')];
    this.pointer = el.querySelector('.wheel-pointer');
    this.hubIcon = el.querySelector('.hub-icon');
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
      this.hubIcon.innerHTML = skillIcon(s.id, s.elem);
      this.hubName.textContent = s.name;
      this.el.style.setProperty('--sel', ELEMENTS[s.elem].color);
      this.onChange(n);
    }
  }

  /** 冷却显示 */
  updateCd(cd, cdMax = [], locked = []) {
    cd.forEach((v, i) => {
      this.items[i]?.classList.toggle('locked', locked[i] > 0);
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

  setHP(hp, max, shield = 0) {
    const k = Math.max(0, hp / max);
    this.hpFill.style.width = k * 100 + '%';
    this.hpGhost.style.width = k * 100 + '%'; // 残影条延迟跟随，显示刚掉的那一截
    this.hpFill.classList.toggle('low', k < 0.3);
    this.lowEl.classList.toggle('on', k < 0.35 && hp > 0);
    this.hpText.textContent = `${Math.max(0, Math.ceil(hp))}/${max}${shield > 0 ? ' 盾' + Math.ceil(shield) : ''}`;
  }

  /** 顶部：章节 + 小节 */
  setWave(label, title, sub) {
    document.querySelector('#wave-panel .wave-title').innerHTML = `${label} · <b>${title}</b>`;
    this.waveSub.textContent = sub;
  }

  setProgress(k) {
    this.prog.style.width = Math.min(100, k * 100) + '%';
    this.progText.textContent = `进度 ${Math.floor(Math.min(1, k) * 100)}%`;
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

  showCharge(on, heal = false) {
    this.charge.classList.toggle('hidden', !on);
    if (on) document.querySelector('#charge .charge-title').textContent = heal ? '首领正在回元！快集火打断！' : '首领蓄力中！快集火打断！';
  }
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
