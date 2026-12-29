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
  Aperture,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Layers,
  MoveHorizontal,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { CjkSplitText, tactileSound } from "@/lib/motion";
import {
  normalizePluginBindings,
  normalizeTemplateConfig,
  useOptionalWhiteboard,
  type TemplateCustomConfig,
} from "@/lib/whiteboard";
import {
  ButtonPluginRenderer,
  EditableSlot,
  GalleryPluginRenderer,
  HeadlinePluginRenderer,
  StagePluginRenderer,
} from "@/components/whiteboard";
import {
  AsciiDitherShader,
  CinematicPreloader,
  FlutedGlassShader,
  KineticTickerRibbon,
  MeshAuroraGradient,
} from "@/components/registry";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PRISM_OPTICS_CONFIG,
  PRISM_OPTICS_MANIFESTO_LINES,
  PRISM_OPTICS_MODES,
  PRISM_OPTICS_RIBBON_ITEMS,
  PRISM_OPTICS_WORKS,
  type PrismOpticsModeId,
  type PrismOpticsWork,
} from "./config";

export interface PrismOpticsTemplateProps {
  config?: Partial<TemplateCustomConfig>;
  embedded?: boolean;
}

type OpticalLabMode = "reveal" | "full-fluted";

interface OpticalSpecimenCardProps {
  work: PrismOpticsWork;
  index: number;
  accentColor: string;
  isEditMode: boolean;
  soundEnabled: boolean;
  labMode: OpticalLabMode;
  ribPitchPx: number;
  layoutClass: string;
  aspectClass: string;
  onSelectWork: (index: number) => void;
}

