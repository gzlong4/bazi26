import { calculateRelation, getShen } from 'cantian-tymext';
import {
  ChildLimit,
  DefaultEightCharProvider,
  EightChar,
  Gender,
  HeavenStem,
  LunarHour,
  LunarSect2EightCharProvider,
  SixtyCycle,
  SolarTime,
} from 'tyme4ts';

const eightCharProvider1 = new DefaultEightCharProvider();
const eightCharProvider2 = new LunarSect2EightCharProvider();

// =====================================================================
// 基础映射表
// =====================================================================

const WUXING: Record<string, string> = {
  '甲':'木','乙':'木','丙':'火','丁':'火',
  '戊':'土','己':'土','庚':'金','辛':'金','壬':'水','癸':'水'
};
const ZHI_WUXING: Record<string, string> = {
  '子':'水','丑':'土','寅':'木','卯':'木','辰':'土','巳':'火',
  '午':'火','未':'土','申':'金','酉':'金','戌':'土','亥':'水'
};
const SHENG: Record<string, string> = {'木':'火','火':'土','土':'金','金':'水','水':'木'};
const KE: Record<string, string>    = {'木':'土','火':'金','土':'水','金':'木','水':'火'};
const BEI_SHENG: Record<string, string> = {'火':'木','土':'火','金':'土','水':'金','木':'水'};

// 地支藏干 + 权重（本气1.0，中气0.5，余气0.3）
const ZHI_HIDDEN: Record<string, Array<[string, number]>> = {
  '子':[['癸',1.0]],
  '丑':[['己',1.0],['癸',0.5],['辛',0.3]],
  '寅':[['甲',1.0],['丙',0.5],['戊',0.3]],
  '卯':[['乙',1.0]],
  '辰':[['戊',1.0],['乙',0.5],['癸',0.3]],
  '巳':[['丙',1.0],['庚',0.5],['戊',0.3]],
  '午':[['丁',1.0],['己',0.5]],
  '未':[['己',1.0],['丁',0.5],['乙',0.3]],
  '申':[['庚',1.0],['壬',0.5],['戊',0.3]],
  '酉':[['辛',1.0]],
  '戌':[['戊',1.0],['辛',0.5],['丁',0.3]],
  '亥':[['壬',1.0],['甲',0.5]]
};

// ── 六合 ──
const LIUHE: Record<string, string> = {
  '子':'丑','丑':'子','寅':'亥','亥':'寅',
  '卯':'戌','戌':'卯','辰':'酉','酉':'辰',
  '巳':'申','申':'巳','午':'未','未':'午'
};
const LIUHE_ELEMENT: Record<string, string> = {
  '子丑':'土','丑子':'土','寅亥':'木','亥寅':'木',
  '卯戌':'火','戌卯':'火','辰酉':'金','酉辰':'金',
  '巳申':'水','申巳':'水','午未':'土','未午':'土'
};

// ── 六冲 ──
const LIUCHONG: Record<string, string> = {
  '子':'午','午':'子','丑':'未','未':'丑',
  '寅':'申','申':'寅','卯':'酉','酉':'卯',
  '辰':'戌','戌':'辰','巳':'亥','亥':'巳'
};

// ── 六害 ──
const LIUHAI: Record<string, string> = {
  '子':'未','未':'子','丑':'午','午':'丑',
  '寅':'巳','巳':'寅','卯':'辰','辰':'卯',
  '申':'亥','亥':'申','酉':'戌','戌':'酉'
};

// ── 三合局 ──
const SANHE_GROUPS: Array<[string,string,string,string]> = [
  ['申','子','辰','水'],
  ['寅','午','戌','火'],
  ['亥','卯','未','木'],
  ['巳','酉','丑','金'],
];

// ── 三会方 ──
const SANHUI_GROUPS: Array<[string,string,string,string]> = [
  ['寅','卯','辰','木'],
  ['巳','午','未','火'],
  ['申','酉','戌','金'],
  ['亥','子','丑','水'],
];

