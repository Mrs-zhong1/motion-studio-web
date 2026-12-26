import { assetPath } from "@/lib/utils";
import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export interface SpatialWorkItem {
  id: string;
  index: string;
  category: string;
  title: string;
  subtitle: string;
  location: string;
  year: string;
  description: string;
  image: string;
}

export interface SpatialPhilosophyPillar {
  index: string;
  title: string;
  description: string;
}

export const SPATIAL3D_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "序幕 · 空间入口",
    description: "建筑级电影景深舞台与克制的瑞士发丝线排版入口",
    defaultEnabled: true,
  },
  {
    id: "philosophy",
    label: "理念 · 光影叙事",
    description: "随滚动逐字点亮的中文空间哲学与三项极简原则",
    defaultEnabled: true,
  },
  {
    id: "works",
    label: "作品 · 建筑与数字案例",
    description: "三幅博物馆级静谧作品画框，支持热插拔画廊动效插件",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "邀约 · 品牌合作",
    description: "安静克制的高对比度合作邀约与极简页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_SPATIAL3D_CONFIG: TemplateConfig = {
  brandName: "境域空间",
  heroTitle: "光影之间，重塑空间秩序",
  heroSubtitle:
    "以克制的建筑语言与电影级景深动态，为先锋品牌打造安静而有张力的数字旗舰。",
  accentColor: "#C9A86A",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    hero: true,
    philosophy: true,
    works: true,
    cta: true,
  },
  ctaText: "预约品牌合作",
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

export const SPATIAL_DEFAULT_STAGE_IMAGE = assetPath(
  "/assets/templates/arch-02.png"
);

export const SPATIAL_PHILOSOPHY = {
  eyebrow: "02 · PHILOSOPHY",
  statement:
    "真正的奢华并非堆砌喧嚣，而是在恰当的留白与呼吸之间，让光线、比例与情绪自然浮现。",
  pillars: [
    {
      index: "01",
      title: "克制的建筑比例",
      description:
        "摒弃多余装饰与视觉噪音，以发丝线与大片负空间建立沉静的阅读节奏。",
    },
    {
      index: "02",
      title: "电影级景深动态",
      description:
        "随滚轮与视角轻柔推进画面层次，让数字界面拥有美术馆展陈般的物理纵深。",
    },
    {
      index: "03",
      title: "温润的材质肌理",
      description:
        "以暮色光影、微弱胶片颗粒与暖金色点缀，赋予品牌从容且耐久的视觉质感。",
    },
  ] as SpatialPhilosophyPillar[],
};

export const SPATIAL_WORKS: SpatialWorkItem[] = [
  {
    id: "work-01",
    index: "01",
    category: "数字旗舰",
    title: "静谧之境 · 建筑事务所线上展厅",
    subtitle: "DIGITAL FLAGSHIP & EDITORIAL SYSTEM",
    location: "上海",
    year: "2026",
    description:
      "为当代建筑研究机构重构线上作品档案，以单一沉浸景深舞台串联空间摄影与策展文字。",
    image: assetPath("/assets/templates/agency-case-01.png"),
  },
  {
    id: "work-02",
    index: "02",
    category: "空间策展",
    title: "暮色回廊 · 清水混凝土光影馆",
    subtitle: "ARCHITECTURAL PAVILION ARCHIVE",
    location: "苏黎世",
    year: "2026",
    description:
      "捕捉黄昏低角度日光在建筑体量内的缓缓迁移，将实体展馆的静谧氛围延伸至屏幕之中。",
    image: assetPath("/assets/templates/arch-01.png"),
  },
  {
    id: "work-03",
    index: "03",
    category: "品牌影像",
    title: "留白秩序 · 东方器物与空间年鉴",
    subtitle: "MONOGRAPH & VISUAL DIRECTION",
    location: "京都",
    year: "2026",
    description:
      "围绕手工器物、石材与微光打造的年度数字画册，以极简排版呈现克制而深远的东方美学。",
    image: assetPath("/assets/templates/editorial-02.png"),
  },
];
