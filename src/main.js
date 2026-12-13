// 蜀山封魔录 · demo 主循环
import * as THREE from 'three';
import { World, THEMES } from './world.js';
import { Hero, HEROES } from './hero.js';
import { FX } from './fx.js';
import { ringTexture } from './toon.js';
import { MonsterManager, HERO_Z, DEF_LINE, SPAWN_Z, LANE } from './monsters.js';
import { SkillSystem } from './skills.js';
import { SkillBook } from './skillbook.js';
import { SkillPage } from './skillpage.js';
import { skillIcon } from './icons.js';
import { LEVEL_NAMES, ELEMENTS } from './skilldefs.js';
import { SkillWheel, HUD } from './ui.js';
import { initAudio, play as sfx, setSound } from './sfx.js';

const WAVES = [
  { name: '山门妖踪', sub: '小妖近身会连续抓挠，见红色叹号速斩', dur: 18, rate: 0.82, pack: 0.15, mix: { imp: 1 } },
  { name: '幽魂夜行', sub: '幽魂会远程放妖弹，点击可击碎', dur: 22, rate: 0.74, pack: 0.2, mix: { imp: 0.65, wisp: 0.35 } },
  { name: '山魈拦路', sub: '山魈威能高、出手重，优先斩杀', dur: 24, rate: 0.9, pack: 0.2, mix: { imp: 0.58, wisp: 0.22, brute: 0.2 } },
  { name: '群魔乱舞', sub: '妖气冲天，稳住心神', dur: 24, rate: 0.82, pack: 0.22, mix: { imp: 0.55, wisp: 0.25, brute: 0.2 } },
  { name: '镇山魔君', sub: '魔君蓄力时集火打断！', boss: true },
];
const HERO_MAX_HP = 120;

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

const params0 = new URLSearchParams(location.search);
let theme = 'clouds';
try { theme = localStorage.getItem('ssfml.scene') || 'clouds'; } catch { /* 忽略 */ }
if (params0.get('scene')) theme = params0.get('scene');
if (!THEMES[theme]) theme = 'clouds';
let world = new World(scene, theme);
const params = new URLSearchParams(location.search);
let heroStyle = 'female';
try { heroStyle = localStorage.getItem('ssfml.hero') || 'female'; } catch { /* 忽略 */ }
if (params.get('hero')) heroStyle = params.get('hero');
if (!HEROES[heroStyle]) heroStyle = 'female';
let hero = null;
const fx = new FX(scene, camera, document.getElementById('dmg-layer'));
const monsters = new MonsterManager(scene, fx, camera);
const book = new SkillBook();
const skills = new SkillSystem(scene, fx, monsters, null, book);
// 回春、汲取等回复气血
skills.onHeal = (n) => {
  if (G.state !== 'play' || n <= 0 || G.hp >= HERO_MAX_HP) return;
  G.hp = Math.min(HERO_MAX_HP, G.hp + n);
  hud.setHP(G.hp, HERO_MAX_HP);
  fx.number(hero.getChestPos(new THREE.Vector3()).setY(3).add(new THREE.Vector3((Math.random() - 0.5) * 1.5, 0, 0)), '+' + n, 'heal');
};
// 境界提升提示
const lvToast = document.getElementById('lvtoast');
book.onLevel = (def, lv) => {
  lvToast.textContent = `${def.name} · ${LEVEL_NAMES[lv - 1]}！${lv < 6 ? '已解锁新感悟（暂停 → 技能配置）' : '突破通神'}`;
  lvToast.classList.remove('show');
  void lvToast.offsetWidth;
  lvToast.classList.add('show');
};

