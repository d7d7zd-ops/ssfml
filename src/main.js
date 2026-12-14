// 蜀山封魔录 · 主循环：九章主线 + 终局幻境
import * as THREE from 'three';
import { World, THEMES } from './world.js';
import { Hero, HEROES } from './hero.js';
import { FX } from './fx.js';
import { ringTexture } from './toon.js';
import { MonsterManager, HERO_Z, DEF_LINE } from './monsters.js';
import { SkillSystem } from './skills.js';
import { SkillBook } from './skillbook.js';
import { SkillPage } from './skillpage.js';
import { skillIcon } from './icons.js';
import { LEVEL_NAMES, ELEMENTS } from './skilldefs.js';
import { SkillWheel, HUD } from './ui.js';
import { initAudio, play as sfx, setSound } from './sfx.js';
import { CHAPTERS, SPEAKERS, sectionsOf } from './story.js';
import { Inventory } from './items.js';
import { riftFx, riftChapter, riftLoot, storyDrop, rollMap, mapName, rarityOf, AFFIXES } from './rift.js';
import { BagView, endgameArt } from './endgame.js';
import { Equipment, rollEquip, storyEquipDrop, riftEquipDrops, itemName, quality } from './equipment.js';
import { EquipPage } from './equippage.js';
import { AutoCaster } from './autocast.js';
import { TowerView, TowerProgress, towerChapter, towerLoot } from './tower.js';
import { XinmoView, XinmoProgress, xinmoChapter, xinmoLoot, makeMirror, drawBoons, boonCard, JIE } from './xinmo.js';
import { rollGem, gemName, GEM_LV_COLOR } from './gems.js';
import { SET_IDS, SLOTS, MAT_NAME } from './equipdefs.js';
import { WorldMap } from './mapview.js';
import { Talents } from './talents.js';
import { TalentPage } from './talentpage.js';
import { Campaign } from './campaign.js';
import { Dialog } from './dialog.js';
import { AllyManager } from './ally.js';

const CN_NUM = '〇一二三四五六七八九十';

// ---------------- 存档：主线进度 ----------------
const PROGRESS_KEY = 'ssfml.campaign.v1';
const progress = { cleared: [], nodes: [], unlockAll: false };
try { Object.assign(progress, JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}')); } catch { /* 忽略 */ }
// 旧存档：已通关的章节视为全部小节通关
for (const no of progress.cleared) for (let k = 0; k < 3; k++) if (!progress.nodes.includes(`${no}-${k}`)) progress.nodes.push(`${no}-${k}`);
const SECTIONS = CHAPTERS.map((ch) => sectionsOf(ch));
const nodeCleared = (no, k) => progress.nodes.includes(`${no}-${k}`);
const nodeUnlocked = (no, k) => {
  if (progress.unlockAll || (no === 1 && k === 0)) return true;
  if (k > 0) return nodeCleared(no, k - 1);
  return nodeCleared(no - 1, SECTIONS[no - 2].length - 1);
};
const saveProgress = () => { try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch { /* 忽略 */ } };
const clearedCount = () => progress.cleared.length;
const talents = new Talents();
let heroStyle = 'female';
// 天赋 + 装备属性（按帧调用，结果缓存，变动时清除）
let tsCache = null;
const TS = () => {
  if (tsCache) return tsCache;
  const o = { ...talents.stats(heroStyle) };
  for (const [k, v] of Object.entries(equip.stats(heroStyle))) o[k] = (o[k] || 0) + v;
  for (const [k, v] of Object.entries(G.runFx || {})) o[k] = (o[k] || 0) + v; // 心魔劫：本局心念
  return (tsCache = o);
};
const inv = new Inventory();
const equip = new Equipment(inv);
/** 当前幻境词缀效果（不在幻境中则全为 0） */
const RX = () => {
  const o = riftFx(G.chapter?.rift);
  for (const [k, v] of Object.entries(G.runCurse || {})) o[k] = (o[k] || 0) + v; // 心魔低语的代价
  return o;
};
const maxHp = (rx = RX()) => { const t = TS(); return Math.round((120 + 10 * clearedCount() + (t.hp || 0)) * (1 + (t.hpPct || 0)) * (1 + rx.maxHp)); };
const endgameOpen = () => progress.unlockAll || progress.cleared.includes(9);
const unlocked = (no) => progress.unlockAll || no === 1 || progress.cleared.includes(no - 1);

const app = document.getElementById('app');
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 140);
const CAM_POS = new THREE.Vector3(0, 13.5, HERO_Z + 12);
const CAM_LOOK = new THREE.Vector3(0, 0, -5);
camera.position.copy(CAM_POS);
camera.lookAt(CAM_LOOK);

const params = new URLSearchParams(location.search);
let theme = THEMES[params.get('scene')] ? params.get('scene') : 'clouds';
let world = new World(scene, theme);
try { heroStyle = localStorage.getItem('ssfml.hero') || 'female'; } catch { /* 忽略 */ }
if (params.get('hero')) heroStyle = params.get('hero');
if (!HEROES[heroStyle]) heroStyle = 'female';
let hero = null;
const fx = new FX(scene, camera, document.getElementById('dmg-layer'));
const monsters = new MonsterManager(scene, fx, camera);
const book = new SkillBook();
const skills = new SkillSystem(scene, fx, monsters, null, book);
const hud = new HUD();
const dialog = new Dialog(camera);
const allies = new AllyManager(scene, fx, monsters, skills, dialog);

// ---------------- 状态 ----------------
const G = {
  state: 'title', // title | play | over
  paused: false,
  talking: false,
  qte: false,
  hp: 120,
  maxHp: 120,
  kills: 0,
  combo: 0,
  comboT: 0,
  time: 0,
  slowT: 0,
  warnT: 0,
  chapter: null,
};

/** 回春、汲取、灵狐疗伤等回复气血 */
function heal(n) {
  n = Math.round(n * (1 + RX().heal)); // 灵枯词缀
  if (G.state !== 'play' || n <= 0 || G.hp >= G.maxHp) return;
  G.hp = Math.min(G.maxHp, G.hp + n);
  hud.setHP(G.hp, G.maxHp);
  fx.number(hero.getChestPos(new THREE.Vector3()).setY(3).add(new THREE.Vector3((Math.random() - 0.5) * 1.5, 0, 0)), '+' + n, 'heal');
}
skills.onHeal = heal;

// 境界提升提示
const lvToast = document.getElementById('lvtoast');
talents.onLevel = (style, lv) => {
  if (style !== heroStyle) return;
  updateHeroPanel();
  lvToast.textContent = `${HEROES[style].name} 升至 Lv${lv}！获得天赋点（暂停 → 天赋）`;
  lvToast.classList.remove('show'); void lvToast.offsetWidth; lvToast.classList.add('show');
  if (hero && G.state === 'play') {
    fx.ring(hero.root.position.clone().setY(0.2), { color: 0xffe080, from: 0.5, to: 6, life: 0.6 });
    fx.spark(hero.getChestPos(new THREE.Vector3()), 30, { color: 0xffe080, speed: 5, size: 0.5, up: 3 });
  }
};
/** 天赋生效：法术、魔怪易伤、气血上限 */
function applyTalents() {
  tsCache = null;
  const t = TS();
  skills.setTalents(t);
  monsters.stunVuln = t.stunVuln || 0;
  const old = G.maxHp;
  G.maxHp = maxHp();
  if (G.state === 'play') { G.hp = Math.min(G.maxHp, G.hp + Math.max(0, G.maxHp - old)); hud.setHP(G.hp, G.maxHp, G.shield); }
}
function updateHeroPanel() {
  const info = HEROES[heroStyle];
  document.querySelector('#hero-panel .name').textContent = `${info.name} Lv${talents.hero(heroStyle).lv}`;
}
book.onLevel = (def, lv) => {
  lvToast.textContent = `${def.name} · ${LEVEL_NAMES[lv - 1]}！${lv < 6 ? '已解锁新感悟（暂停 → 技能配置）' : '突破通神'}`;
  lvToast.classList.remove('show');
  void lvToast.offsetWidth;
  lvToast.classList.add('show');
};

