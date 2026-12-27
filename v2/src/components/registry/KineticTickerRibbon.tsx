"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface KineticTickerRibbonProps {
  /** Curated kinetic badge keywords (accepts string array or separator-delimited string) */
  items?: string[] | string;
  /** Primary accent glow & badge highlight color (hex) */
  accentColor?: string;
  /** Base horizontal scrolling speed in px/s */
  speed?: number;
  /** Apply editorial diagonal tilt to the dual-track ribbon stage */
  tilted?: boolean;
  /** Container className */
  className?: string;
}

const DEFAULT_ITEMS: string[] = [
  "光学折射引擎",
  "长虹玻璃质感",
  "四色流体渐变",
  "物理弹簧阻尼",
  "中文动能排版",
  "微交互声效",
  "点阵半调光场",
  "空间叙事节奏",
];

function normalizeItems(items?: string[] | string): string[] {
  if (Array.isArray(items)) {
    const cleaned = items.map((item) => item.trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : DEFAULT_ITEMS;
  }
  if (typeof items === "string" && items.trim().length > 0) {
    const parts = items
      .split(/[·,|，、/]/)
      .map((item) => item.trim())
      .filter(Boolean);
    return parts.length > 0 ? parts : DEFAULT_ITEMS;
  }
  return DEFAULT_ITEMS;
}

export function KineticTickerRibbon({
  items = DEFAULT_ITEMS,
  accentColor = "#38BDF8",
  speed = 28,
  tilted = true,
  className,
}: KineticTickerRibbonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const topTrackRef = useRef<HTMLDivElement | null>(null);
  const bottomTrackRef = useRef<HTMLDivElement | null>(null);
  const topSegmentRef = useRef<HTMLDivElement | null>(null);
  const bottomSegmentRef = useRef<HTMLDivElement | null>(null);

  const [hoveredTrack, setHoveredTrack] = useState<"top" | "bottom" | null>(null);
  const hoveredTrackRef = useRef<"top" | "bottom" | null>(null);
  hoveredTrackRef.current = hoveredTrack;

  const speedRef = useRef(speed);
  speedRef.current = speed;

  const normalizedItems = useMemo(() => normalizeItems(items), [items]);
  const reversedItems = useMemo(
    () => [...normalizedItems].reverse(),
    [normalizedItems]
  );

  useEffect(() => {
    const container = containerRef.current;
    const topTrack = topTrackRef.current;
    const bottomTrack = bottomTrackRef.current;
    const topSegment = topSegmentRef.current;
    const bottomSegment = bottomSegmentRef.current;
    if (!container || !topTrack || !bottomTrack || !topSegment || !bottomSegment) {
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let topX = 0;
    let bottomX = -(bottomSegment.offsetWidth || 320) * 0.5;
    let topRate = 1;
    let bottomRate = 1;
    let wheelBoost = 0;

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 1) {
        wheelBoost = Math.max(-180, Math.min(180, wheelBoost + e.deltaY * 0.65));
      }
    };

    container.addEventListener("wheel", handleWheel, { passive: true });

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.max(0, Math.min((now - lastTs) / 1000, 0.05));
      lastTs = now;

      const basePxPerSec = Math.max(8, speedRef.current) * 1.9;
      wheelBoost *= Math.pow(0.06, dt);

      // Smooth hover deceleration (eases down to 0.2x when hovered)
      const targetTopRate = hoveredTrackRef.current === "top" ? 0.2 : 1;
      const targetBottomRate = hoveredTrackRef.current === "bottom" ? 0.2 : 1;
      const ease = 1 - Math.exp(-8 * dt);
      topRate += (targetTopRate - topRate) * ease;
      bottomRate += (targetBottomRate - bottomRate) * ease;

      const topLoop = topSegment.offsetWidth || 1;
      const bottomLoop = bottomSegment.offsetWidth || 1;

      const topVel = (basePxPerSec + Math.abs(wheelBoost) * 0.55) * topRate;
      const bottomVel = (basePxPerSec * 0.88 + Math.abs(wheelBoost) * 0.55) * bottomRate;

      // Top track scrolls left, bottom track counter-scrolls right
      topX -= topVel * dt;
      if (topX <= -topLoop) {
        topX += topLoop;
      } else if (topX > 0) {
        topX -= topLoop;
      }

      bottomX += bottomVel * dt;
      if (bottomX >= 0) {
        bottomX -= bottomLoop;
      } else if (bottomX < -bottomLoop) {
        bottomX += bottomLoop;
      }

      topTrack.style.transform = `translate3d(${topX.toFixed(2)}px, 0, 0)`;
      bottomTrack.style.transform = `translate3d(${bottomX.toFixed(2)}px, 0, 0)`;
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      container.removeEventListener("wheel", handleWheel);
    };
  }, [normalizedItems]);

  const renderPrimaryStrip = (prefix: string) => (
    <div className="flex shrink-0 items-center gap-3.5 pr-3.5">
      {normalizedItems.map((label, idx) => (
        <div
          key={`${prefix}-${idx}`}
          className="group inline-flex items-center gap-3 rounded-full border border-white/12 bg-zinc-900/85 px-5 py-2.5 shadow-[0_6px_24px_rgba(0,0,0,0.32)] backdrop-blur-md transition-colors duration-300 hover:border-white/30 hover:bg-zinc-800/90"
        >
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full transition-transform duration-300 group-hover:scale-125"
            style={{
              backgroundColor: accentColor,
              boxShadow: `0 0 12px ${accentColor}`,
            }}
          />
          <span className="font-mono text-[11px] tracking-widest text-zinc-400">
            {String(idx + 1).padStart(2, "0")}
          </span>
          <span className="whitespace-nowrap text-sm font-medium tracking-wide text-zinc-100 sm:text-base">
            {label}
          </span>
        </div>
      ))}
    </div>
  );

  const renderSecondaryStrip = (prefix: string) => (
    <div className="flex shrink-0 items-center gap-4 pr-4">
      {reversedItems.map((label, idx) => {
        const isHighlighted = idx % 3 === 0;
        return (
          <React.Fragment key={`${prefix}-${idx}`}>
            <div
              className={cn(
                "inline-flex items-center gap-2.5 rounded-full border px-5 py-2.5 transition-colors duration-300",
                isHighlighted
                  ? "border-transparent text-zinc-950 shadow-lg"
                  : "border-zinc-200/15 bg-white/[0.04] text-zinc-200 hover:border-white/30 hover:bg-white/[0.08]"
              )}
              style={
                isHighlighted
                  ? {
                      backgroundColor: accentColor,
                      boxShadow: `0 8px 28px ${accentColor}44`,
                    }
                  : undefined
              }
            >
              <span className="whitespace-nowrap text-sm font-semibold tracking-wider sm:text-base">
                {label}
              </span>
            </div>
            <span
              aria-hidden="true"
              className="text-xs opacity-60"
              style={{ color: accentColor }}
            >
              ✦
            </span>
          </React.Fragment>
        );
      })}
    </div>
  );

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex min-h-[260px] w-full select-none flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#090B12] py-12",
        className
      )}
    >
      {/* Subtle radial studio spotlight behind the dual tracks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: `radial-gradient(ellipse 60% 55% at 50% 50%, ${accentColor}26, transparent 72%)`,
        }}
      />

      <div
        className={cn(
          "relative flex w-[112%] flex-col gap-4 transition-transform duration-500 ease-out",
          tilted ? "-rotate-2" : "rotate-0"
        )}
        style={{
          maskImage:
            "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
        }}
      >
        {/* Upper track: scrolls left, smoothly decelerates on hover */}
        <div
          onPointerEnter={() => setHoveredTrack("top")}
          onPointerLeave={() => setHoveredTrack(null)}
          className="w-full overflow-hidden py-1"
        >
          <div
            ref={topTrackRef}
            className="flex w-max items-center will-change-transform"
          >
            <div ref={topSegmentRef} className="flex shrink-0 items-center">
              {renderPrimaryStrip("top-a")}
              {renderPrimaryStrip("top-b")}
            </div>
            <div aria-hidden="true" className="flex shrink-0 items-center">
              {renderPrimaryStrip("top-c")}
              {renderPrimaryStrip("top-d")}
            </div>
          </div>
        </div>

        {/* Lower track: counter-scrolls right, smoothly decelerates on hover */}
        <div
          onPointerEnter={() => setHoveredTrack("bottom")}
          onPointerLeave={() => setHoveredTrack(null)}
          className="w-full overflow-hidden py-1"
        >
          <div
            ref={bottomTrackRef}
            className="flex w-max items-center will-change-transform"
          >
            <div ref={bottomSegmentRef} className="flex shrink-0 items-center">
              {renderSecondaryStrip("bot-a")}
              {renderSecondaryStrip("bot-b")}
            </div>
            <div aria-hidden="true" className="flex shrink-0 items-center">
              {renderSecondaryStrip("bot-c")}
              {renderSecondaryStrip("bot-d")}
            </div>
          </div>
        </div>
      </div>

      <div className="pointer-events-none relative mt-6 flex items-center gap-2 text-[11px] tracking-widest text-zinc-500">
        <span
          className="inline-block h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: accentColor }}
        />
        <span>悬停任意轨道平滑减速 · 滚轮触发速度响应</span>
      </div>
    </div>
  );
}
