// 御剑飞行场景：云海仙峰 / 青峰峡谷 / 落霞浮岛
import * as THREE from 'three';
import { toon, basic, part, bake, radialTexture } from './toon.js';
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

  if (EXTRA_SCENES[theme]) {
    EXTRA_SCENES[theme](world, pal);
    addWind(world);
    world.animators.push((dt) => { if (waterTex) waterTex.offset.y += dt * 1.6; });
    return;
  }
  if (theme === 'clouds') buildClouds(world, pal);
  else if (theme === 'valley') buildValley(world, pal);
  else buildDusk(world, pal);

  addCranes(world, theme === 'dusk' ? 2 : 3);
  addWind(world);
  // 瀑布流动
  world.animators.push((dt) => { if (waterTex) waterTex.offset.y += dt * 1.6; });
}

export { PALETTES };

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

// =====================================================================
//                       九章大世界场景
// =====================================================================
Object.assign(PALETTES, {
  town: { sky: ['#a8c8c0', '#e8efe6'], fog: 0xdfe8e0, fogNear: 34, fogFar: 110, hemi: [0xf4fff8, 0x6a7a6a, 1.5], sun: [0xfff6e0, 1.8], rock: [0x8a9a8a, 0x7a8a7a, 0x9aaa9a], grass: 0x7ab86a },
  ghost: { sky: ['#0a0a24', '#2a1a40'], fog: 0x1a1030, fogNear: 26, fogFar: 95, hemi: [0x8a8ad8, 0x2a1a3a, 1.3], sun: [0x9ad8ff, 1.0], rock: [0x3a3450, 0x2a2440, 0x4a4460], grass: 0x3a5a4a },
  forest: { sky: ['#0a2a2a', '#2a5a48'], fog: 0x1a3a30, fogNear: 26, fogFar: 92, hemi: [0xb0ffd8, 0x2a3a2a, 1.4], sun: [0xc0ffd0, 1.2], rock: [0x4a5a3a, 0x3a4a2a, 0x5a6a4a], grass: 0x3a8a4a },
  desert: { sky: ['#f0a850', '#ffe8b0'], fog: 0xf2d8a0, fogNear: 38, fogFar: 120, hemi: [0xfff0d0, 0xa87a48, 1.5], sun: [0xfff0c0, 2.6], rock: [0xd8b070, 0xc89a58, 0xe8c888], grass: 0xc8a060 },
  ice: { sky: ['#1a2a5a', '#9ad0f0'], fog: 0xc8e4f4, fogNear: 34, fogFar: 115, hemi: [0xe8f8ff, 0x6a8aaa, 1.6], sun: [0xe0f4ff, 1.8], rock: [0xcfe8f8, 0xa8d0f0, 0xe8f6ff], grass: 0xf0f8ff },
  deepsea: { sky: ['#02122a', '#0a4a6a'], fog: 0x0a3a5a, fogNear: 22, fogFar: 88, hemi: [0x9ae8ff, 0x0a2a3a, 1.5], sun: [0x8ad8ff, 1.2], rock: [0x3a6a7a, 0x2a5a6a, 0x4a7a8a], grass: 0x2a8a7a },
  lava: { sky: ['#1a0808', '#8a2a10'], fog: 0x4a1a10, fogNear: 28, fogFar: 98, hemi: [0xffb080, 0x2a0a0a, 1.3], sun: [0xff9a50, 2.0], rock: [0x2a2228, 0x1a161c, 0x3a3038], grass: 0x5a2a1a },
  stars: { sky: ['#05031a', '#3a1a5a'], fog: 0x2a1a4a, fogNear: 34, fogFar: 120, hemi: [0xd8d0ff, 0x2a1a4a, 1.4], sun: [0xf0e8ff, 1.6], rock: [0xe8e0d0, 0xd8cdb8, 0xc8bca8], grass: 0x8a7ab0 },
  blood: { sky: ['#1a0206', '#8a1020'], fog: 0x4a0a14, fogNear: 26, fogFar: 96, hemi: [0xffa0a0, 0x2a0408, 1.3], sun: [0xff6060, 1.8], rock: [0xe0d4c0, 0xc8b8a0, 0xb0a088], grass: 0x5a1a1a },
});

