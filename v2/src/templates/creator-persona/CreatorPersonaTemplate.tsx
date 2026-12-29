"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Layers,
  Mail,
  MapPin,
  Sparkles,
  X,
} from "lucide-react";
import { tactileSound, type TemplateConfig } from "@/lib/motion";
import {
  normalizePluginBindings,
  normalizeTemplateConfig,
  useOptionalWhiteboard,
} from "@/lib/whiteboard";
import {
  ButtonPluginRenderer,
  EditableSlot,
  GalleryPluginRenderer,
  HeadlinePluginRenderer,
  StagePluginRenderer,
} from "@/components/whiteboard";
import {
  CinematicPreloader,
  MouseTrailFluidShader,
} from "@/components/registry";
import { cn } from "@/lib/utils";
import {
  CREATOR_PERSONA_CHAPTERS,
  CREATOR_PERSONA_PROFILE,
  CREATOR_PERSONA_SKILLS,
  CREATOR_PERSONA_TIMELINE,
  CREATOR_PERSONA_WORKS,
  DEFAULT_CREATOR_PERSONA_CONFIG,
  type CreatorSkillNode,
  type CreatorWorkItem,
} from "./config";

export interface CreatorPersonaTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  const normalized =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean;
  const parsed = Number.parseInt(normalized, 16);
  if (Number.isNaN(parsed)) {
    return `rgba(167, 139, 250, ${alpha})`;
  }
  const r = (parsed >> 16) & 255;
  const g = (parsed >> 8) & 255;
  const b = parsed & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface HolographicPersonaCardProps {
  accentColor: string;
  isEditMode: boolean;
  onCopyEmail: () => void;
  copied: boolean;
}

