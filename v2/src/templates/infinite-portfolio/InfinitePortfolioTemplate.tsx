"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  X,
} from "lucide-react";
import { CjkSplitText, tactileSound, type TemplateConfig } from "@/lib/motion";
import {
  normalizePluginBindings,
  normalizeTemplateConfig,
  useOptionalWhiteboard,
} from "@/lib/whiteboard";
import {
  ButtonPluginRenderer,
  CustomMediaStage,
  EditableSlot,
  GalleryPluginRenderer,
  HeadlinePluginRenderer,
  StagePluginRenderer,
} from "@/components/whiteboard";
import { CinematicPreloader } from "@/components/registry";
import { cn } from "@/lib/utils";
import {
  DEFAULT_INFINITE_CONFIG,
  DESIGNER_EXPERIENCE,
  DESIGNER_PROFILE,
  GALLERY_FILTERS,
  GALLERY_WORKS,
  type GalleryFilterId,
  type GalleryWorkItem,
} from "./config";

export interface InfinitePortfolioTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

const MIN_ZOOM = 0.65;
const MAX_ZOOM = 1.55;

function clampZoom(value: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(value.toFixed(2))));
}

function copyText(value: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(value)
      .then(() => true)
      .catch(() => false);
  }
  if (typeof document !== "undefined") {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return Promise.resolve(ok);
    } catch {
      return Promise.resolve(false);
    }
  }
  return Promise.resolve(false);
}

interface ArchivalGalleryWallProps {
  works: GalleryWorkItem[];
  dark: boolean;
  accentColor: string;
  soundEnabled: boolean;
  isEditMode: boolean;
  hasCustomBackdrop: boolean;
  onSelectWork: (workIndex: number) => void;
}

