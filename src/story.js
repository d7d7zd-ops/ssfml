// 九章主线：剧情、关卡流程、对话、提示、协同 NPC
// 步骤类型：
//   scene 切换场景 / say 对话（暂停战斗）/ title 小节标题 / hint 战斗提示 / bark 战斗中喊话气泡
//   ally 协同 NPC 加入 / allyLeave 离队 / waves 刷怪 / boss 首领 / wait 等待 / reward 成长奖励
// 对话说话人：hero=主角，其余见 SPEAKERS；'boss' 表示当前首领

export const SPEAKERS = {
  narr: { name: '', char: '◆', color: '#6a5a4a' },
  elder: { name: '清虚长老', char: '清', color: '#5a8ac8' },
  granny: { name: '阿婆', char: '婆', color: '#a8886a' },
  master: { name: '蜀山掌门', char: '掌', color: '#c8a040' },
  senior: { name: '外门执事', char: '执', color: '#7a9a6a' },
  fox: { name: '白灵', char: '灵', color: '#e8a0c0' },
  brother: { name: '大师兄·玄霜', char: '霜', color: '#6aa8e8' },
  king: { name: '东海龙王', char: '龙', color: '#3a8ab0' },
  prince: { name: '龙太子·敖澈', char: '澈', color: '#40b8c8' },
  smith: { name: '铸剑残魂', char: '铸', color: '#d8703a' },
  ancestor: { name: '初代掌门残影', char: '祖', color: '#e8d080' },
  demon: { name: '天煞魔君', char: '煞', color: '#b0203a' },
  soul: { name: '被困的魂魄', char: '魂', color: '#7ae0d0' },
};

const W = (dur, rate, mix, extra = {}) => ({ t: 'waves', dur, rate, mix, ...extra });

