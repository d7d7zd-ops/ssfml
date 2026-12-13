// 剧情对话、战斗喊话气泡、战斗提示
import * as THREE from 'three';
import { SPEAKERS } from './story.js';

const _v = new THREE.Vector3();

export class Dialog {
  constructor(camera) {
    this.camera = camera;
    this.el = document.getElementById('dialog');
    this.portrait = this.el.querySelector('.dlg-portrait');
    this.nameEl = this.el.querySelector('.dlg-name');
    this.textEl = this.el.querySelector('.dlg-text');
    this.barkLayer = document.getElementById('barks');
    this.hintEl = document.getElementById('hint');
    this.lines = null;
    this.i = 0;
    this.typing = null;
    this.barks = [];
    this.resolveSpeaker = (id) => SPEAKERS[id] || SPEAKERS.narr;
    this.el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.target.closest('.dlg-skip')) { this.finish(); return; }
      this.advance();
    });
  }

  get open() { return !!this.lines; }

  /** 播放一段对话；lines: [[说话人, 文本], …] */
  show(lines, onDone) {
    this.lines = lines;
    this.onDone = onDone;
    this.i = -1;
    this.el.classList.remove('hidden');
    this.advance();
  }

  advance() {
    if (!this.lines) return;
    // 正在打字：直接显示整句
    if (this.typing) {
      clearInterval(this.typing.id);
      this.textEl.textContent = this.typing.text;
      this.typing = null;
      return;
    }
    this.i++;
    if (this.i >= this.lines.length) { this.finish(); return; }
    const [who, text] = this.lines[this.i];
    const sp = this.resolveSpeaker(who);
    this.el.classList.toggle('narr', who === 'narr');
    this.el.classList.toggle('right', who !== 'hero' && who !== 'narr');
    this.portrait.style.setProperty('--pc', sp.color);
    this.portrait.innerHTML = `<span>${sp.char}</span>`;
    this.nameEl.textContent = sp.name;
    this.textEl.textContent = '';
    let k = 0;
    const id = setInterval(() => {
      k += 1;
      this.textEl.textContent = text.slice(0, k);
      if (k >= text.length) { clearInterval(id); this.typing = null; }
    }, 28);
    this.typing = { id, text };
  }

  finish() {
    if (this.typing) { clearInterval(this.typing.id); this.typing = null; }
    this.lines = null;
    this.el.classList.add('hidden');
    const cb = this.onDone;
    this.onDone = null;
    cb?.();
  }

  /** 战斗中头顶气泡；getPos 返回世界坐标 */
  bark(getPos, text, color = '#4a2a14', life = 2.8) {
    const el = document.createElement('div');
    el.className = 'bark';
    el.style.setProperty('--bc', color);
    el.textContent = text;
    this.barkLayer.appendChild(el);
    this.barks.push({ el, getPos, t: 0, life });
    if (this.barks.length > 3) this.removeBark(0);
  }

  removeBark(i) {
    this.barks[i].el.remove();
    this.barks.splice(i, 1);
  }

  hint(text) {
    this.hintEl.innerHTML = `<b>提示</b>${text}`;
    this.hintEl.classList.remove('show');
    void this.hintEl.offsetWidth;
    this.hintEl.classList.add('show');
  }

  update(dt) {
    const w = this.barkLayer.clientWidth, h = this.barkLayer.clientHeight;
    for (let i = this.barks.length - 1; i >= 0; i--) {
      const b = this.barks[i];
      b.t += dt;
      if (b.t >= b.life) { this.removeBark(i); continue; }
      const p = b.getPos();
      if (!p) { this.removeBark(i); continue; }
      _v.copy(p).project(this.camera);
      const x = Math.min(w - 90, Math.max(90, (_v.x * 0.5 + 0.5) * w));
      const y = Math.max(150, (-_v.y * 0.5 + 0.5) * h);
      b.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
      b.el.style.opacity = b.t > b.life - 0.4 ? (b.life - b.t) / 0.4 : Math.min(1, b.t * 6);
    }
  }

  clear() {
    while (this.barks.length) this.removeBark(0);
    if (this.lines) { this.lines = null; this.el.classList.add('hidden'); }
  }
}
