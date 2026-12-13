// 场景：云海之上的蜀山山道，缓慢向前推进
import * as THREE from 'three';
import { toon, part, radialTexture, bake } from './toon.js';
import { buildFlightTheme } from './themes.js';

const ROAD_TILE = 13;
const GRASS_TILE = 10;
export const CHUNK = 13; // 装饰物分块长度
export const NCHUNK = 10;
export const SPAN = CHUNK * NCHUNK; // 循环长度
export const FRONT = -105;
export const BACK = 25 + CHUNK / 2;

export function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export function rnd(a, b) { return a + Math.random() * (b - a); }

function roadTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#c99a62';
    g.fillRect(0, 0, w, h);
    // 石板
    const rows = 8;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = 34 + (r % 2) * 30;
      while (x < w - 34) {
        const sw = Math.min(rnd(60, 110), w - 34 - x);
        const l = rnd(0, 1);
        g.fillStyle = `hsl(${36 + l * 6}, ${45 + l * 10}%, ${76 + l * 8}%)`;
        roundRect(g, x + 3, r * rh + 3, sw - 6, rh - 6, 10);
        g.fill();
        g.strokeStyle = 'rgba(140,95,55,0.55)';
        g.lineWidth = 3;
        g.stroke();
        // 高光
        g.fillStyle = 'rgba(255,255,255,0.25)';
        roundRect(g, x + 8, r * rh + 7, sw - 16, 8, 4);
        g.fill();
        if (Math.random() < 0.3) { // 裂纹
          g.strokeStyle = 'rgba(120,80,50,0.4)';
          g.lineWidth = 2;
          g.beginPath();
          let cx = x + rnd(10, sw - 10), cy = r * rh + rnd(10, rh - 10);
          g.moveTo(cx, cy);
          for (let k = 0; k < 3; k++) { cx += rnd(-14, 14); cy += rnd(-10, 10); g.lineTo(cx, cy); }
          g.stroke();
        }
        x += sw;
      }
    }
    // 路沿
    for (const x0 of [0, w - 34]) {
      g.fillStyle = '#9b6a3e';
      g.fillRect(x0, 0, 34, h);
      for (let y = 0; y < h; y += 32) {
        g.fillStyle = 'hsl(30,35%,52%)';
        roundRect(g, x0 + 4, y + 3, 26, 26, 6);
        g.fill();
      }
    }
    // 苔点
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(110,150,60,${rnd(0.2, 0.5)})`;
      g.beginPath();
      g.arc(rnd(0, w), rnd(0, h), rnd(2, 6), 0, Math.PI * 2);
      g.fill();
    }
  });
}

function grassTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9fc35e';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(${rnd(120, 150)},${rnd(170, 200)},${rnd(70, 100)},0.5)`;
      g.beginPath();
      g.arc(rnd(0, w), rnd(0, h), rnd(10, 30), 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 90; i++) {
      const x = rnd(0, w), y = rnd(0, h);
      g.strokeStyle = `rgba(${rnd(80, 110)},${rnd(140, 160)},60,0.8)`;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y); g.lineTo(x - 3, y - 7);
      g.moveTo(x, y); g.lineTo(x + 3, y - 8);
      g.stroke();
    }
    for (let i = 0; i < 12; i++) { // 小花
      g.fillStyle = ['#fff3c4', '#ffc2d8', '#ffffff'][i % 3];
      g.beginPath();
      g.arc(rnd(0, w), rnd(0, h), 3, 0, Math.PI * 2);
      g.fill();
    }
  });
}

export function cloudSeaTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#f6e7ee');
    grd.addColorStop(1, '#eef0fa');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = rnd(0, w), y = rnd(0, h), r = rnd(20, 70);
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, 'rgba(255,255,255,0.9)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 25; i++) {
      const x = rnd(0, w), y = rnd(0, h), r = rnd(20, 60);
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, 'rgba(200,180,220,0.35)');
      rg.addColorStop(1, 'rgba(200,180,220,0)');
      g.fillStyle = rg;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// ---------- 装饰物 ----------
