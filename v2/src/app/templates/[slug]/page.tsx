import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { TemplateId } from "@/lib/motion";
import { TemplatePreviewClient } from "@/components/studio/TemplatePreviewClient";

const VALID_SLUGS: TemplateId[] = [
  "blank-canvas",
  "liquid-ink-reveal",
  "scrollytelling-reel",
  "globe-storyteller",
  "gravity-playground",
  "web-os-studio",
  "scroll-explode",
  "particle-morph",
  "morph-studio-3d",
  "creator-persona",
  "prism-optics",
  "depth-tunnel",
  "cinema-stage",
  "spatial-3d",
  "infinite-portfolio",
  "interactive-pitch",
  "agency",
  "saas",
  "product-3d",
  "editorial",
  "architecture",
  "cinematic",
  "fashion",
  "gallery",
];

const TEMPLATE_METADATA: Record<TemplateId, Metadata> = {
  "blank-canvas": {
    title: "空白自由画布 — Motion Studio",
    description: "从零自由编排文字、图片、按钮与 WebGL 动效层。",
  },
  "liquid-ink-reveal": {
    title: "墨境香氛 · MÒ JÌNG — Motion Studio",
    description:
      "实时 WebGL 流体水墨与液态水银幕帘交互旗舰模板，支持指针划过流体掀开、三境感官谱系展示与自由白板编辑。",
  },
  "scrollytelling-reel": {
    title: "纪年影册 · CHRONICLE — Motion Studio",
    description:
      "电影剪辑时间轴四幕卷轴叙事旗舰模板，支持滚轮驱动时间码推进、SVG 增长曲线与光影拉帘对比，兼容白板二创与独立导出。",
  },
  "globe-storyteller": {
    title: "星球坐标 · ATLAS — Motion Studio",
    description:
      "实时 Three.js 3D 发光行星地球与全球五城枢纽飞跃聚焦模板，内置脉冲航线光弧、浮动城市展卡与自由白板编辑。",
  },
  "gravity-playground": {
    title: "重力实验室 · GRAVITY LAB — Motion Studio",
    description:
      "2D 物理重力碰撞创意沙盒模板，支持实体积木抛掷、碰撞弹跳、反重力失重切换与自由白板编辑。",
  },
  "web-os-studio": {
    title: "云端桌面 · AETHER OS — Motion Studio",
    description:
      "交互式多窗口 Web OS 创意工作室模板，内置可拖拽视窗、磁吸 Dock、桌面壁纸切换与自由白板编辑。",
  },
  "scroll-explode": {
    title: "精密解构 · AURA PRO — Motion Studio",
    description:
      "工业级 5 层 3D 滚动分层拆解旗舰模板，支持微米级透视爆炸视图、结构标注联动与自由白板编辑。",
  },
  "particle-morph": {
    title: "星尘实验室 · AETHER — Motion Studio",
    description:
      "GPU 粒子宇宙形变旗舰模板，支持星云、莫比乌斯环、量子球体与声波矩阵实时形变、指针磁力漩涡与自由白板编辑。",
  },
  "morph-studio-3d": {
    title: "幻形工坊 · FORMA — Motion Studio",
    description:
      "3D 实时变装与材质工坊模板，支持液态镀铬、虹彩薄膜、黑曜石、全息线框与天鹅绒金实时材质形态切换与白板编辑。",
  },
  "creator-persona": {
    title: "林序 · 交互设计师 — Motion Studio",
    description:
      "个人交互名片与作品集模板，内置 3D 全息名片、交互作品 Bento 墙、技能图谱与时间轴，支持可视化白板二创。",
  },
  "prism-optics": {
    title: "棱镜视界 · PRISM — Motion Studio",
    description:
      "实时光学交互画廊模板，融合长虹玻璃折射、半调点阵与四色流体网格着色器，支持景深聚焦与自由白板编辑。",
  },
  "depth-tunnel": {
    title: "时空回廊 · VORTEX — Motion Studio",
    description:
      "Z 轴三维纵深空间隧道模板，沿真实建筑透视线穿行六幅悬浮展陈画框，支持全屏策展审阅与白板二创。",
  },
  "cinema-stage": {
    title: "光影剧场 · LUMINA — Motion Studio",
    description:
      "电影级全屏交互标杆模板，融合开幕幕布、视口扩张、液态折射着色器与速度倾斜画廊，支持可视化白板编辑与一键导出独立网页。",
  },
  "spatial-3d": {
    title: "境域空间 — Motion Studio",
    description:
      "电影级景深动态空间模板，支持自由白板编辑、自定义背景动效与一键导出独立网页。",
  },
  "infinite-portfolio": {
    title: "无限拖拽作品集 — Motion Studio",
    description:
      "2.5D 无限惯性拖拽与缩放画布作品集，支持自由白板编辑与一键导出独立网页。",
  },
  "interactive-pitch": {
    title: "互动商业企划 — Motion Studio",
    description:
      "交互式数据叙事与实时测算企划模板，支持自由白板编辑与一键导出独立网页。",
  },
  agency: {
    title: "光影工坊 · 创意机构 — Motion Studio",
    description:
      "现代编排美学创意机构整站模板，支持可视化白板编辑、自由开关区块与一键导出独立网页。",
  },
  saas: {
    title: "星枢 OS · 现代 SaaS — Motion Studio",
    description:
      "暗曜现代 SaaS 整站模板，内置实时交互工作台、微光 Bento 矩阵与可视化白板编辑。",
  },
  "product-3d": {
    title: "声律实验室 · 3D 硬件 — Motion Studio",
    description:
      "工业设计级 3D 交互硬件发布模板，内置实时 Three.js 声学模型、材质切换与工艺拆解。",
  },
  editorial: {
    title: "器物志 · 文化杂志 — Motion Studio",
    description:
      "东方器物与文化特辑编辑模板，采用纸本暖白与松烟墨韵排版，内置滚读随笔与画报赏析。",
  },
  architecture: {
    title: "筑境空间 · 建筑空间 — Motion Studio",
    description:
      "瑞士空间网格与极简建筑事务所模板，内置三层建筑平面图切换、材质体系与结构明细。",
  },
  cinematic: {
    title: "暗房影业 · 电影首映 — Motion Studio",
    description:
      "2.39:1 宽银幕电影首映与品牌影像模板，内置 35mm 胶片颗粒着色器与三幕分镜放映机。",
  },
  fashion: {
    title: "素序高定 · 高定时装 — Motion Studio",
    description:
      "极简纯白画廊式高定时装屋整站模板，内置三季画册动态切换、单品面料档案与沙龙预约。",
  },
  gallery: {
    title: "白盒美术馆 · 当代艺术 — Motion Studio",
    description:
      "瑞士策展网格白盒美术馆整站模板，内置实体白边装裱展品、三厅切换与分时预约系统。",
  },
};

function isValidSlug(value: string): value is TemplateId {
  return VALID_SLUGS.includes(value as TemplateId);
}

export function generateStaticParams() {
  return VALID_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (isValidSlug(slug)) {
    return TEMPLATE_METADATA[slug];
  }
  return {
    title: "模板未找到 — Motion Studio 动效工坊",
  };
}

export default async function TemplateDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isValidSlug(slug)) {
    notFound();
  }

  return <TemplatePreviewClient slug={slug} />;
}
