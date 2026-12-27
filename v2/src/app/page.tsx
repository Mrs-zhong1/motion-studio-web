"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Cpu,
  Type,
  Hand,
  Terminal,
  SlidersHorizontal,
  FolderKanban,
  Sparkles,
  ShieldCheck,
  X,
  CheckCircle2,
  Box,
  Layers,
  Orbit,
  UserCheck,
} from "lucide-react";
import { CjkSplitText } from "@/lib/motion";
import { AuroraFluidShader } from "@/components/registry";
import { MOTION_COMPONENTS } from "@/data/components-registry";
import { SiteNavbar } from "@/components/studio/SiteNavbar";
import { assetPath, cn } from "@/lib/utils";

const CATEGORY_ICON_MAP = {
  webgl: Cpu,
  typography: Type,
  interaction: Hand,
} as const;

type GalleryCategory =
  | "all"
  | "particles-3d"
  | "persona"
  | "optics-space"
  | "classic";

interface FlagshipCardSpec {
  slug: string;
  code: string;
  title: string;
  subtitle: string;
  category: Exclude<GalleryCategory, "all" | "classic">;
  interactionTag: string;
  secondaryTag: string;
  accent: string;
  accentSoft: string;
  previewType:
    | "particle-morph"
    | "morph-studio-3d"
    | "creator-persona"
    | "prism-optics"
    | "depth-tunnel"
    | "cinema-stage";
  image?: string;
}

const FLAGSHIP_TEMPLATES: FlagshipCardSpec[] = [
  {
    slug: "particle-morph",
    code: "01 · GPU PARTICLES",
    title: "星尘实验室 · AETHER",
    subtitle: "星云、莫比乌斯环与声波矩阵实时 GPU 粒子形变",
    category: "particles-3d",
    interactionTag: "GPU 粒子形变",
    secondaryTag: "磁力漩涡",
    accent: "#38BDF8",
    accentSoft: "rgba(56, 189, 248, 0.22)",
    previewType: "particle-morph",
  },
  {
    slug: "morph-studio-3d",
    code: "02 · 3D MATERIAL STUDIO",
    title: "幻形工坊 · FORMA",
    subtitle: "五套 PBR 材质与几何轮廓一键实时变装工坊",
    category: "particles-3d",
    interactionTag: "3D 实时变装",
    secondaryTag: "PBR 材质切换",
    accent: "#F59E0B",
    accentSoft: "rgba(245, 158, 11, 0.22)",
    previewType: "morph-studio-3d",
  },
  {
    slug: "creator-persona",
    code: "03 · HOLOGRAPHIC PROFILE",
    title: "林序 · 交互设计师",
    subtitle: "3D 倾斜全息名片、作品 Bento 墙与技能图谱",
    category: "persona",
    interactionTag: "3D 全息名片",
    secondaryTag: "个人作品集",
    accent: "#A78BFA",
    accentSoft: "rgba(167, 139, 250, 0.22)",
    previewType: "creator-persona",
  },
  {
    slug: "prism-optics",
    code: "04 · OPTICAL SHADERS",
    title: "棱镜视界 · PRISM",
    subtitle: "长虹玻璃折射、半调点阵与四色流体光学画廊",
    category: "optics-space",
    interactionTag: "长虹玻璃折射",
    secondaryTag: "景深聚焦",
    accent: "#38BDF8",
    accentSoft: "rgba(56, 189, 248, 0.22)",
    previewType: "prism-optics",
    image: "/assets/templates/arch-01.png",
  },
  {
    slug: "depth-tunnel",
    code: "05 · SPATIAL CORRIDOR",
    title: "时空回廊 · VORTEX",
    subtitle: "沿真实建筑透视线穿行三维 Z 轴悬浮展廊",
    category: "optics-space",
    interactionTag: "Z 轴空间隧道",
    secondaryTag: "三维展陈",
    accent: "#E2C7B5",
    accentSoft: "rgba(226, 199, 181, 0.22)",
    previewType: "depth-tunnel",
    image: "/assets/templates/gallery-01.png",
  },
  {
    slug: "cinema-stage",
    code: "06 · CINEMA INTERACTIVE",
    title: "光影剧场 · LUMINA",
    subtitle: "开幕幕布、电影视口扩张与速度倾斜画廊",
    category: "optics-space",
    interactionTag: "电影视口扩张",
    secondaryTag: "液态折射",
    accent: "#C9A86A",
    accentSoft: "rgba(201, 168, 106, 0.22)",
    previewType: "cinema-stage",
    image: "/assets/templates/arch-02.png",
  },
];

