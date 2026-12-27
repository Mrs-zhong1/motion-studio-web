"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Maximize2,
  X,
} from "lucide-react";
import { tactileSound, type TemplateConfig } from "@/lib/motion";
import {
  normalizePluginBindings,
  normalizeTemplateConfig,
  useOptionalWhiteboard,
} from "@/lib/whiteboard";
import {
  ButtonPluginRenderer,
  EditableSlot,
  HeadlinePluginRenderer,
} from "@/components/whiteboard";
import { CinematicPreloader } from "@/components/registry";
import { cn } from "@/lib/utils";
import {
  DEFAULT_DEPTH_TUNNEL_CONFIG,
  DEPTH_TUNNEL_FRAMES,
  type DepthTunnelFrame,
} from "./config";

export interface DepthTunnelTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

const MIN_CAMERA_Z = 0;
const MAX_CAMERA_Z = 3300;
const RIB_COUNT = 8;
const RIB_SPACING = 460;
const RIB_SPAN = RIB_COUNT * RIB_SPACING;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getNearestStopIndex(cameraZ: number, frames: DepthTunnelFrame[]): number {
  let nearestIdx = 0;
  let nearestDist = Infinity;
  for (let i = 0; i < frames.length; i++) {
    const stopZ = -frames[i].z;
    const dist = Math.abs(cameraZ - stopZ);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearestIdx = i;
    }
  }
  return nearestIdx;
}

