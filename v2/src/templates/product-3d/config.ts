import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export type ProductFinish = "titanium" | "obsidian" | "orange";

export interface FinishOption {
  id: ProductFinish;
  label: string;
  en: string;
  code: string;
  swatch: string;
  ringSwatch: string;
  surfaceNote: string;
}

export interface CraftLayerSpec {
  id: string;
  index: string;
  tabLabel: string;
  title: string;
  subtitle: string;
  description: string;
  materialTag: string;
  highlightMetric: string;
  highlightUnit: string;
  highlightLabel: string;
  specs: { label: string; value: string }[];
  callout: string;
}

export interface EngineeringSpecItem {
  id: string;
  code: string;
  label: string;
  en: string;
  value: string;
  unit: string;
  percent: number;
  detail: string;
  benchmark: string;
}

export const PRODUCT3D_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "3D 声学雕塑 Hero",
    description: "实时交互 Three.js 精密声学单体、三色阳极材质切换与中文分词主标题",
    defaultEnabled: true,
  },
  {
    id: "craft",
    label: "三层声学解构",
    description: "航空钛机身、悬浮声学腔与零延迟空间芯片的交互式工程拆解",
    defaultEnabled: true,
  },
  {
    id: "specs",
    label: "瑞士工程规格矩阵",
    description: "滚动触发的精密声学仪表刻度与工业公差参数网格",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "限量预订与页脚",
    description: "极简首发批次预订卡片与工业铭牌级页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_PRODUCT3D_CONFIG: TemplateConfig = {
  brandName: "声律实验室 / AURA ONE",
  heroTitle: "以微米级金属雕塑\n重构空间声学秩序",
  heroSubtitle:
    "整块五级航空钛 CNC 一体切削，内置磁悬浮同轴声学腔与 0.4ms 零延迟空间芯片。为极客与声学建筑师打造的桌面参考级监听单体。",
  accentColor: "#F97316",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    hero: true,
    craft: true,
    specs: true,
    cta: true,
  },
  ctaText: "预订首批限量版",
};

export const PRODUCT_FINISHES: FinishOption[] = [
  {
    id: "titanium",
    label: "钛金属原色",
    en: "RAW TITANIUM",
    code: "TI-GR5 / 01",
    swatch: "#D4D7DD",
    ringSwatch: "#8C939E",
    surfaceNote: "微珠喷砂原色钛 · 400 目拉丝倒角",
  },
  {
    id: "obsidian",
    label: "曜石磨砂黑",
    en: "MATTE OBSIDIAN",
    code: "DLC-BLK / 02",
    swatch: "#1C1E24",
    ringSwatch: "#3B404B",
    surfaceNote: "类金刚石 DLC 哑光镀层 · 零眩光吸波",
  },
  {
    id: "orange",
    label: "阳极氧化橙",
    en: "ANODIZED ORANGE",
    code: "BRN-ORG / 03",
    swatch: "#F97316",
    ringSwatch: "#C2530E",
    surfaceNote: "博朗工业信号橙 · 硬质阳极微弧氧化",
  },
];

