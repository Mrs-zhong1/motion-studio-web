"use client";

import React, { useMemo } from "react";
import { cn } from "@/lib/utils";
import {
  SCROLL_EXPLODE_LAYERS,
  type ExplodeLayerSpec,
} from "./config";

export interface ExplodeProductStageProps {
  /** Smoothly interpolated explosion progress in [0, 1] */
  progress: number;
  /** Primary accent color (defaults to #F97316) */
  accentColor?: string;
  /** Normalized pointer tilt in [-1, 1] for subtle 3D inspection parallax */
  pointerTilt?: { x: number; y: number };
  /** Currently inspected/highlighted layer id */
  selectedLayerId?: string | null;
  /** Callback when a visitor clicks a layer or engineering callout */
  onSelectLayer?: (layerId: string) => void;
  /** Current narrative stage index (0..3) */
  activeStageIndex?: number;
  /** Continuous phase angle (radians) for subtle metallic sheen */
  sheenPhase?: number;
  /** Disable interactive pointer clicks in whiteboard edit mode */
  isEditMode?: boolean;
}

const CYAN_ACCENT = "#38BDF8";
const ISO_PITCH_DEG = 56;
const ISO_YAW_DEG = -36;
const SIN_PITCH = Math.sin((ISO_PITCH_DEG * Math.PI) / 180);

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

/**
 * Computes per-layer explosion Z-offset (px) with choreographed staging:
 * - Upper acoustic grille & CNC titanium shell begin lifting early (Stage 1)
 * - Core driver, NPU silicon, and magnetic base open cleanly through Stages 2 & 3
 */
function computeLayerZ(layer: ExplodeLayerSpec, rawProgress: number): number {
  const p = clamp(rawProgress, 0, 1);
  let localT = p;
  if (layer.id === "layer-grille") {
    localT = easeOutCubic(clamp(p / 0.85, 0, 1));
  } else if (layer.id === "layer-titanium") {
    localT = easeOutCubic(clamp((p - 0.04) / 0.86, 0, 1));
  } else if (layer.id === "layer-driver") {
    localT = easeOutCubic(p);
  } else if (layer.id === "layer-npu") {
    localT = easeOutCubic(clamp((p - 0.14) / 0.86, 0, 1));
  } else if (layer.id === "layer-base") {
    localT = easeOutCubic(clamp((p - 0.2) / 0.8, 0, 1));
  }
  return layer.zAssembled + (layer.zExpanded - layer.zAssembled) * localT;
}

