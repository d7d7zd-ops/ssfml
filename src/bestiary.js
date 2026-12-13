// 图鉴：各章小怪与首领。外观由 creatures.js 生成，行为见 monsters.js
// 小怪 behavior：imp 近战快攻（靠近猛扑）/ brute 重甲近战 / wisp 远程放妖弹后冲锋 / totem 不动的阵眼
// 首领 acts（技能，按顺序循环）：
//   volley 扇形妖弹 / barrage 连发妖弹 / summon 召唤 / charge 蓄力重击（可打断）/ heal 回血（可打断）
//   shield 护体（击碎阵眼才能破）/ lock 封住剑客当前法术 / fog 迷雾幻术 / clone 分身 / quake 驱使小怪冲锋
//   qte 封魔大阵（终章）

export const SPECIES = {
  // —— 第一章 青溪古镇 / 蜀山 ——
  mudimp: { name: '泥妖', behavior: 'imp', elem: 'earth', look: { body: 'blob', c: 0x9a7048, c2: 0xd8b088, horns: 'small' } },
  shadowwolf: { name: '魔狼', behavior: 'imp', elem: 'metal', hpK: 0.9, spd: 1.2, look: { body: 'beast', c: 0x5a5070, c2: 0x9a90b0, ears: 'wolf', tail: true, eyes: { glow: true } } },
  yaofire: { name: '妖火', behavior: 'wisp', elem: 'fire', look: { body: 'ghost', c: 0xffa050, flame: 0xff7a20 } },
  woodpuppet: { name: '木傀儡', behavior: 'brute', elem: 'wood', look: { body: 'golem', c: 0xb08050, c2: 0xc89a68, c3: 0x5a3a20 } },
  // —— 第二章 幽冥鬼市 ——
  paperman: { name: '纸人', behavior: 'imp', elem: 'wood', look: { body: 'humanoid', c: 0xf2ece0, robe: 0xe8e0d0, mask: true } },
  ghostlamp: { name: '灯笼鬼', behavior: 'wisp', elem: 'fire', look: { body: 'ghost', c: 0x7ae8d8, weapon: 'lantern', weaponC: 0x60ffe0 } },
  jiangshi: { name: '僵尸', behavior: 'brute', elem: 'earth', hpK: 0.85, look: { body: 'humanoid', c: 0x6a8a7a, robe: 0x2a3a5a, hat: 'qing', skin: 0x9ab8a8 } },
  // —— 第三章 万妖迷林 ——
  toad: { name: '毒蟾', behavior: 'imp', elem: 'wood', look: { body: 'blob', c: 0x6aa83a, c2: 0xd8e870, spikes: 0x3a6a20 } },
  spiderling: { name: '小蛛', behavior: 'imp', elem: 'water', hpK: 0.7, spd: 1.25, scale: 0.9, look: { body: 'spider', c: 0x5a3a7a, c3: 0x60ff80 } },
  sporewisp: { name: '孢子精', behavior: 'wisp', elem: 'wood', look: { body: 'ghost', c: 0xb8ff70, aura: 0x80ff40 } },
  thorntree: { name: '藤妖', behavior: 'brute', elem: 'wood', look: { body: 'tree', c: 0x4a8a3a, c2: 0x5a3a22 } },
  // —— 第四章 楼兰古遗迹 ——
  scorpion: { name: '沙蝎', behavior: 'imp', elem: 'earth', look: { body: 'beast', c: 0xc89040, c2: 0xe8c070, claws: 0xb87830, stinger: true } },
  skeleton: { name: '白骨兵', behavior: 'imp', elem: 'metal', look: { body: 'humanoid', c: 0xece6d4, weapon: 'blade', weaponC: 0xb8b0a0, eyes: { glow: true } } },
  sandspirit: { name: '沙灵', behavior: 'wisp', elem: 'earth', look: { body: 'ghost', c: 0xe8c890 } },
  mummy: { name: '古尸', behavior: 'brute', elem: 'earth', look: { body: 'humanoid', c: 0xc8b890, bandage: true, eyes: { glow: true } } },
  // —— 第五章 蓬莱冰原 ——
  icewolf: { name: '冰狼', behavior: 'imp', elem: 'water', spd: 1.15, look: { body: 'beast', c: 0xdff2ff, c2: 0xffffff, ears: 'wolf', tail: true, spikes: 0x9fd8ff } },
  frostwisp: { name: '霜灵', behavior: 'wisp', elem: 'water', look: { body: 'ghost', c: 0xbfe8ff, aura: 0x9fdcff } },
  snowgolem: { name: '雪傀', behavior: 'brute', elem: 'water', look: { body: 'golem', c: 0xf0f8ff, c2: 0xcfe6f8, c3: 0x6ab8ff } },
  // —— 第六章 东海归墟 ——
  fishman: { name: '鱼人', behavior: 'imp', elem: 'water', look: { body: 'humanoid', c: 0x3aa8a0, fins: true, weapon: 'trident' } },
  jellyfish: { name: '幽光水母', behavior: 'wisp', elem: 'wood', look: { body: 'jelly', c: 0xff8ad8 } },
  crab: { name: '蟹将', behavior: 'brute', elem: 'water', look: { body: 'beast', c: 0xe0503a, c2: 0xffb080, shell: 0xc8402a, claws: 0xe0503a } },
  // —— 第七章 不周赤焰山 ——
  lavaimp: { name: '熔岩小鬼', behavior: 'imp', elem: 'fire', look: { body: 'blob', c: 0xd8402a, c2: 0xffb040, horns: 'small', hornC: 0x2a1a1a, aura: 0xff5010 } },
  firecrow: { name: '火鸦', behavior: 'wisp', elem: 'fire', look: { body: 'bird', c: 0x3a2a2a, c2: 0xd8402a, c3: 0xffd040, flame: 0xff6010 } },
  obsidian: { name: '黑曜魔偶', behavior: 'brute', elem: 'earth', look: { body: 'golem', c: 0x2a2430, c2: 0x3a3440, c3: 0xff6a20, glowEyes: true } },
  // —— 第八章 碎星天宫 ——
  voidimp: { name: '虚空妖', behavior: 'imp', elem: 'metal', look: { body: 'blob', c: 0x2a3a7a, c2: 0x8aa0ff, horns: 'small', aura: 0x8a9aff } },
  stareye: { name: '星眼', behavior: 'wisp', elem: 'metal', look: { body: 'ghost', c: 0x9a7ad8, oneEye: true } },
  fallen: { name: '堕天兵', behavior: 'brute', elem: 'metal', look: { body: 'humanoid', c: 0x8a8aa0, c2: 0x6a6a80, weapon: 'spear', weaponC: 0xf2d060, hat: 'crown', hatC: 0xb8b8c8, eyes: { glow: true } } },
  // —— 第九章 九幽血海 ——
  bloodimp: { name: '血魔', behavior: 'imp', elem: 'fire', look: { body: 'blob', c: 0xb02a3a, c2: 0xff8a8a, horns: 'big', hornC: 0x2a1a1a } },
  heartshade: { name: '心魔影', behavior: 'wisp', elem: 'water', look: { body: 'ghost', c: 0x3a2a3a, aura: 0xff2a4a } },
  bonewarrior: { name: '骨魔卫', behavior: 'brute', elem: 'metal', look: { body: 'humanoid', c: 0xd8d0c0, c2: 0x8a7a6a, weapon: 'blade', weaponC: 0x8a1a2a, horns: 'big', hornC: 0x3a2a2a, eyes: { glow: true } } },
  // —— 通用：阵眼（首领护体时召出，不会移动） ——
  totem: { name: '阵眼', behavior: 'totem', elem: 'earth', hpK: 1.6, look: { body: 'ghost', c: 0xb070ff, aura: 0xd090ff, oneEye: true } },
};

