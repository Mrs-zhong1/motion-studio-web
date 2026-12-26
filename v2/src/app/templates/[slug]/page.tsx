import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { TemplateId } from "@/lib/motion";
import { TemplatePreviewClient } from "@/components/studio/TemplatePreviewClient";

const VALID_SLUGS: TemplateId[] = [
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
  "spatial-3d": {
    title: "V3 沉浸新标杆 · 境域 3D 摄影机空间 — Motion Studio V3",
    description:
      "非 PPT 沉浸式 3D 摄影机漫游空间模板（AETHERIA），单一常驻 3D 雕塑舞台随滚动平滑运镜，支持零遮罩活体白板热插拔 22 大插件与零构建导出。",
  },
  "infinite-portfolio": {
    title: "V3 沉浸新标杆 · 2.5D 无限拖拽作品集 — Motion Studio V3",
    description:
      "2.5D 无限惯性拖拽与缩放画布作品集（STUDIO DRIFT），内置学科筛选、工作室控制台与滑动履历档案抽屉，支持活体白板实时编辑与一键导出。",
  },
  "interactive-pitch": {
    title: "V3 沉浸新标杆 · 3D 地球互动融资 BP — Motion Studio V3",
    description:
      "3D 飞线地球数据叙事与互动融资 BP 模板（ORBITA DECK），内置实时 ARR/ROI 财务模拟器、三情景切换与融资路演数据室，支持活体白板编辑与导出。",
  },
  agency: {
    title: "创意机构旗舰 · 光影工坊 — Motion Studio V3",
    description:
      "Awwwards 级编排美学创意机构整站模板，支持零遮罩活体白板编辑、自由开关区块、下载独立 HTML 与一键复制豆包 / WorkBuddy 直出 Prompt。",
  },
  saas: {
    title: "现代 SaaS 旗舰 · 星枢 OS — Motion Studio V3",
    description:
      "Linear / Vercel 级暗曜现代 SaaS 整站模板，内置实时交互工作台、微光 Bento 矩阵、活体白板与零构建导出引擎。",
  },
  "product-3d": {
    title: "3D 硬件旗舰 · 声律实验室 — Motion Studio V3",
    description:
      "工业设计级 3D 交互硬件发布模板，内置实时 Three.js CNC 钛金属声学圆柱、材质实时切换、三层工艺拆解与精密工程仪表。",
  },
  editorial: {
    title: "文化杂志旗舰 · 器物志 — Motion Studio V3",
    description:
      "Kinfolk 级东方器物与文化特辑编辑模板，采用纸本暖白与松烟墨韵排版，内置滚读逐词点亮随笔、双栏画报赏析与典藏目录。",
  },
  architecture: {
    title: "建筑空间旗舰 · 筑境空间 — Motion Studio V3",
    description:
      "瑞士空间网格与极简建筑事务所模板，内置三层建筑平面图与立面交互切换、清水混凝土材质体系与结构明细表。",
  },
  cinematic: {
    title: "电影首映旗舰 · 暗房影业 — Motion Studio V3",
    description:
      "2.39:1 宽银幕电影首映与品牌影像模板，内置 24fps 35mm 胶片颗粒 WebGL 着色器、三幕分镜放映机与影展桂冠演职员表。",
  },
  fashion: {
    title: "高定时装旗舰 · 素序高定 — Motion Studio V3",
    description:
      "极简纯白画廊式高定时装屋整站模板，内置 SS26 / AW26 / RESORT 三季画册动态切换、单品面料档案抽屉、工坊织物视差与私人沙龙试装预约。",
  },
  gallery: {
    title: "当代艺术展旗舰 · 白盒美术馆 — Motion Studio V3",
    description:
      "瑞士策展网格白盒美术馆整站模板，内置实体白边装裱展品、三厅交互切换、语音导览波形灯箱、策展前言动线及分时预约系统。",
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
