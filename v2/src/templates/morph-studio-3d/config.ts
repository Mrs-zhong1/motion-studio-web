import { assetPath } from "@/lib/utils";
import type { TemplateSectionSpec } from "@/lib/motion";
import type { TemplateCustomConfig } from "@/lib/whiteboard";

export type LookPresetId =
  | "chrome"
  | "iridescent"
  | "obsidian"
  | "hologram"
  | "velvet-gold";

export interface LookPresetAtmosphere {
  /** Base page background tint */
  bg: string;
  /** Upper-right studio key glow */
  radialTop: string;
  /** Lower-left rim ambiance glow */
  radialBottom: string;
  /** Subtle glass panel tint */
  surfaceTint: string;
  /** Subtle hairline border tint */
  borderTint: string;
  /** High-contrast accent text color */
  textAccent: string;
}

export interface LookPresetStageParams {
  /** Primary sculptural silhouette mode */
  silhouette: "crystal" | "sculpt" | "monolith" | "hologram" | "rings";
  /** Relative scale multipliers for the multi-part centerpiece */
  crystalScale: number;
  sculptScale: number;
  innerCoreScale: number;
  wireCageScale: number;
  ringSpread: number;
  satelliteRadius: number;
  /** Primary PBR material parameters */
  coreColor: string;
  coreMetalness: number;
  coreRoughness: number;
  coreEmissive: string;
  coreEmissiveIntensity: number;
  coreClearcoat: number;
  coreClearcoatRoughness: number;
  coreIridescence: number;
  coreIridescenceIOR: number;
  /** Precision orbiting rings material */
  ringColor: string;
  ringMetalness: number;
  ringRoughness: number;
  ringEmissive: string;
  ringEmissiveIntensity: number;
  /** Geodesic wireframe cage */
  wireColor: string;
  wireOpacity: number;
  /** 3-point studio lighting rig */
  keyColor: string;
  keyIntensity: number;
  rimColor: string;
  rimIntensity: number;
  fillColor: string;
  fillIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  /** Environment reflection strength & stage backdrop */
  envIntensity: number;
  backdropHex: string;
}

export interface LookPreset {
  id: LookPresetId;
  index: string;
  name: string;
  enName: string;
  tagline: string;
  materialNote: string;
  /** Specular telemetry readout for the stage HUD */
  metrics: {
    metalness: string;
    roughness: string;
    rig: string;
  };
  /** Dual-tone swatch for the tactile capsule bar */
  swatch: [string, string];
  accent: string;
  atmosphere: LookPresetAtmosphere;
  stage: LookPresetStageParams;
}

export interface MorphLookbookItem {
  id: string;
  index: string;
  title: string;
  enTitle: string;
  category: string;
  materialSpec: string;
  presetId: LookPresetId;
  image: string;
  caption: string;
}

export const MORPH_STUDIO_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "stage",
    label: "3D 幻形舞台",
    description: "实时 PBR 物理光影雕塑舞台、一键五态换肤胶囊栏与光学扫描反馈",
    defaultEnabled: true,
  },
  {
    id: "wardrobe",
    label: "材质工艺谱系",
    description: "五种实时表面材质与布光方案的参数矩阵，点击即刻同步至舞台",
    defaultEnabled: true,
  },
  {
    id: "gallery",
    label: "造型画册",
    description: "高定视觉画册卡片，支持白板单图替换并一键试穿同款材质",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "专属定制落款",
    description: "极简高对比度预约定制落款与品牌页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_MORPH_STUDIO_CONFIG: TemplateCustomConfig = {
  brandName: "幻形工坊 · FORMA",
  heroTitle: "一念换肤，实时重塑",
  heroSubtitle:
    "以实时物理渲染雕塑、多态几何变形与微秒级布光切换，打造可交互的数字造型工坊。",
  accentColor: "#F59E0B",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    stage: true,
    wardrobe: true,
    gallery: true,
    cta: true,
  },
  ctaText: "预约材质定制",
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

