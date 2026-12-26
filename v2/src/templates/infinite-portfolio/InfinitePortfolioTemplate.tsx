"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  FileText,
  Layers,
  Mail,
  Maximize2,
  MessageSquare,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  X,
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
  COMPONENT_RENDERERS,
  CinematicPreloader,
  InfiniteDragCanvas,
  KineticSplitHeadline,
  MagneticButton,
  ScrambleDecodeText,
} from "@/components/registry";
import { cn } from "@/lib/utils";
import {
  DEFAULT_INFINITE_CONFIG,
  PORTFOLIO_CAREER_TIMELINE,
  PORTFOLIO_DISCIPLINES,
  PORTFOLIO_PROFILE,
  PORTFOLIO_SKILLS,
  PORTFOLIO_WORKS,
  type PortfolioDisciplineId,
  type PortfolioWorkItem,
} from "./config";

export interface InfinitePortfolioTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

interface FilteredStudioCanvasProps {
  works: PortfolioWorkItem[];
  accentColor: string;
  disciplineLabel: string;
  onResetFilter: () => void;
  soundEnabled: boolean;
}

const MIN_ZOOM = 0.7;
const MAX_ZOOM = 1.4;

function clampZoom(v: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(v.toFixed(2))));
}

function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => false);
  }
  if (typeof document !== "undefined") {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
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

/**
 * Interactive filtered spatial desk used when a specific discipline pill
 * (3D 交互 / 品牌动效 / 创意前端) is selected on the Tactile Studio Control Deck.
 */
function FilteredStudioCanvas({
  works,
  accentColor,
  disciplineLabel,
  onResetFilter,
  soundEnabled,
}: FilteredStudioCanvasProps) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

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

  useEffect(() => {
    dragRef.current.offsetX = 0;
    dragRef.current.offsetY = 0;
    dragRef.current.vx = 0;
    dragRef.current.vy = 0;
    setOffset({ x: 0, y: 0 });
    setScale(1);
    setSelectedIndex(null);
  }, [works]);

  useEffect(() => {
    let rafId = 0;
    const step = () => {
      const d = dragRef.current;
      if (!d.active && (Math.abs(d.vx) > 0.15 || Math.abs(d.vy) > 0.15)) {
        d.offsetX = Math.max(-420, Math.min(420, d.offsetX + d.vx));
        d.offsetY = Math.max(-280, Math.min(280, d.offsetY + d.vy));
        d.vx *= 0.91;
        d.vy *= 0.91;
        setOffset({ x: d.offsetX, y: d.offsetY });
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("[data-canvas-ui='true']")) return;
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
    d.vx = dx * 0.85;
    d.vy = dy * 0.85;
    d.offsetX = Math.max(-420, Math.min(420, d.offsetX + dx));
    d.offsetY = Math.max(-280, Math.min(280, d.offsetY + dy));
    setOffset({ x: d.offsetX, y: d.offsetY });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    setIsDragging(false);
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

  const openWork = (idx: number) => {
    if (dragRef.current.movedDist > 7) return;
    if (soundEnabled) tactileSound.playClick();
    setSelectedIndex(idx);
  };

  const selectedWork = selectedIndex !== null ? works[selectedIndex] : null;

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={cn(
        "relative h-full min-h-[460px] w-full select-none overflow-hidden touch-none",
        isDragging ? "cursor-grabbing" : "cursor-grab"
      )}
      style={{
        backgroundImage:
          "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.08) 1px, transparent 0)",
        backgroundSize: `${Math.round(28 * scale)}px ${Math.round(28 * scale)}px`,
        backgroundPosition: `${offset.x * 0.5}px ${offset.y * 0.5}px`,
      }}
    >
      {/* Coordinate & active filter HUD */}
      <div
        data-canvas-ui="true"
        className="absolute left-4 top-4 z-20 flex flex-wrap items-center gap-2 rounded-full border border-white/10 bg-black/60 px-3 py-1 font-mono text-[10px] tracking-wider text-white/75 backdrop-blur-md"
      >
        <Compass className="h-3 w-3" style={{ color: accentColor }} />
        <span>
          X {Math.round(offset.x)} · Y {Math.round(offset.y)}
        </span>
        <span className="text-white/25">|</span>
        <span style={{ color: accentColor }}>{disciplineLabel}</span>
        <button
          type="button"
          onClick={onResetFilter}
          className="ml-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[9px] text-white/80 transition hover:bg-white/15"
        >
          查看全部
        </button>
      </div>

      {/* Filtered spatial cards */}
      <div
        className="absolute left-1/2 top-1/2"
        style={{
          transform: `scale(${scale})`,
          transition: isDragging
            ? "none"
            : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          perspective: "1100px",
        }}
      >
        {works.map((work, idx) => {
          const spreadX = works.length <= 2 ? (idx === 0 ? -150 : 150) : work.x;
          const spreadY = works.length <= 2 ? (idx === 0 ? -24 : 28) : work.y;
          const tx = spreadX + offset.x * work.depth;
          const ty = spreadY + offset.y * work.depth;
          const rotY = Math.max(-9, Math.min(9, (tx / 320) * -6));
          const rotX = Math.max(-7, Math.min(7, (ty / 240) * 5));

          return (
            <motion.div
              key={work.id}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.28, delay: idx * 0.05 }}
              role="button"
              tabIndex={0}
              onClick={() => openWork(idx)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedIndex(idx);
                }
              }}
              className="group absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-white/15 bg-[#12141A] shadow-[0_24px_60px_rgba(0,0,0,0.6)] transition-colors duration-300 hover:z-20 hover:border-white/35"
              style={{
                width: `${work.width}px`,
                transform: `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%) rotateZ(${work.tilt}deg) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
              }}
            >
              <div
                className="relative overflow-hidden bg-black/50"
                style={{ height: `${work.height}px` }}
              >
                <img
                  src={work.image}
                  alt={work.title}
                  draggable={false}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                <span className="absolute left-2.5 top-2.5 rounded-full border border-white/15 bg-black/60 px-2 py-0.5 font-mono text-[9px] tracking-widest text-white/90 backdrop-blur-md">
                  {work.code}
                </span>
                <span className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white/80 opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
                  <Maximize2 className="h-3 w-3" />
                </span>
              </div>

              <div className="space-y-1.5 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate text-xs font-medium text-white">
                    {work.title}
                  </div>
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: accentColor }}
                  />
                </div>
                <div className="truncate text-[10px] text-white/55">
                  {work.role} · {work.year}
                </div>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {work.stack.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-white/65"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Bottom zoom & reset dock */}
      <div
        data-canvas-ui="true"
        className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-black/75 p-1 text-white/80 shadow-xl backdrop-blur-xl"
      >
        <button
          type="button"
          onClick={() => setScale((s) => clampZoom(s - 0.15))}
          aria-label="缩小画布"
          className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-white/15"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[46px] text-center font-mono text-[11px]">
          {scale.toFixed(2)}x
        </span>
        <button
          type="button"
          onClick={() => setScale((s) => clampZoom(s + 0.15))}
          aria-label="放大画布"
          className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-white/15"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <span className="mx-0.5 h-4 w-[1px] bg-white/15" />
        <button
          type="button"
          onClick={handleReset}
          aria-label="重置画布中心"
          className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] transition hover:bg-white/15"
        >
          <RotateCcw className="h-3 w-3" />
          <span>归中</span>
        </button>
      </div>

      {/* Detail Lightbox */}
      <AnimatePresence>
        {selectedWork && selectedIndex !== null && (
          <motion.div
            data-canvas-ui="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
            onClick={() => setSelectedIndex(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.24 }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#12141B] shadow-2xl"
            >
              <div className="relative h-56 w-full overflow-hidden bg-black sm:h-64">
                <img
                  src={selectedWork.image}
                  alt={selectedWork.title}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  aria-label="关闭作品灯箱"
                  className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/65 text-white backdrop-blur-md transition hover:bg-black/85"
                >
                  <X className="h-4 w-4" />
                </button>
                <span
                  className="absolute left-3 top-3 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold text-black"
                  style={{ backgroundColor: accentColor }}
                >
                  {selectedWork.code} · {selectedWork.disciplineLabel}
                </span>
              </div>

              <div className="space-y-3 p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-base font-semibold text-white">
                      {selectedWork.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-white/65">
                      {selectedWork.subtitle}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="上一件作品"
                      onClick={() =>
                        setSelectedIndex(
                          (selectedIndex - 1 + works.length) % works.length
                        )
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:bg-white/15"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="下一件作品"
                      onClick={() =>
                        setSelectedIndex((selectedIndex + 1) % works.length)
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:bg-white/15"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-black/35 p-3 text-[11px]">
                  <div>
                    <div className="font-mono text-[9px] uppercase tracking-wider text-white/40">
                      CLIENT / ROLE
                    </div>
                    <div className="mt-0.5 text-white/85">
                      {selectedWork.client} · {selectedWork.role}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[9px] uppercase tracking-wider text-white/40">
                      IMPACT
                    </div>
                    <div
                      className="mt-0.5 font-medium"
                      style={{ color: accentColor }}
                    >
                      {selectedWork.metrics}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {selectedWork.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-white/75"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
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
  const selectedKind = whiteboard?.selectedSlot?.kind ?? null;
  const accent = merged.accentColor || "#22C55E";
  const speed = Math.max(0.25, merged.motionSpeed || 1);
  const soundEnabled = Boolean(merged.plugins.soundEnabled);

  const [activeDiscipline, setActiveDiscipline] =
    useState<PortfolioDisciplineId>("all");
  const [dossierOpen, setDossierOpen] = useState(false);
  const [activeSkillId, setActiveSkillId] = useState<string>(
    PORTFOLIO_SKILLS[0]?.id ?? "sk-webgl"
  );
  const [activeCareerId, setActiveCareerId] = useState<string>(
    PORTFOLIO_CAREER_TIMELINE[0]?.id ?? "car-1"
  );
  const [copiedField, setCopiedField] = useState<"email" | "wechat" | null>(
    null
  );
  const [preloaderDone, setPreloaderDone] = useState(
    !merged.plugins.enablePreloader || embedded
  );

  // Sync standalone sound engine when not managed by WhiteboardProvider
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

  // Close dossier on Escape
  useEffect(() => {
    if (!dossierOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDossierOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dossierOpen]);

  const filteredWorks = useMemo(() => {
    if (activeDiscipline === "all") return PORTFOLIO_WORKS;
    return PORTFOLIO_WORKS.filter((w) => w.discipline === activeDiscipline);
  }, [activeDiscipline]);

  const activeDisciplineSpec = useMemo(
    () =>
      PORTFOLIO_DISCIPLINES.find((d) => d.id === activeDiscipline) ??
      PORTFOLIO_DISCIPLINES[0],
    [activeDiscipline]
  );

  const selectSlot = useCallback(
    (
      e: React.MouseEvent<HTMLElement>,
      id: string,
      kind: EditableSlotKind,
      label: string
    ) => {
      if (!isEditMode || !whiteboard) return false;
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      whiteboard.selectSlot({
        id,
        kind,
        label,
        rect: {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        },
      });
      if (soundEnabled) tactileSound.playClick();
      return true;
    },
    [isEditMode, whiteboard, soundEnabled]
  );

  const slotHighlightClass = (kind: EditableSlotKind) =>
    cn(
      isEditMode &&
        "cursor-pointer transition-all rounded-lg ring-1 ring-dashed ring-white/25 hover:ring-white/60",
      isEditMode &&
        selectedKind === kind &&
        "ring-2 ring-solid ring-emerald-400 bg-emerald-500/10"
    );

  const handleCopy = useCallback(
    async (field: "email" | "wechat", value: string) => {
      const ok = await copyToClipboard(value);
      if (ok) {
        setCopiedField(field);
        if (soundEnabled) tactileSound.playChime();
        window.setTimeout(() => {
          setCopiedField((prev) => (prev === field ? null : prev));
        }, 2000);
      }
    },
    [soundEnabled]
  );

  const handleOpenDossier = useCallback(() => {
    if (merged.enabledSections.dossier === false) return;
    if (soundEnabled) tactileSound.playWhoosh();
    setDossierOpen(true);
  }, [merged.enabledSections.dossier, soundEnabled]);

  const stagePluginId = merged.plugins.stagePlugin;
  const StagePluginComponent =
    merged.enableWebGL && stagePluginId !== "default"
      ? COMPONENT_RENDERERS[stagePluginId]
      : null;
  const stagePluginParams =
    merged.plugins.pluginParams?.[stagePluginId] ?? {};

  const galleryPluginId = merged.plugins.galleryPlugin;
  const useCustomGalleryPlugin =
    galleryPluginId !== "default" &&
    galleryPluginId !== "infinite-drag-canvas" &&
    Boolean(COMPONENT_RENDERERS[galleryPluginId]);
  const CustomGalleryComponent = useCustomGalleryPlugin
    ? COMPONENT_RENDERERS[galleryPluginId]
    : null;
  const galleryPluginParams =
    merged.plugins.pluginParams?.[galleryPluginId] ??
    merged.plugins.pluginParams?.["infinite-drag-canvas"] ??
    {};

  const headlinePluginId = merged.plugins.headlinePlugin;
  const headlinePluginParams =
    merged.plugins.pluginParams?.[headlinePluginId] ?? {};

  const buttonPluginId = merged.plugins.buttonPlugin;
  const buttonPluginParams =
    merged.plugins.pluginParams?.[buttonPluginId] ?? {};

  const renderHeadline = () => {
    if (headlinePluginId === "kinetic-split-headline") {
      return (
        <KineticSplitHeadline
          text={merged.heroTitle}
          speed={speed}
          color="#F4F4F0"
          showReplay={false}
          className="!gap-0 !p-0 [&_*]:!text-left"
          {...headlinePluginParams}
        />
      );
    }

    if (headlinePluginId === "scramble-decode-text") {
      return (
        <ScrambleDecodeText
          text={merged.heroTitle.replace(/\n/g, " · ")}
          speed={speed}
          accentColor={accent}
          className="!border-0 !bg-transparent !p-0"
          {...headlinePluginParams}
        />
      );
    }

    return (
      <CjkSplitText
        text={merged.heroTitle}
        as="h1"
        mode="mask-lines"
        duration={Number((0.82 / speed).toFixed(2))}
        stagger={0.04}
        className="text-xl font-semibold leading-[1.18] tracking-tight text-[#F4F4F0] sm:text-2xl lg:text-[28px]"
      />
    );
  };

  const showCanvas = merged.enabledSections.canvas !== false;
  const showDossier = merged.enabledSections.dossier !== false;
  const showContact = merged.enabledSections.contact !== false;

  return (
    <div
      onClick={(e) => {
        if (isEditMode) {
          selectSlot(e, "stage", "stage", "工作台背景着色器");
        }
      }}
      className={cn(
        "relative flex w-full max-w-full flex-col overflow-x-clip bg-[#0C0D10] text-[#F4F4F0] selection:bg-emerald-500/30 selection:text-white",
        embedded ? "min-h-[760px] lg:h-[820px]" : "min-h-[100dvh] lg:h-[100dvh]"
      )}
    >
      {/* Optional opening preloader */}
      {merged.plugins.enablePreloader && !embedded && !preloaderDone && (
        <CinematicPreloader
          brandText={merged.brandName}
          bgColor="#0C0D10"
          accentColor={accent}
          contained={false}
          onComplete={() => setPreloaderDone(true)}
        />
      )}

      {/* Swappable Studio Desk Stage Shader Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        {StagePluginComponent ? (
          <>
            <div className="h-full w-full opacity-55">
              <StagePluginComponent
                accentColor={accent}
                speed={speed}
                className="h-full w-full"
                {...stagePluginParams}
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-[#0C0D10]/80 via-[#0C0D10]/45 to-[#0C0D10]/85" />
          </>
        ) : (
          <>
            {/* Default tactile warm-dark studio desk surface */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `radial-gradient(ellipse 68% 58% at 50% 48%, ${accent}16 0%, rgba(12,13,16,0.2) 55%, #0C0D10 100%)`,
              }}
            />
            <div
              className="absolute inset-0 opacity-[0.16]"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
                backgroundSize: "72px 72px",
              }}
            />
          </>
        )}
      </div>

      {/* Top Studio Header Overlay */}
      <header className="relative z-20 flex shrink-0 flex-col gap-3 border-b border-white/[0.08] bg-[#0C0D10]/78 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        {/* Left: Brand + Headline + Subtitle */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              onClick={(e) => {
                selectSlot(e, "brand", "brand", "工作室品牌名");
              }}
              className={cn(
                "inline-flex items-center gap-2 px-1.5 py-0.5",
                slotHighlightClass("brand")
              )}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full shadow-[0_0_10px_currentColor]"
                style={{ backgroundColor: accent, color: accent }}
              />
              <span className="font-mono text-xs font-semibold tracking-[0.14em] text-white">
                {merged.brandName}
              </span>
            </div>

            <span className="hidden h-3 w-[1px] bg-white/15 sm:inline-block" />
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] tracking-wider text-white/60">
              INTERACTIVE DESK · 2.5D FOLIO
            </span>

            {soundEnabled && (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-white/65">
                <Volume2 className="h-3 w-3" style={{ color: accent }} />
                <span>SFX</span>
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1 lg:flex-row lg:items-end lg:gap-5">
            <div
              onClick={(e) => {
                selectSlot(e, "headline", "headline", "主视觉标题");
              }}
              className={cn("min-w-0 px-1 py-0.5", slotHighlightClass("headline"))}
            >
              {renderHeadline()}
            </div>

            <p
              onClick={(e) => {
                selectSlot(e, "subtitle", "subtitle", "个人定位副标题");
              }}
              className={cn(
                "max-w-xl px-1 py-0.5 text-xs leading-relaxed text-white/60 sm:text-[13px]",
                slotHighlightClass("subtitle")
              )}
            >
              {merged.heroSubtitle}
            </p>
          </div>
        </div>

        {/* Right: Edit-mode Stage quick-select + Magnetic CTA */}
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {isEditMode && (
            <button
              type="button"
              onClick={(e) => {
                selectSlot(e, "stage", "stage", "工作台背景着色器");
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 font-mono text-[10px] tracking-wider text-white/80 transition hover:bg-white/15",
                selectedKind === "stage" && "border-emerald-400 text-emerald-300"
              )}
            >
              <Sparkles className="h-3 w-3" />
              <span>STAGE 背景</span>
            </button>
          )}

          {showDossier && (
            <div
              onClick={(e) => {
                if (selectSlot(e, "cta", "cta", "主交互按钮")) return;
              }}
              className={cn("inline-flex rounded-full", slotHighlightClass("cta"))}
            >
              <MagneticButton
                label={merged.ctaText}
                accentColor={accent}
                strength={0.32}
                className="!p-0"
                onClick={() => {
                  if (isEditMode) return;
                  handleOpenDossier();
                }}
                {...buttonPluginParams}
              />
            </div>
          )}
        </div>
      </header>

      {/* Main Full-Bleed Interactive Spatial Canvas */}
      <main className="relative z-10 flex min-h-[500px] flex-1 flex-col overflow-hidden lg:min-h-0">
        {showCanvas ? (
          <div
            onClick={(e) => {
              if (isEditMode) {
                selectSlot(e, "gallery", "gallery", "无限漫游作品画布");
              }
            }}
            className={cn(
              "relative flex-1 overflow-hidden",
              isEditMode &&
                selectedKind === "gallery" &&
                "ring-2 ring-inset ring-emerald-400/80"
            )}
          >
            {/* Edit-mode helper badge for selecting gallery plugin */}
            {isEditMode && (
              <button
                type="button"
                onClick={(e) => {
                  selectSlot(e, "gallery", "gallery", "无限漫游作品画布");
                }}
                className="absolute right-4 top-4 z-30 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-[#0C0D10]/85 px-3 py-1 font-mono text-[10px] tracking-wider text-emerald-300 shadow-lg backdrop-blur-md transition hover:bg-emerald-500/20"
              >
                <Layers className="h-3 w-3" />
                <span>选中画布插件 · GALLERY</span>
              </button>
            )}

            <AnimatePresence mode="wait">
              {useCustomGalleryPlugin && CustomGalleryComponent ? (
                <motion.div
                  key={`plugin-${galleryPluginId}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="flex h-full w-full items-center justify-center p-4 sm:p-8"
                >
                  <div className="h-full max-h-[620px] w-full max-w-5xl">
                    <CustomGalleryComponent
                      accentColor={accent}
                      className="h-full w-full"
                      {...galleryPluginParams}
                    />
                  </div>
                </motion.div>
              ) : activeDiscipline === "all" ? (
                <motion.div
                  key="infinite-all"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24 }}
                  className="h-full w-full"
                >
                  <InfiniteDragCanvas
                    accentColor={accent}
                    className="h-full min-h-[500px] w-full rounded-none border-0 bg-transparent"
                    {...galleryPluginParams}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key={`filtered-${activeDiscipline}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24 }}
                  className="h-full w-full"
                >
                  <FilteredStudioCanvas
                    works={filteredWorks}
                    accentColor={accent}
                    disciplineLabel={activeDisciplineSpec.label}
                    onResetFilter={() => {
                      if (soundEnabled) tactileSound.playClick();
                      setActiveDiscipline("all");
                    }}
                    soundEnabled={soundEnabled}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[10px] tracking-widest text-white/50">
              CANVAS HIDDEN
            </span>
            <p className="max-w-md text-sm text-white/60">
              无限漫游作品画布模块当前已关闭，可在自定义面板中重新启用。
            </p>
          </div>
        )}

        {/* Floating Tactile Studio Control Deck (Weisdevice industrial hardware vibe) */}
        <aside
          data-canvas-ui="true"
          aria-label="Tactile Studio Control Deck"
          className="relative z-30 mx-3 my-3 rounded-2xl border border-white/12 bg-[#13151B]/92 p-3.5 shadow-[0_24px_64px_rgba(0,0,0,0.68)] backdrop-blur-xl sm:mx-4 lg:absolute lg:bottom-5 lg:left-5 lg:mx-0 lg:my-0 lg:w-[368px]"
        >
          {/* Hardware header strip + Live Availability LED */}
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5 items-center justify-center">
                <span
                  className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-70"
                  style={{ backgroundColor: accent }}
                />
                <span
                  className="relative inline-flex h-2 w-2 rounded-full"
                  style={{ backgroundColor: accent }}
                />
              </span>
              <span
                className="font-mono text-[10px] font-semibold tracking-[0.16em]"
                style={{ color: accent }}
              >
                {PORTFOLIO_PROFILE.availability}
              </span>
            </div>
            <span className="font-mono text-[9px] tracking-[0.14em] text-white/40">
              DRIFT DECK · MK-II
            </span>
          </div>

          {/* Interactive Discipline Filter Pills */}
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em] text-white/45">
              <span className="inline-flex items-center gap-1">
                <SlidersHorizontal className="h-2.5 w-2.5" />
                DISCIPLINE FILTER
              </span>
              <span>
                {activeDiscipline === "all"
                  ? "6 WORKS"
                  : `${filteredWorks.length} MATCHED`}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/[0.08] bg-black/45 p-1">
              {PORTFOLIO_DISCIPLINES.map((item) => {
                const isActive = activeDiscipline === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (soundEnabled) tactileSound.playClick();
                      setActiveDiscipline(item.id);
                    }}
                    className={cn(
                      "relative rounded-lg px-1.5 py-1.5 text-[11px] font-medium transition-colors",
                      isActive ? "text-black" : "text-white/65 hover:text-white"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="drift-discipline-pill"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30,
                        }}
                        className="absolute inset-0 rounded-lg shadow-sm"
                        style={{ backgroundColor: accent }}
                      />
                    )}
                    <span className="relative z-10 block truncate">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Row: Open Dossier + 1-Click Copy Email/WeChat */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {showDossier && (
              <button
                type="button"
                onClick={handleOpenDossier}
                className="group inline-flex flex-1 items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-medium text-white transition hover:border-white/30 hover:bg-white/[0.11]"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <FileText
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: accent }}
                  />
                  <span className="truncate">展开互动简历档案</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-white/55 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
              </button>
            )}

            {showContact && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCopy("email", PORTFOLIO_PROFILE.email)}
                  title={`复制邮箱 ${PORTFOLIO_PROFILE.email}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-black/45 px-2.5 py-2 font-mono text-[10px] text-white/75 transition hover:border-white/30 hover:text-white"
                >
                  {copiedField === "email" ? (
                    <>
                      <Check
                        className="h-3 w-3"
                        style={{ color: accent }}
                      />
                      <span style={{ color: accent }}>已复制</span>
                    </>
                  ) : (
                    <>
                      <Mail className="h-3 w-3 text-white/55" />
                      <span>邮箱</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy("wechat", PORTFOLIO_PROFILE.wechat)}
                  title={`复制微信号 ${PORTFOLIO_PROFILE.wechat}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-black/45 px-2.5 py-2 font-mono text-[10px] text-white/75 transition hover:border-white/30 hover:text-white"
                >
                  {copiedField === "wechat" ? (
                    <>
                      <Check
                        className="h-3 w-3"
                        style={{ color: accent }}
                      />
                      <span style={{ color: accent }}>已复制</span>
                    </>
                  ) : (
                    <>
                      <MessageSquare className="h-3 w-3 text-white/55" />
                      <span>微信</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Subtle Bottom-Right Desk Legend (Desktop only) */}
        <div
          data-canvas-ui="true"
          className="pointer-events-none hidden lg:absolute lg:bottom-5 lg:right-5 lg:z-20 lg:flex lg:items-center lg:gap-2.5 lg:rounded-full lg:border lg:border-white/10 lg:bg-black/60 lg:px-3.5 lg:py-1.5 lg:font-mono lg:text-[10px] lg:text-white/55 lg:backdrop-blur-md"
        >
          <span>拖拽漫游画布</span>
          <span className="text-white/25">·</span>
          <span>点击卡片打开灯箱</span>
        </div>
      </main>

      {/* Interactive Resume Dossier Drawer */}
      <AnimatePresence>
        {showDossier && dossierOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setDossierOpen(false)}
            className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{
                type: "spring",
                stiffness: 320,
                damping: 32,
              }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-[440px] flex-col overflow-hidden border-l border-white/12 bg-[#111318] text-[#F4F4F0] shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: accent }}
                    />
                    <span
                      className="font-mono text-[10px] font-semibold tracking-[0.16em]"
                      style={{ color: accent }}
                    >
                      {PORTFOLIO_PROFILE.availability} · DOSSIER
                    </span>
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-white">
                    {PORTFOLIO_PROFILE.name}
                  </h2>
                  <p className="text-xs text-white/60">
                    {PORTFOLIO_PROFILE.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDossierOpen(false)}
                  aria-label="关闭互动简历档案"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/75 transition hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Drawer Scrollable Body */}
              <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
                {/* Summary KPI Strip */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-white/10 bg-black/35 p-3">
                    <div className="font-mono text-[9px] uppercase tracking-wider text-white/40">
                      EXPERIENCE
                    </div>
                    <div className="mt-1 text-sm font-semibold text-white">
                      {PORTFOLIO_PROFILE.experienceYears}
                    </div>
                    <div className="mt-0.5 text-[11px] text-white/50">
                      {PORTFOLIO_PROFILE.location}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/35 p-3">
                    <div className="font-mono text-[9px] uppercase tracking-wider text-white/40">
                      DELIVERED
                    </div>
                    <div
                      className="mt-1 text-sm font-semibold"
                      style={{ color: accent }}
                    >
                      {PORTFOLIO_PROFILE.shippedCount}
                    </div>
                    <div className="mt-0.5 text-[11px] text-white/50">
                      商业旗舰与交互原型
                    </div>
                  </div>
                </div>

                {/* Interactive Skill Bars */}
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
                      CAPABILITY MATRIX · 能力矩阵
                    </h3>
                    <span className="font-mono text-[10px] text-white/40">
                      点击展开说明
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {PORTFOLIO_SKILLS.map((skill, idx) => {
                      const isExpanded = activeSkillId === skill.id;
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          onClick={() => {
                            if (soundEnabled) tactileSound.playClick();
                            setActiveSkillId(skill.id);
                          }}
                          className={cn(
                            "w-full rounded-xl border p-3 text-left transition",
                            isExpanded
                              ? "border-white/25 bg-white/[0.06]"
                              : "border-white/8 bg-black/30 hover:border-white/15"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-white">
                              {skill.name}
                            </span>
                            <span
                              className="font-mono text-[11px] font-semibold"
                              style={{ color: accent }}
                            >
                              {skill.level}%
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${skill.level}%` }}
                              transition={{
                                duration: Math.max(0.35, 0.7 / speed),
                                delay: idx * 0.08,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className="h-full rounded-full"
                              style={{ backgroundColor: accent }}
                            />
                          </div>
                          {isExpanded && (
                            <p className="mt-2 text-[11px] leading-relaxed text-white/60">
                              {skill.detail}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Career Timeline */}
                <section>
                  <div className="mb-3 flex items-center gap-2">
                    <Briefcase
                      className="h-3.5 w-3.5"
                      style={{ color: accent }}
                    />
                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
                      CAREER TIMELINE · 履历时间轴
                    </h3>
                  </div>

                  <div className="relative space-y-2.5 pl-4 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-[1px] before:bg-white/12">
                    {PORTFOLIO_CAREER_TIMELINE.map((stop) => {
                      const isActive = activeCareerId === stop.id;
                      return (
                        <button
                          key={stop.id}
                          type="button"
                          onClick={() => {
                            if (soundEnabled) tactileSound.playClick();
                            setActiveCareerId(stop.id);
                          }}
                          className={cn(
                            "relative w-full rounded-xl border p-3 text-left transition",
                            isActive
                              ? "border-white/22 bg-white/[0.06]"
                              : "border-white/8 bg-black/25 hover:border-white/15"
                          )}
                        >
                          <span
                            className="absolute -left-[15px] top-4 h-2.5 w-2.5 rounded-full border-2 border-[#111318]"
                            style={{
                              backgroundColor: isActive
                                ? accent
                                : "rgba(255,255,255,0.35)",
                            }}
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-[10px] tracking-wider text-white/50">
                              {stop.period}
                            </span>
                            <span className="text-[10px] text-white/45">
                              {stop.location}
                            </span>
                          </div>
                          <div className="mt-1 text-xs font-semibold text-white">
                            {stop.role}
                          </div>
                          <div className="text-[11px] text-white/60">
                            {stop.studio}
                          </div>
                          {isActive && (
                            <div className="mt-2 space-y-1.5 border-t border-white/10 pt-2">
                              <p className="text-[11px] leading-relaxed text-white/65">
                                {stop.summary}
                              </p>
                              <div
                                className="font-mono text-[10px]"
                                style={{ color: accent }}
                              >
                                ↗ {stop.highlight}
                              </div>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* 1-Click Email / WeChat Copy Module */}
                {showContact && (
                  <section className="rounded-2xl border border-white/12 bg-black/45 p-4">
                    <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/45">
                      DIRECT SIGNAL · 一键联络
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-white/65">
                      {PORTFOLIO_PROFILE.availabilityDetail}
                    </p>

                    <div className="mt-3 space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy("email", PORTFOLIO_PROFILE.email)
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2.5 text-left transition hover:border-white/30 hover:bg-white/[0.08]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Mail
                            className="h-4 w-4 shrink-0"
                            style={{ color: accent }}
                          />
                          <div className="min-w-0">
                            <div className="font-mono text-[9px] text-white/45">
                              EMAIL
                            </div>
                            <div className="truncate font-mono text-xs text-white">
                              {PORTFOLIO_PROFILE.email}
                            </div>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/12 bg-black/45 px-2.5 py-1 font-mono text-[10px] text-white/80">
                          {copiedField === "email" ? (
                            <>
                              <Check
                                className="h-3 w-3"
                                style={{ color: accent }}
                              />
                              <span style={{ color: accent }}>已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>复制</span>
                            </>
                          )}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleCopy("wechat", PORTFOLIO_PROFILE.wechat)
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2.5 text-left transition hover:border-white/30 hover:bg-white/[0.08]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <MessageSquare
                            className="h-4 w-4 shrink-0"
                            style={{ color: accent }}
                          />
                          <div className="min-w-0">
                            <div className="font-mono text-[9px] text-white/45">
                              WECHAT
                            </div>
                            <div className="truncate font-mono text-xs text-white">
                              {PORTFOLIO_PROFILE.wechat}
                            </div>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/12 bg-black/45 px-2.5 py-1 font-mono text-[10px] text-white/80">
                          {copiedField === "wechat" ? (
                            <>
                              <Check
                                className="h-3 w-3"
                                style={{ color: accent }}
                              />
                              <span style={{ color: accent }}>已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>复制</span>
                            </>
                          )}
                        </span>
                      </button>
                    </div>
                  </section>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
