"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "motion/react";
import { Droplets } from "lucide-react";
import { cn } from "@/lib/utils";

export interface RippleSurfaceCardProps {
  /** Card primary Chinese/English headline */
  title?: string;
  /** Supporting tactile description */
  subtitle?: string;
  /** Optical water-ripple & specular sheen color (hex) */
  accentColor?: string;
  /** Ripple expansion velocity multiplier (0.4..2.2) */
  rippleSpeed?: number;
  /** Maximum 3D perspective tilt angle in degrees (0..20) */
  tiltMax?: number;
  /** Emit gentle micro-ripples while gliding cursor across the glass */
  hoverRipples?: boolean;
  /** Container className */
  className?: string;
}

interface RippleWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  rings: number;
  lineWidth: number;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean;
  const parsed = parseInt(full, 16);
  if (Number.isNaN(parsed)) {
    return { r: 56, g: 189, b: 248 };
  }
  return {
    r: (parsed >> 16) & 255,
    g: (parsed >> 8) & 255,
    b: parsed & 255,
  };
}

export function RippleSurfaceCard({
  title = "液态涟漪触感表面",
  subtitle = "点击或划过暗色玻璃面板，实时激荡多层同心光学水波与 3D 镜面倾角反馈。",
  accentColor = "#38BDF8",
  rippleSpeed = 1.0,
  tiltMax = 10,
  hoverRipples = true,
  className,
}: RippleSurfaceCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ripplesRef = useRef<RippleWave[]>([]);
  const lastHoverEmitRef = useRef<number>(0);
  const configRef = useRef({ accentColor, rippleSpeed });

  const [hovered, setHovered] = useState(false);
  const [rippleCount, setRippleCount] = useState(0);

  configRef.current = { accentColor, rippleSpeed };

  const pointerX = useMotionValue(220);
  const pointerY = useMotionValue(140);
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);

  const rotateX = useSpring(rawRotateX, { stiffness: 220, damping: 24, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 220, damping: 24, mass: 0.6 });

  const sheenBg = useMotionTemplate`radial-gradient(260px circle at ${pointerX}px ${pointerY}px, ${accentColor}26, transparent 70%)`;
  const borderGlow = useMotionTemplate`radial-gradient(280px circle at ${pointerX}px ${pointerY}px, ${accentColor}aa, rgba(255,255,255,0.1) 55%, rgba(255,255,255,0.04) 100%)`;

  const emitRipple = useCallback(
    (x: number, y: number, strong: boolean) => {
      const card = cardRef.current;
      const maxDim = card ? Math.hypot(card.clientWidth, card.clientHeight) : 480;
      ripplesRef.current.push({
        x,
        y,
        radius: strong ? 6 : 4,
        maxRadius: strong ? maxDim * 0.72 : maxDim * 0.34,
        alpha: strong ? 0.85 : 0.38,
        rings: strong ? 3 : 2,
        lineWidth: strong ? 2.1 : 1.2,
      });
      if (ripplesRef.current.length > 20) {
        ripplesRef.current.shift();
      }
      setRippleCount((c) => c + 1);
    },
    []
  );

  // Canvas 2D concentric optical ripple physics renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    const card = cardRef.current;
    if (!canvas || !card) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(card.clientWidth, 1);
      const h = Math.max(card.clientHeight, 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(card);

    // Emit an inviting initial concentric ripple on mount
    emitRipple(card.clientWidth * 0.62, card.clientHeight * 0.44, true);

    let rafId = 0;
    let lastTs = performance.now();

    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);
      const dt = Math.min(Math.max((now - lastTs) / 1000, 0.001), 0.05);
      lastTs = now;

      const w = card.clientWidth;
      const h = card.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const { accentColor: accent, rippleSpeed: spd } = configRef.current;
      const rgb = hexToRgb(accent);
      const waves = ripplesRef.current;

      for (let i = waves.length - 1; i >= 0; i--) {
        const wave = waves[i];
        wave.radius += dt * 165 * Math.max(spd, 0.25);
        const progress = wave.radius / wave.maxRadius;

        if (progress >= 1) {
          waves.splice(i, 1);
          continue;
        }

        const easeFade = Math.pow(1 - progress, 1.65) * wave.alpha;

        // Draw multi-ring concentric harmonic wave packet
        for (let r = 0; r < wave.rings; r++) {
          const ringRadius = wave.radius - r * 18;
          if (ringRadius <= 2) continue;

          const ringFade = easeFade * (1 - r * 0.3);
          if (ringFade <= 0.01) continue;

          // Soft luminous caustic halo
          ctx.beginPath();
          ctx.arc(wave.x, wave.y, ringRadius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${(ringFade * 0.72).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.7, wave.lineWidth * (1 - progress * 0.45));
          ctx.stroke();

          // Crisp inner white specular crest on primary wave
          if (r === 0) {
            ctx.beginPath();
            ctx.arc(wave.x, wave.y, ringRadius - 1.2, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 255, 255, ${(ringFade * 0.38).toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [emitRipple]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    pointerX.set(x);
    pointerY.set(y);

    const normX = (x / rect.width - 0.5) * 2;
    const normY = (y / rect.height - 0.5) * 2;
    rawRotateY.set(normX * tiltMax);
    rawRotateX.set(-normY * tiltMax);

    if (hoverRipples) {
      const now = performance.now();
      if (now - lastHoverEmitRef.current > 170) {
        lastHoverEmitRef.current = now;
        emitRipple(x, y, false);
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    emitRipple(e.clientX - rect.left, e.clientY - rect.top, true);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  return (
    <div
      className={cn(
        "flex w-full items-center justify-center p-6 [perspective:1100px]",
        className
      )}
    >
      <motion.div
        ref={cardRef}
        role="button"
        tabIndex={0}
        onPointerEnter={() => setHovered(true)}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerLeave={handlePointerLeave}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            const card = cardRef.current;
            if (card) {
              emitRipple(card.clientWidth * 0.5, card.clientHeight * 0.5, true);
            }
          }
        }}
        aria-label="点击触发液态同心涟漪水波"
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
          background: borderGlow,
        }}
        className="relative w-full max-w-[460px] cursor-pointer select-none rounded-3xl p-px shadow-[0_28px_72px_-24px_rgba(0,0,0,0.9)] focus:outline-none"
      >
        <div className="relative min-h-[270px] overflow-hidden rounded-[23px] bg-[#090D16]/95 p-8 backdrop-blur-2xl">
          {/* Interactive specular glass sheen */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              background: sheenBg,
              opacity: hovered ? 1 : 0.35,
            }}
          />

          {/* Real-time concentric water ripple canvas */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          {/* Editorial dark-glass content layer */}
          <div className="relative z-10 flex h-full min-h-[210px] flex-col justify-between gap-6">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[10px] tracking-[0.18em] text-zinc-300">
                <Droplets className="h-3 w-3" style={{ color: accentColor }} />
                RIPPLE GLASS SURFACE
              </span>
              <span className="font-mono text-[11px] text-zinc-400">
                WAVES #{rippleCount}
              </span>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-2xl font-semibold tracking-tight text-zinc-50">
                {title}
              </h3>
              <p className="text-sm leading-relaxed text-zinc-400">
                {subtitle}
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs text-zinc-400">
              <span>点击任意位置激荡同心水波</span>
              <span
                className="font-mono font-medium"
                style={{ color: accentColor }}
              >
                {rippleSpeed.toFixed(1)}x · ±{tiltMax}°
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
