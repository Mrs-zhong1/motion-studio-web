"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Check, Droplets, Sparkles, X } from "lucide-react";
import { tactileSound } from "@/lib/motion";
import {
  normalizePluginBindings,
  normalizeTemplateConfig,
  useOptionalWhiteboard,
  type TemplateCustomConfig,
} from "@/lib/whiteboard";
import {
  ButtonPluginRenderer,
  EditableSlot,
  HeadlinePluginRenderer,
  StagePluginRenderer,
} from "@/components/whiteboard";
import { cn } from "@/lib/utils";
import {
  DEFAULT_LIQUID_INK_CONFIG,
  LIQUID_INK_ARTIFACTS,
  LIQUID_INK_MODES,
  LIQUID_INK_STAGE_IMAGE,
  type LiquidInkArtifact,
  type LiquidInkModeId,
} from "./config";
import { LiquidInkCanvas } from "./LiquidInkCanvas";

export interface LiquidInkRevealTemplateProps {
  config?: Partial<TemplateCustomConfig>;
  embedded?: boolean;
}

interface ArtifactCardProps {
  artifact: LiquidInkArtifact;
  accentColor: string;
  mode: LiquidInkModeId;
  isEditMode: boolean;
  soundEnabled: boolean;
  onSelect: (artifact: LiquidInkArtifact) => void;
}

