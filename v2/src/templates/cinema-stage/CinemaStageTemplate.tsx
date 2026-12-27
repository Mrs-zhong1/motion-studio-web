"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { CjkSplitText, tactileSound, type TemplateConfig } from "@/lib/motion";
import {
  normalizePluginBindings,
  normalizeTemplateConfig,
  useOptionalWhiteboard,
} from "@/lib/whiteboard";
import {
  ButtonPluginRenderer,
  EditableSlot,
  GalleryPluginRenderer,
  HeadlinePluginRenderer,
  StagePluginRenderer,
} from "@/components/whiteboard";
import { CinematicPreloader } from "@/components/registry";
import { cn } from "@/lib/utils";
import {
  CINEMA_STAGE_HERO_IMAGE,
  CINEMA_STAGE_MANIFESTO_LINES,
  CINEMA_STAGE_WORKS,
  DEFAULT_CINEMA_STAGE_CONFIG,
  type CinemaGalleryWork,
} from "./config";
import { LiquidVelocityStage } from "./LiquidVelocityStage";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface CinemaStageTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

interface VelocitySkewGalleryProps {
  works: CinemaGalleryWork[];
  accentColor: string;
  isEditMode: boolean;
  soundEnabled: boolean;
  onSelectWork: (index: number) => void;
}

function VelocitySkewGallery({
  works,
  accentColor,
  isEditMode,
  soundEnabled,
  onSelectWork,
}: VelocitySkewGalleryProps) {
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);

  // Inertial scroll-velocity skew loop (clamped -5deg..+5deg, zero React re-renders)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || isEditMode) {
      cardRefs.current.forEach((el) => {
        if (el) el.style.transform = "";
      });
      imgRefs.current.forEach((img) => {
        if (img) img.style.transform = "";
      });
      return;
    }

    let rafId = 0;
    let lastScrollY = window.scrollY;
    let lastTime = performance.now();
    let currentSkew = 0;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;

      const nextY = window.scrollY;
      const dy = nextY - lastScrollY;
      lastScrollY = nextY;

      // Convert scroll pixels/frame to subtle clamped skew angle (-5..+5 deg)
      const velocityPxPerSec = dy / dt;
      const targetSkew = Math.max(-5, Math.min(5, velocityPxPerSec * 0.0018));

      const lerpFactor = 1 - Math.exp(-dt * 9.5);
      currentSkew += (targetSkew - currentSkew) * lerpFactor;

      if (Math.abs(currentSkew) < 0.015 && Math.abs(targetSkew) < 0.015) {
        currentSkew = 0;
      }

      const absSkew = Math.abs(currentSkew);
      const innerScale = 1 + absSkew * 0.012;

      for (let i = 0; i < cardRefs.current.length; i++) {
        const card = cardRefs.current[i];
        if (card) {
          card.style.transform =
            currentSkew === 0
              ? "translate3d(0,0,0)"
              : `translate3d(0,0,0) skewY(${currentSkew.toFixed(3)}deg)`;
        }
        const img = imgRefs.current[i];
        if (img) {
          img.style.transform =
            currentSkew === 0
              ? "scale(1)"
              : `scale(${innerScale.toFixed(4)})`;
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      cardRefs.current.forEach((el) => {
        if (el) el.style.transform = "";
      });
      imgRefs.current.forEach((img) => {
        if (img) img.style.transform = "";
      });
    };
  }, [isEditMode]);

  const layoutClasses = [
    "md:col-span-7",
    "md:col-span-5 md:mt-24",
    "md:col-span-5",
    "md:col-span-7 md:mt-20",
  ];

  const aspectClasses: Record<CinemaGalleryWork["aspect"], string> = {
    wide: "aspect-[16/10]",
    tall: "aspect-[4/5]",
    cinema: "aspect-[16/9]",
  };

  return (
    <div className="grid grid-cols-1 gap-y-16 md:grid-cols-12 md:gap-x-10 md:gap-y-24 lg:gap-x-14">
      {works.map((work, idx) => (
        <article
          key={work.id}
          ref={(el) => {
            cardRefs.current[idx] = el;
          }}
          className={cn(
            "group will-change-transform",
            layoutClasses[idx % layoutClasses.length]
          )}
        >
          <div
            role={isEditMode ? undefined : "button"}
            tabIndex={isEditMode ? undefined : 0}
            aria-label={isEditMode ? undefined : `查看作品：${work.title}`}
            onClick={() => {
              if (isEditMode) return;
              if (soundEnabled) tactileSound.playClick();
              onSelectWork(idx);
            }}
            onKeyDown={(e) => {
              if (isEditMode) return;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (soundEnabled) tactileSound.playClick();
                onSelectWork(idx);
              }
            }}
            className={cn(
              "relative overflow-hidden rounded-sm border border-white/10 bg-[#121216]",
              aspectClasses[work.aspect],
              !isEditMode && "cursor-pointer"
            )}
          >
            <img
              ref={(el) => {
                imgRefs.current[idx] = el;
              }}
              src={work.image}
              alt={work.title}
              className="h-full w-full object-cover transition-[filter] duration-700 will-change-transform group-hover:brightness-105"
            />

            {/* Subtle editorial frame vignette */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10 opacity-75 transition-opacity duration-500 group-hover:opacity-45"
            />

            {/* Quiet hover index mark */}
            {!isEditMode && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 right-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white/90 opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:opacity-100"
              >
                <ArrowUpRight className="h-4 w-4" />
              </div>
            )}
          </div>

          <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-white/10 pt-4">
            <div>
              <div className="flex items-center gap-3 text-[11px] tracking-[0.22em] text-white/45 uppercase">
                <span style={{ color: accentColor }}>{work.index}</span>
                <span>{work.category}</span>
              </div>
              <h3 className="mt-2 text-lg font-medium tracking-tight text-[#F5F2EC] sm:text-xl">
                {work.title}
              </h3>
            </div>
            <div className="shrink-0 text-right font-mono text-xs tracking-[0.16em] text-white/45">
              <div>{work.year}</div>
              <div className="mt-1 font-sans text-[11px] tracking-[0.12em] text-white/35">
                {work.location}
              </div>
            </div>
          </div>

          <p className="mt-3 max-w-md text-xs leading-relaxed text-white/50 sm:text-sm">
            {work.caption}
          </p>
        </article>
      ))}
    </div>
  );
}

