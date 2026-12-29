"use client";

import React, { useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  Compass,
  Cpu,
  Layers,
  Sliders,
  Sparkles,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface InteractiveDockProps {
  /** Resting icon button size in pixels */
  baseSize?: number;
  /** Peak magnified icon size in pixels */
  magnification?: number;
  /** Cursor influence radius in pixels */
  distance?: number;
  /** Container className */
  className?: string;
}

interface DockItemSpec {
  id: string;
  label: string;
  icon: LucideIcon;
  accent: string;
}

const DOCK_ITEMS: DockItemSpec[] = [
  { id: "shader", label: "着色器工坊", icon: Sparkles, accent: "#38BDF8" },
  { id: "layers", label: "图层编排", icon: Layers, accent: "#818CF8" },
  { id: "engine", label: "GPU 内核", icon: Cpu, accent: "#34D399" },
  { id: "explore", label: "案例灵感", icon: Compass, accent: "#F472B6" },
  { id: "code", label: "源码导出", icon: Terminal, accent: "#FBBF24" },
  { id: "params", label: "物理参数", icon: Sliders, accent: "#A78BFA" },
];

interface DockIconProps {
  item: DockItemSpec;
  mouseX: MotionValue<number>;
  baseSize: number;
  magnification: number;
  distance: number;
  active: boolean;
  onSelect: () => void;
}

function DockIcon({
  item,
  mouseX,
  baseSize,
  magnification,
  distance,
  active,
  onSelect,
}: DockIconProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [hovered, setHovered] = useState(false);

  const distanceFromMouse = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect();
    if (!bounds) return Infinity;
    return val - (bounds.left + bounds.width / 2);
  });

  const targetSize = useTransform(
    distanceFromMouse,
    [-distance, 0, distance],
    [baseSize, magnification, baseSize]
  );

  const size = useSpring(targetSize, {
    mass: 0.14,
    stiffness: 220,
    damping: 16,
  });

  const Icon = item.icon;

  return (
    <div className="relative flex flex-col items-center">
      {hovered && (
        <motion.div
          initial={{ opacity: 0, y: 6, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.14 }}
          className="pointer-events-none absolute -top-10 whitespace-nowrap rounded-lg border border-white/15 bg-zinc-900/95 px-2.5 py-1 text-[11px] font-medium text-zinc-100 shadow-lg backdrop-blur-md"
        >
          {item.label}
        </motion.div>
      )}

      <motion.button
        ref={ref}
        type="button"
        onClick={onSelect}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        style={{ width: size, height: size }}
        whileTap={{ scale: 0.92 }}
        aria-label={item.label}
        className="relative flex items-center justify-center rounded-2xl border border-white/15 bg-gradient-to-b from-white/[0.12] to-white/[0.03] text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_24px_-8px_rgba(0,0,0,0.65)] backdrop-blur-md transition-colors hover:border-white/30"
      >
        <Icon
          className="h-[46%] w-[46%] transition-transform"
          style={{ color: active || hovered ? item.accent : "#E4E4E7" }}
        />
      </motion.button>

      <span
        aria-hidden="true"
        className="mt-1.5 h-1 w-1 rounded-full transition-opacity duration-200"
        style={{
          backgroundColor: item.accent,
          opacity: active ? 1 : 0,
          boxShadow: active ? `0 0 8px ${item.accent}` : "none",
        }}
      />
    </div>
  );
}

export function InteractiveDock({
  baseSize = 48,
  magnification = 78,
  distance = 150,
  className,
}: InteractiveDockProps) {
  const mouseX = useMotionValue(Infinity);
  const [activeId, setActiveId] = useState<string>("shader");

  return (
    <div
      className={cn(
        "flex w-full items-end justify-center px-4 pb-6 pt-16",
        className
      )}
    >
      <motion.div
        onMouseMove={(e) => mouseX.set(e.clientX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="flex items-end gap-3 rounded-3xl border border-white/15 bg-zinc-950/75 px-4 pb-2.5 pt-3 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
        style={{ minHeight: `${baseSize + 24}px` }}
      >
        {DOCK_ITEMS.map((item) => (
          <DockIcon
            key={item.id}
            item={item}
            mouseX={mouseX}
            baseSize={baseSize}
            magnification={magnification}
            distance={distance}
            active={activeId === item.id}
            onSelect={() => setActiveId(item.id)}
          />
        ))}
      </motion.div>
    </div>
  );
}
