"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export interface GlitchSplitHeadlineProps {
  /** Primary display headline (supports CJK & Latin) */
  text?: string;
  /** Primary optical prism channel color (hex) */
  accentColor?: string;
  /** Chromatic split & scan-slice shear intensity (0.2..1.5) */
  intensity?: number;
  /** Trigger optical prism split automatically on hover */
  triggerOnHover?: boolean;
  /** Container className */
  className?: string;
}

export function GlitchSplitHeadline({
  text = "光学色差 · PRISM SPLIT",
  accentColor = "#38BDF8",
  intensity = 0.75,
  triggerOnHover = true,
  className,
}: GlitchSplitHeadlineProps) {
  const cyanRef = useRef<HTMLSpanElement | null>(null);
  const roseRef = useRef<HTMLSpanElement | null>(null);
  const sliceRef = useRef<HTMLSpanElement | null>(null);
  const mainRef = useRef<HTMLSpanElement | null>(null);
  const scanlineRef = useRef<HTMLSpanElement | null>(null);

  const rafRef = useRef<number | null>(null);
  const [isSplitting, setIsSplitting] = useState(false);
  const hoverOffsetRef = useRef({ x: 0, y: 0, active: false });

  const stopAnim = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const applyIdlePrism = useCallback(() => {
    const { x, y, active } = hoverOffsetRef.current;
    const scale = active ? Math.max(intensity, 0.2) * 3.5 : 0;
    const ox = x * scale;
    const oy = y * scale * 0.45;

    if (cyanRef.current) {
      cyanRef.current.style.transform = `translate3d(${(-ox).toFixed(2)}px, ${(-oy).toFixed(2)}px, 0)`;
      cyanRef.current.style.opacity = active ? "0.75" : "0.18";
      cyanRef.current.style.clipPath = "inset(0% 0% 0% 0%)";
    }
    if (roseRef.current) {
      roseRef.current.style.transform = `translate3d(${ox.toFixed(2)}px, ${oy.toFixed(2)}px, 0)`;
      roseRef.current.style.opacity = active ? "0.7" : "0.15";
      roseRef.current.style.clipPath = "inset(0% 0% 0% 0%)";
    }
    if (sliceRef.current) {
      sliceRef.current.style.opacity = "0";
      sliceRef.current.style.transform = "translate3d(0, 0, 0)";
    }
    if (mainRef.current) {
      mainRef.current.style.transform = "translate3d(0, 0, 0)";
    }
    if (scanlineRef.current) {
      scanlineRef.current.style.opacity = "0";
    }
  }, [intensity]);

  const runOpticalSplit = useCallback(() => {
    stopAnim();
    setIsSplitting(true);

    const startTs = performance.now();
    const durationMs = 560;
    const power = Math.max(0.2, Math.min(intensity, 1.8));

    const step = (now: number) => {
      const elapsed = now - startTs;
      const progress = Math.min(elapsed / durationMs, 1);
      // Exponentially damped optical burst envelope
      const decay = Math.pow(1 - progress, 1.85);
      const osc = Math.sin(progress * Math.PI * 7.5);
      const shiftX = (8.5 * power * decay * (0.45 + 0.55 * Math.abs(osc))) * (osc >= 0 ? 1 : -1);
      const shiftY = 2.2 * power * decay * Math.cos(progress * Math.PI * 6.0);

      // Horizontal optical scan slice band sweeping cleanly top-to-bottom
      const bandTop = Math.round(progress * 78);
      const bandBottom = Math.max(0, 100 - bandTop - 22);
      const sliceShear = Math.sin(progress * Math.PI * 10.0) * 14 * power * decay;

      if (cyanRef.current) {
        cyanRef.current.style.opacity = (0.35 + decay * 0.65).toFixed(3);
        cyanRef.current.style.transform = `translate3d(${(-shiftX * 1.15).toFixed(2)}px, ${(-shiftY).toFixed(2)}px, 0)`;
        cyanRef.current.style.clipPath = `inset(${Math.max(0, bandTop - 12)}% 0% ${Math.max(0, bandBottom - 16)}% 0%)`;
      }
      if (roseRef.current) {
        roseRef.current.style.opacity = (0.32 + decay * 0.62).toFixed(3);
        roseRef.current.style.transform = `translate3d(${(shiftX * 1.15).toFixed(2)}px, ${shiftY.toFixed(2)}px, 0)`;
        roseRef.current.style.clipPath = `inset(${Math.max(0, 100 - bandTop - 36)}% 0% ${Math.max(0, bandTop - 6)}% 0%)`;
      }
      if (sliceRef.current) {
        sliceRef.current.style.opacity = (decay * 0.95).toFixed(3);
        sliceRef.current.style.clipPath = `inset(${bandTop}% 0% ${bandBottom}% 0%)`;
        sliceRef.current.style.transform = `translate3d(${sliceShear.toFixed(2)}px, 0, 0) skewX(${(sliceShear * 0.35).toFixed(2)}deg)`;
      }
      if (mainRef.current) {
        const microSkew = Math.sin(progress * Math.PI * 5) * 1.6 * power * decay;
        mainRef.current.style.transform = `skewX(${microSkew.toFixed(2)}deg)`;
      }
      if (scanlineRef.current) {
        scanlineRef.current.style.opacity = (decay * 0.85).toFixed(3);
        scanlineRef.current.style.top = `${Math.min(96, bandTop + 10)}%`;
      }

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        setIsSplitting(false);
        applyIdlePrism();
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [applyIdlePrism, intensity, stopAnim]);

  useEffect(() => {
    runOpticalSplit();
    return stopAnim;
  }, [text, intensity, runOpticalSplit, stopAnim]);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    hoverOffsetRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    hoverOffsetRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    hoverOffsetRef.current.active = true;
    if (!isSplitting) {
      applyIdlePrism();
    }
  };

  const handlePointerLeave = () => {
    hoverOffsetRef.current = { x: 0, y: 0, active: false };
    if (!isSplitting) {
      applyIdlePrism();
    }
  };

  return (
    <div
      className={cn(
        "relative flex w-full flex-col items-start justify-center gap-6 px-6 py-10 md:px-10",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.22em] text-zinc-400">
        <span
          className="h-2 w-2 rounded-full transition-shadow"
          style={{
            backgroundColor: accentColor,
            boxShadow: isSplitting ? `0 0 14px ${accentColor}` : "none",
          }}
        />
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" style={{ color: accentColor }} />
          OPTICAL PRISM SPLIT · 色散 {intensity.toFixed(2)}x
        </span>
      </div>

      <button
        type="button"
        onClick={runOpticalSplit}
        onMouseEnter={() => {
          if (triggerOnHover) runOpticalSplit();
        }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label="点击触发光学色差撕裂标题动效"
        className="group relative w-full cursor-pointer overflow-hidden py-3 text-left focus:outline-none"
      >
        <div className="relative inline-block text-3xl font-bold leading-[1.3] tracking-[0.03em] sm:text-5xl">
          {/* Primary optical cyan / accent chromatic ghost */}
          <span
            ref={cyanRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 select-none mix-blend-screen will-change-transform"
            style={{
              color: accentColor,
              opacity: 0.18,
            }}
          >
            {text}
          </span>

          {/* Complementary rose-amber optical chromatic ghost */}
          <span
            ref={roseRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 select-none mix-blend-screen will-change-transform"
            style={{
              color: "#FB7185",
              opacity: 0.15,
            }}
          >
            {text}
          </span>

          {/* Crisp base headline */}
          <span
            ref={mainRef}
            className="relative z-10 inline-block text-zinc-50 will-change-transform"
          >
            {text}
          </span>

          {/* Sweeping optical scan-slice shear band */}
          <span
            ref={sliceRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 select-none text-white will-change-transform"
            style={{
              opacity: 0,
              textShadow: `-2px 0 ${accentColor}, 2px 0 #FB7185`,
            }}
          >
            {text}
          </span>

          {/* Razor-thin optical prism scan hairline */}
          <span
            ref={scanlineRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 z-30 h-px"
            style={{
              top: "50%",
              opacity: 0,
              background: `linear-gradient(90deg, transparent, ${accentColor}, #FFFFFF, #FB7185, transparent)`,
              boxShadow: `0 0 14px ${accentColor}`,
            }}
          />
        </div>
      </button>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={runOpticalSplit}
          className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/[0.1] active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-rotate-180" />
          <span>重播光学色差撕裂</span>
        </button>
        <span className="text-[11px] text-zinc-500">
          悬停移动可实时微调 RGB 棱镜色散
        </span>
      </div>
    </div>
  );
}
