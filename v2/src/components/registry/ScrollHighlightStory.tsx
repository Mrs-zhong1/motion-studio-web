"use client";

import React, { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { segmentCjkText } from "@/lib/motion";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface ScrollHighlightStoryProps {
  /** Chinese or mixed-language manifesto copy */
  text?: string;
  /** Highlight accent color for active words & progress indicator (hex) */
  accentColor?: string;
  /**
   * Optional manual scrub progress override (0..1) for Motion Lab preview sliders.
   * Omit (undefined) to bind automatically to live page scroll via GSAP ScrollTrigger.
   */
  progress?: number;
  /** ScrollTrigger start position when in live scroll mode */
  scrollStart?: string;
  /** ScrollTrigger end position when in live scroll mode */
  scrollEnd?: string;
  /** Container className */
  className?: string;
}

export function ScrollHighlightStory({
  text = "好的动效从不喧宾夺主。它像呼吸一样自然，在每一次滚动与停顿之间，引导视线、建立秩序、赋予界面真实的物理重量与情绪温度。",
  accentColor = "#38BDF8",
  progress,
  scrollStart = "top 80%",
  scrollEnd = "bottom 35%",
  className,
}: ScrollHighlightStoryProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const isControlled = typeof progress === "number" && !Number.isNaN(progress);
  const clampedProgress = isControlled
    ? Math.min(Math.max(progress, 0), 1)
    : 0;

  const segments = useMemo(() => segmentCjkText(text, "word", "zh-CN"), [text]);

  useGSAP(
    () => {
      const el = containerRef.current;
      if (!el) return;

      const words = el.querySelectorAll<HTMLElement>("[data-story-word]");
      if (!words.length) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced) {
        gsap.set(words, { opacity: 1, color: "#F8FAFC" });
        timelineRef.current = null;
        return;
      }

      gsap.set(words, {
        opacity: 0.18,
        color: "#94A3B8",
      });

      const tl = gsap.timeline({
        paused: isControlled,
        scrollTrigger: isControlled
          ? undefined
          : {
              trigger: el,
              start: scrollStart,
              end: scrollEnd,
              scrub: 0.65,
            },
      });

      tl.to(words, {
        opacity: 1,
        color: "#F8FAFC",
        textShadow: `0 0 24px ${accentColor}55`,
        stagger: 0.08,
        duration: 0.45,
        ease: "power2.out",
      });

      timelineRef.current = tl;

      if (isControlled) {
        tl.progress(clampedProgress);
      }

      return () => {
        timelineRef.current = null;
      };
    },
    {
      scope: containerRef,
      dependencies: [text, accentColor, isControlled, scrollStart, scrollEnd],
      revertOnUpdate: true,
    }
  );

  useEffect(() => {
    if (isControlled && timelineRef.current) {
      timelineRef.current.progress(clampedProgress);
    }
  }, [isControlled, clampedProgress]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex w-full flex-col justify-center gap-6 px-6 py-10 md:px-10",
        className
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-zinc-400">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: accentColor }}
          />
          <span>
            {isControlled ? "PROGRESS SCRUB PREVIEW" : "SCROLL-DRIVEN STORY"}
          </span>
        </div>
        {isControlled && (
          <span
            className="font-mono text-xs font-medium"
            style={{ color: accentColor }}
          >
            {Math.round(clampedProgress * 100)}%
          </span>
        )}
      </div>

      <p
        aria-label={text}
        className="text-2xl font-medium leading-[1.65] tracking-[-0.015em] sm:text-3xl md:text-[2.1rem]"
      >
        {segments.map((seg, idx) => {
          if (seg.isLineBreak) {
            return <br key={`br-${idx}`} aria-hidden="true" />;
          }
          if (seg.isWhitespace) {
            return (
              <span key={`ws-${idx}`} aria-hidden="true" className="whitespace-pre">
                {seg.value}
              </span>
            );
          }
          return (
            <span
              key={`word-${idx}`}
              data-story-word
              aria-hidden="true"
              className="inline-block will-change-[opacity,color]"
            >
              {seg.value}
            </span>
          );
        })}
      </p>

      {isControlled && (
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-[width] duration-75"
            style={{
              width: `${Math.round(clampedProgress * 100)}%`,
              background: `linear-gradient(90deg, ${accentColor}, #F8FAFC)`,
            }}
          />
        </div>
      )}
    </div>
  );
}
