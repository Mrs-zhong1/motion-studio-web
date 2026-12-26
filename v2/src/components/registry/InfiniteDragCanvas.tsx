"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { assetPath, cn } from "@/lib/utils";

export interface InfiniteDragCanvasProps {
  /** Initial / controlled zoom scale (0.7..1.3) */
  zoom?: number;
  /** Enable subtle 3D perspective tilt on cards */
  cardTilt?: boolean;
  /** Accent highlight color (hex) */
  accentColor?: string;
  /** Container className */
  className?: string;
}

interface ExhibitionCard {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  year: string;
  medium: string;
  image: string;
  /** Spatial canvas coordinates relative to center */
  x: number;
  y: number;
  /** Depth parallax multiplier */
  depth: number;
  /** Base organic tilt angle (deg) */
  tilt: number;
  width: number;
  height: number;
}

const EXHIBITION_CARDS: ExhibitionCard[] = [
  {
    id: "ex-01",
    code: "FIG. 01",
    title: "静默廊柱 · Spatial Pavilion",
    subtitle: "光影与清水混凝土构成的当代沉浸式空间叙事",
    year: "2026",
    medium: "Architectural CGI",
    image: assetPath("/assets/templates/arch-01.png"),
    x: -255,
    y: -128,
    depth: 1.08,
    tilt: -3.2,
    width: 215,
    height: 152,
  },
  {
    id: "ex-02",
    code: "FIG. 02",
    title: "丝绸雕塑 · Kinetic Couture",
    subtitle: "织物物理动力学与微距光栅高定时装展陈",
    year: "2026",
    medium: "Fashion Film",
    image: assetPath("/assets/templates/fashion-01.png"),
    x: 42,
    y: -158,
    depth: 0.94,
    tilt: 2.4,
    width: 200,
    height: 162,
  },
  {
    id: "ex-03",
    code: "FIG. 03",
    title: "赤色画廊 · Crimson Archive",
    subtitle: "非线性无限画布策展与跨媒介感官雕塑",
    year: "2025",
    medium: "Curated Exhibition",
    image: assetPath("/assets/templates/gallery-01.png"),
    x: 282,
    y: -48,
    depth: 1.12,
    tilt: 3.6,
    width: 210,
    height: 156,
  },
  {
    id: "ex-04",
    code: "FIG. 04",
    title: "银幕残影 · Nocturne Cinema",
    subtitle: "变形宽银幕光晕、胶片颗粒与暗房视觉诗学",
    year: "2026",
    medium: "Director Reel",
    image: assetPath("/assets/templates/cinema-01.png"),
    x: -230,
    y: 112,
    depth: 0.92,
    tilt: 2.1,
    width: 218,
    height: 148,
  },
  {
    id: "ex-05",
    code: "FIG. 05",
    title: "纸墨编排 · Editorial Folio",
    subtitle: "中文衬线排版节奏与留白比例的当代出版实验",
    year: "2025",
    medium: "Print & Digital",
    image: assetPath("/assets/templates/editorial-01.png"),
    x: 16,
    y: 96,
    depth: 1.15,
    tilt: -1.8,
    width: 212,
    height: 158,
  },
  {
    id: "ex-06",
    code: "FIG. 06",
    title: "悬浮器物 · Sculpture Study II",
    subtitle: "工业陶瓷与阳极金属表面折射的静物研究",
    year: "2026",
    medium: "Object Design",
    image: assetPath("/assets/templates/gallery-02.png"),
    x: 266,
    y: 138,
    depth: 0.96,
    tilt: -2.8,
    width: 204,
    height: 148,
  },
];

const MIN_ZOOM = 0.65;
const MAX_ZOOM = 1.45;

function clampZoom(v: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(v.toFixed(2))));
}

