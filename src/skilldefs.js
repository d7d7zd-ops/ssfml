// 五行与技能数据表：所有技能、感悟、突破都在这里配置
//
// 感悟选项 mods 写法：
//   m: 乘法修正，如 { dmg: 1.35, cd: 0.8 }
//   a: 加法修正，如 { n: 2, crit: 0.25 }
//   s: 直接设置（开关或效果），如 { home: true, stun: 0.5, burn: [15, 3] }
// 通用效果字段（技能逻辑统一识别）：
//   slow:[减速比例,秒] stun:秒 freeze:秒 root:秒 burn:[每秒伤害,秒] vuln:[易伤比例,秒]
//   knock:击退力度 leech:每次命中回复气血 keBonus:克制时额外倍率 crit:暴击率
//   repeat:再施放次数 multi:{k,spread} 一次在周围落下 k 个 field:{dur,tick,dmgK} 落点留下持续区域
//   burst:结束时爆裂伤害 scatter:{k,r,dmgK} 溅出小弹 guard:剑客减伤秒数 pull:牵引

export const ELEMENTS = {
  metal: { name: '金', color: '#f0c94a', hex: 0xf0c94a, glow: 0xfff0a8 },
  wood: { name: '木', color: '#4fc85c', hex: 0x4fc85c, glow: 0xb8ffb0 },
  water: { name: '水', color: '#3fa6ff', hex: 0x3fa6ff, glow: 0xbfe6ff },
  fire: { name: '火', color: '#ff5a2a', hex: 0xff5a2a, glow: 0xffd080 },
  earth: { name: '土', color: '#c48440', hex: 0xc48440, glow: 0xffd9a0 },
};
export const ELEM_ORDER = ['metal', 'wood', 'water', 'fire', 'earth'];

/** 相克：key 克 value（金克木、木克土、土克水、水克火、火克金） */
export const KE = { metal: 'wood', wood: 'earth', earth: 'water', water: 'fire', fire: 'metal' };

/**
 * 五行抗性：被克 -50%（受伤 ×1.5），克制对方 +50%（受伤 ×0.5），同属性 +20%。
 * 以抗性数值存储，后续装备、词条可直接叠加。
 */
export function baseResist(elem) {
  const r = { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 };
  if (!elem) return r;
  r[elem] = 0.2;
  for (const [a, b] of Object.entries(KE)) {
    if (b === elem) r[a] = -0.5;
    if (a === elem) r[b] = 0.5;
  }
  return r;
}

// 境界：熟练度升到 Lv5，Lv6 需心法残页突破
export const LEVEL_NAMES = ['入门', '小成', '大成', '圆满', '化境', '通神'];
export const XP_NEED = [0, 30, 90, 200, 380]; // 到达 Lv1..Lv5 所需累计熟练度
export const PAGE_NAME = '心法残页';

const o = (name, desc, mods) => ({ name, desc, mods });
const CD = (k = 0.8) => o('凝神', `冷却 -${Math.round((1 - k) * 100)}%`, { m: { cd: k } });
const DMG = (k = 1.35, name = '精进') => o(name, `伤害 +${Math.round((k - 1) * 100)}%`, { m: { dmg: k } });
const CRIT = o('会心', '暴击率 +25%', { a: { crit: 0.25 } });
const KEB = (e) => o('五行精义', `克制${e}属性时，伤害倍率再 +0.5`, { s: { keBonus: 0.5 } });
const REPEAT = (name, desc) => o(name, desc, { a: { repeat: 1 } });

