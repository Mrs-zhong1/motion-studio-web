import { assetPath } from "@/lib/utils";
import type { TemplateSectionSpec } from "@/lib/motion";
import type { TemplateCustomConfig } from "@/lib/whiteboard";

export type WebOsAppId = "about" | "reel" | "sound" | "contact";

export type WallpaperThemeId = "aurora-night" | "warm-atelier" | "amber-dusk";

export interface WebOsWallpaperTheme {
  id: WallpaperThemeId;
  label: string;
  enLabel: string;
  colors: [string, string, string, string];
  fallbackGradient: string;
  swatchGradient: string;
  surfaceTint: string;
}

export interface WebOsAppDefinition {
  id: WebOsAppId;
  title: string;
  shortLabel: string;
  fileTag: string;
  subtitle: string;
  accent: string;
  defaultOpen: boolean;
  /** Default desktop position in pixels within the single-viewport stage */
  defaultPos: { x: number; y: number };
  /** Default desktop window width in px */
  defaultWidth: number;
}

export interface WebOsReelCase {
  id: string;
  index: string;
  title: string;
  enTitle: string;
  category: string;
  year: string;
  duration: string;
  resolution: string;
  image: string;
  summary: string;
  tags: string[];
}

export interface WebOsSoundPad {
  id: string;
  label: string;
  enLabel: string;
  note: string;
  frequencies: number[];
  waveform: OscillatorType;
  accent: string;
  description: string;
  cue: "click" | "chime" | "whoosh" | "hover";
}

export interface WebOsHighlightItem {
  value: string;
  title: string;
  detail: string;
}

export interface WebOsStudioProfile {
  purposeBadge: string;
  displayName: string;
  roleTag: string;
  availability: string;
  studioCode: string;
  location: string;
  email: string;
  wechat: string;
  version: string;
  manifestoLead: string;
  manifestoBody: string;
  highlights: WebOsHighlightItem[];
  stats: Array<{ value: string; label: string }>;
  disciplines: string[];
  briefScopes: string[];
  briefTimelines: string[];
}

export const WEB_OS_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "desktop",
    label: "云端交互桌面",
    description: "单屏精准双窗布局、流体壁纸切换与常驻标签程序坞",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "底部合作委托入口",
    description: "快速唤起合作联络窗口与工作室落款信息",
    defaultEnabled: true,
  },
];

export const DEFAULT_WEB_OS_CONFIG: TemplateCustomConfig = {
  brandName: "云端桌面 · AETHER OS",
  heroTitle: "用可交互的云端桌面，呈现个人简介与精选作品",
  heroSubtitle:
    "专为独立创作者与数字工作室设计的桌面式官网：左侧介绍定位与合作方式，右侧直接切换精选作品，底部 Dock 一键唤起更多应用。",
  accentColor: "#38BDF8",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    desktop: true,
    cta: true,
  },
  ctaText: "一键预约合作",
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

export const WEB_OS_WALLPAPER_THEMES: WebOsWallpaperTheme[] = [
  {
    id: "aurora-night",
    label: "极光暗夜",
    enLabel: "AURORA NIGHT",
    colors: ["#070B14", "#0F2942", "#1E3A5F", "#38BDF8"],
    fallbackGradient:
      "radial-gradient(circle at 18% 22%, rgba(56,189,248,0.28), transparent 46%), radial-gradient(circle at 82% 76%, rgba(99,102,241,0.26), transparent 52%), linear-gradient(145deg, #060913 0%, #0B1426 52%, #070C17 100%)",
    swatchGradient: "linear-gradient(135deg, #0F2942 0%, #38BDF8 100%)",
    surfaceTint: "rgba(10, 16, 28, 0.80)",
  },
  {
    id: "warm-atelier",
    label: "暖灰画室",
    enLabel: "WARM ATELIER",
    colors: ["#141312", "#2B2825", "#4A433D", "#CBD5E1"],
    fallbackGradient:
      "radial-gradient(circle at 22% 24%, rgba(214,211,209,0.20), transparent 46%), radial-gradient(circle at 78% 72%, rgba(120,113,108,0.24), transparent 50%), linear-gradient(145deg, #11100F 0%, #1F1D1B 52%, #131211 100%)",
    swatchGradient: "linear-gradient(135deg, #2B2825 0%, #A8A29E 100%)",
    surfaceTint: "rgba(22, 20, 18, 0.82)",
  },
  {
    id: "amber-dusk",
    label: "琥珀暮光",
    enLabel: "AMBER DUSK",
    colors: ["#120B09", "#3B1D14", "#7C341E", "#F59E0B"],
    fallbackGradient:
      "radial-gradient(circle at 20% 28%, rgba(245,158,11,0.26), transparent 48%), radial-gradient(circle at 80% 74%, rgba(234,88,12,0.24), transparent 52%), linear-gradient(145deg, #0F0908 0%, #24120C 52%, #120B08 100%)",
    swatchGradient: "linear-gradient(135deg, #5C2414 0%, #F59E0B 100%)",
    surfaceTint: "rgba(22, 13, 10, 0.82)",
  },
];

