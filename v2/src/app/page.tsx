"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  ArrowRight,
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
  Layers,
  Monitor,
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
  | "physics-3d"
  | "os-persona"
  | "optics-space"
  | "classic";

type EffectsFilter = "featured" | "webgl" | "interaction" | "typography";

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
  image: string;
  objectPosition?: string;
  visualTreatment?: "fluted" | "depth" | "editorial";
}

const FLAGSHIP_TEMPLATES: FlagshipCardSpec[] = [
  {
    slug: "liquid-ink-reveal",
    code: "01 · FLUID INK SHADER",
    title: "墨境香氛 · MÒ JÌNG",
    subtitle: "实时 WebGL 流体水墨与液态水银幕帘，随指针划过掀开光影真容",
    category: "optics-space",
    interactionTag: "流体掀开",
    secondaryTag: "水墨着色器",
    accent: "#D4AF37",
    accentSoft: "rgba(212, 175, 55, 0.24)",
    image: "/assets/covers/liquid-ink-reveal.jpg",
    visualTreatment: "editorial",
  },
  {
    slug: "scrollytelling-reel",
    code: "02 · CINEMA NLE TIMELINE",
    title: "纪年影册 · CHRONICLE",
    subtitle: "滚轮驱动电影剪辑时间轴四幕分镜、增长曲线与光影拉帘对比",
    category: "optics-space",
    interactionTag: "剪辑时间轴",
    secondaryTag: "四幕分镜",
    accent: "#E11D48",
    accentSoft: "rgba(225, 29, 72, 0.24)",
    image: "/assets/covers/scrollytelling-reel.jpg",
    visualTreatment: "editorial",
  },
  {
    slug: "globe-storyteller",
    code: "03 · 3D PLANET FOCUS",
    title: "星球坐标 · ATLAS",
    subtitle: "实时 Three.js 发光行星地球、脉冲航线光弧与五城枢纽飞跃聚焦",
    category: "physics-3d",
    interactionTag: "3D 星球聚焦",
    secondaryTag: "全球航线",
    accent: "#38BDF8",
    accentSoft: "rgba(56, 189, 248, 0.24)",
    image: "/assets/covers/globe-storyteller.jpg",
    visualTreatment: "editorial",
  },
  {
    slug: "gravity-playground",
    code: "04 · 2D PHYSICS SANDBOX",
    title: "重力实验室 · GRAVITY LAB",
    subtitle: "真实 2D 物理碰撞、积木抛掷与反重力失重交互沙盒",
    category: "physics-3d",
    interactionTag: "2D 重力物理",
    secondaryTag: "碰撞抛掷",
    accent: "#FF5E3A",
    accentSoft: "rgba(255, 94, 58, 0.24)",
    image: "/assets/covers/gravity-playground.jpg",
    visualTreatment: "editorial",
  },
  {
    slug: "web-os-studio",
    code: "05 · INTERACTIVE WEB OS",
    title: "云端桌面 · AETHER OS",
    subtitle: "可拖拽多窗口视窗、磁吸 Dock 与实时壁纸切换工作室",
    category: "os-persona",
    interactionTag: "Web OS 桌面",
    secondaryTag: "多窗口拖拽",
    accent: "#38BDF8",
    accentSoft: "rgba(56, 189, 248, 0.24)",
    image: "/assets/covers/web-os-studio.jpg",
    visualTreatment: "editorial",
  },
  {
    slug: "scroll-explode",
    code: "06 · 3D LAYER DISASSEMBLY",
    title: "精密解构 · AURA PRO",
    subtitle: "随滚动驱动的 5 层硬件 3D 透视爆炸拆解与结构标注",
    category: "physics-3d",
    interactionTag: "5 层 3D 拆解",
    secondaryTag: "滚动视差",
    accent: "#F97316",
    accentSoft: "rgba(249, 115, 22, 0.24)",
    image: "/assets/covers/scroll-explode.jpg",
    visualTreatment: "editorial",
  },
  {
    slug: "particle-morph",
    code: "07 · GPU PARTICLES",
    title: "星尘实验室 · AETHER",
    subtitle: "星云、莫比乌斯环与声波矩阵实时 GPU 粒子形变",
    category: "physics-3d",
    interactionTag: "GPU 粒子形变",
    secondaryTag: "磁力漩涡",
    accent: "#38BDF8",
    accentSoft: "rgba(56, 189, 248, 0.22)",
    image: "/assets/covers/particle-morph.jpg",
    visualTreatment: "editorial",
  },
  {
    slug: "morph-studio-3d",
    code: "08 · 3D MATERIAL STUDIO",
    title: "幻形工坊 · FORMA",
    subtitle: "五套 PBR 材质与几何轮廓一键实时变装工坊",
    category: "physics-3d",
    interactionTag: "3D 实时变装",
    secondaryTag: "PBR 材质切换",
    accent: "#F59E0B",
    accentSoft: "rgba(245, 158, 11, 0.22)",
    image: "/assets/covers/morph-studio-3d.jpg",
    visualTreatment: "editorial",
  },
  {
    slug: "creator-persona",
    code: "09 · HOLOGRAPHIC PROFILE",
    title: "林序 · 交互设计师",
    subtitle: "3D 倾斜全息名片、作品 Bento 墙与技能图谱",
    category: "os-persona",
    interactionTag: "3D 全息名片",
    secondaryTag: "个人作品集",
    accent: "#A78BFA",
    accentSoft: "rgba(167, 139, 250, 0.22)",
    image: "/assets/covers/creator-persona.jpg",
    objectPosition: "object-top",
    visualTreatment: "editorial",
  },
  {
    slug: "prism-optics",
    code: "10 · OPTICAL SHADERS",
    title: "棱镜视界 · PRISM",
    subtitle: "长虹玻璃折射、半调点阵与四色流体光学画廊",
    category: "optics-space",
    interactionTag: "长虹玻璃折射",
    secondaryTag: "景深聚焦",
    accent: "#38BDF8",
    accentSoft: "rgba(56, 189, 248, 0.22)",
    image: "/assets/covers/prism-optics.jpg",
    visualTreatment: "editorial",
  },
  {
    slug: "depth-tunnel",
    code: "11 · SPATIAL CORRIDOR",
    title: "时空回廊 · VORTEX",
    subtitle: "沿真实建筑透视线穿行三维 Z 轴悬浮展廊",
    category: "optics-space",
    interactionTag: "Z 轴空间隧道",
    secondaryTag: "三维展陈",
    accent: "#E2C7B5",
    accentSoft: "rgba(226, 199, 181, 0.22)",
    image: "/assets/covers/depth-tunnel.jpg",
    visualTreatment: "editorial",
  },
  {
    slug: "cinema-stage",
    code: "12 · CINEMA INTERACTIVE",
    title: "光影剧场 · LUMINA",
    subtitle: "开幕幕布、电影视口扩张与速度倾斜画廊",
    category: "optics-space",
    interactionTag: "电影视口扩张",
    secondaryTag: "液态折射",
    accent: "#C9A86A",
    accentSoft: "rgba(201, 168, 106, 0.22)",
    image: "/assets/covers/cinema-stage.jpg",
    visualTreatment: "editorial",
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
  { id: "all", label: "全部精选", count: 20 },
  { id: "physics-3d", label: "物理与 3D 交互", count: 5 },
  { id: "os-persona", label: "桌面 OS 与个人名片", count: 2 },
  { id: "optics-space", label: "光学与空间漫游", count: 5 },
  { id: "classic", label: "经典行业", count: 8 },
];

const CURATED_FEATURED_EFFECT_IDS = [
  "fluted-glass-shader",
  "scroll-explode-viewer",
  "particle-field-3d",
  "aurora-fluid-shader",
  "interactive-dock",
  "kinetic-split-headline",
] as const;

const EFFECTS_SHOWCASE_FILTERS: {
  id: EffectsFilter;
  label: string;
}[] = [
  { id: "featured", label: "全部精选" },
  { id: "webgl", label: "光学着色器" },
  { id: "interaction", label: "物理交互" },
  { id: "typography", label: "中文排版" },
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
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0A0C12]">
      <img
        src={assetPath(card.image)}
        alt={`${card.title} · ${card.interactionTag}`}
        className={cn(
          "h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105",
          card.objectPosition
        )}
      />

      {/* Optical fluted refraction ribs for Prism Optics */}
      {card.visualTreatment === "fluted" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 backdrop-blur-[1.5px]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, rgba(255,255,255,0.12) 0px, rgba(56,189,248,0.08) 4px, rgba(8,11,18,0.26) 12px, rgba(255,255,255,0.05) 16px)",
          }}
        />
      )}

      {/* Subtle architectural perspective framing for Depth Tunnel */}
      {card.visualTreatment === "depth" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <div className="h-[80%] w-[80%] border border-[#E2C7B5]/25 transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute h-[52%] w-[52%] border border-[#E2C7B5]/40 transition-transform duration-700 group-hover:scale-110" />
        </div>
      )}

      {/* Live Hover Specular Glare */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(320px circle at 80% 15%, ${card.accentSoft}, transparent 65%), linear-gradient(125deg, rgba(255,255,255,0.14) 0%, transparent 45%)`,
        }}
      />

      {/* Crisp Dark Editorial Gradient Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1017] via-[#0D1017]/30 to-[#08090C]/20"
      />
    </div>
  );
}

export default function HomePage() {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>("all");
  const [effectsFilter, setEffectsFilter] = useState<EffectsFilter>("featured");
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

  const curatedEffects = useMemo(() => {
    if (effectsFilter === "featured") {
      const picked = CURATED_FEATURED_EFFECT_IDS.map((id) =>
        MOTION_COMPONENTS.find((c) => c.id === id)
      ).filter((c): c is (typeof MOTION_COMPONENTS)[number] => Boolean(c));
      return picked.slice(0, 6);
    }
    return MOTION_COMPONENTS.filter((c) => c.category === effectsFilter).slice(
      0,
      6
    );
  }, [effectsFilter]);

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
            物理沙盒、Web OS 与 3D 光学着色器 · 自由白板二创 · 一键导出独立网页
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/templates/gravity-playground"
              className="group inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-[#08090C] shadow-[0_14px_36px_rgba(255,255,255,0.16)] transition-all hover:scale-[1.02] hover:bg-slate-100"
            >
              <Sparkles className="h-4 w-4 text-orange-500" />
              <span>体验 2D 重力沙盒</span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>

            <Link
              href="/templates/web-os-studio"
              className="group inline-flex items-center gap-2 rounded-2xl border border-white/16 bg-[#0B0D14]/75 px-5 py-3 text-sm font-semibold text-white backdrop-blur-xl transition-all hover:border-sky-400/45 hover:bg-white/[0.08]"
            >
              <Monitor className="h-4 w-4 text-sky-300" />
              <span>云端 Web OS</span>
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

        {/* 12 High-Interaction Flagships Bento Grid */}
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

                {/* High-Craft Visual Cover Stage */}
                <Link
                  href={`/templates/${card.slug}`}
                  className="relative h-56 w-full overflow-hidden border-b border-white/[0.06]"
                >
                  <FlagshipPreviewVisual card={card} />

                  {/* Animated Interaction Badge */}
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

      {/* 3. Curated 6-Card Effects Showcase (NO 27-card dump on homepage) */}
      <section
        data-testid="home-effects-showcase"
        className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/[0.06]"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-sky-400">
              Curated Effects
            </span>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              精选动效与着色器素材
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="精选动效分类筛选"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
          >
            {EFFECTS_SHOWCASE_FILTERS.map((tab) => {
              const active = effectsFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setEffectsFilter(tab.id)}
                  className={cn(
                    "relative shrink-0 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors",
                    active
                      ? "text-white"
                      : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="home-effects-filter-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-xl border border-sky-400/35 bg-sky-400/15"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {curatedEffects.map((comp) => {
            const CatIcon = CATEGORY_ICON_MAP[comp.category];
            return (
              <Link
                key={comp.id}
                href={`/components?id=${encodeURIComponent(comp.id)}`}
                data-testid="home-effect-card"
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1017]/95 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/25 hover:bg-[#111521]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                    <CatIcon className="h-3.5 w-3.5 text-sky-400" />
                    <span>{comp.categoryLabel}</span>
                  </span>
                  {comp.usesWebGL && (
                    <span className="rounded-md border border-fuchsia-400/25 bg-fuchsia-500/15 px-1.5 py-0.5 font-mono text-[10px] text-fuchsia-200">
                      WebGL
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-white truncate group-hover:text-sky-200 transition-colors">
                        {comp.nameZh}
                      </h3>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-500 truncate">
                        {comp.name}
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition-all group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                    {comp.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            href="/components"
            className="group inline-flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.05] px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_36px_rgba(0,0,0,0.35)] transition-all hover:border-sky-400/45 hover:bg-sky-400/15"
          >
            <Sparkles className="h-4 w-4 text-sky-300" />
            <span>浏览全部 {MOTION_COMPONENTS.length} 款动效与着色器素材 →</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* 3.5 Compact Creator Community Showcase Teaser Banner */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-16">
        <Link
          href="/community"
          data-testid="home-community-teaser"
          className="group relative flex flex-col items-start justify-between gap-4 overflow-hidden rounded-3xl border border-white/[0.1] bg-[#0B0E17]/95 px-6 py-6 shadow-[0_18px_50px_rgba(0,0,0,0.38)] transition-all duration-300 hover:border-cyan-400/40 hover:bg-[#0E1320] sm:flex-row sm:items-center sm:px-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-75 transition-opacity duration-500 group-hover:opacity-100"
            style={{
              background:
                "radial-gradient(420px circle at 12% 50%, rgba(56,189,248,0.14), transparent 65%), radial-gradient(380px circle at 88% 50%, rgba(167,139,250,0.12), transparent 65%)",
            }}
          />
          <div className="relative z-10 flex items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-400/12 text-cyan-300">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300">
                Creator Community Showcase
              </div>
              <div className="mt-0.5 text-sm font-semibold text-white sm:text-base">
                创作者共创广场 · 预览社区精选或投稿展示你的作品 →
              </div>
            </div>
          </div>

          <span className="relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-white transition group-hover:border-cyan-300/45 group-hover:bg-cyan-400/15">
            <span>前往共创广场</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </Link>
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
