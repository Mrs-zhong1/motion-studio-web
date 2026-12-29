"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  Maximize2,
  X,
} from "lucide-react";
import { CjkSplitText, type TemplateConfig } from "@/lib/motion";
import { cn, assetPath } from "@/lib/utils";
import {
  DEFAULT_EDITORIAL_CONFIG,
  EDITORIAL_ARCHIVE_ISSUES,
  EDITORIAL_ESSAY_META,
  EDITORIAL_ESSAY_PARAGRAPHS,
  EDITORIAL_PLATES,
  type EditorialIssue,
  type EditorialPlate,
} from "./config";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface EditorialTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

const EDITORIAL_SERIF_STYLE: React.CSSProperties = {
  fontFamily:
    '"Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", "PingFang SC", Georgia, "Times New Roman", serif',
};

const EDITORIAL_SANS_STYLE: React.CSSProperties = {
  fontFamily:
    '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif',
};

export function EditorialTemplate({
  config,
  embedded = false,
}: EditorialTemplateProps) {
  const mergedConfig = useMemo<TemplateConfig>(
    () => ({
      ...DEFAULT_EDITORIAL_CONFIG,
      ...config,
      enabledSections: {
        ...DEFAULT_EDITORIAL_CONFIG.enabledSections,
        ...(config?.enabledSections ?? {}),
      },
    }),
    [config]
  );

  const speed = Math.max(0.4, Math.min(mergedConfig.motionSpeed || 1, 2.5));
  const accent = mergedConfig.accentColor || DEFAULT_EDITORIAL_CONFIG.accentColor;

  const showHero = mergedConfig.enabledSections.hero !== false;
  const showEssay = mergedConfig.enabledSections.essay !== false;
  const showSpread = mergedConfig.enabledSections.spread !== false;
  const showArchive = mergedConfig.enabledSections.archive !== false;
  const showCta = mergedConfig.enabledSections.cta !== false;

  const enabledKey = `${showHero}|${showEssay}|${showSpread}|${showArchive}|${showCta}`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const heroPortraitWrapRef = useRef<HTMLDivElement | null>(null);
  const heroPortraitImgRef = useRef<HTMLImageElement | null>(null);

  const [activePlateId, setActivePlateId] = useState<string>(
    EDITORIAL_PLATES[0].id
  );
  const [lightboxPlate, setLightboxPlate] = useState<EditorialPlate | null>(
    null
  );
  const [activeIssueId, setActiveIssueId] = useState<string>(
    EDITORIAL_ARCHIVE_ISSUES[0].id
  );
  const [subscriberEmail, setSubscriberEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const activePlate: EditorialPlate = useMemo(
    () =>
      EDITORIAL_PLATES.find((p) => p.id === activePlateId) ??
      EDITORIAL_PLATES[0],
    [activePlateId]
  );

  const activeIssue: EditorialIssue = useMemo(
    () =>
      EDITORIAL_ARCHIVE_ISSUES.find((i) => i.id === activeIssueId) ??
      EDITORIAL_ARCHIVE_ISSUES[0],
    [activeIssueId]
  );

  // Close lightbox on Escape
  useEffect(() => {
    if (!lightboxPlate) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxPlate(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxPlate]);

  // GSAP-only scroll choreography (strictly isolated from Motion-animated nodes)
  useGSAP(
    () => {
      const root = containerRef.current;
      if (!root) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Top reading progress hairline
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
        gsap.set(root.querySelectorAll("[data-editorial-fade]"), {
          opacity: 1,
          y: 0,
        });
        return;
      }

      // Hero portrait subtle archival parallax
      if (showHero && heroPortraitWrapRef.current && heroPortraitImgRef.current) {
        gsap.fromTo(
          heroPortraitImgRef.current,
          { yPercent: -6, scale: 1.1 },
          {
            yPercent: 6,
            scale: 1.1,
            ease: "none",
            scrollTrigger: {
              trigger: heroPortraitWrapRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.7 / speed,
            },
          }
        );
      }

      // Gentle editorial entrance for plain HTML metadata / body blocks
      const fadeNodes = root.querySelectorAll<HTMLElement>(
        "[data-editorial-fade]"
      );
      fadeNodes.forEach((node) => {
        gsap.fromTo(
          node,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.9 / speed,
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
    },
    {
      scope: containerRef,
      dependencies: [speed, enabledKey],
      revertOnUpdate: true,
    }
  );

  const scrollToSection = (id: string) => {
    const target = containerRef.current?.querySelector<HTMLElement>(
      `[data-editorial-section="${id}"]`
    );
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const scrollToTop = () => {
    if (embedded && containerRef.current) {
      containerRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscriberEmail.trim()) return;
    setSubscribed(true);
  };

  const navItems = [
    { id: "essay", label: "卷首长文", enabled: showEssay },
    { id: "spread", label: "摄影图版", enabled: showSpread },
    { id: "archive", label: "过刊目录", enabled: showArchive },
    { id: "cta", label: "纸刊订阅", enabled: showCta },
  ].filter((item) => item.enabled);

  return (
    <div
      ref={containerRef}
      style={EDITORIAL_SANS_STYLE}
      className="relative w-full min-h-screen overflow-x-clip bg-[#FAF8F4] text-[#141413] selection:bg-[#8C5A3C]/20 selection:text-[#141413]"
    >
      {/* Masthead Navigation */}
      <header
        className={cn(
          "z-30 w-full border-b border-black/10 bg-[#FAF8F4]/92 backdrop-blur-md",
          embedded ? "relative" : "sticky top-12"
        )}
      >
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12">
          <div className="flex min-w-0 items-center gap-3 text-[11px] tracking-[0.18em] uppercase text-[#141413]/60">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: accent }}
              aria-hidden="true"
            />
            <span className="truncate font-mono">VOL. 14 · 冬至特刊</span>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            style={EDITORIAL_SERIF_STYLE}
            className="shrink-0 text-center text-base font-medium tracking-[0.16em] text-[#141413] transition-opacity hover:opacity-75 sm:text-lg"
          >
            {mergedConfig.brandName}
          </button>

          <nav
            aria-label="期刊章节导航"
            className="hidden items-center gap-6 md:flex"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="text-xs tracking-[0.14em] text-[#141413]/65 transition-colors hover:text-[#141413]"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center md:hidden">
            <span className="font-mono text-[10px] tracking-[0.16em] text-[#141413]/50">
              2026.12
            </span>
          </div>
        </div>

        {/* Reading progress hairline (GSAP only) */}
        <div className="h-[1.5px] w-full bg-black/[0.04]">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left will-change-transform"
            style={{ backgroundColor: accent, transform: "scaleX(0)" }}
          />
        </div>
      </header>

      {/* SECTION 1: HERO — Asymmetric Kinfolk Magazine Cover */}
      {showHero && (
        <section
          data-editorial-section="hero"
          className="relative mx-auto max-w-[1380px] px-5 pt-10 pb-20 sm:px-8 sm:pt-14 sm:pb-24 lg:px-12 lg:pt-16 lg:pb-32"
        >
          {/* Top editorial metadata strip */}
          <div className="mb-10 flex flex-wrap items-center justify-between gap-y-2 border-b border-black/10 pb-4 text-[11px] tracking-[0.2em] uppercase text-[#141413]/55 sm:mb-14">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono">
              <span style={{ color: accent }} className="font-medium">
                VOL. 14 · 冬至特刊
              </span>
              <span>WINTER SOLSTICE EDITION</span>
            </div>
            <div className="flex items-center gap-5 font-mono">
              <span>ISSN 2096-4108</span>
              <span className="hidden sm:inline">SHANGHAI · KYOTO · CPH</span>
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Left Column: Editorial Issue Metadata, Giant Serif Headline & Essay Intro */}
            <div className="flex min-w-0 flex-col justify-between lg:col-span-7 lg:pr-6 lg:pt-4">
              <div>
                <p className="mb-6 flex items-center gap-3 text-xs tracking-[0.22em] text-[#141413]/60">
                  <span
                    className="inline-block h-px w-8"
                    style={{ backgroundColor: accent }}
                  />
                  <span>CULTURAL MONOGRAPH · 器物与静谧空间</span>
                </p>

                <div style={EDITORIAL_SERIF_STYLE}>
                  <CjkSplitText
                    text={mergedConfig.heroTitle}
                    as="h1"
                    mode="mask-lines"
                    duration={1.05 / speed}
                    stagger={0.055 / speed}
                    className="text-[2.65rem] font-normal leading-[1.16] tracking-[0.04em] text-[#141413] sm:text-6xl lg:text-[4.5rem] xl:text-[5.25rem]"
                  />
                </div>

                <p
                  data-editorial-fade
                  style={EDITORIAL_SERIF_STYLE}
                  className="mt-8 max-w-[34rem] text-base leading-[2] text-[#141413]/75 sm:mt-10 sm:text-lg"
                >
                  {mergedConfig.heroSubtitle}
                </p>

                {/* Action row */}
                <div
                  data-editorial-fade
                  className="mt-10 flex flex-wrap items-center gap-5 sm:mt-12"
                >
                  {showEssay && (
                    <button
                      type="button"
                      onClick={() => scrollToSection("essay")}
                      className="group inline-flex items-center gap-3 border border-[#141413] bg-[#141413] px-6 py-3.5 text-xs tracking-[0.18em] text-[#FAF8F4] transition-colors hover:bg-transparent hover:text-[#141413]"
                    >
                      <span>阅读卷首长文</span>
                      <ArrowDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-y-0.5" />
                    </button>
                  )}

                  {showCta && (
                    <button
                      type="button"
                      onClick={() => scrollToSection("cta")}
                      className="inline-flex items-center gap-2 border-b pb-1 text-xs tracking-[0.18em] transition-opacity hover:opacity-75"
                      style={{ borderColor: accent, color: accent }}
                    >
                      <span>{mergedConfig.ctaText}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Cover Credits Footer */}
              <div
                data-editorial-fade
                className="mt-14 grid grid-cols-2 gap-6 border-t border-black/10 pt-6 sm:mt-20 sm:grid-cols-3"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#141413]/45">
                    CHIEF EDITOR
                  </p>
                  <p
                    style={EDITORIAL_SERIF_STYLE}
                    className="mt-1.5 text-sm text-[#141413]/85"
                  >
                    林砚舟 · 主编
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#141413]/45">
                    PHOTOGRAPHY
                  </p>
                  <p
                    style={EDITORIAL_SERIF_STYLE}
                    className="mt-1.5 text-sm text-[#141413]/85"
                  >
                    陈默白 · 视觉摄影
                  </p>
                </div>
                <div className="col-span-2 min-w-0 sm:col-span-1">
                  <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#141413]/45">
                    PRINT EDITION
                  </p>
                  <p
                    style={EDITORIAL_SERIF_STYLE}
                    className="mt-1.5 text-sm text-[#141413]/85"
                  >
                    168 页 · 瑞士裸脊线装
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Framed 3:4 Portrait with Subtle Scroll Parallax */}
            <div className="min-w-0 lg:col-span-5">
              <figure className="w-full">
                <div
                  ref={heroPortraitWrapRef}
                  data-cursor-label="封面静物"
                  className="relative aspect-[3/4] w-full overflow-hidden border border-black/10 bg-[#EFEAE0] p-3 sm:p-4"
                >
                  <div className="relative h-full w-full overflow-hidden bg-[#E5DEC9]">
                    <img
                      ref={heroPortraitImgRef}
                      src={assetPath("/assets/templates/editorial-01.png")}
                      alt="景德镇手拉粗陶素瓶与橄榄枝静物摄影"
                      className="h-full w-full object-cover will-change-transform"
                    />
                  </div>
                  <div className="pointer-events-none absolute top-6 right-6 bg-[#FAF8F4]/90 px-2.5 py-1 font-mono text-[10px] tracking-[0.18em] text-[#141413]/75 backdrop-blur-sm">
                    FIG. 01
                  </div>
                </div>

                <figcaption className="mt-4 flex items-start justify-between gap-4 border-t border-black/10 pt-3 text-xs leading-relaxed text-[#141413]/60">
                  <span style={EDITORIAL_SERIF_STYLE}>
                    景德镇原矿粗陶素瓶与天然洞石台座 · 冬至午后三时自然斜光
                  </span>
                  <span className="shrink-0 font-mono text-[10px] tracking-[0.16em] text-[#141413]/45">
                    3:4 PLATE
                  </span>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: ESSAY — Centered Long-Form Chinese Reading Chapter */}
      {showEssay && (
        <section
          data-editorial-section="essay"
          className="relative border-t border-black/10 py-24 sm:py-32 lg:py-40"
        >
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
            {/* Chapter Header */}
            <div
              data-editorial-fade
              className="mx-auto max-w-3xl text-center"
            >
              <p
                className="font-mono text-[11px] tracking-[0.24em] uppercase"
                style={{ color: accent }}
              >
                {EDITORIAL_ESSAY_META.chapter}
              </p>
              <h2
                style={EDITORIAL_SERIF_STYLE}
                className="mt-5 text-3xl font-normal leading-[1.35] tracking-[0.04em] text-[#141413] sm:text-4xl lg:text-[2.75rem]"
              >
                {EDITORIAL_ESSAY_META.title}
              </h2>
              <p className="mt-3 font-serif text-sm italic tracking-[0.04em] text-[#141413]/50 sm:text-base">
                {EDITORIAL_ESSAY_META.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-y border-black/10 py-3.5 text-xs tracking-[0.12em] text-[#141413]/60">
                <span>文 / {EDITORIAL_ESSAY_META.author}</span>
                <span aria-hidden="true" className="text-black/20">
                  ·
                </span>
                <span>摄 / {EDITORIAL_ESSAY_META.photographer}</span>
                <span aria-hidden="true" className="text-black/20">
                  ·
                </span>
                <span>{EDITORIAL_ESSAY_META.location}</span>
                <span aria-hidden="true" className="text-black/20">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                  <BookOpen className="h-3.5 w-3.5" />
                  {EDITORIAL_ESSAY_META.readingTime}
                </span>
              </div>
            </div>

            {/* Essay Body with Scroll-Scrub Poetic Highlights & Side Marginalia */}
            <div className="mt-16 space-y-12 sm:mt-20 sm:space-y-16">
              {EDITORIAL_ESSAY_PARAGRAPHS.map((para) => {
                if (para.kind === "scrub-quote") {
                  return (
                    <div
                      key={para.id}
                      className="mx-auto max-w-3xl border-y border-black/10 py-10 sm:py-14"
                    >
                      <div className="mb-4 flex items-center gap-3 font-mono text-[10px] tracking-[0.22em] uppercase text-[#141413]/45">
                        <span
                          className="h-px w-6"
                          style={{ backgroundColor: accent }}
                        />
                        <span>ESSAY EXCERPT · 滚动逐句显影</span>
                      </div>
                      <div style={EDITORIAL_SERIF_STYLE}>
                        <CjkSplitText
                          text={para.text}
                          as="p"
                          mode="scroll-scrub"
                          granularity="word"
                          scrollStart="top 82%"
                          scrollEnd="bottom 48%"
                          stagger={0.04}
                          scrubHighlightColor="#141413"
                          className="text-xl font-normal leading-[1.85] tracking-[0.03em] text-[#141413] sm:text-2xl lg:text-[1.75rem]"
                        />
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={para.id}
                    className="mx-auto grid max-w-5xl grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10"
                  >
                    {/* Main centered reading column */}
                    <div className="min-w-0 lg:col-span-8 lg:col-start-3">
                      <p
                        data-editorial-fade
                        style={EDITORIAL_SERIF_STYLE}
                        className={cn(
                          "text-base leading-[2.1] tracking-[0.02em] text-[#141413]/82 sm:text-[1.125rem]",
                          para.kind === "lead" &&
                            "first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-normal first-letter:leading-none"
                        )}
                      >
                        {para.text}
                      </p>
                    </div>

                    {/* Desktop side marginalia / mobile subtle footnote */}
                    {para.marginalia && (
                      <aside
                        data-editorial-fade
                        className="min-w-0 border-l border-black/15 pl-4 text-xs leading-relaxed text-[#141413]/55 lg:col-span-2 lg:col-start-11 lg:self-start"
                      >
                        <p
                          className="font-mono text-[10px] tracking-[0.18em]"
                          style={{ color: accent }}
                        >
                          {para.marginalia.index} · {para.marginalia.label}
                        </p>
                        <p className="mt-1.5">{para.marginalia.note}</p>
                      </aside>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: SPREAD — Full-Bleed Dual-Column Photographic Spread */}
      {showSpread && (
        <section
          data-editorial-section="spread"
          className="relative border-y border-black/10 bg-[#F3EFE7]/85 py-24 sm:py-32 lg:py-40"
        >
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
            {/* Spread Header */}
            <div className="mb-12 flex flex-col justify-between gap-6 border-b border-black/10 pb-8 md:flex-row md:items-end">
              <div>
                <p
                  className="font-mono text-[11px] tracking-[0.24em] uppercase"
                  style={{ color: accent }}
                >
                  CHAPTER II · PHOTOGRAPHIC SPREAD
                </p>
                <h2
                  style={EDITORIAL_SERIF_STYLE}
                  className="mt-3 text-3xl font-normal tracking-[0.04em] text-[#141413] sm:text-4xl"
                >
                  空间与器物的双页图版
                </h2>
              </div>

              {/* Interactive Plate Switcher with Motion layoutId */}
              <div
                role="tablist"
                aria-label="摄影图版切换"
                className="flex flex-wrap items-center gap-2 sm:gap-6"
              >
                {EDITORIAL_PLATES.map((plate) => {
                  const isActive = plate.id === activePlate.id;
                  return (
                    <button
                      key={plate.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActivePlateId(plate.id)}
                      className={cn(
                        "relative pb-2.5 text-xs tracking-[0.14em] transition-colors sm:text-sm",
                        isActive
                          ? "text-[#141413]"
                          : "text-[#141413]/50 hover:text-[#141413]/80"
                      )}
                    >
                      <span>{plate.tabLabel}</span>
                      {isActive && (
                        <motion.span
                          layoutId="editorial-plate-indicator"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 34,
                          }}
                          className="absolute right-0 bottom-0 left-0 h-[2px]"
                          style={{ backgroundColor: accent }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dual-column Spread Layout */}
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
              {/* Left Column: Primary Photographic Plate */}
              <div className="min-w-0 lg:col-span-7 xl:col-span-8">
                <button
                  type="button"
                  onClick={() => setLightboxPlate(activePlate)}
                  data-cursor-label="沉浸赏析"
                  aria-label={`沉浸赏析：${activePlate.titleZh}`}
                  className="group relative block w-full overflow-hidden border border-black/10 bg-[#EAE3D5] p-3 text-left transition-colors hover:border-black/25 sm:p-5"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#DDD5C5]">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={activePlate.id}
                        src={activePlate.image}
                        alt={activePlate.titleZh}
                        initial={{ opacity: 0, scale: 1.03 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{
                          duration: 0.55 / speed,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        style={{ objectPosition: activePlate.objectPosition }}
                        className={cn(
                          "h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]",
                          activePlate.scaleClass
                        )}
                      />
                    </AnimatePresence>

                    <div className="pointer-events-none absolute right-4 bottom-4 inline-flex items-center gap-2 border border-black/10 bg-[#FAF8F4]/90 px-3 py-1.5 text-[11px] tracking-[0.14em] text-[#141413] backdrop-blur-sm">
                      <Maximize2 className="h-3 w-3" />
                      <span>沉浸赏析</span>
                    </div>
                  </div>
                </button>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#141413]/55">
                  <span className="font-mono tracking-[0.16em]">
                    {activePlate.code} · {activePlate.location}
                  </span>
                  <span className="font-mono tracking-[0.12em]">
                    {activePlate.timeOfDay}
                  </span>
                </div>
              </div>

              {/* Right Column: Editorial Caption, Curator Notes & Plate Specs */}
              <div className="min-w-0 lg:col-span-5 xl:col-span-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activePlate.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{
                      duration: 0.45 / speed,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="flex flex-col"
                  >
                    <p
                      className="font-mono text-[11px] tracking-[0.22em] uppercase"
                      style={{ color: accent }}
                    >
                      {activePlate.code}
                    </p>

                    <h3
                      style={EDITORIAL_SERIF_STYLE}
                      className="mt-3 text-2xl font-normal leading-snug tracking-[0.03em] text-[#141413] sm:text-[1.75rem]"
                    >
                      {activePlate.titleZh}
                    </h3>
                    <p className="mt-1.5 font-serif text-sm italic text-[#141413]/50">
                      {activePlate.titleEn}
                    </p>

                    <div className="my-6 h-px w-full bg-black/10" />

                    <p
                      style={EDITORIAL_SERIF_STYLE}
                      className="text-[15px] leading-[1.95] text-[#141413]/82"
                    >
                      {activePlate.caption}
                    </p>

                    <p className="mt-5 text-sm leading-[1.9] text-[#141413]/62">
                      {activePlate.curatorNote}
                    </p>

                    {/* Technical Colophon Specs */}
                    <dl className="mt-8 space-y-3 border-t border-black/10 pt-6">
                      {activePlate.specs.map((spec) => (
                        <div
                          key={spec.label}
                          className="flex items-baseline justify-between gap-4 border-b border-black/[0.06] pb-2.5 text-xs"
                        >
                          <dt className="shrink-0 tracking-[0.12em] text-[#141413]/48">
                            {spec.label}
                          </dt>
                          <dd className="text-right font-mono text-[11px] text-[#141413]/80">
                            {spec.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 4: ARCHIVE — Curated 4-Issue Reading Index with Hover Reveal Previews */}
      {showArchive && (
        <section
          data-editorial-section="archive"
          className="relative mx-auto max-w-[1380px] px-5 py-24 sm:px-8 sm:py-32 lg:px-12 lg:py-40"
        >
          <div className="mb-12 flex flex-col justify-between gap-4 border-b border-black/10 pb-6 sm:flex-row sm:items-end">
            <div>
              <p
                className="font-mono text-[11px] tracking-[0.24em] uppercase"
                style={{ color: accent }}
              >
                CHAPTER III · BACK ISSUES ARCHIVE
              </p>
              <h2
                style={EDITORIAL_SERIF_STYLE}
                className="mt-3 text-3xl font-normal tracking-[0.04em] text-[#141413] sm:text-4xl"
              >
                典藏过刊阅读索引
              </h2>
            </div>
            <p className="font-mono text-xs tracking-[0.16em] text-[#141413]/50">
              2025 — 2026 · 04 ISSUES INDEXED
            </p>
          </div>

          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Left: 4-Issue Typographic Reading Index */}
            <div className="min-w-0 lg:col-span-7">
              <div className="divide-y divide-black/10 border-b border-black/10">
                {EDITORIAL_ARCHIVE_ISSUES.map((issue) => {
                  const isActive = issue.id === activeIssue.id;
                  return (
                    <button
                      key={issue.id}
                      type="button"
                      onMouseEnter={() => setActiveIssueId(issue.id)}
                      onFocus={() => setActiveIssueId(issue.id)}
                      onClick={() => setActiveIssueId(issue.id)}
                      className={cn(
                        "group flex w-full flex-col gap-3 py-7 text-left transition-colors sm:py-8",
                        isActive ? "bg-[#F3EFE7]/70 px-4 sm:px-5" : "px-1 hover:bg-[#F3EFE7]/40 sm:px-3"
                      )}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-3 font-mono text-xs tracking-[0.16em]">
                          <span
                            style={{ color: isActive ? accent : undefined }}
                            className={cn(
                              "font-medium",
                              !isActive && "text-[#141413]/55"
                            )}
                          >
                            {issue.volume}
                          </span>
                          <span className="text-[#141413]/35">/</span>
                          <span className="text-[#141413]/60">
                            {issue.year} · {issue.season}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 font-mono text-[11px] text-[#141413]/48">
                          <span>{issue.essays} 篇特稿</span>
                          <span className="hidden sm:inline">·</span>
                          <span className="hidden sm:inline">{issue.pages}</span>
                          <ArrowUpRight
                            className={cn(
                              "h-4 w-4 transition-transform duration-300",
                              isActive
                                ? "translate-x-0.5 -translate-y-0.5 text-[#141413]"
                                : "text-[#141413]/35 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            )}
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                        <h3
                          style={EDITORIAL_SERIF_STYLE}
                          className="text-xl font-normal tracking-[0.03em] text-[#141413] sm:text-2xl"
                        >
                          {issue.titleZh}
                        </h3>
                        <span className="font-serif text-xs italic text-[#141413]/48 sm:text-sm">
                          {issue.titleEn}
                        </span>
                      </div>

                      <p className="text-xs tracking-[0.1em] text-[#141413]/55">
                        {issue.theme}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Hover / Active Issue Reveal Preview Pedestal */}
            <div className="min-w-0 lg:col-span-5 lg:sticky lg:top-24">
              <div className="border border-black/10 bg-[#F3EFE7]/70 p-5 sm:p-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeIssue.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{
                      duration: 0.38 / speed,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden border border-black/10 bg-[#E6DFD2]">
                      <img
                        src={activeIssue.image}
                        alt={`${activeIssue.volume} ${activeIssue.titleZh}`}
                        style={{ objectPosition: activeIssue.imagePosition }}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute top-3 left-3 bg-[#FAF8F4]/92 px-2.5 py-1 font-mono text-[10px] tracking-[0.18em] text-[#141413]">
                        {activeIssue.volume} · {activeIssue.season}
                      </div>
                    </div>

                    <p
                      style={EDITORIAL_SERIF_STYLE}
                      className="mt-5 text-sm leading-[1.9] text-[#141413]/78"
                    >
                      {activeIssue.excerpt}
                    </p>

                    <div className="mt-5 border-t border-black/10 pt-4">
                      <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#141413]/45">
                        SELECTED CONTENTS · 本期精选篇目
                      </p>
                      <ul className="mt-3 space-y-2">
                        {activeIssue.highlights.map((hl, idx) => (
                          <li
                            key={hl}
                            className="flex items-start gap-2.5 text-xs leading-relaxed text-[#141413]/75"
                          >
                            <span
                              className="mt-0.5 font-mono text-[10px]"
                              style={{ color: accent }}
                            >
                              0{idx + 1}
                            </span>
                            <span style={EDITORIAL_SERIF_STYLE}>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 5: CTA — Print Magazine Subscription & Minimalist Colophon Footer */}
      {showCta && (
        <section
          data-editorial-section="cta"
          className="relative border-t border-black/10 bg-[#F3EFE7]/65"
        >
          {/* Subscription Invitation */}
          <div className="mx-auto max-w-[1380px] px-5 py-24 sm:px-8 sm:py-32 lg:px-12">
            <div
              data-editorial-fade
              className="mx-auto max-w-3xl border border-black/10 bg-[#FAF8F4] px-6 py-12 text-center sm:px-12 sm:py-16"
            >
              <p
                className="font-mono text-[11px] tracking-[0.26em] uppercase"
                style={{ color: accent }}
              >
                PRINT SUBSCRIPTION · 纸质典藏季刊
              </p>

              <h2
                style={EDITORIAL_SERIF_STYLE}
                className="mt-5 text-3xl font-normal leading-[1.35] tracking-[0.04em] text-[#141413] sm:text-4xl"
              >
                让每一季的静谧光影，
                <br className="hidden sm:inline" />
                准时抵达您的书桌
              </h2>

              <p className="mx-auto mt-5 max-w-xl text-sm leading-[1.95] text-[#141413]/65 sm:text-base">
                每年春夏秋冬四期独立印制，采用 120g 日本竹尾棉纸与瑞士裸脊线装工艺，
                可 180° 完全摊平阅读。订阅年度纸刊即赠《冬至特刊》限定摄影明信片一组。
              </p>

              <AnimatePresence mode="wait">
                {subscribed ? (
                  <motion.div
                    key="subscribed"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    className="mx-auto mt-9 inline-flex items-center gap-3 border border-black/10 bg-[#F3EFE7] px-6 py-4 text-sm text-[#141413]"
                  >
                    <Check className="h-4 w-4" style={{ color: accent }} />
                    <span style={EDITORIAL_SERIF_STYLE}>
                      已登记订阅意向（{subscriberEmail}），发行部将于 24 小时内发送纸刊寄送确认函。
                    </span>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleSubscribe}
                    className="mx-auto mt-9 flex max-w-lg flex-col gap-3 sm:flex-row"
                  >
                    <label htmlFor="editorial-email" className="sr-only">
                      电子邮箱地址
                    </label>
                    <input
                      id="editorial-email"
                      type="email"
                      required
                      value={subscriberEmail}
                      onChange={(e) => setSubscriberEmail(e.target.value)}
                      placeholder="输入您的电子邮箱，获取年度订阅目录"
                      className="min-w-0 flex-1 border border-black/15 bg-transparent px-4 py-3.5 text-sm text-[#141413] placeholder:text-[#141413]/40 focus:border-[#141413] focus:outline-none"
                    />
                    <button
                      type="submit"
                      style={{ backgroundColor: accent }}
                      className="shrink-0 px-7 py-3.5 text-xs tracking-[0.18em] text-[#FAF8F4] transition-opacity hover:opacity-90"
                    >
                      {mergedConfig.ctaText}
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-mono text-[10px] tracking-[0.18em] text-[#141413]/45">
                <span>QUARTERLY · 每年四期</span>
                <span>·</span>
                <span>WORLDWIDE DISPATCH · 全球直邮</span>
                <span>·</span>
                <span>SOY INK · 大豆油墨印制</span>
              </div>
            </div>
          </div>

          {/* Minimalist Colophon Footer */}
          <footer className="border-t border-black/10">
            <div className="mx-auto max-w-[1380px] px-5 py-12 sm:px-8 lg:px-12">
              <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-end">
                <div className="min-w-0 md:col-span-5">
                  <p
                    style={EDITORIAL_SERIF_STYLE}
                    className="text-lg tracking-[0.14em] text-[#141413]"
                  >
                    {mergedConfig.brandName}
                  </p>
                  <p className="mt-2.5 max-w-sm text-xs leading-relaxed text-[#141413]/55">
                    独立文化与器物季刊。以慢阅读、建筑光影与手作工艺为线索，记录当代东方与北欧的静谧生活美学。
                  </p>
                </div>

                <div className="min-w-0 md:col-span-4">
                  <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#141413]/45">
                    COLOPHON · 编辑与印制
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#141413]/65">
                    编辑部：上海安福路 · 京都左京区 · 哥本哈根北港
                    <br />
                    版次：2026 冬至特刊 · 第十四卷第一印
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 md:col-span-3 md:justify-end">
                  <span className="font-mono text-[10px] tracking-[0.16em] text-[#141413]/45">
                    © 2026 MONOGRAPH
                  </span>
                  <button
                    type="button"
                    onClick={scrollToTop}
                    className="inline-flex items-center gap-1.5 border border-black/15 px-3.5 py-2 text-[11px] tracking-[0.14em] text-[#141413]/75 transition-colors hover:border-[#141413] hover:text-[#141413]"
                  >
                    <span>返回卷首</span>
                    <ArrowUp className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          </footer>
        </section>
      )}

      {/* Immersive Photographic Plate Lightbox Modal */}
      <AnimatePresence>
        {lightboxPlate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setLightboxPlate(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/88 p-4 backdrop-blur-sm sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-label={lightboxPlate.titleZh}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto border border-white/15 bg-[#FAF8F4] p-4 sm:p-7"
            >
              <div className="mb-4 flex items-center justify-between gap-4 border-b border-black/10 pb-3">
                <div className="min-w-0">
                  <p
                    className="font-mono text-[10px] tracking-[0.2em] uppercase"
                    style={{ color: accent }}
                  >
                    {lightboxPlate.code} · {lightboxPlate.location}
                  </p>
                  <h3
                    style={EDITORIAL_SERIF_STYLE}
                    className="mt-1 truncate text-lg text-[#141413]"
                  >
                    {lightboxPlate.titleZh}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxPlate(null)}
                  aria-label="关闭图版赏析"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-black/15 text-[#141413] transition-colors hover:bg-[#141413] hover:text-[#FAF8F4]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-hidden border border-black/10 bg-[#EAE3D5]">
                <img
                  src={lightboxPlate.image}
                  alt={lightboxPlate.titleZh}
                  className="max-h-[65vh] w-full object-contain"
                />
              </div>

              <p
                style={EDITORIAL_SERIF_STYLE}
                className="mt-4 text-sm leading-[1.9] text-[#141413]/75"
              >
                {lightboxPlate.caption} {lightboxPlate.curatorNote}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
