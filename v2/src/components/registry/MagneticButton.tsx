"use client";

import React, { useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MagneticButtonProps {
  /** Button label text */
  label?: string;
  /** Magnetic pull strength (0.1..0.8) */
  strength?: number;
  /** Accent glow and border highlight color (hex) */
  accentColor?: string;
  /** Optional click handler */
  onClick?: () => void;
  /** Container className */
  className?: string;
}

export function MagneticButton({
  label = "探索动效实验室",
  strength = 0.38,
  accentColor = "#38BDF8",
  onClick,
  className,
}: MagneticButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glowX = useMotionValue(50);
  const glowY = useMotionValue(50);

  const springConfig = { stiffness: 260, damping: 18, mass: 0.55 };
  const x = useSpring(rawX, springConfig);
  const y = useSpring(rawY, springConfig);

  // Dual-layer inner content parallax (shifts slightly further for tactile depth)
  const textX = useTransform(x, (v) => v * 0.32);
  const textY = useTransform(y, (v) => v * 0.32);

  const radialGlow = useMotionTemplate`radial-gradient(120px circle at ${glowX}% ${glowY}%, ${accentColor}55, transparent 70%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = buttonRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const offsetX = e.clientX - (rect.left + rect.width / 2);
    const offsetY = e.clientY - (rect.top + rect.height / 2);

    rawX.set(offsetX * strength);
    rawY.set(offsetY * strength);

    glowX.set(((e.clientX - rect.left) / rect.width) * 100);
    glowY.set(((e.clientY - rect.top) / rect.height) * 100);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div className={cn("inline-flex items-center justify-center p-6", className)}>
      <motion.button
        ref={buttonRef}
        type="button"
        onClick={onClick}
        onPointerEnter={() => setHovered(true)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{ x, y }}
        whileTap={{ scale: 0.96 }}
        className="group relative inline-flex items-center justify-center overflow-hidden rounded-full border border-white/15 bg-zinc-950/90 px-8 py-4 text-sm font-medium tracking-wide text-zinc-50 shadow-[0_14px_40px_-14px_rgba(0,0,0,0.75)] backdrop-blur-xl transition-colors duration-300 hover:border-white/30"
      >
        {/* Cursor-tracking radial glow */}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: radialGlow,
            opacity: hovered ? 1 : 0,
          }}
        />

        {/* Crisp top specular edge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-px opacity-70"
          style={{
            background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
          }}
        />

        {/* Dual-layer parallax label */}
        <motion.span
          style={{ x: textX, y: textY }}
          className="relative z-10 inline-flex items-center gap-2.5"
        >
          <span>{label}</span>
          <ArrowUpRight
            className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            style={{ color: accentColor }}
          />
        </motion.span>
      </motion.button>
    </div>
  );
}
