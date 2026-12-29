import type { TemplateSectionSpec } from "@/lib/motion";
import type { TemplateCustomConfig } from "@/lib/whiteboard";

export type GravityBodyShape = "pill" | "badge" | "circle";

export interface GravityBodySpec {
  id: string;
  label: string;
  subLabel?: string;
  shape: GravityBodyShape;
  /** Desktop width in px */
  width: number;
  /** Desktop height in px */
  height: number;
  /** Background color (or "accent" to dynamically bind to accentColor) */
  bg: string;
  /** Foreground text color */
  fg: string;
  /** Optional border color */
  border?: string;
  /** Optional accent color for subLabel or symbol */
  subFg?: string;
  /** Font weight / editorial style hint */
  emphasis?: "display" | "mono" | "symbol";
}

export interface GravityCapabilityItem {
  id: string;
  index: string;
  title: string;
  enTitle: string;
  tag: string;
  description: string;
  metric: string;
  metricLabel: string;
  accentBg: string;
  accentFg: string;
}

export const GRAVITY_PLAYGROUND_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "playground",
    label: "重力游乐场",
    description: "60FPS 2D 刚体物理交互舞台，支持自由抓取抛掷、失重漂浮与冲击波震荡",
    defaultEnabled: true,
  },
  {
    id: "manifesto",
    label: "实验宣言与能力",
    description: "瑞士版式高对比度创意宣言与模块化能力卡片矩阵",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "共创预约页脚",
    description: "极简暗色高对比度项目共创入口与实验室落款",
    defaultEnabled: true,
  },
];

export const DEFAULT_GRAVITY_PLAYGROUND_CONFIG: TemplateCustomConfig = {
  brandName: "重力实验室 · GRAVITY LAB",
  heroTitle: "打破秩序，让灵感自由坠落",
  heroSubtitle:
    "专为先锋创意工作室、潮流生活方式品牌与青年文化现场打造的 60FPS 触感物理交互官网。抓取、抛掷、失重重组——每一次触碰都在改写版式秩序。",
  accentColor: "#FF5E3A",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    playground: true,
    manifesto: true,
    cta: true,
  },
  ctaText: "发起创意实验",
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

/**
 * 16 curated tactile physics bodies in a high-contrast Swiss-editorial palette:
 * Warm Cream (#F3F1EB), Pitch Black (#111111), Signal Vermilion (#FF5E3A / accent),
 * Cobalt (#2563EB), Acid Lime (#C6F432), Soft Lilac (#C4B5FD).
 */
