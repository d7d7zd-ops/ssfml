// 生物生成器：身形 + 配件 + 配色，拼出各章小怪与首领。全部朝 +z（面向剑客）
import * as THREE from 'three';
import { toon, basic, part, radialTexture } from './toon.js';

const S = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);

export function eyes(g, { y, z, x = 0.18, r = 0.13, pupil = 0x221a2a, white = 0xffffff, brow = true, angry = 0.35, one = false, glow = false }) {
  const xs = one ? [0] : [-1, 1];
  for (const sd of xs) {
    const rr = one ? r * 1.8 : r;
    part(S(rr, 12, 10), basic(white), { parent: g, pos: [sd * x, y, z], scale: [1, 1.15, 0.6], outline: 0.02 });
    part(S(rr * 0.5, 10, 8), basic(glow ? 0xff3030 : pupil), { parent: g, pos: [sd * x * 0.9, y - rr * 0.1, z + rr * 0.45], outline: false });
    if (brow && !one) part(new THREE.BoxGeometry(rr * 1.9, rr * 0.35, 0.06), basic(0x2a1a22), { parent: g, pos: [sd * x, y + rr * 1.25, z + 0.02], rot: [0, 0, sd * angry], outline: false });
  }
}

const shade = (c, k) => new THREE.Color(c).lerp(new THREE.Color(k > 0 ? 0xffffff : 0x000000), Math.abs(k)).getHex();

