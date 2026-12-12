// 御剑飞行场景：云海仙峰 / 青峰峡谷 / 落霞浮岛
import * as THREE from 'three';
import { toon, part, bake, radialTexture } from './toon.js';
import { canvasTex, rnd, pine, peach, cloudPuff, cloudSeaTexture, CHUNK, NCHUNK, SPAN, FRONT } from './world.js';

const PALETTES = {
  clouds: {
    sky: ['#8fc6ee', '#e6f1f6'], fog: 0xdfeaf2, fogNear: 46, fogFar: 125,
    hemi: [0xffffff, 0x8796aa, 1.5], sun: [0xfff0dc, 2.0],
    rock: [0x9aa3b8, 0x8790a8, 0xaeb5c6], grass: 0x86c06a,
  },
  valley: {
    sky: ['#9fd3e6', '#dcefe2'], fog: 0xd6ebe0, fogNear: 40, fogFar: 120,
    hemi: [0xf4fff0, 0x6a7a5a, 1.45], sun: [0xfff4d8, 2.1],
    rock: [0x7f906c, 0x6e7f60, 0x93a27e], grass: 0x6fb35a,
  },
  dusk: {
    sky: ['#7d63b8', '#ffb08a'], fog: 0xf2a890, fogNear: 44, fogFar: 122,
    hemi: [0xffe0d0, 0x6a4a6a, 1.35], sun: [0xffb070, 2.4],
    rock: [0x8e5a74, 0x76496a, 0xa86c78], grass: 0x9cc860,
  },
};

function skyTexture([top, bottom]) {
  return canvasTex(4, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, top);
    grd.addColorStop(1, bottom);
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  }, false);
}

// ---------------- 造型 ----------------
/** 石峰：多层错位的低多边形柱体，顶上草甸和松树。底部在 y=0 */
function peak(h, r, pal, o = {}) {
  const g = new THREE.Group();
  const tiers = 3 + Math.floor(Math.random() * 2);
  let y = 0, rr = r;
  for (let i = 0; i < tiers; i++) {
    const th = (h / tiers) * rnd(0.9, 1.15);
    const rTop = rr * rnd(0.74, 0.9);
    part(new THREE.CylinderGeometry(rTop, rr, th, 7, 1), toon(pal.rock[i % pal.rock.length]), {
      parent: g, pos: [rnd(-0.12, 0.12) * r, y + th / 2, rnd(-0.12, 0.12) * r], rot: [0, rnd(0, 6), 0], outline: 0.06,
    });
    // 岩壁上的横向岩脊
    if (Math.random() < 0.5) {
      part(new THREE.CylinderGeometry(rr * 1.04, rr * 1.06, 0.25, 7), toon(pal.rock[(i + 1) % pal.rock.length]), { parent: g, pos: [0, y + th * rnd(0.3, 0.7), 0], rot: [0, rnd(0, 6), 0], outline: 0.04 });
    }
    y += th * 0.96;
    rr = rTop;
  }
  part(new THREE.CylinderGeometry(rr * 1.15, rr * 0.95, 0.5, 7), toon(pal.grass), { parent: g, pos: [0, y + 0.12, 0], outline: 0.05 });
  const top = y + 0.37;
  if (o.pavilion) {
    const pv = pavilion(Math.min(1.1, rr * 0.55));
    pv.position.set(0, top, 0);
    g.add(pv);
  } else {
    const n = rr > 0.8 ? 1 + Math.floor(Math.random() * 3) : 1;
    for (let k = 0; k < n; k++) {
      const t = Math.random() < 0.75 ? pine(rnd(0.5, 0.9)) : peach(rnd(0.55, 0.8));
      t.position.set(rnd(-0.5, 0.5) * rr, top - 0.05, rnd(-0.5, 0.5) * rr);
      g.add(t);
    }
  }
  // 崖壁斜生的松
  if (Math.random() < 0.55) {
    const t = pine(rnd(0.45, 0.65));
    const a = rnd(0, Math.PI * 2);
    const yy = h * rnd(0.45, 0.8);
    t.position.set(Math.cos(a) * r * 0.75, yy, Math.sin(a) * r * 0.75);
    t.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
    g.add(t);
  }
  g.userData.top = top;
  return g;
}