function ArchivalGalleryWall({
  works,
  dark,
  accentColor,
  soundEnabled,
  isEditMode,
  hasCustomBackdrop,
  onSelectWork,
}: ArchivalGalleryWallProps) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    vx: 0,
    vy: 0,
    movedDist: 0,
    offsetX: 0,
    offsetY: 0,
  });

  // Gently recenter when filter changes
  useEffect(() => {
    const d = dragRef.current;
    d.vx = 0;
    d.vy = 0;
    d.offsetX = 0;
    d.offsetY = 0;
    setOffset({ x: 0, y: 0 });
    setScale(1);
  }, [works]);

  // Smooth inertial glide loop
  useEffect(() => {
    let rafId = 0;
    const step = () => {
      const d = dragRef.current;
      if (!d.active && (Math.abs(d.vx) > 0.12 || Math.abs(d.vy) > 0.12)) {
        d.offsetX = Math.max(-520, Math.min(520, d.offsetX + d.vx));
        d.offsetY = Math.max(-360, Math.min(360, d.offsetY + d.vy));
        d.vx *= 0.9;
        d.vy *= 0.9;
        setOffset({ x: d.offsetX, y: d.offsetY });
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isEditMode) return;
    if ((e.target as HTMLElement).closest("[data-gallery-ui='true']")) return;
    const d = dragRef.current;
    d.active = true;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.vx = 0;
    d.vy = 0;
    d.movedDist = 0;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.movedDist += Math.hypot(dx, dy);
    d.vx = dx * 0.84;
    d.vy = dy * 0.84;
    d.offsetX = Math.max(-520, Math.min(520, d.offsetX + dx));
    d.offsetY = Math.max(-360, Math.min(360, d.offsetY + dy));
    setOffset({ x: d.offsetX, y: d.offsetY });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (isEditMode) return;
    const delta = -e.deltaY * 0.0012;
    if (Math.abs(delta) < 0.001) return;
    setScale((prev) => clampZoom(prev + delta));
  };

  const handleReset = useCallback(() => {
    const d = dragRef.current;
    d.vx = 0;
    d.vy = 0;
    d.offsetX = 0;
    d.offsetY = 0;
    setOffset({ x: 0, y: 0 });
    setScale(1);
    if (soundEnabled) tactileSound.playClick();
  }, [soundEnabled]);

  const handleCardClick = (index: number) => {
    if (isEditMode) return;
    if (dragRef.current.movedDist > 7) return;
    if (soundEnabled) tactileSound.playClick();
    onSelectWork(index);
  };

  const dotColor = dark
    ? "rgba(244,243,239,0.075)"
    : "rgba(24,24,27,0.085)";

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      className={cn(
        "relative h-full w-full select-none overflow-hidden touch-none",
        !isEditMode && (isDragging ? "cursor-grabbing" : "cursor-grab")
      )}
      style={
        hasCustomBackdrop
          ? undefined
          : {
              backgroundImage: `radial-gradient(circle at 1px 1px, ${dotColor} 1px, transparent 0)`,
              backgroundSize: `${Math.round(32 * scale)}px ${Math.round(32 * scale)}px`,
              backgroundPosition: `${offset.x * 0.45}px ${offset.y * 0.45}px`,
            }
      }
    >
      {/* Spatial artwork plane */}
      <div
        className="absolute left-1/2 top-1/2"
        style={{
          transform: `scale(${scale})`,
          transition: isDragging
            ? "none"
            : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
          perspective: "1200px",
        }}
      >
        <AnimatePresence mode="popLayout">
          {works.map((work, idx) => {
            const isFilteredPair = works.length <= 2;
            const baseX = isFilteredPair ? (idx === 0 ? -175 : 175) : work.x;
            const baseY = isFilteredPair ? (idx === 0 ? -18 : 22) : work.y;
            const tx = baseX + offset.x * work.depth;
            const ty = baseY + offset.y * work.depth;
            const rotY = Math.max(-6, Math.min(6, (tx / 380) * -4.5));
            const rotX = Math.max(-5, Math.min(5, (ty / 280) * 3.5));

            return (
              <motion.article
                key={work.id}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{
                  duration: 0.36,
                  delay: idx * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
                role="button"
                tabIndex={0}
                aria-label={`${work.title} · 查看作品图鉴`}
                onClick={() => handleCardClick(idx)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectWork(idx);
                  }
                }}
                className={cn(
                  "group absolute left-0 top-0 overflow-hidden rounded-[10px] border transition-shadow duration-300 focus:outline-none",
                  dark
                    ? "border-white/10 bg-[#141417]/95 shadow-[0_24px_60px_rgba(0,0,0,0.55)] hover:border-white/25"
                    : "border-[#18181B]/[0.08] bg-[#FFFFFF]/96 shadow-[0_20px_50px_rgba(24,24,27,0.08)] hover:border-[#18181B]/20 hover:shadow-[0_28px_64px_rgba(24,24,27,0.13)]"
                )}
                style={{
                  width: `${work.width}px`,
                  transform: `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
                }}
              >
                <div
                  className={cn(
                    "relative overflow-hidden",
                    dark ? "bg-[#0E0E10]" : "bg-[#EAE8E2]"
                  )}
                  style={{ height: `${work.height}px` }}
                >
                  <img
                    src={work.image}
                    alt={work.title}
                    draggable={false}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </div>

                <div className="flex items-baseline justify-between gap-3 px-3.5 py-3">
                  <div className="min-w-0">
                    <div
                      className={cn(
                        "truncate text-[13px] font-medium tracking-tight",
                        dark ? "text-[#F4F3EF]" : "text-[#18181B]"
                      )}
                    >
                      {work.title}
                    </div>
                    <div
                      className={cn(
                        "mt-0.5 truncate text-[11px]",
                        dark ? "text-[#9C9A93]" : "text-[#6E6C66]"
                      )}
                    >
                      {work.categoryLabel} · {work.year}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 font-mono text-[10px] tracking-wider transition-colors",
                      dark ? "text-white/40" : "text-[#18181B]/40"
                    )}
                    style={{ color: undefined }}
                  >
                    {work.plate}
                  </span>
                </div>

                {/* Subtle bottom hairline accent on hover */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100"
                  style={{ backgroundColor: accentColor }}
                />
              </motion.article>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Minimalist Bottom-Right Zoom & Recenter Pill */}
      <div
        data-gallery-ui="true"
        className={cn(
          "absolute bottom-6 right-6 z-20 hidden items-center gap-1 rounded-full border p-1 backdrop-blur-md sm:bottom-8 sm:right-8 sm:flex",
          dark
            ? "border-white/10 bg-[#141417]/80 text-[#F4F3EF]"
            : "border-[#18181B]/10 bg-[#F4F3EF]/85 text-[#18181B]"
        )}
      >
        <button
          type="button"
          onClick={() => setScale((s) => clampZoom(s - 0.15))}
          aria-label="缩小展墙"
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-full transition-colors",
            dark ? "hover:bg-white/10" : "hover:bg-[#18181B]/8"
          )}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[44px] text-center font-mono text-[11px] tabular-nums opacity-75">
          {Math.round(scale * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setScale((s) => clampZoom(s + 0.15))}
          aria-label="放大展墙"
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-full transition-colors",
            dark ? "hover:bg-white/10" : "hover:bg-[#18181B]/8"
          )}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <span
          className={cn(
            "mx-0.5 h-3.5 w-px",
            dark ? "bg-white/12" : "bg-[#18181B]/12"
          )}
        />
        <button
          type="button"
          onClick={handleReset}
          aria-label="重置展墙视角"
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] transition-colors",
            dark ? "hover:bg-white/10" : "hover:bg-[#18181B]/8"
          )}
        >
          <RotateCcw className="h-3 w-3" />
          <span>归中</span>
        </button>
      </div>
    </div>
  );
}

export function InfinitePortfolioTemplate({
  config,
  embedded = false,
}: InfinitePortfolioTemplateProps) {
  const whiteboard = useOptionalWhiteboard();

  const merged = useMemo(() => {
    const base = whiteboard?.config ?? DEFAULT_INFINITE_CONFIG;
    const mergedPlugins = normalizePluginBindings(
      config?.plugins,
      normalizePluginBindings(base.plugins, DEFAULT_INFINITE_CONFIG.plugins)
    );
    const combined: TemplateConfig = {
      ...DEFAULT_INFINITE_CONFIG,
      ...base,
      ...config,
      enabledSections: {
        ...DEFAULT_INFINITE_CONFIG.enabledSections,
        ...base.enabledSections,
        ...(config?.enabledSections ?? {}),
      },
      plugins: mergedPlugins,
    };
    return normalizeTemplateConfig(combined, DEFAULT_INFINITE_CONFIG);
  }, [whiteboard?.config, config]);

  const isEditMode = whiteboard?.mode === "edit";
  const customMedia = whiteboard?.customMedia ?? null;
  const accent = merged.accentColor || "#18181B";
  const speed = Math.max(0.25, merged.motionSpeed || 1);
  const soundEnabled = Boolean(merged.plugins.soundEnabled);

  const [galleryLight, setGalleryLight] = useState<"light" | "dark">("light");
  const [activeFilter, setActiveFilter] = useState<GalleryFilterId>("all");
  const [selectedWorkIndex, setSelectedWorkIndex] = useState<number | null>(
    null
  );
  const [aboutOpen, setAboutOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<"email" | "wechat" | null>(null);
  const [preloaderDone, setPreloaderDone] = useState(
    !merged.plugins.enablePreloader || embedded
  );

  // Sync standalone sound engine when rendered outside WhiteboardProvider
  useEffect(() => {
    if (!whiteboard) {
      tactileSound.setEnabled(soundEnabled);
    }
  }, [whiteboard, soundEnabled]);

  useEffect(() => {
    if (!merged.plugins.enablePreloader || embedded) {
      setPreloaderDone(true);
    } else {
      setPreloaderDone(false);
    }
  }, [merged.plugins.enablePreloader, embedded]);

  // Close modals on Escape & navigate lightbox with Arrow keys
  useEffect(() => {
    if (!aboutOpen && selectedWorkIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAboutOpen(false);
        setSelectedWorkIndex(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [aboutOpen, selectedWorkIndex]);

  const filteredWorks = useMemo(() => {
    if (activeFilter === "all") return GALLERY_WORKS;
    return GALLERY_WORKS.filter((item) => item.category === activeFilter);
  }, [activeFilter]);

  const selectedWork =
    selectedWorkIndex !== null ? filteredWorks[selectedWorkIndex] ?? null : null;

  const isDark = galleryLight === "dark";
  const showCanvas = merged.enabledSections.canvas !== false;
  const showAbout = merged.enabledSections.about !== false;

  const stagePluginId = merged.plugins.stagePlugin;
  const stagePluginParams = merged.plugins.pluginParams?.[stagePluginId] ?? {};
  const hasStagePlugin =
    merged.enableWebGL && stagePluginId !== "default" && !customMedia;
  const hasCustomBackdrop = Boolean(customMedia) || hasStagePlugin;
  const effectiveDark = isDark || hasCustomBackdrop;

  const galleryPluginId = merged.plugins.galleryPlugin;
  const useExternalGalleryPlugin =
    galleryPluginId !== "default" && galleryPluginId !== "infinite-drag-canvas";
  const galleryPluginParams =
    merged.plugins.pluginParams?.[galleryPluginId] ?? {};

  const headlinePluginId = merged.plugins.headlinePlugin;
  const headlinePluginParams =
    merged.plugins.pluginParams?.[headlinePluginId] ?? {};

  const buttonPluginId = merged.plugins.buttonPlugin;
  const buttonPluginParams =
    merged.plugins.pluginParams?.[buttonPluginId] ?? {};

  const handleCopy = useCallback(
    async (key: "email" | "wechat", value: string) => {
      const ok = await copyText(value);
      if (ok) {
        setCopiedKey(key);
        if (soundEnabled) tactileSound.playChime();
        window.setTimeout(() => {
          setCopiedKey((prev) => (prev === key ? null : prev));
        }, 1800);
      }
    },
    [soundEnabled]
  );

  const handleToggleLight = () => {
    setGalleryLight((prev) => (prev === "light" ? "dark" : "light"));
    if (soundEnabled) tactileSound.playClick();
  };

  const handleOpenAbout = () => {
    if (!showAbout || isEditMode) return;
    if (soundEnabled) tactileSound.playClick();
    setAboutOpen(true);
  };

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden transition-colors duration-500",
        embedded
          ? "h-[760px] min-h-[720px]"
          : "h-[calc(100dvh-3rem)] min-h-[620px]",
        effectiveDark
          ? "bg-[#0B0B0D] text-[#F4F3EF]"
          : "bg-[#F4F3EF] text-[#18181B]"
      )}
    >
      {/* Optional opening preloader */}
      {merged.plugins.enablePreloader && !embedded && !preloaderDone && (
        <CinematicPreloader
          brandText={merged.brandName}
          bgColor={effectiveDark ? "#0B0B0D" : "#F4F3EF"}
          accentColor={accent}
          contained={false}
          onComplete={() => setPreloaderDone(true)}
        />
      )}

      {/* Archival Background Stage Slot (CustomMediaStage / StagePluginRenderer / Stone Wall) */}
      <EditableSlot
        id="stage"
        kind="stage"
        label="展墙背景"
        className="absolute inset-0 z-0"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {customMedia ? (
            <CustomMediaStage media={customMedia} className="h-full w-full" />
          ) : hasStagePlugin ? (
            <>
              <StagePluginRenderer
                pluginId={stagePluginId}
                accentColor={accent}
                motionSpeed={speed}
                params={stagePluginParams}
                enabled={merged.enableWebGL}
                className="h-full w-full opacity-75"
              />
              <div className="absolute inset-0 bg-[#0B0B0D]/35" />
            </>
          ) : (
            <div
              className="absolute inset-0 transition-opacity duration-500"
              style={{
                background: isDark
                  ? "radial-gradient(ellipse 70% 60% at 50% 42%, rgba(255,255,255,0.035) 0%, transparent 72%)"
                  : "radial-gradient(ellipse 75% 65% at 50% 38%, rgba(255,255,255,0.65) 0%, transparent 72%)",
              }}
            />
          )}
        </div>
      </EditableSlot>

      {/* Main Full-Viewport Spatial Gallery Canvas */}
      {showCanvas && (
        <div className="relative z-10 h-full w-full">
          {useExternalGalleryPlugin ? (
            <EditableSlot
              id="gallery"
              kind="gallery"
              label="作品展墙画布"
              className="flex h-full w-full items-center justify-center px-6 pt-36 pb-24"
            >
              <div className="h-full w-full max-w-5xl overflow-hidden rounded-2xl border border-current/10">
                <GalleryPluginRenderer
                  pluginId={galleryPluginId}
                  accentColor={accent}
                  params={galleryPluginParams}
                  className="h-full w-full"
                />
              </div>
            </EditableSlot>
          ) : (
            <EditableSlot
              id="gallery"
              kind="gallery"
              label="作品展墙画布"
              className="h-full w-full"
            >
              <ArchivalGalleryWall
                works={filteredWorks}
                dark={effectiveDark}
                accentColor={accent}
                soundEnabled={soundEnabled}
                isEditMode={isEditMode}
                hasCustomBackdrop={hasCustomBackdrop}
                onSelectWork={(idx) => setSelectedWorkIndex(idx)}
              />
            </EditableSlot>
          )}
        </div>
      )}

      {/* Minimalist Floating Header (cleanly positioned below top studio bar, ZERO overlap) */}
      <header className="pointer-events-none absolute inset-x-0 top-6 z-20 flex items-start justify-between gap-4 px-6 sm:top-8 sm:px-8">
        <div className="pointer-events-auto max-w-md space-y-2">
          <EditableSlot
            id="brand"
            kind="brand"
            label="画廊署名"
            inlineTextField="brandName"
            className="inline-block"
          >
            <div
              className={cn(
                "text-[11px] font-medium tracking-[0.2em] uppercase",
                effectiveDark ? "text-[#F4F3EF]/65" : "text-[#18181B]/60"
              )}
            >
              {merged.brandName}
            </div>
          </EditableSlot>

          <div>
            <EditableSlot
              id="headline"
              kind="headline"
              label="展墙主标题"
              inlineTextField="heroTitle"
              className="inline-block"
            >
              <HeadlinePluginRenderer
                pluginId={headlinePluginId}
                text={merged.heroTitle}
                accentColor={accent}
                motionSpeed={speed}
                params={headlinePluginParams}
                className={cn(
                  "text-2xl font-medium tracking-tight sm:text-[30px] sm:leading-[1.18]",
                  effectiveDark ? "text-[#F4F3EF]" : "text-[#18181B]"
                )}
                fallback={
                  <CjkSplitText
                    text={merged.heroTitle}
                    as="h1"
                    mode="mask-lines"
                    duration={Number((0.78 / speed).toFixed(2))}
                    stagger={0.035}
                    className={cn(
                      "text-2xl font-medium tracking-tight sm:text-[30px] sm:leading-[1.18]",
                      effectiveDark ? "text-[#F4F3EF]" : "text-[#18181B]"
                    )}
                  />
                }
              />
            </EditableSlot>
          </div>

          <EditableSlot
            id="subtitle"
            kind="subtitle"
            label="展墙导语"
            inlineTextField="heroSubtitle"
            className="block"
          >
            <p
              className={cn(
                "text-xs leading-relaxed sm:text-[13px]",
                effectiveDark ? "text-[#F4F3EF]/65" : "text-[#18181B]/60"
              )}
            >
              {merged.heroSubtitle}
            </p>
          </EditableSlot>
        </div>

        {/* Subtle 1-click 明 / 暗 Gallery Light Toggle */}
        <button
          type="button"
          onClick={handleToggleLight}
          aria-label={isDark ? "切换至明亮展厅" : "切换至暗房展厅"}
          className={cn(
            "pointer-events-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium tracking-wider backdrop-blur-md transition-colors",
            effectiveDark
              ? "border-white/12 bg-[#141417]/75 text-[#F4F3EF]/85 hover:bg-[#141417]"
              : "border-[#18181B]/10 bg-[#F4F3EF]/85 text-[#18181B]/80 hover:bg-white"
          )}
        >
          {isDark ? (
            <Moon className="h-3.5 w-3.5" />
          ) : (
            <Sun className="h-3.5 w-3.5" />
          )}
          <span>明 / 暗</span>
        </button>
      </header>

      {/* Minimalist Bottom-Left Capsule: Filter Pills + About/Contact CTA */}
      <div
        data-gallery-ui="true"
        className={cn(
          "absolute bottom-6 left-6 z-20 flex max-w-[calc(100vw-3rem)] flex-wrap items-center gap-1 rounded-full border p-1.5 backdrop-blur-md sm:bottom-8 sm:left-8",
          effectiveDark
            ? "border-white/12 bg-[#141417]/82 text-[#F4F3EF]"
            : "border-[#18181B]/10 bg-[#F4F3EF]/90 text-[#18181B] shadow-[0_8px_30px_rgba(24,24,27,0.06)]"
        )}
      >
        <div
          role="tablist"
          aria-label="作品分类筛选"
          className="flex items-center gap-0.5"
        >
          {GALLERY_FILTERS.map((filter) => {
            const active = activeFilter === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveFilter(filter.id);
                  setSelectedWorkIndex(null);
                  if (soundEnabled) tactileSound.playClick();
                }}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? effectiveDark
                      ? "bg-[#F4F3EF] text-[#0B0B0D]"
                      : "text-[#F4F3EF]"
                    : effectiveDark
                      ? "text-[#F4F3EF]/65 hover:text-[#F4F3EF]"
                      : "text-[#18181B]/65 hover:text-[#18181B]"
                )}
                style={
                  active && !effectiveDark
                    ? { backgroundColor: accent }
                    : undefined
                }
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        {showAbout && (
          <>
            <span
              aria-hidden="true"
              className={cn(
                "mx-1 h-4 w-px",
                effectiveDark ? "bg-white/15" : "bg-[#18181B]/12"
              )}
            />

            <EditableSlot
              id="cta"
              kind="cta"
              label="履历按钮"
              inlineTextField="ctaText"
              className="inline-flex"
            >
              <ButtonPluginRenderer
                pluginId={buttonPluginId}
                label={merged.ctaText}
                accentColor={accent}
                onClick={handleOpenAbout}
                params={buttonPluginParams}
                fallback={
                  <button
                    type="button"
                    onClick={handleOpenAbout}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                      effectiveDark
                        ? "bg-white/10 text-[#F4F3EF] hover:bg-white/18"
                        : "bg-[#18181B]/[0.06] text-[#18181B] hover:bg-[#18181B]/[0.12]"
                    )}
                  >
                    {merged.ctaText}
                  </button>
                }
              />
            </EditableSlot>
          </>
        )}
      </div>

      {/* Museum Artwork Lightbox Modal (z-[70], mt-12 top clearance, ZERO overlap with top bar) */}
      <AnimatePresence>
        {selectedWork && selectedWorkIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSelectedWorkIndex(null)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "mt-12 flex max-h-[calc(100dvh-6rem)] w-full max-w-3xl flex-col overflow-y-auto rounded-2xl border shadow-2xl",
                effectiveDark
                  ? "border-white/12 bg-[#121215] text-[#F4F3EF]"
                  : "border-[#18181B]/10 bg-[#FAF9F6] text-[#18181B]"
              )}
            >
              <div
                className={cn(
                  "relative aspect-[16/10] w-full shrink-0 overflow-hidden",
                  effectiveDark ? "bg-[#0B0B0D]" : "bg-[#EAE8E2]"
                )}
              >
                <img
                  src={selectedWork.image}
                  alt={selectedWork.title}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setSelectedWorkIndex(null)}
                  aria-label="关闭作品图鉴"
                  className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition hover:bg-black/75"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-5 p-6 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="font-mono text-[11px] tracking-widest opacity-50">
                      {selectedWork.plate} · {selectedWork.categoryLabel} ·{" "}
                      {selectedWork.year}
                    </div>
                    <h2 className="text-xl font-medium tracking-tight sm:text-2xl">
                      {selectedWork.title}
                      <span className="ml-2.5 text-sm font-normal opacity-50">
                        {selectedWork.enTitle}
                      </span>
                    </h2>
                  </div>

                  {filteredWorks.length > 1 && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="上一件作品"
                        onClick={() =>
                          setSelectedWorkIndex(
                            (selectedWorkIndex - 1 + filteredWorks.length) %
                              filteredWorks.length
                          )
                        }
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-full border transition-colors",
                          effectiveDark
                            ? "border-white/12 hover:bg-white/10"
                            : "border-[#18181B]/12 hover:bg-[#18181B]/6"
                        )}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="下一件作品"
                        onClick={() =>
                          setSelectedWorkIndex(
                            (selectedWorkIndex + 1) % filteredWorks.length
                          )
                        }
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-full border transition-colors",
                          effectiveDark
                            ? "border-white/12 hover:bg-white/10"
                            : "border-[#18181B]/12 hover:bg-[#18181B]/6"
                        )}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-sm leading-relaxed opacity-75">
                  {selectedWork.description}
                </p>

                <div
                  className={cn(
                    "grid grid-cols-2 gap-4 border-t pt-4 text-xs sm:grid-cols-3",
                    effectiveDark ? "border-white/10" : "border-[#18181B]/10"
                  )}
                >
                  <div>
                    <div className="opacity-45">媒介</div>
                    <div className="mt-1 font-medium">{selectedWork.medium}</div>
                  </div>
                  <div>
                    <div className="opacity-45">地点</div>
                    <div className="mt-1 font-medium">
                      {selectedWork.location}
                    </div>
                  </div>
                  <div>
                    <div className="opacity-45">年份</div>
                    <div className="mt-1 font-medium">{selectedWork.year}</div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clean Centered Bio / Experience / Contact Modal (z-[70], mt-12 top clearance, ZERO overlap) */}
      <AnimatePresence>
        {aboutOpen && showAbout && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setAboutOpen(false)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm sm:p-6"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="设计师履历与联系方式"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "mt-12 max-h-[calc(100dvh-6rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border p-6 shadow-2xl sm:p-8",
                effectiveDark
                  ? "border-white/12 bg-[#121215] text-[#F4F3EF]"
                  : "border-[#18181B]/10 bg-[#FAF9F6] text-[#18181B]"
              )}
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-[11px] tracking-[0.18em] uppercase opacity-50">
                    {merged.brandName}
                  </div>
                  <h2 className="mt-1.5 text-2xl font-medium tracking-tight">
                    {DESIGNER_PROFILE.name}
                    <span className="ml-2 text-sm font-normal opacity-45">
                      {DESIGNER_PROFILE.enName}
                    </span>
                  </h2>
                  <p className="mt-1 text-xs opacity-60">
                    {DESIGNER_PROFILE.role} · {DESIGNER_PROFILE.location}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setAboutOpen(false)}
                  aria-label="关闭履历窗口"
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors",
                    effectiveDark
                      ? "border-white/12 hover:bg-white/10"
                      : "border-[#18181B]/12 hover:bg-[#18181B]/6"
                  )}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Bio Statement */}
              <p className="mt-5 text-sm leading-relaxed opacity-80">
                {DESIGNER_PROFILE.bio}
              </p>

              {/* Experience List */}
              <div
                className={cn(
                  "mt-7 border-t pt-6",
                  effectiveDark ? "border-white/10" : "border-[#18181B]/10"
                )}
              >
                <div className="text-[11px] font-medium tracking-[0.16em] uppercase opacity-45">
                  履历 · Experience
                </div>
                <div className="mt-4 divide-y divide-current/10">
                  {DESIGNER_EXPERIENCE.map((item) => (
                    <div
                      key={item.id}
                      className="grid gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[120px_1fr]"
                    >
                      <div className="font-mono text-xs opacity-50">
                        {item.period}
                      </div>
                      <div>
                        <div className="text-sm font-medium">
                          {item.role}
                          <span className="mx-1.5 opacity-35">·</span>
                          <span className="font-normal opacity-75">
                            {item.organization}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed opacity-60">
                          {item.note}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 1-Click Contact Copy */}
              <div
                className={cn(
                  "mt-7 border-t pt-6",
                  effectiveDark ? "border-white/10" : "border-[#18181B]/10"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium tracking-[0.16em] uppercase opacity-45">
                    联络 · Contact
                  </span>
                  <span className="text-xs opacity-55">
                    {DESIGNER_PROFILE.availability}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy("email", DESIGNER_PROFILE.email)
                    }
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                      effectiveDark
                        ? "border-white/12 bg-white/[0.03] hover:bg-white/[0.07]"
                        : "border-[#18181B]/10 bg-white/80 hover:bg-white"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] opacity-45">邮箱</div>
                      <div className="mt-0.5 truncate font-mono text-xs">
                        {DESIGNER_PROFILE.email}
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] opacity-70">
                      {copiedKey === "email" ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>已复制</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>复制</span>
                        </>
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleCopy("wechat", DESIGNER_PROFILE.wechat)
                    }
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                      effectiveDark
                        ? "border-white/12 bg-white/[0.03] hover:bg-white/[0.07]"
                        : "border-[#18181B]/10 bg-white/80 hover:bg-white"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] opacity-45">微信</div>
                      <div className="mt-0.5 truncate font-mono text-xs">
                        {DESIGNER_PROFILE.wechat}
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] opacity-70">
                      {copiedKey === "wechat" ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>已复制</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>复制</span>
                        </>
                      )}
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