export function InfiniteDragCanvas({
  zoom = 1,
  cardTilt = true,
  accentColor = "#F59E0B",
  className,
}: InfiniteDragCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(() => clampZoom(zoom));
  const [isDragging, setIsDragging] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  // Sync external Lab zoom slider
  useEffect(() => {
    setScale(clampZoom(zoom));
  }, [zoom]);

  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    vx: 0,
    vy: 0,
    movedDist: 0,
    offsetX: 0,
    offsetY: 0,
  });

  // Inertial glide RAF loop
  useEffect(() => {
    let rafId = 0;

    const step = () => {
      const d = dragStateRef.current;
      if (!d.active && (Math.abs(d.vx) > 0.15 || Math.abs(d.vy) > 0.15)) {
        d.offsetX += d.vx;
        d.offsetY += d.vy;
        // Soft elastic bounds so artworks stay discoverable
        d.offsetX = Math.max(-520, Math.min(520, d.offsetX));
        d.offsetY = Math.max(-360, Math.min(360, d.offsetY));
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
    // Ignore clicks on UI controls
    if ((e.target as HTMLElement).closest("[data-canvas-ui='true']")) return;

    const d = dragStateRef.current;
    d.active = true;
    d.startX = e.clientX;
    d.startY = e.clientY;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.vx = 0;
    d.vy = 0;
    d.movedDist = 0;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragStateRef.current;
    if (!d.active) return;

    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.movedDist += Math.hypot(dx, dy);

    d.vx = dx * 0.85;
    d.vy = dy * 0.85;
    d.offsetX = Math.max(-520, Math.min(520, d.offsetX + dx));
    d.offsetY = Math.max(-360, Math.min(360, d.offsetY + dy));
    setOffset({ x: d.offsetX, y: d.offsetY });
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
    setIsDragging(false);
  };

  const handleReset = useCallback(() => {
    const d = dragStateRef.current;
    d.vx = 0;
    d.vy = 0;
    d.offsetX = 0;
    d.offsetY = 0;
    setOffset({ x: 0, y: 0 });
    setScale(1);
  }, []);

  const handleZoomStep = useCallback((delta: number) => {
    setScale((prev) => clampZoom(prev + delta));
  }, []);

  const openCard = (index: number) => {
    if (dragStateRef.current.movedDist > 7) return;
    setSelectedIndex(index);
  };

  const selectedCard =
    selectedIndex !== null ? EXHIBITION_CARDS[selectedIndex] : null;

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={cn(
        "relative h-full min-h-[420px] w-full select-none overflow-hidden rounded-2xl border border-white/10 bg-[#0B0C10] touch-none",
        isDragging ? "cursor-grabbing" : "cursor-grab",
        className
      )}
      style={{
        backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.09) 1px, transparent 0)`,
        backgroundSize: `${Math.round(28 * scale)}px ${Math.round(28 * scale)}px`,
        backgroundPosition: `${offset.x * 0.5}px ${offset.y * 0.5}px`,
      }}
    >
      {/* Subtle radial spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(ellipse at 50% 50%, ${accentColor}16 0%, transparent 65%)`,
        }}
      />

      {/* Spatial gallery cards */}
      <div
        className="absolute left-1/2 top-1/2"
        style={{
          transform: `scale(${scale})`,
          transition: isDragging ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          perspective: "1100px",
        }}
      >
        {EXHIBITION_CARDS.map((card, idx) => {
          const tx = card.x + offset.x * card.depth;
          const ty = card.y + offset.y * card.depth;
          const rotZ = cardTilt ? card.tilt : 0;
          const rotY = cardTilt
            ? Math.max(-10, Math.min(10, (tx / 320) * -6))
            : 0;
          const rotX = cardTilt
            ? Math.max(-8, Math.min(8, (ty / 240) * 5))
            : 0;

          return (
            <div
              key={card.id}
              role="button"
              tabIndex={0}
              onClick={() => openCard(idx)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedIndex(idx);
                }
              }}
              className="group absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-white/15 bg-[#12141B] shadow-[0_20px_50px_rgba(0,0,0,0.55)] transition-shadow duration-300 hover:z-20 hover:border-white/35"
              style={{
                width: `${card.width}px`,
                transform: `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%) rotateZ(${rotZ}deg) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
              }}
            >
              <div
                className="relative overflow-hidden bg-black/40"
                style={{ height: `${card.height}px` }}
              >
                <img
                  src={card.image}
                  alt={card.title}
                  draggable={false}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15" />
                <span
                  className="absolute left-2.5 top-2.5 rounded-full border border-white/15 bg-black/55 px-2 py-0.5 font-mono text-[9px] tracking-widest text-white/85 backdrop-blur-md"
                >
                  {card.code}
                </span>
                <span
                  className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white/80 opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100"
                >
                  <Maximize2 className="h-3 w-3" />
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-white">
                    {card.title}
                  </div>
                  <div className="truncate text-[10px] text-white/50">
                    {card.medium} · {card.year}
                  </div>
                </div>
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Top-left coordinate HUD */}
      <div
        data-canvas-ui="true"
        className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/55 px-3 py-1 font-mono text-[10px] tracking-wider text-white/75 backdrop-blur-md"
      >
        <Compass className="h-3 w-3" style={{ color: accentColor }} />
        <span>
          X {Math.round(offset.x)} · Y {Math.round(offset.y)}
        </span>
        <span className="text-white/25">|</span>
        <span>{Math.round(scale * 100)}%</span>
      </div>

      {/* Bottom control dock */}
      <div
        data-canvas-ui="true"
        className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-black/70 p-1 text-white/80 shadow-xl backdrop-blur-xl"
      >
        <button
          type="button"
          onClick={() => handleZoomStep(-0.15)}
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
          onClick={() => handleZoomStep(0.15)}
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

      {/* Click-to-inspect editorial lightbox */}
      <AnimatePresence>
        {selectedCard && selectedIndex !== null && (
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
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#12141B] shadow-2xl"
            >
              <div className="relative h-56 w-full overflow-hidden bg-black sm:h-64">
                <img
                  src={selectedCard.image}
                  alt={selectedCard.title}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  aria-label="关闭灯箱"
                  className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition hover:bg-black/80"
                >
                  <X className="h-4 w-4" />
                </button>
                <span
                  className="absolute left-3 top-3 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium text-black"
                  style={{ backgroundColor: accentColor }}
                >
                  {selectedCard.code} · {selectedCard.year}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-semibold text-white">
                    {selectedCard.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-white/60">
                    {selectedCard.subtitle}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="上一件展品"
                    onClick={() =>
                      setSelectedIndex(
                        (selectedIndex - 1 + EXHIBITION_CARDS.length) %
                          EXHIBITION_CARDS.length
                      )
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:bg-white/15"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="下一件展品"
                    onClick={() =>
                      setSelectedIndex(
                        (selectedIndex + 1) % EXHIBITION_CARDS.length
                      )
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:bg-white/15"
                  >
                    <ChevronRight className="h-4 w-4" />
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
