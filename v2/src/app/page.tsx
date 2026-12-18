"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Sparkles,
  Download,
  Copy,
  Layers,
  Cpu,
  Type,
  Hand,
  Zap,
  CheckCircle2,
  Terminal,
} from "lucide-react";
import { CjkSplitText } from "@/lib/motion";
import { AuroraFluidShader } from "@/components/registry";
import { MOTION_COMPONENTS } from "@/data/components-registry";
import { SiteNavbar } from "@/components/studio/SiteNavbar";
import { cn } from "@/lib/utils";

const CATEGORY_ICON_MAP = {
  webgl: Cpu,
  typography: Type,
  interaction: Hand,
} as const;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#08090C] text-slate-100 overflow-x-clip">
      <SiteNavbar />

      {/* 1. Full-Bleed Hero with SINGLE active WebGL Backdrop (AuroraFluidShader) */}
      <section className="relative flex min-h-[92vh] w-full items-center justify-center overflow-hidden pt-24 pb-20">
        {/* Single active WebGL canvas on homepage */}
        <div className="absolute inset-0 z-0">
          <AuroraFluidShader
            colorA="#38BDF8"
            colorB="#818CF8"
            colorC="#F472B6"
            speed={0.85}
            amplitude={1.15}
            mouseReact={true}
            className="h-full w-full"
          />
          {/* Subtle architectural vignette for crisp headline contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#08090C]/55 via-[#08090C]/35 to-[#08090C]"
          />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0B0D14]/65 px-4 py-1.5 text-xs font-medium text-sky-200 shadow-lg backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            <span>Motion Studio V2 · 中文动效积木与零构建整站工坊</span>
          </div>

          <CjkSplitText
            as="h1"
            mode="mask-lines"
            text={"国内顶级动效网页，开箱即用\n豆包 & WorkBuddy 一键出片"}
            duration={0.95}
            stagger={0.04}
            className="mx-auto mt-7 max-w-5xl text-4xl sm:text-6xl lg:text-[68px] font-semibold tracking-tight text-white leading-[1.14]"
          />

          <p className="mx-auto mt-6 max-w-2xl text-sm sm:text-base lg:text-lg text-slate-300 leading-relaxed">
            专为中文排版与国内落地打造。精选 10 大 WebGL / GSAP / 物理交互积木与
            2 套 Awwwards 级整站旗舰模板——无需配置 Node 环境，站内改文案换色即可下载双击即跑独立 HTML，或一键复制国内 AI 直出 Prompt。
          </p>

          {/* Dual Magnetic CTAs */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/components"
              data-cursor-magnetic
              className="group inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-semibold text-[#08090C] shadow-[0_14px_40px_rgba(255,255,255,0.2)] transition-all hover:scale-[1.02] hover:bg-sky-50"
            >
              <Sparkles className="h-4 w-4 text-sky-600" />
              <span>探索 10 大动效积木</span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>

            <Link
              href="/templates/agency"
              data-cursor-magnetic
              className="group inline-flex items-center gap-2 rounded-2xl border border-white/18 bg-[#0B0D14]/70 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xl transition-all hover:border-sky-400/50 hover:bg-sky-400/15"
            >
              <Layers className="h-4 w-4 text-sky-300" />
              <span>体验双旗舰模板</span>
              <ArrowUpRight className="h-4 w-4 opacity-80 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>

          {/* Subtle Tech Stack Proof Strip */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] font-mono text-slate-400">
            <span>Intl.Segmenter(&apos;zh-CN&apos;) 中文分词</span>
            <span className="text-white/20">·</span>
            <span>OGL / Three.js 离屏零耗电守卫</span>
            <span className="text-white/20">·</span>
            <span>国内 CDN 极速加载</span>
            <span className="text-white/20">·</span>
            <span>双轨导出 HTML / AI Prompt / Zip</span>
          </div>
        </div>
      </section>

      {/* 2. Value Proposition Strip: 2 Zero-Setup Domestic Paths */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 -mt-6 pb-20">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Path 1 */}
          <div className="group relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0D1018]/90 p-6 sm:p-7 backdrop-blur-xl transition-colors hover:border-sky-400/35">
            <div className="flex items-start justify-between gap-4">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-sky-400/30 bg-sky-400/12 text-sky-300">
                <Download className="h-5 w-5" />
              </span>
              <span className="rounded-full border border-sky-400/25 bg-sky-400/10 px-2.5 py-0.5 font-mono text-[11px] text-sky-300">
                路径 01 · 零构建成品
              </span>
            </div>
            <h2 className="mt-5 text-lg sm:text-xl font-semibold text-white">
              站内改文案 / 换色 / 选区块 → 一键下载双击即跑独立 HTML
            </h2>
            <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">
              无需安装 Node.js 或命令行。在旗舰模板中打开「轻编辑与导出」，实时替换品牌名、主标题、强调色并自由开关页面区块，一键下载完整单文件
              <code className="mx-1 rounded bg-white/[0.07] px-1.5 py-0.5 font-mono text-xs text-sky-200">
                .html
              </code>
              ，双击浏览器即刻运行。
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                内置国内 Staticfile CDN
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                同时支持 Vite + React 工程 Zip
              </span>
            </div>
          </div>

          {/* Path 2 */}
          <div className="group relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0D1018]/90 p-6 sm:p-7 backdrop-blur-xl transition-colors hover:border-fuchsia-400/35">
            <div className="flex items-start justify-between gap-4">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-fuchsia-400/30 bg-fuchsia-400/12 text-fuchsia-300">
                <Copy className="h-5 w-5" />
              </span>
              <span className="rounded-full border border-fuchsia-400/25 bg-fuchsia-400/10 px-2.5 py-0.5 font-mono text-[11px] text-fuchsia-300">
                路径 02 · AI 一键直出
              </span>
            </div>
            <h2 className="mt-5 text-lg sm:text-xl font-semibold text-white">
              一键复制「豆包 / WorkBuddy / DeepSeek 单文件 HTML Prompt」
            </h2>
            <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">
              拒绝千篇一律的 AI 塑料感模板。每块动效积木与旗舰模板均内置大师级结构化中文提示词，精确约束反 AI
              套路排版、GLSL 着色器降级与中文分词动画，粘贴进豆包或 WorkBuddy 即可预览大片。
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-fuchsia-400" />
                自动同步你调节的所有滑块参数
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-fuchsia-400" />
                附带 Cursor / Trae 开发者 React 版
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Flagship Templates Showcase */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-14 border-t border-white/[0.06]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-10">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-sky-400">
              FLAGSHIP TEMPLATES
            </span>
            <h2 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight text-white">
              双旗舰整站模板，沉浸体验
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-400">
            进入任意模板即可使用右上角「轻编辑与导出」抽屉，实时修改文案配色、开关区块并一键导出成品。
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Card 1: Creative Agency Flagship */}
          <Link
            href="/templates/agency"
            data-cursor-label="沉浸预览"
            className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#11131A] transition-all duration-500 hover:border-amber-300/40 hover:-translate-y-1"
          >
            {/* Editorial Visual Preview */}
            <div className="relative h-[290px] sm:h-[330px] w-full overflow-hidden bg-[#F4F2ED]">
              <img
                src="/assets/templates/agency-case-01.png"
                alt="光影工坊 / LUME STUDIO 创意机构旗舰模板预览"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/80 via-[#0B0B0D]/20 to-transparent" />
              <div className="absolute top-4 left-4 flex items-center gap-2">
                <span className="rounded-full bg-[#F4F2ED]/95 px-3 py-1 text-[11px] font-semibold text-[#0B0B0D] shadow-sm">
                  创意机构旗舰
                </span>
                <span className="rounded-full border border-white/20 bg-black/50 px-2.5 py-1 font-mono text-[10px] text-white backdrop-blur-md">
                  EDITORIAL · 米白/曜黑
                </span>
              </div>
              <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
                <div>
                  <div className="font-mono text-[11px] tracking-widest text-amber-200/90 uppercase">
                    LUME STUDIO
                  </div>
                  <h3 className="mt-1 text-2xl font-semibold text-white">
                    光影工坊 · 独立数字设计工作室
                  </h3>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#0B0B0D] transition-transform duration-300 group-hover:rotate-12">
                  <ArrowUpRight className="h-5 w-5" />
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
              <p className="text-sm text-slate-400 leading-relaxed">
                温润米白画布搭配 OGL 暖光着色器、随滚动逐词点亮的曜黑宣言、桌面端 ScrollTrigger 锁定横向胶片画廊与瑞士网格手风琴。
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  横向胶片画廊
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  案例详情弹窗
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  5 大可开关区块
                </span>
              </div>
            </div>
          </Link>

          {/* Card 2: Modern SaaS Flagship */}
          <Link
            href="/templates/saas"
            data-cursor-label="沉浸预览"
            className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#11131A] transition-all duration-500 hover:border-sky-400/45 hover:-translate-y-1"
          >
            {/* Sleek Dark Architectural UI Preview */}
            <div className="relative h-[290px] sm:h-[330px] w-full overflow-hidden bg-[#090A0F] p-5 sm:p-6 flex flex-col justify-between">
              {/* Subtle radial glow & architectural grid */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-60"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 75% 15%, rgba(56,189,248,0.22), transparent 55%), linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
                  backgroundSize: "100% 100%, 36px 36px, 36px 36px",
                }}
              />

              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-sky-400/20 border border-sky-400/35 px-3 py-1 text-[11px] font-semibold text-sky-200">
                    现代 SaaS 旗舰
                  </span>
                  <span className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-slate-300">
                    LINEAR / VERCEL 架构美学
                  </span>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white transition-all duration-300 group-hover:bg-sky-400 group-hover:text-[#08090C] group-hover:rotate-12">
                  <ArrowUpRight className="h-5 w-5" />
                </span>
              </div>

              {/* Crisp Mini Interactive-Look Dashboard Mockup (Pure CSS/JSX, zero fake blur) */}
              <div className="relative z-10 my-3 rounded-2xl border border-white/10 bg-[#0D1018]/90 p-3.5 shadow-2xl transition-transform duration-500 group-hover:scale-[1.02]">
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-2.5 text-[11px]">
                  <div className="flex items-center gap-2 font-mono text-slate-300">
                    <Terminal className="h-3.5 w-3.5 text-sky-400" />
                    <span>NEXUS-OS // 边缘编排工作台</span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    12.4ms P99
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-sky-400/25 bg-sky-400/[0.07] p-2.5">
                    <div className="text-[10px] text-slate-400">01 信号采集</div>
                    <div className="mt-1 font-mono text-sm font-semibold text-white">
                      1,428/s
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-2.5">
                    <div className="text-[10px] text-slate-400">02 智能编排</div>
                    <div className="mt-1 font-mono text-sm font-semibold text-sky-300">
                      99.98%
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-2.5">
                    <div className="text-[10px] text-slate-400">03 极速交付</div>
                    <div className="mt-1 font-mono text-sm font-semibold text-emerald-300">
                      34 节点
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative z-10">
                <div className="font-mono text-[11px] tracking-widest text-sky-300/90 uppercase">
                  NEXUS OS
                </div>
                <h3 className="mt-0.5 text-2xl font-semibold text-white">
                  星枢 OS · 现代研发操作系统
                </h3>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
              <p className="text-sm text-slate-400 leading-relaxed">
                暗曜建筑透视光束网格、随滚动展平的 3D 实时工作台、可真实筛选交互的三阶工作流看板、6 格光标追踪微光 Bento 矩阵与弹簧定价切换。
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  真代码交互看板
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  微光 Bento 矩阵
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  5 大可开关区块
                </span>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* 4. Component Lab Teaser Grid (All 10 Components — Lightweight cards, NO WebGL canvases mounted here!) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/[0.06]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-10">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-sky-400">
              MOTION COMPONENT LAB
            </span>
            <h2 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight text-white">
              10 大动效积木一览
            </h2>
          </div>
          <Link
            href="/components"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-300 hover:text-sky-200 transition-colors"
          >
            <span>进入实验室在线调参</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MOTION_COMPONENTS.map((comp, idx) => {
            const CatIcon = CATEGORY_ICON_MAP[comp.category];
            return (
              <Link
                key={comp.id}
                href={`/components?id=${encodeURIComponent(comp.id)}`}
                data-cursor-label="调试积木"
                className="group relative flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0D1018]/85 p-5 transition-all duration-300 hover:border-sky-400/40 hover:bg-[#111521] hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-slate-300">
                      <CatIcon className="h-3.5 w-3.5 text-sky-400" />
                      <span>{comp.categoryLabel}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {comp.usesWebGL && (
                        <span className="rounded bg-fuchsia-500/15 px-1.5 py-0.5 font-mono text-[10px] text-fuchsia-300">
                          WebGL
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-slate-600">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-4 text-base font-semibold text-white group-hover:text-sky-200 transition-colors">
                    {comp.nameZh}
                  </h3>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                    {comp.name}
                  </div>
                  <p className="mt-2.5 text-xs text-slate-400 leading-relaxed line-clamp-2">
                    {comp.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {comp.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-400"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 opacity-80 group-hover:opacity-100">
                    <span>调试</span>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. Clean Editorial Footer */}
      <footer className="border-t border-white/[0.07] bg-[#06070A]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Zap className="h-4 w-4 text-sky-400" />
              <span>Motion Studio · 动效工坊 V2</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              中文高 craft 动效组件实验室与零构建双轨输出平台 · 豆包 / WorkBuddy / DeepSeek 友好
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-400">
            <Link href="/" className="hover:text-white transition-colors">
              首页
            </Link>
            <Link
              href="/components"
              className="hover:text-white transition-colors"
            >
              动效积木实验室
            </Link>
            <Link
              href="/templates/agency"
              className="hover:text-white transition-colors"
            >
              创意机构旗舰
            </Link>
            <Link
              href="/templates/saas"
              className="hover:text-white transition-colors"
            >
              现代 SaaS 旗舰
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