/** 切换角色：替换场景中的模型并刷新头像 */
function setHero(style) {
  if (hero) scene.remove(hero.root);
  heroStyle = style;
  hero = new Hero(style);
  hero.root.position.set(0, 0, HERO_Z);
  hero.root.scale.setScalar(1.15);
  scene.add(hero.root);
  hero.shadow.visible = !world.flying;
  skills.setHero(hero);
  wheel?.setSkills(skills.list);
  const info = HEROES[style];
  document.querySelector('#hero-panel .name').textContent = info.name;
  document.querySelector('#hero-panel .portrait span').textContent = info.short;
  document.querySelector('#hero-panel .portrait').style.setProperty('--hc', info.color);
  document.querySelectorAll('.hero-card').forEach((b) => b.classList.toggle('on', b.dataset.h === style));
  try { localStorage.setItem('ssfml.hero', style); } catch { /* 忽略 */ }
}
const selEl = document.getElementById('hero-select');
selEl.innerHTML = Object.entries(HEROES).map(([k, h]) => `
  <button class="hero-card" data-h="${k}" style="--hc:${h.color}">
    <span class="hc-ava">${h.short}</span><b>${h.name}</b><small>${h.desc}</small>
  </button>`).join('');
selEl.querySelectorAll('.hero-card').forEach((b) => b.addEventListener('click', () => setHero(b.dataset.h)));
let wheel = null;
setHero(heroStyle);

/** 切换场景版本 */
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
  document.querySelectorAll('.scene-btn').forEach((b) => b.classList.toggle('on', b.dataset.s === name));
  try { localStorage.setItem('ssfml.scene', name); } catch { /* 忽略 */ }
}
document.querySelectorAll('.scene-select').forEach((el) => {
  el.innerHTML = Object.entries(THEMES).map(([k, t]) => `<button class="scene-btn" data-s="${k}" title="${t.desc}">${t.name}</button>`).join('');
});
document.querySelectorAll('.scene-btn').forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.s)));
monsters.setFlying(world.flying);
document.querySelectorAll('.scene-btn').forEach((b) => b.classList.toggle('on', b.dataset.s === theme));
const hud = new HUD();
wheel = new SkillWheel(document.getElementById('wheel'), skills.list, (i) => { skills.current = i; });

// 防线（剑气结界）
const barrier = new THREE.Mesh(
  new THREE.PlaneGeometry(11, 0.5),
  new THREE.MeshBasicMaterial({ color: 0x8fe0ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }),
);
barrier.rotation.x = -Math.PI / 2;
barrier.position.set(0, 0.06, DEF_LINE + 0.3);
scene.add(barrier);

// ---------------- 状态 ----------------
const G = {
  state: 'title', // title | play | over
  paused: false,
  hp: HERO_MAX_HP,
  wave: 0,
  waveT: 0,
  spawnT: 0,
  waveDone: false,
  clearT: 0,
  kills: 0,
  combo: 0,
  comboT: 0,
  time: 0,
  timeScale: 1,
  slowT: 0,
  progress: 0,
  warnT: 0,
};
const PROG_TOTAL = WAVES.filter((w) => !w.boss).reduce((s, w) => s + w.dur, 0);

function resize() {
  const w = app.clientWidth, h = app.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // 保证剑客所在深度横向可见约 15 个单位
  const dist = CAM_POS.distanceTo(new THREE.Vector3(0, 0, HERO_Z - 4));
  const halfW = 6.0;
  const hf = Math.atan(halfW / dist);
  let vf = 2 * Math.atan(Math.tan(hf) / camera.aspect);
  vf = Math.min(vf, THREE.MathUtils.degToRad(78));
  camera.fov = THREE.MathUtils.radToDeg(vf);
  camera.updateProjectionMatrix();
  fx.setScale(renderer.domElement.height / (2 * Math.tan(vf / 2)));
}
window.addEventListener('resize', resize);
resize();

// ---------------- 输入 ----------------
const ray = new THREE.Raycaster();
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const ndc = new THREE.Vector2();
const tapPoint = new THREE.Vector3();

// 按住持续施法：手指按住期间，法术一冷却完就对手指位置再次释放；拖动可移动瞄准点
const hold = { id: null, x: 0, y: 0 };
const aim = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({ map: ringTexture(), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }),
);
aim.rotation.x = -Math.PI / 2;
aim.renderOrder = 4;
aim.visible = false;
scene.add(aim);

function groundAt(clientX, clientY, out) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (!ray.ray.intersectPlane(ground, out)) return null;
  out.z = Math.min(out.z, DEF_LINE + 0.5);
  out.x = THREE.MathUtils.clamp(out.x, -9, 9);
  return out;
}

