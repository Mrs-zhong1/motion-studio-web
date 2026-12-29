"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "motion/react";
import { MoveHorizontal } from "lucide-react";
import { assetPath, cn } from "@/lib/utils";

export interface BeforeAfterLensRevealProps {
  /** Initial divider position percentage (10..90) */
  initialPosition?: number;
  /** Left side (ungraded / raw) badge text */
  beforeLabel?: string;
  /** Right side (graded / optical) badge text */
  afterLabel?: string;
  /** Prism divider & loupe accent color (hex) */
  accentColor?: string;
  /** Whether pointer hover glides the curtain automatically without dragging */
  followHover?: boolean;
  /** Optional override photograph URL */
  imageSrc?: string;
  /** Container className */
  className?: string;
}

export function BeforeAfterLensReveal({
  initialPosition = 50,
  beforeLabel = "RAW · 原始影像",
  afterLabel = "OPTICAL · 精调成片",
  accentColor = "#38BDF8",
  followHover = false,
  imageSrc = assetPath("/assets/templates/arch-01.png"),
  className,
}: BeforeAfterLensRevealProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const clampedInit = Math.min(Math.max(initialPosition, 8), 92);
  const [dragging, setDragging] = useState(false);
  const [displayPct, setDisplayPct] = useState(Math.round(clampedInit));

  const rawPct = useMotionValue(clampedInit);
  const smoothPct = useSpring(rawPct, {
    stiffness: 320,
    damping: 32,
    mass: 0.45,
  });

  useEffect(() => {
    const next = Math.min(Math.max(initialPosition, 8), 92);
    rawPct.set(next);
    setDisplayPct(Math.round(next));
  }, [initialPosition, rawPct]);

  useEffect(() => {
    return smoothPct.on("change", (latest) => {
      setDisplayPct(Math.round(latest));
    });
  }, [smoothPct]);

  const clipRight = useMotionTemplate`inset(0% calc(100% - ${smoothPct}%) 0% 0%)`;
  const dividerLeft = useMotionTemplate`${smoothPct}%`;

  const updateFromClientX = (clientX: number) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.min(Math.max(pct, 4), 96);
    rawPct.set(clamped);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging || followHover) {
      updateFromClientX(e.clientX);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      setDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 3;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      rawPct.set(Math.max(4, rawPct.get() - step));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      rawPct.set(Math.min(96, rawPct.get() + step));
    }
  };

  return (
    <div
      className={cn(
        "relative flex w-full flex-col items-center justify-center gap-4 px-6 py-8",
        className
      )}
    >
      <div className="flex w-full max-w-[640px] items-center justify-between text-[11px] font-medium uppercase tracking-[0.2em] text-zinc-400">
        <span className="inline-flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: accentColor,
              boxShadow: `0 0 10px ${accentColor}`,
            }}
          />
          OPTICAL LENS COMPARE · 拖动拉帘实时对比
        </span>
        <span className="font-mono text-zinc-300">{displayPct}%</span>
      </div>

      <div
        ref={frameRef}
        role="slider"
        tabIndex={0}
        aria-label="光学拉帘对比滑块"
        aria-valuemin={4}
        aria-valuemax={96}
        aria-valuenow={displayPct}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className="group relative aspect-[16/10] w-full max-w-[640px] cursor-ew-resize select-none overflow-hidden rounded-3xl border border-white/15 bg-zinc-950 shadow-[0_28px_72px_-20px_rgba(0,0,0,0.85)] touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
      >
        {/* AFTER layer (full-width optically graded photograph) */}
        <div className="absolute inset-0">
          <img
            src={imageSrc}
            alt={afterLabel}
            draggable={false}
            className="h-full w-full object-cover brightness-[1.06] contrast-[1.14] saturate-[1.28]"
          />
          {/* Subtle optical accent bloom glaze */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 mix-blend-screen opacity-25"
            style={{
              background: `radial-gradient(ellipse 70% 60% at 72% 30%, ${accentColor}88, transparent 68%)`,
            }}
          />
        </div>

        {/* BEFORE layer (clipped from left up to smoothPct) */}
        <motion.div
          style={{ clipPath: clipRight }}
          className="absolute inset-0 will-change-[clip-path]"
        >
          <img
            src={imageSrc}
            alt={beforeLabel}
            draggable={false}
            className="h-full w-full object-cover brightness-[0.82] contrast-[0.9] grayscale-[0.92]"
          />
          {/* Subtle technical blueprint wireframe overlay on raw side */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.16) 1px, transparent 1px)",
              backgroundSize: "36px 36px",
            }}
          />
        </motion.div>

        {/* Top-left & Top-right floating comparison badges */}
        <span className="pointer-events-none absolute left-4 top-4 z-10 rounded-full border border-white/15 bg-black/55 px-3 py-1 font-mono text-[10px] font-medium tracking-[0.16em] text-zinc-200 backdrop-blur-md">
          {beforeLabel}
        </span>
        <span
          className="pointer-events-none absolute right-4 top-4 z-10 rounded-full border bg-black/55 px-3 py-1 font-mono text-[10px] font-medium tracking-[0.16em] text-white backdrop-blur-md"
          style={{ borderColor: `${accentColor}66` }}
        >
          {afterLabel}
        </span>

        {/* Glowing prism vertical divider beam & floating loupe knob */}
        <motion.div
          style={{ left: dividerLeft }}
          className="pointer-events-none absolute inset-y-0 z-20 -translate-x-1/2"
        >
          {/* Wide chromatic aura */}
          <div
            className="absolute inset-y-0 left-1/2 w-12 -translate-x-1/2 opacity-40 blur-md"
            style={{
              background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
            }}
          />
          {/* Crisp 2px optical prism line */}
          <div
            className="relative h-full w-[2px]"
            style={{
              background: `linear-gradient(180deg, ${accentColor}44, #FFFFFF, ${accentColor}, #FFFFFF, ${accentColor}44)`,
              boxShadow: `0 0 18px ${accentColor}`,
            }}
          />

          {/* Floating central glass loupe handle */}
          <div
            className={cn(
              "absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-zinc-950/85 text-white shadow-[0_0_24px_rgba(0,0,0,0.85)] backdrop-blur-xl transition-transform duration-200",
              dragging ? "scale-110" : "group-hover:scale-105"
            )}
            style={{
              borderColor: `${accentColor}aa`,
              boxShadow: `0 0 22px ${accentColor}66`,
            }}
          >
            <MoveHorizontal className="h-4 w-4" style={{ color: accentColor }} />
          </div>
        </motion.div>

        {/* Bottom calibration ruler ticks */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/75 via-black/25 to-transparent px-5 pb-3.5 pt-8 text-[10px] font-mono text-zinc-300/80">
          <span>RAW · LOG-C</span>
          <span>SPLIT {displayPct}% / {100 - displayPct}%</span>
          <span style={{ color: accentColor }}>GRADE · 32-BIT</span>
        </div>
      </div>
    </div>
  );
}
