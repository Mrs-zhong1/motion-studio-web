import type { TemplateSectionSpec } from "@/lib/motion";
import type { TemplateCustomConfig } from "@/lib/whiteboard";

export interface ExplodeLayerSpec {
  id: string;
  index: string;
  title: string;
  enTitle: string;
  material: string;
  tolerance: string;
  specMetric: string;
  specLabel: string;
  summary: string;
  /** Target Z-axis offset (px) at progress = 1 */
  zExpanded: number;
  /** Tightly assembled Z-axis offset (px) at progress = 0 */
  zAssembled: number;
  /** Horizontal side for desktop engineering leader line */
  calloutSide: "left" | "right";
  /** Visual highlight accent channel */
  accentTone: "orange" | "cyan";
  /** Progress threshold at which this layer's engineering callout becomes crisp */
  revealAt: number;
}

export interface ExplodeStageSpec {
  id: string;
  index: string;
  label: string;
  enLabel: string;
  progress: number;
  headline: string;
  description: string;
  highlightLayerIds: string[];
}

export interface ExplodeMetricSpec {
  id: string;
  index: string;
  value: string;
  unit: string;
  label: string;
  enLabel: string;
  detail: string;
  tag: string;
}

export const SCROLL_EXPLODE_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "explode",
    label: "3D 多层解构舞台",
    description: "随滚动或阶段按钮沿 Z 轴逐层悬浮展开的五层精密硬件等轴测解构舞台与工程引线",
    defaultEnabled: true,
  },
  {
    id: "specs",
    label: "瑞士精密参数矩阵",
    description: "四项核心工业级声学与算力指标卡片，以及五层硬件物料与公差全览",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "旗舰硬件预订",
    description: "极简硬件首发品鉴与预订入口、交互式预订面板与品牌落款页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_SCROLL_EXPLODE_CONFIG: TemplateCustomConfig = {
  brandName: "精密解构 · AURA PRO",
  heroTitle: "层层解构，见证微米级精密秩序",
  heroSubtitle:
    "以五轴 CNC 航空钛合金机身、钕磁铁双动圈声学阵列与自研空间计算芯片，在等轴测三维空间中逐层展开工业设计的精密内核。",
  accentColor: "#F97316",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    explode: true,
    specs: true,
    cta: true,
  },
  ctaText: "预订首发版",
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

export const SCROLL_EXPLODE_LAYERS: ExplodeLayerSpec[] = [
  {
    id: "layer-grille",
    index: "01",
    title: "声学编织格栅",
    enTitle: "ACOUSTIC WEAVE GRILLE",
    material: "微孔蚀刻钛丝编织网",
    tolerance: "Ø0.18 mm 微孔矩阵",
    specMetric: "98.4%",
    specLabel: "声波透射率",
    summary:
      "采用激光微孔蚀刻工艺与疏油纳米镀层，在实现 IP54 级防尘屏障的同时几乎零衰减释放高频泛音。",
    zExpanded: 168,
    zAssembled: 20,
    calloutSide: "left",
    accentTone: "orange",
    revealAt: 0.14,
  },
  {
    id: "layer-titanium",
    index: "02",
    title: "CNC 航空钛合金音腔",
    enTitle: "GRADE-5 TITANIUM UNIBODY",
    material: "TC4 五级航空钛合金",
    tolerance: "±4 μm 装配公差",
    specMetric: "142 min",
    specLabel: "单件五轴切削",
    summary:
      "整块航空级钛坯经 142 分钟五轴精雕成型，内壁构筑迷宫式亥姆霍兹谐振腔以消除驻波畸变。",
    zExpanded: 84,
    zAssembled: 10,
    calloutSide: "right",
    accentTone: "cyan",
    revealAt: 0.28,
  },
  {
    id: "layer-driver",
    index: "03",
    title: "钕磁铁双动圈模组",
    enTitle: "DUAL-COIL NEODYMIUM DRIVER",
    material: "N52 稀土磁体 · 碳纤振膜",
    tolerance: "1.65 T 磁通密度",
    specMetric: "0.03%",
    specLabel: "总谐波失真",
    summary:
      "同轴对置双动圈架构配合超轻碳纤维复合振膜，将低频瞬态响应与中高频解析力统一于掌心尺度。",
    zExpanded: 0,
    zAssembled: 0,
    calloutSide: "left",
    accentTone: "orange",
    revealAt: 0.48,
  },
  {
    id: "layer-npu",
    index: "04",
    title: "NPU 空间计算芯片",
    enTitle: "AURA-N1 SPATIAL NPU",
    material: "4nm 声场协同神经网络芯片",
    tolerance: "0.4 ms 端侧延迟",
    specMetric: "18 TOPS",
    specLabel: "实时空间算力",
    summary:
      "内置双核声学 DSP 与 18 TOPS 神经引擎，以每秒 1000 次采样动态校准空间声场与自适应降噪曲线。",
    zExpanded: -84,
    zAssembled: -10,
    calloutSide: "right",
    accentTone: "cyan",
    revealAt: 0.64,
  },
  {
    id: "layer-base",
    index: "05",
    title: "磁吸声学减震基座",
    enTitle: "MAGNETIC ISOLATION BASE",
    material: "16 极海尔贝克磁环 · 阻尼硅胶",
    tolerance: "94% 桌面共振隔离",
    specMetric: "3.2 N",
    specLabel: "自对准磁吸力",
    summary:
      "底部集成 16 极海尔贝克磁吸阵列与悬浮弹性阻尼环，轻放即完成触点对准并彻底隔绝桌面低频耦合。",
    zExpanded: -168,
    zAssembled: -20,
    calloutSide: "left",
    accentTone: "orange",
    revealAt: 0.78,
  },
];

