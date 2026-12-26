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
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Aperture,
  Calendar,
  Check,
  Clapperboard,
  Expand,
  Film,
  MapPin,
  Play,
  Sparkles,
  Ticket,
  X,
} from "lucide-react";
import { CjkSplitText, type TemplateConfig } from "@/lib/motion";
import { cn, assetPath } from "@/lib/utils";
import {
  CAST_AND_CREW,
  CINEMATIC_ACTS,
  CINEMATIC_DIRECTOR_STATEMENT,
  DEFAULT_CINEMATIC_CONFIG,
  FESTIVAL_LAURELS,
  SCREENING_SESSIONS,
  type CinematicAct,
} from "./config";
import { FilmGrainShader } from "./FilmGrainShader";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface CinematicTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

interface MagneticCinemaButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
  cursorLabel?: string;
  strength?: number;
  ariaLabel?: string;
  type?: "button" | "submit";
}

/**
 * Pure Motion magnetic button (isolated from GSAP transforms).
 */
function MagneticCinemaButton({
  children,
  onClick,
  className,
  style,
  cursorLabel,
  strength = 0.24,
  ariaLabel,
  type = "button",
}: MagneticCinemaButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 240, damping: 22, mass: 0.45 });
  const y = useSpring(rawY, { stiffness: 240, damping: 22, mass: 0.45 });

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
      type={type}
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

/**
 * Minimalist Criterion / Cannes style festival laurel wreath SVG.
 */
function LaurelWreath({
  accentColor,
  side,
}: {
  accentColor: string;
  side: "left" | "right";
}) {
  return (
    <svg
      viewBox="0 0 36 72"
      fill="none"
      aria-hidden="true"
      className={cn(
        "h-14 w-7 shrink-0 opacity-80 sm:h-16 sm:w-8",
        side === "right" && "-scale-x-100"
      )}
    >
      <path
        d="M28 66C15 56 9 43 10 26C10.8 16 15.5 9.5 23 5"
        stroke={accentColor}
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      <ellipse
        cx="16"
        cy="13"
        rx="4.2"
        ry="2"
        transform="rotate(-38 16 13)"
        fill={accentColor}
        fillOpacity="0.72"
      />
      <ellipse
        cx="11.5"
        cy="23"
        rx="4.5"
        ry="2.1"
        transform="rotate(-22 11.5 23)"
        fill={accentColor}
        fillOpacity="0.78"
      />
      <ellipse
        cx="10.2"
        cy="34"
        rx="4.6"
        ry="2.1"
        transform="rotate(-4 10.2 34)"
        fill={accentColor}
        fillOpacity="0.82"
      />
      <ellipse
        cx="12.5"
        cy="45"
        rx="4.5"
        ry="2.1"
        transform="rotate(18 12.5 45)"
        fill={accentColor}
        fillOpacity="0.78"
      />
      <ellipse
        cx="18"
        cy="55.5"
        rx="4.3"
        ry="2"
        transform="rotate(36 18 55.5)"
        fill={accentColor}
        fillOpacity="0.72"
      />
    </svg>
  );
}

