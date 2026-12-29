import { assetPath } from "@/lib/utils";
import type { TemplateSectionSpec } from "@/lib/motion";
import type { TemplateCustomConfig } from "@/lib/whiteboard";

export type LiquidInkModeId = "ink" | "mercury" | "gilded";

export interface LiquidInkModeSpec {
  id: LiquidInkModeId;
  index: string;
  label: string;
  enLabel: string;
  subtitle: string;
  description: string;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchGlow: string;
  stageBackdropTint: string;
  defaultViscosity: number;
  defaultRevealRadius: number;
}

export interface LiquidInkArtifact {
  id: string;
  index: string;
  title: string;
  enTitle: string;
  edition: string;
  concentration: string;
  volume: string;
  topNote: string;
  heartNote: string;
  baseNote: string;
  moodTag: string;
  image: string;
  summary: string;
  story: string;
}

export const LIQUID_INK_STAGE_IMAGE = assetPath("/assets/templates/ink-perfume-hero.jpg");

export const LIQUID_INK_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "fluid",
    label: "水墨流光交互舞台",
    description: "实时 WebGL 流体水墨与液态水银幕帘，随指针划过荡开波纹并揭示光影真容",
    defaultEnabled: true,
  },
  {
    id: "notes",
    label: "三境感官谱系",
    description: "三款东方高定香氛与器物典藏卡片，悬停呈现液态流光揭示与香调结构",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "私享品香预约",
    description: "极简奢华暗金预约入口与墨境空间落款页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_LIQUID_INK_CONFIG: TemplateCustomConfig = {
  brandName: "墨境香氛 · MÒ JÌNG",
  heroTitle: "轻触墨色，掀开光影真容",
  heroSubtitle:
    "以松烟墨韵、液态水银与熔融琥珀为灵感，将东方留白与实时流体着色器织入高定香氛、茶空间与先锋器物叙事。",
  accentColor: "#D4AF37",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    fluid: true,
    notes: true,
    cta: true,
  },
  ctaText: "预约私享品香",
  plugins: {
    stagePlugin: "default",
    headlinePlugin: "default",
    buttonPlugin: "default",
    galleryPlugin: "default",
    enablePreloader: false,
    soundEnabled: false,
    pluginParams: {},
  },
};

export const LIQUID_INK_MODES: LiquidInkModeSpec[] = [
  {
    id: "ink",
    index: "01",
    label: "东方墨韵",
    enLabel: "EASTERN INK",
    subtitle: "玄黑松烟 · 温润宣白 · 细金游丝",
    description: "浓淡相生的玄墨流面覆盖温润宣白光晕，划过处墨潮退散，边缘泛起金箔般微光。",
    swatchPrimary: "#0B0A09",
    swatchSecondary: "#EDE6D8",
    swatchGlow: "#D4AF37",
    stageBackdropTint: "rgba(24, 19, 13, 0.42)",
    defaultViscosity: 0.62,
    defaultRevealRadius: 0.34,
  },
  {
    id: "mercury",
    index: "02",
    label: "液态水银",
    enLabel: "LIQUID MERCURY",
    subtitle: "冷冽液铬 · 幽蓝深靛 · 镜面张力",
    description: "高表面张力的液态金属在深靛夜幕上涌动，指针牵引出锐利镜面高光与银灰涟漪。",
    swatchPrimary: "#111827",
    swatchSecondary: "#CBD5E1",
    swatchGlow: "#93C5FD",
    stageBackdropTint: "rgba(10, 16, 34, 0.48)",
    defaultViscosity: 0.45,
    defaultRevealRadius: 0.36,
  },
  {
    id: "gilded",
    index: "03",
    label: "鎏金香氛",
    enLabel: "GILDED RESIN",
    subtitle: "熔融琥珀 · 炭黑沉香 · 暖金流釉",
    description: "温热粘稠的琥珀与鎏金树脂缓缓流动于乌木炭底之上，轻触间绽开温暖香氛光雾。",
    swatchPrimary: "#17120E",
    swatchSecondary: "#D4AF37",
    swatchGlow: "#F59E0B",
    stageBackdropTint: "rgba(28, 18, 9, 0.44)",
    defaultViscosity: 0.74,
    defaultRevealRadius: 0.32,
  },
];

export const LIQUID_INK_ARTIFACTS: LiquidInkArtifact[] = [
  {
    id: "ink-artifact-01",
    index: "01",
    title: "幽墨松烟 · 壹号香精",
    enTitle: "NO.01 PINE SOOT INK",
    edition: "典藏系列 · EXTRAIT",
    concentration: "32% 香精浓度",
    volume: "50 ML / 手工吹制墨瓶",
    topNote: "冷杉针叶 · 黑胡椒 · 雾淞佛手柑",
    heartNote: "徽州松烟墨 · 焚香乳香 · 干枯鸢尾",
    baseNote: "老山檀香 · 烟熏岩兰草 · 龙涎琥珀",
    moodTag: "东方墨韵",
    image: assetPath("/assets/templates/ink-perfume-hero.jpg"),
    summary:
      "取雨后松烟入砚之清冽，以微苦墨香平衡烟熏木质，落于肌肤如宣纸晕开的一笔留白。",
    story:
      "灵感源自古法松烟制墨工艺：前调如初研墨锭时的冷冽松脂，中调浮现温润纸本与焚香幽意，尾调由十年陈檀与岩兰草收束，留香逾十四小时。",
  },
  {
    id: "ink-artifact-02",
    index: "02",
    title: "银汞月影 · 贰号器物香",
    enTitle: "NO.02 MERCURY MOON",
    edition: "先锋限定 · PARFUMS",
    concentration: "28% 纯香精",
    volume: "75 ML / 液态铬釉器皿",
    topNote: "金属醛香 · 碎冰杜松 · 白茶初芽",
    heartNote: "冷露紫罗兰叶 · 幽蓝鼠尾草 · 矿物盐",
    baseNote: "银桦木 · 白麝香 · 龙涎酮",
    moodTag: "液态水银",
    image: assetPath("/assets/templates/ink-mercury-02.jpg"),
    summary:
      "捕捉液态金属折射月光的清冷张力，在矿物盐与白茶雾气之间勾勒克制的未来感轮廓。",
    story:
      "以现代雕塑金属肌理为嗅觉锚点：开篇是清透如水银流动的冷醛与白茶雾感，继而转入微湿矿石与鼠尾草叶，最终沉入贴肤洁净的银桦木余韵。",
  },
  {
    id: "ink-artifact-03",
    index: "03",
    title: "鎏金沉檀 · 叁号茶室熏",
    enTitle: "NO.03 GILDED OUD",
    edition: "空间私藏 · ATELIER",
    concentration: "36% 树脂精萃",
    volume: "100 ML / 熔金琥珀琉璃",
    topNote: "藏红花蕊 · 炙烤苦橙皮 · 豆蔻",
    heartNote: "金桂原精 · 没药树脂 · 焙火乌龙",
    baseNote: "海南沉香 · 蜂蜜安息香 · 炭烤雪松",
    moodTag: "鎏金香氛",
    image: assetPath("/assets/templates/ink-incense-01.jpg"),
    summary:
      "将晚秋金桂、焙火茶汤与温热没药凝于炭黑木调之中，如暗室烛影下缓缓流淌的鎏金。",
    story:
      "专为静谧茶席与私享画廊调制：藏红花与焙火乌龙交织出丝绒般的暖金色泽，没药与沉香树脂随体温缓缓舒展，营造深邃而安定的一方光影结界。",
  },
];
