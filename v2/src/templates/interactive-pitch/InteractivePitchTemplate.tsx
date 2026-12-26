"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Check,
  Copy,
  Mail,
} from "lucide-react";
import { tactileSound } from "@/lib/motion";
import type { TemplateConfig } from "@/lib/motion";
import {
  normalizePluginBindings,
  normalizeTemplateConfig,
  useOptionalWhiteboard,
} from "@/lib/whiteboard";
import {
  ButtonPluginRenderer,
  CustomMediaStage,
  EditableSlot,
  HeadlinePluginRenderer,
  StagePluginRenderer,
} from "@/components/whiteboard";
import { CinematicPreloader } from "@/components/registry";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PITCH_CONFIG,
  FUND_ALLOCATION,
  HERO_METRICS,
  PITCH_MILESTONES,
  ROADMAP_ITEMS,
  THESIS_CHART_SERIES,
  hexToRgbString,
} from "./config";

export interface InteractivePitchTemplateProps {
  config?: Partial<TemplateConfig>;
  /** When true, avoids viewport height quirks inside embedded preview containers */
  embedded?: boolean;
}

interface SimulatorScenario {
  id: "conservative" | "base" | "optimistic";
  label: string;
  growthRate: number;
  acvWan: number;
  ndr: number;
}

interface QuarterModelRow {
  quarter: string;
  shortLabel: string;
  retainedArr: number; // 万元
  newAndExpansionArr: number; // 万元
  totalArr: number; // 万元
  grossMarginPct: number;
  quarterlyCashflow: number; // 万元
  isBreakEven: boolean;
}

const SIMULATOR_SCENARIOS: SimulatorScenario[] = [
  { id: "conservative", label: "保守", growthRate: 16, acvWan: 22, ndr: 126 },
  { id: "base", label: "基准", growthRate: 24, acvWan: 28, ndr: 146 },
  { id: "optimistic", label: "乐观", growthRate: 34, acvWan: 38, ndr: 158 },
];

const MODEL_QUARTERS = [
  { full: "26Q1", short: "26Q1" },
  { full: "26Q2", short: "26Q2" },
  { full: "26Q3", short: "26Q3" },
  { full: "26Q4", short: "26Q4" },
  { full: "27Q1", short: "27Q1" },
  { full: "27Q2", short: "27Q2" },
  { full: "27Q3", short: "27Q3" },
  { full: "27Q4", short: "27Q4" },
];

const BREAK_EVEN_ARR_WAN = 6800; // ¥6,800 万 ARR 对应单季经营现金流转正线

function formatWan(valueWan: number): string {
  if (Math.abs(valueWan) >= 10000) {
    return `¥${(valueWan / 10000).toFixed(2)} 亿`;
  }
  return `¥${Math.round(valueWan).toLocaleString("zh-CN")} 万`;
}

function formatSignedWan(valueWan: number): string {
  const prefix = valueWan >= 0 ? "+" : "-";
  return `${prefix}¥${Math.round(Math.abs(valueWan)).toLocaleString("zh-CN")} 万`;
}

