"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type CinematicPreloaderStyle =
  | "minimal-dot"
  | "counter-wipe"
  | "split-curtain";

export interface CinematicPreloaderProps {
  /** Brand title displayed on the opening curtain */
  brandText?: string;
  /** Opening curtain visual choreography style */
  style?: CinematicPreloaderStyle;
  /** Curtain background color (hex) */
  bgColor?: string;
  /** Typography & accent color (hex) */
  accentColor?: string;
  /** Render inside a preview container (Lab mode) vs fixed full-screen overlay */
  contained?: boolean;
  /** Callback invoked when curtain lift finishes */
  onComplete?: () => void;
  /** Container className */
  className?: string;
}

const EASE_CURTAIN: [number, number, number, number] = [0.76, 0, 0.24, 1];

export function CinematicPreloader({
  brandText = "LUME · 启幕",
  style = "minimal-dot",
  bgColor = "#EAE7E1",
  accentColor = "#111113",
  contained = true,
  onComplete,
  className,
}: CinematicPreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [isOpen, setIsOpen] = useState(true);
  const [runId, setRunId] = useState(0);

  const replay = useCallback(() => {
    setProgress(0);
    setIsOpen(true);
    setRunId((n) => n + 1);
  }, []);

  useEffect(() => {
    setProgress(0);
    setIsOpen(true);

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const duration = prefersReduced ? 350 : 1650;
    const start = performance.now();
    let rafId = 0;
    let holdTimer: number | undefined;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Smooth cubic ease-out with slight editorial pause near 82%
      const eased = 1 - Math.pow(1 - t, 3);
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);

      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        holdTimer = window.setTimeout(() => {
          setIsOpen(false);
        }, prefersReduced ? 80 : 280);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (holdTimer !== undefined) window.clearTimeout(holdTimer);
    };
  }, [runId, style]);

  const handleExitComplete = () => {
    onComplete?.();
  };

  // Full-screen overlay mode (for templates)
  if (!contained) {
    return (
      <AnimatePresence onExitComplete={handleExitComplete}>
        {isOpen && (
          <div className={cn("fixed inset-0 z-[90] overflow-hidden", className)}>
            <CurtainBody
              brandText={brandText}
              style={style}
              bgColor={bgColor}
              accentColor={accentColor}
              progress={progress}
            />
          </div>
        )}
      </AnimatePresence>
    );
  }

  // Contained preview mode (for Motion Lab / Cards)
  return (
    <div
      className={cn(
        "relative flex h-full min-h-[360px] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#0A0C10]",
        className
      )}
    >
      {/* Revealed backstage scene beneath the curtain */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 35%, rgba(255,255,255,0.08), transparent 62%)",
        }}
      >
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[10px] tracking-[0.2em] text-white/70 uppercase">
          <Sparkles className="h-3 w-3 text-amber-300" />
          <span>CURTAIN REVEALED</span>
        </div>
        <h3 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">
          {brandText}
        </h3>
        <p className="mt-2 max-w-sm text-xs leading-relaxed text-white/55">
          序幕拉起后无缝衔接品牌首屏舞台。点击下方按钮可随时重播当前过场编排。
        </p>

        <button
          type="button"
          onClick={replay}
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/20 active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          重播启幕动画
        </button>
      </div>

      {/* Animated cinema curtain overlay */}
      <AnimatePresence onExitComplete={handleExitComplete}>
        {isOpen && (
          <CurtainBody
            key={`curtain-${runId}-${style}`}
            brandText={brandText}
            style={style}
            bgColor={bgColor}
            accentColor={accentColor}
            progress={progress}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

interface CurtainBodyProps {
  brandText: string;
  style: CinematicPreloaderStyle;
  bgColor: string;
  accentColor: string;
  progress: number;
}

function CurtainBody({
  brandText,
  style,
  bgColor,
  accentColor,
  progress,
}: CurtainBodyProps) {
  const padded = String(progress).padStart(2, "0");

  if (style === "split-curtain") {
    return (
      <motion.div
        className="absolute inset-0 z-20 flex flex-col"
        initial={{ opacity: 1 }}
        exit={{ opacity: 1, transition: { duration: 0.9 } }}
      >
        {/* Top panel */}
        <motion.div
          className="relative flex flex-1 items-end justify-center overflow-hidden pb-4"
          style={{ backgroundColor: bgColor, color: accentColor }}
          initial={{ y: "0%" }}
          exit={{ y: "-100%", transition: { duration: 0.85, ease: EASE_CURTAIN } }}
        >
          <div className="flex items-center gap-3 text-sm font-medium tracking-[0.24em] uppercase">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
            <span>{brandText}</span>
          </div>
          <div
            className="absolute bottom-0 left-0 h-[1px] transition-all duration-100"
            style={{
              width: `${progress}%`,
              backgroundColor: accentColor,
              opacity: 0.35,
            }}
          />
        </motion.div>

        {/* Bottom panel */}
        <motion.div
          className="relative flex flex-1 items-start justify-center overflow-hidden pt-4"
          style={{ backgroundColor: bgColor, color: accentColor }}
          initial={{ y: "0%" }}
          exit={{ y: "100%", transition: { duration: 0.85, ease: EASE_CURTAIN } }}
        >
          <span className="font-mono text-xs tracking-[0.3em] opacity-65">
            LOADING · {padded}%
          </span>
        </motion.div>
      </motion.div>
    );
  }

  if (style === "counter-wipe") {
    return (
      <motion.div
        className="absolute inset-0 z-20 flex flex-col justify-between p-7 sm:p-10"
        style={{ backgroundColor: bgColor, color: accentColor }}
        initial={{ y: "0%" }}
        exit={{
          y: "-100%",
          transition: { duration: 0.88, ease: EASE_CURTAIN },
        }}
      >
        <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.22em] uppercase opacity-70">
          <span>• {brandText}</span>
          <span className="font-mono">REEL 01</span>
        </div>

        <div className="flex items-baseline justify-between gap-4">
          <div className="font-mono text-6xl font-light tracking-tighter sm:text-7xl">
            {padded}
            <span className="ml-1 text-xl opacity-45">%</span>
          </div>
          <div className="hidden text-right text-xs tracking-[0.18em] uppercase opacity-55 sm:block">
            PREPARING STAGE
          </div>
        </div>

        <div
          className="h-[2px] w-full overflow-hidden rounded-full"
          style={{ backgroundColor: `${accentColor}1F` }}
        >
          <div
            className="h-full transition-all duration-75"
            style={{
              width: `${progress}%`,
              backgroundColor: accentColor,
            }}
          />
        </div>
      </motion.div>
    );
  }

  // Default: minimal-dot (grandecharte.co inspired)
  return (
    <motion.div
      className="absolute inset-0 z-20 flex flex-col items-center justify-center p-8"
      style={{ backgroundColor: bgColor, color: accentColor }}
      initial={{ y: "0%" }}
      exit={{
        y: "-100%",
        transition: { duration: 0.85, ease: EASE_CURTAIN },
      }}
    >
      <div className="flex items-center gap-3">
        <motion.span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: accentColor }}
          animate={{ scale: [1, 1.35, 1], opacity: [0.55, 1, 0.55] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
        />
        <span className="text-base font-medium tracking-[0.26em] uppercase sm:text-lg">
          {brandText}
        </span>
      </div>

      <div className="mt-6 flex w-44 flex-col items-center gap-2">
        <div
          className="h-[1px] w-full overflow-hidden"
          style={{ backgroundColor: `${accentColor}26` }}
        >
          <div
            className="h-full transition-all duration-75"
            style={{
              width: `${progress}%`,
              backgroundColor: accentColor,
            }}
          />
        </div>
        <span className="font-mono text-[11px] tracking-[0.24em] opacity-60">
          {padded}%
        </span>
      </div>
    </motion.div>
  );
}
