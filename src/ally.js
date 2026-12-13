// 协同作战的 NPC：长老、白灵、大师兄、龙太子、剑仙残影
import * as THREE from 'three';
import { Hero } from './hero.js';
import { toon, part, radialTexture } from './toon.js';
import { HERO_Z } from './monsters.js';
import { SPEAKERS } from './story.js';

const rnd = (a, b) => a + Math.random() * (b - a);

export const ALLIES = {
  elder: {
    speaker: 'elder', elem: 'metal', look: 'elder', atk: 'sword', cd: 2.0, dmg: 55,
    barks: ['剑随心动！', '小友，留心左边！', '蜀山剑诀——起！', '稳住呼吸，别慌。'],
  },
  fox: {
    speaker: 'fox', elem: 'fire', look: 'fox', atk: 'foxfire', cd: 1.7, dmg: 38, heal: { every: 9, n: 8 },
    barks: ['狐火——去！', '我来给你疗伤！', '这些家伙，真讨厌！', '小心身后！'],
  },
  brother: {
    speaker: 'brother', elem: 'water', look: 'brother', atk: 'sword', cd: 1.6, dmg: 62,
    barks: ['师弟，看好了！', '寒霜剑意！', '（他的剑……比平时更冷了）', '别拖后腿。'],
  },
  prince: {
    speaker: 'prince', elem: 'water', look: 'dragon', atk: 'dragon', cd: 3.2, dmg: 95,
    barks: ['龙族之怒！', '水龙吟——！', '这片海，由我来守！', '人族剑客，好身手！'],
  },
  ancestor: {
    speaker: 'ancestor', elem: 'metal', look: 'ghost', atk: 'swordrain', cd: 4.5, dmg: 30,
    barks: ['万剑，听令。', '后来者，莫怕。', '剑意不灭，蜀山不倒。'],
  },
};

/** 按颜色替换角色材质 */
function recolor(hero, map) {
  hero.root.traverse((o) => {
    const m = o.material;
    if (!m || !m.color || m.isShaderMaterial) return;
    const hex = m.color.getHex();
    if (map[hex] !== undefined) m.color.setHex(map[hex]);
  });
}

function dress(hero, look) {
  const head = hero.head;
  if (look === 'elder') {
    recolor(hero, { 0x2e2b50: 0xeeeef2, 0x3f8fd6: 0x6a7a8a, 0x2a5d9e: 0x4a5a6a });
    part(new THREE.ConeGeometry(0.22, 0.6, 8), 0xf4f4f8, { parent: head, pos: [0, 0.12, -0.36], rot: [Math.PI + 0.25, 0, 0], outline: 0.02 });
    for (const sd of [-1, 1]) part(new THREE.CapsuleGeometry(0.03, 0.25, 4, 6), 0xf4f4f8, { parent: head, pos: [sd * 0.12, 0.33, -0.46], rot: [0, 0, sd * 1.2], outline: false });
  } else if (look === 'fox') {
    recolor(hero, { 0x2e2b50: 0xf8f0f4, 0x3f8fd6: 0xf08ab0, 0x2a5d9e: 0xd06a90 });
    for (const sd of [-1, 1]) {
      part(new THREE.ConeGeometry(0.15, 0.42, 4), 0xfffafa, { parent: head, pos: [sd * 0.3, 1.0, 0.05], rot: [0, Math.PI / 4, -sd * 0.3], outline: 0.02 });
      part(new THREE.ConeGeometry(0.08, 0.24, 4), 0xffa8c8, { parent: head, pos: [sd * 0.3, 0.98, -0.02], rot: [0, Math.PI / 4, -sd * 0.3], outline: false });
    }
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * 0.6;
      const t = part(new THREE.CapsuleGeometry(0.16, 0.7, 4, 8), 0xfffafa, { parent: hero.figure, pos: [Math.sin(a) * 0.4, 0.7, 0.55], rot: [-1.0, a, 0] });
      part(new THREE.SphereGeometry(0.15, 8, 6), 0xffa8c8, { parent: t, pos: [0, 0.45, 0], outline: false });
    }
  } else if (look === 'brother') {
    recolor(hero, { 0x2e2b50: 0x1a1a24, 0x3f8fd6: 0x3a5a9a, 0xf8f5ee: 0xe8eef8 });
  } else if (look === 'dragon') {
    recolor(hero, { 0x2e2b50: 0x1a4a6a, 0x3f8fd6: 0x2ab0c8, 0xf8f5ee: 0xdff4f8, 0x2a5d9e: 0x1a7a9a });
    for (const sd of [-1, 1]) {
      const h = new THREE.Group();
      h.position.set(sd * 0.25, 1.0, 0.05);
      h.rotation.z = -sd * 0.35;
      head.add(h);
      part(new THREE.CylinderGeometry(0.04, 0.06, 0.6, 6), 0xf2d060, { parent: h, pos: [0, 0.25, 0], outline: 0.015 });
      part(new THREE.CylinderGeometry(0.03, 0.04, 0.25, 6), 0xf2d060, { parent: h, pos: [sd * 0.12, 0.35, 0], rot: [0, 0, -sd * 0.9], outline: 0.012 });
    }
  } else if (look === 'ghost') {
    hero.root.traverse((o) => {
      if (o.material && !o.material.isShaderMaterial) {
        o.material.transparent = true;
        o.material.opacity = 0.55;
        if (o.material.emissive) { o.material.emissive.setHex(0xffe08a); o.material.emissiveIntensity = 0.5; }
      }
    });
    hero.mats.forEach((m) => { m.userData.baseEmissive = m.emissive.clone(); m.userData.baseEI = m.emissiveIntensity; });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0xffe08a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.scale.setScalar(4);
    sp.position.y = 2;
    hero.bob.add(sp);
  }
  // 更新受击闪光的基础色
  hero.mats.forEach((m) => { if (!m.userData.baseEmissive) { m.userData.baseEmissive = m.emissive.clone(); m.userData.baseEI = m.emissiveIntensity; } });
}