/** Build a smooth Catmull-Rom / cubic Bezier SVG path through data points */
function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function InteractivePitchTemplate({
  config,
  embedded = false,
}: InteractivePitchTemplateProps) {
  const wb = useOptionalWhiteboard();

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
  const showThesis =
    merged.enabledSections.thesis !== false &&
    merged.enabledSections.globe !== false;
  const showModel =
    merged.enabledSections.model !== false &&
    merged.enabledSections.metrics !== false;
  const showRoadmap = merged.enabledSections.roadmap !== false;
  const showCta = merged.enabledSections.cta !== false;

  // Thesis scrollytelling state
  const [activeMilestoneIndex, setActiveMilestoneIndex] = useState(0);
  const milestoneRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Interactive Growth & Break-even Simulator state
  const [growthRate, setGrowthRate] = useState(24);
  const [acvWan, setAcvWan] = useState(28);
  const [ndr, setNdr] = useState(146);
  const [hoveredQuarterIdx, setHoveredQuarterIdx] = useState<number | null>(null);

  // Executive CTA interaction state
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [copiedContact, setCopiedContact] = useState(false);

  useEffect(() => {
    if (merged.plugins.soundEnabled) {
      tactileSound.setEnabled(true);
    }
  }, [merged.plugins.soundEnabled]);

  // Observe thesis highlights on scroll
  useEffect(() => {
    if (!showThesis || typeof window === "undefined") return;
    if (typeof IntersectionObserver === "undefined") return;

    const nodes = milestoneRefs.current.filter(
      (n): n is HTMLButtonElement => n !== null
    );
    if (nodes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > bestRatio) {
            const raw = entry.target.getAttribute("data-thesis-index");
            const idx = raw ? Number.parseInt(raw, 10) : -1;
            if (!Number.isNaN(idx) && idx >= 0) {
              bestRatio = entry.intersectionRatio;
              bestIdx = idx;
            }
          }
        }
        if (bestIdx >= 0) {
          setActiveMilestoneIndex(bestIdx);
        }
      },
      {
        rootMargin: "-26% 0px -42% 0px",
        threshold: [0.25, 0.5, 0.8],
      }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [showThesis]);

  // Compute 8-quarter financial projections in real time
  const modelProjections = useMemo<QuarterModelRow[]>(() => {
    const rows: QuarterModelRow[] = [];
    let currentArr = 3520; // Starting ARR in 万元 (26Q1 baseline)
    const quarterlyRetentionFactor = Math.pow(ndr / 100, 0.25);
    const acvFactor = acvWan / 28;

    for (let i = 0; i < MODEL_QUARTERS.length; i++) {
      const retainedBase = i === 0 ? currentArr * 0.82 : currentArr * 0.94;
      const expansionFromCohort =
        i === 0
          ? currentArr * 0.18
          : currentArr * Math.max(0.02, quarterlyRetentionFactor - 0.94);
      const newLogoArr =
        i === 0
          ? 0
          : currentArr * (growthRate / 100) * (0.62 + 0.38 * acvFactor);

      const totalArr =
        i === 0 ? currentArr : retainedBase + expansionFromCohort + newLogoArr;
      const retainedArr = i === 0 ? retainedBase : retainedBase;
      const newAndExpansionArr = Math.max(0, totalArr - retainedArr);

      // Gross margin improves gently with scale (80% -> 86%)
      const grossMarginPct = Math.min(
        86.5,
        79.5 + (totalArr / 14000) * 6.5 + (acvWan - 22) * 0.04
      );

      // Quarterly operating cashflow: quarterly gross profit minus scaled OpEx
      const quarterlyRevenue = totalArr / 4;
      const quarterlyGrossProfit = quarterlyRevenue * (grossMarginPct / 100);
      const quarterlyOpEx = 1120 + totalArr * 0.042 + i * 38;
      const quarterlyCashflow = quarterlyGrossProfit - quarterlyOpEx;

      rows.push({
        quarter: MODEL_QUARTERS[i].full,
        shortLabel: MODEL_QUARTERS[i].short,
        retainedArr,
        newAndExpansionArr,
        totalArr,
        grossMarginPct,
        quarterlyCashflow,
        isBreakEven: totalArr >= BREAK_EVEN_ARR_WAN || quarterlyCashflow >= 0,
      });

      currentArr = totalArr;
    }
    return rows;
  }, [growthRate, acvWan, ndr]);

  const maxModelArr = useMemo(() => {
    const peak = Math.max(
      BREAK_EVEN_ARR_WAN * 1.15,
      ...modelProjections.map((r) => r.totalArr)
    );
    return Math.ceil(peak / 2000) * 2000;
  }, [modelProjections]);

  const breakEvenQuarter = useMemo(() => {
    const hit = modelProjections.find((r) => r.isBreakEven);
    return hit ? hit.quarter : "2028+";
  }, [modelProjections]);

  const finalQuarter = modelProjections[modelProjections.length - 1];

  // Half-year editorial summary rows for the financial table
  const halfYearTableRows = useMemo(() => {
    const picks = [
      { period: "2026 H1", row: modelProjections[1] },
      { period: "2026 H2", row: modelProjections[3] },
      { period: "2027 H1", row: modelProjections[5] },
      { period: "2027 H2", row: modelProjections[7] },
    ];
    return picks;
  }, [modelProjections]);

  const activeScenarioId = useMemo(() => {
    const match = SIMULATOR_SCENARIOS.find(
      (s) =>
        s.growthRate === growthRate && s.acvWan === acvWan && s.ndr === ndr
    );
    return match?.id ?? null;
  }, [growthRate, acvWan, ndr]);

  const applyScenario = useCallback((scenario: SimulatorScenario) => {
    tactileSound.playClick();
    setGrowthRate(scenario.growthRate);
    setAcvWan(scenario.acvWan);
    setNdr(scenario.ndr);
  }, []);

  const handleCopyContact = useCallback(() => {
    tactileSound.playClick();
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText("ir@xingtu-capital.cn").catch(() => {});
    }
    setCopiedContact(true);
    window.setTimeout(() => setCopiedContact(false), 2200);
  }, []);

  const handlePrimaryCta = useCallback(() => {
    tactileSound.playClick();
    setBookingConfirmed((prev) => !prev);
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    tactileSound.playClick();
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  // Precompute SVG geometry for the Thesis Multi-Curve Chart
  const thesisChartGeometry = useMemo(() => {
    const width = 620;
    const height = 286;
    const padLeft = 56;
    const padRight = 24;
    const padTop = 26;
    const padBottom = 34;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;
    const yMax = 12000; // ¥1.2 亿

    const xFor = (i: number) =>
      padLeft + (i / (THESIS_CHART_SERIES.length - 1)) * plotW;
    const yFor = (val: number) => padTop + plotH - (val / yMax) * plotH;

    const totalPts = THESIS_CHART_SERIES.map((d, i) => ({
      x: xFor(i),
      y: yFor(d.totalArr),
    }));
    const grossPts = THESIS_CHART_SERIES.map((d, i) => ({
      x: xFor(i),
      y: yFor(d.grossProfit),
    }));
    const expansionPts = THESIS_CHART_SERIES.map((d, i) => ({
      x: xFor(i),
      y: yFor(d.expansionArr),
    }));

    const totalPath = buildSmoothPath(totalPts);
    const grossPath = buildSmoothPath(grossPts);
    const expansionPath = buildSmoothPath(expansionPts);
    const areaPath = `${totalPath} L ${totalPts[totalPts.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${totalPts[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

    const yTicks = [0, 3000, 6000, 9000, 12000].map((v) => ({
      value: v,
      y: yFor(v),
      label: v === 0 ? "¥0" : v >= 10000 ? `¥${(v / 10000).toFixed(1)}亿` : `¥${v}万`,
    }));

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotW,
      plotH,
      totalPts,
      grossPts,
      expansionPts,
      totalPath,
      grossPath,
      expansionPath,
      areaPath,
      yTicks,
    };
  }, []);

  const activeMilestone =
    PITCH_MILESTONES[activeMilestoneIndex] ?? PITCH_MILESTONES[0];
  const focusPt =
    thesisChartGeometry.totalPts[activeMilestone.focusQuarterIndex] ??
    thesisChartGeometry.totalPts[0];
  const focusSeriesPoint =
    THESIS_CHART_SERIES[activeMilestone.focusQuarterIndex] ??
    THESIS_CHART_SERIES[0];
  const [spanStart, spanEnd] = activeMilestone.highlightSpan;
  const spanX1 = thesisChartGeometry.totalPts[spanStart]?.x ?? 0;
  const spanX2 = thesisChartGeometry.totalPts[spanEnd]?.x ?? 0;

  const inspectedQuarter =
    hoveredQuarterIdx !== null
      ? modelProjections[hoveredQuarterIdx]
      : finalQuarter;

  const hasCustomMedia = Boolean(wb?.customMedia?.dataUrl);
  const hasStagePlugin =
    Boolean(merged.plugins.stagePlugin) &&
    merged.plugins.stagePlugin !== "default";

  const rootStyle = {
    "--pitch-accent": merged.accentColor,
    "--pitch-accent-rgb": accentRgb,
  } as React.CSSProperties;

  return (
    <div
      style={rootStyle}
      className={cn(
        "relative w-full bg-[#0B0C10] text-[#F8FAFC] antialiased selection:bg-[rgba(var(--pitch-accent-rgb),0.3)] selection:text-white",
        embedded ? "min-h-full" : "min-h-screen"
      )}
    >
      {merged.plugins.enablePreloader && (
        <CinematicPreloader
          brandText={merged.brandName}
          style="split-curtain"
          bgColor="#0B0C10"
          accentColor={merged.accentColor}
          contained={embedded}
        />
      )}

      {/* Editorial Top Masthead */}
      <header className="relative z-20 border-b border-white/10 bg-[#0B0C10]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6 sm:px-10">
          <EditableSlot
            id="pitch-brand"
            kind="brand"
            label="机构品牌"
            inlineTextField="brandName"
            className="inline-flex items-center"
          >
            <div className="inline-flex items-center gap-3">
              <span
                className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-white/15 bg-white/[0.04]"
                aria-hidden="true"
              >
                <span
                  className="h-2 w-2 rounded-[1px]"
                  style={{ backgroundColor: merged.accentColor }}
                />
              </span>
              <span className="text-[13px] font-medium tracking-[0.02em] text-[#F8FAFC]">
                {merged.brandName}
              </span>
            </div>
          </EditableSlot>

          <nav
            aria-label="企划目录"
            className="hidden items-center gap-7 text-[12px] text-[#94A3B8] md:flex"
          >
            {showThesis && (
              <button
                type="button"
                onClick={() => scrollToSection("pitch-thesis")}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                01 增长论点
              </button>
            )}
            {showModel && (
              <button
                type="button"
                onClick={() => scrollToSection("pitch-model")}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                02 测算模型
              </button>
            )}
            {showRoadmap && (
              <button
                type="button"
                onClick={() => scrollToSection("pitch-roadmap")}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                03 路线图
              </button>
            )}
            {showCta && (
              <button
                type="button"
                onClick={() => scrollToSection("pitch-cta")}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                04 深度交流
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden rounded border border-white/10 bg-white/[0.02] px-2.5 py-1 font-mono text-[11px] tracking-[0.06em] text-[#94A3B8] sm:inline-block">
              FY 2026 · 机密阅览
            </span>
            {showCta && (
              <button
                type="button"
                onClick={() => scrollToSection("pitch-cta")}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[12px] font-medium text-[#F8FAFC] transition-colors hover:border-white/25 hover:bg-white/[0.08]"
              >
                <span>{merged.ctaText}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#94A3B8]" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* SECTION 1: HERO — Calm Executive Cover */}
      {showHero && (
        <section className="relative overflow-hidden border-b border-white/10">
          {/* Optional Custom Media / Stage Plugin Backdrop (editable in Whiteboard) */}
          <EditableSlot
            id="pitch-stage"
            kind="stage"
            label="封面背景舞台"
            className="pointer-events-auto absolute inset-0 z-0"
          >
            <div className="relative h-full w-full overflow-hidden">
              {hasCustomMedia && wb?.customMedia ? (
                <>
                  <CustomMediaStage
                    media={wb.customMedia}
                    className="absolute inset-0 h-full w-full"
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(180deg, rgba(11,12,16,0.58) 0%, rgba(11,12,16,0.82) 72%, #0B0C10 100%)",
                    }}
                  />
                </>
              ) : hasStagePlugin ? (
                <>
                  <StagePluginRenderer
                    pluginId={merged.plugins.stagePlugin}
                    accentColor={merged.accentColor}
                    motionSpeed={safeSpeed}
                    params={
                      merged.plugins.pluginParams?.[merged.plugins.stagePlugin]
                    }
                    enabled={merged.enableWebGL}
                    className="absolute inset-0 h-full w-full opacity-40"
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(180deg, rgba(11,12,16,0.62) 0%, rgba(11,12,16,0.88) 76%, #0B0C10 100%)",
                    }}
                  />
                </>
              ) : (
                <>
                  {/* Architectural hairline grid + understated accent wash */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      backgroundImage:
                        "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
                      backgroundSize: "72px 72px",
                      maskImage:
                        "linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.2) 70%, transparent 100%)",
                    }}
                  />
                  <div
                    className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full blur-[120px]"
                    style={{
                      background:
                        "radial-gradient(circle, rgba(var(--pitch-accent-rgb), 0.14) 0%, rgba(var(--pitch-accent-rgb), 0) 70%)",
                    }}
                  />
                </>
              )}
            </div>
          </EditableSlot>

          <div className="relative z-10 mx-auto max-w-6xl px-6 pt-20 pb-20 sm:px-10 sm:pt-24 sm:pb-24">
            {/* Eyebrow */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 / safeSpeed }}
              className="mb-8 flex items-center gap-3"
            >
              <span
                className="h-px w-8"
                style={{ backgroundColor: merged.accentColor }}
              />
              <span className="font-mono text-[11px] font-medium tracking-[0.16em] text-[#94A3B8] uppercase">
                ANNUAL EXECUTIVE BRIEFING · 2026
              </span>
            </motion.div>

            {/* Headline */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 / safeSpeed, delay: 0.05 }}
              className="max-w-4xl"
            >
              <EditableSlot
                id="pitch-headline"
                kind="headline"
                label="主标题"
                inlineTextField="heroTitle"
                className="inline-block max-w-full"
              >
                <HeadlinePluginRenderer
                  pluginId={merged.plugins.headlinePlugin}
                  text={merged.heroTitle}
                  accentColor={merged.accentColor}
                  motionSpeed={safeSpeed}
                  params={
                    merged.plugins.pluginParams?.[merged.plugins.headlinePlugin]
                  }
                  className="text-4xl font-semibold tracking-[-0.03em] text-[#F8FAFC] sm:text-5xl lg:text-[56px] lg:leading-[1.12]"
                  fallback={
                    <h1 className="whitespace-pre-line text-4xl font-semibold tracking-[-0.03em] text-[#F8FAFC] sm:text-5xl lg:text-[56px] lg:leading-[1.12]">
                      {merged.heroTitle}
                    </h1>
                  }
                />
              </EditableSlot>
            </motion.div>

            {/* Subtitle */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 / safeSpeed, delay: 0.12 }}
              className="mt-6 max-w-2xl"
            >
              <EditableSlot
                id="pitch-subtitle"
                kind="subtitle"
                label="副标题摘要"
                inlineTextField="heroSubtitle"
                className="inline-block max-w-full"
              >
                <p className="text-base leading-[1.8] text-[#94A3B8] sm:text-[18px]">
                  {merged.heroSubtitle}
                </p>
              </EditableSlot>
            </motion.div>

            {/* Action Row */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 / safeSpeed, delay: 0.18 }}
              className="mt-10 flex flex-wrap items-center gap-4"
            >
              <EditableSlot
                id="pitch-cta"
                kind="cta"
                label="主行动按钮"
                inlineTextField="ctaText"
                className="inline-block"
              >
                <ButtonPluginRenderer
                  pluginId={merged.plugins.buttonPlugin}
                  label={merged.ctaText}
                  accentColor={merged.accentColor}
                  params={
                    merged.plugins.pluginParams?.[merged.plugins.buttonPlugin]
                  }
                  onClick={() => scrollToSection("pitch-cta")}
                  fallback={
                    <button
                      type="button"
                      onClick={() => scrollToSection("pitch-cta")}
                      className="inline-flex items-center gap-2 rounded-md px-5 py-3 text-[14px] font-medium text-white transition-all hover:brightness-110"
                      style={{ backgroundColor: merged.accentColor }}
                    >
                      <span>{merged.ctaText}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  }
                />
              </EditableSlot>

              {showModel && (
                <button
                  type="button"
                  onClick={() => scrollToSection("pitch-model")}
                  className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/[0.02] px-5 py-3 text-[14px] font-medium text-[#CBD5E1] transition-colors hover:border-white/20 hover:bg-white/[0.05] hover:text-white"
                >
                  <span>进入实时测算模型</span>
                  <ArrowDownRight className="h-4 w-4 text-[#64748B]" />
                </button>
              )}
            </motion.div>

            {/* 3 Crisp Headline KPI Figures */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 / safeSpeed, delay: 0.24 }}
              className="mt-16 grid grid-cols-1 divide-y divide-white/10 border-y border-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0"
            >
              {HERO_METRICS.map((kpi) => (
                <div
                  key={kpi.id}
                  className="py-7 sm:px-8 sm:first:pl-0 sm:last:pr-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium tracking-[0.04em] text-[#94A3B8]">
                      {kpi.label}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-emerald-400 tabular-nums">
                      {kpi.delta}
                    </span>
                  </div>
                  <div className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#F8FAFC] tabular-nums sm:text-[38px]">
                    {kpi.value}
                  </div>
                  <p className="mt-2.5 text-[12px] leading-relaxed text-[#64748B]">
                    {kpi.footnote}
                  </p>
                </div>
              ))}
            </motion.div>
          </div>
        </section>
      )}

      {/* SECTION 2: THESIS — 2-Column Scrollytelling Editorial Narrative + Precision SVG Chart */}
      {showThesis && (
        <section
          id="pitch-thesis"
          className="relative border-b border-white/10 py-20 sm:py-28"
        >
          <div className="mx-auto max-w-6xl px-6 sm:px-10">
            {/* Section Heading */}
            <div className="mb-14 flex flex-col justify-between gap-4 border-b border-white/10 pb-8 md:flex-row md:items-end">
              <div>
                <p className="font-mono text-[11px] tracking-[0.16em] text-[#64748B] uppercase">
                  01 / INVESTMENT THESIS
                </p>
                <h2 className="mt-2.5 text-2xl font-semibold tracking-[-0.02em] text-[#F8FAFC] sm:text-[32px]">
                  核心增长论点与曲线验证
                </h2>
              </div>
              <p className="max-w-md text-[13px] leading-relaxed text-[#94A3B8]">
                点击或滚动阅读左侧四项结构性论点，右侧多曲线图表将同步定位至对应的财务拐点与留存贡献。
              </p>
            </div>

            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Column: 4 Numbered Investment Highlights */}
              <div className="space-y-4 lg:col-span-5">
                {PITCH_MILESTONES.map((item, idx) => {
                  const isActive = idx === activeMilestoneIndex;
                  return (
                    <button
                      key={item.index}
                      ref={(el) => {
                        milestoneRefs.current[idx] = el;
                      }}
                      type="button"
                      data-thesis-index={idx}
                      onClick={() => {
                        tactileSound.playClick();
                        setActiveMilestoneIndex(idx);
                      }}
                      className={cn(
                        "group relative w-full rounded-lg border text-left transition-all duration-200",
                        isActive
                          ? "border-white/20 bg-[#11131A] p-6"
                          : "border-white/[0.07] bg-transparent p-6 hover:border-white/15 hover:bg-white/[0.02]"
                      )}
                    >
                      {/* Active architectural left indicator bar */}
                      <span
                        className="absolute top-4 bottom-4 left-0 w-[2px] rounded-full transition-opacity duration-200"
                        style={{
                          backgroundColor: merged.accentColor,
                          opacity: isActive ? 1 : 0,
                        }}
                      />

                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] tracking-[0.14em] text-[#64748B]">
                          {item.index} · {item.tag}
                        </span>
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full transition-colors",
                            isActive ? "opacity-100" : "bg-white/15 opacity-50"
                          )}
                          style={
                            isActive
                              ? { backgroundColor: merged.accentColor }
                              : undefined
                          }
                        />
                      </div>

                      <h3
                        className={cn(
                          "mt-2.5 text-[17px] font-semibold tracking-[-0.01em] transition-colors",
                          isActive
                            ? "text-[#F8FAFC]"
                            : "text-[#CBD5E1] group-hover:text-[#F8FAFC]"
                        )}
                      >
                        {item.title}
                      </h3>

                      <p className="mt-2.5 text-[13px] leading-[1.75] text-[#94A3B8]">
                        {item.summary}
                      </p>

                      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/[0.08] pt-4">
                        <div>
                          <div className="text-[11px] text-[#64748B]">
                            {item.metricLabel}
                          </div>
                          <div className="mt-1 font-mono text-[16px] font-semibold text-[#F8FAFC] tabular-nums">
                            {item.metricValue}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#64748B]">
                            {item.secondaryLabel}
                          </div>
                          <div className="mt-1 font-mono text-[16px] font-semibold text-[#CBD5E1] tabular-nums">
                            {item.secondaryValue}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Column: Sticky Precision SVG Multi-Curve Chart */}
              <div className="lg:sticky lg:top-20 lg:col-span-7">
                <div className="rounded-lg border border-white/10 bg-[#101218] p-6 sm:p-8">
                  {/* Chart Header */}
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-[#64748B]">
                        <span>CHAPTER {activeMilestone.index}</span>
                        <span>·</span>
                        <span>MULTI-CURVE TRAJECTORY</span>
                      </div>
                      <h3 className="mt-1.5 text-[18px] font-semibold text-[#F8FAFC]">
                        {activeMilestone.chartAnnotation}
                      </h3>
                      <p className="mt-1 text-[12px] text-[#94A3B8]">
                        {activeMilestone.chartSubnote}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-[#64748B]">
                        阶段焦点 ARR ({focusSeriesPoint.quarter})
                      </div>
                      <div className="mt-1 font-mono text-2xl font-semibold text-[#F8FAFC] tabular-nums">
                        {formatWan(focusSeriesPoint.totalArr)}
                      </div>
                    </div>
                  </div>

                  {/* Precision SVG Multi-Curve Chart */}
                  <div className="mt-6 w-full">
                    <svg
                      viewBox={`0 0 ${thesisChartGeometry.width} ${thesisChartGeometry.height}`}
                      className="h-auto w-full overflow-visible"
                      role="img"
                      aria-label="核心增长多曲线图：总经常性收入、年化毛利与存量增购"
                    >
                      <defs>
                        <linearGradient
                          id="pitch-arr-area"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor={merged.accentColor}
                            stopOpacity="0.22"
                          />
                          <stop
                            offset="100%"
                            stopColor={merged.accentColor}
                            stopOpacity="0.0"
                          />
                        </linearGradient>
                      </defs>

                      {/* Horizontal Hairline Grid & Y-Axis Labels */}
                      {thesisChartGeometry.yTicks.map((tick) => (
                        <g key={tick.value}>
                          <line
                            x1={thesisChartGeometry.padLeft}
                            x2={
                              thesisChartGeometry.width -
                              thesisChartGeometry.padRight
                            }
                            y1={tick.y}
                            y2={tick.y}
                            stroke="rgba(255,255,255,0.07)"
                            strokeWidth={1}
                          />
                          <text
                            x={thesisChartGeometry.padLeft - 10}
                            y={tick.y + 4}
                            textAnchor="end"
                            fill="#64748B"
                            fontSize={10.5}
                            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                          >
                            {tick.label}
                          </text>
                        </g>
                      ))}

                      {/* Highlighted Active Phase Band */}
                      <motion.rect
                        initial={false}
                        animate={{
                          x: Math.max(thesisChartGeometry.padLeft, spanX1 - 12),
                          width: Math.max(28, spanX2 - spanX1 + 24),
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 220,
                          damping: 28,
                        }}
                        y={thesisChartGeometry.padTop}
                        height={thesisChartGeometry.plotH}
                        fill={`rgba(${accentRgb}, 0.07)`}
                        rx={3}
                      />

                      {/* Subtle Area under Primary ARR Curve */}
                      <path
                        d={thesisChartGeometry.areaPath}
                        fill="url(#pitch-arr-area)"
                      />

                      {/* Curve 3: Existing Cohort Expansion ARR */}
                      <motion.path
                        d={thesisChartGeometry.expansionPath}
                        fill="none"
                        stroke="#94A3B8"
                        strokeWidth={1.6}
                        strokeDasharray="4 4"
                        initial={{ pathLength: 0, opacity: 0.4 }}
                        whileInView={{ pathLength: 1, opacity: 0.85 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{ duration: 0.9 / safeSpeed, ease: "easeOut" }}
                      />

                      {/* Curve 2: Annualized Gross Profit */}
                      <motion.path
                        d={thesisChartGeometry.grossPath}
                        fill="none"
                        stroke="#10B981"
                        strokeWidth={1.85}
                        initial={{ pathLength: 0, opacity: 0.5 }}
                        whileInView={{ pathLength: 1, opacity: 0.95 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{
                          duration: 0.95 / safeSpeed,
                          delay: 0.08,
                          ease: "easeOut",
                        }}
                      />

                      {/* Curve 1: Total ARR */}
                      <motion.path
                        d={thesisChartGeometry.totalPath}
                        fill="none"
                        stroke={merged.accentColor}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{
                          duration: 1.05 / safeSpeed,
                          ease: "easeOut",
                        }}
                      />

                      {/* Vertical Hairline Guide for Active Milestone */}
                      <motion.line
                        initial={false}
                        animate={{ x1: focusPt.x, x2: focusPt.x }}
                        transition={{
                          type: "spring",
                          stiffness: 260,
                          damping: 30,
                        }}
                        y1={thesisChartGeometry.padTop}
                        y2={
                          thesisChartGeometry.padTop + thesisChartGeometry.plotH
                        }
                        stroke="rgba(248,250,252,0.32)"
                        strokeWidth={1}
                        strokeDasharray="3 3"
                      />

                      {/* Subtle Data Nodes on Primary Curve */}
                      {thesisChartGeometry.totalPts.map((pt, i) => {
                        const isFocus = i === activeMilestone.focusQuarterIndex;
                        return (
                          <g key={THESIS_CHART_SERIES[i].quarter}>
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isFocus ? 5 : 3}
                              fill={isFocus ? "#F8FAFC" : "#0B0C10"}
                              stroke={merged.accentColor}
                              strokeWidth={isFocus ? 2.5 : 1.75}
                            />
                            {isFocus && (
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={10}
                                fill="none"
                                stroke={merged.accentColor}
                                strokeOpacity={0.35}
                                strokeWidth={1.5}
                              />
                            )}
                          </g>
                        );
                      })}

                      {/* X-Axis Quarter Labels */}
                      {THESIS_CHART_SERIES.map((d, i) => {
                        const pt = thesisChartGeometry.totalPts[i];
                        const isFocus = i === activeMilestone.focusQuarterIndex;
                        return (
                          <text
                            key={d.quarter}
                            x={pt.x}
                            y={thesisChartGeometry.height - 8}
                            textAnchor="middle"
                            fill={isFocus ? "#F8FAFC" : "#64748B"}
                            fontWeight={isFocus ? 600 : 400}
                            fontSize={11}
                            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                          >
                            {d.quarter}
                          </text>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Chart Legend & Active Point Breakdown */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-[12px]">
                    <div className="flex flex-wrap items-center gap-5 text-[#94A3B8]">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-[2.5px] w-4 rounded-full"
                          style={{ backgroundColor: merged.accentColor }}
                        />
                        总经常性收入 ARR
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span className="h-[2px] w-4 rounded-full bg-emerald-500" />
                        年化毛利贡献
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span className="h-0 w-4 border-t border-dashed border-[#94A3B8]" />
                        存量增购收入
                      </span>
                    </div>
                  </div>

                  {/* Compact Precision Readout Strip */}
                  <div className="mt-5 grid grid-cols-3 divide-x divide-white/10 rounded-md border border-white/10 bg-[#0B0C10]">
                    <div className="px-4 py-3">
                      <div className="text-[11px] text-[#64748B]">当期总 ARR</div>
                      <div className="mt-1 font-mono text-[14px] font-semibold text-[#F8FAFC] tabular-nums">
                        {formatWan(focusSeriesPoint.totalArr)}
                      </div>
                    </div>
                    <div className="px-4 py-3">
                      <div className="text-[11px] text-[#64748B]">年化毛利</div>
                      <div className="mt-1 font-mono text-[14px] font-semibold text-emerald-400 tabular-nums">
                        {formatWan(focusSeriesPoint.grossProfit)}
                      </div>
                    </div>
                    <div className="px-4 py-3">
                      <div className="text-[11px] text-[#64748B]">存量增购</div>
                      <div className="mt-1 font-mono text-[14px] font-semibold text-[#CBD5E1] tabular-nums">
                        {formatWan(focusSeriesPoint.expansionArr)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: MODEL — Boardroom-Clean Interactive Growth & Break-even Simulator */}
      {showModel && (
        <section
          id="pitch-model"
          className="relative border-b border-white/10 py-20 sm:py-28"
        >
          <div className="mx-auto max-w-6xl px-6 sm:px-10">
            {/* Section Header + 3 Scenario Pills */}
            <div className="mb-12 flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end">
              <div>
                <p className="font-mono text-[11px] tracking-[0.16em] text-[#64748B] uppercase">
                  02 / INTERACTIVE FINANCIAL MODEL
                </p>
                <h2 className="mt-2.5 text-2xl font-semibold tracking-[-0.02em] text-[#F8FAFC] sm:text-[32px]">
                  增长与盈亏平衡实时测算
                </h2>
              </div>

              {/* 3 Scenario Pills: 保守 / 基准 / 乐观 */}
              <div
                role="group"
                aria-label="测算情景切换"
                className="inline-flex self-start rounded-md border border-white/10 bg-[#101218] p-1 md:self-auto"
              >
                {SIMULATOR_SCENARIOS.map((scenario) => {
                  const active = activeScenarioId === scenario.id;
                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => applyScenario(scenario)}
                      className={cn(
                        "rounded-[4px] px-4 py-1.5 text-[12px] font-medium transition-colors",
                        active
                          ? "text-white"
                          : "text-[#94A3B8] hover:text-[#F8FAFC]"
                      )}
                      style={
                        active
                          ? { backgroundColor: merged.accentColor }
                          : undefined
                      }
                    >
                      {scenario.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Unified Architectural Simulator Frame */}
            <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-white/10 bg-[#101218] lg:grid-cols-12">
              {/* Left Controls: 3 Crisp Sliders + Output Summary */}
              <div className="flex flex-col justify-between border-b border-white/10 p-6 sm:p-7 lg:col-span-4 lg:border-r lg:border-b-0">
                <div className="space-y-7">
                  <div>
                    <div className="flex items-baseline justify-between">
                      <label
                        htmlFor="slider-growth"
                        className="text-[13px] font-medium text-[#CBD5E1]"
                      >
                        季度新增增速 (QoQ)
                      </label>
                      <span className="font-mono text-[15px] font-semibold text-[#F8FAFC] tabular-nums">
                        {growthRate}%
                      </span>
                    </div>
                    <input
                      id="slider-growth"
                      type="range"
                      min={10}
                      max={45}
                      step={1}
                      value={growthRate}
                      onChange={(e) => setGrowthRate(Number(e.target.value))}
                      style={{ accentColor: merged.accentColor }}
                      className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10"
                    />
                    <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[#64748B]">
                      <span>10%</span>
                      <span>基准 24%</span>
                      <span>45%</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between">
                      <label
                        htmlFor="slider-acv"
                        className="text-[13px] font-medium text-[#CBD5E1]"
                      >
                        平均客单价 (ACV)
                      </label>
                      <span className="font-mono text-[15px] font-semibold text-[#F8FAFC] tabular-nums">
                        ¥{acvWan} 万
                      </span>
                    </div>
                    <input
                      id="slider-acv"
                      type="range"
                      min={12}
                      max={60}
                      step={2}
                      value={acvWan}
                      onChange={(e) => setAcvWan(Number(e.target.value))}
                      style={{ accentColor: merged.accentColor }}
                      className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10"
                    />
                    <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[#64748B]">
                      <span>¥12 万</span>
                      <span>基准 ¥28 万</span>
                      <span>¥60 万</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between">
                      <label
                        htmlFor="slider-ndr"
                        className="text-[13px] font-medium text-[#CBD5E1]"
                      >
                        净收入留存率 (NDR)
                      </label>
                      <span className="font-mono text-[15px] font-semibold text-[#F8FAFC] tabular-nums">
                        {ndr}%
                      </span>
                    </div>
                    <input
                      id="slider-ndr"
                      type="range"
                      min={105}
                      max={165}
                      step={1}
                      value={ndr}
                      onChange={(e) => setNdr(Number(e.target.value))}
                      style={{ accentColor: merged.accentColor }}
                      className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10"
                    />
                    <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[#64748B]">
                      <span>105%</span>
                      <span>基准 146%</span>
                      <span>165%</span>
                    </div>
                  </div>
                </div>

                {/* Key Model Outputs */}
                <div className="mt-8 space-y-3 border-t border-white/10 pt-6 text-[13px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#94A3B8]">预计盈亏平衡</span>
                    <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                      {breakEvenQuarter}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#94A3B8]">8 季度期末 ARR</span>
                    <span className="font-mono font-semibold text-[#F8FAFC] tabular-nums">
                      {formatWan(finalQuarter.totalArr)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#94A3B8]">期末季度净现金流</span>
                    <span
                      className={cn(
                        "font-mono font-semibold tabular-nums",
                        finalQuarter.quarterlyCashflow >= 0
                          ? "text-emerald-400"
                          : "text-[#CBD5E1]"
                      )}
                    >
                      {formatSignedWan(finalQuarter.quarterlyCashflow)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Panel: Crisp 8-Quarter Stacked Bar Chart + Financial Summary Table */}
              <div className="p-6 sm:p-8 lg:col-span-8">
                {/* Active Quarter Readout Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-4 text-[12px] text-[#94A3B8]">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-[2px] bg-[#334155]" />
                      存量留存 ARR
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-[2px]"
                        style={{ backgroundColor: merged.accentColor }}
                      />
                      新增与增购
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-0 w-4 border-t border-dashed border-emerald-400/80" />
                      盈亏平衡线 ({formatWan(BREAK_EVEN_ARR_WAN)})
                    </span>
                  </div>
                  <div className="font-mono text-[12px] text-[#CBD5E1] tabular-nums">
                    {inspectedQuarter.quarter} · 总 ARR{" "}
                    <span className="font-semibold text-[#F8FAFC]">
                      {formatWan(inspectedQuarter.totalArr)}
                    </span>
                  </div>
                </div>

                {/* Stacked Bar Chart */}
                <div className="relative mt-6 h-[240px] w-full pt-6">
                  {/* Break-even Reference Line */}
                  <div
                    className="pointer-events-none absolute right-0 left-0 z-10 border-t border-dashed border-emerald-400/55"
                    style={{
                      bottom: `${Math.min(
                        92,
                        Math.max(8, (BREAK_EVEN_ARR_WAN / maxModelArr) * 100)
                      )}%`,
                    }}
                  >
                    <span className="absolute -top-5 right-0 rounded bg-[#0B0C10] px-1.5 py-0.5 font-mono text-[10px] text-emerald-400">
                      盈亏平衡线
                    </span>
                  </div>

                  <div className="grid h-full grid-cols-8 items-end gap-2.5 sm:gap-4">
                    {modelProjections.map((row, idx) => {
                      const totalPct = Math.min(
                        100,
                        (row.totalArr / maxModelArr) * 100
                      );
                      const retainedRatio =
                        row.totalArr > 0 ? row.retainedArr / row.totalArr : 0;
                      const isHovered = hoveredQuarterIdx === idx;

                      return (
                        <div
                          key={row.quarter}
                          onMouseEnter={() => setHoveredQuarterIdx(idx)}
                          onMouseLeave={() => setHoveredQuarterIdx(null)}
                          className="group flex h-full flex-col items-center justify-end"
                        >
                          <span
                            className={cn(
                              "mb-2 font-mono text-[10px] tabular-nums transition-colors",
                              isHovered
                                ? "text-[#F8FAFC]"
                                : "text-[#64748B] group-hover:text-[#CBD5E1]"
                            )}
                          >
                            {row.totalArr >= 10000
                              ? `${(row.totalArr / 10000).toFixed(1)}亿`
                              : `${Math.round(row.totalArr)}`}
                          </span>

                          <div className="relative flex h-[176px] w-full items-end">
                            <motion.div
                              initial={false}
                              animate={{ height: `${Math.max(6, totalPct)}%` }}
                              transition={{
                                type: "spring",
                                stiffness: 240,
                                damping: 28,
                              }}
                              className={cn(
                                "flex w-full flex-col overflow-hidden rounded-t-[3px] transition-opacity",
                                hoveredQuarterIdx !== null && !isHovered
                                  ? "opacity-65"
                                  : "opacity-100"
                              )}
                            >
                              {/* Top segment: New + Expansion ARR */}
                              <div
                                className="w-full"
                                style={{
                                  flexGrow: Math.max(0.05, 1 - retainedRatio),
                                  backgroundColor: merged.accentColor,
                                }}
                              />
                              {/* Bottom segment: Retained Base ARR */}
                              <div
                                className="w-full bg-[#334155]"
                                style={{
                                  flexGrow: Math.max(0.05, retainedRatio),
                                }}
                              />
                            </motion.div>
                          </div>

                          <span
                            className={cn(
                              "mt-2.5 font-mono text-[11px] tabular-nums",
                              row.isBreakEven
                                ? "text-emerald-400"
                                : "text-[#64748B]"
                            )}
                          >
                            {row.shortLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Editorial Financial Summary Table */}
                <div className="mt-8 overflow-x-auto border-t border-white/10 pt-5">
                  <table className="w-full border-collapse text-left text-[12px]">
                    <thead>
                      <tr className="border-b border-white/10 font-mono text-[11px] tracking-[0.06em] text-[#64748B]">
                        <th className="py-2.5 pr-4 font-medium">财务周期</th>
                        <th className="py-2.5 pr-4 font-medium">期末 ARR</th>
                        <th className="py-2.5 pr-4 font-medium">估算毛利率</th>
                        <th className="py-2.5 pr-4 font-medium">季度净现金流</th>
                        <th className="py-2.5 text-right font-medium">状态</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] tabular-nums">
                      {halfYearTableRows.map(({ period, row }) => (
                        <tr
                          key={period}
                          className="transition-colors hover:bg-white/[0.02]"
                        >
                          <td className="py-3 pr-4 font-mono text-[#CBD5E1]">
                            {period}
                          </td>
                          <td className="py-3 pr-4 font-mono font-medium text-[#F8FAFC]">
                            {formatWan(row.totalArr)}
                          </td>
                          <td className="py-3 pr-4 font-mono text-[#94A3B8]">
                            {row.grossMarginPct.toFixed(1)}%
                          </td>
                          <td
                            className={cn(
                              "py-3 pr-4 font-mono",
                              row.quarterlyCashflow >= 0
                                ? "text-emerald-400"
                                : "text-[#94A3B8]"
                            )}
                          >
                            {formatSignedWan(row.quarterlyCashflow)}
                          </td>
                          <td className="py-3 text-right">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 text-[11px]",
                                row.isBreakEven
                                  ? "text-emerald-400"
                                  : "text-[#94A3B8]"
                              )}
                            >
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  row.isBreakEven
                                    ? "bg-emerald-400"
                                    : "bg-white/30"
                                )}
                              />
                              {row.isBreakEven ? "正向盈利" : "扩张投入"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 4: ROADMAP — Capital Allocation & Clean Milestone Table */}
      {showRoadmap && (
        <section
          id="pitch-roadmap"
          className="relative border-b border-white/10 py-20 sm:py-28"
        >
          <div className="mx-auto max-w-6xl px-6 sm:px-10">
            <div className="mb-12 flex flex-col justify-between gap-4 border-b border-white/10 pb-8 md:flex-row md:items-end">
              <div>
                <p className="font-mono text-[11px] tracking-[0.16em] text-[#64748B] uppercase">
                  03 / CAPITAL & EXECUTION ROADMAP
                </p>
                <h2 className="mt-2.5 text-2xl font-semibold tracking-[-0.02em] text-[#F8FAFC] sm:text-[32px]">
                  资金规划与关键交付里程碑
                </h2>
              </div>
              <div className="font-mono text-[12px] text-[#94A3B8]">
                计划配置总额 · <span className="text-[#F8FAFC]">¥1.20 亿</span>
              </div>
            </div>

            {/* Capital Allocation Proportion Bar + 3-Column Editorial Breakdown */}
            <div className="mb-12 rounded-lg border border-white/10 bg-[#101218] p-6 sm:p-7">
              <div className="flex h-2 w-full overflow-hidden rounded-[2px] bg-white/10">
                <div
                  style={{
                    width: `${FUND_ALLOCATION[0].percent}%`,
                    backgroundColor: merged.accentColor,
                  }}
                />
                <div
                  className="bg-[#64748B]"
                  style={{ width: `${FUND_ALLOCATION[1].percent}%` }}
                />
                <div
                  className="bg-[#334155]"
                  style={{ width: `${FUND_ALLOCATION[2].percent}%` }}
                />
              </div>

              <div className="mt-6 grid grid-cols-1 divide-y divide-white/10 md:grid-cols-3 md:divide-x md:divide-y-0">
                {FUND_ALLOCATION.map((item, idx) => (
                  <div
                    key={item.id}
                    className="py-4 md:px-6 md:py-0 md:first:pl-0 md:last:pr-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-mono text-[12px] font-semibold text-[#F8FAFC] tabular-nums">
                        <span
                          className="h-2 w-2 rounded-[1px]"
                          style={{
                            backgroundColor:
                              idx === 0
                                ? merged.accentColor
                                : idx === 1
                                  ? "#64748B"
                                  : "#334155",
                          }}
                        />
                        {item.percent}%
                      </span>
                      <span className="font-mono text-[12px] text-[#94A3B8] tabular-nums">
                        {item.amount}
                      </span>
                    </div>
                    <h3 className="mt-2 text-[14px] font-medium text-[#F8FAFC]">
                      {item.label}
                    </h3>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-[#64748B]">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Clean Editorial Milestone Table */}
            <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#101218]">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.02] font-mono text-[11px] tracking-[0.12em] text-[#64748B] uppercase">
                    <th className="px-6 py-3.5 font-medium">时间节点</th>
                    <th className="px-6 py-3.5 font-medium">关键里程碑</th>
                    <th className="px-6 py-3.5 font-medium">核心交付指标</th>
                    <th className="px-6 py-3.5 text-right font-medium">进度</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.08] text-[13px]">
                  {ROADMAP_ITEMS.map((item) => (
                    <tr
                      key={item.quarter}
                      className="transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="whitespace-nowrap px-6 py-4 font-mono text-[12px] text-[#CBD5E1] tabular-nums">
                        {item.quarter}
                      </td>
                      <td className="px-6 py-4 font-medium text-[#F8FAFC]">
                        {item.title}
                      </td>
                      <td className="px-6 py-4 text-[#94A3B8]">
                        {item.deliverable}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px]",
                            item.status === "done"
                              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400"
                              : item.status === "active"
                                ? "border-white/20 bg-white/[0.06] text-[#F8FAFC]"
                                : "border-white/10 bg-transparent text-[#64748B]"
                          )}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor:
                                item.status === "done"
                                  ? "#34D399"
                                  : item.status === "active"
                                    ? merged.accentColor
                                    : "#64748B",
                            }}
                          />
                          {item.status === "done"
                            ? "已完成"
                            : item.status === "active"
                              ? "推进中"
                              : "规划中"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 5: CTA — Executive Contact Invitation & Colophon */}
      {showCta && (
        <section id="pitch-cta" className="relative py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-6 sm:px-10">
            <div className="flex flex-col justify-between gap-8 rounded-lg border border-white/10 bg-[#101218] p-8 sm:p-12 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <p className="font-mono text-[11px] tracking-[0.16em] text-[#64748B] uppercase">
                  04 / EXECUTIVE DIALOGUE
                </p>
                <h2 className="mt-3 text-2xl font-semibold tracking-[-0.02em] text-[#F8FAFC] sm:text-[30px]">
                  获取完整财务底稿与管理层路演
                </h2>
                <p className="mt-3 text-[14px] leading-relaxed text-[#94A3B8]">
                  完整三年期审计报表、分行业客户留存明细与核心产品实景演示已准备就绪，欢迎投资委员会及战略伙伴预约一对一深度交流。
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
                <button
                  type="button"
                  onClick={handlePrimaryCta}
                  className="inline-flex items-center justify-center gap-2 rounded-md px-6 py-3 text-[14px] font-medium text-white transition-all hover:brightness-110"
                  style={{ backgroundColor: merged.accentColor }}
                >
                  <Calendar className="h-4 w-4" />
                  <span>{merged.ctaText}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyContact}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-white/15 bg-white/[0.03] px-5 py-3 text-[14px] font-medium text-[#CBD5E1] transition-colors hover:border-white/25 hover:bg-white/[0.06] hover:text-white"
                >
                  {copiedContact ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" />
                      <span>已复制联络邮箱</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-[#64748B]" />
                      <span>ir@xingtu-capital.cn</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <AnimatePresence>
              {bookingConfirmed && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-500/25 bg-emerald-500/[0.06] px-5 py-3.5 text-[13px] text-[#CBD5E1]"
                >
                  <div className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 text-emerald-400" />
                    <span>
                      已登记深度交流意向。我们的合伙人团队将在 1 个工作日内通过{" "}
                      <span className="font-mono text-[#F8FAFC]">
                        ir@xingtu-capital.cn
                      </span>{" "}
                      发送数据室访问链接与可选日程。
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBookingConfirmed(false)}
                    className="text-[12px] text-[#94A3B8] underline underline-offset-4 hover:text-white"
                  >
                    收起
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Minimalist Colophon Footer */}
            <footer className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-8 text-[12px] text-[#64748B] sm:flex-row sm:items-center">
              <span>{merged.brandName}</span>
              <span className="font-mono text-[11px]">
                CONFIDENTIAL · 仅供受邀决策人内部审阅
              </span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