/** 漂浮的光点：雨、雪、萤火、气泡、余烬、星尘… */
function motes(world, { n = 80, color = 0xffffff, size = 0.35, vel = [0, -1, 0], area = { x: [-14, 14], y: [-2, 9], z: [-60, 15] }, additive = true, opacity = 0.85, sway = 0 }) {
  const pos = new Float32Array(n * 3);
  const rand = (r) => r[0] + Math.random() * (r[1] - r[0]);
  for (let i = 0; i < n; i++) pos.set([rand(area.x), rand(area.y), rand(area.z)], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: radialTexture(), color, size, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  world.add(pts);
  world.animators.push((dt, t, d) => {
    for (let i = 0; i < n; i++) {
      let x = pos[i * 3] + (vel[0] + (sway ? Math.sin(t * 1.3 + i) * sway : 0)) * dt;
      let y = pos[i * 3 + 1] + vel[1] * dt;
      let z = pos[i * 3 + 2] + vel[2] * dt + d;
      if (y < area.y[0]) y = area.y[1];
      if (y > area.y[1]) y = area.y[0];
      if (z > area.z[1]) z = area.z[0];
      if (x < area.x[0]) x = area.x[1];
      if (x > area.x[1]) x = area.x[0];
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    }
    geo.attributes.position.needsUpdate = true;
  });
}

/** 底面：可滚动的贴图平面 */
function floorPlane(world, y, tex, { w = 200, rep = [6, 8], color = 0xffffff, emissive = false } = {}) {
  tex.repeat.set(...rep);
  const mat = emissive ? new THREE.MeshBasicMaterial({ map: tex, color }) : new THREE.MeshLambertMaterial({ map: tex, color });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 260), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, y, -70);
  world.add(m);
  world.scrollTex.push({ tex, k: rep[1] / 260 });
  return m;
}

function noiseTex(base, blobs, { lines = null, size = 256 } = {}) {
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (const [col, n, r0, r1] of blobs) {
      for (let i = 0; i < n; i++) {
        const x = rnd(0, w), y = rnd(0, h), r = rnd(r0, r1);
        const grd = g.createRadialGradient(x, y, 0, x, y, r);
        grd.addColorStop(0, col); grd.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    if (lines) lines(g, w, h);
  });
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------------- 01 青溪古镇：烟雨江南 ----------------
function house(s = 1) {
  const g = new THREE.Group();
  const w = rnd(2.6, 3.6), h = rnd(2.2, 3.2), d = rnd(2.6, 3.4);
  part(box(w, h, d), 0xf4f2ea, { parent: g, pos: [0, h / 2, 0] });
  part(box(w + 0.1, 0.25, d + 0.1), 0x9a9a9a, { parent: g, pos: [0, 0.12, 0], outline: 0.03 });
  // 黛瓦屋顶（两坡）
  for (const sd of [-1, 1]) part(box(w + 0.8, 0.18, d * 0.62), 0x3a3c48, { parent: g, pos: [0, h + 0.55, sd * d * 0.26], rot: [sd * 0.62, 0, 0], outline: 0.03 });
  part(box(w + 1.0, 0.22, 0.25), 0x2a2c36, { parent: g, pos: [0, h + 0.95, 0], outline: 0.03 });
  for (const sd of [-1, 1]) part(new THREE.ConeGeometry(0.15, 0.6, 5), 0x2a2c36, { parent: g, pos: [sd * (w / 2 + 0.45), h + 1.05, 0], rot: [0, 0, -sd * 0.7] });
  part(box(0.7, 1.2, 0.05), 0x3a2a22, { parent: g, pos: [0, 0.6, d / 2 + 0.01], outline: false });
  for (const sd of [-1, 1]) part(box(0.6, 0.5, 0.05), 0x5a4a3a, { parent: g, pos: [sd * w * 0.3, h * 0.65, d / 2 + 0.01], outline: false });
  if (Math.random() < 0.4) part(new THREE.SphereGeometry(0.22, 10, 8), toon(0xe03a2a, { emissive: 0xff3020, emissiveIntensity: 0.6 }), { parent: g, pos: [w * 0.35, h * 0.75, d / 2 + 0.3], scale: [1, 1.3, 1], outline: 0.02 });
  g.scale.setScalar(s);
  return g;
}
function bamboo(s = 1) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const x = rnd(-0.6, 0.6), z = rnd(-0.6, 0.6), h = rnd(3, 5);
    part(new THREE.CylinderGeometry(0.07, 0.09, h, 6), 0x6ab04a, { parent: g, pos: [x, h / 2, z], rot: [rnd(-0.1, 0.1), 0, rnd(-0.1, 0.1)], outline: 0.02 });
    for (let k = 0; k < 3; k++) part(new THREE.ConeGeometry(0.18, 0.9, 4), 0x5ac04a, { parent: g, pos: [x + rnd(-0.3, 0.3), h * rnd(0.6, 1), z], rot: [rnd(-1, 1), rnd(0, 3), rnd(-1.4, 1.4)], scale: [1, 1, 0.3], outline: 0.02 });
  }
  g.scale.setScalar(s);
  return g;
}
function bridge() {
  const g = new THREE.Group();
  const geo = new THREE.TorusGeometry(3.4, 0.55, 6, 18, Math.PI);
  part(geo, 0xc8c4b8, { parent: g, pos: [0, -2.2, 0], scale: [1.6, 1, 1.4], outline: 0.04 });
  for (const sd of [-1, 1]) part(box(1.5, 1.2, 2.2), 0xb8b4a8, { parent: g, pos: [sd * 6, -1.8, 0], outline: 0.03 });
  return g;
}
function buildTown(world, pal) {
  const tex = noiseTex('#4a8a8a', [['rgba(150,210,200,0.5)', 40, 10, 40], ['rgba(30,70,80,0.5)', 30, 10, 30]], {
    lines: (g, w, h) => { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; for (let i = 0; i < 30; i++) { const x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(10, 30), y); g.stroke(); } },
  });
  floorPlane(world, -2.5, tex, { rep: [8, 10] });
  const bank = noiseTex('#8aa070', [['rgba(110,140,90,0.6)', 40, 10, 30]]);
  for (const sd of [-1, 1]) {
    bank.repeat.set(2, 10);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 260), new THREE.MeshLambertMaterial({ map: bank }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(sd * 28, -2.2, -70);
    world.add(m);
  }
  world.scrollTex.push({ tex: bank, k: 10 / 260 });
  chunks(world, (grp) => {
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const h = house(rnd(0.9, 1.15));
        h.position.set(sd * rnd(9.5, 13), -2.2, rnd(-6, 6));
        h.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2;
        grp.add(h);
      }
      if (Math.random() < 0.6) { const b = bamboo(rnd(0.9, 1.2)); b.position.set(sd * rnd(7.5, 9), -2.2, rnd(-6, 6)); grp.add(b); }
      if (Math.random() < 0.4) { const t = peach(rnd(0.9, 1.1)); t.position.set(sd * rnd(15, 18), -2.2, rnd(-6, 6)); grp.add(t); }
    }
    if (Math.random() < 0.3) { const b = bridge(); b.position.z = rnd(-5, 5); grp.add(b); }
  });
  motes(world, { n: 140, color: 0xdfeef0, size: 0.18, vel: [0, -9, 2], area: { x: [-16, 16], y: [-2, 12], z: [-60, 18] }, opacity: 0.55 }); // 烟雨
  puffs(world, 6, [3, 7], [12, 26], [1.4, 2.2]);
}