export function pine(s = 1) {
  const g = new THREE.Group();
  part(new THREE.CylinderGeometry(0.18, 0.26, 1.2, 7), 0x7a4b2a, { parent: g, pos: [0, 0.6, 0] });
  const greens = [0x3f8f4f, 0x4fa35a, 0x62b866];
  [[1.5, 1.6, 1.5], [1.2, 1.4, 2.4], [0.85, 1.2, 3.2]].forEach(([r, h, y], i) => {
    part(new THREE.ConeGeometry(r, h, 8), toon(greens[i], { flatShading: true }), { parent: g, pos: [0, y, 0], rot: [0, i * 0.4, 0], outline: 0.05 });
  });
  g.scale.setScalar(s);
  return g;
}

export function peach(s = 1) {
  const g = new THREE.Group();
  part(new THREE.CylinderGeometry(0.16, 0.24, 1.6, 7), 0x6b3f2a, { parent: g, pos: [0, 0.8, 0], rot: [0, 0, 0.12] });
  const pinks = [0xf7a8c4, 0xfbc4d6, 0xf28fb3];
  [[0, 2.2, 0, 1.0], [0.6, 1.9, 0.3, 0.7], [-0.6, 2.0, -0.2, 0.75], [0.1, 2.7, -0.1, 0.65]].forEach(([x, y, z, r], i) => {
    part(new THREE.IcosahedronGeometry(r, 1), toon(pinks[i % 3], { flatShading: true }), { parent: g, pos: [x, y, z], outline: 0.04 });
  });
  g.scale.setScalar(s);
  return g;
}

export function rock(s = 1, color = 0xb59a7e) {
  const g = new THREE.Group();
  part(new THREE.DodecahedronGeometry(0.8, 0), toon(color, { flatShading: true }), {
    parent: g, pos: [0, 0.35, 0], scale: [1, rnd(0.6, 1.1), rnd(0.8, 1.2)], rot: [rnd(0, 3), rnd(0, 3), 0], outline: 0.04,
  });
  g.scale.setScalar(s);
  return g;
}

function lantern() {
  const g = new THREE.Group();
  const stone = 0xbcae9c;
  part(new THREE.BoxGeometry(0.7, 0.2, 0.7), stone, { parent: g, pos: [0, 0.1, 0] });
  part(new THREE.CylinderGeometry(0.14, 0.18, 1.0, 8), stone, { parent: g, pos: [0, 0.7, 0] });
  part(new THREE.BoxGeometry(0.5, 0.45, 0.5), stone, { parent: g, pos: [0, 1.42, 0] });
  part(new THREE.BoxGeometry(0.34, 0.3, 0.52), new THREE.MeshBasicMaterial({ color: 0xffd36b }), { parent: g, pos: [0, 1.42, 0], outline: false });
  part(new THREE.ConeGeometry(0.55, 0.45, 4), 0x7e6e62, { parent: g, pos: [0, 1.88, 0], rot: [0, Math.PI / 4, 0] });
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0xffc860, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  gl.position.set(0, 1.42, 0);
  gl.scale.setScalar(1.6);
  g.add(gl);
  return g;
}

function cliffChunk(side) {
  const g = new THREE.Group();
  const cols = [0xb88a62, 0xa77a55, 0xc79a6c];
  for (let i = 0; i < 3; i++) {
    part(new THREE.DodecahedronGeometry(rnd(1.6, 2.4), 0), toon(cols[i], { flatShading: true }), {
      parent: g, pos: [side * rnd(0, 1.2), rnd(-3.2, -1.2), rnd(-1.5, 1.5)], scale: [1, rnd(1.2, 1.8), 1], rot: [rnd(0, 3), rnd(0, 3), rnd(0, 3)], outline: 0.05,
    });
  }
  // 顶部草皮
  part(new THREE.CylinderGeometry(1.9, 1.6, 0.4, 7), toon(0x8fb956, { flatShading: true }), { parent: g, pos: [0, -0.15, 0], outline: 0.05 });
  return g;
}