// ---------------- 角色 ----------------
let wheel = null;
function setHero(style) {
  if (hero) scene.remove(hero.root);
  heroStyle = style;
  tsCache = null;
  hero = new Hero(style);
  hero.root.position.set(0, 0, HERO_Z);
  hero.root.scale.setScalar(1.15);
  hero.applyLook(equip.looks(style));
  scene.add(hero.root);
  hero.shadow.visible = !world.flying;
  skills.setHero(hero);
  wheel?.setSkills(skills.list);
  const info = HEROES[style];
  updateHeroPanel();
  applyTalents();
  document.querySelector('#hero-panel .portrait span').textContent = info.short;
  document.querySelector('#hero-panel .portrait').style.setProperty('--hc', info.color);
  document.querySelectorAll('.hero-card').forEach((b) => b.classList.toggle('on', b.dataset.h === style));
  try { localStorage.setItem('ssfml.hero', style); } catch { /* 忽略 */ }
}
const selEl = document.getElementById('hero-select');
selEl.innerHTML = Object.entries(HEROES).map(([k, h]) => `
  <button class="hero-card" data-h="${k}" style="--hc:${h.color}">
    <span class="hc-ava">${h.short}</span><b>${h.name}</b><small>${h.desc}</small><i class="hc-lv">Lv${talents.hero(k).lv}</i>
  </button>`).join('');
selEl.querySelectorAll('.hero-card').forEach((b) => b.addEventListener('click', () => setHero(b.dataset.h)));
setHero(heroStyle);

// 对话说话人：主角与当前首领
dialog.resolveSpeaker = (id) => {
  if (id === 'hero') { const h = HEROES[heroStyle]; return { name: h.name, char: h.short, color: h.color }; }
  if (id === 'mirror') return { name: BOSSES['xinmo_' + heroStyle]?.name || '心魔', char: '魔', color: '#6a20a0' };
  if (id === 'boss') {
    const b = monsters.boss || pendingBoss();
    const name = b?.def?.name || b?.name || '???';
    return { name, char: name[0], color: '#b0203a' };
  }
  return SPEAKERS[id] || SPEAKERS.narr;
};
/** 对话发生在首领登场前时，找脚本中下一个首领 */
function pendingBoss() {
  const steps = campaign.ch?.steps || [];
  for (let i = campaign.i; i < steps.length; i++) if (steps[i].t === 'boss') return { name: BOSSES[steps[i].id]?.name };
  return null;
}
import { BOSSES } from './bestiary.js';
const BOSS_NAMES = Object.fromEntries(Object.entries(BOSSES).map(([k, v]) => [k, v.name]));

// ---------------- 场景 ----------------
function setTheme(name) {
  if (!THEMES[name]) return;
  const pace = world.targetSpeed / world.baseSpeed;
  world.dispose();
  theme = name;
  world = new World(scene, name);
  world.setPace(pace);
  world.speed = world.targetSpeed;
  monsters.setFlying(world.flying);
  hero.shadow.visible = !world.flying;
  if (allies.ally?.hero.shadow) allies.ally.hero.shadow.visible = !world.flying;
}
monsters.setFlying(world.flying);
wheel = new SkillWheel(document.getElementById('wheel'), skills.list, (i) => { skills.current = i; });

// 防线（剑气结界）
const barrier = new THREE.Mesh(
  new THREE.PlaneGeometry(11, 0.5),
  new THREE.MeshBasicMaterial({ color: 0x8fe0ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }),
);
barrier.rotation.x = -Math.PI / 2;
barrier.position.set(0, 0.06, DEF_LINE + 0.3);
scene.add(barrier);

function resize() {
  const w = app.clientWidth, h = app.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const dist = CAM_POS.distanceTo(new THREE.Vector3(0, 0, HERO_Z - 4));
  const hf = Math.atan(6.0 / dist);
  let vf = 2 * Math.atan(Math.tan(hf) / camera.aspect);
  vf = Math.min(vf, THREE.MathUtils.degToRad(78));
  camera.fov = THREE.MathUtils.radToDeg(vf);
  camera.updateProjectionMatrix();
  fx.setScale(renderer.domElement.height / (2 * Math.tan(vf / 2)));
}
window.addEventListener('resize', resize);
resize();

// ---------------- 输入：点击 / 按住持续施法 ----------------
const ray = new THREE.Raycaster();
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const ndc = new THREE.Vector2();
const tapPoint = new THREE.Vector3();
const hold = { id: null, x: 0, y: 0 };
const aim = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({ map: ringTexture(), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }),
);
aim.rotation.x = -Math.PI / 2;
aim.renderOrder = 4;
aim.visible = false;
scene.add(aim);
const canAct = () => G.state === 'play' && !G.paused && !G.talking;

