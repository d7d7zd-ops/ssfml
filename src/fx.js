// 特效：粒子、地面光环、焦痕、伤害数字、震屏
import * as THREE from 'three';
import { radialTexture, ringTexture } from './toon.js';

class Particles {
  constructor(max, blending) {
    this.max = max;
    this.count = 0;
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 4);
    this.size = new Float32Array(max);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.s0 = new Float32Array(max);
    this.s1 = new Float32Array(max);
    this.a0 = new Float32Array(max);
    this.grav = new Float32Array(max);
    this.drag = new Float32Array(max);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('pcolor', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 400 } },
      vertexShader: /* glsl */ `
        attribute float size; attribute vec4 pcolor; varying vec4 vC; uniform float uScale;
        void main(){ vC = pcolor; vec4 mv = modelViewMatrix * vec4(position,1.0);
          gl_PointSize = size * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */ `
        varying vec4 vC;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(vC.rgb, vC.a * a); }`,
      transparent: true, depthWrite: false, blending,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }

  emit(p, v, { life = 0.6, size = 0.4, size1 = 0, color = 0xffffff, alpha = 1, gravity = 0, drag = 0 } = {}) {
    if (this.count >= this.max) return;
    const i = this.count++;
    this.pos.set([p.x, p.y, p.z], i * 3);
    this.vel.set([v.x, v.y, v.z], i * 3);
    const c = _c.set(color);
    this.col.set([c.r, c.g, c.b, alpha], i * 4);
    this.life[i] = this.maxLife[i] = life;
    this.s0[i] = size; this.s1[i] = size1; this.a0[i] = alpha;
    this.grav[i] = gravity; this.drag[i] = drag;
    this.size[i] = size;
  }

  update(dt, scroll) {
    let i = 0;
    while (i < this.count) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.kill(i); continue; }
      const k = this.life[i] / this.maxLife[i];
      const d = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i * 3] *= d; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * d - this.grav[i] * dt; this.vel[i * 3 + 2] *= d;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt + scroll * dt;
      this.size[i] = this.s1[i] + (this.s0[i] - this.s1[i]) * k;
      this.col[i * 4 + 3] = this.a0[i] * Math.min(1, k * 2);
      i++;
    }
    const g = this.points.geometry;
    g.setDrawRange(0, this.count);
    g.attributes.position.needsUpdate = true;
    g.attributes.pcolor.needsUpdate = true;
    g.attributes.size.needsUpdate = true;
  }

  kill(i) {
    const j = --this.count;
    if (i === j) return;
    const cp = (arr, n) => { for (let k = 0; k < n; k++) arr[i * n + k] = arr[j * n + k]; };
    cp(this.pos, 3); cp(this.vel, 3); cp(this.col, 4);
    for (const a of [this.size, this.life, this.maxLife, this.s0, this.s1, this.a0, this.grav, this.drag]) a[i] = a[j];
  }

  clear() { this.count = 0; }
}
const _c = new THREE.Color();
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();

export class FX {
  constructor(scene, camera, layer) {
    this.scene = scene;
    this.camera = camera;
    this.layer = layer;
    this.glow = new Particles(2500, THREE.AdditiveBlending);
    this.smoke = new Particles(600, THREE.NormalBlending);
    scene.add(this.smoke.points, this.glow.points);
    this.decals = [];
    this.shakeAmt = 0;
    this.shakeOffset = new THREE.Vector3();
    this.light = new THREE.PointLight(0xffffff, 0, 14, 1.5);
    scene.add(this.light);
    this.lightT = 0;
    this.nums = [];
    this.numPool = [];
    this.scroll = 0;
    this.slashes = [];
  }

  setScale(px) {
    this.glow.mat.uniforms.uScale.value = px;
    this.smoke.mat.uniforms.uScale.value = px;
  }

  spark(p, n, { color = 0xffffff, speed = 4, life = 0.5, size = 0.35, up = 0, gravity = 0, spread = 1, drag = 2, alpha = 1, size1 = 0 } = {}) {
    for (let i = 0; i < n; i++) {
      _v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.3 + Math.random() * 0.7));
      _v.y = _v.y * spread + up;
      this.glow.emit(p, _v, { color, life: life * (0.6 + Math.random() * 0.6), size: size * (0.6 + Math.random() * 0.8), size1, gravity, drag, alpha });
    }
  }

  puff(p, n, { color = 0x8a7a8a, speed = 1.5, life = 0.9, size = 0.9, alpha = 0.55, up = 1 } = {}) {
    for (let i = 0; i < n; i++) {
      _v.set(Math.random() - 0.5, Math.random() * 0.5, Math.random() - 0.5).normalize().multiplyScalar(speed * Math.random());
      _v.y += up;
      _v2.set((Math.random() - 0.5) * 0.6, Math.random() * 0.4, (Math.random() - 0.5) * 0.6).add(p);
      this.smoke.emit(_v2, _v, { color, life: life * (0.7 + Math.random() * 0.6), size: size * 0.5, size1: size * (1 + Math.random()), alpha, drag: 1.5 });
    }
  }

  trail(p, opts) { this.glow.emit(p, _v.set(0, 0, 0), opts); }

  /** 平铺在地面的光环 / 焦痕 */
  ring(p, { color = 0xffffff, from = 0.3, to = 3, life = 0.45, opacity = 1, additive = true, y = 0.08, tex } = {}) {
    const m = new THREE.Mesh(_plane, new THREE.MeshBasicMaterial({
      map: tex || ringTexture(), color, transparent: true, opacity, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(p.x, y, p.z);
    m.renderOrder = 2;
    this.scene.add(m);
    this.decals.push({ m, t: 0, life, from, to, opacity, scroll: true });
    return m;
  }

  scorch(p, size = 3) {
    return this.ring(p, {
      color: 0xffffff, from: size, to: size, life: 2.5, opacity: 0.7, additive: false, y: 0.05,
      tex: radialTexture('scorch', [[0, 'rgba(40,20,20,0.9)'], [0.5, 'rgba(60,30,20,0.5)'], [1, 'rgba(60,30,20,0)']]),
    });
  }

  flash(p, color = 0xffffff, intensity = 60, life = 0.18) {
    this.light.position.set(p.x, p.y + 2, p.z);
    this.light.color.set(color);
    this.light.intensity = intensity;
    this.lightMax = intensity;
    this.lightT = this.lightLife = life;
  }

  shake(a) { this.shakeAmt = Math.max(this.shakeAmt, a); }

  /** 爪痕：几道斜向红光划过，表示剑客被抓伤 */
  slash(p, { color = 0xff3a3a, n = 3, size = 1.6 } = {}) {
    const base = (Math.random() - 0.5) * 0.6 + 0.8;
    for (let i = 0; i < n; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: slashTex(), color, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false,
      }));
      sp.material.rotation = base;
      sp.position.copy(p);
      // 沿垂直于划痕的方向错开
      const off = (i - (n - 1) / 2) * 0.28 * size;
      sp.position.x += Math.cos(base) * off * 0.0 + Math.sin(base) * off;
      sp.position.y += Math.cos(base) * off;
      sp.renderOrder = 30;
      sp.scale.set(size * 1.6, size * 0.22, 1);
      this.scene.add(sp);
      this.slashes.push({ sp, t: -i * 0.03, life: 0.28, size });
    }
  }

  number(p, text, cls = '') {
    let el = this.numPool.pop();
    if (!el) { el = document.createElement('div'); this.layer.appendChild(el); }
    el.className = 'dmg ' + cls;
    el.textContent = text;
    el.style.display = 'block';
    this.nums.push({ el, p: p.clone(), t: 0, life: cls.includes('big') ? 1.1 : 0.8, dx: (Math.random() - 0.5) * 30 });
  }

  update(dt, scroll) {
    this.glow.update(dt, 0);
    this.smoke.update(dt, scroll * 0.5);
    for (let i = this.decals.length - 1; i >= 0; i--) {
      const d = this.decals[i];
      d.t += dt;
      const k = d.t / d.life;
      if (k >= 1) {
        this.scene.remove(d.m);
        d.m.material.dispose();
        this.decals.splice(i, 1);
        continue;
      }
      const e = 1 - Math.pow(1 - k, 3);
      d.m.scale.setScalar(d.from + (d.to - d.from) * e);
      d.m.material.opacity = d.opacity * (1 - k * k);
      if (d.scroll) d.m.position.z += scroll * dt;
    }
    if (this.lightT > 0) {
      this.lightT -= dt;
      this.light.intensity = Math.max(0, this.lightT / this.lightLife) * this.lightMax;
    }
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 1.8);
    const s = this.shakeAmt * this.shakeAmt;
    this.shakeOffset.set((Math.random() - 0.5) * s, (Math.random() - 0.5) * s, (Math.random() - 0.5) * s * 0.5);

    // 爪痕
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const sl = this.slashes[i];
      sl.t += dt;
      if (sl.t >= sl.life) { this.scene.remove(sl.sp); sl.sp.material.dispose(); this.slashes.splice(i, 1); continue; }
      const k = Math.max(0, sl.t) / sl.life;
      sl.sp.visible = sl.t >= 0;
      sl.sp.scale.set(sl.size * 1.6 * Math.min(1, k * 5), sl.size * 0.22 * (1 - k * 0.5), 1);
      sl.sp.material.opacity = 1 - k * k;
    }
    // 伤害数字
    const w = this.layer.clientWidth, h = this.layer.clientHeight;
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i];
      n.t += dt;
      if (n.t >= n.life) {
        n.el.style.display = 'none';
        this.numPool.push(n.el);
        this.nums.splice(i, 1);
        continue;
      }
      _v.copy(n.p).project(this.camera);
      const x = (_v.x * 0.5 + 0.5) * w + n.dx * (n.t / n.life);
      const y = (-_v.y * 0.5 + 0.5) * h - 40 * Math.min(1, n.t * 4) - n.t * 20;
      const sc = n.t < 0.1 ? 0.6 + n.t * 8 : 1.4 - Math.min(0.4, (n.t - 0.1) * 2);
      n.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${sc})`;
      n.el.style.opacity = n.t > n.life * 0.6 ? 1 - (n.t - n.life * 0.6) / (n.life * 0.4) : 1;
    }
  }

  clear() {
    this.glow.clear();
    this.smoke.clear();
    for (const d of this.decals) { this.scene.remove(d.m); d.m.material.dispose(); }
    this.decals.length = 0;
    for (const n of this.nums) { n.el.style.display = 'none'; this.numPool.push(n.el); }
    for (const sl of this.slashes) this.scene.remove(sl.sp);
    this.slashes.length = 0;
    this.nums.length = 0;
  }
}
const _plane = new THREE.PlaneGeometry(1, 1);

let _slash;
function slashTex() {
  if (_slash) return _slash;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 32;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 128, 0);
  grd.addColorStop(0, 'rgba(255,255,255,0)');
  grd.addColorStop(0.35, 'rgba(255,255,255,1)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.beginPath();
  g.moveTo(0, 16); g.quadraticCurveTo(64, 2, 128, 16); g.quadraticCurveTo(64, 30, 0, 16);
  g.fill();
  _slash = new THREE.CanvasTexture(c);
  return _slash;
}
