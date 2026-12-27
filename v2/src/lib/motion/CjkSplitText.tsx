"use client";

import React, { useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { cn } from "@/lib/utils";
import { normalizeMultilineText } from "@/lib/whiteboard/text-utils";
import type { CjkGranularity, CjkSplitMode } from "./types";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface CjkSplitTextProps {
  /** Text content (Chinese, English, or mixed CJK/Latin) */
  text: string;
  /** Semantic HTML tag for the outer element */
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  /** Reveal animation mode */
  mode?: CjkSplitMode;
  /** Intl.Segmenter granularity. Defaults to "grapheme" for char-stagger and "word" otherwise */
  granularity?: CjkGranularity;
  /** BCP-47 locale for Intl.Segmenter. Default: "zh-CN" */
  locale?: string;
  /** Outer wrapper class */
  className?: string;
  /** Inner segment span class */
  segmentClassName?: string;
  /** Animation duration in seconds (ignored for scrub progress) */
  duration?: number;
  /** Stagger interval between segments in seconds */
  stagger?: number;
  /** Initial delay in seconds */
  delay?: number;
  /** GSAP easing string */
  ease?: string;
  /** Trigger reveal via ScrollTrigger when entering viewport */
  scrollTrigger?: boolean;
  /** ScrollTrigger start position */
  scrollStart?: string;
  /** ScrollTrigger end position (used in scroll-scrub mode) */
  scrollEnd?: string;
  /** Increment or change this key to replay the animation cleanly */
  triggerKey?: string | number;
  /** Optional custom highlight color for scroll-scrub mode */
  scrubHighlightColor?: string;
}

interface TextSegment {
  value: string;
  isLineBreak: boolean;
  isWhitespace: boolean;
}

/**
 * Segments Chinese / mixed CJK text using native Intl.Segmenter('zh-CN')
 * with a deterministic fallback so SSR and client hydration stay identical.
 */
export function segmentCjkText(
  text: string,
  granularity: CjkGranularity = "word",
  locale = "zh-CN"
): TextSegment[] {
  if (!text) return [];

  const normalized = normalizeMultilineText(text);
  const lines = normalized.split("\n");
  const result: TextSegment[] = [];

  const hasIntlSegmenter =
    typeof Intl !== "undefined" &&
    typeof (Intl as unknown as { Segmenter?: unknown }).Segmenter === "function";

  const segmenter = hasIntlSegmenter
    ? new Intl.Segmenter(locale, { granularity })
    : null;

  lines.forEach((line, lineIdx) => {
    if (segmenter) {
      for (const part of segmenter.segment(line)) {
        result.push({
          value: part.segment,
          isLineBreak: false,
          isWhitespace: /^\s+$/.test(part.segment),
        });
      }
    } else if (granularity === "grapheme") {
      for (const ch of Array.from(line)) {
        result.push({
          value: ch,
          isLineBreak: false,
          isWhitespace: /^\s+$/.test(ch),
        });
      }
    } else {
      const tokens = line.match(/[A-Za-z0-9_'-]+|\s+|./gu) ?? [];
      for (const token of tokens) {
        result.push({
          value: token,
          isLineBreak: false,
          isWhitespace: /^\s+$/.test(token),
        });
      }
    }

    if (lineIdx < lines.length - 1) {
      result.push({ value: "\n", isLineBreak: true, isWhitespace: false });
    }
  });

  return result;
}

/**
 * CJK-native kinetic typography component.
 * - Waits for `document.fonts.ready` before starting GSAP timelines
 * - Uses browser-native `Intl.Segmenter('zh-CN', { granularity: 'word' | 'grapheme' })`
 * - Uses `@gsap/react` `useGSAP()` so `ctx.revert()` cleanly restores DOM on unmount / route change
 */
export function CjkSplitText({
  text,
  as: Tag = "div",
  mode = "mask-lines",
  granularity,
  locale = "zh-CN",
  className,
  segmentClassName,
  duration = 0.85,
  stagger = 0.04,
  delay = 0,
  ease = "power4.out",
  scrollTrigger,
  scrollStart = "top 85%",
  scrollEnd = "bottom 42%",
  triggerKey,
  scrubHighlightColor,
}: CjkSplitTextProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const resolvedGranularity: CjkGranularity =
    granularity ?? (mode === "char-stagger" ? "grapheme" : "word");
  const useScroll = scrollTrigger ?? mode === "scroll-scrub";

  const segments = useMemo(
    () => segmentCjkText(text, resolvedGranularity, locale),
    [text, resolvedGranularity, locale]
  );

  useGSAP(
    () => {
      const el = containerRef.current;
      if (!el) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const targets = el.querySelectorAll<HTMLElement>("[data-cjk-unit]");
      if (!targets.length) return;

      if (prefersReduced) {
        gsap.set(targets, {
          opacity: 1,
          y: 0,
          yPercent: 0,
          rotateX: 0,
          clearProps: "transform",
        });
        return;
      }

      let cancelled = false;
      let innerCtx: gsap.Context | null = null;

      const runAnimation = () => {
        if (cancelled || !containerRef.current) return;

        innerCtx = gsap.context(() => {
          if (mode === "mask-lines") {
            gsap.fromTo(
              targets,
              { yPercent: 115, opacity: 0 },
              {
                yPercent: 0,
                opacity: 1,
                duration,
                stagger,
                delay,
                ease,
                clearProps: "transform",
                scrollTrigger: useScroll
                  ? {
                      trigger: el,
                      start: scrollStart,
                      once: true,
                    }
                  : undefined,
              }
            );
          } else if (mode === "char-stagger") {
            gsap.fromTo(
              targets,
              { y: 26, opacity: 0, rotateX: -32 },
              {
                y: 0,
                opacity: 1,
                rotateX: 0,
                duration,
                stagger,
                delay,
                ease,
                transformOrigin: "50% 100%",
                clearProps: "transform",
                scrollTrigger: useScroll
                  ? {
                      trigger: el,
                      start: scrollStart,
                      once: true,
                    }
                  : undefined,
              }
            );
          } else if (mode === "scroll-scrub") {
            const toVars: gsap.TweenVars = {
              opacity: 1,
              stagger: Math.max(stagger, 0.03),
              ease: "none",
              scrollTrigger: {
                trigger: el,
                start: scrollStart,
                end: scrollEnd,
                scrub: 0.6,
              },
            };
            if (scrubHighlightColor) {
              toVars.color = scrubHighlightColor;
            }
            gsap.fromTo(targets, { opacity: 0.16 }, toVars);
          }
        }, el);
      };

      const fontsReady =
        typeof document !== "undefined" && document.fonts?.ready
          ? document.fonts.ready
          : Promise.resolve();

      void fontsReady.then(() => {
        runAnimation();
      });

      return () => {
        cancelled = true;
        innerCtx?.revert();
      };
    },
    {
      scope: containerRef,
      dependencies: [
        text,
        mode,
        resolvedGranularity,
        duration,
        stagger,
        delay,
        ease,
        useScroll,
        scrollStart,
        scrollEnd,
        triggerKey,
        scrubHighlightColor,
      ],
      revertOnUpdate: true,
    }
  );

  const setRef = (node: HTMLElement | null) => {
    containerRef.current = node;
  };

  return (
    <Tag
      ref={setRef as React.Ref<never>}
      aria-label={normalizeMultilineText(text)}
      className={cn(
        mode === "char-stagger" && "[perspective:800px]",
        className
      )}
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

        if (mode === "mask-lines") {
          return (
            <span
              key={`seg-${idx}`}
              aria-hidden="true"
              className="inline-block overflow-hidden align-bottom pb-[0.06em] -mb-[0.06em]"
            >
              <span
                data-cjk-unit
                className={cn(
                  "inline-block will-change-transform",
                  segmentClassName
                )}
              >
                {seg.value}
              </span>
            </span>
          );
        }

        return (
          <span
            key={`seg-${idx}`}
            aria-hidden="true"
            data-cjk-unit
            className={cn(
              "inline-block will-change-transform",
              segmentClassName
            )}
          >
            {seg.value}
          </span>
        );
      })}
    </Tag>
  );
}
