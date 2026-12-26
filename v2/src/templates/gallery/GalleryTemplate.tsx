"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Calendar,
  Check,
  Clock,
  Headphones,
  MapPin,
  Maximize2,
  Minus,
  Pause,
  Play,
  Plus,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { CjkSplitText, type TemplateConfig } from "@/lib/motion";
import { cn, assetPath } from "@/lib/utils";
import {
  DEFAULT_GALLERY_CONFIG,
  GALLERY_CURATORIAL,
  GALLERY_EXHIBITION_META,
  GALLERY_FLOOR_TIMELINE,
  GALLERY_HALLS,
  GALLERY_RESERVATION_DATES,
  GALLERY_TICKET_TIERS,
  GALLERY_TIME_SLOTS,
  type GalleryHall,
  type GalleryPlate,
} from "./config";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface GalleryTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

const SWISS_SANS_STYLE: React.CSSProperties = {
  fontFamily:
    '"Helvetica Neue", "PingFang SC", "HarmonyOS Sans SC", "Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif',
};

const MUSEUM_SERIF_STYLE: React.CSSProperties = {
  fontFamily:
    '"Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, "Times New Roman", serif',
};

const WAVEFORM_WEIGHTS = [
  0.28, 0.54, 0.38, 0.78, 0.92, 0.46, 0.68, 0.85, 0.35, 0.62, 0.95, 0.72,
  0.42, 0.88, 0.64, 0.5, 0.82, 0.96, 0.58, 0.4, 0.74, 0.52, 0.34, 0.48,
];

function formatAudioClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function GalleryTemplate({
  config,
  embedded = false,
}: GalleryTemplateProps) {
  const mergedConfig = useMemo<TemplateConfig>(
    () => ({
      ...DEFAULT_GALLERY_CONFIG,
      ...config,
      enabledSections: {
        ...DEFAULT_GALLERY_CONFIG.enabledSections,
        ...(config?.enabledSections ?? {}),
      },
    }),
    [config]
  );

  const speed = Math.max(0.4, Math.min(mergedConfig.motionSpeed || 1, 2.5));
  const accent = mergedConfig.accentColor || DEFAULT_GALLERY_CONFIG.accentColor;

  const showHero = mergedConfig.enabledSections.hero !== false;
  const showHalls = mergedConfig.enabledSections.halls !== false;
  const showCuratorial = mergedConfig.enabledSections.curatorial !== false;
  const showCta = mergedConfig.enabledSections.cta !== false;

  const enabledKey = `${showHero}|${showHalls}|${showCuratorial}|${showCta}`;

  // GSAP-only DOM refs (never animated with Motion)
  const containerRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const heroFrameRef = useRef<HTMLDivElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const timelineLineRef = useRef<HTMLDivElement | null>(null);

  // Interactive exhibition state
  const [activeHallId, setActiveHallId] = useState<string>(GALLERY_HALLS[0].id);
  const [lightboxPlateId, setLightboxPlateId] = useState<string | null>(null);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);

  // Simulated Audio Guide state inside Lightbox
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioElapsedSec, setAudioElapsedSec] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);

  // Timed-ticket reservation state
  const [selectedDateId, setSelectedDateId] = useState(
    GALLERY_RESERVATION_DATES[0].id
  );
  const [selectedSlotId, setSelectedSlotId] = useState(
    GALLERY_TIME_SLOTS[1].id
  );
  const [selectedTierId, setSelectedTierId] = useState(
    GALLERY_TICKET_TIERS[0].id
  );
  const [visitorCount, setVisitorCount] = useState(2);
  const [reservationCode, setReservationCode] = useState<string | null>(null);

  const allPlates = useMemo<GalleryPlate[]>(
    () => GALLERY_HALLS.map((h) => h.plate),
    []
  );

  const activeHall: GalleryHall = useMemo(
    () =>
      GALLERY_HALLS.find((h) => h.id === activeHallId) ?? GALLERY_HALLS[0],
    [activeHallId]
  );

  const lightboxPlate: GalleryPlate | null = useMemo(
    () => allPlates.find((p) => p.id === lightboxPlateId) ?? null,
    [allPlates, lightboxPlateId]
  );

  const lightboxHall: GalleryHall | null = useMemo(
    () =>
      lightboxPlate
        ? GALLERY_HALLS.find((h) => h.id === lightboxPlate.hallId) ?? null
        : null,
    [lightboxPlate]
  );

  const selectedTier = useMemo(
    () =>
      GALLERY_TICKET_TIERS.find((t) => t.id === selectedTierId) ??
      GALLERY_TICKET_TIERS[0],
    [selectedTierId]
  );

  const selectedDate = useMemo(
    () =>
      GALLERY_RESERVATION_DATES.find((d) => d.id === selectedDateId) ??
      GALLERY_RESERVATION_DATES[0],
    [selectedDateId]
  );

  const selectedSlot = useMemo(
    () =>
      GALLERY_TIME_SLOTS.find((s) => s.id === selectedSlotId) ??
      GALLERY_TIME_SLOTS[0],
    [selectedSlotId]
  );

  const openLightbox = (plateId: string) => {
    setLightboxPlateId(plateId);
    setLightboxZoomed(false);
    setIsAudioPlaying(false);
    setAudioElapsedSec(0);
    setShowTranscript(false);
  };

  const closeLightbox = () => {
    setLightboxPlateId(null);
    setIsAudioPlaying(false);
    setAudioElapsedSec(0);
    setLightboxZoomed(false);
  };

  const stepLightbox = (delta: number) => {
    if (!lightboxPlateId) return;
    const idx = allPlates.findIndex((p) => p.id === lightboxPlateId);
    if (idx === -1) return;
    const nextIdx = (idx + delta + allPlates.length) % allPlates.length;
    const nextPlate = allPlates[nextIdx];
    setLightboxPlateId(nextPlate.id);
    setActiveHallId(nextPlate.hallId);
    setLightboxZoomed(false);
    setIsAudioPlaying(false);
    setAudioElapsedSec(0);
  };

  // Keyboard navigation for Lightbox
  useEffect(() => {
    if (!lightboxPlateId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") stepLightbox(1);
      if (e.key === "ArrowLeft") stepLightbox(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxPlateId]);

  // Simulated Audio Guide timer
  useEffect(() => {
    if (!isAudioPlaying || !lightboxPlate) return;
    const timer = window.setInterval(() => {
      setAudioElapsedSec((prev) => {
        if (prev + 1 >= lightboxPlate.audioDurationSec) {
          setIsAudioPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isAudioPlaying, lightboxPlate]);

  // GSAP scroll choreography — strictly isolated to plain HTML elements
  useGSAP(
    () => {
      const root = containerRef.current;
      if (!root) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Top curatorial reading hairline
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
              scrub: 0.25,
            },
          }
        );
      }

      if (prefersReduced) {
        gsap.set(
          root.querySelectorAll(
            "[data-gallery-fade], [data-gallery-timeline-item]"
          ),
          { opacity: 1, y: 0 }
        );
        if (timelineLineRef.current) {
          gsap.set(timelineLineRef.current, { scaleY: 1 });
        }
        return;
      }

      // Hero centerpiece subtle archival parallax
      if (showHero && heroFrameRef.current && heroImgRef.current) {
        gsap.fromTo(
          heroImgRef.current,
          { yPercent: -4, scale: 1.08 },
          {
            yPercent: 4,
            scale: 1.08,
            ease: "none",
            scrollTrigger: {
              trigger: heroFrameRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.65 / speed,
            },
          }
        );
      }

      // Swiss curatorial metadata & essay fade-ins
      const fadeNodes = root.querySelectorAll<HTMLElement>(
        "[data-gallery-fade]"
      );
      fadeNodes.forEach((node) => {
        gsap.fromTo(
          node,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85 / speed,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: node,
              start: "top 88%",
              once: true,
            },
          }
        );
      });

      // Exhibition Floor Timeline architectural hairline & stops
      if (showCuratorial && timelineLineRef.current) {
        gsap.fromTo(
          timelineLineRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            transformOrigin: "top center",
            scrollTrigger: {
              trigger: timelineLineRef.current.parentElement,
              start: "top 78%",
              end: "bottom 70%",
              scrub: 0.5 / speed,
            },
          }
        );
      }

      if (showCuratorial) {
        const stops = root.querySelectorAll<HTMLElement>(
          "[data-gallery-timeline-item]"
        );
        stops.forEach((stop, idx) => {
          gsap.fromTo(
            stop,
            { opacity: 0, y: 22 },
            {
              opacity: 1,
              y: 0,
              duration: 0.75 / speed,
              delay: (idx % 2) * (0.06 / speed),
              ease: "power3.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: stop,
                start: "top 88%",
                once: true,
              },
            }
          );
        });
      }
    },
    {
      scope: containerRef,
      dependencies: [speed, enabledKey],
      revertOnUpdate: true,
    }
  );

  const handleConfirmReservation = (e: React.FormEvent) => {
    e.preventDefault();
    const numericHash =
      ((selectedDateId.charCodeAt(selectedDateId.length - 1) * 37 +
        selectedSlotId.charCodeAt(0) * 19 +
        visitorCount * 113) %
        8999) +
      1000;
    setReservationCode(`KH-2026-${numericHash}`);
  };

  const scrollToSection = (id: string) => {
    const el = containerRef.current?.querySelector(`#${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const audioProgressRatio =
    lightboxPlate && lightboxPlate.audioDurationSec > 0
      ? audioElapsedSec / lightboxPlate.audioDurationSec
      : 0;

  return (
    <div
      ref={containerRef}
      style={SWISS_SANS_STYLE}
      className="relative min-h-screen w-full max-w-full overflow-x-clip bg-[#F7F7F5] text-[#111111] selection:bg-[#111111] selection:text-[#F7F7F5]"
    >
      {/* Top GSAP reading hairline */}
      <div
        className={cn(
          "left-0 right-0 z-40 h-[2px] bg-[#111111]/8 pointer-events-none",
          embedded ? "sticky top-0" : "fixed top-0"
        )}
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left"
          style={{ backgroundColor: accent }}
        />
      </div>

      {/* Institutional Museum Header */}
      <header
        className={cn(
          "z-30 w-full border-b border-[#111111]/10 bg-[#F7F7F5]/92 backdrop-blur-md",
          embedded ? "sticky top-[2px]" : "sticky top-[2px]"
        )}
      >
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-4 py-3.5 sm:px-8 lg:px-12">
          {/* Brand */}
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="inline-block h-2.5 w-2.5 shrink-0"
              style={{ backgroundColor: accent }}
              aria-hidden="true"
            />
            <span className="truncate text-xs font-semibold tracking-[0.18em] uppercase text-[#111111] sm:text-sm">
              {mergedConfig.brandName}
            </span>
          </div>

          {/* Swiss Section Nav */}
          <nav
            aria-label="展览导览导航"
            className="hidden items-center gap-7 text-xs tracking-[0.12em] text-[#111111]/70 md:flex"
          >
            {showHero && (
              <button
                type="button"
                onClick={() => scrollToSection("gallery-hero")}
                className="transition-colors hover:text-[#111111] cursor-pointer"
              >
                00 序幕
              </button>
            )}
            {showHalls && (
              <button
                type="button"
                onClick={() => scrollToSection("gallery-halls")}
                className="transition-colors hover:text-[#111111] cursor-pointer"
              >
                01 三厅导览
              </button>
            )}
            {showCuratorial && (
              <button
                type="button"
                onClick={() => scrollToSection("gallery-curatorial")}
                className="transition-colors hover:text-[#111111] cursor-pointer"
              >
                02 策展前言
              </button>
            )}
            {showCta && (
              <button
                type="button"
                onClick={() => scrollToSection("gallery-cta")}
                className="transition-colors hover:text-[#111111] cursor-pointer"
              >
                03 分时预约
              </button>
            )}
          </nav>

          {/* Right Status + Quick Reserve */}
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <span className="hidden font-mono text-[11px] tracking-[0.14em] text-[#111111]/55 xl:inline">
              TUE–SUN 10:00–19:00
            </span>
            {showCta && (
              <button
                type="button"
                onClick={() => scrollToSection("gallery-cta")}
                style={{ backgroundColor: accent }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[11px] font-medium tracking-[0.12em] text-white transition-opacity hover:opacity-90 sm:px-4 sm:text-xs cursor-pointer"
              >
                <span>预约观展</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="w-full">
        {/* ================================================================
            SECTION 1: HERO — Curatorial Exhibition Cover
        ================================================================ */}
        {showHero && (
          <section
            id="gallery-hero"
            className="relative border-b border-[#111111]/10"
          >
            <div className="mx-auto max-w-[1380px] px-4 pt-10 pb-16 sm:px-8 sm:pt-14 sm:pb-24 lg:px-12 lg:pt-20 lg:pb-28">
              {/* Top Swiss Curatorial Metadata Strip */}
              <div
                data-gallery-fade
                className="mb-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-[#111111]/12 pb-4 font-mono text-[11px] tracking-[0.14em] uppercase text-[#111111]/65 sm:mb-14"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-block h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: accent }}
                  />
                  <span>{GALLERY_EXHIBITION_META.exhibitionNo}</span>
                </div>
                <div className="text-[#111111]">
                  {GALLERY_EXHIBITION_META.datesAndVenue}
                </div>
                <div className="hidden sm:block">
                  HALL I — III · WEST BUND SHANGHAI
                </div>
              </div>

              {/* Asymmetric Swiss Curatorial Grid */}
              <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-10">
                {/* Left Curatorial Typography Column */}
                <div className="min-w-0 lg:col-span-6 lg:pr-6">
                  <p
                    data-gallery-fade
                    className="mb-5 font-mono text-[11px] font-medium tracking-[0.2em] uppercase"
                    style={{ color: accent }}
                  >
                    SPECIAL EXHIBITION · 年度冬季特展
                  </p>

                  <CjkSplitText
                    text={mergedConfig.heroTitle}
                    as="h1"
                    mode="mask-lines"
                    duration={0.95 / speed}
                    stagger={0.045 / speed}
                    className="text-[clamp(2.25rem,5.4vw,4.6rem)] font-medium leading-[1.12] tracking-[-0.03em] text-[#111111]"
                  />

                  <p
                    data-gallery-fade
                    className="mt-7 max-w-xl text-sm leading-[1.9] text-[#111111]/72 sm:text-base"
                  >
                    {mergedConfig.heroSubtitle}
                  </p>

                  {/* Exhibition Metadata Table */}
                  <div
                    data-gallery-fade
                    className="mt-10 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[#111111]/12 pt-6 sm:grid-cols-3"
                  >
                    <div>
                      <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#111111]/45">
                        EXHIBITION DATES
                      </div>
                      <div className="mt-1.5 text-xs font-medium text-[#111111] sm:text-sm">
                        2026.11.01 — 2027.03.15
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#111111]/45">
                        VENUE
                      </div>
                      <div className="mt-1.5 text-xs font-medium text-[#111111] sm:text-sm">
                        上海西岸 · 白盒美术馆
                      </div>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#111111]/45">
                        CURATED BY
                      </div>
                      <div className="mt-1.5 text-xs font-medium text-[#111111] sm:text-sm">
                        周景行 · Elena Lindqvist
                      </div>
                    </div>
                  </div>

                  {/* Hero Actions */}
                  <div
                    data-gallery-fade
                    className="mt-9 flex flex-wrap items-center gap-3.5"
                  >
                    {showHalls && (
                      <button
                        type="button"
                        onClick={() => scrollToSection("gallery-halls")}
                        style={{ backgroundColor: accent }}
                        className="inline-flex items-center gap-2.5 px-6 py-3.5 text-xs font-medium tracking-[0.14em] text-white transition-opacity hover:opacity-90 cursor-pointer"
                      >
                        <span>进入三厅展品导览</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openLightbox(GALLERY_HALLS[0].plate.id)}
                      className="inline-flex items-center gap-2 border border-[#111111]/20 bg-white px-5 py-3.5 text-xs font-medium tracking-[0.12em] text-[#111111] transition-colors hover:border-[#111111] cursor-pointer"
                    >
                      <Headphones className="h-3.5 w-3.5" />
                      <span>收听首件语音导览 02:18</span>
                    </button>
                  </div>
                </div>

                {/* Right Framed Centerpiece Plate */}
                <div className="min-w-0 lg:col-span-6">
                  <div
                    ref={heroFrameRef}
                    data-cursor-label="进入展品"
                    onClick={() => openLightbox(GALLERY_HALLS[0].plate.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openLightbox(GALLERY_HALLS[0].plate.id);
                      }
                    }}
                    aria-label="查看主展品：静默的柱体（第七号变奏）"
                    className="group cursor-pointer"
                  >
                    {/* Physical 14px White Museum Frame Matting */}
                    <div className="relative overflow-hidden border-[14px] border-white bg-[#EAEAE6] shadow-[0_24px_60px_rgba(0,0,0,0.08)]">
                      <div className="relative aspect-[4/3] w-full overflow-hidden">
                        <img
                          ref={heroImgRef}
                          src={assetPath("/assets/templates/gallery-01.png")}
                          alt={GALLERY_HALLS[0].plate.imageAlt}
                          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                        />
                        <div className="pointer-events-none absolute right-3 bottom-3 flex items-center gap-1.5 bg-white/92 px-2.5 py-1.5 font-mono text-[10px] tracking-[0.14em] text-[#111111] opacity-90 shadow-sm transition-opacity group-hover:opacity-100">
                          <Maximize2 className="h-3 w-3" />
                          <span>LIGHTBOX</span>
                        </div>
                      </div>
                    </div>

                    {/* Museum Wall Placard under Centerpiece */}
                    <div
                      data-gallery-fade
                      className="mt-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5 border-t border-[#111111]/10 pt-3.5"
                    >
                      <div className="flex items-baseline gap-3">
                        <span
                          className="font-mono text-[11px] font-semibold tracking-[0.16em]"
                          style={{ color: accent }}
                        >
                          {GALLERY_HALLS[0].plate.catalogCode}
                        </span>
                        <span className="text-sm font-medium text-[#111111]">
                          {GALLERY_HALLS[0].plate.titleZh}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] tracking-[0.1em] text-[#111111]/55">
                        {GALLERY_HALLS[0].plate.artist} ·{" "}
                        {GALLERY_HALLS[0].plate.year}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            SECTION 2: HALLS — Interactive 3-Hall Exhibition Guide
        ================================================================ */}
        {showHalls && (
          <section
            id="gallery-halls"
            className="border-b border-[#111111]/10 bg-[#F7F7F5]"
          >
            <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
              {/* Section Heading */}
              <div
                data-gallery-fade
                className="flex flex-col justify-between gap-6 border-b border-[#111111]/12 pb-8 lg:flex-row lg:items-end"
              >
                <div>
                  <p
                    className="font-mono text-[11px] font-medium tracking-[0.2em] uppercase"
                    style={{ color: accent }}
                  >
                    01 / EXHIBITION GUIDE · 展厅分馆导览
                  </p>
                  <h2 className="mt-3 text-2xl font-medium tracking-[-0.02em] text-[#111111] sm:text-4xl">
                    三座白盒展厅，三种光的尺度
                  </h2>
                </div>
                <p className="max-w-md text-xs leading-[1.85] text-[#111111]/65 sm:text-sm">
                  点击切换展厅查看空间声光参数与代表图版；轻触任意装裱展品即可进入策展灯箱，并收听策展人原声语音导览。
                </p>
              </div>

              {/* Interactive 3-Hall Switcher using Motion layoutId */}
              <div
                role="tablist"
                aria-label="三厅导览切换"
                className="mt-8 flex flex-wrap items-center gap-2 border-b border-[#111111]/10 pb-6 sm:gap-3"
              >
                {GALLERY_HALLS.map((hall) => {
                  const isActive = hall.id === activeHall.id;
                  return (
                    <button
                      key={hall.id}
                      role="tab"
                      aria-selected={isActive}
                      type="button"
                      onClick={() => setActiveHallId(hall.id)}
                      className={cn(
                        "relative px-4 py-3 text-left text-xs font-medium tracking-[0.08em] transition-colors sm:px-6 sm:py-3.5 sm:text-sm cursor-pointer",
                        isActive
                          ? "text-white"
                          : "text-[#111111]/70 hover:text-[#111111] bg-white/70 border border-[#111111]/10"
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="gallery-hall-indicator"
                          transition={{
                            type: "spring",
                            stiffness: 380 * speed,
                            damping: 34,
                          }}
                          style={{ backgroundColor: accent }}
                          className="absolute inset-0 z-0"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-2.5">
                        <span className="font-mono text-[10px] opacity-75">
                          {hall.index}
                        </span>
                        <span>{hall.tabLabel}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Hall Exhibition Stage (Motion AnimatePresence) */}
              <div className="mt-10 sm:mt-14">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeHall.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{
                      duration: 0.42 / speed,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12"
                  >
                    {/* Left: Framed Exhibition Plate */}
                    <div className="min-w-0 lg:col-span-7">
                      <div
                        data-cursor-label="进入展品"
                        onClick={() => openLightbox(activeHall.plate.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            openLightbox(activeHall.plate.id);
                          }
                        }}
                        aria-label={`打开灯箱查看 ${activeHall.plate.titleZh}`}
                        className="group cursor-pointer"
                      >
                        <div className="relative overflow-hidden border-[14px] border-white bg-[#EAEAE6] shadow-[0_24px_60px_rgba(0,0,0,0.08)]">
                          <div className="relative aspect-[4/3] w-full overflow-hidden">
                            <img
                              src={activeHall.plate.image}
                              alt={activeHall.plate.imageAlt}
                              style={{
                                objectPosition: activeHall.plate.objectPosition,
                              }}
                              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                            />
                            <div className="pointer-events-none absolute top-3.5 left-3.5 bg-white/94 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#111111]">
                              {activeHall.plate.catalogCode}
                            </div>
                            <div className="pointer-events-none absolute right-3.5 bottom-3.5 flex items-center gap-1.5 bg-[#111111]/88 px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] text-white">
                              <Maximize2 className="h-3 w-3" />
                              <span>点击进入策展灯箱</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Spatial Environment Telemetry Row */}
                      <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#111111]/10 pt-5 sm:grid-cols-4">
                        <div>
                          <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#111111]/45">
                            LOCATION
                          </div>
                          <div className="mt-1 text-xs font-medium text-[#111111]">
                            {activeHall.floor} · {activeHall.area}
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#111111]/45">
                            CEILING
                          </div>
                          <div className="mt-1 text-xs font-medium text-[#111111]">
                            {activeHall.ceilingHeight}
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#111111]/45">
                            ILLUMINANCE
                          </div>
                          <div className="mt-1 text-xs font-medium text-[#111111]">
                            {activeHall.illuminance}
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#111111]/45">
                            ACOUSTICS
                          </div>
                          <div className="mt-1 text-xs font-medium text-[#111111]">
                            {activeHall.acousticProfile}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right: Authentic Museum Wall Placard */}
                    <div className="min-w-0 lg:col-span-5">
                      <div className="border border-[#111111]/12 bg-white p-6 shadow-[0_12px_36px_rgba(0,0,0,0.03)] sm:p-8">
                        <div className="flex items-center justify-between gap-3 border-b border-[#111111]/10 pb-4">
                          <span
                            className="font-mono text-[11px] font-semibold tracking-[0.18em]"
                            style={{ color: accent }}
                          >
                            {activeHall.plate.catalogCode}
                          </span>
                          <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#111111]/50">
                            {activeHall.titleEn}
                          </span>
                        </div>

                        <div className="mt-6">
                          <h3 className="text-xl font-medium tracking-[-0.02em] text-[#111111] sm:text-2xl">
                            {activeHall.plate.titleZh}
                          </h3>
                          <p className="mt-1 font-mono text-xs tracking-[0.04em] text-[#111111]/55">
                            {activeHall.plate.titleEn}
                          </p>
                        </div>

                        {/* Artist / Medium / Dimensions Placard Fields */}
                        <dl className="mt-6 space-y-3.5 border-y border-[#111111]/10 py-5 text-xs">
                          <div className="grid grid-cols-12 gap-2">
                            <dt className="col-span-4 font-mono text-[10px] tracking-[0.14em] uppercase text-[#111111]/45">
                              ARTIST 艺术家
                            </dt>
                            <dd className="col-span-8 font-medium text-[#111111]">
                              {activeHall.plate.artist}
                              <span className="mt-0.5 block text-[11px] font-normal text-[#111111]/55">
                                {activeHall.plate.artistOrigin}
                              </span>
                            </dd>
                          </div>
                          <div className="grid grid-cols-12 gap-2">
                            <dt className="col-span-4 font-mono text-[10px] tracking-[0.14em] uppercase text-[#111111]/45">
                              YEAR 年代
                            </dt>
                            <dd className="col-span-8 font-mono text-[#111111]">
                              {activeHall.plate.year}
                            </dd>
                          </div>
                          <div className="grid grid-cols-12 gap-2">
                            <dt className="col-span-4 font-mono text-[10px] tracking-[0.14em] uppercase text-[#111111]/45">
                              MEDIUM 媒材
                            </dt>
                            <dd className="col-span-8 leading-relaxed text-[#111111]/85">
                              {activeHall.plate.medium}
                            </dd>
                          </div>
                          <div className="grid grid-cols-12 gap-2">
                            <dt className="col-span-4 font-mono text-[10px] tracking-[0.14em] uppercase text-[#111111]/45">
                              SIZE 尺寸
                            </dt>
                            <dd className="col-span-8 font-mono text-[#111111]">
                              {activeHall.plate.dimensions}
                            </dd>
                          </div>
                          <div className="grid grid-cols-12 gap-2">
                            <dt className="col-span-4 font-mono text-[10px] tracking-[0.14em] uppercase text-[#111111]/45">
                              CREDIT 藏品
                            </dt>
                            <dd className="col-span-8 text-[#111111]/75">
                              {activeHall.plate.collection}
                            </dd>
                          </div>
                        </dl>

                        <p className="mt-5 text-xs leading-[1.9] text-[#111111]/75 sm:text-[13px]">
                          {activeHall.plate.wallLabel}
                        </p>

                        {/* Open Lightbox + Audio Guide CTA */}
                        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
                          <button
                            type="button"
                            onClick={() => openLightbox(activeHall.plate.id)}
                            style={{ backgroundColor: accent }}
                            className="inline-flex flex-1 items-center justify-center gap-2 px-4 py-3 text-xs font-medium tracking-[0.1em] text-white transition-opacity hover:opacity-90 cursor-pointer"
                          >
                            <Headphones className="h-3.5 w-3.5" />
                            <span>
                              收听策展语音导览 {activeHall.plate.audioDuration}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openLightbox(activeHall.plate.id)}
                            className="inline-flex items-center justify-center gap-1.5 border border-[#111111]/18 px-4 py-3 text-xs font-medium tracking-[0.1em] text-[#111111] transition-colors hover:border-[#111111] cursor-pointer"
                          >
                            <Maximize2 className="h-3.5 w-3.5" />
                            <span>灯箱赏析</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* 3-Plate Catalog Index Strip */}
              <div
                data-gallery-fade
                className="mt-12 grid grid-cols-1 gap-4 border-t border-[#111111]/10 pt-8 md:grid-cols-3"
              >
                {GALLERY_HALLS.map((hall) => {
                  const selected = hall.id === activeHall.id;
                  return (
                    <button
                      key={hall.id}
                      type="button"
                      data-cursor-label="进入展品"
                      onClick={() => setActiveHallId(hall.id)}
                      className={cn(
                        "group flex items-center gap-4 border p-3.5 text-left transition-colors cursor-pointer",
                        selected
                          ? "border-[#111111] bg-white"
                          : "border-[#111111]/10 bg-white/55 hover:border-[#111111]/35 hover:bg-white"
                      )}
                    >
                      <div className="h-16 w-20 shrink-0 overflow-hidden border-[4px] border-white bg-[#EAEAE6] shadow-sm">
                        <img
                          src={hall.plate.image}
                          alt={hall.plate.titleZh}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div
                          className="font-mono text-[10px] tracking-[0.14em]"
                          style={{
                            color: selected ? accent : "rgba(17,17,17,0.48)",
                          }}
                        >
                          {hall.plate.catalogCode}
                        </div>
                        <div className="mt-0.5 truncate text-xs font-medium text-[#111111] sm:text-sm">
                          {hall.plate.titleZh}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-[#111111]/55">
                          {hall.tabLabel} · {hall.plate.audioDuration}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            SECTION 3: CURATORIAL — Curator's Essay + Floor Timeline
        ================================================================ */}
        {showCuratorial && (
          <section
            id="gallery-curatorial"
            className="border-b border-[#111111]/10 bg-[#F2F2EE]"
          >
            <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
              {/* Part A: Serene Curator's Essay */}
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
                {/* Left Curatorial Index Column */}
                <div data-gallery-fade className="min-w-0 lg:col-span-4">
                  <p
                    className="font-mono text-[11px] font-medium tracking-[0.2em] uppercase"
                    style={{ color: accent }}
                  >
                    02 / {GALLERY_CURATORIAL.eyebrow}
                  </p>
                  <h2 className="mt-3 text-2xl font-medium tracking-[-0.02em] text-[#111111] sm:text-3xl">
                    {GALLERY_CURATORIAL.title}
                  </h2>

                  <div className="mt-8 space-y-4 border-t border-[#111111]/12 pt-6 text-xs text-[#111111]/68">
                    <div>
                      <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#111111]/45">
                        CHIEF CURATOR
                      </div>
                      <div className="mt-1 font-medium text-[#111111]">
                        {GALLERY_EXHIBITION_META.chiefCurator}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#111111]/45">
                        GUEST CURATOR
                      </div>
                      <div className="mt-1">
                        {GALLERY_EXHIBITION_META.coCurator}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#111111]/45">
                        CATALOGUE EDITION
                      </div>
                      <div className="mt-1 font-mono text-[11px]">
                        {GALLERY_EXHIBITION_META.catalogEdition}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Essay Body with CjkSplitText scroll-scrub */}
                <div className="min-w-0 lg:col-span-8">
                  <div className="border-l-2 pl-5 sm:pl-8" style={{ borderColor: accent }}>
                    <CjkSplitText
                      text={GALLERY_CURATORIAL.scrubQuote}
                      as="p"
                      mode="scroll-scrub"
                      granularity="grapheme"
                      scrollStart="top 82%"
                      scrollEnd="bottom 48%"
                      scrubHighlightColor="#111111"
                      className="text-xl leading-[1.75] font-normal tracking-[0.01em] text-[#111111]/25 sm:text-2xl lg:text-[1.75rem]"
                      segmentClassName="inline-block"
                    />
                  </div>

                  <div
                    style={MUSEUM_SERIF_STYLE}
                    className="mt-10 grid grid-cols-1 gap-6 text-sm leading-[2.05] text-[#111111]/78 sm:text-[15px] md:grid-cols-2"
                  >
                    {GALLERY_CURATORIAL.paragraphs.map((para, idx) => (
                      <p
                        key={idx}
                        data-gallery-fade
                        className={cn(idx === 2 && "md:col-span-2")}
                      >
                        {para}
                      </p>
                    ))}
                  </div>

                  <div
                    data-gallery-fade
                    className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#111111]/12 pt-5 text-xs text-[#111111]/60"
                  >
                    <span className="font-medium text-[#111111]">
                      {GALLERY_CURATORIAL.signature}
                    </span>
                    <span className="font-mono text-[11px] tracking-[0.12em]">
                      {GALLERY_CURATORIAL.dateLine}
                    </span>
                  </div>
                </div>
              </div>

              {/* Part B: Exhibition Floor Timeline (GSAP useGSAP scope) */}
              <div className="mt-20 border-t border-[#111111]/12 pt-14 sm:mt-24 sm:pt-16">
                <div
                  data-gallery-fade
                  className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
                >
                  <div>
                    <p
                      className="font-mono text-[11px] font-medium tracking-[0.2em] uppercase"
                      style={{ color: accent }}
                    >
                      SPATIAL SEQUENCE · 跨楼层观展动线
                    </p>
                    <h3 className="mt-2 text-xl font-medium tracking-[-0.02em] text-[#111111] sm:text-3xl">
                      从 1F 序厅至 3F 声场的空间时间轴
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] tracking-[0.14em] text-[#111111]/55">
                    TOTAL WALK · APPROX. 75 MIN
                  </span>
                </div>

                <div className="relative pl-6 sm:pl-10">
                  {/* Static subtle rail */}
                  <div
                    className="absolute top-2 bottom-2 left-1.5 w-px bg-[#111111]/12 sm:left-3"
                    aria-hidden="true"
                  />
                  {/* GSAP-scrubbed ultramarine progress hairline */}
                  <div
                    ref={timelineLineRef}
                    style={{ backgroundColor: accent }}
                    className="absolute top-2 bottom-2 left-1.5 w-[2px] origin-top sm:left-3"
                    aria-hidden="true"
                  />

                  <div className="space-y-6">
                    {GALLERY_FLOOR_TIMELINE.map((stop) => (
                      <div
                        key={stop.id}
                        data-gallery-timeline-item
                        className="relative border border-[#111111]/10 bg-[#F7F7F5] p-5 sm:p-7"
                      >
                        {/* Architectural Node Marker */}
                        <span
                          style={{ borderColor: accent }}
                          className="absolute top-7 -left-[23px] h-2.5 w-2.5 border-2 bg-[#F7F7F5] sm:-left-[33px]"
                          aria-hidden="true"
                        />

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-baseline">
                          <div className="flex items-baseline gap-3 lg:col-span-3">
                            <span
                              className="font-mono text-xs font-semibold tracking-[0.16em]"
                              style={{ color: accent }}
                            >
                              {stop.step}
                            </span>
                            <span className="font-mono text-xs font-medium text-[#111111]">
                              {stop.floor}
                            </span>
                          </div>

                          <div className="min-w-0 lg:col-span-5">
                            <div className="text-base font-medium text-[#111111]">
                              {stop.zone}
                            </div>
                            <div className="mt-0.5 font-mono text-[10px] tracking-[0.14em] uppercase text-[#111111]/45">
                              {stop.titleEn}
                            </div>
                            <p className="mt-2.5 text-xs leading-[1.85] text-[#111111]/70 sm:text-[13px]">
                              {stop.description}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-[#111111]/8 pt-3 font-mono text-[11px] text-[#111111]/60 lg:col-span-4 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 opacity-60" />
                              {stop.duration}
                            </span>
                            <span>{stop.lighting}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            SECTION 4: CTA — Timed-Ticket Reservation Bar + Museum Footer
        ================================================================ */}
        {showCta && (
          <section id="gallery-cta" className="bg-[#F7F7F5]">
            <div className="mx-auto max-w-[1380px] px-4 pt-16 pb-16 sm:px-8 sm:pt-24 sm:pb-20 lg:px-12">
              <div
                data-gallery-fade
                className="border border-[#111111]/14 bg-white p-6 shadow-[0_20px_50px_rgba(0,0,0,0.04)] sm:p-10 lg:p-12"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-[#111111]/10 pb-6 lg:flex-row lg:items-end">
                  <div>
                    <p
                      className="font-mono text-[11px] font-medium tracking-[0.2em] uppercase"
                      style={{ color: accent }}
                    >
                      03 / TIMED-ENTRY RESERVATION · 分时预约入场
                    </p>
                    <h2 className="mt-2.5 text-2xl font-medium tracking-[-0.02em] text-[#111111] sm:text-3xl">
                      为确保静谧观展体验，实行分时段限流预约
                    </h2>
                  </div>
                  <div className="font-mono text-xs text-[#111111]/60">
                    每时段限额 120 人 · 含免费语音导览
                  </div>
                </div>

                {reservationCode ? (
                  <div className="mt-8 border border-[#111111]/12 bg-[#F7F7F5] p-6 sm:p-8">
                    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                      <div>
                        <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em]" style={{ color: accent }}>
                          <Check className="h-4 w-4" />
                          <span>TIMED ENTRY CONFIRMED · 预约凭证已生成</span>
                        </div>
                        <div className="mt-3 font-mono text-2xl font-semibold tracking-[0.12em] text-[#111111] sm:text-3xl">
                          {reservationCode}
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#111111]/70 sm:text-sm">
                          {selectedDate.label}（{selectedDate.weekday}）{" "}
                          {selectedSlot.label} · {selectedTier.label} ×{" "}
                          {visitorCount} 位 · 合计 ¥
                          {selectedTier.price * visitorCount}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReservationCode(null)}
                        className="self-start border border-[#111111]/20 bg-white px-5 py-2.5 text-xs font-medium tracking-[0.12em] text-[#111111] transition-colors hover:border-[#111111] md:self-center cursor-pointer"
                      >
                        修改预约时段
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleConfirmReservation}
                    className="mt-8 space-y-7"
                  >
                    {/* Row 1: Date + Time Slot */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                      {/* Date Picker */}
                      <div className="min-w-0 lg:col-span-5">
                        <div className="mb-3 flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] uppercase text-[#111111]/55">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>SELECT DATE · 选择观展日期</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {GALLERY_RESERVATION_DATES.map((d) => {
                            const active = d.id === selectedDateId;
                            return (
                              <button
                                key={d.id}
                                type="button"
                                onClick={() => setSelectedDateId(d.id)}
                                style={
                                  active
                                    ? {
                                        borderColor: accent,
                                        backgroundColor: accent,
                                      }
                                    : undefined
                                }
                                className={cn(
                                  "border px-3 py-2.5 text-left transition-colors cursor-pointer",
                                  active
                                    ? "text-white"
                                    : "border-[#111111]/12 bg-[#F7F7F5] text-[#111111] hover:border-[#111111]/40"
                                )}
                              >
                                <div className="text-xs font-medium">
                                  {d.label}
                                </div>
                                <div
                                  className={cn(
                                    "mt-0.5 font-mono text-[10px]",
                                    active
                                      ? "text-white/80"
                                      : "text-[#111111]/50"
                                  )}
                                >
                                  {d.weekday}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Time Slot Picker */}
                      <div className="min-w-0 lg:col-span-7">
                        <div className="mb-3 flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] uppercase text-[#111111]/55">
                          <Clock className="h-3.5 w-3.5" />
                          <span>ENTRY SLOT · 选择入场时段</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {GALLERY_TIME_SLOTS.map((slot) => {
                            const active = slot.id === selectedSlotId;
                            return (
                              <button
                                key={slot.id}
                                type="button"
                                onClick={() => setSelectedSlotId(slot.id)}
                                style={
                                  active ? { borderColor: accent } : undefined
                                }
                                className={cn(
                                  "border px-3 py-2.5 text-left transition-colors cursor-pointer",
                                  active
                                    ? "bg-white text-[#111111] ring-1 ring-inset"
                                    : "border-[#111111]/12 bg-[#F7F7F5] text-[#111111]/80 hover:border-[#111111]/40"
                                )}
                              >
                                <div className="font-mono text-xs font-medium">
                                  {slot.label}
                                </div>
                                <div
                                  className="mt-0.5 text-[10px]"
                                  style={{
                                    color: active
                                      ? accent
                                      : "rgba(17,17,17,0.5)",
                                  }}
                                >
                                  {slot.status}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Row 2: Ticket Tier + Visitor Count + Submit Bar */}
                    <div className="grid grid-cols-1 items-end gap-6 border-t border-[#111111]/10 pt-6 lg:grid-cols-12">
                      <div className="min-w-0 lg:col-span-6">
                        <div className="mb-3 font-mono text-[10px] tracking-[0.16em] uppercase text-[#111111]/55">
                          TICKET TYPE · 票种选择
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          {GALLERY_TICKET_TIERS.map((tier) => {
                            const active = tier.id === selectedTierId;
                            return (
                              <button
                                key={tier.id}
                                type="button"
                                onClick={() => setSelectedTierId(tier.id)}
                                style={
                                  active ? { borderColor: accent } : undefined
                                }
                                className={cn(
                                  "border px-3.5 py-2.5 text-left transition-colors cursor-pointer",
                                  active
                                    ? "bg-white text-[#111111]"
                                    : "border-[#111111]/12 bg-[#F7F7F5] text-[#111111]/75 hover:border-[#111111]/35"
                                )}
                              >
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="text-xs font-medium">
                                    {tier.label}
                                  </span>
                                  <span
                                    className="font-mono text-xs font-semibold"
                                    style={{
                                      color: active ? accent : "#111111",
                                    }}
                                  >
                                    ¥{tier.price}
                                  </span>
                                </div>
                                <div className="mt-1 truncate text-[10px] text-[#111111]/50">
                                  {tier.sublabel}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Visitor Count */}
                      <div className="min-w-0 lg:col-span-2">
                        <div className="mb-3 font-mono text-[10px] tracking-[0.16em] uppercase text-[#111111]/55">
                          VISITORS · 人数
                        </div>
                        <div className="flex items-center justify-between border border-[#111111]/15 bg-[#F7F7F5] px-2.5 py-2">
                          <button
                            type="button"
                            aria-label="减少人数"
                            onClick={() =>
                              setVisitorCount((c) => Math.max(1, c - 1))
                            }
                            className="p-1 text-[#111111]/70 hover:text-[#111111] cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="font-mono text-sm font-medium text-[#111111]">
                            {visitorCount} 位
                          </span>
                          <button
                            type="button"
                            aria-label="增加人数"
                            onClick={() =>
                              setVisitorCount((c) => Math.min(6, c + 1))
                            }
                            className="p-1 text-[#111111]/70 hover:text-[#111111] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Total + CTA */}
                      <div className="min-w-0 lg:col-span-4">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#111111]/45">
                              ESTIMATED TOTAL
                            </div>
                            <div className="font-mono text-xl font-semibold text-[#111111]">
                              ¥{selectedTier.price * visitorCount}
                            </div>
                          </div>
                          <button
                            type="submit"
                            style={{ backgroundColor: accent }}
                            className="inline-flex flex-1 items-center justify-center gap-2 px-5 py-3.5 text-xs font-medium tracking-[0.14em] text-white transition-opacity hover:opacity-90 cursor-pointer"
                          >
                            <span>{mergedConfig.ctaText}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* Clean Institutional Footer */}
            <footer className="border-t border-[#111111]/12 bg-[#F2F2EE]">
              <div className="mx-auto max-w-[1380px] px-4 py-12 sm:px-8 lg:px-12">
                <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
                  <div className="md:col-span-5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="inline-block h-2.5 w-2.5"
                        style={{ backgroundColor: accent }}
                      />
                      <span className="text-xs font-semibold tracking-[0.18em] uppercase text-[#111111]">
                        {mergedConfig.brandName}
                      </span>
                    </div>
                    <p className="mt-4 max-w-sm text-xs leading-[1.9] text-[#111111]/65">
                      致力于当代极简雕塑、东方纸本水墨与空间声学艺术的常设典藏与国际策展研究。
                    </p>
                  </div>

                  <div className="md:col-span-4">
                    <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#111111]/45">
                      VISITOR INFORMATION · 参观信息
                    </div>
                    <ul className="mt-3 space-y-2 text-xs text-[#111111]/75">
                      <li className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-60" />
                        <span>{GALLERY_EXHIBITION_META.venueFull}</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-60" />
                        <span>{GALLERY_EXHIBITION_META.hours}</span>
                      </li>
                    </ul>
                  </div>

                  <div className="flex flex-col justify-between gap-4 md:col-span-3 md:items-end">
                    <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#111111]/50 md:text-right">
                      <div>PRESS@KUNSTHALLE-WB.ORG</div>
                      <div className="mt-1">+86 21 6428 2026</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        containerRef.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        })
                      }
                      className="inline-flex w-fit items-center gap-1.5 border border-[#111111]/18 bg-white px-3.5 py-2 font-mono text-[10px] tracking-[0.16em] uppercase text-[#111111] transition-colors hover:border-[#111111] cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3" />
                      <span>TOP</span>
                    </button>
                  </div>
                </div>

                <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#111111]/10 pt-5 font-mono text-[10px] tracking-[0.14em] text-[#111111]/45">
                  <span>
                    © 2026 {mergedConfig.brandName} · ALL RIGHTS RESERVED
                  </span>
                  <span>SWISS CURATORIAL ARCHIVE · CAT. 01–03 / 2026</span>
                </div>
              </div>
            </footer>
          </section>
        )}
      </main>

      {/* ================================================================
          INTERACTIVE CURATORIAL LIGHTBOX + SIMULATED AUDIO GUIDE WAVEFORM
      ================================================================ */}
      <AnimatePresence>
        {lightboxPlate && (
          <motion.div
            key="gallery-lightbox-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 / speed }}
            onClick={closeLightbox}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/72 p-3 backdrop-blur-sm sm:p-6"
          >
            <motion.div
              key={lightboxPlate.id}
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{
                duration: 0.34 / speed,
                ease: [0.16, 1, 0.3, 1],
              }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              role="dialog"
              aria-modal="true"
              aria-label={`策展灯箱：${lightboxPlate.titleZh}`}
              className="flex max-h-[92vh] w-full max-w-[1220px] flex-col overflow-hidden border border-[#111111]/15 bg-[#F7F7F5] text-[#111111] shadow-2xl"
            >
              {/* Lightbox Top Swiss Bar */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#111111]/12 bg-white px-4 py-3 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="font-mono text-[11px] font-semibold tracking-[0.16em]"
                    style={{ color: accent }}
                  >
                    {lightboxPlate.catalogCode}
                  </span>
                  {lightboxHall && (
                    <span className="hidden truncate text-xs text-[#111111]/60 sm:inline">
                      {lightboxHall.tabLabel} · {lightboxHall.floor}
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => stepLightbox(-1)}
                    aria-label="上一件展品"
                    className="inline-flex h-8 w-8 items-center justify-center border border-[#111111]/15 bg-[#F7F7F5] text-[#111111] transition-colors hover:border-[#111111] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepLightbox(1)}
                    aria-label="下一件展品"
                    className="inline-flex h-8 w-8 items-center justify-center border border-[#111111]/15 bg-[#F7F7F5] text-[#111111] transition-colors hover:border-[#111111] cursor-pointer"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxZoomed((z) => !z)}
                    aria-label={lightboxZoomed ? "还原画幅" : "放大细节"}
                    className="inline-flex h-8 items-center gap-1.5 border border-[#111111]/15 bg-[#F7F7F5] px-2.5 font-mono text-[10px] tracking-[0.1em] text-[#111111] transition-colors hover:border-[#111111] cursor-pointer"
                  >
                    {lightboxZoomed ? (
                      <>
                        <ZoomOut className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">100%</span>
                      </>
                    ) : (
                      <>
                        <ZoomIn className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">细节</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={closeLightbox}
                    aria-label="关闭灯箱"
                    className="inline-flex h-8 w-8 items-center justify-center border border-[#111111]/15 bg-[#111111] text-white transition-opacity hover:opacity-85 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Lightbox Body */}
              <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
                {/* Artwork Framed Stage */}
                <div className="flex items-center justify-center bg-[#EFEFEA] p-5 sm:p-8 lg:col-span-7 lg:p-10">
                  <div className="w-full max-w-[680px] overflow-hidden border-[14px] border-white bg-[#E5E5E0] shadow-[0_24px_60px_rgba(0,0,0,0.08)]">
                    <div className="relative aspect-[4/3] w-full overflow-hidden">
                      <img
                        src={lightboxPlate.image}
                        alt={lightboxPlate.imageAlt}
                        className={cn(
                          "h-full w-full object-cover transition-transform duration-700 ease-out",
                          lightboxZoomed ? "scale-[1.35]" : "scale-100"
                        )}
                      />
                    </div>
                  </div>
                </div>

                {/* Curatorial Placard + Simulated Audio Guide */}
                <div className="flex flex-col justify-between border-t border-[#111111]/10 bg-white p-5 sm:p-7 lg:col-span-5 lg:border-t-0 lg:border-l">
                  <div>
                    <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#111111]/50">
                      CURATORIAL WALL LABEL · 展品策展卡
                    </div>
                    <h3 className="mt-2 text-xl font-medium text-[#111111] sm:text-2xl">
                      {lightboxPlate.titleZh}
                    </h3>
                    <p className="mt-0.5 font-mono text-xs text-[#111111]/55">
                      {lightboxPlate.titleEn}
                    </p>

                    <div className="mt-5 space-y-2 border-y border-[#111111]/10 py-4 text-xs">
                      <div className="flex justify-between gap-4">
                        <span className="font-mono text-[10px] text-[#111111]/45">
                          ARTIST
                        </span>
                        <span className="text-right font-medium text-[#111111]">
                          {lightboxPlate.artist}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="font-mono text-[10px] text-[#111111]/45">
                          MEDIUM
                        </span>
                        <span className="text-right text-[#111111]/80">
                          {lightboxPlate.medium}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="font-mono text-[10px] text-[#111111]/45">
                          DIMENSIONS
                        </span>
                        <span className="text-right font-mono text-[#111111]">
                          {lightboxPlate.dimensions}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="font-mono text-[10px] text-[#111111]/45">
                          LIGHTING
                        </span>
                        <span className="text-right text-[#111111]/75">
                          {lightboxPlate.lightingSpec}
                        </span>
                      </div>
                    </div>

                    <p className="mt-4 text-xs leading-[1.9] text-[#111111]/75">
                      {lightboxPlate.wallLabel}
                    </p>
                  </div>

                  {/* Interactive Audio Guide Waveform Module */}
                  <div className="mt-6 border border-[#111111]/12 bg-[#F7F7F5] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setIsAudioPlaying((p) => !p)}
                        style={{ backgroundColor: accent }}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium tracking-[0.06em] text-white transition-opacity hover:opacity-90 cursor-pointer"
                      >
                        {isAudioPlaying ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isAudioPlaying
                            ? "暂停策展语音导览"
                            : `收听策展语音导览 ${lightboxPlate.audioDuration}`}
                        </span>
                      </button>

                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#111111]/65">
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>
                          {formatAudioClock(audioElapsedSec)} /{" "}
                          {lightboxPlate.audioDuration}
                        </span>
                      </span>
                    </div>

                    {/* Simulated Acoustic Waveform Bars (Motion-only) */}
                    <div
                      aria-hidden="true"
                      className="mt-4 flex h-10 items-center justify-between gap-[3px] px-0.5"
                    >
                      {WAVEFORM_WEIGHTS.map((weight, idx) => {
                        const barProgress = idx / WAVEFORM_WEIGHTS.length;
                        const isPassed = barProgress <= audioProgressRatio;
                        return (
                          <motion.span
                            key={idx}
                            animate={
                              isAudioPlaying
                                ? {
                                    scaleY: [
                                      Math.max(0.2, weight * 0.45),
                                      Math.min(1, weight * 1.05),
                                      Math.max(0.22, weight * 0.55),
                                    ],
                                  }
                                : { scaleY: Math.max(0.22, weight * 0.52) }
                            }
                            transition={
                              isAudioPlaying
                                ? {
                                    repeat: Infinity,
                                    duration:
                                      (0.65 + (idx % 5) * 0.14) / speed,
                                    ease: "easeInOut",
                                    delay: (idx % 4) * 0.06,
                                  }
                                : { duration: 0.25 }
                            }
                            style={{
                              backgroundColor:
                                isAudioPlaying || isPassed
                                  ? accent
                                  : "rgba(17,17,17,0.22)",
                            }}
                            className="h-full w-full origin-center rounded-[1px]"
                          />
                        );
                      })}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#111111]/60">
                      <span>{lightboxPlate.audioNarrator}</span>
                      <button
                        type="button"
                        onClick={() => setShowTranscript((v) => !v)}
                        className="font-mono text-[10px] underline underline-offset-4 hover:text-[#111111] cursor-pointer"
                      >
                        {showTranscript ? "收起导览文稿" : "展开导览文稿"}
                      </button>
                    </div>

                    {showTranscript && (
                      <p className="mt-3 border-t border-[#111111]/10 pt-3 text-[11px] leading-[1.85] text-[#111111]/72">
                        {lightboxPlate.audioTranscript}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
