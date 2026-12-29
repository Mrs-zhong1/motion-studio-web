"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Search, Sparkles, X } from "lucide-react";
import { MOTION_COMPONENTS } from "@/data/components-registry";
import type { MotionComponentMeta } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface EffectsPickerModalProps {
  open: boolean;
  mode?: "insert" | "replace";
  currentEffectId?: string;
  onClose: () => void;
  onSelectEffect: (componentId: string, label: string) => void;
}

type EffectCategoryTab = "all" | "optical" | "physics3d" | "motion";

const OPTICAL_SHADER_IDS = new Set([
  "aurora-fluid-shader",
  "liquid-glass-grid",
  "silk-wave-shader",
  "chromatic-blob-shader",
  "fluted-glass-shader",
  "ascii-dither-shader",
  "mouse-trail-fluid-shader",
  "mesh-aurora-gradient",
]);

const PHYSICS_3D_IDS = new Set([
  "particle-field-3d",
  "spatial-camera-3d",
  "interactive-globe-3d",
]);

function getEffectBucket(comp: MotionComponentMeta): Exclude<EffectCategoryTab, "all"> {
  if (OPTICAL_SHADER_IDS.has(comp.id)) return "optical";
  if (PHYSICS_3D_IDS.has(comp.id) || comp.category === "interaction") {
    return "physics3d";
  }
  return "motion";
}

function getBucketBadge(bucket: Exclude<EffectCategoryTab, "all">): string {
  switch (bucket) {
    case "optical":
      return "光学着色器";
    case "physics3d":
      return "物理与 3D";
    case "motion":
      return "动效装饰";
  }
}

const CLEAN_DESCRIPTIONS: Record<string, string> = {
  "chromatic-blob-shader":
    "旗舰影院级柔光虹彩弥散流体光斑着色器，结合有机融球势场与径向 RGB 色散采样，呈现通透的珠光玻璃氛围背景。",
  "interactive-dock":
    "桌面级弹簧磁感放大悬浮程序坞，基于物理引擎实时计算光标距离，丝滑驱动图标尺寸、悬浮中文提示与激活态微光。",
};

function getCleanDescription(comp: MotionComponentMeta): string {
  return CLEAN_DESCRIPTIONS[comp.id] ?? comp.description;
}

const PREVIEW_GRADIENTS: Record<string, string> = {
  "aurora-fluid-shader":
    "radial-gradient(circle at 22% 30%, #38BDF8 0%, transparent 58%), radial-gradient(circle at 78% 70%, #F472B6 0%, transparent 56%), linear-gradient(135deg, #070B16 0%, #312E81 55%, #0F172A 100%)",
  "liquid-glass-grid":
    "repeating-linear-gradient(90deg, rgba(56,189,248,0.18) 0 1px, transparent 1px 16px), repeating-linear-gradient(0deg, rgba(56,189,248,0.14) 0 1px, transparent 1px 16px), radial-gradient(circle at 60% 42%, rgba(56,189,248,0.55), #060B18 72%)",
  "particle-field-3d":
    "radial-gradient(circle at 30% 35%, rgba(165,243,252,0.75) 0%, transparent 32%), radial-gradient(circle at 72% 60%, rgba(129,140,248,0.6) 0%, transparent 45%), radial-gradient(circle at 50% 50%, #0E172A 0%, #03060E 100%)",
  "silk-wave-shader":
    "radial-gradient(ellipse at 32% 38%, rgba(226,199,181,0.78) 0%, transparent 52%), radial-gradient(ellipse at 72% 68%, rgba(201,168,106,0.42) 0%, transparent 58%), linear-gradient(145deg, #0C0D14 0%, #26212C 52%, #111118 100%)",
  "chromatic-blob-shader":
    "radial-gradient(circle at 28% 40%, #6366F1 0%, transparent 52%), radial-gradient(circle at 68% 35%, #EC4899 0%, transparent 50%), radial-gradient(circle at 55% 78%, #38BDF8 0%, transparent 52%), #080915",
  "fluted-glass-shader":
    "repeating-linear-gradient(90deg, rgba(255,255,255,0.22) 0px, rgba(56,189,248,0.28) 4px, rgba(5,8,17,0.72) 8px, rgba(129,140,248,0.32) 12px), linear-gradient(135deg, #050811 0%, #1E293B 50%, #0C4A6E 100%)",
  "ascii-dither-shader":
    "radial-gradient(rgba(56,189,248,0.72) 1.5px, transparent 1.5px), radial-gradient(circle at 65% 45%, rgba(56,189,248,0.36), #050811 72%)",
  "mouse-trail-fluid-shader":
    "conic-gradient(from 135deg at 50% 50%, #070A14, #38BDF8, #818CF8, #F472B6, #070A14)",
  "mesh-aurora-gradient":
    "radial-gradient(circle at 20% 25%, #38BDF8 0%, transparent 48%), radial-gradient(circle at 80% 25%, #818CF8 0%, transparent 48%), radial-gradient(circle at 55% 82%, #F472B6 0%, transparent 52%), #070B14",
  "spatial-camera-3d":
    "radial-gradient(circle at 50% 42%, rgba(56,189,248,0.5) 0%, transparent 55%), linear-gradient(135deg, #070A14 0%, #172554 55%, #090D18 100%)",
  "interactive-globe-3d":
    "radial-gradient(circle at 50% 50%, rgba(56,189,248,0.62) 0%, rgba(14,116,144,0.35) 38%, rgba(7,11,22,0.96) 64%)",
};