export const LOOK_PRESETS: LookPreset[] = [
  {
    id: "chrome",
    index: "01",
    name: "液态铬银",
    enName: "LIQUID CHROME",
    tagline: "冷冽镜面多面体晶体与冰蓝棚拍轮廓光",
    materialNote: "高反射液态铬合金 · 锐利多面体折射",
    metrics: {
      metalness: "0.98",
      roughness: "0.08",
      rig: "COOL CYAN / SILVER",
    },
    swatch: ["#F1F5F9", "#38BDF8"],
    accent: "#38BDF8",
    atmosphere: {
      bg: "#070B12",
      radialTop: "rgba(56, 189, 248, 0.22)",
      radialBottom: "rgba(148, 163, 184, 0.14)",
      surfaceTint: "rgba(15, 23, 38, 0.62)",
      borderTint: "rgba(148, 210, 255, 0.22)",
      textAccent: "#7DD3FC",
    },
    stage: {
      silhouette: "crystal",
      crystalScale: 1.06,
      sculptScale: 0.001,
      innerCoreScale: 0.45,
      wireCageScale: 0.96,
      ringSpread: 1.0,
      satelliteRadius: 1.0,
      coreColor: "#E2ECFA",
      coreMetalness: 0.98,
      coreRoughness: 0.08,
      coreEmissive: "#0B2942",
      coreEmissiveIntensity: 0.18,
      coreClearcoat: 0.9,
      coreClearcoatRoughness: 0.06,
      coreIridescence: 0.15,
      coreIridescenceIOR: 1.4,
      ringColor: "#CBD5E1",
      ringMetalness: 0.96,
      ringRoughness: 0.12,
      ringEmissive: "#0EA5E9",
      ringEmissiveIntensity: 0.16,
      wireColor: "#7DD3FC",
      wireOpacity: 0.14,
      keyColor: "#F0F9FF",
      keyIntensity: 3.1,
      rimColor: "#38BDF8",
      rimIntensity: 3.8,
      fillColor: "#94A3B8",
      fillIntensity: 1.6,
      ambientColor: "#1E293B",
      ambientIntensity: 0.7,
      envIntensity: 1.85,
      backdropHex: "#070B12",
    },
  },
  {
    id: "iridescent",
    index: "02",
    name: "虹彩琉璃",
    enName: "IRIDESCENT GLASS",
    tagline: "流体雕塑曲面与紫青双色光学干涉清漆",
    materialNote: "光学薄膜琉璃 · 紫青双色轮廓补光",
    metrics: {
      metalness: "0.42",
      roughness: "0.06",
      rig: "VIOLET / CYAN RIM",
    },
    swatch: ["#A855F7", "#22D3EE"],
    accent: "#C084FC",
    atmosphere: {
      bg: "#0B0716",
      radialTop: "rgba(168, 85, 247, 0.28)",
      radialBottom: "rgba(34, 211, 238, 0.2)",
      surfaceTint: "rgba(24, 14, 42, 0.64)",
      borderTint: "rgba(192, 132, 252, 0.28)",
      textAccent: "#D8B4FE",
    },
    stage: {
      silhouette: "sculpt",
      crystalScale: 0.001,
      sculptScale: 1.1,
      innerCoreScale: 0.62,
      wireCageScale: 1.05,
      ringSpread: 1.12,
      satelliteRadius: 1.14,
      coreColor: "#B794F6",
      coreMetalness: 0.42,
      coreRoughness: 0.06,
      coreEmissive: "#4C1D95",
      coreEmissiveIntensity: 0.34,
      coreClearcoat: 1.0,
      coreClearcoatRoughness: 0.04,
      coreIridescence: 1.0,
      coreIridescenceIOR: 1.65,
      ringColor: "#67E8F9",
      ringMetalness: 0.82,
      ringRoughness: 0.14,
      ringEmissive: "#A855F7",
      ringEmissiveIntensity: 0.38,
      wireColor: "#67E8F9",
      wireOpacity: 0.22,
      keyColor: "#F5D0FE",
      keyIntensity: 2.9,
      rimColor: "#22D3EE",
      rimIntensity: 4.4,
      fillColor: "#A855F7",
      fillIntensity: 2.6,
      ambientColor: "#2E1065",
      ambientIntensity: 0.8,
      envIntensity: 2.0,
      backdropHex: "#0B0716",
    },
  },
  {
    id: "obsidian",
    index: "03",
    name: "哑光黑曜",
    enName: "MATTE OBSIDIAN",
    tagline: "建筑级微砂黑曜几何体与戏剧暖金主光",
    materialNote: "微磨砂黑曜岩 · 雕塑侧逆暖金光",
    metrics: {
      metalness: "0.28",
      roughness: "0.72",
      rig: "WARM GOLD KEY",
    },
    swatch: ["#27272A", "#F59E0B"],
    accent: "#F59E0B",
    atmosphere: {
      bg: "#090807",
      radialTop: "rgba(245, 158, 11, 0.22)",
      radialBottom: "rgba(120, 53, 15, 0.18)",
      surfaceTint: "rgba(22, 19, 16, 0.72)",
      borderTint: "rgba(245, 158, 11, 0.26)",
      textAccent: "#FCD34D",
    },
    stage: {
      silhouette: "monolith",
      crystalScale: 1.14,
      sculptScale: 0.36,
      innerCoreScale: 0.35,
      wireCageScale: 0.9,
      ringSpread: 0.94,
      satelliteRadius: 0.96,
      coreColor: "#17171A",
      coreMetalness: 0.28,
      coreRoughness: 0.72,
      coreEmissive: "#2B1803",
      coreEmissiveIntensity: 0.14,
      coreClearcoat: 0.22,
      coreClearcoatRoughness: 0.48,
      coreIridescence: 0.0,
      coreIridescenceIOR: 1.3,
      ringColor: "#F59E0B",
      ringMetalness: 0.94,
      ringRoughness: 0.22,
      ringEmissive: "#B45309",
      ringEmissiveIntensity: 0.26,
      wireColor: "#F59E0B",
      wireOpacity: 0.12,
      keyColor: "#FBBF24",
      keyIntensity: 4.4,
      rimColor: "#FB923C",
      rimIntensity: 3.1,
      fillColor: "#44403C",
      fillIntensity: 1.1,
      ambientColor: "#1C1917",
      ambientIntensity: 0.55,
      envIntensity: 1.35,
      backdropHex: "#090807",
    },
  },
  {
    id: "hologram",
    index: "04",
    name: "全息霓虹",
    enName: "HOLOGRAM NEON",
    tagline: "电光测地线网格、自发光能量核与赛博品红青光",
    materialNote: "全息投影线框 · 自发光晶体核",
    metrics: {
      metalness: "0.65",
      roughness: "0.18",
      rig: "MAGENTA / CYAN",
    },
    swatch: ["#EC4899", "#06B6D4"],
    accent: "#F43F8E",
    atmosphere: {
      bg: "#060612",
      radialTop: "rgba(236, 72, 153, 0.26)",
      radialBottom: "rgba(6, 182, 212, 0.26)",
      surfaceTint: "rgba(16, 12, 34, 0.68)",
      borderTint: "rgba(244, 63, 142, 0.3)",
      textAccent: "#F9A8D4",
    },
    stage: {
      silhouette: "hologram",
      crystalScale: 0.22,
      sculptScale: 0.62,
      innerCoreScale: 1.16,
      wireCageScale: 1.24,
      ringSpread: 1.22,
      satelliteRadius: 1.28,
      coreColor: "#0EA5E9",
      coreMetalness: 0.65,
      coreRoughness: 0.18,
      coreEmissive: "#EC4899",
      coreEmissiveIntensity: 1.35,
      coreClearcoat: 0.6,
      coreClearcoatRoughness: 0.14,
      coreIridescence: 0.85,
      coreIridescenceIOR: 1.8,
      ringColor: "#22D3EE",
      ringMetalness: 0.88,
      ringRoughness: 0.12,
      ringEmissive: "#06B6D4",
      ringEmissiveIntensity: 0.95,
      wireColor: "#38BDF8",
      wireOpacity: 0.88,
      keyColor: "#F472B6",
      keyIntensity: 3.6,
      rimColor: "#06B6D4",
      rimIntensity: 4.8,
      fillColor: "#C026D3",
      fillIntensity: 2.2,
      ambientColor: "#1E1B4B",
      ambientIntensity: 0.85,
      envIntensity: 1.6,
      backdropHex: "#060612",
    },
  },
  {
    id: "velvet-gold",
    index: "05",
    name: "暖金丝绒",
    enName: "VELVET GOLD",
    tagline: "拉丝香槟金雕塑星环与温润雪花石琥珀光场",
    materialNote: "微拉丝香槟金 · 暖琥珀柔光箱",
    metrics: {
      metalness: "0.92",
      roughness: "0.28",
      rig: "ALABASTER / AMBER",
    },
    swatch: ["#FDE68A", "#D97706"],
    accent: "#EAB308",
    atmosphere: {
      bg: "#0F0C08",
      radialTop: "rgba(251, 191, 36, 0.24)",
      radialBottom: "rgba(254, 243, 199, 0.12)",
      surfaceTint: "rgba(29, 23, 15, 0.68)",
      borderTint: "rgba(253, 224, 71, 0.24)",
      textAccent: "#FDE68A",
    },
    stage: {
      silhouette: "rings",
      crystalScale: 0.56,
      sculptScale: 0.92,
      innerCoreScale: 0.42,
      wireCageScale: 0.82,
      ringSpread: 1.32,
      satelliteRadius: 1.2,
      coreColor: "#F3D28C",
      coreMetalness: 0.92,
      coreRoughness: 0.28,
      coreEmissive: "#78350F",
      coreEmissiveIntensity: 0.22,
      coreClearcoat: 0.45,
      coreClearcoatRoughness: 0.3,
      coreIridescence: 0.12,
      coreIridescenceIOR: 1.35,
      ringColor: "#FDE68A",
      ringMetalness: 0.96,
      ringRoughness: 0.2,
      ringEmissive: "#D97706",
      ringEmissiveIntensity: 0.22,
      wireColor: "#FDE68A",
      wireOpacity: 0.16,
      keyColor: "#FFFBEB",
      keyIntensity: 3.4,
      rimColor: "#F59E0B",
      rimIntensity: 3.9,
      fillColor: "#FDE68A",
      fillIntensity: 2.0,
      ambientColor: "#292014",
      ambientIntensity: 0.72,
      envIntensity: 1.9,
      backdropHex: "#0F0C08",
    },
  },
];