export const WEB_OS_APPS: WebOsAppDefinition[] = [
  {
    id: "about",
    title: "关于我.md",
    shortLabel: "关于我",
    fileTag: "ABOUT.MD",
    subtitle: "个人 / 工作室简介、核心亮点与快速预约",
    accent: "#38BDF8",
    defaultOpen: true,
    defaultPos: { x: 48, y: 56 },
    defaultWidth: 440,
  },
  {
    id: "reel",
    title: "作品放映厅.app",
    shortLabel: "作品集",
    fileTag: "REEL.APP",
    subtitle: "精选封面作品展示与 4 组可切换案例",
    accent: "#818CF8",
    defaultOpen: true,
    defaultPos: { x: 520, y: 56 },
    defaultWidth: 640,
  },
  {
    id: "sound",
    title: "氛围声效台.app",
    shortLabel: "声效台",
    fileTag: "SYNTH.APP",
    subtitle: "Web Audio 实时环境音合成与频谱律动",
    accent: "#34D399",
    defaultOpen: false,
    defaultPos: { x: 160, y: 76 },
    defaultWidth: 440,
  },
  {
    id: "contact",
    title: "合作联络.app",
    shortLabel: "联系我",
    fileTag: "BRIEF.APP",
    subtitle: "一键复制微信/邮箱与项目预约表单",
    accent: "#F59E0B",
    defaultOpen: false,
    defaultPos: { x: 420, y: 72 },
    defaultWidth: 460,
  },
];

export const WEB_OS_REEL_CASES: WebOsReelCase[] = [
  {
    id: "case-cinema",
    index: "01",
    title: "暗房银幕 · 光影叙事展厅",
    enTitle: "NOCTURNE CINEMA STAGE",
    category: "影像官网",
    year: "2026",
    duration: "01:48",
    resolution: "4K · 60FPS",
    image: assetPath("/assets/templates/webos-reel-01.jpg"),
    summary:
      "为独立影像与视觉艺术节打造的宽银幕滚动展厅，融合胶片颗粒着色器与物理阻尼分镜转场。",
    tags: ["WebGL 着色器", "宽银幕叙事", "实时调色"],
  },
  {
    id: "case-arch",
    index: "02",
    title: "静谧体块 · 空间建筑档案",
    enTitle: "MONOLITH ARCHIVE",
    category: "空间建筑",
    year: "2026",
    duration: "02:15",
    resolution: "4K · 60FPS",
    image: assetPath("/assets/templates/webos-reel-02.jpg"),
    summary:
      "以精准的网格比例与昼夜光影演算呈现现代主义建筑作品，让图纸与实景影像自然呼吸。",
    tags: ["空间网格", "光影演算", "极简排版"],
  },
  {
    id: "case-editorial",
    index: "03",
    title: "新锐刊物 · 动态编辑系统",
    enTitle: "KINETIC EDITORIAL",
    category: "数字出版",
    year: "2025",
    duration: "01:32",
    resolution: "4K · 60FPS",
    image: assetPath("/assets/templates/persona-work-01.jpg"),
    summary:
      "打破传统图文阅读边界，结合中文逐字拆解动效与丝滑翻页节奏，重构线上长文阅读仪式感。",
    tags: ["字体排印", "阅读节奏", "视觉编辑"],
  },
  {
    id: "case-agency",
    index: "04",
    title: "折射晶体 · 光学视觉旗舰",
    enTitle: "PRISM OPTICS FLAGSHIP",
    category: "品牌旗舰",
    year: "2025",
    duration: "02:04",
    resolution: "4K · 60FPS",
    image: assetPath("/assets/templates/prism-glass-02.jpg"),
    summary:
      "为前沿科技与设计品牌定制的交互旗舰站，将微交互声效与光学折射视觉融为统一的数字语言。",
    tags: ["品牌识别", "光学视觉", "全栈前端"],
  },
];