// ── 三刑 ──
const XING_MAP: Record<string, string[]> = {
  '寅':['巳'],'巳':['申'],'申':['寅'],
  '丑':['戌'],'戌':['未'],'未':['丑'],
  '子':['卯'],'卯':['子'],
};
const ZIXING = new Set(['午','酉','亥','辰']);

// ── 天干五合 ──
const TIANGAN_HE: Array<[string,string,string]> = [
  ['甲','己','土'],['乙','庚','金'],['丙','辛','水'],['丁','壬','木'],['戊','癸','火']
];

// ── 神煞查表 ──
const YANGREN: Record<string, string> = {
  '甲':'卯','丙':'午','戊':'午','庚':'酉','壬':'子'
};
const JIANGXING: Record<string, string> = {
  '申':'子','子':'子','辰':'子','寅':'午','午':'午','戌':'午',
  '亥':'卯','卯':'卯','未':'卯','巳':'酉','酉':'酉','丑':'酉',
};
const YIMA: Record<string, string> = {
  '申':'寅','子':'寅','辰':'寅','寅':'申','午':'申','戌':'申',
  '亥':'巳','卯':'巳','未':'巳','巳':'亥','酉':'亥','丑':'亥',
};
const TIANXI: Record<string, string> = {
  '子':'酉','丑':'申','寅':'未','卯':'午','辰':'巳','巳':'辰',
  '午':'卯','未':'寅','申':'丑','酉':'子','戌':'亥','亥':'戌'
};
const HONGLUAN: Record<string, string> = {
  '子':'卯','丑':'寅','寅':'丑','卯':'子','辰':'亥','巳':'戌',
  '午':'酉','未':'申','申':'未','酉':'午','戌':'巳','亥':'辰'
};
const HUAGAI: Record<string, string> = {
  '申':'辰','子':'辰','辰':'辰','寅':'戌','午':'戌','戌':'戌',
  '亥':'未','卯':'未','未':'未','巳':'丑','酉':'丑','丑':'丑',
};
const GUCHENG: Record<string, string> = {
  '寅':'巳','卯':'巳','辰':'巳','巳':'申','午':'申','未':'申',
  '申':'亥','酉':'亥','戌':'亥','亥':'寅','子':'寅','丑':'寅',
};
const GUASU: Record<string, string> = {
  '寅':'丑','卯':'丑','辰':'丑','巳':'辰','午':'辰','未':'辰',
  '申':'未','酉':'未','戌':'未','亥':'戌','子':'戌','丑':'戌',
};
const JIESHA: Record<string, string> = {
  '申':'巳','子':'巳','辰':'巳','寅':'亥','午':'亥','戌':'亥',
  '亥':'申','卯':'申','未':'申','巳':'寅','酉':'寅','丑':'寅',
};
const ZHAISHA: Record<string, string> = {
  '申':'午','子':'午','辰':'午','寅':'子','午':'子','戌':'子',
  '亥':'酉','卯':'酉','未':'酉','巳':'卯','酉':'卯','丑':'卯',
};
const WENCHANG: Record<string, string> = {
  '甲':'巳','乙':'午','丙':'申','丁':'酉','戊':'申',
  '己':'酉','庚':'亥','辛':'子','壬':'寅','癸':'卯'
};
const TIANYI_YANG: Record<string, string[]> = {
  '甲':['丑','未'],'乙':['子','申'],'丙':['亥','酉'],'丁':['亥','酉'],
  '戊':['丑','未'],'己':['子','申'],'庚':['丑','未'],'辛':['寅','午'],
  '壬':['卯','巳'],'癸':['卯','巳']
};