export const GRAVITY_PLAYGROUND_BODIES: GravityBodySpec[] = [
  {
    id: "body-motion",
    label: "交互动效",
    subLabel: "01",
    shape: "pill",
    width: 176,
    height: 62,
    bg: "#111111",
    fg: "#F3F1EB",
    subFg: "#C6F432",
    emphasis: "display",
  },
  {
    id: "body-physics",
    label: "60FPS 物理",
    subLabel: "RIGID",
    shape: "pill",
    width: 196,
    height: 64,
    bg: "accent",
    fg: "#111111",
    subFg: "#111111",
    border: "#111111",
    emphasis: "display",
  },
  {
    id: "body-webgl",
    label: "WEBGL 光学",
    subLabel: "GLSL",
    shape: "badge",
    width: 186,
    height: 64,
    bg: "#2563EB",
    fg: "#FFFFFF",
    subFg: "#C6F432",
    border: "#111111",
    emphasis: "mono",
  },
  {
    id: "body-rnd",
    label: "创意研发",
    subLabel: "R&D",
    shape: "pill",
    width: 168,
    height: 60,
    bg: "#C6F432",
    fg: "#111111",
    subFg: "#111111",
    border: "#111111",
    emphasis: "display",
  },
  {
    id: "body-rebrand",
    label: "品牌重塑",
    subLabel: "ID",
    shape: "badge",
    width: 172,
    height: 66,
    bg: "#111111",
    fg: "#C6F432",
    subFg: "#F3F1EB",
    emphasis: "display",
  },
  {
    id: "body-spatial",
    label: "空间叙事",
    subLabel: "SPACE",
    shape: "pill",
    width: 180,
    height: 60,
    bg: "#C4B5FD",
    fg: "#111111",
    subFg: "#111111",
    border: "#111111",
    emphasis: "display",
  },
  {
    id: "body-drag",
    label: "自由拖拽",
    subLabel: "THROW",
    shape: "pill",
    width: 178,
    height: 60,
    bg: "#F3F1EB",
    fg: "#111111",
    subFg: "#2563EB",
    border: "#111111",
    emphasis: "display",
  },
  {
    id: "body-digital-art",
    label: "数字艺术",
    subLabel: "ART",
    shape: "badge",
    width: 168,
    height: 62,
    bg: "accent",
    fg: "#FFFFFF",
    subFg: "#111111",
    border: "#111111",
    emphasis: "display",
  },
  {
    id: "body-year",
    label: "2026",
    shape: "circle",
    width: 82,
    height: 82,
    bg: "#111111",
    fg: "#F3F1EB",
    emphasis: "mono",
  },
  {
    id: "body-star",
    label: "✦",
    shape: "circle",
    width: 72,
    height: 72,
    bg: "#C6F432",
    fg: "#111111",
    border: "#111111",
    emphasis: "symbol",
  },
  {
    id: "body-arrow",
    label: "↗",
    shape: "circle",
    width: 74,
    height: 74,
    bg: "#2563EB",
    fg: "#FFFFFF",
    border: "#111111",
    emphasis: "symbol",
  },
  {
    id: "body-tactile",
    label: "触感界面",
    subLabel: "UI",
    shape: "pill",
    width: 164,
    height: 58,
    bg: "#FFFFFF",
    fg: "#111111",
    subFg: "#FF5E3A",
    border: "#111111",
    emphasis: "display",
  },
  {
    id: "body-system",
    label: "动效系统",
    subLabel: "SYS",
    shape: "badge",
    width: 166,
    height: 60,
    bg: "#C4B5FD",
    fg: "#111111",
    subFg: "#111111",
    border: "#111111",
    emphasis: "display",
  },
  {
    id: "body-culture",
    label: "青年文化",
    subLabel: "POP",
    shape: "pill",
    width: 170,
    height: 60,
    bg: "#111111",
    fg: "#F3F1EB",
    subFg: "#FF5E3A",
    emphasis: "display",
  },
  {
    id: "body-lab",
    label: "LAB",
    shape: "circle",
    width: 78,
    height: 78,
    bg: "accent",
    fg: "#111111",
    border: "#111111",
    emphasis: "mono",
  },
  {
    id: "body-infinity",
    label: "∞",
    shape: "circle",
    width: 68,
    height: 68,
    bg: "#F3F1EB",
    fg: "#111111",
    border: "#111111",
    emphasis: "symbol",
  },
];

export const GRAVITY_TICKER_ITEMS: string[] = [
  "GRAVITY LAB · 2026",
  "60FPS 刚体物理引擎",
  "瑞士版式高对比度视觉",
  "自由抓取 · 抛掷 · 失重漂浮",
  "潮流快闪与青年文化互动官网",
  "零外部物理依赖 · 纯净 TypeScript 求解器",
];

export const GRAVITY_CAPABILITIES: GravityCapabilityItem[] = [
  {
    id: "cap-physics",
    index: "01",
    title: "实时刚体物理交互",
    enTitle: "RIGID-BODY INTERACTION",
    tag: "PHYSICS",
    description:
      "内置多子步分离轴碰撞与旋转力矩求解器，让徽章、贴纸与品牌视觉元件在浏览器中拥有真实质量与弹性反馈。",
    metric: "60 FPS",
    metricLabel: "四子步稳定求解",
    accentBg: "#FF5E3A",
    accentFg: "#111111",
  },
  {
    id: "cap-identity",
    index: "02",
    title: "潮流品牌视觉重塑",
    enTitle: "TACTILE BRAND SYSTEMS",
    tag: "IDENTITY",
    description:
      "将平面贴纸、工业标签与瑞士网格排版转译为可触摸的数字物料，让新品发布页天然具备社交传播记忆点。",
    metric: "16+",
    metricLabel: "可抛掷触感贴纸",
    accentBg: "#C6F432",
    accentFg: "#111111",
  },
  {
    id: "cap-event",
    index: "03",
    title: "青年文化与快闪现场",
    enTitle: "POP-UP & EXHIBITION",
    tag: "CULTURE",
    description:
      "适配桌面大屏与移动端单手触控，一键切换失重漂浮与冲击波震荡，为音乐节、艺术展与联名快闪制造高参与度体验。",
    metric: "0.0 G",
    metricLabel: "一键失重空间",
    accentBg: "#2563EB",
    accentFg: "#FFFFFF",
  },
  {
    id: "cap-engineering",
    index: "04",
    title: "极速零冗余动效工程",
    enTitle: "CLEAN-ROOM MOTION",
    tag: "ENGINEERING",
    description:
      "基于 GPU 合成层直驱变换，无卡顿重绘、无多余第三方依赖，兼顾极致互动趣味与毫秒级首屏加载速度。",
    metric: "< 1ms",
    metricLabel: "单帧物理步进耗时",
    accentBg: "#C4B5FD",
    accentFg: "#111111",
  },
];