export const CRAFT_LAYERS: CraftLayerSpec[] = [
  {
    id: "titanium-chassis",
    index: "01",
    tabLabel: "01 航空钛机身",
    title: "五轴 CNC 整块削切 · 零拼接声学刚体",
    subtitle: "GRADE-5 AEROSPACE TITANIUM MONOBODY",
    description:
      "历经 14 小时五轴数控精密铣削，从 4.8kg 实心五级钛合金坯料中雕琢出壁厚仅 2.4mm 的无共振腔体。每一道同心散热环均保留 0.008mm 级微米公差。",
    materialTag: "Ti-6Al-4V · 喷砂微弧表面",
    highlightMetric: "0.008",
    highlightUnit: "mm",
    highlightLabel: "五轴 CNC 加工公差",
    specs: [
      { label: "腔体刚性模量", value: "114 GPa" },
      { label: "单机削切时长", value: "14.2 hrs" },
      { label: "同心导波环数", value: "5 阶 CNC 独立环" },
      { label: "整机净重", value: "1,420 g" },
    ],
    callout: "整机无任何外露螺钉，底部采用三点硅胶-钨钢阻尼脚垫完全隔离桌面谐振。",
  },
  {
    id: "acoustic-chamber",
    index: "02",
    tabLabel: "02 悬浮声学腔",
    title: "双磁路同轴悬浮腔 · 360° 全向零驻波",
    subtitle: "ZERO-RESONANCE SUSPENDED ACOUSTIC CHAMBER",
    description:
      "核心发声单元通过四组高阻尼悬臂悬浮于钛金属外筒中央，搭配 360° 抛物面声学导波锥，将低频驻波损耗压低至传统封闭式音箱的 1/7。",
    materialTag: "铍合金球顶 + 碳纤维长冲程低音",
    highlightMetric: "18–48",
    highlightUnit: "kHz",
    highlightLabel: "参考级平直频响范围",
    specs: [
      { label: "声压峰值 (1m)", value: "108 dB SPL" },
      { label: "总谐波失真", value: "< 0.003% THD+N" },
      { label: "声场扩散角度", value: "360° 水平等相位" },
      { label: "悬臂谐振频率", value: "6.2 Hz (亚声频隔离)" },
    ],
    callout: "声学核心环内置微光脉冲指示环，可实时映射瞬态声压与空间校准状态。",
  },
  {
    id: "spatial-dsp",
    index: "03",
    tabLabel: "03 零延迟空间芯片",
    title: "AURA-S1 自研声学 DSP · 实时房间声学建模",
    subtitle: "SUB-MILLISECOND SPATIAL DSP ARCHITECTURE",
    description:
      "搭载 64-bit 浮点双核声学协处理器与 6 颗隐藏式近场 MEMS 麦克风阵列，每秒执行 192,000 次反射面相位补偿，自动消除桌面早反射染色。",
    materialTag: "AURA-S1 4nm 音频专用硅片",
    highlightMetric: "0.42",
    highlightUnit: "ms",
    highlightLabel: "端到端空间处理延迟",
    specs: [
      { label: "母带解码精度", value: "32-bit / 768 kHz" },
      { label: "动态范围信噪比", value: "132 dB DNR" },
      { label: "无线无损协议", value: "UWB 4.6 Mbps 无压缩" },
      { label: "功放拓扑架构", value: "双单声道 GaN Class-D" },
    ],
    callout: "支持双机毫秒级 UWB 自动配对，无需线缆即可构成精准相位对齐的立体声场。",
  },
];

export const ENGINEERING_SPECS: EngineeringSpecItem[] = [
  {
    id: "thd",
    code: "SPEC / 01",
    label: "超低谐波失真率",
    en: "TOTAL HARMONIC DISTORTION",
    value: "0.003",
    unit: "%",
    percent: 97,
    detail: "参考级监听放大链路，全频段近零非线性染色",
    benchmark: "超过录音室基准 3.4×",
  },
  {
    id: "dynamic",
    code: "SPEC / 02",
    label: "原生动态范围",
    en: "NATIVE DYNAMIC RANGE",
    value: "132",
    unit: "dB",
    percent: 94,
    detail: "双单声道氮化镓功放 + 独立线性供电稳压",
    benchmark: "背景底噪 < -118 dBV",
  },
  {
    id: "latency",
    code: "SPEC / 03",
    label: "空间校准延迟",
    en: "SPATIAL DSP LATENCY",
    value: "0.42",
    unit: "ms",
    percent: 96,
    detail: "UWB 超宽带无压缩传输，实时人耳无感同步",
    benchmark: "较传统蓝牙快 48×",
  },
  {
    id: "tolerance",
    code: "SPEC / 04",
    label: "钛壳切削精度",
    en: "CNC MACHINING TOLERANCE",
    value: "±8",
    unit: "μm",
    percent: 92,
    detail: "五轴同步切削 + 激光干涉仪逐台三坐标质检",
    benchmark: "航空仪表级装配公差",
  },
  {
    id: "power",
    code: "SPEC / 05",
    label: "峰值瞬态功率",
    en: "PEAK TRANSIENT OUTPUT",
    value: "240",
    unit: "W",
    percent: 88,
    detail: "2 × 80W 低频伺服 + 2 × 40W 同轴中高音",
    benchmark: "瞬间动态响应 < 12 μs",
  },
  {
    id: "endurance",
    code: "SPEC / 06",
    label: "离散供电续航",
    en: "UNTETHERED RUNTIME",
    value: "18.5",
    unit: "hrs",
    percent: 85,
    detail: "高密度硅碳负极电池模组 + 65W USB-C PD 快充",
    benchmark: "模块化可更换电池架构",
  },
];

/**
 * Convert a hex color string (#RGB or #RRGGBB) into an "r, g, b" tuple string
 * for rgba(var(--p3d-accent-rgb), alpha) styling.
 */
export function hexToRgbString(hex: string): string {
  const cleaned = hex.replace("#", "").trim();
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return `${r}, ${g}, ${b}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return `${r}, ${g}, ${b}`;
  }
  return "249, 115, 22";
}