// 六十甲子空亡表（基于日柱干支）
const JIAZI_KONGWANG: Record<string, string[]> = {
  '甲子':['戌','亥'],'乙丑':['戌','亥'],'丙寅':['戌','亥'],'丁卯':['戌','亥'],
  '戊辰':['戌','亥'],'己巳':['戌','亥'],'庚午':['戌','亥'],'辛未':['戌','亥'],
  '壬申':['戌','亥'],'癸酉':['戌','亥'],
  '甲戌':['申','酉'],'乙亥':['申','酉'],'丙子':['申','酉'],'丁丑':['申','酉'],
  '戊寅':['申','酉'],'己卯':['申','酉'],'庚辰':['申','酉'],'辛巳':['申','酉'],
  '壬午':['申','酉'],'癸未':['申','酉'],
  '甲申':['午','未'],'乙酉':['午','未'],'丙戌':['午','未'],'丁亥':['午','未'],
  '戊子':['午','未'],'己丑':['午','未'],'庚寅':['午','未'],'辛卯':['午','未'],
  '壬辰':['午','未'],'癸巳':['午','未'],
  '甲午':['辰','巳'],'乙未':['辰','巳'],'丙申':['辰','巳'],'丁酉':['辰','巳'],
  '戊戌':['辰','巳'],'己亥':['辰','巳'],'庚子':['辰','巳'],'辛丑':['辰','巳'],
  '壬寅':['辰','巳'],'癸卯':['辰','巳'],
  '甲辰':['寅','卯'],'乙巳':['寅','卯'],'丙午':['寅','卯'],'丁未':['寅','卯'],
  '戊申':['寅','卯'],'己酉':['寅','卯'],'庚戌':['寅','卯'],'辛亥':['寅','卯'],
  '壬子':['寅','卯'],'癸丑':['寅','卯'],
  '甲寅':['子','丑'],'乙卯':['子','丑'],'丙辰':['子','丑'],'丁巳':['子','丑'],
  '戊午':['子','丑'],'己未':['子','丑'],'庚申':['子','丑'],'辛酉':['子','丑'],
  '壬戌':['子','丑'],'癸亥':['子','丑'],
};

const GAN_LIST = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
const ZHI_LIST = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];

// =====================================================================
// 原有辅助函数（保持不变）
// =====================================================================

export const buildHideHeavenObject = (heavenStem: HeavenStem | null | undefined, me: HeavenStem) => {
  if (!heavenStem) return undefined;
  return {
    天干: heavenStem.toString(),
    十神: me.getTenStar(heavenStem).toString(),
  };
};

export const buildSixtyCycleObject = (sixtyCycle: SixtyCycle, me?: HeavenStem) => {
  const heavenStem = sixtyCycle.getHeavenStem();
  const earthBranch = sixtyCycle.getEarthBranch();
  if (!me) me = heavenStem;
  return {
    天干: {
      天干: heavenStem.toString(),
      五行: heavenStem.getElement().toString(),
      阴阳: heavenStem.getYinYang() === 1 ? '阳' : '阴',
      十神: me === heavenStem ? undefined : me.getTenStar(heavenStem).toString(),
    },
    地支: {
      地支: earthBranch.toString(),
      五行: earthBranch.getElement().toString(),
      阴阳: earthBranch.getYinYang() === 1 ? '阳' : '阴',
      藏干: {
        主气: buildHideHeavenObject(earthBranch.getHideHeavenStemMain(), me),
        中气: buildHideHeavenObject(earthBranch.getHideHeavenStemMiddle(), me),
        余气: buildHideHeavenObject(earthBranch.getHideHeavenStemResidual(), me),
      },
    },
    纳音: sixtyCycle.getSound().toString(),
    旬: sixtyCycle.getTen().toString(),
    空亡: sixtyCycle.getExtraEarthBranches().join(''),
    星运: me.getTerrain(earthBranch).toString(),
    自坐: heavenStem.getTerrain(earthBranch).toString(),
  };
};

const buildGodsObject = (eightChar: EightChar, gender: 0 | 1) => {
  const gods = getShen(eightChar.toString(), gender);
  return { 年柱: gods[0], 月柱: gods[1], 日柱: gods[2], 时柱: gods[3] };
};

