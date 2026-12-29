"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ScrambleDecodeTextProps {
  /** Target headline text (supports Chinese + alphanumeric) */
  text?: string;
  /** Decode speed multiplier (higher = faster lock-in) */
  speed?: number;
  /** Accent highlight color for scrambling glyphs (hex) */
  accentColor?: string;
  /** Replay scramble decode on pointer hover */
  triggerOnHover?: boolean;
  /** Container className */
  className?: string;
}

const CJK_GLYPHS = "量子矩阵光场重构声纹脉冲序列协议域核帧率流态熵变";
const LATIN_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>ΔΣΩ";
const CJK_REGEX = /[\u3400-\u9FFF\uF900-\uFAFF]/;
const WHITESPACE_REGEX = /^\s+$/;

function segmentGraphemes(input: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter("zh-CN", { granularity: "grapheme" });
    return Array.from(segmenter.segment(input), (item) => item.segment);
  }
  return Array.from(input);
}

function pickScrambleGlyph(char: string, seed: number): string {
  if (WHITESPACE_REGEX.test(char)) return char;
  const pool = CJK_REGEX.test(char) ? CJK_GLYPHS : LATIN_GLYPHS;
  const idx = Math.abs(seed) % pool.length;
  return pool[idx] ?? "#";
}

export function ScrambleDecodeText({
  text = "矩阵解码 · QUANTUM MOTION 2026",
  speed = 1,
  accentColor = "#38BDF8",
  triggerOnHover = true,
  className,
}: ScrambleDecodeTextProps) {
  const graphemes = useMemo(() => segmentGraphemes(text), [text]);
  const [rendered, setRendered] = useState<string[]>(graphemes);
  const [lockedCount, setLockedCount] = useState<number>(graphemes.length);
  const [isDecoding, setIsDecoding] = useState<boolean>(false);
  const rafRef = useRef<number | null>(null);

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const runDecode = useCallback(() => {
    stopAnimation();

    if (graphemes.length === 0) {
      setRendered([]);
      setLockedCount(0);
      setIsDecoding(false);
      return;
    }

    const safeSpeed = Math.max(speed, 0.25);
    // Total duration scales gently with character count & speed
    const totalMs = Math.max(360, (graphemes.length * 46) / safeSpeed);
    const startTs = performance.now();
    let frameTick = 0;

    setIsDecoding(true);

    const step = (now: number) => {
      const elapsed = now - startTs;
      const progress = Math.min(elapsed / totalMs, 1);
      // Ease-out progress so trailing characters snap cleanly
      const eased = 1 - Math.pow(1 - progress, 1.65);
      const locked = Math.floor(eased * graphemes.length);
      frameTick += 1;

      const nextChars = graphemes.map((char, idx) => {
        if (idx < locked || WHITESPACE_REGEX.test(char)) {
          return char;
        }
        // Only scramble characters within an active frontier window
        const frontier = Math.max(4, Math.ceil(graphemes.length * 0.45));
        if (idx > locked + frontier) {
          return CJK_REGEX.test(char) ? "·" : "_";
        }
        return pickScrambleGlyph(char, frameTick * 7 + idx * 13);
      });

      setRendered(nextChars);
      setLockedCount(locked);

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        setRendered(graphemes);
        setLockedCount(graphemes.length);
        setIsDecoding(false);
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [graphemes, speed, stopAnimation]);

  useEffect(() => {
    runDecode();
    return stopAnimation;
  }, [runDecode, stopAnimation]);

  const progressPct =
    graphemes.length > 0 ? Math.round((lockedCount / graphemes.length) * 100) : 100;

  return (
    <div
      className={cn(
        "relative flex w-full flex-col items-start justify-center gap-6 px-6 py-10 md:px-10",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.22em] text-zinc-400">
        <span
          className="inline-flex h-2 w-2 rounded-full transition-shadow"
          style={{
            backgroundColor: accentColor,
            boxShadow: isDecoding ? `0 0 12px ${accentColor}` : "none",
          }}
        />
        <span className="inline-flex items-center gap-1.5">
          <Terminal className="h-3.5 w-3.5" style={{ color: accentColor }} />
          CIPHER DECODE · {progressPct}%
        </span>
        {triggerOnHover && (
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] tracking-[0.14em] text-zinc-400">
            HOVER OR CLICK
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={runDecode}
        onMouseEnter={() => {
          if (triggerOnHover) runDecode();
        }}
        className="group relative w-full cursor-pointer text-left focus:outline-none"
        aria-label="点击重新触发解码动效"
      >
        <div className="font-mono text-2xl font-semibold leading-[1.35] tracking-[0.02em] text-zinc-50 sm:text-4xl md:text-[42px]">
          {rendered.map((char, idx) => {
            const isLocked = idx < lockedCount;
            const isFrontier = !isLocked && idx <= lockedCount + 2;
            return (
              <span
                key={`${idx}-${graphemes[idx] ?? ""}`}
                className="inline-block transition-colors duration-150"
                style={{
                  color: isLocked
                    ? "#F8FAFC"
                    : isFrontier
                      ? accentColor
                      : `${accentColor}88`,
                  textShadow: isFrontier ? `0 0 16px ${accentColor}99` : "none",
                }}
              >
                {char === " " ? "\u00A0" : char}
              </span>
            );
          })}
        </div>

        <div className="mt-4 h-[2px] w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{
              width: `${progressPct}%`,
              backgroundColor: accentColor,
              boxShadow: `0 0 12px ${accentColor}`,
            }}
          />
        </div>
      </button>

      <button
        type="button"
        onClick={runDecode}
        className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/[0.1] active:scale-95"
      >
        <RotateCcw className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-rotate-180" />
        <span>重播矩阵解码</span>
      </button>
    </div>
  );
}
