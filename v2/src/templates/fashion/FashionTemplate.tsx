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
  Clock,
  Layers,
  MapPin,
  Scissors,
  Sparkles,
  X,
} from "lucide-react";
import { CjkSplitText, type TemplateConfig } from "@/lib/motion";
import { cn, assetPath } from "@/lib/utils";
import {
  DEFAULT_FASHION_CONFIG,
  FASHION_ATELIER_MANIFESTO,
  FASHION_ATELIER_PILLARS,
  FASHION_SALON_CITIES,
  FASHION_SEASONS,
  type FashionLook,
  type FashionSeason,
  type FashionSeasonId,
} from "./config";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface FashionTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

const COUTURE_SERIF_STYLE: React.CSSProperties = {
  fontFamily:
    '"Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", Georgia, "Times New Roman", serif',
};

const COUTURE_SANS_STYLE: React.CSSProperties = {
  fontFamily:
    '"PingFang SC", "HarmonyOS Sans SC", "Hiragino Sans GB", "Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif',
};

interface MagneticCoutureButtonProps {
  children: React.ReactNode;
  accent: string;
  onClick?: () => void;
  className?: string;
  cursorLabel?: string;
  type?: "button" | "submit";
}

/**
 * Pure Motion magnetic CTA button (strictly isolated from GSAP).
 * Uses subtle spring physics on pointer move to evoke tactile couture precision.
 */
function MagneticCoutureButton({
  children,
  accent,
  onClick,
  className,
  cursorLabel = "预约试装",
  type = "button",
}: MagneticCoutureButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 260, damping: 22, mass: 0.35 });
  const y = useSpring(rawY, { stiffness: 260, damping: 22, mass: 0.35 });

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse" || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
    const relY = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
    rawX.set(Math.max(-10, Math.min(10, relX)));
    rawY.set(Math.max(-6, Math.min(6, relY)));
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.button
      ref={btnRef}
      type={type}
      style={{ x, y }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onClick}
      whileTap={{ scale: 0.98 }}
      data-cursor-magnetic
      data-cursor-label={cursorLabel}
      className={cn(
        "group relative inline-flex items-center justify-center gap-3 overflow-hidden border border-[#0A0A0A] bg-[#0A0A0A] px-7 py-3.5 text-[11px] font-medium uppercase tracking-[0.22em] text-white transition-colors duration-300 hover:text-white focus:outline-none focus-visible:ring-1 focus-visible:ring-[#0A0A0A]",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 origin-bottom scale-y-0 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100"
        style={{ backgroundColor: accent }}
      />
      <span className="relative z-10 inline-flex items-center gap-3">
        {children}
      </span>
    </motion.button>
  );
}