export function cloudPuff(s = 1) {
  const g = new THREE.Group();
  const m = toon(0xffffff, { emissive: 0xfff2f5, emissiveIntensity: 0.25 });
  [[0, 0, 0, 1.4], [1.3, -0.2, 0.3, 1.0], [-1.2, -0.25, 0.1, 1.05], [0.4, 0.5, -0.4, 0.9], [-0.5, 0.4, 0.5, 0.8]].forEach(([x, y, z, r]) => {
    part(new THREE.SphereGeometry(r, 12, 10), m, { parent: g, pos: [x, y, z], outline: 0.04, outlineColor: 0xb8a6c8 });
  });
  g.scale.set(s, s * 0.7, s);
  return g;
}

/** 牌坊：每一波开始时从远方经过 */
function pailou() {
  const g = new THREE.Group();
  const red = 0xc8402f, roof = 0x2f6a8a, gold = 0xf2c14e;
  for (const x of [-7.6, 7.6]) {
    part(new THREE.CylinderGeometry(0.42, 0.48, 7, 10), red, { parent: g, pos: [x, 3.5, 0] });
    part(new THREE.BoxGeometry(1.3, 0.7, 1.3), 0xbcae9c, { parent: g, pos: [x, 0.35, 0] });
  }
  part(new THREE.BoxGeometry(16.6, 0.6, 0.7), red, { parent: g, pos: [0, 6.2, 0] });
  part(new THREE.BoxGeometry(15.6, 0.4, 0.6), red, { parent: g, pos: [0, 5.2, 0] });
  part(new THREE.BoxGeometry(18.5, 0.5, 2.2), roof, { parent: g, pos: [0, 6.9, 0] });
  part(new THREE.BoxGeometry(16, 0.5, 1.6), roof, { parent: g, pos: [0, 7.35, 0] });
  for (const x of [-9.2, 9.2]) {
    part(new THREE.ConeGeometry(0.35, 1.2, 6), roof, { parent: g, pos: [x, 7.4, 0], rot: [0, 0, -Math.sign(x) * 0.6] });
  }
  // 匾额
  const tex = canvasTex(256, 128, (c, w, h) => {
    c.fillStyle = '#2d3f6e'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#f2c14e'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
    c.fillStyle = '#f7d774';
    c.font = 'bold 76px "STKaiti","KaiTi","楷体",serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('蜀山', w / 2, h / 2 + 4);
  }, false);
  const plaque = part(new THREE.BoxGeometry(3.4, 1.7, 0.2), gold, { parent: g, pos: [0, 5.7, 0.2] });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.45), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  face.position.set(0, 5.7, 0.31);
  g.add(face);
  plaque.renderOrder = 0;
  return g;
}

export const THEMES = {
  road: { name: '蜀山山道', desc: '原版：云海上的石板山道' },
  clouds: { name: '云海仙峰', desc: '石峰拔出云海，御剑穿行' },
  valley: { name: '青峰峡谷', desc: '万丈峡谷，飞瀑长河' },
  dusk: { name: '落霞浮岛', desc: '夕照下的浮空仙岛' },
  // 九章大世界场景
  town: { name: '青溪古镇', desc: '烟雨江南、青瓦白墙、竹林溪水', story: true },
  ghost: { name: '幽冥鬼市', desc: '永夜灯笼、纸扎建筑、青色鬼火', story: true },
  forest: { name: '万妖迷林', desc: '荧光巨树、瘴气沼泽', story: true },
  desert: { name: '楼兰古遗迹', desc: '烈日黄沙、半埋神殿、风蚀巨像', story: true },
  ice: { name: '蓬莱冰原', desc: '极光冰川、冰封巨舰', story: true },
  deepsea: { name: '东海归墟', desc: '深海龙宫、发光珊瑚', story: true },
  lava: { name: '不周赤焰山', desc: '熔岩火海、黑曜石锁链', story: true },
  stars: { name: '碎星天宫', desc: '失重浮岛、星河倒挂', story: true },
  blood: { name: '九幽血海', desc: '血色苍穹、白骨魔殿、魔气漩涡', story: true },
};