export function DepthTunnelTemplate({
  config,
  embedded = false,
}: DepthTunnelTemplateProps) {
  const wb = useOptionalWhiteboard();
  const runwayRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const heroOverlayRef = useRef<HTMLDivElement | null>(null);
  const frameRefs = useRef<(HTMLDivElement | null)[]>([]);
  const ribRefs = useRef<(HTMLDivElement | null)[]>([]);
  const depthReadoutRef = useRef<HTMLSpanElement | null>(null);
  const scrubberFillRef = useRef<HTMLDivElement | null>(null);
  const scrubberInputRef = useRef<HTMLInputElement | null>(null);

  // Smooth RAF-interpolated spatial camera state (zero React re-renders per frame)
  const cameraZRef = useRef<number>(200);
  const targetCameraZRef = useRef<number>(200);
  const manualOverrideRef = useRef<boolean>(false);
  const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerCurrentRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const activeStopRef = useRef<number>(0);

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [activeStop, setActiveStop] = useState<number>(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(DEFAULT_DEPTH_TUNNEL_CONFIG);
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
  const effectivePlugins = mergedConfig.plugins;
  const accentColor = mergedConfig.accentColor || "#E2C7B5";
  const soundEnabled = Boolean(effectivePlugins.soundEnabled);
  const motionSpeed = clamp(mergedConfig.motionSpeed || 1, 0.35, 2.5);
  const sections = {
    tunnel: mergedConfig.enabledSections?.tunnel ?? true,
    archive: mergedConfig.enabledSections?.archive ?? true,
    cta: mergedConfig.enabledSections?.cta ?? true,
  };
  const pluginParams = effectivePlugins.pluginParams ?? {};

  // Close overlays when entering edit mode
  useEffect(() => {
    if (isEditMode) {
      setLightboxIndex(null);
      setInquiryOpen(false);
    }
  }, [isEditMode]);

  // Keyboard navigation for fullscreen curatorial focus view
  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % DEPTH_TUNNEL_FRAMES.length
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + DEPTH_TUNNEL_FRAMES.length) % DEPTH_TUNNEL_FRAMES.length
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex]);

  // Sync targetCameraZ from scroll runway position
  useEffect(() => {
    if (typeof window === "undefined" || !sections.tunnel) return;

    const updateFromScroll = () => {
      const runway = runwayRef.current;
      if (!runway) return;
      const rect = runway.getBoundingClientRect();
      const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
      const progressed = clamp(-rect.top / scrollable, 0, 1);
      if (!manualOverrideRef.current) {
        targetCameraZRef.current =
          MIN_CAMERA_Z + progressed * (MAX_CAMERA_Z - MIN_CAMERA_Z);
      }
    };

    const releaseManualOnUserScroll = () => {
      manualOverrideRef.current = false;
      updateFromScroll();
    };

    updateFromScroll();
    window.addEventListener("scroll", updateFromScroll, { passive: true });
    window.addEventListener("wheel", releaseManualOnUserScroll, { passive: true });
    window.addEventListener("touchmove", releaseManualOnUserScroll, { passive: true });
    window.addEventListener("resize", updateFromScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", updateFromScroll);
      window.removeEventListener("wheel", releaseManualOnUserScroll);
      window.removeEventListener("touchmove", releaseManualOnUserScroll);
      window.removeEventListener("resize", updateFromScroll);
    };
  }, [sections.tunnel]);

  // 60fps RAF loop driving 3D Z-axis camera, corridor ribs, pointer banking & distance falloff
  useEffect(() => {
    if (typeof window === "undefined" || !sections.tunnel) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    let lastTime = performance.now();

    const applyScene = (now: number) => {
      rafId = window.requestAnimationFrame(applyScene);
      const dt = clamp((now - lastTime) / 1000, 0.008, 0.05);
      lastTime = now;

      const lerpRate = reducedMotion ? 1 : 1 - Math.exp(-dt * 8.5 * motionSpeed);
      cameraZRef.current +=
        (targetCameraZRef.current - cameraZRef.current) * lerpRate;

      const bankRate = reducedMotion ? 1 : 1 - Math.exp(-dt * 6.5);
      const desiredBankX = isEditMode || reducedMotion ? 0 : pointerTargetRef.current.x;
      const desiredBankY = isEditMode || reducedMotion ? 0 : pointerTargetRef.current.y;
      pointerCurrentRef.current.x +=
        (desiredBankX - pointerCurrentRef.current.x) * bankRate;
      pointerCurrentRef.current.y +=
        (desiredBankY - pointerCurrentRef.current.y) * bankRate;

      const camZ = cameraZRef.current;
      const viewportWidth = viewportRef.current?.clientWidth ?? window.innerWidth;
      const xScale =
        viewportWidth < 480
          ? 0.24
          : viewportWidth < 768
            ? 0.45
            : viewportWidth < 1100
              ? 0.72
              : 1;
      const yScale = viewportWidth < 640 ? 0.55 : 1;

      // 1) Gentle pointer-driven 3D corridor banking (±5 deg)
      if (stageRef.current) {
        const rotY = (pointerCurrentRef.current.x * 5).toFixed(3);
        const rotX = (-pointerCurrentRef.current.y * 5).toFixed(3);
        stageRef.current.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
      }

      // 2) Infinite-looping architectural perspective corridor ribs
      for (let r = 0; r < RIB_COUNT; r++) {
        const ribEl = ribRefs.current[r];
        if (!ribEl) continue;
        const wrappedZ =
          -(((r * RIB_SPACING - (camZ % RIB_SPAN)) % RIB_SPAN + RIB_SPAN) % RIB_SPAN) +
          240;
        const depthRatio = clamp((wrappedZ + RIB_SPAN - 240) / RIB_SPAN, 0, 1);
        const ribOpacity =
          wrappedZ > 160
            ? clamp(1 - (wrappedZ - 160) / 140, 0, 1) * 0.22
            : clamp(depthRatio * 0.26, 0.02, 0.24);
        ribEl.style.transform = `translate3d(-50%, -50%, ${wrappedZ.toFixed(1)}px)`;
        ribEl.style.opacity = ribOpacity.toFixed(3);
      }

      // 3) Hero typography subtle recession as viewer flies deeper
      if (heroOverlayRef.current) {
        if (isEditMode) {
          heroOverlayRef.current.style.opacity = "1";
          heroOverlayRef.current.style.transform = "translate3d(0, 0, 0)";
        } else {
          const heroFade = clamp(1 - (camZ - 180) / 420, 0.14, 1);
          const heroLift = clamp((camZ - 140) * 0.06, 0, 34);
          heroOverlayRef.current.style.opacity = heroFade.toFixed(3);
          heroOverlayRef.current.style.transform = `translate3d(0, -${heroLift.toFixed(1)}px, 0)`;
        }
      }

      // 4) Position all 6 illuminated spatial frames along Z-axis with distance falloff
      for (let i = 0; i < DEPTH_TUNNEL_FRAMES.length; i++) {
        const frame = DEPTH_TUNNEL_FRAMES[i];
        const el = frameRefs.current[i];
        if (!el) continue;

        const relZ = frame.z + camZ;
        const posX = frame.x * xScale;
        const posY = frame.y * yScale;

        let opacity = 1;
        if (relZ < 0) {
          const distAhead = -relZ;
          opacity = clamp(1 - Math.pow(distAhead / 2850, 1.18), 0.05, 1);
        } else if (relZ > 140) {
          opacity = clamp(1 - (relZ - 140) / 300, 0, 1);
        }

        // Subtle focal boost when frame is right at the sweet spot (-160..+140)
        const focalProximity = clamp(1 - Math.abs(relZ) / 700, 0, 1);
        const scale = 0.94 + focalProximity * 0.08;
        const yaw = frame.rotateY * (viewportWidth < 640 ? 0.35 : 1);

        el.style.transform = `translate3d(calc(-50% + ${posX.toFixed(1)}px), calc(-50% + ${posY.toFixed(1)}px), ${relZ.toFixed(1)}px) rotateY(${yaw.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.max(1, Math.round(1200 + relZ)));
        el.style.pointerEvents = opacity > 0.24 && relZ < 230 ? "auto" : "none";
      }

      // 5) Update HUD telemetry & scrubber bar without React re-renders
      const progressPct = clamp(
        ((camZ - MIN_CAMERA_Z) / (MAX_CAMERA_Z - MIN_CAMERA_Z)) * 100,
        0,
        100
      );
      if (scrubberFillRef.current) {
        scrubberFillRef.current.style.width = `${progressPct.toFixed(2)}%`;
      }
      if (scrubberInputRef.current && document.activeElement !== scrubberInputRef.current) {
        scrubberInputRef.current.value = String(Math.round(camZ));
      }
      if (depthReadoutRef.current) {
        const formatted = String(Math.round(camZ)).padStart(4, "0");
        depthReadoutRef.current.textContent = `Z -${formatted}`;
      }

      // 6) Only trigger React state update when nearest chapter stop changes
      const nearest = getNearestStopIndex(camZ, DEPTH_TUNNEL_FRAMES);
      if (nearest !== activeStopRef.current) {
        activeStopRef.current = nearest;
        setActiveStop(nearest);
      }
    };

    rafId = window.requestAnimationFrame(applyScene);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [sections.tunnel, isEditMode, motionSpeed]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isEditMode) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      pointerTargetRef.current = { x: nx, y: ny };
    },
    [isEditMode]
  );

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current = { x: 0, y: 0 };
  }, []);

  const flyToZ = useCallback(
    (targetZ: number, syncPageScroll = true) => {
      const clampedZ = clamp(targetZ, MIN_CAMERA_Z, MAX_CAMERA_Z);
      manualOverrideRef.current = true;
      targetCameraZRef.current = clampedZ;

      const nearest = getNearestStopIndex(clampedZ, DEPTH_TUNNEL_FRAMES);
      if (nearest !== activeStopRef.current) {
        activeStopRef.current = nearest;
        setActiveStop(nearest);
      }

      if (syncPageScroll && typeof window !== "undefined" && runwayRef.current && !embedded) {
        const runway = runwayRef.current;
        const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
        const scrollable = Math.max(0, runway.offsetHeight - window.innerHeight);
        const ratio = (clampedZ - MIN_CAMERA_Z) / (MAX_CAMERA_Z - MIN_CAMERA_Z);
        window.scrollTo({
          top: runwayTop + ratio * scrollable,
          behavior: "smooth",
        });
      }
    },
    [embedded]
  );

  const flyToStop = useCallback(
    (index: number) => {
      const bounded = clamp(index, 0, DEPTH_TUNNEL_FRAMES.length - 1);
      if (soundEnabled) tactileSound.playClick();
      const targetZ = -DEPTH_TUNNEL_FRAMES[bounded].z;
      flyToZ(targetZ, true);
    },
    [flyToZ, soundEnabled]
  );

  const handleStep = useCallback(
    (delta: number) => {
      const nextIndex = clamp(
        activeStopRef.current + delta,
        0,
        DEPTH_TUNNEL_FRAMES.length - 1
      );
      flyToStop(nextIndex);
    },
    [flyToStop]
  );

  const handleScrubChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextZ = Number(e.target.value);
      if (Number.isFinite(nextZ)) {
        flyToZ(nextZ, false);
      }
    },
    [flyToZ]
  );

  const handleOpenFrame = useCallback(
    (idx: number) => {
      if (isEditMode) return;
      if (soundEnabled) tactileSound.playClick();
      setLightboxIndex(idx);
    },
    [isEditMode, soundEnabled]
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

  const activeFrame = DEPTH_TUNNEL_FRAMES[activeStop] ?? DEPTH_TUNNEL_FRAMES[0];
  const lightboxFrame =
    lightboxIndex !== null ? DEPTH_TUNNEL_FRAMES[lightboxIndex] : null;

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip bg-[#06070A] text-[#F4F1EC] selection:bg-[#E2C7B5]/30 selection:text-white"
      style={{ "--vortex-accent": accentColor } as React.CSSProperties}
    >
      {/* Optional Opening Preloader */}
      {effectivePlugins.enablePreloader && !isEditMode && !preloaderDone && (
        <CinematicPreloader
          brandText="VORTEX"
          style="minimal-dot"
          bgColor="#06070A"
          accentColor={accentColor}
          contained={Boolean(embedded)}
          onComplete={() => setPreloaderDone(true)}
        />
      )}

      {/* 1) TRUE 3D Z-AXIS FLY-THROUGH TUNNEL RUNWAY */}
      {sections.tunnel && (
        <section
          ref={runwayRef}
          id="vortex-tunnel"
          className="relative w-full min-h-[380vh] bg-[#06070A]"
        >
          <div
            ref={viewportRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            className="sticky top-0 h-screen w-full overflow-hidden bg-[#06070A]"
            style={{
              perspective: "1100px",
              perspectiveOrigin: "50% 50%",
            }}
          >
            {/* Atmospheric Vanishing-Point Glow & Obsidian Vignette */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 50%, ${accentColor}16 0%, rgba(12,14,20,0.45) 36%, #06070A 82%)`,
              }}
            />

            {/* Architectural Perspective Grid Lines Receding to Vanishing Point */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1600 900"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-40"
            >
              <g stroke="rgba(255,255,255,0.12)" strokeWidth="1" fill="none">
                {/* Corner & wall vanishing rays converging to (800, 450) */}
                <line x1="0" y1="0" x2="800" y2="450" />
                <line x1="1600" y1="0" x2="800" y2="450" />
                <line x1="0" y1="900" x2="800" y2="450" />
                <line x1="1600" y1="900" x2="800" y2="450" />
                <line x1="400" y1="0" x2="800" y2="450" />
                <line x1="1200" y1="0" x2="800" y2="450" />
                <line x1="400" y1="900" x2="800" y2="450" />
                <line x1="1200" y1="900" x2="800" y2="450" />
                <line x1="0" y1="300" x2="800" y2="450" />
                <line x1="0" y1="600" x2="800" y2="450" />
                <line x1="1600" y1="300" x2="800" y2="450" />
                <line x1="1600" y1="600" x2="800" y2="450" />
                {/* Horizon & central axis hairlines */}
                <line
                  x1="0"
                  y1="450"
                  x2="1600"
                  y2="450"
                  stroke="rgba(255,255,255,0.06)"
                />
                <line
                  x1="800"
                  y1="0"
                  x2="800"
                  y2="900"
                  stroke="rgba(255,255,255,0.06)"
                />
              </g>
              {/* Vanishing-point reticle */}
              <circle
                cx="800"
                cy="450"
                r="4"
                fill="none"
                stroke={accentColor}
                strokeOpacity="0.55"
                strokeWidth="1"
              />
            </svg>

            {/* 3D Banking Corridor Stage (preserve-3d) */}
            <div
              ref={stageRef}
              className="absolute inset-0 will-change-transform"
              style={{
                transformStyle: "preserve-3d",
              }}
            >
              {/* Dynamic Receding Corridor Ribs */}
              {Array.from({ length: RIB_COUNT }).map((_, ribIdx) => (
                <div
                  key={`rib-${ribIdx}`}
                  ref={(el) => {
                    ribRefs.current[ribIdx] = el;
                  }}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 h-[66vh] w-[82vw] max-w-[1160px] border border-white/15 will-change-transform"
                  style={{
                    transform: "translate3d(-50%, -50%, -9999px)",
                    opacity: 0,
                  }}
                >
                  <span
                    className="absolute -left-px -top-px h-3 w-3 border-l border-t"
                    style={{ borderColor: accentColor }}
                  />
                  <span
                    className="absolute -right-px -top-px h-3 w-3 border-r border-t"
                    style={{ borderColor: accentColor }}
                  />
                  <span
                    className="absolute -bottom-px -left-px h-3 w-3 border-b border-l"
                    style={{ borderColor: accentColor }}
                  />
                  <span
                    className="absolute -bottom-px -right-px h-3 w-3 border-b border-r"
                    style={{ borderColor: accentColor }}
                  />
                </div>
              ))}

              {/* 6 Floating Illuminated Spatial Exhibition Frames along Z-axis */}
              {DEPTH_TUNNEL_FRAMES.map((frame, idx) => {
                const isActive = activeStop === idx;
                return (
                  <div
                    key={frame.id}
                    ref={(el) => {
                      frameRefs.current[idx] = el;
                    }}
                    data-testid={`tunnel-frame-${idx}`}
                    className="group absolute left-1/2 top-1/2 w-[268px] sm:w-[360px] md:w-[440px] lg:w-[490px] will-change-transform"
                    style={{
                      transform: `translate3d(-50%, -50%, ${frame.z}px)`,
                      transformStyle: "preserve-3d",
                    }}
                  >
                    <article
                      role={isEditMode ? undefined : "button"}
                      tabIndex={isEditMode ? undefined : 0}
                      aria-label={
                        isEditMode ? undefined : `审阅空间展品 ${frame.index}：${frame.title}`
                      }
                      onClick={() => handleOpenFrame(idx)}
                      onKeyDown={(e) => {
                        if (isEditMode) return;
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleOpenFrame(idx);
                        }
                      }}
                      className={cn(
                        "relative overflow-hidden rounded-sm border bg-[#0C0E14]/90 p-2.5 shadow-[0_30px_90px_rgba(0,0,0,0.75)] backdrop-blur-md transition-[border-color,box-shadow] duration-500 sm:p-3",
                        !isEditMode && "cursor-pointer",
                        isActive ? "border-white/30" : "border-white/12 hover:border-white/25"
                      )}
                      style={{
                        boxShadow: isActive
                          ? `0 32px 100px rgba(0,0,0,0.85), 0 0 0 1px ${accentColor}44, 0 0 42px ${accentColor}18`
                          : undefined,
                      }}
                    >
                      {/* Artwork Image Container — zero blocking overlay so edit mode selects <img> directly */}
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#12151E]">
                        <img
                          src={frame.image}
                          alt={frame.title}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10"
                        />
                        {!isEditMode && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white/90 opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100"
                          >
                            <Maximize2 className="h-3.5 w-3.5" />
                          </div>
                        )}
                      </div>

                      {/* Curatorial Caption Plate */}
                      <div className="mt-2.5 flex items-center justify-between gap-3 px-0.5 sm:mt-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-white/45 uppercase">
                            <span style={{ color: accentColor }}>{frame.index}</span>
                            <span>{frame.code}</span>
                            <span className="hidden sm:inline">· {frame.category}</span>
                          </div>
                          <h3 className="mt-1 truncate text-sm font-medium tracking-tight text-[#F4F1EC] sm:text-base">
                            {frame.title}
                          </h3>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] tracking-[0.16em] text-white/40">
                          {frame.year}
                        </span>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>

            {/* Top Floating Architectural Header */}
            <header className="pointer-events-none absolute inset-x-0 top-0 z-30 mx-auto flex w-full max-w-[1440px] items-center justify-between px-4 py-4 sm:px-8 sm:py-6">
              <div className="pointer-events-auto">
                <EditableSlot
                  id="brand"
                  kind="brand"
                  label="品牌标识"
                  inlineTextField="brandName"
                >
                  <span className="inline-flex items-center gap-2.5 text-xs font-medium tracking-[0.22em] text-[#F4F1EC] uppercase sm:text-sm">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: accentColor }}
                    />
                    {mergedConfig.brandName}
                  </span>
                </EditableSlot>
              </div>

              <nav
                aria-label="主导航"
                className="pointer-events-auto hidden items-center gap-7 text-xs tracking-[0.18em] text-white/65 md:flex"
              >
                <button
                  type="button"
                  onClick={() => flyToStop(0)}
                  className="transition-colors hover:text-white"
                >
                  三维回廊
                </button>
                {sections.archive && (
                  <button
                    type="button"
                    onClick={() => scrollToSection("vortex-archive")}
                    className="transition-colors hover:text-white"
                  >
                    典藏索引
                  </button>
                )}
                {sections.cta && (
                  <button
                    type="button"
                    onClick={() => scrollToSection("vortex-cta")}
                    className="transition-colors hover:text-white"
                  >
                    空间策展
                  </button>
                )}
              </nav>

              <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/12 bg-black/45 px-3 py-1.5 font-mono text-[11px] tracking-[0.18em] text-white/75 backdrop-blur-md">
                <Compass className="h-3.5 w-3.5" style={{ color: accentColor }} />
                <span ref={depthReadoutRef}>Z -0200</span>
              </div>
            </header>

            {/* Opening Hero Typography Overlay */}
            <div
              ref={heroOverlayRef}
              className="pointer-events-none absolute inset-x-0 top-16 z-20 mx-auto flex max-w-3xl flex-col items-center px-5 text-center sm:top-20"
            >
              <div className="pointer-events-auto flex flex-col items-center">
                <span
                  className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-white/12 bg-black/40 px-3 py-1 font-mono text-[10px] tracking-[0.24em] uppercase backdrop-blur-sm"
                  style={{ color: accentColor }}
                >
                  SPATIAL Z-AXIS EXHIBITION · 01—06
                </span>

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
                    className="text-balance text-center font-medium tracking-[-0.02em] text-[#F4F1EC]"
                    fallback={
                      <h1 className="text-balance text-center text-2xl font-medium leading-[1.18] tracking-[-0.02em] text-[#F4F1EC] sm:text-4xl md:text-5xl">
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
                  className="mt-2.5 max-w-xl"
                >
                  <p className="text-pretty text-xs leading-relaxed text-white/60 sm:text-sm">
                    {mergedConfig.heroSubtitle}
                  </p>
                </EditableSlot>
              </div>
            </div>

            {/* Interactive Bottom Spatial HUD: Prev/Next, Chapter Pills 0..5, Depth Scrubber */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[1200px] px-3 pb-4 sm:px-6 sm:pb-6">
              <div className="pointer-events-auto rounded-2xl border border-white/12 bg-[#090B10]/80 px-3 py-3 shadow-[0_18px_60px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:px-5 sm:py-3.5">
                {/* Active Stop Caption + Stepper Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="font-mono text-xs font-medium tracking-[0.18em]"
                      style={{ color: accentColor }}
                    >
                      {activeFrame.index} / 06
                    </span>
                    <span className="truncate text-xs font-medium text-[#F4F1EC] sm:text-sm">
                      {activeFrame.title}
                    </span>
                    <span className="hidden font-mono text-[10px] tracking-[0.16em] text-white/40 uppercase md:inline">
                      {activeFrame.enTitle}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleStep(-1)}
                      disabled={activeStop === 0}
                      className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] tracking-[0.12em] text-white/85 transition hover:border-white/30 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35 sm:px-3"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>后退</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStep(1)}
                      disabled={activeStop === DEPTH_TUNNEL_FRAMES.length - 1}
                      className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] tracking-[0.12em] text-white/85 transition hover:border-white/30 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35 sm:px-3"
                    >
                      <span>前进</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Chapter Pills (data-testid="tunnel-stop-0..5") */}
                <div className="mt-2.5 grid grid-cols-6 gap-1.5 sm:gap-2">
                  {DEPTH_TUNNEL_FRAMES.map((frame, idx) => {
                    const isCurrent = activeStop === idx;
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        data-testid={`tunnel-stop-${idx}`}
                        aria-current={isCurrent ? "step" : undefined}
                        onClick={() => flyToStop(idx)}
                        className={cn(
                          "group flex items-center justify-center gap-1.5 rounded-lg border px-1.5 py-1.5 text-left transition-all duration-300 sm:justify-start sm:px-2.5",
                          isCurrent
                            ? "border-white/30 bg-white/12 text-white"
                            : "border-white/8 bg-white/[0.03] text-white/55 hover:border-white/20 hover:bg-white/[0.07] hover:text-white/90"
                        )}
                        style={
                          isCurrent
                            ? { borderColor: `${accentColor}88` }
                            : undefined
                        }
                      >
                        <span
                          className="font-mono text-[10px] tracking-[0.14em]"
                          style={{
                            color: isCurrent ? accentColor : undefined,
                          }}
                        >
                          {frame.index}
                        </span>
                        <span className="hidden truncate text-[11px] lg:inline">
                          {frame.title.split(" · ")[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Interactive Depth Scrubber Bar */}
                <div className="mt-2.5 flex items-center gap-3">
                  <span className="shrink-0 font-mono text-[10px] tracking-[0.18em] text-white/40">
                    Z 轴景深
                  </span>
                  <div className="relative flex flex-1 items-center">
                    <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        ref={scrubberFillRef}
                        className="h-full rounded-full"
                        style={{
                          width: "6%",
                          backgroundColor: accentColor,
                        }}
                      />
                    </div>
                    <input
                      ref={scrubberInputRef}
                      type="range"
                      aria-label="调整三维纵深位置"
                      min={MIN_CAMERA_Z}
                      max={MAX_CAMERA_Z}
                      step={10}
                      defaultValue={200}
                      onChange={handleScrubChange}
                      className="absolute inset-0 h-5 w-full cursor-pointer opacity-0"
                    />
                  </div>
                  <span className="hidden shrink-0 items-center gap-1 text-[10px] tracking-[0.14em] text-white/40 sm:inline-flex">
                    <ArrowDown className="h-3 w-3" />
                    滚轮穿行
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2) 2-COLUMN CURATORIAL ARCHIVE INDEX (Graceful Mobile & Desktop Reference) */}
      {sections.archive && (
        <section
          id="vortex-archive"
          className="relative w-full border-t border-white/10 bg-[#08090D] py-20 sm:py-28"
        >
          <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-12">
            <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end">
              <div>
                <p
                  className="font-mono text-xs tracking-[0.24em] uppercase"
                  style={{ color: accentColor }}
                >
                  ARCHIVE INDEX · 06 SPATIAL WORKS
                </p>
                <h2 className="mt-3 text-2xl font-medium tracking-tight text-[#F4F1EC] sm:text-4xl">
                  空间展陈全录
                </h2>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-white/55 sm:text-sm">
                六幅展品按 Z 轴纵深坐标依次陈列。点击任一画框即可进入全屏策展审阅，或直接跃迁至对应三维空间坐标。
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10">
              {DEPTH_TUNNEL_FRAMES.map((frame, idx) => (
                <article
                  key={`archive-${frame.id}`}
                  className="group flex flex-col overflow-hidden rounded-sm border border-white/10 bg-[#0C0E14] transition-colors duration-300 hover:border-white/25"
                >
                  <div
                    role={isEditMode ? undefined : "button"}
                    tabIndex={isEditMode ? undefined : 0}
                    aria-label={isEditMode ? undefined : `全屏查看：${frame.title}`}
                    onClick={() => handleOpenFrame(idx)}
                    onKeyDown={(e) => {
                      if (isEditMode) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleOpenFrame(idx);
                      }
                    }}
                    className={cn(
                      "relative aspect-[16/10] w-full overflow-hidden bg-[#12151E]",
                      !isEditMode && "cursor-pointer"
                    )}
                  >
                    <img
                      src={frame.image}
                      alt={frame.title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-75 transition-opacity duration-300 group-hover:opacity-45"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-3.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 font-mono text-[10px] tracking-[0.18em] text-white/85 backdrop-blur-sm"
                    >
                      {frame.code}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="flex items-center justify-between gap-3 text-[11px] tracking-[0.18em] text-white/45 uppercase">
                        <span className="flex items-center gap-2">
                          <span style={{ color: accentColor }}>{frame.index}</span>
                          <span>{frame.category}</span>
                        </span>
                        <span className="font-mono">{frame.year}</span>
                      </div>
                      <h3 className="mt-2.5 text-lg font-medium tracking-tight text-[#F4F1EC] sm:text-xl">
                        {frame.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-white/55 sm:text-sm">
                        {frame.caption}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-white/50">
                      <span className="font-mono text-[11px] tracking-[0.12em]">
                        {frame.location} · {frame.dimensions}
                      </span>
                      {sections.tunnel && (
                        <button
                          type="button"
                          onClick={() => flyToStop(idx)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium tracking-[0.14em] transition-colors hover:text-white"
                          style={{ color: accentColor }}
                        >
                          <span>飞往此展位</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3) MINIMALIST ARCHITECTURAL CTA & COLOPHON FOOTER */}
      {sections.cta && (
        <section
          id="vortex-cta"
          className="relative w-full border-t border-white/10 bg-[#06070A] py-20 sm:py-28"
        >
          <div className="mx-auto flex w-full max-w-[1100px] flex-col items-center px-5 text-center sm:px-8">
            <span
              className="font-mono text-xs tracking-[0.26em] uppercase"
              style={{ color: accentColor }}
            >
              CURATORIAL COMMISSION
            </span>
            <h2 className="mt-4 max-w-2xl text-balance text-2xl font-medium leading-tight tracking-tight text-[#F4F1EC] sm:text-4xl md:text-5xl">
              为您的品牌构筑一座可被穿行的数字展廊
            </h2>
            <p className="mt-4 max-w-lg text-pretty text-xs leading-relaxed text-white/55 sm:text-sm">
              从空间动线、光影材质到交互声学，我们为先锋品牌与文化机构定制兼具建筑感与纵深张力的数字体验。
            </p>

            <div className="mt-9">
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
                      className="group inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white/10 px-7 py-3.5 text-xs font-medium tracking-[0.2em] text-[#F4F1EC] transition duration-300 hover:border-transparent hover:bg-[#F4F1EC] hover:text-[#06070A] sm:text-sm"
                    >
                      <span>{mergedConfig.ctaText}</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  }
                />
              </EditableSlot>
            </div>

            <footer className="mt-16 flex w-full flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-[11px] tracking-[0.16em] text-white/40 sm:flex-row">
              <span>{mergedConfig.brandName}</span>
              <span>SPATIAL Z-DEPTH ARCHIVE · ALL RIGHTS RESERVED</span>
            </footer>
          </div>
        </section>
      )}

      {/* FULLSCREEN CURATORIAL FOCUS VIEW (Preview Mode Only) */}
      <AnimatePresence>
        {lightboxFrame && !isEditMode && (
          <motion.div
            key="vortex-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            role="dialog"
            aria-modal="true"
            aria-label={`策展审阅：${lightboxFrame.title}`}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#040507]/95 p-4 backdrop-blur-xl sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-white/15 bg-[#0A0C12] shadow-2xl"
            >
              {/* Top Modal Bar */}
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-6">
                <div className="flex items-center gap-3 font-mono text-xs tracking-[0.18em] text-white/60">
                  <span style={{ color: accentColor }}>
                    {lightboxFrame.index} / 06
                  </span>
                  <span>{lightboxFrame.code}</span>
                  <span className="hidden sm:inline">· {lightboxFrame.enTitle}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  aria-label="关闭策展审阅"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-white/75 transition hover:border-white/35 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Artwork Stage */}
              <div className="relative flex min-h-0 flex-1 items-center justify-center bg-black/50 p-3 sm:p-6">
                <img
                  src={lightboxFrame.image}
                  alt={lightboxFrame.title}
                  className="max-h-[58vh] w-auto max-w-full rounded-sm object-contain"
                />

                <button
                  type="button"
                  aria-label="上一幅展品"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null
                        ? 0
                        : (prev - 1 + DEPTH_TUNNEL_FRAMES.length) %
                          DEPTH_TUNNEL_FRAMES.length
                    )
                  }
                  className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white/85 backdrop-blur-md transition hover:border-white/40 hover:bg-black/80 sm:left-5"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="下一幅展品"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % DEPTH_TUNNEL_FRAMES.length
                    )
                  }
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white/85 backdrop-blur-md transition hover:border-white/40 hover:bg-black/80 sm:right-5"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              {/* Curatorial Metadata Footer */}
              <div className="grid grid-cols-1 gap-4 border-t border-white/10 px-5 py-4 sm:grid-cols-12 sm:items-center sm:px-6 sm:py-5">
                <div className="sm:col-span-7">
                  <div className="text-[11px] tracking-[0.18em] text-white/45 uppercase">
                    {lightboxFrame.category} · {lightboxFrame.location}
                  </div>
                  <h3 className="mt-1 text-lg font-medium text-[#F4F1EC] sm:text-xl">
                    {lightboxFrame.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/60 sm:text-sm">
                    {lightboxFrame.caption}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 font-mono text-xs text-white/50 sm:col-span-5 sm:flex-col sm:items-end">
                  <span>{lightboxFrame.dimensions}</span>
                  <span>{lightboxFrame.year}</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CURATORIAL INQUIRY MODAL (Preview Mode Only) */}
      <AnimatePresence>
        {inquiryOpen && !isEditMode && (
          <motion.div
            key="vortex-inquiry"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInquiryOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-xl border border-white/15 bg-[#0C0E14] p-6 text-[#F4F1EC] shadow-2xl"
            >
              <button
                type="button"
                aria-label="关闭预约窗口"
                onClick={() => setInquiryOpen(false)}
                className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/60 transition hover:border-white/30 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              {inquirySubmitted ? (
                <div className="py-6 text-center">
                  <div
                    className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/5"
                    style={{ color: accentColor }}
                  >
                    <Check className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-medium">策展预约已登记</h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/60">
                    我们的空间策划团队将在 24 小时内与您联系，共创您的三维数字展廊。
                  </p>
                  <button
                    type="button"
                    onClick={() => setInquiryOpen(false)}
                    className="mt-6 rounded-full border border-white/20 px-5 py-2 text-xs tracking-[0.16em] text-white/85 transition hover:bg-white hover:text-[#06070A]"
                  >
                    返回展廊
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (soundEnabled) tactileSound.playClick();
                    setInquirySubmitted(true);
                  }}
                >
                  <p
                    className="font-mono text-[10px] tracking-[0.22em] uppercase"
                    style={{ color: accentColor }}
                  >
                    PRIVATE CURATION
                  </p>
                  <h3 className="mt-2 text-xl font-medium">
                    {mergedConfig.ctaText}
                  </h3>
                  <p className="mt-1.5 text-xs text-white/55">
                    留下您的联系信息与展陈主题，获取专属三维空间方案。
                  </p>

                  <div className="mt-5 space-y-3.5">
                    <div>
                      <label className="block text-[11px] tracking-[0.14em] text-white/60">
                        姓名 / 机构
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="例如：林屿 · 当代艺术中心"
                        className="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] tracking-[0.14em] text-white/60">
                        联系邮箱
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="curator@studio.example"
                        className="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] tracking-[0.14em] text-white/60">
                        策展需求简述
                      </label>
                      <textarea
                        rows={3}
                        placeholder="展品数量、品牌视觉基调或上线时间节点..."
                        className="mt-1.5 w-full resize-none rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="mt-6 w-full rounded-full py-3 text-xs font-medium tracking-[0.2em] text-[#06070A] transition hover:opacity-90"
                    style={{ backgroundColor: accentColor }}
                  >
                    提交策展预约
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