// ---------------- 身形 ----------------
const BODIES = {
  blob(g, o) {
    part(S(0.55, 18, 14), o.c, { parent: g, pos: [0, 0.6, 0], scale: [1, 0.92, 1] });
    part(S(0.36), o.c2 ?? shade(o.c, 0.5), { parent: g, pos: [0, 0.48, 0.3], scale: [1, 0.9, 0.5], outline: false });
    for (const sd of [-1, 1]) {
      part(S(0.13, 10, 8), o.c, { parent: g, pos: [sd * 0.25, 0.1, 0.05], scale: [1, 0.6, 1.3] });
      part(S(0.11, 10, 8), o.c, { parent: g, pos: [sd * 0.55, 0.55, 0.1] });
    }
    eyes(g, { y: 0.72, z: 0.44, x: 0.18, r: 0.13, ...o.eyes });
    return { h: 1.2, r: 0.6, head: [0, 1.05, 0], hand: [0.6, 0.55, 0.15] };
  },
  beast(g, o) {
    part(S(0.6, 16, 12), o.c, { parent: g, pos: [0, 0.75, -0.1], scale: [1, 0.8, 1.3] });
    part(S(0.42), o.c2 ?? shade(o.c, 0.4), { parent: g, pos: [0, 0.6, 0.15], scale: [0.9, 0.7, 1.1], outline: false });
    part(S(0.42, 14, 12), o.c, { parent: g, pos: [0, 1.05, 0.65] });
    part(S(0.22, 10, 8), o.c2 ?? shade(o.c, 0.4), { parent: g, pos: [0, 0.92, 0.98], scale: [1, 0.75, 1] });
    part(S(0.07, 8, 6), basic(0x2a1a1a), { parent: g, pos: [0, 0.98, 1.17], outline: false });
    for (const [x, z] of [[-0.35, 0.4], [0.35, 0.4], [-0.35, -0.55], [0.35, -0.55]]) {
      part(new THREE.CylinderGeometry(0.11, 0.09, 0.5, 8), o.c, { parent: g, pos: [x, 0.25, z] });
    }
    eyes(g, { y: 1.15, z: 0.98, x: 0.17, r: 0.1, ...o.eyes });
    return { h: 1.5, r: 0.8, head: [0, 1.4, 0.65], hand: [0.4, 0.7, 0.9] };
  },
  humanoid(g, o) {
    const robe = o.robe;
    if (robe) {
      part(new THREE.CylinderGeometry(0.3, 0.55, 1.0, 14), robe, { parent: g, pos: [0, 0.55, 0] });
    } else {
      for (const sd of [-1, 1]) part(new THREE.CapsuleGeometry(0.12, 0.35, 4, 8), o.c2 ?? shade(o.c, -0.2), { parent: g, pos: [sd * 0.17, 0.3, 0] });
    }
    part(new THREE.CapsuleGeometry(0.32, 0.45, 4, 12), robe ?? o.c, { parent: g, pos: [0, 1.0, 0], scale: [1.1, 1, 0.85] });
    part(S(0.38, 16, 12), o.skin ?? o.c, { parent: g, pos: [0, 1.72, 0.02] });
    const arms = o.arms || 2;
    for (let i = 0; i < arms; i++) {
      const sd = i % 2 ? 1 : -1;
      const tier = Math.floor(i / 2);
      part(new THREE.CapsuleGeometry(0.1, 0.4, 4, 8), robe ?? o.c, { parent: g, pos: [sd * (0.42 + tier * 0.05), 1.05 + tier * 0.22, 0.05 + tier * 0.05], rot: [0.3, 0, sd * (0.5 + tier * 0.35)] });
      part(S(0.11, 8, 6), o.skin ?? o.c, { parent: g, pos: [sd * (0.6 + tier * 0.15), 0.82 + tier * 0.3, 0.2] });
    }
    if (!o.mask && !o.faceless) eyes(g, { y: 1.75, z: 0.34, x: 0.14, r: 0.09, ...o.eyes });
    return { h: 2.15, r: 0.6, head: [0, 2.1, 0], hand: [0.62, 0.85, 0.25] };
  },
  ghost(g, o) {
    part(S(0.55, 18, 14), toon(o.c, { emissive: shade(o.c, -0.5), emissiveIntensity: 0.4 }), { parent: g, pos: [0, 0.55, 0] });
    part(new THREE.ConeGeometry(0.45, 1.0, 12), toon(o.c, { emissive: shade(o.c, -0.5), emissiveIntensity: 0.4 }), { parent: g, pos: [0, -0.15, -0.15], rot: [Math.PI + 0.5, 0, 0] });
    for (const sd of [-1, 1]) part(S(0.15, 10, 8), o.c, { parent: g, pos: [sd * 0.55, 0.35, 0.15], scale: [0.6, 1, 0.6] });
    if (!o.oneEye) {
      for (const sd of [-1, 1]) part(S(0.11, 10, 8), basic(o.eyes?.white === undefined ? 0x1a2a3a : 0x1a2a3a), { parent: g, pos: [sd * 0.18, 0.62, 0.48], scale: [1, 1.5, 0.5], outline: false });
      part(new THREE.TorusGeometry(0.08, 0.025, 6, 12), basic(0x1a2a3a), { parent: g, pos: [0, 0.38, 0.52], outline: false });
    } else eyes(g, { y: 0.6, z: 0.42, r: 0.16, one: true, glow: true, brow: false });
    return { h: 1.6, r: 0.6, head: [0, 1.1, 0], hand: [0.55, 0.35, 0.2], floats: true };
  },
  tree(g, o) {
    part(new THREE.CylinderGeometry(0.35, 0.5, 1.4, 9), o.c2 ?? 0x6a4a2a, { parent: g, pos: [0, 0.7, 0] });
    for (const [x, y, z, r] of [[0, 1.8, 0, 0.75], [0.5, 1.5, 0.1, 0.5], [-0.5, 1.55, -0.1, 0.55], [0.1, 2.25, -0.1, 0.5]]) {
      part(new THREE.IcosahedronGeometry(r, 1), o.c, { parent: g, pos: [x, y, z], outline: 0.04 });
    }
    for (const a of [0.6, 2.2, 4.0]) part(new THREE.ConeGeometry(0.12, 0.6, 6), o.c2 ?? 0x6a4a2a, { parent: g, pos: [Math.cos(a) * 0.45, 0.1, Math.sin(a) * 0.45], rot: [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2] });
    eyes(g, { y: 1.0, z: 0.42, x: 0.16, r: 0.11, ...o.eyes });
    part(new THREE.BoxGeometry(0.3, 0.06, 0.05), basic(0x2a1a0a), { parent: g, pos: [0, 0.75, 0.46], outline: false });
    return { h: 2.6, r: 0.75, head: [0, 2.5, 0], hand: [0.55, 1.2, 0.3] };
  },
  spider(g, o) {
    part(S(0.6, 16, 12), o.c, { parent: g, pos: [0, 0.75, -0.45], scale: [1, 0.85, 1.1] });
    part(S(0.38, 14, 10), o.c2 ?? shade(o.c, 0.2), { parent: g, pos: [0, 0.7, 0.3] });
    part(S(0.18, 10, 8), o.c3 ?? 0xff4060, { parent: g, pos: [0, 1.15, -0.5], scale: [1, 0.5, 1.3], outline: false });
    for (let i = 0; i < 4; i++) {
      for (const sd of [-1, 1]) {
        const z = 0.45 - i * 0.28;
        part(new THREE.CylinderGeometry(0.05, 0.04, 0.8, 6), o.c2 ?? shade(o.c, -0.3), { parent: g, pos: [sd * 0.55, 0.65, z], rot: [0, 0, sd * 1.0] });
        part(new THREE.CylinderGeometry(0.04, 0.03, 0.7, 6), o.c2 ?? shade(o.c, -0.3), { parent: g, pos: [sd * 0.95, 0.35, z], rot: [0, 0, -sd * 0.35] });
      }
    }
    for (const x of [-0.12, 0.12, -0.22, 0.22]) part(S(0.06, 8, 6), basic(0xff3030), { parent: g, pos: [x, 0.82 + Math.abs(x) * 0.3, 0.63], outline: false });
    return { h: 1.4, r: 0.9, head: [0, 1.2, 0.3], hand: [0.4, 0.7, 0.6] };
  },
  golem(g, o) {
    const rock = (r, pos, c) => part(new THREE.DodecahedronGeometry(r, 0), toon(c ?? o.c), { parent: g, pos, outline: 0.04 });
    rock(0.6, [0, 1.0, 0]);
    rock(0.38, [0, 1.75, 0.05], o.c2);
    for (const sd of [-1, 1]) {
      rock(0.3, [sd * 0.75, 1.1, 0.1], o.c2);
      rock(0.26, [sd * 0.85, 0.6, 0.25]);
      rock(0.25, [sd * 0.3, 0.3, 0]);
    }
    if (o.c3) for (const [x, y] of [[-0.2, 1.1], [0.25, 0.9], [0, 1.3]]) part(new THREE.BoxGeometry(0.08, 0.3, 0.05), basic(o.c3), { parent: g, pos: [x, y, 0.55], rot: [0, 0, x * 2], outline: false });
    eyes(g, { y: 1.8, z: 0.35, x: 0.13, r: 0.08, glow: !!o.glowEyes, ...o.eyes });
    return { h: 2.2, r: 0.85, head: [0, 2.15, 0], hand: [0.85, 0.6, 0.3] };
  },
  jelly(g, o) {
    const m = toon(o.c, { emissive: o.c, emissiveIntensity: 0.35, transparent: true, opacity: 0.9 });
    part(new THREE.SphereGeometry(0.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, { parent: g, pos: [0, 0.9, 0], scale: [1, 0.85, 1] });
    part(new THREE.CircleGeometry(0.6, 16), m, { parent: g, pos: [0, 0.9, 0], rot: [Math.PI / 2, 0, 0], outline: false });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      part(new THREE.CylinderGeometry(0.05, 0.02, 0.9, 5), o.c2 ?? shade(o.c, 0.3), { parent: g, pos: [Math.cos(a) * 0.38, 0.45, Math.sin(a) * 0.38], rot: [Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2], outline: false });
    }
    eyes(g, { y: 1.15, z: 0.45, x: 0.16, r: 0.09, brow: false, ...o.eyes });
    return { h: 1.6, r: 0.65, head: [0, 1.5, 0], hand: [0.5, 0.6, 0.2], floats: true };
  },
  serpent(g, o) {
    const segs = [[0, 0.3, -0.6, 0.42], [0, 0.55, -0.2, 0.45], [0, 0.95, 0.05, 0.42], [0, 1.4, 0.15, 0.38], [0, 1.85, 0.25, 0.36]];
    segs.forEach(([x, y, z, r], i) => part(S(r, 14, 10), i % 2 ? o.c : shade(o.c, -0.1), { parent: g, pos: [x, y, z] }));
    part(S(0.42, 14, 10), o.c, { parent: g, pos: [0, 2.2, 0.45], scale: [1, 0.85, 1.3] });
    part(S(0.25, 10, 8), o.c2 ?? shade(o.c, 0.4), { parent: g, pos: [0, 2.05, 0.85], scale: [1.1, 0.6, 1] });
    for (const sd of [-1, 1]) part(new THREE.ConeGeometry(0.15, 0.6, 6), o.c3 ?? 0xffe0a0, { parent: g, pos: [sd * 0.35, 2.3, 0.2], rot: [-0.3, 0, -sd * 0.6], outline: 0.02 });
    for (let i = 0; i < 4; i++) part(new THREE.ConeGeometry(0.1, 0.35, 5), o.c3 ?? 0xffe0a0, { parent: g, pos: [0, 0.75 + i * 0.42, -0.25 + i * 0.12], rot: [-0.8, 0, 0], outline: 0.02 });
    eyes(g, { y: 2.35, z: 0.8, x: 0.2, r: 0.1, glow: true, ...o.eyes });
    return { h: 2.7, r: 0.75, head: [0, 2.6, 0.45], hand: [0, 2.0, 1.0] };
  },
  bird(g, o) {
    part(S(0.45, 14, 10), o.c, { parent: g, pos: [0, 1.0, 0], scale: [1, 0.9, 1.3] });
    part(S(0.3, 12, 10), o.c, { parent: g, pos: [0, 1.4, 0.45] });
    part(new THREE.ConeGeometry(0.1, 0.35, 6), o.c3 ?? 0xffc040, { parent: g, pos: [0, 1.35, 0.8], rot: [Math.PI / 2, 0, 0], outline: 0.015 });
    for (const sd of [-1, 1]) part(new THREE.BoxGeometry(0.9, 0.06, 0.5), o.c2 ?? shade(o.c, -0.2), { parent: g, pos: [sd * 0.7, 1.15, -0.05], rot: [0, 0, sd * 0.35], outline: 0.02 });
    part(new THREE.ConeGeometry(0.2, 0.6, 6), o.c2 ?? shade(o.c, -0.2), { parent: g, pos: [0, 0.95, -0.6], rot: [-Math.PI / 2 - 0.3, 0, 0] });
    eyes(g, { y: 1.5, z: 0.68, x: 0.12, r: 0.07, brow: false, ...o.eyes });
    return { h: 1.8, r: 0.6, head: [0, 1.75, 0.45], hand: [0.5, 1.0, 0.3], floats: true };
  },
};