function tryCast(point, feedback) {
  if (skills.cast(point)) {
    wheel.pulse(skills.current);
    return true;
  }
  if (feedback) {
    fx.number(point.clone().setY(0.5), '冷却中', 'cool');
    fx.ring(point, { color: 0x888888, from: 0.3, to: 1.0, life: 0.25, opacity: 0.6 });
  }
  return false;
}

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (G.state !== 'play' || G.paused) return;
  hold.id = e.pointerId;
  hold.x = e.clientX;
  hold.y = e.clientY;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* 忽略 */ }
  if (groundAt(e.clientX, e.clientY, tapPoint)) tryCast(tapPoint, false);
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== hold.id) return;
  hold.x = e.clientX;
  hold.y = e.clientY;
});
const release = (e) => { if (e.pointerId === hold.id) hold.id = null; };
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('lostpointercapture', release);

/** 每帧：按住时自动连发，并显示瞄准圈 */
function updateHold(t) {
  const active = hold.id !== null && G.state === 'play' && !G.paused;
  aim.visible = active;
  if (!active) return;
  if (!groundAt(hold.x, hold.y, tapPoint)) return;
  const s = skills.list[skills.current];
  aim.position.set(tapPoint.x, 0.09, tapPoint.z);
  aim.scale.setScalar(1.8 + Math.sin(t * 10) * 0.15);
  aim.material.color.set(ELEMENTS[s.elem].color);
  aim.material.opacity = skills.ready() ? 1 : 0.55;
  if (skills.ready()) tryCast(tapPoint, false);
}
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') openSettings(); });

// ---------------- 事件 ----------------
/**
 * 剑客受伤：顿帧、后仰击退、爪痕、闪红、面板抖动、残影血条、音效、震动
 * @param {number} dmg
 * @param {THREE.Vector3} [from] 攻击来源（用于爪痕位置）
 */
function hurt(dmg, from) {
  if (G.state !== 'play') return;
  if (skills.guardT > 0) dmg = Math.max(1, Math.round(dmg * 0.5)); // 护体减伤
  const big = dmg >= 9;
  G.hp -= dmg;
  G.hitStop = big ? 0.12 : 0.06; // 顿帧
  hero.hit(big ? 1.6 : 0.8);
  const chest = hero.getChestPos(new THREE.Vector3());
  const at = from ? chest.clone().lerp(from, 0.25).setY(chest.y) : chest;
  fx.slash(at, { color: big ? 0xff2020 : 0xff5040, n: big ? 4 : 3, size: big ? 2.2 : 1.5 });
  fx.spark(at, big ? 24 : 12, { color: 0xff4a3a, speed: big ? 8 : 5, size: 0.4, up: 1, gravity: 6 });
  fx.shake(big ? 0.85 : 0.45);
  fx.number(chest.clone().setY(3.2), '-' + dmg, big ? 'hurt heavy' : 'hurt');
  hud.flash(big ? 'rgba(255,0,0,0.75)' : 'rgba(255,30,30,0.5)');
  hud.hurtShake(big);
  hud.setHP(G.hp, HERO_MAX_HP);
  barrier.material.color.set(0xff4040);
  G.barrierT = 0.3;
  sfx(big ? 'hurtBig' : 'hurt');
  navigator.vibrate?.(big ? [40, 30, 60] : 30);
  if (G.hp <= 0) { gameOver(false); return; }
  // 剑气反震：3 秒内被打 4 下，自动震开身边魔怪（冷却 10 秒）
  G.recentHits = (G.recentHits || []).filter((t) => G.time - t < 3);
  G.recentHits.push(G.time);
  if (G.recentHits.length >= 4 && G.time >= (G.repelReady || 0)) {
    G.recentHits = [];
    G.repelReady = G.time + 10;
    setTimeout(repel, 150);
  }
}