export class AllyManager {
  constructor(scene, fx, monsters, skills, dialog) {
    Object.assign(this, { scene, fx, monsters, skills, dialog });
    this.ally = null;
  }

  add(id) {
    this.clear();
    const spec = ALLIES[id];
    const hero = new Hero('female');
    dress(hero, spec.look);
    hero.root.position.set(-3.1, 0, HERO_Z - 1.2);
    hero.root.scale.setScalar(0.92);
    hero.idleYaw = 0.3;
    if (hero.shadow) hero.shadow.visible = !this.monsters.flying;
    this.scene.add(hero.root);
    this.ally = { id, spec, hero, t: 1.2, barkT: rnd(4, 7), healT: spec.heal?.every || 0 };
    this.fx.puff(hero.root.position.clone().setY(1), 10, { color: 0xffffff, size: 1.5 });
    this.say(spec.barks[0]);
  }

  clear() {
    if (!this.ally) return;
    this.fx.puff(this.ally.hero.root.position.clone().setY(1), 10, { color: 0xffffff, size: 1.5 });
    this.scene.remove(this.ally.hero.root);
    this.ally = null;
  }

  say(text) {
    if (!this.ally) return;
    const sp = SPEAKERS[this.ally.spec.speaker];
    const h = this.ally.hero;
    this.dialog.bark(() => (this.ally?.hero === h ? h.getChestPos(new THREE.Vector3()).setY(3.6) : null), `${sp.name}：${text}`, sp.color);
  }

  target() {
    const M = this.monsters;
    if (M.boss && !M.boss.dead && !M.boss.shielded && M.boss.state !== 'enter' && Math.random() < 0.5) return M.boss;
    const ms = M.list.filter((m) => !m.dead && m.type !== 'boss' && m.root.position.z > -26);
    if (!ms.length) return M.boss && !M.boss.dead && M.boss.state !== 'enter' ? M.boss : null;
    ms.sort((a, b) => b.root.position.z - a.root.position.z);
    return ms[Math.floor(Math.random() * Math.min(3, ms.length))];
  }

  update(dt, active, onHeal) {
    const a = this.ally;
    if (!a) return;
    a.hero.update(dt);
    if (!active) return;
    a.t -= dt;
    a.barkT -= dt;
    if (a.barkT <= 0) { a.barkT = rnd(9, 14); this.say(a.spec.barks[Math.floor(Math.random() * a.spec.barks.length)]); }
    if (a.spec.heal) {
      a.healT -= dt;
      if (a.healT <= 0) {
        a.healT = a.spec.heal.every;
        onHeal?.(a.spec.heal.n);
        this.fx.spark(a.hero.getHandPos(new THREE.Vector3()), 14, { color: 0xffb0d0, speed: 3, size: 0.4 });
      }
    }
    if (a.t > 0) return;
    const tgt = this.target();
    if (!tgt) { a.t = 0.5; return; }
    a.t = a.spec.cd * rnd(0.85, 1.15);
    this.attack(a, tgt);
  }

  attack(a, tgt) {
    const S = this.skills;
    const spec = a.spec;
    const def = { id: 'ally', elem: spec.elem };
    const p = { crit: 0.1, dmg: spec.dmg };
    const hand = a.hero.getHandPos(new THREE.Vector3());
    const pos = tgt.root.position.clone().setY(0);
    a.hero.cast(spec.atk === 'swordrain' || spec.atk === 'dragon' ? 'lightning' : 'sword', pos);
    if (spec.atk === 'sword') {
      S.lob(hand, tgt.center(new THREE.Vector3()), spec.elem === 'water' ? 0x9fdcff : 0xfff0a0, 0.4, 0.22, 0.3, (q) => S.explosion(q.setY(0), 1.2, spec.dmg, def, p, { sparks: 12, shake: 0 }));
    } else if (spec.atk === 'foxfire') {
      for (let i = 0; i < 3; i++) {
        const q = pos.clone().add(new THREE.Vector3(rnd(-1, 1), 0, rnd(-1, 1)));
        S.after(i * 0.12, () => S.lob(hand.clone(), q, 0xff7ab0, 0.35, 0.4, 1.5, (r) => S.explosion(r, 1.1, spec.dmg, def, { ...p, burn: [8, 2] }, { sparks: 10, shake: 0, color: 0xff8ac0 })));
      }
    } else if (spec.atk === 'dragon') {
      S.lob(hand, pos, 0x40c8ff, 0.9, 0.5, 3, (q) => {
        S.explosion(q, 2.8, spec.dmg, def, { ...p, slow: [0.4, 2] }, { color: 0x9fe8ff, knock: 5, shake: 0.35 });
        this.fx.puff(q, 10, { color: 0xcff0ff, size: 1.8 });
      });
    } else if (spec.atk === 'swordrain') {
      for (let i = 0; i < 8; i++) {
        const q = pos.clone().add(new THREE.Vector3(rnd(-2.2, 2.2), 0, rnd(-2.2, 2.2)));
        S.after(i * 0.08, () => S.fallingSword(def, p, q, 1, 0.9, spec.dmg));
      }
    }
  }
}