function pavilion(s = 1) {
  const g = new THREE.Group();
  part(new THREE.CylinderGeometry(1.0, 1.1, 0.25, 8), 0xc9bba6, { parent: g, pos: [0, 0.12, 0] });
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    part(new THREE.CylinderGeometry(0.07, 0.08, 1.0, 6), 0xc8402f, { parent: g, pos: [Math.cos(a) * 0.65, 0.75, Math.sin(a) * 0.65] });
  }
  part(new THREE.ConeGeometry(1.35, 0.55, 4), 0x2f6a8a, { parent: g, pos: [0, 1.45, 0], rot: [0, Math.PI / 4, 0] });
  part(new THREE.ConeGeometry(0.8, 0.5, 4), 0x2f6a8a, { parent: g, pos: [0, 1.85, 0], rot: [0, Math.PI / 4, 0] });
  part(new THREE.SphereGeometry(0.1, 8, 6), 0xf2c14e, { parent: g, pos: [0, 2.15, 0] });
  g.scale.setScalar(s);
  return g;
}

/** 浮空岛：倒锥形岩体 + 草顶。草顶在 y=0 */
function island(r, pal) {
  const g = new THREE.Group();
  part(new THREE.ConeGeometry(r, r * 1.7, 7), toon(pal.rock[0]), { parent: g, pos: [0, -r * 0.85 - 0.1, 0], rot: [Math.PI, rnd(0, 6), 0], outline: 0.06 });
  part(new THREE.ConeGeometry(r * 0.6, r * 1.1, 6), toon(pal.rock[1]), { parent: g, pos: [r * 0.35, -r * 0.7, r * 0.2], rot: [Math.PI + 0.2, rnd(0, 6), 0.15], outline: 0.05 });
  part(new THREE.CylinderGeometry(r * 1.05, r * 0.98, 0.35, 8), toon(pal.grass), { parent: g, pos: [0, 0, 0], outline: 0.05 });
  if (Math.random() < 0.3 && r > 1.8) {
    const pv = pavilion(0.9);
    pv.position.set(rnd(-0.3, 0.3) * r, 0.17, rnd(-0.3, 0.3) * r);
    g.add(pv);
  }
  const n = 1 + Math.floor(Math.random() * 3);
  for (let k = 0; k < n; k++) {
    const t = Math.random() < 0.5 ? pine(rnd(0.5, 0.85)) : peach(rnd(0.6, 0.85));
    t.position.set(rnd(-0.6, 0.6) * r, 0.15, rnd(-0.6, 0.6) * r);
    g.add(t);
  }
  return g;
}