function groundAt(clientX, clientY, out) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (!ray.ray.intersectPlane(ground, out)) return null;
  out.z = Math.min(out.z, DEF_LINE + 0.5);
  out.x = THREE.MathUtils.clamp(out.x, -9, 9);
  return out;
}
function tryCast(point) {
  if (skills.cast(point)) { wheel.pulse(skills.current); return true; }
  if (skills.locked[skills.current] > 0 && Math.random() < 0.1) fx.number(point.clone().setY(0.5), '法术被封', 'cool');
  return false;
}
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (!canAct()) return;
  hold.id = e.pointerId;
  hold.x = e.clientX;
  hold.y = e.clientY;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* 忽略 */ }
  if (groundAt(e.clientX, e.clientY, tapPoint)) tryCast(tapPoint);
});
canvas.addEventListener('pointermove', (e) => { if (e.pointerId === hold.id) { hold.x = e.clientX; hold.y = e.clientY; } });
const release = (e) => { if (e.pointerId === hold.id) hold.id = null; };
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('lostpointercapture', release);
function updateHold(t) {
  const active = hold.id !== null && canAct();
  aim.visible = active;
  if (!active) return;
  if (!groundAt(hold.x, hold.y, tapPoint)) return;
  const s = skills.list[skills.current];
  aim.position.set(tapPoint.x, 0.09, tapPoint.z);
  aim.scale.setScalar(1.8 + Math.sin(t * 10) * 0.15);
  aim.material.color.set(ELEMENTS[s.elem].color);
  aim.material.opacity = skills.ready() ? 1 : 0.55;
  if (skills.ready()) tryCast(tapPoint);
}
// ---------------- 自动施法 ----------------
const autoCaster = new AutoCaster(skills, monsters);
let autoMode = false;
try { autoMode = localStorage.getItem('ssfml.mode') === 'auto'; } catch { /* 忽略 */ }
const autoBtn = document.getElementById('btn-auto');
function applyMode(v) {
  autoMode = v === 'auto';
  skills.autoK = autoMode ? 0.8 : 1; // 自动模式：法术伤害八折
  document.querySelectorAll('#seg-mode button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  autoBtn.classList.toggle('on', autoMode);
  autoBtn.querySelector('small').textContent = autoMode ? '开·八折' : '关';
  try { localStorage.setItem('ssfml.mode', v); } catch { /* 忽略 */ }
}
document.querySelectorAll('#seg-mode button').forEach((b) => b.addEventListener('click', () => applyMode(b.dataset.v)));
autoBtn.addEventListener('click', (e) => { e.stopPropagation(); applyMode(autoMode ? 'manual' : 'auto'); });
applyMode(autoMode ? 'auto' : 'manual');
function updateAuto(dt) {
  if (!autoMode || !canAct() || dt <= 0) return;
  const r = autoCaster.update(dt, { hp: G.hp, maxHp: G.maxHp });
  if (!r) return;
  if (skills.current !== r.i) { skills.current = r.i; wheel.select(r.i); }
  if (tryCast(r.point)) fx.ring(r.point.clone().setY(0.1), { color: ELEMENTS[skills.list[r.i].elem].hex, from: 0.4, to: 1.6, life: 0.3, opacity: 0.7 });
}

document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') openSettings(); });

// ---------------- 受伤 ----------------
function hurt(dmg, from, attacker) {
  if (G.state !== 'play') return;
  if (G.invulT > 0) return;
  const t = TS();
  if (skills.guardT > 0) dmg = Math.max(1, Math.round(dmg * 0.5));
  const dr = (t.dr || 0) + RX().dr;
  if (dr) dmg = Math.max(1, Math.round(dmg * (1 - Math.min(0.6, dr))));
  // 以血还血：反伤近战攻击者
  if (attacker && t.thorns) monsters.damage(attacker, t.thorns, { elem: 'metal', critRate: 0, quiet: true });
  // 护盾先吸收
  if (G.shield > 0) {
    const a = Math.min(G.shield, dmg);
    G.shield -= a;
    dmg -= a;
    fx.number(hero.getChestPos(new THREE.Vector3()).setY(3), '盾 -' + a, 'break');
    hud.setHP(G.hp, G.maxHp, G.shield);
    if (dmg <= 0) return;
  }
  const big = dmg >= 9;
  G.hp -= dmg;
  G.hitStop = big ? 0.12 : 0.06;
  hero.hit(big ? 1.6 : 0.8);
  const chest = hero.getChestPos(new THREE.Vector3());
  const at = from ? chest.clone().lerp(from, 0.25).setY(chest.y) : chest;
  fx.slash(at, { color: big ? 0xff2020 : 0xff5040, n: big ? 4 : 3, size: big ? 2.2 : 1.5 });
  fx.spark(at, big ? 24 : 12, { color: 0xff4a3a, speed: big ? 8 : 5, size: 0.4, up: 1, gravity: 6 });
  fx.shake(big ? 0.85 : 0.45);
  fx.number(chest.clone().setY(3.2), '-' + dmg, big ? 'hurt heavy' : 'hurt');
  hud.flash(big ? 'rgba(255,0,0,0.75)' : 'rgba(255,30,30,0.5)');
  hud.hurtShake(big);
  hud.setHP(G.hp, G.maxHp);
  barrier.material.color.set(0xff4040);
  G.barrierT = 0.3;
  sfx(big ? 'hurtBig' : 'hurt');
  navigator.vibrate?.(big ? [40, 30, 60] : 30);
  if (G.hp <= 0) {
    // 金刚不坏 / 凤凰涅槃：每节一次
    if (t.deathless && !G.usedDeathless) {
      G.usedDeathless = true; G.hp = 1; G.invulT = 2;
      hud.showBanner('金刚不坏', '免死一次，无敌 2 秒', 1500);
      fx.ring(hero.root.position.clone().setY(0.2), { color: 0xffe080, from: 1, to: 8, life: 0.6 });
    } else if (t.phoenix && !G.usedPhoenix) {
      G.usedPhoenix = true; G.hp = Math.round(G.maxHp * 0.5); G.invulT = 1.5;
      hud.showBanner('凤凰涅槃', '浴火重生！', 1500);
      const c = new THREE.Vector3(0, 0.3, HERO_Z);
      fx.spark(c.clone().setY(1.5), 80, { color: 0xff7a20, speed: 12, size: 0.8, up: 3 });
      fx.flash(c, 0xff8030, 200, 0.5);
      for (const m of monsters.inRadius(c, 8)) monsters.damage(m, 200, { elem: 'fire', critRate: 0, knock: new THREE.Vector3(0, 0, -8) });
    } else { gameOver(); return; }
    hud.setHP(G.hp, G.maxHp, G.shield);
  }
  // 剑气反震：3 秒内被打 4 下，自动震开身边魔怪（冷却 10 秒）
  G.recentHits = (G.recentHits || []).filter((t) => G.time - t < 3);
  G.recentHits.push(G.time);
  if (G.recentHits.length >= 4 && G.time >= (G.repelReady || 0)) {
    G.recentHits = [];
    G.repelReady = G.time + 10 * (1 - (t.repelCd || 0));
    setTimeout(repel, 150);
  }
}
function repel() {
  if (G.state !== 'play') return;
  const c = new THREE.Vector3(0, 0.3, HERO_Z);
  fx.ring(c, { color: 0x9fe8ff, from: 1, to: 16, life: 0.5 });
  fx.spark(c.clone().setY(1.5), 60, { color: 0xbff4ff, speed: 14, size: 0.6, up: 1, drag: 3 });
  fx.flash(c, 0xbfe8ff, 120, 0.3);
  fx.shake(0.7);
  fx.number(c.clone().setY(4), '剑气反震', 'warn big');
  sfx('hurtBig');
  for (const m of monsters.inRadius(c, 6)) {
    if (m.type === 'boss') continue;
    monsters.damage(m, 60 * (1 + (TS().repelDmg || 0)), { kind: 'sword', knock: new THREE.Vector3(m.root.position.x * 0.8, 0, -9) });
    m.atkPhase = null;
    monsters.showAlert(m, false);
  }
}

// ---------------- 魔怪 / 首领事件 ----------------
monsters.on('melee', (m) => hurt(m.dmg, m.root.position, m));
monsters.on('windup', () => sfx('warn'));
monsters.on('shotHit', (s) => {
  if (s.noDmg) { fx.spark(s.pos, 18, { color: s.color, speed: 5, size: 0.4 }); return; }
  if (s.big) {
    fx.spark(s.pos, 60, { color: s.color, speed: 10, size: 0.7 });
    fx.ring(new THREE.Vector3(0, 0, HERO_Z), { color: s.color, from: 1, to: 8, life: 0.5 });
  } else fx.spark(s.pos, 14, { color: s.color, speed: 5, size: 0.4 });
  hurt(s.dmg, s.pos);
});
monsters.on('kill', (m) => {
  if (m.lastSrc) book.addXp(m.lastSrc, 2);
  if (G.state === 'play') {
    const t = TS();
    talents.addXp(heroStyle, m.type === 'boss' ? (m.spec?.mini ? 15 : 40) : 1);
    if (t.healKill && m.type !== 'totem') heal(t.healKill);
    if (t.cdKill) for (let i = 0; i < skills.cd.length; i++) skills.cd[i] = Math.max(0, skills.cd[i] - t.cdKill);
  }
  if (m.type === 'boss') {
    // 第五章起首领掉落幻境地图（幻境内的奖励在破除时结算）
    const ch = G.chapter;
    if (G.state === 'play' && ch && !ch.rift) {
      const drop = storyDrop(ch.no, !!m.spec?.mini);
      if (drop) gainMap(drop);
      const gear = storyEquipDrop(ch.no, !!m.spec?.mini);
      if (gear) setTimeout(() => gainEquip(gear), drop ? 1400 : 0);
      // 第三章起首领掉落灵石
      if (ch.no >= 3 && Math.random() < (m.spec?.mini ? 0.25 : 0.6)) {
        const g = rollGem(1 + (ch.no >= 7 && Math.random() < 0.3 ? 1 : 0));
        setTimeout(() => gainGem(g), ((drop ? 1 : 0) + (gear ? 1 : 0)) * 1400);
      }
    }
    hud.showBoss(false);
    hud.showCharge(false);
    G.slowT = 1.2;
    fx.shake(1);
    hud.showBanner('击败 · ' + m.def.name, '', 1800);
    return;
  }
  if (m.type === 'totem') return;
  G.kills++;
  G.combo++;
  G.comboT = 1.6;
  hud.setKills(G.kills);
  hud.showCombo(G.combo);
});
monsters.on('bossArrive', (m) => {
  hud.showBoss(true, (m.spec?.mini ? '' : '') + m.def.name);
  hud.setBoss(m.hp, m.maxHp);
  fx.shake(0.8);
  fx.ring(new THREE.Vector3(0, 0, m.root.position.z), { color: m.spec?.shot ?? 0xa040ff, from: 2, to: 16, life: 0.8 });
});
monsters.on('bossSay', (m, text) => dialog.bark(() => (m.dead ? null : m.root.position.clone().setY(m.height + 0.8)), `${m.def.name}：${text}`, '#b0203a', 3.2));
monsters.on('bossPhase', (m, P, i) => {
  hud.showBanner(`${m.def.name} · ${'一二三'[i]}阶段`, P.elem ? `五行转为「${ELEMENTS[P.elem].name}」，换用克制的法术！` : '攻势加快！', 2200);
});
monsters.on('lockSkill', (m, t) => {
  skills.lock(skills.current, t);
  dialog.hint(`「${skills.list[skills.current].name}」被封印 ${t} 秒——拨动法轮换一个法术！`);
});
const fogEl = document.getElementById('fogfx');
let fogT = 0;
monsters.on('fog', (m, t) => {
  fogT = progress.cleared.includes(2) ? t * 0.5 : t; // 破妄剑瞳：幻雾减半
  fogEl.classList.add('on');
});
monsters.on('shield', (m, on) => { if (on) dialog.hint(`${m.def.name}开启护体：先击碎紫色阵眼！`); });
monsters.on('chargeStart', (m, isHeal) => { hud.showCharge(true, isHeal); G.warnT = 0; });
monsters.on('chargeTick', (m, t, b) => {
  hud.setCharge(t, b);
  G.warnT -= G.dt;
  if (G.warnT <= 0) {
    G.warnT = 0.4;
    if (m.state === 'charge') fx.ring(new THREE.Vector3(0, 0, HERO_Z), { color: 0xff3040, from: 4.5, to: 1.5, life: 0.4, opacity: 0.8 });
  }
});
monsters.on('chargeEnd', (m, broken) => {
  hud.showCharge(false);
  if (broken) monsters.damage(m, m.maxHp * 0.03, { kind: 'big', critRate: 0 });
});
monsters.on('damage', (m) => { if (m.type === 'boss') hud.setBoss(m.hp, m.maxHp); });
monsters.on('qte', (m) => startQte(m));

// ---------------- 终章：封魔大阵 QTE ----------------
const qteEl = document.getElementById('qte');
function startQte(m) {
  G.qte = true;
  hold.id = null;
  const slots = [[22, 28], [50, 22], [78, 28], [20, 50], [50, 46], [80, 50], [28, 70], [72, 70]].sort(() => Math.random() - 0.5).slice(0, 5);
  const marks = ['乾', '坤', '震', '巽', '离'];
  qteEl.innerHTML = `<div class="qte-title">封魔大阵 · 依次点亮符印</div><div class="qte-bar"><i></i></div>` +
    slots.map(([x, y], i) => `<button class="qte-rune" data-i="${i}" style="left:${x}%;top:${y}%"><b>${i + 1}</b>${marks[i]}</button>`).join('');
  qteEl.classList.remove('hidden');
  let nextI = 0;
  const limit = 7;
  const t0 = performance.now();
  const bar = qteEl.querySelector('.qte-bar i');
  const end = (ok) => {
    clearInterval(timer);
    qteEl.classList.add('hidden');
    G.qte = false;
    if (ok) {
      hud.showBanner('封魔大阵 · 成！', '九道金光镇压魔相', 2000);
      fx.flash(m.root.position, 0xffe080, 240, 0.6);
      for (let k = 0; k < 9; k++) fx.ring(m.root.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 8, 0, (Math.random() - 0.5) * 4)), { color: 0xffe080, from: 1, to: 6, life: 0.8 });
    } else hud.showBanner('大阵溃散', '魔相反噬！', 1600);
    monsters.qteResult(m, ok, hero.getChestPos(new THREE.Vector3()));
  };
  const timer = setInterval(() => {
    const k = (performance.now() - t0) / 1000 / limit;
    bar.style.width = Math.max(0, 100 - k * 100) + '%';
    if (k >= 1) end(false);
  }, 50);
  qteEl.querySelectorAll('.qte-rune').forEach((b) => b.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (+b.dataset.i === nextI) {
      b.classList.add('lit');
      sfx('warn');
      nextI++;
      if (nextI >= 5) end(true);
    } else {
      b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
    }
  }));
}

