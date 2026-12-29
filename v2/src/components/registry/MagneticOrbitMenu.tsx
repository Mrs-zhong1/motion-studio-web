"use client";

import React, { useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
} from "motion/react";
import {
  AudioLines,
  Compass,
  Layers,
  Orbit,
  Sparkles,
  Type,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface MagneticOrbitMenuProps {
  /** Radial orbit distance in pixels (84..156) */
  orbitRadius?: number;
  /** Pointer magnetic pull strength on orbital nodes (0.1..0.75) */
  magnetStrength?: number;
  /** Orbital highlight & active glow pill color (hex) */
  accentColor?: string;
  /** Start with orbital ring expanded */
  defaultOpen?: boolean;
  /** Container className */
  className?: string;
}

interface OrbitActionItem {
  id: string;
  label: string;
  detail: string;
  Icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}

const ORBIT_ITEMS: OrbitActionItem[] = [
  { id: "optics", label: "光学", detail: "折射着色器", Icon: Sparkles },
  { id: "physics", label: "物理", detail: "弹簧场域", Icon: Orbit },
  { id: "type", label: "排版", detail: "动能字效", Icon: Type },
  { id: "audio", label: "声景", detail: "微交互音频", Icon: AudioLines },
  { id: "layers", label: "空间", detail: "景深层次", Icon: Layers },
  { id: "compass", label: "导出", detail: "代码交付", Icon: Compass },
];

interface OrbitNodeButtonProps {
  item: OrbitActionItem;
  index: number;
  total: number;
  radius: number;
  isOpen: boolean;
  isActive: boolean;
  magnetStrength: number;
  accentColor: string;
  onSelect: () => void;
}

function OrbitNodeButton({
  item,
  index,
  total,
  radius,
  isOpen,
  isActive,
  magnetStrength,
  accentColor,
  onSelect,
}: OrbitNodeButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const pullX = useMotionValue(0);
  const pullY = useMotionValue(0);

  const springX = useSpring(pullX, { stiffness: 300, damping: 20, mass: 0.45 });
  const springY = useSpring(pullY, { stiffness: 300, damping: 20, mass: 0.45 });

  const angleRad = ((index / total) * Math.PI * 2) - Math.PI / 2;
  const baseX = Math.cos(angleRad) * radius;
  const baseY = Math.sin(angleRad) * radius;

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    pullX.set(dx * magnetStrength);
    pullY.set(dy * magnetStrength);
  };

  const handlePointerLeave = () => {
    pullX.set(0);
    pullY.set(0);
  };

  const { Icon } = item;

  return (
    <motion.div
      initial={false}
      animate={{
        x: isOpen ? baseX : 0,
        y: isOpen ? baseY : 0,
        scale: isOpen ? 1 : 0.35,
        opacity: isOpen ? 1 : 0,
      }}
      transition={{
        type: "spring",
        stiffness: 260,
        damping: 22,
        delay: isOpen ? index * 0.035 : (total - index) * 0.02,
      }}
      className="absolute left-1/2 top-1/2 z-20 -ml-7 -mt-7"
      style={{ pointerEvents: isOpen ? "auto" : "none" }}
    >
      <motion.button
        ref={btnRef}
        type="button"
        onClick={onSelect}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{ x: springX, y: springY }}
        whileHover={{ scale: 1.12 }}
        whileTap={{ scale: 0.94 }}
        aria-pressed={isActive}
        aria-label={`${item.label} - ${item.detail}`}
        className="group relative flex h-14 w-14 flex-col items-center justify-center rounded-full border bg-zinc-950/90 text-zinc-200 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.85)] backdrop-blur-xl transition-colors"
      >
        {/* Active glowing pill ring */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px rounded-full transition-opacity duration-300"
          style={{
            border: `1.5px solid ${isActive ? accentColor : "rgba(255,255,255,0.16)"}`,
            boxShadow: isActive ? `0 0 22px ${accentColor}77, inset 0 0 14px ${accentColor}33` : "none",
          }}
        />
        <Icon
          className="h-4 w-4 transition-colors duration-200"
          style={{ color: isActive ? accentColor : "#E4E4E7" }}
        />
        <span className="mt-0.5 text-[10px] font-medium tracking-wide text-zinc-300">
          {item.label}
        </span>
      </motion.button>
    </motion.div>
  );
}