interface ImageTemplateCard {
  slug: string;
  title: string;
  category: string;
  image: string;
  objectPosition?: string;
}

const IMAGE_TEMPLATES: ImageTemplateCard[] = [
  {
    slug: "agency",
    title: "光影工坊",
    category: "创意机构",
    image: "/assets/templates/agency-case-01.png",
  },
  {
    slug: "editorial",
    title: "器物志",
    category: "文化杂志",
    image: "/assets/templates/editorial-01.png",
  },
  {
    slug: "architecture",
    title: "筑境空间",
    category: "建筑空间",
    image: "/assets/templates/arch-01.png",
  },
  {
    slug: "cinematic",
    title: "暗房影业",
    category: "电影首映",
    image: "/assets/templates/cinema-01.png",
  },
  {
    slug: "fashion",
    title: "素序高定",
    category: "高定时装",
    image: "/assets/templates/fashion-01.png",
    objectPosition: "object-top",
  },
  {
    slug: "gallery",
    title: "白盒美术馆",
    category: "当代艺术",
    image: "/assets/templates/gallery-01.png",
  },
];

const GALLERY_FILTERS: {
  id: GalleryCategory;
  label: string;
  count: number;
}[] = [
  { id: "all", label: "全部精选", count: 14 },
  { id: "particles-3d", label: "粒子与 3D 变装", count: 2 },
  { id: "persona", label: "个人交互名片", count: 1 },
  { id: "optics-space", label: "光学与空间漫游", count: 3 },
  { id: "classic", label: "经典行业", count: 8 },
];

const COMPLIANCE_ITEMS = [
  {
    title: "净室原创架构（Clean-Room Originality）",
    desc: "全部页面编排、WebGL/GLSL 光学着色器、3D 场景与交互引擎均独立工程编写，无受限第三方模板代码复用。",
  },
  {
    title: "字体商用安全（SIL OFL & 系统字体栈）",
    desc: "默认采用系统原生无衬线 / 衬线字体栈与 SIL OFL 开源字体规范，规避商业字体版权风险。",
  },
  {
    title: "原创视觉与媒体资产",
    desc: "内置程序化几何粒子、实时着色器与原创合成视觉资产，并支持在白板中一键替换为自有品牌图片与视频。",
  },
  {
    title: "开源与动效引擎商用许可",
    desc: "前端依赖遵循 MIT / ISC 协议，动效内核基于 GSAP 3.13+ 免费商用许可与 Motion / Three.js（MIT），导出的独立网页与源码可直接用于商业发布。",
  },
];

