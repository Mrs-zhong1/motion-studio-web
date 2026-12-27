import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { TemplateId } from "@/lib/motion";
import { TemplatePreviewClient } from "@/components/studio/TemplatePreviewClient";

const VALID_SLUGS: TemplateId[] = [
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
