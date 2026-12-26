"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, assetPath } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface HorizontalPinGalleryItem {
  id: string;
  index: string;
  title: string;
  category: string;
  image: string;
}

export interface HorizontalPinGalleryProps {
  /** 'preview' enables drag/scroll inside bounded stage; 'pin' enables full-page GSAP ScrollTrigger pin */
  mode?: "preview" | "pin";
  /** Horizontal gap between cards in pixels */
  gap?: number;
  /** Inner image parallax shift percentage */
  parallaxStrength?: number;
  /** Optional custom gallery items */
  items?: HorizontalPinGalleryItem[];
  /** Container className */
  className?: string;
}

const DEFAULT_ITEMS: HorizontalPinGalleryItem[] = [
  {
    id: "case-01",
    index: "01",
    title: "光韵数字建筑展厅",
    category: "SPATIAL WEBGL · 2026",
    image: assetPath("/assets/templates/agency-case-01.png"),
  },
  {
    id: "case-02",
    index: "02",
    title: "极光流体品牌重塑",
    category: "MOTION IDENTITY · 2026",
    image: assetPath("/assets/templates/agency-case-02.png"),
  },
  {
    id: "case-03",
    index: "03",
    title: "未来智造交互系统",
    category: "DESIGN SYSTEM · 2026",
    image: assetPath("/assets/templates/agency-case-03.png"),
  },
  {
    id: "case-04",
    index: "04",
    title: "声景视觉叙事剧场",
    category: "EDITORIAL FILM · 2026",
    image: assetPath("/assets/templates/agency-case-04.png"),
  },
];

export function HorizontalPinGallery({
  mode = "preview",
  gap = 24,
  parallaxStrength = 18,
  items = DEFAULT_ITEMS,
  className,
}: HorizontalPinGalleryProps) {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [scrollRatio, setScrollRatio] = useState(0);

  // Pin mode: GSAP ScrollTrigger horizontal pin + image parallax
  useGSAP(
    () => {
      if (mode !== "pin") return;
      const section = sectionRef.current;
      const track = trackRef.current;
      if (!section || !track) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      const getDistance = () =>
        Math.max(track.scrollWidth - section.clientWidth, 0);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${Math.max(getDistance(), 400)}`,
          pin: true,
          scrub: 0.9,
          invalidateOnRefresh: true,
        },
      });

      tl.to(track, {
        x: () => -getDistance(),
        ease: "none",
      });

      const images = track.querySelectorAll<HTMLElement>("[data-gallery-img]");
      if (images.length && parallaxStrength > 0) {
        tl.fromTo(
          images,
          { xPercent: -parallaxStrength * 0.5, scale: 1.14 },
          { xPercent: parallaxStrength * 0.5, scale: 1.04, ease: "none" },
          0
        );
      }
    },
    {
      scope: sectionRef,
      dependencies: [mode, gap, parallaxStrength, items.length],
      revertOnUpdate: true,
    }
  );

  // Preview mode: smooth horizontal scroll + GSAP quickTo parallax on card images
  const handlePreviewScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const maxScroll = Math.max(scroller.scrollWidth - scroller.clientWidth, 1);
    const ratio = Math.min(Math.max(scroller.scrollLeft / maxScroll, 0), 1);
    setScrollRatio(ratio);

    const images = scroller.querySelectorAll<HTMLElement>("[data-gallery-img]");
    const shift = (ratio - 0.5) * parallaxStrength;
    gsap.to(images, {
      xPercent: shift,
      duration: 0.35,
      ease: "power2.out",
      overwrite: "auto",
    });
  };

  const nudgeScroll = (dir: -1 | 1) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollBy({ left: dir * 320, behavior: "smooth" });
  };

  return (
    <div
      ref={sectionRef}
      className={cn(
        "relative flex w-full flex-col justify-center overflow-hidden py-6",
        mode === "pin" && "min-h-[82vh]",
        className
      )}
    >
      <div className="mb-4 flex items-center justify-between px-6">
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-zinc-400">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
          <span>
            {mode === "pin"
              ? "GSAP SCROLLTRIGGER PIN GALLERY"
              : "HORIZONTAL PARALLAX SHOWCASE"}
          </span>
        </div>

        {mode === "preview" && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => nudgeScroll(-1)}
              aria-label="向左滚动"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-zinc-300 transition hover:border-white/30 hover:bg-white/10"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => nudgeScroll(1)}
              aria-label="向右滚动"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-zinc-300 transition hover:border-white/30 hover:bg-white/10"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={scrollerRef}
        onScroll={mode === "preview" ? handlePreviewScroll : undefined}
        className={cn(
          "w-full px-6",
          mode === "preview"
            ? "overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            : "overflow-hidden"
        )}
      >
        <div
          ref={trackRef}
          className="flex w-max items-stretch will-change-transform"
          style={{ gap: `${gap}px` }}
        >
          {items.map((item) => (
            <article
              key={item.id}
              className="group relative flex w-[270px] shrink-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/80 sm:w-[320px]"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-900">
                <img
                  data-gallery-img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full scale-110 object-cover transition-transform duration-700 ease-out group-hover:scale-[1.16]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-transparent to-transparent" />
                <span className="absolute left-3.5 top-3.5 rounded-full border border-white/15 bg-black/50 px-2.5 py-0.5 font-mono text-[10px] tracking-widest text-zinc-200 backdrop-blur-md">
                  {item.index}
                </span>
              </div>

              <div className="flex flex-col gap-1 p-4">
                <span className="font-mono text-[10px] tracking-[0.16em] text-zinc-400">
                  {item.category}
                </span>
                <h3 className="text-base font-medium text-zinc-100">
                  {item.title}
                </h3>
              </div>
            </article>
          ))}
        </div>
      </div>

      {mode === "preview" && (
        <div className="mt-2 px-6">
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-400 transition-[width] duration-150"
              style={{ width: `${Math.max(12, Math.round(scrollRatio * 100))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
