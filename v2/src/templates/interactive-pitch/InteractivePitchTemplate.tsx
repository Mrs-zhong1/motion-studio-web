"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  Globe2,
  Layers,
  Lock,
  ShieldCheck,
  Sliders,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { CjkSplitText, tactileSound } from "@/lib/motion";
import type { TemplateConfig } from "@/lib/motion";
import {
  normalizePluginBindings,
  normalizeTemplateConfig,
  useOptionalWhiteboard,
  type EditableSlotKind,
} from "@/lib/whiteboard";
import {
  COMPONENT_RENDERERS,
  CinematicPreloader,
  InteractiveGlobe3D,
  KineticSplitHeadline,
  MagneticButton,
  ScrambleDecodeText,
  ScrollHighlightStory,
} from "@/components/registry";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PITCH_CONFIG,
  FUND_ALLOCATION,
  PITCH_MILESTONES,
  ROADMAP_ITEMS,
  hexToRgbString,
} from "./config";

export interface InteractivePitchTemplateProps {
  config?: Partial<TemplateConfig>;
  /** When true, avoids fixed positioning quirks inside embedded preview containers */
  embedded?: boolean;
}

interface QuarterProjection {
  quarter: string;
  shortLabel: string;
  baseArr: number;
  expansionArr: number;
  totalArr: number;
  isBreakEven: boolean;
}

interface SimulatorPreset {
  id: string;
  label: string;
  growthRate: number;
  acvK: number;
  ndr: number;
}

const SIMULATOR_PRESETS: SimulatorPreset[] = [
  { id: "conservative", label: "保守情景", growthRate: 18, acvK: 100, ndr: 124 },
  { id: "base", label: "基准预期 (Base)", growthRate: 32, acvK: 140, ndr: 146 },
  { id: "bull", label: "爆发增长 (Bull)", growthRate: 46, acvK: 200, ndr: 158 },
];

const QUARTER_LABELS: Array<{ full: string; short: string; monthLabel: string }> = [
  { full: "Q1'26", short: "Q1", monthLabel: "2026年03月" },
  { full: "Q2'26", short: "Q2", monthLabel: "2026年06月" },
  { full: "Q3'26", short: "Q3", monthLabel: "2026年09月" },
  { full: "Q4'26", short: "Q4", monthLabel: "2026年12月" },
  { full: "Q1'27", short: "Q5", monthLabel: "2027年03月" },
  { full: "Q2'27", short: "Q6", monthLabel: "2027年06月" },
  { full: "Q3'27", short: "Q7", monthLabel: "2027年09月" },
  { full: "Q4'27", short: "Q8", monthLabel: "2027年12月" },
];

const HERO_KPIS = [
  { label: "当前年度 ARR", value: "$42.8M", delta: "+340% YoY" },
  { label: "企业净留存 NDR", value: "146%", delta: "Top 1% SaaS" },
  { label: "跨洲中位延迟", value: "18.4ms", delta: "6 大核心枢纽" },
  { label: "本轮目标规模", value: "$60.0M", delta: "Series B" },
];

