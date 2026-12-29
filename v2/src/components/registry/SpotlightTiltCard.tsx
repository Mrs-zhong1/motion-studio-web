"use client";

import React, { useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "motion/react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SpotlightTiltCardProps {
  /** Card primary title */
  title?: string;
  /** Supporting Chinese/English description */
  subtitle?: string;
  /** Top metadata pill label */
  tag?: string;
  /** Maximum 3D tilt angle in degrees */
  tiltMax?: number;
  /** Cursor-tracking spotlight border & sheen color (hex) */
  spotlightColor?: string;
  /** Container className */
  className?: string;
}

export function SpotlightTiltCard({
  title = "空间流体折射引擎",
  subtitle = "结合 3D 透视倾角与 1px 径向聚光边框，为暗色数字展厅打造细腻的物理触感与微光反馈。",
  tag = "INTERACTION · 08",
  tiltMax = 12,
  spotlightColor = "#38BDF8",
  className,
}: SpotlightTiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);

  const mouseX = useMotionValue(180);
  const mouseY = useMotionValue(120);
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);

  const springConfig = { stiffness: 220, damping: 22, mass: 0.6 };
  const rotateX = useSpring(rawRotateX, springConfig);
  const rotateY = useSpring(rawRotateY, springConfig);

  const borderSpotlight = useMotionTemplate`radial-gradient(260px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}cc, rgba(255,255,255,0.08) 55%, rgba(255,255,255,0.04) 100%)`;
  const innerSheen = useMotionTemplate`radial-gradient(240px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}22, transparent 72%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    mouseX.set(x);
    mouseY.set(y);

    const normX = (x / rect.width - 0.5) * 2;
    const normY = (y / rect.height - 0.5) * 2;
    rawRotateY.set(normX * tiltMax);
    rawRotateX.set(-normY * tiltMax);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  return (
    <div
      className={cn(
        "flex w-full items-center justify-center p-4 [perspective:1100px]",
        className
      )}
    >
      <motion.div
        ref={cardRef}
        onPointerEnter={() => setHovered(true)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
          background: borderSpotlight,
        }}
        className="relative w-full max-w-[380px] rounded-2xl p-px shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]"
      >
        <div className="relative overflow-hidden rounded-[15px] bg-[#0B0E17]/95 p-7 backdrop-blur-xl">
          {/* Cursor-tracking interior specular sheen */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              background: innerSheen,
              opacity: hovered ? 1 : 0,
            }}
          />

          <div className="relative z-10 flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[10px] tracking-[0.18em] text-zinc-300">
                <Sparkles
                  className="h-3 w-3"
                  style={{ color: spotlightColor }}
                />
                {tag}
              </span>
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: spotlightColor,
                  boxShadow: `0 0 12px ${spotlightColor}`,
                }}
              />
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xl font-semibold tracking-tight text-zinc-50">
                {title}
              </h3>
              <p className="text-sm leading-relaxed text-zinc-400">
                {subtitle}
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs text-zinc-400">
              <span>3D Perspective · 1px Border</span>
              <span
                className="font-mono font-medium"
                style={{ color: spotlightColor }}
              >
                ±{tiltMax}°
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
