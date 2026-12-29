"use client";

import React, { useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Compass,
  Layers,
  MapPin,
} from "lucide-react";
import { CjkSplitText, type TemplateConfig } from "@/lib/motion";
import { cn, assetPath } from "@/lib/utils";
import {
  ARCHITECTURE_SITE_META,
  DEFAULT_ARCHITECTURE_CONFIG,
  PAVILION_PHILOSOPHY_NOTES,
  PAVILION_STRUCTURAL_DATA,
  SPATIAL_LEVELS,
  type SpatialLevelSpec,
} from "./config";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface ArchitectureTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

interface BlueprintProps {
  level: SpatialLevelSpec;
  accentColor: string;
}

/**
 * Minimalist architectural floorplan & section datum SVG diagram.
 * Renders bespoke vector drawings for L1, L2, and L3 with axis bubbles,
 * dimension arrows, scale bar, and north compass notation.
 */
function ArchitecturalBlueprintSvg({ level, accentColor }: BlueprintProps) {
  return (
    <svg
      viewBox="0 0 640 400"
      role="img"
      aria-label={`${level.code} ${level.titleZh} 建筑平面蓝图`}
      className="block w-full h-auto select-none"
    >
      {/* Background drafting sheet */}
      <rect
        x="0"
        y="0"
        width="640"
        height="400"
        fill="#F4F2EC"
        stroke="rgba(24,24,27,0.14)"
        strokeWidth="1"
      />

      {/* Structural axis gridlines (Vertical A-D) */}
      {[
        { x: 96, label: "A" },
        { x: 248, label: "B" },
        { x: 400, label: "C" },
        { x: 552, label: "D" },
      ].map((axis) => (
        <g key={axis.label}>
          <line
            x1={axis.x}
            y1="42"
            x2={axis.x}
            y2="352"
            stroke="rgba(24,24,27,0.12)"
            strokeWidth="0.75"
            strokeDasharray="3 4"
          />
          <circle
            cx={axis.x}
            cy="26"
            r="10"
            fill="none"
            stroke="rgba(24,24,27,0.35)"
            strokeWidth="0.85"
          />
          <text
            x={axis.x}
            y="29.5"
            textAnchor="middle"
            fontSize="9"
            fontFamily="var(--font-mono)"
            fill="#18181B"
          >
            {axis.label}
          </text>
        </g>
      ))}

      {/* Structural axis gridlines (Horizontal 1-3) */}
      {[
        { y: 88, label: "1" },
        { y: 204, label: "2" },
        { y: 316, label: "3" },
      ].map((axis) => (
        <g key={axis.label}>
          <line
            x1="48"
            y1={axis.y}
            x2="594"
            y2={axis.y}
            stroke="rgba(24,24,27,0.12)"
            strokeWidth="0.75"
            strokeDasharray="3 4"
          />
          <circle
            cx="28"
            cy={axis.y}
            r="10"
            fill="none"
            stroke="rgba(24,24,27,0.35)"
            strokeWidth="0.85"
          />
          <text
            x="28"
            y={axis.y + 3.2}
            textAnchor="middle"
            fontSize="9"
            fontFamily="var(--font-mono)"
            fill="#18181B"
          >
            {axis.label}
          </text>
        </g>
      ))}

      {/* Level-specific architectural geometry */}
      {level.id === "L1" && (
        <g>
          {/* Gallery corridor floor zone (accent highlight) */}
          <rect
            x="96"
            y="88"
            width="152"
            height="228"
            fill={accentColor}
            fillOpacity="0.1"
          />

          {/* Moss courtyard zone */}
          <rect
            x="248"
            y="108"
            width="304"
            height="188"
            fill="#5F6F4E"
            fillOpacity="0.09"
          />

          {/* Board-formed concrete shear walls (solid heavy strokes) */}
          <path
            d="M96 88 H552 V108 M96 88 V316 H552 V296 M248 88 V136 M248 268 V316"
            fill="none"
            stroke="#18181B"
            strokeWidth="4.5"
            strokeLinecap="square"
          />
          {/* East courtyard enclosure wall */}
          <line
            x1="552"
            y1="108"
            x2="552"
            y2="296"
            stroke="#18181B"
            strokeWidth="3.5"
          />

          {/* Frameless floor-to-ceiling glass curtain wall */}
          <line
            x1="248"
            y1="136"
            x2="248"
            y2="268"
            stroke={accentColor}
            strokeWidth="2"
          />
          <line
            x1="252"
            y1="136"
            x2="252"
            y2="268"
            stroke="rgba(24,24,27,0.35)"
            strokeWidth="0.75"
          />
          {/* Glass mullion ticks */}
          {[164, 198, 232].map((my) => (
            <line
              key={my}
              x1="244"
              y1={my}
              x2="254"
              y2={my}
              stroke="#18181B"
              strokeWidth="1"
            />
          ))}

          {/* Built-in cedar bench along gallery */}
          <rect
            x="108"
            y="112"
            width="14"
            height="120"
            fill={accentColor}
            fillOpacity="0.4"
            stroke={accentColor}
            strokeWidth="1"
          />

          {/* Courtyard stepping stones */}
          {[
            { x: 282, y: 244, w: 32, h: 16 },
            { x: 328, y: 230, w: 36, h: 18 },
            { x: 378, y: 246, w: 28, h: 16 },
            { x: 422, y: 224, w: 34, h: 18 },
            { x: 472, y: 242, w: 30, h: 16 },
          ].map((stone, idx) => (
            <rect
              key={idx}
              x={stone.x}
              y={stone.y}
              width={stone.w}
              height={stone.h}
              rx="2"
              fill="#ECEAE4"
              stroke="rgba(24,24,27,0.45)"
              strokeWidth="0.9"
            />
          ))}

          {/* Maple tree architectural plan symbol */}
          <g transform="translate(454, 168)">
            <circle
              cx="0"
              cy="0"
              r="34"
              fill="none"
              stroke="rgba(24,24,27,0.45)"
              strokeWidth="0.9"
              strokeDasharray="6 3"
            />
            <circle
              cx="0"
              cy="0"
              r="20"
              fill="none"
              stroke="rgba(24,24,27,0.28)"
              strokeWidth="0.75"
            />
            <circle cx="0" cy="0" r="3.5" fill="#18181B" />
            <path
              d="M0 0 L-18 -14 M0 0 L20 -10 M0 0 L14 18 M0 0 L-16 12"
              stroke="rgba(24,24,27,0.35)"
              strokeWidth="0.8"
            />
          </g>

          {/* Plan zone labels */}
          <text
            x="172"
            y="198"
            textAnchor="middle"
            fontSize="10"
            fontFamily="var(--font-sans)"
            fill="#18181B"
            letterSpacing="1.5"
          >
            清水长廊展厅
          </text>
          <text
            x="172"
            y="214"
            textAnchor="middle"
            fontSize="8"
            fontFamily="var(--font-mono)"
            fill="rgba(24,24,27,0.55)"
          >
            GALLERY · 420m²
          </text>
          <text
            x="362"
            y="162"
            textAnchor="middle"
            fontSize="10"
            fontFamily="var(--font-sans)"
            fill="#18181B"
            letterSpacing="1.5"
          >
            内凹苔藓庭院
          </text>
          <text
            x="362"
            y="178"
            textAnchor="middle"
            fontSize="8"
            fontFamily="var(--font-mono)"
            fill="rgba(24,24,27,0.55)"
          >
            MOSS COURTYARD
          </text>

          {/* Dimension line: 14,400 mm clear gallery span */}
          <line
            x1="96"
            y1="340"
            x2="552"
            y2="340"
            stroke={accentColor}
            strokeWidth="1"
          />
          <line x1="96" y1="335" x2="96" y2="345" stroke={accentColor} strokeWidth="1" />
          <line x1="552" y1="335" x2="552" y2="345" stroke={accentColor} strokeWidth="1" />
          <rect x="266" y="331" width="116" height="16" fill="#F4F2EC" />
          <text
            x="324"
            y="342"
            textAnchor="middle"
            fontSize="9"
            fontFamily="var(--font-mono)"
            fill={accentColor}
          >
            SPAN 14,400 mm
          </text>
        </g>
      )}

      {level.id === "L2" && (
        <g>
          {/* Infinity reflecting water basin */}
          <rect
            x="76"
            y="224"
            width="380"
            height="92"
            fill="#2B3034"
            fillOpacity="0.09"
            stroke="rgba(24,24,27,0.3)"
            strokeWidth="1"
          />
          {/* Water reflection hatch lines */}
          {[242, 258, 274, 290, 304].map((wy, idx) => (
            <line
              key={wy}
              x1={92 + idx * 12}
              y1={wy}
              x2={436 - idx * 14}
              y2={wy}
              stroke="rgba(24,24,27,0.16)"
              strokeWidth="0.75"
              strokeDasharray="18 10"
            />
          ))}

          {/* Cantilevered pavilion roof/slab outline */}
          <rect
            x="132"
            y="96"
            width="420"
            height="148"
            fill={accentColor}
            fillOpacity="0.1"
            stroke="#18181B"
            strokeWidth="1.5"
          />

          {/* Structural core & stone walls on right */}
          <path
            d="M368 96 H552 V244 H368"
            fill="none"
            stroke="#18181B"
            strokeWidth="4.5"
            strokeLinecap="square"
          />
          <line
            x1="400"
            y1="120"
            x2="400"
            y2="216"
            stroke="#18181B"
            strokeWidth="3"
          />

          {/* Cantilever prestressed steel beams (dashed projection) */}
          <line
            x1="132"
            y1="126"
            x2="400"
            y2="126"
            stroke={accentColor}
            strokeWidth="1.2"
            strokeDasharray="6 4"
          />
          <line
            x1="132"
            y1="214"
            x2="400"
            y2="214"
            stroke={accentColor}
            strokeWidth="1.2"
            strokeDasharray="6 4"
          />

          {/* Panoramic glass glazing perimeter */}
          <path
            d="M152 112 H368 M152 112 V228 H368"
            fill="none"
            stroke={accentColor}
            strokeWidth="2"
          />

          {/* Tea pavilion table & seating composition */}
          <rect
            x="212"
            y="148"
            width="92"
            height="44"
            fill="#F4F2EC"
            stroke="#18181B"
            strokeWidth="1.1"
          />
          <circle cx="234" cy="170" r="6" fill="none" stroke={accentColor} strokeWidth="1" />
          <circle cx="282" cy="170" r="6" fill="none" stroke={accentColor} strokeWidth="1" />

          {/* Stone stair steps connecting deck */}
          {[472, 484, 496, 508].map((sx) => (
            <line
              key={sx}
              x1={sx}
              y1="244"
              x2={sx}
              y2="288"
              stroke="rgba(24,24,27,0.45)"
              strokeWidth="1"
            />
          ))}

          {/* Labels */}
          <text
            x="258"
            y="138"
            textAnchor="middle"
            fontSize="10"
            fontFamily="var(--font-sans)"
            fill="#18181B"
            letterSpacing="1.5"
          >
            临水悬挑茶室
          </text>
          <text
            x="474"
            y="174"
            textAnchor="middle"
            fontSize="9.5"
            fontFamily="var(--font-sans)"
            fill="#18181B"
            letterSpacing="1"
          >
            洞石核心筒
          </text>
          <text
            x="258"
            y="282"
            textAnchor="middle"
            fontSize="8.5"
            fontFamily="var(--font-mono)"
            fill="rgba(24,24,27,0.6)"
          >
            INFINITY REFLECTING POOL
          </text>

          {/* Cantilever dimension arrow */}
          <line
            x1="132"
            y1="72"
            x2="368"
            y2="72"
            stroke={accentColor}
            strokeWidth="1.1"
          />
          <line x1="132" y1="67" x2="132" y2="77" stroke={accentColor} strokeWidth="1.1" />
          <line x1="368" y1="67" x2="368" y2="77" stroke={accentColor} strokeWidth="1.1" />
          <rect x="182" y="63" width="136" height="16" fill="#F4F2EC" />
          <text
            x="250"
            y="74"
            textAnchor="middle"
            fontSize="9"
            fontFamily="var(--font-mono)"
            fill={accentColor}
          >
            CANTILEVER 7,800 mm
          </text>
        </g>
      )}

      {level.id === "L3" && (
        <g>
          {/* Enclosed rooftop gallery shell */}
          <rect
            x="112"
            y="96"
            width="424"
            height="208"
            fill="none"
            stroke="#18181B"
            strokeWidth="4.5"
          />

          {/* 4 North-facing sawtooth skylight oculus bands */}
          {[148, 232, 316, 400].map((bx, idx) => (
            <g key={bx}>
              <rect
                x={bx}
                y="112"
                width="54"
                height="176"
                fill={accentColor}
                fillOpacity={idx % 2 === 0 ? "0.14" : "0.08"}
                stroke={accentColor}
                strokeWidth="1"
              />
              {/* Cedar acoustic baffle rhythm lines */}
              {[136, 162, 188, 214, 240, 266].map((by) => (
                <line
                  key={by}
                  x1={bx + 6}
                  y1={by}
                  x2={bx + 48}
                  y2={by}
                  stroke="rgba(24,24,27,0.22)"
                  strokeWidth="0.75"
                />
              ))}
              {/* North-light directional marker */}
              <path
                d={`M${bx + 27} 118 L${bx + 27} 102`}
                stroke={accentColor}
                strokeWidth="1"
              />
            </g>
          ))}

          {/* Sculpture plinths inside gallery */}
          <rect
            x="246"
            y="182"
            width="26"
            height="36"
            fill="#F4F2EC"
            stroke="#18181B"
            strokeWidth="1.1"
          />
          <rect
            x="330"
            y="182"
            width="26"
            height="36"
            fill="#F4F2EC"
            stroke="#18181B"
            strokeWidth="1.1"
          />

          {/* Vertical circulation stair & lightwell core */}
          <rect
            x="472"
            y="124"
            width="48"
            height="152"
            fill="#ECEAE4"
            stroke="#18181B"
            strokeWidth="1.2"
          />
          {[140, 152, 164, 176, 188, 200, 212, 224, 236, 248, 260].map((sy) => (
            <line
              key={sy}
              x1="472"
              y1={sy}
              x2="520"
              y2={sy}
              stroke="rgba(24,24,27,0.38)"
              strokeWidth="0.8"
            />
          ))}

          {/* Labels */}
          <text
            x="300"
            y="204"
            textAnchor="middle"
            fontSize="10"
            fontFamily="var(--font-sans)"
            fill="#18181B"
            letterSpacing="1.5"
          >
            北向锯齿天光画廊
          </text>
          <text
            x="496"
            y="116"
            textAnchor="middle"
            fontSize="8"
            fontFamily="var(--font-mono)"
            fill="rgba(24,24,27,0.6)"
          >
            CORE
          </text>

          {/* Skylight span dimension */}
          <line
            x1="148"
            y1="336"
            x2="454"
            y2="336"
            stroke={accentColor}
            strokeWidth="1.1"
          />
          <line x1="148" y1="331" x2="148" y2="341" stroke={accentColor} strokeWidth="1.1" />
          <line x1="454" y1="331" x2="454" y2="341" stroke={accentColor} strokeWidth="1.1" />
          <rect x="228" y="327" width="146" height="16" fill="#F4F2EC" />
          <text
            x="301"
            y="338"
            textAnchor="middle"
            fontSize="9"
            fontFamily="var(--font-mono)"
            fill={accentColor}
          >
            OCULUS BAY 18,600 mm
          </text>
        </g>
      )}

      {/* North compass symbol (top right) */}
      <g transform="translate(598, 42)">
        <circle
          cx="0"
          cy="0"
          r="14"
          fill="none"
          stroke="rgba(24,24,27,0.35)"
          strokeWidth="0.9"
        />
        <path d="M0 -11 L3.5 3 L0 0.5 L-3.5 3 Z" fill="#18181B" />
        <text
          x="0"
          y="25"
          textAnchor="middle"
          fontSize="8"
          fontFamily="var(--font-mono)"
          fill="rgba(24,24,27,0.65)"
        >
          N
        </text>
      </g>

      {/* Bottom architectural title block strip */}
      <line
        x1="20"
        y1="364"
        x2="620"
        y2="364"
        stroke="rgba(24,24,27,0.16)"
        strokeWidth="0.85"
      />
      <text
        x="24"
        y="383"
        fontSize="9"
        fontFamily="var(--font-mono)"
        fill="#18181B"
      >
        {`DWG ${level.code} // ${level.elevation}`}
      </text>
      <text
        x="212"
        y="383"
        fontSize="9"
        fontFamily="var(--font-mono)"
        fill="rgba(24,24,27,0.58)"
      >
        {level.titleEn}
      </text>

      {/* Scale bar (bottom right) */}
      <g transform="translate(524, 375)">
        <rect x="0" y="0" width="24" height="4" fill="#18181B" />
        <rect
          x="24"
          y="0"
          width="24"
          height="4"
          fill="none"
          stroke="#18181B"
          strokeWidth="0.8"
        />
        <rect x="48" y="0" width="24" height="4" fill="#18181B" />
        <text
          x="76"
          y="4.5"
          fontSize="8"
          fontFamily="var(--font-mono)"
          fill="rgba(24,24,27,0.65)"
        >
          1:200
        </text>
      </g>
    </svg>
  );
}