function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.replace("#", "").trim();
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  if (cleaned.length === 6) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(234, 179, 8, ${alpha})`;
}

export function CinematicTemplate({
  config,
  embedded = false,
}: CinematicTemplateProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  const mergedConfig: TemplateConfig = useMemo(
    () => ({
      ...DEFAULT_CINEMATIC_CONFIG,
      ...config,
      enabledSections: {
        ...DEFAULT_CINEMATIC_CONFIG.enabledSections,
        ...(config?.enabledSections ?? {}),
      },
    }),
    [config]
  );

  const accent = mergedConfig.accentColor || "#EAB308";
  const safeSpeed = Math.max(0.4, Math.min(mergedConfig.motionSpeed || 1, 2.5));
  const durationScale = 1 / safeSpeed;

  const isEnabled = (id: string) =>
    mergedConfig.enabledSections[id] !== false;

  const [activeActId, setActiveActId] = useState<string>(CINEMATIC_ACTS[0].id);
  const [lightboxAct, setLightboxAct] = useState<CinematicAct | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    SCREENING_SESSIONS[0].id
  );
  const [rsvpName, setRsvpName] = useState("");
  const [rsvpEmail, setRsvpEmail] = useState("");
  const [rsvpConfirmed, setRsvpConfirmed] = useState(false);

  const activeAct = useMemo(
    () =>
      CINEMATIC_ACTS.find((act) => act.id === activeActId) ?? CINEMATIC_ACTS[0],
    [activeActId]
  );

  const selectedSession = useMemo(
    () =>
      SCREENING_SESSIONS.find((s) => s.id === selectedSessionId) ??
      SCREENING_SESSIONS[0],
    [selectedSessionId]
  );

  // Keyboard navigation for lightbox modal
  useEffect(() => {
    if (!lightboxAct) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxAct(null);
      } else if (e.key === "ArrowRight") {
        const idx = CINEMATIC_ACTS.findIndex((a) => a.id === lightboxAct.id);
        const next = CINEMATIC_ACTS[(idx + 1) % CINEMATIC_ACTS.length];
        setLightboxAct(next);
        setActiveActId(next.id);
      } else if (e.key === "ArrowLeft") {
        const idx = CINEMATIC_ACTS.findIndex((a) => a.id === lightboxAct.id);
        const prev =
          CINEMATIC_ACTS[
            (idx - 1 + CINEMATIC_ACTS.length) % CINEMATIC_ACTS.length
          ];
        setLightboxAct(prev);
        setActiveActId(prev.id);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxAct]);

  // GSAP ScrollTrigger effects — strictly scoped & isolated from Motion nodes
  useGSAP(
    () => {
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) return;

      const heroMedia = rootRef.current?.querySelector(".cinematic-hero-media");
      const heroSection = rootRef.current?.querySelector("#cinematic-hero");
      if (heroMedia && heroSection) {
        gsap.fromTo(
          heroMedia,
          { scale: 1.06, yPercent: 0 },
          {
            scale: 1.14,
            yPercent: 8,
            ease: "none",
            scrollTrigger: {
              trigger: heroSection,
              start: "top top",
              end: "bottom top",
              scrub: 0.6,
            },
          }
        );
      }

      const creditRows = gsap.utils.toArray<HTMLElement>(
        ".cinematic-credit-row"
      );
      if (creditRows.length > 0) {
        gsap.fromTo(
          creditRows,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.72 * durationScale,
            stagger: 0.07 * durationScale,
            ease: "power3.out",
            scrollTrigger: {
              trigger: "#cinematic-credits",
              start: "top 78%",
              once: true,
            },
          }
        );
      }
    },
    {
      scope: rootRef,
      dependencies: [
        durationScale,
        mergedConfig.enabledSections.hero,
        mergedConfig.enabledSections.credits,
      ],
    }
  );

  const scrollToSection = (sectionId: string) => {
    const el = rootRef.current?.querySelector(`#${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleRsvpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim() || !rsvpEmail.trim()) return;
    setRsvpConfirmed(true);
  };

  const navItems = [
    { id: "hero", anchor: "cinematic-hero", label: "序幕" },
    { id: "synopsis", anchor: "cinematic-synopsis", label: "阐述" },
    { id: "storyboard", anchor: "cinematic-storyboard", label: "分镜" },
    { id: "credits", anchor: "cinematic-credits", label: "主创" },
    { id: "cta", anchor: "cinematic-cta", label: "点映" },
  ].filter((item) => isEnabled(item.id));

  return (
    <div
      ref={rootRef}
      className="relative w-full max-w-full overflow-x-clip bg-[#050507] text-[#F4F3EE] selection:bg-[#EAB308]/30 selection:text-white"
      style={
        {
          "--cinema-accent": accent,
        } as React.CSSProperties
      }
    >
      {/* Top Cinema Projection Header */}
      <header
        className={cn(
          "z-30 w-full border-b border-white/[0.08] bg-[#050507]/85 backdrop-blur-md",
          embedded ? "sticky top-0" : "fixed inset-x-0 top-0"
        )}
      >
        <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-4 px-4 sm:h-16 sm:px-8">
          <button
            type="button"
            onClick={() => scrollToSection("cinematic-hero")}
            className="flex min-w-0 items-center gap-2.5 text-left transition-opacity hover:opacity-80"
          >
            <span
              className="flex h-2 w-2 shrink-0 rounded-full"
              style={{
                backgroundColor: accent,
                boxShadow: `0 0 10px ${hexToRgba(accent, 0.8)}`,
              }}
            />
            <span className="truncate text-xs font-medium tracking-[0.2em] text-white/90 sm:text-[13px]">
              {mergedConfig.brandName}
            </span>
          </button>

          <nav
            aria-label="影片章节导航"
            className="hidden items-center gap-7 md:flex"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.anchor)}
                className="text-xs tracking-[0.22em] text-white/55 transition-colors hover:text-white"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <span
              className="hidden font-mono text-[10px] tracking-[0.18em] lg:inline-block"
              style={{ color: accent }}
            >
              24 FPS · 35MM ANAMORPHIC
            </span>
            {isEnabled("cta") && (
              <button
                type="button"
                onClick={() => scrollToSection("cinematic-cta")}
                className="rounded-full border border-white/15 px-3.5 py-1.5 text-[11px] tracking-[0.16em] text-white/90 transition-colors hover:border-white/40 hover:bg-white/[0.06]"
              >
                预约点映
              </button>
            )}
          </div>
        </div>
      </header>

      {/* =====================================================================
          SECTION 1: HERO — Full-bleed 2.39:1 Widescreen Premiere Theatre
         ===================================================================== */}
      {isEnabled("hero") && (
        <section
          id="cinematic-hero"
          className={cn(
            "relative flex min-h-[88vh] w-full flex-col justify-between overflow-hidden bg-[#050507]",
            embedded ? "pt-6" : "pt-16"
          )}
        >
          {/* Top 2.39:1 Letterbox Matte Bar */}
          <div className="relative z-20 flex w-full items-center justify-between border-b border-white/[0.08] bg-[#050507] px-4 py-2.5 sm:px-8">
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-white/45 sm:text-[11px]">
              <Film className="h-3.5 w-3.5" style={{ color: accent }} />
              <span>REEL 01 / 03</span>
            </div>
            <div
              className="font-mono text-[10px] tracking-[0.22em] sm:text-[11px]"
              style={{ color: accent }}
            >
              24 FPS · 35MM ANAMORPHIC
            </div>
            <div className="hidden font-mono text-[10px] tracking-[0.2em] text-white/45 sm:block sm:text-[11px]">
              TC 00:00:24:00
            </div>
          </div>

          {/* Widescreen Projection Viewport */}
          <div className="relative flex flex-1 flex-col justify-end overflow-hidden py-16 sm:py-24">
            {/* GSAP-only Parallax Still Background (NO Motion on this node) */}
            <div className="cinematic-hero-media pointer-events-none absolute inset-0 z-0 will-change-transform">
              <img
                src={assetPath("/assets/templates/cinema-01.png")}
                alt="《潮汐尽头，静默黎明》35mm 变形宽银幕首映剧照"
                className="h-full w-full object-cover object-center opacity-85"
              />
            </div>

            {/* Darkroom Multi-layer Vignette */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[1]"
              style={{
                background:
                  "linear-gradient(180deg, rgba(5,5,7,0.72) 0%, rgba(5,5,7,0.18) 38%, rgba(5,5,7,0.68) 76%, rgba(5,5,7,0.98) 100%)",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[1]"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 44%, transparent 25%, rgba(5,5,7,0.78) 100%)",
              }}
            />

            {/* Subtle OGL WebGL1 Film Grain & Warm Anamorphic Lens Flare Overlay */}
            <div className="pointer-events-none absolute inset-0 z-[2] mix-blend-screen opacity-90">
              <FilmGrainShader
                enabled={mergedConfig.enableWebGL}
                accentColor={accent}
                motionSpeed={safeSpeed}
              />
            </div>

            {/* Subtle 2.39:1 Framing Corner Reticles */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-6 z-[3] hidden border border-white/[0.04] sm:block"
            >
              <span className="absolute -left-px -top-px h-4 w-4 border-l border-t border-white/30" />
              <span className="absolute -right-px -top-px h-4 w-4 border-r border-t border-white/30" />
              <span className="absolute -bottom-px -left-px h-4 w-4 border-b border-l border-white/30" />
              <span className="absolute -bottom-px -right-px h-4 w-4 border-b border-r border-white/30" />
            </div>

            {/* Hero Foreground Typography */}
            <div className="relative z-10 mx-auto w-full max-w-[1380px] px-4 sm:px-8">
              <div className="max-w-3xl">
                {/* Festival Selection Badge */}
                <div className="mb-6 inline-flex max-w-full flex-wrap items-center gap-2.5 rounded-full border border-white/15 bg-black/50 px-3.5 py-1.5 backdrop-blur-md">
                  <Sparkles
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: accent }}
                  />
                  <span className="text-[11px] font-medium tracking-[0.18em] text-white/90">
                    第 79 届戛纳电影节 · 主竞赛单元官方入围
                  </span>
                  <span
                    className="hidden font-mono text-[10px] tracking-[0.18em] sm:inline"
                    style={{ color: accent }}
                  >
                    OFFICIAL SELECTION 2026
                  </span>
                </div>

                {/* Primary Display Film Title with CjkSplitText mask-lines */}
                <CjkSplitText
                  text={mergedConfig.heroTitle}
                  as="h1"
                  mode="mask-lines"
                  duration={0.95 * durationScale}
                  stagger={0.05 * durationScale}
                  className="font-display text-[clamp(2.5rem,7.2vw,6rem)] font-medium leading-[1.06] tracking-[0.06em] text-[#F8F7F2]"
                />

                <p className="mt-6 max-w-xl text-sm leading-relaxed tracking-[0.04em] text-white/70 sm:text-base sm:leading-8">
                  {mergedConfig.heroSubtitle}
                </p>

                {/* Primary Magnetic CTA & Secondary Storyboard Trigger */}
                <div className="mt-9 flex flex-wrap items-center gap-4">
                  <MagneticCinemaButton
                    onClick={() =>
                      isEnabled("cta")
                        ? scrollToSection("cinematic-cta")
                        : setLightboxAct(CINEMATIC_ACTS[0])
                    }
                    cursorLabel="预约首映"
                    className="group inline-flex items-center gap-3 rounded-full px-6 py-3.5 text-xs font-medium tracking-[0.18em] text-[#050507] transition-shadow sm:px-7 sm:text-[13px]"
                    style={{
                      backgroundColor: accent,
                      boxShadow: `0 10px 34px -8px ${hexToRgba(accent, 0.55)}`,
                    }}
                  >
                    <Ticket className="h-4 w-4 transition-transform group-hover:rotate-[-8deg]" />
                    <span>{mergedConfig.ctaText}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </MagneticCinemaButton>

                  <MagneticCinemaButton
                    onClick={() => setLightboxAct(CINEMATIC_ACTS[0])}
                    cursorLabel="放映预告"
                    className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-black/45 px-5 py-3.5 text-xs tracking-[0.18em] text-white/90 backdrop-blur-md transition-colors hover:border-white/45 hover:bg-white/[0.08] sm:text-[13px]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>放映剧照 · 2.39:1</span>
                  </MagneticCinemaButton>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom 2.39:1 Letterbox Matte Bar */}
          <div className="relative z-20 flex w-full flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#050507] px-4 py-3 sm:px-8">
            <span className="font-mono text-[10px] tracking-[0.2em] text-white/45">
              ARRI ALEXA 35 · 40MM ANAMORPHIC · DOLBY ATMOS
            </span>
            <span className="font-mono text-[10px] tracking-[0.2em] text-white/50">
              RUNTIME 128 MIN · ASPECT 2.39 : 1
            </span>
          </div>
        </section>
      )}

      {/* =====================================================================
          SECTION 2: SYNOPSIS — Scroll-Scrub Director's Statement
         ===================================================================== */}
      {isEnabled("synopsis") && (
        <section
          id="cinematic-synopsis"
          className="relative border-t border-white/[0.07] bg-[#050507] py-24 sm:py-32 lg:py-40"
        >
          <div className="mx-auto max-w-[1120px] px-4 sm:px-8">
            <div className="mb-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-5">
              <div className="flex items-center gap-2.5">
                <Clapperboard
                  className="h-4 w-4"
                  style={{ color: accent }}
                />
                <span className="font-mono text-[11px] tracking-[0.22em] text-white/60">
                  DIRECTOR&apos;S STATEMENT · 导演阐述
                </span>
              </div>
              <span
                className="font-mono text-[11px] tracking-[0.2em]"
                style={{ color: accent }}
              >
                TC 00:14:08:12 · 24 FPS
              </span>
            </div>

            {/* Scroll-Scrub Illuminated Poetic Statement */}
            <CjkSplitText
              text={CINEMATIC_DIRECTOR_STATEMENT}
              as="p"
              mode="scroll-scrub"
              scrollStart="top 84%"
              scrollEnd="bottom 48%"
              scrubHighlightColor={accent}
              className="font-display text-[clamp(1.5rem,3.6vw,3rem)] font-normal leading-[1.55] tracking-[0.04em] text-[#F4F3EE]"
            />

            {/* Cinema Technical Dossier Strip */}
            <div className="mt-16 grid grid-cols-1 gap-6 border-t border-white/[0.08] pt-8 sm:grid-cols-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] tracking-[0.22em] text-white/40">
                  DIRECTOR &amp; WRITER
                </p>
                <p className="mt-2 text-sm tracking-[0.12em] text-white/90">
                  林 澈 · LIN CHE
                </p>
                <p className="mt-1 text-xs text-white/45">
                  2026 春 · 暗房影业暗室手记
                </p>
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[10px] tracking-[0.22em] text-white/40">
                  CAMERA &amp; FORMAT
                </p>
                <p className="mt-2 text-sm tracking-[0.1em] text-white/90">
                  ARRI ALEXA 35 · 2.39:1
                </p>
                <p className="mt-1 text-xs text-white/45">
                  35MM 变形宽银幕 · 银盐颗粒质感
                </p>
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[10px] tracking-[0.22em] text-white/40">
                  SOUND &amp; CADENCE
                </p>
                <p className="mt-2 text-sm tracking-[0.1em] text-white/90">
                  DOLBY ATMOS · 24 FPS
                </p>
                <p className="mt-1 text-xs text-white/45">
                  全片 128 分钟 · 模拟磁带母带混录
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          SECTION 3: STORYBOARD — Interactive 3-Act Storyboard Reel & Lightbox
         ===================================================================== */}
      {isEnabled("storyboard") && (
        <section
          id="cinematic-storyboard"
          className="relative border-t border-white/[0.07] bg-[#08090C] py-24 sm:py-32"
        >
          <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
            {/* Section Header */}
            <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div className="min-w-0">
                <p
                  className="font-mono text-[11px] tracking-[0.24em]"
                  style={{ color: accent }}
                >
                  STORYBOARD REEL · 三幕分镜放映室
                </p>
                <h2 className="mt-3 font-display text-2xl font-medium tracking-[0.06em] text-white sm:text-4xl">
                  三幕光影时间码
                </h2>
              </div>
              <p className="max-w-md text-xs leading-relaxed tracking-[0.04em] text-white/55 sm:text-sm">
                切换下方三幕时间码检视 2.39:1 宽银幕原始剧照与摄影机镜头参数，点击银幕开启暗房灯箱全幅放映。
              </p>
            </div>

            {/* 3-Act Motion layoutId Switcher */}
            <div
              role="tablist"
              aria-label="三幕分镜切换"
              className="mb-8 grid grid-cols-1 gap-2 rounded-2xl border border-white/[0.08] bg-[#050507] p-2 md:grid-cols-3"
            >
              {CINEMATIC_ACTS.map((act) => {
                const isActive = act.id === activeAct.id;
                return (
                  <button
                    key={act.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveActId(act.id)}
                    className={cn(
                      "relative flex min-w-0 flex-col items-start rounded-xl px-4 py-3.5 text-left transition-colors sm:px-5",
                      isActive
                        ? "text-white"
                        : "text-white/50 hover:text-white/80"
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="cinematic-act-pill"
                        transition={{
                          type: "spring",
                          stiffness: 340,
                          damping: 30,
                        }}
                        className="absolute inset-0 rounded-xl border bg-white/[0.04]"
                        style={{
                          borderColor: hexToRgba(accent, 0.5),
                          boxShadow: `inset 0 1px 0 ${hexToRgba(accent, 0.25)}`,
                        }}
                      />
                    )}
                    <div className="relative z-10 flex w-full items-center justify-between gap-2">
                      <span className="font-mono text-[10px] tracking-[0.22em] text-white/45">
                        {act.actNumber}
                      </span>
                      <span
                        className="font-mono text-[11px] tracking-[0.14em]"
                        style={{ color: isActive ? accent : undefined }}
                      >
                        {act.timecode}
                      </span>
                    </div>
                    <span className="relative z-10 mt-1.5 truncate text-sm font-medium tracking-[0.08em]">
                      {act.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Widescreen 2.39:1 Projection Screen */}
            <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#050507]">
              {/* Top Camera Slate Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-2.5 sm:px-6">
                <div className="flex min-w-0 items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-white/65 sm:text-[11px]">
                  <Aperture
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: accent }}
                  />
                  <span className="truncate">{activeAct.camera}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.16em] text-white/45 sm:text-[11px]">
                  <span className="hidden sm:inline">{activeAct.stock}</span>
                  <span style={{ color: accent }}>TC {activeAct.timecode}</span>
                </div>
              </div>

              {/* Interactive Still Frame -> Opens Lightbox */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setLightboxAct(activeAct)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setLightboxAct(activeAct);
                  }
                }}
                data-cursor-label="放映剧照"
                aria-label={`全屏灯箱放映：${activeAct.label}`}
                className="group relative aspect-[16/9] w-full cursor-pointer overflow-hidden bg-black md:aspect-[21/9]"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeAct.id}
                    initial={{ opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.99 }}
                    transition={{
                      duration: 0.55 * durationScale,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="h-full w-full"
                  >
                    <img
                      src={activeAct.image}
                      alt={`${activeAct.label} 宽银幕剧照`}
                      style={{
                        objectPosition: activeAct.imagePosition ?? "center",
                        filter: activeAct.imageFilter,
                      }}
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Subtle Screen Edge Vignette & Reticle */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/35"
                />

                {/* Top-right Expand Badge */}
                <div className="pointer-events-none absolute right-4 top-4 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-3 py-1.5 font-mono text-[10px] tracking-[0.16em] text-white/85 backdrop-blur-md transition-colors group-hover:border-white/40">
                  <Expand className="h-3 w-3" style={{ color: accent }} />
                  <span>放映剧照</span>
                </div>

                {/* Bottom Overlay Title inside Projection Frame */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-4 sm:p-6">
                  <div className="min-w-0">
                    <p
                      className="font-mono text-[10px] tracking-[0.22em]"
                      style={{ color: accent }}
                    >
                      {activeAct.actNumber} · {activeAct.titleEn}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-medium tracking-[0.08em] text-white sm:text-2xl">
                      {activeAct.titleZh}
                    </h3>
                  </div>
                  <span className="font-mono text-[10px] tracking-[0.18em] text-white/60">
                    {activeAct.aspect}
                  </span>
                </div>
              </div>

              {/* Bottom Act Narrative & Technical Metadata */}
              <div className="grid grid-cols-1 gap-6 border-t border-white/[0.08] p-5 sm:p-7 lg:grid-cols-12">
                <div className="min-w-0 lg:col-span-7">
                  <p className="font-mono text-[10px] tracking-[0.22em] text-white/40">
                    SCENE SYNOPSIS · 场次剧情
                  </p>
                  <p className="mt-2.5 text-sm leading-7 tracking-[0.03em] text-white/80">
                    {activeAct.synopsis}
                  </p>
                  <p className="mt-4 border-l border-white/15 pl-3.5 text-xs leading-6 text-white/50">
                    导演手记：{activeAct.directorNote}
                  </p>
                </div>

                <div className="grid min-w-0 grid-cols-2 gap-4 border-t border-white/[0.08] pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] tracking-[0.18em] text-white/40">
                      LIGHTING TEMP
                    </p>
                    <p className="mt-1.5 font-mono text-xs text-white/85">
                      {activeAct.lighting}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] tracking-[0.18em] text-white/40">
                      LOCATION
                    </p>
                    <p className="mt-1.5 text-xs text-white/85">
                      {activeAct.location}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] tracking-[0.18em] text-white/40">
                      EMULSION / LUT
                    </p>
                    <p className="mt-1.5 font-mono text-xs text-white/85">
                      {activeAct.stock}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] tracking-[0.18em] text-white/40">
                      TIMECODE
                    </p>
                    <p
                      className="mt-1.5 font-mono text-xs font-medium"
                      style={{ color: accent }}
                    >
                      {activeAct.timecode}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          SECTION 4: CREDITS — Festival Laurels & Criterion Cast & Crew Block
         ===================================================================== */}
      {isEnabled("credits") && (
        <section
          id="cinematic-credits"
          className="relative border-t border-white/[0.07] bg-[#050507] py-24 sm:py-32"
        >
          <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
            {/* Festival Laurels Grid */}
            <div className="mb-20">
              <div className="mb-10 text-center">
                <p
                  className="font-mono text-[11px] tracking-[0.26em]"
                  style={{ color: accent }}
                >
                  FESTIVAL HONORS · 国际影展荣誉
                </p>
                <h2 className="mt-3 font-display text-2xl font-medium tracking-[0.08em] text-white sm:text-3xl">
                  入围与典藏记录
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {FESTIVAL_LAURELS.map((laurel) => (
                  <div
                    key={laurel.id}
                    className="flex items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-[#090A0E] px-4 py-6 text-center transition-colors hover:border-white/20"
                  >
                    <LaurelWreath accentColor={accent} side="left" />
                    <div className="min-w-0 flex-1">
                      <p
                        className="font-mono text-[10px] tracking-[0.22em]"
                        style={{ color: accent }}
                      >
                        {laurel.year}
                      </p>
                      <p className="mt-1 text-sm font-medium tracking-[0.08em] text-white">
                        {laurel.festivalZh}
                      </p>
                      <p className="mt-0.5 font-mono text-[9px] tracking-[0.14em] text-white/45">
                        {laurel.festivalEn}
                      </p>
                      <p className="mt-2 text-[11px] leading-snug text-white/65">
                        {laurel.selection}
                      </p>
                    </div>
                    <LaurelWreath accentColor={accent} side="right" />
                  </div>
                ))}
              </div>
            </div>

            {/* Cast & Crew Credits Block */}
            <div className="mx-auto max-w-[980px]">
              <div className="mb-8 flex items-center justify-between border-b border-white/[0.12] pb-4">
                <span className="font-mono text-[11px] tracking-[0.24em] text-white/55">
                  CAST &amp; CREW · 主创职员表
                </span>
                <span className="font-mono text-[11px] tracking-[0.18em] text-white/40">
                  NOCTURNE FILMS · OPUS 07
                </span>
              </div>

              <div className="divide-y divide-white/[0.08]">
                {CAST_AND_CREW.map((entry) => (
                  <div
                    key={entry.id}
                    className="cinematic-credit-row grid grid-cols-1 gap-2 py-5 sm:grid-cols-12 sm:items-baseline sm:gap-4"
                  >
                    <div className="min-w-0 sm:col-span-5">
                      <p className="font-mono text-[10px] tracking-[0.22em] text-white/40">
                        {entry.roleEn}
                      </p>
                      <p className="mt-0.5 text-xs tracking-[0.14em] text-white/65">
                        {entry.roleZh}
                      </p>
                    </div>
                    <div className="min-w-0 sm:col-span-4">
                      <p className="font-display text-lg font-medium tracking-[0.12em] text-white sm:text-xl">
                        {entry.nameZh}
                      </p>
                      <p className="font-mono text-[11px] tracking-[0.18em] text-white/45">
                        {entry.nameEn}
                      </p>
                    </div>
                    <div className="min-w-0 sm:col-span-3 sm:text-right">
                      {entry.note && (
                        <span className="font-mono text-[11px] tracking-[0.08em] text-white/45">
                          {entry.note}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          SECTION 5: CTA — Premiere Screening RSVP & Darkroom Footer
         ===================================================================== */}
      {isEnabled("cta") && (
        <section
          id="cinematic-cta"
          className="relative border-t border-white/[0.08] bg-[#07080B] pt-24 pb-12 sm:pt-32"
        >
          {/* Subtle Tungsten Horizon Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-56 opacity-20 blur-3xl"
            style={{
              background: `radial-gradient(ellipse 60% 100% at 50% 0%, ${accent}, transparent 75%)`,
            }}
          />

          <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-8">
            <div className="text-center">
              <p
                className="font-mono text-[11px] tracking-[0.26em]"
                style={{ color: accent }}
              >
                PREMIERE SCREENING RSVP · 全球首映点映预约
              </p>
              <h2 className="mt-4 font-display text-3xl font-medium tracking-[0.08em] text-white sm:text-5xl">
                入席暗室，见证 35mm 初映
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/60">
                本次限量点映采用 35mm 原始胶片拷贝与 4K 杜比全景声双制式放映，映后设主创交流环节。
              </p>
            </div>

            {/* Session Selector Cards */}
            <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
              {SCREENING_SESSIONS.map((session) => {
                const isSelected = session.id === selectedSession.id;
                return (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => {
                      setSelectedSessionId(session.id);
                      setRsvpConfirmed(false);
                    }}
                    className={cn(
                      "flex min-w-0 flex-col rounded-2xl border p-5 text-left transition-all",
                      isSelected
                        ? "bg-white/[0.05]"
                        : "border-white/[0.08] bg-[#050507]/80 hover:border-white/25"
                    )}
                    style={
                      isSelected
                        ? {
                            borderColor: hexToRgba(accent, 0.7),
                            boxShadow: `0 0 0 1px ${hexToRgba(accent, 0.2)}`,
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] tracking-[0.18em] text-white/85">
                        {session.city}
                      </span>
                      <span
                        className="font-mono text-[10px] tracking-[0.16em]"
                        style={{ color: accent }}
                      >
                        余席 {session.seatsLeft}
                      </span>
                    </div>
                    <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-white">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-white/45" />
                      <span className="truncate">{session.venue}</span>
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3 font-mono text-[11px] text-white/55">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3 w-3" />
                        {session.date} · {session.time}
                      </span>
                      <span>{session.format}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* RSVP Ticket Form / Confirmation Stub */}
            <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-white/[0.1] bg-[#050507] p-6 sm:p-8">
              {rsvpConfirmed ? (
                <div className="flex flex-col items-center py-4 text-center">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-full"
                    style={{ backgroundColor: hexToRgba(accent, 0.16) }}
                  >
                    <Check className="h-5 w-5" style={{ color: accent }} />
                  </div>
                  <p
                    className="mt-4 font-mono text-[11px] tracking-[0.24em]"
                    style={{ color: accent }}
                  >
                    ADMIT ONE · 35MM PREMIERE PASS
                  </p>
                  <h3 className="mt-2 font-display text-xl font-medium tracking-[0.06em] text-white">
                    点映席位已预留 — {rsvpName}
                  </h3>
                  <p className="mt-2 text-xs leading-6 text-white/60">
                    {selectedSession.city} · {selectedSession.venue}（
                    {selectedSession.date} {selectedSession.time}）
                    <br />
                    电子入场编号已发送至{" "}
                    <span className="font-mono text-white/85">{rsvpEmail}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setRsvpConfirmed(false)}
                    className="mt-5 font-mono text-[11px] tracking-[0.18em] text-white/50 underline underline-offset-4 hover:text-white"
                  >
                    修改预约场次
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleRsvpSubmit}
                  className="grid grid-cols-1 gap-4 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <label
                      htmlFor="cinematic-rsvp-name"
                      className="block font-mono text-[10px] tracking-[0.2em] text-white/45"
                    >
                      GUEST NAME · 观影人
                    </label>
                    <input
                      id="cinematic-rsvp-name"
                      type="text"
                      required
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="您的姓名"
                      className="mt-2 w-full rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label
                      htmlFor="cinematic-rsvp-email"
                      className="block font-mono text-[10px] tracking-[0.2em] text-white/45"
                    >
                      EMAIL · 电子票接收邮箱
                    </label>
                    <input
                      id="cinematic-rsvp-email"
                      type="email"
                      required
                      value={rsvpEmail}
                      onChange={(e) => setRsvpEmail(e.target.value)}
                      placeholder="you@nocturne.film"
                      className="mt-2 w-full rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-end sm:col-span-4">
                    <MagneticCinemaButton
                      type="submit"
                      cursorLabel="确认席位"
                      className="flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-medium tracking-[0.18em] text-[#050507] transition-opacity hover:opacity-95"
                      style={{ backgroundColor: accent }}
                    >
                      <Ticket className="h-4 w-4" />
                      <span>确认预约席位</span>
                    </MagneticCinemaButton>
                  </div>
                </form>
              )}
            </div>

            {/* Minimalist Darkroom Footer */}
            <footer className="mt-20 flex flex-col items-center justify-between gap-4 border-t border-white/[0.08] pt-8 text-center sm:flex-row sm:text-left">
              <div className="min-w-0">
                <p className="text-xs font-medium tracking-[0.22em] text-white/85">
                  {mergedConfig.brandName}
                </p>
                <p className="mt-1 font-mono text-[10px] tracking-[0.18em] text-white/40">
                  © 2026 NOCTURNE FILMS · 24 FPS · 35MM ANAMORPHIC PRESENTATION
                </p>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection("cinematic-hero")}
                className="inline-flex items-center gap-2 rounded-full border border-white/12 px-4 py-2 font-mono text-[10px] tracking-[0.2em] text-white/65 transition-colors hover:border-white/35 hover:text-white"
              >
                <span>REEL TOP</span>
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </footer>
          </div>
        </section>
      )}

      {/* =====================================================================
          LIGHTBOX MODAL — Fullscreen Widescreen Still Projection
         ===================================================================== */}
      <AnimatePresence>
        {lightboxAct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${lightboxAct.label} 剧照放映`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-xl sm:p-8"
            onClick={() => setLightboxAct(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-white/15 bg-[#050507] shadow-2xl"
            >
              {/* Lightbox Top Bar */}
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
                <div className="flex min-w-0 items-center gap-2.5 font-mono text-[11px] tracking-[0.18em]">
                  <span style={{ color: accent }}>{lightboxAct.actNumber}</span>
                  <span className="truncate text-white/80">
                    {lightboxAct.shortLabel}
                  </span>
                  <span className="hidden text-white/40 sm:inline">
                    {lightboxAct.timecode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxAct(null)}
                  aria-label="关闭灯箱预览"
                  className="rounded-full border border-white/15 p-1.5 text-white/70 transition-colors hover:border-white/40 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Lightbox 2.39:1 Frame */}
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-black sm:aspect-[21/9]">
                <img
                  src={lightboxAct.image}
                  alt={lightboxAct.label}
                  style={{
                    objectPosition: lightboxAct.imagePosition ?? "center",
                    filter: lightboxAct.imageFilter,
                  }}
                  className="h-full w-full object-cover"
                />
              </div>

              {/* Lightbox Footer & Prev/Next Controls */}
              <div className="flex flex-col justify-between gap-4 border-t border-white/10 p-4 sm:flex-row sm:items-center sm:px-6">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] tracking-[0.16em] text-white/80">
                    {lightboxAct.camera}
                  </p>
                  <p className="mt-1 text-xs text-white/55">
                    {lightboxAct.location} · {lightboxAct.lighting}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const idx = CINEMATIC_ACTS.findIndex(
                        (a) => a.id === lightboxAct.id
                      );
                      const prev =
                        CINEMATIC_ACTS[
                          (idx - 1 + CINEMATIC_ACTS.length) %
                            CINEMATIC_ACTS.length
                        ];
                      setLightboxAct(prev);
                      setActiveActId(prev.id);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-white/80 transition-colors hover:border-white/40 hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>上一幕</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const idx = CINEMATIC_ACTS.findIndex(
                        (a) => a.id === lightboxAct.id
                      );
                      const next =
                        CINEMATIC_ACTS[(idx + 1) % CINEMATIC_ACTS.length];
                      setLightboxAct(next);
                      setActiveActId(next.id);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-white/80 transition-colors hover:border-white/40 hover:text-white"
                  >
                    <span>下一幕</span>
                    <ArrowRight className="h-3.5 w-3.5" />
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
