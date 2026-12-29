"use client";

import React, { useCallback, useMemo, useState } from "react";
import { ArrowUpRight, Moon, Sparkles, Sun } from "lucide-react";
import { tactileSound, type TemplateConfig } from "@/lib/motion";
import {
  normalizePluginBindings,
  normalizeTemplateConfig,
  useOptionalWhiteboard,
} from "@/lib/whiteboard";
import {
  ButtonPluginRenderer,
  EditableSlot,
  GalleryPluginRenderer,
  HeadlinePluginRenderer,
  StagePluginRenderer,
} from "@/components/whiteboard";
import { cn } from "@/lib/utils";
import { DEFAULT_BLANK_CANVAS_CONFIG } from "./config";

export interface BlankCanvasTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

type CanvasSurfaceTone = "dark" | "light";

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function BlankCanvasTemplate({
  config,
  embedded = false,
}: BlankCanvasTemplateProps) {
  const wb = useOptionalWhiteboard();
  const [surfaceTone, setSurfaceTone] = useState<CanvasSurfaceTone>("dark");
  const [hasToggledTone, setHasToggledTone] = useState<boolean>(false);

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(DEFAULT_BLANK_CANVAS_CONFIG);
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
  const motionSpeed = clamp(mergedConfig.motionSpeed || 1, 0.35, 2.5);
  const soundEnabled = Boolean(effectivePlugins.soundEnabled);
  const pluginParams = effectivePlugins.pluginParams ?? {};

  const showStage = mergedConfig.enabledSections?.stage ?? true;
  const showStarter = mergedConfig.enabledSections?.starter ?? true;

  const isDark = surfaceTone === "dark";
  const showToneToggle = !embedded && (isEditMode || hasToggledTone);
  const hasStagePlugin =
    effectivePlugins.stagePlugin && effectivePlugins.stagePlugin !== "default";
  const hasGalleryPlugin =
    effectivePlugins.galleryPlugin &&
    effectivePlugins.galleryPlugin !== "default";

  const handleSelectTone = useCallback(
    (tone: CanvasSurfaceTone) => {
      setSurfaceTone(tone);
      setHasToggledTone(true);
      if (soundEnabled) {
        tactileSound.playClick();
      }
    },
    [soundEnabled]
  );

  const handleStarterCta = useCallback(() => {
    if (soundEnabled) {
      tactileSound.playClick();
    }
    if (wb && !isEditMode) {
      wb.setMode("edit");
    }
  }, [wb, isEditMode, soundEnabled]);

  return (
    <div
      className={cn(
        "relative flex w-full flex-col overflow-x-clip antialiased transition-colors duration-300",
        embedded ? "min-h-full" : "min-h-[calc(100vh-48px)]",
        isDark
          ? "bg-[#07090F] text-[#F5F7FB] selection:bg-sky-400/25 selection:text-white"
          : "bg-[#F5F3EE] text-[#111216] selection:bg-sky-500/20 selection:text-[#111216]"
      )}
    >
      {/* Full-bleed Stage Background + Live WebGL / Motion Lab Plugin Layer */}
      {showStage && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <StagePluginRenderer
            pluginId={effectivePlugins.stagePlugin}
            accentColor={accentColor}
            motionSpeed={motionSpeed}
            params={pluginParams[effectivePlugins.stagePlugin]}
            enabled={mergedConfig.enableWebGL}
            className="h-full w-full"
            fallback={
              <div
                className="h-full w-full transition-opacity duration-500"
                style={{
                  backgroundImage: isDark
                    ? `radial-gradient(64% 48% at 50% 24%, ${accentColor}1c 0%, rgba(7,9,15,0) 72%)`
                    : `radial-gradient(64% 48% at 50% 24%, ${accentColor}18 0%, rgba(245,243,238,0) 72%)`,
                }}
              />
            }
          />
          {hasStagePlugin && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: isDark
                  ? "radial-gradient(circle at 50% 50%, rgba(7,9,15,0.12) 0%, rgba(7,9,15,0.48) 100%)"
                  : "radial-gradient(circle at 50% 50%, rgba(245,243,238,0.08) 0%, rgba(245,243,238,0.34) 100%)",
              }}
            />
          )}
        </div>
      )}

      {/* Subtle 32px Architectural Dot Grid (Edit Mode Only) */}
      {isEditMode && (
        <div
          aria-hidden="true"
          data-wb-chrome="true"
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            backgroundImage: isDark
              ? "radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)"
              : "radial-gradient(rgba(17,18,22,0.14) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
      )}

      {/* Minimal Top Studio Header + Optional Dark / Light Canvas Surface Toggle */}
      <header className="relative z-20 mx-auto flex w-full max-w-[1360px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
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
            label="画布名称"
            inlineTextField="brandName"
          >
            <span
              className={cn(
                "truncate font-mono text-xs font-medium tracking-[0.2em] uppercase",
                isDark ? "text-white/80" : "text-[#111216]/80"
              )}
            >
              {mergedConfig.brandName}
            </span>
          </EditableSlot>
        </div>

        {showToneToggle && (
          <div
            data-wb-chrome="true"
            role="group"
            aria-label="切换画布明暗底色"
            className={cn(
              "inline-flex items-center gap-1 rounded-full border p-1 backdrop-blur-md transition-colors",
              isDark
                ? "border-white/12 bg-white/[0.04]"
                : "border-black/10 bg-black/[0.04]"
            )}
          >
            <button
              type="button"
              onClick={() => handleSelectTone("dark")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-all",
                isDark
                  ? "bg-white/14 text-white shadow-sm"
                  : "text-[#111216]/60 hover:text-[#111216]"
              )}
            >
              <Moon className="h-3 w-3" />
              <span>深色底</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectTone("light")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-all",
                !isDark
                  ? "bg-[#111216] text-[#F5F3EE] shadow-sm"
                  : "text-white/60 hover:text-white"
              )}
            >
              <Sun className="h-3 w-3" />
              <span>浅色底</span>
            </button>
          </div>
        )}
      </header>

      {/* Main Freeform Workspace Area */}
      <main className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-1 flex-col items-center justify-center px-5 py-12 sm:px-8 sm:py-16">
        {showStarter && (
          <article
            data-ms-card="true"
            className={cn(
              "w-full max-w-2xl rounded-3xl border px-7 py-10 text-center backdrop-blur-xl transition-colors sm:px-12 sm:py-14",
              isDark
                ? "border-white/[0.1] bg-[#0B0F1A]/70 shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
                : "border-black/[0.09] bg-white/78 shadow-[0_24px_80px_rgba(17,18,22,0.08)]"
            )}
          >
            <div
              className={cn(
                "mx-auto mb-6 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[11px] font-medium tracking-[0.16em] uppercase",
                isDark
                  ? "border-white/12 bg-white/[0.04] text-white/75"
                  : "border-black/10 bg-black/[0.03] text-[#111216]/75"
              )}
            >
              <Sparkles
                className="h-3 w-3 shrink-0"
                style={{ color: accentColor }}
              />
              <span>FREEFORM CANVAS</span>
            </div>

            <EditableSlot
              id="headline"
              kind="headline"
              label="主标题"
              inlineTextField="heroTitle"
              className="block"
            >
              <HeadlinePluginRenderer
                pluginId={effectivePlugins.headlinePlugin}
                text={mergedConfig.heroTitle}
                accentColor={accentColor}
                motionSpeed={motionSpeed}
                params={pluginParams[effectivePlugins.headlinePlugin]}
                className={cn(
                  "text-3xl font-semibold leading-[1.16] tracking-tight sm:text-5xl",
                  isDark ? "text-[#F8FAFC]" : "text-[#111216]"
                )}
                fallback={
                  <h1
                    className={cn(
                      "text-3xl font-semibold leading-[1.16] tracking-tight sm:text-5xl",
                      isDark ? "text-[#F8FAFC]" : "text-[#111216]"
                    )}
                  >
                    {mergedConfig.heroTitle}
                  </h1>
                }
              />
            </EditableSlot>

            <EditableSlot
              id="subtitle"
              kind="subtitle"
              label="副标题说明"
              inlineTextField="heroSubtitle"
              className="mt-5 block"
            >
              <p
                className={cn(
                  "mx-auto max-w-xl text-sm leading-relaxed sm:text-base",
                  isDark ? "text-slate-300/80" : "text-[#111216]/68"
                )}
              >
                {mergedConfig.heroSubtitle}
              </p>
            </EditableSlot>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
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
                  onClick={handleStarterCta}
                  params={pluginParams[effectivePlugins.buttonPlugin]}
                  fallback={
                    <button
                      type="button"
                      onClick={handleStarterCta}
                      className="inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-medium text-[#07090F] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
                      style={{
                        backgroundColor: accentColor,
                        boxShadow: `0 12px 32px ${accentColor}38`,
                      }}
                    >
                      <span>{mergedConfig.ctaText}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  }
                />
              </EditableSlot>
            </div>
          </article>
        )}

        {hasGalleryPlugin && (
          <section className="mt-10 w-full">
            <GalleryPluginRenderer
              pluginId={effectivePlugins.galleryPlugin}
              accentColor={accentColor}
              params={pluginParams[effectivePlugins.galleryPlugin]}
              className="w-full overflow-hidden rounded-3xl border border-white/10"
            />
          </section>
        )}
      </main>
    </div>
  );
}