// ---------------- 03 幽冥鬼市：永夜灯笼 ----------------
function paperHouse() {
  const g = new THREE.Group();
  const h = rnd(3, 5);
  for (const sd of [-1, 1]) for (const z of [-1, 1]) part(new THREE.CylinderGeometry(0.12, 0.12, 4, 6), 0x2a1a1a, { parent: g, pos: [sd * 1.3, -2, z * 1.3] });
  part(box(3, h, 3), toon(0xf0e0c0, { emissive: 0xffa040, emissiveIntensity: 0.45 }), { parent: g, pos: [0, h / 2, 0] });
  for (let i = 1; i < 4; i++) part(box(3.05, 0.08, 3.05), 0x3a1a1a, { parent: g, pos: [0, (h / 4) * i, 0], outline: false });
  part(new THREE.ConeGeometry(2.6, 1.4, 4), 0x2a1a2a, { parent: g, pos: [0, h + 0.7, 0], rot: [0, Math.PI / 4, 0], outline: 0.04 });
  part(box(1.2, 0.6, 0.05), toon(0xc02a2a, { emissive: 0xff2020, emissiveIntensity: 0.4 }), { parent: g, pos: [0, h * 0.8, 1.53], outline: false });
  return g;
}
function lanternString(world, z0) {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const x = -12 + i * 4;
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), toon(0xe02a2a, { emissive: 0xff3010, emissiveIntensity: 0.9 }));
    l.scale.set(1, 1.3, 1);
    l.position.set(x, 7 - Math.cos(((i - 3) / 3) * 1.2) * 1.2, 0);
    g.add(l);
  }
  const lines = new THREE.Mesh(new THREE.BoxGeometry(28, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: 0x1a1010 }));
  lines.position.y = 7;
  g.add(lines);
  g.position.z = z0;
  return g;
}
function buildGhostMarket(world, pal) {
  const tex = noiseTex('#1a1a2a', [['rgba(80,60,120,0.4)', 30, 10, 40]], {
    lines: (g, w, h) => { g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 3; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let i = 0; i < 40; i++) { g.beginPath(); const x = rnd(0, w), y = Math.floor(rnd(0, 8)) * 32; g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } },
  });
  floorPlane(world, -4, tex, { rep: [10, 12] });
  chunks(world, (grp) => {
    for (const sd of [-1, 1]) {
      const h = paperHouse();
      h.position.set(sd * rnd(9, 12), -2, rnd(-5, 5));
      h.rotation.y = rnd(-0.3, 0.3);
      grp.add(h);
      if (Math.random() < 0.6) { const h2 = paperHouse(); h2.scale.setScalar(1.4); h2.position.set(sd * rnd(16, 22), -1, rnd(-5, 5)); grp.add(h2); }
    }
  });
  for (let i = 0; i < 5; i++) {
    const ls = lanternString(world, -100 + i * 26);
    world.addDeco(ls, ls.position.z, world.floaters);
    ls.userData.drift = 1;
  }
  motes(world, { n: 70, color: 0x60ffe0, size: 0.5, vel: [0, 0.6, 0.5], area: { x: [-14, 14], y: [-3, 8], z: [-60, 15] }, sway: 0.5 }); // 鬼火
  motes(world, { n: 40, color: 0xffe0a0, size: 0.25, vel: [0, -0.4, 0], area: { x: [-14, 14], y: [0, 9], z: [-60, 15] }, opacity: 0.5 });
}