export const SKILLS = [
  // ================= 金 =================
  {
    id: 'sword', name: '飞剑术', elem: 'metal', char: '剑', anim: 'sword', cd: 0.95,
    desc: '背后剑阵三剑齐发，贯穿一线。',
    base: { dmg: 46, n: 3, speed: 34, spread: 0.11 },
    tiers: [
      [o('分光', '飞剑 +2 柄', { a: { n: 2 } }), DMG(1.35, '剑锋'), o('灵犀', '飞剑会微微追踪魔怪', { s: { home: true } })],
      [CD(), o('破甲', '命中使魔怪易伤 20%（3 秒）', { s: { vuln: [0.2, 3] } }), o('剑气', '命中击退魔怪', { s: { knock: 5 } })],
      [o('疾风', '飞剑速度 +50%', { m: { speed: 1.5 } }), CRIT, o('剑分阴阳', '命中首个魔怪时分出 2 道剑气', { s: { scatter: { k: 2, r: 2.5, dmgK: 0.5 } } })],
      [REPEAT('连珠', '0.3 秒后再发一轮'), o('回旋', '飞剑飞出后折返，再斩一次', { s: { back: true } }), KEB('木')],
    ],
    breaks: [
      o('万剑归宗', '飞剑数量 ×3，单剑伤害 -20%', { m: { n: 3, dmg: 0.8 } }),
      o('御剑合一', '化为一柄巨剑，伤害 ×5，横扫更宽', { s: { giant: true }, m: { dmg: 5 } }),
    ],
  },
  {
    id: 'swordrain', name: '万剑诀', elem: 'metal', char: '万', anim: 'lightning', cd: 3.2,
    desc: '剑诀一引，万剑自天而降，覆盖一片区域。',
    base: { dmg: 28, n: 12, r: 2.4, dur: 1.0 },
    tiers: [
      [o('剑如雨下', '落剑 +6 柄', { a: { n: 6 } }), o('剑幕', '范围 +40%', { m: { r: 1.4 } }), DMG()],
      [CD(), o('钉魂', '落剑使魔怪定身 0.4 秒', { s: { stun: 0.4 } }), o('破甲', '命中易伤 20%（3 秒）', { s: { vuln: [0.2, 3] } })],
      [o('绵绵不绝', '持续与落剑数 +60%', { m: { dur: 1.6, n: 1.6 } }), CRIT, o('聚剑', '范围 -30%，伤害 +50%', { m: { r: 0.7, dmg: 1.5 } })],
      [REPEAT('连诀', '0.6 秒后原地再落一轮'), KEB('木'), o('剑冢', '剑雨结束时落下一柄巨剑', { s: { burst: 160 } })],
    ],
    breaks: [
      o('天罡剑雨', '范围 ×1.6，落剑 ×2.5', { m: { r: 1.6, n: 2.5 } }),
      o('剑落九霄', '在目标周围连落三片剑雨', { s: { multi: { k: 3, spread: 3.5 } } }),
    ],
  },
  {
    id: 'swordring', name: '诛邪剑阵', elem: 'metal', char: '阵', anim: 'sword', cd: 6,
    desc: '布下回旋剑阵，持续绞杀阵中魔怪。',
    base: { dmg: 24, n: 4, r: 1.9, dur: 4, tick: 0.35 },
    tiers: [
      [o('四象', '阵中飞剑 +2', { a: { n: 2 } }), o('久阵', '持续 +50%', { m: { dur: 1.5 } }), DMG()],
      [CD(), o('困阵', '阵中魔怪减速 40%', { s: { slow: [0.4, 0.6] } }), o('阔阵', '范围 +35%', { m: { r: 1.35 } })],
      [o('吸星', '剑阵牵引魔怪向阵心', { s: { pull: 2.5 } }), o('疾转', '绞杀频率 +50%', { m: { tick: 0.66 } }), o('破甲', '阵中魔怪易伤 20%', { s: { vuln: [0.2, 1] } })],
      [REPEAT('双阵', '同时再布一阵'), o('阵破剑出', '剑阵结束时爆散剑气', { s: { burst: 90 } }), KEB('木')],
    ],
    breaks: [
      o('诛仙剑阵', '范围 ×1.6，飞剑 ×2，持续 ×1.5', { m: { r: 1.6, n: 2, dur: 1.5 } }),
      o('剑阵护体', '剑阵改为环绕剑客，持续 8 秒', { s: { guardRing: true }, m: { dur: 2 } }),
    ],
  },

  // ================= 木 =================
  {
    id: 'lightning', name: '闪电术', elem: 'wood', char: '雷', anim: 'lightning', cd: 0.6,
    desc: '震卦属木，掌心引雷瞬落，连锁弹射。',
    base: { dmg: 60, chain: 2, r: 1.0, chainR: 5 },
    tiers: [
      [o('连珠雷', '连锁 +1', { a: { chain: 1 } }), o('落雷', '落雷范围 +60%', { m: { r: 1.6 } }), DMG()],
      [o('麻痹', '雷击定身 0.5 秒', { s: { stun: 0.5 } }), CD(), KEB('土')],
      [o('雷霆不衰', '连锁伤害不再衰减', { s: { nofall: true } }), CRIT, o('雷殛', '命中易伤 20%（2 秒）', { s: { vuln: [0.2, 2] } })],
      [REPEAT('双雷', '0.3 秒后再落一雷'), o('残雷', '落点留下电场 2 秒', { s: { field: { dur: 2, tick: 0.4, dmgK: 0.25 } } }), o('雷行千里', '连锁距离 +60%', { m: { chainR: 1.6 } })],
    ],
    breaks: [
      o('九天雷劫', '天降九道雷劫，覆盖目标周围', { s: { multi: { k: 9, spread: 4 } }, m: { dmg: 0.8 } }),
      o('雷池', '落点化为雷池，持续 4 秒电击', { s: { field: { dur: 4, tick: 0.35, dmgK: 0.4 } }, a: { chain: 1 } }),
    ],
  },
  {
    id: 'vine', name: '青藤缚', elem: 'wood', char: '藤', anim: 'cast', cd: 4,
    desc: '地底青藤破土而出，缠缚魔怪并持续勒伤。',
    base: { dmg: 40, r: 2.2, root: 2.5, burn: [10, 2.5] },
    tiers: [
      [o('蔓生', '范围 +40%', { m: { r: 1.4 } }), o('死缠', '束缚 +1 秒', { a: { root: 1 } }), DMG(1.4)],
      [CD(), o('荆棘', '勒伤 ×2.5', { s: { burnK: 2.5 } }), o('蚀骨', '被缚魔怪易伤 25%', { s: { vuln: [0.25, 2.5] } })],
      [o('牵引', '青藤把魔怪拖向中心', { s: { pull: 3 } }), KEB('土'), o('汲取', '每缠住一只魔怪回复 1 气血', { s: { leech: 1 } })],
      [REPEAT('再生', '束缚结束后原地再缚一次'), o('毒藤', '勒伤变为剧毒，伤害 +100%', { s: { burnK: 2 } }), o('群缚', '范围 +30%，伤害 -20%', { m: { r: 1.3, dmg: 0.8 } })],
    ],
    breaks: [
      o('万木囚笼', '范围 ×2，束缚 ×2', { m: { r: 2, root: 2 } }),
      o('生生不息', '每缠住一只魔怪回复 3 气血', { s: { leech: 3 } }),
    ],
  },
  {
    id: 'bloom', name: '回春术', elem: 'wood', char: '春', anim: 'cast', cd: 12,
    desc: '种下青木灵根，立即回复气血；灵根每秒脉动，回血并伤及周围魔怪。',
    base: { heal: 12, pulse: 3, dur: 5, r: 2.0, dmg: 14, tick: 1 },
    tiers: [
      [o('妙手', '立即回复 +8', { a: { heal: 8 } }), o('长青', '持续 +60%', { m: { dur: 1.6 } }), o('灵根', '范围 +50%', { m: { r: 1.5 } })],
      [CD(0.75), o('木刺', '脉动伤害 ×2', { m: { dmg: 2 } }), o('缠枝', '脉动减速魔怪 35%', { s: { slow: [0.35, 1.1] } })],
      [o('木灵护体', '施放后 3 秒受伤减半', { s: { guard: 3 } }), o('清心', '脉动击碎附近妖弹', { s: { shots: true } }), KEB('土')],
      [REPEAT('双生', '再种一株灵根'), o('枯荣', '灵根消散时爆发木灵', { s: { burst: 90 } }), o('勃发', '脉动频率 +60%', { m: { tick: 0.62 } })],
    ],
    breaks: [
      o('青帝长生', '回复量 ×2，持续 ×2', { m: { heal: 2, pulse: 2, dur: 2 } }),
      o('建木通天', '灵根化为神木：范围 ×2，伤害 ×3', { m: { r: 2, dmg: 3 }, s: { big: true } }),
    ],
  },

  // ================= 水 =================
  {
    id: 'icicle', name: '冰锥术', elem: 'water', char: '冰', anim: 'cast', cd: 0.8,
    desc: '凝水成冰，掷出寒冰锥，命中碎裂并减速。',
    base: { dmg: 50, n: 1, r: 1.4, slow: [0.5, 2], speed: 30 },
    tiers: [
      [o('双锥', '冰锥 +1', { a: { n: 1 } }), DMG(), o('碎玉', '碎冰范围 +50%', { m: { r: 1.5 } })],
      [CD(), o('冻结', '命中冻结 0.6 秒', { s: { freeze: 0.6 } }), o('寒彻', '减速提升至 75%', { s: { slow: [0.75, 2] } })],
      [o('透骨', '冰锥贯穿魔怪', { s: { pierce: true } }), KEB('火'), CRIT],
      [o('三连', '冰锥再 +2', { a: { n: 2 } }), o('霜径', '碎裂处留下冰面', { s: { field: { dur: 2.5, tick: 0.5, dmgK: 0.12 } } }), o('寒爆', '碎冰溅射伤害 ×2', { s: { splashK: 1 } })],
    ],
    breaks: [
      o('冰魄神针', '冰锥 +4，速度 ×1.5，贯穿', { a: { n: 4 }, m: { speed: 1.5 }, s: { pierce: true } }),
      o('玄冰巨锥', '伤害 ×3，碎冰范围 ×2，冻结 1.5 秒', { m: { dmg: 3, r: 2 }, s: { freeze: 1.5, big: true } }),
    ],
  },
  {
    id: 'frost', name: '玄冰封', elem: 'water', char: '封', anim: 'lightning', cd: 7,
    desc: '玄冰自地底涌出，将一片魔怪冰封，动弹不得。',
    base: { dmg: 30, r: 2.2, freeze: 2 },
    tiers: [
      [o('凝冰', '冰封 +1 秒', { a: { freeze: 1 } }), o('冰原', '范围 +40%', { m: { r: 1.4 } }), DMG(1.5)],
      [CD(), o('碎冰', '冰封中的魔怪易伤 40%', { s: { vuln: [0.4, 2] } }), o('寒气', '解冻后减速 50%（2 秒）', { s: { slow: [0.5, 4] } })],
      [o('冰爆', '冰封结束时爆裂', { s: { burst: 70 } }), KEB('火'), o('冰镜', '冰封范围内妖弹全部击碎', { s: { shots: true } })],
      [REPEAT('重封', '0.8 秒后再封一次'), o('寒冰护体', '施放后 3 秒剑客受伤减半', { s: { guard: 3 } }), o('极寒', '冰封 ×1.5', { m: { freeze: 1.5 } })],
    ],
    breaks: [
      o('万里冰封', '范围 ×2.2', { m: { r: 2.2 } }),
      o('玄冰棺', '冰封 ×2，冰封中被击杀的魔怪会冰爆', { m: { freeze: 2 }, s: { nova: true } }),
    ],
  },
  {
    id: 'wave', name: '沧浪诀', elem: 'water', char: '浪', anim: 'sword', cd: 8,
    desc: '剑引沧浪，一道巨浪向前推去，把魔怪卷回远处。',
    base: { dmg: 35, knock: 10, w: 11, len: 15, speed: 12 },
    tiers: [
      [o('浪涌', '推得更远', { m: { len: 1.4 } }), DMG(1.5), CD()],
      [o('寒潮', '被卷魔怪减速 50%', { s: { slow: [0.5, 2.5] } }), o('回浪', '巨浪推到尽头后折返再冲一次', { s: { back: true } }), KEB('火')],
      [o('怒涛', '被卷魔怪眩晕 0.6 秒', { s: { stun: 0.6 } }), CD(), REPEAT('双浪', '紧接再发一道浪')],
      [o('巨浪', '伤害 +60%', { m: { dmg: 1.6 } }), o('潮汐', '浪过之处留下水面，减速魔怪', { s: { tide: true } }), o('浪花', '被卷魔怪易伤 20%', { s: { vuln: [0.2, 3] } })],
    ],
    breaks: [
      o('沧海横流', '连发三道巨浪', { a: { repeat: 2 } }),
      o('天河倒灌', '伤害 ×3，浪更快更远', { m: { dmg: 3, len: 1.5, speed: 1.4 } }),
    ],
  },

  // ================= 火 =================
  {
    id: 'fireball', name: '火球术', elem: 'fire', char: '火', anim: 'cast', cd: 1.3,
    desc: '抛出火球，落地爆炸，范围伤害并击退。',
    base: { dmg: 90, r: 2.7, knock: 4 },
    tiers: [
      [o('爆裂', '爆炸范围 +35%', { m: { r: 1.35 } }), DMG(), o('灼烧', '附带灼烧（15/秒，3 秒）', { s: { burn: [15, 3] } })],
      [CD(), o('星火', '爆炸溅出 3 颗小火球', { s: { scatter: { k: 3, r: 3, dmgK: 0.35 } } }), KEB('金')],
      [o('焦土', '爆炸处留下焦土 3 秒', { s: { field: { dur: 3, tick: 0.5, dmgK: 0.12 } } }), CRIT, o('流星', '火球飞行更快', { s: { fast: true } })],
      [REPEAT('连珠火', '0.3 秒后再落一颗'), o('爆燃', '灼烧伤害 ×2', { s: { burn: [30, 3] } }), o('震爆', '击退 ×2', { m: { knock: 2 } })],
    ],
    breaks: [
      o('陨火天降', '五颗陨火落在目标周围', { s: { multi: { k: 5, spread: 3.5 } } }),
      o('三昧真火', '灼烧 30/秒持续 4 秒，烧死的魔怪会把火传给身边同伴', { s: { burn: [30, 4], spread: true } }),
    ],
  },
  {
    id: 'dragon', name: '火龙术', elem: 'fire', char: '龙', anim: 'sword', cd: 2.4,
    desc: '唤出一条火龙，蜿蜒穿过战场，沿途焚烧。',
    base: { dmg: 40, len: 20, w: 1.3, speed: 16, burn: [15, 3], n: 1 },
    tiers: [
      [o('长龙', '龙身更长、飞得更远', { m: { len: 1.4 } }), DMG(), o('炽焰', '灼烧伤害 ×1.8', { s: { burnK: 1.8 } })],
      [CD(), o('巨龙', '龙炎宽度 +60%', { m: { w: 1.6 } }), KEB('金')],
      [o('双龙', '同时唤出两条火龙', { a: { n: 1 } }), o('焚甲', '被焚魔怪易伤 20%', { s: { vuln: [0.2, 3] } }), o('龙吟', '沿途击碎妖弹', { s: { shots: true } })],
      [o('回龙', '飞到尽头后折返', { s: { back: true } }), o('龙息', '火龙尽头爆炸', { s: { burst: 90 } }), o('疾龙', '速度 +50%', { m: { speed: 1.5 } })],
    ],
    breaks: [
      o('九龙焚天', '五条火龙扇形齐出', { a: { n: 4 } }),
      o('祝融火龙', '化为巨龙：伤害 ×2.5，宽度 ×2', { m: { dmg: 2.5, w: 2 }, s: { big: true } }),
    ],
  },
  {
    id: 'lotus', name: '红莲业火', elem: 'fire', char: '莲', anim: 'lightning', cd: 6,
    desc: '种下一朵红莲，片刻后业火绽放，焚尽一方。',
    base: { dmg: 150, r: 3.2, delay: 1.2, burn: [20, 3] },
    tiers: [
      [o('盛放', '范围 +30%', { m: { r: 1.3 } }), DMG(), o('速绽', '绽放等待减半', { m: { delay: 0.5 } })],
      [CD(), o('业火', '灼烧伤害 ×2', { s: { burnK: 2 } }), o('莲台', '绽放前把魔怪吸向莲心', { s: { pull: 3.5 } })],
      [REPEAT('二重绽放', '原地再绽放一次'), KEB('金'), CRIT],
      [o('莲火', '绽放后留下业火 3 秒', { s: { field: { dur: 3, tick: 0.5, dmgK: 0.1 } } }), o('莲子', '绽放后散出 5 颗火种', { s: { scatter: { k: 5, r: 3.5, dmgK: 0.3 } } }), o('燃魂', '每烧到一只魔怪回复 1 气血', { s: { leech: 1 } })],
    ],
    breaks: [
      o('九品红莲', '在目标周围绽放三朵红莲', { s: { multi: { k: 3, spread: 3 } } }),
      o('业火红莲', '范围 ×1.8，伤害 ×2', { m: { r: 1.8, dmg: 2 }, s: { big: true } }),
    ],
  },

  // ================= 土 =================
  {
    id: 'rock', name: '落石术', elem: 'earth', char: '石', anim: 'lightning', cd: 2,
    desc: '召来山石自天而落，砸晕魔怪。',
    base: { dmg: 110, r: 1.6, stun: 1, n: 1 },
    tiers: [
      [o('巨石', '范围 +40%', { m: { r: 1.4 } }), DMG(), o('重击', '眩晕 +0.6 秒', { a: { stun: 0.6 } })],
      [CD(), o('碎石', '落地崩出 4 块碎石', { s: { scatter: { k: 4, r: 2.8, dmgK: 0.3 } } }), KEB('水')],
      [o('双石', '再落一块', { a: { n: 1 } }), o('震地', '击退周围魔怪', { s: { knock: 6 } }), CRIT],
      [o('滚石', '落地后向前滚动碾压', { s: { roll: true } }), REPEAT('连坠', '0.4 秒后再落一块'), o('碎甲', '命中易伤 25%', { s: { vuln: [0.25, 3] } })],
    ],
    breaks: [
      o('陨石雨', '六块陨石落在目标周围', { s: { multi: { k: 6, spread: 4 } } }),
      o('泰山压顶', '巨岩：伤害 ×3，范围 ×2，眩晕 ×2', { m: { dmg: 3, r: 2, stun: 2 }, s: { big: true } }),
    ],
  },
  {
    id: 'seal', name: '镇岳印', elem: 'earth', char: '岳', anim: 'lightning', cd: 9,
    desc: '祭出镇岳大印，轰然压下，镇压印下所有魔怪。',
    base: { dmg: 140, r: 3, stun: 2 },
    tiers: [
      [o('镇压', '眩晕 +1 秒', { a: { stun: 1 } }), DMG(1.4), o('印阔', '范围 +30%', { m: { r: 1.3 } })],
      [CD(), KEB('水'), o('余震', '落印后两次余震', { s: { after: 2 } })],
      [o('封妖', '印下魔怪易伤 30%', { s: { vuln: [0.3, 3] } }), o('镇邪', '落印击碎全场妖弹', { s: { allShots: true } }), o('吸附', '落印前把魔怪吸向印心', { s: { pull: 3 } })],
      [REPEAT('二重印', '再落一印'), o('印化护盾', '剑客 3 秒受伤减半', { s: { guard: 3 } }), DMG(1.6, '重印')],
    ],
    breaks: [
      o('番天印', '范围 ×1.8，伤害 ×2', { m: { r: 1.8, dmg: 2 }, s: { big: true } }),
      o('五岳镇魔', '五方各落一印', { s: { multi: { k: 5, spread: 4.5 } }, m: { r: 0.7 } }),
    ],
  },
  {
    id: 'wall', name: '岩壁术', elem: 'earth', char: '壁', anim: 'cast', cd: 10,
    desc: '拔地升起一道岩壁，挡住魔怪去路；魔怪会先攻打岩壁。',
    base: { hp: 220, w: 5, dur: 8, dmg: 30 },
    tiers: [
      [o('厚土', '岩壁耐久 +60%', { m: { hp: 1.6 } }), o('长垣', '岩壁加宽 40%', { m: { w: 1.4 } }), o('坚守', '持续 +50%', { m: { dur: 1.5 } })],
      [CD(), o('地刺', '升起时伤害 ×3 并眩晕 0.6 秒', { m: { dmg: 3 }, s: { stun: 0.6 } }), o('荆棘壁', '攻打岩壁的魔怪受到反伤', { s: { thorns: 10 } })],
      [o('崩塌', '岩壁消失或被毁时爆裂', { s: { burst: 120 } }), KEB('水'), o('重岩', '耐久 ×2', { m: { hp: 2 } })],
      [o('推山', '岩壁缓缓向前推进', { s: { push: true } }), o('复起', '被毁后再升起一次', { s: { rebuild: true } }), o('震慑', '岩壁周围魔怪减速', { s: { slow: [0.4, 1] } })],
    ],
    breaks: [
      o('万里长城', '宽度 ×2.2，耐久 ×2', { m: { w: 2.2, hp: 2 } }),
      o('山崩地裂', '崩塌爆裂 300 并眩晕 2 秒', { s: { burst: 300, stun: 2 } }),
    ],
  },

  // ================= 男剑客专属（水） =================
  {
    id: 'gourd', name: '醉仙壶', elem: 'water', char: '酒', anim: 'gourd', cd: 6, hero: 'male',
    desc: '掷出酒壶，泼洒成池，醉倒群妖；雷火落入即燃（水火相激）。',
    base: { dmg: 60, r: 2.7, dur: 5.5, ignite: 130 },
    tiers: [
      [o('满壶', '酒池范围 +30%', { m: { r: 1.3 } }), o('烈酒', '点燃伤害 ×1.6', { m: { ignite: 1.6 } }), CD()],
      [o('醉倒', '泼洒时眩晕 0.5 秒', { s: { stun: 0.5 } }), o('酒香不散', '酒池持续 +60%', { m: { dur: 1.6 } }), KEB('火')],
      [o('醉拳', '砸中伤害 ×2', { m: { dmg: 2 } }), o('自燃', '酒池 2 秒后自行燃起', { s: { autoIgnite: true } }), o('酒雾', '范围 +40%', { m: { r: 1.4 } })],
      [REPEAT('连壶', '壶回手再掷一次'), o('醉生梦死', '醉酒易伤提高到 50%', { s: { drunkK: 0.5 } }), CRIT],
    ],
    breaks: [
      o('醉卧云海', '酒池范围 ×2，持续 ×1.5', { m: { r: 2, dur: 1.5 } }),
      o('酒剑同出', '壶落地时洒出六道剑气', { s: { scatter: { k: 6, r: 4, dmgK: 0.6 } } }),
    ],
  },
];