// 首领。hp 为基础值；z 为站位；phases 按剩余血量切换（at = 进入该阶段的血量比例）
export const BOSSES = {
  // ============ 第一章 ============
  soulwolf: {
    name: '噬魂妖狼', mini: true, elem: 'metal', hp: 1400, scale: 2.0, z: -8, shot: 0xb0a0ff,
    look: { body: 'beast', c: 0x4a4060, c2: 0x8a80a8, ears: 'wolf', tail: true, tails: 3, eyes: { glow: true }, aura: 0x8a6aff },
    phases: [{ at: 1, idle: 2.0, acts: ['summon', 'volley', 'charge'] }],
    summon: ['shadowwolf', 'shadowwolf'], say: '嗷呜——凡人的魂魄，最是香甜！',
  },
  puppet: {
    name: '暴走木傀儡', mini: true, elem: 'wood', hp: 1600, scale: 2.0, z: -8, shot: 0xd8a060,
    look: { body: 'golem', c: 0xb08050, c2: 0xd8a870, c3: 0xff5030, glowEyes: true, chains: true },
    phases: [{ at: 1, idle: 2.2, acts: ['barrage', 'charge', 'shield'] }],
    summon: ['woodpuppet'], say: '咔……试炼……程序……错误……全部……清除……',
  },
  ape: {
    name: '赤眼魔猿', title: '锁妖塔逃出的魔将', elem: 'earth', hp: 4200, scale: 2.2, z: -10, shot: 0xff6040,
    look: { body: 'humanoid', c: 0x8a3a2a, c2: 0x5a2418, skin: 0xd88a6a, horns: 'small', hornC: 0x2a1a1a, eyes: { glow: true }, weapon: 'club', weaponC: 0x5a3a28, aura: 0xff4020 },
    phases: [
      { at: 1, idle: 2.2, acts: ['volley', 'summon', 'charge'] },
      { at: 0.5, elem: 'metal', idle: 1.5, acts: ['quake', 'charge', 'barrage', 'summon'], say: '吼——！锁妖塔困我百年，今日全都还给你们！' },
    ],
    summon: ['mudimp', 'shadowwolf', 'mudimp'], say: '小小外门弟子，也敢拦我？',
  },
  // ============ 第二章 ============
  wuchang: {
    name: '提灯无常', mini: true, elem: 'fire', hp: 1800, scale: 1.8, z: -8, shot: 0x60ffe0,
    look: { body: 'humanoid', c: 0xf2f2ea, robe: 0xf2f2ea, hat: 'tall', skin: 0xe8f0e8, weapon: 'lantern', weaponC: 0x60ffe0, eyes: { glow: true } },
    phases: [{ at: 1, idle: 2.0, acts: ['fog', 'barrage', 'summon'] }],
    summon: ['ghostlamp', 'paperman'], say: '子时已到……活人，止步。',
  },
  huadan: {
    name: '戏楼花旦傀儡', mini: true, elem: 'wood', hp: 1800, scale: 1.8, z: -8, shot: 0xff7aa0,
    look: { body: 'humanoid', c: 0xff6a8a, robe: 0xd83a5a, hat: 'opera', mask: true, weapon: 'fan', weaponC: 0xffd060 },
    phases: [{ at: 1, idle: 2.0, acts: ['lock', 'volley', 'barrage'] }],
    summon: ['paperman'], say: '咿——呀——这一曲，唱给你的魂儿听～',
  },
  huapi: {
    name: '千面画皮鬼', title: '魔君麾下的探子', elem: 'metal', hp: 5200, scale: 2.0, z: -10, shot: 0xff60c0,
    look: { body: 'humanoid', c: 0xf0e8e0, robe: 0x6a2a5a, mask: true, hair: 0x1a1a2a, aura: 0xc050ff, weapon: 'fan', weaponC: 0x9a3aff },
    phases: [
      { at: 1, idle: 2.0, acts: ['clone', 'volley', 'charge'], say: '这张脸，你喜欢吗？' },
      { at: 0.66, elem: 'wood', idle: 1.8, acts: ['fog', 'clone', 'barrage', 'charge'], say: '换一张……再换一张……' },
      { at: 0.33, elem: 'fire', idle: 1.4, acts: ['lock', 'clone', 'volley', 'charge'], say: '我没有真容！我就是千面！' },
    ],
    summon: ['paperman', 'ghostlamp'], clone: 'paperman', say: '蜀山的小娃娃，鬼市可不是你该来的地方。',
  },
  // ============ 第三章 ============
  rottree: {
    name: '腐毒树妖', mini: true, elem: 'wood', hp: 2200, scale: 1.9, z: -9, shot: 0x90ff40,
    look: { body: 'tree', c: 0x5a6a2a, c2: 0x3a2a1a, aura: 0x80ff30, eyes: { glow: true } },
    phases: [{ at: 1, idle: 2.2, acts: ['fog', 'summon', 'volley', 'shield'] }],
    summon: ['toad', 'sporewisp'], say: '沼泽……会吞掉……一切……',
  },
  tigerking: {
    name: '狂化剑齿虎王', mini: true, elem: 'metal', hp: 2400, scale: 2.1, z: -8, shot: 0xffb040,
    look: { body: 'beast', c: 0xe89030, c2: 0xfff0d0, ears: 'wolf', tail: true, horns: 'small', hornC: 0xffffff, eyes: { glow: true }, aura: 0xff6020 },
    phases: [{ at: 1, idle: 1.4, acts: ['charge', 'quake', 'barrage'] }],
    summon: ['toad'], say: '吼！！（它的眼中只剩魔气的猩红）',
  },
  spiderqueen: {
    name: '万毒蛛后', title: '被魔核控制的妖林霸主', elem: 'water', hp: 6200, scale: 2.3, z: -10, shot: 0x70ff70,
    look: { body: 'spider', c: 0x4a2a6a, c2: 0x7a4aa0, c3: 0x70ff70, aura: 0x70ff40, hat: 'crown', hatC: 0xc0ff60 },
    phases: [
      { at: 1, idle: 2.0, acts: ['summon', 'lock', 'volley'] },
      { at: 0.6, idle: 1.8, acts: ['shield', 'summon', 'fog', 'barrage'], say: '我的孩子们，吃了他！' },
      { at: 0.3, elem: 'wood', idle: 1.4, acts: ['lock', 'charge', 'summon', 'volley'], say: '毒……毒雾……把整片林子都染成我的！' },
    ],
    summon: ['spiderling', 'spiderling', 'spiderling'], say: '嘶嘶……又一个送上门的点心。',
  },
  // ============ 第四章 ============
  gargoyle: {
    name: '流沙石像鬼', mini: true, elem: 'earth', hp: 2800, scale: 2.0, z: -9, shot: 0xe8c070,
    look: { body: 'golem', c: 0xd8b070, c2: 0xc09858, wings: 'bat', wingC: 0xb08850, glowEyes: true },
    phases: [{ at: 1, idle: 2.2, acts: ['shield', 'volley', 'charge'] }],
    summon: ['sandspirit'], say: '擅闯神殿者……化为黄沙。',
  },
  scorpion_assassin: {
    name: '魔教赤蝎刺客', mini: true, elem: 'fire', hp: 2400, scale: 1.8, z: -8, shot: 0xff5030,
    look: { body: 'beast', c: 0xc0302a, c2: 0xff8060, claws: 0xa02a20, stinger: true, c3: 0x40ff60, eyes: { glow: true } },
    phases: [{ at: 1, idle: 1.6, acts: ['fog', 'barrage', 'clone', 'barrage'] }],
    summon: ['scorpion'], clone: 'scorpion', say: '沙暴之中，你看得见我吗？',
  },
  pharaoh: {
    name: '枯骨法老·楼兰魔尊', title: '被魔气唤醒的古国君王', elem: 'earth', hp: 7200, scale: 2.4, z: -10, shot: 0xffd060,
    look: { body: 'humanoid', c: 0xd8c8a0, bandage: true, hat: 'crown', hatC: 0xf2c14e, weapon: 'staff', weaponC: 0x40e0ff, eyes: { glow: true }, aura: 0xffc040 },
    phases: [
      { at: 1, idle: 2.0, acts: ['summon', 'volley', 'charge'] },
      { at: 0.55, elem: 'metal', idle: 1.6, acts: ['fog', 'summon', 'heal', 'barrage'], say: '亡灵大军——为孤王而战！' },
    ],
    summon: ['skeleton', 'skeleton', 'mummy'], say: '三千年了……谁敢惊扰孤王长眠？',
  },
  // ============ 第五章 ============
  whale: {
    name: '寒冰巨鲸', mini: true, elem: 'water', hp: 3000, scale: 2.4, z: -10, shot: 0xbfe8ff,
    look: { body: 'serpent', c: 0x6a9ac8, c2: 0xe8f4ff, c3: 0xcff0ff, fins: true },
    phases: [{ at: 1, idle: 2.2, acts: ['charge', 'volley', 'quake'] }],
    summon: ['icewolf'], say: '（冰面之下传来低沉的鲸鸣，冰层开始碎裂……）',
  },
  snowwoman: {
    name: '雪女幻影', mini: true, elem: 'water', hp: 2600, scale: 2.6, z: -8, shot: 0xdff4ff,
    look: { body: 'ghost', c: 0xeef8ff, hair: 0xd8e8ff, aura: 0xbfe8ff },
    phases: [{ at: 1, idle: 1.8, acts: ['lock', 'fog', 'barrage', 'clone'] }],
    summon: ['frostwisp'], clone: 'frostwisp', say: '留下来吧……永远留在这片雪里……',
  },
  xuanshuang: {
    name: '堕魔大师兄·玄霜剑客', title: '昔日同门，今日魔障', elem: 'water', hp: 8000, scale: 1.9, z: -9, shot: 0x9fd8ff,
    look: { body: 'humanoid', c: 0xe8f0f8, robe: 0x3a5a8a, skin: 0xf0d8c8, hair: 0x1a1a2a, weapon: 'sword', weaponC: 0xbfe8ff, aura: 0x6a3aff },
    phases: [
      { at: 1, idle: 1.8, acts: ['barrage', 'charge', 'volley'], say: '师弟，你的剑还是太慢了。' },
      { at: 0.6, elem: 'metal', idle: 1.6, acts: ['clone', 'barrage', 'lock', 'charge'], say: '只要突破境界……我什么都可以舍弃！' },
      { at: 0.3, elem: 'fire', idle: 1.3, acts: ['charge', 'barrage', 'clone', 'heal'], say: '为什么……为什么你总是比我更像蜀山弟子！' },
    ],
    summon: ['frostwisp'], clone: 'icewolf', say: '把冰玉交给我。不要逼我对你出剑。',
  },
  // ============ 第六章 ============
  jiao: {
    name: '深海魔蛟', mini: true, elem: 'water', hp: 3200, scale: 2.2, z: -9, shot: 0x60d0c0,
    look: { body: 'serpent', c: 0x2a6a5a, c2: 0x8ae0c8, c3: 0xe0ffd0, fins: true, aura: 0x40ffd0 },
    phases: [{ at: 1, idle: 2.0, acts: ['volley', 'charge', 'summon'] }],
    summon: ['fishman', 'fishman'], say: '龙族？呵，我早已不是龙族！',
  },
  jellymother: {
    name: '暗影水母母体', mini: true, elem: 'wood', hp: 3000, scale: 2.4, z: -10, shot: 0xff9af0,
    look: { body: 'jelly', c: 0x8a4ad8, c2: 0xd08aff, aura: 0xc070ff },
    phases: [{ at: 1, idle: 1.8, acts: ['barrage', 'summon', 'shield', 'barrage'] }],
    summon: ['jellyfish', 'jellyfish'], say: '（无数幽光在深海中闪烁，像一只只眼睛……）',
  },
  xuanming: {
    name: '渊海魔将·玄冥', title: '魔君四大护法之一', elem: 'water', hp: 9000, scale: 2.4, z: -10, shot: 0x40a0ff,
    look: { body: 'humanoid', c: 0x2a3a6a, c2: 0x1a2a4a, skin: 0x5a7aa8, fins: true, horns: 'big', hornC: 0x9ad0ff, weapon: 'trident', weaponC: 0x9ad0ff, eyes: { glow: true }, aura: 0x2a7aff },
    phases: [
      { at: 1, idle: 2.0, acts: ['volley', 'summon', 'charge'] },
      { at: 0.6, idle: 1.7, acts: ['lock', 'barrage', 'shield', 'charge'], say: '重水压顶！我看你还能撑几时！' },
      { at: 0.3, elem: 'earth', idle: 1.3, acts: ['quake', 'charge', 'volley', 'summon'], say: '海眼一破，九州尽成泽国！' },
    ],
    summon: ['fishman', 'crab', 'jellyfish'], say: '龙族与人族，今日一并葬于归墟！',
  },
  // ============ 第七章 ============
  lizard: {
    name: '熔岩巨蜥', mini: true, elem: 'fire', hp: 3400, scale: 2.2, z: -9, shot: 0xff7a30,
    look: { body: 'beast', c: 0x6a2a1a, c2: 0xff8a30, spikes: 0xff5010, tail: true, cracks: 0xffa030, eyes: { glow: true } },
    phases: [{ at: 1, idle: 2.0, acts: ['charge', 'barrage', 'summon'] }],
    summon: ['lavaimp', 'lavaimp'], say: '（岩浆翻涌，一只巨蜥从火海中缓缓浮起……）',
  },
  obsidiangolem: {
    name: '黑曜石魔偶', mini: true, elem: 'earth', hp: 3800, scale: 2.3, z: -9, shot: 0xff6020,
    look: { body: 'golem', c: 0x1a161e, c2: 0x2a2630, c3: 0xff6a20, glowEyes: true, chains: true },
    phases: [{ at: 1, idle: 2.2, acts: ['shield', 'volley', 'charge', 'barrage'] }],
    summon: ['obsidian'], say: '守……火……者……',
  },
  flamedemon: {
    name: '焚天炎魔', title: '寄宿火山核心的上古火魔', elem: 'fire', hp: 10500, scale: 2.6, z: -10, shot: 0xff5010,
    look: { body: 'humanoid', c: 0x3a1a1a, c2: 0x2a1010, skin: 0x8a2a1a, horns: 'big', hornC: 0x1a1010, cracks: 0xffa030, flame: 0xff5010, aura: 0xff3000, eyes: { glow: true } },
    phases: [
      { at: 1, idle: 2.0, acts: ['volley', 'summon', 'charge'] },
      { at: 0.5, elem: 'earth', idle: 1.3, acts: ['quake', 'barrage', 'fog', 'charge', 'volley'], say: '整座火山，都是我的身躯！熔岩——爆发吧！' },
    ],
    summon: ['lavaimp', 'firecrow', 'lavaimp'], say: '又一个想取太古陨铁的蝼蚁？化为灰烬吧！',
  },
  // ============ 第八章 ============
  heavenguard: {
    name: '堕落天兵统领', mini: true, elem: 'metal', hp: 4000, scale: 2.1, z: -9, shot: 0xf2d060,
    look: { body: 'humanoid', c: 0x9a9ab0, c2: 0x6a6a80, weapon: 'spear', weaponC: 0xf2d060, hat: 'crown', hatC: 0xf2d060, wings: 'feather', wingC: 0xd8d8e8, eyes: { glow: true } },
    phases: [{ at: 1, idle: 2.0, acts: ['shield', 'summon', 'charge'] }],
    summon: ['fallen', 'fallen'], say: '天宫……不容……擅入……',
  },
  stareyeboss: {
    name: '星陨魔眼', mini: true, elem: 'metal', hp: 3600, scale: 2.4, z: -10, shot: 0xc090ff,
    look: { body: 'ghost', c: 0x6a4ab0, oneEye: true, aura: 0xa070ff },
    phases: [{ at: 1, idle: 1.6, acts: ['barrage', 'lock', 'barrage', 'fog'] }],
    summon: ['stareye'], say: '（巨大的独眼睁开，周围的星辰开始倒转……）',
  },
  shura: {
    name: '绝望魔将·修罗', title: '魔君麾下最强战力', elem: 'fire', hp: 12000, scale: 2.4, z: -9, shot: 0xff3050,
    look: { body: 'humanoid', c: 0x8a1a2a, c2: 0x4a0a14, skin: 0xb03a3a, arms: 6, weapon: 'blade', weaponC: 0x2a0a10, horns: 'big', hornC: 0x1a0a0a, aura: 0xff2040, eyes: { glow: true } },
    phases: [
      { at: 1, idle: 1.4, acts: ['charge', 'barrage', 'charge', 'summon'], say: '六臂六刃，杀尽一切！' },
      { at: 0.5, elem: 'metal', idle: 1.0, acts: ['clone', 'charge', 'barrage', 'quake', 'charge'], say: '绝望吧！这就是你与魔君之间的距离！' },
    ],
    summon: ['voidimp', 'fallen'], clone: 'bonewarrior', say: '你就是那个毁了玄冥的小子？来，让我看看你的剑。',
  },
  // ============ 第九章 ============
  blooddragon: {
    name: '血海魔龙', mini: true, elem: 'fire', hp: 4600, scale: 2.5, z: -10, shot: 0xff3040,
    look: { body: 'serpent', c: 0x8a1a2a, c2: 0xff7a7a, c3: 0x2a0a0a, fins: true, aura: 0xff2040 },
    phases: [{ at: 1, idle: 1.8, acts: ['volley', 'charge', 'summon', 'barrage'] }],
    summon: ['bloodimp', 'bloodimp'], say: '魔殿之门，由我镇守。',
  },
  faceless: {
    name: '无面心魔', mini: true, elem: 'water', hp: 4400, scale: 1.9, z: -8, shot: 0x9a7aff,
    look: { body: 'humanoid', c: 0x1a1a24, robe: 0x2a2a3a, faceless: true, weapon: 'sword', weaponC: 0x9a7aff, aura: 0x6a3aff },
    phases: [{ at: 1, idle: 1.5, acts: ['barrage', 'clone', 'lock', 'charge'] }],
    summon: ['heartshade'], clone: 'heartshade', say: '我就是你。你会的，我都会。',
  },
  demonlord: {
    name: '天煞魔君', title: '三百年前被镇压的魔君', elem: 'metal', hp: 18000, scale: 2.8, z: -11, shot: 0xff2050,
    look: { body: 'humanoid', c: 0x2a1030, c2: 0x1a0a20, skin: 0x6a3a7a, horns: 'big', hornC: 0xff4060, hat: 'crown', hatC: 0x8a1a2a, wings: 'bat', wingC: 0x2a0a1a, weapon: 'sword', weaponC: 0xff3060, aura: 0xff1040, eyes: { glow: true } },
    phases: [
      { at: 1, idle: 1.6, acts: ['barrage', 'charge', 'volley', 'clone'], say: '三百年了。蜀山的剑，还是这般无力。' },
      { at: 0.66, elem: 'fire', idle: 1.4, acts: ['shield', 'summon', 'barrage', 'charge', 'lock'], say: '九幽魔核，归位——毁天灭地！' },
      { at: 0.33, elem: 'earth', idle: 1.2, acts: ['qte', 'fog', 'charge', 'barrage', 'quake'], say: '吾即是天！吾即是道！遮天魔相——现！' },
    ],
    summon: ['bloodimp', 'heartshade', 'bonewarrior'], clone: 'heartshade', say: '区区剑骨残缺的凡人……也配执掌封魔剑？',
  },
  // ============ 自由试炼 ============
  zhenshan: {
    name: '镇山魔君', elem: 'earth', hp: 6000, scale: 2.0, z: -10, shot: 0xd070ff, legacy: true,
    phases: [
      { at: 1, idle: 2.2, acts: ['volley', 'summon', 'charge'] },
      { at: 0.5, elem: 'metal', idle: 1.4, acts: ['volley', 'charge', 'summon', 'volley', 'charge'], say: '魔君化金，攻势加快！' },
    ],
    summon: ['mudimp', 'mudimp', 'yaofire'], say: '何人擅闯蜀山！',
  },
};