// ---------------- 关卡导演 ----------------
const campaign = new Campaign({
  monsters, dialog, hud, allies,
  setTheme,
  talk(lines, done) {
    G.talking = true;
    hold.id = null;
    dialog.show(lines, () => { G.talking = false; done(); });
  },
  bark(who, text) {
    if (allies.ally && SPEAKERS[who] && allies.ally.spec.speaker === who) allies.say(text);
    else dialog.bark(() => hero.getChestPos(new THREE.Vector3()).setY(3.6), `${dialog.resolveSpeaker(who).name}：${text}`);
  },
  onReward(ch, done) {
    if (!progress.cleared.includes(ch.no)) { progress.cleared.push(ch.no); book.addPages(ch.reward.pages || 2); }
    saveProgress();
    const el = document.getElementById('reward');
    el.querySelector('.rw-chapter').textContent = `第${CN_NUM[ch.no]}章 · 完`;
    el.querySelector('.rw-name').textContent = ch.name;
    el.querySelector('.rw-title').textContent = ch.reward.title;
    el.querySelector('.rw-text').textContent = ch.reward.text;
    el.classList.remove('hidden');
    G.talking = true;
    el.querySelector('.btn-main').onclick = () => { el.classList.add('hidden'); G.talking = false; done(); };
  },
  onBoon(done) {
    G.jie = (G.jie || 0) + 1;
    showBoons(done);
  },
  onSection() {
    G.shield = (TS().shield || 0) + RX().shield;
    if (G.state !== 'play' || G.hp >= G.maxHp) return;
    const n = Math.round(G.maxHp * 0.25);
    G.hp = Math.min(G.maxHp, G.hp + n);
    hud.setHP(G.hp, G.maxHp);
    fx.number(hero.getChestPos(new THREE.Vector3()).setY(3.2), '回气 +' + n, 'heal');
  },
  onFinish(ch) {
    G.state = 'over';
    world.setPace(0.3);
    allies.clear();
    if (ch.xinmo) { xinmoEnd(true); return; }
    if (ch.tower) { towerWin(ch.tower); return; }
    if (ch.rift) { riftWin(ch.rift); return; }
    talents.addXp(heroStyle, 30);
    const key = `${ch.no}-${ch.sectionIndex}`;
    const fresh = !progress.nodes.includes(key);
    if (fresh) progress.nodes.push(key);
    saveProgress();
    // 回到地图，滚到下一个节点
    let nno = ch.no, nk = ch.sectionIndex + 1;
    if (nk >= ch.sectionCount) { nno = Math.min(9, ch.no + 1); nk = nno === ch.no ? ch.sectionIndex : 0; }
    // 第九章终了：开启终局地图
    if (fresh && ch.no === 9 && ch.sectionIndex === ch.sectionCount - 1) { openEndgame('九幽已封，太虚幻海由此开启'); return; }
    openChapters(nno, nk);
    if (fresh) setTimeout(() => worldMap.unlockFx(nno, nk), 400);
  },
});

// ---------------- 流程 ----------------
/** 地图节点开局：只玩该章的第 k 小节 */
function startSection(ch, k) {
  const secs = SECTIONS[ch.no - 1];
  startGame({ ...ch, steps: secs[k].steps, sectionIndex: k, sectionCount: secs.length, sectionTitle: secs[k].title });
}

