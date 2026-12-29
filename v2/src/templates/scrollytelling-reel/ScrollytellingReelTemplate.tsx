"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Film,
  Play,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import {
  CjkSplitText,
  tactileSound,
  type TemplateConfig,
} from "@/lib/motion";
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
  DEFAULT_SCROLLYTELLING_CONFIG,
  SCROLLYTELLING_ACTS,
  SCROLLYTELLING_COMPARISON,
  SCROLLYTELLING_MILESTONES,
} from "./config";

export interface ScrollytellingReelTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function pad2(num: number): string {
  return String(Math.floor(num)).padStart(2, "0");
}

/**
 * Formats normalized timeline progress [0, 1] into a 24fps SMPTE timecode
 * spanning a 60-second flagship reel (00:00:00:00 -> 00:01:00:00).
 */
function formatSmpteTimecode(progress: number): string {
  const clamped = clamp(progress, 0, 1);
  const totalFrames = Math.round(clamped * 60 * 24);
  const frames = totalFrames % 24;
  const totalSeconds = Math.floor(totalFrames / 24);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `00:${pad2(minutes)}:${pad2(seconds)}:${pad2(frames)}`;
}

function getActiveActIndex(progress: number): number {
  if (progress < 0.25) return 0;
  if (progress < 0.5) return 1;
  if (progress < 0.75) return 2;
  return 3;
}

/**
 * Computes smooth cross-fade opacity [0, 1] for each act so transitions
 * between acts feel like cinema dissolves rather than abrupt cuts.
 */
function getActOpacity(progress: number, actIndex: number): number {
  const fade = 0.035;
  const starts = [0, 0.25, 0.5, 0.75];
  const ends = [0.25, 0.5, 0.75, 1.0];
  const start = starts[actIndex];
  const end = ends[actIndex];

  if (actIndex === 0) {
    if (progress <= end - fade) return 1;
    return clamp(1 - (progress - (end - fade)) / (fade * 2), 0, 1);
  }
  if (actIndex === 3) {
    if (progress >= start + fade) return 1;
    return clamp((progress - (start - fade)) / (fade * 2), 0, 1);
  }

  if (progress < start - fade || progress > end + fade) return 0;
  if (progress < start + fade) {
    return clamp((progress - (start - fade)) / (fade * 2), 0, 1);
  }
  if (progress > end - fade) {
    return clamp(1 - (progress - (end - fade)) / (fade * 2), 0, 1);
  }
  return 1;
}

const GROWTH_CURVE_PATH =
  "M 88 298 C 190 292, 265 262, 365 236 C 465 210, 545 178, 650 146 C 755 114, 835 84, 912 58";
const GROWTH_AREA_PATH = `${GROWTH_CURVE_PATH} L 912 332 L 88 332 Z`;