export function MagneticOrbitMenu({
  orbitRadius = 118,
  magnetStrength = 0.38,
  accentColor = "#38BDF8",
  defaultOpen = true,
  className,
}: MagneticOrbitMenuProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [activeId, setActiveId] = useState<string>(ORBIT_ITEMS[0].id);

  const activeIndex = Math.max(
    0,
    ORBIT_ITEMS.findIndex((item) => item.id === activeId)
  );
  const activeItem = ORBIT_ITEMS[activeIndex] ?? ORBIT_ITEMS[0];
  const activeAngleDeg = (activeIndex / ORBIT_ITEMS.length) * 360 - 90;
  const stageSize = Math.max(260, orbitRadius * 2 + 104);

  return (
    <div
      className={cn(
        "relative flex w-full flex-col items-center justify-center gap-5 px-6 py-8",
        className
      )}
    >
      {/* Active orbital telemetry pill */}
      <div className="inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-zinc-950/80 px-4 py-1.5 text-xs text-zinc-200 backdrop-blur-xl">
        <span
          className="h-2 w-2 rounded-full"
          style={{
            backgroundColor: accentColor,
            boxShadow: `0 0 12px ${accentColor}`,
          }}
        />
        <span className="font-medium text-white">{activeItem.label}</span>
        <span className="text-zinc-500">·</span>
        <span className="text-zinc-400">{activeItem.detail}</span>
      </div>

      {/* Radial Orbit Arena */}
      <div
        className="relative flex items-center justify-center"
        style={{ width: stageSize, height: stageSize }}
      >
        {/* Outer dashed precision orbit ring */}
        <motion.div
          aria-hidden="true"
          animate={{
            scale: isOpen ? 1 : 0.45,
            opacity: isOpen ? 1 : 0,
            rotate: isOpen ? 360 : 0,
          }}
          transition={{
            scale: { type: "spring", stiffness: 220, damping: 24 },
            opacity: { duration: 0.25 },
            rotate: { duration: 48, ease: "linear", repeat: Infinity },
          }}
          className="pointer-events-none absolute rounded-full border border-dashed border-white/15"
          style={{
            width: orbitRadius * 2,
            height: orbitRadius * 2,
          }}
        />

        {/* Rotating radial active highlight beam */}
        <motion.div
          aria-hidden="true"
          animate={{
            rotate: activeAngleDeg,
            opacity: isOpen ? 1 : 0,
            scale: isOpen ? 1 : 0.4,
          }}
          transition={{ type: "spring", stiffness: 240, damping: 24 }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-px origin-left"
          style={{
            width: orbitRadius,
            background: `linear-gradient(90deg, ${accentColor}11, ${accentColor})`,
            boxShadow: `0 0 12px ${accentColor}`,
          }}
        />

        {/* Orbital magnetic action nodes */}
        {ORBIT_ITEMS.map((item, idx) => (
          <OrbitNodeButton
            key={item.id}
            item={item}
            index={idx}
            total={ORBIT_ITEMS.length}
            radius={orbitRadius}
            isOpen={isOpen}
            isActive={item.id === activeId}
            magnetStrength={magnetStrength}
            accentColor={accentColor}
            onSelect={() => setActiveId(item.id)}
          />
        ))}

        {/* Central glass core toggle button */}
        <motion.button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          aria-expanded={isOpen}
          aria-label={isOpen ? "收起星轨菜单" : "展开星轨菜单"}
          className="relative z-30 flex h-20 w-20 flex-col items-center justify-center rounded-full border border-white/20 bg-zinc-950/95 text-white shadow-[0_18px_48px_-12px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
          style={{
            boxShadow: `0 0 32px -6px ${accentColor}66`,
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-full opacity-40"
            style={{
              background: `radial-gradient(circle at 35% 30%, ${accentColor}88, transparent 68%)`,
            }}
          />
          {isOpen ? (
            <X className="relative z-10 h-5 w-5" style={{ color: accentColor }} />
          ) : (
            <Orbit className="relative z-10 h-5 w-5" style={{ color: accentColor }} />
          )}
          <span className="relative z-10 mt-1 text-[10px] font-medium tracking-[0.12em] text-zinc-300">
            {isOpen ? "收起星轨" : "展开星轨"}
          </span>
        </motion.button>
      </div>
    </div>
  );
}
