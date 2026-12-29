import type { TemplateSectionSpec } from "@/lib/motion";
import type { TemplateCustomConfig } from "@/lib/whiteboard";

export const BLANK_CANVAS_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "stage",
    label: "自由画布舞台",
    description: "全屏自由搭建画布与实时背景特效层，支持深色/浅色画布底色切换",
    defaultEnabled: true,
  },
  {
    id: "starter",
    label: "起始引导卡片",
    description: "居中起始排版块与主行动按钮，支持一键编辑文字或直接删除从零构图",
    defaultEnabled: true,
  },
];

export const DEFAULT_BLANK_CANVAS_CONFIG: TemplateCustomConfig = {
  brandName: "空白画布 · STUDIO",
  heroTitle: "从一张空白画布开始创作",
  heroSubtitle:
    "点击左侧「+ 文字 / + 图片 / + 按钮 / + 特效层」自由搭建，或切换画布明暗底色",
  accentColor: "#38BDF8",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    stage: true,
    starter: true,
  },
  ctaText: "开始自由搭建",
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