// ---------------- 04 万妖迷林：荧光巨树 ----------------
function giantTree(s = 1) {
  const g = new THREE.Group();
  part(new THREE.CylinderGeometry(0.9, 1.4, 14, 8), 0x3a2a2a, { parent: g, pos: [0, 0, 0], outline: 0.05 });
  for (const a of [0.4, 2.1, 3.9, 5.2]) part(new THREE.CylinderGeometry(0.3, 0.6, 4, 6), 0x3a2a2a, { parent: g, pos: [Math.cos(a) * 1.4, -6, Math.sin(a) * 1.4], rot: [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6] });
  const cols = [0x40e0c0, 0x9a6aff, 0x60ff90];
  for (let i = 0; i < 3; i++) {
    const y = 4 + i * 2.4;
    part(new THREE.SphereGeometry(2.6 - i * 0.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(cols[i % 3], { emissive: cols[i % 3], emissiveIntensity: 0.5 }), { parent: g, pos: [rnd(-0.5, 0.5), y, rnd(-0.5, 0.5)], scale: [1, 0.45, 1], outline: 0.05 });
  }
  for (let i = 0; i < 4; i++) part(new THREE.CylinderGeometry(0.06, 0.06, rnd(3, 6), 4), 0x4a8a3a, { parent: g, pos: [rnd(-2, 2), 2, rnd(-2, 2)], outline: false });
  g.scale.setScalar(s);
  return g;
}
function mushroom(s = 1) {
  const g = new THREE.Group();
  part(new THREE.CylinderGeometry(0.2, 0.3, 1.4, 7), 0xe8e0c8, { parent: g, pos: [0, 0.7, 0] });
  part(new THREE.SphereGeometry(0.9, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(0xff60c0, { emissive: 0xff40a0, emissiveIntensity: 0.5 }), { parent: g, pos: [0, 1.3, 0], outline: 0.04 });
  g.scale.setScalar(s);
  return g;
}
function buildForest(world, pal) {
  const tex = noiseTex('#1a3a2a', [['rgba(60,140,80,0.6)', 40, 10, 40], ['rgba(140,255,120,0.35)', 25, 3, 10], ['rgba(10,20,20,0.6)', 20, 20, 50]]);
  floorPlane(world, -5, tex, { rep: [6, 8] });
  chunks(world, (grp) => {
    for (const sd of [-1, 1]) {
      const t = giantTree(rnd(0.8, 1.1));
      t.position.set(sd * rnd(10, 14), 0, rnd(-5, 5));
      grp.add(t);
      if (Math.random() < 0.5) { const t2 = giantTree(rnd(1.1, 1.5)); t2.position.set(sd * rnd(18, 26), -2, rnd(-5, 5)); grp.add(t2); }
      if (Math.random() < 0.6) { const m = mushroom(rnd(0.8, 1.4)); m.position.set(sd * rnd(6.5, 9), -5, rnd(-5, 5)); grp.add(m); }
    }
  });
  motes(world, { n: 90, color: 0xb0ff60, size: 0.35, vel: [0, 0.3, 0.3], area: { x: [-14, 14], y: [-4, 8], z: [-60, 15] }, sway: 0.8 }); // 萤火
  motes(world, { n: 40, color: 0x9a6aff, size: 0.6, vel: [0, 0.2, 0], area: { x: [-16, 16], y: [-5, 0], z: [-60, 15] }, opacity: 0.4 }); // 瘴气
}

// ---------------- 05 楼兰古遗迹：烈日黄沙 ----------------
function pillar(s = 1, broken = true) {
  const g = new THREE.Group();
  const h = broken ? rnd(3, 6) : 7;
  part(new THREE.CylinderGeometry(0.6, 0.7, h, 10), 0xe0c08a, { parent: g, pos: [0, h / 2, 0], outline: 0.04 });
  for (let i = 0; i < 3; i++) part(new THREE.TorusGeometry(0.66, 0.06, 4, 14), 0xc8a060, { parent: g, pos: [0, h * (0.25 + i * 0.25), 0], rot: [Math.PI / 2, 0, 0], outline: false });
  part(box(1.8, 0.5, 1.8), 0xd8b070, { parent: g, pos: [0, 0.25, 0] });
  if (!broken) part(box(1.8, 0.5, 1.8), 0xd8b070, { parent: g, pos: [0, h, 0] });
  g.scale.setScalar(s);
  return g;
}
function statueHead(s = 1) {
  const g = new THREE.Group();
  part(new THREE.SphereGeometry(2, 12, 10), 0xd8b880, { parent: g, pos: [0, 1.5, 0], scale: [1, 1.2, 1] });
  part(box(1.0, 1.8, 1.2), 0xc8a870, { parent: g, pos: [0, 1.5, 1.8], outline: 0.04 });
  for (const sd of [-1, 1]) part(box(0.7, 0.18, 0.2), 0x8a6a40, { parent: g, pos: [sd * 0.8, 2.3, 1.85], outline: false });
  part(new THREE.CylinderGeometry(2.2, 2.4, 0.8, 8), 0xf2c14e, { parent: g, pos: [0, 3.6, 0], outline: 0.04 });
  g.rotation.z = rnd(-0.25, 0.25);
  g.scale.setScalar(s);
  return g;
}
function buildDesert(world, pal) {
  const tex = noiseTex('#e0b870', [['rgba(255,230,170,0.5)', 30, 20, 60], ['rgba(180,130,70,0.4)', 30, 15, 50]], {
    lines: (g, w, h) => { g.strokeStyle = 'rgba(170,120,60,0.35)'; g.lineWidth = 3; for (let i = 0; i < 14; i++) { const y = rnd(0, h); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y - 20, w * 0.6, y + 20, w, y); g.stroke(); } },
  });
  floorPlane(world, -5, tex, { rep: [5, 6] });
  chunks(world, (grp) => {
    for (const sd of [-1, 1]) {
      if (Math.random() < 0.7) { const p = pillar(rnd(0.9, 1.2)); p.position.set(sd * rnd(8, 11), -5, rnd(-5, 5)); p.rotation.z = rnd(-0.2, 0.2); grp.add(p); }
      if (Math.random() < 0.35) { const h = statueHead(rnd(1, 1.4)); h.position.set(sd * rnd(15, 20), -5, rnd(-4, 4)); h.rotation.y = -sd * 0.8; grp.add(h); }
      if (Math.random() < 0.5) { const r = peak(rnd(4, 7), rnd(2, 3), pal); r.position.set(sd * rnd(20, 30), -6, rnd(-5, 5)); grp.add(r); }
    }
  });
  motes(world, { n: 160, color: 0xffe0a0, size: 0.22, vel: [-6, 0.2, 3], area: { x: [-16, 16], y: [-4, 8], z: [-60, 15] }, opacity: 0.6, additive: false }); // 风沙
}

// ---------------- 06 蓬莱冰原：极光冰川 ----------------
function iceSpire(s = 1) {
  const g = new THREE.Group();
  const m = toon(0xcfeeff, { emissive: 0x6ab8ff, emissiveIntensity: 0.25 });
  for (let i = 0; i < 4; i++) part(new THREE.ConeGeometry(rnd(0.6, 1.2), rnd(3, 7), 5), m, { parent: g, pos: [rnd(-1, 1), 1.5, rnd(-1, 1)], rot: [rnd(-0.3, 0.3), rnd(0, 3), rnd(-0.3, 0.3)], outline: 0.04, outlineColor: 0x3a6a9a });
  g.scale.setScalar(s);
  return g;
}
function frozenShip() {
  const g = new THREE.Group();
  part(box(3, 2, 12), 0x6a5a4a, { parent: g, pos: [0, 0, 0], outline: 0.05 });
  part(new THREE.ConeGeometry(1.6, 4, 4), 0x6a5a4a, { parent: g, pos: [0, 0, 7.5], rot: [Math.PI / 2, Math.PI / 4, 0] });
  part(new THREE.CylinderGeometry(0.15, 0.2, 9, 6), 0x5a4a3a, { parent: g, pos: [0, 5, 1] });
  part(box(5, 4, 0.1), toon(0xe8f0f0, { transparent: true, opacity: 0.8 }), { parent: g, pos: [0, 6, 1], outline: 0.02 });
  part(box(3.6, 1.2, 13), toon(0xcfeeff, { transparent: true, opacity: 0.7, emissive: 0x6ab8ff, emissiveIntensity: 0.3 }), { parent: g, pos: [0, -0.5, 0], outline: false });
  g.rotation.z = 0.25;
  return g;
}
function aurora(world) {
  const tex = canvasTex(256, 64, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, 'rgba(120,255,200,0)'); grd.addColorStop(0.5, 'rgba(120,255,200,0.9)'); grd.addColorStop(1, 'rgba(180,120,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.PlaneGeometry(140, 14, 40, 1);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    m.position.set(0, 18 + i * 4, -80 - i * 10);
    m.rotation.x = -0.3;
    world.add(m);
    const p = geo.attributes.position;
    const base = Float32Array.from(p.array);
    world.animators.push((dt, t) => {
      for (let k = 0; k < p.count; k++) p.setZ(k, base[k * 3 + 2] + Math.sin(base[k * 3] * 0.06 + t * 0.6 + i) * 4);
      p.needsUpdate = true;
    });
  }
}
function buildIce(world, pal) {
  const tex = noiseTex('#dcefff', [['rgba(255,255,255,0.7)', 40, 10, 50], ['rgba(150,200,240,0.5)', 30, 10, 40]], {
    lines: (g, w, h) => { g.strokeStyle = 'rgba(90,150,210,0.5)'; g.lineWidth = 2; for (let i = 0; i < 20; i++) { let x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rnd(-30, 30); y += rnd(-30, 30); g.lineTo(x, y); } g.stroke(); } },
  });
  floorPlane(world, -5, tex, { rep: [6, 8] });
  chunks(world, (grp) => {
    for (const sd of [-1, 1]) {
      const sp = iceSpire(rnd(0.9, 1.3)); sp.position.set(sd * rnd(9, 13), -5, rnd(-5, 5)); grp.add(sp);
      if (Math.random() < 0.5) { const p = peak(rnd(10, 18), rnd(2.5, 4), pal); p.position.set(sd * rnd(18, 28), -8, rnd(-5, 5)); grp.add(p); }
    }
    if (Math.random() < 0.15) { const s = frozenShip(); s.position.set((Math.random() < 0.5 ? -1 : 1) * 16, -4, 0); s.rotation.y = rnd(-0.4, 0.4); grp.add(s); }
  });
  aurora(world);
  motes(world, { n: 150, color: 0xffffff, size: 0.25, vel: [-0.5, -2, 1], area: { x: [-16, 16], y: [-4, 12], z: [-60, 18] }, sway: 0.6, opacity: 0.8 }); // 雪
}

