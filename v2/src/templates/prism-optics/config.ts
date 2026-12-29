import { assetPath } from "@/lib/utils";
import type { TemplateSectionSpec } from "@/lib/motion";
import type { TemplateCustomConfig } from "@/lib/whiteboard";

export type PrismOpticsModeId = "fluted" | "dither" | "mesh";

export interface PrismOpticsModeSpec {
  id: PrismOpticsModeId;
  index: string;
  label: string;
  enLabel: string;
  description: string;
  intensityLabel: string;
  densityLabel: string;
}

export interface PrismOpticsWork {
  id: string;
  index: string;
  title: string;
  enTitle: string;
  category: string;
  year: string;
  opticsSpec: string;
  refractiveIndex: string;
  aspect: "wide" | "tall" | "cinema";
  image: string;
  caption: string;
}

export const PRISM_OPTICS_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "lens",
    label: "光学交互舞台",
    description: "实时切换长虹玻璃折射、半调点阵与四色流体网格，可调折射强度与棱镜密度",
    defaultEnabled: true,
  },
  {
    id: "gallery",
    label: "长虹玻璃透视实验室",
    description: "覆有真实竖纹长虹玻璃光学幕帘的实景标本，随指针滑移推开玻璃揭示锐利原像",
    defaultEnabled: true,
  },
  {
    id: "manifesto",
    label: "光场折射宣言",
    description: "随滚动逐字点亮的光学实验室宣言与色散参数档案",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "实验共创预约",
    description: "高对比度光学视觉定制入口与实验室落款页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_PRISM_OPTICS_CONFIG: TemplateCustomConfig = {
  brandName: "棱镜视界 · PRISM",
  heroTitle: "穿过长虹玻璃，凝视光的形态",
  heroSubtitle:
    "以实时 WebGL 长虹玻璃折射、半调点阵光场与四色流体网格，重塑数字界面的光学质感与景深秩序。",
  accentColor: "#38BDF8",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    lens: true,
    gallery: true,
    manifesto: true,
    cta: true,
  },
  ctaText: "预约光学定制",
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

export const PRISM_OPTICS_MODES: PrismOpticsModeSpec[] = [
  {
    id: "fluted",
    index: "01",
    label: "长虹玻璃",
    enLabel: "FLUTED GLASS",
    description: "柱面竖纹玻璃折射与 RGB 边缘色散高光",
    intensityLabel: "折射强度",
    densityLabel: "棱镜密度",
  },
  {
    id: "dither",
    index: "02",
    label: "半调点阵",
    enLabel: "HALFTONE DITHER",
    description: "4×4 有序抖动矩阵与高光字符几何光场",
    intensityLabel: "流动速率",
    densityLabel: "点阵精度",
  },
  {
    id: "mesh",
    index: "03",
    label: "流体网格",
    enLabel: "FLUID MESH",
    description: "四色高斯锚点丝绸流体与微颗粒胶片光晕",
    intensityLabel: "颗粒质感",
    densityLabel: "流体速率",
  },
];

export const PRISM_OPTICS_RIBBON_ITEMS: string[] = [
  "长虹玻璃折射",
  "柱面棱镜色散",
  "半调点阵光场",
  "四色丝绸流体",
  "长虹玻璃透视",
  "实时光学参数",
  "暗室极光光谱",
  "空间数字展陈",
];

export const PRISM_OPTICS_MANIFESTO_LINES =
  "光在穿过棱镜与玻璃纹路的瞬间，\n才显现出原本不可见的层次与呼吸。\n我们以实时着色器与克制景深，为屏幕赋予真实器物的光学温度。";

export const PRISM_OPTICS_WORKS: PrismOpticsWork[] = [
  {
    id: "prism-work-01",
    index: "01",
    title: "折光立面 · 玻璃幕墙志",
    enTitle: "REFRACTIVE FACADE",
    category: "建筑光学空间",
    year: "2026",
    opticsSpec: "50mm · f/1.4 · 竖纹柱面折射",
    refractiveIndex: "n = 1.52",
    aspect: "wide",
    image: assetPath("/assets/templates/prism-glass-01.jpg"),
    caption:
      "以高透竖纹长虹玻璃切分自然天光，在混凝土与金属立面之间形成随视角流动的微色散光带。",
  },
  {
    id: "prism-work-02",
    index: "02",
    title: "半调印记 · 光学出版物",
    enTitle: "HALFTONE ARCHIVE",
    category: "出版物与版式",
    year: "2026",
    opticsSpec: "85mm · f/2.0 · Bayer 4×4 矩阵",
    refractiveIndex: "n = 1.49",
    aspect: "tall",
    image: assetPath("/assets/templates/prism-glass-02.jpg"),
    caption:
      "将传统印刷网点与实时像素半调着色器转译为可交互的线上画册，在虚实切换间重现纸面肌理。",
  },
  {
    id: "prism-work-03",
    index: "03",
    title: "极光容器 · 品牌光场",
    enTitle: "SPECTRAL VESSEL",
    category: "数字品牌旗舰",
    year: "2025",
    opticsSpec: "35mm · f/1.8 · 四色高斯流体",
    refractiveIndex: "n = 1.61",
    aspect: "cinema",
    image: assetPath("/assets/templates/persona-work-01.jpg"),
    caption:
      "为先锋工业与消费电子品牌打造四色流体光谱系统，让每一次指针掠过都触发细腻的色温回应。",
  },
];
