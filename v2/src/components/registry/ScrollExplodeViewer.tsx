"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Layers } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ScrollExplodeViewerProps {
  /** Normalized hardware explosion separation progress (0..1) */
  explodeProgress?: number;
  /** Technical highlight & callout accent color (hex) */
  accentColor?: string;
  /** Toggle animated engineering callout leader lines */
  showCallouts?: boolean;
  /** Container className */
  className?: string;
}

interface HardwareLayerSpec {
  id: string;
  index: string;
  nameZh: string;
  specEn: string;
  metric: string;
  side: "left" | "right";
  /** Relative vertical offset multiplier from center (-2 to +2) */
  rank: number;
}

const HARDWARE_LAYERS: HardwareLayerSpec[] = [
  {
    id: "titanium-crown",
    index: "L01",
    nameZh: "航空钛顶盖",
    specEn: "Ti-6Al-4V Acoustic Crown",
    metric: "0.42mm CNC",
    side: "right",
    rank: -2,
  },
  {
    id: "maglev-coil",
    index: "L02",
    nameZh: "磁悬浮音圈",
    specEn: "Neodymium MagLev Driver",
    metric: "1.4T Flux",
    side: "left",
    rank: -1,
  },
  {
    id: "waveguide-ring",
    index: "L03",
    nameZh: "声学导波环",
    specEn: "Waveguide Diffraction Ring",
    metric: "48kHz Phase",
    side: "right",
    rank: 0,
  },
  {
    id: "spatial-soc",
    index: "L04",
    nameZh: "零延迟空间芯片",
    specEn: "H3 Spatial Audio SoC",
    metric: "3nm · 1.2ms",
    side: "left",
    rank: 1,
  },
  {
    id: "carbon-base",
    index: "L05",
    nameZh: "碳纤底座",
    specEn: "Forged Carbon Chassis",
    metric: "18.4g Rigid",
    side: "right",
    rank: 2,
  },
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function ScrollExplodeViewer({
  explodeProgress = 0.62,
  accentColor = "#F97316",
  showCallouts = true,
  className,
}: ScrollExplodeViewerProps) {
  const [progress, setProgress] = useState(() => clamp01(explodeProgress));
  const [activeLayer, setActiveLayer] = useState<string | null>(null);

  useEffect(() => {
    setProgress(clamp01(explodeProgress));
  }, [explodeProgress]);

  // Vertical spread per rank (px)
  const layerSpacing = 14 + progress * 46;
  const calloutOpacity = showCallouts ? Math.min(1, Math.max(0, (progress - 0.12) / 0.35)) : 0;

  return (
    <div
      className={cn(
        "relative flex h-full min-h-[420px] w-full flex-col items-center justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#08090D] p-5 select-none",
        className
      )}
    >
      {/* Ambient studio radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 48%, ${accentColor}22 0%, transparent 56%), linear-gradient(180deg, rgba(255,255,255,0.03) 0%, transparent 45%)`,
        }}
      />

      {/* Top technical header */}
      <div className="relative z-10 flex w-full items-center justify-between text-[11px] font-mono text-white/65">
        <div className="flex items-center gap-2">
          <Layers className="h-3.5 w-3.5" style={{ color: accentColor }} />
          <span className="tracking-[0.18em] uppercase">
            EXPLODED ARCHITECTURE · 5 LAYERS
          </span>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] text-white/80">
          SEP {Math.round(progress * 100)}%
        </span>
      </div>

      {/* Central 3D perspective exploded stack */}
      <div
        className="relative flex flex-1 w-full items-center justify-center"
        style={{ perspective: "1200px" }}
      >
        <div className="relative flex h-[280px] w-full max-w-[540px] items-center justify-center">
          {/* Center vertical axis guide */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 w-[1px] -translate-x-1/2 -translate-y-1/2 transition-all duration-300"
            style={{
              height: `${80 + progress * 190}px`,
              background: `linear-gradient(180deg, transparent, ${accentColor}66, transparent)`,
              opacity: 0.35 + progress * 0.65,
            }}
          />

          {HARDWARE_LAYERS.map((layer, idx) => {
            const yOffset = layer.rank * layerSpacing;
            const isHighlighted = activeLayer === layer.id;
            const zIndex = HARDWARE_LAYERS.length - idx;

            return (
              <motion.div
                key={layer.id}
                animate={{
                  y: yOffset,
                  scale: isHighlighted ? 1.05 : 1,
                }}
                transition={{ type: "spring", stiffness: 210, damping: 24 }}
                onMouseEnter={() => setActiveLayer(layer.id)}
                onMouseLeave={() => setActiveLayer(null)}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ zIndex }}
              >
                {/* Isometric hardware disc */}
                <div
                  className="relative h-28 w-28 cursor-pointer sm:h-32 sm:w-32"
                  style={{
                    transform: "rotateX(58deg) rotateZ(-32deg)",
                    transformStyle: "preserve-3d",
                  }}
                >
                  <LayerVisual
                    index={idx}
                    accentColor={accentColor}
                    isHighlighted={isHighlighted}
                  />
                </div>

                {/* Animated technical callout line & spec label */}
                {showCallouts && (
                  <motion.div
                    animate={{
                      opacity: calloutOpacity,
                      x: layer.side === "right" ? 0 : 0,
                    }}
                    transition={{ duration: 0.25 }}
                    className={cn(
                      "pointer-events-none absolute top-1/2 hidden -translate-y-1/2 items-center gap-2 sm:flex",
                      layer.side === "right"
                        ? "left-[calc(50%+68px)] flex-row"
                        : "right-[calc(50%+68px)] flex-row-reverse text-right"
                    )}
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: isHighlighted ? "#FFFFFF" : accentColor,
                        boxShadow: `0 0 10px ${accentColor}`,
                      }}
                    />
                    <span
                      className="h-[1px] w-8 shrink-0 transition-all duration-300"
                      style={{
                        backgroundColor: isHighlighted
                          ? accentColor
                          : "rgba(255,255,255,0.28)",
                        width: `${24 + progress * 22}px`,
                      }}
                    />
                    <div
                      className={cn(
                        "whitespace-nowrap rounded-lg border px-2.5 py-1 backdrop-blur-md transition-colors",
                        isHighlighted
                          ? "border-white/35 bg-white/12"
                          : "border-white/10 bg-black/55"
                      )}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-white">
                        <span
                          className="font-mono text-[9px]"
                          style={{ color: accentColor }}
                        >
                          {layer.index}
                        </span>
                        <span>{layer.nameZh}</span>
                      </div>
                      <div className="font-mono text-[9px] text-white/50">
                        {layer.specEn} · {layer.metric}
                      </div>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Interactive bottom scrub bar */}
      <div className="relative z-10 flex w-full max-w-md items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 backdrop-blur-md">
        <span className="shrink-0 font-mono text-[10px] text-white/55">
          合拢
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={progress}
          onChange={(e) => setProgress(parseFloat(e.target.value))}
          aria-label="硬件拆解展开进度"
          className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-white/15 accent-orange-500"
          style={{ accentColor }}
        />
        <span className="shrink-0 font-mono text-[10px] text-white/55">
          拆解
        </span>
      </div>
    </div>
  );
}

interface LayerVisualProps {
  index: number;
  accentColor: string;
  isHighlighted: boolean;
}

function LayerVisual({ index, accentColor, isHighlighted }: LayerVisualProps) {
  const glow = isHighlighted
    ? `0 0 28px ${accentColor}66, 0 18px 34px rgba(0,0,0,0.65)`
    : "0 18px 30px rgba(0,0,0,0.55)";

  // L01: 航空钛顶盖 (brushed titanium acoustic crown)
  if (index === 0) {
    return (
      <div
        className="flex h-full w-full items-center justify-center rounded-full border-2 border-zinc-300/60"
        style={{
          background:
            "conic-gradient(from 40deg, #94a3b8, #f8fafc, #475569, #e2e8f0, #64748b, #94a3b8)",
          boxShadow: glow,
        }}
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-zinc-900/30 bg-zinc-950/75 shadow-inner">
          <div
            className="h-8 w-8 rounded-full border border-dashed opacity-80"
            style={{ borderColor: accentColor }}
          />
        </div>
      </div>
    );
  }

  // L02: 磁悬浮音圈 (neodymium copper/accent voice coil)
  if (index === 1) {
    return (
      <div
        className="flex h-full w-full items-center justify-center rounded-full border-2"
        style={{
          borderColor: `${accentColor}cc`,
          background: `radial-gradient(circle, transparent 36%, ${accentColor}44 42%, ${accentColor}aa 58%, #18181b 72%)`,
          boxShadow: glow,
        }}
      >
        <div
          className="h-14 w-14 rounded-full border-[3px]"
          style={{
            borderColor: accentColor,
            boxShadow: `inset 0 0 16px ${accentColor}88`,
          }}
        />
      </div>
    );
  }

  // L03: 声学导波环 (frosted acoustic waveguide ring)
  if (index === 2) {
    return (
      <div
        className="flex h-full w-full items-center justify-center rounded-full border border-white/40 bg-white/10 backdrop-blur-md"
        style={{ boxShadow: glow }}
      >
        <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/25 bg-black/30">
          <div className="h-10 w-10 rounded-full border border-white/30 bg-white/5" />
        </div>
      </div>
    );
  }

  // L04: 零延迟空间芯片 (silicon PCB + H3 die)
  if (index === 3) {
    return (
      <div
        className="flex h-full w-full items-center justify-center rounded-2xl border border-emerald-400/35 bg-[#0A1816]"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "12px 12px",
          boxShadow: glow,
        }}
      >
        <div
          className="flex h-12 w-12 items-center justify-center rounded-md border bg-zinc-900 font-mono text-[10px] font-bold tracking-wider text-white shadow-lg"
          style={{
            borderColor: accentColor,
            boxShadow: `0 0 18px ${accentColor}55`,
          }}
        >
          H3
        </div>
      </div>
    );
  }

  // L05: 碳纤底座 (forged carbon chassis)
  return (
    <div
      className="flex h-full w-full items-center justify-center rounded-full border-2 border-zinc-700 bg-zinc-950"
      style={{
        backgroundImage:
          "repeating-linear-gradient(45deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 3px, transparent 3px, transparent 8px)",
        boxShadow: glow,
      }}
    >
      <div className="h-12 w-12 rounded-full border border-zinc-700/80 bg-zinc-900/90" />
    </div>
  );
}