function repel() {
  if (G.state !== 'play') return;
  const c = new THREE.Vector3(0, 0.3, HERO_Z);
  fx.ring(c, { color: 0x9fe8ff, from: 1, to: 16, life: 0.5 });
  fx.ring(c, { color: 0xffffff, from: 0.5, to: 10, life: 0.35 });
  fx.spark(c.clone().setY(1.5), 60, { color: 0xbff4ff, speed: 14, size: 0.6, up: 1, drag: 3 });
  fx.flash(c, 0xbfe8ff, 120, 0.3);
  fx.shake(0.7);
  fx.number(c.clone().setY(4), '剑气反震', 'warn big');
  sfx('hurtBig');
  for (const m of monsters.inRadius(c, 6)) {
    if (m.type === 'boss') continue;
    monsters.damage(m, 60, { kind: 'sword', knock: new THREE.Vector3((m.root.position.x) * 0.8, 0, -9) });
    m.atkPhase = null;
    monsters.showAlert(m, false);
  }
}

monsters.on('melee', (m) => hurt(m.dmg, m.root.position));
monsters.on('windup', () => sfx('warn'));
monsters.on('shotHit', (s) => {
  if (s.big) {
    fx.spark(s.pos, 60, { color: 0xc060ff, speed: 10, size: 0.7 });
    fx.ring(new THREE.Vector3(0, 0, HERO_Z), { color: 0xb040ff, from: 1, to: 8, life: 0.5 });
  } else fx.spark(s.pos, 14, { color: 0xe080ff, speed: 5, size: 0.4 });
  hurt(s.dmg, s.pos);
});
monsters.on('kill', (m) => {
  if (m.lastSrc) book.addXp(m.lastSrc, 2); // 斩杀额外熟练度
  if (m.type === 'boss') { victory(); return; }
  G.kills++;
  G.combo++;
  G.comboT = 1.6;
  hud.setKills(G.kills);
  hud.showCombo(G.combo);
});
monsters.on('bossArrive', (m) => {
  hud.showBoss(true, m.def.name);
  hud.setBoss(m.hp, m.maxHp);
  fx.shake(0.8);
  fx.ring(new THREE.Vector3(0, 0, m.root.position.z), { color: 0xa040ff, from: 2, to: 16, life: 0.8 });
});
monsters.on('bossEnrage', () => hud.showBanner('魔君化金', '五行转为金，火可克之！', 2000));
monsters.on('chargeStart', () => { hud.showCharge(true); G.warnT = 0; });
monsters.on('chargeTick', (m, t, b) => {
  hud.setCharge(t, b);
  G.warnT -= G.dt;
  if (G.warnT <= 0) {
    G.warnT = 0.4;
    fx.ring(new THREE.Vector3(0, 0, HERO_Z), { color: 0xff3040, from: 4.5, to: 1.5, life: 0.4, opacity: 0.8 });
  }
});
monsters.on('chargeEnd', (m, broken) => {
  hud.showCharge(false);
  if (broken) monsters.damage(m, 150, { kind: 'big', critRate: 0 });
});
monsters.on('damage', (m) => { if (m.type === 'boss') hud.setBoss(m.hp, m.maxHp); });

// ---------------- 流程 ----------------
function startWave(i) {
  G.wave = i;
  G.waveT = 0;
  G.spawnT = 1.2;
  G.waveDone = false;
  G.raided = !!WAVES[i].boss;
  G.clearT = 0;
  const w = WAVES[i];
  hud.setWave(i + 1, WAVES.length, w.boss ? '首领：' + w.name : w.name);
  if (w.boss) {
    world.setPace(0.18);
    hud.showBanner('首领 · ' + w.name, w.sub, 2600);
    setTimeout(() => { if (G.state === 'play') monsters.spawn('boss', 0, -40); }, 1500);
  } else {
    world.setPace(1);
    world.spawnPailou();
    hud.showBanner(`第${'一二三四五六七八九十'[i]}波 · ${w.name}`, w.sub);
  }
}

function pickType(mix) {
  let r = Math.random();
  for (const [k, v] of Object.entries(mix)) { r -= v; if (r <= 0) return k; }
  return Object.keys(mix)[0];
}

