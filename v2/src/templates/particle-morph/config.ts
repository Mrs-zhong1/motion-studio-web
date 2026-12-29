import type { TemplateSectionSpec } from "@/lib/motion";
import type { TemplateCustomConfig } from "@/lib/whiteboard";

export type ParticlePalettePreset = "cosmos" | "aurora" | "solar" | "monochrome";

export interface ParticlePaletteSpec {
  id: ParticlePalettePreset;
  label: string;
  enLabel: string;
  description: string;
  primary: string;
  secondary: string;
  highlight: string;
  swatches: [string, string, string];
}

export interface ParticleFormationSpec {
  id: string;
  index: number;
  code: string;
  shortLabel: string;
  title: string;
  enTitle: string;
  formula: string;
  particleDensity: string;
  summary: string;
  detail: string;
}

export const PARTICLE_PALETTE_PRESETS: ParticlePaletteSpec[] = [
  {
    id: "cosmos",
    label: "深空星云",
    enLabel: "COSMOS",
    description: "冰蓝吸积光环 × 紫罗兰星云辉光",
    primary: "#38BDF8",
    secondary: "#A78BFA",
    highlight: "#F8FAFC",
    swatches: ["#38BDF8", "#818CF8", "#A78BFA"],
  },
  {
    id: "aurora",
    label: "极光青紫",
    enLabel: "AURORA",
    description: "极地翡翠青 × 磁暴霓虹紫光",
    primary: "#2DD4BF",
    secondary: "#C084FC",
    highlight: "#ECFEFF",
    swatches: ["#2DD4BF", "#34D399", "#C084FC"],
  },
  {
    id: "solar",
    label: "炽金日冕",
    enLabel: "SOLAR",
    description: "恒星琥珀金 × 日珥炽橙等离子",
    primary: "#F59E0B",
    secondary: "#FB7185",
    highlight: "#FEF3C7",
    swatches: ["#F59E0B", "#FB923C", "#FB7185"],
  },
  {
    id: "monochrome",
    label: "极简银白",
    enLabel: "MONOCHROME",
    description: "冷钛星尘银 × 冰川微蓝几何秩序",
    primary: "#E2E8F0",
    secondary: "#94A3B8",
    highlight: "#FFFFFF",
    swatches: ["#F8FAFC", "#CBD5E1", "#64748B"],
  },
];

export const PARTICLE_PALETTE_MAP: Record<
  ParticlePalettePreset,
  ParticlePaletteSpec
> = {
  cosmos: PARTICLE_PALETTE_PRESETS[0],
  aurora: PARTICLE_PALETTE_PRESETS[1],
  solar: PARTICLE_PALETTE_PRESETS[2],
  monochrome: PARTICLE_PALETTE_PRESETS[3],
};

export const PARTICLE_MORPH_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "stage",
    label: "星尘交互宇宙",
    description: "全屏实时 GPU 粒子星场、指针磁力漩涡与品牌主视觉序幕",
    defaultEnabled: true,
  },
  {
    id: "formations",
    label: "四重几何形变",
    description: "随滚动与点击即时形变的星云星环、莫比乌斯环、量子球体与声波矩阵",
    defaultEnabled: true,
  },
  {
    id: "lab",
    label: "粒子物理控制台",
    description: "实时调控磁力旋涡强度、光谱配色预设与星尘爆裂重组脉冲",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "共创实验落款",
    description: "极简高对比度实验室共创预约入口与品牌落款页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_PARTICLE_MORPH_CONFIG: TemplateCustomConfig = {
  brandName: "星尘实验室 · AETHER",
  heroTitle: "万千粒子，随念成型",
  heroSubtitle:
    "以实时 GPU 粒子场与三维参数几何，在深空幕布上编织可触摸的数字生命体。轻移指针唤起磁力漩涡，轻点或滚动见证星尘重构秩序。",
  accentColor: "#38BDF8",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    stage: true,
    formations: true,
    lab: true,
    cta: true,
  },
  ctaText: "开启共创实验",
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

export const PARTICLE_MORPH_FORMATIONS: ParticleFormationSpec[] = [
  {
    id: "spiral-galaxy",
    index: 0,
    code: "01",
    shortLabel: "01 星云星环",
    title: "星云星环",
    enTitle: "SPIRAL GALAXY RING",
    formula: "r(θ) = a · e^(bθ) + Δz",
    particleDensity: "6,200 PTS · 对数旋臂",
    summary: "四旋臂对数星云与高密吸积光环，呈现宇宙尺度的向心引力美学。",
    detail:
      "粒子沿黄金对数螺线分布并围绕银心缓慢公转，指针划过时在盘面激起局部引力涟漪与旋涡尾迹。",
  },
  {
    id: "mobius-sculpture",
    index: 1,
    code: "02",
    shortLabel: "02 莫比乌斯",
    title: "莫比乌斯环",
    enTitle: "MOBIUS SCULPTURE",
    formula: "x = (R + v·cos(u/2))·cos(u)",
    particleDensity: "6,200 PTS · 单侧拓扑",
    summary: "三维扭转单侧曲面雕塑，在无始无终的拓扑边界间折射幽蓝光晕。",
    detail:
      "以连续参数方程构建无内外之分的空间带体，边缘高密度星尘勾勒出锐利而柔和的雕塑轮廓。",
  },
  {
    id: "quantum-sphere",
    index: 2,
    code: "03",
    shortLabel: "03 量子球体",
    title: "量子球体",
    enTitle: "QUANTUM SPHERE",
    formula: "φ_k = k · π(3 − √5)",
    particleDensity: "6,200 PTS · 斐波那契壳层",
    summary: "斐波那契均布内核叠加双倾角轨道壳层，演绎精密对称的量子态场。",
    detail:
      "内核遵循黄金角无极点均匀排布，外层双环以反相角速度交错巡航，营造通透的空间纵深。",
  },
  {
    id: "harmonic-wave",
    index: 3,
    code: "04",
    shortLabel: "04 流体声波",
    title: "声波矩阵",
    enTitle: "HARMONIC WAVEGRID",
    formula: "y(x,z,t) = Σ A_n·sin(k_n·r − ωt)",
    particleDensity: "6,200 PTS · 驻波干涉场",
    summary: "三维谐波干涉矩阵，将声学频谱与流体涟漪转译为呼吸般的星海浪峰。",
    detail:
      "多组正交驻波在透视网格平面上叠加共振，光点随波峰抬升而增亮，呈现数字声景的韵律感。",
  },
];
