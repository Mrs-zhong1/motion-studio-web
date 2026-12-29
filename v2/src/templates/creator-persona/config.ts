import { assetPath } from "@/lib/utils";
import type { TemplateSectionSpec } from "@/lib/motion";
import type { TemplateCustomConfig } from "@/lib/whiteboard";

export interface CreatorProfile {
  name: string;
  studioLabel: string;
  handle: string;
  statusText: string;
  location: string;
  timezone: string;
  email: string;
  avatar: string;
  bio: string;
  roleTags: string[];
  stats: Array<{ label: string; value: string }>;
}

export interface CreatorWorkItem {
  id: string;
  index: string;
  title: string;
  enTitle: string;
  category: string;
  year: string;
  role: string;
  metrics: string;
  span: "wide" | "compact";
  image: string;
  summary: string;
  highlights: string[];
  stack: string[];
}

export interface CreatorSkillNode {
  id: string;
  label: string;
  shortLabel: string;
  level: number;
  category: "设计" | "工程" | "动效";
  description: string;
  tools: string[];
}

export interface CreatorTimelineItem {
  id: string;
  period: string;
  role: string;
  organization: string;
  location: string;
  summary: string;
  badge: string;
}

export interface CreatorChapterTab {
  id: "hero" | "works" | "skills" | "contact";
  sectionDomId: string;
  label: string;
}

export const CREATOR_PERSONA_CHAPTERS: CreatorChapterTab[] = [
  { id: "hero", sectionDomId: "persona-hero", label: "关于我" },
  { id: "works", sectionDomId: "persona-works", label: "代表作" },
  { id: "skills", sectionDomId: "persona-skills", label: "能力星图" },
  { id: "contact", sectionDomId: "persona-contact", label: "合作联络" },
];

export const CREATOR_PERSONA_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "引力名片与宣言",
    description: "流体微光画布、个人定位宣言与可交互 3D 折射身份卡",
    defaultEnabled: true,
  },
  {
    id: "works",
    label: "代表作空间陈列",
    description: "非对称 Bento 磁吸作品矩阵与沉浸式案例灯箱",
    defaultEnabled: true,
  },
  {
    id: "skills",
    label: "能力星图与轨迹",
    description: "可交互六维能力雷达、技能胶囊与个人创作履历",
    defaultEnabled: true,
  },
  {
    id: "contact",
    label: "合作联络与预约",
    description: "一键复制邮箱、快速合作预约与个人落款",
    defaultEnabled: true,
  },
];

export const DEFAULT_CREATOR_PERSONA_CONFIG: TemplateCustomConfig = {
  brandName: "林序 · 交互设计师",
  heroTitle: "用代码与光影，构筑记忆点",
  heroSubtitle:
    "独立交互设计师与创意前端开发者，专注打造具有呼吸感、物理反馈与高辨识度的数字品牌体验与交互名片。",
  accentColor: "#A78BFA",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    hero: true,
    works: true,
    skills: true,
    contact: true,
  },
  ctaText: "预约交流",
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

export const CREATOR_PERSONA_PROFILE: CreatorProfile = {
  name: "林序",
  studioLabel: "LIN STUDIO",
  handle: "@linxu.studio",
  statusText: "开放合作中",
  location: "上海 · 静安",
  timezone: "UTC+8",
  email: "hello@linstudio.design",
  avatar: assetPath("/assets/templates/persona-avatar.jpg"),
  bio: "在设计与代码的交界处工作 7 年，相信微小的物理阻尼、精准的字体节奏与克制的光影层次，能让网站在 3 秒内被记住。",
  roleTags: ["交互设计", "创意前端", "着色器动效", "设计系统"],
  stats: [
    { value: "7+", label: "年设计开发经验" },
    { value: "38", label: "上线数字作品" },
    { value: "100%", label: "代码级视觉还原" },
  ],
};