export const CHAPTERS = [
  // ======================================================================
  {
    no: 1, name: '凡尘初入，问剑蜀山', scene: 'town', scenes: ['town', 'clouds'], color: '#6ab07a',
    summary: '青溪古镇突遭魔气侵袭，身负残缺剑骨的少年为护乡邻觉醒剑气，随长老登上蜀山。',
    reward: { title: '灵剑·青冥', text: '习得蜀山基础御剑术，获得第一把灵剑“青冥”。\n全伤害 +5%，气血上限 +10，心法残页 ×2', pages: 2 },
    steps: [
      { t: 'scene', id: 'town' },
      { t: 'title', text: '竹林异变', sub: '青溪古镇' },
      { t: 'say', lines: [
        ['narr', '烟雨青溪，竹影摇曳。今日的古镇，却静得出奇。'],
        ['granny', '孩子，快走！竹林那边冒出好多黑气，吃人的妖怪来了！'],
        ['hero', '阿婆，你们先躲进祠堂。我……我来挡住它们！'],
        ['narr', '胸口一阵灼痛——那根自幼残缺的剑骨，第一次发出了嗡鸣。'],
      ] },
      { t: 'hint', text: '左手拨动法轮选择法术，右手按住屏幕持续施法' },
      W(22, 1.1, { mudimp: 0.7, shadowwolf: 0.3 }),
      { t: 'hint', text: '魔怪头顶的五行字决定克制关系：木克土，用“闪电术”打泥妖事半功倍！' },
      W(18, 0.95, { mudimp: 0.5, shadowwolf: 0.35, yaofire: 0.15 }, { raid: 'shadowwolf' }),
      { t: 'say', lines: [
        ['narr', '竹林深处传来一声凄厉的狼嚎，黑雾凝成一头巨狼。'],
        ['boss', '嗷呜——凡人的魂魄，最是香甜！'],
        ['hero', '（握紧双拳）休想伤害镇上的人！'],
      ] },
      { t: 'boss', id: 'soulwolf' },
      { t: 'say', lines: [
        ['elder', '好一股纯粹的剑气……小友，可愿随老夫上山？'],
        ['hero', '您是……蜀山的仙长？我、我的剑骨是残缺的，也能修仙吗？'],
        ['elder', '剑骨残缺，剑心却完整。蜀山收的，从来都是心。'],
      ] },
      { t: 'scene', id: 'clouds' },
      { t: 'title', text: '登阶问心', sub: '蜀山云海' },
      { t: 'say', lines: [
        ['elder', '这是千阶问心路。每一阶都会映照你心中的恐惧——老夫与你同行，助你一臂之力。'],
        ['hero', '弟子明白！'],
      ] },
      { t: 'ally', id: 'elder' },
      { t: 'hint', text: '清虚长老会自动出剑协助你，跟紧他的节奏' },
      W(20, 0.95, { woodpuppet: 0.25, mudimp: 0.5, yaofire: 0.25 }),
      { t: 'say', lines: [
        ['senior', '最后一关：演武场的试炼木傀儡！咦——它怎么失控了？！'],
        ['elder', '有人动了阵法……小心！'],
      ] },
      { t: 'hint', text: '首领开启“护体”时，先击碎周围的紫色阵眼！' },
      { t: 'boss', id: 'puppet' },
      { t: 'title', text: '锁妖塔异动', sub: '外门大比' },
      { t: 'say', lines: [
        ['narr', '外门大比方至半程，后山的锁妖塔忽然剧烈震荡，塔底封印裂开一道缝隙。'],
        ['elder', '锁妖塔底层的魔物逃出来了！诸弟子结阵——你，跟我来！'],
      ] },
      W(22, 0.85, { shadowwolf: 0.4, mudimp: 0.35, woodpuppet: 0.25 }, { raid: 'mudimp' }),
      { t: 'say', lines: [
        ['boss', '小小外门弟子，也敢拦我？'],
        ['elder', '赤眼魔猿！它蓄力时便是破绽——集中法术打断它！'],
      ] },
      { t: 'boss', id: 'ape' },
      { t: 'say', lines: [
        ['master', '危急之时挺身而出，剑心可嘉。此剑名“青冥”，今日起，便随你左右。'],
        ['hero', '弟子……定不负此剑！'],
        ['elder', '只是锁妖塔为何会突然松动？恐怕……有人在暗中收集“九幽魔核”。'],
      ] },
      { t: 'reward' },
    ],
  },
  // ======================================================================
  {
    no: 2, name: '鬼市迷踪，初试锋芒', scene: 'ghost', color: '#5ae0c8',
    summary: '为追查青溪古镇失踪的魂魄，子夜独入幽冥鬼市，揭穿魔教收集怨气的阴谋。',
    reward: { title: '破妄剑瞳', text: '领悟“破妄剑瞳”，可识破隐身与幻象：幻雾持续时间减半。\n全伤害 +5%，气血上限 +10，心法残页 ×2', pages: 2 },
    steps: [
      { t: 'scene', id: 'ghost' },
      { t: 'title', text: '子夜入市', sub: '幽冥鬼市' },
      { t: 'say', lines: [
        ['narr', '子时三刻，阴阳缝隙悄然开启。一盏盏青色灯笼，在永夜里亮起。'],
        ['hero', '青溪镇失踪的魂魄……线索指向这里。'],
        ['soul', '救……救救我们……戏楼……好冷……'],
      ] },
      { t: 'hint', text: '纸人属木、灯笼鬼属火：金克木，水克火' },
      W(22, 1.0, { paperman: 0.6, ghostlamp: 0.25, jiangshi: 0.15 }),
      { t: 'say', lines: [
        ['narr', '长街尽头，一盏惨白的灯笼缓缓飘来。提灯的身影，帽上写着“一见生财”。'],
        ['boss', '子时已到……活人，止步。'],
      ] },
      { t: 'hint', text: '“幻雾”会遮蔽视野：留意魔怪脚下的五行光环' },
      { t: 'boss', id: 'wuchang' },
      { t: 'title', text: '纸人惊魂', sub: '救出被困魂魄' },
      { t: 'say', lines: [
        ['hero', '这些商贩……身上都有魔修的气息！原来整个鬼市都是魔教的幌子！'],
        ['soul', '它们用灯笼锁住我们……打碎灯笼，我们就能走了……'],
      ] },
      W(24, 0.9, { paperman: 0.45, ghostlamp: 0.35, jiangshi: 0.2 }, { raid: 'paperman' }),
      { t: 'say', lines: [
        ['narr', '百鬼戏楼的大门吱呀开启，台上一具花旦傀儡缓缓起身，水袖翻飞。'],
        ['boss', '咿——呀——这一曲，唱给你的魂儿听～'],
      ] },
      { t: 'hint', text: '花旦的音律会“封法”，暂时锁住你当前的法术——赶快拨轮换一个！' },
      { t: 'boss', id: 'huadan' },
      { t: 'title', text: '画皮真容', sub: '百鬼戏楼' },
      { t: 'say', lines: [
        ['narr', '戏楼深处，满墙都是人皮面具。一个声音从四面八方传来。'],
        ['boss', '蜀山的小娃娃，鬼市可不是你该来的地方。'],
        ['hero', '收集怨气、囚禁魂魄……你们魔教究竟想做什么！'],
        ['boss', '想知道？那就让你的魂儿，也挂到我的墙上吧！'],
      ] },
      W(18, 0.85, { paperman: 0.4, ghostlamp: 0.3, jiangshi: 0.3 }),
      { t: 'hint', text: '千面画皮鬼每换一张脸就换一种五行——跟着它切换法术！' },
      { t: 'boss', id: 'huapi' },
      { t: 'say', lines: [
        ['soul', '谢谢你……我们终于可以回家了……'],
        ['hero', '（看着画皮鬼消散时留下的黑色晶石）这就是……九幽魔核的碎片？'],
        ['elder', '（传音）魔教在收集怨气，为魔核充能。孩子，你看见的，只是冰山一角。'],
      ] },
      { t: 'reward' },
    ],
  },
  // ======================================================================
  {
    no: 3, name: '妖林劫火，剑心初成', scene: 'forest', color: '#80d050',
    summary: '魔核坠落万妖迷林，妖族狂化。救下灵狐少女，与她联手斩断侵蚀圣树的魔根。',
    reward: { title: '御剑化形', text: '结识伙伴“白灵”，领悟御剑化形，确立“斩魔不斩善”的剑道本心。\n全伤害 +5%，气血上限 +10，心法残页 ×2', pages: 2 },
    steps: [
      { t: 'scene', id: 'forest' },
      { t: 'title', text: '瘴气迷途', sub: '万妖迷林' },
      { t: 'say', lines: [
        ['narr', '荧光巨树遮天蔽日，瘴气在沼泽上翻滚。林中的妖族，眼里都泛着不正常的红光。'],
        ['hero', '魔核的气息……就在林子深处。'],
      ] },
      W(22, 1.0, { toad: 0.5, spiderling: 0.3, sporewisp: 0.2 }),
      { t: 'say', lines: [
        ['narr', '沼泽中央，一棵腐朽的老树缓缓转身，枝干间滴落着墨绿的毒液。'],
        ['boss', '沼泽……会吞掉……一切……'],
      ] },
      { t: 'boss', id: 'rottree' },
      { t: 'title', text: '白狐托孤', sub: '救下灵狐' },
      { t: 'say', lines: [
        ['fox', '别、别过来！你们人族……都是来杀妖的！'],
        ['hero', '我不是来杀你的。我是来斩魔的——魔，和妖，不一样。'],
        ['fox', '……你和他们不一样。我叫白灵。圣树快被魔气吃掉了，求你，帮帮我们！'],
        ['hero', '好。我们一起去。'],
      ] },
      { t: 'ally', id: 'fox' },
      { t: 'hint', text: '白灵会放狐火，还会不时为你疗伤' },
      W(24, 0.9, { toad: 0.35, spiderling: 0.35, thorntree: 0.3 }, { raid: 'spiderling' }),
      { t: 'say', lines: [
        ['fox', '小心！是虎王……它本来是林子的守护者，被魔核逼疯了！'],
        ['boss', '吼！！'],
      ] },
      { t: 'boss', id: 'tigerking' },
      { t: 'bark', who: 'fox', text: '虎王大人……对不起……' },
      { t: 'title', text: '圣树之战', sub: '斩断魔根' },
      { t: 'say', lines: [
        ['narr', '圣树之下，一只巨大的蛛后盘踞在魔核之上，蛛丝如网，罩住了半片天空。'],
        ['boss', '嘶嘶……又一个送上门的点心。'],
        ['fox', '就是它！它把魔核种进了圣树的根！'],
        ['hero', '白灵，你护住圣树。这只蜘蛛，交给我。'],
      ] },
      W(18, 0.85, { spiderling: 0.5, sporewisp: 0.25, thorntree: 0.25 }),
      { t: 'hint', text: '蛛后的蛛丝会“封法”；护体时先打掉阵眼' },
      { t: 'boss', id: 'spiderqueen' },
      { t: 'say', lines: [
        ['fox', '圣树……又发光了！谢谢你，人族的剑客。'],
        ['hero', '叫我名字就好。斩魔，不斩善——这是我刚刚才想明白的剑道。'],
        ['fox', '那……以后我跟着你，好不好？我想看看，人族的剑能走多远。'],
      ] },
      { t: 'reward' },
    ],
  },
  // ======================================================================
  {
    no: 4, name: '瀚海孤烟，古卷寻幽', scene: 'desert', color: '#e8b050',
    summary: '深入大漠寻找三百年前封印魔君的“九宫封魔阵”残卷，于崩塌神殿中与魔教争夺。',
    reward: { title: '封魔阵图', text: '获得《封魔阵图》残卷，解锁“御剑飞行”大世界探索能力。\n全伤害 +5%，气血上限 +10，心法残页 ×2', pages: 2 },
    steps: [
      { t: 'scene', id: 'desert' },
      { t: 'title', text: '沙暴遇险', sub: '楼兰古遗迹' },
      { t: 'say', lines: [
        ['elder', '三百年前，初代掌门以“九宫封魔阵”镇压魔君。阵图残卷，就藏在楼兰古国。'],
        ['fox', '好热……这里的沙子里，全是死去的气息。'],
        ['hero', '来了——沙暴里有人！'],
      ] },
      { t: 'ally', id: 'fox' },
      W(22, 1.0, { scorpion: 0.5, skeleton: 0.35, sandspirit: 0.15 }),
      { t: 'say', lines: [
        ['boss', '沙暴之中，你看得见我吗？'],
        ['fox', '是魔教的刺客！他会分身，看准真身！'],
      ] },
      { t: 'boss', id: 'scorpion_assassin' },
      { t: 'title', text: '地宫机关', sub: '黄金神殿' },
      { t: 'say', lines: [
        ['narr', '依照星象推开石门，一座黄金神殿沉睡在流沙之下。殿门两侧的石像，缓缓睁开了眼。'],
        ['boss', '擅闯神殿者……化为黄沙。'],
      ] },
      W(16, 0.9, { skeleton: 0.4, mummy: 0.3, sandspirit: 0.3 }),
      { t: 'hint', text: '石像鬼属土：木克土。护体时打掉阵眼' },
      { t: 'boss', id: 'gargoyle' },
      { t: 'title', text: '沙海夺卷', sub: '崩塌的神殿' },
      { t: 'say', lines: [
        ['narr', '神殿正中，一具戴着黄金王冠的枯骨端坐在王座上，怀中正是那卷残图。'],
        ['boss', '三千年了……谁敢惊扰孤王长眠？'],
        ['hero', '前辈，此卷关乎九州安危，晚辈必须带走！'],
        ['boss', '九州？孤王的国，早已化作黄沙！亡灵大军——起！'],
      ] },
      W(20, 0.85, { skeleton: 0.4, mummy: 0.35, scorpion: 0.25 }, { raid: 'skeleton' }),
      { t: 'hint', text: '法老会“回元”恢复血量——蓄力时全力打断！' },
      { t: 'boss', id: 'pharaoh' },
      { t: 'say', lines: [
        ['narr', '王冠落地，枯骨化为一缕金沙，随风散去。残卷在你手中，微微发烫。'],
        ['fox', '神殿要塌了！快走！'],
        ['hero', '（御剑而起，载着白灵冲出崩塌的穹顶）……这就是御剑飞行吗？'],
      ] },
      { t: 'reward' },
    ],
  },
  // ======================================================================
  {
    no: 5, name: '极北冰封，同门反目', scene: 'ice', color: '#8ad0f8',
    summary: '与大师兄同赴极北寻找万年玄冰玉。冰原极寒诱发心魔，昔日挚友拔剑相向。',
    reward: { title: '剑心蜕变', text: '经历背叛，心境蜕变，突破至剑尊初期，接过守护蜀山的重任。\n全伤害 +5%，气血上限 +10，心法残页 ×2', pages: 2 },
    steps: [
      { t: 'scene', id: 'ice' },
      { t: 'title', text: '极光寻玉', sub: '蓬莱冰原' },
      { t: 'say', lines: [
        ['brother', '师弟，万年玄冰玉能压制魔气，是补全封魔阵的关键。这一路，师兄护着你。'],
        ['hero', '有大师兄在，弟子心里踏实多了。'],
        ['narr', '极光在头顶流淌，冰原寂静得能听见心跳——还有一丝，不属于你们的呼吸。'],
      ] },
      { t: 'ally', id: 'brother' },
      { t: 'hint', text: '冰原魔怪多属水：土克水，落石术、镇岳印正当其时' },
      W(22, 1.0, { icewolf: 0.55, frostwisp: 0.25, snowgolem: 0.2 }),
      { t: 'say', lines: [
        ['narr', '脚下的冰层轰然裂开，一头巨鲸破冰而出，带起漫天冰晶。'],
        ['brother', '寒冰巨鲸！师弟，左边交给我！'],
      ] },
      { t: 'boss', id: 'whale' },
      { t: 'title', text: '心魔暗生', sub: '雪原幻影' },
      { t: 'say', lines: [
        ['brother', '（低声）……又是这个声音。“突破吧，突破了就不会再输给任何人”……'],
        ['hero', '大师兄？你脸色很差。'],
        ['brother', '没事。只是……有些冷。'],
      ] },
      W(20, 0.9, { icewolf: 0.4, frostwisp: 0.35, snowgolem: 0.25 }, { raid: 'icewolf' }),
      { t: 'say', lines: [
        ['boss', '留下来吧……永远留在这片雪里……'],
        ['brother', '（神情恍惚）雪女的幻术……别、别看她的眼睛……'],
      ] },
      { t: 'boss', id: 'snowwoman' },
      { t: 'allyLeave' },
      { t: 'title', text: '冰渊决裂', sub: '玄冰洞窟' },
      { t: 'say', lines: [
        ['narr', '玄冰洞窟深处，万年玄冰玉静静悬浮。大师兄先你一步，伸手握住了它。'],
        ['hero', '大师兄，拿到了！我们快回——'],
        ['brother', '回去？回去继续做那个永远差一步的“大师兄”吗？'],
        ['hero', '……你在说什么？'],
        ['brother', '魔君答应我，只要献上冰玉，就让我一步登天。师弟，把剑放下。'],
        ['hero', '大师兄！醒醒！那是心魔在说话！'],
        ['boss', '把冰玉交给我。不要逼我对你出剑。'],
      ] },
      W(14, 0.9, { frostwisp: 0.5, icewolf: 0.5 }),
      { t: 'hint', text: '玄霜剑客的招式与你同源：他蓄力时，正是唤醒他的机会！' },
      { t: 'boss', id: 'xuanshuang' },
      { t: 'say', lines: [
        ['brother', '（魔气从剑上褪去）……我输了。原来，我一直输给的，是自己。'],
        ['hero', '大师兄，跟我回蜀山。'],
        ['brother', '回不去了。冰玉……你拿去。替我……守住蜀山。'],
        ['narr', '他转身走入风雪，再也没有回头。你握着冰玉，第一次明白了“剑尊”二字的重量。'],
      ] },
      { t: 'reward' },
    ],
  },
  // ======================================================================
  {
    no: 6, name: '沧海龙吟，借力镇魔', scene: 'deepsea', color: '#40a8d8',
    summary: '魔教欲炸毁东海海眼。潜入深海求援龙族，通过龙宫试炼，与龙太子并肩守护海眼。',
    reward: { title: '水火相济', text: '获得东海龙族结盟承诺，习得水火相济的合击剑阵。\n全伤害 +5%，气血上限 +10，心法残页 ×2', pages: 2 },
    steps: [
      { t: 'scene', id: 'deepsea' },
      { t: 'title', text: '避水入海', sub: '东海归墟' },
      { t: 'say', lines: [
        ['elder', '魔教要炸毁东海海眼，放出海底魔核。若海眼一破，九州将成泽国！'],
        ['hero', '弟子这就下海，求龙族出手。'],
        ['narr', '避水诀护体，你沉入归墟。发光的珊瑚间，一条黑蛟正吞吃着龙宫的巡海夜叉。'],
      ] },
      W(20, 1.0, { fishman: 0.6, jellyfish: 0.25, crab: 0.15 }),
      { t: 'say', lines: [
        ['boss', '龙族？呵，我早已不是龙族！'],
      ] },
      { t: 'boss', id: 'jiao' },
      { t: 'title', text: '龙宫试炼', sub: '龙族古阵' },
      { t: 'say', lines: [
        ['king', '人族小儿，龙族为何要信你？三百年前，人族也曾许诺，却让我龙族血染东海。'],
        ['hero', '晚辈不求龙王信我，只求龙王看我——看我能不能守住这片海。'],
        ['king', '好。古阵之中，若你能撑过暗影水母的潮汐，本王便信你一次。'],
      ] },
      W(20, 0.9, { jellyfish: 0.45, fishman: 0.35, crab: 0.2 }),
      { t: 'boss', id: 'jellymother' },
      { t: 'say', lines: [
        ['prince', '父王，他做到了！让我和他一起去海眼吧！'],
        ['king', '……去吧，澈儿。让魔教看看，龙族的牙还没有钝。'],
      ] },
      { t: 'title', text: '海眼保卫战', sub: '归墟海眼' },
      { t: 'ally', id: 'prince' },
      { t: 'hint', text: '龙太子敖澈会召唤水龙冲击敌阵' },
      W(24, 0.85, { fishman: 0.4, crab: 0.3, jellyfish: 0.3 }, { raid: 'fishman' }),
      { t: 'say', lines: [
        ['boss', '龙族与人族，今日一并葬于归墟！'],
        ['prince', '玄冥！魔君四大护法之一……他的重水能压碎龙鳞！'],
        ['hero', '那就在它压下来之前——打断它！'],
      ] },
      { t: 'boss', id: 'xuanming' },
      { t: 'say', lines: [
        ['king', '海眼已固。人族剑客，龙族欠你一份情。来日魔君现世，东海龙兵，听你调遣。'],
        ['prince', '一言为定！下次，换我们龙族去帮你！'],
      ] },
      { t: 'reward' },
    ],
  },
  // ======================================================================
  {
    no: 7, name: '业火焚天，重铸神兵', scene: 'lava', color: '#ff6a30',
    summary: '佩剑青冥被魔器震断。独入不周山火口寻找太古陨铁，以精血剑意重铸“封魔剑”。',
    reward: { title: '封魔剑', text: '获得终极武器“封魔剑”，完成肉身与剑意的终极蜕变。\n全伤害 +5%，气血上限 +10，心法残页 ×2', pages: 2 },
    steps: [
      { t: 'scene', id: 'lava' },
      { t: 'title', text: '剑断绝境', sub: '不周赤焰山' },
      { t: 'say', lines: [
        ['narr', '阻击魔君先锋一战，青冥剑被魔器震成两截。你看着断剑，第一次感到无力。'],
        ['fox', '不周山的火口里，有能重铸神兵的太古陨铁……可是那里是炼狱啊！'],
        ['hero', '剑断了，可以重铸。心若断了，就什么都没有了。我去。'],
      ] },
      W(22, 1.0, { lavaimp: 0.6, firecrow: 0.25, obsidian: 0.15 }),
      { t: 'say', lines: [
        ['narr', '岩浆翻涌，一只巨蜥从火海中缓缓浮起。'],
      ] },
      { t: 'hint', text: '火海魔怪多属火：水克火，冰锥、玄冰封、沧浪诀正好派上用场' },
      { t: 'boss', id: 'lizard' },
      { t: 'title', text: '火海寻铁', sub: '地心业火' },
      { t: 'say', lines: [
        ['smith', '……又一个想取陨铁的人。上一个这样的人，三百年前，叫做蜀山初代掌门。'],
        ['hero', '您是……？'],
        ['smith', '我是当年为他铸剑的匠人，一缕残魂罢了。想要陨铁？先过了守火的魔偶。'],
      ] },
      W(20, 0.9, { lavaimp: 0.4, obsidian: 0.35, firecrow: 0.25 }, { raid: 'lavaimp' }),
      { t: 'boss', id: 'obsidiangolem' },
      { t: 'title', text: '以心铸剑', sub: '火山核心' },
      { t: 'say', lines: [
        ['narr', '陨铁就在火山核心——被一尊上古火魔紧紧握在手中。'],
        ['boss', '又一个想取太古陨铁的蝼蚁？化为灰烬吧！'],
        ['smith', '孩子，这一战，你只能靠自己的剑意。记住：剑在人在，心在剑在！'],
      ] },
      W(16, 0.85, { lavaimp: 0.4, firecrow: 0.35, obsidian: 0.25 }),
      { t: 'hint', text: '炎魔二阶段会引爆全场熔岩：拼命打断它的蓄力！' },
      { t: 'boss', id: 'flamedemon' },
      { t: 'say', lines: [
        ['smith', '以精血为引，以剑意为锤——铸！'],
        ['narr', '断裂的青冥融入陨铁，在地心业火中重生。剑身之上，浮现出四个古篆：封魔·镇世。'],
        ['hero', '这就是……初代掌门的封魔剑。'],
        ['smith', '三百年了，它终于等到了新的主人。去吧——魔君，快醒了。'],
      ] },
      { t: 'reward' },
    ],
  },
  // ======================================================================
  {
    no: 8, name: '碎星陨落，破晓前夕', scene: 'stars', color: '#a080ff',
    summary: '天空裂开，魔君破封在即。飞升至碎星天宫，收集历代剑仙剑意，撕开魔域屏障。',
    reward: { title: '万剑归宗·封魔', text: '继承历代剑仙之力，解锁终极奥义“万剑归宗·封魔”。\n全伤害 +5%，气血上限 +10，心法残页 ×3', pages: 3 },
    steps: [
      { t: 'scene', id: 'stars' },
      { t: 'title', text: '登临废墟', sub: '碎星天宫' },
      { t: 'say', lines: [
        ['narr', '九霄之上，天穹裂开一道血色的缝。蜀山大阵将你送上了上古仙魔大战遗留的碎星天宫。'],
        ['ancestor', '……后来者。你终于来了。'],
        ['hero', '是……历代剑仙的残影？'],
        ['ancestor', '我们的剑意散落在这片星海中。收集它们，补全封魔大阵——我们，与你同行。'],
      ] },
      { t: 'ally', id: 'ancestor' },
      { t: 'hint', text: '剑仙残影会降下剑雨协助你' },
      W(22, 0.95, { voidimp: 0.5, stareye: 0.25, fallen: 0.25 }),
      { t: 'say', lines: [
        ['boss', '天宫……不容……擅入……'],
        ['ancestor', '他曾是镇守天宫的天兵统领，执念未散，被魔气所侵。'],
      ] },
      { t: 'boss', id: 'heavenguard' },
      { t: 'title', text: '先祖遗志', sub: '星海废墟' },
      { t: 'say', lines: [
        ['narr', '失重的废墟间，一颗巨大的魔眼缓缓睁开，四周的星辰开始倒转。'],
        ['ancestor', '星陨魔眼——它会扭曲你的法术。稳住剑心！'],
      ] },
      W(18, 0.9, { stareye: 0.4, voidimp: 0.35, fallen: 0.25 }, { raid: 'voidimp' }),
      { t: 'boss', id: 'stareyeboss' },
      { t: 'title', text: '斩破星幕', sub: '魔域入口' },
      { t: 'say', lines: [
        ['boss', '你就是那个毁了玄冥的小子？来，让我看看你的剑。'],
        ['hero', '修罗……魔君麾下最强的魔将。'],
        ['boss', '六臂六刃，杀尽一切！'],
        ['ancestor', '孩子，我们以剑意为你开路。斩了它，星幕自破！'],
      ] },
      W(16, 0.85, { fallen: 0.35, voidimp: 0.35, stareye: 0.3 }),
      { t: 'hint', text: '修罗蓄力频繁：保留伤害最高的法术专门打断！' },
      { t: 'boss', id: 'shura' },
      { t: 'say', lines: [
        ['narr', '修罗倒下，笼罩九霄的魔气屏障被一剑撕开。屏障之后，是一片翻涌的血海。'],
        ['ancestor', '历代剑仙之力，已归于你身。万剑归宗·封魔——这是我们最后的礼物。'],
        ['hero', '前辈们……弟子去了。'],
      ] },
      { t: 'reward' },
    ],
  },
  // ======================================================================
  {
    no: 9, name: '九幽血战，一剑封魔', scene: 'blood', color: '#e0304a',
    summary: '孤身乘剑渡九幽血海，斩碎心魔，与彻底苏醒的天煞魔君决战，以封魔剑重铸封印。',
    reward: { title: '一剑封魔', text: '魔君伏诛，九幽裂隙闭合。你成为新一代蜀山之主，守护人间烟火。\n全伤害 +5%，气血上限 +10，心法残页 ×3', pages: 3 },
    steps: [
      { t: 'scene', id: 'blood' },
      { t: 'title', text: '血海孤舟', sub: '九幽血海' },
      { t: 'say', lines: [
        ['prince', '东海龙兵到！人族剑客，外围交给我们！'],
        ['fox', '我也来了！说好了要看你的剑能走多远——可不能在这里停下！'],
        ['hero', '多谢诸位。魔殿，我一个人去。'],
      ] },
      { t: 'ally', id: 'fox' },
      W(22, 0.95, { bloodimp: 0.5, heartshade: 0.25, bonewarrior: 0.25 }),
      { t: 'say', lines: [
        ['boss', '魔殿之门，由我镇守。'],
        ['fox', '血海魔龙！我缠住它的尾巴，你攻它的头！'],
      ] },
      { t: 'boss', id: 'blooddragon' },
      { t: 'allyLeave' },
      { t: 'title', text: '心魔终试', sub: '魔殿长廊' },
      { t: 'say', lines: [
        ['narr', '魔殿长廊两侧，一幕幕幻象浮现：燃烧的青溪古镇，走入风雪的大师兄……'],
        ['demon', '你救不了青溪。你留不住你的师兄。你以为，你能救得了这天下？'],
        ['hero', '我救不了所有人。但我不会因此停下。'],
        ['narr', '幻象尽头，一个与你一模一样的身影，缓缓抬起了没有五官的脸。'],
        ['boss', '我就是你。你会的，我都会。'],
      ] },
      W(16, 0.9, { heartshade: 0.5, bloodimp: 0.3, bonewarrior: 0.2 }, { raid: 'bloodimp' }),
      { t: 'boss', id: 'faceless' },
      { t: 'title', text: '宿命决战', sub: '白骨魔殿' },
      { t: 'say', lines: [
        ['narr', '白骨魔殿的王座上，天煞魔君睁开双眼。整片血海，随之沸腾。'],
        ['demon', '区区剑骨残缺的凡人……也配执掌封魔剑？'],
        ['hero', '剑骨残缺，剑心完整。三百年前的封印，今日由我来续。'],
        ['demon', '那就让本座看看——蜀山最后的剑，能有多锋利！'],
      ] },
      { t: 'hint', text: '魔君三阶段会展开“遮天魔相”：照提示依次点亮封魔大阵的符印！' },
      { t: 'boss', id: 'demonlord' },
      { t: 'say', lines: [
        ['narr', '封魔剑贯穿魔相，九道金光自天而降，将魔君重新锁入九幽深处。'],
        ['demon', '不可能……一个凡人……三百年后……我还会……'],
        ['hero', '三百年后，蜀山依然会有人握剑。'],
        ['narr', '九幽裂隙缓缓闭合。血色褪去，天光破晓。'],
        ['fox', '你做到了！你真的做到了！'],
        ['elder', '回来吧，孩子。蜀山……需要一位新的掌门了。'],
        ['narr', '后来，人们说蜀山之巅住着一位剑尊。他常常御剑下山，去青溪古镇，喝一碗阿婆煮的茶。'],
      ] },
      { t: 'reward' },
    ],
  },
];