let waterTex = null;
function waterfallTexture() {
  if (waterTex) return waterTex;
  waterTex = canvasTex(64, 256, (g, w, h) => {
    g.fillStyle = 'rgba(200,235,255,0.55)';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(255,255,255,${rnd(0.4, 0.9)})`;
      g.fillRect(rnd(0, w), rnd(0, h), rnd(2, 6), rnd(20, 70));
    }
  });
  return waterTex;
}
let fadeMask = null;
function waterfallMaterial(fade) {
  const m = new THREE.MeshBasicMaterial({ map: waterfallTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true });
  if (fade) {
    if (!fadeMask) {
      fadeMask = canvasTex(4, 128, (g, w, h) => {
        const grd = g.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, '#fff');
        grd.addColorStop(1, '#000');
        g.fillStyle = grd;
        g.fillRect(0, 0, w, h);
      }, false);
    }
    m.alphaMap = fadeMask;
  }
  return m;
}
const waterMats = {};
/** 瀑布：从 (0,0,0) 向下垂落 h */
function waterfall(w, h, fade = false) {
  const key = fade ? 'f' : 'n';
  waterMats[key] ||= waterfallMaterial(fade);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, -h / 2, 0), waterMats[key]);
  m.renderOrder = 3;
  return m;
}

/** 仙鹤 */
function crane() {
  const g = new THREE.Group();
  const white = toon(0xffffff), black = toon(0x2a2a30);
  part(new THREE.SphereGeometry(0.3, 12, 10), white, { parent: g, scale: [1, 0.85, 1.9] });
  part(new THREE.CylinderGeometry(0.05, 0.07, 0.9, 6), white, { parent: g, pos: [0, 0.2, -0.85], rot: [-1.2, 0, 0], outline: 0.02 });
  part(new THREE.SphereGeometry(0.1, 10, 8), white, { parent: g, pos: [0, 0.38, -1.25], outline: 0.02 });
  part(new THREE.SphereGeometry(0.05, 8, 6), toon(0xe0302a), { parent: g, pos: [0, 0.47, -1.25], outline: false });
  part(new THREE.ConeGeometry(0.035, 0.35, 6), toon(0xd8b050), { parent: g, pos: [0, 0.36, -1.48], rot: [-Math.PI / 2, 0, 0], outline: false });
  part(new THREE.ConeGeometry(0.12, 0.4, 6), black, { parent: g, pos: [0, 0.05, 0.65], rot: [Math.PI / 2 + 0.2, 0, 0], outline: 0.02 });
  for (const sd of [-1, 1]) {
    part(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 4), toon(0x3a3a3a), { parent: g, pos: [sd * 0.08, -0.12, 0.85], rot: [Math.PI / 2 - 0.2, 0, 0], outline: false });
  }
  const wings = [];
  for (const sd of [-1, 1]) {
    const pv = new THREE.Group();
    pv.position.set(sd * 0.2, 0.08, -0.05);
    g.add(pv);
    part(new THREE.BoxGeometry(1.1, 0.04, 0.5), white, { parent: pv, pos: [sd * 0.55, 0, 0], outline: 0.02 });
    part(new THREE.BoxGeometry(0.5, 0.045, 0.42), black, { parent: pv, pos: [sd * 1.2, 0, 0.05], outline: 0.02 });
    wings.push(pv);
  }
  g.userData.wings = wings;
  return g;
}

function valleyTexture() {
  return canvasTex(512, 1024, (g, w, h) => {
    g.fillStyle = '#7fb35e';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(${rnd(60, 110)},${rnd(130, 170)},${rnd(50, 80)},0.5)`;
      g.beginPath(); g.arc(rnd(0, w), rnd(0, h), rnd(15, 45), 0, Math.PI * 2); g.fill();
    }
    // 蜿蜒河流（首尾相接便于循环）
    const path = (wd, col) => {
      g.strokeStyle = col; g.lineWidth = wd; g.lineCap = 'round';
      g.beginPath();
      for (let y = -20; y <= h + 20; y += 8) {
        const x = w / 2 + Math.sin((y / h) * Math.PI * 4) * 70 + Math.sin((y / h) * Math.PI * 2) * 30;
        if (y === -20) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    };
    path(110, '#d9c79a');
    path(80, '#4fa3d6');
    path(40, '#7cc6ea');
    for (let i = 0; i < 40; i++) {
      g.fillStyle = 'rgba(255,255,255,0.6)';
      const y = rnd(0, h);
      const x = w / 2 + Math.sin((y / h) * Math.PI * 4) * 70 + Math.sin((y / h) * Math.PI * 2) * 30;
      g.fillRect(x + rnd(-25, 25), y, rnd(6, 16), 2);
    }
  });
}

// ---------------- 场景构建 ----------------
export function buildFlightTheme(world, theme) {
  const pal = PALETTES[theme];
  const scene = world.scene;
  scene.background = skyTexture(pal.sky);
  scene.fog = new THREE.Fog(pal.fog, pal.fogNear, pal.fogFar);
  world.add(new THREE.HemisphereLight(...pal.hemi));
  const sun = new THREE.DirectionalLight(...pal.sun);
  sun.position.set(-8, 14, 6);
  world.add(sun);

  if (theme === 'clouds') buildClouds(world, pal);
  else if (theme === 'valley') buildValley(world, pal);
  else buildDusk(world, pal);

  addCranes(world, theme === 'dusk' ? 2 : 3);
  addWind(world);
  // 瀑布流动
  world.animators.push((dt) => { if (waterTex) waterTex.offset.y += dt * 1.6; });
}

function seaPlane(world, y, tint = 0xffffff, repeat = [6, 8]) {
  const tex = cloudSeaTexture();
  tex.repeat.set(...repeat);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(220, 260), new THREE.MeshBasicMaterial({ map: tex, color: tint }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, y, -70);
  world.add(sea);
  world.scrollTex.push({ tex, k: repeat[1] / 260 });
}

function chunks(world, fill) {
  for (let c = 0; c < NCHUNK; c++) {
    const grp = new THREE.Group();
    fill(grp);
    world.addDeco(bake(grp, { flat: true }), FRONT + c * CHUNK);
  }
}

