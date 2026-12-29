"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Waves } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ElasticWaveTextProps {
  /** Headline text supporting CJK & Latin characters */
  text?: string;
  /** Peak elevation glow & accent color (hex) */
  accentColor?: string;
  /** Maximum vertical spring lift amplitude in pixels */
  amplitude?: number;
  /** Pointer proximity influence radius in pixels */
  radius?: number;
  /** Container className */
  className?: string;
}

interface CharPhysics {
  y: number;
  vy: number;
  scale: number;
  vScale: number;
  rot: number;
  vRot: number;
}

function segmentGraphemes(input: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter("zh-CN", { granularity: "grapheme" });
    return Array.from(segmenter.segment(input), (item) => item.segment);
  }
  return Array.from(input);
}

export function ElasticWaveText({
  text = "物理弹性波浪 · ELASTIC WAVE",
  accentColor = "#38BDF8",
  amplitude = 28,
  radius = 140,
  className,
}: ElasticWaveTextProps) {
  const graphemes = useMemo(() => segmentGraphemes(text), [text]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const physicsRef = useRef<CharPhysics[]>([]);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });
  const pulseRef = useRef<{ active: boolean; startTs: number }>({
    active: false,
    startTs: 0,
  });
  const configRef = useRef({ accentColor, amplitude, radius });
  const [isHovering, setIsHovering] = useState(false);

  configRef.current = { accentColor, amplitude, radius };

  // Re-initialize per-character physics states when grapheme count changes
  useEffect(() => {
    physicsRef.current = graphemes.map(() => ({
      y: 0,
      vy: 0,
      scale: 1,
      vScale: 0,
      rot: 0,
      vRot: 0,
    }));
    charRefs.current = charRefs.current.slice(0, graphemes.length);
  }, [graphemes]);

  const triggerWavePulse = useCallback(() => {
    pulseRef.current = {
      active: true,
      startTs: performance.now(),
    };
  }, []);

  // Trigger a gentle welcoming wave on mount or text change
  useEffect(() => {
    const timer = window.setTimeout(() => {
      triggerWavePulse();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [graphemes.length, triggerWavePulse]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const stiffness = 260;
    const damping = 16;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min(Math.max((now - lastTs) / 1000, 0.001), 0.032);
      lastTs = now;

      const { amplitude: amp, radius: rad, accentColor: accent } = configRef.current;
      const safeRadius = Math.max(rad, 40);
      const ptr = pointerRef.current;
      const pulse = pulseRef.current;
      const count = graphemes.length;

      let pulseElapsed = 0;
      if (pulse.active) {
        pulseElapsed = (now - pulse.startTs) / 1000;
        const maxDuration = 0.65 + count * 0.045;
        if (pulseElapsed > maxDuration) {
          pulse.active = false;
        }
      }

      for (let i = 0; i < count; i++) {
        const el = charRefs.current[i];
        const state = physicsRef.current[i];
        if (!el || !state) continue;

        let targetY = 0;
        let targetScale = 1;
        let targetRot = 0;
        let energy = 0;

        // Pointer proximity Gaussian bell wave
        if (ptr.active) {
          const rect = el.getBoundingClientRect();
          const cx = rect.left + rect.width * 0.5;
          const cy = rect.top + rect.height * 0.5;
          const dx = ptr.x - cx;
          const dy = ptr.y - cy;
          const dist = Math.hypot(dx, dy);

          if (dist < safeRadius) {
            const norm = 1 - dist / safeRadius;
            // Smooth raised-cosine bell profile
            const bell = 0.5 - 0.5 * Math.cos(norm * Math.PI);
            targetY -= bell * amp;
            targetScale += bell * 0.28;
            targetRot += (dx / safeRadius) * bell * -9;
            energy = Math.max(energy, bell);
          }
        }

        // Traveling elastic wave pulse across characters
        if (pulse.active) {
          const charDelay = i * 0.034;
          const localT = pulseElapsed - charDelay;
          if (localT > 0 && localT < 0.55) {
            const envelope = Math.sin((localT / 0.55) * Math.PI);
            const waveBoost = envelope * envelope;
            targetY -= waveBoost * amp * 0.92;
            targetScale += waveBoost * 0.24;
            targetRot += Math.sin(localT * 14) * waveBoost * 5.5;
            energy = Math.max(energy, waveBoost);
          }
        }

        // Semi-implicit Euler spring integration
        const ay = (targetY - state.y) * stiffness - state.vy * damping;
        state.vy += ay * dt;
        state.y += state.vy * dt;

        const aScale = (targetScale - state.scale) * stiffness - state.vScale * damping;
        state.vScale += aScale * dt;
        state.scale += state.vScale * dt;

        const aRot = (targetRot - state.rot) * (stiffness * 0.85) - state.vRot * damping;
        state.vRot += aRot * dt;
        state.rot += state.vRot * dt;

        const liftRatio = Math.min(1, Math.abs(state.y) / Math.max(amp, 1));
        const glowStrength = Math.max(energy, liftRatio);

        el.style.transform = `translate3d(0, ${state.y.toFixed(2)}px, 0) scale(${state.scale.toFixed(3)}) rotate(${state.rot.toFixed(2)}deg)`;
        el.style.color = glowStrength > 0.28 ? accent : "#F8FAFC";
        el.style.textShadow =
          glowStrength > 0.2
            ? `0 8px 24px ${accent}${Math.round(glowStrength * 165)
                .toString(16)
                .padStart(2, "0")}`
            : "none";
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [graphemes.length]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerRef.current.x = e.clientX;
    pointerRef.current.y = e.clientY;
    pointerRef.current.active = true;
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsHovering(true);
    pointerRef.current.x = e.clientX;
    pointerRef.current.y = e.clientY;
    pointerRef.current.active = true;
  };

  const handlePointerLeave = () => {
    setIsHovering(false);
    pointerRef.current.active = false;
  };

  return (
    <div
      ref={containerRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn(
        "relative flex w-full flex-col items-start justify-center gap-6 px-6 py-12 md:px-10",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.22em] text-zinc-400">
        <span
          className="h-2 w-2 rounded-full transition-shadow duration-300"
          style={{
            backgroundColor: accentColor,
            boxShadow: isHovering ? `0 0 12px ${accentColor}` : "none",
          }}
        />
        <span>SPRING WAVE PHYSICS · 悬停或划过文字触发弹性波浪</span>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={triggerWavePulse}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerWavePulse();
          }
        }}
        aria-label="点击触发物理弹性波浪脉冲"
        className="w-full cursor-pointer select-none py-4 focus:outline-none"
      >
        <div className="flex flex-wrap items-baseline text-3xl font-semibold leading-[1.35] tracking-[0.02em] text-zinc-50 sm:text-5xl">
          {graphemes.map((char, idx) => (
            <span
              key={`${idx}-${char}`}
              ref={(node) => {
                charRefs.current[idx] = node;
              }}
              className="inline-block origin-bottom will-change-transform transition-colors duration-150"
            >
              {char === " " ? "\u00A0" : char}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={triggerWavePulse}
          className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/[0.1] active:scale-95"
        >
          <Waves
            className="h-3.5 w-3.5 transition-transform duration-300 group-hover:scale-110"
            style={{ color: accentColor }}
          />
          <span>释放弹性波浪脉冲</span>
        </button>
        <span className="font-mono text-[11px] text-zinc-500">
          AMP {amplitude}px · R {radius}px
        </span>
      </div>
    </div>
  );
}
