"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, Sparkles, X } from "lucide-react";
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
  DEFAULT_GRAVITY_PLAYGROUND_CONFIG,
  GRAVITY_CAPABILITIES,
  GRAVITY_PLAYGROUND_BODIES,
  GRAVITY_TICKER_ITEMS,
} from "./config";
import { PhysicsPlaygroundStage } from "./PhysicsPlaygroundStage";

export interface GravityPlaygroundTemplateProps {
  config?: Partial<TemplateCustomConfig>;
  embedded?: boolean;
}

export function GravityPlaygroundTemplate({
  config,
}: GravityPlaygroundTemplateProps) {
  const wb = useOptionalWhiteboard();
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(DEFAULT_GRAVITY_PLAYGROUND_CONFIG);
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
  const accentColor = mergedConfig.accentColor || "#FF5E3A";
  const soundEnabled = Boolean(effectivePlugins.soundEnabled);
  const pluginParams = effectivePlugins.pluginParams ?? {};

  const sections = {
    playground: mergedConfig.enabledSections?.playground ?? true,
    manifesto: mergedConfig.enabledSections?.manifesto ?? true,
    cta: mergedConfig.enabledSections?.cta ?? true,
  };

  useEffect(() => {
    if (isEditMode) {
      setInquiryOpen(false);
    }
  }, [isEditMode]);

  useEffect(() => {
    if (!inquiryOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInquiryOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inquiryOpen]);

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

  const handleInquirySubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (soundEnabled) tactileSound.playClick();
      setInquirySubmitted(true);
    },
    [soundEnabled]
  );

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#F3F1EB] text-[#111111] selection:bg-[#111111] selection:text-[#C6F432]">
      {/* 1) Fullscreen Interactive 2D Rigid-Body Physics Hero */}
      {sections.playground && (
        <section
          id="gravity-playground"
          className="relative w-full border-b-2 border-[#111111] bg-[#F3F1EB]"
        >
          {/* Optional Whiteboard Stage Plugin / Custom Media Layer */}
          <EditableSlot
            id="stage"
            kind="stage"
            label="重力游乐场背景舞台"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <StagePluginRenderer
              pluginId={effectivePlugins.stagePlugin}
              accentColor={accentColor}
              motionSpeed={mergedConfig.motionSpeed}
              params={pluginParams[effectivePlugins.stagePlugin]}
              enabled={mergedConfig.enableWebGL}
              className="h-full w-full"
              fallback={
                customMedia?.dataUrl ? (
                  <div className="pointer-events-none relative h-full w-full overflow-hidden">
                    <img
                      src={customMedia.dataUrl}
                      alt={mergedConfig.brandName}
                      className="h-full w-full object-cover opacity-25 mix-blend-multiply"
                      style={{
                        objectPosition: `50% ${customMedia.focalY ?? 50}%`,
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-[#F3F1EB]"
                      style={{
                        opacity: customMedia.dimOpacity ?? 0.35,
                      }}
                    />
                  </div>
                ) : null
              }
            />
          </EditableSlot>

          <PhysicsPlaygroundStage
            accentColor={accentColor}
            motionSpeed={mergedConfig.motionSpeed}
            isEditMode={isEditMode}
            soundEnabled={soundEnabled}
            bodies={GRAVITY_PLAYGROUND_BODIES}
            className="min-h-[88vh]"
          >
            {/* Top Swiss-Editorial Navigation Bar */}
            <header
              className={cn(
                "relative mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 border-b border-[#111111]/15 px-4 py-4 sm:px-8 md:px-10 md:py-5",
                isEditMode ? "z-30" : "z-30"
              )}
            >
              <EditableSlot
                id="brand"
                kind="brand"
                label="品牌名"
                inlineTextField="brandName"
              >
                <span className="inline-flex items-center gap-2.5 text-xs font-black tracking-[0.14em] text-[#111111] uppercase sm:text-sm">
                  <span
                    className="inline-block h-3 w-3 rounded-full border-2 border-[#111111]"
                    style={{ backgroundColor: accentColor }}
                  />
                  <span>{mergedConfig.brandName}</span>
                </span>
              </EditableSlot>

              <nav
                aria-label="页面导航"
                className="hidden items-center gap-7 text-xs font-bold tracking-[0.12em] text-[#111111]/75 md:flex"
              >
                <button
                  type="button"
                  onClick={() => scrollToSection("gravity-playground")}
                  className="transition-colors hover:text-[#111111]"
                >
                  01 重力游乐场
                </button>
                {sections.manifesto && (
                  <button
                    type="button"
                    onClick={() => scrollToSection("gravity-manifesto")}
                    className="transition-colors hover:text-[#111111]"
                  >
                    02 能力矩阵
                  </button>
                )}
                {sections.cta && (
                  <button
                    type="button"
                    onClick={() => scrollToSection("gravity-cta")}
                    className="transition-colors hover:text-[#111111]"
                  >
                    03 共创预约
                  </button>
                )}
              </nav>

              <button
                type="button"
                onClick={handleOpenInquiry}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[#111111] bg-[#111111] px-4 py-1.5 text-[11px] font-bold tracking-[0.1em] text-[#F3F1EB] transition-colors hover:bg-[#C6F432] hover:text-[#111111] sm:text-xs"
              >
                <span>{mergedConfig.ctaText}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </header>

            {/* Editorial Headline & Subtitle Layered Cleanly Above Tumbling Badges */}
            <div
              className={cn(
                "mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start justify-start px-4 pb-44 pt-8 sm:px-8 sm:pb-52 sm:pt-12 md:px-10 md:pt-14",
                isEditMode ? "relative z-30" : "pointer-events-none relative z-10"
              )}
            >
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border-2 border-[#111111] bg-[#FFFFFF] px-3.5 py-1 text-[11px] font-bold tracking-[0.14em] text-[#111111] shadow-[3px_3px_0px_#111111]">
                <Sparkles className="h-3.5 w-3.5" style={{ color: accentColor }} />
                <span>ISSUE 01 · 触感物理交互实验站</span>
              </div>

              <EditableSlot
                id="headline"
                kind="headline"
                label="主标题"
                inlineTextField="heroTitle"
                className={cn(
                  "max-w-4xl",
                  isEditMode ? "pointer-events-auto" : "pointer-events-none"
                )}
              >
                <HeadlinePluginRenderer
                  pluginId={effectivePlugins.headlinePlugin}
                  text={mergedConfig.heroTitle}
                  accentColor={accentColor}
                  params={pluginParams[effectivePlugins.headlinePlugin]}
                  className="text-left font-black tracking-[-0.04em] text-[#111111]"
                  fallback={
                    <h1 className="text-balance text-left text-4xl font-black leading-[1.06] tracking-[-0.04em] text-[#111111] sm:text-6xl md:text-7xl lg:text-[5.25rem]">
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
                className={cn(
                  "mt-4 max-w-xl",
                  isEditMode ? "pointer-events-auto" : "pointer-events-none"
                )}
              >
                <p className="text-pretty text-sm font-medium leading-relaxed text-[#111111]/75 sm:text-base md:text-lg">
                  {mergedConfig.heroSubtitle}
                </p>
              </EditableSlot>

              <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-3">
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
                        className="group inline-flex items-center gap-2 rounded-full border-2 border-[#111111] px-6 py-2.5 text-xs font-black tracking-[0.1em] text-[#111111] shadow-[4px_4px_0px_#111111] transition-transform hover:-translate-y-0.5 active:translate-y-0 sm:text-sm"
                        style={{ backgroundColor: accentColor }}
                      >
                        <span>{mergedConfig.ctaText}</span>
                        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </button>
                    }
                  />
                </EditableSlot>

                {sections.manifesto && (
                  <button
                    type="button"
                    onClick={() => scrollToSection("gravity-manifesto")}
                    className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#111111] bg-[#FFFFFF] px-5 py-2.5 text-xs font-bold tracking-[0.08em] text-[#111111] shadow-[4px_4px_0px_#111111] transition-transform hover:-translate-y-0.5 hover:bg-[#C6F432] sm:text-sm"
                  >
                    <span>浏览能力清单</span>
                  </button>
                )}
              </div>
            </div>
          </PhysicsPlaygroundStage>
        </section>
      )}

      {/* High-Contrast Swiss Editorial Ticker Strip */}
      <div
        aria-hidden="true"
        className="w-full overflow-hidden border-b-2 border-[#111111] bg-[#111111] py-3.5 text-[#F3F1EB]"
      >
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 sm:px-8 md:px-10">
          {GRAVITY_TICKER_ITEMS.map((item, idx) => (
            <span
              key={item}
              className="inline-flex items-center gap-2.5 font-mono text-[11px] font-bold tracking-[0.14em] uppercase sm:text-xs"
            >
              <span
                className="inline-block h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: idx % 2 === 0 ? "#C6F432" : accentColor,
                }}
              />
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 2) Bold Swiss-Editorial Capability Strip & Manifesto */}
      {sections.manifesto && (
        <section
          id="gravity-manifesto"
          className="relative w-full bg-[#F3F1EB] py-16 sm:py-24"
        >
          <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8 md:px-10">
            {/* Editorial Section Header */}
            <div className="mb-12 grid gap-6 border-b-2 border-[#111111] pb-10 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <div className="mb-3 inline-flex items-center gap-2 font-mono text-xs font-bold tracking-[0.16em] text-[#111111]/65 uppercase">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full border border-[#111111]"
                    style={{ backgroundColor: accentColor }}
                  />
                  <span>02 · STUDIO CAPABILITIES / 实验室能力矩阵</span>
                </div>
                <h2 className="text-balance text-3xl font-black leading-[1.12] tracking-[-0.035em] text-[#111111] sm:text-4xl md:text-5xl">
                  把平面排版变成
                  <span
                    className="mx-1.5 inline-block rounded-lg border-2 border-[#111111] px-2.5 py-0.5 align-baseline"
                    style={{ backgroundColor: "#C6F432" }}
                  >
                    可抓取的触感现场
                  </span>
                </h2>
              </div>

              <div className="lg:col-span-5">
                <p className="text-pretty text-sm font-medium leading-relaxed text-[#111111]/75 sm:text-base">
                  我们不满足于静态海报式的网页展示。通过轻量化 2D
                  刚体物理求解、高对比度瑞士网格与精准的触控反馈，让每一次点击、拖拽与抛掷都成为品牌性格的直接延伸。
                </p>
              </div>
            </div>

            {/* 4-Card Capability Strip (data-ms-card="true") */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {GRAVITY_CAPABILITIES.map((cap) => {
                const badgeBg =
                  cap.accentBg === "#FF5E3A" ? accentColor : cap.accentBg;
                return (
                  <article
                    key={cap.id}
                    data-ms-card="true"
                    className="group flex flex-col justify-between rounded-2xl border-2 border-[#111111] bg-[#FFFFFF] p-6 shadow-[5px_5px_0px_#111111] transition-transform duration-200 hover:-translate-y-1"
                  >
                    <div>
                      <div className="mb-6 flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-black tracking-[0.14em] text-[#111111]">
                          {cap.index}
                        </span>
                        <span
                          className="rounded-full border-2 border-[#111111] px-2.5 py-0.5 font-mono text-[10px] font-black tracking-[0.12em] uppercase"
                          style={{
                            backgroundColor: badgeBg,
                            color: cap.accentFg,
                          }}
                        >
                          {cap.tag}
                        </span>
                      </div>

                      <h3 className="text-xl font-black tracking-[-0.02em] text-[#111111]">
                        {cap.title}
                      </h3>
                      <p className="mt-1 font-mono text-[11px] font-bold tracking-[0.12em] text-[#111111]/50 uppercase">
                        {cap.enTitle}
                      </p>

                      <p className="mt-4 text-pretty text-sm leading-relaxed text-[#111111]/75">
                        {cap.description}
                      </p>
                    </div>

                    <div className="mt-7 flex items-baseline justify-between border-t-2 border-[#111111]/10 pt-4">
                      <span className="font-mono text-2xl font-black tracking-[-0.03em] text-[#111111]">
                        {cap.metric}
                      </span>
                      <span className="text-xs font-bold text-[#111111]/60">
                        {cap.metricLabel}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 3) Minimalist High-Contrast Dark CTA Footer */}
      {sections.cta && (
        <footer
          id="gravity-cta"
          className="relative w-full border-t-2 border-[#111111] bg-[#111111] text-[#F3F1EB]"
        >
          <div className="mx-auto w-full max-w-[1440px] px-4 py-16 sm:px-8 sm:py-24 md:px-10">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#F3F1EB]/25 px-3.5 py-1 font-mono text-[11px] font-bold tracking-[0.16em] text-[#C6F432] uppercase">
                  <span>03 · LET&apos;S BREAK GRAVITY</span>
                </div>
                <h2 className="text-balance text-3xl font-black leading-[1.08] tracking-[-0.035em] text-[#F3F1EB] sm:text-5xl md:text-6xl">
                  准备好让你的下一个品牌项目，
                  <span style={{ color: accentColor }}>彻底摆脱地心引力</span>
                  了吗？
                </h2>
                <p className="mt-5 max-w-2xl text-pretty text-sm leading-relaxed text-[#F3F1EB]/70 sm:text-base">
                  面向独立设计工作室、街头潮流品牌、音乐艺术节与新品发布活动开放 2026
                  季度定制档期。
                </p>
              </div>

              <div className="flex flex-col items-start gap-4 lg:col-span-4 lg:items-end">
                <button
                  type="button"
                  onClick={handleOpenInquiry}
                  className="group inline-flex items-center gap-3 rounded-full border-2 border-[#F3F1EB] px-7 py-3.5 text-sm font-black tracking-[0.1em] text-[#111111] transition-transform hover:-translate-y-0.5 sm:text-base"
                  style={{ backgroundColor: "#C6F432" }}
                >
                  <span>{mergedConfig.ctaText}</span>
                  <ArrowUpRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
                <span className="font-mono text-xs tracking-[0.12em] text-[#F3F1EB]/55">
                  HELLO@GRAVITY-LAB.STUDIO
                </span>
              </div>
            </div>

            {/* Colophon Bar */}
            <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#F3F1EB]/15 pt-6 text-xs text-[#F3F1EB]/55 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5 font-bold tracking-[0.12em] text-[#F3F1EB]">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
                <span>{mergedConfig.brandName}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] tracking-[0.1em]">
                <span>60FPS RIGID-BODY ENGINE</span>
                <span>SWISS EDITORIAL EDITION</span>
                <span>© 2026 GRAVITY LAB</span>
              </div>
            </div>
          </div>
        </footer>
      )}

      {/* Lightweight Inquiry Modal (Disabled in Whiteboard Edit Mode) */}
      {inquiryOpen && !isEditMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="发起创意实验预约"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/70 p-4 backdrop-blur-sm"
          onClick={() => setInquiryOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border-2 border-[#111111] bg-[#F3F1EB] p-6 text-[#111111] shadow-[8px_8px_0px_#111111]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between border-b-2 border-[#111111]/15 pb-3">
              <span className="font-mono text-xs font-black tracking-[0.14em] uppercase">
                GRAVITY LAB · 项目共创
              </span>
              <button
                type="button"
                aria-label="关闭窗口"
                onClick={() => setInquiryOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#111111] bg-[#FFFFFF] text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#F3F1EB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {inquirySubmitted ? (
              <div className="py-6 text-center">
                <div
                  className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#111111]"
                  style={{ backgroundColor: "#C6F432" }}
                >
                  <Check className="h-6 w-6 text-[#111111]" />
                </div>
                <h3 className="text-xl font-black">已收到你的实验提案</h3>
                <p className="mt-2 text-sm text-[#111111]/70">
                  重力实验室团队将在 24 小时内与你联系，共同规划交互原型与上线节奏。
                </p>
                <button
                  type="button"
                  onClick={() => setInquiryOpen(false)}
                  className="mt-6 rounded-full border-2 border-[#111111] bg-[#111111] px-6 py-2 text-xs font-bold tracking-[0.1em] text-[#F3F1EB]"
                >
                  返回游乐场
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold tracking-[0.06em]">
                    品牌 / 工作室名称
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="例如：霓虹青年文化节 / 独立潮流品牌"
                    className="w-full rounded-xl border-2 border-[#111111] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111111] outline-none focus:ring-2 focus:ring-[#111111]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold tracking-[0.06em]">
                    联系邮箱
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="you@studio.com"
                    className="w-full rounded-xl border-2 border-[#111111] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111111] outline-none focus:ring-2 focus:ring-[#111111]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold tracking-[0.06em]">
                    期望互动玩法简述
                  </label>
                  <textarea
                    rows={3}
                    placeholder="例如：新品联名贴纸掉落、失重产品墙、快闪活动互动官网..."
                    className="w-full resize-none rounded-xl border-2 border-[#111111] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#111111] outline-none focus:ring-2 focus:ring-[#111111]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl border-2 border-[#111111] py-3 text-sm font-black tracking-[0.08em] text-[#111111] shadow-[3px_3px_0px_#111111] transition-transform active:translate-y-0.5"
                  style={{ backgroundColor: accentColor }}
                >
                  发送共创意向
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