function FlagshipPreviewVisual({ card }: { card: FlagshipCardSpec }) {
  if (card.previewType === "particle-morph") {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#060913] flex items-center justify-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500 opacity-85 group-hover:opacity-100"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 50%, rgba(56,189,248,0.28), transparent 60%), radial-gradient(circle at 22% 24%, rgba(167,139,250,0.2), transparent 48%), radial-gradient(rgba(148,163,184,0.22) 1px, transparent 1px)",
            backgroundSize: "100% 100%, 100% 100%, 22px 22px",
          }}
        />
        <div className="relative flex h-36 w-36 items-center justify-center transition-transform duration-700 ease-out group-hover:scale-110 group-hover:rotate-12">
          <div className="absolute inset-0 rounded-full border border-sky-400/35 border-dashed animate-[spin_24s_linear_infinite]" />
          <div className="absolute inset-4 rounded-full border border-indigo-400/45 -rotate-45 transition-transform duration-700 group-hover:scale-95" />
          <div className="absolute inset-8 rounded-full border border-sky-300/60 shadow-[0_0_32px_rgba(56,189,248,0.45)]" />
          <div className="h-3.5 w-3.5 rounded-full bg-sky-300 shadow-[0_0_24px_rgba(56,189,248,0.95)]" />
          <Orbit className="absolute -right-2 -top-1 h-4 w-4 text-sky-300/80" />
        </div>
      </div>
    );
  }

  if (card.previewType === "morph-studio-3d") {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#0B0906] flex items-center justify-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500 opacity-85 group-hover:opacity-100"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 45%, rgba(245,158,11,0.28), transparent 58%), radial-gradient(circle at 80% 80%, rgba(167,139,250,0.18), transparent 48%)",
          }}
        />
        <div className="relative flex flex-col items-center gap-4 transition-transform duration-700 ease-out group-hover:scale-105">
          <div className="relative flex h-28 w-28 items-center justify-center">
            <div className="absolute inset-0 rounded-[28px] rotate-12 border border-amber-400/45 bg-gradient-to-br from-amber-300/25 via-amber-500/10 to-transparent shadow-[0_0_40px_rgba(245,158,11,0.28)] transition-transform duration-700 group-hover:rotate-45" />
            <div className="absolute inset-3 rounded-full border border-white/25 bg-gradient-to-tr from-zinc-900 via-amber-400/20 to-white/20 backdrop-blur-sm" />
            <Box className="relative z-10 h-8 w-8 text-amber-300" />
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-white/12 bg-black/50 px-2.5 py-1 backdrop-blur-md">
            {["#E2E8F0", "#38BDF8", "#18181B", "#A78BFA", "#F59E0B"].map(
              (hex) => (
                <span
                  key={hex}
                  className="h-2.5 w-2.5 rounded-full border border-white/25"
                  style={{ backgroundColor: hex }}
                />
              )
            )}
          </div>
        </div>
      </div>
    );
  }

  if (card.previewType === "creator-persona") {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#0A0812] flex items-center justify-center px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(circle at 25% 25%, rgba(167,139,250,0.28), transparent 55%), radial-gradient(circle at 80% 75%, rgba(56,189,248,0.18), transparent 50%)",
          }}
        />
        <div className="relative z-10 w-full max-w-[260px] rounded-2xl border border-white/15 bg-gradient-to-br from-white/[0.09] via-violet-500/[0.07] to-sky-400/[0.06] p-4 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-transform duration-700 ease-out group-hover:-translate-y-1 group-hover:scale-[1.03]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-300/35 bg-violet-400/20 text-violet-200">
                <UserCheck className="h-4 w-4" />
              </span>
              <div>
                <div className="text-xs font-semibold text-white">林序 · Lin Xu</div>
                <div className="font-mono text-[10px] text-violet-200/80">
                  Interactive Director
                </div>
              </div>
            </div>
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.85)]" />
          </div>
          <div className="mt-3.5 grid grid-cols-3 gap-1.5 text-center">
            {[
              { k: "作品", v: "24+" },
              { k: "动效", v: "WebGL" },
              { k: "状态", v: "可预约" },
            ].map((item) => (
              <div
                key={item.k}
                className="rounded-lg border border-white/10 bg-black/30 py-1.5"
              >
                <div className="text-[9px] text-slate-400">{item.k}</div>
                <div className="mt-0.5 font-mono text-[10px] font-semibold text-white">
                  {item.v}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (card.previewType === "prism-optics") {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#080B12]">
        {card.image && (
          <img
            src={assetPath(card.image)}
            alt={card.title}
            className="h-full w-full object-cover opacity-75 transition-transform duration-700 ease-out group-hover:scale-105"
          />
        )}
        {/* Fluted glass vertical refraction ribs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 backdrop-blur-[2px] transition-opacity duration-500"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, rgba(255,255,255,0.12) 0px, rgba(56,189,248,0.08) 4px, rgba(8,11,18,0.28) 12px, rgba(255,255,255,0.06) 16px)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1017] via-[#0D1017]/25 to-transparent"
        />
      </div>
    );
  }

  if (card.previewType === "depth-tunnel") {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#0A0908]">
        {card.image && (
          <img
            src={assetPath(card.image)}
            alt={card.title}
            className="h-full w-full object-cover opacity-65 transition-transform duration-700 ease-out group-hover:scale-110"
          />
        )}
        {/* Concentric architectural perspective frames */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <div className="h-[82%] w-[82%] border border-[#E2C7B5]/25 transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute h-[56%] w-[56%] border border-[#E2C7B5]/40 transition-transform duration-700 group-hover:scale-110" />
          <div className="absolute h-[32%] w-[32%] border border-[#E2C7B5]/60 shadow-[0_0_24px_rgba(226,199,181,0.25)] transition-transform duration-700 group-hover:scale-115" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1017] via-transparent to-[#0D1017]/30"
        />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#11131A]">
      {card.image && (
        <img
          src={assetPath(card.image)}
          alt={card.title}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1017] via-[#0D1017]/25 to-transparent"
      />
    </div>
  );
}

export default function HomePage() {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>("all");
  const [complianceOpen, setComplianceOpen] = useState(false);

  useEffect(() => {
    if (!complianceOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setComplianceOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [complianceOpen]);

  const visibleFlagships =
    activeCategory === "all"
      ? FLAGSHIP_TEMPLATES
      : activeCategory === "classic"
      ? []
      : FLAGSHIP_TEMPLATES.filter((item) => item.category === activeCategory);

  const showClassicSection =
    activeCategory === "all" || activeCategory === "classic";

  return (
    <div className="min-h-screen bg-[#08090C] text-slate-100 overflow-x-clip">
      <SiteNavbar />

      {/* 1. Ultra-Clean Hero */}
      <section className="relative flex min-h-[72vh] w-full items-center justify-center overflow-hidden pt-24 pb-14">
        <div className="absolute inset-0 z-0 opacity-65">
          <AuroraFluidShader
            colorA="#38BDF8"
            colorB="#818CF8"
            colorC="#F472B6"
            speed={0.75}
            amplitude={1.05}
            mouseReact={true}
            className="h-full w-full"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#08090C]/65 via-[#08090C]/45 to-[#08090C]"
          />
        </div>

        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#0B0D14]/65 px-3.5 py-1 text-xs font-medium tracking-wide text-slate-300 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
            <span>Motion Studio</span>
          </div>

          <CjkSplitText
            as="h1"
            mode="mask-lines"
            text="交互动效网页工坊"
            duration={0.9}
            stagger={0.04}
            className="mx-auto mt-6 text-4xl sm:text-6xl lg:text-[72px] font-semibold tracking-tight text-white leading-[1.12]"
          />

          <p className="mx-auto mt-5 max-w-xl text-sm sm:text-base text-slate-300/90 leading-relaxed">
            实时粒子与 3D 着色器 · 自由白板二创 · 一键导出独立网页
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/templates/particle-morph"
              className="group inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-[#08090C] shadow-[0_14px_36px_rgba(255,255,255,0.16)] transition-all hover:scale-[1.02] hover:bg-slate-100"
            >
              <Sparkles className="h-4 w-4 text-sky-600" />
              <span>体验粒子宇宙</span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>

            <Link
              href="/templates/morph-studio-3d"
              className="group inline-flex items-center gap-2 rounded-2xl border border-white/16 bg-[#0B0D14]/75 px-5 py-3 text-sm font-semibold text-white backdrop-blur-xl transition-all hover:border-amber-400/45 hover:bg-white/[0.08]"
            >
              <Box className="h-4 w-4 text-amber-300" />
              <span>3D 实时变装</span>
            </Link>

            <Link
              href="/projects"
              className="group inline-flex items-center gap-2 rounded-2xl border border-white/12 bg-white/[0.04] px-5 py-3 text-sm font-medium text-slate-200 backdrop-blur-xl transition-all hover:border-white/25 hover:bg-white/[0.09] hover:text-white"
            >
              <FolderKanban className="h-4 w-4 text-sky-300" />
              <span>我的作品</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Interactive Gallery Showcase with Category Filter Bar */}
      <section
        id="templates"
        className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-10 pb-16 border-t border-white/[0.06]"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-sky-400">
              Interactive Gallery
            </span>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              精选交互模板
            </h2>
          </div>

          {/* Interactive Category Filter Bar */}
          <div
            role="tablist"
            aria-label="模板分类筛选"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
          >
            {GALLERY_FILTERS.map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(tab.id)}
                  className={cn(
                    "relative inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors",
                    active
                      ? "text-white"
                      : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="gallery-category-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-xl border border-white/15 bg-white/[0.1]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                  <span
                    className={cn(
                      "relative z-10 rounded-md px-1.5 py-0.5 font-mono text-[10px]",
                      active
                        ? "bg-white/15 text-white"
                        : "bg-white/[0.05] text-slate-500"
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 6 High-Interaction Flagships Bento Grid */}
        {visibleFlagships.length > 0 && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visibleFlagships.map((card) => (
              <div
                key={card.slug}
                className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0D1017] shadow-[0_20px_60px_rgba(0,0,0,0.4)] transition-all duration-300 hover:-translate-y-1 hover:border-white/25"
              >
                {/* Ambient Hover Glow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-px rounded-3xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                  style={{
                    background: `radial-gradient(420px circle at 50% 0%, ${card.accentSoft}, transparent 70%)`,
                  }}
                />

                {/* Live Interactive Visual Stage */}
                <Link
                  href={`/templates/${card.slug}`}
                  className="relative h-56 w-full overflow-hidden border-b border-white/[0.06]"
                >
                  <FlagshipPreviewVisual card={card} />

                  {/* Animated Shimmer Interaction Tag */}
                  <div className="absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#08090C]/75 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                    <span
                      className="h-1.5 w-1.5 rounded-full animate-pulse"
                      style={{ backgroundColor: card.accent }}
                    />
                    <span>{card.interactionTag}</span>
                  </div>

                  <div className="absolute right-4 top-4 z-10 rounded-full border border-white/10 bg-[#08090C]/70 px-2.5 py-1 font-mono text-[10px] text-slate-300 backdrop-blur-md">
                    {card.secondaryTag}
                  </div>
                </Link>

                {/* Card Body & Dual Actions */}
                <div className="relative z-10 flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
                      {card.code}
                    </div>
                    <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-white">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {card.subtitle}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center gap-2.5">
                    <Link
                      href={`/templates/${card.slug}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-xs font-semibold text-[#08090C] transition-all hover:bg-slate-100"
                    >
                      <span>实时体验</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/templates/${card.slug}?edit=1`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-all hover:border-white/30 hover:bg-white/[0.1] hover:text-white"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5 opacity-80" />
                      <span>白板二创</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 8 Classic Industry Templates */}
        {showClassicSection && (
          <div className={cn(visibleFlagships.length > 0 ? "mt-16" : "mt-2")}>
            <div className="flex items-end justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                  经典行业模板
                </h3>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-slate-400">
                  8 套
                </span>
              </div>
              <Link
                href="/components"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white transition-colors"
              >
                <span>动效组件库</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {/* 1. Modern SaaS */}
              <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1017] transition-all duration-300 hover:border-white/25 hover:-translate-y-0.5">
                <Link
                  href="/templates/saas"
                  className="relative h-44 w-full overflow-hidden bg-[#090A0F] p-5 flex items-center justify-center"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-60"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle at 75% 15%, rgba(56,189,248,0.2), transparent 55%), linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
                      backgroundSize: "100% 100%, 28px 28px, 28px 28px",
                    }}
                  />
                  <div className="relative z-10 w-full max-w-[230px] rounded-xl border border-white/10 bg-[#0D1018]/92 p-3 shadow-xl transition-transform duration-500 group-hover:scale-[1.03]">
                    <div className="flex items-center justify-between border-b border-white/[0.07] pb-2 text-[10px]">
                      <div className="flex items-center gap-1.5 font-mono text-slate-300 truncate">
                        <Terminal className="h-3 w-3 text-sky-400 shrink-0" />
                        <span>NEXUS-OS</span>
                      </div>
                      <span className="font-mono text-[9px] text-emerald-300">
                        12.4ms
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                      <div className="rounded-lg border border-sky-400/20 bg-sky-400/[0.07] p-1.5">
                        <div className="text-[9px] text-slate-400">采集</div>
                        <div className="mt-0.5 font-mono text-[11px] font-semibold text-white">
                          1.4k/s
                        </div>
                      </div>
                      <div className="rounded-lg border border-white/[0.07] bg-white/[0.025] p-1.5">
                        <div className="text-[9px] text-slate-400">编排</div>
                        <div className="mt-0.5 font-mono text-[11px] font-semibold text-sky-300">
                          99.9%
                        </div>
                      </div>
                      <div className="rounded-lg border border-white/[0.07] bg-white/[0.025] p-1.5">
                        <div className="text-[9px] text-slate-400">节点</div>
                        <div className="mt-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                          34
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <Link
                    href="/templates/saas"
                    className="flex items-center gap-2 min-w-0"
                  >
                    <h4 className="text-sm font-semibold text-white truncate">
                      星枢 OS
                    </h4>
                    <span className="shrink-0 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400">
                      现代 SaaS
                    </span>
                  </Link>
                  <Link
                    href="/templates/saas?edit=1"
                    title="白板二创"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-400 transition-colors hover:border-white/25 hover:text-white"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* 2. 3D Hardware */}
              <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1017] transition-all duration-300 hover:border-white/25 hover:-translate-y-0.5">
                <Link
                  href="/templates/product-3d"
                  className="relative h-44 w-full overflow-hidden bg-[#070709] flex items-center justify-center"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle at 50% 48%, rgba(249,115,22,0.22), transparent 58%), radial-gradient(circle at 80% 20%, rgba(229,231,235,0.1), transparent 45%)",
                    }}
                  />
                  <div className="relative flex h-24 w-24 items-center justify-center transition-transform duration-500 group-hover:scale-105 group-hover:rotate-6">
                    <div className="absolute inset-0 rounded-full border border-white/10 bg-gradient-to-br from-zinc-700/35 via-zinc-900/80 to-black shadow-2xl" />
                    <div className="absolute inset-2.5 rounded-full border border-zinc-400/30 bg-gradient-to-tr from-zinc-900 via-zinc-700/40 to-zinc-300/20" />
                    <div className="absolute inset-5 rounded-full border-2 border-orange-500/80 shadow-[0_0_20px_rgba(249,115,22,0.4)]" />
                    <div className="absolute inset-7 rounded-full border border-white/20 bg-[#0A0A0D]" />
                    <div className="h-2.5 w-2.5 rounded-full bg-orange-400" />
                  </div>
                </Link>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <Link
                    href="/templates/product-3d"
                    className="flex items-center gap-2 min-w-0"
                  >
                    <h4 className="text-sm font-semibold text-white truncate">
                      声律实验室
                    </h4>
                    <span className="shrink-0 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400">
                      3D 硬件
                    </span>
                  </Link>
                  <Link
                    href="/templates/product-3d?edit=1"
                    title="白板二创"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-400 transition-colors hover:border-white/25 hover:text-white"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* 3-8. Image-backed Classic Templates */}
              {IMAGE_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.slug}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1017] transition-all duration-300 hover:border-white/25 hover:-translate-y-0.5"
                >
                  <Link
                    href={`/templates/${tpl.slug}`}
                    className="relative h-44 w-full overflow-hidden bg-[#11131A]"
                  >
                    <img
                      src={assetPath(tpl.image)}
                      alt={`${tpl.title} · ${tpl.category}`}
                      className={`h-full w-full object-cover ${tpl.objectPosition ?? ""} transition-transform duration-700 ease-out group-hover:scale-105`}
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1017]/55 via-transparent to-transparent" />
                  </Link>
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <Link
                      href={`/templates/${tpl.slug}`}
                      className="flex items-center gap-2 min-w-0"
                    >
                      <h4 className="text-sm font-semibold text-white truncate">
                        {tpl.title}
                      </h4>
                      <span className="shrink-0 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400">
                        {tpl.category}
                      </span>
                    </Link>
                    <Link
                      href={`/templates/${tpl.slug}?edit=1`}
                      title="白板二创"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-400 transition-colors hover:border-white/25 hover:text-white"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. Motion Component Library Grid */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/[0.06]">
        <div className="flex items-end justify-between mb-8">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            动效组件库
          </h2>
          <Link
            href="/components"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            <span>全部 {MOTION_COMPONENTS.length} 项</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {MOTION_COMPONENTS.map((comp) => {
            const CatIcon = CATEGORY_ICON_MAP[comp.category];
            return (
              <Link
                key={comp.id}
                href={`/components?id=${encodeURIComponent(comp.id)}`}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#0D1017]/90 p-4 transition-all duration-300 hover:border-white/25 hover:bg-[#111521]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                    <CatIcon className="h-3.5 w-3.5 text-sky-400/90" />
                    <span>{comp.categoryLabel}</span>
                  </span>
                  {comp.usesWebGL && (
                    <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                      WebGL
                    </span>
                  )}
                </div>

                <div className="mt-3.5 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-white truncate group-hover:text-sky-200 transition-colors">
                      {comp.nameZh}
                    </h3>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500 truncate">
                      {comp.name}
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-600 transition-all group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Minimalist Footer with Commercial & Open-Source Compliance Modal Trigger */}
      <footer className="border-t border-white/[0.06] bg-[#06070A]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 sm:flex-row sm:px-6 lg:px-8 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-sky-400/80" />
            <span>Motion Studio · 交互动效网页工坊</span>
          </div>

          <button
            type="button"
            data-testid="compliance-modal-btn"
            onClick={() => setComplianceOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-white"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>商用与开源合规说明</span>
          </button>
        </div>
      </footer>

      {/* Commercial & Open-Source Compliance Modal */}
      <AnimatePresence>
        {complianceOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setComplianceOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="商用与开源合规说明"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-white/14 bg-[#0D1018]/96 p-6 text-slate-100 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-400/12 text-emerald-300">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      商用与开源合规说明
                    </h3>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Motion Studio Clean-Room Commercial Readiness
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setComplianceOpen(false)}
                  aria-label="关闭合规说明"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-3.5">
                {COMPLIANCE_ITEMS.map((item) => (
                  <div
                    key={item.title}
                    className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <div>
                      <div className="text-xs font-semibold text-white">
                        {item.title}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4 text-[11px] text-slate-400">
                <span>MIT / ISC · GSAP 3.13+ · SIL OFL</span>
                <button
                  type="button"
                  onClick={() => setComplianceOpen(false)}
                  className="rounded-xl bg-white px-4 py-1.5 text-xs font-semibold text-[#08090C] transition-colors hover:bg-slate-200"
                >
                  我知道了
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
