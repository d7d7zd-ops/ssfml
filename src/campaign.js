// 关卡导演：逐步执行章节脚本（对话、刷怪、首领、协同、奖励）
import { LANE, SPAWN_Z } from './monsters.js';
import { BOSSES } from './bestiary.js';

const CN_NUM = '〇一二三四五六七八九十';

export class Campaign {
  /**
   * @param {object} ctx monsters, dialog, hud, allies, setTheme(id), onReward(chapter, done), heroSpeaker()
   */
  constructor(ctx) {
    this.ctx = ctx;
    this.ch = null;
    this.i = -1;
    this.cur = null;
    this.done = false;
    this.section = '';
  }

  get label() {
    if (!this.ch) return '';
    return this.ch.xinmo ? `心魔劫 劫境${this.ch.xinmo}` : this.ch.tower ? `镇妖塔 第${this.ch.tower}层` : this.ch.rift ? `幻境 Lv${this.ch.rift.lv}` : `第${CN_NUM[this.ch.no]}章`;
  }

  /** 难度：章节越后魔怪越强 */
  mods() {
    if (this.ch.modsFn) return this.ch.modsFn();
    if (this.ch.mods) return this.ch.mods;
    const n = this.ch.no || 1;
    return { hpMul: 1 + (n - 1) * 0.3, dmgMul: 1 + (n - 1) * 0.12 };
  }

  start(ch) {
    this.ch = ch;
    this.i = -1;
    this.done = false;
    this.section = ch.name;
    this.next();
  }

  progress() {
    if (!this.ch) return 0;
    return Math.min(1, Math.max(0, this.i) / this.ch.steps.length);
  }

  next() {
    this.i++;
    const steps = this.ch.steps;
    if (this.i >= steps.length) {
      this.done = true;
      this.ctx.onFinish?.(this.ch);
      return;
    }
    const s = steps[this.i];
    this.cur = { s, t: 0, spawnT: 1.0, clearT: 0, raided: false };
    this.enter(s);
  }

  enter(s) {
    const C = this.ctx;
    switch (s.t) {
      case 'scene': C.setTheme(s.id); this.next(); break;
      case 'title':
        if (this.i > 1) C.onSection?.(); // 段落之间回气
        this.section = s.text;
        C.hud.setWave(this.label, s.text, s.sub || '');
        C.hud.showBanner(s.text, s.sub || '', 2000);
        this.next();
        break;
      case 'hint': C.dialog.hint(s.text); this.next(); break;
      case 'bark': C.bark(s.who, s.text); this.next(); break;
      case 'say': C.talk(s.lines, () => this.next()); break;
      case 'ally': C.allies.add(s.id); this.next(); break;
      case 'allyLeave': C.allies.clear(); this.next(); break;
      case 'boss': {
        const spec = BOSSES[s.id];
        const n = this.ch.no || 1;
        this.cur.boss = C.monsters.spawnBoss(s.id, this.ch.bossModsFn?.(s.id) || this.ch.bossMods?.[s.id] || { dmgMul: 1 + (n - 1) * 0.08 });
        this.cur.boss.minionHp = this.mods().hpMul;
        C.hud.showBanner(spec.mini ? '强敌 · ' + spec.name : '首领 · ' + spec.name, spec.title || '', 2200);
        break;
      }
      case 'reward': C.onReward(this.ch, () => this.next()); break;
      case 'boon': if (C.onBoon) C.onBoon(() => this.next()); else this.next(); break;
      default: break;
    }
  }

  update(dt) {
    if (!this.cur || this.done) return;
    const { s } = this.cur;
    this.cur.t += dt;
    const C = this.ctx;
    const M = C.monsters;
    if (s.t === 'waves') {
      const cur = this.cur;
      const n = this.ch.no || 1;
      if (cur.t < s.dur) {
        cur.spawnT -= dt;
        const alive = M.list.filter((m) => !m.dead).length;
        if (cur.spawnT <= 0 && alive >= 30) cur.spawnT = 0.3;
        if (cur.spawnT <= 0) {
          const k = cur.t / s.dur;
          const dense = 1 - Math.min(0.3, (n - 1) * 0.04); // 越往后刷怪越密
          cur.spawnT = s.rate * dense * (1.15 - k * 0.35) * (0.7 + Math.random() * 0.6);
          const mods = this.mods();
          if (Math.random() < 0.12 + n * 0.015) {
            // 成群扑来
            const id = s.raid || pick(s.mix);
            const cnt = 3 + Math.floor(Math.random() * 2);
            const cx = (Math.random() * 2 - 1) * (LANE - 2);
            for (let j = 0; j < cnt; j++) M.spawnSpecies(id, clamp(cx + (j - (cnt - 1) / 2) * 1.3), SPAWN_Z + Math.abs(j - (cnt - 1) / 2) * 0.8, mods);
          } else {
            const cnt = Math.random() < 0.2 + n * 0.03 ? 2 : 1;
            for (let j = 0; j < cnt; j++) M.spawnSpecies(pick(s.mix), (Math.random() * 2 - 1) * LANE, SPAWN_Z + Math.random() * 4, mods);
          }
        }
        // 波次中段：小怪突袭
        if (s.raid && !cur.raided && cur.t > s.dur * 0.55) {
          cur.raided = true;
          C.hud.showBanner('妖群突袭', '近身的魔怪会连续攻击，用范围法术清场！', 1500);
          const cnt = 5 + Math.min(4, Math.floor(n / 2));
          for (let j = 0; j < cnt; j++) {
            const a = (j / (cnt - 1) - 0.5) * 2.2;
            M.spawnSpecies(s.raid, Math.sin(a) * LANE, -13 - Math.cos(a) * 3, this.mods());
          }
        }
      } else {
        this.cur.clearT += dt;
        const alive = M.list.filter((m) => !m.dead && m.type !== 'totem').length;
        if (alive === 0 || this.cur.clearT > 7) this.next();
      }
    } else if (s.t === 'boss') {
      const b = this.cur.boss;
      if (!b || (b.dead && b.dieT > 0.9)) {
        // 清掉残余小怪再继续
        this.cur.clearT += dt;
        const alive = M.list.filter((m) => !m.dead).length;
        if (alive === 0 || this.cur.clearT > 2.5) {
          for (const m of M.list) if (!m.dead) M.kill(m, true);
          this.next();
        }
      }
    } else if (s.t === 'wait') {
      if (this.cur.t >= s.time) this.next();
    }
  }
}

function pick(mix) {
  let r = Math.random();
  for (const [k, v] of Object.entries(mix)) { r -= v; if (r <= 0) return k; }
  return Object.keys(mix)[0];
}
const clamp = (x) => Math.max(-LANE, Math.min(LANE, x));
