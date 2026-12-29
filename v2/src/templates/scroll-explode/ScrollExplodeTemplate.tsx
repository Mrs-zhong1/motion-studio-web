"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Cpu,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { tactileSound, type TemplateConfig } from "@/lib/motion";
import {
  normalizePluginBindings,
  normalizeTemplateConfig,
  useOptionalWhiteboard,
} from "@/lib/whiteboard";
import {
  ButtonPluginRenderer,
  EditableSlot,
  HeadlinePluginRenderer,
} from "@/components/whiteboard";
import { CinematicPreloader } from "@/components/registry";
import { cn } from "@/lib/utils";
import {
  DEFAULT_SCROLL_EXPLODE_CONFIG,
  SCROLL_EXPLODE_LAYERS,
  SCROLL_EXPLODE_METRICS,
  SCROLL_EXPLODE_STAGES,
} from "./config";
import { ExplodeProductStage } from "./ExplodeProductStage";

export interface ScrollExplodeTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getNearestStageIndex(progress: number): number {
  let nearest = 0;
  let minDist = Infinity;
  for (let i = 0; i < SCROLL_EXPLODE_STAGES.length; i++) {
    const dist = Math.abs(progress - SCROLL_EXPLODE_STAGES[i].progress);
    if (dist < minDist) {
      minDist = dist;
      nearest = i;
    }
  }
  return nearest;
}