function startGame(ch) {
  initAudio();
  hold.id = null;
  monsters.clear();
  skills.clear();
  fx.clear();
  dialog.clear();
  allies.clear();
  G.chapter = ch;
  G.runFx = {}; G.runCurse = {}; G.boonTaken = []; G.jie = 0; G.thunderT = 4;
  applyTalents();
  G.maxHp = maxHp();
  const rx = RX();
  G.shield = (TS().shield || 0) + rx.shield;
  G.fogCd = 12;
  G.usedDeathless = false;
  G.usedPhoenix = false;
  G.invulT = 0;
  G.regenAcc = 0;
  G.famT = 1;
  skills.dmgBonus = (1 + 0.05 * clearedCount()) * (1 + rx.power);
  skills.cdMul = 1 + rx.cd;
  Object.assign(G, { state: 'play', paused: false, talking: false, qte: false, hitStop: 0, heartT: 0, recentHits: [], repelReady: 0, hp: G.maxHp, kills: 0, combo: 0, time: 0, slowT: 0 });
  fogT = 0;
  fogEl.classList.remove('on');
  setTheme(ch.scene);
  world.setPace(1);
  hud.setHP(G.hp, G.maxHp, G.shield);
  hud.setKills(0);
  hud.showBoss(false);
  hud.showCharge(false);
  hud.setBoss(1, 1);
  hud.setWave(ch.xinmo ? '心魔劫' : ch.tower ? '镇妖塔' : ch.rift ? `幻境 Lv${ch.rift.lv}` : `第${CN_NUM[ch.no]}章`, ch.sectionTitle || ch.name, '');
  for (const id of ['screen-start', 'screen-result', 'worldmap', 'reward', 'endgame', 'bag', 'tower', 'xinmo', 'boon']) document.getElementById(id).classList.add('hidden');
  campaign.start(ch);
}

function gameOver() {
  G.state = 'over';
  world.setPace(0);
  hud.showCharge(false);
  dialog.clear();
  if (G.chapter?.xinmo) { setTimeout(() => xinmoEnd(false), 900); return; }
  setTimeout(() => showResult(false), 900);
}

function showResult(win, loot) {
  const el = document.getElementById('screen-result');
  el.classList.remove('hidden');
  el.querySelector('.result').classList.toggle('win', win);
  const ch = G.chapter;
  const xm = ch?.xinmo;
  const tower = ch?.tower;
  const rift = !tower && !xm && ch?.rift;
  document.getElementById('result-title').textContent = xm ? (win ? '心魔已斩' : '道心失守') : tower ? (win ? '破层而上' : '止步镇妖塔')
    : win ? '幻境破除' : rift ? '迷失幻境' : (heroStyle === 'male' ? '剑客力竭' : '剑仙力竭');
  document.getElementById('result-sub').textContent = xm ? `心魔劫 · 劫境 ${xm} · 渡过 ${loot?.cleared ?? 0}/6 劫${win && loot?.first ? ' · 首次' : ''}` : tower ? `镇妖塔 · 第 ${tower} 层${win && loot?.first ? ' · 首通' : ''}`
    : win ? `${mapName(ch.rift)} Lv${ch.rift.lv}` : `止步于 ${campaign.label} · ${campaign.section}`;
  const t = Math.floor(G.time);
  document.getElementById('result-stats').innerHTML =
    `斩妖：${G.kills}<br>用时：${Math.floor(t / 60)}分${t % 60}秒<br>剩余气血：${Math.max(0, Math.ceil(G.hp))}/${G.maxHp}`;
  const lootEl = document.getElementById('result-loot');
  lootEl.classList.toggle('hidden', !loot && !rift);
  const items = (L) => `${(L.maps || []).map((m) => { const r = rarityOf(m.affixes.length); return `<div class="rl-map"><i style="background:${r.color}">${r.name}</i>${mapName(m)} Lv${m.lv} · ${m.affixes.length} 词缀</div>`; }).join('')}
      ${(L.gear || []).map((g) => { const q = quality(g); return `<div class="rl-map"><i style="background:${q.color}">${q.name}</i>${itemName(g)} · Lv${g.lv}</div>`; }).join('')}
      ${(L.gems || []).map((g) => `<div class="rl-map"><i style="background:${GEM_LV_COLOR[g.lv - 1]}">灵石</i>${gemName(g)}</div>`).join('')}
      ${L.lost ? `<div>行囊已满，${L.lost} 件物品散失</div>` : ''}`;
  if (loot && xm) {
    lootEl.innerHTML = `<div class="rl-mul">${loot.mul > 1 ? `奖励 ×${loot.mul.toFixed(2)}（贪念）` : `渡过 ${loot.cleared} 劫`}</div>
      <div>修为 +${loot.xp}${talents.state.fast ? '（×10 测试加速）' : ''}</div>
      <div>${MAT_NAME} +${loot.mats}</div>${items(loot)}
      ${G.boonTaken.length ? `<div class="rl-boons">本局心念：${G.boonTaken.map((b) => b.name).join('、')}</div>` : ''}`;
  } else if (loot && tower) {
    lootEl.innerHTML = `<div class="rl-mul">${loot.first ? '首通奖励' : '重复挑战奖励'}</div>
      <div>修为 +${loot.xp}${talents.state.fast ? '（×10 测试加速）' : ''}</div>
      <div>${MAT_NAME} +${loot.mats}</div>${items(loot)}`;
  } else if (loot) {
    lootEl.innerHTML = `<div class="rl-mul">奖励倍率 ×${loot.mul.toFixed(2)}</div>
      <div>修为 +${loot.xp}${talents.state.fast ? '（×10 测试加速）' : ''}</div>
      <div>出战法术熟练度 各 +${loot.skillXp}</div>
      <div>心法残页 ×${loot.pages}</div>${items(loot)}`;
  } else if (rift) lootEl.innerHTML = '<div class="rl-mul">幻境崩散，地图已损毁</div>';
  const retry = document.getElementById('btn-retry');
  retry.classList.toggle('hidden', !!rift);
  retry.textContent = tower && win ? `挑战第 ${tower + 1} 层` : xm ? (win ? `挑战劫境 ${xm + 1}` : '再渡此劫') : '再战一次';
  retry.onclick = () => (tower && win ? startTower(tower + 1) : xm ? startXinmo(win ? xm + 1 : xm) : startGame(ch));
  document.getElementById('btn-chapters').textContent = xm ? '返回心魔劫' : tower ? '返回镇妖塔' : rift ? '返回太虚幻海' : '返回章节';
}

/** 获得一张幻境地图（主线掉落） */
const dropEl = document.getElementById('droptoast');
function gainMap(m) {
  const it = inv.add(m);
  const r = rarityOf(m.affixes.length);
  dropEl.textContent = it ? `掉落：${mapName(m)} Lv${m.lv}（${r.name}）` : '行囊已满，幻境地图散失';
  dropEl.style.borderColor = r.color;
  dropEl.classList.remove('show'); void dropEl.offsetWidth; dropEl.classList.add('show');
}

function gainEquip(it) {
  const ok = inv.add(it);
  const q = quality(it);
  dropEl.textContent = ok ? `掉落装备：${itemName(it)}（${q.name}）` : '行囊已满，装备散失';
  dropEl.style.borderColor = q.color;
  dropEl.classList.remove('show'); void dropEl.offsetWidth; dropEl.classList.add('show');
}

function gainGem(g) {
  const ok = inv.add(g);
  dropEl.textContent = ok ? `掉落灵石：${gemName(g)}` : '行囊已满，灵石散失';
  dropEl.style.borderColor = GEM_LV_COLOR[g.lv - 1];
  dropEl.classList.remove('show'); void dropEl.offsetWidth; dropEl.classList.add('show');
}

