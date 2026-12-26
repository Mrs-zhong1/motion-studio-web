"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Cpu, Type, Hand, Terminal } from "lucide-react";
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
      <section className="relative flex min-h-[82vh] w-full items-center justify-center overflow-hidden pt-24 pb-16">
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
              href="/#templates"
              className="group inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-[#08090C] shadow-[0_14px_36px_rgba(255,255,255,0.16)] transition-all hover:scale-[1.02] hover:bg-slate-100"
            >
              <span>浏览模板</span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>

            <Link
              href="/components"
              className="group inline-flex items-center gap-2 rounded-2xl border border-white/16 bg-[#0B0D14]/70 px-6 py-3 text-sm font-semibold text-white backdrop-blur-xl transition-all hover:border-white/30 hover:bg-white/[0.08]"
            >
              <span>动效库</span>
              <ArrowUpRight className="h-4 w-4 opacity-75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Featured Templates Grid (All 11 Templates) */}
      <section
        id="templates"
        className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/[0.06]"
      >
        <div className="flex items-end justify-between mb-8">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            精选模板
          </h2>
          <span className="font-mono text-xs text-slate-500">11 套</span>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {/* 1. Spatial 3D */}
          <Link
            href="/templates/spatial-3d"
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1017] transition-all duration-300 hover:border-white/25 hover:-translate-y-0.5"
          >
            <div className="relative h-52 w-full overflow-hidden bg-[#071726] flex items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 52% 46%, rgba(212,175,55,0.26), transparent 56%), radial-gradient(circle at 18% 82%, rgba(56,189,248,0.16), transparent 48%), linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
                  backgroundSize: "100% 100%, 100% 100%, 28px 28px, 28px 28px",
                }}
              />
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-amber-300/45 bg-gradient-to-br from-amber-300/25 via-sky-500/15 to-transparent shadow-[0_0_36px_rgba(212,175,55,0.25)] transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12">
                <div className="absolute inset-2.5 rounded-full border border-white/20 rotate-45" />
                <div className="absolute inset-5 rounded-full border-2 border-amber-300/75 bg-[#071726]/80" />
                <div className="h-2.5 w-2.5 rounded-full bg-amber-300" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <h3 className="text-sm font-semibold text-white truncate">
                  境域 3D 空间
                </h3>
                <span className="shrink-0 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400">
                  3D 空间
                </span>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition-all group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </Link>

          {/* 2. Infinite Portfolio */}
          <Link
            href="/templates/infinite-portfolio"
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1017] transition-all duration-300 hover:border-white/25 hover:-translate-y-0.5"
          >
            <div className="relative h-52 w-full overflow-hidden bg-[#0C0D10] flex items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 75% 25%, rgba(34,197,94,0.2), transparent 55%), radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)",
                  backgroundSize: "100% 100%, 20px 20px",
                }}
              />
              <div className="relative h-28 w-52">
                <div className="absolute left-1 top-3 h-16 w-24 -rotate-6 rounded-xl border border-white/15 bg-gradient-to-br from-emerald-500/20 to-slate-900/90 p-2 transition-transform duration-500 group-hover:-translate-x-1.5">
                  <div className="h-1.5 w-8 rounded bg-emerald-300/70" />
                  <div className="mt-1.5 h-8 rounded-md bg-white/[0.06]" />
                </div>
                <div className="absolute left-1/2 top-1 z-10 h-20 w-28 -translate-x-1/2 rounded-xl border border-emerald-400/40 bg-[#12151C]/95 p-2 shadow-xl transition-transform duration-500 group-hover:scale-105">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <div className="mt-2 h-10 rounded-md bg-gradient-to-br from-emerald-400/20 via-sky-400/10 to-transparent border border-white/10" />
                </div>
                <div className="absolute right-1 bottom-2 h-16 w-24 rotate-6 rounded-xl border border-white/15 bg-gradient-to-br from-sky-500/20 to-slate-900/90 p-2 transition-transform duration-500 group-hover:translate-x-1.5">
                  <div className="h-1.5 w-10 rounded bg-sky-300/70" />
                  <div className="mt-1.5 h-8 rounded-md bg-white/[0.06]" />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <h3 className="text-sm font-semibold text-white truncate">
                  无限拖拽作品集
                </h3>
                <span className="shrink-0 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400">
                  2.5D 画布
                </span>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition-all group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </Link>

          {/* 3. Interactive Pitch */}
          <Link
            href="/templates/interactive-pitch"
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1017] transition-all duration-300 hover:border-white/25 hover:-translate-y-0.5"
          >
            <div className="relative h-52 w-full overflow-hidden bg-[#050814] flex items-center justify-center gap-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 30% 42%, rgba(56,189,248,0.22), transparent 55%), radial-gradient(circle at 82% 72%, rgba(129,140,248,0.18), transparent 50%)",
                }}
              />
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-sky-400/35 bg-gradient-to-br from-sky-400/20 via-indigo-500/15 to-transparent transition-transform duration-500 group-hover:scale-105">
                <div className="absolute inset-2 rounded-full border border-dashed border-sky-300/40" />
                <div className="absolute inset-y-2 left-1/2 w-9 -translate-x-1/2 rounded-full border border-sky-300/25" />
                <span className="absolute top-4 left-5 h-2 w-2 rounded-full bg-sky-300" />
                <span className="absolute bottom-5 right-4 h-2 w-2 rounded-full bg-emerald-300" />
              </div>
              <div className="relative flex flex-col gap-1.5 rounded-xl border border-white/10 bg-[#0B1020]/90 p-2.5 w-24">
                <div className="font-mono text-[9px] text-sky-300">ARR YoY</div>
                <div className="flex items-end gap-1 h-10 pt-1">
                  <span className="w-2 h-3 rounded-t bg-sky-400/35" />
                  <span className="w-2 h-5 rounded-t bg-sky-400/55" />
                  <span className="w-2 h-7 rounded-t bg-sky-400/75" />
                  <span className="w-2 h-9 rounded-t bg-emerald-400" />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <h3 className="text-sm font-semibold text-white truncate">
                  3D 地球互动 BP
                </h3>
                <span className="shrink-0 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400">
                  数据叙事
                </span>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition-all group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </Link>

          {/* 4. Modern SaaS */}
          <Link
            href="/templates/saas"
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1017] transition-all duration-300 hover:border-white/25 hover:-translate-y-0.5"
          >
            <div className="relative h-52 w-full overflow-hidden bg-[#090A0F] p-5 flex items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-60"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 75% 15%, rgba(56,189,248,0.2), transparent 55%), linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
                  backgroundSize: "100% 100%, 28px 28px, 28px 28px",
                }}
              />
              <div className="relative z-10 w-full max-w-[260px] rounded-xl border border-white/10 bg-[#0D1018]/92 p-3 shadow-xl transition-transform duration-500 group-hover:scale-[1.03]">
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
              <div className="flex items-center gap-2.5 min-w-0">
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

          {/* 5. 3D Hardware */}
          <Link
            href="/templates/product-3d"
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1017] transition-all duration-300 hover:border-white/25 hover:-translate-y-0.5"
          >
            <div className="relative h-52 w-full overflow-hidden bg-[#070709] flex items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 50% 48%, rgba(249,115,22,0.22), transparent 58%), radial-gradient(circle at 80% 20%, rgba(229,231,235,0.1), transparent 45%)",
                }}
              />
              <div className="relative flex h-28 w-28 items-center justify-center transition-transform duration-500 group-hover:scale-105 group-hover:rotate-6">
                <div className="absolute inset-0 rounded-full border border-white/10 bg-gradient-to-br from-zinc-700/35 via-zinc-900/80 to-black shadow-2xl" />
                <div className="absolute inset-2.5 rounded-full border border-zinc-400/30 bg-gradient-to-tr from-zinc-900 via-zinc-700/40 to-zinc-300/20" />
                <div className="absolute inset-5 rounded-full border-2 border-orange-500/80 shadow-[0_0_20px_rgba(249,115,22,0.4)]" />
                <div className="absolute inset-8 rounded-full border border-white/20 bg-[#0A0A0D]" />
                <div className="h-3 w-3 rounded-full bg-orange-400" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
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

          {/* 6-11. Image-backed Flagship Templates */}
          {IMAGE_TEMPLATES.map((tpl) => (
            <Link
              key={tpl.slug}
              href={`/templates/${tpl.slug}`}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D1017] transition-all duration-300 hover:border-white/25 hover:-translate-y-0.5"
            >
              <div className="relative h-52 w-full overflow-hidden bg-[#11131A]">
                <img
                  src={assetPath(tpl.image)}
                  alt={`${tpl.title} · ${tpl.category}`}
                  className={`h-full w-full object-cover ${tpl.objectPosition ?? ""} transition-transform duration-700 ease-out group-hover:scale-105`}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1017]/55 via-transparent to-transparent" />
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div className="flex items-center gap-2.5 min-w-0">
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
