import { assetPath } from "@/lib/utils";
import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export type PortfolioDisciplineId = "all" | "3d" | "motion" | "creative-dev";

export interface PortfolioDisciplineSpec {
  id: PortfolioDisciplineId;
  label: string;
  enLabel: string;
  count: number;
}

export interface PortfolioWorkItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  discipline: Exclude<PortfolioDisciplineId, "all">;
  disciplineLabel: string;
  year: string;
  role: string;
  client: string;
  metrics: string;
  stack: string[];
  image: string;
  /** Spatial desk coordinates relative to center */
  x: number;
  y: number;
  depth: number;
  tilt: number;
  width: number;
  height: number;
}

export interface PortfolioSkillItem {
  id: string;
  name: string;
  category: string;
  level: number;
  detail: string;
}

export interface PortfolioCareerStop {
  id: string;
  period: string;
  role: string;
  studio: string;
  location: string;
  summary: string;
  highlight: string;
}

export const INFINITE_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "canvas",
    label: "无限漫游作品画布",
    description: "全屏自由拖拽、缩放与点击灯箱检视的 2.5D 交互作品工作台",
    defaultEnabled: true,
  },
  {
    id: "dossier",
    label: "互动简历档案抽屉",
    description: "包含动态能力条、职业履历时间轴与项目角色拆解的抽屉面板",
    defaultEnabled: true,
  },
  {
    id: "contact",
    label: "一键联络与档期信号",
    description: "实时档期状态 LED 与邮箱/微信一键复制交互模块",
    defaultEnabled: true,
  },
];

export const DEFAULT_INFINITE_CONFIG: TemplateConfig = {
  brandName: "STUDIO DRIFT / 漫游工坊",
  heroTitle: "自由拖拽画布，\n漫游 3D 交互作品集",
  heroSubtitle:
    "林屿 · 创意前端工程师 & 空间动效设计师。告别静态 PDF 简历，在一张可缩放、可检视的无限工作台上直接体验 6 年 WebGL 与品牌交互作品。",
  accentColor: "#22C55E",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    canvas: true,
    dossier: true,
    contact: true,
  },
  ctaText: "展开互动简历档案",
  plugins: {
    stagePlugin: "default",
    headlinePlugin: "default",
    buttonPlugin: "default",
    galleryPlugin: "infinite-drag-canvas",
    enablePreloader: false,
    soundEnabled: false,
    pluginParams: {},
  },
};

export const PORTFOLIO_DISCIPLINES: PortfolioDisciplineSpec[] = [
  { id: "all", label: "全部", enLabel: "ALL", count: 6 },
  { id: "3d", label: "3D 交互", enLabel: "3D / WEBGL", count: 2 },
  { id: "motion", label: "品牌动效", enLabel: "MOTION", count: 2 },
  { id: "creative-dev", label: "创意前端", enLabel: "CREATIVE DEV", count: 2 },
];

export const PORTFOLIO_WORKS: PortfolioWorkItem[] = [
  {
    id: "work-01",
    code: "DRIFT.01",
    title: "静默廊柱 · Spatial Pavilion",
    subtitle: "基于 Three.js 与实时漫反射光照的建筑数字展厅，支持自由轨道漫游与材质微距切换。",
    discipline: "3d",
    disciplineLabel: "3D 交互",
    year: "2026",
    role: "主创创意前端 / GLSL 着色器",
    client: "西岸建筑双年展",
    metrics: "60fps 移动端稳帧 · 首屏 < 1.4s",
    stack: ["Three.js", "GLSL", "React", "Lenis"],
    image: assetPath("/assets/templates/arch-01.png"),
    x: -210,
    y: -95,
    depth: 1.06,
    tilt: -2.8,
    width: 242,
    height: 162,
  },
  {
    id: "work-02",
    code: "DRIFT.02",
    title: "悬浮器物 · Sculpture Study II",
    subtitle: "工业陶瓷与阳极铝表面 PBR 折射实验，融合阻尼惯性拖拽与点击聚焦灯箱。",
    discipline: "3d",
    disciplineLabel: "3D 交互",
    year: "2026",
    role: "WebGL 交互架构",
    client: "KINETIC LAB",
    metrics: "Awwwards SOTD 提名 · 交互停留 3m40s",
    stack: ["WebGL2", "PMREM", "TypeScript"],
    image: assetPath("/assets/templates/gallery-02.png"),
    x: 200,
    y: 88,
    depth: 0.96,
    tilt: 2.6,
    width: 236,
    height: 158,
  },
  {
    id: "work-03",
    code: "DRIFT.03",
    title: "丝绸雕塑 · Kinetic Couture",
    subtitle: "高定时装季数字发布体验，以弹簧物理引擎编排织物褶皱与中文衬线动效。",
    discipline: "motion",
    disciplineLabel: "品牌动效",
    year: "2026",
    role: "动效导演 / Motion 编排",
    client: "ATELIER SORA",
    metrics: "转化点击率 +42% · 零掉帧转场",
    stack: ["Motion", "GSAP", "Intl.Segmenter"],
    image: assetPath("/assets/templates/fashion-01.png"),
    x: -185,
    y: 78,
    depth: 0.95,
    tilt: 2.1,
    width: 238,
    height: 164,
  },
  {
    id: "work-04",
    code: "DRIFT.04",
    title: "银幕残影 · Nocturne Cinema",
    subtitle: "电影级宽银幕品牌片官网，集成胶片颗粒着色器、分镜时间轴与触感声效。",
    discipline: "motion",
    disciplineLabel: "品牌动效",
    year: "2025",
    role: "交互动效负责人",
    client: "NOCTURNE FILM",
    metrics: "社媒自然转发 18k+ · 品牌完播 78%",
    stack: ["GSAP ScrollTrigger", "Web Audio", "Canvas"],
    image: assetPath("/assets/templates/cinema-01.png"),
    x: 196,
    y: -84,
    depth: 1.1,
    tilt: -2.4,
    width: 244,
    height: 156,
  },
  {
    id: "work-05",
    code: "DRIFT.05",
    title: "赤色画廊 · Crimson Archive",
    subtitle: "非线性无限画布策展系统，支持键盘无障碍焦点、手势惯性与多端响应式适配。",
    discipline: "creative-dev",
    disciplineLabel: "创意前端",
    year: "2025",
    role: "独立设计工程师",
    client: "RED ARCHIVE",
    metrics: "Lighthouse 98 · 支持 120Hz 高刷",
    stack: ["Next.js", "Tailwind v4", "Pointer Events"],
    image: assetPath("/assets/templates/gallery-01.png"),
    x: -195,
    y: -80,
    depth: 1.08,
    tilt: -2.2,
    width: 240,
    height: 160,
  },
  {
    id: "work-06",
    code: "DRIFT.06",
    title: "纸墨编排 · Editorial Folio",
    subtitle: "中文混排排版引擎与实时参数调试工作台，为设计团队提供可视化白板定制能力。",
    discipline: "creative-dev",
    disciplineLabel: "创意前端",
    year: "2025",
    role: "前端架构与设计系统",
    client: "MONO PRESS",
    metrics: "组件复用率 92% · 交付提速 3x",
    stack: ["React 19", "TypeScript", "Design Tokens"],
    image: assetPath("/assets/templates/editorial-01.png"),
    x: 205,
    y: 72,
    depth: 0.94,
    tilt: 2.8,
    width: 236,
    height: 160,
  },
];

