"use client";

import React, { useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "motion/react";
import { ArrowRight, Hand } from "lucide-react";
import { cn, assetPath } from "@/lib/utils";

export interface CardStackDeckProps {
  /** Vertical pixel offset between stacked cards */
  cardOffset?: number;
  /** Scale decrement per depth layer */
  scaleStep?: number;
  /** Maximum drag tilt angle in degrees */
  rotationFactor?: number;
  /** Container className */
  className?: string;
}

interface DeckCardSpec {
  id: string;
  indexLabel: string;
  title: string;
  subtitle: string;
  tag: string;
  image: string;
  accent: string;
}

const DECK_CARDS: DeckCardSpec[] = [
  {
    id: "case-01",
    indexLabel: "01 / 04",
    title: "光韵空间 · Lumina Spatial",
    subtitle: "沉浸式建筑光影官网与 WebGL 实时材质展厅",
    tag: "SPATIAL WEB",
    image: assetPath("/assets/templates/agency-case-01.png"),
    accent: "#38BDF8",
  },
  {
    id: "case-02",
    indexLabel: "02 / 04",
    title: "素墨器物 · Monochrome Craft",
    subtitle: "高定视觉编排、流体视差画廊与中文动态字体",
    tag: "EDITORIAL",
    image: assetPath("/assets/templates/agency-case-02.png"),
    accent: "#E2C7B5",
  },
  {
    id: "case-03",
    indexLabel: "03 / 04",
    title: "声场脉冲 · Kinetic Audio",
    subtitle: "声学可视化交互界面与 60FPS 物理微动效",
    tag: "INTERACTIVE",
    image: assetPath("/assets/templates/agency-case-03.png"),
    accent: "#A78BFA",
  },
  {
    id: "case-04",
    indexLabel: "04 / 04",
    title: "星尘航线 · Orbital Archive",
    subtitle: "三维粒子宇宙导航与电影级过场转场系统",
    tag: "3D MOTION",
    image: assetPath("/assets/templates/agency-case-04.png"),
    accent: "#F472B6",
  },
];

interface DraggableTopCardProps {
  card: DeckCardSpec;
  rotationFactor: number;
  onDismiss: (direction: number) => void;
}

function DraggableTopCard({
  card,
  rotationFactor,
  onDismiss,
}: DraggableTopCardProps) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-rotationFactor, 0, rotationFactor]);
  const badgeOpacity = useTransform(x, [-120, -30, 0, 30, 120], [1, 0, 0, 0, 1]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const swipeThreshold = 95;
    const velocityThreshold = 420;
    if (
      Math.abs(info.offset.x) > swipeThreshold ||
      Math.abs(info.velocity.x) > velocityThreshold
    ) {
      onDismiss(info.offset.x >= 0 ? 1 : -1);
    }
  };

  return (
    <motion.div
      style={{ x, y, rotate, zIndex: 40 }}
      drag
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.85}
      onDragEnd={handleDragEnd}
      whileTap={{ cursor: "grabbing", scale: 1.015 }}
      initial={{ scale: 0.94, y: 18, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{
        x: 340,
        opacity: 0,
        rotate: rotationFactor * 1.1,
        scale: 0.92,
        transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
      }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      onClick={() => onDismiss(1)}
      className="absolute inset-0 cursor-grab overflow-hidden rounded-3xl border border-white/15 bg-zinc-900 shadow-[0_28px_70px_-18px_rgba(0,0,0,0.85)] select-none"
    >
      <img
        src={card.image}
        alt={card.title}
        draggable={false}
        className="h-full w-full object-cover transition-transform duration-500"
      />

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

      {/* Swipe badge */}
      <motion.div
        style={{ opacity: badgeOpacity }}
        className="pointer-events-none absolute right-5 top-5 rounded-full border border-white/25 bg-black/65 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-md"
      >
        NEXT CARD →
      </motion.div>

      <div className="pointer-events-none absolute left-5 top-5 flex items-center gap-2">
        <span
          className="rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[10px] font-semibold tracking-[0.18em] text-zinc-100 backdrop-blur-md"
          style={{ borderColor: `${card.accent}55` }}
        >
          {card.tag}
        </span>
        <span className="rounded-full bg-black/45 px-2.5 py-1 font-mono text-[10px] text-zinc-300 backdrop-blur-md">
          {card.indexLabel}
        </span>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-6">
        <h3 className="text-xl font-semibold tracking-tight text-white">
          {card.title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
          {card.subtitle}
        </p>
      </div>
    </motion.div>
  );
}

export function CardStackDeck({
  cardOffset = 14,
  scaleStep = 0.06,
  rotationFactor = 16,
  className,
}: CardStackDeckProps) {
  const [cards, setCards] = useState<DeckCardSpec[]>(DECK_CARDS);

  const cycleTopCard = () => {
    setCards((prev) => {
      if (prev.length <= 1) return prev;
      const [first, ...rest] = prev;
      return [...rest, first];
    });
  };

  return (
    <div
      className={cn(
        "relative flex w-full flex-col items-center justify-center gap-7 px-6 py-10",
        className
      )}
    >
      <div
        className="relative h-[340px] w-full max-w-[340px] sm:h-[370px] sm:max-w-[380px]"
        style={{ perspective: "1100px" }}
      >
        <AnimatePresence mode="popLayout">
          {cards.map((card, index) => {
            const isTop = index === 0;
            if (isTop) {
              return (
                <DraggableTopCard
                  key={card.id}
                  card={card}
                  rotationFactor={rotationFactor}
                  onDismiss={cycleTopCard}
                />
              );
            }

            const depthScale = Math.max(0.7, 1 - index * scaleStep);
            const depthY = index * cardOffset;
            const depthRotate = (index % 2 === 0 ? 1 : -1) * Math.min(index * 1.8, 5);
            const depthOpacity = Math.max(0.35, 1 - index * 0.18);

            return (
              <motion.div
                key={card.id}
                style={{ zIndex: 40 - index }}
                animate={{
                  scale: depthScale,
                  y: depthY,
                  rotate: depthRotate,
                  opacity: depthOpacity,
                }}
                transition={{ type: "spring", stiffness: 280, damping: 26 }}
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl border border-white/12 bg-zinc-900 shadow-2xl"
              >
                <img
                  src={card.image}
                  alt={card.title}
                  draggable={false}
                  className="h-full w-full object-cover brightness-75"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <div className="flex items-center gap-4 pt-4">
        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
          <Hand className="h-3.5 w-3.5 text-zinc-300" />
          <span>拖拽或点击顶部卡片切牌</span>
        </span>
        <button
          type="button"
          onClick={cycleTopCard}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-zinc-100 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/[0.1] active:scale-95"
        >
          <span>下一张</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