// ---------------- 07 东海归墟：深海龙宫 ----------------
function coral(s = 1) {
  const g = new THREE.Group();
  const cols = [0xff7aa0, 0x40e0d0, 0xffa040, 0xb070ff];
  const c = cols[Math.floor(Math.random() * cols.length)];
  const m = toon(c, { emissive: c, emissiveIntensity: 0.55 });
  for (let i = 0; i < 6; i++) part(new THREE.CylinderGeometry(0.08, 0.18, rnd(1.5, 3), 6), m, { parent: g, pos: [rnd(-0.8, 0.8), 1, rnd(-0.8, 0.8)], rot: [rnd(-0.6, 0.6), 0, rnd(-0.6, 0.6)], outline: 0.02 });
  part(new THREE.SphereGeometry(0.7, 10, 8), m, { parent: g, pos: [0, 0.3, 0], scale: [1.4, 0.6, 1.4], outline: 0.03 });
  g.scale.setScalar(s);
  return g;
}
function kelp(h = 8) {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) part(new THREE.BoxGeometry(0.35, h / 6, 0.06), 0x2a8a4a, { parent: g, pos: [Math.sin(i * 0.8) * 0.3, (i + 0.5) * (h / 6), 0], rot: [0, 0, Math.sin(i) * 0.3], outline: 0.02 });
  return g;
}
function palaceGate() {
  const g = new THREE.Group();
  for (const sd of [-1, 1]) part(new THREE.CylinderGeometry(0.6, 0.7, 9, 10), toon(0x3a8ab0, { emissive: 0x2060a0, emissiveIntensity: 0.3 }), { parent: g, pos: [sd * 5, 0, 0], outline: 0.05 });
  part(box(13, 1, 1.6), 0x2a6a8a, { parent: g, pos: [0, 4.8, 0] });
  part(box(14.5, 0.6, 2.6), toon(0xe8c050, { emissive: 0x8a6010, emissiveIntensity: 0.4 }), { parent: g, pos: [0, 5.6, 0] });
  for (const sd of [-1, 1]) part(new THREE.ConeGeometry(0.5, 1.8, 6), 0xe8c050, { parent: g, pos: [sd * 7.2, 6.2, 0], rot: [0, 0, -sd * 0.6] });
  return g;
}
function buildDeepSea(world, pal) {
  const tex = noiseTex('#1a4a5a', [['rgba(80,160,160,0.5)', 40, 10, 50], ['rgba(10,30,40,0.6)', 30, 10, 40]]);
  floorPlane(world, -8, tex, { rep: [6, 8] });
  chunks(world, (grp) => {
    for (const sd of [-1, 1]) {
      const c = coral(rnd(1, 1.6)); c.position.set(sd * rnd(7, 11), -8, rnd(-5, 5)); grp.add(c);
      if (Math.random() < 0.7) { const k = kelp(rnd(7, 12)); k.position.set(sd * rnd(9, 16), -8, rnd(-5, 5)); grp.add(k); }
      if (Math.random() < 0.4) { const p = peak(rnd(8, 14), rnd(2, 3.5), pal); p.position.set(sd * rnd(16, 26), -10, rnd(-5, 5)); grp.add(p); }
    }
    if (Math.random() < 0.12) { const gt = palaceGate(); gt.position.set(0, -6, 0); grp.add(gt); }
  });
  // 光柱
  const rayMat = new THREE.MeshBasicMaterial({ map: radialTexture(), color: 0x9ae8ff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 8; i++) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(3, 30), rayMat);
    r.position.set(rnd(-20, 20), 6, rnd(-80, -10));
    r.rotation.set(0, rnd(0, 3), 0.3);
    world.add(r);
  }
  motes(world, { n: 120, color: 0xcff4ff, size: 0.3, vel: [0, 2, 0.5], area: { x: [-16, 16], y: [-8, 10], z: [-60, 15] }, sway: 0.4, opacity: 0.6 }); // 气泡
}