export function InteractivePitchTemplate({
  config,
  embedded = false,
}: InteractivePitchTemplateProps) {
  const wb = useOptionalWhiteboard();
  const isEditMode = wb?.mode === "edit";

  const merged = useMemo(() => {
    const incoming = config ?? wb?.config;
    return normalizeTemplateConfig(
      {
        ...DEFAULT_PITCH_CONFIG,
        ...incoming,
        enabledSections: {
          ...DEFAULT_PITCH_CONFIG.enabledSections,
          ...(incoming?.enabledSections ?? {}),
        },
        plugins: normalizePluginBindings(
          incoming?.plugins,
          DEFAULT_PITCH_CONFIG.plugins
        ),
      },
      DEFAULT_PITCH_CONFIG
    );
  }, [config, wb?.config]);

  const accentRgb = useMemo(
    () => hexToRgbString(merged.accentColor),
    [merged.accentColor]
  );

  const safeSpeed = Math.max(0.4, Math.min(merged.motionSpeed || 1, 2.5));
  const showHero = merged.enabledSections.hero !== false;
  const showGlobe = merged.enabledSections.globe !== false;
  const showMetrics = merged.enabledSections.metrics !== false;
  const showRoadmap = merged.enabledSections.roadmap !== false;
  const showCta = merged.enabledSections.cta !== false;

  // Scrollytelling active milestone state
  const [activeMilestone, setActiveMilestone] = useState(0);
  const milestoneRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Interactive ARR / ROI Simulator state
  const [growthRate, setGrowthRate] = useState(32);
  const [acvK, setAcvK] = useState(140);
  const [ndr, setNdr] = useState(146);

  // Investor CTA interactive feedback state
  const [activeActionNotice, setActiveActionNotice] = useState<
    null | "dataroom" | "roadshow"
  >(null);

  // Sync tactile sound setting when provided
  useEffect(() => {
    if (merged.plugins.soundEnabled) {
      tactileSound.setEnabled(true);
    }
  }, [merged.plugins.soundEnabled]);

  // Observe milestone cards as user scrolls through the scrollytelling band
  useEffect(() => {
    if (!showGlobe || typeof window === "undefined") return;
    if (typeof IntersectionObserver === "undefined") return;

    const nodes = milestoneRefs.current.filter(
      (node): node is HTMLButtonElement => node !== null
    );
    if (nodes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
            const idxAttr = entry.target.getAttribute("data-milestone-index");
            const parsed = idxAttr ? Number(idxAttr) : -1;
            if (!Number.isNaN(parsed) && parsed >= 0) {
              bestIdx = parsed;
              bestRatio = entry.intersectionRatio;
            }
          }
        }
        if (bestIdx >= 0) {
          setActiveMilestone(bestIdx);
        }
      },
      {
        rootMargin: "-25% 0px -42% 0px",
        threshold: [0.2, 0.45, 0.7],
      }
    );

    for (const node of nodes) {
      observer.observe(node);
    }

    return () => observer.disconnect();
  }, [showGlobe]);

  // Live financial model calculation for the 8-quarter projection chart
  const projection = useMemo(() => {
    const quarterlyGrowthFactor = 1 + growthRate / 100 / 2.25;
    const acvMultiplier = acvK / 140;
    const quarterlyNdrLift = Math.pow(ndr / 100, 0.25) - 1;

    const quarterlyBurnM = 11.4; // Operating + cluster expansion quarterly run-rate ($M)
    const grossMarginRate = 0.74;

    let runningArr = 19.6 * (0.72 + 0.28 * acvMultiplier);
    let breakEvenQuarterIdx = -1;
    let cumulativeGrossProfit = 0;

    const quarters: QuarterProjection[] = QUARTER_LABELS.map((item, idx) => {
      if (idx > 0) {
        runningArr = runningArr * quarterlyGrowthFactor;
      }
      const expansionShare = Math.min(
        0.46,
        Math.max(0.14, 0.16 + quarterlyNdrLift * 2.1 + idx * 0.022)
      );
      const totalArr = Number(runningArr.toFixed(1));
      const expansionArr = Number((totalArr * expansionShare).toFixed(1));
      const baseArr = Number(Math.max(0, totalArr - expansionArr).toFixed(1));

      const quarterlyRevenue = totalArr / 4;
      const quarterlyGrossProfit = quarterlyRevenue * grossMarginRate;
      cumulativeGrossProfit += quarterlyGrossProfit;

      let isBreakEven = false;
      if (breakEvenQuarterIdx === -1 && quarterlyGrossProfit >= quarterlyBurnM) {
        breakEvenQuarterIdx = idx;
        isBreakEven = true;
      }

      return {
        quarter: item.full,
        shortLabel: item.short,
        baseArr,
        expansionArr,
        totalArr,
        isBreakEven,
      };
    });

    const maxArr = Math.max(...quarters.map((q) => q.totalArr), 1);
    const endingArr = quarters[quarters.length - 1]?.totalArr ?? 0;
    const breakEvenLabel =
      breakEvenQuarterIdx >= 0
        ? QUARTER_LABELS[breakEvenQuarterIdx]?.monthLabel ?? "2027年09月"
        : "2028年03月";

    // Implied Series B MOIC assuming $380M post-money and 11x forward ARR exit multiple
    const impliedMoic = Math.max(1.8, (endingArr * 11) / 380);

    return {
      quarters,
      maxArr,
      endingArr,
      breakEvenLabel,
      breakEvenQuarterIdx,
      cumulativeGrossProfit: Number(cumulativeGrossProfit.toFixed(1)),
      impliedMoic: Number(impliedMoic.toFixed(1)),
    };
  }, [growthRate, acvK, ndr]);

  // Whiteboard slot selection helper
  const handleSelectSlot = useCallback(
    (
      e: React.MouseEvent<HTMLElement>,
      kind: EditableSlotKind,
      id: string,
      label: string
    ) => {
      if (!isEditMode || !wb) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      wb.selectSlot({
        id,
        kind,
        label,
        rect: {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        },
      });
      tactileSound.playClick();
    },
    [isEditMode, wb]
  );

  const getSlotClassName = useCallback(
    (id: string) => {
      if (!isEditMode) return "";
      const isSelected = wb?.selectedSlot?.id === id;
      return cn(
        "relative cursor-pointer transition-all duration-150",
        isSelected
          ? "ring-2 ring-sky-400 ring-offset-2 ring-offset-[#050814] rounded-xl"
          : "ring-1 ring-dashed ring-sky-400/45 hover:ring-sky-300/90 rounded-xl"
      );
    },
    [isEditMode, wb?.selectedSlot?.id]
  );

  const renderSlotBadge = useCallback(
    (id: string, label: string) => {
      if (!isEditMode) return null;
      const isSelected = wb?.selectedSlot?.id === id;
      return (
        <span
          className={cn(
            "pointer-events-none absolute -top-3 left-3 z-30 inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] tracking-wider shadow-sm",
            isSelected
              ? "bg-sky-400 text-[#050814] font-semibold"
              : "border border-sky-400/40 bg-[#071024]/95 text-sky-300"
          )}
        >
          {label}
        </span>
      );
    },
    [isEditMode, wb?.selectedSlot?.id]
  );

  const activeMilestoneData =
    PITCH_MILESTONES[activeMilestone] ?? PITCH_MILESTONES[0];

  // Dynamic Stage Plugin Renderer (defaults to InteractiveGlobe3D)
  const renderStagePlugin = () => {
    const stageId = merged.plugins.stagePlugin || "interactive-globe-3d";
    const stageParams = merged.plugins.pluginParams?.[stageId] ?? {};

    if (stageId === "default" || stageId === "interactive-globe-3d") {
      const rotationOverride =
        typeof stageParams.rotationSpeed === "number"
          ? stageParams.rotationSpeed
          : Number((0.26 * safeSpeed).toFixed(2));
      const densityOverride =
        typeof stageParams.pointDensity === "number"
          ? stageParams.pointDensity
          : 1500;

      return (
        <InteractiveGlobe3D
          accentColor={
            typeof stageParams.accentColor === "string"
              ? stageParams.accentColor
              : merged.accentColor
          }
          arcColor={
            typeof stageParams.arcColor === "string"
              ? stageParams.arcColor
              : activeMilestoneData.arcTint
          }
          rotationSpeed={rotationOverride}
          pointDensity={densityOverride}
          enabled={merged.enableWebGL}
          className="h-full min-h-full w-full rounded-none"
        />
      );
    }

    const DynamicStage = COMPONENT_RENDERERS[stageId];
    if (DynamicStage) {
      return (
        <DynamicStage
          accentColor={merged.accentColor}
          colorA={merged.accentColor}
          colorB={activeMilestoneData.arcTint}
          bgColor="#050814"
          speed={safeSpeed}
          scrollProgress={(activeMilestone + 0.5) / PITCH_MILESTONES.length}
          enabled={merged.enableWebGL}
          className="h-full min-h-full w-full rounded-none"
          {...stageParams}
        />
      );
    }

    return (
      <InteractiveGlobe3D
        accentColor={merged.accentColor}
        arcColor={activeMilestoneData.arcTint}
        rotationSpeed={Number((0.26 * safeSpeed).toFixed(2))}
        enabled={merged.enableWebGL}
        className="h-full min-h-full w-full rounded-none"
      />
    );
  };

  // Dynamic Headline Plugin Renderer
  const renderHeroHeadline = () => {
    const headlineId = merged.plugins.headlinePlugin || "default";
    const headlineParams = merged.plugins.pluginParams?.[headlineId] ?? {};

    if (headlineId === "kinetic-split-headline") {
      return (
        <KineticSplitHeadline
          text={merged.heroTitle}
          speed={safeSpeed}
          color="#F8FAFC"
          showReplay={false}
          className="px-0 py-0 text-left [&_h1]:text-3xl sm:[&_h1]:text-5xl lg:[&_h1]:text-[3.5rem] [&_h1]:leading-[1.12] [&_h1]:tracking-[-0.03em]"
          {...headlineParams}
        />
      );
    }

    if (headlineId === "scramble-decode-text") {
      return (
        <ScrambleDecodeText
          text={merged.heroTitle.replace(/\n/g, " · ")}
          speed={safeSpeed}
          accentColor={merged.accentColor}
          className="px-0 py-0 text-left"
          {...headlineParams}
        />
      );
    }

    if (headlineId === "scroll-highlight-story") {
      return (
        <ScrollHighlightStory
          text={merged.heroTitle.replace(/\n/g, "，")}
          accentColor={merged.accentColor}
          progress={0.85}
          className="px-0 py-0 text-left"
          {...headlineParams}
        />
      );
    }

    return (
      <CjkSplitText
        as="h1"
        text={merged.heroTitle}
        mode="mask-lines"
        duration={Number((0.82 / safeSpeed).toFixed(2))}
        stagger={0.04}
        className="text-3xl font-semibold leading-[1.14] tracking-[-0.03em] text-slate-50 sm:text-5xl lg:text-[3.5rem]"
      />
    );
  };

  // Dynamic Primary CTA Button Renderer
  const renderPrimaryCta = (onAction: () => void) => {
    const buttonId = merged.plugins.buttonPlugin || "default";
    const buttonParams = merged.plugins.pluginParams?.[buttonId] ?? {};

    if (buttonId === "magnetic-button") {
      return (
        <MagneticButton
          label={merged.ctaText}
          accentColor={merged.accentColor}
          onClick={() => {
            if (!isEditMode) {
              tactileSound.playClick();
              onAction();
            }
          }}
          {...buttonParams}
        />
      );
    }

    return (
      <button
        type="button"
        onClick={() => {
          if (!isEditMode) {
            tactileSound.playClick();
            onAction();
          }
        }}
        className="group inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-[#050814] transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0"
        style={{
          backgroundColor: merged.accentColor,
          boxShadow: `0 12px 32px -10px rgba(${accentRgb}, 0.65)`,
        }}
      >
        <span>{merged.ctaText}</span>
        <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </button>
    );
  };

  const applyPreset = (preset: SimulatorPreset) => {
    setGrowthRate(preset.growthRate);
    setAcvK(preset.acvK);
    setNdr(preset.ndr);
    tactileSound.playClick();
  };

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip bg-[#050814] text-slate-100 selection:bg-sky-400/30 selection:text-sky-100"
      style={
        {
          "--pitch-accent": merged.accentColor,
          "--pitch-accent-rgb": accentRgb,
        } as React.CSSProperties
      }
    >
      {/* Optional opening preloader when enabled in whiteboard plugins */}
      {merged.plugins.enablePreloader && !embedded && (
        <CinematicPreloader
          brandText={merged.brandName}
          style="counter-wipe"
          bgColor="#050814"
          accentColor={merged.accentColor}
          contained={false}
        />
      )}

      {/* Ambient radial executive grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 18% 12%, rgba(${accentRgb}, 0.14), transparent 40%),
            radial-gradient(circle at 84% 28%, rgba(99, 102, 241, 0.11), transparent 38%),
            linear-gradient(to right, rgba(148, 163, 184, 0.04) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(148, 163, 184, 0.04) 1px, transparent 1px)
          `,
          backgroundSize: "100% 100%, 100% 100%, 64px 64px, 64px 64px",
        }}
      />

      {/* Executive Top Navigation */}
      <header
        className={cn(
          "z-30 w-full border-b border-white/[0.08] bg-[#050814]/80 backdrop-blur-xl",
          embedded ? "relative" : "sticky top-0"
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div
            onClick={(e) => handleSelectSlot(e, "brand", "brand", "品牌标识")}
            className={cn(
              "flex min-w-0 items-center gap-2.5 px-2 py-1",
              getSlotClassName("brand")
            )}
          >
            {renderSlotBadge("brand", "品牌标识")}
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04]"
              style={{ color: merged.accentColor }}
            >
              <Globe2 className="h-4 w-4" />
            </span>
            <span className="truncate text-sm font-semibold tracking-wide text-slate-50">
              {merged.brandName}
            </span>
          </div>

          <nav
            aria-label="BP 章节导航"
            className="hidden items-center gap-6 text-xs font-medium text-slate-400 md:flex"
          >
            {showHero && (
              <a
                href="#pitch-hero"
                className="transition-colors hover:text-slate-100"
              >
                01 概览
              </a>
            )}
            {showGlobe && (
              <a
                href="#pitch-globe"
                className="transition-colors hover:text-slate-100"
              >
                02 全球节点
              </a>
            )}
            {showMetrics && (
              <a
                href="#pitch-metrics"
                className="transition-colors hover:text-slate-100"
              >
                03 ARR 测算
              </a>
            )}
            {showRoadmap && (
              <a
                href="#pitch-roadmap"
                className="transition-colors hover:text-slate-100"
              >
                04 资金规划
              </a>
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-slate-300 sm:inline-flex">
              <Lock className="h-3 w-3 text-slate-400" />
              SERIES B · 2026
            </span>
            {showCta && (
              <a
                href="#pitch-cta"
                onClick={(e) => {
                  if (isEditMode) {
                    handleSelectSlot(e, "cta", "cta", "主行动按钮");
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-white/[0.12]"
              >
                <span>数据室</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* SECTION 1: HERO */}
        {showHero && (
          <section
            id="pitch-hero"
            className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8"
          >
            <div className="max-w-4xl">
              <div className="mb-6 inline-flex flex-wrap items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 font-mono text-[11px] tracking-[0.14em] text-slate-300">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: merged.accentColor,
                    boxShadow: `0 0 12px ${merged.accentColor}`,
                  }}
                />
                <span>ORBITA DECK 2026 · INTERACTIVE INVESTOR BRIEFING</span>
              </div>

              {/* Headline Slot */}
              <div
                onClick={(e) =>
                  handleSelectSlot(e, "headline", "headline", "主标题")
                }
                className={cn("p-1", getSlotClassName("headline"))}
              >
                {renderSlotBadge("headline", "主标题")}
                {renderHeroHeadline()}
              </div>

              {/* Subtitle Slot */}
              <div
                onClick={(e) =>
                  handleSelectSlot(e, "subtitle", "subtitle", "副标题")
                }
                className={cn(
                  "mt-6 max-w-2xl p-1",
                  getSlotClassName("subtitle")
                )}
              >
                {renderSlotBadge("subtitle", "副标题")}
                <p className="text-base leading-relaxed text-slate-300/90 sm:text-lg">
                  {merged.heroSubtitle}
                </p>
              </div>

              {/* Hero CTA Row */}
              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <div
                  onClick={(e) =>
                    handleSelectSlot(e, "cta", "cta", "主行动按钮")
                  }
                  className={cn("inline-flex p-0.5", getSlotClassName("cta"))}
                >
                  {renderSlotBadge("cta", "主行动按钮")}
                  {renderPrimaryCta(() => {
                    setActiveActionNotice("dataroom");
                  })}
                </div>

                <a
                  href="#pitch-metrics"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-medium text-slate-200 transition-colors hover:border-white/25 hover:bg-white/[0.08]"
                >
                  <Sliders className="h-4 w-4 text-sky-300" />
                  <span>实时 ARR 测算器</span>
                </a>
              </div>
            </div>

            {/* Executive Traction Strip */}
            <div className="mt-14 grid grid-cols-2 gap-3 sm:mt-16 sm:gap-4 lg:grid-cols-4">
              {HERO_KPIS.map((kpi) => (
                <div
                  key={kpi.label}
                  className="min-w-0 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 backdrop-blur-md sm:p-5"
                >
                  <p className="truncate text-xs font-medium text-slate-400">
                    {kpi.label}
                  </p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-50 sm:text-3xl">
                    {kpi.value}
                  </p>
                  <p
                    className="mt-1.5 font-mono text-[11px] font-medium"
                    style={{ color: merged.accentColor }}
                  >
                    {kpi.delta}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* SECTION 2: SCROLLYTELLING DATA NARRATIVE + STICKY 3D GLOBE */}
        {showGlobe && (
          <section
            id="pitch-globe"
            className="border-y border-white/[0.07] bg-[#070C1D]/60 py-16 sm:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-10 flex flex-col justify-between gap-4 sm:mb-14 md:flex-row md:items-end">
                <div className="max-w-2xl">
                  <p
                    className="font-mono text-xs uppercase tracking-[0.2em]"
                    style={{ color: merged.accentColor }}
                  >
                    02 · SCROLLYTELLING NARRATIVE
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
                    四个数据里程碑，看懂全球算力增长飞轮
                  </h2>
                </div>
                <p className="max-w-sm text-xs leading-relaxed text-slate-400 sm:text-sm">
                  向下滚动或点击左侧里程碑卡片，右侧 3D 全球枢纽实时切换遥测焦点，支持直接拖拽旋转。
                </p>
              </div>

              <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
                {/* Sticky 3D Globe / Swappable Stage Column */}
                <div className="order-1 min-w-0 lg:order-2 lg:sticky lg:top-24 lg:col-span-7">
                  <div
                    onClickCapture={(e) => {
                      if (isEditMode) {
                        handleSelectSlot(
                          e,
                          "stage",
                          "stage",
                          "3D 全球节点舞台"
                        );
                      }
                    }}
                    className={cn(
                      "relative h-[400px] w-full overflow-hidden rounded-3xl border border-white/10 bg-[#040814] shadow-2xl sm:h-[480px] lg:h-[580px]",
                      getSlotClassName("stage")
                    )}
                  >
                    {renderSlotBadge("stage", "3D 全球节点舞台")}

                    {/* Swappable Stage Plugin */}
                    <div className="h-full w-full">{renderStagePlugin()}</div>

                    {/* Top-right Milestone Telemetry HUD */}
                    <div className="pointer-events-none absolute right-4 top-4 z-20 hidden max-w-[230px] rounded-2xl border border-white/10 bg-[#050814]/80 p-3.5 backdrop-blur-md sm:block">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.14em] text-slate-400">
                        <span>LIVE TELEMETRY</span>
                        <span style={{ color: activeMilestoneData.arcTint }}>
                          {activeMilestoneData.index} / 04
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs font-medium text-slate-100">
                        {activeMilestoneData.hubFocus}
                      </p>
                      <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-white/10 pt-2.5 font-mono">
                        <div>
                          <span className="block text-[10px] text-slate-500">
                            RTT 延迟
                          </span>
                          <span className="text-xs font-semibold tabular-nums text-slate-100">
                            {activeMilestoneData.latencyReadout}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] text-slate-500">
                            峰值吞吐
                          </span>
                          <span
                            className="text-xs font-semibold tabular-nums"
                            style={{ color: activeMilestoneData.arcTint }}
                          >
                            {activeMilestoneData.throughputReadout}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Milestone progress indicator strip at top */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-0.5 bg-white/[0.06]">
                      <motion.div
                        className="h-full"
                        style={{ backgroundColor: activeMilestoneData.arcTint }}
                        animate={{
                          width: `${((activeMilestone + 1) / PITCH_MILESTONES.length) * 100}%`,
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 200,
                          damping: 26,
                        }}
                      />
                    </div>
                  </div>

                  {/* Mobile compact telemetry bar below globe */}
                  <div className="mt-3 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 font-mono text-[11px] sm:hidden">
                    <span className="truncate text-slate-300">
                      {activeMilestoneData.hubFocus}
                    </span>
                    <span
                      className="shrink-0 font-semibold tabular-nums"
                      style={{ color: activeMilestoneData.arcTint }}
                    >
                      {activeMilestoneData.latencyReadout}
                    </span>
                  </div>
                </div>

                {/* Scroll-driven Chinese Narrative Milestones */}
                <div className="order-2 flex min-w-0 flex-col gap-4 lg:order-1 lg:col-span-5 lg:gap-6">
                  {PITCH_MILESTONES.map((item, idx) => {
                    const isActive = idx === activeMilestone;
                    return (
                      <button
                        key={item.index}
                        ref={(el) => {
                          milestoneRefs.current[idx] = el;
                        }}
                        data-milestone-index={idx}
                        type="button"
                        onClick={() => {
                          setActiveMilestone(idx);
                          tactileSound.playHover();
                        }}
                        className={cn(
                          "group w-full rounded-2xl border p-5 text-left transition-all duration-300 sm:p-6",
                          isActive
                            ? "border-white/20 bg-white/[0.06] shadow-lg"
                            : "border-white/[0.07] bg-white/[0.02] opacity-75 hover:border-white/15 hover:opacity-100"
                        )}
                        style={
                          isActive
                            ? {
                                boxShadow: `0 16px 40px -20px rgba(${accentRgb}, 0.45)`,
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-mono text-[10px] font-semibold tracking-[0.18em]"
                            style={{
                              color: isActive ? item.arcTint : "#94A3B8",
                            }}
                          >
                            {item.tag}
                          </span>
                          <span
                            className={cn(
                              "h-2 w-2 rounded-full transition-transform duration-300",
                              isActive ? "scale-110" : "scale-75 opacity-40"
                            )}
                            style={{ backgroundColor: item.arcTint }}
                          />
                        </div>

                        <h3 className="mt-2.5 text-lg font-semibold tracking-tight text-slate-50 sm:text-xl">
                          {item.title}
                        </h3>

                        <p className="mt-3 text-sm leading-relaxed text-slate-300/90">
                          {item.summary}
                        </p>

                        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.08] pt-4">
                          <div className="min-w-0">
                            <span className="block truncate text-[11px] text-slate-400">
                              {item.metricLabel}
                            </span>
                            <span className="mt-0.5 block font-mono text-lg font-semibold tabular-nums text-slate-50">
                              {item.metricValue}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <span className="block truncate text-[11px] text-slate-400">
                              {item.secondaryLabel}
                            </span>
                            <span
                              className="mt-0.5 block font-mono text-lg font-semibold tabular-nums"
                              style={{ color: item.arcTint }}
                            >
                              {item.secondaryValue}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 3: INTERACTIVE LIVE ARR / ROI SIMULATOR */}
        {showMetrics && (
          <section
            id="pitch-metrics"
            className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
          >
            <div className="mb-10 flex flex-col justify-between gap-4 sm:mb-12 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p
                  className="font-mono text-xs uppercase tracking-[0.2em]"
                  style={{ color: merged.accentColor }}
                >
                  03 · INTERACTIVE FINANCIAL MODEL
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
                  实时 ARR 增长与盈亏平衡测算器
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
                  告别静态 PDF 财务预测表。拖动下方增长假设滑块，实时推演未来 8 个季度营收曲线、盈亏平衡月份与本轮潜在回报倍数。
                </p>
              </div>

              {/* Scenario Presets */}
              <div className="flex flex-wrap items-center gap-2">
                {SIMULATOR_PRESETS.map((preset) => {
                  const isCurrent =
                    growthRate === preset.growthRate &&
                    acvK === preset.acvK &&
                    ndr === preset.ndr;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all",
                        isCurrent
                          ? "border-transparent text-[#050814] font-semibold"
                          : "border-white/12 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:bg-white/[0.07]"
                      )}
                      style={
                        isCurrent
                          ? { backgroundColor: merged.accentColor }
                          : undefined
                      }
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Sliders Control Card */}
              <div className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-md sm:p-7 lg:col-span-5">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                    <Sliders
                      className="h-4 w-4"
                      style={{ color: merged.accentColor }}
                    />
                    <span>核心增长驱动参数</span>
                  </div>
                  <span className="font-mono text-[10px] tracking-[0.14em] text-slate-400">
                    LIVE SENSITIVITY
                  </span>
                </div>

                <div className="mt-6 space-y-6">
                  {/* Slider 1: Quarterly Enterprise Growth */}
                  <div>
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <label
                        htmlFor="pitch-growth-slider"
                        className="font-medium text-slate-200"
                      >
                        季度新客增速 (QoQ Growth)
                      </label>
                      <span
                        className="font-mono text-base font-semibold tabular-nums"
                        style={{ color: merged.accentColor }}
                      >
                        +{growthRate}%
                      </span>
                    </div>
                    <input
                      id="pitch-growth-slider"
                      type="range"
                      min={12}
                      max={55}
                      step={1}
                      value={growthRate}
                      onChange={(e) => setGrowthRate(Number(e.target.value))}
                      className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-white/10"
                      style={{ accentColor: merged.accentColor }}
                    />
                    <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-500">
                      <span>12% 保守</span>
                      <span>32% 基准</span>
                      <span>55% 爆发</span>
                    </div>
                  </div>

                  {/* Slider 2: ACV */}
                  <div>
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <label
                        htmlFor="pitch-acv-slider"
                        className="font-medium text-slate-200"
                      >
                        企业平均年客单价 (ACV)
                      </label>
                      <span
                        className="font-mono text-base font-semibold tabular-nums"
                        style={{ color: merged.accentColor }}
                      >
                        ${acvK}K
                      </span>
                    </div>
                    <input
                      id="pitch-acv-slider"
                      type="range"
                      min={60}
                      max={280}
                      step={10}
                      value={acvK}
                      onChange={(e) => setAcvK(Number(e.target.value))}
                      className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-white/10"
                      style={{ accentColor: merged.accentColor }}
                    />
                    <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-500">
                      <span>$60K</span>
                      <span>$140K 当前</span>
                      <span>$280K 超大客户</span>
                    </div>
                  </div>

                  {/* Slider 3: NDR */}
                  <div>
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <label
                        htmlFor="pitch-ndr-slider"
                        className="font-medium text-slate-200"
                      >
                        老客净美元留存率 (NDR)
                      </label>
                      <span
                        className="font-mono text-base font-semibold tabular-nums"
                        style={{ color: merged.accentColor }}
                      >
                        {ndr}%
                      </span>
                    </div>
                    <input
                      id="pitch-ndr-slider"
                      type="range"
                      min={115}
                      max={165}
                      step={1}
                      value={ndr}
                      onChange={(e) => setNdr(Number(e.target.value))}
                      className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-white/10"
                      style={{ accentColor: merged.accentColor }}
                    />
                    <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-500">
                      <span>115%</span>
                      <span>146% 现状</span>
                      <span>165% 强复购</span>
                    </div>
                  </div>
                </div>

                {/* Model Assumptions Footnote */}
                <div className="mt-7 rounded-2xl border border-white/[0.07] bg-[#050814]/70 p-4 text-xs leading-relaxed text-slate-400">
                  <div className="flex items-center gap-1.5 font-medium text-slate-200">
                    <Activity className="h-3.5 w-3.5 text-emerald-400" />
                    <span>模型口径说明</span>
                  </div>
                  <p className="mt-1.5">
                    毛利率按当前实测 74% 计提，季度算力研发与扩张运营成本按 $11.4M 基准线测算，投后估值基准 $380M。
                  </p>
                </div>
              </div>

              {/* Live Projection Chart & KPI Readout Card */}
              <div className="flex min-w-0 flex-col justify-between rounded-3xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-md sm:p-7 lg:col-span-7">
                {/* 4 Live Output Metrics */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#050814]/70 p-3.5">
                    <span className="block truncate text-[11px] text-slate-400">
                      2027 Q4 预计 ARR
                    </span>
                    <span className="mt-1 block font-mono text-xl font-semibold tabular-nums text-slate-50 sm:text-2xl">
                      ${projection.endingArr.toFixed(1)}M
                    </span>
                  </div>

                  <div className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#050814]/70 p-3.5">
                    <span className="block truncate text-[11px] text-slate-400">
                      预计盈亏平衡月
                    </span>
                    <span
                      className="mt-1 block font-mono text-base font-semibold tabular-nums sm:text-lg"
                      style={{ color: merged.accentColor }}
                    >
                      {projection.breakEvenLabel}
                    </span>
                  </div>

                  <div className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#050814]/70 p-3.5">
                    <span className="block truncate text-[11px] text-slate-400">
                      8 季度累计毛利
                    </span>
                    <span className="mt-1 block font-mono text-xl font-semibold tabular-nums text-emerald-400 sm:text-2xl">
                      ${projection.cumulativeGrossProfit}M
                    </span>
                  </div>

                  <div className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#050814]/70 p-3.5">
                    <span className="block truncate text-[11px] text-slate-400">
                      测算回报倍数
                    </span>
                    <span className="mt-1 block font-mono text-xl font-semibold tabular-nums text-amber-300 sm:text-2xl">
                      {projection.impliedMoic}x
                    </span>
                  </div>
                </div>

                {/* Animated 8-Quarter Spring Bar Chart */}
                <div className="mt-8">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                      <TrendingUp
                        className="h-3.5 w-3.5"
                        style={{ color: merged.accentColor }}
                      />
                      8 季度 ARR 构成推演 ($M)
                    </span>
                    <div className="flex items-center gap-4 text-[11px]">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-sm"
                          style={{ backgroundColor: merged.accentColor }}
                        />
                        基础订阅
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-sm bg-indigo-400" />
                        NDR 增购扩展
                      </span>
                    </div>
                  </div>

                  <div className="relative rounded-2xl border border-white/[0.07] bg-[#050814]/80 px-3 pb-4 pt-8 sm:px-5">
                    <div className="grid h-56 grid-cols-8 items-end gap-1.5 sm:h-64 sm:gap-3">
                      {projection.quarters.map((q) => {
                        const heightPct = Math.max(
                          10,
                          Math.round((q.totalArr / projection.maxArr) * 100)
                        );
                        const expansionPct = Math.round(
                          (q.expansionArr / Math.max(q.totalArr, 0.1)) * 100
                        );

                        return (
                          <div
                            key={q.quarter}
                            className="flex h-full min-w-0 flex-col items-center justify-end"
                          >
                            {/* Break-even badge */}
                            <div className="mb-1 flex h-4 items-center justify-center">
                              {q.isBreakEven && (
                                <span className="rounded-full bg-emerald-400/20 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-300">
                                  BEP
                                </span>
                              )}
                            </div>

                            {/* Numeric value */}
                            <span className="mb-1.5 font-mono text-[10px] font-medium tabular-nums text-slate-300 sm:text-[11px]">
                              {q.totalArr.toFixed(0)}
                            </span>

                            {/* Animated Bar Track */}
                            <div className="relative flex h-36 w-full max-w-[44px] items-end overflow-hidden rounded-t-lg bg-white/[0.04] sm:h-44">
                              <motion.div
                                className="flex w-full flex-col justify-end overflow-hidden rounded-t-lg"
                                animate={{ height: `${heightPct}%` }}
                                transition={{
                                  type: "spring",
                                  stiffness: 220,
                                  damping: 24,
                                }}
                                style={{
                                  boxShadow: q.isBreakEven
                                    ? "0 0 22px rgba(52, 211, 153, 0.45)"
                                    : `0 0 18px rgba(${accentRgb}, 0.25)`,
                                }}
                              >
                                <div
                                  className="w-full bg-indigo-400/90"
                                  style={{ height: `${expansionPct}%` }}
                                />
                                <div
                                  className="w-full flex-1"
                                  style={{
                                    backgroundColor: q.isBreakEven
                                      ? "#34D399"
                                      : merged.accentColor,
                                  }}
                                />
                              </motion.div>
                            </div>

                            {/* Quarter label */}
                            <span className="mt-2 font-mono text-[10px] text-slate-400">
                              <span className="sm:hidden">{q.shortLabel}</span>
                              <span className="hidden sm:inline">
                                {q.quarter}
                              </span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 4: CAPITAL ALLOCATION & ROADMAP */}
        {showRoadmap && (
          <section
            id="pitch-roadmap"
            className="border-t border-white/[0.07] bg-[#070C1D]/55 py-16 sm:py-24"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-10 max-w-2xl sm:mb-14">
                <p
                  className="font-mono text-xs uppercase tracking-[0.2em]"
                  style={{ color: merged.accentColor }}
                >
                  04 · USE OF FUNDS &amp; EXECUTION ROADMAP
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
                  本轮 $60M 资金规划与 18 个月交付路线图
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Capital Allocation */}
                <div className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-7 lg:col-span-5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-100">
                      <Layers
                        className="h-4 w-4"
                        style={{ color: merged.accentColor }}
                      />
                      资金使用分配 (Series B)
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      TOTAL $60.0M
                    </span>
                  </div>

                  <div className="mt-6 space-y-6">
                    {FUND_ALLOCATION.map((item, idx) => (
                      <div key={item.id}>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-medium text-slate-100">
                            {item.label}
                          </span>
                          <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-slate-100">
                            {item.percent}%{" "}
                            <span className="text-xs font-normal text-slate-400">
                              ({item.amount})
                            </span>
                          </span>
                        </div>
                        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${item.percent}%` }}
                            viewport={{ once: true, amount: 0.4 }}
                            transition={{
                              duration: 0.7 / safeSpeed,
                              delay: idx * 0.1,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="h-full rounded-full"
                            style={{
                              backgroundColor:
                                idx === 0
                                  ? merged.accentColor
                                  : idx === 1
                                    ? "#818CF8"
                                    : "#34D399",
                            }}
                          />
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-slate-400">
                          {item.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Milestone Timeline */}
                <div className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.025] p-6 sm:p-7 lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-100">
                      <Sparkles
                        className="h-4 w-4"
                        style={{ color: merged.accentColor }}
                      />
                      18 个月关键产品与商业化里程碑
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      2026 Q3 — 2027 Q4
                    </span>
                  </div>

                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {ROADMAP_ITEMS.map((item) => (
                      <div
                        key={item.quarter}
                        className="flex min-w-0 flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#050814]/70 p-4 sm:p-5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-200">
                              {item.quarter}
                            </span>
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 font-mono text-[10px] font-medium",
                                item.status === "done" &&
                                  "bg-emerald-400/15 text-emerald-300",
                                item.status === "active" &&
                                  "bg-sky-400/15 text-sky-300",
                                item.status === "planned" &&
                                  "bg-white/10 text-slate-400"
                              )}
                            >
                              {item.status === "done"
                                ? "已完成"
                                : item.status === "active"
                                  ? "进行中"
                                  : "规划中"}
                            </span>
                          </div>
                          <h3 className="mt-3 text-base font-semibold text-slate-50">
                            {item.title}
                          </h3>
                          <p className="mt-2 text-xs leading-relaxed text-slate-400">
                            {item.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 5: INVESTOR CTA BAND */}
        {showCta && (
          <section
            id="pitch-cta"
            className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
          >
            <div
              className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#081026] p-7 sm:p-12 lg:p-14"
              style={{
                backgroundImage: `radial-gradient(circle at 85% 20%, rgba(${accentRgb}, 0.2), transparent 45%)`,
              }}
            >
              <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] tracking-[0.14em] text-slate-300">
                    <ShieldCheck
                      className="h-3.5 w-3.5"
                      style={{ color: merged.accentColor }}
                    />
                    <span>VERIFIED SERIES B DATA ROOM</span>
                  </div>
                  <h2 className="mt-4 text-2xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
                    获取完整数据室，或预约创始人 1 对 1 路演
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300/90 sm:text-base">
                    数据室包含经审计的 2024–2026 财务模型、Top 20 客户续约明细、异构调度白皮书及法务尽调清单。
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3.5">
                  <div
                    onClick={(e) =>
                      handleSelectSlot(e, "cta", "cta-footer", "主行动按钮")
                    }
                    className={cn(
                      "inline-flex p-0.5",
                      getSlotClassName("cta-footer")
                    )}
                  >
                    {renderSlotBadge("cta-footer", "主行动按钮")}
                    {renderPrimaryCta(() => {
                      setActiveActionNotice("dataroom");
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!isEditMode) {
                        tactileSound.playClick();
                        setActiveActionNotice("roadshow");
                      }
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-6 py-3.5 text-sm font-medium text-slate-100 transition-colors hover:border-white/30 hover:bg-white/[0.1]"
                  >
                    <Calendar className="h-4 w-4 text-sky-300" />
                    <span>预约创始人路演</span>
                  </button>
                </div>
              </div>

              {/* Interactive Confirmation Feedback Banner */}
              <AnimatePresence>
                {activeActionNotice && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.22 }}
                    className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-xs text-emerald-200 sm:text-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      {activeActionNotice === "dataroom" ? (
                        <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-300" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                      )}
                      <span>
                        {activeActionNotice === "dataroom"
                          ? "已生成机构投资者临时数据室访问通道（含完整财务模型与客户留存底稿）。"
                          : "已锁定本周四 15:00 (GMT+8) 创始人 30 分钟线上路演时段，会议邀请将发送至机构邮箱。"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveActionNotice(null)}
                      className="rounded-full border border-emerald-300/30 px-2.5 py-0.5 text-[11px] text-emerald-100 hover:bg-emerald-300/15"
                    >
                      收起
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>
        )}
      </main>

      {/* Executive Footer */}
      <footer className="relative z-10 border-t border-white/[0.07] py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: merged.accentColor }}
            />
            <span className="font-medium text-slate-300">
              {merged.brandName}
            </span>
            <span>· Series B Interactive Deck</span>
          </div>
          <p className="font-mono text-[11px] text-slate-500">
            STRICTLY CONFIDENTIAL · FOR QUALIFIED INVESTORS ONLY
          </p>
        </div>
      </footer>
    </div>
  );
}