function HolographicPersonaCard({
  accentColor,
  isEditMode,
  onCopyEmail,
  copied,
}: HolographicPersonaCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 35,
    active: false,
  });

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isEditMode) return;
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const ry = (px - 0.5) * 16;
      const rx = (0.5 - py) * 14;

      setTilt({
        rx,
        ry,
        gx: Math.round(px * 100),
        gy: Math.round(py * 100),
        active: true,
      });
    },
    [isEditMode]
  );

  const handlePointerLeave = useCallback(() => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 35, active: false });
  }, []);

  const profile = CREATOR_PERSONA_PROFILE;

  return (
    <div
      className="relative mx-auto w-full max-w-[400px]"
      style={{ perspective: "1200px" }}
    >
      {/* Soft ambient aura behind card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-[32px] opacity-45 blur-3xl transition-opacity duration-500"
        style={{
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, ${hexToRgba(accentColor, 0.42)}, rgba(56, 189, 248, 0.14) 55%, transparent 78%)`,
        }}
      />

      <div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative overflow-hidden rounded-[28px] border border-white/15 bg-[#0C0E16]/85 p-5 shadow-[0_28px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl transition-transform duration-200 ease-out will-change-transform"
        style={{
          transform: isEditMode
            ? "none"
            : `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Dynamic specular glare sheen following pointer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
          style={{
            opacity: tilt.active && !isEditMode ? 0.9 : 0.22,
            background: `radial-gradient(circle 260px at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.22), ${hexToRgba(accentColor, 0.16)} 36%, transparent 72%)`,
            mixBlendMode: "screen",
          }}
        />

        {/* Subtle prismatic top rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px"
          style={{
            background: `linear-gradient(90deg, transparent, ${hexToRgba(accentColor, 0.85)}, rgba(255,255,255,0.55), transparent)`,
          }}
        />

        {/* Card Header: Availability Pulse + Studio Serial */}
        <div className="relative z-10 mb-4 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium tracking-wide text-emerald-300">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            {profile.statusText}
          </span>
          <span className="font-mono text-[10px] tracking-[0.22em] text-white/45 uppercase">
            {profile.studioLabel} // ID·01
          </span>
        </div>

        {/* Portrait Image (Direct <img> for 1-click whiteboard avatar swap) */}
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#121521]">
          <div className="aspect-[4/4.3] w-full overflow-hidden">
            <img
              src={profile.avatar}
              alt={`${profile.name} 个人头像`}
              className="h-full w-full object-cover object-top transition-transform duration-700 ease-out"
              style={{
                transform:
                  tilt.active && !isEditMode ? "scale(1.035)" : "scale(1)",
              }}
            />
          </div>

          {/* Non-blocking subtle bottom gradient & badge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0C0E16] via-[#0C0E16]/55 to-transparent"
          />
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
            <div>
              <div className="text-lg font-semibold tracking-tight text-white">
                {profile.name}
              </div>
              <div className="font-mono text-[11px] text-white/65">
                {profile.handle}
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[10px] text-white/80 backdrop-blur-md">
              <MapPin className="h-3 w-3 text-white/60" />
              {profile.location}
            </span>
          </div>
        </div>

        {/* Role Tags */}
        <div className="relative z-10 mt-4 flex flex-wrap gap-1.5">
          {profile.roleTags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/75"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Bio Snippet */}
        <p className="relative z-10 mt-3.5 text-xs leading-relaxed text-white/60">
          {profile.bio}
        </p>

        {/* Card Footer Quick Action */}
        <div className="relative z-10 mt-4 flex items-center justify-between border-t border-white/10 pt-3.5">
          <div className="font-mono text-[11px] text-white/45">
            {profile.timezone} · 24h 内回复
          </div>
          <button
            type="button"
            onClick={onCopyEmail}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-medium text-white/90 transition hover:border-white/30 hover:bg-white/[0.12]"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                <span className="text-emerald-300">已复制</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 text-white/65" />
                <span>复制邮箱</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

interface MagneticBentoWorkCardProps {
  work: CreatorWorkItem;
  accentColor: string;
  isEditMode: boolean;
  onOpen: () => void;
}

function MagneticBentoWorkCard({
  work,
  accentColor,
  isEditMode,
  onOpen,
}: MagneticBentoWorkCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  const [hoverState, setHoverState] = useState({
    rx: 0,
    ry: 0,
    mx: 50,
    my: 50,
    hovered: false,
  });

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (isEditMode) return;
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;

      setHoverState({
        rx: (0.5 - py) * 6,
        ry: (px - 0.5) * 7,
        mx: Math.round(px * 100),
        my: Math.round(py * 100),
        hovered: true,
      });
    },
    [isEditMode]
  );

  const handlePointerLeave = useCallback(() => {
    setHoverState({ rx: 0, ry: 0, mx: 50, my: 50, hovered: false });
  }, []);

  const handleClick = useCallback(() => {
    if (isEditMode) return;
    onOpen();
  }, [isEditMode, onOpen]);

  return (
    <article
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      role={isEditMode ? undefined : "button"}
      tabIndex={isEditMode ? undefined : 0}
      onKeyDown={
        isEditMode
          ? undefined
          : (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpen();
              }
            }
      }
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-[26px] border border-white/10 bg-[#0D1018]/80 backdrop-blur-xl transition-all duration-300",
        work.span === "wide" ? "md:col-span-7" : "md:col-span-5",
        !isEditMode &&
          "cursor-pointer hover:border-white/25 hover:shadow-[0_24px_64px_rgba(0,0,0,0.55)]"
      )}
      style={{
        transform: isEditMode
          ? "none"
          : `perspective(1000px) rotateX(${hoverState.rx.toFixed(2)}deg) rotateY(${hoverState.ry.toFixed(2)}deg)`,
      }}
    >
      {/* Pointer-following subtle edge spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        style={{
          opacity: hoverState.hovered && !isEditMode ? 1 : 0,
          background: `radial-gradient(420px circle at ${hoverState.mx}% ${hoverState.my}%, ${hexToRgba(accentColor, 0.18)}, transparent 65%)`,
        }}
      />

      {/* Image Viewport (Direct <img> for whiteboard click selection) */}
      <div
        className={cn(
          "relative w-full overflow-hidden bg-[#121522]",
          work.span === "wide" ? "aspect-[16/10]" : "aspect-[4/3]"
        )}
      >
        <img
          src={work.image}
          alt={work.title}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1018] via-transparent to-black/25 opacity-75"
        />

        {/* Non-blocking top badges */}
        <div className="pointer-events-none absolute left-4 right-4 top-4 flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/15 bg-black/45 px-3 py-1 font-mono text-[11px] text-white/85 backdrop-blur-md">
            {work.index} · {work.year}
          </span>
          <span
            className="rounded-full border px-3 py-1 text-[11px] font-medium backdrop-blur-md"
            style={{
              borderColor: hexToRgba(accentColor, 0.35),
              backgroundColor: hexToRgba(accentColor, 0.16),
              color: "#F8FAFC",
            }}
          >
            {work.metrics}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="relative z-20 flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] tracking-[0.18em] text-white/45 uppercase">
                {work.enTitle}
              </p>
              <h3 className="mt-1 text-lg font-semibold tracking-tight text-white sm:text-xl">
                {work.title}
              </h3>
            </div>
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/75 transition duration-300 group-hover:border-white/35 group-hover:bg-white group-hover:text-[#07080C]"
            >
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-white/65">
            {work.summary}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
          <span className="text-xs text-white/50">{work.category}</span>
          <div className="flex flex-wrap gap-1.5">
            {work.stack.slice(0, 3).map((item) => (
              <span
                key={item}
                className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] text-white/65"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

interface SkillRadarPanelProps {
  skills: CreatorSkillNode[];
  accentColor: string;
  soundEnabled: boolean;
}

function SkillRadarPanel({
  skills,
  accentColor,
  soundEnabled,
}: SkillRadarPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(skills[0]?.id ?? "");

  const activeSkill =
    skills.find((s) => s.id === selectedId) ?? skills[0] ?? null;

  const size = 280;
  const center = size / 2;
  const maxRadius = 96;
  const count = skills.length;

  const pointFor = (idx: number, ratio: number) => {
    const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
    return {
      x: center + Math.cos(angle) * maxRadius * ratio,
      y: center + Math.sin(angle) * maxRadius * ratio,
    };
  };

  const rings = [0.33, 0.66, 1];
  const polygonPoints = skills
    .map((skill, idx) => {
      const pt = pointFor(idx, skill.level / 100);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(" ");

  const handleSelect = (id: string) => {
    setSelectedId(id);
    if (soundEnabled) tactileSound.playHover();
  };

  return (
    <div className="flex h-full flex-col justify-between rounded-[28px] border border-white/10 bg-[#0D1018]/80 p-6 backdrop-blur-xl sm:p-7">
      <div>
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] tracking-[0.22em] text-white/45 uppercase">
              CAPABILITY MATRIX
            </span>
            <h3 className="mt-1 text-xl font-semibold text-white">
              六维能力星图
            </h3>
          </div>
          {activeSkill && (
            <span
              className="rounded-full border px-3 py-1 font-mono text-xs font-medium"
              style={{
                borderColor: hexToRgba(accentColor, 0.4),
                backgroundColor: hexToRgba(accentColor, 0.14),
                color: "#F8FAFC",
              }}
            >
              {activeSkill.label} · {activeSkill.level}%
            </span>
          )}
        </div>

        {/* Interactive SVG Radar */}
        <div className="my-5 flex items-center justify-center">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="h-[250px] w-[250px] overflow-visible sm:h-[270px] sm:w-[270px]"
            role="img"
            aria-label="六维能力雷达图"
          >
            {/* Concentric hexagon rings */}
            {rings.map((ratio) => {
              const pts = skills
                .map((_, idx) => {
                  const pt = pointFor(idx, ratio);
                  return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                })
                .join(" ");
              return (
                <polygon
                  key={ratio}
                  points={pts}
                  fill="none"
                  stroke="rgba(255,255,255,0.09)"
                  strokeWidth={1}
                />
              );
            })}

            {/* Axis spokes */}
            {skills.map((skill, idx) => {
              const end = pointFor(idx, 1);
              const isSelected = skill.id === activeSkill?.id;
              return (
                <line
                  key={skill.id}
                  x1={center}
                  y1={center}
                  x2={end.x}
                  y2={end.y}
                  stroke={
                    isSelected
                      ? hexToRgba(accentColor, 0.8)
                      : "rgba(255,255,255,0.08)"
                  }
                  strokeWidth={isSelected ? 1.5 : 1}
                />
              );
            })}

            {/* Filled capability polygon */}
            <motion.polygon
              points={polygonPoints}
              initial={{ opacity: 0, scale: 0.88 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: `${center}px ${center}px` }}
              fill={hexToRgba(accentColor, 0.22)}
              stroke={accentColor}
              strokeWidth={2}
            />

            {/* Interactive vertices + labels */}
            {skills.map((skill, idx) => {
              const pt = pointFor(idx, skill.level / 100);
              const labelPt = pointFor(idx, 1.24);
              const isSelected = skill.id === activeSkill?.id;

              return (
                <g
                  key={skill.id}
                  onClick={() => handleSelect(skill.id)}
                  onMouseEnter={() => handleSelect(skill.id)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={10}
                      fill={hexToRgba(accentColor, 0.28)}
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 5 : 3.5}
                    fill={isSelected ? "#FFFFFF" : accentColor}
                    stroke="#07080C"
                    strokeWidth={1.5}
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="select-none text-[11px] font-medium transition-colors"
                    fill={isSelected ? "#FFFFFF" : "rgba(255,255,255,0.58)"}
                  >
                    {skill.shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Interactive Skill Pills */}
        <div className="flex flex-wrap gap-2">
          {skills.map((skill) => {
            const isSelected = skill.id === activeSkill?.id;
            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => handleSelect(skill.id)}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition",
                  isSelected
                    ? "text-white"
                    : "border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white"
                )}
                style={
                  isSelected
                    ? {
                        borderColor: hexToRgba(accentColor, 0.65),
                        backgroundColor: hexToRgba(accentColor, 0.2),
                      }
                    : undefined
                }
              >
                {skill.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Skill Detail Card */}
      {activeSkill && (
        <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-white">
              {activeSkill.label}
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/60">
              {activeSkill.category}维度
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-white/65">
            {activeSkill.description}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {activeSkill.tools.map((tool) => (
              <span
                key={tool}
                className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-white/75"
              >
                {tool}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const BOOKING_TOPICS = [
  "品牌官网定制",
  "个人交互名片",
  "创意动效开发",
  "设计系统顾问",
] as const;

export function CreatorPersonaTemplate({
  config,
  embedded = false,
}: CreatorPersonaTemplateProps) {
  const wb = useOptionalWhiteboard();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollLockRef = useRef<number>(0);

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [activeTab, setActiveTab] = useState<number>(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingTopic, setBookingTopic] = useState<string>(BOOKING_TOPICS[0]);
  const [bookingSubmitted, setBookingSubmitted] = useState(false);

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(DEFAULT_CREATOR_PERSONA_CONFIG);
    if (wb) {
      return wb.config;
    }
    if (!config) return base;
    return normalizeTemplateConfig(
      {
        ...base,
        ...config,
        enabledSections: {
          ...base.enabledSections,
          ...(config.enabledSections ?? {}),
        },
        plugins: normalizePluginBindings(config.plugins, base.plugins),
      },
      base
    );
  }, [wb, config]);

  const isEditMode = wb?.mode === "edit";
  const customMedia = wb?.customMedia ?? null;
  const effectivePlugins = mergedConfig.plugins;
  const accentColor = mergedConfig.accentColor || "#A78BFA";
  const soundEnabled = Boolean(effectivePlugins.soundEnabled);
  const pluginParams = effectivePlugins.pluginParams ?? {};

  const sections = useMemo(
    () => ({
      hero: mergedConfig.enabledSections?.hero ?? true,
      works: mergedConfig.enabledSections?.works ?? true,
      skills: mergedConfig.enabledSections?.skills ?? true,
      contact: mergedConfig.enabledSections?.contact ?? true,
    }),
    [mergedConfig.enabledSections]
  );

  // Close overlays cleanly when switching into whiteboard edit mode
  useEffect(() => {
    if (isEditMode) {
      setLightboxIndex(null);
      setBookingOpen(false);
    }
  }, [isEditMode]);

  // Keyboard navigation for work case lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % CREATOR_PERSONA_WORKS.length
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + CREATOR_PERSONA_WORKS.length) %
              CREATOR_PERSONA_WORKS.length
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex]);

  // Sync floating dock chapter tab with scroll viewport
  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return;
    }
    const entriesMap = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < scrollLockRef.current) return;
        entries.forEach((entry) => {
          entriesMap.set(
            entry.target.id,
            entry.isIntersecting ? entry.intersectionRatio : 0
          );
        });
        let bestIndex = -1;
        let bestRatio = 0;
        CREATOR_PERSONA_CHAPTERS.forEach((chapter, idx) => {
          const ratio = entriesMap.get(chapter.sectionDomId) ?? 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestIndex = idx;
          }
        });
        if (bestIndex >= 0) {
          setActiveTab(bestIndex);
        }
      },
      { threshold: [0.15, 0.35, 0.6], rootMargin: "-15% 0px -35% 0px" }
    );

    CREATOR_PERSONA_CHAPTERS.forEach((chapter) => {
      const el = document.getElementById(chapter.sectionDomId);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [sections]);

  const handleSelectChapter = useCallback(
    (index: number) => {
      setActiveTab(index);
      if (soundEnabled) tactileSound.playClick();
      const chapter = CREATOR_PERSONA_CHAPTERS[index];
      if (!chapter || isEditMode) return;
      scrollLockRef.current = Date.now() + 750;
      const target = document.getElementById(chapter.sectionDomId);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [isEditMode, soundEnabled]
  );

  const handleCopyEmail = useCallback(async () => {
    if (soundEnabled) tactileSound.playClick();
    const email = CREATOR_PERSONA_PROFILE.email;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email);
      }
    } catch {
      // Fallback gracefully when clipboard permissions are restricted
    }
    setCopiedEmail(true);
    window.setTimeout(() => {
      setCopiedEmail(false);
    }, 2400);
  }, [soundEnabled]);

  const handleOpenBooking = useCallback(() => {
    if (isEditMode) return;
    if (soundEnabled) tactileSound.playClick();
    setBookingSubmitted(false);
    setBookingOpen(true);
  }, [isEditMode, soundEnabled]);

  const activeWork =
    lightboxIndex !== null ? CREATOR_PERSONA_WORKS[lightboxIndex] : null;

  return (
    <div
      ref={rootRef}
      className="relative min-h-screen w-full overflow-x-clip bg-[#07080C] text-[#F4F5F8] selection:bg-violet-400/30 selection:text-white"
    >
      {/* Optional Preloader Curtain */}
      {effectivePlugins.enablePreloader && !isEditMode && !preloaderDone && (
        <CinematicPreloader
          brandText="LIN STUDIO"
          style="minimal-dot"
          bgColor="#07080C"
          accentColor={accentColor}
          contained={Boolean(embedded)}
          onComplete={() => setPreloaderDone(true)}
        />
      )}

      {/* Ambient Live Background Layer */}
      <div
        className={cn(
          "inset-0 z-0 overflow-hidden",
          embedded ? "absolute" : "fixed"
        )}
      >
        <EditableSlot
          id="stage"
          kind="stage"
          label="流体氛围背景画布"
          className="h-full w-full"
        >
          <StagePluginRenderer
            pluginId={effectivePlugins.stagePlugin}
            accentColor={accentColor}
            motionSpeed={mergedConfig.motionSpeed}
            params={pluginParams[effectivePlugins.stagePlugin]}
            enabled={mergedConfig.enableWebGL}
            className="h-full w-full"
            fallback={
              <div className="relative h-full w-full bg-[#07080C]">
                {customMedia?.dataUrl ? (
                  <>
                    <img
                      src={customMedia.dataUrl}
                      alt="自定义氛围背景"
                      className="h-full w-full object-cover"
                      style={{
                        objectPosition: `50% ${customMedia.focalY ?? 50}%`,
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[#07080C]"
                      style={{
                        opacity: Math.max(0.45, customMedia.dimOpacity ?? 0.65),
                      }}
                    />
                  </>
                ) : (
                  <MouseTrailFluidShader
                    colorA={accentColor}
                    colorB="#38BDF8"
                    colorC="#F472B6"
                    trailLength={24}
                    glowIntensity={0.62}
                    enabled={mergedConfig.enableWebGL && !isEditMode}
                    className="h-full w-full opacity-75"
                  />
                )}
              </div>
            }
          />
        </EditableSlot>

        {/* Subtle obsidian vignette & architectural hairline grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage:
              "radial-gradient(ellipse 85% 75% at 50% 20%, black 20%, transparent 90%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07080C]/55 via-[#07080C]/65 to-[#07080C]"
        />
      </div>

      {/* Main Content Foreground */}
      <div className="relative z-10 mx-auto max-w-[1240px] px-5 pb-28 sm:px-8 lg:px-10">
        {/* Top Minimal Header */}
        <header className="flex items-center justify-between py-6 sm:py-8">
          <EditableSlot
            id="brand"
            kind="brand"
            label="个人品牌名"
            inlineTextField="brandName"
          >
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-[#0D1018]/75 px-4 py-2 backdrop-blur-xl">
              <span
                className="h-2 w-2 rounded-full shadow-[0_0_12px_currentColor]"
                style={{ backgroundColor: accentColor, color: accentColor }}
              />
              <span className="text-xs font-medium tracking-[0.12em] text-white/95 sm:text-sm">
                {mergedConfig.brandName}
              </span>
            </div>
          </EditableSlot>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyEmail}
              className="hidden cursor-pointer items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs text-white/75 backdrop-blur-xl transition hover:border-white/25 hover:text-white sm:inline-flex"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-300">邮箱已复制</span>
                </>
              ) : (
                <>
                  <Mail className="h-3.5 w-3.5 text-white/55" />
                  <span>{CREATOR_PERSONA_PROFILE.email}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenBooking}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-[#07080C] transition hover:brightness-110"
              style={{ backgroundColor: accentColor }}
            >
              <span>{mergedConfig.ctaText}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        {/* SECTION 1: Hero & Interactive 3D Holographic Persona Card */}
        {sections.hero && (
          <section
            id="persona-hero"
            className="grid scroll-mt-10 grid-cols-1 items-center gap-12 pb-20 pt-6 lg:grid-cols-12 lg:gap-10 lg:py-16"
          >
            {/* Left: Editorial Creator Manifesto */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs text-white/75 backdrop-blur-md">
                <Sparkles
                  className="h-3.5 w-3.5"
                  style={{ color: accentColor }}
                />
                <span>个体引力 · 2026 交互作品名片</span>
              </div>

              <div className="mt-6">
                <EditableSlot
                  id="headline"
                  kind="headline"
                  label="主标题"
                  inlineTextField="heroTitle"
                >
                  <HeadlinePluginRenderer
                    pluginId={effectivePlugins.headlinePlugin}
                    text={mergedConfig.heroTitle}
                    accentColor={accentColor}
                    params={pluginParams[effectivePlugins.headlinePlugin]}
                    className="text-balance font-semibold tracking-[-0.03em] text-white"
                    fallback={
                      <h1 className="text-balance text-4xl font-semibold leading-[1.12] tracking-[-0.03em] text-white sm:text-5xl lg:text-[3.75rem]">
                        {mergedConfig.heroTitle}
                      </h1>
                    }
                  />
                </EditableSlot>
              </div>

              <EditableSlot
                id="subtitle"
                kind="subtitle"
                label="副标题简介"
                inlineTextField="heroSubtitle"
                className="mt-5 max-w-xl"
              >
                <p className="text-pretty text-base leading-relaxed text-white/68 sm:text-lg">
                  {mergedConfig.heroSubtitle}
                </p>
              </EditableSlot>

              {/* Hero CTA Group */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <EditableSlot
                  id="cta"
                  kind="cta"
                  label="主行动按钮"
                  inlineTextField="ctaText"
                >
                  <ButtonPluginRenderer
                    pluginId={effectivePlugins.buttonPlugin}
                    label={mergedConfig.ctaText}
                    accentColor={accentColor}
                    params={pluginParams[effectivePlugins.buttonPlugin]}
                    onClick={handleOpenBooking}
                    fallback={
                      <button
                        type="button"
                        onClick={handleOpenBooking}
                        className="group inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-sm font-medium text-[#07080C] shadow-[0_12px_36px_rgba(167,139,250,0.3)] transition duration-300 hover:brightness-110"
                        style={{ backgroundColor: accentColor }}
                      >
                        <Calendar className="h-4 w-4" />
                        <span>{mergedConfig.ctaText}</span>
                        <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </button>
                    }
                  />
                </EditableSlot>

                <button
                  type="button"
                  onClick={() => handleSelectChapter(1)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-medium text-white/90 backdrop-blur-md transition hover:border-white/30 hover:bg-white/[0.09]"
                >
                  <Layers className="h-4 w-4 text-white/65" />
                  <span>浏览代表作</span>
                </button>
              </div>

              {/* Creator Metrics Strip */}
              <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-7">
                {CREATOR_PERSONA_PROFILE.stats.map((stat) => (
                  <div key={stat.label}>
                    <div className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                      {stat.value}
                    </div>
                    <div className="mt-1 text-xs text-white/50">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Signature 3D Tilt Holographic Persona Card */}
            <div className="lg:col-span-5">
              <HolographicPersonaCard
                accentColor={accentColor}
                isEditMode={isEditMode}
                onCopyEmail={handleCopyEmail}
                copied={copiedEmail}
              />
            </div>
          </section>
        )}

        {/* SECTION 2: Bento Spatial Showcase */}
        {sections.works && (
          <section id="persona-works" className="scroll-mt-10 py-16 sm:py-24">
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="font-mono text-[11px] tracking-[0.24em] text-white/45 uppercase">
                  SELECTED WORKS · 01—04
                </span>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  代表作 · 空间陈列
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-white/60">
                每一件作品都从信息结构、视觉张力与物理动效三个维度共同打磨。点击卡片展开完整案例视窗。
              </p>
            </div>

            <EditableSlot
              id="gallery"
              kind="gallery"
              label="代表作空间陈列"
              className="w-full"
            >
              <GalleryPluginRenderer
                pluginId={effectivePlugins.galleryPlugin}
                accentColor={accentColor}
                params={pluginParams[effectivePlugins.galleryPlugin]}
                fallback={
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                    {CREATOR_PERSONA_WORKS.map((work, idx) => (
                      <MagneticBentoWorkCard
                        key={work.id}
                        work={work}
                        accentColor={accentColor}
                        isEditMode={isEditMode}
                        onOpen={() => {
                          if (soundEnabled) tactileSound.playClick();
                          setLightboxIndex(idx);
                        }}
                      />
                    ))}
                  </div>
                }
              />
            </EditableSlot>
          </section>
        )}

        {/* SECTION 3: Interactive Skill Radar & Timeline Highlights */}
        {sections.skills && (
          <section id="persona-skills" className="scroll-mt-10 py-16 sm:py-24">
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="font-mono text-[11px] tracking-[0.24em] text-white/45 uppercase">
                  SKILLS &amp; TRAJECTORY
                </span>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  能力星图与创作轨迹
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-white/60">
                点击或悬停雷达节点查看不同维度的工程与设计专长，右侧呈现近年独立与团队创作履历。
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <SkillRadarPanel
                  skills={CREATOR_PERSONA_SKILLS}
                  accentColor={accentColor}
                  soundEnabled={soundEnabled}
                />
              </div>

              <div className="rounded-[28px] border border-white/10 bg-[#0D1018]/80 p-6 backdrop-blur-xl sm:p-7 lg:col-span-7">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <span className="font-mono text-[11px] tracking-[0.22em] text-white/45 uppercase">
                      TIMELINE HIGHLIGHTS
                    </span>
                    <h3 className="mt-1 text-xl font-semibold text-white">
                      创作履历与里程碑
                    </h3>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-white/60">
                    2019 — 2026
                  </span>
                </div>

                <ol className="relative space-y-5 before:absolute before:bottom-3 before:left-[11px] before:top-3 before:w-px before:bg-gradient-to-b before:from-white/25 before:via-white/10 before:to-transparent">
                  {CREATOR_PERSONA_TIMELINE.map((item, idx) => (
                    <li key={item.id} className="relative pl-9">
                      <span
                        aria-hidden="true"
                        className="absolute left-[5px] top-2.5 h-3.5 w-3.5 rounded-full border-2 border-[#07080C]"
                        style={{
                          backgroundColor:
                            idx === 0 ? accentColor : "rgba(255,255,255,0.35)",
                          boxShadow:
                            idx === 0
                              ? `0 0 14px ${hexToRgba(accentColor, 0.8)}`
                              : undefined,
                        }}
                      />
                      <div className="rounded-2xl border border-white/8 bg-white/[0.025] p-4 transition hover:border-white/18 hover:bg-white/[0.045]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs text-white/55">
                            {item.period}
                          </span>
                          <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[10px] text-white/70">
                            {item.badge} · {item.location}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                          <h4 className="text-base font-semibold text-white">
                            {item.role}
                          </h4>
                          <span
                            className="text-xs font-medium"
                            style={{ color: accentColor }}
                          >
                            {item.organization}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-white/60 sm:text-sm">
                          {item.summary}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 4: Playful Interactive Contact Card & Footer */}
        {sections.contact && (
          <section id="persona-contact" className="scroll-mt-10 py-16 sm:py-24">
            <div className="relative overflow-hidden rounded-[32px] border border-white/12 bg-[#0D1018]/85 p-7 backdrop-blur-2xl sm:p-11 lg:p-14">
              {/* Ambient corner glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-35 blur-3xl"
                style={{ backgroundColor: accentColor }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-sky-400/20 opacity-40 blur-3xl"
              />

              <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[11px] tracking-[0.2em] text-white/70 uppercase">
                    LET&apos;S COLLABORATE
                  </span>
                  <h2 className="mt-4 text-balance text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-[2.6rem] lg:leading-[1.16]">
                    有一个值得被记住的想法？
                    <br />
                    <span style={{ color: accentColor }}>
                      一起把它做成可触摸的体验。
                    </span>
                  </h2>
                  <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/65 sm:text-base">
                    目前开放 2026 季度精选项目合作，涵盖品牌旗舰站、个人交互名片、创意动效原型与前端架构咨询。
                  </p>
                </div>

                <div className="flex flex-col gap-3.5 lg:col-span-5">
                  {/* Playful One-Click Copy Email Button */}
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="group relative flex w-full cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-2xl border border-white/15 bg-white/[0.05] px-5 py-4 text-left transition hover:border-white/30 hover:bg-white/[0.09]"
                  >
                    <div>
                      <div className="text-[11px] tracking-wider text-white/50 uppercase">
                        一键复制邮箱
                      </div>
                      <div className="mt-0.5 font-mono text-sm font-medium text-white sm:text-base">
                        {CREATOR_PERSONA_PROFILE.email}
                      </div>
                    </div>
                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition",
                        copiedEmail
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-white/10 text-white group-hover:bg-white group-hover:text-[#07080C]"
                      )}
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>已复制</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>复制</span>
                        </>
                      )}
                    </span>
                  </button>

                  {/* Book a Call / Quick Brief Button */}
                  <button
                    type="button"
                    onClick={handleOpenBooking}
                    className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-5 py-4 text-left text-[#07080C] transition hover:brightness-110"
                    style={{ backgroundColor: accentColor }}
                  >
                    <div>
                      <div className="text-[11px] font-medium tracking-wider text-[#07080C]/70 uppercase">
                        20 分钟轻量沟通
                      </div>
                      <div className="mt-0.5 text-base font-semibold">
                        {mergedConfig.ctaText} · 预约档期
                      </div>
                    </div>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#07080C]/15 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="h-5 w-5" />
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Minimalist Footer */}
            <footer className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/45 sm:flex-row">
              <span>
                © 2026 {mergedConfig.brandName} ·{" "}
                {CREATOR_PERSONA_PROFILE.studioLabel}
              </span>
              <span className="font-mono">
                CRAFTED WITH PRECISION &amp; LIGHT
              </span>
            </footer>
          </section>
        )}
      </div>

      {/* Floating Interactive Dock Chapter Switcher */}
      <nav
        aria-label="章节切换导航"
        className={cn(
          "z-40 flex justify-center px-4",
          embedded
            ? "sticky bottom-5 mt-2"
            : "pointer-events-none fixed inset-x-0 bottom-5"
        )}
      >
        <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#0B0D14]/85 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
          {CREATOR_PERSONA_CHAPTERS.map((chapter, idx) => {
            const isActive = activeTab === idx;
            return (
              <button
                key={chapter.id}
                type="button"
                data-testid={`persona-tab-${idx}`}
                aria-current={isActive ? "page" : undefined}
                onClick={() => handleSelectChapter(idx)}
                className={cn(
                  "relative cursor-pointer rounded-full px-3.5 py-2 text-xs font-medium transition-colors sm:px-4 sm:text-[13px]",
                  isActive
                    ? "text-[#07080C]"
                    : "text-white/70 hover:text-white"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="creator-persona-dock-pill"
                    transition={{
                      type: "spring",
                      stiffness: 420,
                      damping: 32,
                    }}
                    className="absolute inset-0 rounded-full"
                    style={{ backgroundColor: accentColor }}
                  />
                )}
                <span className="relative z-10">{chapter.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Expandable Case Preview Lightbox (Disabled in Edit Mode) */}
      <AnimatePresence>
        {activeWork && !isEditMode && (
          <motion.div
            key="work-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ type: "spring", stiffness: 360, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[28px] border border-white/15 bg-[#0C0E16] shadow-[0_32px_100px_rgba(0,0,0,0.8)]"
            >
              <button
                type="button"
                aria-label="关闭案例预览"
                onClick={() => setLightboxIndex(null)}
                className="absolute right-4 top-4 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/55 text-white/85 backdrop-blur-md transition hover:bg-white hover:text-[#07080C]"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="aspect-[16/9] w-full overflow-hidden bg-[#121521]">
                <img
                  src={activeWork.image}
                  alt={activeWork.title}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs tracking-[0.2em] text-white/45 uppercase">
                      {activeWork.index} · {activeWork.enTitle} ·{" "}
                      {activeWork.year}
                    </p>
                    <h3 className="mt-1 text-2xl font-semibold text-white">
                      {activeWork.title}
                    </h3>
                  </div>
                  <span
                    className="rounded-full border px-3.5 py-1 text-xs font-medium"
                    style={{
                      borderColor: hexToRgba(accentColor, 0.4),
                      backgroundColor: hexToRgba(accentColor, 0.16),
                      color: "#F8FAFC",
                    }}
                  >
                    {activeWork.metrics}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-white/70 sm:text-base">
                  {activeWork.summary}
                </p>

                <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-2">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-white/45">
                      核心亮点
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs text-white/75">
                      {activeWork.highlights.map((hl) => (
                        <li key={hl} className="flex items-start gap-2">
                          <span
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: accentColor }}
                          />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-white/45">
                      角色与技术栈
                    </div>
                    <div className="mt-2 text-xs text-white/80">
                      {activeWork.role}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {activeWork.stack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] text-white/75"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null
                          ? 0
                          : (prev - 1 + CREATOR_PERSONA_WORKS.length) %
                            CREATOR_PERSONA_WORKS.length
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs text-white/80 transition hover:bg-white/10"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>上一案例</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null
                          ? 0
                          : (prev + 1) % CREATOR_PERSONA_WORKS.length
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs text-white/80 transition hover:bg-white/10"
                  >
                    <span>下一案例</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Booking Modal (Disabled in Edit Mode) */}
      <AnimatePresence>
        {bookingOpen && !isEditMode && (
          <motion.div
            key="booking-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setBookingOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-[28px] border border-white/15 bg-[#0C0E16] p-6 shadow-[0_28px_80px_rgba(0,0,0,0.8)] sm:p-7"
            >
              <button
                type="button"
                aria-label="关闭预约弹窗"
                onClick={() => setBookingOpen(false)}
                className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white/75 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              {bookingSubmitted ? (
                <div className="py-6 text-center">
                  <div
                    className="mx-auto flex h-12 w-12 items-center justify-center rounded-full text-[#07080C]"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Check className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-xl font-semibold text-white">
                    预约意向已收到
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">
                    感谢联络！我会在 24 小时内通过邮件与你确认具体的沟通时间与方案细节。
                  </p>
                  <button
                    type="button"
                    onClick={() => setBookingOpen(false)}
                    className="mt-6 cursor-pointer rounded-full border border-white/15 bg-white/10 px-6 py-2.5 text-xs font-medium text-white transition hover:bg-white/20"
                  >
                    返回作品名片
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (soundEnabled) tactileSound.playClick();
                    setBookingSubmitted(true);
                  }}
                >
                  <span className="font-mono text-[11px] tracking-[0.2em] text-white/45 uppercase">
                    BOOK A SESSION
                  </span>
                  <h3 className="mt-1 text-xl font-semibold text-white">
                    预约交流 · {CREATOR_PERSONA_PROFILE.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-white/55">
                    选择合作方向并留下联系方式，我将尽快回复档期与初步建议。
                  </p>

                  <div className="mt-5">
                    <div className="mb-2 text-xs text-white/70">合作方向</div>
                    <div className="flex flex-wrap gap-2">
                      {BOOKING_TOPICS.map((topic) => {
                        const active = bookingTopic === topic;
                        return (
                          <button
                            key={topic}
                            type="button"
                            onClick={() => setBookingTopic(topic)}
                            className={cn(
                              "cursor-pointer rounded-full border px-3 py-1.5 text-xs transition",
                              active
                                ? "text-[#07080C] font-medium"
                                : "border-white/12 bg-white/[0.04] text-white/70 hover:border-white/25"
                            )}
                            style={
                              active
                                ? {
                                    backgroundColor: accentColor,
                                    borderColor: accentColor,
                                  }
                                : undefined
                            }
                          >
                            {topic}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    <input
                      type="text"
                      required
                      placeholder="你的称呼 / 品牌名"
                      className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-white/35 focus:outline-none"
                    />
                    <input
                      type="email"
                      required
                      placeholder="联系邮箱或微信号"
                      className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-white/35 focus:outline-none"
                    />
                    <textarea
                      rows={3}
                      placeholder="简述项目目标与期望上线时间（选填）"
                      className="w-full resize-none rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-white/35 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="mt-5 w-full cursor-pointer rounded-full py-3 text-sm font-medium text-[#07080C] transition hover:brightness-110"
                    style={{ backgroundColor: accentColor }}
                  >
                    发送预约意向
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