const buildDecadeFortuneObject = (solarTime: SolarTime, gender: Gender, me: HeavenStem) => {
  const childLimit = ChildLimit.fromSolarTime(solarTime, gender);
  let decadeFortune = childLimit.getStartDecadeFortune();
  const firstStartAge = decadeFortune.getStartAge();
  const startDate = childLimit.getEndTime();
  const decadeFortuneObjects: any[] = [];
  for (let i = 0; i < 10; i++) {
    const sixtyCycle = decadeFortune.getSixtyCycle();
    const heavenStem = sixtyCycle.getHeavenStem();
    const earthBranch = sixtyCycle.getEarthBranch();
    const startYear = decadeFortune.getStartSixtyCycleYear().getYear();
    const endYear   = decadeFortune.getEndSixtyCycleYear().getYear();
    decadeFortuneObjects.push({
      干支: sixtyCycle.toString(),
      开始年份: startYear,
      结束: endYear,
      天干十神: me.getTenStar(heavenStem).getName(),
      地支十神: earthBranch.getHideHeavenStems().map(hs => me.getTenStar(hs.getHeavenStem()).getName()),
      地支藏干: earthBranch.getHideHeavenStems().map(hs => hs.toString()),
      开始年龄: decadeFortune.getStartAge(),
      结束年龄: decadeFortune.getEndAge(),
      天干主导年: Array.from({length: 5}, (_, k) => startYear + k),
      地支主导年: Array.from({length: 5}, (_, k) => startYear + 5 + k),
      交脱期: [startYear - 1, endYear + 1],
    });
    decadeFortune = decadeFortune.next(1);
  }
  return {
    起运日期: `${startDate.getYear()}-${startDate.getMonth()}-${startDate.getDay()}`,
    起运年龄: firstStartAge,
    大运: decadeFortuneObjects,
  };
};

// =====================================================================
// 新增模块 1：完整刑冲合会
// =====================================================================

function buildCompleteXingChong(allZhi: string[], pillarNames: string[]): any {
  const result: any = { 六合:[], 六冲:[], 三合:[], 三会:[], 六害:[], 三刑:[], 自刑:[], 天干五合:[] };

  for (let i = 0; i < allZhi.length; i++) {
    for (let j = i + 1; j < allZhi.length; j++) {
      const z1 = allZhi[i], z2 = allZhi[j];
      const p1 = pillarNames[i], p2 = pillarNames[j];
      if (LIUHE[z1] === z2)
        result.六合.push({ 地支:[z1,z2], 柱位:[p1,p2], 化:LIUHE_ELEMENT[z1+z2]||LIUHE_ELEMENT[z2+z1]||'' });
      if (LIUCHONG[z1] === z2)
        result.六冲.push({ 地支:[z1,z2], 柱位:[p1,p2] });
      if (LIUHAI[z1] === z2)
        result.六害.push({ 地支:[z1,z2], 柱位:[p1,p2] });
      if (XING_MAP[z1]?.includes(z2))
        result.三刑.push({ 刑方:z1, 被刑:z2, 柱位:[p1,p2] });
    }
    const z = allZhi[i];
    if (ZIXING.has(z) && allZhi.filter(x => x === z).length > 1)
      if (!result.自刑.find((r: any) => r.地支 === z))
        result.自刑.push({ 地支:z, 柱位:pillarNames.filter((_,idx) => allZhi[idx] === z) });
  }

  for (const [z1,z2,z3,elem] of SANHE_GROUPS) {
    const present: Array<{zhi:string,pillar:string}> = [];
    const missing: string[] = [];
    [z1,z2,z3].forEach(z => {
      const idx = allZhi.indexOf(z);
      if (idx >= 0) present.push({zhi:z, pillar:pillarNames[idx]});
      else missing.push(z);
    });
    if (present.length >= 2)
      result.三合.push({ 局:`${z1}${z2}${z3}`, 五行:elem, 已有:present, 缺:missing, 完整:missing.length===0, 类型:missing.length===0?'三合':'半合' });
  }

  for (const [z1,z2,z3,elem] of SANHUI_GROUPS) {
    const present: Array<{zhi:string,pillar:string}> = [];
    const missing: string[] = [];
    [z1,z2,z3].forEach(z => {
      const idx = allZhi.indexOf(z);
      if (idx >= 0) present.push({zhi:z, pillar:pillarNames[idx]});
      else missing.push(z);
    });
    if (present.length >= 2)
      result.三会.push({ 方:`${z1}${z2}${z3}`, 五行:elem, 已有:present, 缺:missing, 完整:missing.length===0 });
  }

  return result;
}

