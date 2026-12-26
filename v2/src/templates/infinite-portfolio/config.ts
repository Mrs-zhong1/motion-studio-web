import { assetPath } from "@/lib/utils";
import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export type GalleryFilterId = "all" | "space" | "object" | "film";

export interface GalleryFilterSpec {
  id: GalleryFilterId;
  label: string;
}

export interface GalleryWorkItem {
  id: string;
  plate: string;
  title: string;
  enTitle: string;
  category: Exclude<GalleryFilterId, "all">;
  categoryLabel: string;
  year: string;
  location: string;
  medium: string;
  description: string;
  image: string;
  /** Spatial gallery coordinates relative to center (px) */
  x: number;
  y: number;
  /** Subtle parallax depth factor */
  depth: number;
  /** Card width & image height (px) */
  width: number;
  height: number;
}

export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  organization: string;
  location: string;
  note: string;
}

export const INFINITE_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "canvas",
    label: "作品展墙画布",
    description: "可自由拖拽漫游、滚轮缩放与点击检视的 2.5D 作品展墙",
    defaultEnabled: true,
  },
  {
    id: "about",
    label: "履历与联系",
    description: "独立设计师简介、经历列表与一键复制联络方式",
    defaultEnabled: true,
  },
];

export const DEFAULT_INFINITE_CONFIG: TemplateConfig = {
  brandName: "林屿 · 独立设计",
  heroTitle: "可自由漫游的作品展墙",
  heroSubtitle: "按住画布任意拖拽，滚轮缩放细节，点击作品进入完整图鉴。",
  accentColor: "#18181B",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    canvas: true,
    about: true,
  },
  ctaText: "查看履历与联系",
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

export const GALLERY_FILTERS: GalleryFilterSpec[] = [
  { id: "all", label: "全部" },
  { id: "space", label: "空间" },
  { id: "object", label: "器物" },
  { id: "film", label: "影像" },
];

export const GALLERY_WORKS: GalleryWorkItem[] = [
  {
    id: "work-01",
    plate: "NO. 01",
    title: "静默廊柱",
    enTitle: "Spatial Pavilion",
    category: "space",
    categoryLabel: "空间",
    year: "2026",
    location: "上海 · 西岸",
    medium: "空间装置与数字展陈",
    description:
      "以清水混凝土廊柱与自然侧光为线索，构建可慢步穿行的静谧建筑展厅，探讨留白尺度与光线移动的节奏。",
    image: assetPath("/assets/templates/arch-01.png"),
    x: -290,
    y: -125,
    depth: 1.05,
    width: 248,
    height: 172,
  },
  {
    id: "work-02",
    plate: "NO. 02",
    title: "悬浮器物",
    enTitle: "Sculpture Study II",
    category: "object",
    categoryLabel: "器物",
    year: "2026",
    location: "上海",
    medium: "陶瓷与阳极铝静物",
    description:
      "围绕粗陶肌理与哑光金属的材质对话，记录器物在柔和漫反射下的轮廓重量与静置平衡。",
    image: assetPath("/assets/templates/gallery-02.png"),
    x: 40,
    y: -155,
    depth: 0.96,
    width: 224,
    height: 184,
  },
  {
    id: "work-03",
    plate: "NO. 03",
    title: "银幕残影",
    enTitle: "Nocturne Frame",
    category: "film",
    categoryLabel: "影像",
    year: "2026",
    location: "上海 / 东京",
    medium: "宽银幕动态影像",
    description:
      "以 35mm 胶片颗粒与克制的低照度影调编排视觉短片，保留夜色中微妙的呼吸停顿。",
    image: assetPath("/assets/templates/cinema-01.png"),
    x: 335,
    y: -70,
    depth: 1.08,
    width: 256,
    height: 162,
  },
  {
    id: "work-04",
    plate: "NO. 04",
    title: "光影天井",
    enTitle: "Courtyard Light",
    category: "space",
    categoryLabel: "空间",
    year: "2025",
    location: "杭州 · 良渚",
    medium: "建筑空间策展",
    description:
      "借由天井开口引入四季日照角度的变化，让建筑表皮随时间推移呈现出温和的灰度过渡。",
    image: assetPath("/assets/templates/arch-02.png"),
    x: -255,
    y: 135,
    depth: 0.94,
    width: 238,
    height: 168,
  },
  {
    id: "work-05",
    plate: "NO. 05",
    title: "纸墨编排",
    enTitle: "Editorial Monograph",
    category: "object",
    categoryLabel: "器物",
    year: "2025",
    location: "上海",
    medium: "出版物与视觉系统",
    description:
      "采用无涂布棉纸与克制的网格字距，将中文衬线排版与摄影图版统一于安静的阅读秩序之中。",
    image: assetPath("/assets/templates/editorial-01.png"),
    x: 28,
    y: 120,
    depth: 1.1,
    width: 244,
    height: 170,
  },
  {
    id: "work-06",
    plate: "NO. 06",
    title: "丝绸雕塑",
    enTitle: "Kinetic Drapery",
    category: "film",
    categoryLabel: "影像",
    year: "2025",
    location: "上海",
    medium: "织物动态摄影",
    description:
      "捕捉垂坠丝绸在微风中形成的瞬时几何折痕，以极简构图呈现柔软材质的雕塑感。",
    image: assetPath("/assets/templates/fashion-01.png"),
    x: 315,
    y: 145,
    depth: 0.98,
    width: 232,
    height: 178,
  },
];

export const DESIGNER_PROFILE = {
  name: "林屿",
  enName: "Lin Yu",
  role: "独立空间与数字交互设计师",
  location: "上海 · 可远程协作",
  bio: "专注于建筑空间叙事、器物视觉与克制的数字展陈体验。长期与美术馆、独立出版机构及生活方式品牌合作，以安静、耐久的排版与微交互呈现作品本身。",
  availability: "2026 年第二、三季度开放品牌数字展厅与艺术指导合作。",
  email: "hello@linyu.studio",
  wechat: "LINYU_STUDIO",
};

export const DESIGNER_EXPERIENCE: ExperienceItem[] = [
  {
    id: "exp-1",
    period: "2024 — 至今",
    role: "创始人 / 独立设计总监",
    organization: "林屿设计工作室",
    location: "上海",
    note: "负责文化机构、建筑事务所与设计品牌的数字展陈、艺术指导与交互落地。",
  },
  {
    id: "exp-2",
    period: "2021 — 2024",
    role: "资深交互与视觉设计师",
    organization: "素白策展实验室",
    location: "上海",
    note: "主导美术馆线上典藏图鉴、双语出版物网站与空间导览系统设计。",
  },
  {
    id: "exp-3",
    period: "2019 — 2021",
    role: "视觉与动效设计师",
    organization: "器物志数字部门",
    location: "杭州",
    note: "参与器物专题影像策划、杂志数字版式编排与品牌视觉识别更新。",
  },
];