// ---------------- 08 不周赤焰山：熔岩火海 ----------------
function obsidianPillar(s = 1) {
  const g = new THREE.Group();
  const h = rnd(10, 18);
  part(new THREE.CylinderGeometry(rnd(0.8, 1.4), rnd(1.6, 2.4), h, 6), 0x1e1a22, { parent: g, pos: [0, h / 2 - 6, 0], outline: 0.05 });
  for (let i = 0; i < 3; i++) part(new THREE.BoxGeometry(0.15, rnd(1, 3), 0.15), basic(0xff6a20), { parent: g, pos: [rnd(-0.8, 0.8), rnd(-3, h - 7), 1.3], rot: [0, 0, rnd(-0.5, 0.5)], outline: false });
  g.scale.setScalar(s);
  return g;
}
function chainSpan(x0, x1, y, z) {
  const g = new THREE.Group();
  const n = 18;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const lk = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.08, 4, 8), toon(0x3a3440));
    lk.position.set(x0 + (x1 - x0) * k, y - Math.sin(k * Math.PI) * 2.5, z);
    lk.rotation.set(0, i % 2 ? Math.PI / 2 : 0, 0);
    g.add(lk);
  }
  return g;
}
function buildLava(world, pal) {
  const tex = noiseTex('#c83a10', [['rgba(255,220,80,0.8)', 40, 5, 25], ['rgba(40,10,10,0.8)', 45, 15, 45]]);
  floorPlane(world, -5, tex, { rep: [6, 8], emissive: true });
  chunks(world, (grp) => {
    for (const sd of [-1, 1]) {
      const p = obsidianPillar(rnd(0.9, 1.3)); p.position.set(sd * rnd(9, 13), 0, rnd(-5, 5)); grp.add(p);
      if (Math.random() < 0.5) { const q = obsidianPillar(rnd(1.4, 2)); q.position.set(sd * rnd(18, 26), -2, rnd(-5, 5)); grp.add(q); }
    }
    if (Math.random() < 0.3) grp.add(chainSpan(-12, 12, 9, rnd(-5, 5)));
  });
  motes(world, { n: 120, color: 0xff8a30, size: 0.3, vel: [0, 2.5, 0.5], area: { x: [-16, 16], y: [-5, 10], z: [-60, 15] }, sway: 0.6 }); // 余烬
  motes(world, { n: 60, color: 0x4a4048, size: 0.3, vel: [0.3, -1, 0.5], area: { x: [-16, 16], y: [-4, 12], z: [-60, 15] }, additive: false, opacity: 0.6 }); // 火山灰
}

