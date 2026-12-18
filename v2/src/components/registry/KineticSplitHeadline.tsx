"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { CjkSplitText } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface KineticSplitHeadlineProps {
  /** Headline text (supports Chinese, English, and multi-line breaks) */
  text?: string;
  /** CJK split animation mode */
  mode?: "mask-lines" | "char-stagger";
  /** Speed multiplier (higher = snappier reveal) */
  speed?: number;
  /** Stagger interval between words or graphemes (seconds) */
  stagger?: number;
  /** Text color (hex) */
  color?: string;
  /** Show built-in replay button (ideal for Motion Lab previews) */
  showReplay?: boolean;
  /** Trigger on scroll into view instead of immediately on mount */
  scrollTrigger?: boolean;
  /** Container className */
  className?: string;
}

export function KineticSplitHeadline({
  text = "以流体动效，重塑中文数字叙事",
  mode = "mask-lines",
  speed = 1,
  stagger = 0.045,
  color = "#F8FAFC",
  showReplay = true,
  scrollTrigger = false,
  className,
}: KineticSplitHeadlineProps) {
  const [replayCount, setReplayCount] = useState(0);
  const safeSpeed = Math.max(speed, 0.2);
  const duration = Number((0.88 / safeSpeed).toFixed(3));

  return (
    <div
      className={cn(
        "relative flex w-full flex-col items-start justify-center gap-6 px-6 py-10 md:px-10",
        className
      )}
    >
      <div className="flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.22em] text-zinc-400">
        <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
        <span>
          CJK NATIVE SPLIT · {mode === "mask-lines" ? "MASK LINES" : "CHAR STAGGER"}
        </span>
      </div>

      <div style={{ color }} className="w-full">
        <CjkSplitText
          text={text}
          as="h2"
          mode={mode}
          duration={duration}
          stagger={stagger}
          scrollTrigger={scrollTrigger}
          triggerKey={`${replayCount}-${mode}-${speed}-${stagger}`}
          className="text-3xl font-semibold leading-[1.22] tracking-[-0.025em] sm:text-4xl md:text-5xl"
        />
      </div>

      {showReplay && (
        <button
          type="button"
          onClick={() => setReplayCount((c) => c + 1)}
          className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/[0.1] active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-rotate-180" />
          <span>重播入场动效</span>
        </button>
      )}
    </div>
  );
}