// =====================================================================
// 新增模块 2：天干五合检测
// =====================================================================

function buildTianganHe(allGan: string[], pillarNames: string[]): any[] {
  const result: any[] = [];
  for (const [g1,g2,elem] of TIANGAN_HE) {
    const idx1 = allGan.indexOf(g1), idx2 = allGan.indexOf(g2);
    if (idx1 >= 0 && idx2 >= 0)
      result.push({ 天干:[g1,g2], 柱位:[pillarNames[idx1],pillarNames[idx2]], 化:elem });
  }
  return result;
}

// =====================================================================
// 新增模块 3：增强神煞
// =====================================================================

function buildEnhancedShensha(riGan: string, nianZhi: string, yueZhi: string, riZhi: string, shiZhi: string): any {
  const allZhi = [nianZhi, yueZhi, riZhi, shiZhi];
  const inChart = (z: string) => allZhi.includes(z);

  const kongwang = JIAZI_KONGWANG[riGan + riZhi] || [];
  const yangren  = YANGREN[riGan] || '';
  const yima_ri  = YIMA[riZhi]   || '';
  const yima_n   = YIMA[nianZhi] || '';
  const jiangxing = JIANGXING[riZhi] || '';
  const huagai   = HUAGAI[nianZhi]  || '';
  const gucheng  = GUCHENG[nianZhi] || '';
  const guasu    = GUASU[nianZhi]   || '';
  const jiesha   = JIESHA[riZhi]   || '';
  const zhaisha  = ZHAISHA[riZhi]  || '';
  const tianxi   = TIANXI[nianZhi]  || '';
  const hongluan = HONGLUAN[nianZhi]|| '';
  const wenchang = WENCHANG[riGan]  || '';
  const tianyi   = TIANYI_YANG[riGan] || [];

  return {
    空亡:     { 支:kongwang, 在命局:kongwang.filter(inChart) },
    羊刃:     { 支:yangren,  在命局:inChart(yangren) },
    将星:     { 支:jiangxing, 在命局:inChart(jiangxing) },
    驿马:     { 日支推:yima_ri, 日支在命局:inChart(yima_ri), 年支推:yima_n, 年支在命局:inChart(yima_n) },
    华盖:     { 支:huagai,  在命局:inChart(huagai) },
    孤辰:     { 支:gucheng, 在命局:inChart(gucheng) },
    寡宿:     { 支:guasu,   在命局:inChart(guasu) },
    劫煞:     { 支:jiesha,  在命局:inChart(jiesha) },
    灾煞:     { 支:zhaisha, 在命局:inChart(zhaisha) },
    天喜:     { 支:tianxi,  在命局:inChart(tianxi) },
    红鸾:     { 支:hongluan,在命局:inChart(hongluan) },
    文昌:     { 支:wenchang,在命局:inChart(wenchang) },
    天乙贵人: { 支:tianyi,  在命局:tianyi.filter(inChart) },
  };
}

// =====================================================================
// 新增模块 4：日主旺弱精算
// =====================================================================