export function CinemaStageTemplate({
  config,
  embedded = false,
}: CinemaStageTemplateProps) {
  const wb = useOptionalWhiteboard();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroPinRef = useRef<HTMLElement | null>(null);

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(DEFAULT_CINEMA_STAGE_CONFIG);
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
  const accentColor = mergedConfig.accentColor || "#C9A86A";
  const soundEnabled = Boolean(effectivePlugins.soundEnabled);
  const sections = {
    hero: mergedConfig.enabledSections?.hero ?? true,
    manifesto: mergedConfig.enabledSections?.manifesto ?? true,
    gallery: mergedConfig.enabledSections?.gallery ?? true,
    cta: mergedConfig.enabledSections?.cta ?? true,
  };

  const heroImageSrc = customMedia?.dataUrl || CINEMA_STAGE_HERO_IMAGE;
  const heroFocalY = customMedia?.focalY ?? 50;
  const heroVeilOpacity = customMedia ? customMedia.dimOpacity : 0.42;

  // Close lightbox/modal if user enters edit mode
  useEffect(() => {
    if (isEditMode) {
      setLightboxIndex(null);
      setInquiryOpen(false);
    }
  }, [isEditMode]);

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % CINEMA_STAGE_WORKS.length
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + CINEMA_STAGE_WORKS.length) % CINEMA_STAGE_WORKS.length
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex]);

  // Desktop pinned viewport clip-path cinema expansion via useGSAP + matchMedia
  useGSAP(
    () => {
      const heroEl = heroPinRef.current;
      if (!heroEl || !sections.hero || isEditMode || embedded) return;

      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) return;

      const mm = gsap.matchMedia();

      mm.add("(min-width: 768px)", () => {
        const cinemaWindow = heroEl.querySelector<HTMLElement>(
          "[data-cinema-window]"
        );
        const cinemaVeil = heroEl.querySelector<HTMLElement>(
          "[data-cinema-veil]"
        );
        const cinemaHeadline = heroEl.querySelector<HTMLElement>(
          "[data-cinema-headline]"
        );
        const cinemaChrome = heroEl.querySelectorAll<HTMLElement>(
          "[data-cinema-chrome]"
        );

        if (!cinemaWindow) return;

        gsap.set(cinemaWindow, {
          clipPath: "inset(11% 14% round 20px)",
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: heroEl,
            start: "top top",
            end: "+=115%",
            pin: true,
            scrub: 1,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        tl.to(
          cinemaWindow,
          {
            clipPath: "inset(0% 0% round 0px)",
            ease: "none",
          },
          0
        );

        if (cinemaVeil) {
          tl.to(
            cinemaVeil,
            {
              opacity: Math.max(0.18, heroVeilOpacity * 0.55),
              ease: "none",
            },
            0
          );
        }

        if (cinemaHeadline) {
          tl.to(
            cinemaHeadline,
            {
              y: -46,
              ease: "none",
            },
            0
          );
        }

        if (cinemaChrome.length > 0) {
          tl.to(
            cinemaChrome,
            {
              opacity: 0,
              ease: "none",
            },
            0
          );
        }
      });

      return () => {
        mm.revert();
      };
    },
    {
      scope: rootRef,
      dependencies: [
        sections.hero,
        isEditMode,
        embedded,
        heroVeilOpacity,
        mergedConfig.motionSpeed,
      ],
      revertOnUpdate: true,
    }
  );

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

  const activeWork =
    lightboxIndex !== null ? CINEMA_STAGE_WORKS[lightboxIndex] : null;

  const pluginParams = effectivePlugins.pluginParams ?? {};

  return (
    <div
      ref={rootRef}
      className="relative min-h-screen w-full overflow-x-clip bg-[#09090B] text-[#F5F2EC] selection:bg-[#C9A86A]/30 selection:text-white"
    >
      {/* 1) Opening Curtain Preloader */}
      {effectivePlugins.enablePreloader && !isEditMode && !preloaderDone && (
        <CinematicPreloader
          brandText="启幕"
          style="minimal-dot"
          bgColor="#EAE7E1"
          accentColor="#111113"
          contained={Boolean(embedded)}
          onComplete={() => setPreloaderDone(true)}
        />
      )}

      {/* 2) Pinned Viewport Clip-Path Cinema Expansion Hero */}
      {sections.hero && (
        <section
          ref={heroPinRef}
          id="cinema-hero"
          className="relative w-full overflow-hidden bg-[#EAE7E1] text-[#111113] md:h-screen md:min-h-[680px]"
        >
          {/* Minimalist Architectural Top Navigation Bar */}
          <header
            data-cinema-chrome
            className="relative z-30 mx-auto flex w-full max-w-[1440px] items-center justify-between px-5 py-5 sm:px-8 md:absolute md:inset-x-0 md:top-0 md:px-10 md:py-6"
          >
            <EditableSlot
              id="brand"
              kind="brand"
              label="品牌名"
              inlineTextField="brandName"
            >
              <span className="inline-flex items-center gap-2.5 text-xs font-medium tracking-[0.22em] text-[#111113] uppercase sm:text-sm">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
                <span>{mergedConfig.brandName}</span>
              </span>
            </EditableSlot>

            <nav
              aria-label="页面导航"
              className="hidden items-center gap-8 text-xs tracking-[0.18em] text-[#111113]/65 md:flex"
            >
              {sections.manifesto && (
                <button
                  type="button"
                  onClick={() => scrollToSection("cinema-manifesto")}
                  className="transition-colors hover:text-[#111113]"
                >
                  宣言
                </button>
              )}
              {sections.gallery && (
                <button
                  type="button"
                  onClick={() => scrollToSection("cinema-gallery")}
                  className="transition-colors hover:text-[#111113]"
                >
                  典藏作品
                </button>
              )}
              {sections.cta && (
                <button
                  type="button"
                  onClick={() => scrollToSection("cinema-cta")}
                  className="transition-colors hover:text-[#111113]"
                >
                  共创联络
                </button>
              )}
            </nav>

            <button
              type="button"
              onClick={handleOpenInquiry}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-black/[0.03] px-4 py-1.5 text-[11px] font-medium tracking-[0.16em] text-[#111113] transition hover:border-black/35 hover:bg-[#111113] hover:text-[#EAE7E1]"
            >
              <span>{mergedConfig.ctaText}</span>
            </button>
          </header>

          {/* Serene Alabaster Architectural Frame Crosshairs (Desktop) */}
          <div
            data-cinema-chrome
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 hidden md:block"
          >
            {/* Outer drafting frame hairlines */}
            <div className="absolute inset-x-10 top-[11%] h-px bg-black/10" />
            <div className="absolute inset-x-10 bottom-[11%] h-px bg-black/10" />
            <div className="absolute inset-y-8 left-[14%] w-px bg-black/10" />
            <div className="absolute inset-y-8 right-[14%] w-px bg-black/10" />

            {/* Subtle corner crosshairs */}
            <span className="absolute left-[14%] top-[11%] h-3 w-px -translate-y-1/2 bg-black/30" />
            <span className="absolute left-[14%] top-[11%] h-px w-3 -translate-x-1/2 bg-black/30" />
            <span className="absolute right-[14%] top-[11%] h-3 w-px -translate-y-1/2 bg-black/30" />
            <span className="absolute right-[14%] top-[11%] h-px w-3 translate-x-1/2 bg-black/30" />
            <span className="absolute bottom-[11%] left-[14%] h-3 w-px translate-y-1/2 bg-black/30" />
            <span className="absolute bottom-[11%] left-[14%] h-px w-3 -translate-x-1/2 bg-black/30" />
            <span className="absolute bottom-[11%] right-[14%] h-3 w-px translate-y-1/2 bg-black/30" />
            <span className="absolute bottom-[11%] right-[14%] h-px w-3 translate-x-1/2 bg-black/30" />

            {/* Minimal bottom scroll cue on alabaster mat */}
            <div className="absolute inset-x-0 bottom-4 flex items-center justify-center">
              <span className="text-[10px] tracking-[0.3em] text-[#111113]/50 uppercase">
                向下滚动 · 步入银幕
              </span>
            </div>
          </div>

          {/* Floating Cinema Window (Desktop expands from inset(11% 14% round 20px) -> full-bleed) */}
          <div className="px-4 pb-10 pt-2 md:absolute md:inset-0 md:p-0">
            <div
              data-cinema-window
              className="relative z-20 aspect-[4/5] w-full overflow-hidden rounded-2xl bg-[#0D0D10] md:h-full md:aspect-auto md:rounded-none md:[clip-path:inset(11%_14%_round_20px)]"
            >
              {/* WebGL Liquid Velocity Stage (or Whiteboard Stage Plugin) */}
              <EditableSlot
                id="stage"
                kind="stage"
                label="电影主视觉舞台"
                className="absolute inset-0 h-full w-full"
              >
                <StagePluginRenderer
                  pluginId={effectivePlugins.stagePlugin}
                  accentColor={accentColor}
                  motionSpeed={mergedConfig.motionSpeed}
                  params={pluginParams[effectivePlugins.stagePlugin]}
                  enabled={mergedConfig.enableWebGL}
                  className="h-full w-full"
                  fallback={
                    <LiquidVelocityStage
                      imageSrc={heroImageSrc}
                      alt={mergedConfig.brandName}
                      focalY={heroFocalY}
                      motionSpeed={mergedConfig.motionSpeed}
                      enabled={mergedConfig.enableWebGL}
                    />
                  }
                />
              </EditableSlot>

              {/* Soft editorial veil for effortless typography legibility */}
              <div
                data-cinema-veil
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-black/25 to-black/70"
                style={{ opacity: heroVeilOpacity + 0.3 }}
              />

              {/* Hero Editorial Typography Overlay */}
              <div
                data-cinema-headline
                className="pointer-events-none relative z-20 flex h-full w-full flex-col items-center justify-end px-6 pb-10 text-center text-[#F5F2EC] sm:px-10 sm:pb-14 md:justify-center md:pb-0"
              >
                <div className="pointer-events-auto mx-auto flex max-w-4xl flex-col items-center">
                  <div
                    className="mb-5 h-px w-10"
                    style={{ backgroundColor: accentColor }}
                  />

                  <EditableSlot
                    id="headline"
                    kind="headline"
                    label="主标题"
                    inlineTextField="heroTitle"
                  >
                    <HeadlinePluginRenderer
                      pluginId={effectivePlugins.headlinePlugin}
                      text={mergedConfig.heroTitle}
                      accentColor={accentColor}
                      params={pluginParams[effectivePlugins.headlinePlugin]}
                      className="text-balance text-center font-medium tracking-[-0.02em] text-[#F5F2EC]"
                      fallback={
                        <h1 className="text-balance text-center text-4xl font-medium leading-[1.12] tracking-[-0.02em] text-[#F5F2EC] sm:text-5xl md:text-6xl lg:text-[4.75rem]">
                          {mergedConfig.heroTitle}
                        </h1>
                      }
                    />
                  </EditableSlot>

                  <EditableSlot
                    id="subtitle"
                    kind="subtitle"
                    label="副标题"
                    inlineTextField="heroSubtitle"
                    className="mt-5 max-w-xl"
                  >
                    <p className="text-pretty text-sm leading-relaxed text-[#F5F2EC]/80 sm:text-base md:text-lg">
                      {mergedConfig.heroSubtitle}
                    </p>
                  </EditableSlot>

                  <div className="mt-8 md:mt-10">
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
                        onClick={handleOpenInquiry}
                        fallback={
                          <button
                            type="button"
                            onClick={handleOpenInquiry}
                            className="group inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white/10 px-7 py-3 text-xs font-medium tracking-[0.18em] text-[#F5F2EC] backdrop-blur-md transition duration-300 hover:border-transparent hover:bg-[#F5F2EC] hover:text-[#09090B] sm:text-sm"
                          >
                            <span>{mergedConfig.ctaText}</span>
                            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </button>
                        }
                      />
                    </EditableSlot>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3) Seamless Dark Manifesto Transition */}
      {sections.manifesto && (
        <section
          id="cinema-manifesto"
          className="relative w-full bg-[#09090B] text-[#F5F2EC]"
        >
          {/* Subtle top gradient transition on mobile where hero ends on alabaster */}
          <div
            aria-hidden="true"
            className="h-16 w-full bg-gradient-to-b from-[#EAE7E1] to-[#09090B] md:hidden"
          />

          <div className="mx-auto max-w-5xl px-6 py-24 sm:px-10 md:py-40 lg:py-48">
            <div className="mb-10 flex items-center gap-4">
              <span
                className="h-px w-8"
                style={{ backgroundColor: accentColor }}
              />
              <span className="text-[11px] tracking-[0.28em] text-white/45 uppercase">
                光影宣言 · MANIFESTO
              </span>
            </div>

            <CjkSplitText
              as="p"
              mode="scroll-scrub"
              text={CINEMA_STAGE_MANIFESTO_LINES}
              scrollStart="top 82%"
              scrollEnd="bottom 48%"
              scrubHighlightColor="#F5F2EC"
              className="text-2xl font-normal leading-[1.6] tracking-[-0.015em] text-[#F5F2EC] sm:text-3xl md:text-[2.65rem] md:leading-[1.52]"
            />

            <div className="mt-16 grid grid-cols-1 gap-8 border-t border-white/10 pt-10 text-xs leading-relaxed text-white/50 sm:grid-cols-2 sm:text-sm md:mt-24">
              <p>
                摒弃喧嚣的装饰与浮夸的堆砌，让每一束光、每一帧视口展开与每一次指尖轻拂，都服务于品牌本身的质感与叙事节奏。
              </p>
              <p>
                从电影级的暗室影调到惯性物理画廊，我们为建筑、艺术、独立品牌与先锋科技机构构建可长久凝视的数字旗舰。
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 4) Velocity-Skewed Editorial Gallery */}
      {sections.gallery && (
        <section
          id="cinema-gallery"
          className="relative w-full bg-[#09090B] pb-28 pt-10 text-[#F5F2EC] md:pb-40 md:pt-16"
        >
          <div className="mx-auto max-w-6xl px-6 sm:px-10">
            <div className="mb-14 flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:mb-20 md:flex-row md:items-end">
              <div>
                <div className="flex items-center gap-3 text-[11px] tracking-[0.28em] text-white/45 uppercase">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: accentColor }}
                  />
                  <span>典藏作品 · SELECTED WORKS</span>
                </div>
                <h2 className="mt-3 text-2xl font-medium tracking-tight text-[#F5F2EC] sm:text-3xl md:text-4xl">
                  四幕光影剧场
                </h2>
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-white/45 sm:text-sm">
                随滚动速度产生柔和惯性倾斜的影像展墙。点击任意作品进入全屏静谧灯箱细览。
              </p>
            </div>

            <EditableSlot
              id="gallery"
              kind="gallery"
              label="惯性倾斜画廊"
            >
              <GalleryPluginRenderer
                pluginId={effectivePlugins.galleryPlugin}
                accentColor={accentColor}
                params={pluginParams[effectivePlugins.galleryPlugin]}
                fallback={
                  <VelocitySkewGallery
                    works={CINEMA_STAGE_WORKS}
                    accentColor={accentColor}
                    isEditMode={isEditMode}
                    soundEnabled={soundEnabled}
                    onSelectWork={(index) => setLightboxIndex(index)}
                  />
                }
              />
            </EditableSlot>
          </div>
        </section>
      )}

      {/* 5) Minimalist Closing CTA & Footer */}
      {sections.cta && (
        <section
          id="cinema-cta"
          className="relative w-full border-t border-white/10 bg-[#09090B] text-[#F5F2EC]"
        >
          <div className="mx-auto max-w-5xl px-6 py-28 text-center sm:px-10 md:py-40">
            <div
              className="mx-auto mb-8 h-px w-12"
              style={{ backgroundColor: accentColor }}
            />
            <p className="text-[11px] tracking-[0.28em] text-white/45 uppercase">
              PRIVATE CO-CREATION
            </p>
            <h2 className="mx-auto mt-5 max-w-2xl text-balance text-3xl font-medium leading-[1.25] tracking-[-0.02em] text-[#F5F2EC] sm:text-4xl md:text-5xl">
              以光影为序，
              <br />
              共创下一座数字剧场
            </h2>
            <p className="mx-auto mt-6 max-w-md text-xs leading-relaxed text-white/50 sm:text-sm">
              每季度仅承接三席品牌数字旗舰共创，从视觉语言、动效编排到全栈落地一体化交付。
            </p>

            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={handleOpenInquiry}
                className="group inline-flex items-center gap-3 rounded-full px-8 py-3.5 text-xs font-medium tracking-[0.18em] text-[#09090B] transition duration-300 hover:brightness-110 sm:text-sm"
                style={{ backgroundColor: accentColor }}
              >
                <span>{mergedConfig.ctaText}</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>
          </div>

          <footer className="border-t border-white/10">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-xs text-white/40 sm:flex-row sm:px-10">
              <div className="tracking-[0.2em] text-white/65 uppercase">
                {mergedConfig.brandName}
              </div>
              <div className="flex items-center gap-6 tracking-[0.14em]">
                <span>上海 · 杭州 · 远程共创</span>
                <span>© 2026</span>
              </div>
            </div>
          </footer>
        </section>
      )}

      {/* Serene Full-Screen Lightbox (Preview Mode Only) */}
      <AnimatePresence>
        {activeWork && !isEditMode && (
          <motion.div
            key="cinema-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#070709]/94 p-4 backdrop-blur-md sm:p-8 md:p-12"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-sm border border-white/12 bg-[#0D0D10]"
            >
              {/* Lightbox Header */}
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-7">
                <div className="flex items-center gap-3 text-xs tracking-[0.2em] text-white/55">
                  <span style={{ color: accentColor }}>{activeWork.index}</span>
                  <span>{activeWork.enTitle}</span>
                  <span className="hidden text-white/30 sm:inline">·</span>
                  <span className="hidden text-white/45 sm:inline">
                    {activeWork.year}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="上一幅作品"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null
                          ? 0
                          : (prev - 1 + CINEMA_STAGE_WORKS.length) %
                            CINEMA_STAGE_WORKS.length
                      )
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-white/35 hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="下一幅作品"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null
                          ? 0
                          : (prev + 1) % CINEMA_STAGE_WORKS.length
                      )
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-white/35 hover:text-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="关闭灯箱"
                    onClick={() => setLightboxIndex(null)}
                    className="ml-1 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-white/35 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Lightbox Image */}
              <div className="relative flex-1 overflow-hidden bg-black">
                <img
                  src={activeWork.image}
                  alt={activeWork.title}
                  className="max-h-[64vh] w-full object-contain"
                />
              </div>

              {/* Lightbox Footer Caption */}
              <div className="flex flex-col justify-between gap-3 border-t border-white/10 px-5 py-5 sm:flex-row sm:items-end sm:px-7">
                <div>
                  <h3 className="text-lg font-medium tracking-tight text-[#F5F2EC]">
                    {activeWork.title}
                  </h3>
                  <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-white/55 sm:text-sm">
                    {activeWork.caption}
                  </p>
                </div>
                <div className="shrink-0 text-xs tracking-[0.16em] text-white/40">
                  {activeWork.category} · {activeWork.location}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Private Co-Creation Inquiry Modal (Preview Mode Only) */}
      <AnimatePresence>
        {inquiryOpen && !isEditMode && (
          <motion.div
            key="cinema-inquiry"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setInquiryOpen(false)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-sm border border-white/12 bg-[#0F0F13] p-7 text-[#F5F2EC] shadow-2xl"
            >
              <button
                type="button"
                aria-label="关闭预约窗口"
                onClick={() => setInquiryOpen(false)}
                className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full border border-white/12 text-white/60 transition hover:border-white/30 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              {inquirySubmitted ? (
                <div className="py-6 text-center">
                  <div
                    className="mx-auto flex h-11 w-11 items-center justify-center rounded-full text-[#09090B]"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Check className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-medium">已收到您的共创预约</h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/55">
                    我们的制片与艺术指导团队将在 24 小时内与您取得联系，安排一对一前期沟通。
                  </p>
                  <button
                    type="button"
                    onClick={() => setInquiryOpen(false)}
                    className="mt-7 rounded-full border border-white/20 px-6 py-2 text-xs tracking-[0.16em] text-white/85 transition hover:border-white/45 hover:text-white"
                  >
                    返回光影剧场
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (soundEnabled) tactileSound.playChime();
                    setInquirySubmitted(true);
                  }}
                >
                  <span
                    className="text-[11px] tracking-[0.24em] uppercase"
                    style={{ color: accentColor }}
                  >
                    {mergedConfig.brandName}
                  </span>
                  <h3 className="mt-2 text-xl font-medium tracking-tight">
                    {mergedConfig.ctaText}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/50">
                    留下您的称呼与联络方式，开启品牌数字剧场定制对话。
                  </p>

                  <div className="mt-6 space-y-4">
                    <div>
                      <label className="block text-[11px] tracking-[0.14em] text-white/55">
                        称呼 / 品牌名称
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="例如：林先生 · 素石建筑"
                        className="mt-1.5 w-full rounded-sm border border-white/12 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white placeholder:text-white/25 focus:border-white/35 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] tracking-[0.14em] text-white/55">
                        邮箱或微信号
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="name@studio.com"
                        className="mt-1.5 w-full rounded-sm border border-white/12 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white placeholder:text-white/25 focus:border-white/35 focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="mt-7 w-full rounded-full py-3 text-xs font-medium tracking-[0.18em] text-[#09090B] transition hover:brightness-110"
                    style={{ backgroundColor: accentColor }}
                  >
                    确认提交预约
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
