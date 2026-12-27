"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Cpu, Type, Hand, Terminal, SlidersHorizontal } from "lucide-react";
import { CjkSplitText } from "@/lib/motion";
import { AuroraFluidShader } from "@/components/registry";
import { MOTION_COMPONENTS } from "@/data/components-registry";
import { SiteNavbar } from "@/components/studio/SiteNavbar";
import { assetPath } from "@/lib/utils";

const CATEGORY_ICON_MAP = {
  webgl: Cpu,
  typography: Type,
  interaction: Hand,
} as const;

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

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#08090C] text-slate-100 overflow-x-clip">
      <SiteNavbar />

      {/* 1. Minimalist Hero with Subtle AuroraFluidShader Backdrop */}
      <section className="relative flex min-h-[76vh] w-full items-center justify-center overflow-hidden pt-24 pb-14">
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
          <div className="inline-flex items-center rounded-full border border-white/12 bg-[#0B0D14]/65 px-3.5 py-1 text-xs font-medium tracking-wide text-slate-300 backdrop-blur-md">
            Motion Studio
          </div>

          <CjkSplitText
            as="h1"
            mode="mask-lines"
            text="交互动效网页工坊"
            duration={0.9}
            stagger={0.04}
            className="mx-auto mt-6 text-4xl sm:text-6xl lg:text-[72px] font-semibold tracking-tight text-white leading-[1.12]"
          />

          <p className="mx-auto mt-5 max-w-2xl text-sm sm:text-base text-slate-300/90 leading-relaxed">
            可视化自由白板编辑 · 实时动效与着色器 · 一键导出独立网页
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/templates/cinema-stage"
              className="group inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-[#08090C] shadow-[0_14px_36px_rgba(255,255,255,0.16)] transition-all hover:scale-[1.02] hover:bg-slate-100"
            >
              <span>体验光影剧场</span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>

            <Link
              href="/templates/cinema-stage?edit=1"
              className="group inline-flex items-center gap-2 rounded-2xl border border-white/16 bg-[#0B0D14]/70 px-6 py-3 text-sm font-semibold text-white backdrop-blur-xl transition-all hover:border-white/30 hover:bg-white/[0.08]"
            >
              <SlidersHorizontal className="h-4 w-4 opacity-80" />
              <span>白板直接编辑</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Flagship Showcase (#1): Cinema Stage (光影剧场 · LUMINA) */}
      <section
        id="templates"
        className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-12 pb-16 border-t border-white/[0.06]"
      >
        <div className="flex items-end justify-between mb-7">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#C9A86A]">
              Flagship 01
            </span>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              年度旗舰标杆
            </h2>
          </div>
          <Link
            href="/components"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            <span>动效组件库</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-white/[0.1] bg-[#0D1017] shadow-[0_24px_80px_rgba(0,0,0,0.45)] transition-colors duration-300 hover:border-[#C9A86A]/40">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Visual Stage Preview */}
            <Link
              href="/templates/cinema-stage"
              className="relative lg:col-span-7 min-h-[280px] sm:min-h-[360px] lg:min-h-[420px] overflow-hidden bg-[#11131A]"
            >
              <img
                src={assetPath("/assets/templates/arch-02.png")}
                alt="光影剧场 · LUMINA 电影级全屏交互标杆"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1017]/80 via-[#0D1017]/20 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-[#0D1017]/25 lg:to-[#0D1017]"
              />
              <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-[#C9A86A]/40 bg-[#08090C]/75 px-3 py-1 text-[11px] font-medium tracking-wide text-[#E7D0A0] backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C9A86A]" />
                <span>LUMINA · 电影级标杆</span>
              </div>
            </Link>

            {/* Editorial Details & Immediate CTAs */}
            <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-8 lg:p-9">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">
                  CINEMA STAGE · FULLSCREEN INTERACTIVE
                </div>
                <h3 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                  光影剧场 · LUMINA
                </h3>
                <p className="mt-3.5 text-sm leading-relaxed text-slate-300/90">
                  电影级全屏交互标杆 · 开幕幕布 / 视口扩张 / 液态折射 / 速度倾斜画廊
                </p>

                <div className="mt-6 flex flex-wrap gap-2">
                  {["开幕幕布", "视口扩张", "液态折射", "速度倾斜画廊"].map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/templates/cinema-stage"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#08090C] transition-all hover:bg-slate-100"
                >
                  <span>打开旗舰模板</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>

                <Link
                  href="/templates/cinema-stage?edit=1"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs sm:text-sm font-medium text-white transition-all hover:border-white/30 hover:bg-white/[0.08]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#C9A86A]" />
                  <span>白板编辑</span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Curated 8 Classic Editorial & Industry Templates */}
        <div className="mt-16">
          <div className="flex items-end justify-between mb-7">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
              行业典藏模板
            </h2>
            <span className="font-mono text-xs text-slate-500">8 套</span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {/* 1. Modern SaaS */}
            <Link
              href="/templates/saas"
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1017] transition-all duration-300 hover:border-white/25 hover:-translate-y-0.5"
            >
              <div className="relative h-48 w-full overflow-hidden bg-[#090A0F] p-5 flex items-center justify-center">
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
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div className="flex items-center gap-2 min-w-0">
                  <h3 className="text-sm font-semibold text-white truncate">
                    星枢 OS
                  </h3>
                  <span className="shrink-0 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400">
                    现代 SaaS
                  </span>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition-all group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </Link>

            {/* 2. 3D Hardware */}
            <Link
              href="/templates/product-3d"
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1017] transition-all duration-300 hover:border-white/25 hover:-translate-y-0.5"
            >
              <div className="relative h-48 w-full overflow-hidden bg-[#070709] flex items-center justify-center">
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
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div className="flex items-center gap-2 min-w-0">
                  <h3 className="text-sm font-semibold text-white truncate">
                    声律实验室
                  </h3>
                  <span className="shrink-0 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400">
                    3D 硬件
                  </span>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition-all group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </Link>

            {/* 3-8. Image-backed Editorial & Industry Templates */}
            {IMAGE_TEMPLATES.map((tpl) => (
              <Link
                key={tpl.slug}
                href={`/templates/${tpl.slug}`}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1017] transition-all duration-300 hover:border-white/25 hover:-translate-y-0.5"
              >
                <div className="relative h-48 w-full overflow-hidden bg-[#11131A]">
                  <img
                    src={assetPath(tpl.image)}
                    alt={`${tpl.title} · ${tpl.category}`}
                    className={`h-full w-full object-cover ${tpl.objectPosition ?? ""} transition-transform duration-700 ease-out group-hover:scale-105`}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1017]/55 via-transparent to-transparent" />
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="text-sm font-semibold text-white truncate">
                      {tpl.title}
                    </h3>
                    <span className="shrink-0 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400">
                      {tpl.category}
                    </span>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition-all group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Motion Component Library Grid (22 items) */}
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

      {/* 4. Minimalist 1-Line Footer */}
      <footer className="border-t border-white/[0.06] bg-[#06070A]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 text-center text-xs text-slate-500">
          Motion Studio · 交互动效网页工坊
        </div>
      </footer>
    </div>
  );
}
