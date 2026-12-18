import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { TemplateId } from "@/lib/motion";
import { TemplatePreviewClient } from "@/components/studio/TemplatePreviewClient";

const VALID_SLUGS: TemplateId[] = ["agency", "saas"];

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
  if (slug === "agency") {
    return {
      title: "创意机构旗舰 · 光影工坊 — Motion Studio 动效工坊",
      description:
        "Awwwards 级编排美学创意机构整站模板，支持站内实时轻编辑、自由开关区块、下载独立 HTML 与一键复制豆包 / WorkBuddy 直出 Prompt。",
    };
  }
  if (slug === "saas") {
    return {
      title: "现代 SaaS 旗舰 · 星枢 OS — Motion Studio 动效工坊",
      description:
        "Linear / Vercel 级暗曜现代 SaaS 整站模板，内置实时交互工作台、微光 Bento 矩阵、轻编辑与零构建导出引擎。",
    };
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