function puffs(world, n, yr, xr, scale = [1.4, 2.6]) {
  for (let i = 0; i < n; i++) {
    const sd = i % 2 ? 1 : -1;
    const c = bake(cloudPuff(rnd(...scale)), { outlineColor: 0xb8a6c8 });
    c.position.set(sd * rnd(...xr), rnd(...yr), 0);
    c.userData.drift = rnd(0.9, 1.1);
    world.addDeco(c, FRONT + Math.random() * SPAN, world.floaters);
  }
}

function buildClouds(world, pal) {
  seaPlane(world, -7, 0xeef3ff);
  const BASE = -14;
  chunks(world, (grp) => {
    for (const sd of [-1, 1]) {
      // 贴着战场两侧、低于飞行高度的矮峰
      if (Math.random() < 0.75) {
        const h = rnd(9, 13.5);
        const p = peak(h, rnd(1.3, 2.0), pal);
        p.position.set(sd * rnd(7.6, 10), BASE, rnd(-5, 5));
        grp.add(p);
      }
      // 中景高峰
      for (let k = 0; k < 2; k++) {
        const p = peak(rnd(17, 25), rnd(1.8, 2.8), pal, { pavilion: Math.random() < 0.12 });
        p.position.set(sd * rnd(11.5, 17), BASE, rnd(-6, 6));
        grp.add(p);
      }
      // 远景
      if (Math.random() < 0.6) {
        const p = peak(rnd(20, 30), rnd(2.8, 4.2), pal);
        p.position.set(sd * rnd(19, 30), BASE, rnd(-6, 6));
        grp.add(p);
      }
    }
    // 脚下云海里冒头的石尖
    if (Math.random() < 0.45) {
      const p = peak(rnd(6.5, 8), rnd(1.0, 1.6), pal);
      p.position.set(rnd(-4.5, 4.5), BASE, rnd(-5, 5));
      grp.add(p);
    }
  });
  puffs(world, 14, [-6.5, -4], [3, 30]);
  puffs(world, 6, [2, 6], [11, 22], [1.2, 2]);
}

function buildValley(world, pal) {
  const FLOOR = -18;
  const tex = valleyTexture();
  tex.repeat.set(1, 3);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 260), new THREE.MeshLambertMaterial({ map: tex }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, FLOOR, -70);
  world.add(ground);
  world.scrollTex.push({ tex, k: 3 / 260 });

  chunks(world, (grp) => {
    for (const sd of [-1, 1]) {
      // 峡谷两侧的高耸山壁
      for (let k = 0; k < 2; k++) {
        const r = rnd(3.2, 4.8);
        const p = peak(rnd(24, 32), r, pal, { pavilion: Math.random() < 0.08 });
        const x = sd * rnd(12.5, 16);
        const z = rnd(-6, 6);
        p.position.set(x, FLOOR, z);
        grp.add(p);
        // 山壁内侧的瀑布
        if (Math.random() < 0.3) {
          const top = FLOOR + p.userData.top - rnd(1, 4);
          const wf = waterfall(rnd(0.8, 1.4), top - FLOOR);
          wf.position.set(x - sd * (r * 0.85), top, z);
          wf.rotation.y = sd * Math.PI / 2;
          grp.add(wf);
        }
      }
      // 低处山脊
      if (Math.random() < 0.7) {
        const p = peak(rnd(12, 16), rnd(1.6, 2.4), pal);
        p.position.set(sd * rnd(7.8, 10.5), FLOOR, rnd(-5, 5));
        grp.add(p);
      }
      if (Math.random() < 0.5) {
        const p = peak(rnd(30, 40), rnd(4, 6), pal);
        p.position.set(sd * rnd(22, 32), FLOOR, rnd(-6, 6));
        grp.add(p);
      }
    }
    // 河中礁石
    if (Math.random() < 0.4) {
      const p = peak(rnd(3, 5), rnd(0.8, 1.4), pal);
      p.position.set(rnd(-4, 4), FLOOR, rnd(-5, 5));
      grp.add(p);
    }
  });
  puffs(world, 10, [-11, -6], [2, 14], [1.6, 2.8]);
}