export const SCROLL_EXPLODE_STAGES: ExplodeStageSpec[] = [
  {
    id: "stage-assembled",
    index: "01",
    label: "合体全貌",
    enLabel: "MONOLITH ASSEMBLED",
    progress: 0,
    headline: "一体成型钛合金声学方舟",
    description:
      "五层核心组件严丝合缝锁合为 28mm 超薄整机轮廓，外立面仅保留精密微喷砂光泽与声学编织肌理。",
    highlightLayerIds: ["layer-grille", "layer-titanium"],
  },
  {
    id: "stage-acoustic",
    index: "02",
    label: "声学初展",
    enLabel: "ACOUSTIC APERTURE",
    progress: 0.34,
    headline: "表层格栅与 CNC 音腔率先启幕",
    description:
      "声学编织格栅与五轴切削钛合金腔体沿 Z 轴平稳抬升，呈现微孔声波通道与内部精密腔体结构。",
    highlightLayerIds: ["layer-grille", "layer-titanium"],
  },
  {
    id: "stage-core",
    index: "03",
    label: "核心解构",
    enLabel: "CORE ARCHITECTURE",
    progress: 0.68,
    headline: "双动圈驱动与 NPU 算力核心显现",
    description:
      "N52 钕磁铁双动圈模组与 AURA-N1 空间计算芯片凌空悬浮，声学能量与端侧神经网络一目了然。",
    highlightLayerIds: ["layer-driver", "layer-npu"],
  },
  {
    id: "stage-exploded",
    index: "04",
    label: "全层透视",
    enLabel: "FULL EXPLODED VIEW",
    progress: 1,
    headline: "五层精密硬件全景悬浮定格",
    description:
      "从顶层编织格栅至磁吸声学减震基座，全部五层结构与微米级工程引线在等轴测视域中完整展开。",
    highlightLayerIds: [
      "layer-grille",
      "layer-titanium",
      "layer-driver",
      "layer-npu",
      "layer-base",
    ],
  },
];

export const SCROLL_EXPLODE_METRICS: ExplodeMetricSpec[] = [
  {
    id: "metric-tolerance",
    index: "01",
    value: "±4",
    unit: "μm",
    label: "五轴 CNC 装配公差",
    enLabel: "CNC MACHINING TOLERANCE",
    detail: "整块 TC4 航空钛合金经 142 分钟精密铣削，确保五层堆叠零间隙贴合。",
    tag: "UNIBODY",
  },
  {
    id: "metric-npu",
    index: "02",
    value: "18",
    unit: "TOPS",
    label: "AURA-N1 空间算力",
    enLabel: "ON-DEVICE SPATIAL NPU",
    detail: "4nm 自研神经网络芯片，0.4ms 超低延迟实时解算全景声场与环境降噪。",
    tag: "SILICON",
  },
  {
    id: "metric-snr",
    index: "03",
    value: "118",
    unit: "dB",
    label: "旗舰动态信噪比",
    enLabel: "DYNAMIC SIGNAL RATIO",
    detail: "N52 钕磁铁同轴双动圈模组搭配独立屏蔽腔，呈现暗室级纯净底噪。",
    tag: "ACOUSTIC",
  },
  {
    id: "metric-isolation",
    index: "04",
    value: "94",
    unit: "%",
    label: "桌面共振隔离效率",
    enLabel: "RESONANCE ISOLATION",
    detail: "16 极海尔贝克磁吸基座结合悬浮阻尼环，精准抑制低频传导杂音。",
    tag: "DAMPING",
  },
];