function LiquidArtifactCard({
  artifact,
  accentColor,
  mode,
  isEditMode,
  soundEnabled,
  onSelect,
}: ArtifactCardProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number }>({
    x: 50,
    y: 48,
  });
  const [isHovered, setIsHovered] = useState(false);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isEditMode) return;
      const el = frameRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      setHoverPos({ x, y });
      if (!isHovered) setIsHovered(true);
    },
    [isEditMode, isHovered]
  );

  const handlePointerLeave = useCallback(() => {
    setIsHovered(false);
  }, []);

  const handleOpen = useCallback(() => {
    if (isEditMode) return;
    if (soundEnabled) tactileSound.playClick();
    onSelect(artifact);
  }, [artifact, isEditMode, onSelect, soundEnabled]);

  const veilBaseColor =
    mode === "mercury"
      ? "rgba(11, 17, 34, 0.56)"
      : mode === "gilded"
        ? "rgba(22, 16, 10, 0.54)"
        : "rgba(10, 9, 8, 0.56)";

  const rimTint =
    mode === "mercury"
      ? "rgba(191, 219, 254, 0.34)"
      : `${accentColor}4D`;

  return (
    <article
      data-ms-card="true"
      data-artifact-id={artifact.id}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#12100E]/80 backdrop-blur-sm transition-colors duration-500 hover:border-white/25"
    >
      {/* Visual Frame with individually replaceable <img> & liquid-hover reveal veil */}
      <div
        ref={frameRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={handleOpen}
        className={cn(
          "relative aspect-[4/5] w-full overflow-hidden bg-[#0A0908]",
          !isEditMode && "cursor-pointer"
        )}
      >
        <img
          src={artifact.image}
          alt={artifact.title}
          draggable={false}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />

        {/* Subtle liquid-ink reveal veil (hidden in Whiteboard edit mode so <img> is directly selectable) */}
        {!isEditMode && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-500"
              style={{
                background: isHovered
                  ? `radial-gradient(circle at ${hoverPos.x}% ${hoverPos.y}%, transparent 18%, ${rimTint} 36%, ${veilBaseColor} 64%)`
                  : `linear-gradient(180deg, rgba(8,7,6,0.22) 0%, ${veilBaseColor} 100%)`,
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-500"
              style={{
                opacity: isHovered ? 0.85 : 0,
                background: `radial-gradient(circle 140px at ${hoverPos.x}% ${hoverPos.y}%, rgba(255,255,255,0.16) 0%, transparent 72%)`,
              }}
            />
          </>
        )}

        {/* Top index & mood badge */}
        <div className="pointer-events-none absolute inset-x-4 top-4 flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/15 bg-black/55 px-2.5 py-1 font-mono text-[11px] tracking-[0.18em] text-[#EDE6D8] backdrop-blur-md">
            {artifact.index}
          </span>
          <span className="rounded-full border border-white/15 bg-black/55 px-3 py-1 text-[11px] tracking-[0.12em] text-white/80 backdrop-blur-md">
            {artifact.moodTag}
          </span>
        </div>

        {/* Bottom concentration readout */}
        <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-end justify-between gap-2">
          <span className="font-mono text-[10px] tracking-[0.2em] text-white/70 uppercase">
            {artifact.edition}
          </span>
          <span className="rounded-full border border-white/15 bg-black/60 px-2.5 py-0.5 text-[10px] tracking-wider text-[#EDE6D8]/90 backdrop-blur-md">
            {artifact.concentration}
          </span>
        </div>
      </div>

      {/* Editorial Olfactory Notes Copy */}
      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <p className="font-mono text-[10px] tracking-[0.22em] text-white/45 uppercase">
            {artifact.enTitle}
          </p>
          <h3 className="mt-1.5 text-xl font-light tracking-[0.06em] text-[#F5F0E6]">
            {artifact.title}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-white/62">
            {artifact.summary}
          </p>

          {/* Fragrance Pyramid */}
          <dl className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="shrink-0 tracking-[0.14em] text-white/40">前调</dt>
              <dd className="text-right text-white/80">{artifact.topNote}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="shrink-0 tracking-[0.14em] text-white/40">中调</dt>
              <dd className="text-right text-white/80">{artifact.heartNote}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="shrink-0 tracking-[0.14em] text-white/40">尾调</dt>
              <dd className="text-right text-white/80">{artifact.baseNote}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
          <span className="font-mono text-[11px] tracking-[0.1em] text-white/45">
            {artifact.volume}
          </span>
          <button
            type="button"
            onClick={handleOpen}
            className="inline-flex items-center gap-1.5 text-xs tracking-[0.12em] transition-colors hover:text-white"
            style={{ color: accentColor }}
          >
            <span>品鉴档案</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

export function LiquidInkRevealTemplate({
  config,
}: LiquidInkRevealTemplateProps) {
  const wb = useOptionalWhiteboard();
  const [activeMode, setActiveMode] = useState<LiquidInkModeId>("ink");
  const [viscosity, setViscosity] = useState<number>(
    LIQUID_INK_MODES[0].defaultViscosity
  );
  const [revealRadius, setRevealRadius] = useState<number>(
    LIQUID_INK_MODES[0].defaultRevealRadius
  );
  const [selectedArtifact, setSelectedArtifact] =
    useState<LiquidInkArtifact | null>(null);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(DEFAULT_LIQUID_INK_CONFIG);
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
  const accentColor = mergedConfig.accentColor || "#D4AF37";
  const soundEnabled = Boolean(effectivePlugins.soundEnabled);
  const pluginParams = effectivePlugins.pluginParams ?? {};

  const sections = {
    fluid: mergedConfig.enabledSections?.fluid ?? true,
    notes: mergedConfig.enabledSections?.notes ?? true,
    cta: mergedConfig.enabledSections?.cta ?? true,
  };

  const activeModeSpec = useMemo(
    () => LIQUID_INK_MODES.find((m) => m.id === activeMode) ?? LIQUID_INK_MODES[0],
    [activeMode]
  );

  useEffect(() => {
    if (isEditMode) {
      setSelectedArtifact(null);
      setInquiryOpen(false);
    }
  }, [isEditMode]);

  useEffect(() => {
    if (!selectedArtifact && !inquiryOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedArtifact(null);
        setInquiryOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedArtifact, inquiryOpen]);

  const handleModeChange = useCallback(
    (modeSpec: (typeof LIQUID_INK_MODES)[number]) => {
      if (soundEnabled) tactileSound.playClick();
      setActiveMode(modeSpec.id);
      setViscosity(modeSpec.defaultViscosity);
      setRevealRadius(modeSpec.defaultRevealRadius);
    },
    [soundEnabled]
  );

  const handleOpenInquiry = useCallback(() => {
    if (isEditMode) return;
    if (soundEnabled) tactileSound.playClick();
    setSelectedArtifact(null);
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

  const handleInquirySubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (soundEnabled) tactileSound.playClick();
      setInquirySubmitted(true);
    },
    [soundEnabled]
  );

  const stageBackdropUrl = customMedia?.dataUrl || LIQUID_INK_STAGE_IMAGE;
  const stageFocalY = customMedia?.focalY ?? 50;

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#0B0A09] text-[#F5F0E6] selection:bg-[#D4AF37]/30 selection:text-[#F5F0E6]">
      {/* 1) Fullscreen Interactive Liquid Ink / Mercury Reveal Stage */}
      {sections.fluid && (
        <section
          id="liquid-ink-stage"
          className="relative flex min-h-[92vh] w-full flex-col justify-between overflow-hidden border-b border-white/10"
        >
          {/* Underlying High-Craft Visual Backdrop (revealed as the fluid veil parts) */}
          <EditableSlot
            id="stage"
            kind="stage"
            label="水墨流光底图舞台"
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
                <div className="relative h-full w-full overflow-hidden">
                  <img
                    src={stageBackdropUrl}
                    alt={mergedConfig.brandName}
                    draggable={false}
                    className="h-full w-full scale-[1.02] object-cover opacity-80"
                    style={{ objectPosition: `50% ${stageFocalY}%` }}
                  />
                  {/* Luminous atmospheric under-glow that shines through parted ink */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 transition-all duration-700"
                    style={{
                      background:
                        activeMode === "mercury"
                          ? "radial-gradient(circle at 50% 45%, rgba(147,197,253,0.34) 0%, rgba(30,41,59,0.22) 48%, rgba(8,12,24,0.62) 100%)"
                          : activeMode === "gilded"
                            ? `radial-gradient(circle at 50% 45%, ${accentColor}4D 0%, rgba(120,66,18,0.24) 46%, rgba(15,11,8,0.62) 100%)`
                            : `radial-gradient(circle at 50% 45%, rgba(237,230,216,0.36) 0%, ${accentColor}26 42%, rgba(10,9,8,0.58) 100%)`,
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      backgroundColor: activeModeSpec.stageBackdropTint,
                      opacity: customMedia?.dimOpacity ?? 0.45,
                    }}
                  />
                </div>
              }
            />
          </EditableSlot>

          {/* Real-time OGL WebGL1 Fluid / Metaball Ink Veil */}
          {!isEditMode && (
            <div className="pointer-events-none absolute inset-0 z-10 h-full w-full">
              <LiquidInkCanvas
                mode={activeMode}
                viscosity={viscosity}
                revealRadius={revealRadius}
                accentColor={accentColor}
                motionSpeed={mergedConfig.motionSpeed}
                enabled={mergedConfig.enableWebGL}
              />
            </div>
          )}

          {/* Minimalist Luxury Top Navigation */}
          <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-6 sm:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: accentColor,
                  boxShadow: `0 0 14px ${accentColor}`,
                }}
              />
              <span className="truncate text-xs font-medium tracking-[0.26em] text-[#F5F0E6] uppercase sm:text-sm">
                {mergedConfig.brandName}
              </span>
            </div>

            <nav
              aria-label="页面导航"
              className="hidden items-center gap-8 text-xs tracking-[0.18em] text-white/70 md:flex"
            >
              <button
                type="button"
                onClick={() => scrollToSection("liquid-ink-stage")}
                className="transition-colors hover:text-[#F5F0E6]"
              >
                水墨舞台
              </button>
              {sections.notes && (
                <button
                  type="button"
                  onClick={() => scrollToSection("liquid-ink-notes")}
                  className="transition-colors hover:text-[#F5F0E6]"
                >
                  三境谱系
                </button>
              )}
              {sections.cta && (
                <button
                  type="button"
                  onClick={() => scrollToSection("liquid-ink-cta")}
                  className="transition-colors hover:text-[#F5F0E6]"
                >
                  私享预约
                </button>
              )}
            </nav>

            <button
              type="button"
              onClick={handleOpenInquiry}
              className="shrink-0 rounded-full border border-white/20 bg-black/35 px-4 py-2 text-[11px] tracking-[0.16em] text-[#F5F0E6] backdrop-blur-md transition-all hover:border-white/45 hover:bg-white/10"
            >
              {mergedConfig.ctaText || "预约私享品香"}
            </button>
          </header>

          {/* Center Hero Typography (luminous above the parting ink veil) */}
          <div className="relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 py-12 text-center sm:px-10">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/40 px-4 py-1.5 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" style={{ color: accentColor }} />
              <span className="font-mono text-[10px] tracking-[0.24em] text-[#EDE6D8]/85 uppercase sm:text-[11px]">
                {activeModeSpec.index} · {activeModeSpec.enLabel} · {activeModeSpec.subtitle}
              </span>
            </div>

            <div className="mt-7 max-w-4xl">
              <EditableSlot
                id="headline"
                kind="headline"
                label="主标题"
                className="inline-block"
              >
                <HeadlinePluginRenderer
                  pluginId={effectivePlugins.headlinePlugin}
                  text={mergedConfig.heroTitle}
                  accentColor={accentColor}
                  motionSpeed={mergedConfig.motionSpeed}
                  params={pluginParams[effectivePlugins.headlinePlugin]}
                  className="text-4xl font-light leading-[1.16] tracking-[0.08em] text-[#FAF6EE] drop-shadow-[0_6px_32px_rgba(0,0,0,0.65)] sm:text-6xl lg:text-7xl"
                  fallback={
                    <h1 className="text-balance text-4xl font-light leading-[1.16] tracking-[0.08em] text-[#FAF6EE] drop-shadow-[0_6px_32px_rgba(0,0,0,0.65)] sm:text-6xl lg:text-7xl">
                      {mergedConfig.heroTitle}
                    </h1>
                  }
                />
              </EditableSlot>
            </div>

            <p className="mt-6 max-w-2xl text-sm leading-relaxed tracking-[0.04em] text-[#EDE6D8]/78 sm:text-base">
              {mergedConfig.heroSubtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <EditableSlot
                id="cta"
                kind="cta"
                label="主预约按钮"
                className="inline-block"
              >
                <ButtonPluginRenderer
                  pluginId={effectivePlugins.buttonPlugin}
                  label={mergedConfig.ctaText || "预约私享品香"}
                  accentColor={accentColor}
                  onClick={handleOpenInquiry}
                  params={pluginParams[effectivePlugins.buttonPlugin]}
                  className="rounded-full"
                  fallback={
                    <button
                      type="button"
                      onClick={handleOpenInquiry}
                      className="inline-flex items-center gap-2 rounded-full px-7 py-3 text-xs font-medium tracking-[0.2em] text-[#0B0A09] shadow-[0_12px_36px_rgba(212,175,55,0.28)] transition-transform hover:scale-[1.02] active:scale-[0.99]"
                      style={{ backgroundColor: accentColor }}
                    >
                      <span>{mergedConfig.ctaText || "预约私享品香"}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  }
                />
              </EditableSlot>

              {sections.notes && (
                <button
                  type="button"
                  onClick={() => scrollToSection("liquid-ink-notes")}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-6 py-3 text-xs tracking-[0.18em] text-[#F5F0E6]/90 backdrop-blur-md transition-colors hover:border-white/40 hover:bg-white/10"
                >
                  <span>探索三境谱系</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <p className="mt-6 font-mono text-[11px] tracking-[0.2em] text-white/45">
              轻移或点击画布 · 划开液态墨面揭示光影
            </p>
          </div>

          {/* Floating Fluid Material Switcher + Live Viscosity Control Dock */}
          <div className="relative z-20 mx-auto w-full max-w-5xl px-4 pb-7 sm:px-8 sm:pb-10">
            <div className="flex flex-col gap-4 rounded-2xl border border-white/15 bg-[#0F0D0B]/78 p-4 shadow-[0_24px_70px_rgba(0,0,0,0.65)] backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between lg:px-5 lg:py-4">
              {/* 3 Fluid Material Mode Buttons */}
              <div
                role="tablist"
                aria-label="流体材质切换器"
                className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:items-center lg:gap-2"
              >
                {LIQUID_INK_MODES.map((modeSpec, idx) => {
                  const isActive = activeMode === modeSpec.id;
                  return (
                    <button
                      key={modeSpec.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-testid={`ink-mode-${idx}`}
                      onClick={() => handleModeChange(modeSpec)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all",
                        isActive
                          ? "border-white/35 bg-white/12 text-[#FAF6EE] shadow-[0_0_24px_rgba(212,175,55,0.12)]"
                          : "border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:bg-white/[0.07] hover:text-white/90"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                        style={{
                          background: `linear-gradient(135deg, ${modeSpec.swatchPrimary} 10%, ${modeSpec.swatchGlow} 95%)`,
                        }}
                      />
                      <span className="font-mono text-[11px] tracking-[0.14em] text-white/50">
                        {modeSpec.index}
                      </span>
                      <span className="text-xs font-medium tracking-[0.12em]">
                        {modeSpec.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Live Fluid Viscosity Slider */}
              <div className="flex flex-col gap-2 border-t border-white/10 pt-3 sm:flex-row sm:items-center sm:gap-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                <div className="flex items-center justify-between gap-3 sm:justify-start">
                  <span className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.14em] text-white/65">
                    <Droplets
                      className="h-3.5 w-3.5"
                      style={{ color: accentColor }}
                    />
                    <span>流体粘稠度</span>
                  </span>
                  <span className="font-mono text-[11px] tracking-wider text-[#EDE6D8]">
                    {Math.round(viscosity * 100)}%
                  </span>
                </div>

                <input
                  type="range"
                  aria-label="流体粘稠度"
                  min={0.2}
                  max={1.0}
                  step={0.02}
                  value={viscosity}
                  onChange={(e) => setViscosity(parseFloat(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#D4AF37] sm:w-36"
                  style={{ accentColor }}
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2) 「三境感官谱系」Curated Fragrance & Artifact Cards */}
      {sections.notes && (
        <section
          id="liquid-ink-notes"
          className="relative mx-auto w-full max-w-7xl px-5 py-20 sm:px-10 sm:py-28"
        >
          <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-10 md:flex-row md:items-end">
            <div>
              <p
                className="font-mono text-[11px] tracking-[0.26em] uppercase"
                style={{ color: accentColor }}
              >
                THREE REALMS OF SCENT · 感官谱系
              </p>
              <h2 className="mt-3 text-3xl font-light tracking-[0.08em] text-[#FAF6EE] sm:text-4xl">
                三境感官谱系
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-white/60">
              {activeModeSpec.description} 轻移指针拂过下方典藏器物，在墨雾退散间细览香调层次。
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-3">
            {LIQUID_INK_ARTIFACTS.map((artifact) => (
              <LiquidArtifactCard
                key={artifact.id}
                artifact={artifact}
                accentColor={accentColor}
                mode={activeMode}
                isEditMode={isEditMode}
                soundEnabled={soundEnabled}
                onSelect={setSelectedArtifact}
              />
            ))}
          </div>
        </section>
      )}

      {/* 3) Minimalist Luxury CTA Footer */}
      {sections.cta && (
        <footer
          id="liquid-ink-cta"
          className="relative border-t border-white/10 bg-[#080706]"
        >
          <div className="mx-auto max-w-5xl px-5 py-20 text-center sm:px-10 sm:py-28">
            <p
              className="font-mono text-[11px] tracking-[0.28em] uppercase"
              style={{ color: accentColor }}
            >
              PRIVATE SALON · 墨境私享空间
            </p>
            <h2 className="mt-4 text-3xl font-light leading-snug tracking-[0.08em] text-[#FAF6EE] sm:text-5xl">
              于一缕松烟与流光之间，
              <br className="hidden sm:inline" />
              定制属于你的气息印记
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-white/58">
              面向高定香氛收藏者、茶空间主理人与先锋艺术机构开放一对一私享品鉴与空间气味策展预约。
            </p>

            <div className="mt-9 flex justify-center">
              <ButtonPluginRenderer
                pluginId={effectivePlugins.buttonPlugin}
                label={mergedConfig.ctaText || "预约私享品香"}
                accentColor={accentColor}
                onClick={handleOpenInquiry}
                params={pluginParams[effectivePlugins.buttonPlugin]}
                className="rounded-full"
                fallback={
                  <button
                    type="button"
                    onClick={handleOpenInquiry}
                    className="inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-xs font-medium tracking-[0.22em] text-[#0B0A09] shadow-[0_12px_36px_rgba(212,175,55,0.28)] transition-transform hover:scale-[1.02] active:scale-[0.99]"
                    style={{ backgroundColor: accentColor }}
                  >
                    <span>{mergedConfig.ctaText || "预约私享品香"}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                }
              />
            </div>

            <div className="mt-16 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-8 text-[11px] tracking-[0.16em] text-white/40 sm:flex-row">
              <span>{mergedConfig.brandName}</span>
              <span>上海 · 京都 · 巴黎私享陈列室</span>
              <span>© 2026 MÒ JÌNG ATELIER</span>
            </div>
          </div>
        </footer>
      )}

      {/* Artifact Detail Modal */}
      {selectedArtifact && !isEditMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedArtifact.title}
          onClick={() => setSelectedArtifact(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative grid max-h-[90vh] w-full max-w-3xl grid-cols-1 overflow-y-auto rounded-2xl border border-white/15 bg-[#12100E] shadow-2xl md:grid-cols-2"
          >
            <button
              type="button"
              aria-label="关闭档案"
              onClick={() => setSelectedArtifact(null)}
              className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative aspect-[4/5] w-full bg-[#0A0908] md:aspect-auto">
              <img
                src={selectedArtifact.image}
                alt={selectedArtifact.title}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <p
                  className="font-mono text-[10px] tracking-[0.24em] uppercase"
                  style={{ color: accentColor }}
                >
                  {selectedArtifact.index} · {selectedArtifact.enTitle}
                </p>
                <h3 className="mt-2 text-2xl font-light tracking-[0.06em] text-[#FAF6EE]">
                  {selectedArtifact.title}
                </h3>
                <p className="mt-1 font-mono text-xs text-white/50">
                  {selectedArtifact.concentration} · {selectedArtifact.volume}
                </p>
                <p className="mt-4 text-sm leading-relaxed text-white/70">
                  {selectedArtifact.story}
                </p>

                <dl className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs">
                  <div>
                    <dt className="tracking-[0.16em] text-white/40">前调 TOP</dt>
                    <dd className="mt-0.5 text-white/85">{selectedArtifact.topNote}</dd>
                  </div>
                  <div>
                    <dt className="tracking-[0.16em] text-white/40">中调 HEART</dt>
                    <dd className="mt-0.5 text-white/85">{selectedArtifact.heartNote}</dd>
                  </div>
                  <div>
                    <dt className="tracking-[0.16em] text-white/40">尾调 BASE</dt>
                    <dd className="mt-0.5 text-white/85">{selectedArtifact.baseNote}</dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={handleOpenInquiry}
                className="mt-7 w-full rounded-full py-3 text-xs font-medium tracking-[0.2em] text-[#0B0A09] transition-opacity hover:opacity-90"
                style={{ backgroundColor: accentColor }}
              >
                预约此款私享试香
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Private Salon Inquiry Modal */}
      {inquiryOpen && !isEditMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="预约私享品香"
          onClick={() => setInquiryOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl border border-white/15 bg-[#12100E] p-6 shadow-2xl sm:p-8"
          >
            <button
              type="button"
              aria-label="关闭预约窗口"
              onClick={() => setInquiryOpen(false)}
              className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {inquirySubmitted ? (
              <div className="py-6 text-center">
                <div
                  className="mx-auto flex h-12 w-12 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${accentColor}26`, color: accentColor }}
                >
                  <Check className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-xl font-light tracking-[0.06em] text-[#FAF6EE]">
                  私享预约已登记
                </h3>
                <p className="mt-2 text-sm text-white/60">
                  墨境香氛主理顾问将在 24 小时内与您确认品香席位与专属香氛礼遇。
                </p>
                <button
                  type="button"
                  onClick={() => setInquiryOpen(false)}
                  className="mt-6 rounded-full border border-white/20 px-6 py-2.5 text-xs tracking-[0.18em] text-[#FAF6EE] transition-colors hover:bg-white/10"
                >
                  返回墨境
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="space-y-4">
                <div>
                  <p
                    className="font-mono text-[10px] tracking-[0.24em] uppercase"
                    style={{ color: accentColor }}
                  >
                    PRIVATE RESERVATION
                  </p>
                  <h3 className="mt-1.5 text-2xl font-light tracking-[0.06em] text-[#FAF6EE]">
                    {mergedConfig.ctaText || "预约私享品香"}
                  </h3>
                </div>

                <div>
                  <label className="block text-xs tracking-[0.12em] text-white/60">
                    您的称呼
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="林女士 / 顾先生"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-[#FAF6EE] placeholder:text-white/30 focus:border-white/40 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs tracking-[0.12em] text-white/60">
                    联系邮箱或微信号
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="name@example.com"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-[#FAF6EE] placeholder:text-white/30 focus:border-white/40 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs tracking-[0.12em] text-white/60">
                    偏好意境
                  </label>
                  <select
                    defaultValue={activeMode}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0B0A09] px-3.5 py-2.5 text-sm text-[#FAF6EE] focus:border-white/40 focus:outline-none"
                  >
                    {LIQUID_INK_MODES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.index} {m.label} — {m.subtitle}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="mt-2 w-full rounded-full py-3 text-xs font-medium tracking-[0.2em] text-[#0B0A09] transition-opacity hover:opacity-90"
                  style={{ backgroundColor: accentColor }}
                >
                  提交私享预约
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
