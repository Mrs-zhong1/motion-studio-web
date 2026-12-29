"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  Compass,
  Globe2,
  MapPin,
  Move3d,
  Radio,
  Sparkles,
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
  DEFAULT_GLOBE_STORYTELLER_CONFIG,
  GLOBE_CITIES,
} from "./config";
import { InteractiveGlobeStage } from "./InteractiveGlobeStage";

export interface GlobeStorytellerTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function GlobeStorytellerTemplate({
  config,
  embedded = false,
}: GlobeStorytellerTemplateProps) {
  const wb = useOptionalWhiteboard();
  const globeSectionRef = useRef<HTMLElement | null>(null);

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [activeCityIndex, setActiveCityIndex] = useState<number>(0);
  const [connectOpen, setConnectOpen] = useState(false);
  const [connectSubmitted, setConnectSubmitted] = useState(false);
  const [selectedHubId, setSelectedHubId] = useState<string>(GLOBE_CITIES[0].id);

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(DEFAULT_GLOBE_STORYTELLER_CONFIG);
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
  const accentColor = mergedConfig.accentColor || "#38BDF8";
  const soundEnabled = Boolean(effectivePlugins.soundEnabled);
  const motionSpeed = clamp(mergedConfig.motionSpeed || 1, 0.35, 2.5);
  const pluginParams = effectivePlugins.pluginParams ?? {};

  const sections = {
    globe: mergedConfig.enabledSections?.globe ?? true,
    network: mergedConfig.enabledSections?.network ?? true,
    cta: mergedConfig.enabledSections?.cta ?? true,
  };

  const activeCity = GLOBE_CITIES[activeCityIndex] ?? GLOBE_CITIES[0];

  // Close interactive modal when entering whiteboard edit mode
  useEffect(() => {
    if (isEditMode) {
      setConnectOpen(false);
    }
  }, [isEditMode]);

  const scrollToSection = useCallback((sectionId: string) => {
    if (typeof document === "undefined") return;
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const handleSelectCity = useCallback(
    (index: number, scrollToGlobe = false) => {
      const nextIndex = clamp(Math.round(index), 0, GLOBE_CITIES.length - 1);
      setActiveCityIndex(nextIndex);
      setSelectedHubId(GLOBE_CITIES[nextIndex].id);
      if (soundEnabled) {
        tactileSound.playClick();
      }
      if (scrollToGlobe && globeSectionRef.current) {
        globeSectionRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    },
    [soundEnabled]
  );

  const handleOpenConnect = useCallback(() => {
    if (isEditMode) return;
    setConnectSubmitted(false);
    setSelectedHubId(activeCity.id);
    setConnectOpen(true);
    if (soundEnabled) {
      tactileSound.playClick();
    }
  }, [activeCity.id, isEditMode, soundEnabled]);

  const handleSubmitConnect = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setConnectSubmitted(true);
      if (soundEnabled) {
        tactileSound.playClick();
      }
    },
    [soundEnabled]
  );

  return (
    <div
      className={cn(
        "relative min-h-screen w-full overflow-x-clip bg-[#050811] text-[#F1F5F9] antialiased selection:bg-sky-400/25 selection:text-white",
        embedded && "min-h-full"
      )}
    >
      {/* Optional Cinematic Preloader */}
      {effectivePlugins.enablePreloader &&
        !preloaderDone &&
        !isEditMode &&
        !embedded && (
          <CinematicPreloader
            brandText={mergedConfig.brandName}
            style="minimal-dot"
            bgColor="#050811"
            accentColor={accentColor}
            contained={Boolean(embedded)}
            onComplete={() => setPreloaderDone(true)}
          />
        )}

      {/* Minimalist Architectural Top Header */}
      <header className="sticky top-0 z-40 w-full border-b border-white/[0.08] bg-[#050811]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full"
              style={{
                backgroundColor: accentColor,
                boxShadow: `0 0 12px ${accentColor}`,
              }}
            />
            <EditableSlot
              id="brand"
              kind="brand"
              label="品牌名称"
              inlineTextField="brandName"
            >
              <span className="truncate font-mono text-xs font-medium tracking-[0.2em] text-[#F1F5F9] uppercase sm:text-[13px]">
                {mergedConfig.brandName}
              </span>
            </EditableSlot>
          </div>

          <nav
            aria-label="页面导航"
            className="hidden items-center gap-7 text-xs tracking-[0.16em] text-white/60 md:flex"
          >
            {sections.globe && (
              <button
                type="button"
                onClick={() => scrollToSection("atlas-globe-stage")}
                className="transition-colors hover:text-white"
              >
                全球坐标
              </button>
            )}
            {sections.network && (
              <button
                type="button"
                onClick={() => scrollToSection("atlas-network-matrix")}
                className="transition-colors hover:text-white"
              >
                枢纽网络
              </button>
            )}
            {sections.cta && (
              <button
                type="button"
                onClick={() => scrollToSection("atlas-global-cta")}
                className="transition-colors hover:text-white"
              >
                全球连线
              </button>
            )}
          </nav>

          <button
            type="button"
            onClick={handleOpenConnect}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-medium tracking-[0.14em] text-white transition hover:border-white/35 hover:bg-white/12"
          >
            <span>{mergedConfig.ctaText}</span>
            <ArrowUpRight className="h-3.5 w-3.5" style={{ color: accentColor }} />
          </button>
        </div>
      </header>

      {/* SECTION 1: LIVE 3D LUMINOUS PLANETARY GLOBE HERO STAGE */}
      {sections.globe && (
        <section
          ref={globeSectionRef}
          id="atlas-globe-stage"
          className="relative w-full overflow-hidden border-b border-white/[0.08] bg-[#050811]"
        >
          {/* Subtle Architectural Coordinate Grid & Atmospheric Ambient Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(148,163,184,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.04) 1px, transparent 1px)",
              backgroundSize: "64px 64px",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 46%, ${accentColor}1c 0%, rgba(15,23,42,0.22) 34%, rgba(5,8,17,0.92) 74%)`,
            }}
          />

          <div className="relative mx-auto flex w-full max-w-[1380px] flex-col px-4 pt-6 pb-8 sm:px-8 sm:pt-8 lg:min-h-[calc(100vh-56px)] lg:justify-between lg:pb-10">
            {/* Top Editorial Title & Live Telemetry Row */}
            <div className="relative z-20 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-white/55 uppercase">
                  <span className="inline-flex items-center gap-1.5" style={{ color: accentColor }}>
                    <Globe2 className="h-3.5 w-3.5" />
                    ATLAS ORBITAL NETWORK
                  </span>
                  <span aria-hidden="true">/</span>
                  <span>5 LIVE GLOBAL HUBS</span>
                </div>

                <div className="mt-2">
                  <EditableSlot
                    id="headline"
                    kind="headline"
                    label="主视觉标题"
                    inlineTextField="heroTitle"
                  >
                    <HeadlinePluginRenderer
                      pluginId={effectivePlugins.headlinePlugin}
                      text={mergedConfig.heroTitle}
                      accentColor={accentColor}
                      params={pluginParams[effectivePlugins.headlinePlugin]}
                      className="text-2xl font-medium tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.12]"
                      fallback={
                        <h1 className="text-2xl font-medium tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                          {mergedConfig.heroTitle}
                        </h1>
                      }
                    />
                  </EditableSlot>
                </div>

                <div className="mt-2.5">
                  <EditableSlot
                    id="subtitle"
                    kind="subtitle"
                    label="副标题文案"
                    inlineTextField="heroSubtitle"
                  >
                    <p className="max-w-xl text-xs leading-relaxed text-white/60 sm:text-sm">
                      {mergedConfig.heroSubtitle}
                    </p>
                  </EditableSlot>
                </div>
              </div>

              {/* Right Live Orbital Telemetry Readout */}
              <div className="flex flex-wrap items-center gap-3 self-start rounded-xl border border-white/10 bg-[#0A1020]/80 px-4 py-2.5 font-mono text-[11px] backdrop-blur-md">
                <div className="flex flex-col">
                  <span className="text-[9px] tracking-[0.18em] text-white/40 uppercase">
                    LOCKED COORDINATES
                  </span>
                  <span
                    className="mt-0.5 text-xs font-semibold tabular-nums sm:text-sm"
                    style={{ color: accentColor }}
                  >
                    {activeCity.coordLabel}
                  </span>
                </div>
                <span aria-hidden="true" className="h-6 w-px bg-white/10" />
                <div className="flex flex-col">
                  <span className="text-[9px] tracking-[0.18em] text-white/40 uppercase">
                    TIMEZONE / PING
                  </span>
                  <span className="mt-0.5 text-xs text-white/85 tabular-nums">
                    {activeCity.timezone} · {activeCity.latencyMs}ms
                  </span>
                </div>
              </div>
            </div>

            {/* Center Dominant 3D Globe Canvas + Floating Focused City Card */}
            <div className="relative my-4 flex flex-col lg:my-2 lg:flex-1 lg:justify-center">
              {/* Live 3D Globe Stage */}
              <div className="relative mx-auto h-[370px] w-full max-w-[920px] sm:h-[470px] lg:h-[580px] lg:max-w-none">
                {/* Architectural Corner Registration Brackets */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 hidden sm:block"
                >
                  <span
                    className="absolute top-2 left-2 h-3.5 w-3.5 border-t border-l"
                    style={{ borderColor: `${accentColor}88` }}
                  />
                  <span
                    className="absolute top-2 right-2 h-3.5 w-3.5 border-t border-r"
                    style={{ borderColor: `${accentColor}88` }}
                  />
                  <span
                    className="absolute bottom-2 left-2 h-3.5 w-3.5 border-b border-l"
                    style={{ borderColor: `${accentColor}88` }}
                  />
                  <span
                    className="absolute right-2 bottom-2 h-3.5 w-3.5 border-r border-b"
                    style={{ borderColor: `${accentColor}88` }}
                  />
                </div>

                {/* Subtle Interactive Drag Hint */}
                <div className="pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#070C18]/75 px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-white/60 backdrop-blur-md sm:top-5 sm:left-5">
                  <Move3d className="h-3 w-3" style={{ color: accentColor }} />
                  <span>拖拽地球 360° 旋转</span>
                </div>

                <InteractiveGlobeStage
                  activeCityIndex={activeCityIndex}
                  cities={GLOBE_CITIES}
                  accentColor={accentColor}
                  motionSpeed={motionSpeed}
                  enabled={mergedConfig.enableWebGL}
                  isEditMode={isEditMode}
                  className="h-full w-full rounded-2xl"
                />
              </div>

              {/* Floating Live Focused City Showcase Card (data-ms-card="true") */}
              <div className="relative z-20 mt-4 w-full lg:pointer-events-auto lg:absolute lg:right-0 lg:bottom-4 lg:mt-0 lg:w-[372px]">
                <AnimatePresence mode="wait">
                  <motion.article
                    key={activeCity.id}
                    data-ms-card="true"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden rounded-2xl border border-white/12 bg-[#090F1E]/88 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl"
                  >
                    {/* Individually Whiteboard-Replaceable Studio Image */}
                    <div className="relative h-44 w-full overflow-hidden border-b border-white/10 bg-[#0B1224]">
                      <img
                        src={activeCity.photo}
                        alt={activeCity.photoAlt}
                        className="h-full w-full object-cover"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#090F1E] to-transparent" />
                      <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#050811]/80 px-2.5 py-1 font-mono text-[10px] tracking-[0.18em] text-white/90 backdrop-blur">
                        <Radio className="h-3 w-3" style={{ color: accentColor }} />
                        <span>HUB 0{activeCity.index + 1} · {activeCity.code}</span>
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p
                            className="font-mono text-[10px] tracking-[0.2em] uppercase"
                            style={{ color: accentColor }}
                          >
                            {activeCity.enName}
                          </p>
                          <h2 className="mt-1 text-lg font-medium tracking-tight text-white">
                            {activeCity.name}
                          </h2>
                        </div>
                        <span className="shrink-0 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-white/70 tabular-nums">
                          {activeCity.timezone}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center gap-1.5 font-mono text-[11px] text-white/55 tabular-nums">
                        <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
                        <span>{activeCity.coordLabel}</span>
                        <span aria-hidden="true" className="text-white/25">·</span>
                        <span className="truncate">{activeCity.role}</span>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-white/68">
                        {activeCity.summary}
                      </p>

                      {/* Live Metric Strip */}
                      <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                        <div>
                          <div
                            className="font-mono text-lg font-semibold tracking-tight tabular-nums"
                            style={{ color: accentColor }}
                          >
                            {activeCity.metricValue}
                          </div>
                          <div className="mt-0.5 text-[11px] text-white/50">
                            {activeCity.metricLabel}
                          </div>
                        </div>
                        <div className="border-l border-white/[0.08] pl-3">
                          <div className="font-mono text-lg font-semibold tracking-tight text-white tabular-nums">
                            {activeCity.latencyMs} ms
                          </div>
                          <div className="mt-0.5 text-[11px] text-white/50">
                            骨干光缆延迟
                          </div>
                        </div>
                      </div>

                      {/* Capabilities Tags */}
                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {activeCity.capabilities.map((cap) => (
                          <span
                            key={cap}
                            className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] tracking-[0.06em] text-white/70"
                          >
                            {cap}
                          </span>
                        ))}
                      </div>
                    </div>
                  </motion.article>
                </AnimatePresence>
              </div>
            </div>

            {/* Bottom Prominent Global City Fly-To Switcher Bar (globe-city-0..4) */}
            <div className="relative z-20 mt-4 flex flex-col gap-3 border-t border-white/[0.08] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-white/45 uppercase">
                <Compass className="h-3.5 w-3.5" style={{ color: accentColor }} />
                <span>全球城市飞跃切换</span>
              </div>

              <div
                role="tablist"
                aria-label="全球城市飞跃切换条"
                className="flex flex-wrap items-center gap-2"
              >
                {GLOBE_CITIES.map((city) => {
                  const isActive = city.index === activeCityIndex;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-testid={`globe-city-${city.index}`}
                      onClick={() => handleSelectCity(city.index, false)}
                      className={cn(
                        "group inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-all",
                        isActive
                          ? "border-sky-400/70 bg-sky-400/15 text-white shadow-[0_0_24px_rgba(56,189,248,0.22)]"
                          : "border-white/12 bg-white/[0.03] text-white/65 hover:border-white/30 hover:bg-white/[0.07] hover:text-white"
                      )}
                      style={
                        isActive
                          ? {
                              borderColor: `${accentColor}b3`,
                              backgroundColor: `${accentColor}22`,
                            }
                          : undefined
                      }
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full transition-transform group-hover:scale-125"
                        style={{
                          backgroundColor: isActive ? accentColor : "rgba(255,255,255,0.35)",
                          boxShadow: isActive ? `0 0 10px ${accentColor}` : "none",
                        }}
                      />
                      <span>{city.shortName}</span>
                      <span className="font-mono text-[10px] tracking-[0.14em] text-white/45">
                        {city.code}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: 5-HUB GLOBAL NETWORK MATRIX */}
      {sections.network && (
        <section
          id="atlas-network-matrix"
          className="relative w-full border-b border-white/[0.08] bg-[#060A15] py-16 sm:py-24"
        >
          <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p
                  className="font-mono text-[11px] tracking-[0.22em] uppercase"
                  style={{ color: accentColor }}
                >
                  GLOBAL STUDIO MATRIX / 05 HUBS
                </p>
                <h2 className="mt-2 text-2xl font-medium tracking-tight text-white sm:text-3xl">
                  五大跨洲枢纽，一触即达全球现场
                </h2>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-white/55 sm:text-right sm:text-sm">
                点击任意城市枢纽卡片，地球将自动沿最短大圆航线飞跃旋转至该城市经纬坐标。
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {GLOBE_CITIES.map((city) => {
                const isActive = city.index === activeCityIndex;
                return (
                  <article
                    key={city.id}
                    data-ms-card="true"
                    className={cn(
                      "group flex flex-col overflow-hidden rounded-2xl border bg-[#0A1020]/90 transition-all duration-300",
                      isActive
                        ? "border-sky-400/60 shadow-[0_0_32px_rgba(56,189,248,0.16)]"
                        : "border-white/[0.08] hover:border-white/25 hover:bg-[#0D1529]"
                    )}
                    style={
                      isActive
                        ? { borderColor: `${accentColor}99` }
                        : undefined
                    }
                  >
                    {/* Individually Whiteboard-Replaceable Hub Photo */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/[0.08] bg-[#0B1224]">
                      <img
                        src={city.photo}
                        alt={city.photoAlt}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                      <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full border border-white/15 bg-[#050811]/75 px-2 py-0.5 font-mono text-[10px] tracking-[0.16em] text-white/85 backdrop-blur">
                        0{city.index + 1} · {city.code}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <p className="font-mono text-[10px] tracking-[0.16em] text-white/45 tabular-nums">
                          {city.coordLabel}
                        </p>
                        <h3 className="mt-1.5 text-base font-medium text-white">
                          {city.name}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-white/55">
                          {city.role}
                        </p>
                      </div>

                      <div className="mt-5 border-t border-white/[0.08] pt-3.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className="font-mono text-base font-semibold tabular-nums"
                            style={{ color: accentColor }}
                          >
                            {city.metricValue}
                          </span>
                          <span className="truncate text-[11px] text-white/45">
                            {city.metricLabel}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectCity(city.index, true)}
                          className={cn(
                            "mt-3.5 inline-flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition",
                            isActive
                              ? "border-sky-400/50 bg-sky-400/15 text-white"
                              : "border-white/10 bg-white/[0.03] text-white/75 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                          )}
                          style={
                            isActive
                              ? {
                                  borderColor: `${accentColor}88`,
                                  backgroundColor: `${accentColor}1f`,
                                }
                              : undefined
                          }
                        >
                          <span>{isActive ? "当前聚焦坐标" : "飞跃聚焦此城"}</span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5"
                            style={{ color: accentColor }}
                          />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: MINIMALIST GLOBAL PARTNERSHIP CTA & FOOTER */}
      {sections.cta && (
        <footer
          id="atlas-global-cta"
          className="relative w-full bg-[#050811] pt-16 pb-12 sm:pt-24 sm:pb-14"
        >
          <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-8">
            <div
              data-ms-card="true"
              className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#0B1224] to-[#060A15] px-6 py-12 text-center sm:px-12 sm:py-16"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-56 max-w-xl rounded-full opacity-30 blur-3xl"
                style={{ backgroundColor: accentColor }}
              />

              <div className="relative z-10 mx-auto max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1 font-mono text-[10px] tracking-[0.2em] text-white/70 uppercase">
                  <Sparkles className="h-3 w-3" style={{ color: accentColor }} />
                  <span>GLOBAL PARTNERSHIP &amp; BRIEFING</span>
                </div>

                <h2 className="mt-5 text-2xl font-medium tracking-tight text-white sm:text-4xl">
                  与我们的跨洲团队开启下一座地标项目
                </h2>
                <p className="mx-auto mt-3.5 max-w-xl text-xs leading-relaxed text-white/60 sm:text-sm">
                  无论您位于亚太还是欧洲，上海、东京、巴黎、苏黎世与新加坡五座枢纽将在 24 小时内为您提供无缝跨时区建筑级数字与空间方案支持。
                </p>

                <div className="mt-8 flex justify-center">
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
                      onClick={handleOpenConnect}
                      fallback={
                        <button
                          type="button"
                          onClick={handleOpenConnect}
                          className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-medium text-[#040812] shadow-lg transition hover:brightness-110"
                          style={{
                            backgroundColor: accentColor,
                            boxShadow: `0 12px 36px ${accentColor}44`,
                          }}
                        >
                          <span>{mergedConfig.ctaText}</span>
                          <ArrowUpRight className="h-4 w-4" />
                        </button>
                      }
                    />
                  </EditableSlot>
                </div>
              </div>
            </div>

            {/* Minimalist Architectural Coordinate Footer */}
            <div className="mt-12 flex flex-col gap-4 border-t border-white/[0.08] pt-7 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
                <span className="font-mono tracking-[0.18em] text-white/75 uppercase">
                  {mergedConfig.brandName}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] tracking-[0.14em] text-white/40">
                {GLOBE_CITIES.map((c) => (
                  <span key={c.id}>
                    {c.code} {c.lat.toFixed(1)}°N
                  </span>
                ))}
              </div>

              <p className="font-mono text-[10px] tracking-[0.14em] text-white/40 uppercase">
                © {new Date().getFullYear()} ATLAS GLOBE NETWORK
              </p>
            </div>
          </div>
        </footer>
      )}

      {/* Interactive Global Connection Modal (hidden in whiteboard edit mode) */}
      <AnimatePresence>
        {connectOpen && !isEditMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            onClick={() => setConnectOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-[#090F1E] p-6 text-left shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p
                    className="font-mono text-[10px] tracking-[0.2em] uppercase"
                    style={{ color: accentColor }}
                  >
                    GLOBAL BRIEFING REQUEST
                  </p>
                  <h3 className="mt-1 text-lg font-medium text-white">
                    预约跨洲枢纽连线
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="关闭连线面板"
                  onClick={() => setConnectOpen(false)}
                  className="rounded-full border border-white/10 p-1.5 text-white/60 transition hover:border-white/30 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {connectSubmitted ? (
                <div className="mt-6 rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-5 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                    <Check className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-sm font-medium text-white">
                    全球连线请求已同步至目标枢纽
                  </p>
                  <p className="mt-1 text-xs text-white/60">
                    对应时区项目总监将在 4 小时内通过邮件与您确认线上简报日程。
                  </p>
                  <button
                    type="button"
                    onClick={() => setConnectOpen(false)}
                    className="mt-5 inline-flex items-center justify-center rounded-full border border-white/15 bg-white/10 px-5 py-2 text-xs font-medium text-white transition hover:bg-white/20"
                  >
                    返回地球舞台
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitConnect} className="mt-5 space-y-4">
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.16em] text-white/50 uppercase">
                      选择优先对接枢纽
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {GLOBE_CITIES.map((city) => {
                        const selected = selectedHubId === city.id;
                        return (
                          <button
                            key={city.id}
                            type="button"
                            onClick={() => setSelectedHubId(city.id)}
                            className={cn(
                              "rounded-lg border px-2.5 py-2 text-xs transition",
                              selected
                                ? "border-sky-400/70 bg-sky-400/15 text-white"
                                : "border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25"
                            )}
                          >
                            {city.shortName} · {city.code}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="atlas-brief-email"
                      className="block font-mono text-[10px] tracking-[0.16em] text-white/50 uppercase"
                    >
                      工作邮箱
                    </label>
                    <input
                      id="atlas-brief-email"
                      type="email"
                      required
                      placeholder="director@company.com"
                      className="mt-1.5 w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-sky-400/60 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="atlas-brief-note"
                      className="block font-mono text-[10px] tracking-[0.16em] text-white/50 uppercase"
                    >
                      项目简述
                    </label>
                    <textarea
                      id="atlas-brief-note"
                      rows={3}
                      placeholder="例如：亚太与欧洲多站点旗舰数字平台升级、品牌空间交互策展..."
                      className="mt-1.5 w-full resize-none rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-sky-400/60 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium text-[#040812] transition hover:brightness-110"
                    style={{ backgroundColor: accentColor }}
                  >
                    <span>发送全球连线邀请</span>
                    <ArrowUpRight className="h-4 w-4" />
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