SKILLS.push({
  id: 'talisman', name: '镇妖符', elem: 'earth', char: '符', anim: 'cast', cd: 2.4, hero: 'taoist',
  desc: '掷出镇妖符贴在魔怪身上：定身片刻后符力爆发，镇压周围群妖。',
  base: { dmg: 120, r: 2.2, stun: 1.2, delay: 1.0, n: 1, chain: 0 },
  tiers: [
    [o('双符', '同时贴两张符', { a: { n: 1 } }), DMG(1.35, '符力'), o('急急如律令', '爆发等待减半', { m: { delay: 0.5 } })],
    [CD(), o('连环符', '爆发后在附近魔怪身上再贴一张', { a: { chain: 1 } }), KEB('水')],
    [o('镇魂', '被贴符的魔怪易伤 30%', { s: { vuln: [0.3, 2] } }), o('符阵', '爆发范围 +40%', { m: { r: 1.4 } }), CRIT],
    [REPEAT('再掷', '0.4 秒后再掷一张'), o('符火', '爆发处留下符阵 3 秒', { s: { field: { dur: 3, tick: 0.5, dmgK: 0.12 } } }), o('三符', '再多贴两张', { a: { n: 2 } })],
  ],
  breaks: [
    o('天罡符阵', '符 +4 张，范围 ×1.4', { a: { n: 4 }, m: { r: 1.4 } }),
    o('五雷正法', '符力爆发时降下五道天雷', { s: { thunder5: true }, a: { chain: 1 } }),
  ],
});

export const SKILL_MAP = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

export const DEFAULT_LOADOUT = {
  female: ['sword', 'lightning', 'fireball', 'icicle'],
  male: ['sword', 'lightning', 'fireball', 'gourd'],
  taoist: ['talisman', 'lightning', 'fireball', 'icicle'],
};