export const PORTFOLIO_PROFILE = {
  name: "林屿 / Lin Yu",
  title: "高级创意前端工程师 · Design Engineer",
  location: "上海 · 可远程协作",
  availability: "OPEN FOR 2026",
  availabilityDetail: "接受 Q2/Q3 品牌旗舰官网、3D 交互体验与设计工程顾问合作",
  experienceYears: "6+ 年经验",
  shippedCount: "38 个上线项目",
  email: "linyu@studiodrift.cn",
  wechat: "STUDIODRIFT_2026",
  github: "github.com/studiodrift-lab",
};

export const PORTFOLIO_SKILLS: PortfolioSkillItem[] = [
  {
    id: "sk-webgl",
    name: "Three.js / WebGL / GLSL",
    category: "3D & SHADER",
    level: 94,
    detail: "自定义片元着色器、PMREM 光照环境、性能守卫与移动端 DPR 自适应",
  },
  {
    id: "sk-motion",
    name: "GSAP / Motion / 物理弹簧编排",
    category: "KINETIC",
    level: 96,
    detail: "中文分词动效、惯性拖拽画布、非线性视差与微交互触感声效",
  },
  {
    id: "sk-fe",
    name: "React 19 / Next.js / TypeScript",
    category: "ENGINEERING",
    level: 95,
    detail: "零运行时开销架构、严格类型契约、无障碍交互与核心指标优化",
  },
  {
    id: "sk-design",
    name: "工业界面美学 & 设计系统",
    category: "DESIGN",
    level: 89,
    detail: "硬件感控制面板、瑞士网格排版、可变参数白板与双语视觉语言",
  },
];

export const PORTFOLIO_CAREER_TIMELINE: PortfolioCareerStop[] = [
  {
    id: "car-1",
    period: "2024 — PRESENT",
    role: "独立创意前端 & 动效总监",
    studio: "STUDIO DRIFT / 漫游工坊",
    location: "上海",
    summary: "主导 14 个国内外设计驱动型品牌的交互旗舰站与 WebGL 展陈交付。",
    highlight: "2 项国际交互设计提名 · 客户复购率 75%",
  },
  {
    id: "car-2",
    period: "2022 — 2024",
    role: "资深设计工程师 (Staff Design Engineer)",
    studio: "KINETIC FORM LAB",
    location: "上海 / 远程",
    summary: "搭建团队级动效组件内核与可视化参数调试器，统一 WebGL 与 CJK 排版规范。",
    highlight: "支撑 20+ 商业发布页 · 帧率稳定性提升 40%",
  },
  {
    id: "car-3",
    period: "2020 — 2022",
    role: "交互前端工程师",
    studio: "MONO DIGITAL",
    location: "杭州",
    summary: "负责新消费硬件与艺术馆数字策展站的前端开发、动效落地与响应式重构。",
    highlight: "独立完成 12 套移动端 3D 展示模块",
  },
];
