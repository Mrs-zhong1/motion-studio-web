import { assetPath } from "@/lib/utils";
import type { TemplateSectionSpec } from "@/lib/motion";
import type { TemplateCustomConfig } from "@/lib/whiteboard";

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

export interface ParticleShowcaseCase {
  id: string;
  index: string;
  title: string;
  enTitle: string;
  category: string;
  year: string;
  location: string;
  formationCode: string;
  image: string;
  caption: string;
}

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
    id: "showcase",
    label: "视觉实验档案",
    description: "三组可独立替换的高清视觉实验影像与交互策展案例",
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
    showcase: true,
    cta: true,
  },
  ctaText: "开启共创实验",
  plugins: {
    stagePlugin: "default",
    headlinePlugin: "default",
    buttonPlugin: "default",
    galleryPlugin: "default",
    enablePreloader: true,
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

export const PARTICLE_MORPH_CASES: ParticleShowcaseCase[] = [
  {
    id: "aether-case-01",
    index: "01",
    title: "星尘声场 · 互动装置展",
    enTitle: "AETHER ACOUSTIC PAVILION",
    category: "实时粒子视觉系统",
    year: "2026",
    location: "上海 · 西岸",
    formationCode: "01 / SPIRAL",
    image: assetPath("/assets/templates/agency-case-01.png"),
    caption:
      "以百万级星尘流体响应观众步频与声场频率，将美术馆中庭转化为可步入的实时数字星云。",
  },
  {
    id: "aether-case-02",
    index: "02",
    title: "暗室折射 · 宽银幕数字秀",
    enTitle: "OBSIDIAN SPECTRUM LIVE",
    category: "舞台实时渲染",
    year: "2026",
    location: "深圳 · 前海",
    formationCode: "02 / MOBIUS",
    image: assetPath("/assets/templates/cinema-01.png"),
    caption:
      "围绕莫比乌斯拓扑光带构建全包围式实时演播视觉，在零延迟渲染中完成光影与音乐的精密咬合。",
  },
  {
    id: "aether-case-03",
    index: "03",
    title: "静默穹顶 · 空间计算展陈",
    enTitle: "QUANTUM MONOLITH SPACE",
    category: "空间交互体验",
    year: "2025",
    location: "北京 · 798",
    formationCode: "03 / QUANTUM",
    image: assetPath("/assets/templates/arch-01.png"),
    caption:
      "在极简混凝土建筑尺度中嵌入悬浮量子球体投影，以克制的冷光秩序平衡实体空间与数字场域。",
  },
];