// ---------------- 心魔劫 ----------------
const boonEl = document.getElementById('boon');
function showBoons(done) {
  G.talking = true;
  hold.id = null;
  lvToast.classList.remove('show');
  const cards = drawBoons(G.boonTaken.map((b) => b.id));
  boonEl.innerHTML = `<div class="xm-boons"><div class="xm-bh">渡过第 ${G.jie} 劫 · ${JIE[G.jie - 1]}</div><div class="xm-bt">心念 · 择其一</div>
    ${cards.map(boonCard).join('')}
    ${G.boonTaken.length ? `<div class="xm-taken">已有：${G.boonTaken.map((b) => b.name).join('、')}</div>` : ''}</div>`;
  boonEl.classList.remove('hidden');
  boonEl.querySelectorAll('[data-boon]').forEach((btn) => btn.addEventListener('click', () => {
    const b = cards[+btn.dataset.boon];
    G.boonTaken.push(b);
    for (const [k, v] of Object.entries(b.fx)) G.runFx[k] = (G.runFx[k] || 0) + v;
    for (const [k, v] of Object.entries(b.curse || {})) G.runCurse[k] = (G.runCurse[k] || 0) + v;
    if (b.fx.shield) G.shield = (G.shield || 0) + b.fx.shield;
    applyTalents();
    if (G.hp > G.maxHp) G.hp = G.maxHp;
    hud.setHP(G.hp, G.maxHp, G.shield);
    boonEl.classList.add('hidden');
    G.talking = false;
    hud.showBanner(b.name, b.cost ? `${b.desc} · 代价：${b.cost}` : b.desc, 1600);
    done();
  }));
}
/** 第四劫：劫雷不分敌我 */
function updateThunder(dt) {
  if (!campaign.cur?.s?.thunder || G.talking) return;
  G.thunderT -= dt;
  if (G.thunderT > 0) return;
  G.thunderT = 5;
  const ms = monsters.list.filter((m) => !m.dead && m.state !== 'enter').sort(() => Math.random() - 0.5).slice(0, 3);
  for (const m of ms) {
    const p = m.root.position.clone();
    skills.bolt(new THREE.Vector3(p.x, 16, p.z - 4), p, 0.14, 2);
    monsters.damage(m, m.maxHp * 0.35, { elem: 'wood', critRate: 0 });
  }
  const hp = hero.root.position.clone();
  skills.bolt(new THREE.Vector3(hp.x + 1, 16, hp.z - 4), hp.clone().setY(1.5), 0.14, 2);
  fx.flash(hp, 0xbfe0ff, 160, 0.3);
  hurt(Math.max(3, Math.round(G.maxHp * 0.06)), hp);
}
const xinmoProg = new XinmoProgress();
function startXinmo(L) {
  xinmoView.close();
  initAudio();
  const mirror = makeMirror(heroStyle, HEROES[heroStyle].name, skills.list.map((d) => d.elem));
  startGame(xinmoChapter(L, mirror, () => G.runCurse || {}));
}
function xinmoEnd(win) {
  const L = G.chapter.xinmo;
  const cleared = win ? 6 : (G.jie || 0);
  const first = win ? xinmoProg.clear(L) : false;
  xinmoProg.state.runs++; xinmoProg.save();
  const mul = 1 + (G.runCurse.reward || 0);
  const loot = xinmoLoot(L, cleared, win, first, mul);
  Object.assign(loot, { cleared, first, mul });
  talents.addXp(heroStyle, loot.xp);
  equip.addMats(loot.mats);
  loot.lost = 0;
  for (const it of [...loot.gems, ...loot.gear]) if (!inv.add(it)) loot.lost++;
  setTimeout(() => showResult(win, loot), win ? 600 : 0);
}

/** 镇妖塔：通关结算 */
function towerWin(f) {
  const first = towerProg.clear(f);
  const loot = towerLoot(f, first);
  loot.first = first;
  talents.addXp(heroStyle, loot.xp);
  equip.addMats(loot.mats);
  loot.lost = 0;
  for (const it of [...loot.gems, ...loot.gear, ...loot.maps]) if (!inv.add(it)) loot.lost++;
  setTimeout(() => showResult(true, loot), 600);
}

/** 破除幻境：结算奖励 */
function riftWin(map) {
  const loot = riftLoot(map);
  talents.addXp(heroStyle, loot.xp);
  for (const d of skills.list) book.addXp(d.id, loot.skillXp);
  book.addPages(loot.pages);
  loot.lost = 0;
  for (const m of loot.maps) if (!inv.add(m)) loot.lost++;
  const bad = map.affixes.filter((a) => AFFIXES[a].bad).length;
  loot.gear = riftEquipDrops(map.lv, loot.mul, bad);
  for (const g of loot.gear) if (!inv.add(g)) loot.lost++;
  const ng = 1 + Math.floor((loot.mul - 1) * 1.5 + Math.random());
  loot.gems = [];
  for (let i = 0; i < ng; i++) loot.gems.push(rollGem(1 + (map.lv >= 4 ? 1 : 0) + (map.lv >= 10 ? 1 : 0) + (Math.random() < 0.15 ? 1 : 0)));
  for (const g of loot.gems) if (!inv.add(g)) loot.lost++;
  setTimeout(() => showResult(true, loot), 600);
}

// ---------------- 剧情地图 ----------------
const mapEl = document.getElementById('worldmap');
const worldMap = new WorldMap(mapEl, {
  isCleared: nodeCleared,
  isUnlocked: nodeUnlocked,
  onStart: (ch, k) => startSection(ch, k),
  heroChar: () => HEROES[heroStyle].short,
});
function openChapters(no, k) {
  document.getElementById('screen-start').classList.add('hidden');
  document.getElementById('screen-result').classList.add('hidden');
  mapEl.querySelector('.wm-bonus').textContent = `已通关 ${clearedCount()} 章 · 伤害 +${clearedCount() * 5}% · 气血 ${maxHp(riftFx(null))}`;
  egEl.classList.add('hidden');
  refreshEndgameEntry();
  mapEl.querySelector('[data-act=unlock]').textContent = progress.unlockAll ? '解锁全部：开' : '解锁全部：关';
  worldMap.open(no, k);
}
mapEl.querySelector('[data-act=back]').addEventListener('click', () => { worldMap.close(); document.getElementById('screen-start').classList.remove('hidden'); G.state = 'title'; });
mapEl.querySelector('[data-act=unlock]').addEventListener('click', () => { progress.unlockAll = !progress.unlockAll; saveProgress(); openChapters(); });
mapEl.querySelector('[data-act=reset]').addEventListener('click', () => { progress.cleared = []; progress.nodes = []; saveProgress(); openChapters(); });
mapEl.querySelector('[data-act=endgame]').addEventListener('click', () => {
  if (endgameOpen()) { openEndgame(); return; }
  const sheet = mapEl.querySelector('.wm-sheet');
  sheet.innerHTML = `<div class="wm-card panel" style="--cc:#7a3aa8"><button class="sp-x" data-act="sheet-close">✕</button>
    <div class="wm-ch">终局玩法</div><div class="wm-sec">太虚幻海 · 未开启</div>
    <div class="wm-teaser">通关第九章「九幽血战，一剑封魔」后开启。<br>第五章起，首领会掉落<b>幻境地图</b>，可先收进行囊。</div></div>`;
  sheet.classList.remove('hidden');
});
document.getElementById('btn-start').addEventListener('click', () => { initAudio(); openChapters(); });
document.getElementById('btn-chapters').addEventListener('click', () => {
  if (G.chapter?.xinmo) { document.getElementById('screen-result').classList.add('hidden'); G.state = 'title'; xinmoView.open(G.chapter.xinmo); return; }
  if (G.chapter?.tower) { document.getElementById('screen-result').classList.add('hidden'); G.state = 'title'; towerView.open(G.chapter.tower); return; }
  if (G.chapter?.rift) { document.getElementById('screen-result').classList.add('hidden'); openEndgame(); return; }
  openChapters(G.chapter?.no, G.chapter?.sectionIndex);
});

