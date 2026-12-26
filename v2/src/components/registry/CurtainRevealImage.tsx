"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { cn, assetPath } from "@/lib/utils";

export type CurtainRevealDirection = "bottom" | "left" | "center" | "blinds";

export interface CurtainRevealImageProps {
  /** Curtain wipe direction or multi-slat blinds mode */
  direction?: CurtainRevealDirection;
  /** Reveal transition duration in seconds */
  duration?: number;
  /** Leading editorial curtain sweep color (hex) */
  curtainColor?: string;
  /** Initial counter-scale zoom factor of the inner photograph */
  zoomScale?: number;
  /** Optional override image URL */
  imageSrc?: string;
  /** Optional editorial caption */
  caption?: string;
  /** Container className */
  className?: string;
}

const DIRECTION_LABELS: Record<CurtainRevealDirection, string> = {
  bottom: "BOTTOM WIPE · 自底揭幕",
  left: "LEFT WIPE · 自左推幕",
  center: "CENTER SPLIT · 中轴展开",
  blinds: "CINEMA BLINDS · 百叶揭幕",
};

const CINEMA_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];
const BLIND_SLATS = [0, 1, 2, 3, 4, 5];

function getInitialClipPath(direction: CurtainRevealDirection): string {
  switch (direction) {
    case "left":
      return "inset(0% 100% 0% 0%)";
    case "center":
      return "inset(0% 50% 0% 50%)";
    case "bottom":
    case "blinds":
    default:
      return "inset(100% 0% 0% 0%)";
  }
}

export function CurtainRevealImage({
  direction = "bottom",
  duration = 1.1,
  curtainColor = "#E2C7B5",
  zoomScale = 1.22,
  imageSrc = assetPath("/assets/templates/agency-case-02.png"),
  caption = "CINEMA REVEAL · 光影画幅揭幕",
  className,
}: CurtainRevealImageProps) {
  const [replayKey, setReplayKey] = useState(0);
  const safeDuration = Math.max(0.35, duration);
  const safeZoom = Math.max(1.02, zoomScale);
  const animationKey = `${replayKey}-${direction}-${safeDuration}-${curtainColor}-${safeZoom}`;

  return (
    <div
      className={cn(
        "relative flex w-full flex-col items-center justify-center gap-5 px-6 py-8",
        className
      )}
    >
      <div className="flex w-full max-w-[600px] items-center justify-between text-[11px] font-medium uppercase tracking-[0.2em] text-zinc-400">
        <span className="inline-flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: curtainColor }}
          />
          {DIRECTION_LABELS[direction]}
        </span>
        <span className="font-mono text-zinc-500">{safeDuration.toFixed(1)}s</span>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => setReplayKey((k) => k + 1)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setReplayKey((k) => k + 1);
          }
        }}
        aria-label="点击重播幕布揭幕动效"
        className="group relative aspect-[16/10] w-full max-w-[600px] cursor-pointer overflow-hidden rounded-3xl border border-white/15 bg-zinc-950 shadow-[0_28px_72px_-18px_rgba(0,0,0,0.85)]"
      >
        {direction === "blinds" ? (
          <div key={animationKey} className="relative h-full w-full">
            <motion.img
              src={imageSrc}
              alt={caption}
              initial={{ scale: safeZoom, filter: "brightness(0.75)" }}
              animate={{ scale: 1, filter: "brightness(1)" }}
              transition={{ duration: safeDuration * 1.15, ease: CINEMA_EASE }}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 grid grid-cols-6">
              {BLIND_SLATS.map((slat) => (
                <motion.div
                  key={slat}
                  initial={{ scaleY: 1 }}
                  animate={{ scaleY: 0 }}
                  transition={{
                    duration: safeDuration * 0.85,
                    delay: slat * (safeDuration * 0.065),
                    ease: CINEMA_EASE,
                  }}
                  style={{
                    backgroundColor: curtainColor,
                    transformOrigin: slat % 2 === 0 ? "top" : "bottom",
                  }}
                  className="h-full w-full border-r border-black/10 last:border-r-0"
                />
              ))}
            </div>
          </div>
        ) : (
          <div key={animationKey} className="relative h-full w-full">
            <motion.div
              initial={{ clipPath: getInitialClipPath(direction) }}
              animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
              transition={{ duration: safeDuration, ease: CINEMA_EASE }}
              className="h-full w-full overflow-hidden"
            >
              <motion.img
                src={imageSrc}
                alt={caption}
                initial={{ scale: safeZoom }}
                animate={{ scale: 1 }}
                transition={{ duration: safeDuration * 1.2, ease: CINEMA_EASE }}
                className="h-full w-full object-cover"
              />
            </motion.div>

            {/* Editorial leading curtain wipe */}
            {direction === "center" ? (
              <>
                <motion.div
                  initial={{ x: "0%" }}
                  animate={{ x: "-101%" }}
                  transition={{ duration: safeDuration, ease: CINEMA_EASE }}
                  style={{ backgroundColor: curtainColor }}
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/2"
                />
                <motion.div
                  initial={{ x: "0%" }}
                  animate={{ x: "101%" }}
                  transition={{ duration: safeDuration, ease: CINEMA_EASE }}
                  style={{ backgroundColor: curtainColor }}
                  className="pointer-events-none absolute inset-y-0 right-0 w-1/2"
                />
              </>
            ) : (
              <motion.div
                initial={
                  direction === "left"
                    ? { x: "-100%" }
                    : { y: "100%" }
                }
                animate={
                  direction === "left"
                    ? { x: "102%" }
                    : { y: "-102%" }
                }
                transition={{ duration: safeDuration * 0.96, ease: CINEMA_EASE }}
                style={{ backgroundColor: curtainColor }}
                className="pointer-events-none absolute inset-0"
              />
            )}
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/75 via-black/25 to-transparent p-5">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-white/95">
              {caption}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-300/80">
              Counter-Scale ×{safeZoom.toFixed(2)} → 1.00
            </p>
          </div>
          <span className="rounded-full border border-white/20 bg-black/50 px-2.5 py-1 text-[10px] font-medium text-zinc-200 backdrop-blur-md">
            点击重播
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setReplayKey((k) => k + 1)}
        className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/[0.1] active:scale-95"
      >
        <RotateCcw className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-rotate-180" />
        <span>重播幕布揭幕</span>
      </button>
    </div>
  );
}