/** Bespoke precision SVG artwork for each of the 5 hardware layers */
function LayerSurfaceSvg({
  layerId,
  accentColor,
  isHighlighted,
}: {
  layerId: string;
  accentColor: string;
  isHighlighted: boolean;
}) {
  const glowColor = isHighlighted ? accentColor : "rgba(255,255,255,0.28)";

  if (layerId === "layer-grille") {
    // 01 声学编织格栅 — Micro-perforated laser-etched acoustic grille
    const dots: React.ReactNode[] = [];
    for (let row = 0; row < 11; row++) {
      for (let col = 0; col < 11; col++) {
        const cx = 42 + col * 17.6;
        const cy = 42 + row * 17.6;
        const dx = cx - 130;
        const dy = cy - 130;
        const dist = Math.hypot(dx, dy);
        if (dist <= 92) {
          const isCenterRing = Math.abs(dist - 48) < 9;
          dots.push(
            <circle
              key={`g-${row}-${col}`}
              cx={cx}
              cy={cy}
              r={isCenterRing ? 2.3 : 1.75}
              fill={isCenterRing ? accentColor : "#D4D8E2"}
              fillOpacity={isCenterRing ? 0.72 : 0.42}
            />
          );
        }
      }
    }

    return (
      <svg
        viewBox="0 0 260 260"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="aura-grille-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2A2E38" />
            <stop offset="48%" stopColor="#161920" />
            <stop offset="100%" stopColor="#0D0F14" />
          </linearGradient>
          <linearGradient id="aura-grille-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F3F4F6" stopOpacity="0.6" />
            <stop offset="50%" stopColor="#64748B" stopOpacity="0.25" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.65" />
          </linearGradient>
        </defs>
        <rect
          x="6"
          y="6"
          width="248"
          height="248"
          rx="42"
          fill="url(#aura-grille-bg)"
          stroke="url(#aura-grille-rim)"
          strokeWidth="2"
        />
        <rect
          x="16"
          y="16"
          width="228"
          height="228"
          rx="34"
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />
        {/* Concentric acoustic wave rings */}
        <circle
          cx="130"
          cy="130"
          r="98"
          fill="rgba(7,8,11,0.55)"
          stroke={glowColor}
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <circle
          cx="130"
          cy="130"
          r="72"
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeDasharray="3 4"
        />
        {/* Micro-perforation array */}
        <g>{dots}</g>
        {/* Central AURA PRO precision acoustic badge */}
        <circle
          cx="130"
          cy="130"
          r="20"
          fill="#111319"
          stroke={accentColor}
          strokeOpacity="0.85"
          strokeWidth="1.5"
        />
        <circle
          cx="130"
          cy="130"
          r="6"
          fill={accentColor}
          fillOpacity="0.9"
        />
        {/* Laser-etched micro-markings */}
        <text
          x="130"
          y="237"
          textAnchor="middle"
          fill="rgba(255,255,255,0.45)"
          fontSize="7.5"
          fontFamily="monospace"
          letterSpacing="2.4"
        >
          AURA PRO · ACOUSTIC MESH 01
        </text>
      </svg>
    );
  }

  if (layerId === "layer-titanium") {
    // 02 CNC 航空钛合金音腔 — Grade-5 Titanium machined unibody chamber
    return (
      <svg
        viewBox="0 0 260 260"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="aura-ti-shell" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4A5160" />
            <stop offset="45%" stopColor="#262B35" />
            <stop offset="100%" stopColor="#14171E" />
          </linearGradient>
          <linearGradient id="aura-ti-cavity" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#0A0C10" />
            <stop offset="100%" stopColor="#1C2029" />
          </linearGradient>
        </defs>
        <rect
          x="6"
          y="6"
          width="248"
          height="248"
          rx="42"
          fill="url(#aura-ti-shell)"
          stroke={isHighlighted ? CYAN_ACCENT : "rgba(226,232,240,0.45)"}
          strokeWidth="2.2"
        />
        {/* CNC milled bevel step */}
        <rect
          x="20"
          y="20"
          width="220"
          height="220"
          rx="32"
          fill="url(#aura-ti-cavity)"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1.2"
        />
        {/* Helmholtz acoustic labyrinth grooves */}
        <circle
          cx="130"
          cy="130"
          r="84"
          fill="none"
          stroke={CYAN_ACCENT}
          strokeOpacity="0.4"
          strokeWidth="1.4"
          strokeDasharray="18 6"
        />
        <circle
          cx="130"
          cy="130"
          r="66"
          fill="#090B10"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="2"
        />
        {/* 4 Helmholtz acoustic ports */}
        {[0, 90, 180, 270].map((angle) => (
          <g key={angle} transform={`rotate(${angle} 130 130)`}>
            <rect
              x="114"
              y="32"
              width="32"
              height="10"
              rx="5"
              fill="#050608"
              stroke="rgba(56,189,248,0.45)"
              strokeWidth="1"
            />
          </g>
        ))}
        {/* 4 corner Torx micro-screws */}
        {[
          [38, 38],
          [222, 38],
          [38, 222],
          [222, 222],
        ].map(([x, y], i) => (
          <g key={`screw-${i}`}>
            <circle
              cx={x}
              cy={y}
              r="7.5"
              fill="#1E222B"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="1"
            />
            <path
              d={`M ${x - 3} ${y} L ${x + 3} ${y} M ${x} ${y - 3} L ${x} ${y + 3}`}
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="1.1"
            />
          </g>
        ))}
        {/* Center machined bore */}
        <circle
          cx="130"
          cy="130"
          r="34"
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1"
        />
        <text
          x="130"
          y="236"
          textAnchor="middle"
          fill="rgba(226,232,240,0.55)"
          fontSize="7.5"
          fontFamily="monospace"
          letterSpacing="2.2"
        >
          TC4 GRADE-5 TI · ±4μm
        </text>
      </svg>
    );
  }

  if (layerId === "layer-driver") {
    // 03 钕磁铁双动圈模组 — N52 Neodymium dual-coil acoustic driver
    return (
      <svg
        viewBox="0 0 260 260"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="aura-coil-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.45" />
            <stop offset="60%" stopColor="#1B1F2A" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#0C0E13" stopOpacity="1" />
          </radialGradient>
          <linearGradient id="aura-copper" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDBA74" />
            <stop offset="50%" stopColor={accentColor} />
            <stop offset="100%" stopColor="#9A3412" />
          </linearGradient>
        </defs>
        <rect
          x="10"
          y="10"
          width="240"
          height="240"
          rx="40"
          fill="#10131A"
          stroke={isHighlighted ? accentColor : "rgba(249,115,22,0.45)"}
          strokeWidth="1.8"
        />
        {/* Suspension frame spokes */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <line
            key={deg}
            x1="130"
            y1="130"
            x2={130 + Math.cos((deg * Math.PI) / 180) * 102}
            y2={130 + Math.sin((deg * Math.PI) / 180) * 102}
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="2"
          />
        ))}
        {/* Outer neodymium magnet yoke */}
        <circle
          cx="130"
          cy="130"
          r="92"
          fill="url(#aura-coil-glow)"
          stroke="url(#aura-copper)"
          strokeWidth="5"
        />
        {/* Concentric copper voice coil windings */}
        {[76, 68, 60, 52].map((r, idx) => (
          <circle
            key={r}
            cx="130"
            cy="130"
            r={r}
            fill="none"
            stroke="url(#aura-copper)"
            strokeWidth={idx % 2 === 0 ? "2.4" : "1.4"}
            strokeOpacity={0.85 - idx * 0.1}
          />
        ))}
        {/* Carbon-fiber acoustic dome diaphragm */}
        <circle
          cx="130"
          cy="130"
          r="40"
          fill="#141822"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth="1.5"
        />
        <circle
          cx="130"
          cy="130"
          r="24"
          fill="#0A0C11"
          stroke={accentColor}
          strokeWidth="1.5"
        />
        <circle cx="130" cy="130" r="8" fill={accentColor} />
        {/* Brass terminal pads */}
        <rect x="26" y="118" width="10" height="24" rx="2" fill="#F59E0B" fillOpacity="0.85" />
        <rect x="224" y="118" width="10" height="24" rx="2" fill="#F59E0B" fillOpacity="0.85" />
        <text
          x="130"
          y="236"
          textAnchor="middle"
          fill="rgba(253,186,116,0.75)"
          fontSize="7.5"
          fontFamily="monospace"
          letterSpacing="2.2"
        >
          N52 DUAL-COIL · 1.65T
        </text>
      </svg>
    );
  }

  if (layerId === "layer-npu") {
    // 04 NPU 空间计算芯片 — 4nm AURA-N1 Spatial Computing PCB & Silicon Die
    return (
      <svg
        viewBox="0 0 260 260"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="aura-pcb-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#101826" />
            <stop offset="100%" stopColor="#080B12" />
          </linearGradient>
          <linearGradient id="aura-die-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="50%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
        </defs>
        <rect
          x="10"
          y="10"
          width="240"
          height="240"
          rx="36"
          fill="url(#aura-pcb-bg)"
          stroke={isHighlighted ? CYAN_ACCENT : "rgba(56,189,248,0.45)"}
          strokeWidth="1.8"
        />
        {/* High-density PCB signal traces */}
        <g stroke={CYAN_ACCENT} strokeOpacity="0.38" strokeWidth="1.2" fill="none">
          <path d="M 30 70 H 78 L 92 84" />
          <path d="M 30 92 H 72 L 86 106" />
          <path d="M 30 168 H 72 L 86 154" />
          <path d="M 30 190 H 78 L 92 176" />
          <path d="M 230 70 H 182 L 168 84" />
          <path d="M 230 92 H 188 L 174 106" />
          <path d="M 230 168 H 188 L 174 154" />
          <path d="M 230 190 H 182 L 168 176" />
          <path d="M 90 30 V 74" />
          <path d="M 110 30 V 74" />
          <path d="M 150 30 V 74" />
          <path d="M 170 30 V 74" />
          <path d="M 90 230 V 186" />
          <path d="M 110 230 V 186" />
          <path d="M 150 230 V 186" />
          <path d="M 170 230 V 186" />
        </g>
        {/* Gold SMD micro-capacitors */}
        {[46, 62, 198, 214].map((x) => (
          <g key={`smd-${x}`}>
            <rect x={x - 4} y="44" width="8" height="14" rx="1.5" fill="#F59E0B" fillOpacity="0.65" />
            <rect x={x - 4} y="202" width="8" height="14" rx="1.5" fill="#F59E0B" fillOpacity="0.65" />
          </g>
        ))}
        {/* EMI Shield Outer Frame */}
        <rect
          x="74"
          y="74"
          width="112"
          height="112"
          rx="14"
          fill="url(#aura-die-grad)"
          stroke={CYAN_ACCENT}
          strokeOpacity="0.85"
          strokeWidth="1.6"
        />
        {/* Inner 4nm Silicon Package Die */}
        <rect
          x="90"
          y="90"
          width="80"
          height="80"
          rx="8"
          fill="#070B14"
          stroke={accentColor}
          strokeOpacity="0.7"
          strokeWidth="1.2"
        />
        <text
          x="130"
          y="125"
          textAnchor="middle"
          fill="#F8FAFC"
          fontSize="11"
          fontWeight="600"
          fontFamily="monospace"
          letterSpacing="1.6"
        >
          AURA-N1
        </text>
        <text
          x="130"
          y="141"
          textAnchor="middle"
          fill={CYAN_ACCENT}
          fontSize="8"
          fontFamily="monospace"
          letterSpacing="1.4"
        >
          4nm · 18 TOPS
        </text>
        {/* Pin-1 fiducial dot */}
        <circle cx="98" cy="98" r="2.5" fill={accentColor} />
        <text
          x="130"
          y="237"
          textAnchor="middle"
          fill="rgba(56,189,248,0.7)"
          fontSize="7.5"
          fontFamily="monospace"
          letterSpacing="2"
        >
          SPATIAL COMPUTE NPU · 04
        </text>
      </svg>
    );
  }

  // 05 磁吸声学减震基座 — 16-pole Halbach magnetic isolation base
  return (
    <svg
      viewBox="0 0 260 260"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="aura-base-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#262933" />
          <stop offset="50%" stopColor="#14161D" />
          <stop offset="100%" stopColor="#090A0E" />
        </linearGradient>
      </defs>
      <rect
        x="6"
        y="6"
        width="248"
        height="248"
        rx="42"
        fill="url(#aura-base-grad)"
        stroke={isHighlighted ? accentColor : "rgba(255,255,255,0.28)"}
        strokeWidth="2"
      />
      {/* Elastomeric damping outer groove */}
      <circle
        cx="130"
        cy="130"
        r="96"
        fill="none"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="6"
      />
      {/* 16-segment Halbach magnetic array ring */}
      {Array.from({ length: 16 }).map((_, idx) => {
        const angle = idx * 22.5;
        return (
          <g key={`mag-${idx}`} transform={`rotate(${angle} 130 130)`}>
            <rect
              x="122"
              y="44"
              width="16"
              height="9"
              rx="2.5"
              fill={idx % 2 === 0 ? accentColor : "#94A3B8"}
              fillOpacity={idx % 2 === 0 ? 0.78 : 0.35}
            />
          </g>
        );
      })}
      {/* Inner damping ring & gold pogo dock contacts */}
      <circle
        cx="130"
        cy="130"
        r="58"
        fill="#0B0D12"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1.4"
      />
      <g>
        {[112, 124, 136, 148].map((x) => (
          <circle
            key={`pin-${x}`}
            cx={x}
            cy="130"
            r="3.2"
            fill="#FBBF24"
            fillOpacity="0.88"
          />
        ))}
      </g>
      <text
        x="130"
        y="236"
        textAnchor="middle"
        fill="rgba(255,255,255,0.45)"
        fontSize="7.5"
        fontFamily="monospace"
        letterSpacing="2"
      >
        HALBACH ISOLATION BASE · 05
      </text>
    </svg>
  );
}