export const WEB_OS_SOUND_PADS: WebOsSoundPad[] = [
  {
    id: "pad-horizon",
    label: "极光铺底",
    enLabel: "HORIZON PAD",
    note: "D3 · A3 · F#4",
    frequencies: [146.83, 220.0, 369.99],
    waveform: "sine",
    accent: "#38BDF8",
    description: "温润深邃的玻璃泛音铺底，适合沉浸浏览作品。",
    cue: "chime",
  },
  {
    id: "pad-atelier",
    label: "画室白噪",
    enLabel: "ATELIER AIR",
    note: "A3 · E4 · B4",
    frequencies: [220.0, 329.63, 493.88],
    waveform: "triangle",
    accent: "#818CF8",
    description: "柔和通透的空气感和弦，营造专注创作氛围。",
    cue: "whoosh",
  },
  {
    id: "pad-pulse",
    label: "微光脉冲",
    enLabel: "SOFT PULSE",
    note: "C4 · G4 · D5",
    frequencies: [261.63, 392.0, 587.33],
    waveform: "sine",
    accent: "#34D399",
    description: "清澈明亮的晶体共鸣，呼应窗口磁吸交互反馈。",
    cue: "click",
  },
  {
    id: "pad-dusk",
    label: "暮色暖弦",
    enLabel: "AMBER CHORD",
    note: "F3 · C4 · A4",
    frequencies: [174.61, 261.63, 440.0],
    waveform: "triangle",
    accent: "#F59E0B",
    description: "低饱和暖色调和声，伴随黄昏时刻的松弛节奏。",
    cue: "chime",
  },
];

export const WEB_OS_STUDIO_PROFILE: WebOsStudioProfile = {
  purposeBadge: "交互式个人 / 工作室桌面官网",
  displayName: "林深 · AETHER STUDIO",
  roleTag: "独立数字设计师 & 创意工程工作室",
  availability: "开放预约",
  studioCode: "AETHER.OS // BUILD 2026.08",
  location: "上海 · 远程支持全球项目",
  email: "hello@aether-os.studio",
  wechat: "AetherStudio_SH",
  version: "v4.5",
  manifestoLead: "用可交互的云端桌面，呈现个人简介与精选作品。",
  manifestoBody:
    "将品牌介绍、代表作画廊、环境声效与合作预约浓缩进一套直观的多窗口桌面。访客打开即可自由拖拽窗口、切换作品与一键联络。",
  highlights: [
    {
      value: "42+",
      title: "上线数字官网",
      detail: "覆盖品牌发布与个人主页",
    },
    {
      value: "60fps",
      title: "原生级顺滑交互",
      detail: "可拖拽窗口与流体光影",
    },
    {
      value: "14天",
      title: "快速定制交付",
      detail: "支持源码导出与私有部署",
    },
  ],
  stats: [
    { value: "42+", label: "上线数字作品" },
    { value: "60fps", label: "流畅交互帧率" },
    { value: "14天", label: "快速定制交付" },
  ],
  disciplines: ["交互桌面官网", "品牌视觉动效", "作品集定制", "前端工程交付"],
  briefScopes: ["个人桌面主页", "工作室互动官网", "产品发布展厅", "视觉动效升级"],
  briefTimelines: ["2 周快速上线", "1 个月深度定制", "长期设计顾问"],
};