/** 自由试炼：沿用早期的五波 + 镇山魔君 */
export const TRIAL = {
  no: 0, name: '自由试炼', color: '#a070e0', trial: true,
  summary: '不涉剧情的五波试炼，可任选场景。',
  steps: [
    { t: 'title', text: '山门妖踪', sub: '小妖近身会连续抓挠，见红色叹号速斩' },
    W(18, 0.82, { mudimp: 1 }),
    { t: 'title', text: '幽魂夜行', sub: '幽魂会远程放妖弹，点击可击碎' },
    W(22, 0.74, { mudimp: 0.65, yaofire: 0.35 }),
    { t: 'title', text: '山魈拦路', sub: '重甲魔怪威能高，优先斩杀' },
    W(24, 0.9, { mudimp: 0.58, yaofire: 0.22, woodpuppet: 0.2 }),
    { t: 'title', text: '群魔乱舞', sub: '妖气冲天，稳住心神' },
    W(24, 0.82, { mudimp: 0.55, yaofire: 0.25, woodpuppet: 0.2 }),
    { t: 'boss', id: 'zhenshan' },
  ],
};

/**
 * 把一章拆成若干小节（以 title 为界），供地图模式逐节游玩。
 * 每节开头补上“前情”：当时所在场景、已在队的协同 NPC。
 */