function OpticalSpecimenCard({
  work,
  index,
  accentColor,
  isEditMode,
  soundEnabled,
  labMode,
  ribPitchPx,
  layoutClass,
  aspectClass,
  onSelectWork,
}: OpticalSpecimenCardProps) {
  const defaultSplits = [46, 54, 48];
  const initialSplit = defaultSplits[index % defaultSplits.length];
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [revealPct, setRevealPct] = useState<number>(initialSplit);
  const [sheenX, setSheenX] = useState<number>(initialSplit);
  const [isInteracting, setIsInteracting] = useState<boolean>(false);

  const updateFromClientX = useCallback(
    (clientX: number, updateReveal: boolean) => {
      const el = viewportRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPct = ((clientX - rect.left) / rect.width) * 100;
      const clampedPct = Math.max(4, Math.min(96, rawPct));
      setSheenX(clampedPct);
      if (updateReveal) {
        setRevealPct(clampedPct);
      }
    },
    []
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isEditMode) return;
      setIsInteracting(true);
      updateFromClientX(e.clientX, labMode === "reveal");
    },
    [isEditMode, labMode, updateFromClientX]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isEditMode) return;
      // Do not intercept clicks on explicit interactive child buttons
      if ((e.target as HTMLElement).closest("button")) return;
      setIsInteracting(true);
      updateFromClientX(e.clientX, labMode === "reveal");
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failures on synthetic pointer events
      }
    },
    [isEditMode, labMode, updateFromClientX]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      setIsInteracting(false);
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore release failures
        }
      }
    },
    []
  );

  const handlePointerLeave = useCallback(() => {
    setIsInteracting(false);
  }, []);

  const handleSliderKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (isEditMode || labMode !== "reveal") return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setRevealPct((prev) => Math.max(4, prev - 5));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setRevealPct((prev) => Math.min(96, prev + 5));
      } else if (e.key === "Home") {
        e.preventDefault();
        setRevealPct(4);
      } else if (e.key === "End") {
        e.preventDefault();
        setRevealPct(96);
      }
    },
    [isEditMode, labMode]
  );

  const curtainLeftPct = labMode === "full-fluted" ? 0 : revealPct;
  const ridgeEdgePx = Math.max(2, Math.round(ribPitchPx * 0.18));
  const coreEndPx = Math.round(ribPitchPx * 0.48);
  const troughPx = Math.round(ribPitchPx * 0.8);
  const dispersionPx = Math.max(troughPx + 1, ribPitchPx - 2);

  return (
    <article
      data-ms-card="true"
      data-specimen-id={work.id}
      className={cn("group relative", layoutClass)}
    >
      <div
        ref={viewportRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerLeave}
        onPointerLeave={handlePointerLeave}
        className={cn(
          "relative overflow-hidden rounded-xl border border-white/15 bg-[#0A0F1C] shadow-[0_24px_80px_rgba(0,0,0,0.55)] transition-colors duration-300",
          aspectClass,
          !isEditMode &&
            (labMode === "reveal"
              ? "cursor-ew-resize touch-pan-y select-none hover:border-white/30"
              : "cursor-default select-none hover:border-white/25")
        )}
      >
        {/* Razor-sharp underlying specimen image — always directly selectable & replaceable in Whiteboard edit mode */}
        <img
          src={work.image}
          alt={work.title}
          draggable={false}
          className="h-full w-full object-cover"
        />

        {/* Interactive Ribbed Fluted-Glass Optical Curtain (hidden in Whiteboard edit mode so <img> is unobscured) */}
        {!isEditMode && (
          <>
            <div
              aria-hidden="true"
              data-optical-curtain="true"
              className={cn(
                "pointer-events-none absolute inset-y-0 right-0 overflow-hidden",
                !isInteracting &&
                  "transition-[left] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              )}
              style={{
                left: `${curtainLeftPct}%`,
                backdropFilter: "blur(10px) saturate(145%) contrast(1.08)",
                WebkitBackdropFilter: "blur(10px) saturate(145%) contrast(1.08)",
              }}
            >
              {/* Primary cylindrical fluted-glass vertical refraction ribs */}
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `repeating-linear-gradient(90deg, rgba(255,255,255,0.24) 0px, rgba(255,255,255,0.06) ${ridgeEdgePx}px, rgba(8,13,26,0.06) ${coreEndPx}px, rgba(3,6,15,0.44) ${troughPx}px, ${accentColor}33 ${dispersionPx}px, rgba(255,255,255,0.22) ${ribPitchPx}px)`,
                }}
              />

              {/* Subtle RGB chromatic prism micro-dispersion layer */}
              <div
                className="absolute inset-0 opacity-60 mix-blend-screen"
                style={{
                  backgroundImage: `repeating-linear-gradient(90deg, transparent 0px, rgba(167,139,250,0.16) ${Math.round(ribPitchPx * 0.28)}px, transparent ${Math.round(ribPitchPx * 0.62)}px, ${accentColor}22 ${ribPitchPx}px)`,
                }}
              />

              {/* Pointer-reactive diagonal specular glass reflection */}
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(112deg, transparent ${Math.max(0, sheenX - 36)}%, rgba(255,255,255,0.18) ${Math.max(4, sheenX - 8)}%, rgba(255,255,255,0.04) ${Math.min(96, sheenX + 14)}%, transparent ${Math.min(100, sheenX + 38)}%)`,
                }}
              />

              {/* Frosted top/bottom glass edge inner bevel */}
              <div
                className="absolute inset-0"
                style={{
                  boxShadow:
                    "inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -1px 0 rgba(255,255,255,0.08)",
                }}
              />
            </div>

            {/* Physical Prism Seam & Interactive Comparison Slider Handle (reveal mode) */}
            {labMode === "reveal" && (
              <div
                role="slider"
                tabIndex={0}
                aria-label={`${work.title} 长虹玻璃透视滑块`}
                aria-valuemin={4}
                aria-valuemax={96}
                aria-valuenow={Math.round(revealPct)}
                onKeyDown={handleSliderKeyDown}
                className={cn(
                  "pointer-events-none absolute inset-y-0 z-10 -translate-x-1/2 focus:outline-none",
                  !isInteracting &&
                    "transition-[left] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                )}
                style={{ left: `${curtainLeftPct}%` }}
              >
                {/* Crisp optical prism divider line */}
                <div
                  className="mx-auto h-full w-[1.5px]"
                  style={{
                    background: `linear-gradient(180deg, rgba(255,255,255,0.35), rgba(255,255,255,0.92) 50%, ${accentColor}CC)`,
                    boxShadow: `0 0 16px ${accentColor}80, 0 0 4px rgba(255,255,255,0.75)`,
                  }}
                />

                {/* Center tactile optical handle */}
                <div
                  className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/45 bg-[#050811]/75 text-white shadow-[0_8px_28px_rgba(0,0,0,0.65)] backdrop-blur-md transition-transform duration-200 group-hover:scale-105"
                  style={{
                    boxShadow: `0 0 22px ${accentColor}40, inset 0 1px 0 rgba(255,255,255,0.35)`,
                  }}
                >
                  <MoveHorizontal className="h-4 w-4" />
                </div>
              </div>
            )}

            {/* Top-left Optical Mode / Reveal Telemetry Pill */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2 rounded-full border border-white/15 bg-[#050811]/72 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-white/85 backdrop-blur-md"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: accentColor,
                  boxShadow: `0 0 10px ${accentColor}`,
                }}
              />
              <span>
                {labMode === "reveal"
                  ? `清晰实景 ${Math.round(revealPct)}% · CLEAR / FLUTED`
                  : "全幅长虹覆膜 · FULL FLUTED"}
              </span>
            </div>

            {/* Top-right Refractive Index & Rib Pitch Badge */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-4 top-4 z-10 rounded-full border border-white/15 bg-[#050811]/68 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-white/75 backdrop-blur-md"
            >
              {work.refractiveIndex} · {ribPitchPx}px 柱纹
            </div>

            {/* Bottom-right Darkroom Lightbox Trigger (keeps drag/hover separate from modal open) */}
            <button
              type="button"
              aria-label={`在暗室灯箱中查看：${work.title}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                if (soundEnabled) tactileSound.playClick();
                onSelectWork(index);
              }}
              className="absolute bottom-4 right-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#050811]/75 px-3.5 py-2 text-[11px] font-medium tracking-[0.14em] text-white/90 backdrop-blur-md transition duration-200 hover:border-white/50 hover:bg-white hover:text-[#050811]"
            >
              <span>暗室细览</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>

      {/* Specimen Optical Dossier Footer */}
      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-4 border-t border-white/10 pt-4">
        <div>
          <div className="flex items-center gap-3 text-[11px] tracking-[0.22em] text-white/45 uppercase">
            <span className="font-mono" style={{ color: accentColor }}>
              {work.index}
            </span>
            <span>{work.category}</span>
            <span className="hidden text-white/25 sm:inline">/</span>
            <span className="hidden font-mono text-[10px] text-white/35 sm:inline">
              {work.enTitle}
            </span>
          </div>
          <h3 className="mt-2 text-lg font-medium tracking-tight text-slate-100 sm:text-xl">
            {work.title}
          </h3>
        </div>
        <div className="shrink-0 text-right font-mono text-[11px] tracking-[0.14em] text-white/45">
          <div>{work.year}</div>
          <div className="mt-1 text-[10px] text-white/35">
            {work.opticsSpec}
          </div>
        </div>
      </div>

      <p className="mt-3 max-w-xl text-xs leading-relaxed text-slate-400 sm:text-sm">
        {work.caption}
      </p>
    </article>
  );
}