export class World {
  constructor(scene, theme = 'road') {
    this.scene = scene;
    this.theme = THEMES[theme] ? theme : 'road';
    this.flying = this.theme !== 'road';
    // 世界内所有物体都挂在 root 上，换场景时整体移除
    this.root = new THREE.Group();
    scene.add(this.root);
    this.baseSpeed = this.flying ? 3.2 : 1.4;
    this.speed = this.baseSpeed;
    this.targetSpeed = this.baseSpeed;
    this.decos = [];
    this.floaters = [];
    this.scrollTex = []; // [{ tex, k }] 随推进滚动的贴图
    this.animators = []; // 每帧回调 (dt, t, d)
    this.pailous = [];
    if (this.flying) buildFlightTheme(this, this.theme);
    else this.buildRoad();
  }

  /** 御剑飞行场景下，战斗平面上的东西不随地面后移 */
  get playScroll() { return this.flying ? 0 : this.speed; }

  setPace(k) { this.targetSpeed = this.baseSpeed * k; }

  add(o) { this.root.add(o); return o; }

  dispose() {
    this.scene.remove(this.root);
    this.root.traverse((o) => {
      o.geometry?.dispose();
      if (o.material && !o.material.isShaderMaterial) o.material.dispose?.();
    });
  }

  buildRoad() {
    this.scene.background = new THREE.Color(0xf3dcc8);
    this.scene.fog = new THREE.Fog(0xf3dcc8, 38, 82);


    const hemi = new THREE.HemisphereLight(0xfff3e0, 0x9a7d6a, 1.4);
    this.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe6c4, 2.2);
    sun.position.set(-8, 14, 6);
    this.add(sun);