function calcRizhuStrength(riGan: string, allGan: string[], allZhi: string[], yueZhi: string): any {
  const riElem = WUXING[riGan] || '';
  let sup = 0, weak = 0;

  // 月令司令（权重×3）
  for (const [g, w] of ZHI_HIDDEN[yueZhi] || []) {
    const e = WUXING[g] || '';
    if (e === riElem)             sup  += w * 3.0;
    else if (SHENG[e] === riElem) sup  += w * 2.4;
    else if (KE[e] === riElem)    weak += w * 2.4;
    else if (SHENG[riElem] === e) weak += w * 1.8;
  }

  // 天干
  for (const g of allGan) {
    if (g === riGan) continue;
    const e = WUXING[g] || '';
    if (e === riElem)             sup  += 2.0;
    else if (SHENG[e] === riElem) sup  += 1.6;
    else if (KE[e] === riElem)    weak += 1.6;
    else if (SHENG[riElem] === e) weak += 1.2;
  }

  // 地支通根
  const tonggen: string[] = [];
  for (const z of allZhi) {
    for (const [g, w] of ZHI_HIDDEN[z] || []) {
      const e = WUXING[g] || '';
      if (e === riElem) {
        sup += w * 1.5;
        if (!tonggen.includes(z)) tonggen.push(z);
      } else if (SHENG[e] === riElem) sup  += w * 1.2;
      else if (KE[e] === riElem)      weak += w * 1.0;
      else if (SHENG[riElem] === e)   weak += w * 0.8;
    }
  }

  const raw   = Math.max(0, sup - weak * 0.4);
  const score = Math.min(100, Math.round((raw / 28) * 100));
  const level = score>=75?'极旺':score>=62?'旺':score>=50?'偏旺':score>=38?'中':score>=26?'偏弱':score>=15?'弱':'极弱';
  const dom   = score>=75?'very_strong':score>=62?'strong':score>=50?'slightly_strong':score>=38?'balanced':score>=26?'slightly_weak':score>=15?'weak':'very_weak';

  return { 旺弱分值:score, 旺弱等级:level, dominance:dom, 通根地支:tonggen, 月令司令:yueZhi, 支撑分:+sup.toFixed(2), 削弱分:+weak.toFixed(2) };
}

// =====================================================================
// 新增模块 5：五行总量分析
// =====================================================================

function calcWuxingScores(allGan: string[], allZhi: string[]): Record<string, number> {
  const raw: Record<string, number> = {'木':0,'火':0,'土':0,'金':0,'水':0};
  for (const g of allGan) { const e = WUXING[g]; if (e) raw[e] += 2.0; }
  for (const z of allZhi)
    for (const [g, w] of ZHI_HIDDEN[z] || []) { const e = WUXING[g]; if (e) raw[e] += w; }
  const total = Object.values(raw).reduce((a,b)=>a+b,0) || 1;
  const out: Record<string, number> = {};
  for (const k of Object.keys(raw)) out[k] = Math.round((raw[k]/total)*100);
  return out;
}

// =====================================================================
// 新增模块 6：格局初判
// =====================================================================

function buildGejuHint(riGan: string, allGan: string[], allZhi: string[], scores: Record<string, number>): any {
  const riElem    = WUXING[riGan] || '';
  const shengRi   = BEI_SHENG[riElem] || '';
  const hasRoot   = allZhi.some(z => (ZHI_HIDDEN[z]||[]).some(([g]) => WUXING[g]===riElem));
  const hasYin    = allGan.filter(g=>g!==riGan).some(g=>WUXING[g]===shengRi);
  const hasBijie  = allGan.filter(g=>g!==riGan).some(g=>WUXING[g]===riElem);
  const dominant  = Object.entries(scores).sort((a,b)=>b[1]-a[1])[0];
  const isPossibleCong = !hasRoot && !hasYin && !hasBijie && dominant[1] >= 60;
  const isPossibleZhuanWang = scores[riElem] >= 70 && hasRoot;

  return {
    有通根: hasRoot, 有印星透干: hasYin, 有比劫透干: hasBijie,
    可能从格: isPossibleCong, 从格倾向五行: isPossibleCong ? dominant[0] : null,
    可能专旺格: isPossibleZhuanWang,
    格局初判提示: isPossibleCong
      ? `日主无根无印，${dominant[0]}气达${dominant[1]}%，可能从格，需LLM确认`
      : isPossibleZhuanWang ? `${riElem}气高达${scores[riElem]}%，可能专旺格，需LLM确认`
      : '普通格局',
  };
}