export function sectionsOf(ch) {
  const secs = [];
  let cur = null;
  let pending = [];
  for (const s of ch.steps) {
    if (s.t === 'title') {
      cur = { title: s.text, sub: s.sub || '', steps: [...pending, s] };
      pending = [];
      secs.push(cur);
    } else if (!cur || s.t === 'scene') pending.push(s); // 换场景归到下一节
    else cur.steps.push(s);
  }
  if (cur && pending.length) cur.steps.push(...pending);
  // 前情：场景与协同状态
  let scene = ch.scene;
  let ally = null;
  secs.forEach((sec, k) => {
    const prelude = [];
    if (!sec.steps.some((s) => s.t === 'scene')) prelude.push({ t: 'scene', id: scene });
    if (ally) prelude.push({ t: 'ally', id: ally });
    sec.steps = [...prelude, ...sec.steps];
    sec.index = k;
    sec.bosses = sec.steps.filter((s) => s.t === 'boss').map((s) => s.id);
    const line = sec.steps.find((s) => s.t === 'say')?.lines?.[0];
    sec.teaser = line ? line[1] : '';
    for (const s of sec.steps) {
      if (s.t === 'scene') scene = s.id;
      if (s.t === 'ally') ally = s.id;
      if (s.t === 'allyLeave') ally = null;
    }
    sec.scene = scene;
  });
  return secs;
}