export function ScrollExplodeTemplate({
  config,
  embedded = false,
}: ScrollExplodeTemplateProps) {
  const wb = useOptionalWhiteboard();
  const runwayRef = useRef<HTMLElement | null>(null);

  // Smooth RAF-interpolated state refs
  const currentProgressRef = useRef<number>(0);
  const targetProgressRef = useRef<number>(0);
  const manualOverrideRef = useRef<boolean>(false);
  const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerCurrentRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const sheenPhaseRef = useRef<number>(0);

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [renderProgress, setRenderProgress] = useState<number>(0);
  const [renderTilt, setRenderTilt] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [sheenPhase, setSheenPhase] = useState<number>(0);
  const [activeStageIndex, setActiveStageIndex] = useState<number>(0);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(
    "layer-grille"
  );
  const [reserveOpen, setReserveOpen] = useState(false);
  const [reserveSubmitted, setReserveSubmitted] = useState(false);
  const [selectedFinish, setSelectedFinish] = useState<
    "titanium-raw" | "obsidian-matte"
  >("titanium-raw");

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(DEFAULT_SCROLL_EXPLODE_CONFIG);
    if (wb) {
      return wb.config;
    }
    if (!config) return base;
    return normalizeTemplateConfig(
      {
        ...base,
        ...config,
        enabledSections: {
          ...base.enabledSections,
          ...(config.enabledSections ?? {}),
        },
        plugins: normalizePluginBindings(config.plugins, base.plugins),
      },
      base
    );
  }, [wb, config]);

  const isEditMode = wb?.mode === "edit";
  const effectivePlugins = mergedConfig.plugins;
  const accentColor = mergedConfig.accentColor || "#F97316";
  const soundEnabled = Boolean(effectivePlugins.soundEnabled);
  const motionSpeed = clamp(mergedConfig.motionSpeed || 1, 0.35, 2.5);
  const pluginParams = effectivePlugins.pluginParams ?? {};

  const sections = {
    explode: mergedConfig.enabledSections?.explode ?? true,
    specs: mergedConfig.enabledSections?.specs ?? true,
    cta: mergedConfig.enabledSections?.cta ?? true,
  };

  // Close reservation drawer when entering whiteboard edit mode
  useEffect(() => {
    if (isEditMode) {
      setReserveOpen(false);
    }
  }, [isEditMode]);

  // Sync target explosion progress from runway scroll position
  useEffect(() => {
    if (typeof window === "undefined" || !sections.explode) return;

    const releaseManualOverride = () => {
      manualOverrideRef.current = false;
    };

    const handleScroll = () => {
      if (manualOverrideRef.current) return;
      const runway = runwayRef.current;
      if (!runway) return;
      const rect = runway.getBoundingClientRect();
      const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
      const ratio = clamp(-rect.top / scrollable, 0, 1);
      targetProgressRef.current = ratio;
    };

    window.addEventListener("wheel", releaseManualOverride, { passive: true });
    window.addEventListener("touchmove", releaseManualOverride, {
      passive: true,
    });
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener("wheel", releaseManualOverride);
      window.removeEventListener("touchmove", releaseManualOverride);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [sections.explode]);

  // 60fps RAF loop for buttery-smooth progress interpolation, pointer tilt & metallic sheen
  useEffect(() => {
    if (typeof window === "undefined" || !sections.explode) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const lerpFactor = 1 - Math.exp(-8.5 * motionSpeed * dt);
      const tiltLerp = 1 - Math.exp(-7.0 * dt);

      const prevP = currentProgressRef.current;
      const targetP = targetProgressRef.current;
      const nextP =
        Math.abs(targetP - prevP) < 0.0004
          ? targetP
          : prevP + (targetP - prevP) * lerpFactor;
      currentProgressRef.current = nextP;

      const prevTilt = pointerCurrentRef.current;
      const targetTilt = isEditMode
        ? { x: 0, y: 0 }
        : pointerTargetRef.current;
      const nextTiltX =
        Math.abs(targetTilt.x - prevTilt.x) < 0.0005
          ? targetTilt.x
          : prevTilt.x + (targetTilt.x - prevTilt.x) * tiltLerp;
      const nextTiltY =
        Math.abs(targetTilt.y - prevTilt.y) < 0.0005
          ? targetTilt.y
          : prevTilt.y + (targetTilt.y - prevTilt.y) * tiltLerp;
      pointerCurrentRef.current = { x: nextTiltX, y: nextTiltY };

      sheenPhaseRef.current =
        (sheenPhaseRef.current + dt * 0.72 * motionSpeed) % (Math.PI * 2);

      setRenderProgress(nextP);
      setRenderTilt({ x: nextTiltX, y: nextTiltY });
      setSheenPhase(sheenPhaseRef.current);

      const stageIdx = getNearestStageIndex(nextP);
      setActiveStageIndex((prev) => (prev === stageIdx ? prev : stageIdx));
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [sections.explode, isEditMode, motionSpeed]);

  const handleStagePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isEditMode) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      pointerTargetRef.current = { x: nx, y: ny };
    },
    [isEditMode]
  );

  const handleStagePointerLeave = useCallback(() => {
    pointerTargetRef.current = { x: 0, y: 0 };
  }, []);

  const jumpToProgress = useCallback(
    (nextProgress: number, syncScroll = true) => {
      const clamped = clamp(nextProgress, 0, 1);
      manualOverrideRef.current = true;
      targetProgressRef.current = clamped;
      setActiveStageIndex(getNearestStageIndex(clamped));

      if (
        syncScroll &&
        typeof window !== "undefined" &&
        runwayRef.current &&
        !embedded
      ) {
        const runway = runwayRef.current;
        const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
        const scrollable = Math.max(0, runway.offsetHeight - window.innerHeight);
        window.scrollTo({
          top: runwayTop + clamped * scrollable,
          behavior: "smooth",
        });
      }
    },
    [embedded]
  );

  const handleSelectStage = useCallback(
    (stageIndex: number) => {
      const bounded = clamp(stageIndex, 0, SCROLL_EXPLODE_STAGES.length - 1);
      if (soundEnabled) tactileSound.playClick();
      const stage = SCROLL_EXPLODE_STAGES[bounded];
      if (stage.highlightLayerIds[0]) {
        setSelectedLayerId(stage.highlightLayerIds[0]);
      }
      jumpToProgress(stage.progress, true);
    },
    [jumpToProgress, soundEnabled]
  );

  const handleSelectLayer = useCallback(
    (layerId: string) => {
      if (isEditMode) return;
      if (soundEnabled) tactileSound.playClick();
      setSelectedLayerId(layerId);
      const layer = SCROLL_EXPLODE_LAYERS.find((l) => l.id === layerId);
      if (layer && targetProgressRef.current < Math.max(0.42, layer.revealAt)) {
        jumpToProgress(Math.min(1, Math.max(0.68, layer.revealAt + 0.16)), false);
      }
    },
    [isEditMode, soundEnabled, jumpToProgress]
  );

  const handleScrubChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextVal = Number(e.target.value);
      if (Number.isFinite(nextVal)) {
        jumpToProgress(nextVal / 100, false);
      }
    },
    [jumpToProgress]
  );

  const handleOpenReserve = useCallback(() => {
    if (isEditMode) return;
    if (soundEnabled) tactileSound.playClick();
    setReserveSubmitted(false);
    setReserveOpen(true);
  }, [isEditMode, soundEnabled]);

  const scrollToSection = useCallback(
    (id: string) => {
      if (isEditMode || typeof document === "undefined") return;
      if (soundEnabled) tactileSound.playClick();
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    },
    [isEditMode, soundEnabled]
  );

  const activeStage =
    SCROLL_EXPLODE_STAGES[activeStageIndex] ?? SCROLL_EXPLODE_STAGES[0];
  const inspectedLayer =
    SCROLL_EXPLODE_LAYERS.find((l) => l.id === selectedLayerId) ??
    SCROLL_EXPLODE_LAYERS[0];
  const explodePct = Math.round(renderProgress * 100);

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip bg-[#07080B] text-[#F4F5F7] antialiased selection:bg-[#F97316]/30 selection:text-white"
      style={{
        ["--explode-accent" as string]: accentColor,
      }}
    >
      {/* Optional Preloader */}
      {effectivePlugins.enablePreloader &&
        !isEditMode &&
        !embedded &&
        !preloaderDone && (
          <CinematicPreloader
            brandText="AURA PRO"
            style="minimal-dot"
            bgColor="#07080B"
            accentColor={accentColor}
            contained={Boolean(embedded)}
            onComplete={() => setPreloaderDone(true)}
          />
        )}

      {/* Minimalist Precision Top Bar */}
      <header
        className={cn(
          "z-40 w-full border-b border-white/[0.08] bg-[#07080B]/80 backdrop-blur-xl",
          embedded ? "sticky top-0" : "fixed left-0 top-0"
        )}
      >
        <div className="mx-auto flex h-14 w-full max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full"
              style={{
                backgroundColor: accentColor,
                boxShadow: `0 0 10px ${accentColor}`,
              }}
            />
            <EditableSlot
              id="brand"
              kind="brand"
              label="品牌名称"
              inlineTextField="brandName"
            >
              <span className="truncate font-mono text-xs font-medium tracking-[0.2em] text-[#F4F5F7] uppercase sm:text-[13px]">
                {mergedConfig.brandName}
              </span>
            </EditableSlot>
          </div>

          <nav
            aria-label="页面导航"
            className="hidden items-center gap-7 text-xs tracking-[0.16em] text-white/60 md:flex"
          >
            {sections.explode && (
              <button
                type="button"
                onClick={() => scrollToSection("aura-explode-runway")}
                className="transition-colors hover:text-white"
              >
                解构舞台
              </button>
            )}
            {sections.specs && (
              <button
                type="button"
                onClick={() => scrollToSection("aura-specs-matrix")}
                className="transition-colors hover:text-white"
              >
                精密参数
              </button>
            )}
            {sections.cta && (
              <button
                type="button"
                onClick={() => scrollToSection("aura-preorder-cta")}
                className="transition-colors hover:text-white"
              >
                旗舰预订
              </button>
            )}
          </nav>

          <button
            type="button"
            onClick={handleOpenReserve}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-medium tracking-[0.14em] text-white transition hover:border-white/35 hover:bg-white/12"
          >
            <span>{mergedConfig.ctaText}</span>
            <ArrowUpRight className="h-3.5 w-3.5" style={{ color: accentColor }} />
          </button>
        </div>
      </header>

      {/* SECTION 1: TALL SCROLL RUNWAY WITH STICKY FULLSCREEN 3D EXPLODE STAGE */}
      {sections.explode && (
        <section
          ref={runwayRef}
          id="aura-explode-runway"
          className="relative w-full min-h-[340vh] bg-[#07080B]"
        >
          <div
            onPointerMove={handleStagePointerMove}
            onPointerLeave={handleStagePointerLeave}
            className="sticky top-0 flex h-screen w-full flex-col justify-between overflow-hidden bg-[#07080B] pt-14"
          >
            {/* Ultra-Fine Architectural Blueprint Hairlines & Ambient Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)",
                backgroundSize: "64px 64px",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 48%, ${accentColor}16 0%, rgba(56,189,248,0.06) 26%, rgba(7,8,11,0.92) 72%)`,
              }}
            />

            {/* Corner Architectural Blueprint Registration Marks */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-[72px] bottom-4 hidden border border-white/[0.06] sm:inset-x-8 sm:block"
            >
              <span
                className="absolute -left-px -top-px h-3 w-3 border-l border-t"
                style={{ borderColor: accentColor }}
              />
              <span
                className="absolute -right-px -top-px h-3 w-3 border-r border-t"
                style={{ borderColor: accentColor }}
              />
              <span
                className="absolute -bottom-px -left-px h-3 w-3 border-b border-l"
                style={{ borderColor: accentColor }}
              />
              <span
                className="absolute -bottom-px -right-px h-3 w-3 border-b border-r"
                style={{ borderColor: accentColor }}
              />
            </div>

            {/* Top Editorial Title & Telemetry Header */}
            <div className="relative z-30 mx-auto flex w-full max-w-[1320px] flex-col gap-2 px-5 pt-4 sm:px-10 sm:pt-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-white/50 uppercase">
                  <span style={{ color: accentColor }}>
                    FLAGSHIP ACOUSTIC ARCHITECTURE
                  </span>
                  <span aria-hidden="true">/</span>
                  <span>5-LAYER Z-AXIS DISSECTION</span>
                </div>
                <div className="mt-1.5">
                  <EditableSlot
                    id="headline"
                    kind="headline"
                    label="主视觉标题"
                    inlineTextField="heroTitle"
                  >
                    <HeadlinePluginRenderer
                      pluginId={effectivePlugins.headlinePlugin}
                      text={mergedConfig.heroTitle}
                      accentColor={accentColor}
                      params={pluginParams[effectivePlugins.headlinePlugin]}
                      className="text-xl font-medium tracking-tight text-[#F4F5F7] sm:text-3xl lg:text-[34px] lg:leading-[1.16]"
                      fallback={
                        <h1 className="text-xl font-medium tracking-tight text-[#F4F5F7] sm:text-3xl lg:text-[34px] lg:leading-[1.16]">
                          {mergedConfig.heroTitle}
                        </h1>
                      }
                    />
                  </EditableSlot>
                </div>
                <div className="mt-1 hidden sm:block">
                  <EditableSlot
                    id="subtitle"
                    kind="subtitle"
                    label="副标题文案"
                    inlineTextField="heroSubtitle"
                  >
                    <p className="max-w-lg text-xs leading-relaxed text-white/55">
                      {mergedConfig.heroSubtitle}
                    </p>
                  </EditableSlot>
                </div>
              </div>

              {/* Right Live Z-Axis Telemetry Badge */}
              <div className="flex items-center gap-3 self-start rounded-sm border border-white/10 bg-[#0A0C12]/80 px-3 py-2 font-mono text-[11px] backdrop-blur-md">
                <div className="flex flex-col">
                  <span className="text-[9px] tracking-[0.18em] text-white/40 uppercase">
                    EXPLODE DEPTH
                  </span>
                  <span
                    className="text-sm font-semibold tabular-nums"
                    style={{ color: accentColor }}
                  >
                    {String(explodePct).padStart(3, "0")}%
                  </span>
                </div>
                <span aria-hidden="true" className="h-6 w-px bg-white/10" />
                <div className="flex flex-col">
                  <span className="text-[9px] tracking-[0.18em] text-white/40 uppercase">
                    ACTIVE STAGE
                  </span>
                  <span className="text-xs text-white/90">
                    {activeStage.index} · {activeStage.label}
                  </span>
                </div>
              </div>
            </div>

            {/* Center Isometric 3D Multi-Layer Hardware Stage */}
            <div className="relative z-10 flex flex-1 items-center justify-center px-3">
              <ExplodeProductStage
                progress={renderProgress}
                accentColor={accentColor}
                pointerTilt={renderTilt}
                selectedLayerId={selectedLayerId}
                onSelectLayer={handleSelectLayer}
                activeStageIndex={activeStageIndex}
                sheenPhase={sheenPhase}
                isEditMode={isEditMode}
              />
            </div>

            {/* Bottom Interactive Stage Switcher Bar & Mobile Telemetry */}
            <div className="relative z-30 mx-auto w-full max-w-[1140px] px-4 pb-4 sm:px-8 sm:pb-6">
              {/* Compact Active Layer Inspection Strip (especially helpful on mobile < lg) */}
              <div className="mb-2 flex items-center justify-between gap-3 rounded-sm border border-white/10 bg-[#0A0C12]/85 px-3 py-2 backdrop-blur-md lg:hidden">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.14em]">
                    <span style={{ color: accentColor }}>
                      LAYER {inspectedLayer.index}
                    </span>
                    <span className="truncate text-white/45">
                      {inspectedLayer.tolerance}
                    </span>
                  </div>
                  <p className="truncate text-xs font-medium text-white">
                    {inspectedLayer.title}
                  </p>
                </div>
                <span
                  className="shrink-0 font-mono text-xs font-semibold"
                  style={{ color: accentColor }}
                >
                  {inspectedLayer.specMetric}
                </span>
              </div>

              {/* Main Stage Controller Dock */}
              <div className="rounded-md border border-white/12 bg-[#0B0D13]/90 p-3 backdrop-blur-xl sm:p-4">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.14em]"
                      style={{
                        backgroundColor: `${accentColor}22`,
                        color: accentColor,
                      }}
                    >
                      {activeStage.index} / 04
                    </span>
                    <span className="truncate text-xs font-medium text-white sm:text-sm">
                      {activeStage.headline}
                    </span>
                    <span className="hidden font-mono text-[10px] tracking-[0.16em] text-white/40 uppercase md:inline">
                      {activeStage.enLabel}
                    </span>
                  </div>
                  <span className="hidden shrink-0 items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] text-white/45 sm:inline-flex">
                    <ArrowDown className="h-3 w-3" style={{ color: accentColor }} />
                    滚动或点击阶段解构
                  </span>
                </div>

                {/* 4 Prominent Stage Buttons (data-testid="explode-stage-0..3") */}
                <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2">
                  {SCROLL_EXPLODE_STAGES.map((stage, idx) => {
                    const isActive = activeStageIndex === idx;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        data-testid={`explode-stage-${idx}`}
                        aria-current={isActive ? "step" : undefined}
                        onClick={() => handleSelectStage(idx)}
                        className={cn(
                          "group flex items-center justify-between gap-2 rounded-sm border px-2.5 py-2 text-left transition-all duration-200 sm:px-3",
                          isActive
                            ? "bg-white/[0.1] text-white"
                            : "border-white/[0.08] bg-white/[0.025] text-white/60 hover:border-white/25 hover:bg-white/[0.06] hover:text-white"
                        )}
                        style={
                          isActive
                            ? {
                                borderColor: `${accentColor}AA`,
                                boxShadow: `0 0 18px ${accentColor}22`,
                              }
                            : undefined
                        }
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="font-mono text-[10px] font-semibold tracking-[0.14em]"
                            style={{
                              color: isActive ? accentColor : undefined,
                            }}
                          >
                            {stage.index}
                          </span>
                          <span className="truncate text-xs font-medium">
                            {stage.label}
                          </span>
                        </div>
                        <span className="hidden font-mono text-[9px] text-white/35 xl:inline">
                          {Math.round(stage.progress * 100)}%
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Precision Continuous Depth Scrubber */}
                <div className="mt-2.5 flex items-center gap-3">
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] tracking-[0.16em] text-white/45">
                    <SlidersHorizontal className="h-3 w-3" />
                    Z 轴分离度
                  </span>
                  <div className="relative flex flex-1 items-center">
                    <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${explodePct}%`,
                          background: `linear-gradient(90deg, ${accentColor}, #38BDF8)`,
                        }}
                      />
                    </div>
                    <input
                      type="range"
                      aria-label="调节 3D 硬件解构分离度"
                      min={0}
                      max={100}
                      step={1}
                      value={explodePct}
                      onChange={handleScrubChange}
                      className="absolute inset-0 h-5 w-full cursor-pointer opacity-0"
                    />
                  </div>
                  <span className="w-9 shrink-0 text-right font-mono text-[10px] tabular-nums text-white/65">
                    {explodePct}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: SWISS-PRECISION 4-METRIC ENGINEERING SPEC MATRIX & 5-LAYER BOM */}
      {sections.specs && (
        <section
          id="aura-specs-matrix"
          className="relative w-full border-t border-white/10 bg-[#080A0F] py-20 sm:py-28"
        >
          <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-12">
            {/* Section Header */}
            <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end">
              <div>
                <p
                  className="font-mono text-xs tracking-[0.24em] uppercase"
                  style={{ color: accentColor }}
                >
                  SWISS ENGINEERING TELEMETRY · 04 METRICS
                </p>
                <h2 className="mt-3 text-2xl font-medium tracking-tight text-[#F4F5F7] sm:text-4xl">
                  瑞士精密工程参数矩阵
                </h2>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-white/55 sm:text-sm">
                每一项指标均来自消声暗室与五轴激光干涉仪实测数据，以微米级公差兑现旗舰硬件的声学纯净度。
              </p>
            </div>

            {/* 4-Metric Swiss-Precision Spec Cards (data-ms-card="true") */}
            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SCROLL_EXPLODE_METRICS.map((metric) => (
                <article
                  key={metric.id}
                  data-ms-card="true"
                  className="group relative flex flex-col justify-between overflow-hidden rounded-sm border border-white/10 bg-[#0B0E15] p-6 transition-colors duration-300 hover:border-white/25"
                >
                  {/* Top Blueprint Hairline Accent */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[2px] opacity-60 transition-opacity duration-300 group-hover:opacity-100"
                    style={{
                      background: `linear-gradient(90deg, ${accentColor}, transparent)`,
                    }}
                  />

                  <div>
                    <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.18em] text-white/45">
                      <span>{metric.index}</span>
                      <span
                        className="rounded-sm border border-white/10 px-1.5 py-0.5 text-[9px]"
                        style={{ color: accentColor }}
                      >
                        {metric.tag}
                      </span>
                    </div>

                    <div className="mt-6 flex items-baseline gap-1.5">
                      <span className="font-mono text-4xl font-semibold tracking-tight text-[#F4F5F7] tabular-nums sm:text-[42px]">
                        {metric.value}
                      </span>
                      <span
                        className="font-mono text-sm font-medium"
                        style={{ color: accentColor }}
                      >
                        {metric.unit}
                      </span>
                    </div>

                    <h3 className="mt-3 text-sm font-medium text-white">
                      {metric.label}
                    </h3>
                    <p className="mt-0.5 font-mono text-[10px] tracking-[0.14em] text-white/40 uppercase">
                      {metric.enLabel}
                    </p>
                  </div>

                  <p className="mt-5 border-t border-white/[0.08] pt-4 text-xs leading-relaxed text-white/55">
                    {metric.detail}
                  </p>
                </article>
              ))}
            </div>

            {/* 5-Layer Hardware Bill-of-Materials Architecture Index */}
            <div className="mt-16">
              <div className="flex items-center justify-between gap-4 pb-4">
                <div className="flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-white/60 uppercase">
                  <Layers className="h-4 w-4" style={{ color: accentColor }} />
                  <span>FIVE-LAYER HARDWARE STACK · BOM</span>
                </div>
                <span className="hidden font-mono text-[11px] text-white/40 sm:inline">
                  TOTAL HEIGHT 28.0 mm · WEIGHT 342 g
                </span>
              </div>

              <div className="divide-y divide-white/[0.08] border-y border-white/10">
                {SCROLL_EXPLODE_LAYERS.map((layer) => {
                  const tone =
                    layer.accentTone === "orange" ? accentColor : "#38BDF8";
                  return (
                    <div
                      key={`bom-${layer.id}`}
                      className="grid grid-cols-1 items-center gap-4 py-5 transition-colors hover:bg-white/[0.02] md:grid-cols-12 md:px-3"
                    >
                      <div className="flex items-center gap-3 md:col-span-4">
                        <span
                          className="font-mono text-xs font-semibold tracking-[0.16em]"
                          style={{ color: tone }}
                        >
                          {layer.index}
                        </span>
                        <div>
                          <h3 className="text-sm font-medium text-[#F4F5F7]">
                            {layer.title}
                          </h3>
                          <p className="font-mono text-[10px] tracking-[0.14em] text-white/40 uppercase">
                            {layer.enTitle}
                          </p>
                        </div>
                      </div>

                      <div className="text-xs text-white/65 md:col-span-3">
                        <p className="text-white/85">{layer.material}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-white/45">
                          {layer.tolerance}
                        </p>
                      </div>

                      <p className="text-xs leading-relaxed text-white/55 md:col-span-3">
                        {layer.summary}
                      </p>

                      <div className="flex items-center justify-between gap-3 md:col-span-2 md:justify-end">
                        <div className="text-left md:text-right">
                          <span
                            className="block font-mono text-sm font-semibold"
                            style={{ color: tone }}
                          >
                            {layer.specMetric}
                          </span>
                          <span className="text-[10px] text-white/40">
                            {layer.specLabel}
                          </span>
                        </div>
                        {sections.explode && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedLayerId(layer.id);
                              jumpToProgress(
                                Math.min(1, Math.max(0.55, layer.revealAt + 0.18)),
                                true
                              );
                            }}
                            className="rounded-sm border border-white/15 px-2.5 py-1 text-[11px] text-white/75 transition hover:border-white/35 hover:text-white"
                          >
                            定位
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: MINIMALIST HARDWARE PRE-ORDER CTA & COLOPHON FOOTER */}
      {sections.cta && (
        <section
          id="aura-preorder-cta"
          className="relative w-full border-t border-white/10 bg-[#07080B] py-20 sm:py-28"
        >
          <div className="mx-auto flex w-full max-w-[1080px] flex-col items-center px-5 text-center sm:px-8">
            <span
              className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1 font-mono text-[11px] tracking-[0.22em] uppercase"
              style={{ color: accentColor }}
            >
              <Cpu className="h-3.5 w-3.5" />
              FOUNDERS EDITION · LIMITED RUN 2026
            </span>

            <h2 className="mt-5 max-w-2xl text-balance text-2xl font-medium leading-tight tracking-tight text-[#F4F5F7] sm:text-4xl md:text-5xl">
              将微米级声学秩序，安放于您的桌面中心
            </h2>

            <p className="mt-4 max-w-lg text-pretty text-xs leading-relaxed text-white/55 sm:text-sm">
              首批五轴 CNC 航空钛合金首发版限量编号发售。立即预订，锁定优先品鉴席位与专属序列铭刻服务。
            </p>

            {/* Primary Hardware Pre-Order Action */}
            <div className="mt-9">
              <EditableSlot
                id="cta"
                kind="cta"
                label="主行动按钮"
                inlineTextField="ctaText"
              >
                <ButtonPluginRenderer
                  pluginId={effectivePlugins.buttonPlugin}
                  label={mergedConfig.ctaText}
                  accentColor={accentColor}
                  params={pluginParams[effectivePlugins.buttonPlugin]}
                  onClick={handleOpenReserve}
                  fallback={
                    <button
                      type="button"
                      onClick={handleOpenReserve}
                      className="group inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-xs font-medium tracking-[0.2em] text-[#07080B] transition duration-300 hover:brightness-110 sm:text-sm"
                      style={{
                        backgroundColor: accentColor,
                        boxShadow: `0 0 28px ${accentColor}44`,
                      }}
                    >
                      <span>{mergedConfig.ctaText}</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  }
                />
              </EditableSlot>
            </div>

            {/* Trust / Hardware Warranty Strip */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-mono text-[11px] text-white/45">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" style={{ color: accentColor }} />
                三年全球精密质保
              </span>
              <span>独立激光序列铭刻</span>
              <span>顺丰保价专递直达</span>
            </div>

            <footer className="mt-16 flex w-full flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 font-mono text-[11px] tracking-[0.16em] text-white/40 sm:flex-row">
              <span>{mergedConfig.brandName}</span>
              <span>AURA PRO ACOUSTIC LABS · PRECISION SERIES</span>
            </footer>
          </div>
        </section>
      )}

      {/* HARDWARE PRE-ORDER MODAL (Preview Mode Only) */}
      <AnimatePresence>
        {reserveOpen && !isEditMode && (
          <motion.div
            key="aura-reserve-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            role="dialog"
            aria-modal="true"
            aria-label="AURA PRO 首发版预订"
            onClick={() => setReserveOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#040507]/90 p-4 backdrop-blur-xl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.26 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-md border border-white/15 bg-[#0B0D13] p-6 shadow-2xl"
            >
              <button
                type="button"
                aria-label="关闭预订弹窗"
                onClick={() => setReserveOpen(false)}
                className="absolute right-4 top-4 rounded-full border border-white/12 p-1.5 text-white/60 transition hover:border-white/30 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              {reserveSubmitted ? (
                <div className="py-6 text-center">
                  <div
                    className="mx-auto flex h-12 w-12 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: `${accentColor}22`,
                      color: accentColor,
                    }}
                  >
                    <Check className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-medium text-white">
                    首发品鉴席位已锁定
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/55">
                    您的 AURA PRO（
                    {selectedFinish === "titanium-raw"
                      ? "原色航空钛"
                      : "哑光黑曜钛"}
                    ）预订编号已生成，专属工程顾问将在 24 小时内发送确认函。
                  </p>
                  <button
                    type="button"
                    onClick={() => setReserveOpen(false)}
                    className="mt-6 rounded-full border border-white/20 px-5 py-2 text-xs tracking-[0.16em] text-white transition hover:bg-white/10"
                  >
                    返回解构舞台
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (soundEnabled) tactileSound.playClick();
                    setReserveSubmitted(true);
                  }}
                >
                  <p
                    className="font-mono text-[10px] tracking-[0.22em] uppercase"
                    style={{ color: accentColor }}
                  >
                    AURA PRO · FOUNDERS ALLOCATION
                  </p>
                  <h3 className="mt-2 text-xl font-medium text-white">
                    预订首发限量版
                  </h3>
                  <p className="mt-1 text-xs text-white/55">
                    选择机身表面阳极工艺并留下联系邮箱，即可优先锁定首发批次。
                  </p>

                  {/* Finish Selector */}
                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    {(
                      [
                        {
                          id: "titanium-raw",
                          label: "原色航空钛",
                          sub: "TC4 微喷砂",
                        },
                        {
                          id: "obsidian-matte",
                          label: "哑光黑曜钛",
                          sub: "DLC 碳镀层",
                        },
                      ] as const
                    ).map((opt) => {
                      const active = selectedFinish === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedFinish(opt.id)}
                          className={cn(
                            "rounded-sm border p-3 text-left transition",
                            active
                              ? "bg-white/[0.08] text-white"
                              : "border-white/10 bg-white/[0.02] text-white/60 hover:border-white/25"
                          )}
                          style={
                            active
                              ? { borderColor: `${accentColor}AA` }
                              : undefined
                          }
                        >
                          <div className="text-xs font-medium">{opt.label}</div>
                          <div className="mt-0.5 font-mono text-[10px] text-white/45">
                            {opt.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 space-y-3">
                    <input
                      type="text"
                      required
                      placeholder="您的称呼"
                      className="w-full rounded-sm border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:border-white/40 focus:outline-none"
                    />
                    <input
                      type="email"
                      required
                      placeholder="联系邮箱（用于发送首发序列号）"
                      className="w-full rounded-sm border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:border-white/40 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="mt-5 w-full rounded-full py-3 text-xs font-medium tracking-[0.2em] text-[#07080B] transition hover:brightness-110"
                    style={{ backgroundColor: accentColor }}
                  >
                    确认锁定优先席位
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
