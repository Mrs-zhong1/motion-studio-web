"use client";

import React, { useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  Activity,
  ArrowRight,
  ChevronRight,
  Command,
  GitPullRequest,
  Layers,
  Shield,
  Sparkles,
  Terminal,
} from "lucide-react";
import { CjkSplitText } from "@/lib/motion";
import type { TemplateConfig } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { DEFAULT_SAAS_CONFIG, hexToRgbString } from "./config";
import { HeroBeamCanvas } from "./HeroBeamCanvas";
import { WorkflowWorkspace } from "./WorkflowWorkspace";
import { BentoMatrix } from "./BentoMatrix";
import { PricingSection } from "./PricingSection";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface SaasTemplateProps {
  config?: Partial<TemplateConfig>;
  /** When true, avoids fixed positioning quirks inside embedded preview containers */
  embedded?: boolean;
}

export function SaasTemplate({ config, embedded = false }: SaasTemplateProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const stageCardRef = useRef<HTMLDivElement | null>(null);

  const merged: TemplateConfig = useMemo(() => {
    return {
      ...DEFAULT_SAAS_CONFIG,
      ...config,
      enabledSections: {
        ...DEFAULT_SAAS_CONFIG.enabledSections,
        ...(config?.enabledSections ?? {}),
      },
    };
  }, [config]);

  const accentRgb = useMemo(
    () => hexToRgbString(merged.accentColor),
    [merged.accentColor]
  );

  const safeSpeed = Math.max(0.4, Math.min(merged.motionSpeed || 1, 2.5));
  const showHero = merged.enabledSections.hero !== false;
  const showWorkflow = merged.enabledSections.workflow !== false;
  const showBento = merged.enabledSections.bento !== false;
  const showPricing = merged.enabledSections.pricing !== false;
  const showCta = merged.enabledSections.cta !== false;

  // All ScrollTriggers live strictly inside useGSAP({ scope: containerRef }) for clean unmount.
  // stageCardRef is a plain DOM element (never animated by Motion) so GSAP exclusively owns its transform.
  useGSAP(
    () => {
      if (!showHero || !stageWrapperRef.current || !stageCardRef.current) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced) {
        gsap.set(stageCardRef.current, {
          rotateX: 0,
          scale: 1,
          y: 0,
          opacity: 1,
        });
        return;
      }

      gsap.fromTo(
        stageCardRef.current,
        {
          rotateX: 15,
          scale: 0.94,
          y: 26,
          transformOrigin: "50% 100%",
        },
        {
          rotateX: 0,
          scale: 1,
          y: 0,
          ease: "none",
          scrollTrigger: {
            trigger: stageWrapperRef.current,
            start: "top 86%",
            end: "top 24%",
            scrub: 0.7 / safeSpeed,
          },
        }
      );
    },
    {
      scope: containerRef,
      dependencies: [showHero, safeSpeed],
      revertOnUpdate: true,
    }
  );

  const navItems = useMemo(() => {
    const items: { href: string; label: string }[] = [];
    if (showWorkflow) items.push({ href: "#workflow", label: "工作流" });
    if (showBento) items.push({ href: "#bento", label: "核心矩阵" });
    if (showPricing) items.push({ href: "#pricing", label: "订阅方案" });
    return items;
  }, [showWorkflow, showBento, showPricing]);

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-full overflow-x-clip bg-[#090A0F] text-[#F1F5F9] selection:bg-[rgba(var(--saas-accent-rgb),0.28)] selection:text-white"
      style={
        {
          "--saas-accent": merged.accentColor,
          "--saas-accent-rgb": accentRgb,
        } as React.CSSProperties
      }
    >
      {/* Architectural Top Navbar */}
      <header
        className={cn(
          "z-30 w-full border-b border-white/[0.08] bg-[#090A0F]/80 backdrop-blur-md",
          embedded ? "relative" : "sticky top-12"
        )}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="#hero"
            className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-slate-100 shrink-0"
          >
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[rgba(var(--saas-accent-rgb),0.45)] bg-[rgba(var(--saas-accent-rgb),0.14)]"
              aria-hidden="true"
            >
              <Layers className="h-3.5 w-3.5 text-[var(--saas-accent)]" />
            </span>
            <span className="text-sm sm:text-base">{merged.brandName}</span>
            <span className="hidden sm:inline-block rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
              v4.2
            </span>
          </a>

          <nav
            aria-label="主导航"
            className="hidden md:flex items-center gap-7 text-sm text-slate-400"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-slate-100 transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={showCta ? "#cta" : "#pricing"}
              data-cursor-magnetic
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--saas-accent)] px-3.5 py-1.5 text-xs sm:text-sm font-medium text-[#06080D] hover:brightness-110 transition-all shadow-[0_0_24px_rgba(var(--saas-accent-rgb),0.28)]"
            >
              <span>{merged.ctaText}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Section 1: Hero + 3D Perspective Product Stage */}
      {showHero && (
        <section
          id="hero"
          className="relative overflow-hidden pt-16 sm:pt-24 pb-20 sm:pb-28 px-4 sm:px-6 lg:px-8"
        >
          {/* Viewport-guarded architectural beam & perspective grid */}
          <HeroBeamCanvas
            accentColor={merged.accentColor}
            motionSpeed={safeSpeed}
            enabled={merged.enableWebGL}
          />

          <div className="relative z-10 mx-auto max-w-6xl">
            {/* Hero Copy */}
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.03] px-3.5 py-1 text-xs text-slate-300 backdrop-blur-sm mb-6">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--saas-accent)] animate-pulse" />
                <span className="font-mono tracking-wide">
                  NEXUS OS 4.2 · 亚毫秒级 AI 研发编排引擎上线
                </span>
              </div>

              <CjkSplitText
                as="h1"
                text={merged.heroTitle}
                mode="mask-lines"
                duration={0.85 / safeSpeed}
                stagger={0.035 / safeSpeed}
                className="text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-slate-100 leading-[1.15]"
              />

              <p className="mx-auto mt-6 max-w-2xl text-sm sm:text-lg text-slate-400 leading-relaxed">
                {merged.heroSubtitle}
              </p>

              {/* Magnetic Primary CTA + Secondary Action */}
              <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
                <a
                  href={showCta ? "#cta" : "#workflow"}
                  data-cursor-magnetic
                  data-cursor-label="立即体验"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--saas-accent)] px-6 py-3 text-sm sm:text-base font-medium text-[#06080D] hover:brightness-110 transition-all shadow-[0_10px_36px_rgba(var(--saas-accent-rgb),0.32)]"
                >
                  <span>{merged.ctaText}</span>
                  <ArrowRight className="h-4 w-4" />
                </a>

                <a
                  href={showWorkflow ? "#workflow" : "#bento"}
                  data-cursor-magnetic
                  className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.03] px-5 py-3 text-sm sm:text-base font-medium text-slate-200 hover:bg-white/[0.07] hover:border-white/[0.2] transition-colors"
                >
                  <Command className="h-4 w-4 text-[var(--saas-accent)]" />
                  <span>探索交互工作台</span>
                </a>
              </div>
            </div>

            {/* 3D Perspective Tilted Live Product Preview Stage (Flattens smoothly on scroll via GSAP) */}
            <div
              ref={stageWrapperRef}
              className="mt-14 sm:mt-20 [perspective:1400px]"
            >
              <div
                ref={stageCardRef}
                className="relative mx-auto max-w-5xl rounded-2xl border border-white/[0.11] bg-[#0C0E16]/95 shadow-[0_32px_100px_rgba(0,0,0,0.72)] overflow-hidden will-change-transform"
              >
                {/* Top metallic highlight hairline */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-10 top-0 h-px"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent, rgba(var(--saas-accent-rgb), 0.75), transparent)",
                  }}
                />

                {/* Window Chrome */}
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="ml-2 font-mono text-[11px] text-slate-400 truncate">
                      {merged.brandName} · Production Cluster (ap-east-1)
                    </span>
                  </div>
                  <div className="hidden sm:flex items-center gap-3 font-mono text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5 text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      99.99% SLA
                    </span>
                    <span>P99 11.4ms</span>
                  </div>
                </div>

                {/* Live Product Dashboard Interior */}
                <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-white/[0.07]">
                  {/* Left Sidebar */}
                  <div className="md:col-span-3 p-4 space-y-1.5 bg-[#0A0C12]">
                    <div className="px-2.5 py-1 text-[10px] font-mono tracking-widest text-slate-500">
                      WORKSPACES
                    </div>
                    {[
                      { label: "实时信号流", count: "18", active: true },
                      { label: "AI 编排管线", count: "6", active: false },
                      { label: "边缘金丝雀", count: "38", active: false },
                      { label: "安全审计日志", count: "0", active: false },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className={cn(
                          "flex items-center justify-between rounded-lg px-2.5 py-2 text-xs",
                          row.active
                            ? "bg-[rgba(var(--saas-accent-rgb),0.14)] text-slate-100 border border-[rgba(var(--saas-accent-rgb),0.28)]"
                            : "text-slate-400"
                        )}
                      >
                        <span>{row.label}</span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {row.count}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Center Telemetry & Active Deployments */}
                  <div className="md:col-span-9 p-4 sm:p-5 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>活跃智能体</span>
                          <Sparkles className="h-3.5 w-3.5 text-[var(--saas-accent)]" />
                        </div>
                        <div className="mt-1.5 font-mono text-xl font-semibold text-slate-100 tabular-nums">
                          14 <span className="text-xs text-emerald-400">+3</span>
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>今日合并 PR</span>
                          <GitPullRequest className="h-3.5 w-3.5 text-[var(--saas-accent)]" />
                        </div>
                        <div className="mt-1.5 font-mono text-xl font-semibold text-slate-100 tabular-nums">
                          128 <span className="text-xs text-slate-400">/ 130</span>
                        </div>
                      </div>
                      <div className="col-span-2 sm:col-span-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>零信任拦截</span>
                          <Shield className="h-3.5 w-3.5 text-emerald-400" />
                        </div>
                        <div className="mt-1.5 font-mono text-xl font-semibold text-slate-100 tabular-nums">
                          100%
                        </div>
                      </div>
                    </div>

                    {/* Live Stream Preview */}
                    <div className="rounded-xl border border-white/[0.07] bg-[#080A10] p-3.5 font-mono text-xs space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 pb-1.5 border-b border-white/[0.06]">
                        <span className="inline-flex items-center gap-1.5">
                          <Terminal className="h-3.5 w-3.5 text-[var(--saas-accent)]" />
                          ORCHESTRATOR LIVE STREAM
                        </span>
                        <span className="inline-flex items-center gap-1 text-[var(--saas-accent)]">
                          <Activity className="h-3 w-3" />
                          SYNCED
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-slate-300">
                        <span className="truncate">
                          [09:34:12] agent/netops 校验 42 项边缘路由规则通过
                        </span>
                        <span className="shrink-0 text-emerald-400">1.2ms</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-slate-300">
                        <span className="truncate">
                          [09:34:14] deploy/canary 切流 5% → 亚太 12 个节点零报错
                        </span>
                        <span className="shrink-0 text-[var(--saas-accent)]">
                          LIVE
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-slate-400">
                        <span className="truncate">
                          [09:34:15] crdt/sync 28 位协作者状态哈希一致
                        </span>
                        <span className="shrink-0 text-slate-500">0.8ms</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 2: Interactive 3-Step Workflow + Live Dashboard */}
      {showWorkflow && <WorkflowWorkspace motionSpeed={safeSpeed} />}

      {/* Section 3: Asymmetric 6-Cell Architectural Bento Matrix */}
      {showBento && <BentoMatrix />}

      {/* Section 4: 3-Tier Pricing with Spring Toggle */}
      {showPricing && (
        <PricingSection motionSpeed={safeSpeed} ctaText={merged.ctaText} />
      )}

      {/* Section 5: Minimalist High-Contrast Closing CTA + Architectural Footer */}
      {showCta && (
        <section
          id="cta"
          className="relative border-t border-white/[0.08] pt-20 sm:pt-28 pb-12 px-4 sm:px-6 lg:px-8 overflow-hidden"
        >
          {/* Ambient radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-72"
            style={{
              background:
                "radial-gradient(ellipse 60% 70% at 50% 0%, rgba(var(--saas-accent-rgb), 0.16), transparent 72%)",
            }}
          />

          <div className="relative z-10 mx-auto max-w-6xl">
            <div className="rounded-3xl border border-white/[0.1] bg-[#0C0F17]/90 px-6 py-14 sm:px-12 sm:py-16 text-center shadow-[0_24px_80px_rgba(0,0,0,0.5)]">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-slate-300 mb-5">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--saas-accent)]" />
                <span>READY IN 30 SECONDS</span>
              </div>

              <h2 className="mx-auto max-w-2xl text-2xl sm:text-4xl font-semibold tracking-tight text-slate-100 leading-tight">
                让下一代研发团队，
                <br className="hidden sm:inline" />
                在 {merged.brandName} 上极速运转
              </h2>

              <p className="mx-auto mt-4 max-w-xl text-sm sm:text-base text-slate-400">
                无需繁琐迁移脚本。连接代码仓库后 30 秒即可生成实时信号看板与边缘部署管线。
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <a
                  href="#hero"
                  data-cursor-magnetic
                  data-cursor-label="开始部署"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--saas-accent)] px-6 py-3 text-sm sm:text-base font-medium text-[#06080D] hover:brightness-110 transition-all shadow-[0_10px_36px_rgba(var(--saas-accent-rgb),0.3)]"
                >
                  <span>{merged.ctaText}</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#pricing"
                  data-cursor-magnetic
                  className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.03] px-5 py-3 text-sm sm:text-base font-medium text-slate-200 hover:bg-white/[0.07] transition-colors"
                >
                  <span>查看企业合规方案</span>
                </a>
              </div>
            </div>

            {/* Clean Architectural Footer */}
            <footer className="mt-14 pt-8 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
              <div className="flex items-center gap-2.5 text-slate-300">
                <Layers className="h-4 w-4 text-[var(--saas-accent)]" />
                <span className="font-medium">{merged.brandName}</span>
                <span className="text-slate-600">·</span>
                <span className="font-mono text-slate-500">
                  NEXUS OS ARCHITECTURE
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-5 font-mono">
                <a href="#hero" className="hover:text-slate-200 transition-colors">
                  概览
                </a>
                {showWorkflow && (
                  <a
                    href="#workflow"
                    className="hover:text-slate-200 transition-colors"
                  >
                    工作流
                  </a>
                )}
                {showBento && (
                  <a
                    href="#bento"
                    className="hover:text-slate-200 transition-colors"
                  >
                    能力矩阵
                  </a>
                )}
                {showPricing && (
                  <a
                    href="#pricing"
                    className="hover:text-slate-200 transition-colors"
                  >
                    价格
                  </a>
                )}
              </div>

              <div className="font-mono text-[11px] text-slate-500">
                © {new Date().getFullYear()} {merged.brandName}
              </div>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
