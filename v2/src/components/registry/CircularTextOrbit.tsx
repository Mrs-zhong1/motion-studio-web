"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CircularTextOrbitProps {
  /** Ring text around the circular orbit (supports Chinese + English) */
  text?: string;
  /** Orbit radius in pixels */
  radius?: number;
  /** Base rotation speed multiplier */
  speed?: number;
  /** Reverse orbit direction on hover (if false, accelerates smoothly on hover) */
  reverseOnHover?: boolean;
  /** Accent color for emblem, ring hairline, and hover glow (hex) */
  accentColor?: string;
  /** Container className */
  className?: string;
}

export function CircularTextOrbit({
  text = "动效实验室 · MOTION STUDIO · AWWWARDS CRAFT · ",
  radius = 96,
  speed = 1,
  reverseOnHover = true,
  accentColor = "#F59E0B",
  className,
}: CircularTextOrbitProps) {
  const pathId = useId().replace(/:/g, "");
  const [hovered, setHovered] = useState(false);
  const ringRef = useRef<SVGGElement | null>(null);

  const stateRef = useRef({
    hovered: false,
    speed,
    reverseOnHover,
  });

  stateRef.current = {
    hovered,
    speed,
    reverseOnHover,
  };

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let angle = 0;
    let currentVelocity = 24 * stateRef.current.speed;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.max(0, Math.min((now - lastTs) / 1000, 0.05));
      lastTs = now;

      const s = stateRef.current;
      const baseDegPerSec = 24 * Math.max(s.speed, 0.1);
      const targetVelocity = s.hovered
        ? s.reverseOnHover
          ? -baseDegPerSec * 1.45
          : baseDegPerSec * 2.4
        : baseDegPerSec;

      // Smooth angular inertia so hover reversal/acceleration feels tactile
      currentVelocity += (targetVelocity - currentVelocity) * Math.min(1, dt * 6.5);
      angle = (angle + currentVelocity * dt) % 360;

      if (ringRef.current) {
        ringRef.current.setAttribute(
          "transform",
          `rotate(${angle.toFixed(2)} 160 160)`
        );
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const clampedRadius = Math.max(58, Math.min(radius, 144));
  const circumference = 2 * Math.PI * clampedRadius;
  const displayText = text.trim().length > 0 ? text : "MOTION STUDIO · 动效工坊 · ";
  const paddedText = displayText.endsWith(" ") ? displayText : `${displayText} `;
  const fontSize = Math.max(11, Math.min(15.5, clampedRadius * 0.135));
  const boxSize = Math.round(clampedRadius * 2 + 84);

  return (
    <div
      className={cn(
        "relative flex w-full flex-col items-center justify-center gap-5 px-6 py-10",
        className
      )}
    >
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="group relative flex cursor-pointer items-center justify-center select-none"
        style={{
          width: `${Math.min(boxSize, 360)}px`,
          height: `${Math.min(boxSize, 360)}px`,
        }}
      >
        {/* Ambient halo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 rounded-full blur-2xl transition-opacity duration-500"
          style={{
            background: `radial-gradient(circle, ${accentColor}38 0%, transparent 70%)`,
            opacity: hovered ? 0.95 : 0.45,
          }}
        />

        <svg
          viewBox="0 0 320 320"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={displayText}
        >
          <defs>
            <path
              id={pathId}
              d={`M 160, 160 m -${clampedRadius}, 0 a ${clampedRadius},${clampedRadius} 0 1,1 ${clampedRadius * 2},0 a ${clampedRadius},${clampedRadius} 0 1,1 -${clampedRadius * 2},0`}
            />
          </defs>

          {/* Outer hairline guide */}
          <circle
            cx="160"
            cy="160"
            r={clampedRadius + 18}
            fill="none"
            stroke="rgba(255,255,255,0.10)"
            strokeWidth="1"
            strokeDasharray="3 6"
          />

          {/* Inner accent hairline */}
          <circle
            cx="160"
            cy="160"
            r={Math.max(clampedRadius - 20, 28)}
            fill="none"
            stroke={hovered ? accentColor : "rgba(255,255,255,0.14)"}
            strokeWidth="1"
            className="transition-colors duration-300"
          />

          {/* Rotating typography ring */}
          <g ref={ringRef} transform="rotate(0 160 160)">
            <text
              fill="#F4F4F5"
              fontSize={fontSize}
              fontWeight="500"
              letterSpacing="0.16em"
              textLength={Math.round(circumference * 0.96)}
              lengthAdjust="spacing"
            >
              <textPath
                href={`#${pathId}`}
                startOffset="0%"
                method="align"
                spacing="auto"
              >
                {paddedText}
              </textPath>
            </text>
          </g>
        </svg>

        {/* Center studio seal */}
        <div
          className="absolute flex h-16 w-16 items-center justify-center rounded-full border backdrop-blur-xl transition-all duration-300 group-hover:scale-110"
          style={{
            borderColor: hovered ? `${accentColor}99` : "rgba(255,255,255,0.16)",
            backgroundColor: hovered ? `${accentColor}22` : "rgba(15,15,20,0.78)",
            boxShadow: hovered
              ? `0 0 32px ${accentColor}44, inset 0 1px 0 rgba(255,255,255,0.25)`
              : "inset 0 1px 0 rgba(255,255,255,0.15)",
          }}
        >
          <ArrowUpRight
            className="h-6 w-6 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            style={{ color: hovered ? accentColor : "#F4F4F5" }}
          />
        </div>
      </div>

      <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-zinc-400">
        {hovered
          ? reverseOnHover
            ? "REVERSING ORBIT · 悬停反转中"
            : "ACCELERATING · 悬停加速中"
          : reverseOnHover
            ? "HOVER TO REVERSE ORBIT · 悬停反转"
            : "HOVER TO ACCELERATE · 悬停加速"}
      </p>
    </div>
  );
}