function getTilePreviewStyle(comp: MotionComponentMeta): React.CSSProperties {
  const custom = PREVIEW_GRADIENTS[comp.id];
  if (custom) {
    return {
      backgroundImage: custom,
      backgroundSize: comp.id === "ascii-dither-shader" ? "10px 10px, 100% 100%" : "100% 100%",
    };
  }

  const bucket = getEffectBucket(comp);
  if (bucket === "physics3d") {
    return {
      backgroundImage:
        "radial-gradient(circle at 24% 30%, rgba(56,189,248,0.45) 0%, transparent 55%), radial-gradient(circle at 78% 72%, rgba(168,85,247,0.42) 0%, transparent 55%), linear-gradient(135deg, #0B1020 0%, #1E1B4B 100%)",
    };
  }
  return {
    backgroundImage:
      "radial-gradient(circle at 28% 35%, rgba(245,158,11,0.42) 0%, transparent 52%), radial-gradient(circle at 76% 68%, rgba(244,114,182,0.42) 0%, transparent 56%), linear-gradient(135deg, #0E1019 0%, #1F1B2E 100%)",
  };
}

export function EffectsPickerModal({
  open,
  mode = "insert",
  currentEffectId,
  onClose,
  onSelectEffect,
}: EffectsPickerModalProps) {
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<EffectCategoryTab>("all");

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const counts = useMemo(() => {
    let optical = 0;
    let physics3d = 0;
    let motion = 0;
    for (const comp of MOTION_COMPONENTS) {
      const b = getEffectBucket(comp);
      if (b === "optical") optical += 1;
      else if (b === "physics3d") physics3d += 1;
      else motion += 1;
    }
    return {
      all: MOTION_COMPONENTS.length,
      optical,
      physics3d,
      motion,
    };
  }, []);

  const filteredComponents = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return MOTION_COMPONENTS.filter((comp) => {
      const bucket = getEffectBucket(comp);
      if (activeTab !== "all" && bucket !== activeTab) {
        return false;
      }
      if (!trimmed) return true;
      return (
        comp.nameZh.toLowerCase().includes(trimmed) ||
        comp.name.toLowerCase().includes(trimmed) ||
        comp.id.toLowerCase().includes(trimmed) ||
        comp.description.toLowerCase().includes(trimmed) ||
        comp.tags.some((t) => t.toLowerCase().includes(trimmed))
      );
    });
  }, [query, activeTab]);

  if (!open) return null;

  const tabs: Array<{ id: EffectCategoryTab; label: string; count: number }> = [
    { id: "all", label: "全部效果", count: counts.all },
    { id: "optical", label: "光学着色器", count: counts.optical },
    { id: "physics3d", label: "物理与 3D", count: counts.physics3d },
    { id: "motion", label: "动效装饰", count: counts.motion },
  ];

  return (
    <div
      data-wb-chrome="true"
      data-testid="effects-picker-modal"
      role="dialog"
      aria-modal="true"
      aria-label={mode === "replace" ? "更换特效材质" : "特效与着色器素材库"}
      onClick={onClose}
      className="fixed inset-0 z-[105] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[84vh] w-full max-w-[820px] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0B0E17]/98 text-white shadow-[0_32px_90px_rgba(0,0,0,0.75)]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-[#38BDF8]/35 bg-[#38BDF8]/15 text-[#38BDF8]">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-white">
                {mode === "replace" ? "更换特效材质 · 全站素材库" : "特效与着色器素材库"}
              </h2>
              <p className="mt-0.5 text-[11px] text-white/55">
                {mode === "replace"
                  ? "点击任意效果卡片即可实时替换当前选中特效层，保留位置、尺寸与混合模式"
                  : `已直连全站 ${MOTION_COMPONENTS.length} 款光学着色器与交互动效，点击任意卡片立即叠加到画布`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭特效素材库"
            className="rounded-xl border border-white/10 bg-white/[0.04] p-1.5 text-white/65 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search + Category Tabs */}
        <div className="flex flex-col gap-3 border-b border-white/10 bg-white/[0.02] px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition",
                    active
                      ? "bg-[#38BDF8] text-[#050811] shadow-[0_0_20px_rgba(56,189,248,0.35)]"
                      : "border border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 text-[10px]",
                      active ? "bg-black/15 text-[#050811]" : "bg-white/10 text-white/55"
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-white/45" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索着色器、玻璃、粒子..."
              className="w-full rounded-full border border-white/12 bg-black/45 py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-white/40 outline-none transition focus:border-[#38BDF8]"
            />
          </div>
        </div>

        {/* Visual Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {filteredComponents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Sparkles className="mb-3 h-8 w-8 text-white/25" />
              <div className="text-sm font-medium text-white/75">
                未找到匹配的特效素材
              </div>
              <p className="mt-1 text-xs text-white/45">
                试试搜索“极光”、“玻璃”、“丝绸”或切换至全部效果
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredComponents.map((comp) => {
                const bucket = getEffectBucket(comp);
                const isActive = currentEffectId === comp.id;
                const cleanDesc = getCleanDescription(comp);
                return (
                  <button
                    key={comp.id}
                    type="button"
                    data-testid={`effect-card-${comp.id}`}
                    onClick={() => {
                      onSelectEffect(comp.id, comp.nameZh);
                      onClose();
                    }}
                    className={cn(
                      "group flex flex-col overflow-hidden rounded-2xl border text-left transition-all duration-200 hover:-translate-y-0.5",
                      isActive
                        ? "border-[#38BDF8] bg-[#38BDF8]/10 ring-1 ring-[#38BDF8]/50"
                        : "border-white/10 bg-white/[0.03] hover:border-[#38BDF8]/55 hover:bg-white/[0.06]"
                    )}
                  >
                    {/* Visual Gradient Preview Tile */}
                    <div
                      style={getTilePreviewStyle(comp)}
                      className="relative h-24 w-full overflow-hidden border-b border-white/10"
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E17]/80 via-transparent to-transparent" />
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className="rounded-full border border-white/15 bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-md">
                          {getBucketBadge(bucket)}
                        </span>
                        {comp.usesWebGL && (
                          <span className="rounded-full border border-[#38BDF8]/35 bg-[#38BDF8]/20 px-1.5 py-0.5 text-[9px] font-semibold text-[#7DD3FC] backdrop-blur-md">
                            WebGL
                          </span>
                        )}
                      </div>

                      {isActive && (
                        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#38BDF8] px-2 py-0.5 text-[10px] font-semibold text-[#050811] shadow">
                          <Check className="h-2.5 w-2.5" />
                          <span>当前使用</span>
                        </span>
                      )}

                      <div className="absolute right-2.5 bottom-2 left-2.5 flex items-center justify-between">
                        <span className="truncate font-mono text-[10px] text-white/65">
                          {comp.name}
                        </span>
                        <span className="rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                          {mode === "replace" ? "点击替换" : "点击插入"}
                        </span>
                      </div>
                    </div>

                    {/* Text Meta */}
                    <div className="flex flex-1 flex-col p-3">
                      <div className="text-xs font-semibold text-white group-hover:text-[#7DD3FC]">
                        {comp.nameZh}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-white/55">
                        {cleanDesc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