// ---------------- 终局：太虚幻海 / 行囊 ----------------
const egEl = document.getElementById('endgame');
const bagEl = document.getElementById('bag');
egEl.querySelector('.eg-top').innerHTML = endgameArt();
const enterRift = (it) => {
  if (!inv.remove(it.uid)) return;
  bagEl.classList.add('hidden');
  initAudio();
  startGame(riftChapter(it));
};
const bagExtra = () => ` · 装备 <b>${inv.list('equip').length}</b> · 灵石 <b>${inv.list('gem').length}</b> · ${MAT_NAME} <b>${equip.mats}</b>`;
const egBag = new BagView(egEl, inv, { canEnter: () => true, onEnter: enterRift, pages: () => book.state.pages, extra: bagExtra });
const bagView = new BagView(bagEl, inv, { canEnter: endgameOpen, onEnter: enterRift, pages: () => book.state.pages, extra: bagExtra });
// 镇妖塔
const towerProg = new TowerProgress();
const towerView = new TowerView(document.getElementById('tower'), towerProg, {
  onStart: (f) => startTower(f),
  onBack: () => { towerView.close(); openEndgame(); },
  test: (act) => { if (act === 't-up') towerProg.state.best += 10; if (act === 't-reset') towerProg.state.best = 0; towerProg.save(); },
});
function startTower(f) {
  towerView.close();
  initAudio();
  startGame(towerChapter(f));
}
egEl.querySelector('[data-act=tower]').addEventListener('click', () => { egEl.classList.add('hidden'); towerView.open(); });
const xinmoView = new XinmoView(document.getElementById('xinmo'), xinmoProg, {
  onStart: (L) => startXinmo(L),
  onBack: () => { xinmoView.close(); openEndgame(); },
  test: (act) => { if (act === 't-up') xinmoProg.state.best += 3; if (act === 't-reset') xinmoProg.state.best = 0; xinmoProg.save(); },
});
egEl.querySelector('[data-act=xinmo]').addEventListener('click', () => { egEl.classList.add('hidden'); xinmoView.open(); });

function openEndgame(msg) {
  G.state = 'title';
  for (const id of ['screen-start', 'screen-result', 'worldmap']) document.getElementById(id).classList.add('hidden');
  egBag.closeSheet();
  egBag.render();
  egEl.classList.remove('hidden');
  if (msg) hud.showBanner('太虚幻海', msg, 2600);
}
egEl.querySelector('[data-act=back]').addEventListener('click', () => { egEl.classList.add('hidden'); document.getElementById('screen-start').classList.remove('hidden'); });
egEl.querySelector('[data-act=chapters]').addEventListener('click', () => { egEl.classList.add('hidden'); openChapters(); });
egEl.querySelector('[data-act=rift]').addEventListener('click', () => {
  const first = egEl.querySelector('.eg-card');
  if (first) { first.scrollIntoView({ behavior: 'smooth', block: 'center' }); first.classList.remove('eg-hl'); void first.offsetWidth; first.classList.add('eg-hl'); }
  else egEl.querySelector('.eg-empty')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
});
egEl.querySelector('[data-act=give]').addEventListener('click', () => {
  for (let i = 0; i < 3; i++) inv.add(rollMap(1 + Math.floor(Math.random() * 5)));
  egBag.render();
});
egEl.querySelector('[data-act=clear]').addEventListener('click', (e) => {
  if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = '确认清空'; return; }
  delete e.target.dataset.sure; e.target.textContent = '清空行囊';
  inv.clear(); egBag.render();
});
bagEl.querySelector('[data-act=back]').addEventListener('click', () => bagEl.classList.add('hidden'));
document.getElementById('btn-bag').addEventListener('click', () => { bagView.closeSheet(); bagView.render(); bagEl.classList.remove('hidden'); });
function refreshEndgameEntry() { mapEl.querySelector('[data-act=endgame]').classList.toggle('lock', !endgameOpen()); }