    // 山道
    this.roadTex = roadTexture();
    this.roadTex.repeat.set(1, 140 / ROAD_TILE);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 140), new THREE.MeshLambertMaterial({ map: this.roadTex }));
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.01, -40);
    this.add(road);

    this.grassTex = grassTexture();
    this.grassTex.repeat.set(26 / GRASS_TILE, 140 / GRASS_TILE);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(26, 140), new THREE.MeshLambertMaterial({ map: this.grassTex }));
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, 0, -40);
    this.add(grass);

    // 云海
    this.cloudTex = cloudSeaTexture();
    this.cloudTex.repeat.set(5, 6);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(160, 200), new THREE.MeshBasicMaterial({ map: this.cloudTex, fog: true }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -6, -50);
    this.add(sea);

    this.scrollTex.push({ tex: this.roadTex, k: 1 / ROAD_TILE }, { tex: this.grassTex, k: 1 / GRASS_TILE });
    this.animators.push((dt, t, d) => { this.cloudTex.offset.y += (d * 0.4 + 0.15 * dt) / 30; });
    this.populate();
  }

  addDeco(obj, z, list = this.decos) {
    obj.position.z = z;
    this.root.add(obj);
    list.push(obj);
  }

  populate() {
    // 按块生成并烘焙：每块只有 2 个 draw call
    for (let c = 0; c < NCHUNK; c++) {
      const grp = new THREE.Group();
      for (let z = -CHUNK / 2; z < CHUNK / 2; z += 2.6) {
        for (const sd of [-1, 1]) {
          const cl = cliffChunk(sd);
          cl.position.set(sd * rnd(13, 14), 0, z + rnd(-0.6, 0.6));
          cl.rotation.y = rnd(0, 6);
          grp.add(cl);
          if (Math.random() < 0.55) {
            const r = Math.random();
            let o;
            if (r < 0.45) o = pine(rnd(0.8, 1.15));
            else if (r < 0.7) o = peach(rnd(0.85, 1.1));
            else if (r < 0.88) o = rock(rnd(0.6, 1.2));
            else o = lantern();
            o.position.set(sd * rnd(7.0, 11.5), 0, z + rnd(-1, 1));
            o.rotation.y = rnd(0, 6);
            grp.add(o);
          }
        }
        if (Math.random() < 0.3) {
          const o = rock(rnd(0.25, 0.4), 0xa8927a);
          o.position.set((Math.random() < 0.5 ? -1 : 1) * rnd(5.4, 6.4), 0, z);
          grp.add(o);
        }
      }
      const baked = bake(grp, { flat: true });
      this.addDeco(baked, FRONT + c * CHUNK);
    }
    // 云海中的云团
    for (let i = 0; i < 16; i++) {
      const sd = i % 2 ? 1 : -1;
      const c = bake(cloudPuff(rnd(1.4, 2.6)), { outlineColor: 0xb8a6c8 });
      c.position.set(sd * rnd(17, 30), rnd(-5, -2.5), 0);
      c.userData.drift = rnd(0.2, 0.6);
      this.addDeco(c, FRONT + Math.random() * SPAN, this.floaters);
    }
    // 远处浮空仙山
    for (let i = 0; i < 6; i++) {
      const sd = i % 2 ? 1 : -1;
      const g = new THREE.Group();
      part(new THREE.ConeGeometry(3, 7, 6), toon(0xa58fb0, { flatShading: true }), { parent: g, pos: [0, -2, 0], rot: [Math.PI, 0, 0], outline: 0.06 });
      part(new THREE.CylinderGeometry(3.1, 3.1, 0.8, 6), toon(0x86b46a, { flatShading: true }), { parent: g, pos: [0, 1.7, 0], outline: 0.06 });
      const p = pine(1.1); p.position.set(0.8, 2, 0.4); g.add(p);
      const p2 = peach(0.9); p2.position.set(-1.2, 2, -0.6); g.add(p2);
      const isle = bake(g, { flat: true });
      isle.position.set(sd * rnd(24, 34), rnd(1, 5), 0);
      isle.userData.drift = 0.1;
      isle.userData.bobPhase = rnd(0, 6);
      this.addDeco(isle, FRONT + (i / 6) * SPAN, this.floaters);
    }
  }

  spawnPailou() {
    if (this.flying) return;
    const p = bake(pailou());
    // 牌坊靠近镜头时淡出，避免遮挡战场
    p.traverse((o) => {
      if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.depthWrite = true; }
    });
    p.position.z = -48;
    this.root.add(p);
    this.pailous.push(p);
  }

  update(dt, t) {
    this.speed += (this.targetSpeed - this.speed) * Math.min(1, dt * 1.5);
    const d = this.speed * dt;
    for (const s of this.scrollTex) s.tex.offset.y += d * s.k;
    for (const f of this.animators) f(dt, t, d);
    for (const o of this.decos) {
      o.position.z += d;
      if (o.position.z > BACK) o.position.z -= SPAN;
    }
    for (const o of this.floaters) {
      o.position.z += d * o.userData.drift + 0.3 * dt;
      if (o.userData.bobPhase !== undefined) o.position.y += Math.sin(t + o.userData.bobPhase) * 0.004;
      if (o.position.z > (o.userData.back ?? BACK)) o.position.z -= o.userData.span ?? SPAN;
    }
    for (let i = this.pailous.length - 1; i >= 0; i--) {
      const p = this.pailous[i];
      p.position.z += d;
      const fade = THREE.MathUtils.clamp(1 - (p.position.z + 12) / 8, 0, 1);
      p.traverse((o) => { if (o.material) o.material.opacity = fade; });
      p.visible = fade > 0.01;
      if (p.position.z > -4) {
        this.root.remove(p);
        p.traverse((o) => { if (o.material) o.material.dispose(); if (o.geometry) o.geometry.dispose(); });
        this.pailous.splice(i, 1);
      }
    }
  }
}
