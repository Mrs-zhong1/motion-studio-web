"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Compass,
  Crosshair,
  Layers,
  MapPin,
  Sparkles,
  Volume2,
  VolumeX,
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
  type EditableSlotKind,
} from "@/lib/whiteboard";
import {
  AuroraFluidShader,
  CardStackDeck,
  ChromaticBlobShader,
  CinematicPreloader,
  CurtainRevealImage,
  InfiniteDragCanvas,
  InteractiveGlobe3D,
  KineticSplitHeadline,
  LiquidGlassGrid,
  MagneticButton,
  ParticleField3D,
  ScrambleDecodeText,
  ScrollExplodeViewer,
  ScrollHighlightStory,
  SilkWaveShader,
  SpatialCamera3DStage,
  type CinematicPreloaderStyle,
} from "@/components/registry";
import { cn } from "@/lib/utils";
import {
  DEFAULT_SPATIAL3D_CONFIG,
  SPATIAL_ARTIFACTS,
  SPATIAL_CHAPTERS,
  SPATIAL_SALONS,
} from "./config";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface Spatial3DTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

const CHAPTER_NAV_ITEMS = [
  { id: "hero", num: "01", label: "序幕" },
  { id: "chapters", num: "02", label: "境域" },
  { id: "showcase", num: "03", label: "展厅" },
  { id: "cta", num: "04", label: "品鉴" },
] as const;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function getSlotRect(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return {
    top: r.top,
    left: r.left,
    width: r.width,
    height: r.height,
  };
}