export const CREATOR_PERSONA_WORKS: CreatorWorkItem[] = [
  {
    id: "work-editorial-pulse",
    index: "01",
    title: "素页刊 · 交互式数字志",
    enTitle: "EDITORIAL PULSE",
    category: "出版物交互 / 动效排版",
    year: "2026",
    role: "主创设计 & 前端架构",
    metrics: "停留时长 +142%",
    span: "wide",
    image: assetPath("/assets/templates/persona-work-01.jpg"),
    summary:
      "为独立设计年鉴打造的沉浸式数字阅读体验，融合印刷级网格节奏与丝滑章节切换，让长文与影像自然呼吸。",
    highlights: [
      "定制中文字体排印节奏与视口渐进显影",
      "60fps 惯性滚动与无刷新章节切换动效",
      "桌面端与移动端自适应双栏阅读骨架",
    ],
    stack: ["React", "Motion", "Tailwind", "排版系统"],
  },
  {
    id: "work-kinetic-brand",
    index: "02",
    title: "镜界工坊 · 品牌旗舰站",
    enTitle: "MIRROR ATELIER",
    category: "品牌官网 / 空间叙事",
    year: "2026",
    role: "创意指导 & 交互实现",
    metrics: "线索转化 +68%",
    span: "compact",
    image: assetPath("/assets/templates/prism-glass-02.jpg"),
    summary:
      "以玻璃折射光感与低饱和暗色空间承载品牌故事，将作品集展示转化为具有触感的交互漫游。",
    highlights: [
      "3D 倾斜磁吸卡片与微光追随反射层",
      "模块化内容架构，支持客户自主替换图文",
      "首屏极速加载与优雅无障碍降级策略",
    ],
    stack: ["TypeScript", "Canvas", "GSAP", "微交互"],
  },
  {
    id: "work-scope-cinema",
    index: "03",
    title: "暮色银幕 · 影像剧场",
    enTitle: "DUSK SCOPE",
    category: "动态视觉 / 视听实验",
    year: "2025",
    role: "视觉编程 & 动效设计",
    metrics: "单周访问 12W+",
    span: "compact",
    image: assetPath("/assets/templates/webos-reel-01.jpg"),
    summary:
      "受电影宽银幕取景启发，通过克制的明暗层次与流体轨迹着色器，为独立影像创作者构建个人展映厅。",
    highlights: [
      "鼠标流体光带与暗室景深层次协同",
      "键盘快捷键支持的全屏剧场灯箱浏览",
      "细腻的触觉反馈音景与静音自由切换",
    ],
    stack: ["WebGL", "Shader", "Web Audio", "Next.js"],
  },
  {
    id: "work-curated-gallery",
    index: "04",
    title: "静物集 · 空间策展馆",
    enTitle: "STILL OBJECTS",
    category: "数字策展 / 个人画廊",
    year: "2025",
    role: "全链路设计开发",
    metrics: "精选推荐 ×4",
    span: "wide",
    image: assetPath("/assets/templates/webos-reel-02.jpg"),
    summary:
      "以美术馆留白比例与卡片微距悬浮为核心，让每一件独立器物与摄影作品在暗色展陈中呈现雕塑质感。",
    highlights: [
      "非对称画廊视口比例与焦点自适应裁切",
      "零抖动弹簧过渡与高帧率硬件加速渲染",
      "完整的暗色对比度校验与移动端手势优化",
    ],
    stack: ["Motion", "Design Tokens", "SVG", "响应式布局"],
  },
];

export const CREATOR_PERSONA_SKILLS: CreatorSkillNode[] = [
  {
    id: "interaction",
    label: "交互架构",
    shortLabel: "交互",
    level: 96,
    category: "设计",
    description: "擅长将复杂产品信息提炼为直觉化的空间导航、微状态反馈与高转化叙事路径。",
    tools: ["信息架构", "原型推演", "微交互规范"],
  },
  {
    id: "creative-dev",
    label: "创意前端",
    shortLabel: "前端",
    level: 94,
    category: "工程",
    description: "设计稿即代码，精通现代 React / TypeScript 组件体系与零卡顿渲染优化。",
    tools: ["React", "TypeScript", "Next.js", "Tailwind"],
  },
  {
    id: "motion-physics",
    label: "物理动效",
    shortLabel: "动效",
    level: 95,
    category: "动效",
    description: "基于弹簧阻尼、惯性速度与手势跟随构建自然克制的界面生命力。",
    tools: ["Motion", "GSAP", "弹簧曲线", "手势交互"],
  },
  {
    id: "shader-optics",
    label: "光影着色",
    shortLabel: "光影",
    level: 88,
    category: "动效",
    description: "运用 Canvas 与轻量化着色器营造流体微光、折射玻璃与细腻材质纹理。",
    tools: ["Canvas 2D", "WebGL", "GLSL", "光学材质"],
  },
  {
    id: "visual-system",
    label: "视觉系统",
    shortLabel: "视觉",
    level: 92,
    category: "设计",
    description: "注重中英文混排秩序、暗色玻璃层次与品牌识别度，拒绝千篇一律的模板感。",
    tools: ["中文排版", "色彩系统", "品牌识别"],
  },
  {
    id: "perf-craft",
    label: "性能打磨",
    shortLabel: "性能",
    level: 90,
    category: "工程",
    description: "关注首屏速度、移动端帧率、降级动画偏好与可访问性，兼顾惊艳与稳健。",
    tools: ["60fps 优化", "Reduced Motion", "语义无障碍"],
  },
];

export const CREATOR_PERSONA_TIMELINE: CreatorTimelineItem[] = [
  {
    id: "tl-2026",
    period: "2024 — 至今",
    role: "独立交互设计师 & 创始人",
    organization: "LIN STUDIO",
    location: "上海",
    summary: "专注为新锐科技品牌、独立工作室与创作者定制高记忆点交互官网与数字名片。",
    badge: "独立工作室",
  },
  {
    id: "tl-2024",
    period: "2022 — 2024",
    role: "首席创意前端工程师",
    organization: "镜界数字工坊",
    location: "上海",
    summary: "主导 15+ 旗舰品牌发布页与交互动效系统搭建，建立团队动效资产规范。",
    badge: "设计工程",
  },
  {
    id: "tl-2022",
    period: "2020 — 2022",
    role: "资深产品与动效设计师",
    organization: "素数交互实验室",
    location: "杭州",
    summary: "负责核心创作工具的界面重构与空间交互语言设计，显著提升新用户留存。",
    badge: "产品交互",
  },
  {
    id: "tl-2020",
    period: "2019 — 2020",
    role: "视觉与网页设计师",
    organization: "光年视觉团队",
    location: "北京",
    summary: "深耕数字出版物排印与艺术展陈网站，奠定极简克制的视觉审美基础。",
    badge: "视觉排印",
  },
];
