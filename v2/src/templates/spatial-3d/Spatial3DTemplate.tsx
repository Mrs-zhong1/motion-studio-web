"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, ArrowUpRight, Check, X } from "lucide-react";
import {
  CjkSplitText,
  tactileSound,
  type TemplateConfig,
} from "@/lib/motion";
import {
  normalizePluginBindings,
  normalizeTemplateConfig,
  useOptionalWhiteboard,
  type CustomMediaConfig,
} from "@/lib/whiteboard";
import {
  ButtonPluginRenderer,
  CustomMediaStage,
  EditableSlot,
  GalleryPluginRenderer,
  HeadlinePluginRenderer,
  StagePluginRenderer,
} from "@/components/whiteboard";
import {
  CinematicPreloader,
  type CinematicPreloaderStyle,
} from "@/components/registry";
import { cn } from "@/lib/utils";
import {
  DEFAULT_SPATIAL3D_CONFIG,
  SPATIAL_DEFAULT_STAGE_IMAGE,
  SPATIAL_PHILOSOPHY,
  SPATIAL_WORKS,
  type SpatialWorkItem,
} from "./config";

export interface Spatial3DTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

const DEFAULT_FILMIC_MEDIA: CustomMediaConfig = {
  dataUrl: SPATIAL_DEFAULT_STAGE_IMAGE,
  fileName: "arch-02.png",
  effect: "parallax-dof",
  dimOpacity: 0.42,
  filmGrain: true,
  focalY: 50,
};

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function Spatial3DTemplate({
  config,
  embedded = false,
}: Spatial3DTemplateProps) {
  const whiteboard = useOptionalWhiteboard();
  const rootRef = useRef<HTMLDivElement | null>(null);

  // Merge defaults -> whiteboard live config -> explicit prop overrides
  const merged = useMemo(() => {
    return normalizeTemplateConfig(
      {
        ...DEFAULT_SPATIAL3D_CONFIG,
        ...(whiteboard?.config ?? {}),
        ...(config ?? {}),
        enabledSections: {
          ...DEFAULT_SPATIAL3D_CONFIG.enabledSections,
          ...(whiteboard?.config?.enabledSections ?? {}),
          ...(config?.enabledSections ?? {}),
        },
        plugins: normalizePluginBindings(
          config?.plugins ?? whiteboard?.config?.plugins,
          DEFAULT_SPATIAL3D_CONFIG.plugins
        ),
      },
      DEFAULT_SPATIAL3D_CONFIG
    );
  }, [config, whiteboard?.config]);

  const isEditMode = whiteboard?.mode === "edit";
  const customMedia = whiteboard?.customMedia ?? null;

  // Opening preloader state (never blocks edit mode or embedded thumbnails)
  const [preloaderDone, setPreloaderDone] = useState(
    () => embedded || !merged.plugins.enablePreloader || isEditMode
  );

  const prevPreloaderFlag = useRef(merged.plugins.enablePreloader);
  useEffect(() => {
    if (
      !embedded &&
      !isEditMode &&
      merged.plugins.enablePreloader &&
      !prevPreloaderFlag.current
    ) {
      setPreloaderDone(false);
    }
    if (!merged.plugins.enablePreloader || isEditMode) {
      setPreloaderDone(true);
    }
    prevPreloaderFlag.current = merged.plugins.enablePreloader;
  }, [merged.plugins.enablePreloader, embedded, isEditMode]);

  // Safety auto-lift so preloader never stalls
  useEffect(() => {
    if (preloaderDone || embedded || isEditMode) return;
    const timer = window.setTimeout(() => {
      setPreloaderDone(true);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [preloaderDone, embedded, isEditMode]);

  // Keep tactile sound synced with whiteboard setting
  useEffect(() => {
    tactileSound.setEnabled(merged.plugins.soundEnabled);
  }, [merged.plugins.soundEnabled]);

  // Smooth scroll progress (0..1) driving filmic stage parallax & depth
  const [scrollProgress, setScrollProgress] = useState(0);
  const targetScrollRef = useRef(0);
  const smoothScrollRef = useRef(0);

  useEffect(() => {
    if (embedded) {
      setScrollProgress(0.12);
      return;
    }

    let rafId = 0;

    const computeScroll = () => {
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      targetScrollRef.current = clamp01(-rect.top / totalScrollable);
    };

    const tick = () => {
      const diff = targetScrollRef.current - smoothScrollRef.current;
      if (Math.abs(diff) > 0.0005) {
        smoothScrollRef.current += diff * 0.12;
        setScrollProgress(smoothScrollRef.current);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    computeScroll();
    smoothScrollRef.current = targetScrollRef.current;
    setScrollProgress(smoothScrollRef.current);

    window.addEventListener("scroll", computeScroll, { passive: true });
    window.addEventListener("resize", computeScroll, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("scroll", computeScroll);
      window.removeEventListener("resize", computeScroll);
      window.cancelAnimationFrame(rafId);
    };
  }, [embedded]);

  // Quiet interactive states for preview mode
  const [selectedWork, setSelectedWork] = useState<SpatialWorkItem | null>(null);
  const [inquirySent, setInquirySent] = useState(false);

  const scrollToSection = useCallback(
    (sectionId: string) => {
      if (isEditMode) return;
      tactileSound.playClick();
      const target = rootRef.current?.querySelector(
        `[data-spatial-section="${sectionId}"]`
      );
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [isEditMode]
  );

  const scrollToTop = useCallback(() => {
    if (isEditMode) return;
    tactileSound.playClick();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [isEditMode]);

  const handleStageBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isEditMode || !whiteboard) return;
      if (e.target !== e.currentTarget) return;
      tactileSound.playClick();
      const rect = e.currentTarget.getBoundingClientRect();
      whiteboard.selectSlot({
        id: "stage",
        kind: "stage",
        label: "电影景深背景",
        rect: {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        },
      });
    },
    [isEditMode, whiteboard]
  );

  const pluginParams = merged.plugins.pluginParams ?? {};
  const stagePlugin = merged.plugins.stagePlugin || "default";
  const headlinePlugin = merged.plugins.headlinePlugin || "default";
  const buttonPlugin = merged.plugins.buttonPlugin || "default";
  const galleryPlugin = merged.plugins.galleryPlugin || "default";

  const preloaderStyle =
    (pluginParams["cinematic-preloader"] as { style?: CinematicPreloaderStyle })
      ?.style ?? "split-curtain";

  // Persistent stage selection:
  // 1. User-uploaded customMedia -> CustomMediaStage
  // 2. Custom stagePlugin !== 'default' -> StagePluginRenderer
  // 3. Default -> CustomMediaStage with museum-grade architectural twilight photography
  const renderFilmicStage = () => {
    if (customMedia) {
      return (
        <CustomMediaStage
          media={customMedia}
          scrollProgress={scrollProgress}
          className="h-full w-full"
        />
      );
    }

    if (stagePlugin !== "default") {
      return (
        <StagePluginRenderer
          pluginId={stagePlugin}
          accentColor={merged.accentColor}
          motionSpeed={merged.motionSpeed}
          scrollProgress={scrollProgress}
          params={pluginParams[stagePlugin]}
          enabled={merged.enableWebGL}
          className="h-full w-full"
        />
      );
    }

    return (
      <CustomMediaStage
        media={DEFAULT_FILMIC_MEDIA}
        scrollProgress={scrollProgress}
        className="h-full w-full"
      />
    );
  };

  return (
    <div
      ref={rootRef}
      onClick={handleStageBackdropClick}
      className={cn(
        "relative w-full max-w-full overflow-x-clip bg-[#0A0B0E] text-[#F4F1EA] selection:bg-[#C9A86A]/30 selection:text-white",
        embedded ? "min-h-[720px]" : "min-h-screen"
      )}
    >
      {/* Optional Cinematic Preloader Opening Curtain */}
      {!embedded &&
        !isEditMode &&
        merged.plugins.enablePreloader &&
        !preloaderDone && (
          <div
            onClick={() => setPreloaderDone(true)}
            className="cursor-pointer"
            title="点击跳过序幕"
          >
            <CinematicPreloader
              brandText={merged.brandName}
              style={preloaderStyle}
              bgColor="#0A0B0E"
              accentColor={merged.accentColor}
              contained={false}
              onComplete={() => setPreloaderDone(true)}
            />
          </div>
        )}

      {/* ================================================================= */}
      {/* PERSISTENT FULL-VIEWPORT FILMIC DEPTH STAGE                       */}
      {/* ================================================================= */}
      <div
        className={cn(
          embedded ? "absolute inset-0" : "fixed inset-0",
          "z-0 overflow-hidden bg-[#0A0B0E]"
        )}
      >
        <EditableSlot
          id="stage"
          kind="stage"
          label="电影景深背景"
          className="h-full w-full"
        >
          {renderFilmicStage()}
        </EditableSlot>

        {/* Quiet atmospheric depth gradient for effortless typographic contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(10,11,14,0.34) 0%, rgba(10,11,14,0.18) 38%, rgba(10,11,14,0.56) 76%, rgba(10,11,14,0.88) 100%)",
          }}
        />
      </div>

      {/* ================================================================= */}
      {/* ULTRA-CLEAN SWISS HAIRLINE FRAMING (2 GUIDE LINES + STAR MARK)    */}
      {/* ================================================================= */}
      <div
        aria-hidden="true"
        className={cn(
          embedded ? "absolute inset-0" : "fixed inset-0",
          "pointer-events-none z-10 overflow-hidden"
        )}
      >
        {/* Horizontal top architectural hairline */}
        <div className="absolute inset-x-0 top-24 border-t border-white/10" />
        {/* Vertical left architectural hairline */}
        <div className="absolute inset-y-0 left-6 border-l border-white/10 sm:left-12 lg:left-20" />
        {/* Subtle 4-point star at the exact hairline intersection */}
        <svg
          viewBox="0 0 16 16"
          fill="none"
          className="absolute left-6 top-24 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 sm:left-12 lg:left-20"
          style={{ color: merged.accentColor }}
        >
          <path
            d="M8 1L9.2 6.8L15 8L9.2 9.2L8 15L6.8 9.2L1 8L6.8 6.8L8 1Z"
            fill="currentColor"
            fillOpacity="0.82"
          />
        </svg>
      </div>

      {/* ================================================================= */}
      {/* EDITORIAL CHAPTERS                                                */}
      {/* ================================================================= */}
      <div className="relative z-20">
        {/* --------------------------------------------------------------- */}
        {/* CHAPTER 1: HERO                                                 */}
        {/* --------------------------------------------------------------- */}
        {merged.enabledSections.hero !== false && (
          <section
            data-spatial-section="hero"
            className="relative flex min-h-screen flex-col justify-between px-10 pb-14 pt-7 sm:px-20 lg:px-32"
          >
            {/* Clean Minimal Top Header */}
            <header className="flex h-12 items-center justify-between gap-6">
              <EditableSlot
                id="brand"
                kind="brand"
                label="品牌名称"
                inlineTextField="brandName"
                className="inline-flex items-center"
              >
                <div className="inline-flex items-center gap-3">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: merged.accentColor }}
                  />
                  <span className="font-serif text-sm tracking-[0.26em] text-[#F4F1EA]/95 sm:text-base">
                    {merged.brandName}
                  </span>
                </div>
              </EditableSlot>

              <nav
                aria-label="章节导航"
                className="hidden items-center gap-9 text-xs tracking-[0.22em] text-[#F4F1EA]/65 sm:flex"
              >
                {merged.enabledSections.philosophy !== false && (
                  <button
                    type="button"
                    onMouseEnter={() => tactileSound.playHover()}
                    onClick={() => scrollToSection("philosophy")}
                    className="transition-colors duration-300 hover:text-[#F4F1EA]"
                  >
                    理念
                  </button>
                )}
                {merged.enabledSections.works !== false && (
                  <button
                    type="button"
                    onMouseEnter={() => tactileSound.playHover()}
                    onClick={() => scrollToSection("works")}
                    className="transition-colors duration-300 hover:text-[#F4F1EA]"
                  >
                    作品
                  </button>
                )}
                {merged.enabledSections.cta !== false && (
                  <button
                    type="button"
                    onMouseEnter={() => tactileSound.playHover()}
                    onClick={() => scrollToSection("cta")}
                    className="transition-colors duration-300 hover:text-[#F4F1EA]"
                  >
                    合作
                  </button>
                )}
              </nav>
            </header>

            {/* Serene Left-Aligned Editorial Hero Composition */}
            <div className="my-auto max-w-3xl py-20 sm:py-28">
              <p
                className="mb-7 font-mono text-[11px] uppercase tracking-[0.32em]"
                style={{ color: merged.accentColor }}
              >
                01 · SPATIAL EDITORIAL FLAGSHIP
              </p>

              <EditableSlot
                id="hero-headline"
                kind="headline"
                label="主标题"
                inlineTextField="heroTitle"
                className="block"
              >
                <HeadlinePluginRenderer
                  pluginId={headlinePlugin}
                  text={merged.heroTitle}
                  accentColor={merged.accentColor}
                  motionSpeed={merged.motionSpeed}
                  params={pluginParams[headlinePlugin]}
                  className="font-serif text-4xl font-light leading-[1.18] tracking-[0.04em] text-[#F4F1EA] sm:text-6xl lg:text-[4.4rem]"
                  fallback={
                    <CjkSplitText
                      text={merged.heroTitle}
                      mode="mask-lines"
                      as="h1"
                      duration={Math.max(
                        0.5,
                        0.95 / Math.max(0.4, merged.motionSpeed)
                      )}
                      stagger={0.07}
                      className="font-serif text-4xl font-light leading-[1.18] tracking-[0.04em] text-[#F4F1EA] sm:text-6xl lg:text-[4.4rem]"
                    />
                  }
                />
              </EditableSlot>

              <EditableSlot
                id="hero-subtitle"
                kind="subtitle"
                label="副标题"
                inlineTextField="heroSubtitle"
                className="mt-8 block max-w-xl"
              >
                <p className="text-base font-light leading-[1.9] tracking-[0.03em] text-[#F4F1EA]/72 sm:text-lg">
                  {merged.heroSubtitle}
                </p>
              </EditableSlot>

              <div className="mt-12">
                <EditableSlot
                  id="hero-cta"
                  kind="cta"
                  label="主行动按钮"
                  inlineTextField="ctaText"
                  className="inline-block"
                >
                  <ButtonPluginRenderer
                    pluginId={buttonPlugin}
                    label={merged.ctaText}
                    accentColor={merged.accentColor}
                    onClick={() => scrollToSection("cta")}
                    params={pluginParams[buttonPlugin]}
                    fallback={
                      <button
                        type="button"
                        onMouseEnter={() => tactileSound.playHover()}
                        onClick={() => scrollToSection("cta")}
                        className="group inline-flex items-center gap-3 rounded-full border border-white/25 bg-[#F4F1EA] px-7 py-3.5 text-sm font-medium tracking-[0.14em] text-[#0A0B0E] transition-all duration-300 hover:bg-white"
                      >
                        <span>{merged.ctaText}</span>
                        <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </button>
                    }
                  />
                </EditableSlot>
              </div>
            </div>

            {/* Quiet Scroll Cue */}
            <div className="flex items-center justify-between text-[11px] tracking-[0.26em] text-[#F4F1EA]/45">
              <span>向下滑动 · 感受空间景深</span>
              <span className="hidden font-mono sm:inline">
                SHANGHAI · ZÜRICH · KYOTO
              </span>
            </div>
          </section>
        )}

        {/* --------------------------------------------------------------- */}
        {/* CHAPTER 2: PHILOSOPHY (SCROLL-SCRUB ILLUMINATED STATEMENT)      */}
        {/* --------------------------------------------------------------- */}
        {merged.enabledSections.philosophy !== false && (
          <section
            data-spatial-section="philosophy"
            className="relative px-10 py-32 sm:px-20 sm:py-44 lg:px-32"
          >
            <div className="mx-auto max-w-4xl text-center">
              <p
                className="mb-10 font-mono text-[11px] uppercase tracking-[0.32em]"
                style={{ color: merged.accentColor }}
              >
                {SPATIAL_PHILOSOPHY.eyebrow}
              </p>

              <CjkSplitText
                text={SPATIAL_PHILOSOPHY.statement}
                mode="scroll-scrub"
                as="h2"
                scrubHighlightColor="#F4F1EA"
                scrollStart="top 82%"
                scrollEnd="center 46%"
                className="font-serif text-2xl font-light leading-[1.65] tracking-[0.04em] text-[#F4F1EA]/90 sm:text-4xl lg:text-[2.65rem]"
              />
            </div>

            {/* Three Quiet Architectural Pillars */}
            <div className="mx-auto mt-24 grid max-w-5xl grid-cols-1 gap-12 sm:mt-32 md:grid-cols-3 md:gap-10">
              {SPATIAL_PHILOSOPHY.pillars.map((pillar) => (
                <div
                  key={pillar.index}
                  className="border-t border-white/12 pt-6"
                >
                  <span
                    className="font-mono text-[11px] tracking-[0.24em]"
                    style={{ color: merged.accentColor }}
                  >
                    {pillar.index}
                  </span>
                  <h3 className="mt-4 font-serif text-lg font-light tracking-[0.06em] text-[#F4F1EA]">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-sm font-light leading-[1.85] text-[#F4F1EA]/62">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* --------------------------------------------------------------- */}
        {/* CHAPTER 3: WORKS (3 SPACIOUS EDITORIAL CASE FRAMES)             */}
        {/* --------------------------------------------------------------- */}
        {merged.enabledSections.works !== false && (
          <section
            data-spatial-section="works"
            className="relative px-10 py-24 sm:px-20 sm:py-36 lg:px-32"
          >
            <div className="mx-auto max-w-6xl">
              <div className="mb-14 flex flex-col justify-between gap-4 sm:mb-20 sm:flex-row sm:items-end">
                <div>
                  <p
                    className="font-mono text-[11px] uppercase tracking-[0.32em]"
                    style={{ color: merged.accentColor }}
                  >
                    03 · SELECTED WORKS
                  </p>
                  <h2 className="mt-4 font-serif text-3xl font-light tracking-[0.04em] text-[#F4F1EA] sm:text-4xl">
                    精选空间与数字旗舰
                  </h2>
                </div>
                <p className="max-w-sm text-sm font-light leading-relaxed text-[#F4F1EA]/58">
                  每一件作品均在光影、材质与留白的平衡中完成，拒绝浮夸堆砌。
                </p>
              </div>

              <EditableSlot
                id="works-gallery"
                kind="gallery"
                label="作品画廊"
                className="block"
              >
                <GalleryPluginRenderer
                  pluginId={galleryPlugin}
                  accentColor={merged.accentColor}
                  params={pluginParams[galleryPlugin]}
                  fallback={
                    <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8 lg:gap-10">
                      {SPATIAL_WORKS.map((work) => (
                        <article
                          key={work.id}
                          onMouseEnter={() => tactileSound.playHover()}
                          onClick={() => {
                            if (isEditMode) return;
                            tactileSound.playClick();
                            setSelectedWork(work);
                          }}
                          className={cn(
                            "group flex flex-col",
                            !isEditMode && "cursor-pointer"
                          )}
                        >
                          <div className="relative aspect-[4/5] w-full overflow-hidden border border-white/10 bg-[#111318]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={work.image}
                              alt={work.title}
                              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045]"
                            />
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0B0E]/65 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-45" />
                            <div className="absolute left-4 top-4 font-mono text-[10px] tracking-[0.26em] text-[#F4F1EA]/75">
                              {work.index} · {work.category}
                            </div>
                          </div>

                          <div className="mt-5 flex items-baseline justify-between gap-4 border-b border-white/10 pb-4">
                            <h3 className="font-serif text-lg font-light tracking-[0.03em] text-[#F4F1EA] transition-colors duration-300 group-hover:text-white">
                              {work.title}
                            </h3>
                            <span className="shrink-0 font-mono text-[11px] tracking-[0.16em] text-[#F4F1EA]/48">
                              {work.location} · {work.year}
                            </span>
                          </div>

                          <p className="mt-3 text-sm font-light leading-[1.8] text-[#F4F1EA]/58">
                            {work.description}
                          </p>
                        </article>
                      ))}
                    </div>
                  }
                />
              </EditableSlot>
            </div>
          </section>
        )}

        {/* --------------------------------------------------------------- */}
        {/* CHAPTER 4: CTA & MINIMALIST FOOTER                              */}
        {/* --------------------------------------------------------------- */}
        {merged.enabledSections.cta !== false && (
          <section
            data-spatial-section="cta"
            className="relative px-10 pb-12 pt-28 sm:px-20 sm:pt-40 lg:px-32"
          >
            <div className="mx-auto max-w-4xl border-t border-white/12 pt-20 text-center sm:pt-24">
              <p
                className="font-mono text-[11px] uppercase tracking-[0.32em]"
                style={{ color: merged.accentColor }}
              >
                04 · INQUIRIES
              </p>

              <h2 className="mt-6 font-serif text-3xl font-light leading-[1.3] tracking-[0.05em] text-[#F4F1EA] sm:text-5xl">
                让品牌在静谧中拥有力量
              </h2>

              <p className="mx-auto mt-6 max-w-lg text-sm font-light leading-[1.9] text-[#F4F1EA]/64 sm:text-base">
                我们每季度仅承接少量先锋品牌与空间策展数字委托，确保每一帧光影都经得起时间凝视。
              </p>

              <div className="mt-12 flex flex-col items-center justify-center gap-4">
                {inquirySent ? (
                  <div className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/[0.06] px-6 py-3 text-sm tracking-[0.12em] text-[#F4F1EA]">
                    <Check
                      className="h-4 w-4"
                      style={{ color: merged.accentColor }}
                    />
                    <span>已收到合作意向，我们将在 24 小时内与您联络</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onMouseEnter={() => tactileSound.playHover()}
                    onClick={() => {
                      if (isEditMode) return;
                      tactileSound.playChime();
                      setInquirySent(true);
                    }}
                    className="group inline-flex items-center gap-3 rounded-full px-8 py-4 text-sm font-medium tracking-[0.16em] text-[#0A0B0E] transition-all duration-300 hover:opacity-92"
                    style={{ backgroundColor: merged.accentColor }}
                  >
                    <span>{merged.ctaText}</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                )}

                <span className="font-mono text-[11px] tracking-[0.22em] text-[#F4F1EA]/42">
                  studio@jingyu-spatial.cn
                </span>
              </div>
            </div>

            {/* Minimalist Footer */}
            <footer className="mx-auto mt-28 flex max-w-6xl flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs tracking-[0.18em] text-[#F4F1EA]/45 sm:mt-36 sm:flex-row">
              <span className="font-serif text-[#F4F1EA]/75">
                {merged.brandName}
              </span>
              <span>© 2026 {merged.brandName} · 保留所有权利</span>
              <button
                type="button"
                onMouseEnter={() => tactileSound.playHover()}
                onClick={scrollToTop}
                className="inline-flex items-center gap-1.5 transition-colors duration-300 hover:text-[#F4F1EA]"
              >
                <span>返回顶部</span>
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </footer>
          </section>
        )}
      </div>

      {/* Minimalist Work Detail Lightbox (Preview Mode Only) */}
      <AnimatePresence>
        {selectedWork && !isEditMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setSelectedWork(null)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0A0B0E]/86 p-6 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl overflow-hidden border border-white/12 bg-[#0F1116]"
            >
              <button
                type="button"
                aria-label="关闭作品详情"
                onClick={() => setSelectedWork(null)}
                className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#0A0B0E]/75 text-[#F4F1EA]/80 transition-colors hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="aspect-[16/10] w-full overflow-hidden bg-[#0A0B0E]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedWork.image}
                  alt={selectedWork.title}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="font-mono text-[11px] tracking-[0.26em]"
                    style={{ color: merged.accentColor }}
                  >
                    {selectedWork.index} · {selectedWork.subtitle}
                  </span>
                  <span className="font-mono text-[11px] tracking-[0.18em] text-[#F4F1EA]/48">
                    {selectedWork.location} · {selectedWork.year}
                  </span>
                </div>
                <h3 className="mt-3 font-serif text-2xl font-light tracking-[0.04em] text-[#F4F1EA]">
                  {selectedWork.title}
                </h3>
                <p className="mt-3 text-sm font-light leading-[1.85] text-[#F4F1EA]/68">
                  {selectedWork.description}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