export function Spatial3DTemplate({
  config,
  embedded = false,
}: Spatial3DTemplateProps) {
  const whiteboard = useOptionalWhiteboard();
  const rootRef = useRef<HTMLDivElement | null>(null);

  // Merge defaults -> whiteboard live config -> explicit prop overrides
  const merged = useMemo(() => {
    const base = normalizeTemplateConfig(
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
    return base;
  }, [config, whiteboard?.config]);

  const isEditMode = whiteboard?.mode === "edit";
  const selectedSlotId = whiteboard?.selectedSlot?.id ?? null;

  // Opening preloader state (quick lift, never blocks edit mode or embedded thumbnails)
  const [preloaderDone, setPreloaderDone] = useState(
    () => embedded || !merged.plugins.enablePreloader || isEditMode
  );

  // Sync preloader if user toggles enablePreloader on in preview mode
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

  // Safety auto-lift so preloader never stalls under any browser throttling
  useEffect(() => {
    if (preloaderDone || embedded || isEditMode) return;
    const timer = window.setTimeout(() => {
      setPreloaderDone(true);
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [preloaderDone, embedded, isEditMode]);

  // Local audio toggle fallback when outside WhiteboardProvider
  const [localSoundEnabled, setLocalSoundEnabled] = useState(
    merged.plugins.soundEnabled
  );
  const soundEnabled = whiteboard
    ? merged.plugins.soundEnabled
    : localSoundEnabled;

  useEffect(() => {
    tactileSound.setEnabled(soundEnabled);
  }, [soundEnabled]);

  const handleToggleSound = useCallback(() => {
    const next = !soundEnabled;
    tactileSound.setEnabled(next);
    if (next) {
      tactileSound.playChime();
    }
    if (whiteboard) {
      whiteboard.updatePlugins({ soundEnabled: next });
    } else {
      setLocalSoundEnabled(next);
    }
  }, [soundEnabled, whiteboard]);

  // Continuous scroll progress (0..1) driving the persistent 3D camera stage
  const [scrollProgress, setScrollProgress] = useState(0);
  const targetScrollRef = useRef(0);
  const smoothScrollRef = useRef(0);

  useEffect(() => {
    if (embedded) {
      setScrollProgress(0.16);
      return;
    }

    let rafId = 0;

    const computeScroll = () => {
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const passed = clamp01(-rect.top / totalScrollable);
      targetScrollRef.current = passed;
    };

    const tick = () => {
      const diff = targetScrollRef.current - smoothScrollRef.current;
      if (Math.abs(diff) > 0.0005) {
        smoothScrollRef.current += diff * 0.14;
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

  // Subtle GSAP reveal choreography for floating HUD chapter cards
  useGSAP(
    () => {
      if (embedded) return;
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      const cards = gsap.utils.toArray<HTMLElement>(".spatial-hud-reveal");
      cards.forEach((card) => {
        gsap.fromTo(
          card,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: Math.max(0.45, 0.85 / Math.max(0.4, merged.motionSpeed)),
            ease: "power3.out",
            scrollTrigger: {
              trigger: card,
              start: "top 86%",
              once: true,
            },
          }
        );
      });
    },
    { scope: rootRef, dependencies: [embedded, merged.motionSpeed] }
  );

  // Interactive showcase & booking state
  const [activeChapterId, setActiveChapterId] = useState(SPATIAL_CHAPTERS[0].id);
  const [activeArtifactIdx, setActiveArtifactIdx] = useState(0);
  const [activeSalonId, setActiveSalonId] = useState(SPATIAL_SALONS[0].id);
  const [bookedSalonId, setBookedSalonId] = useState<string | null>(null);

  const activeArtifact =
    SPATIAL_ARTIFACTS[activeArtifactIdx] ?? SPATIAL_ARTIFACTS[0];
  const activeSalon =
    SPATIAL_SALONS.find((s) => s.id === activeSalonId) ?? SPATIAL_SALONS[0];

  // Derived architectural telemetry
  const depthMeters = (1.18 + scrollProgress * 2.64).toFixed(2);
  const orbitDegrees = String(Math.round(18 + scrollProgress * 240)).padStart(
    3,
    "0"
  );
  const elevationDeg = (12.4 - scrollProgress * 24.8).toFixed(1);
  const activeSectionIdx =
    scrollProgress < 0.22
      ? 0
      : scrollProgress < 0.56
        ? 1
        : scrollProgress < 0.82
          ? 2
          : 3;

  // Whiteboard slot click handler (crisp blue highlight, zero blur)
  const handleSelectSlot = useCallback(
    (
      e: React.MouseEvent<HTMLElement>,
      id: string,
      kind: EditableSlotKind,
      label: string
    ) => {
      if (!isEditMode || !whiteboard) return;
      e.stopPropagation();
      tactileSound.playClick();
      whiteboard.selectSlot({
        id,
        kind,
        label,
        rect: getSlotRect(e.currentTarget),
      });
    },
    [isEditMode, whiteboard]
  );

  const slotHighlightClass = useCallback(
    (id: string) => {
      if (!isEditMode) return "";
      const isSelected = selectedSlotId === id;
      return cn(
        "relative cursor-pointer transition-shadow duration-150 rounded-xl",
        isSelected
          ? "ring-2 ring-[#38BDF8] ring-offset-2 ring-offset-[#071726]/80"
          : "hover:ring-1 hover:ring-[#38BDF8]/80"
      );
    },
    [isEditMode, selectedSlotId]
  );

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

  // Extract per-plugin tuned parameters
  const pluginParams = merged.plugins.pluginParams ?? {};
  const stagePlugin = merged.plugins.stagePlugin || "spatial-camera-3d";
  const headlinePlugin = merged.plugins.headlinePlugin || "default";
  const buttonPlugin = merged.plugins.buttonPlugin || "default";
  const galleryPlugin = merged.plugins.galleryPlugin || "default";

  // Dynamic persistent stage renderer
  const renderLivingStage = () => {
    const rawParams = (pluginParams[stagePlugin] ?? {}) as Record<
      string,
      unknown
    >;
    const stageClass = "h-full w-full";

    switch (stagePlugin) {
      case "aurora-fluid-shader":
        return (
          <AuroraFluidShader
            colorA={merged.accentColor}
            colorB="#103658"
            colorC="#F6E7C1"
            speed={merged.motionSpeed}
            enabled={merged.enableWebGL}
            {...(rawParams as Record<string, never>)}
            className={stageClass}
          />
        );
      case "silk-wave-shader":
        return (
          <SilkWaveShader
            colorBase="#071726"
            colorSilk={merged.accentColor}
            speed={merged.motionSpeed}
            enabled={merged.enableWebGL}
            {...(rawParams as Record<string, never>)}
            className={stageClass}
          />
        );
      case "chromatic-blob-shader":
        return (
          <ChromaticBlobShader
            colorPrimary={merged.accentColor}
            colorSecondary="#163E64"
            colorAccent="#E6DFD0"
            speed={merged.motionSpeed}
            enabled={merged.enableWebGL}
            {...(rawParams as Record<string, never>)}
            className={stageClass}
          />
        );
      case "liquid-glass-grid":
        return (
          <LiquidGlassGrid
            color={merged.accentColor}
            speed={merged.motionSpeed}
            enabled={merged.enableWebGL}
            {...(rawParams as Record<string, never>)}
            className={stageClass}
          />
        );
      case "particle-field-3d":
        return (
          <ParticleField3D
            color={merged.accentColor}
            speed={merged.motionSpeed}
            enabled={merged.enableWebGL}
            {...(rawParams as Record<string, never>)}
            className={stageClass}
          />
        );
      case "interactive-globe-3d":
        return (
          <InteractiveGlobe3D
            accentColor={merged.accentColor}
            arcColor="#F5E6C4"
            rotationSpeed={0.35 * merged.motionSpeed}
            enabled={merged.enableWebGL}
            {...(rawParams as Record<string, never>)}
            className={stageClass}
          />
        );
      case "spatial-camera-3d":
      case "default":
      default:
        return (
          <SpatialCamera3DStage
            accentColor={merged.accentColor}
            bgColor="#071726"
            scrollProgress={scrollProgress}
            speed={merged.motionSpeed}
            showHud={false}
            enabled={merged.enableWebGL}
            {...(rawParams as Record<string, never>)}
            className={stageClass}
          />
        );
    }
  };

  // Dynamic hero headline renderer
  const renderHeroHeadline = () => {
    const rawParams = (pluginParams[headlinePlugin] ?? {}) as Record<
      string,
      unknown
    >;

    if (headlinePlugin === "kinetic-split-headline") {
      return (
        <KineticSplitHeadline
          text={merged.heroTitle}
          speed={merged.motionSpeed}
          color="#F8F5EE"
          showReplay={false}
          {...(rawParams as Record<string, never>)}
          className="!min-h-0 !bg-transparent !border-0 !p-0 text-left"
        />
      );
    }

    if (headlinePlugin === "scramble-decode-text") {
      return (
        <ScrambleDecodeText
          text={merged.heroTitle}
          speed={merged.motionSpeed}
          accentColor={merged.accentColor}
          {...(rawParams as Record<string, never>)}
          className="!min-h-0 !bg-transparent !border-0 !p-0 text-left"
        />
      );
    }

    if (headlinePlugin === "scroll-highlight-story") {
      return (
        <ScrollHighlightStory
          text={merged.heroTitle.replace(/\n/g, " · ")}
          accentColor={merged.accentColor}
          progress={clamp01(0.45 + scrollProgress * 2.2)}
          {...(rawParams as Record<string, never>)}
          className="!min-h-0 !bg-transparent !border-0 !p-0"
        />
      );
    }

    return (
      <CjkSplitText
        text={merged.heroTitle}
        mode="mask-lines"
        as="h1"
        duration={Math.max(0.45, 0.9 / Math.max(0.4, merged.motionSpeed))}
        stagger={0.07}
        className="font-serif text-4xl font-light leading-[1.12] tracking-[0.04em] text-[#F8F5EE] sm:text-5xl lg:text-[4.25rem]"
      />
    );
  };

  // Dynamic primary CTA button renderer
  const renderHeroCta = () => {
    const rawParams = (pluginParams[buttonPlugin] ?? {}) as Record<
      string,
      unknown
    >;

    if (buttonPlugin === "magnetic-button") {
      return (
        <MagneticButton
          label={merged.ctaText}
          accentColor={merged.accentColor}
          onClick={() => scrollToSection("cta")}
          {...(rawParams as Record<string, never>)}
        />
      );
    }

    return (
      <button
        type="button"
        onMouseEnter={() => tactileSound.playHover()}
        onClick={() => scrollToSection("cta")}
        className="group inline-flex items-center gap-3 rounded-full border px-6 py-3.5 text-sm font-medium tracking-[0.12em] text-[#071726] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
        style={{
          backgroundColor: merged.accentColor,
          borderColor: merged.accentColor,
          boxShadow: `0 12px 36px -10px ${merged.accentColor}88`,
        }}
      >
        <span>{merged.ctaText}</span>
        <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </button>
    );
  };

  // Dynamic showcase gallery renderer
  const renderShowcaseGallery = () => {
    const rawParams = (pluginParams[galleryPlugin] ?? {}) as Record<
      string,
      unknown
    >;

    if (galleryPlugin === "infinite-drag-canvas") {
      return (
        <InfiniteDragCanvas
          accentColor={merged.accentColor}
          {...(rawParams as Record<string, never>)}
          className="min-h-[480px] sm:min-h-[540px]"
        />
      );
    }

    if (galleryPlugin === "card-stack-deck") {
      return (
        <CardStackDeck
          {...(rawParams as Record<string, never>)}
          className="min-h-[460px] sm:min-h-[520px]"
        />
      );
    }

    if (galleryPlugin === "scroll-explode-viewer") {
      return (
        <ScrollExplodeViewer
          accentColor={merged.accentColor}
          explodeProgress={clamp01((scrollProgress - 0.36) * 2.4 + 0.2)}
          {...(rawParams as Record<string, never>)}
          className="min-h-[480px] sm:min-h-[540px]"
        />
      );
    }

    if (galleryPlugin === "curtain-reveal-image") {
      return (
        <CurtainRevealImage
          curtainColor={merged.accentColor}
          imageSrc={activeArtifact.image}
          caption={`${activeArtifact.titleZh} · ${activeArtifact.location}`}
          {...(rawParams as Record<string, never>)}
          className="min-h-[440px] sm:min-h-[500px]"
        />
      );
    }

    // Default bespoke architectural specimen exhibition over the 3D world
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Specimen selector list */}
        <div className="flex flex-col gap-3 lg:col-span-4">
          {SPATIAL_ARTIFACTS.map((item, idx) => {
            const isActive = idx === activeArtifactIdx;
            return (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => tactileSound.playHover()}
                onClick={(e) => {
                  if (isEditMode) return;
                  e.stopPropagation();
                  tactileSound.playClick();
                  setActiveArtifactIdx(idx);
                }}
                className={cn(
                  "group relative flex flex-col gap-2 rounded-2xl border p-5 text-left transition-all duration-300",
                  isActive
                    ? "border-white/25 bg-[#0A1F33]/80 shadow-[0_18px_50px_-24px_rgba(0,0,0,0.85)]"
                    : "border-white/10 bg-[#071726]/45 hover:border-white/20 hover:bg-[#0A1F33]/60"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono text-[10px] tracking-[0.22em]"
                    style={{
                      color: isActive
                        ? merged.accentColor
                        : "rgba(248,245,238,0.48)",
                    }}
                  >
                    {item.code}
                  </span>
                  <span className="font-mono text-[10px] text-white/40">
                    {item.year}
                  </span>
                </div>
                <h3 className="text-base font-medium tracking-wide text-[#F8F5EE]">
                  {item.titleZh}
                </h3>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/45">
                  {item.titleEn}
                </p>
                <div className="mt-1 flex items-center gap-2 text-[11px] text-white/55">
                  <MapPin className="h-3 w-3 shrink-0 opacity-70" />
                  <span className="truncate">{item.location}</span>
                </div>
                {isActive && (
                  <span
                    className="absolute inset-y-4 left-0 w-[2px] rounded-full"
                    style={{ backgroundColor: merged.accentColor }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Luminous architectural plate & optical telemetry */}
        <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#071726]/65 backdrop-blur-md lg:col-span-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeArtifact.id}
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex h-full flex-col"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeArtifact.image}
                  alt={activeArtifact.titleZh}
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071726] via-[#071726]/20 to-transparent" />

                {/* Architectural frame crosshairs inside plate */}
                <div className="pointer-events-none absolute inset-3 border border-white/10">
                  <span className="absolute -left-[3px] -top-[3px] h-1.5 w-1.5 border-l border-t border-white/50" />
                  <span className="absolute -right-[3px] -top-[3px] h-1.5 w-1.5 border-r border-t border-white/50" />
                  <span className="absolute -bottom-[3px] -left-[3px] h-1.5 w-1.5 border-b border-l border-white/50" />
                  <span className="absolute -bottom-[3px] -right-[3px] h-1.5 w-1.5 border-b border-r border-white/50" />
                </div>

                <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p
                      className="font-mono text-[10px] tracking-[0.24em]"
                      style={{ color: merged.accentColor }}
                    >
                      {activeArtifact.code} · {activeArtifact.dimensions}
                    </p>
                    <h4 className="mt-1 font-serif text-xl font-light text-[#F8F5EE] sm:text-2xl">
                      {activeArtifact.titleZh}
                    </h4>
                  </div>
                  <span className="rounded-full border border-white/15 bg-[#071726]/75 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-white/75">
                    {activeArtifact.location}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3 sm:p-6">
                <p className="text-sm leading-relaxed text-white/70 sm:col-span-3">
                  {activeArtifact.description}
                </p>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                  <div className="font-mono text-[10px] tracking-[0.18em] text-white/40">
                    MATERIAL · 材质
                  </div>
                  <div className="mt-1 text-xs text-white/85">
                    {activeArtifact.material}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                  <div className="font-mono text-[10px] tracking-[0.18em] text-white/40">
                    OPTICS · 光场
                  </div>
                  <div className="mt-1 text-xs text-white/85">
                    {activeArtifact.lighting}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                  <div className="font-mono text-[10px] tracking-[0.18em] text-white/40">
                    SCALE · 尺度
                  </div>
                  <div className="mt-1 font-mono text-xs text-white/85">
                    {activeArtifact.dimensions}
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    );
  };

  const preloaderStyle = (
    (pluginParams["cinematic-preloader"] as { style?: CinematicPreloaderStyle })
      ?.style ?? "split-curtain"
  );

  return (
    <div
      ref={rootRef}
      onClick={(e) => handleSelectSlot(e, "stage", "stage", "3D 空间舞台背景")}
      className={cn(
        "relative w-full max-w-full overflow-x-clip bg-[#071726] text-[#F8F5EE] selection:bg-[#D4AF37]/30 selection:text-white",
        embedded ? "min-h-[720px]" : "min-h-screen",
        isEditMode && selectedSlotId === "stage"
          ? "ring-2 ring-inset ring-[#38BDF8]"
          : ""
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
              bgColor="#071726"
              accentColor={merged.accentColor}
              contained={false}
              onComplete={() => setPreloaderDone(true)}
            />
          </div>
        )}

      {/* ================================================================= */}
      {/* SINGLE PERSISTENT FULL-VIEWPORT LIVING 3D STAGE (ANTI-PPT CORE)   */}
      {/* ================================================================= */}
      <div
        className={cn(
          embedded ? "absolute inset-0" : "fixed inset-0",
          "z-0 overflow-hidden bg-[#071726]"
        )}
        aria-hidden="true"
      >
        {renderLivingStage()}

        {/* Atmospheric sapphire depth vignette so HUD typography stays razor-legible */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 62% 46%, rgba(7,23,38,0.08) 0%, rgba(7,23,38,0.48) 58%, rgba(4,13,22,0.86) 100%)",
          }}
        />
      </div>

      {/* ================================================================= */}
      {/* ARCHITECTURAL CROSSHAIR GRID & LIVE FOCAL TELEMETRY OVERLAY       */}
      {/* ================================================================= */}
      <div
        className={cn(
          embedded ? "absolute inset-0" : "fixed inset-0",
          "pointer-events-none z-10 overflow-hidden"
        )}
        aria-hidden="true"
      >
        {/* Ultra-fine 1px architectural perimeter frame */}
        <div className="absolute inset-3 border border-white/[0.07] sm:inset-5" />

        {/* Vertical 1/3 alignment hairlines (pear.no signature architectural detail) */}
        <div className="absolute inset-y-5 left-1/3 hidden w-px bg-white/[0.05] lg:block" />
        <div className="absolute inset-y-5 left-2/3 hidden w-px bg-white/[0.05] lg:block" />

        {/* Corner architectural + crosshairs */}
        <Crosshair className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-white/30 sm:left-4 sm:top-4" />
        <Crosshair className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-white/30 sm:right-4 sm:top-4" />
        <Crosshair className="absolute bottom-2.5 left-2.5 h-3.5 w-3.5 text-white/30 sm:bottom-4 sm:left-4" />
        <Crosshair className="absolute bottom-2.5 right-2.5 h-3.5 w-3.5 text-white/30 sm:bottom-4 sm:right-4" />

        {/* Bottom-left live focal telemetry readout */}
        <div className="absolute bottom-6 left-6 hidden items-center gap-3 rounded-full border border-white/10 bg-[#071726]/60 px-3.5 py-1.5 font-mono text-[10px] tracking-[0.2em] text-white/70 backdrop-blur-md sm:flex">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: merged.accentColor }}
          />
          <span>DEPTH {depthMeters}m</span>
          <span className="text-white/25">·</span>
          <span>CAM ORBIT {orbitDegrees}°</span>
          <span className="hidden text-white/25 md:inline">·</span>
          <span className="hidden md:inline">ELEV {elevationDeg}°</span>
        </div>

        {/* Right-edge hairline orbital scroll progress rail */}
        {!embedded && (
          <div className="absolute right-7 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex">
            <span className="font-mono text-[9px] tracking-[0.2em] text-white/45">
              0{activeSectionIdx + 1}
            </span>
            <div className="relative h-28 w-px bg-white/15">
              <div
                className="absolute left-0 top-0 w-px transition-all duration-150"
                style={{
                  height: `${Math.max(8, Math.round(scrollProgress * 100))}%`,
                  backgroundColor: merged.accentColor,
                }}
              />
            </div>
            <span className="font-mono text-[9px] tracking-[0.2em] text-white/35">
              04
            </span>
          </div>
        )}
      </div>

      {/* Edit-mode stage badge indicator */}
      {isEditMode && (
        <div className="pointer-events-none fixed bottom-6 right-6 z-40 hidden items-center gap-2 rounded-full border border-[#38BDF8]/60 bg-[#071726]/95 px-3 py-1 font-mono text-[11px] text-[#38BDF8] shadow-lg sm:flex">
          <span>STAGE: {stagePlugin}</span>
          <span className="text-white/30">·</span>
          <span>点击空白处选中 3D 舞台</span>
        </div>
      )}

      {/* ================================================================= */}
      {/* FLOATING ARCHITECTURAL HEADER                                     */}
      {/* ================================================================= */}
      <header className="sticky top-0 z-30 w-full px-4 pt-4 sm:px-8 sm:pt-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-full border border-white/12 bg-[#071726]/60 px-4 py-2.5 backdrop-blur-md sm:px-6">
          {/* Brand Slot */}
          <div
            onClick={(e) => handleSelectSlot(e, "brand", "brand", "品牌标识")}
            className={cn(
              "flex min-w-0 items-center gap-2.5 px-2 py-1",
              slotHighlightClass("brand")
            )}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{
                backgroundColor: merged.accentColor,
                boxShadow: `0 0 12px ${merged.accentColor}`,
              }}
            />
            <span className="truncate font-serif text-sm tracking-[0.16em] text-[#F8F5EE] sm:text-base">
              {merged.brandName}
            </span>
          </div>

          {/* Chapter Navigation */}
          <nav
            aria-label="空间章节导航"
            className="hidden items-center gap-1 md:flex"
          >
            {CHAPTER_NAV_ITEMS.filter(
              (item) => merged.enabledSections[item.id] !== false
            ).map((item, idx) => {
              const isCurrent = idx === activeSectionIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => tactileSound.playHover()}
                  onClick={(e) => {
                    e.stopPropagation();
                    scrollToSection(item.id);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs tracking-[0.14em] transition-colors",
                    isCurrent
                      ? "bg-white/10 text-[#F8F5EE]"
                      : "text-white/55 hover:text-white"
                  )}
                >
                  <span
                    className="font-mono text-[10px]"
                    style={{
                      color: isCurrent
                        ? merged.accentColor
                        : "rgba(255,255,255,0.35)",
                    }}
                  >
                    {item.num}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Audio Toggle + Compact CTA */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleToggleSound();
              }}
              aria-label={soundEnabled ? "关闭微交互声效" : "开启微交互声效"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/75 transition-colors hover:border-white/30 hover:text-white"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onMouseEnter={() => tactileSound.playHover()}
              onClick={(e) => {
                e.stopPropagation();
                scrollToSection("cta");
              }}
              className="hidden rounded-full border px-4 py-1.5 text-xs font-medium tracking-[0.12em] transition-colors sm:inline-flex"
              style={{
                borderColor: `${merged.accentColor}66`,
                color: merged.accentColor,
              }}
            >
              {merged.ctaText}
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================= */}
      {/* FLOATING EDITORIAL HUD CHAPTERS OVER LIVING 3D WORLD              */}
      {/* ================================================================= */}
      <main className="relative z-20 mx-auto w-full max-w-7xl px-4 sm:px-8">
        {/* CHAPTER 1: HERO — ASYMMETRIC FLOATING HUD */}
        {merged.enabledSections.hero !== false && (
          <section
            data-spatial-section="hero"
            className="flex min-h-[86vh] flex-col justify-between py-12 sm:py-16 lg:py-20"
          >
            {/* Top telemetry strip */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#071726]/55 px-3.5 py-1.5 backdrop-blur-md">
                <Sparkles
                  className="h-3.5 w-3.5"
                  style={{ color: merged.accentColor }}
                />
                <span className="font-mono text-[10px] tracking-[0.22em] text-white/75">
                  SPATIAL ARCHITECTURE · 2026 EDITION
                </span>
              </div>
              <div className="font-mono text-[10px] tracking-[0.22em] text-white/50">
                STAGE · {stagePlugin.toUpperCase()}
              </div>
            </div>

            {/* Main asymmetric editorial hero block — leaves right/center 3D monolith open */}
            <div className="my-auto grid grid-cols-1 items-end gap-10 py-10 lg:grid-cols-12">
              <div className="flex flex-col items-start gap-6 lg:col-span-7">
                {/* Headline Slot */}
                <div
                  onClick={(e) =>
                    handleSelectSlot(e, "headline", "headline", "主标题排版")
                  }
                  className={cn("w-full p-2 -m-2", slotHighlightClass("headline"))}
                >
                  {isEditMode && (
                    <span className="mb-1.5 inline-block rounded bg-[#38BDF8] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#071726]">
                      主标题 · {headlinePlugin}
                    </span>
                  )}
                  {renderHeroHeadline()}
                </div>

                {/* Subtitle Slot */}
                <div
                  onClick={(e) =>
                    handleSelectSlot(e, "subtitle", "subtitle", "副标题导语")
                  }
                  className={cn(
                    "max-w-xl rounded-2xl border border-white/10 bg-[#071726]/50 p-4 backdrop-blur-md sm:p-5",
                    slotHighlightClass("subtitle")
                  )}
                >
                  {isEditMode && (
                    <span className="mb-1.5 inline-block rounded bg-[#38BDF8] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#071726]">
                      副标题导语
                    </span>
                  )}
                  <p className="text-sm leading-relaxed text-white/78 sm:text-base">
                    {merged.heroSubtitle}
                  </p>
                </div>

                {/* Primary CTA Slot */}
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <div
                    onClick={(e) =>
                      handleSelectSlot(e, "cta", "cta", "主行动按钮")
                    }
                    className={cn("p-1 -m-1", slotHighlightClass("cta"))}
                  >
                    {renderHeroCta()}
                  </div>

                  <button
                    type="button"
                    onMouseEnter={() => tactileSound.playHover()}
                    onClick={(e) => {
                      e.stopPropagation();
                      scrollToSection("chapters");
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#071726]/50 px-5 py-3.5 text-xs tracking-[0.16em] text-white/80 backdrop-blur-md transition-colors hover:border-white/30 hover:text-white"
                  >
                    <span>进入三维轨道</span>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Right floating orbital coordinate card */}
              <div className="flex lg:col-span-5 lg:justify-end">
                <div className="w-full max-w-xs rounded-2xl border border-white/12 bg-[#071726]/55 p-5 backdrop-blur-md">
                  <div className="flex items-center justify-between text-[10px] font-mono tracking-[0.2em] text-white/50">
                    <span className="inline-flex items-center gap-1.5">
                      <Compass
                        className="h-3.5 w-3.5"
                        style={{ color: merged.accentColor }}
                      />
                      LIVE TELEMETRY
                    </span>
                    <span>60 FPS</span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
                    <div>
                      <div className="font-mono text-[10px] text-white/40">
                        FOCAL DEPTH
                      </div>
                      <div
                        className="mt-1 font-mono text-lg font-medium"
                        style={{ color: merged.accentColor }}
                      >
                        {depthMeters}m
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] text-white/40">
                        CAM ORBIT
                      </div>
                      <div className="mt-1 font-mono text-lg font-medium text-[#F8F5EE]">
                        {orbitDegrees}°
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-white/55">
                    向下滚动页面，镜头将沿空间轨道平滑环绕并深入中央黄金雕塑。
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* CHAPTER 2: 3D ORBIT NARRATIVE CHAPTERS (STAGGERED FLOATING GLASS HUD) */}
        {merged.enabledSections.chapters !== false && (
          <section
            data-spatial-section="chapters"
            className="py-16 sm:py-24 lg:py-32"
          >
            <div className="mb-12 flex flex-col gap-3 sm:mb-16">
              <span
                className="font-mono text-[11px] tracking-[0.26em]"
                style={{ color: merged.accentColor }}
              >
                02 / ORBITAL NARRATIVE · 三维轨道叙事
              </span>
              <h2 className="font-serif text-3xl font-light tracking-wide text-[#F8F5EE] sm:text-4xl">
                空间随视线展开，而非翻页切换
              </h2>
            </div>

            <div className="flex flex-col gap-12 sm:gap-20 lg:gap-28">
              {SPATIAL_CHAPTERS.map((chapter) => {
                const isSelected = activeChapterId === chapter.id;
                return (
                  <div
                    key={chapter.id}
                    className={cn(
                      "spatial-hud-reveal flex w-full",
                      chapter.align === "right"
                        ? "justify-end"
                        : "justify-start"
                    )}
                  >
                    <article
                      onMouseEnter={() => tactileSound.playHover()}
                      onClick={(e) => {
                        if (isEditMode) return;
                        e.stopPropagation();
                        tactileSound.playClick();
                        setActiveChapterId(chapter.id);
                      }}
                      className={cn(
                        "w-full max-w-lg rounded-3xl border p-6 backdrop-blur-md transition-all duration-300 sm:p-8",
                        isSelected
                          ? "border-white/25 bg-[#0A2036]/75 shadow-[0_24px_70px_-28px_rgba(0,0,0,0.85)]"
                          : "border-white/12 bg-[#071726]/55 hover:border-white/22 hover:bg-[#0A2036]/65"
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="font-mono text-xs font-semibold tracking-[0.2em]"
                            style={{ color: merged.accentColor }}
                          >
                            CH.{chapter.index}
                          </span>
                          <span className="font-mono text-[10px] tracking-[0.18em] text-white/50">
                            {chapter.depthLabel} · {chapter.orbitLabel}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] tracking-[0.14em] text-white/40">
                          {chapter.coordinate}
                        </span>
                      </div>

                      <h3 className="mt-5 font-serif text-2xl font-light text-[#F8F5EE] sm:text-[1.7rem]">
                        {chapter.titleZh}
                      </h3>
                      <p className="mt-1 font-mono text-[11px] tracking-[0.18em] text-white/45">
                        {chapter.titleEn}
                      </p>
                      <p className="mt-4 text-sm leading-relaxed text-white/75">
                        {chapter.summary}
                      </p>

                      <div className="mt-6 grid grid-cols-2 gap-3">
                        {chapter.specs.map((spec) => (
                          <div
                            key={spec.label}
                            className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5"
                          >
                            <div className="text-[10px] tracking-[0.14em] text-white/45">
                              {spec.label}
                            </div>
                            <div className="mt-1 text-xs font-medium text-[#F8F5EE]">
                              {spec.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* CHAPTER 3: DIGITAL SCULPTURE SHOWCASE / LIVE GALLERY PLUGIN SLOT */}
        {merged.enabledSections.showcase !== false && (
          <section
            data-spatial-section="showcase"
            className="py-16 sm:py-24 lg:py-28"
          >
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span
                  className="font-mono text-[11px] tracking-[0.26em]"
                  style={{ color: merged.accentColor }}
                >
                  03 / SPATIAL GALLERY · 数字雕塑展厅
                </span>
                <h2 className="mt-2 font-serif text-3xl font-light tracking-wide text-[#F8F5EE] sm:text-4xl">
                  建筑光场与材质图谱
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#071726]/60 px-3.5 py-1.5 font-mono text-[10px] tracking-[0.18em] text-white/65 backdrop-blur-md">
                <Layers
                  className="h-3.5 w-3.5"
                  style={{ color: merged.accentColor }}
                />
                <span>
                  GALLERY:{" "}
                  {galleryPlugin === "default"
                    ? "ARCHITECTURAL PLATES"
                    : galleryPlugin.toUpperCase()}
                </span>
              </div>
            </div>

            {/* Editable Gallery Plugin Slot */}
            <div
              onClick={(e) =>
                handleSelectSlot(e, "gallery", "gallery", "雕塑展厅插件槽")
              }
              className={cn(
                "rounded-3xl border border-white/12 bg-[#071726]/50 p-4 backdrop-blur-md sm:p-6",
                slotHighlightClass("gallery")
              )}
            >
              {isEditMode && (
                <div className="mb-3 flex items-center justify-between">
                  <span className="inline-block rounded bg-[#38BDF8] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#071726]">
                    展厅插件槽 · {galleryPlugin}
                  </span>
                  <span className="font-mono text-[10px] text-[#38BDF8]">
                    点击切换画廊动效插件
                  </span>
                </div>
              )}
              {renderShowcaseGallery()}
            </div>
          </section>
        )}

        {/* CHAPTER 4: PRIVATE SALON RESERVATION & ARCHITECTURAL FOOTER */}
        {merged.enabledSections.cta !== false && (
          <section
            data-spatial-section="cta"
            className="pb-16 pt-16 sm:pb-24 sm:pt-24"
          >
            <div className="spatial-hud-reveal rounded-3xl border border-white/15 bg-[#071726]/68 p-6 backdrop-blur-md sm:p-10 lg:p-12">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-5">
                  <span
                    className="font-mono text-[11px] tracking-[0.26em]"
                    style={{ color: merged.accentColor }}
                  >
                    04 / PRIVATE VIEWING · 私人空间品鉴
                  </span>
                  <h2 className="mt-3 font-serif text-3xl font-light leading-snug text-[#F8F5EE] sm:text-4xl">
                    步入真实光场
                    <br />
                    预约专属建筑策展导览
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-white/70">
                    选择您所在城市的境域光场展厅。每次品鉴仅接待一组宾客，由空间建筑师全程演示实时三维光影装置与定制方案。
                  </p>
                </div>

                <div className="flex flex-col gap-3 lg:col-span-7">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {SPATIAL_SALONS.map((salon) => {
                      const isSelected = salon.id === activeSalonId;
                      return (
                        <button
                          key={salon.id}
                          type="button"
                          onMouseEnter={() => tactileSound.playHover()}
                          onClick={(e) => {
                            if (isEditMode) return;
                            e.stopPropagation();
                            tactileSound.playClick();
                            setActiveSalonId(salon.id);
                            setBookedSalonId(null);
                          }}
                          className={cn(
                            "flex flex-col justify-between rounded-2xl border p-4 text-left transition-all",
                            isSelected
                              ? "border-white/30 bg-white/[0.08]"
                              : "border-white/10 bg-white/[0.02] hover:border-white/20"
                          )}
                        >
                          <div>
                            <div
                              className="font-mono text-[10px] tracking-[0.16em]"
                              style={{
                                color: isSelected
                                  ? merged.accentColor
                                  : "rgba(255,255,255,0.45)",
                              }}
                            >
                              {salon.cityEn}
                            </div>
                            <div className="mt-1.5 text-sm font-medium text-[#F8F5EE]">
                              {salon.cityZh}
                            </div>
                            <div className="mt-1 text-xs text-white/55">
                              {salon.venue}
                            </div>
                          </div>
                          <div className="mt-3 border-t border-white/10 pt-2 font-mono text-[10px] text-white/45">
                            本周余席 {salon.slotsLeft}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Confirmation bar */}
                  <div className="mt-2 flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:px-5">
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] tracking-[0.18em] text-white/45">
                        {activeSalon.coordinate} · {activeSalon.schedule}
                      </div>
                      <div className="mt-1 truncate text-sm text-[#F8F5EE]">
                        {activeSalon.cityZh} — {activeSalon.venue}
                      </div>
                    </div>

                    <button
                      type="button"
                      onMouseEnter={() => tactileSound.playHover()}
                      onClick={(e) => {
                        if (isEditMode) return;
                        e.stopPropagation();
                        tactileSound.playChime();
                        setBookedSalonId(activeSalon.id);
                      }}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#071726] transition-transform hover:scale-[1.02] active:scale-[0.98]"
                      style={{ backgroundColor: merged.accentColor }}
                    >
                      {bookedSalonId === activeSalon.id ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>已登记品鉴邀请</span>
                        </>
                      ) : (
                        <>
                          <span>{merged.ctaText}</span>
                          <ArrowUpRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Minimal Architectural Footer */}
              <footer className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-3 text-xs text-white/50">
                  <span className="font-serif tracking-[0.16em] text-white/80">
                    {merged.brandName}
                  </span>
                  <span className="text-white/20">·</span>
                  <span className="font-mono text-[10px] tracking-[0.18em]">
                    DEPTH {depthMeters}m · ORBIT {orbitDegrees}°
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    if (isEditMode) return;
                    e.stopPropagation();
                    tactileSound.playClick();
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.18em] text-white/60 transition-colors hover:text-white"
                >
                  <span>返回轨道起点</span>
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
              </footer>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