export const MORPH_LOOKBOOK_ITEMS: MorphLookbookItem[] = [
  {
    id: "forma-look-01",
    index: "01",
    title: "液态铬银 · 廓形纪",
    enTitle: "CHROME SILHOUETTE",
    category: "金属织物实验",
    materialSpec: "镜面铬银 · 冰蓝轮廓光",
    presetId: "chrome",
    image: assetPath("/assets/templates/fashion-01.png"),
    caption:
      "将高反射液态金属光泽转译为可流动的服饰轮廓，在暗室柔光箱下呈现雕塑级高光层次。",
  },
  {
    id: "forma-look-02",
    index: "02",
    title: "虹彩琉璃 · 光谱袍",
    enTitle: "PRISM ATELIER",
    category: "光学干涉材质",
    materialSpec: "紫青干涉清漆 · 流体曲面",
    presetId: "iridescent",
    image: assetPath("/assets/templates/fashion-02.png"),
    caption:
      "捕捉随视角迁移的紫青虹彩薄膜反射，让数字礼服与空间器物在光束下呼吸变幻。",
  },
  {
    id: "forma-look-03",
    index: "03",
    title: "暖金丝绒 · 器物志",
    enTitle: "VELVET AMBER",
    category: "高定空间展陈",
    materialSpec: "拉丝香槟金 · 琥珀柔光",
    presetId: "velvet-gold",
    image: assetPath("/assets/templates/gallery-01.png"),
    caption:
      "在微砂黑曜与拉丝香槟金之间建立克制的对比秩序，为旗舰发布与虚拟展厅定调。",
  },
];
