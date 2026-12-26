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
import { cn, assetPath } from "@/lib/utils";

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
            专为中文排版与国内落地打造。精选 16 大动效 / Shader 积木与
            8 大行业旗舰模板——无需配置 Node 环境，站内改文案换色即可下载双击即跑独立 HTML，或一键复制国内 AI 直出 Prompt。
          </p>

          {/* Dual Magnetic CTAs */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/components"
              data-cursor-magnetic
              className="group inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-semibold text-[#08090C] shadow-[0_14px_40px_rgba(255,255,255,0.2)] transition-all hover:scale-[1.02] hover:bg-sky-50"
            >
              <Sparkles className="h-4 w-4 text-sky-600" />
              <span>探索 16 大动效 / Shader 积木</span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>

            <Link
              href="#templates"
              data-cursor-magnetic
              className="group inline-flex items-center gap-2 rounded-2xl border border-white/18 bg-[#0B0D14]/70 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xl transition-all hover:border-sky-400/50 hover:bg-sky-400/15"
            >
              <Layers className="h-4 w-4 text-sky-300" />
              <span>浏览 8 大旗舰模板</span>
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

      {/* 3. Flagship Templates Showcase — All 8 Museum-Grade Templates (ZERO extra WebGL canvases!) */}
      <section
        id="templates"
        className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-14 border-t border-white/[0.06]"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-10">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-sky-400">
              FLAGSHIP TEMPLATES · 08
            </span>
            <h2 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight text-white">
              8 大行业旗舰模板，沉浸体验
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-400">
            覆盖创意机构、现代 SaaS、3D 硬件、文化杂志、建筑空间、电影首映、高定时装与当代艺术展。进入任意模板即可使用「轻编辑与导出」实时改文案换色并一键导出。
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Creative Agency Flagship */}
          <Link
            href="/templates/agency"
            data-cursor-label="沉浸预览"
            className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#11131A] transition-all duration-500 hover:border-amber-300/40 hover:-translate-y-1"
          >
            <div className="relative h-[240px] w-full overflow-hidden bg-[#F4F2ED]">
              <img
                src={assetPath("/assets/templates/agency-case-01.png")}
                alt="光影工坊 / LUME STUDIO 创意机构旗舰模板预览"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/85 via-[#0B0B0D]/25 to-transparent" />
              <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#F4F2ED]/95 px-2.5 py-1 text-[11px] font-semibold text-[#0B0B0D] shadow-sm">
                  创意机构旗舰
                </span>
                <span className="rounded-full border border-white/20 bg-black/50 px-2 py-0.5 font-mono text-[10px] text-white backdrop-blur-md">
                  01 · AGENCY
                </span>
              </div>
              <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] tracking-widest text-amber-200/90 uppercase">
                    LUME STUDIO
                  </div>
                  <h3 className="mt-0.5 text-lg font-semibold text-white truncate">
                    光影工坊 · 数字工作室
                  </h3>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#0B0B0D] transition-transform duration-300 group-hover:rotate-12">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed">
                温润米白画布搭配 OGL 暖光着色器、滚读逐词点亮宣言、横向胶片画廊与瑞士网格手风琴。
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-300">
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
            <div className="relative h-[240px] w-full overflow-hidden bg-[#090A0F] p-4 flex flex-col justify-between">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-65"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 75% 15%, rgba(56,189,248,0.22), transparent 55%), linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
                  backgroundSize: "100% 100%, 30px 30px, 30px 30px",
                }}
              />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="rounded-full bg-sky-400/20 border border-sky-400/35 px-2.5 py-1 text-[11px] font-semibold text-sky-200">
                  现代 SaaS 旗舰
                </span>
                <span className="rounded-full border border-white/15 bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                  02 · SAAS
                </span>
              </div>

              {/* Crisp Mini Interactive-Look Dashboard Mockup (Pure CSS/JSX) */}
              <div className="relative z-10 my-2 rounded-xl border border-white/10 bg-[#0D1018]/90 p-2.5 shadow-xl transition-transform duration-500 group-hover:scale-[1.02]">
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-2 text-[10px]">
                  <div className="flex items-center gap-1.5 font-mono text-slate-300 truncate">
                    <Terminal className="h-3 w-3 text-sky-400 shrink-0" />
                    <span className="truncate">NEXUS-OS // 边缘编排</span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300 shrink-0">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    12.4ms
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  <div className="rounded-lg border border-sky-400/25 bg-sky-400/[0.07] p-1.5">
                    <div className="text-[9px] text-slate-400">信号采集</div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-white">
                      1,428/s
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.07] bg-white/[0.025] p-1.5">
                    <div className="text-[9px] text-slate-400">智能编排</div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-sky-300">
                      99.98%
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.07] bg-white/[0.025] p-1.5">
                    <div className="text-[9px] text-slate-400">极速交付</div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-emerald-300">
                      34 节点
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] tracking-widest text-sky-300/90 uppercase">
                    NEXUS OS
                  </div>
                  <h3 className="mt-0.5 text-lg font-semibold text-white truncate">
                    星枢 OS · 研发操作系统
                  </h3>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-white transition-all duration-300 group-hover:bg-sky-400 group-hover:text-[#08090C] group-hover:rotate-12">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed">
                暗曜建筑透视光束网格、随滚动展平的 3D 工作台、真实交互工作流看板与微光 Bento 矩阵。
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-300">
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  真代码交互看板
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  微光 Bento 矩阵
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  弹簧定价切换
                </span>
              </div>
            </div>
          </Link>

          {/* Card 3: 3D Hardware Product Launch Flagship (Pure CSS/SVG Industrial Preview, ZERO WebGL) */}
          <Link
            href="/templates/product-3d"
            data-cursor-label="沉浸预览"
            className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#11131A] transition-all duration-500 hover:border-orange-400/45 hover:-translate-y-1"
          >
            <div className="relative h-[240px] w-full overflow-hidden bg-[#070709] p-4 flex flex-col justify-between">
              {/* Studio radial rim lighting & subtle Swiss coordinate grid */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 50% 48%, rgba(249,115,22,0.22), transparent 58%), radial-gradient(circle at 80% 20%, rgba(229,231,235,0.12), transparent 45%)",
                }}
              />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="rounded-full bg-orange-500/20 border border-orange-400/40 px-2.5 py-1 text-[11px] font-semibold text-orange-200">
                  3D 硬件旗舰
                </span>
                <span className="rounded-full border border-white/15 bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                  03 · 3D HARDWARE
                </span>
              </div>

              {/* Crisp CSS/SVG CNC Titanium Acoustic Monolith Visual */}
              <div className="relative z-10 my-1 flex items-center justify-center">
                <div className="relative flex h-[112px] w-[112px] items-center justify-center transition-transform duration-700 ease-out group-hover:scale-105 group-hover:rotate-6">
                  <div className="absolute inset-0 rounded-full border border-white/10 bg-gradient-to-br from-zinc-700/35 via-zinc-900/80 to-black shadow-[0_12px_32px_rgba(0,0,0,0.85)]" />
                  <div className="absolute inset-2.5 rounded-full border border-zinc-400/30 bg-gradient-to-tr from-zinc-900 via-zinc-700/40 to-zinc-300/20" />
                  <div className="absolute inset-5 rounded-full border-2 border-orange-500/80 shadow-[0_0_24px_rgba(249,115,22,0.45)]" />
                  <div className="absolute inset-8 rounded-full border border-white/20 bg-[#0A0A0D]" />
                  <div className="h-3.5 w-3.5 rounded-full bg-orange-400 shadow-[0_0_14px_rgba(249,115,22,0.95)]" />
                </div>
                <div className="ml-4 hidden sm:flex lg:hidden flex-col gap-1.5 font-mono text-[10px] text-zinc-400">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
                    <span className="text-zinc-200">CNC 钛金属机身</span>
                  </div>
                  <div>THD &lt; 0.002%</div>
                  <div>384kHz / 32-bit</div>
                  <div className="flex items-center gap-1 pt-0.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 ring-1 ring-white/30" />
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-800 ring-1 ring-white/25" />
                    <span className="h-2.5 w-2.5 rounded-full bg-orange-500 ring-1 ring-orange-300/50" />
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] tracking-widest text-orange-300/90 uppercase">
                    AURA ONE
                  </div>
                  <h3 className="mt-0.5 text-lg font-semibold text-white truncate">
                    声律实验室 · 声学硬件
                  </h3>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-white transition-all duration-300 group-hover:bg-orange-500 group-hover:text-white group-hover:rotate-12">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed">
                博朗工业美学暗黑展台，内置可拖拽 Three.js 钛金属声学圆柱、三色材质实时切换与精密工程仪表。
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-300">
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  Three.js 3D 展台
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  材质实时切换
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  三层工艺拆解
                </span>
              </div>
            </div>
          </Link>

          {/* Card 4: Cultural Magazine & Editorial Flagship */}
          <Link
            href="/templates/editorial"
            data-cursor-label="沉浸预览"
            className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#11131A] transition-all duration-500 hover:border-amber-600/50 hover:-translate-y-1"
          >
            <div className="relative h-[240px] w-full overflow-hidden bg-[#FAF8F4]">
              <img
                src={assetPath("/assets/templates/editorial-01.png")}
                alt="器物志 / MONOGRAPH 文化杂志旗舰模板预览"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141413]/88 via-[#141413]/25 to-transparent" />
              <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#FAF8F4]/95 px-2.5 py-1 text-[11px] font-semibold text-[#141413] shadow-sm">
                  文化杂志旗舰
                </span>
                <span className="rounded-full border border-white/20 bg-black/50 px-2 py-0.5 font-mono text-[10px] text-white backdrop-blur-md">
                  04 · EDITORIAL
                </span>
              </div>
              <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] tracking-widest text-amber-200/90 uppercase">
                    MONOGRAPH · NO.14
                  </div>
                  <h3 className="mt-0.5 text-lg font-semibold text-white truncate">
                    器物志 · 文化特辑画报
                  </h3>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FAF8F4] text-[#141413] transition-transform duration-300 group-hover:rotate-12">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed">
                Kinfolk 级宣纸暖白与赤陶棕排版，内置随滚逐词点亮的长篇随笔、双栏摄影画报赏析与典藏目录。
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-300">
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  纸本叙事排版
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  画报灯箱赏析
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  5 大可开关区块
                </span>
              </div>
            </div>
          </Link>

          {/* Card 5: Spatial Architecture & Real Estate Flagship */}
          <Link
            href="/templates/architecture"
            data-cursor-label="沉浸预览"
            className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#11131A] transition-all duration-500 hover:border-stone-400/45 hover:-translate-y-1"
          >
            <div className="relative h-[240px] w-full overflow-hidden bg-[#ECEAE4]">
              <img
                src={assetPath("/assets/templates/arch-01.png")}
                alt="筑境空间 / KOMA ARCHITECTS 建筑空间旗舰模板预览"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#18181B]/88 via-[#18181B]/25 to-transparent" />
              <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#ECEAE4]/95 px-2.5 py-1 text-[11px] font-semibold text-[#18181B] shadow-sm">
                  建筑空间旗舰
                </span>
                <span className="rounded-full border border-white/20 bg-black/50 px-2 py-0.5 font-mono text-[10px] text-white backdrop-blur-md">
                  05 · ARCHITECTURE
                </span>
              </div>
              <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] tracking-widest text-stone-300 uppercase">
                    KOMA ARCHITECTS
                  </div>
                  <h3 className="mt-0.5 text-lg font-semibold text-white truncate">
                    筑境空间 · 建筑事务所
                  </h3>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ECEAE4] text-[#18181B] transition-transform duration-300 group-hover:rotate-12">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed">
                清水混凝土与雪松原木瑞士网格美学，内置视口随滚展开、三层 SVG 建筑平面图交互切换与结构明细。
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-300">
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  三层平面图切换
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  标高坐标网格
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  材质体系卡
                </span>
              </div>
            </div>
          </Link>

          {/* Card 6: Film Premiere & Brand Cinema Flagship */}
          <Link
            href="/templates/cinematic"
            data-cursor-label="沉浸预览"
            className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#11131A] transition-all duration-500 hover:border-yellow-400/45 hover:-translate-y-1"
          >
            <div className="relative h-[240px] w-full overflow-hidden bg-[#050507]">
              <img
                src={assetPath("/assets/templates/cinema-01.png")}
                alt="暗房影业 / NOCTURNE FILMS 电影首映旗舰模板预览"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              {/* Subtle 2.39:1 widescreen letterbox bars */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-3.5 bg-black/85"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507]/92 via-[#050507]/30 to-transparent" />
              <div className="absolute top-5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <span className="rounded-full bg-yellow-400/20 border border-yellow-400/40 px-2.5 py-1 text-[11px] font-semibold text-yellow-200 backdrop-blur-md">
                  电影首映旗舰
                </span>
                <span className="rounded-full border border-white/20 bg-black/60 px-2 py-0.5 font-mono text-[10px] text-white backdrop-blur-md">
                  06 · 2.39:1 CINEMA
                </span>
              </div>
              <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] tracking-widest text-yellow-300/90 uppercase">
                    NOCTURNE FILMS
                  </div>
                  <h3 className="mt-0.5 text-lg font-semibold text-white truncate">
                    暗房影业 · 电影首映礼
                  </h3>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-yellow-400 text-[#050507] transition-transform duration-300 group-hover:rotate-12">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed">
                纯黑 2.39:1 宽银幕影院美学，内置 24fps 35mm 胶片颗粒 WebGL 着色器、三幕分镜放映机与首映预约。
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-300">
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  35mm 胶片着色器
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  三幕分镜放映
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  影展演职员表
                </span>
              </div>
            </div>
          </Link>

          {/* Card 7: Luxury Fashion & Couture Flagship */}
          <Link
            href="/templates/fashion"
            data-cursor-label="沉浸预览"
            className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#11131A] transition-all duration-500 hover:border-red-700/50 hover:-translate-y-1"
          >
            <div className="relative h-[240px] w-full overflow-hidden bg-[#FFFFFF]">
              <img
                src={assetPath("/assets/templates/fashion-01.png")}
                alt="素序高定 / ATELIER VERA 高定时装旗舰模板预览"
                className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1C1917]/88 via-[#1C1917]/25 to-transparent" />
              <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#1C1917] shadow-sm">
                  高定时装旗舰
                </span>
                <span className="rounded-full border border-white/20 bg-black/55 px-2 py-0.5 font-mono text-[10px] text-white backdrop-blur-md">
                  07 · FASHION
                </span>
              </div>
              <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] tracking-widest text-red-200/95 uppercase">
                    ATELIER VERA
                  </div>
                  <h3 className="mt-0.5 text-lg font-semibold text-white truncate">
                    素序高定 · 时装屋
                  </h3>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#1C1917] transition-transform duration-300 group-hover:rotate-12">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed">
                极简纯白画廊式高定美学，内置 SS26 / AW26 三季画册切换、单品面料档案抽屉与沙龙试装预约。
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-300">
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  三季画册切换
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  单品档案抽屉
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  织物滚动视差
                </span>
              </div>
            </div>
          </Link>

          {/* Card 8: Contemporary Art Gallery Flagship */}
          <Link
            href="/templates/gallery"
            data-cursor-label="沉浸预览"
            className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#11131A] transition-all duration-500 hover:border-blue-500/50 hover:-translate-y-1"
          >
            <div className="relative h-[240px] w-full overflow-hidden bg-[#F8F8F6]">
              <img
                src={assetPath("/assets/templates/gallery-01.png")}
                alt="白盒美术馆 / KUNSTHALLE 当代艺术展旗舰模板预览"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/88 via-[#0F172A]/25 to-transparent" />
              <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#F8F8F6]/95 px-2.5 py-1 text-[11px] font-semibold text-[#111827] shadow-sm">
                  当代艺术展旗舰
                </span>
                <span className="rounded-full border border-white/20 bg-black/55 px-2 py-0.5 font-mono text-[10px] text-white backdrop-blur-md">
                  08 · GALLERY
                </span>
              </div>
              <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] tracking-widest text-blue-300/95 uppercase">
                    KUNSTHALLE
                  </div>
                  <h3 className="mt-0.5 text-lg font-semibold text-white truncate">
                    白盒美术馆 · 特展
                  </h3>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F8F8F6] text-[#111827] transition-transform duration-300 group-hover:rotate-12">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed">
                瑞士策展网格白盒空间，内置实体白边装裱、三厅交互切换、语音导览波形灯箱与分时预约。
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-300">
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  三厅语音灯箱
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  实体装裱展签
                </span>
                <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5">
                  分时门票预约
                </span>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* 4. Component Lab Teaser Grid (All 16 Components — Lightweight cards, NO WebGL canvases mounted here!) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/[0.06]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-10">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-sky-400">
              MOTION COMPONENT LAB · 16
            </span>
            <h2 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight text-white">
              16 大动效 / Shader 积木一览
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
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
              创意机构
            </Link>
            <Link
              href="/templates/saas"
              className="hover:text-white transition-colors"
            >
              现代 SaaS
            </Link>
            <Link
              href="/templates/product-3d"
              className="hover:text-white transition-colors"
            >
              3D 硬件
            </Link>
            <Link
              href="/templates/editorial"
              className="hover:text-white transition-colors"
            >
              文化杂志
            </Link>
            <Link
              href="/templates/architecture"
              className="hover:text-white transition-colors"
            >
              建筑空间
            </Link>
            <Link
              href="/templates/cinematic"
              className="hover:text-white transition-colors"
            >
              电影首映
            </Link>
            <Link
              href="/templates/fashion"
              className="hover:text-white transition-colors"
            >
              高定时装
            </Link>
            <Link
              href="/templates/gallery"
              className="hover:text-white transition-colors"
            >
              当代艺术展
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