function buildDusk(world, pal) {
  seaPlane(world, -11, 0xf8a890, [5, 7]);
  // 落日
  const sunSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0xffb060, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sunSp.scale.setScalar(70);
  sunSp.position.set(-6, 2, -110);
  world.add(sunSp);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture('sun', [[0, 'rgba(255,250,220,1)'], [0.45, 'rgba(255,220,150,1)'], [0.5, 'rgba(255,200,120,0)'], [1, 'rgba(255,200,120,0)']]), transparent: true, depthWrite: false, fog: false }));
  core.scale.setScalar(16);
  core.position.set(-6, 2, -109);
  world.add(core);

  chunks(world, (grp) => {
    for (const sd of [-1, 1]) {
      const n = 2 + (Math.random() < 0.5 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const x = sd * (k === 0 ? rnd(7.5, 11) : rnd(11, 24));
        const near = Math.abs(x) < 11;
        const r = near ? rnd(1.5, 2.4) : rnd(2.2, 3.8);
        const isl = island(r, pal);
        const y = near ? rnd(-4.5, -1.2) : rnd(-3, 6);
        isl.position.set(x, y, rnd(-5, 5));
        isl.rotation.y = rnd(0, 6);
        grp.add(isl);
        // 岛边垂落、渐隐的瀑布
        if (Math.random() < 0.45) {
          const a = rnd(0, Math.PI * 2);
          const wf = waterfall(rnd(0.5, 0.9), rnd(6, 10), true);
          wf.position.set(x + Math.cos(a) * r * 0.95, y + 0.1, isl.position.z + Math.sin(a) * r * 0.95);
          wf.rotation.y = -a + Math.PI / 2;
          grp.add(wf);
        }
      }
    }
    // 脚下深处的小岛
    if (Math.random() < 0.6) {
      const isl = island(rnd(1.2, 2), pal);
      isl.position.set(rnd(-4, 4), rnd(-8, -6), rnd(-5, 5));
      grp.add(isl);
    }
  });
  puffs(world, 12, [-10, -7], [3, 30], [1.8, 3]);
  puffs(world, 6, [-3, 3], [13, 24], [1.2, 2]);
}

function addCranes(world, n) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const c = crane();
    c.scale.setScalar(1.3);
    c.position.set((i % 2 ? 1 : -1) * rnd(12, 22), rnd(6, 10), rnd(-70, -30));
    c.userData.vx = (Math.random() < 0.5 ? -1 : 1) * rnd(1.5, 2.5);
    c.userData.phase = rnd(0, 6);
    c.rotation.y = c.userData.vx > 0 ? -Math.PI / 2 + 0.3 : Math.PI / 2 - 0.3;
    world.add(c);
    list.push(c);
  }
  world.animators.push((dt, t, d) => {
    for (const c of list) {
      c.position.x += c.userData.vx * dt;
      c.position.z += d;
      c.position.y += Math.sin(t * 1.2 + c.userData.phase) * 0.004;
      const f = Math.sin(t * 5 + c.userData.phase) * 0.55;
      c.userData.wings[0].rotation.z = f;
      c.userData.wings[1].rotation.z = -f;
      // 仙鹤只在远处两侧飞过，避开战场
      if (c.position.z > -18 || Math.abs(c.position.x) > 30 || Math.abs(c.position.x) < 9) {
        const sd = Math.random() < 0.5 ? -1 : 1;
        c.userData.vx = sd * rnd(1.5, 2.5) * (Math.random() < 0.5 ? 1 : -1);
        c.position.set(sd * rnd(13, 24), rnd(6, 10), rnd(-75, -45));
        c.rotation.y = c.userData.vx > 0 ? -Math.PI / 2 + 0.3 : Math.PI / 2 - 0.3;
      }
    }
  });
}

/** 风线：营造高速御剑的速度感 */
function addWind(world) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
  const geo = new THREE.PlaneGeometry(0.06, 4).rotateX(-Math.PI / 2);
  const lines = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set((Math.random() < 0.5 ? -1 : 1) * rnd(3, 10), rnd(0.5, 6), rnd(-40, 20));
    m.userData.v = rnd(22, 34);
    world.add(m);
    lines.push(m);
  }
  world.animators.push((dt) => {
    const k = world.speed / world.baseSpeed;
    mat.opacity = 0.22 * Math.min(1, k);
    for (const m of lines) {
      m.position.z += m.userData.v * dt * k;
      if (m.position.z > 22) m.position.set((Math.random() < 0.5 ? -1 : 1) * rnd(3, 10), rnd(0.5, 6), rnd(-45, -30));
    }
  });
}