// ---------------- 配件 ----------------
function addParts(g, o, a) {
  const [hx, hy, hz] = a.head;
  if (o.horns) {
    const big = o.horns === 'big';
    for (const sd of [-1, 1]) part(new THREE.ConeGeometry(big ? 0.16 : 0.1, big ? 0.75 : 0.38, 8), o.hornC ?? 0xfff0cf, { parent: g, pos: [hx + sd * (big ? 0.35 : 0.25), hy - 0.05, hz - 0.05], rot: [0, 0, -sd * (big ? 0.6 : 0.35)], outline: 0.02 });
  }
  if (o.ears) {
    const fox = o.ears === 'fox';
    for (const sd of [-1, 1]) {
      part(new THREE.ConeGeometry(fox ? 0.14 : 0.12, fox ? 0.42 : 0.34, 4), o.c, { parent: g, pos: [hx + sd * 0.22, hy - 0.08, hz], rot: [0, Math.PI / 4, -sd * 0.25], outline: 0.02 });
      part(new THREE.ConeGeometry(0.07, 0.22, 4), o.c2 ?? 0xffc0c0, { parent: g, pos: [hx + sd * 0.22, hy - 0.1, hz + 0.05], rot: [0, Math.PI / 4, -sd * 0.25], outline: false });
    }
  }
  if (o.tail) {
    const n = o.tails || 1;
    for (let i = 0; i < n; i++) {
      const a2 = (i - (n - 1) / 2) * 0.5;
      part(new THREE.CapsuleGeometry(0.12, 0.6, 4, 8), o.tailC ?? o.c, { parent: g, pos: [Math.sin(a2) * 0.4, 0.75, -0.75], rot: [-0.9, a2, 0] });
    }
  }
  if (o.wings) {
    const bat = o.wings === 'bat';
    for (const sd of [-1, 1]) {
      part(new THREE.ConeGeometry(0.5, 1.3, 3), o.wingC ?? (bat ? 0x3a2a4a : 0xffffff), { parent: g, pos: [sd * 0.85, a.h * 0.65, -0.25], rot: [0.3, 0, sd * 1.15], scale: [1, 1, 0.25], outline: 0.03 });
    }
  }
  if (o.hat === 'tall') { // 无常高帽
    part(new THREE.CylinderGeometry(0.16, 0.3, 0.9, 10), o.hatC ?? 0xf2f2ea, { parent: g, pos: [hx, hy + 0.35, hz], outline: 0.025 });
    part(new THREE.BoxGeometry(0.08, 0.45, 0.02), basic(0x2a1a1a), { parent: g, pos: [hx, hy + 0.35, hz + 0.28], outline: false });
  } else if (o.hat === 'crown') {
    part(new THREE.CylinderGeometry(0.3, 0.32, 0.22, 10), o.hatC ?? 0xf2c14e, { parent: g, pos: [hx, hy + 0.05, hz], outline: 0.02 });
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      part(new THREE.ConeGeometry(0.06, 0.22, 4), o.hatC ?? 0xf2c14e, { parent: g, pos: [hx + Math.sin(ang) * 0.26, hy + 0.26, hz + Math.cos(ang) * 0.26], outline: 0.015 });
    }
  } else if (o.hat === 'qing') { // 清朝官帽（僵尸）
    part(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 14), 0x2a2a3a, { parent: g, pos: [hx, hy - 0.05, hz], outline: 0.02 });
    part(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x2a2a3a, { parent: g, pos: [hx, hy - 0.05, hz], outline: 0.02 });
    part(new THREE.BoxGeometry(0.22, 0.32, 0.01), basic(0xf2d860), { parent: g, pos: [hx, hy - 0.42, hz + 0.4], outline: false }); // 黄符
  } else if (o.hat === 'opera') { // 戏曲头面
    part(new THREE.TorusGeometry(0.34, 0.06, 6, 16, Math.PI), 0xe8b030, { parent: g, pos: [hx, hy - 0.12, hz], rot: [0, 0, 0], outline: 0.02 });
    for (let i = 0; i < 7; i++) part(S(0.07, 8, 6), i % 2 ? 0xff4a6a : 0x4ad0ff, { parent: g, pos: [hx + (i - 3) * 0.1, hy + 0.12 + Math.cos((i - 3) * 0.4) * 0.08, hz + 0.05], outline: false });
    for (const sd of [-1, 1]) part(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 4), 0xd04040, { parent: g, pos: [hx + sd * 0.25, hy + 0.55, hz - 0.1], rot: [0, 0, sd * 0.35], outline: false });
  }
  if (o.mask) { // 白面具（纸人/画皮）
    part(S(0.3, 14, 10), basic(0xf8f4ea), { parent: g, pos: [hx, hy - 0.37, hz + 0.18], scale: [1.05, 1.15, 0.5], outline: 0.015 });
    for (const sd of [-1, 1]) {
      part(new THREE.BoxGeometry(0.12, 0.03, 0.02), basic(0x1a1a1a), { parent: g, pos: [hx + sd * 0.11, hy - 0.32, hz + 0.33], rot: [0, 0, sd * -0.3], outline: false });
      part(S(0.06, 8, 6), basic(0xff7a8a), { parent: g, pos: [hx + sd * 0.17, hy - 0.45, hz + 0.32], scale: [1, 0.6, 0.3], outline: false });
    }
    part(new THREE.BoxGeometry(0.08, 0.03, 0.02), basic(0xd02020), { parent: g, pos: [hx, hy - 0.55, hz + 0.33], outline: false });
  }
  if (o.bandage) for (let i = 0; i < 4; i++) part(new THREE.TorusGeometry(0.34, 0.03, 4, 16), 0xe8dcc0, { parent: g, pos: [0, 0.75 + i * 0.25, 0], rot: [Math.PI / 2 + (i % 2 ? 0.2 : -0.2), 0, 0], outline: false });
  if (o.shell) part(new THREE.SphereGeometry(0.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), o.shell, { parent: g, pos: [0, 0.85, -0.1], scale: [1.1, 0.7, 1.2], outline: 0.03 });
  if (o.claws) for (const sd of [-1, 1]) {
    part(S(0.28, 10, 8), o.claws, { parent: g, pos: [sd * 0.7, 0.8, 0.8], scale: [1, 0.7, 1.3] });
    part(new THREE.ConeGeometry(0.1, 0.35, 5), o.claws, { parent: g, pos: [sd * 0.62, 0.85, 1.15], rot: [Math.PI / 2, 0, sd * 0.4], outline: 0.02 });
  }
  if (o.stinger) {
    part(new THREE.CapsuleGeometry(0.1, 0.8, 4, 8), o.c, { parent: g, pos: [0, 1.3, -0.75], rot: [0.6, 0, 0] });
    part(new THREE.ConeGeometry(0.12, 0.35, 6), o.c3 ?? 0xffe060, { parent: g, pos: [0, 1.75, -0.45], rot: [-2.2, 0, 0], outline: 0.02 });
  }
  if (o.fins) for (const sd of [-1, 1]) part(new THREE.ConeGeometry(0.15, 0.5, 3), o.finC ?? shade(o.c, 0.3), { parent: g, pos: [hx + sd * 0.38, hy - 0.35, hz - 0.05], rot: [0, 0, -sd * 1.2], scale: [1, 1, 0.3], outline: 0.02 });
  if (o.spikes) for (let i = 0; i < 5; i++) part(new THREE.ConeGeometry(0.09, 0.4, 5), o.spikes, { parent: g, pos: [Math.sin(i) * 0.2, a.h * 0.55 + i * 0.12, -0.45], rot: [-0.7, 0, 0], outline: 0.02 });
  if (o.hair) part(new THREE.CapsuleGeometry(0.3, 0.6, 4, 10), o.hair, { parent: g, pos: [hx, hy - 0.65, hz - 0.22], scale: [1.2, 1, 0.6] });
  if (o.chains) for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) part(new THREE.TorusGeometry(0.09, 0.025, 4, 10), 0x4a4a52, { parent: g, pos: [sd * 0.6, 0.9 - i * 0.16, 0.2], rot: [0, i % 2 ? Math.PI / 2 : 0, 0], outline: false });
  if (o.cracks) for (const [x, y] of [[-0.25, 1.0], [0.2, 0.8], [0.05, 1.3], [-0.1, 0.6]]) part(new THREE.BoxGeometry(0.07, 0.35, 0.04), basic(o.cracks), { parent: g, pos: [x, y, 0.55], rot: [0, 0, x * 3], outline: false });
  // 手持
  const [px, py, pz] = a.hand;
  if (o.weapon === 'club') {
    const w = new THREE.Group(); w.position.set(px + 0.2, py, pz); w.rotation.set(0.4, 0, -0.5); g.add(w);
    part(new THREE.CylinderGeometry(0.1, 0.24, 1.4, 10), o.weaponC ?? 0x8a5a32, { parent: w, pos: [0, 0.65, 0] });
  } else if (o.weapon === 'blade' || o.weapon === 'sword') {
    const w = new THREE.Group(); w.position.set(px + 0.1, py, pz + 0.1); w.rotation.set(0.5, 0, -0.3); g.add(w);
    part(new THREE.BoxGeometry(o.weapon === 'blade' ? 0.22 : 0.1, 1.4, 0.05), o.weaponC ?? 0xdfe8f0, { parent: w, pos: [0, 0.75, 0], outline: 0.02 });
    part(new THREE.BoxGeometry(0.35, 0.06, 0.12), 0xc8a040, { parent: w, pos: [0, 0.05, 0], outline: 0.015 });
  } else if (o.weapon === 'spear' || o.weapon === 'trident') {
    const w = new THREE.Group(); w.position.set(px + 0.1, py, pz); w.rotation.set(0.2, 0, -0.15); g.add(w);
    part(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), 0x6a4a2a, { parent: w, pos: [0, 0.6, 0] });
    if (o.weapon === 'trident') for (const x of [-0.15, 0, 0.15]) part(new THREE.ConeGeometry(0.05, 0.4, 5), o.weaponC ?? 0xd8e0e8, { parent: w, pos: [x, 1.95, 0], outline: 0.015 });
    else part(new THREE.ConeGeometry(0.1, 0.5, 6), o.weaponC ?? 0xd8e0e8, { parent: w, pos: [0, 2.0, 0], outline: 0.015 });
  } else if (o.weapon === 'staff') {
    const w = new THREE.Group(); w.position.set(px + 0.1, py, pz); g.add(w);
    part(new THREE.CylinderGeometry(0.04, 0.05, 1.8, 6), 0x5a3a20, { parent: w, pos: [0, 0.5, 0] });
    part(S(0.16, 10, 8), basic(o.weaponC ?? 0x80ffd0), { parent: w, pos: [0, 1.45, 0], outline: 0.015 });
  } else if (o.weapon === 'lantern') {
    const w = new THREE.Group(); w.position.set(px + 0.15, py - 0.1, pz + 0.15); g.add(w);
    part(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 4), 0x3a2a1a, { parent: w, pos: [0, 0.2, 0], outline: false });
    part(S(0.22, 10, 8), basic(o.weaponC ?? 0x6affe8), { parent: w, pos: [0, -0.1, 0], scale: [1, 1.2, 1], outline: 0.02 });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: o.weaponC ?? 0x6affe8, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.position.set(0, -0.1, 0); sp.scale.setScalar(1.4); w.add(sp);
  } else if (o.weapon === 'fan') {
    const w = new THREE.Group(); w.position.set(px + 0.1, py + 0.1, pz + 0.1); w.rotation.set(0.3, 0, -0.6); g.add(w);
    part(new THREE.CircleGeometry(0.45, 12, 0, Math.PI), o.weaponC ?? 0xff6a8a, { parent: w, pos: [0, 0, 0], outline: 0.02 });
  }
  if (o.aura) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: o.aura, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.position.set(0, a.h * 0.5, 0); sp.scale.setScalar(a.h * 1.7); g.add(sp);
  }
  if (o.flame) for (const [x, s] of [[0, 1.4], [-0.3, 0.9], [0.3, 0.9]]) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: o.flame, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.position.set(hx + x, hy + 0.15, hz); sp.scale.set(s * 0.6, s * 1.1, 1); g.add(sp);
  }
}

/**
 * @param {object} o 外观参数：body 身形 / c 主色 / c2 副色 / c3 点缀 / 各种配件
 * @returns {{ group: THREE.Group, h: number, r: number, floats: boolean }}
 */
export function makeCreature(o) {
  const g = new THREE.Group();
  const a = BODIES[o.body || 'blob'](g, o);
  addParts(g, o, a);
  if (o.extra) o.extra(g, a);
  return { group: g, h: a.h, r: a.r, floats: !!a.floats };
}
