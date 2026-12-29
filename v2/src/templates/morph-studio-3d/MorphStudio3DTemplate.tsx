"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Box,
  Check,
  Move3d,
  Orbit,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Torus,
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
  SCULPTURE_FORMS,
  STUDIO_LIGHT_PRESETS,
  type LookPresetId,
  type SculptureFormType,
  type StudioLightPreset,
} from "./config";
import { MorphSculptureStage } from "./MorphSculptureStage";

export interface MorphStudio3DTemplateProps {
  config?: Partial<TemplateCustomConfig>;
  embedded?: boolean;
}

const FORM_ICONS: Record<SculptureFormType, React.ReactNode> = {
  mobius: <Torus className="h-3.5 w-3.5" />,
  crystal: <Box className="h-3.5 w-3.5" />,
  orbital: <Orbit className="h-3.5 w-3.5" />,
};

function clamp01(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

export function MorphStudio3DTemplate({
  config,
  embedded = false,
}: MorphStudio3DTemplateProps) {
  const wb = useOptionalWhiteboard();
  const stageSectionRef = useRef<HTMLElement | null>(null);

  const [activeLookId, setActiveLookId] = useState<LookPresetId>("chrome");
  const [formType, setFormType] = useState<SculptureFormType>("mobius");
  const [lightPreset, setLightPreset] = useState<StudioLightPreset>("studio");
  const [metalnessOffset, setMetalnessOffset] = useState<number>(0);
  const [roughnessOffset, setRoughnessOffset] = useState<number>(0);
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
    cta: mergedConfig.enabledSections?.cta ?? true,
  };

  const activePreset = useMemo(
    () => LOOK_PRESETS.find((p) => p.id === activeLookId) ?? LOOK_PRESETS[0],
    [activeLookId]
  );

  const activeForm = useMemo(
    () => SCULPTURE_FORMS.find((f) => f.id === formType) ?? SCULPTURE_FORMS[0],
    [formType]
  );

  const activeLightSpec = useMemo(
    () =>
      STUDIO_LIGHT_PRESETS.find((l) => l.id === lightPreset) ??
      STUDIO_LIGHT_PRESETS[0],
    [lightPreset]
  );

  const effectiveMetalness = clamp01(
    activePreset.stage.coreMetalness + metalnessOffset,
    0,
    1
  );
  const effectiveRoughness = clamp01(
    activePreset.stage.coreRoughness + roughnessOffset,
    0.02,
    1
  );
  const isLabCustomized =
    lightPreset !== "studio" ||
    Math.abs(metalnessOffset) > 0.001 ||
    Math.abs(roughnessOffset) > 0.001;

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

  const handleSelectForm = useCallback(
    (nextForm: SculptureFormType) => {
      if (nextForm !== formType) {
        setFormType(nextForm);
        setScanFlashKey((prev) => prev + 1);
        if (soundEnabled) {
          tactileSound.playClick();
        }
      }
    },
    [formType, soundEnabled]
  );

  const handleSelectLightPreset = useCallback(
    (nextLight: StudioLightPreset) => {
      if (nextLight !== lightPreset) {
        setLightPreset(nextLight);
        setScanFlashKey((prev) => prev + 1);
        if (soundEnabled) {
          tactileSound.playClick();
        }
      }
    },
    [lightPreset, soundEnabled]
  );

  const handleResetLab = useCallback(() => {
    setLightPreset("studio");
    setMetalnessOffset(0);
    setRoughnessOffset(0);
    if (soundEnabled) {
      tactileSound.playClick();
    }
  }, [soundEnabled]);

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
      {/* Minimalist Architectural 3D Studio Navigation */}
      <header
        className={cn(
          "z-40 border-b border-white/[0.07] bg-black/40 backdrop-blur-xl transition-colors duration-500",
          embedded ? "sticky top-0" : "sticky top-12"
        )}
      >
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
                材质与光影实验室
              </button>
            )}
            {sections.cta && (
              <button
                type="button"
                onClick={() => scrollToSection("morph-cta")}
                className="transition-colors hover:text-white"
              >
                定制入口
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
              {activeForm.enName} × {activePreset.enName}
            </span>
          </div>
        </div>
      </header>

      {/* ACT 1: FULLSCREEN 360° INTERACTIVE 3D MORPH STAGE (3 FORMS × 5 MATERIALS = 15 TRANSFORMS) */}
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
                    formType={formType}
                    metalnessOffset={metalnessOffset}
                    roughnessOffset={roughnessOffset}
                    lightPreset={lightPreset}
                    motionSpeed={motionSpeed}
                    enabled={mergedConfig.enableWebGL}
                    className="h-full w-full"
                  />
                }
              />
            </EditableSlot>
          </div>

          {/* Optical Scanline Sweep Flash on Form / Look / Light Change */}
          <AnimatePresence>
            {scanFlashKey > 0 && (
              <motion.div
                key={scanFlashKey}
                aria-hidden="true"
                initial={{ opacity: 0.92 }}
                animate={{ opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
              >
                <motion.div
                  initial={{ y: "-15%" }}
                  animate={{ y: "115%" }}
                  transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-x-0 top-0 h-28"
                  style={{
                    background: `linear-gradient(180deg, transparent 0%, ${activeAccent}38 42%, ${activeAccent}CC 50%, ${activeAccent}38 58%, transparent 100%)`,
                  }}
                />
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
            className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-black/72 via-black/15 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-52 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
          />

          {/* Top-Left Editorial Typography + Right Live PBR Telemetry */}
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
                  <span>FORMA 3D · 15 态实时幻形工坊</span>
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

                {/* Active Form × Material Spec Pill */}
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
                        {activeForm.name} × {activePreset.name}
                      </span>
                      <span className="text-[11px] text-white/60">
                        {activeForm.spec}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right-Side Live PBR Telemetry Card */}
              <div className="hidden justify-end lg:col-span-7 lg:flex">
                <div
                  className="pointer-events-auto w-72 rounded-2xl border p-4 backdrop-blur-xl transition-colors duration-500"
                  style={{
                    borderColor: atmosphere.borderTint,
                    backgroundColor: atmosphere.surfaceTint,
                  }}
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <span className="font-mono text-[10px] tracking-[0.2em] text-white/55 uppercase">
                      LIVE PBR TELEMETRY
                    </span>
                    <span
                      className="font-mono text-[10px] tracking-[0.16em] uppercase"
                      style={{ color: atmosphere.textAccent }}
                    >
                      {activeForm.index} × {activePreset.index} / 15
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5 font-mono text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-white/50">SCULPTURE</span>
                      <span className="text-white">{activeForm.enName}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white/50">METALNESS</span>
                      <span className="text-white">
                        {effectiveMetalness.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white/50">ROUGHNESS</span>
                      <span className="text-white">
                        {effectiveRoughness.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white/50">LIGHT RIG</span>
                      <span
                        className="text-right text-[10px]"
                        style={{ color: atmosphere.textAccent }}
                      >
                        {activeLightSpec.enName}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-1.5 border-t border-white/10 pt-2.5 text-[11px] text-white/55">
                    <Move3d className="h-3.5 w-3.5 shrink-0" />
                    <span>拖拽 360° 观察 · 双击复位视角</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Floating Dual-Control Dock: Form Switcher (3) × Look Switcher (5) = 15 Transforms */}
            <div className="pointer-events-auto mt-auto flex flex-col items-center gap-2.5 pt-8">
              {/* Sculptural Form Switcher */}
              <div
                role="tablist"
                aria-label="3D 雕塑形体切换栏"
                className="flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/15 bg-black/55 p-1 backdrop-blur-2xl"
              >
                {SCULPTURE_FORMS.map((form, idx) => {
                  const isActive = form.id === formType;
                  return (
                    <button
                      key={form.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-testid={`form-btn-${idx}`}
                      onClick={() => handleSelectForm(form.id)}
                      className={cn(
                        "relative inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-300",
                        isActive
                          ? "text-white"
                          : "text-white/60 hover:bg-white/[0.06] hover:text-white"
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="forma-active-form-pill"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 34,
                          }}
                          className="absolute inset-0 rounded-full border"
                          style={{
                            borderColor: `${activeAccent}80`,
                            background: `linear-gradient(135deg, ${activeAccent}30, rgba(255,255,255,0.08))`,
                          }}
                        />
                      )}
                      <span className="relative z-10 text-white/80">
                        {FORM_ICONS[form.id]}
                      </span>
                      <span className="relative z-10 tracking-[0.04em]">
                        {form.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 5-Material Look Capsule Switcher */}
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

              <div className="flex items-center gap-2 text-[11px] tracking-[0.18em] text-white/50 uppercase">
                <span>3 态形体 × 5 态材质 = 15 种实时 3D 变幻</span>
                <span className="hidden text-white/30 sm:inline">
                  / 数字键 1–5 瞬切材质
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ACT 2: FIVE-STATE MATERIAL SPECTRUM + LIVE STUDIO LIGHTING LAB */}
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
                02 / MATERIAL SPECTRUM &amp; LIGHTING LAB
              </p>
              <h2 className="mt-3 text-3xl font-medium tracking-[-0.02em] text-white sm:text-4xl">
                五态实时材质工艺谱系 · 棚拍光影实验室
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-white/60">
              点选任意材质工艺卡片并实时微调棚拍光效、金属质感与表面光泽，所有参数均直接驱动上方 3D 物理渲染舞台。
            </p>
          </div>

          {/* 5 Material Cards (each selectable/editable via data-ms-card="true") */}
          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {LOOK_PRESETS.map((preset) => {
              const isActive = preset.id === activeLookId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-ms-card="true"
                  onClick={() => handleSelectLook(preset.id, false)}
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
                          color: isActive
                            ? preset.atmosphere.textAccent
                            : "#FFFFFFB3",
                        }}
                      >
                        {isActive ? "舞台已激活" : "切换此材质"}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-white/55 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Studio Lighting & Material Lab Console */}
          <div
            data-ms-card="true"
            className="mt-8 rounded-3xl border p-6 backdrop-blur-xl transition-colors duration-500 sm:p-8"
            style={{
              borderColor: atmosphere.borderTint,
              backgroundColor: atmosphere.surfaceTint,
            }}
          >
            <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-black/40"
                  style={{ color: atmosphere.textAccent }}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-mono text-[10px] tracking-[0.22em] text-white/50 uppercase">
                    REAL-TIME STUDIO LIGHTING LAB
                  </p>
                  <h3 className="mt-0.5 text-lg font-medium text-white">
                    棚拍光影实验室 · 实时驱动 3D 舞台
                  </h3>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {isLabCustomized && (
                  <button
                    type="button"
                    onClick={handleResetLab}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs text-white/75 transition-colors hover:border-white/30 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>重置默认参数</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => scrollToSection("morph-stage")}
                  className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-all duration-300 hover:brightness-110"
                  style={{
                    borderColor: `${activeAccent}66`,
                    backgroundColor: `${activeAccent}22`,
                    color: atmosphere.textAccent,
                  }}
                >
                  <span>返回 3D 舞台检视</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Left: Studio Light Rig Presets */}
              <div className="lg:col-span-6">
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-white/80 uppercase">
                    <Sun className="h-3.5 w-3.5 text-white/55" />
                    <span>棚拍光效</span>
                  </label>
                  <span
                    className="font-mono text-[11px] uppercase"
                    style={{ color: atmosphere.textAccent }}
                  >
                    {activeLightSpec.enName}
                  </span>
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {STUDIO_LIGHT_PRESETS.map((rig) => {
                    const isActive = rig.id === lightPreset;
                    return (
                      <button
                        key={rig.id}
                        type="button"
                        data-testid={`light-preset-${rig.id}`}
                        onClick={() => handleSelectLightPreset(rig.id)}
                        className={cn(
                          "flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-300",
                          isActive
                            ? "bg-white/[0.09] text-white shadow-lg"
                            : "border-white/10 bg-black/30 text-white/65 hover:border-white/25 hover:text-white"
                        )}
                        style={{
                          borderColor: isActive ? `${activeAccent}88` : undefined,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium">{rig.name}</span>
                          <span
                            className="h-2 w-2 rounded-full transition-colors"
                            style={{
                              backgroundColor: isActive
                                ? activeAccent
                                : "rgba(255,255,255,0.2)",
                              boxShadow: isActive
                                ? `0 0 10px ${activeAccent}`
                                : undefined,
                            }}
                          />
                        </div>
                        <p className="mt-2 text-[11px] leading-relaxed text-white/55">
                          {rig.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Live PBR Material Sliders */}
              <div className="flex flex-col justify-between gap-6 lg:col-span-6">
                {/* Metalness Offset Slider */}
                <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="morph-metalness-slider"
                      className="text-xs font-medium tracking-[0.08em] text-white/85"
                    >
                      金属质感微调
                    </label>
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="text-white/45">
                        {metalnessOffset >= 0 ? "+" : ""}
                        {metalnessOffset.toFixed(2)}
                      </span>
                      <span
                        className="rounded-md bg-white/[0.08] px-2 py-0.5 font-medium"
                        style={{ color: atmosphere.textAccent }}
                      >
                        {effectiveMetalness.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <input
                    id="morph-metalness-slider"
                    data-testid="metalness-slider"
                    type="range"
                    min={-0.5}
                    max={0.5}
                    step={0.01}
                    value={metalnessOffset}
                    onChange={(e) => setMetalnessOffset(Number(e.target.value))}
                    className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white"
                    style={{ accentColor: activeAccent }}
                  />
                  <div className="mt-2 flex justify-between font-mono text-[10px] text-white/40">
                    <span>哑光绝缘 (-0.50)</span>
                    <span>预设基准 (0.00)</span>
                    <span>极镜金属 (+0.50)</span>
                  </div>
                </div>

                {/* Roughness / Surface Gloss Offset Slider */}
                <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="morph-roughness-slider"
                      className="text-xs font-medium tracking-[0.08em] text-white/85"
                    >
                      表面光泽微调
                    </label>
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="text-white/45">
                        R {roughnessOffset >= 0 ? "+" : ""}
                        {roughnessOffset.toFixed(2)}
                      </span>
                      <span
                        className="rounded-md bg-white/[0.08] px-2 py-0.5 font-medium"
                        style={{ color: atmosphere.textAccent }}
                      >
                        {effectiveRoughness.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <input
                    id="morph-roughness-slider"
                    data-testid="roughness-slider"
                    type="range"
                    min={-0.4}
                    max={0.5}
                    step={0.01}
                    value={roughnessOffset}
                    onChange={(e) => setRoughnessOffset(Number(e.target.value))}
                    className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white"
                    style={{ accentColor: activeAccent }}
                  />
                  <div className="mt-2 flex justify-between font-mono text-[10px] text-white/40">
                    <span>高光镜面 (-0.40)</span>
                    <span>预设基准 (0.00)</span>
                    <span>微砂雾面 (+0.50)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ACT 3: MINIMALIST OBSIDIAN ARCHITECTURAL CTA & FOOTER */}
      {sections.cta && (
        <section
          id="morph-cta"
          data-section-id="cta"
          className="relative z-20 mx-auto w-full max-w-[1440px] border-t border-white/[0.07] px-5 pt-20 pb-16 sm:px-8 sm:pt-28 lg:px-12"
        >
          <div
            data-ms-card="true"
            className="relative overflow-hidden rounded-[2rem] border border-white/[0.1] bg-[#0B0B0F]/90 p-8 shadow-[0_32px_90px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-14 lg:p-20"
          >
            {/* Architectural hairline accents */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-28 -right-28 h-80 w-80 rounded-full blur-3xl transition-colors duration-700"
              style={{ backgroundColor: `${activeAccent}24` }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px"
              style={{
                background: `linear-gradient(90deg, transparent, ${activeAccent}66, transparent)`,
              }}
            />

            <div className="relative z-10 flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p
                  className="font-mono text-[11px] tracking-[0.26em] uppercase"
                  style={{ color: atmosphere.textAccent }}
                >
                  03 / BESPOKE 3D ATELIER
                </p>
                <h2 className="mt-4 text-balance text-3xl font-medium leading-[1.15] tracking-[-0.02em] text-white sm:text-5xl">
                  为你的品牌打造专属的
                  <br />
                  实时 3D 幻形材质舞台
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/60 sm:text-base">
                  从数字产品发布、实时材质配置器到交互式 3D 展陈空间，FORMA 3D 提供端到端物理光影与 WebGL 实时渲染定制。
                </p>

                <div className="mt-6 inline-flex flex-wrap items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 font-mono text-[11px] text-white/70">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: activeAccent }}
                  />
                  <span>
                    当前配置：{activeForm.name} × {activePreset.name} ·{" "}
                    {activeLightSpec.name}
                  </span>
                </div>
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
              REAL-TIME PBR MORPH STAGE · {activeForm.enName} ×{" "}
              {activePreset.enName} · {activeLightSpec.enName}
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
                    我们已附上你当前的「{activeForm.name} × {activePreset.name} ·{" "}
                    {activeLightSpec.name}」光影配置，将于 24 小时内与你联系。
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
                      当前配置：{activeForm.name} × {activePreset.name} ·{" "}
                      {activeLightSpec.name}（M {effectiveMetalness.toFixed(2)} /
                      R {effectiveRoughness.toFixed(2)}）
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