// =====================================================================
// 新增模块 7：流年列表
// =====================================================================

function getGanzhi(year: number): string {
  const off = ((year - 1984) % 60 + 60) % 60;
  return GAN_LIST[off % 10] + ZHI_LIST[off % 12];
}

function buildLiuyearList(allGan: string[], allZhi: string[], dayunList: any[], currentYear: number): any {
  const build = (y: number) => {
    const gz  = getGanzhi(y);
    const gan = gz[0], zhi = gz[1];
    const relations: string[] = [];

    for (let i = 0; i < allZhi.length; i++) {
      const cz = allZhi[i];
      const pn = ['年','月','日','时'][i];
      if (LIUCHONG[zhi]===cz)           relations.push(`冲${pn}支${cz}`);
      if (LIUHE[zhi]===cz)              relations.push(`合${pn}支${cz}(化${LIUHE_ELEMENT[zhi+cz]||''})`);
      if (LIUHAI[zhi]===cz)             relations.push(`害${pn}支${cz}`);
      if (XING_MAP[zhi]?.includes(cz))  relations.push(`刑${pn}支${cz}`);
    }
    for (const [g1,g2,elem] of TIANGAN_HE) {
      if (gan===g1 && allGan.includes(g2)) relations.push(`与命局${g2}合化${elem}`);
      if (gan===g2 && allGan.includes(g1)) relations.push(`与命局${g1}合化${elem}`);
    }

    const dy = dayunList.find(d => d.开始年份<=y && d.结束>=y);
    const dyGz = dy?.干支 || '';
    const suiyunBinlin = dyGz === gz;
    const tiankeDeichong = dyGz.length>=2 && KE[WUXING[dyGz[0]]||''] === (WUXING[gan]||'') && LIUCHONG[dyGz[1]] === zhi;

    // 三合补足检测（流年补足命局半合）
    const buzu: string[] = [];
    for (const [z1,z2,z3,elem] of SANHE_GROUPS) {
      const group = [z1,z2,z3];
      if (group.includes(zhi)) {
        const inChart = group.filter(z=>z!==zhi && allZhi.includes(z));
        if (inChart.length === 2) buzu.push(`流年${zhi}补足${z1}${z2}${z3}${elem}局（三合完整）`);
        else if (inChart.length === 1) buzu.push(`流年${zhi}与命局${inChart[0]}凑成半合`);
      }
    }

    return {
      年份:y, 干支:gz, 天干:gan, 地支:zhi,
      天干五行:WUXING[gan]||'', 地支五行:ZHI_WUXING[zhi]||'',
      与命局关系:relations, 三合补足:buzu,
      所在大运:dyGz, 岁运并临:suiyunBinlin, 天克地冲:tiankeDeichong,
    };
  };

  return {
    过去15年: Array.from({length:15}, (_,i) => build(currentYear-15+i)),
    未来10年含当年: Array.from({length:11}, (_,i) => build(currentYear+i)),
  };
}

// =====================================================================
// 新增模块 8：贪合忘冲预计算
// =====================================================================

function buildTangheWangchong(dayunList: any[]): any[] {
  return dayunList.map(dy => {
    const gz = dy['干支'] || '';
    if (gz.length < 2) return { 大运:gz, 截流地支:null, 三合伴侣:[] };
    const dz = gz[1];
    const jiuliuZhi = LIUHE[dz] || null;
    const sanhePartners: Array<{zhi:string,凑成局:string}> = [];
    for (const [z1,z2,z3,elem] of SANHE_GROUPS)
      if ([z1,z2,z3].includes(dz))
        [z1,z2,z3].filter(z=>z!==dz).forEach(z => sanhePartners.push({zhi:z, 凑成局:`${z1}${z2}${z3}${elem}局`}));
    return {
      大运:gz, 年份:`${dy['开始年份']}-${dy['结束']}`, 大运地支:dz,
      六合截流_流年地支:jiuliuZhi,
      截流说明:jiuliuZhi
        ? `流年地支「${jiuliuZhi}」与大运「${dz}」六合，贪合忘冲——该流年对命局冲克力度大幅减弱（建议×0.3处理）`
        : '无六合截流',
      三合伴侣:sanhePartners,
    };
  });
}

