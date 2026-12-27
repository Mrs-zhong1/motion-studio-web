"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  Layers,
  Move3d,
  Sparkles,
  X,
} from "lucide-react";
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
  DEFAULT_MORPH_STUDIO_CONFIG,
  LOOK_PRESETS,
  MORPH_LOOKBOOK_ITEMS,
  type LookPresetId,
} from "./config";
import { MorphSculptureStage } from "./MorphSculptureStage";

export interface MorphStudio3DTemplateProps {
  config?: Partial<TemplateCustomConfig>;
  embedded?: boolean;
}

export function MorphStudio3DTemplate({
  config,
  embedded = false,
}: MorphStudio3DTemplateProps) {
  const wb = useOptionalWhiteboard();
  const stageSectionRef = useRef<HTMLElement | null>(null);

  const [activeLookId, setActiveLookId] = useState<LookPresetId>("chrome");
  const [scanFlashKey, setScanFlashKey] = useState(0);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(DEFAULT_MORPH_STUDIO_CONFIG);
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
  const pluginParams = effectivePlugins.pluginParams ?? {};
  const soundEnabled = Boolean(effectivePlugins.soundEnabled);
  const motionSpeed = mergedConfig.motionSpeed ?? 1;

  const sections = {
    stage: mergedConfig.enabledSections?.stage ?? true,
    wardrobe: mergedConfig.enabledSections?.wardrobe ?? true,
    gallery: mergedConfig.enabledSections?.gallery ?? true,
    cta: mergedConfig.enabledSections?.cta ?? true,
  };

  const activePreset = useMemo(
    () => LOOK_PRESETS.find((p) => p.id === activeLookId) ?? LOOK_PRESETS[0],
    [activeLookId]
  );

  // Close inquiry modal if user enters whiteboard edit mode
  useEffect(() => {
    if (isEditMode) {
      setInquiryOpen(false);
    }
  }, [isEditMode]);

  const handleSelectLook = useCallback(
    (nextId: LookPresetId, scrollToStage = false) => {
      if (nextId !== activeLookId) {
        setActiveLookId(nextId);
        setScanFlashKey((prev) => prev + 1);
        if (soundEnabled) {
          tactileSound.playClick();
        }
      }
      if (scrollToStage && stageSectionRef.current) {
        stageSectionRef.current.scrollIntoView({ behavior: "smooth" });
      }
    },
    [activeLookId, soundEnabled]
  );

  // Quick numeric keyboard shortcuts (1..5) for look swapping
  useEffect(() => {
    if (isEditMode || embedded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= LOOK_PRESETS.length) {
        const preset = LOOK_PRESETS[num - 1];
        if (preset) {
          handleSelectLook(preset.id);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isEditMode, embedded, handleSelectLook]);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  const handleOpenInquiry = useCallback(() => {
    if (isEditMode) return;
    if (soundEnabled) tactileSound.playClick();
    setInquirySubmitted(false);
    setInquiryOpen(true);
  }, [isEditMode, soundEnabled]);

  const handleSubmitInquiry = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (soundEnabled) tactileSound.playClick();
      setInquirySubmitted(true);
    },
    [soundEnabled]
  );

  const atmosphere = activePreset.atmosphere;
  const activeAccent = activePreset.accent;

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip text-[#F4F4F5] transition-colors duration-700"
      style={{
        backgroundColor: atmosphere.bg,
        backgroundImage: `radial-gradient(ellipse 72% 52% at 78% 12%, ${atmosphere.radialTop}, transparent 62%), radial-gradient(ellipse 64% 50% at 16% 84%, ${atmosphere.radialBottom}, transparent 64%)`,
      }}
    >
      {/* Minimalist High-Fashion Studio Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-black/35 backdrop-blur-xl transition-colors duration-500">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between px-5 py-4 sm:px-8 lg:px-12">
          <EditableSlot
            id="brand"
            kind="brand"
            label="品牌名"
            inlineTextField="brandName"
          >
            <span className="inline-flex items-center gap-2.5 text-xs font-medium tracking-[0.22em] text-white uppercase sm:text-sm">
              <span
                className="h-2 w-2 rounded-full transition-colors duration-500"
                style={{
                  backgroundColor: activeAccent,
                  boxShadow: `0 0 12px ${activeAccent}`,
                }}
              />
              <span>{mergedConfig.brandName}</span>
            </span>
          </EditableSlot>

          <nav
            aria-label="页面导航"
            className="hidden items-center gap-8 text-xs tracking-[0.18em] text-white/65 md:flex"
          >
            {sections.stage && (
              <button
                type="button"
                onClick={() => scrollToSection("morph-stage")}
                className="transition-colors hover:text-white"
              >
                幻形舞台
              </button>
            )}
            {sections.wardrobe && (
              <button
                type="button"
                onClick={() => scrollToSection("morph-wardrobe")}
                className="transition-colors hover:text-white"
              >
                材质谱系
              </button>
            )}
            {sections.gallery && (
              <button
                type="button"
                onClick={() => scrollToSection("morph-gallery")}
                className="transition-colors hover:text-white"
              >
                造型画册
              </button>
            )}
            {sections.cta && (
              <button
                type="button"
                onClick={() => scrollToSection("morph-cta")}
                className="transition-colors hover:text-white"
              >
                预约定制
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <span
              className="hidden items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] tracking-[0.14em] uppercase transition-colors duration-500 sm:inline-flex"
              style={{
                borderColor: atmosphere.borderTint,
                backgroundColor: atmosphere.surfaceTint,
                color: atmosphere.textAccent,
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: activeAccent }}
              />
              LOOK {activePreset.index} · {activePreset.enName}
            </span>
          </div>
        </div>
      </header>

      {/* SECTION 1: REAL-TIME 3D MORPH STUDIO STAGE */}
      {sections.stage && (
        <section
          id="morph-stage"
          ref={stageSectionRef}
          data-section-id="stage"
          className="relative flex min-h-[calc(100svh-64px)] w-full flex-col justify-between overflow-hidden"
        >
          {/* Full-bleed Interactive 3D PBR Stage */}
          <div className="absolute inset-0 z-0">
            <EditableSlot
              id="stage"
              kind="stage"
              label="3D 幻形舞台"
              className="h-full w-full"
            >
              <StagePluginRenderer
                pluginId={effectivePlugins.stagePlugin}
                accentColor={activeAccent}
                enabled={mergedConfig.enableWebGL}
                params={pluginParams[effectivePlugins.stagePlugin]}
                fallback={
                  <MorphSculptureStage
                    activeLookId={activeLookId}
                    motionSpeed={motionSpeed}
                    enabled={mergedConfig.enableWebGL}
                    className="h-full w-full"
                  />
                }
              />
            </EditableSlot>
          </div>

          {/* Optical Scanline Sweep Flash on Look Change */}
          <AnimatePresence>
            {scanFlashKey > 0 && (
              <motion.div
                key={scanFlashKey}
                aria-hidden="true"
                initial={{ opacity: 0.95 }}
                animate={{ opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
              >
                {/* Horizontal optical scan beam */}
                <motion.div
                  initial={{ y: "-15%" }}
                  animate={{ y: "115%" }}
                  transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-x-0 top-0 h-28"
                  style={{
                    background: `linear-gradient(180deg, transparent 0%, ${activeAccent}38 42%, ${activeAccent}CC 50%, ${activeAccent}38 58%, transparent 100%)`,
                  }}
                />
                {/* Subtle studio strobe vignette */}
                <div
                  className="absolute inset-0"
                  style={{
                    boxShadow: `inset 0 0 110px ${activeAccent}45`,
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Subtle gradient scrims for editorial readability without obscuring 3D center */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-black/70 via-black/15 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
          />

          {/* Top-Left Editorial Typography + Right Material Telemetry */}
          <div className="pointer-events-none relative z-20 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between px-5 pt-8 pb-6 sm:px-8 sm:pt-12 lg:px-12">
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* Left Editorial Copy */}
              <div className="pointer-events-auto lg:col-span-5">
                <div
                  className="mb-5 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-medium tracking-[0.2em] uppercase backdrop-blur-md transition-colors duration-500"
                  style={{
                    borderColor: atmosphere.borderTint,
                    backgroundColor: atmosphere.surfaceTint,
                    color: atmosphere.textAccent,
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>FORMA 3D · 实时变装工坊</span>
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
                    accentColor={activeAccent}
                    params={pluginParams[effectivePlugins.headlinePlugin]}
                    className="text-balance font-medium tracking-[-0.025em] text-white"
                    fallback={
                      <h1 className="text-balance text-4xl font-medium leading-[1.1] tracking-[-0.025em] text-white sm:text-5xl lg:text-[3.75rem]">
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
                  className="mt-4 max-w-md"
                >
                  <p className="text-pretty text-sm leading-relaxed text-white/75 sm:text-base">
                    {mergedConfig.heroSubtitle}
                  </p>
                </EditableSlot>

                {/* Active Look Mini Spec Pill */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <div
                    className="inline-flex items-center gap-2.5 rounded-2xl border px-4 py-2.5 backdrop-blur-md transition-colors duration-500"
                    style={{
                      borderColor: atmosphere.borderTint,
                      backgroundColor: atmosphere.surfaceTint,
                    }}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full ring-2 ring-white/25"
                      style={{
                        background: `linear-gradient(135deg, ${activePreset.swatch[0]}, ${activePreset.swatch[1]})`,
                      }}
                    />
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-white">
                        {activePreset.name}
                      </span>
                      <span className="text-[11px] text-white/60">
                        {activePreset.materialNote}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right-Side Live PBR Telemetry Card */}
              <div className="hidden justify-end lg:col-span-7 lg:flex">
                <div
                  className="pointer-events-auto w-64 rounded-2xl border p-4 backdrop-blur-xl transition-colors duration-500"
                  style={{
                    borderColor: atmosphere.borderTint,
                    backgroundColor: atmosphere.surfaceTint,
                  }}
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <span className="font-mono text-[10px] tracking-[0.2em] text-white/55 uppercase">
                      LIVE PBR RIG
                    </span>
                    <span
                      className="font-mono text-[10px] tracking-[0.16em] uppercase"
                      style={{ color: atmosphere.textAccent }}
                    >
                      {activePreset.index} / 05
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5 font-mono text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-white/50">METALNESS</span>
                      <span className="text-white">
                        {activePreset.metrics.metalness}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white/50">ROUGHNESS</span>
                      <span className="text-white">
                        {activePreset.metrics.roughness}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white/50">STUDIO LIGHT</span>
                      <span
                        className="text-right text-[10px]"
                        style={{ color: atmosphere.textAccent }}
                      >
                        {activePreset.metrics.rig}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-1.5 border-t border-white/10 pt-2.5 text-[11px] text-white/55">
                    <Move3d className="h-3.5 w-3.5 shrink-0" />
                    <span>拖拽 360° 观察 · 双击复位</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Floating Tactile 5-Look Capsule Switcher */}
            <div className="pointer-events-auto mt-auto flex flex-col items-center gap-3 pt-8">
              <div className="flex items-center gap-2 text-[11px] tracking-[0.22em] text-white/55 uppercase">
                <span>一键变装 · 实时换肤</span>
                <span className="hidden text-white/30 sm:inline">
                  / 按数字键 1–5 亦可瞬切
                </span>
              </div>

              <div
                role="tablist"
                aria-label="实时变装材质切换栏"
                className="flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-3xl border border-white/15 bg-black/55 p-1.5 shadow-[0_24px_64px_rgba(0,0,0,0.6)] backdrop-blur-2xl sm:rounded-full sm:gap-2 sm:p-2"
              >
                {LOOK_PRESETS.map((preset, idx) => {
                  const isActive = preset.id === activeLookId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-testid={`look-btn-${idx}`}
                      onClick={() => handleSelectLook(preset.id)}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-full px-3.5 py-2 text-left transition-all duration-300 sm:px-4 sm:py-2.5",
                        isActive
                          ? "text-white"
                          : "text-white/65 hover:bg-white/[0.06] hover:text-white"
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="forma-active-look-pill"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 34,
                          }}
                          className="absolute inset-0 rounded-full border"
                          style={{
                            borderColor: `${preset.accent}88`,
                            background: `linear-gradient(135deg, ${preset.accent}2E, rgba(255,255,255,0.08))`,
                            boxShadow: `0 0 24px ${preset.accent}44`,
                          }}
                        />
                      )}

                      <span
                        className="relative z-10 h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-white/35 transition-transform duration-300 group-hover:scale-110"
                        style={{
                          background: `linear-gradient(135deg, ${preset.swatch[0]}, ${preset.swatch[1]})`,
                          boxShadow: isActive
                            ? `0 0 12px ${preset.accent}`
                            : undefined,
                        }}
                      />
                      <span className="relative z-10 flex flex-col leading-none">
                        <span className="text-xs font-medium tracking-[0.04em] sm:text-[13px]">
                          {preset.name}
                        </span>
                        <span className="mt-0.5 hidden font-mono text-[9px] tracking-[0.14em] text-white/50 uppercase lg:inline">
                          {preset.enName}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: MATERIAL WARDROBE SPECTRUM */}
      {sections.wardrobe && (
        <section
          id="morph-wardrobe"
          data-section-id="wardrobe"
          className="relative z-20 mx-auto w-full max-w-[1440px] border-t border-white/[0.07] px-5 py-20 sm:px-8 sm:py-28 lg:px-12"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p
                className="font-mono text-[11px] tracking-[0.26em] uppercase transition-colors duration-500"
                style={{ color: atmosphere.textAccent }}
              >
                02 / MATERIAL SPECTRUM
              </p>
              <h2 className="mt-3 text-3xl font-medium tracking-[-0.02em] text-white sm:text-4xl">
                五态实时材质工艺谱系
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-white/60">
              点击任意材质卡片，立即同步至上方 3D 舞台并重塑整页环境色温与三点棚拍光场。
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {LOOK_PRESETS.map((preset) => {
              const isActive = preset.id === activeLookId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectLook(preset.id, true)}
                  className={cn(
                    "group relative flex flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-300",
                    isActive
                      ? "bg-white/[0.07] shadow-2xl"
                      : "border-white/[0.08] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]"
                  )}
                  style={{
                    borderColor: isActive ? `${preset.accent}88` : undefined,
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] tracking-[0.18em] text-white/45">
                        {preset.index}
                      </span>
                      <span
                        className="h-5 w-5 rounded-full ring-2 ring-white/20 transition-transform duration-300 group-hover:scale-110"
                        style={{
                          background: `linear-gradient(135deg, ${preset.swatch[0]}, ${preset.swatch[1]})`,
                          boxShadow: `0 0 18px ${preset.accent}55`,
                        }}
                      />
                    </div>

                    <h3 className="mt-5 text-lg font-medium text-white">
                      {preset.name}
                    </h3>
                    <p className="mt-1 font-mono text-[10px] tracking-[0.16em] text-white/45 uppercase">
                      {preset.enName}
                    </p>
                    <p className="mt-3 text-xs leading-relaxed text-white/65">
                      {preset.tagline}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-white/10 pt-3.5">
                    <div className="flex items-center justify-between font-mono text-[10px] text-white/50">
                      <span>M {preset.metrics.metalness}</span>
                      <span>R {preset.metrics.roughness}</span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-xs font-medium">
                      <span
                        style={{
                          color: isActive ? preset.atmosphere.textAccent : "#FFFFFFB3",
                        }}
                      >
                        {isActive ? "当前舞台激活" : "载入舞台"}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-white/55 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 3: LOOKBOOK DETAIL SHOWCASE (Individually replaceable <img> cards) */}
      {sections.gallery && (
        <section
          id="morph-gallery"
          data-section-id="gallery"
          className="relative z-20 mx-auto w-full max-w-[1440px] border-t border-white/[0.07] px-5 py-20 sm:px-8 sm:py-28 lg:px-12"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p
                className="font-mono text-[11px] tracking-[0.26em] uppercase transition-colors duration-500"
                style={{ color: atmosphere.textAccent }}
              >
                03 / ATELIER LOOKBOOK
              </p>
              <h2 className="mt-3 text-3xl font-medium tracking-[-0.02em] text-white sm:text-4xl">
                数字高定造型画册
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-white/60">
              每一件造型样片均可直接对应实时 3D 材质方案，亦可在白板模式中单独替换品牌实拍视觉。
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
            {MORPH_LOOKBOOK_ITEMS.map((item) => {
              const linkedPreset =
                LOOK_PRESETS.find((p) => p.id === item.presetId) ??
                LOOK_PRESETS[0];
              const isLinkedActive = item.presetId === activeLookId;

              return (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-white/[0.09] bg-white/[0.025] backdrop-blur-md transition-colors duration-500 hover:border-white/20"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-black/40">
                    <img
                      src={item.image}
                      alt={`${item.title} — ${item.category}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 to-transparent"
                    />
                    <div className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-white/85 uppercase backdrop-blur-md">
                      <span>{item.index}</span>
                      <span className="text-white/35">·</span>
                      <span>{item.category}</span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="font-mono text-[10px] tracking-[0.2em] text-white/45 uppercase">
                        {item.enTitle}
                      </p>
                      <h3 className="mt-1.5 text-xl font-medium text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-white/65">
                        {item.caption}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                      <span className="inline-flex items-center gap-2 text-xs text-white/60">
                        <Layers className="h-3.5 w-3.5 text-white/45" />
                        <span>{item.materialSpec}</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => handleSelectLook(linkedPreset.id, true)}
                        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-300"
                        style={{
                          borderColor: isLinkedActive
                            ? linkedPreset.accent
                            : "rgba(255,255,255,0.16)",
                          backgroundColor: isLinkedActive
                            ? `${linkedPreset.accent}26`
                            : "rgba(255,255,255,0.04)",
                          color: isLinkedActive
                            ? linkedPreset.atmosphere.textAccent
                            : "#FFFFFF",
                        }}
                      >
                        <span>{isLinkedActive ? "舞台已载入" : "试穿材质"}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 4: MINIMALIST STUDIO CTA & FOOTER */}
      {sections.cta && (
        <section
          id="morph-cta"
          data-section-id="cta"
          className="relative z-20 mx-auto w-full max-w-[1440px] border-t border-white/[0.07] px-5 pt-24 pb-16 sm:px-8 sm:pt-32 lg:px-12"
        >
          <div
            className="relative overflow-hidden rounded-[2rem] border p-8 sm:p-14 lg:p-20 transition-colors duration-700"
            style={{
              borderColor: atmosphere.borderTint,
              backgroundColor: atmosphere.surfaceTint,
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full blur-3xl transition-colors duration-700"
              style={{ backgroundColor: `${activeAccent}2B` }}
            />

            <div className="relative z-10 flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p
                  className="font-mono text-[11px] tracking-[0.26em] uppercase"
                  style={{ color: atmosphere.textAccent }}
                >
                  04 / BESPOKE 3D ATELIER
                </p>
                <h2 className="mt-4 text-balance text-3xl font-medium leading-[1.15] tracking-[-0.02em] text-white sm:text-5xl">
                  为你的品牌打造专属的
                  <br />
                  实时 3D 变装交互舞台
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/65 sm:text-base">
                  从数字产品发布、虚拟时装秀场到交互式材质配置器，FORMA 3D 提供端到端物理光影与实时渲染定制。
                </p>
              </div>

              <div className="shrink-0">
                <EditableSlot
                  id="cta"
                  kind="cta"
                  label="主行动按钮"
                  inlineTextField="ctaText"
                >
                  <ButtonPluginRenderer
                    pluginId={effectivePlugins.buttonPlugin}
                    label={mergedConfig.ctaText}
                    accentColor={activeAccent}
                    params={pluginParams[effectivePlugins.buttonPlugin]}
                    onClick={handleOpenInquiry}
                    fallback={
                      <button
                        type="button"
                        onClick={handleOpenInquiry}
                        className="group inline-flex items-center gap-3 rounded-full px-8 py-4 text-sm font-medium tracking-[0.14em] text-[#09090B] transition-all duration-300 hover:brightness-110"
                        style={{
                          backgroundColor: activeAccent,
                          boxShadow: `0 12px 36px ${activeAccent}45`,
                        }}
                      >
                        <span>{mergedConfig.ctaText}</span>
                        <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </button>
                    }
                  />
                </EditableSlot>
              </div>
            </div>
          </div>

          <footer className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/[0.08] pt-8 text-xs text-white/45 sm:flex-row">
            <span className="tracking-[0.18em] uppercase">
              {mergedConfig.brandName}
            </span>
            <span className="font-mono text-[11px] tracking-[0.14em]">
              REAL-TIME PBR MORPH STAGE · ACTIVE: {activePreset.enName}
            </span>
          </footer>
        </section>
      )}

      {/* Bespoke Commission Modal */}
      <AnimatePresence>
        {inquiryOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            onClick={() => setInquiryOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-3xl border border-white/15 bg-[#101014] p-7 text-white shadow-2xl"
            >
              <button
                type="button"
                aria-label="关闭弹窗"
                onClick={() => setInquiryOpen(false)}
                className="absolute top-5 right-5 rounded-full p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              {inquirySubmitted ? (
                <div className="py-6 text-center">
                  <div
                    className="mx-auto flex h-12 w-12 items-center justify-center rounded-full text-black"
                    style={{ backgroundColor: activeAccent }}
                  >
                    <Check className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-xl font-medium">定制意向已记录</h3>
                  <p className="mt-2 text-sm text-white/65">
                    我们已附上你当前选中的「{activePreset.name}」光影方案，将于 24 小时内与你联系。
                  </p>
                  <button
                    type="button"
                    onClick={() => setInquiryOpen(false)}
                    className="mt-6 rounded-full border border-white/20 px-6 py-2.5 text-xs tracking-[0.16em] text-white transition-colors hover:bg-white hover:text-black"
                  >
                    返回舞台
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitInquiry} className="space-y-4">
                  <div>
                    <p
                      className="font-mono text-[10px] tracking-[0.22em] uppercase"
                      style={{ color: atmosphere.textAccent }}
                    >
                      FORMA 3D · COMMISSION
                    </p>
                    <h3 className="mt-1.5 text-xl font-medium">
                      预约专属 3D 材质定制
                    </h3>
                    <p className="mt-1 text-xs text-white/55">
                      当前参考材质：{activePreset.name}（{activePreset.enName}）
                    </p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs text-white/70">
                      你的称呼或品牌
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="例如：星澜视觉 / Studio Nova"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white outline-none transition-colors focus:border-white/40"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs text-white/70">
                      联系邮箱
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="hello@brand.com"
                      className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white outline-none transition-colors focus:border-white/40"
                    />
                  </div>

                  <button
                    type="submit"
                    className="mt-2 w-full rounded-full py-3 text-sm font-medium tracking-[0.12em] text-black transition-all hover:brightness-110"
                    style={{ backgroundColor: activeAccent }}
                  >
                    提交定制预约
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