function updateWaves(dt) {
  const w = WAVES[G.wave];
  G.waveT += dt;
  if (w.boss) return;
  // 波次中段：妖群突袭——一圈小妖在近处现身齐扑，保证每波都有贴身压力
  if (!G.raided && G.waveT > w.dur * 0.55) {
    G.raided = true;
    const n = 5 + Math.round(G.wave * 1.5);
    hud.showBanner('妖群突袭', '近身的小妖会连续抓挠，用火球清场！', 1500);
    for (let j = 0; j < n; j++) {
      const a = (j / (n - 1) - 0.5) * 2.2;
      monsters.spawn('imp', Math.sin(a) * LANE, -13 - Math.cos(a) * 3, { hpMul: 1 + G.wave * 0.1 });
    }
  }
  if (G.waveT < w.dur) {
    G.progress = (WAVES.slice(0, G.wave).reduce((s, x) => s + (x.dur || 0), 0) + G.waveT) / PROG_TOTAL;
    G.spawnT -= dt;
    // 同屏上限：保证手机帧率，也避免堆怪到无法挽回
    if (G.spawnT <= 0 && monsters.list.filter((m) => !m.dead).length >= 30) G.spawnT = 0.3;
    if (G.spawnT <= 0) {
      // 后半程刷怪加快
      const k = G.waveT / w.dur;
      G.spawnT = w.rate * (1.15 - k * 0.35) * (0.7 + Math.random() * 0.6);
      const mods = { hpMul: 1 + G.wave * 0.1 };
      if (Math.random() < (w.pack || 0)) {
        // 妖群：一排小妖同时扑来，逼玩家用范围法术
        const n = 3 + Math.floor(Math.random() * 3);
        const cx = (Math.random() * 2 - 1) * (LANE - 2);
        for (let j = 0; j < n; j++) {
          monsters.spawn('imp', THREE.MathUtils.clamp(cx + (j - (n - 1) / 2) * 1.3, -LANE, LANE), SPAWN_Z + Math.abs(j - (n - 1) / 2) * 0.8, mods);
        }
      } else {
        const n = Math.random() < 0.2 + G.wave * 0.1 ? 2 : 1;
        for (let j = 0; j < n; j++) {
          monsters.spawn(pickType(w.mix), (Math.random() * 2 - 1) * LANE, SPAWN_Z + Math.random() * 4, mods);
        }
      }
    }
  } else {
    // 等待清场（最多 6 秒）
    G.clearT += dt;
    const alive = monsters.list.filter((m) => !m.dead).length;
    if (alive === 0 || G.clearT > 6) {
      if (G.wave + 1 < WAVES.length) {
        // 波次间回气：清场多回一些
        const heal = alive === 0 ? 25 : 15;
        if (G.hp < HERO_MAX_HP) {
          G.hp = Math.min(HERO_MAX_HP, G.hp + heal);
          hud.setHP(G.hp, HERO_MAX_HP);
          fx.number(hero.getChestPos(new THREE.Vector3()).setY(3.2), '+' + heal, 'heal');
        }
        startWave(G.wave + 1);
      }
    }
  }
}

function startGame() {
  hold.id = null;
  monsters.clear();
  skills.clear();
  fx.clear();
  Object.assign(G, { state: 'play', paused: false, hitStop: 0, heartT: 0, recentHits: [], repelReady: 0, hp: HERO_MAX_HP, kills: 0, combo: 0, time: 0, timeScale: 1, slowT: 0, progress: 0 });
  hud.setHP(G.hp, HERO_MAX_HP);
  hud.setKills(0);
  hud.showBoss(false);
  hud.showCharge(false);
  hud.setBoss(1, 1);
  document.getElementById('screen-start').classList.add('hidden');
  document.getElementById('screen-result').classList.add('hidden');
  startWave(0);
}

function gameOver() {
  G.state = 'over';
  world.setPace(0);
  hud.showCharge(false);
  setTimeout(() => showResult(false), 900);
}

function victory() {
  G.state = 'over';
  G.slowT = 1.6;
  hud.showCharge(false);
  hud.showBoss(false);
  fx.shake(1);
  hud.showBanner('封魔成功', '魔君已伏诛', 2400);
  setTimeout(() => showResult(true), 2200);
}

function showResult(win) {
  const el = document.getElementById('screen-result');
  el.classList.remove('hidden');
  el.querySelector('.result').classList.toggle('win', win);
  document.getElementById('result-title').textContent = win ? '封魔成功' : (heroStyle === 'male' ? '剑客力竭' : '剑仙力竭');
  document.getElementById('result-sub').textContent = win ? '镇山魔君已被封印，蜀山重归清宁' : `止步于第 ${G.wave + 1} 波 · ${WAVES[G.wave].name}`;
  const t = Math.floor(G.time);
  document.getElementById('result-stats').innerHTML =
    `斩妖：${G.kills}<br>用时：${Math.floor(t / 60)}分${t % 60}秒<br>剩余气血：${Math.max(0, Math.ceil(G.hp))}/${HERO_MAX_HP}`;
}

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

