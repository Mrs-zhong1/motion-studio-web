import { assetPath } from "@/lib/utils";
import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export interface CinemaGalleryWork {
  id: string;
  index: string;
  title: string;
  enTitle: string;
  category: string;
  year: string;
  location: string;
  aspect: "wide" | "tall" | "cinema";
  image: string;
  caption: string;
}

export const CINEMA_STAGE_HERO_IMAGE = assetPath("/assets/templates/arch-02.png");

export const CINEMA_STAGE_MANIFESTO_LINES =
  "光线并非空间的装饰，\n而是时间在器物与银幕间留下的呼吸。\n我们以克制的秩序，雕刻可被凝视的数字境域。";

export const CINEMA_STAGE_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "电影视口序幕",
    description: "温润雪花石画框、鼠标速度液态折射着色器与滚动全屏展开视口",
    defaultEnabled: true,
  },
  {
    id: "manifesto",
    label: "暗室宣言诗篇",
    description: "曜石黑无界过渡与随滚动逐词点亮的品牌宣言",
    defaultEnabled: true,
  },
  {
    id: "gallery",
    label: "惯性倾斜画廊",
    description: "随滚动速度柔和倾斜的四幅典藏影像与全屏静谧灯箱",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "专属共创落款",
    description: "极简高对比度品牌落款、共创预约与页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_CINEMA_STAGE_CONFIG: TemplateConfig = {
  brandName: "光影剧场 · LUMINA",
  heroTitle: "光线所至，万物生境",
  heroSubtitle:
    "以电影视口展开、鼠标速度液态折射与惯性倾斜画廊，重新定义数字品牌体验。",
  accentColor: "#C9A86A",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    hero: true,
    manifesto: true,
    gallery: true,
    cta: true,
  },
  ctaText: "预约专属共创",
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

export const CINEMA_STAGE_WORKS: CinemaGalleryWork[] = [
  {
    id: "lumina-work-01",
    index: "01",
    title: "静谧回廊 · 器物光场",
    enTitle: "SILENT COLONNADE",
    category: "数字旗舰体验",
    year: "2026",
    location: "上海",
    aspect: "wide",
    image: assetPath("/assets/templates/agency-case-01.png"),
    caption:
      "在克制的明暗过渡中重组品牌叙事，让每一次停顿与滑动都拥有银幕般的纵深与呼吸感。",
  },
  {
    id: "lumina-work-02",
    index: "02",
    title: "纸上微光 · 出版物志",
    enTitle: "PAPER & LUMINANCE",
    category: "艺术指导与排版",
    year: "2026",
    location: "杭州",
    aspect: "tall",
    image: assetPath("/assets/templates/editorial-01.png"),
    caption:
      "以印刷级的留白秩序与柔和自然光影，为独立文化机构构建耐久、安静的数字阅读场域。",
  },
  {
    id: "lumina-work-03",
    index: "03",
    title: "清水廊柱 · 空间漫游",
    enTitle: "MONOLITH LIGHT",
    category: "建筑空间展陈",
    year: "2025",
    location: "北京",
    aspect: "tall",
    image: assetPath("/assets/templates/arch-01.png"),
    caption:
      "借由侧光在混凝土立面上缓慢推移的几何阴影，在线上空间还原美术馆般的静默尺度。",
  },
  {
    id: "lumina-work-04",
    index: "04",
    title: "黑砂黎明 · 宽银幕诗",
    enTitle: "DAWN IN SCOPE",
    category: "动态影像剧场",
    year: "2025",
    location: "京都",
    aspect: "cinema",
    image: assetPath("/assets/templates/cinema-01.png"),
    caption:
      "提取极地晨昏线的灰蓝与琥珀余温，将宽银幕镜头语言转译为可触摸的交互视口。",
  },
];