export function FashionTemplate({
  config,
  embedded = false,
}: FashionTemplateProps) {
  const mergedConfig = useMemo<TemplateConfig>(
    () => ({
      ...DEFAULT_FASHION_CONFIG,
      ...config,
      enabledSections: {
        ...DEFAULT_FASHION_CONFIG.enabledSections,
        ...(config?.enabledSections ?? {}),
      },
    }),
    [config]
  );

  const speed = Math.max(0.4, Math.min(mergedConfig.motionSpeed || 1, 2.5));
  const accent = mergedConfig.accentColor || DEFAULT_FASHION_CONFIG.accentColor;

  const showHero = mergedConfig.enabledSections.hero !== false;
  const showCollection = mergedConfig.enabledSections.collection !== false;
  const showAtelier = mergedConfig.enabledSections.atelier !== false;
  const showCta = mergedConfig.enabledSections.cta !== false;

  const enabledKey = `${showHero}|${showCollection}|${showAtelier}|${showCta}`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const heroPlateWrapRef = useRef<HTMLDivElement | null>(null);
  const heroPlateImgRef = useRef<HTMLImageElement | null>(null);
  const atelierParallaxWrapRef = useRef<HTMLDivElement | null>(null);
  const atelierImgRef = useRef<HTMLImageElement | null>(null);

  const [activeSeasonId, setActiveSeasonId] = useState<FashionSeasonId>("aw26");
  const [selectedLook, setSelectedLook] = useState<FashionLook | null>(null);
  const [selectedCityId, setSelectedCityId] = useState<string>(
    FASHION_SALON_CITIES[0].id
  );
  const [requestedLookCode, setRequestedLookCode] = useState<string>("");
  const [guestName, setGuestName] = useState("");
  const [guestContact, setGuestContact] = useState("");
  const [appointmentSubmitted, setAppointmentSubmitted] = useState(false);

  const activeSeason: FashionSeason = useMemo(
    () =>
      FASHION_SEASONS.find((s) => s.id === activeSeasonId) ??
      FASHION_SEASONS[0],
    [activeSeasonId]
  );

  const selectedCity = useMemo(
    () =>
      FASHION_SALON_CITIES.find((c) => c.id === selectedCityId) ??
      FASHION_SALON_CITIES[0],
    [selectedCityId]
  );

  // Close look dossier drawer on Escape
  useEffect(() => {
    if (!selectedLook) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedLook(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedLook]);

  // GSAP-only scroll choreography (strictly isolated from Motion-animated nodes)
  useGSAP(
    () => {
      const root = containerRef.current;
      if (!root) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Top couture hairline reading progress
      if (progressBarRef.current) {
        gsap.fromTo(
          progressBarRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            transformOrigin: "left center",
            scrollTrigger: {
              trigger: root,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.2,
            },
          }
        );
      }

      if (prefersReduced) {
        gsap.set(root.querySelectorAll("[data-fashion-fade]"), {
          opacity: 1,
          y: 0,
        });
        return;
      }

      // Hero centered lookbook plate subtle vertical parallax
      if (showHero && heroPlateWrapRef.current && heroPlateImgRef.current) {
        gsap.fromTo(
          heroPlateImgRef.current,
          { yPercent: -5, scale: 1.09 },
          {
            yPercent: 5,
            scale: 1.09,
            ease: "none",
            scrollTrigger: {
              trigger: heroPlateWrapRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
            },
          }
        );
      }

      // Atelier full-width textile chapter parallax (/assets/templates/fashion-02.png)
      if (
        showAtelier &&
        atelierParallaxWrapRef.current &&
        atelierImgRef.current
      ) {
        gsap.fromTo(
          atelierImgRef.current,
          { yPercent: -8, scale: 1.16 },
          {
            yPercent: 8,
            scale: 1.16,
            ease: "none",
            scrollTrigger: {
              trigger: atelierParallaxWrapRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.7,
            },
          }
        );
      }

      // Subtle architectural fade-ins for non-Motion blocks
      const fadeNodes = Array.from(
        root.querySelectorAll<HTMLElement>("[data-fashion-fade]")
      );
      fadeNodes.forEach((node) => {
        gsap.fromTo(
          node,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75 / speed,
            ease: "power3.out",
            scrollTrigger: {
              trigger: node,
              start: "top 88%",
              once: true,
            },
          }
        );
      });
    },
    { scope: containerRef, dependencies: [speed, enabledKey] }
  );

  const scrollToSection = (id: string) => {
    const el = containerRef.current?.querySelector(`#${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const scrollToTop = () => {
    if (embedded && containerRef.current) {
      containerRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } else if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleRequestFittingForLook = (look: FashionLook) => {
    setRequestedLookCode(`${look.atelierCode} · ${look.titleZh}`);
    setAppointmentSubmitted(false);
    setSelectedLook(null);
    setTimeout(() => {
      scrollToSection("fashion-cta");
    }, 120);
  };

  const handleStepLook = (direction: -1 | 1) => {
    if (!selectedLook) return;
    const season =
      FASHION_SEASONS.find((s) => s.id === selectedLook.seasonId) ??
      activeSeason;
    const idx = season.looks.findIndex((l) => l.id === selectedLook.id);
    if (idx === -1) return;
    const nextIdx = (idx + direction + season.looks.length) % season.looks.length;
    setSelectedLook(season.looks[nextIdx]);
  };

  const handleAppointmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !guestContact.trim()) return;
    setAppointmentSubmitted(true);
  };

  const brandParts = mergedConfig.brandName.split("/").map((s) => s.trim());
  const brandZh = brandParts[0] || "素序高定";
  const brandEn = brandParts[1] || "ATELIER VERA";

  return (
    <div
      ref={containerRef}
      style={COUTURE_SANS_STYLE}
      className="relative w-full max-w-full overflow-x-clip bg-[#FFFFFF] text-[#0A0A0A] selection:bg-[#991B1B]/15 selection:text-[#0A0A0A]"
    >
      {/* Top 1.5px Couture Crimson Progress Hairline (GSAP-driven) */}
      <div
        aria-hidden="true"
        className={cn(
          "left-0 right-0 z-40 h-[2px] bg-[#0A0A0A]/5 pointer-events-none",
          embedded ? "sticky top-0" : "sticky top-12"
        )}
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left scale-x-0"
          style={{ backgroundColor: accent }}
        />
      </div>

      {/* Minimalist Gallery Header */}
      <header
        className={cn(
          "z-30 w-full border-b border-[#0A0A0A]/12 bg-[#FFFFFF]/92 backdrop-blur-md",
          embedded ? "sticky top-[2px]" : "sticky top-12"
        )}
      >
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 px-5 sm:h-16 sm:px-8 lg:px-12">
          <button
            type="button"
            onClick={scrollToTop}
            className="flex min-w-0 items-center gap-3 text-left focus:outline-none"
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: accent }}
            />
            <span className="truncate text-[11px] font-medium uppercase tracking-[0.22em] text-[#0A0A0A] sm:text-xs">
              {brandZh}
            </span>
            <span className="hidden text-[10px] tracking-[0.22em] text-[#0A0A0A]/40 md:inline">
              / {brandEn}
            </span>
          </button>

          <nav
            aria-label="高定导览"
            className="hidden items-center gap-8 text-[11px] uppercase tracking-[0.22em] text-[#0A0A0A]/65 md:flex"
          >
            {showHero && (
              <button
                type="button"
                onClick={() => scrollToSection("fashion-hero")}
                className="transition-colors hover:text-[#0A0A0A]"
              >
                01 秀场序幕
              </button>
            )}
            {showCollection && (
              <button
                type="button"
                onClick={() => scrollToSection("fashion-collection")}
                className="transition-colors hover:text-[#0A0A0A]"
              >
                02 三季画册
              </button>
            )}
            {showAtelier && (
              <button
                type="button"
                onClick={() => scrollToSection("fashion-atelier")}
                className="transition-colors hover:text-[#0A0A0A]"
              >
                03 工坊织物
              </button>
            )}
            {showCta && (
              <button
                type="button"
                onClick={() => scrollToSection("fashion-cta")}
                className="transition-colors hover:text-[#0A0A0A]"
              >
                04 私人沙龙
              </button>
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-4">
            <span className="hidden text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/45 lg:inline">
              PARIS · SHANGHAI
            </span>
            {showCta && (
              <button
                type="button"
                onClick={() => scrollToSection("fashion-cta")}
                data-cursor-magnetic
                className="border border-[#0A0A0A]/25 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A] transition-colors hover:border-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
              >
                SALON
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ================================================================= */}
      {/* SECTION 1: COUTURE RUNWAY HERO                                    */}
      {/* ================================================================= */}
      {showHero && (
        <section
          id="fashion-hero"
          className="relative w-full border-b border-[#0A0A0A]/12 bg-[#FFFFFF]"
        >
          {/* Top Swiss Editorial Micro-Strip */}
          <div className="border-b border-[#0A0A0A]/10">
            <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 px-5 py-3 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/55 sm:px-8 lg:px-12">
              <span>HAUTE COUTURE ARCHIVE · N° 014</span>
              <span className="hidden sm:inline">
                MAISON DE COUTURE · FOUNDED IN SILENCE
              </span>
              <span style={{ color: accent }}>AW26 / SS26 / RESORT</span>
            </div>
          </div>

          <div className="mx-auto max-w-[1400px] px-5 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-14 lg:px-12 lg:pb-28 lg:pt-16">
            {/* Centered Headline Block */}
            <div className="mx-auto mb-10 max-w-4xl text-center sm:mb-14">
              <p className="mb-4 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/50 sm:text-[11px]">
                {brandEn} · COUTURE PRESENTATION
              </p>
              <CjkSplitText
                as="h1"
                text={mergedConfig.heroTitle}
                mode="mask-lines"
                granularity="word"
                duration={0.9 / speed}
                stagger={0.045 / speed}
                scrollTrigger={false}
                className="text-balance text-3xl font-light leading-[1.18] tracking-[0.06em] text-[#0A0A0A] sm:text-5xl lg:text-[62px]"
                segmentClassName="inline-block"
              />
            </div>

            {/* 3-Column Runway Framing: Left Swiss Meta | Centered Vertical 3:4 Lookbook Plate | Right Atelier Specs */}
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
              {/* Left Flanking Swiss Editorial Column */}
              <div
                data-fashion-fade
                className="order-2 flex min-w-0 flex-col justify-between gap-8 border-t border-[#0A0A0A]/12 pt-6 lg:order-1 lg:col-span-3 lg:h-full lg:border-t-0 lg:border-r lg:border-[#0A0A0A]/10 lg:pr-8 lg:pt-2"
              >
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <span className="block text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                      COLLECTION INDEX
                    </span>
                    <p className="text-xs tracking-[0.14em] text-[#0A0A0A]">
                      第 14 季高级定制发布
                    </p>
                  </div>
                  <div className="h-px w-10 bg-[#0A0A0A]/20" />
                  <p className="text-xs leading-[1.9] text-[#0A0A0A]/65">
                    {mergedConfig.heroSubtitle}
                  </p>
                </div>

                <div className="space-y-3 border-t border-[#0A0A0A]/10 pt-5 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/55">
                  <div className="flex items-center justify-between gap-2">
                    <span>VENUE</span>
                    <span className="text-[#0A0A0A]">PALAIS DE TOKYO</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>LOOKS</span>
                    <span className="text-[#0A0A0A]">09 ARCHIVE PLATES</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>EDITION</span>
                    <span style={{ color: accent }}>LIMITED BESPOKE</span>
                  </div>
                </div>
              </div>

              {/* Center Vertical 3:4 Runway Lookbook Plate */}
              <div className="order-1 min-w-0 lg:order-2 lg:col-span-6">
                <div className="mx-auto w-full max-w-[520px]">
                  <div className="mb-2.5 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/50">
                    <span>PLATE 01 · RUNWAY SILHOUETTE</span>
                    <span>3:4 ARCHIVAL PRINT</span>
                  </div>
                  <div
                    ref={heroPlateWrapRef}
                    data-cursor-label="检视单品"
                    onClick={() => setSelectedLook(FASHION_SEASONS[0].looks[0])}
                    className="group relative aspect-[3/4] w-full cursor-pointer overflow-hidden border border-[#0A0A0A]/15 bg-[#F7F7F7]"
                  >
                    <img
                      ref={heroPlateImgRef}
                      src={assetPath("/assets/templates/fashion-01.png")}
                      alt={`${brandZh} 主秀场竖幅画册图版`}
                      className="h-full w-full object-cover object-center will-change-transform"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[#0A0A0A]/55 via-[#0A0A0A]/15 to-transparent p-5 text-white">
                      <div>
                        <span className="block text-[10px] uppercase tracking-[0.22em] text-white/75">
                          LOOK 01 · AV-SS26-001
                        </span>
                        <span
                          style={COUTURE_SERIF_STYLE}
                          className="mt-1 block text-base font-normal tracking-[0.06em]"
                        >
                          单褶建筑领长风衣
                        </span>
                      </div>
                      <span className="inline-flex h-8 w-8 items-center justify-center border border-white/40 bg-white/10 backdrop-blur-sm transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Flanking Swiss Editorial Column + Magnetic CTA */}
              <div
                data-fashion-fade
                className="order-3 flex min-w-0 flex-col justify-between gap-8 border-t border-[#0A0A0A]/12 pt-6 lg:col-span-3 lg:h-full lg:border-t-0 lg:border-l lg:border-[#0A0A0A]/10 lg:pl-8 lg:pt-2"
              >
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <span className="block text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                      ATELIER SPECIFICATION
                    </span>
                    <p
                      style={COUTURE_SERIF_STYLE}
                      className="text-lg font-normal leading-snug text-[#0A0A0A]"
                    >
                      以建筑的克制，
                      <br />
                      丈量织物的重力。
                    </p>
                  </div>

                  <dl className="space-y-3 border-t border-[#0A0A0A]/10 pt-4 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                        FABRIC
                      </dt>
                      <dd className="text-right text-[#0A0A0A]/80">
                        科莫重磅真丝绉
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                        CRAFT
                      </dt>
                      <dd className="text-right text-[#0A0A0A]/80">
                        148 小时手工立裁
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                        ORIGIN
                      </dt>
                      <dd className="text-right text-[#0A0A0A]/80">
                        巴黎 · 上海工坊
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="flex flex-col items-start gap-4 border-t border-[#0A0A0A]/10 pt-6">
                  <MagneticCoutureButton
                    accent={accent}
                    onClick={() =>
                      scrollToSection(
                        showCta ? "fashion-cta" : "fashion-collection"
                      )
                    }
                    className="w-full"
                  >
                    <span>{mergedConfig.ctaText}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </MagneticCoutureButton>

                  {showCollection && (
                    <button
                      type="button"
                      onClick={() => scrollToSection("fashion-collection")}
                      className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/60 transition-colors hover:text-[#0A0A0A]"
                    >
                      <span>EXPLORE 3-SEASON LOOKBOOK</span>
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* SECTION 2: 3-SEASON RUNWAY LOOKBOOK SWITCHER (Motion layoutId)    */}
      {/* ================================================================= */}
      {showCollection && (
        <section
          id="fashion-collection"
          className="relative w-full border-b border-[#0A0A0A]/12 bg-[#FFFFFF] py-16 sm:py-24 lg:py-28"
        >
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
            {/* Section Header + 3-Season Switcher */}
            <div className="flex flex-col gap-8 border-b border-[#0A0A0A]/12 pb-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0 space-y-3">
                <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/50">
                  <span>CHAPTER 02</span>
                  <span className="h-px w-6 bg-[#0A0A0A]/25" />
                  <span>RUNWAY LOOKBOOK</span>
                </div>
                <h2
                  style={COUTURE_SERIF_STYLE}
                  className="text-2xl font-normal tracking-[0.04em] text-[#0A0A0A] sm:text-4xl"
                >
                  三季高定秀场画册
                </h2>
              </div>

              {/* Interactive 3-Season Switcher with Motion layoutId */}
              <div
                role="tablist"
                aria-label="选择高定季度"
                className="flex flex-wrap items-center gap-2 sm:gap-3"
              >
                {FASHION_SEASONS.map((season) => {
                  const isActive = season.id === activeSeason.id;
                  return (
                    <button
                      key={season.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveSeasonId(season.id)}
                      className={cn(
                        "relative px-4 py-2.5 text-[11px] uppercase tracking-[0.18em] transition-colors duration-200 focus:outline-none sm:px-5",
                        isActive
                          ? "text-[#0A0A0A]"
                          : "text-[#0A0A0A]/45 hover:text-[#0A0A0A]/80"
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="fashion-season-indicator"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="pointer-events-none absolute inset-0 border border-[#0A0A0A] bg-[#0A0A0A]/[0.03]"
                        />
                      )}
                      {isActive && (
                        <motion.span
                          layoutId="fashion-season-bar"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
                          style={{ backgroundColor: accent }}
                        />
                      )}
                      <span className="relative z-10 font-medium">
                        {season.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Season Editorial Thesis + Runway Look Grid (Motion AnimatePresence) */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSeason.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{
                  duration: 0.38 / speed,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="pt-8 sm:pt-10"
              >
                {/* Season Meta Strip */}
                <div className="mb-10 grid grid-cols-1 gap-6 border-b border-[#0A0A0A]/10 pb-8 lg:grid-cols-12 lg:items-center">
                  <div className="min-w-0 lg:col-span-4">
                    <span className="block text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                      {activeSeason.code} · {activeSeason.year}
                    </span>
                    <p className="mt-1.5 text-sm font-medium uppercase tracking-[0.22em] text-[#0A0A0A]">
                      {activeSeason.titleEn}
                    </p>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/50">
                      {activeSeason.venue}
                    </p>
                  </div>

                  <p className="min-w-0 text-sm leading-[1.9] text-[#0A0A0A]/70 lg:col-span-6">
                    {activeSeason.editorialNote}
                  </p>

                  <div className="flex items-center gap-2 lg:col-span-2 lg:justify-end">
                    <span className="mr-1 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                      TONE
                    </span>
                    {activeSeason.palette.map((hex) => (
                      <span
                        key={hex}
                        title={hex}
                        className="h-3.5 w-3.5 border border-[#0A0A0A]/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* 3-Column Curated Runway Looks */}
                <div className="grid grid-cols-1 gap-8 md:grid-cols-3 lg:gap-10">
                  {activeSeason.looks.map((look) => (
                    <article
                      key={look.id}
                      onClick={() => setSelectedLook(look)}
                      data-cursor-label="检视单品"
                      className="group flex min-w-0 cursor-pointer flex-col"
                    >
                      {/* Top Hairline Plate Meta */}
                      <div className="mb-2.5 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/55">
                        <span className="font-medium text-[#0A0A0A]">
                          {look.lookNumber}
                        </span>
                        <span>{look.atelierCode}</span>
                      </div>

                      {/* 3:4 Portrait Look Frame */}
                      <div className="relative aspect-[3/4] w-full overflow-hidden border border-[#0A0A0A]/12 bg-[#F7F7F7]">
                        <img
                          src={look.image}
                          alt={`${look.titleZh} — ${look.lookNumber}`}
                          style={{ objectPosition: look.objectPosition }}
                          className={cn(
                            "h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]",
                            look.scaleClass
                          )}
                        />
                        <div className="pointer-events-none absolute right-3 top-3 border border-[#0A0A0A]/15 bg-[#FFFFFF]/90 px-2.5 py-1 text-[9px] uppercase tracking-[0.22em] text-[#0A0A0A] backdrop-blur-sm">
                          {look.fabricWeight}
                        </div>
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                          <div className="flex items-center justify-between bg-[#0A0A0A]/88 px-4 py-2.5 text-[10px] uppercase tracking-[0.22em] text-white">
                            <span>检视单品档案</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </div>
                        </div>
                      </div>

                      {/* Editorial Specs */}
                      <div className="mt-4 flex flex-1 flex-col justify-between gap-3 border-t border-[#0A0A0A]/12 pt-4">
                        <div>
                          <h3
                            style={COUTURE_SERIF_STYLE}
                            className="text-lg font-normal tracking-[0.03em] text-[#0A0A0A] transition-colors group-hover:text-[#0A0A0A]/70"
                          >
                            {look.titleZh}
                          </h3>
                          <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-[#0A0A0A]/45">
                            {look.titleEn}
                          </p>
                          <p className="mt-3 text-xs leading-[1.8] text-[#0A0A0A]/65">
                            {look.silhouetteNote}
                          </p>
                        </div>

                        <div className="space-y-1.5 border-t border-[#0A0A0A]/10 pt-3 text-[11px] text-[#0A0A0A]/75">
                          <div className="flex items-start justify-between gap-3">
                            <span className="shrink-0 text-[10px] uppercase tracking-[0.2em] text-[#0A0A0A]/45">
                              织物
                            </span>
                            <span className="text-right">
                              {look.fabricComposition}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span className="shrink-0 text-[10px] uppercase tracking-[0.2em] text-[#0A0A0A]/45">
                              工时
                            </span>
                            <span style={{ color: accent }}>
                              {look.tailoringHours}
                            </span>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* SECTION 3: ATELIER CRAFT & TEXTILE CHAPTER (GSAP Parallax + Scrub)*/}
      {/* ================================================================= */}
      {showAtelier && (
        <section
          id="fashion-atelier"
          className="relative w-full border-b border-[#0A0A0A]/12 bg-[#FFFFFF]"
        >
          {/* Full-Width Textile Parallax Band (/assets/templates/fashion-02.png) */}
          <div className="border-b border-[#0A0A0A]/12">
            <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/50 sm:px-8 lg:px-12">
              <span>CHAPTER 03 · ATELIER & TEXTILE ARCHIVE</span>
              <span className="hidden sm:inline">
                4:3 MACRO STUDY · COMO SILK &amp; MERINO
              </span>
            </div>

            <div
              ref={atelierParallaxWrapRef}
              className="relative h-[52vh] min-h-[340px] max-h-[680px] w-full overflow-hidden bg-[#111111]"
            >
              <img
                ref={atelierImgRef}
                src={assetPath("/assets/templates/fashion-02.png")}
                alt="素序高定工坊织物与手工立裁细节"
                className="h-full w-full object-cover object-center will-change-transform"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/65 via-[#0A0A0A]/10 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex max-w-[1400px] flex-col gap-2 px-5 pb-7 text-white sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:pb-10 lg:px-12">
                <div>
                  <span className="block text-[10px] uppercase tracking-[0.22em] text-white/75">
                    TEXTILE STUDY · PLATE 02
                  </span>
                  <p
                    style={COUTURE_SERIF_STYLE}
                    className="mt-1 text-xl font-normal tracking-[0.05em] sm:text-3xl"
                  >
                    一万两千针的静默秩序
                  </p>
                </div>
                <span className="text-[10px] uppercase tracking-[0.22em] text-white/75">
                  PARIS · MILAN · SHANGHAI
                </span>
              </div>
            </div>
          </div>

          {/* Poetic Craftsmanship Manifesto (CjkSplitText scroll-scrub) */}
          <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="min-w-0 lg:col-span-3">
                <span className="block text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                  ATELIER MANIFESTO
                </span>
                <p className="mt-2 text-xs tracking-[0.14em] text-[#0A0A0A]">
                  工坊工艺宣言
                </p>
                <div
                  className="mt-5 h-[1.5px] w-10"
                  style={{ backgroundColor: accent }}
                />
                <p className="mt-5 text-[11px] leading-[1.85] text-[#0A0A0A]/55">
                  向下滚动页面，逐句阅览素序高定关于比例、立裁与织物重力的工坊守则。
                </p>
              </div>

              <div className="min-w-0 lg:col-span-9">
                <CjkSplitText
                  as="p"
                  text={FASHION_ATELIER_MANIFESTO}
                  mode="scroll-scrub"
                  granularity="word"
                  scrollStart="top 82%"
                  scrollEnd="bottom 42%"
                  scrubHighlightColor={accent}
                  className="text-xl font-light leading-[1.95] tracking-[0.03em] text-[#0A0A0A] sm:text-2xl lg:text-[30px] lg:leading-[1.85]"
                />
              </div>
            </div>

            {/* 3-Column Craftsmanship Pillars */}
            <div className="mt-16 grid grid-cols-1 border-t border-[#0A0A0A]/12 md:grid-cols-3">
              {FASHION_ATELIER_PILLARS.map((pillar, idx) => (
                <div
                  key={pillar.index}
                  data-fashion-fade
                  className={cn(
                    "min-w-0 py-8 md:py-10",
                    idx > 0 &&
                      "border-t border-[#0A0A0A]/12 md:border-t-0 md:border-l md:pl-8 lg:pl-10",
                    idx < FASHION_ATELIER_PILLARS.length - 1 &&
                      "md:pr-8 lg:pr-10"
                  )}
                >
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em]">
                    <span className="text-[#0A0A0A]/45">
                      {pillar.index} / {pillar.titleEn}
                    </span>
                    <span style={{ color: accent }} className="font-medium">
                      {pillar.metric}
                    </span>
                  </div>
                  <h3
                    style={COUTURE_SERIF_STYLE}
                    className="mt-4 text-xl font-normal tracking-[0.04em] text-[#0A0A0A]"
                  >
                    {pillar.titleZh}
                  </h3>
                  <p className="mt-3 text-xs leading-[1.9] text-[#0A0A0A]/65">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* SECTION 4: PRIVATE TRUNK-SHOW & SALON APPOINTMENT + FOOTER        */}
      {/* ================================================================= */}
      {showCta && (
        <section id="fashion-cta" className="relative w-full bg-[#FFFFFF]">
          <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
              {/* Left Salon Invitation & Cities */}
              <div data-fashion-fade className="min-w-0 space-y-8 lg:col-span-5">
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/50">
                    <span>CHAPTER 04</span>
                    <span className="h-px w-6 bg-[#0A0A0A]/25" />
                    <span>PRIVATE SALON &amp; TRUNK SHOW</span>
                  </div>
                  <h2
                    style={COUTURE_SERIF_STYLE}
                    className="text-3xl font-normal leading-tight tracking-[0.04em] text-[#0A0A0A] sm:text-4xl"
                  >
                    私人沙龙预览与
                    <br />
                    一对一量体试装
                  </h2>
                  <p className="pt-1 text-xs leading-[1.9] text-[#0A0A0A]/65">
                    每场 Trunk Show 仅开放 6 组私人预约席位。首席制版师将携本季秀场原型与科莫原厂面料样本册，为您呈现完整的静默试装体验。
                  </p>
                </div>

                {/* Interactive City Selector */}
                <div className="space-y-2.5">
                  <span className="block text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                    SELECT SALON LOCATION
                  </span>
                  <div className="divide-y divide-[#0A0A0A]/12 border border-[#0A0A0A]/15">
                    {FASHION_SALON_CITIES.map((city) => {
                      const active = city.id === selectedCity.id;
                      return (
                        <button
                          key={city.id}
                          type="button"
                          onClick={() => {
                            setSelectedCityId(city.id);
                            setAppointmentSubmitted(false);
                          }}
                          className={cn(
                            "flex w-full items-start justify-between gap-4 px-4 py-3.5 text-left transition-colors",
                            active
                              ? "bg-[#0A0A0A] text-white"
                              : "bg-[#FFFFFF] text-[#0A0A0A] hover:bg-[#0A0A0A]/[0.03]"
                          )}
                        >
                          <div className="min-w-0">
                            <span className="block text-xs font-medium tracking-[0.08em]">
                              {city.cityZh}
                            </span>
                            <span
                              className={cn(
                                "mt-1 block text-[11px]",
                                active ? "text-white/70" : "text-[#0A0A0A]/55"
                              )}
                            >
                              {city.address}
                            </span>
                          </div>
                          <span
                            className={cn(
                              "shrink-0 text-[10px] uppercase tracking-[0.18em]",
                              active ? "text-white/85" : "text-[#0A0A0A]/50"
                            )}
                          >
                            {city.dates}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Private Appointment Dossier Form */}
              <div data-fashion-fade className="min-w-0 lg:col-span-7">
                <div className="border border-[#0A0A0A]/15 bg-[#FAFAFA] p-6 sm:p-10">
                  <div className="mb-8 flex flex-wrap items-center justify-between gap-2 border-b border-[#0A0A0A]/12 pb-4">
                    <span className="text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/55">
                      PRIVATE APPOINTMENT DOSSIER
                    </span>
                    <span
                      className="text-[10px] uppercase tracking-[0.22em]"
                      style={{ color: accent }}
                    >
                      {selectedCity.cityEn}
                    </span>
                  </div>

                  {appointmentSubmitted ? (
                    <div className="space-y-6 py-6">
                      <div
                        className="inline-flex h-10 w-10 items-center justify-center text-white"
                        style={{ backgroundColor: accent }}
                      >
                        <Check className="h-5 w-5" />
                      </div>
                      <div className="space-y-2">
                        <p className="text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/50">
                          RESERVATION CONFIRMED · AV-2026-SLN
                        </p>
                        <h3
                          style={COUTURE_SERIF_STYLE}
                          className="text-2xl font-normal text-[#0A0A0A]"
                        >
                          已为您预留 {selectedCity.cityZh} 私人席位
                        </h3>
                        <p className="text-xs leading-[1.9] text-[#0A0A0A]/65">
                          尊敬的 {guestName}，我们的私人高定顾问将在 2 小时内通过{" "}
                          <span className="text-[#0A0A0A]">{guestContact}</span>{" "}
                          与您确认具体试装时段及专属面料样本清单。
                          {requestedLookCode
                            ? ` 已同步备注重点预览单品：${requestedLookCode}。`
                            : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAppointmentSubmitted(false);
                          setGuestName("");
                          setGuestContact("");
                        }}
                        className="border border-[#0A0A0A]/25 px-5 py-2.5 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A] transition-colors hover:border-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
                      >
                        修改预约信息
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleAppointmentSubmit}
                      className="space-y-6"
                    >
                      {requestedLookCode && (
                        <div className="flex items-center justify-between gap-3 border border-[#0A0A0A]/15 bg-white px-4 py-3 text-xs">
                          <div className="min-w-0">
                            <span className="block text-[9px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                              SELECTED ARCHIVE LOOK
                            </span>
                            <span className="mt-0.5 block truncate font-medium text-[#0A0A0A]">
                              {requestedLookCode}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setRequestedLookCode("")}
                            aria-label="清除已选单品"
                            className="shrink-0 p-1 text-[#0A0A0A]/50 hover:text-[#0A0A0A]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        <label className="block space-y-2">
                          <span className="block text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/55">
                            GUEST NAME / 贵宾称谓 *
                          </span>
                          <input
                            type="text"
                            required
                            value={guestName}
                            onChange={(e) => setGuestName(e.target.value)}
                            placeholder="例如：沈清女士 / 林先生"
                            className="w-full border-b border-[#0A0A0A]/25 bg-transparent py-2.5 text-sm text-[#0A0A0A] placeholder:text-[#0A0A0A]/30 focus:border-[#0A0A0A] focus:outline-none"
                          />
                        </label>

                        <label className="block space-y-2">
                          <span className="block text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/55">
                            CONTACT / 电话或邮箱 *
                          </span>
                          <input
                            type="text"
                            required
                            value={guestContact}
                            onChange={(e) => setGuestContact(e.target.value)}
                            placeholder="手机号码或私人邮箱"
                            className="w-full border-b border-[#0A0A0A]/25 bg-transparent py-2.5 text-sm text-[#0A0A0A] placeholder:text-[#0A0A0A]/30 focus:border-[#0A0A0A] focus:outline-none"
                          />
                        </label>
                      </div>

                      <div className="flex flex-col gap-4 border-t border-[#0A0A0A]/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-[11px] leading-relaxed text-[#0A0A0A]/55">
                          已选沙龙：
                          <span className="text-[#0A0A0A]">
                            {selectedCity.cityZh}
                          </span>
                        </p>
                        <MagneticCoutureButton
                          type="submit"
                          accent={accent}
                          cursorLabel="确认预约"
                          className="w-full sm:w-auto"
                        >
                          <span>{mergedConfig.ctaText}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </MagneticCoutureButton>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Minimalist Couture Footer */}
          <footer className="border-t border-[#0A0A0A]/12 bg-[#FFFFFF]">
            <div className="mx-auto max-w-[1400px] px-5 py-10 sm:px-8 lg:px-12">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#0A0A0A]">
                    {mergedConfig.brandName}
                  </p>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                    © 2026 {brandEn} · HAUTE COUTURE ARCHIVE · ALL RIGHTS
                    RESERVED
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-6 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/55">
                  <span>PARIS · SHANGHAI · MILAN</span>
                  <button
                    type="button"
                    onClick={scrollToTop}
                    className="inline-flex items-center gap-1.5 text-[#0A0A0A] transition-opacity hover:opacity-70"
                  >
                    <span>BACK TO TOP</span>
                    <ArrowUp className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          </footer>
        </section>
      )}

      {/* ================================================================= */}
      {/* LOOK DETAIL DRAWER / MODAL (Motion AnimatePresence)               */}
      {/* ================================================================= */}
      <AnimatePresence>
        {selectedLook && (
          <motion.div
            key="fashion-look-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setSelectedLook(null)}
            className="fixed inset-0 z-50 flex justify-end bg-[#0A0A0A]/55 backdrop-blur-[3px]"
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={`${selectedLook.titleZh} 单品档案`}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{
                duration: 0.42 / speed,
                ease: [0.16, 1, 0.3, 1],
              }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              className="flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-[#FFFFFF] text-[#0A0A0A] shadow-2xl"
            >
              {/* Drawer Sticky Top Bar */}
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#0A0A0A]/12 bg-[#FFFFFF]/95 px-5 py-4 backdrop-blur-md sm:px-8">
                <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.22em]">
                  <span className="font-medium text-[#0A0A0A]">
                    {selectedLook.lookNumber}
                  </span>
                  <span className="text-[#0A0A0A]/35">/</span>
                  <span style={{ color: accent }}>
                    {selectedLook.atelierCode}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStepLook(-1)}
                    aria-label="上一套秀场造型"
                    className="inline-flex h-8 w-8 items-center justify-center border border-[#0A0A0A]/15 text-[#0A0A0A] transition-colors hover:bg-[#0A0A0A] hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepLook(1)}
                    aria-label="下一套秀场造型"
                    className="inline-flex h-8 w-8 items-center justify-center border border-[#0A0A0A]/15 text-[#0A0A0A] transition-colors hover:bg-[#0A0A0A] hover:text-white"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLook(null)}
                    aria-label="关闭单品档案"
                    className="ml-2 inline-flex h-8 w-8 items-center justify-center border border-[#0A0A0A] bg-[#0A0A0A] text-white transition-opacity hover:opacity-80"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 px-5 py-6 sm:px-8 sm:py-8">
                <div className="grid grid-cols-1 gap-7 sm:grid-cols-12">
                  {/* Left Portrait Plate */}
                  <div className="sm:col-span-5">
                    <div className="aspect-[3/4] w-full overflow-hidden border border-[#0A0A0A]/12 bg-[#F7F7F7]">
                      <img
                        src={selectedLook.image}
                        alt={selectedLook.titleZh}
                        style={{ objectPosition: selectedLook.objectPosition }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="mt-2.5 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                      {selectedLook.edition}
                    </p>
                  </div>

                  {/* Right Technical Atelier Specs */}
                  <div className="flex flex-col justify-between gap-6 sm:col-span-7">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                        {selectedLook.titleEn}
                      </p>
                      <h3
                        style={COUTURE_SERIF_STYLE}
                        className="mt-1.5 text-2xl font-normal tracking-[0.04em] text-[#0A0A0A]"
                      >
                        {selectedLook.titleZh}
                      </h3>
                      <p className="mt-3 text-xs leading-[1.9] text-[#0A0A0A]/70">
                        {selectedLook.silhouetteNote}
                      </p>
                    </div>

                    {/* 4 Couture Key Metrics */}
                    <div className="grid grid-cols-1 gap-3 border-y border-[#0A0A0A]/12 py-4 text-xs">
                      <div className="flex items-start gap-3">
                        <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0A0A0A]/50" />
                        <div className="min-w-0">
                          <span className="block text-[9px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                            FABRIC COMPOSITION &amp; WEIGHT / 面料与克重
                          </span>
                          <span className="mt-0.5 block text-[#0A0A0A]">
                            {selectedLook.fabricComposition} ·{" "}
                            <strong style={{ color: accent }}>
                              {selectedLook.fabricWeight}
                            </strong>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0A0A0A]/50" />
                        <div className="min-w-0">
                          <span className="block text-[9px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                            TAILORING HOURS / 手工立裁工时
                          </span>
                          <span className="mt-0.5 block text-[#0A0A0A]">
                            {selectedLook.tailoringHours}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0A0A0A]/50" />
                        <div className="min-w-0">
                          <span className="block text-[9px] uppercase tracking-[0.22em] text-[#0A0A0A]/45">
                            ATELIER PROVENANCE / 工坊溯源
                          </span>
                          <span className="mt-0.5 block text-[#0A0A0A]">
                            {selectedLook.provenance}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Craft Construction Notes */}
                <div className="mt-8 border-t border-[#0A0A0A]/12 pt-6">
                  <div className="mb-4 flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[#0A0A0A]/55">
                    <Scissors className="h-3.5 w-3.5" />
                    <span>CONSTRUCTION NOTES · 工艺细部记录</span>
                  </div>
                  <ul className="space-y-3">
                    {selectedLook.craftDetails.map((detail, index) => (
                      <li
                        key={detail}
                        className="flex items-start gap-3 text-xs leading-[1.85] text-[#0A0A0A]/75"
                      >
                        <span
                          className="mt-0.5 text-[10px] font-medium tracking-[0.2em]"
                          style={{ color: accent }}
                        >
                          0{index + 1}
                        </span>
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Drawer Footer CTA */}
                <div className="mt-8 flex flex-col gap-3 border-t border-[#0A0A0A]/12 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2 text-[11px] text-[#0A0A0A]/60">
                    <Sparkles
                      className="h-3.5 w-3.5"
                      style={{ color: accent }}
                    />
                    <span>支持上海 / 北京 / 巴黎沙龙一对一调样试穿</span>
                  </div>
                  <MagneticCoutureButton
                    accent={accent}
                    onClick={() => handleRequestFittingForLook(selectedLook)}
                    className="w-full sm:w-auto"
                  >
                    <span>预约此单品试装</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </MagneticCoutureButton>
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