// ---------------- 技能配置页 ----------------
const skillPage = new SkillPage(document.getElementById('skillpage'), book);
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

document.getElementById('btn-start').addEventListener('click', () => { initAudio(); startGame(); });
document.getElementById('btn-retry').addEventListener('click', () => { initAudio(); startGame(); });

function applySound(v) {
  setSound(v === 'on');
  document.querySelectorAll('#seg-sound button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  try { localStorage.setItem('ssfml.sound', v); } catch { /* 忽略 */ }
}
document.querySelectorAll('#seg-sound button').forEach((b) => b.addEventListener('click', () => { initAudio(); applySound(b.dataset.v); }));
let savedSound = 'on';
try { savedSound = localStorage.getItem('ssfml.sound') || 'on'; } catch { /* 忽略 */ }
applySound(savedSound);

// ---------------- 主循环 ----------------
const VIEW = params.get('view');
const VIEW_ANG = +(params.get('ang') || 0);
const clock = new THREE.Clock();
let elapsed = 0;
function frame() {
  requestAnimationFrame(frame);
  let dt = Math.min(clock.getDelta(), 0.05);
  if (G.paused) dt = 0;
  if (G.slowT > 0) { G.slowT -= dt; dt *= 0.3; }
  if (G.hitStop > 0) { G.hitStop -= dt; dt *= 0.08; } // 受击顿帧
  if (G.state === 'play' && !G.paused && G.hp < HERO_MAX_HP * 0.35) {
    G.heartT = (G.heartT || 0) - dt;
    if (G.heartT <= 0) { G.heartT = 1; sfx('heart'); }
  }
  if (G.barrierT > 0) {
    G.barrierT -= dt;
    if (G.barrierT <= 0) barrier.material.color.set(0x8fe0ff);
  }
  elapsed += dt;
  G.dt = dt;

  world.update(dt, elapsed);
  hero.update(dt);
  const scroll = world.playScroll;
  if (G.state === 'play') {
    G.time += dt;
    updateWaves(dt);
    if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
  }
  if (G.state !== 'title') {
    monsters.update(dt, scroll, hero);
    skills.update(dt, scroll);
  }
  // 剑尾粒子
  if (dt > 0 && Math.random() < 0.7) {
    const p = hero.root.position;
    fx.glow.emit(_t.set(p.x + (Math.random() - 0.5) * 0.4, hero.bob.position.y - 0.1, p.z + 1.6), _t2.set((Math.random() - 0.5) * 0.4, 0.2, 2.5),
      { color: hero.trailColor, life: 0.6, size: 0.35, alpha: 0.9 });
  }
  fx.update(dt, scroll);
  barrier.material.opacity = 0.35 + Math.sin(elapsed * 3) * 0.12;

  hud.setProgress(G.wave >= WAVES.length - 1 ? 1 : G.progress);
  hud.setYaoqi(monsters.totalWn(), 24);
  updateHold(elapsed);
  wheel.updateCd(skills.cd, skills.cdMax);

  if (VIEW) {
    // 调试：角色特写
    const a = elapsed * 0.4 + VIEW_ANG;
    camera.position.set(Math.sin(a) * 5.5, 3.2, HERO_Z + Math.cos(a) * 5.5);
    camera.lookAt(0, 2.0, HERO_Z);
  } else {
    camera.position.copy(CAM_POS).add(fx.shakeOffset);
    camera.lookAt(_t.copy(CAM_LOOK).add(fx.shakeOffset));
  }
  renderer.render(scene, camera);
}
const _t = new THREE.Vector3();
const _t2 = new THREE.Vector3();
frame();

// 调试入口
window.__game = { renderer, book, skillPage, skillIcon, G, monsters, skills, get hero() { return hero; }, setHero, setTheme, get world() { return world; }, startGame, startWave, camera };