// ---------------- 设置 ----------------
const settingsEl = document.getElementById('settings');
function openSettings() {
  if (G.state !== 'play') return;
  G.paused = true;
  settingsEl.classList.remove('hidden');
}
function applyHand(v) {
  app.classList.toggle('mirror', v === 'right');
  wheel.setMirror(v === 'right');
  document.querySelectorAll('#seg-hand button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  try { localStorage.setItem('ssfml.hand', v); } catch { /* 忽略 */ }
}
document.getElementById('btn-settings').addEventListener('click', openSettings);
document.getElementById('btn-quit').addEventListener('click', () => {
  settingsEl.classList.add('hidden');
  G.paused = false;
  G.state = 'over';
  monsters.clear(); skills.clear(); dialog.clear(); allies.clear();
  hud.showBoss(false); hud.showCharge(false);
  if (G.chapter?.xinmo) { G.state = 'title'; xinmoView.open(G.chapter.xinmo); } else if (G.chapter?.tower) { G.state = 'title'; towerView.open(G.chapter.tower); } else if (G.chapter?.rift) openEndgame();
  else openChapters(G.chapter?.no, G.chapter?.sectionIndex);
});

const talentPage = new TalentPage(document.getElementById('talentpage'), talents);
talentPage.heroName = () => HEROES[heroStyle].name;
let talentFromGame = false;
talentPage.onClose = () => {
  applyTalents();
  updateHeroPanel();
  document.querySelectorAll('.hc-lv').forEach((el, i) => { el.textContent = 'Lv' + talents.hero(Object.keys(HEROES)[i]).lv; });
  if (talentFromGame) { G.paused = false; talentFromGame = false; }
};
document.getElementById('btn-talents').addEventListener('click', () => talentPage.open(heroStyle));
document.getElementById('btn-talents-game').addEventListener('click', () => {
  settingsEl.classList.add('hidden');
  talentFromGame = true;
  talentPage.open(heroStyle);
});

// ---------------- 装备 ----------------
equip.onChange = (style) => {
  if (style !== heroStyle) return;
  hero.applyLook(equip.looks(style));
  applyTalents();
};
let equipFromGame = false;
const equipPage = new EquipPage(document.getElementById('equippage'), equip, {
  style: () => heroStyle,
  heroName: () => HEROES[heroStyle].name,
  onOpen: () => { G.showcase = true; app.classList.add('showcase'); },
  onClose: () => {
    G.showcase = false;
    app.classList.remove('showcase');
    applyTalents();
    if (equipFromGame) { equipFromGame = false; settingsEl.classList.remove('hidden'); }
  },
  test: (act) => {
    if (act === 't-gear') for (let i = 0; i < 10; i++) inv.add(rollEquip({ lv: 10 + Math.floor(Math.random() * 10), qw: [30, 35, 25, 10], setChance: 0.1 }));
    if (act === 't-set') { const id = SET_IDS[Math.floor(Math.random() * SET_IDS.length)]; for (const s of SLOTS) inv.add(rollEquip({ lv: 15, slot: s.id, set: id })); }
    if (act === 't-mat') equip.addMats(500);
  },
});
document.getElementById('btn-equip').addEventListener('click', () => equipPage.open());
document.getElementById('btn-equip-game').addEventListener('click', () => { settingsEl.classList.add('hidden'); equipFromGame = true; equipPage.open(); });

const skillPage = new SkillPage(document.getElementById('skillpage'), book, inv);
let pageFromGame = false;
skillPage.onClose = () => {
  skills.refresh();
  wheel.setSkills(skills.list);
  if (pageFromGame) { G.paused = false; pageFromGame = false; }
};
document.getElementById('btn-skills').addEventListener('click', () => skillPage.open(heroStyle));
document.getElementById('btn-skills-game').addEventListener('click', () => {
  settingsEl.classList.add('hidden');
  pageFromGame = true;
  skillPage.open(heroStyle);
});
document.getElementById('btn-close-settings').addEventListener('click', () => { settingsEl.classList.add('hidden'); G.paused = false; });
document.querySelectorAll('#seg-hand button').forEach((b) => b.addEventListener('click', () => applyHand(b.dataset.v)));
let savedHand = 'left';
try { savedHand = localStorage.getItem('ssfml.hand') || 'left'; } catch { /* 忽略 */ }
applyHand(savedHand);
function applySound(v) {
  setSound(v === 'on');
  document.querySelectorAll('#seg-sound button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  try { localStorage.setItem('ssfml.sound', v); } catch { /* 忽略 */ }
}
document.querySelectorAll('#seg-sound button').forEach((b) => b.addEventListener('click', () => { initAudio(); applySound(b.dataset.v); }));
let savedSound = 'on';
try { savedSound = localStorage.getItem('ssfml.sound') || 'on'; } catch { /* 忽略 */ }
applySound(savedSound);

// ---------------- 剑灵（天赋）：环绕剑客，定时出击 ----------------
const FAMILIAR_DEF = { id: 'familiar', elem: 'metal' };
function updateFamiliar(dt) {
  const a = G.time * 2.5;
  const c = hero.root.position;
  fx.glow.emit(_t.set(c.x + Math.cos(a) * 1.6, 2.6 + Math.sin(a * 2) * 0.3, c.z + Math.sin(a) * 1.2), _t2.set(0, 0, 0), { color: 0x9ff4ff, life: 0.35, size: 0.7, alpha: 0.9 });
  G.famT -= dt;
  if (G.famT > 0) return;
  G.famT = 1.4;
  const ms = monsters.list.filter((m) => !m.dead && m.state !== 'enter' && m.root.position.z > -24);
  if (!ms.length) return;
  ms.sort((x, y) => y.root.position.z - x.root.position.z);
  const tgt = ms[0];
  const from = _t.set(c.x + Math.cos(a) * 1.6, 2.6, c.z + Math.sin(a) * 1.2).clone();
  skills.lob(from, tgt.center(new THREE.Vector3()), 0x9ff4ff, 0.35, 0.25, 0.4, (q) => skills.explosion(q.setY(0), 1.0, 40 * skills.dmgBonus, FAMILIAR_DEF, { crit: 0.1 }, { sparks: 10, shake: 0 }));
}

// ---------------- 主循环 ----------------
const VIEW = params.get('view');
const VIEW_ANG = +(params.get('ang') || 0);
const clock = new THREE.Clock();
let elapsed = 0;
const _t = new THREE.Vector3();
const _t2 = new THREE.Vector3();
function frame() {
  requestAnimationFrame(frame);
  const raw = Math.min(clock.getDelta(), 0.05);
  let dt = raw;
  if (G.paused || G.talking) dt = 0;
  if (G.qte) dt *= 0.25;
  if (G.slowT > 0) { G.slowT -= dt; dt *= 0.3; }
  if (G.hitStop > 0) { G.hitStop -= dt; dt *= 0.08; }
  if (G.state === 'play' && dt > 0 && G.hp < G.maxHp * 0.35) {
    G.heartT = (G.heartT || 0) - dt;
    if (G.heartT <= 0) { G.heartT = 1; sfx('heart'); }
  }
  if (G.barrierT > 0) {
    G.barrierT -= dt;
    if (G.barrierT <= 0) barrier.material.color.set(0x8fe0ff);
  }
  if (fogT > 0) { fogT -= dt; if (fogT <= 0) fogEl.classList.remove('on'); }
  elapsed += dt;
  G.dt = dt;

  world.update(G.talking ? raw * 0.3 : dt, elapsed);
  hero.update(G.talking ? raw : dt);
  const scroll = world.playScroll;
  if (G.state === 'play' && dt > 0) {
    G.time += dt;
    const t = TS();
    if (G.invulT > 0) G.invulT -= dt;
    skills.lowHp = G.hp < G.maxHp * 0.5;
    if (t.regen && G.hp < G.maxHp) {
      G.regenAcc += t.regen * dt;
      if (G.regenAcc >= 1) { const n = Math.floor(G.regenAcc); G.regenAcc -= n; G.hp = Math.min(G.maxHp, G.hp + n); hud.setHP(G.hp, G.maxHp, G.shield); }
    }
    if (t.familiar) updateFamiliar(dt);
    const rx = RX();
    if (rx.regen && G.hp < G.maxHp) {
      G.regenAcc += rx.regen * dt;
      if (G.regenAcc >= 1) { const n = Math.floor(G.regenAcc); G.regenAcc -= n; G.hp = Math.min(G.maxHp, G.hp + n); hud.setHP(G.hp, G.maxHp, G.shield); }
    }
    // 迷障词缀：周期性幻雾
    if (rx.fog && !G.talking) {
      G.fogCd -= dt;
      if (G.fogCd <= 0) { G.fogCd = 16 + Math.random() * 6; fogT = 4; fogEl.classList.add('on'); }
    }
    campaign.update(dt);
    updateThunder(dt);
    updateAuto(dt);
    if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
  }
  if (G.state !== 'title') {
    monsters.update(dt, scroll, hero);
    skills.update(dt, scroll);
  }
  allies.update(G.talking ? raw : dt, G.state === 'play' && dt > 0, heal);
  dialog.update(raw);
  if (dt > 0 && Math.random() < 0.7) {
    const p = hero.root.position;
    fx.glow.emit(_t.set(p.x + (Math.random() - 0.5) * 0.4, hero.bob.position.y - 0.1, p.z + 1.6), _t2.set((Math.random() - 0.5) * 0.4, 0.2, 2.5),
      { color: hero.trailColor, life: 0.6, size: 0.35, alpha: 0.9 });
  }
  fx.update(dt, scroll);
  barrier.material.opacity = 0.35 + Math.sin(elapsed * 3) * 0.12;

  hud.setProgress(campaign.progress());
  hud.setYaoqi(monsters.totalWn(), 24);
  updateHold(elapsed);
  wheel.updateCd(skills.cd, skills.cdMax, skills.locked);

  if (G.showcase) {
    // 装备界面：镜头转到角色正面，缓慢摆动
    const a = Math.sin(elapsed * 0.35) * 0.45 + (-0.5);
    const hp = hero.root.position;
    const cy = hero.bob.position.y * hero.root.scale.y + 2; // 角色身体中部
    const D = 15;
    camera.position.set(hp.x + Math.sin(a) * D, cy + 1, hp.z - Math.cos(a) * D);
    camera.lookAt(hp.x, cy - (4.8), hp.z);
  } else if (VIEW) {
    const a = elapsed * 0.4 + VIEW_ANG;
    camera.position.set(Math.sin(a) * 5.5, 3.2, HERO_Z + Math.cos(a) * 5.5);
    camera.lookAt(0, 2.0, HERO_Z);
  } else {
    camera.position.copy(CAM_POS).add(fx.shakeOffset);
    camera.lookAt(_t.copy(CAM_LOOK).add(fx.shakeOffset));
  }
  renderer.render(scene, camera);
}
frame();

// 调试入口
window.__game = {
  renderer, book, skillPage, skillIcon, G, monsters, skills, campaign, dialog, allies, progress, CHAPTERS, inv, equip, equipPage, towerProg, towerView, startTower, xinmoProg, xinmoView, startXinmo, rollMap, riftChapter, openEndgame, startSection, worldMap, talents, talentPage,
  get hero() { return hero; }, setHero, setTheme, get world() { return world; }, startGame, camera,
};