// =====================================================================
// 主函数：整合所有模块
// =====================================================================

export const buildBazi = (options: { lunarHour: LunarHour; eightCharProviderSect?: 1 | 2; gender?: Gender }) => {
  const { lunarHour, eightCharProviderSect = 2, gender = 1 } = options;
  LunarHour.provider = eightCharProviderSect === 2 ? eightCharProvider2 : eightCharProvider1;

  const eightChar = lunarHour.getEightChar();
  const me = eightChar.getDay().getHeavenStem();
  const solarTime = lunarHour.getSolarTime();
  const currentYear = new Date().getFullYear();

  const nianGan = eightChar.getYear().getHeavenStem().toString();
  const nianZhi = eightChar.getYear().getEarthBranch().toString();
  const yueGan  = eightChar.getMonth().getHeavenStem().toString();
  const yueZhi  = eightChar.getMonth().getEarthBranch().toString();
  const riGan   = me.toString();
  const riZhi   = eightChar.getDay().getEarthBranch().toString();
  const shiGan  = eightChar.getHour().getHeavenStem().toString();
  const shiZhi  = eightChar.getHour().getEarthBranch().toString();

  const allGan = [nianGan, yueGan, riGan, shiGan];
  const allZhi = [nianZhi, yueZhi, riZhi, shiZhi];

  const dayunData = buildDecadeFortuneObject(solarTime, gender, me);
  const dayunList = dayunData.大运;

  const wuxingScores  = calcWuxingScores(allGan, allZhi);
  const rizhuStrength = calcRizhuStrength(riGan, allGan, allZhi, yueZhi);
  const gejuHint      = buildGejuHint(riGan, allGan, allZhi, wuxingScores);

  const completeXingChong = buildCompleteXingChong(allZhi, ['年支','月支','日支','时支']);
  completeXingChong.天干五合 = buildTianganHe(allGan, ['年干','月干','日干','时干']);

  return {
    性别: ['女','男'][gender],
    阳历: lunarHour.getSolarTime().toString(),
    农历: lunarHour.toString(),
    八字: eightChar.toString(),
    生肖: eightChar.getYear().getEarthBranch().getZodiac().toString(),
    日主: riGan,

    年柱: buildSixtyCycleObject(eightChar.getYear(), me),
    月柱: buildSixtyCycleObject(eightChar.getMonth(), me),
    日柱: buildSixtyCycleObject(eightChar.getDay()),
    时柱: buildSixtyCycleObject(eightChar.getHour(), me),

    胎元: eightChar.getFetalOrigin().toString(),
    胎息: eightChar.getFetalBreath().toString(),
    命宫: eightChar.getOwnSign().toString(),
    身宫: eightChar.getBodySign().toString(),

    五行分值: wuxingScores,
    日主旺弱: rizhuStrength,
    格局初判: gejuHint,

    神煞_原始: buildGodsObject(eightChar, gender),
    神煞_增强: buildEnhancedShensha(riGan, nianZhi, yueZhi, riZhi, shiZhi),

    大运: dayunData,

    刑冲合会_原始: calculateRelation({
      年:{天干:nianGan,地支:nianZhi}, 月:{天干:yueGan,地支:yueZhi},
      日:{天干:riGan,  地支:riZhi},   时:{天干:shiGan,地支:shiZhi},
    }),
    刑冲合会_完整: completeXingChong,

    流年列表: buildLiuyearList(allGan, allZhi, dayunList, currentYear),
    贪合忘冲: buildTangheWangchong(dayunList),

    附加信息: {
      生成时间: new Date().toISOString(),
      当前年份: currentYear,
      当前流年: getGanzhi(currentYear),
    },
  };
};
