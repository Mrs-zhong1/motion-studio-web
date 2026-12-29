"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  Orbit,
  Palette,
  Sliders,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { CjkSplitText, tactileSound, type TemplateConfig } from "@/lib/motion";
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
  DEFAULT_PARTICLE_MORPH_CONFIG,
  PARTICLE_MORPH_FORMATIONS,
  PARTICLE_PALETTE_MAP,
  PARTICLE_PALETTE_PRESETS,
  type ParticlePalettePreset,
} from "./config";
import { ParticleMorphStage } from "./ParticleMorphStage";

export interface ParticleMorphTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

const SWIRL_QUICK_PRESETS = [
  { label: "0.5× 静谧", value: 0.5 },
  { label: "1.0× 标准", value: 1.0 },
  { label: "1.5× 激流", value: 1.5 },
  { label: "2.0× 超新星", value: 2.0 },
];

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function ParticleMorphTemplate({
  config,
  embedded = false,
}: ParticleMorphTemplateProps) {
  const wb = useOptionalWhiteboard();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(
      DEFAULT_PARTICLE_MORPH_CONFIG,
      DEFAULT_PARTICLE_MORPH_CONFIG
    );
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
  const customMedia = wb?.customMedia ?? null;
  const effectivePlugins = mergedConfig.plugins;
  const pluginParams = effectivePlugins.pluginParams ?? {};
  const baseAccentColor = mergedConfig.accentColor || "#38BDF8";
  const soundEnabled = Boolean(effectivePlugins.soundEnabled);

  const sections = {
    stage: mergedConfig.enabledSections?.stage ?? true,
    formations: mergedConfig.enabledSections?.formations ?? true,
    lab:
      mergedConfig.enabledSections?.lab ??
      mergedConfig.enabledSections?.showcase ??
      true,
    cta: mergedConfig.enabledSections?.cta ?? true,
  };

  // Active particle formation (0..3) driven by both clickable pills and scroll chapters
  const [activeFormation, setActiveFormation] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const manualLockScrollYRef = useRef<number | null>(null);

  // Live Particle Lab physics state
  const [swirlStrength, setSwirlStrength] = useState(1.0);
  const [palettePreset, setPalettePreset] =
    useState<ParticlePalettePreset>("cosmos");
  const [dispersionPulse, setDispersionPulse] = useState(0);
  const [burstActive, setBurstActive] = useState(false);
  const burstTimerRef = useRef<number | null>(null);

  const activePalette = PARTICLE_PALETTE_MAP[palettePreset];
  const accentColor =
    palettePreset === "cosmos" ? baseAccentColor : activePalette.primary;

  // Opening preloader state (never blocks edit mode or embedded thumbnails)
  const [preloaderDone, setPreloaderDone] = useState(
    () => embedded || isEditMode || !effectivePlugins.enablePreloader
  );

  const prevPreloaderFlag = useRef(effectivePlugins.enablePreloader);
  useEffect(() => {
    if (
      !embedded &&
      !isEditMode &&
      effectivePlugins.enablePreloader &&
      !prevPreloaderFlag.current
    ) {
      setPreloaderDone(false);
    }
    if (!effectivePlugins.enablePreloader || isEditMode) {
      setPreloaderDone(true);
    }
    prevPreloaderFlag.current = effectivePlugins.enablePreloader;
  }, [effectivePlugins.enablePreloader, embedded, isEditMode]);

  useEffect(() => {
    if (preloaderDone || embedded || isEditMode) return;
    const timer = window.setTimeout(() => setPreloaderDone(true), 2200);
    return () => window.clearTimeout(timer);
  }, [preloaderDone, embedded, isEditMode]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
    };
  }, []);

  // Sync tactile sound engine
  useEffect(() => {
    tactileSound.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Co-creation inquiry modal
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  useEffect(() => {
    if (isEditMode) {
      setInquiryOpen(false);
    }
  }, [isEditMode]);

  // Scroll-driven formation morphing + global scroll progress
  useEffect(() => {
    if (embedded) {
      setScrollProgress(0.1);
      return;
    }

    let rafId = 0;

    const updateFromScroll = () => {
      rafId = 0;
      const root = rootRef.current;
      if (!root) return;

      const rect = root.getBoundingClientRect();
      const totalScrollable = Math.max(1, root.offsetHeight - window.innerHeight);
      const progress = clamp01(-rect.top / totalScrollable);
      setScrollProgress(progress);

      // Respect manual pill selection until the user scrolls noticeably
      if (manualLockScrollYRef.current !== null) {
        if (Math.abs(window.scrollY - manualLockScrollYRef.current) < 90) {
          return;
        }
        manualLockScrollYRef.current = null;
      }

      if (!sections.formations) return;

      const viewportCenter = window.innerHeight * 0.48;
      let closestIdx = -1;
      let closestDist = Infinity;

      for (let i = 0; i < PARTICLE_MORPH_FORMATIONS.length; i++) {
        const chapter = chapterRefs.current[i];
        if (!chapter) continue;
        const cRect = chapter.getBoundingClientRect();
        if (cRect.bottom < 0 || cRect.top > window.innerHeight) continue;
        const center = cRect.top + cRect.height * 0.5;
        const dist = Math.abs(center - viewportCenter);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = i;
        }
      }

      if (closestIdx >= 0) {
        setActiveFormation((prev) => (prev === closestIdx ? prev : closestIdx));
      } else if (window.scrollY < window.innerHeight * 0.4) {
        setActiveFormation((prev) => (prev === 0 ? prev : 0));
      }
    };

    const handleScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateFromScroll);
      }
    };

    updateFromScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [embedded, sections.formations]);

  const handleSelectFormation = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(3, index));
      if (soundEnabled) tactileSound.playClick();
      manualLockScrollYRef.current =
        typeof window !== "undefined" ? window.scrollY : 0;
      setActiveFormation(clamped);
    },
    [soundEnabled]
  );

  const handleSelectPalette = useCallback(
    (preset: ParticlePalettePreset) => {
      if (soundEnabled) tactileSound.playClick();
      setPalettePreset(preset);
    },
    [soundEnabled]
  );

  const handleTriggerBurst = useCallback(() => {
    if (soundEnabled) tactileSound.playClick();
    setDispersionPulse((prev) => prev + 1);
    setBurstActive(true);
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
    }
    burstTimerRef.current = window.setTimeout(() => {
      setBurstActive(false);
    }, 950);
  }, [soundEnabled]);

  const handleOpenInquiry = useCallback(() => {
    if (isEditMode) return;
    if (soundEnabled) tactileSound.playClick();
    setInquirySubmitted(false);
    setInquiryOpen(true);
  }, [isEditMode, soundEnabled]);

  const scrollToSection = useCallback(
    (id: string) => {
      if (isEditMode) return;
      if (soundEnabled) tactileSound.playClick();
      const target = document.getElementById(id);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [isEditMode, soundEnabled]
  );

  const currentFormation =
    PARTICLE_MORPH_FORMATIONS[activeFormation] ?? PARTICLE_MORPH_FORMATIONS[0];

  const stagePlugin = effectivePlugins.stagePlugin || "default";
  const headlinePlugin = effectivePlugins.headlinePlugin || "default";
  const buttonPlugin = effectivePlugins.buttonPlugin || "default";

  const renderParticleUniverse = () => {
    if (stagePlugin !== "default") {
      return (
        <StagePluginRenderer
          pluginId={stagePlugin}
          accentColor={accentColor}
          motionSpeed={mergedConfig.motionSpeed}
          scrollProgress={scrollProgress}
          params={pluginParams[stagePlugin]}
          enabled={mergedConfig.enableWebGL}
          className="h-full w-full"
        />
      );
    }

    return (
      <ParticleMorphStage
        formationIndex={activeFormation}
        accentColor={baseAccentColor}
        motionSpeed={mergedConfig.motionSpeed}
        scrollProgress={scrollProgress}
        swirlStrength={swirlStrength}
        dispersionPulse={dispersionPulse}
        palettePreset={palettePreset}
        enabled={mergedConfig.enableWebGL}
        className="h-full w-full"
      />
    );
  };

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative w-full max-w-full overflow-x-clip bg-[#05070D] text-[#F8FAFC] selection:bg-sky-400/30 selection:text-white",
        embedded ? "min-h-[760px]" : "min-h-screen"
      )}
    >
      {/* Opening Preloader Curtain */}
      {!embedded &&
        !isEditMode &&
        effectivePlugins.enablePreloader &&
        !preloaderDone && (
          <CinematicPreloader
            brandText={mergedConfig.brandName}
            style="minimal-dot"
            bgColor="#05070D"
            accentColor={accentColor}
            contained={false}
            onComplete={() => setPreloaderDone(true)}
          />
        )}

      {/* Persistent Fullscreen Interactive Particle Universe Backdrop */}
      <div
        className={cn(
          "pointer-events-none inset-0 z-0 overflow-hidden bg-[#05070D]",
          embedded ? "absolute h-full w-full" : "fixed h-screen w-full"
        )}
      >
        {/* Optional Whiteboard Custom Media Backdrop Blend */}
        {customMedia && (
          <div
            className="absolute inset-0 z-0"
            style={{
              opacity: clamp01(1 - customMedia.dimOpacity * 0.65),
            }}
          >
            <CustomMediaStage
              media={customMedia}
              scrollProgress={scrollProgress}
              className="h-full w-full"
            />
          </div>
        )}

        {/* Real-time Three.js GPU Particle Morph Engine (or Whiteboard Stage Plugin) */}
        <div
          className={cn(
            "absolute inset-0 z-10 h-full w-full",
            customMedia && "mix-blend-screen opacity-90"
          )}
        >
          <EditableSlot
            id="stage"
            kind="stage"
            label="星尘粒子主舞台"
            className="h-full w-full"
          >
            {renderParticleUniverse()}
          </EditableSlot>
        </div>

        {/* Soft Atmospheric Vignette for Editorial Contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(ellipse_at_center,transparent_28%,rgba(5,7,13,0.74)_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-36 bg-gradient-to-b from-[#05070D]/80 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-44 bg-gradient-to-t from-[#05070D]/90 to-transparent"
        />
      </div>

      {/* Foreground Editorial Content Layer */}
      <div className="relative z-10 flex w-full flex-col">
        {/* Minimalist Top Navigation Bar */}
        <header className="mx-auto flex w-full max-w-[1380px] items-center justify-between gap-4 px-5 py-6 sm:px-8 md:px-12">
          <EditableSlot
            id="brand"
            kind="brand"
            label="品牌名称"
            inlineTextField="brandName"
          >
            <span className="inline-flex items-center gap-2.5 text-xs font-medium tracking-[0.22em] text-[#F8FAFC] sm:text-sm">
              <span
                className="h-2 w-2 rounded-full shadow-[0_0_12px_currentColor] transition-colors duration-500"
                style={{ backgroundColor: accentColor, color: accentColor }}
              />
              <span>{mergedConfig.brandName}</span>
            </span>
          </EditableSlot>

          <nav
            aria-label="页面导航"
            className="hidden items-center gap-8 text-xs tracking-[0.18em] text-[#F8FAFC]/65 md:flex"
          >
            {sections.formations && (
              <button
                type="button"
                onClick={() => scrollToSection("particle-formations")}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                四重形态
              </button>
            )}
            {sections.lab && (
              <button
                type="button"
                onClick={() => scrollToSection("particle-lab")}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                物理控制台
              </button>
            )}
            {sections.cta && (
              <button
                type="button"
                onClick={() => scrollToSection("particle-cta")}
                className="transition-colors hover:text-[#F8FAFC]"
              >
                共创联络
              </button>
            )}
          </nav>

          <button
            type="button"
            onClick={handleOpenInquiry}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-[11px] font-medium tracking-[0.16em] text-[#F8FAFC] backdrop-blur-md transition hover:border-white/35 hover:bg-white/10"
          >
            <span>{mergedConfig.ctaText}</span>
            <ArrowUpRight className="h-3.5 w-3.5 opacity-80" />
          </button>
        </header>

        {/* ACT 1: Hero Stage Overlay & Prominent Formation Switcher */}
        {sections.stage && (
          <section
            id="particle-stage"
            className={cn(
              "mx-auto flex w-full max-w-[1380px] flex-col justify-between px-5 pb-12 pt-8 sm:px-8 md:px-12 md:pb-16 md:pt-14",
              embedded ? "min-h-[640px]" : "min-h-[calc(100vh-88px)]"
            )}
          >
            {/* Top-left Active Formation Telemetry Chip */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-[#090D18]/65 px-3.5 py-1.5 text-[11px] tracking-[0.16em] text-[#F8FAFC]/85 backdrop-blur-md">
                <Sparkles
                  className="h-3.5 w-3.5 shrink-0 transition-colors duration-500"
                  style={{ color: accentColor }}
                />
                <span className="font-mono text-white/60">
                  {currentFormation.code}
                </span>
                <span>{currentFormation.title}</span>
                <span className="hidden text-white/35 sm:inline">·</span>
                <span className="hidden font-mono text-[10px] text-white/50 sm:inline">
                  {currentFormation.enTitle}
                </span>
              </div>

              <span className="hidden text-[11px] tracking-[0.2em] text-white/45 md:inline-block">
                移动指针唤起磁力漩涡 · 点击下方切换实时形态
              </span>
            </div>

            {/* Center Editorial Headline Floating Over Live Particles */}
            <div className="my-auto flex flex-col items-center py-10 text-center md:py-16">
              <EditableSlot
                id="headline"
                kind="headline"
                label="主视觉标题"
                inlineTextField="heroTitle"
              >
                <HeadlinePluginRenderer
                  pluginId={headlinePlugin}
                  text={mergedConfig.heroTitle}
                  accentColor={accentColor}
                  params={pluginParams[headlinePlugin]}
                  className="max-w-4xl text-balance text-center font-medium tracking-[-0.02em] text-[#F8FAFC]"
                  fallback={
                    <h1 className="max-w-4xl text-balance text-center text-4xl font-medium leading-[1.12] tracking-[-0.02em] text-[#F8FAFC] drop-shadow-[0_12px_40px_rgba(5,7,13,0.85)] sm:text-5xl md:text-7xl">
                      <CjkSplitText
                        text={mergedConfig.heroTitle}
                        mode="char-stagger"
                      />
                    </h1>
                  }
                />
              </EditableSlot>

              <EditableSlot
                id="subtitle"
                kind="subtitle"
                label="副标题宣言"
                inlineTextField="heroSubtitle"
                className="mt-6 max-w-2xl"
              >
                <p className="text-balance text-sm leading-relaxed text-[#F8FAFC]/72 sm:text-base md:text-lg">
                  {mergedConfig.heroSubtitle}
                </p>
              </EditableSlot>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <EditableSlot
                  id="cta"
                  kind="cta"
                  label="主行动按钮"
                  inlineTextField="ctaText"
                >
                  <ButtonPluginRenderer
                    pluginId={buttonPlugin}
                    label={mergedConfig.ctaText}
                    accentColor={accentColor}
                    params={pluginParams[buttonPlugin]}
                    onClick={handleOpenInquiry}
                    fallback={
                      <button
                        type="button"
                        onClick={handleOpenInquiry}
                        className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-medium tracking-[0.16em] text-[#05070D] shadow-[0_0_32px_rgba(56,189,248,0.28)] transition hover:brightness-110 sm:text-sm"
                        style={{ backgroundColor: accentColor }}
                      >
                        <span>{mergedConfig.ctaText}</span>
                        <ArrowUpRight className="h-4 w-4" />
                      </button>
                    }
                  />
                </EditableSlot>

                {sections.lab && (
                  <button
                    type="button"
                    onClick={() => scrollToSection("particle-lab")}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#090D18]/60 px-5 py-3 text-xs tracking-[0.16em] text-[#F8FAFC]/85 backdrop-blur-md transition hover:border-white/35 hover:bg-white/10 sm:text-sm"
                  >
                    <Sliders className="h-3.5 w-3.5 opacity-80" />
                    <span>实时物理控制台</span>
                  </button>
                )}
              </div>
            </div>

            {/* Bottom Prominent Interactive 形态切换控制条 */}
            <div className="flex flex-col items-center gap-3">
              <div
                role="group"
                aria-label="粒子形态切换控制条"
                className="flex w-full max-w-2xl flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/12 bg-[#080C16]/75 p-2 shadow-[0_18px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:flex-nowrap sm:rounded-full"
              >
                {PARTICLE_MORPH_FORMATIONS.map((item) => {
                  const isActive = activeFormation === item.index;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`formation-btn-${item.index}`}
                      aria-pressed={isActive}
                      onClick={() => handleSelectFormation(item.index)}
                      className={cn(
                        "relative flex flex-1 basis-[calc(50%-0.25rem)] items-center justify-center whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-medium tracking-[0.12em] transition-all duration-300 sm:basis-auto sm:rounded-full sm:px-4",
                        isActive
                          ? "text-[#05070D] shadow-[0_0_24px_rgba(56,189,248,0.35)]"
                          : "text-[#F8FAFC]/70 hover:bg-white/[0.06] hover:text-[#F8FAFC]"
                      )}
                      style={
                        isActive
                          ? { backgroundColor: accentColor }
                          : undefined
                      }
                    >
                      <span>{item.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              <p className="font-mono text-[11px] tracking-[0.18em] text-white/45">
                {currentFormation.formula} · {currentFormation.particleDensity}
              </p>
            </div>
          </section>
        )}

        {/* ACT 2: Four Curated Geometric Morph Chapters */}
        {sections.formations && (
          <section
            id="particle-formations"
            className="mx-auto w-full max-w-[1380px] px-5 py-20 sm:px-8 md:px-12 md:py-28"
          >
            <div className="mb-14 flex flex-col gap-4 md:mb-20 md:flex-row md:items-end md:justify-between">
              <div>
                <p
                  className="font-mono text-xs tracking-[0.26em] uppercase transition-colors duration-500"
                  style={{ color: accentColor }}
                >
                  ACT 02 / MORPHING GEOMETRY
                </p>
                <h2 className="mt-3 text-3xl font-medium tracking-[-0.02em] text-[#F8FAFC] sm:text-4xl md:text-5xl">
                  四重三维粒子形态叙事
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#F8FAFC]/65">
                向下滚动或点击任意形态卡片，数千枚发光粒子将沿三维矢量场实时重排，演绎宇宙星云、拓扑雕塑与声波干涉的秩序之美。
              </p>
            </div>

            <div className="flex flex-col gap-12 md:gap-24">
              {PARTICLE_MORPH_FORMATIONS.map((formation, idx) => {
                const isActive = activeFormation === idx;
                const alignRight = idx % 2 === 1;
                return (
                  <article
                    key={formation.id}
                    data-ms-card="true"
                    ref={(el) => {
                      chapterRefs.current[idx] = el;
                    }}
                    onClick={() => handleSelectFormation(idx)}
                    className={cn(
                      "group relative w-full max-w-xl cursor-pointer rounded-2xl border p-6 backdrop-blur-md transition-all duration-500 sm:p-8 md:p-10",
                      alignRight ? "md:ml-auto" : "md:mr-auto",
                      isActive
                        ? "bg-[#090F1E]/80 shadow-[0_24px_64px_rgba(0,0,0,0.55)]"
                        : "border-white/10 bg-[#070B14]/55 hover:border-white/25 hover:bg-[#090F1E]/70"
                    )}
                    style={
                      isActive
                        ? { borderColor: `${accentColor}75` }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span
                        className="font-mono text-xs tracking-[0.22em] transition-colors duration-300"
                        style={{
                          color: isActive
                            ? accentColor
                            : "rgba(248,250,252,0.5)",
                        }}
                      >
                        {formation.code} / {formation.enTitle}
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[10px] tracking-[0.16em] transition-colors",
                          isActive
                            ? "bg-white/10 text-[#F8FAFC]"
                            : "border-white/10 text-white/45"
                        )}
                        style={
                          isActive
                            ? { borderColor: `${accentColor}66`, color: accentColor }
                            : undefined
                        }
                      >
                        {isActive ? "当前激活" : "点击形变"}
                      </span>
                    </div>

                    <h3 className="mt-4 text-2xl font-medium tracking-[-0.015em] text-[#F8FAFC] sm:text-3xl">
                      {formation.title}
                    </h3>

                    <p className="mt-3 text-sm leading-relaxed text-[#F8FAFC]/80 sm:text-base">
                      {formation.summary}
                    </p>

                    <p className="mt-3 text-xs leading-relaxed text-[#F8FAFC]/55 sm:text-sm">
                      {formation.detail}
                    </p>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 font-mono text-[11px] text-white/50">
                      <span>{formation.formula}</span>
                      <span>{formation.particleDensity}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* ACT 3: Real-Time Particle Physics Control Deck (Particle Lab) */}
        {sections.lab && (
          <section
            id="particle-lab"
            className="mx-auto w-full max-w-[1380px] px-5 py-20 sm:px-8 md:px-12 md:py-28"
          >
            <div className="mb-12 flex flex-col gap-4 md:mb-16 md:flex-row md:items-end md:justify-between">
              <div>
                <p
                  className="font-mono text-xs tracking-[0.26em] uppercase transition-colors duration-500"
                  style={{ color: accentColor }}
                >
                  ACT 03 / PARTICLE LAB
                </p>
                <h2 className="mt-3 text-3xl font-medium tracking-[-0.02em] text-[#F8FAFC] sm:text-4xl md:text-5xl">
                  实时粒子物理控制台
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#F8FAFC]/65">
                直接介入底层 GPU 粒子场动力学——调节磁力旋涡强度、切换四套宇宙光谱，或触发星尘爆裂脉冲见证万千光点瞬间炸裂与秩序重组。
              </p>
            </div>

            <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-[#070B16]/78 p-6 shadow-[0_32px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-8 md:p-10">
              {/* Top Luminous Hairline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px transition-all duration-500"
                style={{
                  backgroundImage: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
                }}
              />

              {/* Live Telemetry Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[11px] tracking-[0.14em] text-white/80">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: accentColor }}
                    />
                    LIVE GPU FIELD · 6,200 PTS
                  </span>
                  <span className="font-mono text-[11px] tracking-[0.14em] text-white/50">
                    形态：{currentFormation.code} {currentFormation.title}
                  </span>
                  <span className="hidden font-mono text-[11px] tracking-[0.14em] text-white/40 sm:inline">
                    · 光谱：{activePalette.label}
                  </span>
                </div>

                {/* Inline Formation Quick-Switch */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {PARTICLE_MORPH_FORMATIONS.map((item) => {
                    const isActive = activeFormation === item.index;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectFormation(item.index)}
                        className={cn(
                          "rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] transition",
                          isActive
                            ? "text-[#05070D]"
                            : "border-white/12 bg-white/[0.03] text-white/60 hover:border-white/25 hover:text-white"
                        )}
                        style={
                          isActive
                            ? {
                                backgroundColor: accentColor,
                                borderColor: accentColor,
                              }
                            : undefined
                        }
                      >
                        {item.code}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Control Deck Grid */}
              <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Module 1: Magnetic Swirl Strength */}
                <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B1020]/70 p-6 lg:col-span-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-medium tracking-[0.16em] text-white/85">
                        <Orbit
                          className="h-4 w-4 transition-colors duration-500"
                          style={{ color: accentColor }}
                        />
                        <span>磁力旋涡强度</span>
                      </div>
                      <span
                        className="font-mono text-sm font-semibold tabular-nums"
                        style={{ color: accentColor }}
                      >
                        {swirlStrength.toFixed(2)}×
                      </span>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-white/55">
                      控制指针引力漩涡半径、切向切变速度与星场公转角动量。
                    </p>

                    <div className="mt-6">
                      <input
                        type="range"
                        aria-label="磁力旋涡强度"
                        min={0.3}
                        max={2.0}
                        step={0.05}
                        value={swirlStrength}
                        onChange={(e) =>
                          setSwirlStrength(parseFloat(e.target.value))
                        }
                        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-sky-400"
                        style={{ accentColor }}
                      />
                      <div className="mt-2 flex justify-between font-mono text-[10px] text-white/40">
                        <span>0.30× 静谧漂浮</span>
                        <span>1.00× 标准</span>
                        <span>2.00× 强涡流</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-2">
                    {SWIRL_QUICK_PRESETS.map((preset) => {
                      const isMatch = Math.abs(swirlStrength - preset.value) < 0.04;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            if (soundEnabled) tactileSound.playClick();
                            setSwirlStrength(preset.value);
                          }}
                          className={cn(
                            "rounded-full border px-3 py-1 text-[11px] tracking-[0.08em] transition",
                            isMatch
                              ? "text-[#05070D]"
                              : "border-white/12 bg-white/[0.03] text-white/65 hover:border-white/30 hover:text-white"
                          )}
                          style={
                            isMatch
                              ? {
                                  backgroundColor: accentColor,
                                  borderColor: accentColor,
                                }
                              : undefined
                          }
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Module 2: 4 Spectral Palette Presets */}
                <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B1020]/70 p-6 lg:col-span-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-medium tracking-[0.16em] text-white/85">
                        <Palette
                          className="h-4 w-4 transition-colors duration-500"
                          style={{ color: accentColor }}
                        />
                        <span>四套宇宙光谱配色</span>
                      </div>
                      <span className="font-mono text-[10px] tracking-[0.18em] text-white/45">
                        {activePalette.enLabel}
                      </span>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-white/55">
                      实时插值着色器主色、星云辅色与高能核心辉光，无割裂切换整体色域。
                    </p>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {PARTICLE_PALETTE_PRESETS.map((preset) => {
                      const isActive = palettePreset === preset.id;
                      const previewPrimary =
                        preset.id === "cosmos" ? baseAccentColor : preset.primary;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => handleSelectPalette(preset.id)}
                          className={cn(
                            "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all duration-300",
                            isActive
                              ? "bg-white/[0.08] shadow-[0_0_24px_rgba(0,0,0,0.45)]"
                              : "border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.05]"
                          )}
                          style={
                            isActive
                              ? { borderColor: `${previewPrimary}99` }
                              : undefined
                          }
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium text-[#F8FAFC]">
                                {preset.label}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[10px] text-white/45">
                              {preset.description}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center -space-x-1">
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-[#05070D]"
                              style={{ backgroundColor: previewPrimary }}
                            />
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-[#05070D]"
                              style={{ backgroundColor: preset.secondary }}
                            />
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-[#05070D]"
                              style={{ backgroundColor: preset.highlight }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Module 3: Stardust Dispersion & Re-Assembly Pulse */}
                <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B1020]/70 p-6 lg:col-span-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-medium tracking-[0.16em] text-white/85">
                        <Zap
                          className="h-4 w-4 transition-colors duration-500"
                          style={{ color: accentColor }}
                        />
                        <span>星尘爆裂脉冲</span>
                      </div>
                      <span className="font-mono text-[10px] text-white/45">
                        #{String(dispersionPulse).padStart(2, "0")}
                      </span>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-white/55">
                      向全宇宙粒子注入径向超新星冲量，随即在引力势阱中重新汇聚成型。
                    </p>
                  </div>

                  <div className="mt-6 flex flex-col gap-3">
                    <button
                      type="button"
                      data-testid="particle-burst-btn"
                      onClick={handleTriggerBurst}
                      className={cn(
                        "group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl px-5 py-4 text-xs font-semibold tracking-[0.18em] text-[#05070D] transition-all duration-300 active:scale-[0.98]",
                        burstActive && "scale-[1.02] brightness-110"
                      )}
                      style={{
                        backgroundColor: accentColor,
                        boxShadow: burstActive
                          ? `0 0 42px ${accentColor}99`
                          : `0 0 28px ${accentColor}44`,
                      }}
                    >
                      <span>✦ 星尘爆裂重组</span>
                    </button>

                    <p className="text-center font-mono text-[10px] tracking-[0.14em] text-white/40">
                      {burstActive
                        ? "RADIAL IMPULSE ACTIVE · 重组中..."
                        : "CLICK TO DETONATE & REFORM"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ACT 4: Clean Minimalist CTA & Footer */}
        {sections.cta && (
          <section
            id="particle-cta"
            className="mx-auto w-full max-w-[1380px] px-5 pb-16 pt-20 sm:px-8 md:px-12 md:pb-20 md:pt-28"
          >
            <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-[#080C18]/78 px-6 py-14 text-center backdrop-blur-xl sm:px-12 md:py-20">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px transition-all duration-500"
                style={{
                  backgroundImage: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
                }}
              />

              <p
                className="font-mono text-xs tracking-[0.26em] uppercase transition-colors duration-500"
                style={{ color: accentColor }}
              >
                CO-CREATION LAB / 共创实验室
              </p>

              <h2 className="mx-auto mt-4 max-w-2xl text-balance text-3xl font-medium tracking-[-0.02em] text-[#F8FAFC] sm:text-4xl md:text-5xl">
                让品牌叙事在实时粒子宇宙中苏醒
              </h2>

              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#F8FAFC]/65 sm:text-base">
                无论是旗舰产品发布、互动艺术装置还是沉浸式品牌官网，我们都可以为你定制专属的实时着色器与三维交互体验。
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={handleOpenInquiry}
                  className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-medium tracking-[0.16em] text-[#05070D] shadow-[0_0_32px_rgba(56,189,248,0.28)] transition hover:brightness-110 sm:text-sm"
                  style={{ backgroundColor: accentColor }}
                >
                  <span>{mergedConfig.ctaText}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <footer className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs tracking-[0.14em] text-white/45 sm:flex-row">
              <span>{mergedConfig.brandName}</span>
              <span className="font-mono text-[11px]">
                REAL-TIME GPU PARTICLE MORPH ENGINE · 2026
              </span>
            </footer>
          </section>
        )}
      </div>

      {/* Co-Creation Inquiry Modal */}
      <AnimatePresence>
        {inquiryOpen && !isEditMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070D]/85 p-4 backdrop-blur-xl"
            onClick={() => setInquiryOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-2xl border border-white/15 bg-[#090E1C] p-6 shadow-2xl sm:p-8"
            >
              <button
                type="button"
                aria-label="关闭共创预约"
                onClick={() => setInquiryOpen(false)}
                className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              {inquirySubmitted ? (
                <div className="py-6 text-center">
                  <div
                    className="mx-auto flex h-12 w-12 items-center justify-center rounded-full text-[#05070D]"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Check className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-xl font-medium text-[#F8FAFC]">
                    共创意向已送达
                  </h3>
                  <p className="mt-2 text-sm text-[#F8FAFC]/65">
                    星尘实验室将在 24 小时内与你联系，共同规划实时粒子交互方案。
                  </p>
                  <button
                    type="button"
                    onClick={() => setInquiryOpen(false)}
                    className="mt-6 rounded-full border border-white/15 px-6 py-2 text-xs tracking-[0.16em] text-white/85 transition hover:bg-white/10"
                  >
                    返回粒子宇宙
                  </button>
                </div>
              ) : (
                <div>
                  <p
                    className="font-mono text-[11px] tracking-[0.22em] uppercase"
                    style={{ color: accentColor }}
                  >
                    AETHER LAB / 共创预约
                  </p>
                  <h3 className="mt-2 text-2xl font-medium text-[#F8FAFC]">
                    {mergedConfig.ctaText}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#F8FAFC]/60">
                    留下你的项目方向与联络方式，我们为你定制实时三维粒子与着色器方案。
                  </p>

                  <form
                    className="mt-6 flex flex-col gap-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (soundEnabled) tactileSound.playClick();
                      setInquirySubmitted(true);
                    }}
                  >
                    <label className="flex flex-col gap-1.5 text-xs text-white/75">
                      <span>你的称呼</span>
                      <input
                        type="text"
                        required
                        placeholder="例如：林知微 / 品牌创意总监"
                        className="rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-sky-400/60 focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5 text-xs text-white/75">
                      <span>联络邮箱</span>
                      <input
                        type="email"
                        required
                        placeholder="studio@example.com"
                        className="rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-sky-400/60 focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5 text-xs text-white/75">
                      <span>项目简述</span>
                      <textarea
                        rows={3}
                        placeholder="描述你期望的实时粒子场景、发布时间或交互想法"
                        className="resize-none rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-sky-400/60 focus:outline-none"
                      />
                    </label>

                    <button
                      type="submit"
                      className="mt-2 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-medium tracking-[0.16em] text-[#05070D] transition hover:brightness-110"
                      style={{ backgroundColor: accentColor }}
                    >
                      <span>提交共创预约</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </form>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