interface OpticalRefractionRevealLabProps {
  works: PrismOpticsWork[];
  accentColor: string;
  isEditMode: boolean;
  soundEnabled: boolean;
  labMode: OpticalLabMode;
  ribCount: number;
  onSelectWork: (index: number) => void;
}

function OpticalRefractionRevealLab({
  works,
  accentColor,
  isEditMode,
  soundEnabled,
  labMode,
  ribCount,
  onSelectWork,
}: OpticalRefractionRevealLabProps) {
  const layoutClasses = [
    "md:col-span-7",
    "md:col-span-5 md:mt-20",
    "md:col-span-10 md:col-start-2",
  ];

  const aspectClasses: Record<PrismOpticsWork["aspect"], string> = {
    wide: "aspect-[16/10]",
    tall: "aspect-[4/5]",
    cinema: "aspect-[21/10]",
  };

  // Sync fluted glass rib pitch cleanly with hero prism density (11px..20px)
  const ribPitchPx = Math.round(
    Math.max(11, Math.min(20, 440 / Math.max(20, ribCount)))
  );

  return (
    <div className="grid grid-cols-1 gap-y-16 md:grid-cols-12 md:gap-x-10 md:gap-y-24 lg:gap-x-14">
      {works.map((work, idx) => (
        <OpticalSpecimenCard
          key={work.id}
          work={work}
          index={idx}
          accentColor={accentColor}
          isEditMode={isEditMode}
          soundEnabled={soundEnabled}
          labMode={labMode}
          ribPitchPx={ribPitchPx}
          layoutClass={layoutClasses[idx % layoutClasses.length]}
          aspectClass={aspectClasses[work.aspect]}
          onSelectWork={onSelectWork}
        />
      ))}
    </div>
  );
}