export function ScrollytellingReelTemplate({
  config,
  embedded = false,
}: ScrollytellingReelTemplateProps) {
  const wb = useOptionalWhiteboard();
  const runwayRef = useRef<HTMLElement | null>(null);
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);

  // Smooth RAF-interpolated timeline progress refs
  const currentProgressRef = useRef<number>(0);
  const targetProgressRef = useRef<number>(0);
  const manualOverrideRef = useRef<boolean>(false);
  const isScrubbingTimelineRef = useRef<boolean>(false);
  const isDraggingSplitRef = useRef<boolean>(false);

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [renderProgress, setRenderProgress] = useState<number>(0);
  const [activeActIndex, setActiveActIndex] = useState<number>(0);
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [bookingOpen, setBookingOpen] = useState<boolean>(false);
  const [bookingSubmitted, setBookingSubmitted] = useState<boolean>(false);
  const [selectedEdition, setSelectedEdition] = useState<
    "annual-report" | "brand-decade"
  >("annual-report");

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(DEFAULT_SCROLLYTELLING_CONFIG);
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
  const accentColor = mergedConfig.accentColor || "#E11D48";
  const soundEnabled = Boolean(effectivePlugins.soundEnabled);
  const motionSpeed = clamp(mergedConfig.motionSpeed || 1, 0.35, 2.5);
  const pluginParams = effectivePlugins.pluginParams ?? {};

  const sections = {
    reel: mergedConfig.enabledSections?.reel ?? true,
    chapters: mergedConfig.enabledSections?.chapters ?? true,
    cta: mergedConfig.enabledSections?.cta ?? true,
  };

  useEffect(() => {
    if (isEditMode) {
      setBookingOpen(false);
    }
  }, [isEditMode]);

  // Sync target timeline progress from runway scroll position
  useEffect(() => {
    if (typeof window === "undefined" || !sections.reel) return;

    const releaseManualOverride = () => {
      manualOverrideRef.current = false;
    };

    const handleScroll = () => {
      if (manualOverrideRef.current || isScrubbingTimelineRef.current) return;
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
  }, [sections.reel]);

  // 60fps RAF loop for buttery-smooth playhead interpolation
  useEffect(() => {
    if (typeof window === "undefined" || !sections.reel) return;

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

      const lerpFactor = 1 - Math.exp(-9.0 * motionSpeed * dt);
      const prevP = currentProgressRef.current;
      const targetP = targetProgressRef.current;
      const diff = targetP - prevP;

      if (Math.abs(diff) > 0.00025) {
        const nextP = Math.abs(diff) < 0.0004 ? targetP : prevP + diff * lerpFactor;
        currentProgressRef.current = nextP;
        setRenderProgress(nextP);
        const nextAct = getActiveActIndex(nextP);
        setActiveActIndex((prev) => (prev === nextAct ? prev : nextAct));
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [sections.reel, motionSpeed]);

  const jumpToProgress = useCallback(
    (nextProgress: number, syncScroll = true) => {
      const clamped = clamp(nextProgress, 0, 1);
      manualOverrideRef.current = true;
      targetProgressRef.current = clamped;
      setActiveActIndex(getActiveActIndex(clamped));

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

  const handleSelectChapter = useCallback(
    (actIndex: number) => {
      const act = SCROLLYTELLING_ACTS[actIndex];
      if (!act) return;
      if (soundEnabled) tactileSound.playClick();
      jumpToProgress(act.focusProgress, true);
    },
    [jumpToProgress, soundEnabled]
  );

  // Scrubber bar pointer drag
  const updateProgressFromScrubber = useCallback(
    (clientX: number, syncScroll: boolean) => {
      const el = scrubberRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
      jumpToProgress(ratio, syncScroll);
    },
    [jumpToProgress]
  );

  const handleScrubberPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isEditMode) return;
      isScrubbingTimelineRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      updateProgressFromScrubber(e.clientX, false);
    },
    [isEditMode, updateProgressFromScrubber]
  );

  const handleScrubberPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isScrubbingTimelineRef.current) return;
      updateProgressFromScrubber(e.clientX, false);
    },
    [updateProgressFromScrubber]
  );

  const handleScrubberPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isScrubbingTimelineRef.current) return;
      isScrubbingTimelineRef.current = false;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      updateProgressFromScrubber(e.clientX, true);
    },
    [updateProgressFromScrubber]
  );

  // Before/After split curtain drag handlers (Act 04)
  const updateSplitFromClientX = useCallback((clientX: number) => {
    const container = splitContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = clamp(((clientX - rect.left) / rect.width) * 100, 6, 94);
    setSplitPercent(pct);
  }, []);

  const handleSplitPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isEditMode) return;
      isDraggingSplitRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      updateSplitFromClientX(e.clientX);
    },
    [isEditMode, updateSplitFromClientX]
  );

  const handleSplitPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDraggingSplitRef.current) return;
      updateSplitFromClientX(e.clientX);
    },
    [updateSplitFromClientX]
  );

  const handleSplitPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDraggingSplitRef.current) return;
      isDraggingSplitRef.current = false;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    },
    []
  );

  const handleSplitKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSplitPercent((prev) => clamp(prev - 4, 6, 94));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setSplitPercent((prev) => clamp(prev + 4, 6, 94));
      }
    },
    []
  );

  // Derived per-act local progresses [0, 1]
  const act1Progress = clamp(renderProgress / 0.25, 0, 1);
  const act2Progress = clamp((renderProgress - 0.25) / 0.25, 0, 1);
  const act3Progress = clamp((renderProgress - 0.5) / 0.25, 0, 1);
  const act4Progress = clamp((renderProgress - 0.75) / 0.25, 0, 1);

  const act1Opacity = getActOpacity(renderProgress, 0);
  const act2Opacity = getActOpacity(renderProgress, 1);
  const act3Opacity = getActOpacity(renderProgress, 2);
  const act4Opacity = getActOpacity(renderProgress, 3);

  const activeAct = SCROLLYTELLING_ACTS[activeActIndex] ?? SCROLLYTELLING_ACTS[0];
  const timecode = formatSmpteTimecode(renderProgress);

  // Act 01 aperture clip-path opening smoothly from cinema letterbox to full viewport
  const apertureInsetY = (1 - clamp(act1Progress * 1.2, 0, 1)) * 13;
  const apertureInsetX = (1 - clamp(act1Progress * 1.2, 0, 1)) * 8;
  const apertureRadius = (1 - clamp(act1Progress * 1.2, 0, 1)) * 14;

  // Act 03 SVG stroke draw progress
  const curveDrawProgress = clamp(0.06 + act3Progress * 0.94, 0.06, 1);

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip bg-[#08090C] text-[#F4F5F7] selection:bg-rose-600/30 selection:text-white"
      style={
        {
          "--reel-accent": accentColor,
        } as React.CSSProperties
      }
    >
      {/* Optional Cinematic Preloader */}
      {effectivePlugins.enablePreloader &&
        !isEditMode &&
        !embedded &&
        !preloaderDone && (
          <CinematicPreloader
            brandText="CHRONICLE"
            style="minimal-dot"
            bgColor="#08090C"
            accentColor={accentColor}
            onComplete={() => setPreloaderDone(true)}
          />
        )}

      {/* ============================================================
          SECTION 1: FILM-EDITOR TIMELINE STAGE (380vh Sticky Runway)
         ============================================================ */}
      {sections.reel && (
        <section
          ref={runwayRef}
          id="reel"
          data-ms-section="reel"
          className="relative min-h-[380vh] w-full bg-[#08090C]"
        >
          <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#08090C]">
            {/* Subtle Film Grain / Scanline Texture */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 opacity-[0.035]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(0deg, rgba(255,255,255,0.6) 0px, rgba(255,255,255,0.6) 1px, transparent 1px, transparent 3px)",
              }}
            />

            {/* Top Cinema HUD Header */}
            <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-4 sm:px-8 sm:py-6">
              <div className="pointer-events-auto flex items-center gap-3">
                <span
                  className="inline-flex h-2.5 w-2.5 rounded-full shadow-[0_0_12px_var(--reel-accent)]"
                  style={{ backgroundColor: accentColor }}
                />
                <EditableSlot
                  id="brand"
                  kind="brand"
                  label="品牌名称"
                  className="font-mono text-xs font-medium tracking-[0.22em] text-white/90 uppercase sm:text-sm"
                >
                  {mergedConfig.brandName}
                </EditableSlot>
              </div>

              {/* Live 24FPS Film Timecode HUD */}
              <div className="flex items-center gap-2 sm:gap-4">
                <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-[#0D1017]/80 px-3 py-1 font-mono text-[11px] tracking-[0.16em] text-white/70 backdrop-blur-md md:flex">
                  <Film className="h-3.5 w-3.5 text-white/60" />
                  <span>{activeAct.enTitle}</span>
                </div>

                <div
                  className="flex items-center gap-2 rounded-full border border-white/15 bg-[#0D1017]/90 px-3 py-1 font-mono text-xs tracking-[0.14em] text-white shadow-lg backdrop-blur-md sm:px-3.5 sm:py-1.5"
                  aria-label="当前电影时间码"
                >
                  <span
                    className="h-1.5 w-1.5 animate-pulse rounded-full"
                    style={{ backgroundColor: accentColor }}
                  />
                  <span className="tabular-nums text-white/95">{timecode}</span>
                  <span className="hidden text-[10px] text-white/45 sm:inline">
                    24FPS
                  </span>
                </div>
              </div>
            </header>

            {/* Viewfinder Corner Registration Marks */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 z-20 hidden sm:block"
            >
              <div className="absolute top-12 left-2 h-4 w-4 border-t border-l border-white/20" />
              <div className="absolute top-12 right-2 h-4 w-4 border-t border-r border-white/20" />
              <div className="absolute bottom-28 left-2 h-4 w-4 border-b border-l border-white/20" />
              <div className="absolute right-2 bottom-28 h-4 w-4 border-r border-b border-white/20" />
            </div>

            {/* ==================================================
                ACT 01 (0–25%): 帷幕揭幕 — Aperture Open + Editorial Typography
               ================================================== */}
            <div
              aria-hidden={activeActIndex !== 0}
              className="absolute inset-0 z-10 flex items-center justify-center px-5 pb-24 pt-16 sm:px-10"
              style={{
                opacity: act1Opacity,
                pointerEvents: activeActIndex === 0 ? "auto" : "none",
              }}
            >
              {/* Expanding Cinema Aperture Backdrop */}
              <div
                className="absolute inset-0 overflow-hidden transition-[filter] duration-300"
                style={{
                  clipPath: `inset(${apertureInsetY}% ${apertureInsetX}% ${apertureInsetY}% ${apertureInsetX}% round ${apertureRadius}px)`,
                }}
              >
                <img
                  src={SCROLLYTELLING_ACTS[0].image}
                  alt={SCROLLYTELLING_ACTS[0].title}
                  className="h-full w-full object-cover"
                  style={{
                    transform: `scale(${1.12 - act1Progress * 0.1})`,
                    filter: "brightness(0.46) contrast(1.08) saturate(0.92)",
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#08090C] via-[#08090C]/35 to-[#08090C]/70" />
                <div
                  className="absolute inset-0 border border-white/15"
                  style={{ borderRadius: `${apertureRadius}px` }}
                />
              </div>

              {/* Editorial Title Overlay */}
              <div
                className="relative z-10 mx-auto flex max-w-5xl flex-col items-center text-center"
                style={{
                  transform: `translateY(${(act1Progress - 0.15) * -28}px)`,
                }}
              >
                <div className="mb-5 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#08090C]/65 px-4 py-1.5 backdrop-blur-md">
                  <span
                    className="font-mono text-[11px] font-semibold tracking-[0.22em]"
                    style={{ color: accentColor }}
                  >
                    ACT 01
                  </span>
                  <span className="h-3 w-px bg-white/20" />
                  <span className="text-xs tracking-[0.16em] text-white/80">
                    {SCROLLYTELLING_ACTS[0].tag}
                  </span>
                </div>

                <EditableSlot
                  id="headline"
                  kind="headline"
                  label="主视觉标题"
                  className="w-full"
                >
                  <HeadlinePluginRenderer
                    pluginId={effectivePlugins.headlinePlugin}
                    text={mergedConfig.heroTitle}
                    accentColor={accentColor}
                    params={pluginParams}
                    fallback={
                      <CjkSplitText
                        text={mergedConfig.heroTitle}
                        as="h1"
                        mode="mask-lines"
                        scrollTrigger={false}
                        className="text-balance font-serif text-3xl font-semibold leading-[1.14] tracking-[-0.02em] text-white sm:text-5xl md:text-6xl lg:text-7xl"
                      />
                    }
                  />
                </EditableSlot>

                <EditableSlot
                  id="subtitle"
                  kind="subtitle"
                  label="副标题文案"
                  className="mt-5 max-w-2xl"
                >
                  <p className="text-sm leading-relaxed text-white/75 sm:text-base md:text-lg">
                    {mergedConfig.heroSubtitle}
                  </p>
                </EditableSlot>

                <div className="mt-8 flex items-center gap-3 font-mono text-[11px] tracking-[0.2em] text-white/60 uppercase">
                  <ArrowDown className="h-3.5 w-3.5 animate-bounce text-white/75" />
                  <span>向下滚动或点击时间轴推进播放头</span>
                </div>
              </div>
            </div>

            {/* ==================================================
                ACT 02 (25–50%): 景深推进 — Optical Depth Push-In
               ================================================== */}
            <div
              aria-hidden={activeActIndex !== 1}
              className="absolute inset-0 z-10 flex items-center justify-center px-5 pb-28 pt-20 sm:px-10"
              style={{
                opacity: act2Opacity,
                pointerEvents: activeActIndex === 1 ? "auto" : "none",
              }}
            >
              {/* Parallax Architectural Cinema Plate */}
              <div className="absolute inset-0 overflow-hidden">
                <img
                  src={SCROLLYTELLING_ACTS[1].image}
                  alt={SCROLLYTELLING_ACTS[1].title}
                  className="h-full w-full object-cover will-change-transform"
                  style={{
                    transform: `scale(${1.02 + act2Progress * 0.22}) translate3d(0, ${(0.5 - act2Progress) * 28}px, 0)`,
                    filter: "brightness(0.54) contrast(1.1) saturate(0.95)",
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#08090C]/90 via-[#08090C]/45 to-[#08090C]/75" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#08090C] via-transparent to-[#08090C]/65" />
              </div>

              {/* Optical Focal Telemetry & Counter-Parallax Editorial Caption */}
              <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-end gap-6 lg:grid-cols-12">
                <div
                  className="lg:col-span-7"
                  style={{
                    transform: `translate3d(0, ${(0.5 - act2Progress) * -32}px, 0)`,
                  }}
                >
                  <div className="mb-4 flex items-center gap-3 font-mono text-xs tracking-[0.2em]">
                    <span style={{ color: accentColor }}>02 / 04</span>
                    <span className="h-px w-8 bg-white/25" />
                    <span className="text-white/70">
                      {SCROLLYTELLING_ACTS[1].enTitle}
                    </span>
                  </div>
                  <h2 className="font-serif text-3xl font-semibold leading-tight text-white sm:text-5xl">
                    {SCROLLYTELLING_ACTS[1].headline}
                  </h2>
                  <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
                    {SCROLLYTELLING_ACTS[1].summary}
                  </p>
                </div>

                {/* Floating Optical Depth Readout Card */}
                <div
                  className="lg:col-span-5"
                  style={{
                    transform: `translate3d(0, ${(0.5 - act2Progress) * 26}px, 0)`,
                  }}
                >
                  <div className="rounded-2xl border border-white/15 bg-[#0B0E14]/80 p-5 shadow-2xl backdrop-blur-xl sm:p-6">
                    <div className="flex items-center justify-between border-b border-white/10 pb-3 font-mono text-[11px] tracking-[0.18em] text-white/55">
                      <span>OPTICAL PUSH TELEMETRY</span>
                      <span style={{ color: accentColor }}>
                        {Math.round(act2Progress * 100)}%
                      </span>
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-3">
                      <div>
                        <div className="font-mono text-[10px] tracking-[0.14em] text-white/45">
                          FOCAL
                        </div>
                        <div className="mt-1 font-mono text-base font-semibold text-white sm:text-lg">
                          {(35 + act2Progress * 50).toFixed(0)}mm
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] tracking-[0.14em] text-white/45">
                          APERTURE
                        </div>
                        <div className="mt-1 font-mono text-base font-semibold text-white sm:text-lg">
                          f/1.4
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] tracking-[0.14em] text-white/45">
                          ZOOM
                        </div>
                        <div className="mt-1 font-mono text-base font-semibold text-white sm:text-lg">
                          {(1.02 + act2Progress * 0.22).toFixed(2)}x
                        </div>
                      </div>
                    </div>
                    {/* Focus Distance Scale Bar */}
                    <div className="mt-4">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full transition-none"
                          style={{
                            width: `${clamp(act2Progress * 100, 4, 100)}%`,
                            backgroundColor: accentColor,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ==================================================
                ACT 03 (50–75%): 增长曲线 — Live SVG Bezier Growth Curve
               ================================================== */}
            <div
              aria-hidden={activeActIndex !== 2}
              className="absolute inset-0 z-10 flex items-center justify-center px-4 pb-28 pt-16 sm:px-8"
              style={{
                opacity: act3Opacity,
                pointerEvents: activeActIndex === 2 ? "auto" : "none",
              }}
            >
              {/* Ambient Darkroom Backdrop */}
              <div className="absolute inset-0 overflow-hidden">
                <img
                  src={SCROLLYTELLING_ACTS[2].image}
                  alt={SCROLLYTELLING_ACTS[2].title}
                  className="h-full w-full object-cover opacity-[0.14]"
                  style={{
                    filter: "grayscale(0.6) contrast(1.15)",
                  }}
                />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_25%,rgba(225,29,72,0.16),transparent_55%)]" />
                <div className="absolute inset-0 bg-gradient-to-b from-[#08090C]/90 via-[#08090C]/75 to-[#08090C]" />
              </div>

              <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-4 sm:gap-6">
                {/* Header & Headline KPIs */}
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                  <div>
                    <div className="mb-2 flex items-center gap-3 font-mono text-xs tracking-[0.2em]">
                      <span style={{ color: accentColor }}>03 / 04</span>
                      <span className="h-px w-8 bg-white/25" />
                      <span className="text-white/70">
                        {SCROLLYTELLING_ACTS[2].enTitle}
                      </span>
                    </div>
                    <h2 className="font-serif text-2xl font-semibold text-white sm:text-4xl">
                      {SCROLLYTELLING_ACTS[2].headline}
                    </h2>
                  </div>

                  {/* Highlight KPI Pills */}
                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                    <div className="rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 backdrop-blur-md">
                      <div className="font-mono text-[10px] tracking-[0.16em] text-white/50">
                        RETENTION LIFT
                      </div>
                      <div
                        className="mt-0.5 font-mono text-lg font-semibold sm:text-xl"
                        style={{ color: accentColor }}
                      >
                        3.8x 留存跃升
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 backdrop-blur-md">
                      <div className="font-mono text-[10px] tracking-[0.16em] text-white/50">
                        GLOBAL SCREENINGS
                      </div>
                      <div className="mt-0.5 font-mono text-lg font-semibold text-white sm:text-xl">
                        140+ 全球展映
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Animated SVG Bezier Growth Curve */}
                <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#0B0D13]/90 p-3 shadow-2xl backdrop-blur-xl sm:p-5">
                  <svg
                    viewBox="0 0 1000 360"
                    className="h-[190px] w-full sm:h-[260px] md:h-[300px]"
                    role="img"
                    aria-label="2023至2026品牌纪年增长曲线"
                  >
                    <defs>
                      <linearGradient
                        id="reelCurveStroke"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="0%"
                      >
                        <stop offset="0%" stopColor="#FB7185" />
                        <stop offset="55%" stopColor={accentColor} />
                        <stop offset="100%" stopColor="#FDE047" />
                      </linearGradient>
                      <linearGradient
                        id="reelCurveArea"
                        x1="0%"
                        y1="0%"
                        x2="0%"
                        y2="100%"
                      >
                        <stop
                          offset="0%"
                          stopColor={accentColor}
                          stopOpacity="0.32"
                        />
                        <stop
                          offset="100%"
                          stopColor={accentColor}
                          stopOpacity="0"
                        />
                      </linearGradient>
                      <clipPath id="reelAreaReveal">
                        <rect
                          x="0"
                          y="0"
                          width={88 + (912 - 88) * curveDrawProgress}
                          height="360"
                        />
                      </clipPath>
                    </defs>

                    {/* Precision Coordinate Grid */}
                    {[70, 140, 210, 280, 332].map((y) => (
                      <line
                        key={y}
                        x1="48"
                        y1={y}
                        x2="960"
                        y2={y}
                        stroke="rgba(255,255,255,0.08)"
                        strokeDasharray={y === 332 ? undefined : "4 6"}
                      />
                    ))}
                    {SCROLLYTELLING_MILESTONES.map((ms) => (
                      <line
                        key={`v-${ms.id}`}
                        x1={ms.x}
                        y1="32"
                        x2={ms.x}
                        y2="332"
                        stroke="rgba(255,255,255,0.06)"
                      />
                    ))}

                    {/* Area Under Curve Revealed Synchronously */}
                    <path
                      d={GROWTH_AREA_PATH}
                      fill="url(#reelCurveArea)"
                      clipPath="url(#reelAreaReveal)"
                    />

                    {/* Ghost Track */}
                    <path
                      d={GROWTH_CURVE_PATH}
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />

                    {/* Live Timeline-Driven Bezier Curve */}
                    <path
                      d={GROWTH_CURVE_PATH}
                      fill="none"
                      stroke="url(#reelCurveStroke)"
                      strokeWidth="4"
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1 - curveDrawProgress}
                    />

                    {/* Glowing Milestone Nodes */}
                    {SCROLLYTELLING_MILESTONES.map((ms) => {
                      const active = act3Progress >= ms.revealAt;
                      return (
                        <g key={ms.id}>
                          {active && (
                            <circle
                              cx={ms.x}
                              cy={ms.y}
                              r="16"
                              fill={accentColor}
                              fillOpacity="0.22"
                            />
                          )}
                          <circle
                            cx={ms.x}
                            cy={ms.y}
                            r={active ? "7" : "5"}
                            fill={active ? accentColor : "#1F2430"}
                            stroke={active ? "#FFFFFF" : "rgba(255,255,255,0.4)"}
                            strokeWidth="2.5"
                          />
                          <text
                            x={ms.x}
                            y={ms.y - 20}
                            textAnchor="middle"
                            fill={active ? "#FFFFFF" : "rgba(255,255,255,0.45)"}
                            fontSize="13"
                            fontWeight="600"
                            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                          >
                            {ms.metric}
                          </text>
                          <text
                            x={ms.x}
                            y="352"
                            textAnchor="middle"
                            fill={active ? "#FFFFFF" : "rgba(255,255,255,0.5)"}
                            fontSize="13"
                            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                          >
                            {ms.year}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Compact Milestone Cards Row */}
                <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
                  {SCROLLYTELLING_MILESTONES.map((ms) => {
                    const active = act3Progress >= ms.revealAt;
                    return (
                      <div
                        key={ms.id}
                        className={cn(
                          "rounded-xl border px-3 py-2.5 transition-colors duration-300 sm:px-4 sm:py-3",
                          active
                            ? "border-white/20 bg-white/[0.06]"
                            : "border-white/8 bg-white/[0.02] opacity-55"
                        )}
                      >
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span
                            style={{
                              color: active ? accentColor : "rgba(255,255,255,0.5)",
                            }}
                          >
                            {ms.year}
                          </span>
                          <span className="text-white/70">{ms.metric}</span>
                        </div>
                        <div className="mt-1 truncate text-xs font-medium text-white sm:text-sm">
                          {ms.title}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ==================================================
                ACT 04 (75–100%): 光影对比 — Interactive Before/After Split Curtain
               ================================================== */}
            <div
              aria-hidden={activeActIndex !== 3}
              className="absolute inset-0 z-10 flex items-center justify-center px-4 pb-28 pt-16 sm:px-8"
              style={{
                opacity: act4Opacity,
                pointerEvents: activeActIndex === 3 ? "auto" : "none",
              }}
            >
              <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-4">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                  <div>
                    <div className="mb-1.5 flex items-center gap-3 font-mono text-xs tracking-[0.2em]">
                      <span style={{ color: accentColor }}>04 / 04</span>
                      <span className="h-px w-8 bg-white/25" />
                      <span className="text-white/70">
                        {SCROLLYTELLING_ACTS[3].enTitle}
                      </span>
                    </div>
                    <h2 className="font-serif text-2xl font-semibold text-white sm:text-4xl">
                      {SCROLLYTELLING_ACTS[3].headline}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-xs text-white/60">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>分屏比例 {Math.round(splitPercent)}%</span>
                  </div>
                </div>

                {/* Interactive Draggable Split Curtain Frame */}
                <div
                  ref={splitContainerRef}
                  data-testid="reel-split-slider"
                  role="slider"
                  tabIndex={0}
                  aria-label="暗室原片与影院调色分屏对比"
                  aria-valuemin={6}
                  aria-valuemax={94}
                  aria-valuenow={Math.round(splitPercent)}
                  onPointerDown={handleSplitPointerDown}
                  onPointerMove={handleSplitPointerMove}
                  onPointerUp={handleSplitPointerUp}
                  onPointerCancel={handleSplitPointerUp}
                  onKeyDown={handleSplitKeyDown}
                  className="relative aspect-[16/10] w-full max-h-[54vh] select-none overflow-hidden rounded-2xl border border-white/15 bg-[#0D1017] shadow-2xl touch-pan-y focus:outline-none focus:ring-2 focus:ring-white/40"
                  style={{
                    transform: `scale(${0.97 + clamp(act4Progress * 0.03, 0, 0.03)})`,
                  }}
                >
                  {/* RIGHT / BASE LAYER: 影院调色 (Cinema Grade) */}
                  <img
                    src={SCROLLYTELLING_COMPARISON.image}
                    alt={SCROLLYTELLING_COMPARISON.afterLabel}
                    draggable={false}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                    style={{
                      filter: "contrast(1.14) saturate(1.22) brightness(1.02)",
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-rose-950/20 via-transparent to-amber-400/10"
                  />

                  {/* LEFT / CLIPPED LAYER: 暗室原片 (Darkroom Raw Log) */}
                  <div
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                    style={{
                      clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
                    }}
                  >
                    <img
                      src={SCROLLYTELLING_COMPARISON.image}
                      alt={SCROLLYTELLING_COMPARISON.beforeLabel}
                      draggable={false}
                      className="h-full w-full object-cover"
                      style={{
                        filter:
                          "grayscale(0.88) contrast(0.82) brightness(0.84) saturate(0.4)",
                      }}
                    />
                    <div className="absolute inset-0 bg-[#0B0D12]/20" />
                  </div>

                  {/* Corner State Badges */}
                  <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg border border-white/15 bg-[#08090C]/80 px-3 py-1.5 backdrop-blur-md sm:top-4 sm:left-4">
                    <div className="text-xs font-semibold text-white">
                      {SCROLLYTELLING_COMPARISON.beforeLabel}
                    </div>
                    <div className="hidden font-mono text-[10px] tracking-[0.14em] text-white/55 sm:block">
                      {SCROLLYTELLING_COMPARISON.beforeCode}
                    </div>
                  </div>

                  <div className="pointer-events-none absolute top-3 right-3 z-10 rounded-lg border border-white/15 bg-[#08090C]/80 px-3 py-1.5 text-right backdrop-blur-md sm:top-4 sm:right-4">
                    <div
                      className="text-xs font-semibold"
                      style={{ color: accentColor }}
                    >
                      {SCROLLYTELLING_COMPARISON.afterLabel}
                    </div>
                    <div className="hidden font-mono text-[10px] tracking-[0.14em] text-white/60 sm:block">
                      {SCROLLYTELLING_COMPARISON.afterCode}
                    </div>
                  </div>

                  {/* Vertical Curtain Divider & Tactile Handle */}
                  <div
                    className="pointer-events-none absolute inset-y-0 z-20 w-0.5 shadow-[0_0_16px_rgba(0,0,0,0.9)]"
                    style={{
                      left: `${splitPercent}%`,
                      backgroundColor: accentColor,
                    }}
                  >
                    <div
                      className="absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/90 bg-[#08090C]/90 text-white shadow-[0_0_24px_rgba(0,0,0,0.85)] backdrop-blur-md"
                      style={{
                        boxShadow: `0 0 22px ${accentColor}66`,
                      }}
                    >
                      <ChevronLeft className="h-4 w-4 -mr-0.5" />
                      <ChevronRight className="h-4 w-4 -ml-0.5" />
                    </div>
                  </div>
                </div>

                <p className="text-center text-xs text-white/55 sm:text-sm">
                  {SCROLLYTELLING_COMPARISON.caption}
                </p>
              </div>
            </div>

            {/* ==================================================
                BOTTOM FILM-EDITOR TIMELINE CONTROL BAR (NLE Dock)
               ================================================== */}
            <div className="absolute inset-x-0 bottom-3 z-30 mx-auto w-[calc(100%-1.5rem)] max-w-5xl sm:bottom-5">
              <div className="rounded-2xl border border-white/12 bg-[#0D1017]/88 px-3 py-2.5 shadow-[0_18px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:px-4 sm:py-3">
                {/* Timeline Ruler & Playhead Track */}
                <div
                  ref={scrubberRef}
                  role="presentation"
                  onPointerDown={handleScrubberPointerDown}
                  onPointerMove={handleScrubberPointerMove}
                  onPointerUp={handleScrubberPointerUp}
                  onPointerCancel={handleScrubberPointerUp}
                  className="relative mb-2.5 flex h-5 w-full select-none items-center touch-none"
                >
                  {/* Track Groove */}
                  <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/12">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${clamp(renderProgress * 100, 0, 100)}%`,
                        backgroundColor: accentColor,
                      }}
                    />
                  </div>

                  {/* Act Boundary Ticks */}
                  {[0, 25, 50, 75, 100].map((pos) => (
                    <span
                      key={pos}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 h-3 w-px -translate-y-1/2 bg-white/25"
                      style={{ left: `${pos}%` }}
                    />
                  ))}

                  {/* Glowing Playhead Needle */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-lg"
                    style={{
                      left: `${clamp(renderProgress * 100, 0, 100)}%`,
                      backgroundColor: accentColor,
                      boxShadow: `0 0 14px ${accentColor}`,
                    }}
                  />
                </div>

                {/* 4 Act Chapter Buttons */}
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                  {SCROLLYTELLING_ACTS.map((act, idx) => {
                    const isActive = activeActIndex === idx;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        data-testid={`reel-chapter-${idx}`}
                        onClick={() => handleSelectChapter(idx)}
                        className={cn(
                          "group relative flex flex-col items-start rounded-xl border px-2 py-1.5 text-left transition-all duration-200 sm:flex-row sm:items-center sm:justify-between sm:px-3 sm:py-2",
                          isActive
                            ? "border-white/25 bg-white/[0.1] text-white"
                            : "border-white/5 bg-white/[0.02] text-white/60 hover:border-white/15 hover:bg-white/[0.05] hover:text-white/90"
                        )}
                      >
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <span
                            className="font-mono text-[10px] font-semibold sm:text-xs"
                            style={{
                              color: isActive
                                ? accentColor
                                : "rgba(255,255,255,0.45)",
                            }}
                          >
                            {act.index}
                          </span>
                          <span className="truncate text-[11px] font-medium sm:text-xs">
                            {act.title}
                          </span>
                        </div>
                        <span className="hidden font-mono text-[10px] text-white/40 md:inline">
                          {act.timecodeStart.slice(3, 8)}
                        </span>
                        {isActive && (
                          <span
                            className="absolute inset-x-2 bottom-0 h-0.5 rounded-full"
                            style={{ backgroundColor: accentColor }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ============================================================
          SECTION 2: FOUR-CHAPTER INDEX CARDS
         ============================================================ */}
      {sections.chapters && (
        <section
          id="chapters"
          data-ms-section="chapters"
          className="relative z-10 border-t border-white/10 bg-[#0B0D12] px-5 py-20 sm:px-8 sm:py-28"
        >
          <div className="mx-auto max-w-6xl">
            <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <div className="mb-3 flex items-center gap-2.5 font-mono text-xs tracking-[0.22em] text-white/55 uppercase">
                  <Clapperboard className="h-3.5 w-3.5" style={{ color: accentColor }} />
                  <span>REEL INDEX · 四幕纪年档案</span>
                </div>
                <h2 className="font-serif text-3xl font-semibold text-white sm:text-4xl">
                  逐幕检阅完整时间轴章节
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-white/60">
                每一幕均对应独立的时间码切片与镜头语言。点击任意章节卡片，播放头将自动定位并跳转至该幕。
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {SCROLLYTELLING_ACTS.map((act, idx) => (
                <article
                  key={act.id}
                  data-ms-card="true"
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#10131B] transition-colors duration-300 hover:border-white/25"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#08090C]">
                    <img
                      src={act.image}
                      alt={act.title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#10131B] via-transparent to-black/35" />
                    <div className="absolute top-3 left-3 flex items-center gap-2 rounded-full border border-white/15 bg-[#08090C]/80 px-3 py-1 font-mono text-[11px] backdrop-blur-md">
                      <span style={{ color: accentColor }}>{act.index}</span>
                      <span className="text-white/75">{act.timecodeStart}</span>
                    </div>
                    <div className="absolute right-3 bottom-3 rounded-lg border border-white/10 bg-[#08090C]/75 px-2.5 py-1 font-mono text-[11px] text-white/80 backdrop-blur-md">
                      {act.metricValue} · {act.metricLabel}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="font-mono text-[11px] tracking-[0.18em] text-white/45 uppercase">
                        {act.enTitle}
                      </div>
                      <h3 className="mt-1.5 font-serif text-xl font-semibold text-white sm:text-2xl">
                        {act.title} — {act.headline}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-white/65">
                        {act.summary}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                      <span className="text-xs text-white/50">{act.tag}</span>
                      <button
                        type="button"
                        onClick={() => handleSelectChapter(idx)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:border-white/30 hover:bg-white/[0.1]"
                      >
                        <Play className="h-3 w-3" style={{ color: accentColor }} />
                        <span>跳转至该幕</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ============================================================
          SECTION 3: MINIMALIST CTA & EDITORIAL FOOTER
         ============================================================ */}
      {sections.cta && (
        <footer
          id="cta"
          data-ms-section="cta"
          className="relative z-10 border-t border-white/10 bg-[#08090C] px-5 py-20 sm:px-8 sm:py-28"
        >
          <div className="mx-auto max-w-5xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-4 py-1.5 font-mono text-[11px] tracking-[0.2em] text-white/65 uppercase">
              <Sparkles className="h-3.5 w-3.5" style={{ color: accentColor }} />
              <span>END OF REEL · 00:01:00:00</span>
            </div>

            <h2 className="mx-auto max-w-3xl font-serif text-3xl font-semibold leading-tight text-white sm:text-5xl">
              将下一份年度报告与品牌十年史，搬上可交互的银幕时间轴
            </h2>

            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-white/60 sm:text-base">
              支持自定义章节结构、实时数据曲线与暗房调色对比，适配桌面端宽银幕与移动端竖屏浏览。
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <EditableSlot id="cta" kind="cta" label="主行动按钮">
                <ButtonPluginRenderer
                  pluginId={effectivePlugins.buttonPlugin}
                  label={mergedConfig.ctaText}
                  accentColor={accentColor}
                  params={pluginParams}
                  onClick={() => {
                    if (soundEnabled) tactileSound.playClick();
                    if (!isEditMode) {
                      setBookingSubmitted(false);
                      setBookingOpen(true);
                    }
                  }}
                  fallback={
                    <button
                      type="button"
                      onClick={() => {
                        if (soundEnabled) tactileSound.playClick();
                        if (!isEditMode) {
                          setBookingSubmitted(false);
                          setBookingOpen(true);
                        }
                      }}
                      className="inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-semibold text-white shadow-lg transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
                      style={{
                        backgroundColor: accentColor,
                        boxShadow: `0 12px 32px ${accentColor}44`,
                      }}
                    >
                      <span>{mergedConfig.ctaText}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  }
                />
              </EditableSlot>

              <button
                type="button"
                onClick={() => handleSelectChapter(0)}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-medium text-white/85 transition-colors hover:border-white/30 hover:bg-white/[0.08]"
              >
                <span>返回片头重映</span>
              </button>
            </div>

            <div className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 font-mono text-xs text-white/45 sm:flex-row">
              <span>{mergedConfig.brandName}</span>
              <span>REEL CHRONICLE · 24FPS INTERACTIVE EDITION</span>
            </div>
          </div>
        </footer>
      )}

      {/* Screening Reservation Modal */}
      <AnimatePresence>
        {bookingOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            onClick={() => setBookingOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-2xl border border-white/15 bg-[#10131B] p-6 text-left shadow-2xl"
            >
              <button
                type="button"
                aria-label="关闭预约弹窗"
                onClick={() => setBookingOpen(false)}
                className="absolute top-4 right-4 rounded-full p-1.5 text-white/55 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="font-mono text-[11px] tracking-[0.2em] uppercase" style={{ color: accentColor }}>
                CHRONICLE SCREENING
              </div>
              <h3 className="mt-1.5 font-serif text-2xl font-semibold text-white">
                {bookingSubmitted ? "已登记专属展映档期" : "定制您的纪年影册"}
              </h3>

              {bookingSubmitted ? (
                <div className="mt-5 space-y-4">
                  <div className="flex items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                    <Check className="h-5 w-5 shrink-0 text-emerald-400" />
                    <span>
                      我们已收到您的展映版本偏好，将在 24 小时内寄出交互样片与时间轴分镜方案。
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBookingOpen(false)}
                    className="w-full rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#08090C] transition-opacity hover:opacity-90"
                  >
                    返回纪年影册
                  </button>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedEdition("annual-report")}
                      className={cn(
                        "rounded-xl border p-3 text-left transition-colors",
                        selectedEdition === "annual-report"
                          ? "border-white/40 bg-white/10 text-white"
                          : "border-white/10 bg-white/[0.02] text-white/60 hover:border-white/20"
                      )}
                    >
                      <div className="text-xs font-semibold">年度报告特辑</div>
                      <div className="mt-1 text-[11px] text-white/50">
                        数据曲线 + 业绩里程碑
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedEdition("brand-decade")}
                      className={cn(
                        "rounded-xl border p-3 text-left transition-colors",
                        selectedEdition === "brand-decade"
                          ? "border-white/40 bg-white/10 text-white"
                          : "border-white/10 bg-white/[0.02] text-white/60 hover:border-white/20"
                      )}
                    >
                      <div className="text-xs font-semibold">品牌十年特展</div>
                      <div className="mt-1 text-[11px] text-white/50">
                        影像档案 + 暗房对比
                      </div>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (soundEnabled) tactileSound.playClick();
                      setBookingSubmitted(true);
                    }}
                    className="w-full rounded-xl px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95"
                    style={{ backgroundColor: accentColor }}
                  >
                    确认预约方案
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
