"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
} from "motion/react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  Plus,
  X,
} from "lucide-react";
import {
  CjkSplitText,
  ViewportWebGLGuard,
  type TemplateConfig,
} from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  AGENCY_CASE_STUDIES,
  AGENCY_SERVICES,
  DEFAULT_AGENCY_CONFIG,
  type AgencyCaseStudy,
} from "./config";
import { WarmLightShader } from "./WarmLightShader";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface AgencyTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

interface MagneticButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
  cursorLabel?: string;
  strength?: number;
  ariaLabel?: string;
}

/**
 * Pure Motion magnetic button (isolated from GSAP transforms).
 */
function MagneticButton({
  children,
  onClick,
  className,
  style,
  cursorLabel,
  strength = 0.28,
  ariaLabel,
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 260, damping: 20, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 260, damping: 20, mass: 0.4 });

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    rawX.set(dx * strength);
    rawY.set(dy * strength);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ x, y, ...style }}
      whileTap={{ scale: 0.97 }}
      data-cursor-magnetic
      data-cursor-label={cursorLabel}
      aria-label={ariaLabel}
      className={className}
    >
      {children}
    </motion.button>
  );
}

export function AgencyTemplate({
  config,
  embedded = false,
}: AgencyTemplateProps) {
  const mergedConfig = useMemo<TemplateConfig>(
    () => ({
      ...DEFAULT_AGENCY_CONFIG,
      ...config,
      enabledSections: {
        ...DEFAULT_AGENCY_CONFIG.enabledSections,
        ...(config?.enabledSections ?? {}),
      },
    }),
    [config]
  );

  const speed = Math.max(0.35, Math.min(mergedConfig.motionSpeed || 1, 2.5));
  const accent = mergedConfig.accentColor || DEFAULT_AGENCY_CONFIG.accentColor;

  const showHero = mergedConfig.enabledSections.hero !== false;
  const showManifesto = mergedConfig.enabledSections.manifesto !== false;
  const showGallery = mergedConfig.enabledSections.gallery !== false;
  const showServices = mergedConfig.enabledSections.services !== false;
  const showCta = mergedConfig.enabledSections.cta !== false;

  const enabledKey = `${showHero}|${showManifesto}|${showGallery}|${showServices}|${showCta}`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const galleryPinRef = useRef<HTMLDivElement | null>(null);
  const galleryTrackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const activeSlideRef = useRef(0);

  const [activeSlide, setActiveSlide] = useState(0);
  const [selectedCase, setSelectedCase] = useState<AgencyCaseStudy | null>(null);
  const [openServiceId, setOpenServiceId] = useState<string | null>(
    AGENCY_SERVICES[0]?.id ?? null
  );
  const [inquiryCopied, setInquiryCopied] = useState(false);

  // Close case study modal on Escape
  useEffect(() => {
    if (!selectedCase) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedCase(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedCase]);

  // All GSAP timelines & ScrollTriggers strictly scoped inside useGSAP
  useGSAP(
    () => {
      const root = containerRef.current;
      if (!root) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // 1. Subtle architectural curtain reveal on Hero
      const curtain = root.querySelector<HTMLElement>("[data-agency-curtain]");
      const heroMetaItems = root.querySelectorAll<HTMLElement>(
        "[data-agency-hero-meta]"
      );

      if (curtain) {
        if (prefersReduced) {
          gsap.set(curtain, { scaleY: 0, display: "none" });
        } else {
          gsap.fromTo(
            curtain,
            { scaleY: 1, transformOrigin: "50% 0%" },
            {
              scaleY: 0,
              duration: 0.9 / speed,
              ease: "power4.inOut",
              onComplete: () => {
                gsap.set(curtain, { display: "none" });
              },
            }
          );
        }
      }

      if (heroMetaItems.length > 0) {
        if (prefersReduced) {
          gsap.set(heroMetaItems, { opacity: 1, y: 0 });
        } else {
          gsap.fromTo(
            heroMetaItems,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.75 / speed,
              stagger: 0.08 / speed,
              delay: 0.25 / speed,
              ease: "power3.out",
              clearProps: "transform",
            }
          );
        }
      }

      // 2. Horizontal filmstrip gallery with ScrollTrigger pin on desktop >= 768px
      const mm = gsap.matchMedia();

      if (showGallery && galleryPinRef.current && galleryTrackRef.current) {
        const pinEl = galleryPinRef.current;
        const trackEl = galleryTrackRef.current;

        mm.add(
          "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
          () => {
            const getDistance = () =>
              Math.max(0, trackEl.scrollWidth - pinEl.clientWidth);

            if (getDistance() <= 24) return;

            gsap.to(trackEl, {
              x: () => -getDistance(),
              ease: "none",
              scrollTrigger: {
                trigger: pinEl,
                start: "top top",
                end: () => `+=${Math.max(getDistance(), 480)}`,
                pin: true,
                scrub: Math.max(0.45, 0.9 / speed),
                invalidateOnRefresh: true,
                anticipatePin: 1,
                onUpdate: (self) => {
                  if (progressBarRef.current) {
                    progressBarRef.current.style.transform = `scaleX(${Math.max(
                      0.06,
                      self.progress
                    )})`;
                  }
                  const nextIdx = Math.min(
                    AGENCY_CASE_STUDIES.length - 1,
                    Math.floor(self.progress * AGENCY_CASE_STUDIES.length)
                  );
                  if (nextIdx !== activeSlideRef.current) {
                    activeSlideRef.current = nextIdx;
                    setActiveSlide(nextIdx);
                  }
                },
              },
            });
          }
        );
      }

      const refreshRaf = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });

      return () => {
        window.cancelAnimationFrame(refreshRaf);
        mm.revert();
      };
    },
    {
      scope: containerRef,
      dependencies: [enabledKey, speed, embedded],
      revertOnUpdate: true,
    }
  );

  const scrollToSection = (sectionId: string) => {
    const target = containerRef.current?.querySelector<HTMLElement>(
      `[data-agency-section="${sectionId}"]`
    );
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const scrollToNextAfterHero = () => {
    const order = ["manifesto", "gallery", "services", "cta"];
    for (const id of order) {
      if (mergedConfig.enabledSections[id] !== false) {
        scrollToSection(id);
        return;
      }
    }
  };

  const scrollToTop = () => {
    containerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleInquiryAction = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText("hello@lumestudio.cn");
      }
    } catch {
      // Ignore clipboard permission errors in sandboxed iframes
    }
    setInquiryCopied(true);
    window.setTimeout(() => setInquiryCopied(false), 3200);
  };

  const openAdjacentCase = (direction: -1 | 1) => {
    if (!selectedCase) return;
    const currentIdx = AGENCY_CASE_STUDIES.findIndex(
      (item) => item.id === selectedCase.id
    );
    if (currentIdx === -1) return;
    const nextIdx =
      (currentIdx + direction + AGENCY_CASE_STUDIES.length) %
      AGENCY_CASE_STUDIES.length;
    setSelectedCase(AGENCY_CASE_STUDIES[nextIdx]);
  };

  return (
    <div
      ref={containerRef}
      style={{ "--agency-accent": accent } as React.CSSProperties}
      className="relative w-full overflow-x-clip bg-[#F4F2ED] text-[#111113] selection:bg-[#111113] selection:text-[#F4F2ED]"
    >
      {/* Editorial Top Header */}
      <header
        className={cn(
          "z-30 w-full border-b border-[#111113]/10 bg-[#F4F2ED]/85 backdrop-blur-md",
          embedded ? "sticky top-0" : "fixed top-0 left-0 right-0"
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-14">
          <button
            type="button"
            onClick={scrollToTop}
            className="flex items-center gap-3 text-left transition-opacity hover:opacity-75"
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: accent }}
            />
            <span className="text-xs font-semibold tracking-[0.14em] text-[#111113] uppercase sm:text-[13px]">
              {mergedConfig.brandName}
            </span>
          </button>

          <nav
            aria-label="主导航"
            className="hidden items-center gap-8 text-[12px] font-medium tracking-[0.08em] text-[#111113]/70 md:flex"
          >
            {showManifesto && (
              <button
                type="button"
                onClick={() => scrollToSection("manifesto")}
                className="transition-colors hover:text-[#111113]"
              >
                工作室宣言
              </button>
            )}
            {showGallery && (
              <button
                type="button"
                onClick={() => scrollToSection("gallery")}
                className="transition-colors hover:text-[#111113]"
              >
                精选案例
              </button>
            )}
            {showServices && (
              <button
                type="button"
                onClick={() => scrollToSection("services")}
                className="transition-colors hover:text-[#111113]"
              >
                专业能力
              </button>
            )}
            {showCta && (
              <button
                type="button"
                onClick={() => scrollToSection("cta")}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#111113]/20 px-4 py-1.5 text-[#111113] transition-colors hover:border-[#111113] hover:bg-[#111113] hover:text-[#F4F2ED]"
              >
                <span>{mergedConfig.ctaText}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-[#111113]/55 md:hidden">
            <span>SH · TYO</span>
          </div>
        </div>
      </header>

      {/* SECTION 1: EDITORIAL HERO */}
      {showHero && (
        <section
          data-agency-section="hero"
          className={cn(
            "relative flex w-full flex-col justify-between overflow-hidden bg-[#F4F2ED] text-[#111113]",
            embedded
              ? "min-h-[760px] pt-10 pb-10 sm:pt-14 sm:pb-12"
              : "min-h-[100svh] pt-24 pb-10 sm:pt-28 sm:pb-12"
          )}
        >
          {/* Subtle Architectural Curtain Reveal */}
          <div
            data-agency-curtain
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 bg-[#0B0B0D]"
          />

          {/* Tactile OGL Warm-Light Ambient Shader Backdrop */}
          <ViewportWebGLGuard
            enabled={mergedConfig.enableWebGL}
            className="pointer-events-none absolute inset-0 z-0"
            fallback={
              <div
                aria-hidden="true"
                className="h-full w-full"
                style={{
                  background: `radial-gradient(ellipse 70% 60% at 82% 20%, ${accent}20, transparent 62%), radial-gradient(ellipse 65% 55% at 18% 82%, rgba(214,205,190,0.55), transparent 65%), linear-gradient(180deg, #F7F5F0 0%, #EFECE5 100%)`,
                }}
              />
            }
          >
            {({ isVisible, dpr }) => (
              <WarmLightShader
                isVisible={isVisible}
                dpr={dpr}
                accentColor={accent}
                motionSpeed={speed}
                className="h-full w-full"
              />
            )}
          </ViewportWebGLGuard>

          {/* Top Editorial Metadata Bar */}
          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-14">
            <div
              data-agency-hero-meta
              className="flex flex-wrap items-center justify-between gap-4 border-b border-[#111113]/12 pb-5 text-[11px] font-medium tracking-[0.14em] text-[#111113]/65 uppercase sm:text-xs"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono">INDEX 2026</span>
                <span className="h-px w-6 bg-[#111113]/25" />
                <span>独立创意与数字工艺工作室</span>
              </div>
              <div className="flex items-center gap-5 font-mono">
                <span>SHANGHAI · TOKYO · ZURICH</span>
                <span
                  className="hidden items-center gap-1.5 sm:inline-flex"
                  style={{ color: accent }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: accent }}
                  />
                  2026 Q2 档期开放
                </span>
              </div>
            </div>
          </div>

          {/* Center Giant Display Typography */}
          <div className="relative z-10 mx-auto my-auto w-full max-w-[1440px] px-5 py-12 sm:px-8 sm:py-16 lg:px-14">
            <div
              data-agency-hero-meta
              className="mb-6 flex items-center gap-3 font-mono text-[11px] tracking-[0.18em] text-[#111113]/55 uppercase"
            >
              <span>CREATIVE DIRECTION</span>
              <span>/</span>
              <span>SPATIAL WEB</span>
              <span>/</span>
              <span>KINETIC IDENTITY</span>
            </div>

            <CjkSplitText
              text={mergedConfig.heroTitle}
              as="h1"
              mode="mask-lines"
              duration={0.95 / speed}
              stagger={0.045 / speed}
              delay={0.28 / speed}
              className="max-w-[16ch] text-[clamp(2.55rem,7.8vw,7.1rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-[#111113]"
            />

            <div className="mt-10 grid grid-cols-1 items-end gap-8 border-t border-[#111113]/12 pt-8 lg:grid-cols-12">
              <p
                data-agency-hero-meta
                className="max-w-xl text-base leading-[1.8] text-[#111113]/75 sm:text-lg lg:col-span-7"
              >
                {mergedConfig.heroSubtitle}
              </p>

              <div
                data-agency-hero-meta
                className="flex flex-wrap items-center justify-between gap-4 lg:col-span-5 lg:justify-end"
              >
                <div className="text-left font-mono text-[11px] leading-relaxed tracking-[0.1em] text-[#111113]/55 uppercase lg:text-right">
                  <div>SCROLL TO EXPLORE</div>
                  <div>04 精选馆藏级案例</div>
                </div>

                <MagneticButton
                  onClick={scrollToNextAfterHero}
                  cursorLabel="向下探索"
                  ariaLabel="向下滚动探索"
                  className="group flex h-14 w-14 items-center justify-center rounded-full border border-[#111113]/25 bg-[#F4F2ED]/80 text-[#111113] backdrop-blur-sm transition-colors duration-300 hover:border-transparent hover:text-[#F4F2ED]"
                  style={
                    {
                      "--hover-bg": accent,
                    } as React.CSSProperties
                  }
                >
                  <span
                    className="flex h-full w-full items-center justify-center rounded-full transition-colors duration-300 group-hover:bg-[var(--agency-accent)]"
                  >
                    <ArrowDown className="h-5 w-5 transition-transform duration-300 group-hover:translate-y-0.5" />
                  </span>
                </MagneticButton>
              </div>
            </div>
          </div>

          {/* Bottom Editorial Strip */}
          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-14">
            <div
              data-agency-hero-meta
              className="flex items-center justify-between font-mono text-[11px] tracking-[0.14em] text-[#111113]/45 uppercase"
            >
              <span>EDITION 04 — ARCHIVE</span>
              <span>{mergedConfig.enableWebGL ? "OGL WARM LIGHT ACTIVE" : "EDITORIAL STATIC MODE"}</span>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: DEEP OBSIDIAN MANIFESTO CHAPTER */}
      {showManifesto && (
        <section
          data-agency-section="manifesto"
          className="relative w-full bg-[#0B0B0D] py-24 text-[#F4F2ED] sm:py-32 lg:py-40"
        >
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
            <div className="mb-14 flex flex-wrap items-center justify-between gap-4 border-b border-[#F4F2ED]/12 pb-6">
              <div className="flex items-center gap-3 font-mono text-xs tracking-[0.16em] text-[#F4F2ED]/60 uppercase">
                <span style={{ color: accent }}>01</span>
                <span>/</span>
                <span>STUDIO MANIFESTO · 工作室宣言</span>
              </div>
              <span className="font-mono text-[11px] tracking-[0.14em] text-[#F4F2ED]/40 uppercase">
                CRAFT OVER NOISE
              </span>
            </div>

            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
              <div className="lg:col-span-3">
                <p className="max-w-[22ch] text-sm leading-[1.85] text-[#F4F2ED]/55">
                  拒绝喧嚣的模板化视觉堆砌。我们相信克制的留白、建筑级的网格比例与有呼吸感的动效节奏，才是数字作品跨越时间周期的基石。
                </p>
              </div>

              <div className="lg:col-span-9">
                <CjkSplitText
                  text="好的数字界面不应是一场炫技的烟火，而应像一座被日光穿过的静谧美术馆。我们雕琢每一帧微小的阻尼、每一次文字的呼吸与每一束克制的光影，让品牌在屏幕之上拥有可被触摸的重量。"
                  as="p"
                  mode="scroll-scrub"
                  granularity="word"
                  scrubHighlightColor="#F4F2ED"
                  scrollStart="top 82%"
                  scrollEnd="bottom 48%"
                  stagger={0.04}
                  className="text-[clamp(1.65rem,3.6vw,3.35rem)] font-medium leading-[1.45] tracking-[-0.015em] text-[#F4F2ED]"
                />
              </div>
            </div>

            {/* Editorial Ethos Metrics */}
            <div className="mt-20 grid grid-cols-1 gap-px border-t border-[#F4F2ED]/12 pt-10 sm:grid-cols-3 sm:gap-8">
              {[
                {
                  value: "14+",
                  label: "国际数字设计大奖",
                  sub: "Awwwards / FWA / TDC",
                },
                {
                  value: "42",
                  label: "品牌旗舰项目交付",
                  sub: "建筑 · 声学 · 高定 · 科技",
                },
                {
                  value: "60 FPS",
                  label: "零妥协动效帧率标准",
                  sub: "视口守护 · 移动端自适应降级",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="flex flex-col gap-2 py-4 sm:py-0"
                >
                  <span
                    className="font-mono text-3xl font-light tracking-[-0.03em] sm:text-4xl"
                    style={{ color: accent }}
                  >
                    {stat.value}
                  </span>
                  <span className="text-sm font-medium text-[#F4F2ED]">
                    {stat.label}
                  </span>
                  <span className="font-mono text-[11px] tracking-[0.08em] text-[#F4F2ED]/45">
                    {stat.sub}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: HORIZONTAL FILMSTRIP GALLERY (GSAP PIN ON DESKTOP, STACK ON MOBILE) */}
      {showGallery && (
        <section
          data-agency-section="gallery"
          className="relative w-full bg-[#F4F2ED] text-[#111113]"
        >
          <div
            ref={galleryPinRef}
            className="relative w-full overflow-hidden py-20 md:flex md:min-h-[100svh] md:flex-col md:justify-between md:py-16"
          >
            {/* Gallery Header */}
            <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-14">
              <div className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b border-[#111113]/12 pb-6 md:mb-8">
                <div>
                  <div className="mb-3 flex items-center gap-3 font-mono text-xs tracking-[0.16em] text-[#111113]/55 uppercase">
                    <span style={{ color: accent }}>02</span>
                    <span>/</span>
                    <span>SELECTED WORKS · 精选作品档案</span>
                  </div>
                  <h2 className="text-3xl font-semibold tracking-[-0.025em] text-[#111113] sm:text-4xl lg:text-5xl">
                    光影案例胶片画廊
                  </h2>
                </div>

                {/* Desktop Live Slide Indicator & Progress */}
                <div className="hidden items-center gap-6 md:flex">
                  <div className="font-mono text-xs tracking-[0.14em] text-[#111113]/65">
                    <span className="font-semibold text-[#111113]">
                      0{activeSlide + 1}
                    </span>
                    <span className="mx-1.5 text-[#111113]/30">/</span>
                    <span>0{AGENCY_CASE_STUDIES.length}</span>
                  </div>
                  <div className="h-[2px] w-36 overflow-hidden bg-[#111113]/12">
                    <div
                      ref={progressBarRef}
                      className="h-full w-full origin-left"
                      style={{
                        backgroundColor: accent,
                        transform: "scaleX(0.06)",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Filmstrip Track: Vertical Stack on Mobile (<768px), Horizontal Pinned Track on Desktop (>=768px) */}
            <div className="w-full px-5 sm:px-8 md:px-0">
              <div
                ref={galleryTrackRef}
                className="flex flex-col gap-12 md:w-max md:flex-row md:items-start md:gap-10 md:px-14 lg:gap-14"
              >
                {AGENCY_CASE_STUDIES.map((project) => (
                  <article
                    key={project.id}
                    onClick={() => setSelectedCase(project)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedCase(project);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    data-cursor-label="查看项目"
                    className="group flex w-full shrink-0 cursor-pointer flex-col focus:outline-none md:w-[520px] lg:w-[600px]"
                  >
                    {/* Card Top Metadata */}
                    <div className="mb-3 flex items-center justify-between font-mono text-[11px] tracking-[0.14em] text-[#111113]/55 uppercase">
                      <span>
                        {project.index} / 0{AGENCY_CASE_STUDIES.length}
                      </span>
                      <span>
                        {project.client} · {project.year}
                      </span>
                    </div>

                    {/* 4:3 Museum Artwork Frame with Pure CSS Hover Scale Parallax */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E5DFD5]">
                      <img
                        src={project.image}
                        alt={`${project.titleZh} — ${project.titleEn}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/25 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                    </div>

                    {/* Project Title & Discipline Tags */}
                    <div className="mt-5 flex items-start justify-between gap-4 border-b border-[#111113]/12 pb-5">
                      <div>
                        <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#111113] transition-colors group-hover:text-[var(--agency-accent)] sm:text-2xl">
                          {project.titleZh}
                        </h3>
                        <p className="mt-1 font-mono text-[11px] tracking-[0.14em] text-[#111113]/50 uppercase">
                          {project.titleEn}
                        </p>
                      </div>

                      <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#111113]/15 text-[#111113] transition-all duration-300 group-hover:border-transparent group-hover:bg-[#111113] group-hover:text-[#F4F2ED]">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      {project.disciplines.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-[#111113]/12 px-3 py-1 text-[11px] font-medium text-[#111113]/70"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Subtle Desktop Scroll Hint */}
            <div className="mx-auto mt-8 hidden w-full max-w-[1440px] items-center justify-between px-14 font-mono text-[11px] tracking-[0.14em] text-[#111113]/45 uppercase md:flex">
              <span>CLICK ANY WORK TO INSPECT CASE STUDY</span>
              <span>SCROLL VERTICALLY TO ADVANCE FILMSTRIP →</span>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 4: EDITORIAL SWISS-GRID SERVICES ACCORDION */}
      {showServices && (
        <section
          data-agency-section="services"
          className="relative w-full border-t border-[#111113]/12 bg-[#ECE9E2] py-24 text-[#111113] sm:py-32"
        >
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
            <div className="mb-14 grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="mb-3 flex items-center gap-3 font-mono text-xs tracking-[0.16em] text-[#111113]/55 uppercase">
                  <span style={{ color: accent }}>03</span>
                  <span>/</span>
                  <span>DISCIPLINES · 核心专业能力</span>
                </div>
                <h2 className="text-3xl font-semibold tracking-[-0.025em] text-[#111113] sm:text-4xl lg:text-5xl">
                  从视觉秩序到实时工艺
                </h2>
              </div>
              <p className="text-sm leading-[1.85] text-[#111113]/65 lg:col-span-5 lg:text-right">
                每个项目均由合伙人级艺术指导与资深创意工程团队并行推进，确保设计概念与最终上线代码零损耗一致。
              </p>
            </div>

            {/* Swiss-Grid Accordion Rows */}
            <div className="border-t border-[#111113]/15">
              {AGENCY_SERVICES.map((service) => {
                const isOpen = openServiceId === service.id;
                return (
                  <div
                    key={service.id}
                    className="border-b border-[#111113]/15"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenServiceId(isOpen ? null : service.id)
                      }
                      aria-expanded={isOpen}
                      className="group grid w-full grid-cols-12 items-center gap-4 py-7 text-left transition-colors sm:py-9"
                    >
                      <span
                        className="col-span-2 font-mono text-xs tracking-[0.16em] sm:col-span-1"
                        style={{ color: isOpen ? accent : "rgba(17,17,19,0.45)" }}
                      >
                        {service.index}
                      </span>

                      <div className="col-span-8 sm:col-span-5">
                        <div className="text-xl font-semibold tracking-[-0.02em] text-[#111113] transition-colors group-hover:text-[var(--agency-accent)] sm:text-2xl lg:text-3xl">
                          {service.titleZh}
                        </div>
                        <div className="mt-1 font-mono text-[11px] tracking-[0.12em] text-[#111113]/45 uppercase">
                          {service.titleEn}
                        </div>
                      </div>

                      <p className="hidden text-sm text-[#111113]/65 sm:col-span-5 sm:block">
                        {service.tagline}
                      </p>

                      <div className="col-span-2 flex justify-end sm:col-span-1">
                        <span
                          className={cn(
                            "flex h-10 w-10 items-center justify-center rounded-full border border-[#111113]/15 transition-all duration-300",
                            isOpen
                              ? "rotate-45 border-[#111113] bg-[#111113] text-[#F4F2ED]"
                              : "group-hover:border-[#111113]"
                          )}
                        >
                          <Plus className="h-4 w-4" />
                        </span>
                      </div>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          key={`${service.id}-content`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            duration: 0.42 / speed,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="overflow-hidden"
                        >
                          <div className="grid grid-cols-1 gap-8 pb-9 pt-1 sm:grid-cols-12">
                            <div className="hidden sm:col-span-1 sm:block" />
                            <div className="sm:col-span-6">
                              <p className="max-w-xl text-sm leading-[1.9] text-[#111113]/75 sm:text-base">
                                {service.description}
                              </p>
                            </div>
                            <div className="flex flex-col justify-between gap-5 sm:col-span-5">
                              <div>
                                <div className="mb-2.5 font-mono text-[11px] tracking-[0.14em] text-[#111113]/45 uppercase">
                                  KEY DELIVERABLES · 交付清单
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {service.deliverables.map((item) => (
                                    <span
                                      key={item}
                                      className="rounded-full border border-[#111113]/15 bg-[#F4F2ED] px-3 py-1 text-xs font-medium text-[#111113]/80"
                                    >
                                      {item}
                                    </span>
                                  ))}
                                </div>
                              </div>
                              <div className="flex items-center justify-between border-t border-[#111113]/10 pt-3 font-mono text-xs text-[#111113]/60">
                                <span>典型交付周期</span>
                                <span className="font-semibold text-[#111113]">
                                  {service.timeline}
                                </span>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 5: FULL-BLEED DARK CLOSING STATEMENT & FOOTER */}
      {showCta && (
        <footer
          data-agency-section="cta"
          className="relative overflow-hidden bg-[#0B0B0D] pt-28 pb-12 text-[#F4F2ED] sm:pt-36"
        >
          {/* Subtle Warm Editorial Radial Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full opacity-20 blur-[140px]"
            style={{ backgroundColor: accent }}
          />

          <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
            <div className="mb-8 flex items-center gap-3 font-mono text-xs tracking-[0.16em] text-[#F4F2ED]/55 uppercase">
              <span style={{ color: accent }}>04</span>
              <span>/</span>
              <span>START A CONVERSATION · 开启合作</span>
            </div>

            <div className="grid grid-cols-1 items-end gap-12 border-b border-[#F4F2ED]/12 pb-20 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <h2 className="text-[clamp(2.25rem,6.2vw,5.5rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-[#F4F2ED]">
                  共创下一件
                  <br />
                  具备馆藏质感的数字作品
                </h2>
                <p className="mt-6 max-w-lg text-sm leading-[1.85] text-[#F4F2ED]/60 sm:text-base">
                  无论是全新品牌数字旗舰、沉浸式产品发布体验，还是设计系统升级，我们期待聆听你的构想。
                </p>
              </div>

              <div className="flex flex-col items-start gap-4 lg:col-span-4 lg:items-end">
                <MagneticButton
                  onClick={handleInquiryAction}
                  cursorLabel="开启对话"
                  className="group inline-flex items-center gap-4 rounded-full px-8 py-4 text-sm font-semibold tracking-[0.06em] text-[#F4F2ED] transition-shadow duration-300 hover:shadow-[0_16px_48px_rgba(0,0,0,0.45)] sm:px-10 sm:py-5 sm:text-base"
                  style={{ backgroundColor: accent }}
                >
                  <span>{mergedConfig.ctaText}</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B0B0D]/20 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    {inquiryCopied ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </span>
                </MagneticButton>

                <AnimatePresence mode="wait">
                  {inquiryCopied ? (
                    <motion.p
                      key="copied"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="font-mono text-xs text-[#F4F2ED]/80"
                    >
                      已复制工作室邮箱 hello@lumestudio.cn，期待来信
                    </motion.p>
                  ) : (
                    <motion.p
                      key="email"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="font-mono text-xs tracking-[0.08em] text-[#F4F2ED]/45"
                    >
                      hello@lumestudio.cn · 24 小时内响应
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Studio Footer Metadata */}
            <div className="mt-12 grid grid-cols-1 gap-8 text-xs text-[#F4F2ED]/55 sm:grid-cols-3">
              <div>
                <div className="font-semibold tracking-[0.14em] text-[#F4F2ED] uppercase">
                  {mergedConfig.brandName}
                </div>
                <p className="mt-2 leading-relaxed">
                  上海徐汇滨江 · 东京南青山 · 苏黎世西区
                </p>
              </div>

              <div className="font-mono leading-relaxed">
                <div>NEW BUSINESS</div>
                <a
                  href="mailto:hello@lumestudio.cn"
                  className="mt-1 inline-block text-[#F4F2ED]/85 transition-colors hover:text-[#F4F2ED]"
                >
                  hello@lumestudio.cn
                </a>
              </div>

              <div className="flex items-start justify-between gap-4 sm:justify-end">
                <span className="font-mono text-[11px] text-[#F4F2ED]/40">
                  © {new Date().getFullYear()} LUME STUDIO
                </span>
                <button
                  type="button"
                  onClick={scrollToTop}
                  aria-label="返回顶部"
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.12em] text-[#F4F2ED]/70 uppercase transition-colors hover:text-[#F4F2ED]"
                >
                  <span>TOP</span>
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </footer>
      )}

      {/* CASE STUDY DETAIL MODAL (Motion AnimatePresence) */}
      <AnimatePresence>
        {selectedCase && (
          <motion.div
            key="case-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setSelectedCase(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0D]/80 p-4 backdrop-blur-md sm:p-6"
          >
            <motion.div
              key={selectedCase.id}
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.36 / speed, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              role="dialog"
              aria-modal="true"
              aria-label={selectedCase.titleZh}
              className="relative max-h-[90svh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#F4F2ED]/12 bg-[#F4F2ED] text-[#111113] shadow-[0_32px_96px_rgba(0,0,0,0.55)]"
            >
              {/* Modal Top Bar */}
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#111113]/12 bg-[#F4F2ED]/95 px-6 py-4 backdrop-blur-md sm:px-8">
                <div className="flex items-center gap-3 font-mono text-xs tracking-[0.14em] text-[#111113]/60 uppercase">
                  <span style={{ color: accent }}>
                    CASE {selectedCase.index}
                  </span>
                  <span>/</span>
                  <span>{selectedCase.client}</span>
                  <span>·</span>
                  <span>{selectedCase.year}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedCase(null)}
                  aria-label="关闭案例详情"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#111113]/15 text-[#111113] transition-colors hover:bg-[#111113] hover:text-[#F4F2ED]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 sm:p-8">
                <div className="mb-6">
                  <h3 className="text-2xl font-semibold tracking-[-0.025em] text-[#111113] sm:text-4xl">
                    {selectedCase.titleZh}
                  </h3>
                  <p className="mt-1 font-mono text-xs tracking-[0.14em] text-[#111113]/50 uppercase">
                    {selectedCase.titleEn}
                  </p>
                </div>

                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#E5DFD5]">
                  <img
                    src={selectedCase.image}
                    alt={selectedCase.titleZh}
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Metrics Strip */}
                <div className="mt-6 grid grid-cols-3 gap-4 border-y border-[#111113]/12 py-5">
                  {selectedCase.metrics.map((m) => (
                    <div key={m.label}>
                      <div
                        className="font-mono text-lg font-semibold sm:text-2xl"
                        style={{ color: accent }}
                      >
                        {m.value}
                      </div>
                      <div className="mt-1 text-xs text-[#111113]/60">
                        {m.label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Editorial Narrative */}
                <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div>
                    <div className="mb-2 font-mono text-[11px] tracking-[0.14em] text-[#111113]/45 uppercase">
                      THE CHALLENGE · 项目背景
                    </div>
                    <p className="text-sm leading-[1.85] text-[#111113]/80">
                      {selectedCase.challenge}
                    </p>
                  </div>
                  <div>
                    <div className="mb-2 font-mono text-[11px] tracking-[0.14em] text-[#111113]/45 uppercase">
                      DIGITAL CRAFT · 动效与工艺
                    </div>
                    <p className="text-sm leading-[1.85] text-[#111113]/80">
                      {selectedCase.craft}
                    </p>
                  </div>
                </div>

                {/* Deliverables */}
                <div className="mt-6 flex flex-wrap gap-2">
                  {selectedCase.deliverables.map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-[#111113]/15 bg-[#ECE9E2] px-3 py-1 text-xs font-medium text-[#111113]/80"
                    >
                      {item}
                    </span>
                  ))}
                </div>

                {/* Modal Prev / Next Switcher */}
                <div className="mt-8 flex items-center justify-between border-t border-[#111113]/12 pt-5">
                  <button
                    type="button"
                    onClick={() => openAdjacentCase(-1)}
                    className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.08em] text-[#111113]/75 transition-colors hover:text-[#111113]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>上一个项目</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAdjacentCase(1)}
                    className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.08em] text-[#111113]/75 transition-colors hover:text-[#111113]"
                  >
                    <span>下一个项目</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