// ---------------- 09 碎星天宫：失重浮岛 ----------------
function ruinIsland(r, pal) {
  const g = island(r, pal);
  const n = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const h = rnd(2, 5);
    part(new THREE.CylinderGeometry(0.35, 0.4, h, 8), 0xf0e8d8, { parent: g, pos: [rnd(-0.6, 0.6) * r, h / 2, rnd(-0.6, 0.6) * r], rot: [rnd(-0.2, 0.2), 0, rnd(-0.2, 0.2)], outline: 0.04 });
  }
  if (Math.random() < 0.4) part(new THREE.TorusGeometry(1.6, 0.3, 6, 14, Math.PI), 0xe8dcc8, { parent: g, pos: [0, 3, 0], outline: 0.04 });
  return g;
}
function starSky(world) {
  const n = 600;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos.set([rnd(-120, 120), rnd(5, 70), rnd(-140, -40)], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  world.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.6, map: radialTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
  // 倒挂星河
  const neb = new THREE.Mesh(new THREE.PlaneGeometry(260, 60), new THREE.MeshBasicMaterial({ map: radialTexture(), color: 0x8a5aff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  neb.position.set(0, 30, -120);
  neb.rotation.z = 0.3;
  world.add(neb);
}
function buildStars(world, pal) {
  seaPlane(world, -14, 0x6a4ab0, [5, 7]);
  starSky(world);
  chunks(world, (grp) => {
    for (const sd of [-1, 1]) {
      const n = 1 + (Math.random() < 0.6 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const x = sd * (k === 0 ? rnd(8, 11) : rnd(12, 24));
        const isl = ruinIsland(x * sd < 11 ? rnd(1.4, 2.2) : rnd(2.2, 3.5), pal);
        isl.position.set(x, x * sd < 11 ? rnd(-5, -1.5) : rnd(-3, 7), rnd(-5, 5));
        isl.rotation.set(rnd(-0.2, 0.2), rnd(0, 6), rnd(-0.2, 0.2));
        grp.add(isl);
      }
    }
  });
  motes(world, { n: 100, color: 0xd8c8ff, size: 0.35, vel: [0, 0.4, 0.3], area: { x: [-16, 16], y: [-8, 10], z: [-60, 15] }, sway: 0.3 });
}

// ---------------- 10 九幽血海：白骨魔殿 ----------------
function boneSpike(s = 1) {
  const g = new THREE.Group();
  const h = rnd(5, 10);
  part(new THREE.ConeGeometry(0.6, h, 6), 0xe8dcc8, { parent: g, pos: [0, h / 2, 0], rot: [0, 0, rnd(-0.3, 0.3)], outline: 0.04 });
  for (let i = 0; i < 3; i++) part(new THREE.TorusGeometry(1.4 - i * 0.3, 0.18, 5, 12, Math.PI), 0xd8ccb8, { parent: g, pos: [0, 1 + i * 1.2, 0], rot: [0, rnd(0, 3), 0], outline: 0.03 });
  g.scale.setScalar(s);
  return g;
}
function skullRock(s = 1) {
  const g = new THREE.Group();
  part(new THREE.SphereGeometry(1.5, 12, 10), 0xe0d4c0, { parent: g, pos: [0, 1.2, 0], scale: [1, 0.9, 1] });
  for (const sd of [-1, 1]) part(new THREE.SphereGeometry(0.38, 8, 6), basic(0x2a0408), { parent: g, pos: [sd * 0.55, 1.3, 1.25], outline: false });
  part(box(1.2, 0.6, 1.2), 0xd0c4b0, { parent: g, pos: [0, 0.2, 0.6] });
  g.scale.setScalar(s);
  return g;
}
function buildBlood(world, pal) {
  const tex = noiseTex('#5a0a14', [['rgba(200,30,50,0.6)', 40, 10, 50], ['rgba(20,0,5,0.7)', 30, 15, 50]]);
  floorPlane(world, -4, tex, { rep: [6, 8], emissive: true, color: 0xb04050 });
  chunks(world, (grp) => {
    for (const sd of [-1, 1]) {
      const b = boneSpike(rnd(0.9, 1.4)); b.position.set(sd * rnd(9, 13), -4, rnd(-5, 5)); grp.add(b);
      if (Math.random() < 0.4) { const k = skullRock(rnd(1, 1.6)); k.position.set(sd * rnd(15, 22), -4, rnd(-5, 5)); k.rotation.y = -sd * 0.8; grp.add(k); }
    }
  });
  // 魔气漩涡
  const vtex = canvasTex(256, 256, (g, w, h) => {
    for (let i = 0; i < 6; i++) {
      g.strokeStyle = `rgba(${180 + i * 10},20,${60 + i * 20},0.7)`; g.lineWidth = 10;
      g.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.1) { const r = 10 + a * 9; g.lineTo(128 + Math.cos(a + i) * r, 128 + Math.sin(a + i) * r); }
      g.stroke();
    }
  }, false);
  const vortex = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ map: vtex, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  vortex.position.set(0, 26, -120);
  world.add(vortex);
  world.animators.push((dt) => { vortex.rotation.z += dt * 0.25; });
  motes(world, { n: 110, color: 0xff3040, size: 0.3, vel: [0, 1.2, 0.5], area: { x: [-16, 16], y: [-4, 10], z: [-60, 15] }, sway: 0.5 });
}

const EXTRA_SCENES = {
  town: buildTown, ghost: buildGhostMarket, forest: buildForest, desert: buildDesert,
  ice: buildIce, deepsea: buildDeepSea, lava: buildLava, stars: buildStars, blood: buildBlood,
};
