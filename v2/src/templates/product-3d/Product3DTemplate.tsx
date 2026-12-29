"use client";

import React, { useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  Cpu,
  Disc,
  Layers,
  Radio,
  Sliders,
} from "lucide-react";
import { CjkSplitText } from "@/lib/motion";
import type { TemplateConfig } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  CRAFT_LAYERS,
  DEFAULT_PRODUCT3D_CONFIG,
  ENGINEERING_SPECS,
  PRODUCT_FINISHES,
  hexToRgbString,
} from "./config";
import type { ProductFinish } from "./config";
import { Product3DStage } from "./Product3DStage";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface Product3DTemplateProps {
  config?: Partial<TemplateConfig>;
  /** When true, avoids fixed/sticky quirks inside embedded preview containers */
  embedded?: boolean;
}

export function Product3DTemplate({
  config,
  embedded = false,
}: Product3DTemplateProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const specsSectionRef = useRef<HTMLElement | null>(null);

  const [finish, setFinish] = useState<ProductFinish>("titanium");
  const [activeLayerId, setActiveLayerId] = useState<string>(CRAFT_LAYERS[0].id);
  const [reserved, setReserved] = useState(false);

  const merged: TemplateConfig = useMemo(() => {
    return {
      ...DEFAULT_PRODUCT3D_CONFIG,
      ...config,
      enabledSections: {
        ...DEFAULT_PRODUCT3D_CONFIG.enabledSections,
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
  const showCraft = merged.enabledSections.craft !== false;
  const showSpecs = merged.enabledSections.specs !== false;
  const showCta = merged.enabledSections.cta !== false;

  const activeFinish = useMemo(
    () => PRODUCT_FINISHES.find((f) => f.id === finish) ?? PRODUCT_FINISHES[0],
    [finish]
  );

  const activeLayer = useMemo(
    () => CRAFT_LAYERS.find((l) => l.id === activeLayerId) ?? CRAFT_LAYERS[0],
    [activeLayerId]
  );

  const activeLayerIndex = useMemo(
    () => CRAFT_LAYERS.findIndex((l) => l.id === activeLayer.id),
    [activeLayer.id]
  );

  // Scroll-triggered engineering progress gauges — strictly GSAP on plain DOM nodes (never touched by Motion)
  useGSAP(
    () => {
      if (!showSpecs || !specsSectionRef.current) return;

      const fills = specsSectionRef.current.querySelectorAll<HTMLElement>(
        "[data-spec-fill]"
      );
      const cards = specsSectionRef.current.querySelectorAll<HTMLElement>(
        "[data-spec-card]"
      );
      if (!fills.length) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced) {
        fills.forEach((bar) => {
          const pct = Number(bar.dataset.targetPercent || "90");
          gsap.set(bar, { scaleX: pct / 100 });
        });
        gsap.set(cards, { opacity: 1, y: 0 });
        return;
      }

      gsap.fromTo(
        cards,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.65 / safeSpeed,
          stagger: 0.06 / safeSpeed,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: specsSectionRef.current,
            start: "top 82%",
            once: true,
          },
        }
      );

      fills.forEach((bar, idx) => {
        const pct = Number(bar.dataset.targetPercent || "90");
        gsap.fromTo(
          bar,
          { scaleX: 0 },
          {
            scaleX: Math.max(0.05, Math.min(pct / 100, 1)),
            duration: 1.05 / safeSpeed,
            delay: (idx * 0.07) / safeSpeed,
            ease: "power4.out",
            scrollTrigger: {
              trigger: specsSectionRef.current,
              start: "top 78%",
              once: true,
            },
          }
        );
      });
    },
    {
      scope: containerRef,
      dependencies: [showSpecs, safeSpeed],
      revertOnUpdate: true,
    }
  );

  const navItems = useMemo(() => {
    const items: { href: string; label: string }[] = [];
    if (showCraft) items.push({ href: "#p3d-craft", label: "声学解构" });
    if (showSpecs) items.push({ href: "#p3d-specs", label: "工程规格" });
    if (showCta) items.push({ href: "#p3d-cta", label: "限量预订" });
    return items;
  }, [showCraft, showSpecs, showCta]);

  return (
    <div
      ref={containerRef}
      style={
        {
          "--p3d-accent": merged.accentColor,
          "--p3d-accent-rgb": accentRgb,
        } as React.CSSProperties
      }
      className="relative min-h-screen w-full overflow-x-clip bg-[#070709] text-[#E5E7EB] antialiased selection:bg-[rgba(var(--p3d-accent-rgb),0.28)] selection:text-white"
    >
      {/* Subtle Swiss micro-dot engineering background grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(229,231,235,0.22) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Precision Industrial Navbar */}
      <header
        className={cn(
          "z-30 w-full border-b border-white/[0.08] bg-[#070709]/85 backdrop-blur-xl",
          embedded ? "relative" : "sticky top-12"
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/[0.03]"
              aria-hidden="true"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: merged.accentColor,
                  boxShadow: `0 0 12px rgba(${accentRgb}, 0.8)`,
                }}
              />
            </span>
            <span className="truncate font-mono text-xs font-semibold tracking-[0.16em] text-[#E5E7EB] uppercase sm:text-sm">
              {merged.brandName}
            </span>
          </div>

          <nav
            aria-label="页面导航"
            className="hidden items-center gap-7 md:flex"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="font-mono text-xs tracking-[0.14em] text-zinc-400 transition-colors hover:text-[#E5E7EB]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {showCta ? (
            <a
              href="#p3d-cta"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 font-mono text-xs tracking-[0.08em] text-[#E5E7EB] transition-colors hover:border-[var(--p3d-accent)] hover:text-white"
            >
              <span>{merged.ctaText}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--p3d-accent)]" />
            </a>
          ) : (
            <span className="font-mono text-[11px] tracking-[0.18em] text-zinc-500 uppercase">
              REV 4.2
            </span>
          )}
        </div>
      </header>

      <main className="relative z-10">
        {/* SECTION 1: HERO WITH LIVE INTERACTIVE 3D STAGE */}
        {showHero && (
          <section
            id="p3d-hero"
            className="relative border-b border-white/[0.08] py-12 sm:py-16 lg:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
              <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
                {/* Left Editorial Hardware Column */}
                <div className="min-w-0 lg:col-span-6">
                  <div className="mb-6 inline-flex flex-wrap items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 font-mono text-[11px] tracking-[0.16em] text-zinc-300 uppercase">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: merged.accentColor }}
                    />
                    <span>MODEL AURA-01</span>
                    <span className="text-zinc-600">/</span>
                    <span className="text-zinc-400">CNC TITANIUM ACOUSTICS</span>
                  </div>

                  <CjkSplitText
                    as="h1"
                    text={merged.heroTitle}
                    mode="mask-lines"
                    duration={0.85 / safeSpeed}
                    stagger={0.045 / safeSpeed}
                    className="font-display text-3xl font-semibold leading-[1.14] tracking-[-0.03em] text-[#F3F4F6] sm:text-5xl lg:text-[3.5rem]"
                  />

                  <p className="mt-6 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                    {merged.heroSubtitle}
                  </p>

                  {/* Live Finish Switcher Pills (Motion layoutId active pill) */}
                  <div className="mt-8">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] tracking-[0.18em] text-zinc-500 uppercase">
                        SURFACE FINISH · 实时材质切换
                      </span>
                      <span className="font-mono text-[11px] tracking-[0.14em] text-zinc-400">
                        {activeFinish.en}
                      </span>
                    </div>

                    <div
                      role="radiogroup"
                      aria-label="外观材质切换"
                      className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#0d0e13] p-1.5"
                    >
                      {PRODUCT_FINISHES.map((option) => {
                        const isSelected = option.id === finish;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => setFinish(option.id)}
                            className={cn(
                              "relative inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm",
                              isSelected
                                ? "text-white"
                                : "text-zinc-400 hover:text-zinc-200"
                            )}
                          >
                            {isSelected && (
                              <motion.span
                                layoutId="p3d-finish-pill"
                                transition={{
                                  type: "spring",
                                  stiffness: 420 * safeSpeed,
                                  damping: 32,
                                }}
                                className="absolute inset-0 rounded-xl border border-white/15 bg-white/[0.09]"
                              />
                            )}
                            <span
                              className="relative z-10 h-3 w-3 shrink-0 rounded-full border border-white/30"
                              style={{
                                backgroundColor:
                                  option.id === "orange"
                                    ? merged.accentColor
                                    : option.swatch,
                              }}
                            />
                            <span className="relative z-10 whitespace-nowrap">
                              {option.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Primary Action + Quick Telemetry */}
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <a
                      href={showCta ? "#p3d-cta" : "#p3d-craft"}
                      className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-[#070709] transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
                      style={{
                        backgroundColor: merged.accentColor,
                        boxShadow: `0 10px 32px -8px rgba(${accentRgb}, 0.65)`,
                      }}
                    >
                      <span>{merged.ctaText}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </a>

                    {showCraft && (
                      <a
                        href="#p3d-craft"
                        className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-5 py-3 font-mono text-xs tracking-[0.12em] text-zinc-300 transition-colors hover:border-white/30 hover:text-white"
                      >
                        <Layers className="h-3.5 w-3.5 text-zinc-400" />
                        <span>探索三层声学架构</span>
                      </a>
                    )}
                  </div>

                  {/* Swiss Micro-Telemetry Strip */}
                  <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/[0.08] pt-6">
                    <div>
                      <div className="font-mono text-[10px] tracking-[0.16em] text-zinc-500 uppercase">
                        CNC 公差
                      </div>
                      <div className="mt-1 font-mono text-base font-semibold text-[#E5E7EB] sm:text-lg">
                        ±0.008<span className="ml-0.5 text-xs text-zinc-400">mm</span>
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] tracking-[0.16em] text-zinc-500 uppercase">
                        空间延迟
                      </div>
                      <div className="mt-1 font-mono text-base font-semibold text-[#E5E7EB] sm:text-lg">
                        0.42<span className="ml-0.5 text-xs text-zinc-400">ms</span>
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] tracking-[0.16em] text-zinc-500 uppercase">
                        声压峰值
                      </div>
                      <div className="mt-1 font-mono text-base font-semibold text-[#E5E7EB] sm:text-lg">
                        108<span className="ml-0.5 text-xs text-zinc-400">dB</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Interactive 3D Hardware Stage */}
                <div className="min-w-0 lg:col-span-6">
                  <Product3DStage
                    finish={finish}
                    accentColor={merged.accentColor}
                    enableWebGL={merged.enableWebGL}
                    motionSpeed={safeSpeed}
                    className="h-[360px] w-full sm:h-[460px] lg:h-[560px]"
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 2: 3-LAYER ACOUSTIC ENGINEERING BREAKDOWN (Motion layoutId tabs) */}
        {showCraft && (
          <section
            id="p3d-craft"
            className="relative border-b border-white/[0.08] py-16 sm:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div className="max-w-2xl">
                  <div className="font-mono text-[11px] tracking-[0.2em] text-[var(--p3d-accent)] uppercase">
                    02 / ACOUSTIC ARCHITECTURE
                  </div>
                  <h2 className="mt-3 font-display text-2xl font-semibold tracking-[-0.025em] text-[#F3F4F6] sm:text-4xl">
                    三层精密声学解构
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
                    摒弃多余装饰，从五级航空钛刚体外壳到悬浮声学腔体与自研硅片，每一层结构都只为消除失真而存在。
                  </p>
                </div>

                {/* Motion layoutId Layer Switcher Tabs */}
                <div
                  role="tablist"
                  aria-label="声学层级切换"
                  className="flex w-full flex-col gap-1.5 rounded-2xl border border-white/10 bg-[#0d0e13] p-1.5 sm:w-auto sm:flex-row"
                >
                  {CRAFT_LAYERS.map((layer) => {
                    const isActive = layer.id === activeLayer.id;
                    return (
                      <button
                        key={layer.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveLayerId(layer.id)}
                        className={cn(
                          "relative rounded-xl px-4 py-2.5 text-left font-mono text-xs tracking-[0.06em] transition-colors sm:text-center",
                          isActive
                            ? "text-[#070709] font-semibold"
                            : "text-zinc-400 hover:text-zinc-200"
                        )}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="p3d-craft-tab"
                            transition={{
                              type: "spring",
                              stiffness: 400 * safeSpeed,
                              damping: 34,
                            }}
                            className="absolute inset-0 rounded-xl"
                            style={{ backgroundColor: merged.accentColor }}
                          />
                        )}
                        <span className="relative z-10 whitespace-nowrap">
                          {layer.tabLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Exploded Hardware Diagram + Live Layer Specs */}
              <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Left Interactive 3-Layer Exploded Blueprint */}
                <div className="relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0b0c10] p-6 sm:p-8 lg:col-span-5">
                  <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.18em] text-zinc-500 uppercase">
                    <span>EXPLODED SECTION VIEW</span>
                    <span>LAYER {activeLayer.index} / 03</span>
                  </div>

                  {/* Interactive 3-tier stacked acoustic cross-section */}
                  <div className="relative my-8 flex flex-col items-center justify-center gap-4">
                    {CRAFT_LAYERS.map((layer, idx) => {
                      const isSelected = idx === activeLayerIndex;
                      const LayerIcon =
                        idx === 0 ? Disc : idx === 1 ? Radio : Cpu;
                      return (
                        <motion.button
                          key={layer.id}
                          type="button"
                          onClick={() => setActiveLayerId(layer.id)}
                          animate={{
                            y: isSelected ? -2 : 0,
                            scale: isSelected ? 1.02 : 0.97,
                            opacity: isSelected ? 1 : 0.52,
                          }}
                          transition={{
                            duration: 0.35 / safeSpeed,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors",
                            isSelected
                              ? "border-[rgba(var(--p3d-accent-rgb),0.55)] bg-[rgba(var(--p3d-accent-rgb),0.08)]"
                              : "border-white/10 bg-white/[0.02] hover:border-white/20"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={cn(
                                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                                isSelected
                                  ? "border-[var(--p3d-accent)] bg-[rgba(var(--p3d-accent-rgb),0.15)] text-[var(--p3d-accent)]"
                                  : "border-white/10 bg-white/[0.03] text-zinc-400"
                              )}
                            >
                              <LayerIcon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="truncate font-mono text-xs font-semibold text-[#F3F4F6]">
                                {layer.tabLabel}
                              </div>
                              <div className="truncate font-mono text-[10px] tracking-[0.08em] text-zinc-400">
                                {layer.materialTag}
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-xs text-zinc-300">
                            {layer.highlightMetric}
                            <span className="ml-0.5 text-[10px] text-zinc-500">
                              {layer.highlightUnit}
                            </span>
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.08] pt-4 font-mono text-[10px] tracking-[0.14em] text-zinc-500 uppercase">
                    <span>SCALE 1:1.25</span>
                    <span>ISO 2768-fH</span>
                  </div>
                </div>

                {/* Right Live Engineering Readout */}
                <div className="min-w-0 rounded-2xl border border-white/10 bg-[#0b0c10] p-6 sm:p-8 lg:col-span-7">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeLayer.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{
                        duration: 0.28 / safeSpeed,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="flex h-full flex-col justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="font-mono text-[11px] tracking-[0.18em] text-[var(--p3d-accent)] uppercase">
                            {activeLayer.subtitle}
                          </span>
                          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[10px] tracking-[0.12em] text-zinc-300">
                            {activeLayer.materialTag}
                          </span>
                        </div>

                        <h3 className="mt-4 font-display text-xl font-semibold tracking-[-0.02em] text-[#F3F4F6] sm:text-2xl">
                          {activeLayer.title}
                        </h3>

                        <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
                          {activeLayer.description}
                        </p>

                        {/* Key Highlight Metric + 4 Live Spec Cells */}
                        <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="flex flex-col justify-between rounded-xl border border-[rgba(var(--p3d-accent-rgb),0.35)] bg-[rgba(var(--p3d-accent-rgb),0.06)] p-4 sm:col-span-2 sm:flex-row sm:items-end">
                            <div>
                              <div className="font-mono text-[10px] tracking-[0.18em] text-zinc-400 uppercase">
                                KEY BENCHMARK
                              </div>
                              <div className="mt-1 text-sm font-medium text-[#E5E7EB]">
                                {activeLayer.highlightLabel}
                              </div>
                            </div>
                            <div className="mt-2 font-mono text-3xl font-semibold tracking-tight text-white sm:mt-0 sm:text-4xl">
                              {activeLayer.highlightMetric}
                              <span
                                className="ml-1 text-sm font-medium"
                                style={{ color: merged.accentColor }}
                              >
                                {activeLayer.highlightUnit}
                              </span>
                            </div>
                          </div>

                          {activeLayer.specs.map((spec) => (
                            <div
                              key={spec.label}
                              className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4"
                            >
                              <div className="font-mono text-[11px] text-zinc-500">
                                {spec.label}
                              </div>
                              <div className="mt-1.5 font-mono text-sm font-semibold text-[#F3F4F6]">
                                {spec.value}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-6 flex items-start gap-2.5 border-t border-white/[0.08] pt-5 text-xs leading-relaxed text-zinc-400">
                        <Sliders className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--p3d-accent)]" />
                        <span>{activeLayer.callout}</span>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 3: PRECISION SWISS ENGINEERING SPECIFICATION GRID (GSAP ScrollTrigger gauges) */}
        {showSpecs && (
          <section
            id="p3d-specs"
            ref={specsSectionRef}
            className="relative border-b border-white/[0.08] py-16 sm:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <div className="font-mono text-[11px] tracking-[0.2em] text-[var(--p3d-accent)] uppercase">
                    03 / SWISS TELEMETRY MATRIX
                  </div>
                  <h2 className="mt-3 font-display text-2xl font-semibold tracking-[-0.025em] text-[#F3F4F6] sm:text-4xl">
                    精密声学与工程规格矩阵
                  </h2>
                </div>
                <p className="max-w-md font-mono text-xs leading-relaxed text-zinc-400">
                  每台 AURA ONE 出厂前均于消声室完成 72 点近场激光扫频与三坐标公差标定，随箱附独立签名测试报告。
                </p>
              </div>

              {/* Swiss Hairline Grid */}
              <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
                {ENGINEERING_SPECS.map((spec) => (
                  <div
                    key={spec.id}
                    data-spec-card
                    className="flex flex-col justify-between bg-[#090a0e] p-6 sm:p-7"
                  >
                    <div>
                      <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.18em] text-zinc-500 uppercase">
                        <span>{spec.code}</span>
                        <span>{spec.percent}% INDEX</span>
                      </div>

                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span className="font-mono text-3xl font-semibold tracking-tight text-[#F3F4F6] sm:text-4xl">
                          {spec.value}
                        </span>
                        <span
                          className="font-mono text-sm font-medium"
                          style={{ color: merged.accentColor }}
                        >
                          {spec.unit}
                        </span>
                      </div>

                      <div className="mt-2 text-sm font-medium text-[#E5E7EB]">
                        {spec.label}
                      </div>
                      <div className="font-mono text-[10px] tracking-[0.14em] text-zinc-500 uppercase">
                        {spec.en}
                      </div>
                    </div>

                    {/* GSAP-owned Precision Gauge Track */}
                    <div className="mt-6">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          data-spec-fill
                          data-target-percent={spec.percent}
                          className="h-full w-full origin-left rounded-full will-change-transform"
                          style={{
                            backgroundColor: merged.accentColor,
                            boxShadow: `0 0 14px rgba(${accentRgb}, 0.55)`,
                          }}
                        />
                      </div>

                      {/* Swiss Ruler Ticks */}
                      <div
                        aria-hidden="true"
                        className="mt-1.5 flex justify-between px-0.5"
                      >
                        {[0, 25, 50, 75, 100].map((tick) => (
                          <span
                            key={tick}
                            className="h-1 w-px bg-white/15"
                          />
                        ))}
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-zinc-400">
                        {spec.detail}
                      </p>
                      <div className="mt-2 font-mono text-[10px] tracking-[0.12em] text-zinc-500">
                        {spec.benchmark}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* SECTION 4: MINIMALIST PRE-ORDER CTA + INDUSTRIAL FOOTER */}
        {showCta && (
          <section id="p3d-cta" className="relative py-16 sm:py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0b0c10] p-7 sm:p-12 lg:p-16">
                {/* Ambient accent glow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-[110px]"
                  style={{ backgroundColor: `rgba(${accentRgb}, 0.22)` }}
                />

                <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-8">
                    <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[10px] tracking-[0.18em] text-zinc-300 uppercase">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: merged.accentColor }}
                      />
                      <span>BATCH 01 · LIMITED 500 UNITS</span>
                      <span className="text-zinc-600">·</span>
                      <span>独立机身激光序列铭牌</span>
                    </div>

                    <h2 className="mt-5 font-display text-2xl font-semibold tracking-[-0.03em] text-[#F3F4F6] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
                      为您的桌面空间，镌刻第一台参考级钛金属声学雕塑。
                    </h2>

                    <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-zinc-400">
                      <span>当前选定材质：{activeFinish.label} ({activeFinish.code})</span>
                      <span>·</span>
                      <span>预计交付：2027 Q1 顺丰航空冷链防震直达</span>
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-3 lg:col-span-4 lg:items-end">
                    <div className="font-mono text-xs tracking-[0.14em] text-zinc-500 uppercase">
                      FOUNDER EDITION
                    </div>
                    <div className="font-mono text-3xl font-semibold text-white">
                      ¥ 12,800
                    </div>

                    <button
                      type="button"
                      onClick={() => setReserved((prev) => !prev)}
                      className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold text-[#070709] transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] sm:w-auto"
                      style={{
                        backgroundColor: merged.accentColor,
                        boxShadow: `0 12px 34px -10px rgba(${accentRgb}, 0.72)`,
                      }}
                    >
                      {reserved ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>已锁定首批配额 · #AURA-0142</span>
                        </>
                      ) : (
                        <>
                          <span>{merged.ctaText}</span>
                          <ArrowUpRight className="h-4 w-4" />
                        </>
                      )}
                    </button>

                    <span className="font-mono text-[10px] tracking-[0.12em] text-zinc-500">
                      30 天无理由居家声学试听 · 5 年核心模块质保
                    </span>
                  </div>
                </div>
              </div>

              {/* Minimalist Hardware Nameplate Footer */}
              <footer className="mt-14 flex flex-col items-start justify-between gap-6 border-t border-white/[0.08] pt-8 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: merged.accentColor }}
                  />
                  <span className="font-mono text-xs tracking-[0.16em] text-zinc-300 uppercase">
                    {merged.brandName}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] tracking-[0.12em] text-zinc-500 uppercase">
                  <span>DESIGNED IN SHENZHEN & ZURICH</span>
                  <span>IEC 60268-5 CERTIFIED</span>
                  <span>© 2026 AURA ACOUSTIC LAB</span>
                </div>
              </footer>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