export function ExplodeProductStage({
  progress,
  accentColor = "#F97316",
  pointerTilt = { x: 0, y: 0 },
  selectedLayerId = null,
  onSelectLayer,
  sheenPhase = 0,
  isEditMode = false,
}: ExplodeProductStageProps) {
  const clampedProgress = clamp(progress, 0, 1);

  const layerMetrics = useMemo(() => {
    return SCROLL_EXPLODE_LAYERS.map((layer) => {
      const z = computeLayerZ(layer, clampedProgress);
      // Projected screen Y offset relative to stage center (positive Z lifts upward => negative Y)
      const screenYOffset = -z * SIN_PITCH;
      const calloutOpacity = clamp(
        (clampedProgress - (layer.revealAt - 0.14)) / 0.24,
        0,
        1
      );
      return {
        layer,
        z,
        screenYOffset,
        calloutOpacity,
      };
    });
  }, [clampedProgress]);

  const pitchDeg = ISO_PITCH_DEG + pointerTilt.y * 5.2;
  const yawDeg = ISO_YAW_DEG + pointerTilt.x * 7.2;
  const sheenOffset = ((Math.sin(sheenPhase) + 1) * 0.5) * 140 - 20;

  // Floor shadow expands and softens as the top layers levitate
  const shadowScale = 1 + clampedProgress * 0.22;
  const shadowOpacity = 0.65 - clampedProgress * 0.25;

  // Central Z-axis laser alignment rail fades in once layers begin separating
  const axisOpacity = clamp((clampedProgress - 0.06) / 0.22, 0, 1);

  return (
    <div className="relative flex h-full w-full items-center justify-center select-none">
      {/* Desktop Synchronized SVG Engineering Leader Lines Overlay (1200 x 620 virtual viewBox) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 620"
        preserveAspectRatio="xMidYMid meet"
        className="pointer-events-none absolute inset-0 z-20 hidden h-full w-full lg:block"
      >
        <defs>
          <filter id="aura-node-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Central Z-Axis Precision Alignment Rail */}
        <g opacity={axisOpacity * 0.72}>
          <line
            x1="600"
            y1="96"
            x2="600"
            y2="524"
            stroke={CYAN_ACCENT}
            strokeOpacity="0.4"
            strokeWidth="1"
            strokeDasharray="4 5"
          />
          <circle
            cx="600"
            cy="96"
            r="3"
            fill={accentColor}
            filter="url(#aura-node-glow)"
          />
          <circle
            cx="600"
            cy="524"
            r="3"
            fill={CYAN_ACCENT}
            filter="url(#aura-node-glow)"
          />
          <text
            x="612"
            y="100"
            fill="rgba(255,255,255,0.45)"
            fontSize="9"
            fontFamily="monospace"
            letterSpacing="1.6"
          >
            Z +{Math.round(168 * clampedProgress)}mm
          </text>
        </g>

        {/* 5 Precision Engineering Leader Lines */}
        {layerMetrics.map(({ layer, screenYOffset, calloutOpacity }) => {
          if (calloutOpacity <= 0.02) return null;
          const isLeft = layer.calloutSide === "left";
          const isSelected = selectedLayerId === layer.id;
          const tone = layer.accentTone === "orange" ? accentColor : CYAN_ACCENT;

          // Center of the 1200x620 viewBox is (600, 310)
          const anchorY = clamp(310 + screenYOffset * 1.12, 110, 510);
          const startX = isLeft ? 498 : 702;
          const elbowX = isLeft ? 416 : 784;
          const endX = isLeft ? 292 : 908;
          const elbowY = anchorY;

          return (
            <g
              key={`leader-${layer.id}`}
              opacity={isSelected ? 1 : calloutOpacity * 0.9}
            >
              {/* Leader line path */}
              <path
                d={`M ${startX} ${anchorY} L ${elbowX} ${elbowY} L ${endX} ${elbowY}`}
                fill="none"
                stroke={tone}
                strokeWidth={isSelected ? "1.8" : "1.1"}
                strokeOpacity={isSelected ? 0.95 : 0.65}
              />
              {/* Hardware perimeter anchor node */}
              <circle
                cx={startX}
                cy={anchorY}
                r={isSelected ? 4.2 : 3.2}
                fill={tone}
                filter="url(#aura-node-glow)"
              />
              <circle
                cx={startX}
                cy={anchorY}
                r={isSelected ? 8 : 6}
                fill="none"
                stroke={tone}
                strokeOpacity="0.4"
                strokeWidth="1"
              />
              {/* Callout terminal dot */}
              <circle cx={endX} cy={elbowY} r="2.6" fill={tone} />
            </g>
          );
        })}
      </svg>

      {/* Desktop Left & Right Technical Callout Annotations */}
      <div className="pointer-events-none absolute inset-0 z-30 mx-auto hidden w-full max-w-[1200px] lg:block">
        {layerMetrics.map(({ layer, screenYOffset, calloutOpacity }) => {
          const isLeft = layer.calloutSide === "left";
          const isSelected = selectedLayerId === layer.id;
          const tone = layer.accentTone === "orange" ? accentColor : CYAN_ACCENT;
          // Match SVG viewBox vertical positioning proportionally
          const topPercent = clamp(50 + (screenYOffset * 1.12) / 6.2, 18, 82);

          return (
            <button
              key={`callout-${layer.id}`}
              type="button"
              disabled={isEditMode || calloutOpacity < 0.15}
              onClick={() => onSelectLayer?.(layer.id)}
              style={{
                top: `${topPercent.toFixed(2)}%`,
                opacity: calloutOpacity,
                transform: `translateY(-50%) translateX(${
                  (1 - calloutOpacity) * (isLeft ? -14 : 14)
                }px)`,
                borderColor: isSelected ? `${tone}99` : "rgba(255,255,255,0.12)",
              }}
              className={cn(
                "pointer-events-auto absolute w-[248px] rounded-sm border bg-[#0A0C12]/88 px-3.5 py-2.5 text-left backdrop-blur-md transition-colors duration-200 hover:border-white/30",
                isLeft ? "left-5 xl:left-7" : "right-5 xl:right-7",
                calloutOpacity < 0.15 && "pointer-events-none"
              )}
            >
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.16em]">
                <span style={{ color: tone }}>
                  LAYER {layer.index}
                </span>
                <span className="text-white/45">{layer.tolerance}</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium tracking-tight text-[#F4F5F7]">
                  {layer.title}
                </span>
                <span
                  className="font-mono text-[11px] font-semibold"
                  style={{ color: tone }}
                >
                  {layer.specMetric}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] text-white/50">
                {layer.material}
              </p>
            </button>
          );
        })}
      </div>

      {/* Isometric 3D CSS + SVG Engineered Hardware Stack */}
      <div
        className="relative z-10 flex items-center justify-center scale-[0.68] sm:scale-[0.84] lg:scale-100 transition-transform duration-300"
        style={{
          width: "320px",
          height: "320px",
          perspective: "1450px",
          perspectiveOrigin: "50% 50%",
        }}
      >
        <div
          className="relative h-[256px] w-[256px] will-change-transform"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateX(${pitchDeg.toFixed(2)}deg) rotateZ(${yawDeg.toFixed(2)}deg)`,
          }}
        >
          {/* Ambient Ground Reflection & Occlusion Shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[44px]"
            style={{
              transform: `translateZ(-196px) scale(${shadowScale.toFixed(3)})`,
              background: `radial-gradient(circle at 50% 50%, ${accentColor}26 0%, rgba(0,0,0,0.82) 56%, transparent 78%)`,
              opacity: shadowOpacity,
              filter: "blur(18px)",
            }}
          />

          {/* Blueprint Base Footprint Grid beneath the hardware */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-7 rounded-[52px] border border-dashed border-white/15"
            style={{
              transform: "translateZ(-188px)",
              opacity: 0.35 + clampedProgress * 0.45,
            }}
          />

          {/* 5 Precision Hardware Layers (rendered bottom-to-top in DOM for clean 3D stacking) */}
          {[...layerMetrics].reverse().map(({ layer, z }) => {
            const isSelected = selectedLayerId === layer.id;
            const tone =
              layer.accentTone === "orange" ? accentColor : CYAN_ACCENT;

            return (
              <div
                key={layer.id}
                role={isEditMode ? undefined : "button"}
                tabIndex={isEditMode ? undefined : 0}
                aria-label={`${layer.index} ${layer.title} · ${layer.material}`}
                onClick={() => {
                  if (!isEditMode) onSelectLayer?.(layer.id);
                }}
                onKeyDown={(e) => {
                  if (isEditMode) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectLayer?.(layer.id);
                  }
                }}
                className={cn(
                  "group absolute inset-0 rounded-[42px] will-change-transform focus:outline-none",
                  !isEditMode && "cursor-pointer"
                )}
                style={{
                  transformStyle: "preserve-3d",
                  transform: `translateZ(${z.toFixed(2)}px)`,
                }}
              >
                {/* 3D Machined Side-Wall Extrusion Depth Plates */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[42px] border border-white/15 bg-[#0A0C12]"
                  style={{
                    transform: "translateZ(-7px)",
                    boxShadow: "0 18px 34px rgba(0,0,0,0.65)",
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[42px] border border-white/20 bg-[#171B24]"
                  style={{
                    transform: "translateZ(-3.5px)",
                  }}
                />

                {/* Top Engineered SVG Surface */}
                <div
                  className="relative h-full w-full overflow-hidden rounded-[42px] transition-shadow duration-300"
                  style={{
                    boxShadow: isSelected
                      ? `0 0 0 2px ${tone}, 0 0 32px ${tone}44`
                      : "0 8px 24px rgba(0,0,0,0.45)",
                  }}
                >
                  <LayerSurfaceSvg
                    layerId={layer.id}
                    accentColor={accentColor}
                    isHighlighted={isSelected}
                  />

                  {/* Subtle Continuous Metallic Sheen Reflection */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-35 mix-blend-screen"
                    style={{
                      background: `linear-gradient(125deg, transparent ${sheenOffset - 22}%, rgba(255,255,255,0.28) ${sheenOffset}%, transparent ${sheenOffset + 22}%)`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