export function PrismOpticsTemplate({
  config,
  embedded = false,
}: PrismOpticsTemplateProps) {
  const wb = useOptionalWhiteboard();
  const rootRef = useRef<HTMLDivElement | null>(null);

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [activeMode, setActiveMode] = useState<PrismOpticsModeId>("fluted");
  const [labMode, setLabMode] = useState<OpticalLabMode>("reveal");
  // Normalized optical stage sliders (0..100) mapped per shader mode
  const [intensityPct, setIntensityPct] = useState<number>(48);
  const [densityPct, setDensityPct] = useState<number>(45);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(DEFAULT_PRISM_OPTICS_CONFIG);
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
  const accentColor = mergedConfig.accentColor || "#38BDF8";
  const soundEnabled = Boolean(effectivePlugins.soundEnabled);
  const pluginParams = effectivePlugins.pluginParams ?? {};

  const sections = {
    lens: mergedConfig.enabledSections?.lens ?? true,
    gallery: mergedConfig.enabledSections?.gallery ?? true,
    manifesto: mergedConfig.enabledSections?.manifesto ?? true,
    cta: mergedConfig.enabledSections?.cta ?? true,
  };

  // Derive live shader uniforms from normalized sliders (0..100)
  const flutedDistortion = Number((0.15 + (intensityPct / 100) * 0.95).toFixed(2));
  const flutedRibCount = Math.round(14 + (densityPct / 100) * 34);

  const ditherSpeed = Number((0.25 + (intensityPct / 100) * 1.35).toFixed(2));
  // Higher density -> smaller halftone cell size (14px down to 5px)
  const ditherCellSize = Math.round(14 - (densityPct / 100) * 9);

  const meshGrain = Number(((intensityPct / 100) * 0.14).toFixed(3));
  const meshSpeed = Number((0.2 + (densityPct / 100) * 0.95).toFixed(2));

  const currentModeSpec = useMemo(
    () =>
      PRISM_OPTICS_MODES.find((m) => m.id === activeMode) ??
      PRISM_OPTICS_MODES[0],
    [activeMode]
  );

  const intensityReadout = useMemo(() => {
    if (activeMode === "fluted") return flutedDistortion.toFixed(2);
    if (activeMode === "dither") return `${ditherSpeed.toFixed(2)}×`;
    return `${Math.round(meshGrain * 1000) / 10}%`;
  }, [activeMode, flutedDistortion, ditherSpeed, meshGrain]);

  const densityReadout = useMemo(() => {
    if (activeMode === "fluted") return `${flutedRibCount} 棱`;
    if (activeMode === "dither") return `${ditherCellSize} px`;
    return `${meshSpeed.toFixed(2)}×`;
  }, [activeMode, flutedRibCount, ditherCellSize, meshSpeed]);

  // Close overlays when switching to edit mode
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
          prev === null ? null : (prev + 1) % PRISM_OPTICS_WORKS.length
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + PRISM_OPTICS_WORKS.length) % PRISM_OPTICS_WORKS.length
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex]);

  const handleModeSwitch = useCallback(
    (modeId: PrismOpticsModeId) => {
      if (soundEnabled) tactileSound.playClick();
      setActiveMode(modeId);
    },
    [soundEnabled]
  );

  const handleResetOptics = useCallback(() => {
    if (soundEnabled) tactileSound.playClick();
    setIntensityPct(48);
    setDensityPct(45);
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

  const activeWork =
    lightboxIndex !== null ? PRISM_OPTICS_WORKS[lightboxIndex] : null;

  const isCustomOpticalParams = intensityPct !== 48 || densityPct !== 45;

  const renderOpticalShaderStage = () => {
    const speedMult = mergedConfig.motionSpeed || 1;
    if (activeMode === "dither") {
      return (
        <AsciiDitherShader
          colorA="#050811"
          colorB={accentColor}
          cellSize={ditherCellSize}
          speed={ditherSpeed * speedMult}
          enabled={mergedConfig.enableWebGL}
          className="h-full min-h-full w-full rounded-none"
        />
      );
    }
    if (activeMode === "mesh") {
      return (
        <MeshAuroraGradient
          color1="#060916"
          color2="#1D4ED8"
          color3={accentColor}
          color4="#A78BFA"
          speed={meshSpeed * speedMult}
          grain={meshGrain}
          enabled={mergedConfig.enableWebGL}
          className="h-full min-h-full w-full rounded-none"
        />
      );
    }
    return (
      <FlutedGlassShader
        colorA="#050814"
        colorB="#1E3A8A"
        accentColor={accentColor}
        ribCount={flutedRibCount}
        distortion={flutedDistortion}
        speed={0.62 * speedMult}
        enabled={mergedConfig.enableWebGL}
        className="h-full min-h-full w-full rounded-none"
      />
    );
  };

  return (
    <div
      ref={rootRef}
      className="relative min-h-screen w-full overflow-x-clip bg-[#050811] text-slate-100 selection:bg-sky-400/30 selection:text-white"
    >
      {/* 1) Opening Preloader */}
      {effectivePlugins.enablePreloader && !isEditMode && !preloaderDone && (
        <CinematicPreloader
          brandText="棱镜"
          style="minimal-dot"
          bgColor="#050811"
          accentColor={accentColor}
          contained={Boolean(embedded)}
          onComplete={() => setPreloaderDone(true)}
        />
      )}

      {/* 2) Fullscreen Interactive Optical Shader Hero */}
      {sections.lens && (
        <section
          id="prism-lens"
          className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#050811]"
        >
          {/* Fullscreen WebGL Optical Stage (supports Whiteboard Stage Plugin + customMedia) */}
          <EditableSlot
            id="stage"
            kind="stage"
            label="光学交互主舞台"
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
                <div className="relative h-full w-full">
                  {renderOpticalShaderStage()}

                  {/* Optional Whiteboard Custom Media Overlay blended with fluted optical sheen */}
                  {customMedia?.dataUrl && (
                    <div className="pointer-events-none absolute inset-0 overflow-hidden">
                      <img
                        src={customMedia.dataUrl}
                        alt={mergedConfig.brandName}
                        className="h-full w-full object-cover mix-blend-screen opacity-55"
                        style={{
                          objectPosition: `50% ${customMedia.focalY ?? 50}%`,
                        }}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[#050811]"
                        style={{
                          opacity: customMedia.dimOpacity ?? 0.35,
                        }}
                      />
                    </div>
                  )}
                </div>
              }
            />
          </EditableSlot>

          {/* Subtle architectural vignette & optical framing lines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#050811]/55 via-transparent to-[#050811]/90"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-20 hidden h-px bg-white/10 md:inset-x-10 md:block"
          />

          {/* Top Architectural Header */}
          <header className="relative z-20 mx-auto flex w-full max-w-[1440px] items-center justify-between px-5 py-5 sm:px-8 md:px-10 md:py-6">
            <EditableSlot
              id="brand"
              kind="brand"
              label="品牌名"
              inlineTextField="brandName"
            >
              <span className="inline-flex items-center gap-2.5 text-xs font-medium tracking-[0.22em] text-slate-100 uppercase sm:text-sm">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: accentColor,
                    boxShadow: `0 0 12px ${accentColor}`,
                  }}
                />
                <span>{mergedConfig.brandName}</span>
              </span>
            </EditableSlot>

            <nav
              aria-label="页面导航"
              className="hidden items-center gap-8 text-xs tracking-[0.18em] text-slate-300/75 md:flex"
            >
              {sections.gallery && (
                <button
                  type="button"
                  onClick={() => scrollToSection("prism-gallery")}
                  className="transition-colors hover:text-white"
                >
                  透视实验室
                </button>
              )}
              {sections.manifesto && (
                <button
                  type="button"
                  onClick={() => scrollToSection("prism-manifesto")}
                  className="transition-colors hover:text-white"
                >
                  折射宣言
                </button>
              )}
              {sections.cta && (
                <button
                  type="button"
                  onClick={() => scrollToSection("prism-cta")}
                  className="transition-colors hover:text-white"
                >
                  实验共创
                </button>
              )}
            </nav>

            <button
              type="button"
              onClick={handleOpenInquiry}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-4 py-1.5 text-[11px] font-medium tracking-[0.16em] text-slate-100 backdrop-blur-md transition hover:border-white/40 hover:bg-white hover:text-[#050811]"
            >
              <span>{mergedConfig.ctaText}</span>
            </button>
          </header>

          {/* Center Hero Editorial Typography */}
          <div className="pointer-events-none relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 py-12 text-center sm:px-10">
            <div className="pointer-events-auto flex flex-col items-center">
              <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#050811]/55 px-4 py-1.5 text-[11px] tracking-[0.22em] text-slate-200 backdrop-blur-md">
                <Aperture className="h-3.5 w-3.5" style={{ color: accentColor }} />
                <span>
                  {currentModeSpec.index} · {currentModeSpec.label}光学场
                </span>
                <span className="hidden text-white/30 sm:inline">|</span>
                <span className="hidden font-mono text-[10px] text-slate-400 sm:inline">
                  {currentModeSpec.enLabel}
                </span>
              </div>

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
                  className="text-balance text-center font-medium tracking-[-0.02em] text-white"
                  fallback={
                    <h1 className="max-w-4xl text-balance text-center text-4xl font-medium leading-[1.14] tracking-[-0.025em] text-white drop-shadow-[0_12px_36px_rgba(0,0,0,0.45)] sm:text-5xl md:text-6xl lg:text-[4.5rem]">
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
                className="mt-5 max-w-2xl"
              >
                <p className="text-pretty text-sm leading-relaxed text-slate-200/85 sm:text-base md:text-lg">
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
                    pluginId={effectivePlugins.buttonPlugin}
                    label={mergedConfig.ctaText}
                    accentColor={accentColor}
                    params={pluginParams[effectivePlugins.buttonPlugin]}
                    onClick={handleOpenInquiry}
                    fallback={
                      <button
                        type="button"
                        onClick={handleOpenInquiry}
                        className="group inline-flex items-center gap-2.5 rounded-full px-7 py-3 text-xs font-semibold tracking-[0.16em] text-[#050811] shadow-lg transition duration-300 hover:brightness-110 sm:text-sm"
                        style={{
                          backgroundColor: accentColor,
                          boxShadow: `0 12px 36px ${accentColor}44`,
                        }}
                      >
                        <span>{mergedConfig.ctaText}</span>
                        <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </button>
                    }
                  />
                </EditableSlot>

                {sections.gallery && (
                  <button
                    type="button"
                    onClick={() => scrollToSection("prism-gallery")}
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#050811]/55 px-6 py-3 text-xs font-medium tracking-[0.16em] text-slate-100 backdrop-blur-md transition hover:border-white/40 hover:bg-white/10 sm:text-sm"
                  >
                    <span>进入透视实验室</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Floating Optical Filter Switcher & Live Refraction / Density Sliders */}
          <div className="relative z-20 mx-auto w-full max-w-5xl px-4 pb-6 sm:px-8 md:pb-8">
            <div className="rounded-2xl border border-white/15 bg-[#060A16]/75 p-4 shadow-[0_20px_64px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                {/* 3 Optical Filter Mode Tabs */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-[10px] font-mono tracking-[0.22em] text-slate-400 uppercase">
                    <Sparkles className="h-3 w-3" style={{ color: accentColor }} />
                    <span>光学滤镜切换器 · OPTICAL FILTER</span>
                  </div>
                  <div
                    role="tablist"
                    aria-label="光学滤镜模式"
                    className="flex flex-wrap items-center gap-2"
                  >
                    {PRISM_OPTICS_MODES.map((mode, idx) => {
                      const isActive = activeMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          data-testid={`optics-mode-${idx}`}
                          onClick={() => handleModeSwitch(mode.id)}
                          className={cn(
                            "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium tracking-wider transition-all duration-200",
                            isActive
                              ? "border-transparent text-[#050811] shadow-md"
                              : "border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/30 hover:bg-white/[0.08] hover:text-white"
                          )}
                          style={
                            isActive
                              ? {
                                  backgroundColor: accentColor,
                                  boxShadow: `0 6px 24px ${accentColor}45`,
                                }
                              : undefined
                          }
                        >
                          <span className="font-mono text-[10px] opacity-75">
                            {mode.index}
                          </span>
                          <span>{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Refraction Strength & Prism Density Sliders */}
                <div className="flex flex-1 flex-col gap-3 border-t border-white/10 pt-3.5 sm:flex-row sm:items-center sm:gap-5 lg:max-w-lg lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                  <div className="flex-1">
                    <div className="mb-1.5 flex items-center justify-between text-[11px]">
                      <label
                        htmlFor="prism-intensity-slider"
                        className="inline-flex items-center gap-1.5 text-slate-300"
                      >
                        <SlidersHorizontal className="h-3 w-3 text-slate-400" />
                        <span>{currentModeSpec.intensityLabel}</span>
                      </label>
                      <span
                        className="font-mono text-[11px]"
                        style={{ color: accentColor }}
                      >
                        {intensityReadout}
                      </span>
                    </div>
                    <input
                      id="prism-intensity-slider"
                      data-testid="optics-intensity-slider"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={intensityPct}
                      onChange={(e) => setIntensityPct(Number(e.target.value))}
                      aria-label={currentModeSpec.intensityLabel}
                      className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-sky-400"
                      style={{ accentColor }}
                    />
                  </div>

                  <div className="flex-1">
                    <div className="mb-1.5 flex items-center justify-between text-[11px]">
                      <label
                        htmlFor="prism-density-slider"
                        className="text-slate-300"
                      >
                        {currentModeSpec.densityLabel}
                      </label>
                      <span
                        className="font-mono text-[11px]"
                        style={{ color: accentColor }}
                      >
                        {densityReadout}
                      </span>
                    </div>
                    <input
                      id="prism-density-slider"
                      data-testid="optics-density-slider"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={densityPct}
                      onChange={(e) => setDensityPct(Number(e.target.value))}
                      aria-label={currentModeSpec.densityLabel}
                      className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-sky-400"
                      style={{ accentColor }}
                    />
                  </div>

                  {isCustomOpticalParams && (
                    <button
                      type="button"
                      onClick={handleResetOptics}
                      title="重置光学参数"
                      aria-label="重置光学参数"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center self-end rounded-full border border-white/15 bg-white/[0.05] text-slate-300 transition hover:border-white/35 hover:text-white sm:self-center"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3) Kinetic Ticker Ribbon Divider Band */}
      {(sections.lens || sections.gallery) && (
        <div
          aria-label="光学关键词动能带"
          className="relative z-10 w-full bg-[#050811]"
        >
          <KineticTickerRibbon
            items={PRISM_OPTICS_RIBBON_ITEMS}
            accentColor={accentColor}
            speed={26 * (mergedConfig.motionSpeed || 1)}
            tilted
            className="min-h-[220px] rounded-none border-x-0 border-y border-white/10 bg-[#070B16] py-10"
          />
        </div>
      )}

      {/* 4) Optical Refraction Reveal Lab */}
      {sections.gallery && (
        <section
          id="prism-gallery"
          className="relative w-full bg-[#050811] py-24 text-slate-100 md:py-36"
        >
          <div className="mx-auto max-w-6xl px-6 sm:px-10">
            <div className="mb-10 flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:mb-12 md:flex-row md:items-end">
              <div>
                <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.26em] text-slate-400 uppercase">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: accentColor }}
                  />
                  <span>长虹玻璃实景透视实验室 · OPTICAL REFRACTION REVEAL LAB</span>
                </div>
                <h2 className="mt-3 text-2xl font-medium tracking-tight text-white sm:text-3xl md:text-4xl">
                  穿过竖纹棱镜，透视真实光学标本
                </h2>
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-slate-400 sm:text-sm">
                水平移动指针或拖拽中轴滑块，实时推开覆于画面之上的长虹玻璃光学幕帘，对照折射光感与锐利原像。
              </p>
            </div>

            {/* Optical Lab Mode Toggle Bar */}
            <div className="mb-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center md:mb-16">
              <div
                role="tablist"
                aria-label="长虹玻璃光学模式切换"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] p-1.5 backdrop-blur-md"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={labMode === "reveal"}
                  data-testid="optical-lab-mode-reveal"
                  onClick={() => {
                    if (soundEnabled) tactileSound.playClick();
                    setLabMode("reveal");
                  }}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium tracking-wider transition-all duration-200",
                    labMode === "reveal"
                      ? "text-[#050811] shadow-md"
                      : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                  )}
                  style={
                    labMode === "reveal"
                      ? {
                          backgroundColor: accentColor,
                          boxShadow: `0 6px 24px ${accentColor}45`,
                        }
                      : undefined
                  }
                >
                  <Columns2 className="h-3.5 w-3.5" />
                  <span>实景透视对比</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={labMode === "full-fluted"}
                  data-testid="optical-lab-mode-full"
                  onClick={() => {
                    if (soundEnabled) tactileSound.playClick();
                    setLabMode("full-fluted");
                  }}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium tracking-wider transition-all duration-200",
                    labMode === "full-fluted"
                      ? "text-[#050811] shadow-md"
                      : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                  )}
                  style={
                    labMode === "full-fluted"
                      ? {
                          backgroundColor: accentColor,
                          boxShadow: `0 6px 24px ${accentColor}45`,
                        }
                      : undefined
                  }
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>全幅长虹覆膜</span>
                </button>
              </div>

              <div className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.16em] text-slate-400">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: accentColor,
                    boxShadow: `0 0 8px ${accentColor}`,
                  }}
                />
                <span>
                  {isEditMode
                    ? "白板编辑模式 · 点击任意标本图片直接替换"
                    : labMode === "reveal"
                      ? "左右滑动指针 · 推开长虹玻璃透视原像"
                      : `全幅柱面折射覆膜 · ${flutedRibCount} 棱同步`}
                </span>
              </div>
            </div>

            <EditableSlot
              id="gallery"
              kind="gallery"
              label="长虹玻璃透视实验室"
            >
              <GalleryPluginRenderer
                pluginId={effectivePlugins.galleryPlugin}
                accentColor={accentColor}
                params={pluginParams[effectivePlugins.galleryPlugin]}
                fallback={
                  <OpticalRefractionRevealLab
                    works={PRISM_OPTICS_WORKS}
                    accentColor={accentColor}
                    isEditMode={isEditMode}
                    soundEnabled={soundEnabled}
                    labMode={labMode}
                    ribCount={flutedRibCount}
                    onSelectWork={(idx) => setLightboxIndex(idx)}
                  />
                }
              />
            </EditableSlot>
          </div>
        </section>
      )}

      {/* 5) Optical Refraction Manifesto */}
      {sections.manifesto && (
        <section
          id="prism-manifesto"
          className="relative w-full border-t border-white/10 bg-[#070B16] text-slate-100"
        >
          <div className="mx-auto max-w-5xl px-6 py-24 sm:px-10 md:py-36">
            <div className="mb-10 flex items-center gap-4">
              <span
                className="h-px w-8"
                style={{ backgroundColor: accentColor }}
              />
              <span className="font-mono text-[11px] tracking-[0.26em] text-slate-400 uppercase">
                光场宣言 · OPTICAL MANIFESTO
              </span>
            </div>

            <CjkSplitText
              as="p"
              mode="scroll-scrub"
              text={PRISM_OPTICS_MANIFESTO_LINES}
              scrollStart="top 82%"
              scrollEnd="bottom 48%"
              scrubHighlightColor="#F8FAFC"
              className="text-2xl font-normal leading-[1.65] tracking-[-0.015em] text-slate-100 sm:text-3xl md:text-[2.5rem] md:leading-[1.52]"
            />

            <div className="mt-16 grid grid-cols-1 gap-6 border-t border-white/10 pt-10 sm:grid-cols-3 md:mt-20">
              {[
                {
                  code: "n = 1.52",
                  title: "柱面长虹折射",
                  desc: "基于柱面法线与 RGB 三通道微色散算法，在 WebGL 中还原真实玻璃肋条的折光高光。",
                },
                {
                  code: "BAYER 4×4",
                  title: "有序半调点阵",
                  desc: "以量化亮度场驱动圆点、十字与方格字符形态，呈现兼具机械秩序与流动感的像素光影。",
                },
                {
                  code: "60 FPS GUARD",
                  title: "视口感知节能",
                  desc: "结合视口休眠守卫与 DPR 限幅，确保多着色器实时切换依旧丝滑低耗。",
                },
              ].map((spec) => (
                <div
                  key={spec.code}
                  className="rounded-xl border border-white/10 bg-white/[0.02] p-5"
                >
                  <div
                    className="font-mono text-xs tracking-[0.2em]"
                    style={{ color: accentColor }}
                  >
                    {spec.code}
                  </div>
                  <h3 className="mt-2.5 text-base font-medium text-white">
                    {spec.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {spec.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6) Closing Studio CTA & Footer */}
      {sections.cta && (
        <section
          id="prism-cta"
          className="relative overflow-hidden border-t border-white/10 bg-[#050811] text-slate-100"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage: `radial-gradient(ellipse 55% 45% at 50% 0%, ${accentColor}30, transparent 70%)`,
            }}
          />

          <div className="relative mx-auto max-w-5xl px-6 py-24 text-center sm:px-10 md:py-32">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1 font-mono text-[10px] tracking-[0.24em] text-slate-300 uppercase">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: accentColor }}
              />
              <span>PRISM OPTICS STUDIO</span>
            </div>

            <h2 className="mx-auto mt-6 max-w-3xl text-balance text-3xl font-medium tracking-tight text-white sm:text-4xl md:text-5xl">
              为您的品牌定制专属光学交互语言
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
              从实时长虹玻璃着色器、半调点阵视觉系统到长虹玻璃透视实验室，与我们共创下一代高质感数字旗舰。
            </p>

            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={handleOpenInquiry}
                className="group inline-flex items-center gap-2.5 rounded-full px-8 py-3.5 text-sm font-semibold tracking-[0.16em] text-[#050811] transition duration-300 hover:brightness-110"
                style={{
                  backgroundColor: accentColor,
                  boxShadow: `0 14px 40px ${accentColor}44`,
                }}
              >
                <span>{mergedConfig.ctaText}</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>
          </div>

          <footer className="relative border-t border-white/10">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-xs text-slate-500 sm:flex-row sm:px-10">
              <div className="flex items-center gap-2.5 text-slate-300">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
                <span className="tracking-[0.2em] uppercase">
                  {mergedConfig.brandName}
                </span>
              </div>
              <div className="font-mono text-[11px] tracking-[0.16em] text-slate-500">
                OPTICAL SHADER LAB · 31.23° N, 121.47° E · © 2026
              </div>
            </div>
          </footer>
        </section>
      )}

      {/* Fullscreen Optical Lightbox */}
      <AnimatePresence>
        {activeWork && lightboxIndex !== null && (
          <motion.div
            key="prism-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#04060D]/92 p-4 backdrop-blur-xl sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#070B16] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 sm:px-6">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono" style={{ color: accentColor }}>
                    {activeWork.index}
                  </span>
                  <span className="font-medium text-white">
                    {activeWork.title}
                  </span>
                  <span className="hidden font-mono text-[11px] text-slate-400 sm:inline">
                    · {activeWork.opticsSpec}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  aria-label="关闭灯箱"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-slate-300 transition hover:border-white/40 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative flex max-h-[68vh] items-center justify-center overflow-hidden bg-[#04060D]">
                <img
                  src={activeWork.image}
                  alt={activeWork.title}
                  className="max-h-[68vh] w-full object-contain"
                />

                <button
                  type="button"
                  aria-label="上一幅作品"
                  onClick={() =>
                    setLightboxIndex(
                      (lightboxIndex - 1 + PRISM_OPTICS_WORKS.length) %
                        PRISM_OPTICS_WORKS.length
                    )
                  }
                  className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition hover:bg-black/80"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="下一幅作品"
                  onClick={() =>
                    setLightboxIndex(
                      (lightboxIndex + 1) % PRISM_OPTICS_WORKS.length
                    )
                  }
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition hover:bg-black/80"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              <div className="flex flex-col justify-between gap-2 border-t border-white/10 px-5 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:px-6">
                <p className="max-w-2xl leading-relaxed">{activeWork.caption}</p>
                <span className="shrink-0 font-mono text-[11px] text-slate-300">
                  {activeWork.refractiveIndex} · {activeWork.year}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Optical Studio Inquiry Modal */}
      <AnimatePresence>
        {inquiryOpen && (
          <motion.div
            key="prism-inquiry"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInquiryOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#04060D]/85 p-4 backdrop-blur-lg"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-2xl border border-white/15 bg-[#080D1B] p-6 text-slate-100 shadow-2xl sm:p-7"
            >
              <button
                type="button"
                onClick={() => setInquiryOpen(false)}
                aria-label="关闭预约窗口"
                className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-slate-400 transition hover:border-white/35 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              {inquirySubmitted ? (
                <div className="py-8 text-center">
                  <div
                    className="mx-auto flex h-12 w-12 items-center justify-center rounded-full text-[#050811]"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Check className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-medium text-white">
                    光学实验预约已登记
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    我们的光学交互团队将在 24 小时内与您联络，共同打磨专属着色器与叙事体验。
                  </p>
                  <button
                    type="button"
                    onClick={() => setInquiryOpen(false)}
                    className="mt-6 rounded-full border border-white/20 px-6 py-2 text-xs text-slate-200 transition hover:border-white/40 hover:text-white"
                  >
                    返回舞台
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (soundEnabled) tactileSound.playClick();
                    setInquirySubmitted(true);
                  }}
                  className="space-y-4"
                >
                  <div>
                    <div
                      className="font-mono text-[10px] tracking-[0.22em] uppercase"
                      style={{ color: accentColor }}
                    >
                      OPTICAL BRIEFING
                    </div>
                    <h3 className="mt-1.5 text-xl font-medium text-white">
                      {mergedConfig.ctaText}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      当前预览模式：{currentModeSpec.label}（{currentModeSpec.intensityLabel}{" "}
                      {intensityReadout}）
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="prism-name"
                      className="mb-1.5 block text-xs text-slate-300"
                    >
                      称呼 / 品牌名称
                    </label>
                    <input
                      id="prism-name"
                      type="text"
                      required
                      placeholder="例如：林致远 · 光屿建筑"
                      className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prism-email"
                      className="mb-1.5 block text-xs text-slate-300"
                    >
                      联系邮箱
                    </label>
                    <input
                      id="prism-email"
                      type="email"
                      required
                      placeholder="hello@brand.studio"
                      className="w-full rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prism-note"
                      className="mb-1.5 block text-xs text-slate-300"
                    >
                      项目需求简述
                    </label>
                    <textarea
                      id="prism-note"
                      rows={3}
                      placeholder="期待探索长虹玻璃质感、WebGL 实时光场或新品发布会交互体验..."
                      className="w-full resize-none rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-full py-3 text-xs font-semibold tracking-[0.18em] text-[#050811] transition hover:brightness-110"
                    style={{ backgroundColor: accentColor }}
                  >
                    提交光学定制意向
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