export function ArchitectureTemplate({
  config,
  embedded = false,
}: ArchitectureTemplateProps) {
  const mergedConfig = useMemo<TemplateConfig>(
    () => ({
      ...DEFAULT_ARCHITECTURE_CONFIG,
      ...config,
      enabledSections: {
        ...DEFAULT_ARCHITECTURE_CONFIG.enabledSections,
        ...(config?.enabledSections ?? {}),
      },
    }),
    [config]
  );

  const speed = useMemo(
    () => Math.min(2.5, Math.max(0.4, mergedConfig.motionSpeed || 1)),
    [mergedConfig.motionSpeed]
  );

  const accent = mergedConfig.accentColor || DEFAULT_ARCHITECTURE_CONFIG.accentColor;
  const sections = mergedConfig.enabledSections;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const [activeLevelId, setActiveLevelId] = useState<SpatialLevelSpec["id"]>("L1");
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquirySubmitted, setInquirySubmitted] = useState(false);
  const [projectType, setProjectType] = useState("文化建筑 / 美术馆");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");

  const activeLevel = useMemo(
    () =>
      SPATIAL_LEVELS.find((lvl) => lvl.id === activeLevelId) ?? SPATIAL_LEVELS[0],
    [activeLevelId]
  );

  // GSAP scroll choreography — strictly isolated to non-Motion DOM nodes
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const heroFrame = root.querySelector<HTMLElement>("[data-arch-hero-frame]");
      const heroImg = root.querySelector<HTMLElement>("[data-arch-hero-img]");
      const pavilionImg = root.querySelector<HTMLElement>(
        "[data-arch-pavilion-img]"
      );

      if (prefersReduced) {
        if (heroFrame) gsap.set(heroFrame, { scale: 1, clearProps: "transform" });
        if (heroImg) gsap.set(heroImg, { scale: 1, clearProps: "transform" });
        if (pavilionImg) gsap.set(pavilionImg, { yPercent: 0, clearProps: "transform" });
        return;
      }

      const scrubEase = Math.max(0.25, 0.7 / speed);

      if (heroFrame) {
        gsap.fromTo(
          heroFrame,
          { scale: 0.93 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: heroFrame,
              start: "top 88%",
              end: "bottom 40%",
              scrub: scrubEase,
            },
          }
        );
      }

      if (heroImg && heroFrame) {
        gsap.fromTo(
          heroImg,
          { scale: 1.12 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: heroFrame,
              start: "top 88%",
              end: "bottom 30%",
              scrub: scrubEase,
            },
          }
        );
      }

      if (pavilionImg) {
        gsap.fromTo(
          pavilionImg,
          { yPercent: -4, scale: 1.08 },
          {
            yPercent: 4,
            scale: 1.02,
            ease: "none",
            scrollTrigger: {
              trigger: pavilionImg.parentElement ?? pavilionImg,
              start: "top bottom",
              end: "bottom top",
              scrub: scrubEase,
            },
          }
        );
      }
    },
    {
      scope: rootRef,
      dependencies: [
        speed,
        sections.hero,
        sections.pavilion,
      ],
      revertOnUpdate: true,
    }
  );

  const scrollToSection = (id: string) => {
    const target = rootRef.current?.querySelector<HTMLElement>(`#${id}`);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInquirySubmitted(true);
  };

  return (
    <div
      ref={rootRef}
      style={
        {
          "--arch-accent": accent,
        } as React.CSSProperties
      }
      className="relative w-full max-w-full overflow-x-clip bg-[#ECEAE4] text-[#18181B] font-sans selection:bg-[#18181B] selection:text-[#ECEAE4]"
    >
      {/* Subtle full-height architectural coordinate grid overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12"
      >
        <div className="grid h-full grid-cols-2 lg:grid-cols-4 border-x border-[#18181B]/[0.07]">
          <div className="border-r border-[#18181B]/[0.07]" />
          <div className="hidden lg:block border-r border-[#18181B]/[0.07]" />
          <div className="hidden lg:block border-r border-[#18181B]/[0.07]" />
          <div />
        </div>
      </div>

      {/* Architectural Sticky Header */}
      <header
        className={cn(
          "z-30 w-full border-b border-[#18181B]/12 bg-[#ECEAE4]/90 backdrop-blur-md",
          embedded ? "sticky top-0" : "sticky top-12"
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <button
            type="button"
            onClick={() => scrollToSection("arch-hero")}
            className="flex min-w-0 items-center gap-3 text-left"
          >
            <span
              className="h-2.5 w-2.5 shrink-0"
              style={{ backgroundColor: accent }}
            />
            <span className="truncate text-xs sm:text-sm font-medium tracking-[0.14em] uppercase text-[#18181B]">
              {mergedConfig.brandName}
            </span>
          </button>

          <nav
            aria-label="建筑空间导航"
            className="hidden md:flex items-center gap-7 text-xs tracking-[0.1em] text-[#18181B]/70"
          >
            {sections.hero !== false && (
              <button
                type="button"
                onClick={() => scrollToSection("arch-hero")}
                className="transition-colors hover:text-[#18181B]"
              >
                01 场地与尺度
              </button>
            )}
            {sections.spatial !== false && (
              <button
                type="button"
                onClick={() => scrollToSection("arch-spatial")}
                className="transition-colors hover:text-[#18181B]"
              >
                02 空间标高
              </button>
            )}
            {sections.pavilion !== false && (
              <button
                type="button"
                onClick={() => scrollToSection("arch-pavilion")}
                className="transition-colors hover:text-[#18181B]"
              >
                03 悬挑亭阁
              </button>
            )}
            {sections.cta !== false && (
              <button
                type="button"
                onClick={() => scrollToSection("arch-cta")}
                className="transition-colors hover:text-[#18181B]"
              >
                04 委托洽谈
              </button>
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden xl:inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.06em] text-[#18181B]/55">
              <MapPin className="h-3 w-3" style={{ color: accent }} />
              {ARCHITECTURE_SITE_META.coordinates}
            </span>
            <button
              type="button"
              onClick={() => {
                if (sections.cta !== false) {
                  scrollToSection("arch-cta");
                }
                setInquiryOpen(true);
              }}
              data-cursor-magnetic
              className="inline-flex items-center gap-1.5 border border-[#18181B] bg-[#18181B] px-3.5 py-2 text-[11px] sm:text-xs font-medium tracking-[0.08em] text-[#ECEAE4] transition-colors hover:bg-transparent hover:text-[#18181B]"
            >
              <span>{mergedConfig.ctaText}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 01 / HERO SECTION                                                     */}
      {/* ===================================================================== */}
      {sections.hero !== false && (
        <section
          id="arch-hero"
          className="relative z-10 border-b border-[#18181B]/12"
        >
          {/* Architectural coordinate datum bar */}
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-8 sm:pt-12">
            <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-6 border-y border-[#18181B]/12 py-3 font-mono text-[11px] tracking-[0.08em] text-[#18181B]/65">
              <div className="flex items-center gap-3">
                <span
                  className="font-semibold"
                  style={{ color: accent }}
                >
                  01
                </span>
                <span>SITE &amp; THRESHOLD</span>
                <span className="hidden sm:inline text-[#18181B]/30">/</span>
                <span className="hidden sm:inline">
                  {ARCHITECTURE_SITE_META.projectCode}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span>{ARCHITECTURE_SITE_META.coordinates}</span>
                <span className="hidden md:inline text-[#18181B]/30">|</span>
                <span className="hidden md:inline">
                  {ARCHITECTURE_SITE_META.datumLabel}
                </span>
              </div>
            </div>

            {/* Hero Display Typography & Lead */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pt-10 pb-10 sm:pt-14 sm:pb-14 items-end">
              <div className="lg:col-span-8 min-w-0">
                <CjkSplitText
                  as="h1"
                  text={mergedConfig.heroTitle}
                  mode="mask-lines"
                  duration={0.9 / speed}
                  stagger={0.045 / speed}
                  className="text-[clamp(2.35rem,5.8vw,5.4rem)] font-medium leading-[1.08] tracking-[-0.03em] text-[#18181B]"
                />
              </div>

              <div className="lg:col-span-4 min-w-0 flex flex-col justify-between gap-6">
                <p className="text-sm sm:text-[15px] leading-[1.85] text-[#18181B]/72">
                  {mergedConfig.heroSubtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => scrollToSection("arch-spatial")}
                    data-cursor-magnetic
                    style={{ backgroundColor: accent }}
                    className="inline-flex items-center gap-2 px-5 py-3 text-xs font-medium tracking-[0.1em] text-[#F9F8F5] transition-opacity hover:opacity-90"
                  >
                    <span>浏览三层空间平面</span>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection("arch-pavilion")}
                    className="inline-flex items-center gap-2 border border-[#18181B]/25 px-5 py-3 text-xs font-medium tracking-[0.08em] text-[#18181B] transition-colors hover:border-[#18181B]"
                  >
                    <span>结构详图</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Architectural metadata strip above viewport */}
            <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-[#18181B]/12 py-4 gap-4 text-xs">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#18181B]/45">
                  ELEVATION
                </div>
                <div className="mt-1 font-medium text-[#18181B]">
                  L1 — L3 · 净高 12.9m
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#18181B]/45">
                  PRIMARY MATERIAL
                </div>
                <div className="mt-1 font-medium text-[#18181B]">
                  杉木模清水混凝土 · 红雪松
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#18181B]/45">
                  GROSS AREA
                </div>
                <div className="mt-1 font-medium text-[#18181B]">
                  995 m² / 基地 2,840 m²
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#18181B]/45">
                  COMPLETION
                </div>
                <div className="mt-1 font-medium text-[#18181B]">
                  2026 · 杭州西湖西麓
                </div>
              </div>
            </div>
          </div>

          {/* Widescreen Architectural Viewport — GSAP Scroll Scale & Expand */}
          <div
            data-arch-hero-stage
            className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 pb-14 sm:pb-20 overflow-hidden"
          >
            <div
              data-arch-hero-frame
              data-cursor-label="首层苔庭"
              className="relative w-full aspect-[16/9] overflow-hidden border border-[#18181B]/15 bg-[#D8D4CB] will-change-transform"
            >
              <img
                data-arch-hero-img
                src={assetPath("/assets/templates/arch-01.png")}
                alt="筑境空间首层苔庭展厅 — 清水混凝土长廊、红雪松格栅吊顶与青枫苔藓庭院"
                className="h-full w-full object-cover will-change-transform"
              />

              {/* Architectural hairline crosshair & caption overlay */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-t from-[#18181B]/72 via-[#18181B]/25 to-transparent px-4 py-3.5 sm:px-6 sm:py-5 text-[#F4F2EC]">
                <div className="flex items-center gap-3 font-mono text-[10px] sm:text-[11px] tracking-[0.1em]">
                  <span
                    className="inline-block h-2 w-2"
                    style={{ backgroundColor: accent }}
                  />
                  <span>FIG. 01 · GROUND MOSS COURTYARD CORRIDOR</span>
                </div>
                <div className="font-mono text-[10px] sm:text-[11px] tracking-[0.08em] text-[#F4F2EC]/80">
                  EL +0.00m · 14.4m CLEAR SPAN
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 02 / SPATIAL 3-LEVEL FLOORPLAN & ELEVATION SWITCHER                   */}
      {/* ===================================================================== */}
      {sections.spatial !== false && (
        <section
          id="arch-spatial"
          className="relative z-10 border-b border-[#18181B]/12 py-16 sm:py-24 lg:py-28"
        >
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
            {/* Elevation Section Header */}
            <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#18181B]/12 pb-8">
              <div className="min-w-0 max-w-2xl">
                <div className="mb-3 flex items-center gap-3 font-mono text-[11px] tracking-[0.12em] text-[#18181B]/60">
                  <span className="font-semibold" style={{ color: accent }}>
                    02
                  </span>
                  <span>SPATIAL FLOORPLAN &amp; ELEVATION</span>
                  <span className="text-[#18181B]/30">/</span>
                  <span>{ARCHITECTURE_SITE_META.scaleLabel}</span>
                </div>
                <CjkSplitText
                  as="h2"
                  text="三层空间平面与标高剖面"
                  mode="mask-lines"
                  scrollTrigger
                  duration={0.85 / speed}
                  stagger={0.04 / speed}
                  className="text-[clamp(1.75rem,3.4vw,3rem)] font-medium leading-[1.15] tracking-[-0.025em] text-[#18181B]"
                />
              </div>

              <div className="flex items-center gap-2 font-mono text-xs text-[#18181B]/60">
                <Layers className="h-4 w-4" style={{ color: accent }} />
                <span>点击切换楼层蓝图与材质参数</span>
              </div>
            </div>

            {/* Interactive 3-Level Switcher using Motion layoutId */}
            <div
              role="tablist"
              aria-label="建筑楼层平面切换"
              className="mt-8 grid grid-cols-1 sm:grid-cols-3 border border-[#18181B]/15 bg-[#E6E3DC]"
            >
              {SPATIAL_LEVELS.map((level) => {
                const isActive = level.id === activeLevel.id;
                return (
                  <button
                    key={level.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveLevelId(level.id)}
                    className={cn(
                      "relative flex flex-col items-start justify-between gap-1.5 px-5 py-4 text-left transition-colors border-b sm:border-b-0 sm:border-r last:border-b-0 sm:last:border-r-0 border-[#18181B]/12",
                      isActive ? "text-[#F7F5F0]" : "text-[#18181B]/75 hover:text-[#18181B]"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="arch-level-active-pill"
                        transition={{
                          type: "spring",
                          stiffness: Math.round(320 * speed),
                          damping: 32,
                          mass: 0.8,
                        }}
                        style={{ backgroundColor: "#18181B" }}
                        className="absolute inset-0 z-0"
                      />
                    )}

                    <div className="relative z-10 flex w-full items-center justify-between gap-2 font-mono text-[11px] tracking-[0.08em]">
                      <span
                        style={{
                          color: isActive ? accent : "rgba(24,24,27,0.5)",
                        }}
                        className="font-semibold"
                      >
                        {level.elevation}
                      </span>
                      <span
                        className={cn(
                          "text-[10px] uppercase",
                          isActive ? "text-[#ECEAE4]/60" : "text-[#18181B]/40"
                        )}
                      >
                        {level.code} PLAN
                      </span>
                    </div>

                    <div className="relative z-10 text-sm sm:text-[15px] font-medium tracking-[0.02em]">
                      {level.tabLabel}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Blueprint & Level Telemetry Panel */}
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left 7 cols: Architectural SVG Blueprint */}
              <div className="lg:col-span-7 min-w-0 border border-[#18181B]/15 bg-[#F4F2EC] p-3 sm:p-5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeLevel.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{
                      duration: 0.34 / speed,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    <ArchitecturalBlueprintSvg
                      level={activeLevel}
                      accentColor={accent}
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Right 5 cols: Metrics, Description & Material Palette Chips */}
              <div className="lg:col-span-5 min-w-0 flex flex-col gap-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeLevel.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{
                      duration: 0.36 / speed,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="flex flex-col gap-6"
                  >
                    {/* Level heading */}
                    <div className="border-b border-[#18181B]/12 pb-5">
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px] tracking-[0.1em] text-[#18181B]/55">
                        <span style={{ color: accent }}>
                          {activeLevel.code} · {activeLevel.elevation}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Compass className="h-3.5 w-3.5" />
                          {activeLevel.orientation}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-2xl sm:text-[26px] font-medium tracking-[-0.02em] text-[#18181B]">
                        {activeLevel.titleZh}
                      </h3>
                      <p className="mt-1 font-mono text-[11px] tracking-[0.08em] text-[#18181B]/50">
                        {activeLevel.titleEn}
                      </p>
                      <p className="mt-4 text-sm leading-[1.85] text-[#18181B]/75">
                        {activeLevel.summary}
                      </p>
                    </div>

                    {/* Area / Height / Daylight Metrics Grid */}
                    <div className="grid grid-cols-2 gap-px bg-[#18181B]/12 border border-[#18181B]/12">
                      {activeLevel.metrics.map((metric) => (
                        <div
                          key={metric.label}
                          className="bg-[#ECEAE4] px-4 py-3.5"
                        >
                          <div className="text-[11px] tracking-[0.06em] text-[#18181B]/55">
                            {metric.label}
                          </div>
                          <div className="mt-1.5 flex items-baseline gap-1 font-mono">
                            <span className="text-xl sm:text-2xl font-medium tracking-[-0.03em] text-[#18181B]">
                              {metric.value}
                            </span>
                            {metric.unit && (
                              <span
                                className="text-xs font-medium"
                                style={{ color: accent }}
                              >
                                {metric.unit}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Structure specification line */}
                    <div className="border-l-2 pl-4 py-0.5 text-xs leading-relaxed text-[#18181B]/70" style={{ borderColor: accent }}>
                      <span className="font-mono uppercase tracking-[0.08em] text-[#18181B]/50 block mb-0.5">
                        STRUCTURAL SYSTEM
                      </span>
                      {activeLevel.structureNote}
                    </div>

                    {/* Material Palette Chips */}
                    <div>
                      <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#18181B]/55">
                        <span>MATERIAL PALETTE / 空间材质色板</span>
                        <span>{activeLevel.materials.length} SPECIMENS</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {activeLevel.materials.map((mat) => (
                          <div
                            key={mat.name}
                            className="flex items-center gap-3 border border-[#18181B]/12 bg-[#F4F2EC] px-3 py-2.5"
                          >
                            <span
                              aria-hidden="true"
                              className="h-7 w-7 shrink-0 border border-[#18181B]/15"
                              style={{ backgroundColor: mat.swatch }}
                            />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-medium text-[#18181B]">
                                {mat.name}
                              </div>
                              <div className="truncate text-[11px] text-[#18181B]/55">
                                {mat.finish}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 03 / PAVILION EDITORIAL SPLIT SHOWCASE & STRUCTURAL DATA TABLE        */}
      {/* ===================================================================== */}
      {sections.pavilion !== false && (
        <section
          id="arch-pavilion"
          className="relative z-10 border-b border-[#18181B]/12 py-16 sm:py-24 lg:py-28"
        >
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
            {/* Section Marker */}
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#18181B]/12 pb-8">
              <div>
                <div className="mb-3 flex items-center gap-3 font-mono text-[11px] tracking-[0.12em] text-[#18181B]/60">
                  <span className="font-semibold" style={{ color: accent }}>
                    03
                  </span>
                  <span>PAVILION &amp; TECTONIC SPECIFICATION</span>
                </div>
                <CjkSplitText
                  as="h2"
                  text="水岸悬挑亭阁与结构手记"
                  mode="mask-lines"
                  scrollTrigger
                  duration={0.85 / speed}
                  stagger={0.04 / speed}
                  className="text-[clamp(1.75rem,3.4vw,3rem)] font-medium leading-[1.15] tracking-[-0.025em] text-[#18181B]"
                />
              </div>
              <p className="font-mono text-xs text-[#18181B]/55">
                SECTION AA · CANTILEVER 7.80M
              </p>
            </div>

            {/* Editorial Split Showcase */}
            <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              {/* Left 6 cols: 4:3 Pavilion Photography with data-cursor-label="空间详图" */}
              <div className="lg:col-span-6 min-w-0">
                <div
                  data-cursor-label="空间详图"
                  className="relative aspect-[4/3] w-full overflow-hidden border border-[#18181B]/15 bg-[#1C2026]"
                >
                  <img
                    data-arch-pavilion-img
                    src={assetPath("/assets/templates/arch-02.png")}
                    alt="临水悬挑洞石亭阁暮色实景 — 无边镜面水池倒映室内暖光"
                    className="h-full w-full object-cover will-change-transform"
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#18181B]/12 pb-3 font-mono text-[11px] text-[#18181B]/60">
                  <span>FIG. 02 · TWILIGHT CANTILEVER PAVILION</span>
                  <span>4:3 · TRAVERTINE &amp; WATER</span>
                </div>

                {/* Architectural Philosophy Notes below image on desktop, or stacked cleanly */}
                <div className="mt-8 space-y-6">
                  {PAVILION_PHILOSOPHY_NOTES.map((note) => (
                    <article
                      key={note.index}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 border-b border-[#18181B]/10 pb-5 last:border-b-0"
                    >
                      <div className="sm:col-span-2 font-mono text-xs font-semibold" style={{ color: accent }}>
                        {note.index}
                      </div>
                      <div className="sm:col-span-10 min-w-0">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <h3 className="text-base font-medium text-[#18181B]">
                            {note.title}
                          </h3>
                          <span className="font-mono text-[10px] tracking-[0.08em] text-[#18181B]/45">
                            {note.titleEn}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-[1.85] text-[#18181B]/72">
                          {note.body}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              {/* Right 6 cols: Architectural Statement + Structural Data Table */}
              <div className="lg:col-span-6 min-w-0 flex flex-col gap-8">
                <div className="border border-[#18181B]/15 bg-[#F4F2EC] p-6 sm:p-8">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#18181B]/50">
                    ARCHITECTURAL STATEMENT
                  </div>
                  <blockquote className="mt-4 text-lg sm:text-xl font-normal leading-[1.7] tracking-[-0.01em] text-[#18181B]">
                    “真正的奢华不在于材料的堆砌，而在于对重力、光线与静默的精确控制。当 7.8 米的石材檐口轻盈悬浮于水面之上，建筑便成为观看天光流转的取景器。”
                  </blockquote>
                  <div className="mt-5 flex items-center gap-3 text-xs text-[#18181B]/60">
                    <span
                      className="inline-block h-px w-8"
                      style={{ backgroundColor: accent }}
                    />
                    <span>主持建筑师手记 · KOMA ARCHITECTS</span>
                  </div>
                </div>

                {/* Structural Data Table */}
                <div className="border border-[#18181B]/15 bg-[#ECEAE4]">
                  <div className="flex items-center justify-between border-b border-[#18181B]/15 bg-[#E4E1D9] px-5 py-3.5">
                    <span className="text-xs font-medium tracking-[0.08em] text-[#18181B]">
                      结构与技术参数表
                    </span>
                    <span className="font-mono text-[10px] tracking-[0.1em] text-[#18181B]/55">
                      STRUCTURAL SCHEDULE
                    </span>
                  </div>

                  <div className="divide-y divide-[#18181B]/12">
                    {PAVILION_STRUCTURAL_DATA.map((row) => (
                      <div
                        key={row.code}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-3 px-5 py-4 transition-colors hover:bg-[#F4F2EC]"
                      >
                        <div className="sm:col-span-2 font-mono text-[11px] text-[#18181B]/45">
                          {row.code}
                        </div>
                        <div className="sm:col-span-3 text-xs font-medium text-[#18181B]/80">
                          {row.label}
                        </div>
                        <div className="sm:col-span-4 font-mono text-xs sm:text-[13px] font-medium text-[#18181B]">
                          {row.value}
                        </div>
                        <div className="sm:col-span-3 text-[11px] text-[#18181B]/55 sm:text-right">
                          {row.note}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 04 / DARK ARCHITECTURAL COMMISSION CTA & FOOTER                       */}
      {/* ===================================================================== */}
      {sections.cta !== false && (
        <footer
          id="arch-cta"
          className="relative z-10 bg-[#151517] text-[#ECEAE4]"
        >
          {/* Subtle dark hairline grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12"
          >
            <div className="grid h-full grid-cols-2 lg:grid-cols-4 border-x border-white/[0.06]">
              <div className="border-r border-white/[0.06]" />
              <div className="hidden lg:block border-r border-white/[0.06]" />
              <div className="hidden lg:block border-r border-white/[0.06]" />
              <div />
            </div>
          </div>

          <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-16 sm:pt-24 pb-12">
            {/* Elevation Marker */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/12 pb-6 font-mono text-[11px] tracking-[0.12em] text-[#ECEAE4]/55">
              <div className="flex items-center gap-3">
                <span className="font-semibold" style={{ color: accent }}>
                  04
                </span>
                <span>PRIVATE COMMISSION &amp; STUDIO INQUIRY</span>
              </div>
              <span>ACCEPTING 2026–2027 COMMISSIONS</span>
            </div>

            {/* Commission Band */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 py-14 sm:py-16 items-start">
              <div className="lg:col-span-7 min-w-0">
                <CjkSplitText
                  as="h2"
                  text="开启一座回应大地与\n时间的空间委托"
                  mode="mask-lines"
                  scrollTrigger
                  duration={0.9 / speed}
                  stagger={0.045 / speed}
                  className="text-[clamp(1.9rem,4.2vw,3.8rem)] font-medium leading-[1.12] tracking-[-0.025em] text-[#ECEAE4]"
                />
                <p className="mt-6 max-w-xl text-sm sm:text-[15px] leading-[1.85] text-[#ECEAE4]/65">
                  我们每年仅承接 4 至 6 项文化公共建筑、私人藏馆、隐世度假酒店与高端住宅委托，确保从场地踏勘、结构推演到施工图落地的全周期主持品质。
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setInquiryOpen((prev) => !prev);
                      setInquirySubmitted(false);
                    }}
                    data-cursor-magnetic
                    style={{ backgroundColor: accent }}
                    className="inline-flex items-center gap-2 px-6 py-3.5 text-xs font-medium tracking-[0.12em] text-[#FAF8F5] transition-opacity hover:opacity-90"
                  >
                    <span>{mergedConfig.ctaText}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                  <a
                    href="mailto:studio@koma-architects.cn"
                    className="inline-flex items-center gap-2 border border-white/20 px-5 py-3.5 font-mono text-xs tracking-[0.06em] text-[#ECEAE4]/85 transition-colors hover:border-white/50 hover:text-white"
                  >
                    studio@koma-architects.cn
                  </a>
                </div>
              </div>

              {/* Studio Offices & Inline Commission Brief Panel */}
              <div className="lg:col-span-5 min-w-0">
                <AnimatePresence mode="wait">
                  {inquiryOpen ? (
                    <motion.div
                      key="inquiry-form"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.3 / speed }}
                      className="border border-white/15 bg-[#1D1D20] p-6"
                    >
                      {inquirySubmitted ? (
                        <div className="py-4">
                          <div
                            className="inline-flex h-9 w-9 items-center justify-center text-[#FAF8F5]"
                            style={{ backgroundColor: accent }}
                          >
                            <Check className="h-4 w-4" />
                          </div>
                          <h3 className="mt-4 text-base font-medium text-[#ECEAE4]">
                            委托简报已登记
                          </h3>
                          <p className="mt-2 text-xs leading-relaxed text-[#ECEAE4]/65">
                            我们的主持建筑师助理将在 2 个工作日内与您联系，并安排场地踏勘或线上初谈。
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setInquirySubmitted(false);
                              setInquiryOpen(false);
                            }}
                            className="mt-5 font-mono text-[11px] uppercase tracking-[0.1em] text-[#ECEAE4]/70 underline underline-offset-4 hover:text-white"
                          >
                            返回事务所信息
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handleInquirySubmit} className="space-y-4">
                          <div className="flex items-center justify-between border-b border-white/10 pb-3">
                            <span className="font-mono text-[11px] tracking-[0.1em] text-[#ECEAE4]/70">
                              COMMISSION BRIEF / 项目委托简报
                            </span>
                            <button
                              type="button"
                              onClick={() => setInquiryOpen(false)}
                              className="font-mono text-[11px] text-[#ECEAE4]/50 hover:text-white"
                            >
                              关闭
                            </button>
                          </div>

                          <div>
                            <label className="block text-[11px] text-[#ECEAE4]/60 mb-1.5">
                              项目类型
                            </label>
                            <select
                              value={projectType}
                              onChange={(e) => setProjectType(e.target.value)}
                              className="w-full border border-white/15 bg-[#151517] px-3 py-2.5 text-xs text-[#ECEAE4] outline-none focus:border-white/40"
                            >
                              <option value="文化建筑 / 美术馆">文化建筑 / 美术馆</option>
                              <option value="奢华度假酒店 / 茶室亭阁">
                                奢华度假酒店 / 茶室亭阁
                              </option>
                              <option value="私人宅邸 / 山水居所">
                                私人宅邸 / 山水居所
                              </option>
                              <option value="商业旗舰空间 / 展厅">
                                商业旗舰空间 / 展厅
                              </option>
                            </select>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] text-[#ECEAE4]/60 mb-1.5">
                                您的称呼
                              </label>
                              <input
                                type="text"
                                required
                                value={contactName}
                                onChange={(e) => setContactName(e.target.value)}
                                placeholder="例如：林先生 / 机构名称"
                                className="w-full border border-white/15 bg-[#151517] px-3 py-2.5 text-xs text-[#ECEAE4] placeholder:text-[#ECEAE4]/30 outline-none focus:border-white/40"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-[#ECEAE4]/60 mb-1.5">
                                联系邮箱
                              </label>
                              <input
                                type="email"
                                required
                                value={contactEmail}
                                onChange={(e) => setContactEmail(e.target.value)}
                                placeholder="name@domain.com"
                                className="w-full border border-white/15 bg-[#151517] px-3 py-2.5 text-xs text-[#ECEAE4] placeholder:text-[#ECEAE4]/30 outline-none focus:border-white/40"
                              />
                            </div>
                          </div>

                          <button
                            type="submit"
                            style={{ backgroundColor: accent }}
                            className="w-full py-3 text-xs font-medium tracking-[0.12em] text-[#FAF8F5] transition-opacity hover:opacity-90"
                          >
                            提交委托意向
                          </button>
                        </form>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="studio-offices"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25 / speed }}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-6 border border-white/12 bg-white/[0.02] p-6"
                    >
                      <div>
                        <div className="font-mono text-[10px] tracking-[0.12em] text-[#ECEAE4]/45">
                          HANGZHOU ATELIER
                        </div>
                        <div className="mt-2 text-sm font-medium text-[#ECEAE4]">
                          杭州 · 象山创作基地
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#ECEAE4]/60">
                          杭州市西湖区转塘街道象山艺术公社 B3 栋
                          <br />
                          30.2741° N, 120.1551° E
                        </p>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] tracking-[0.12em] text-[#ECEAE4]/45">
                          TOKYO STUDIO
                        </div>
                        <div className="mt-2 text-sm font-medium text-[#ECEAE4]">
                          东京 · 南青山分室
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#ECEAE4]/60">
                          东京都港区南青山 5-7-21 4F
                          <br />
                          35.6646° N, 139.7125° E
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Footer Bottom Strip */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-6 text-xs text-[#ECEAE4]/50">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px]">
                <span className="text-[#ECEAE4]/80">{mergedConfig.brandName}</span>
                <span>© 2026 ALL RIGHTS RESERVED</span>
              </div>

              <button
                type="button"
                onClick={() => scrollToSection("arch-hero")}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[#ECEAE4]/70 transition-colors hover:text-white"
              >
                <span>EL +0.00m TOP</span>
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
