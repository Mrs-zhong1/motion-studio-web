"use client";

import React from "react";
import {
  Sparkles,
  X,
  RotateCcw,
  Layers,
  Type,
  MousePointerClick,
  LayoutGrid,
  Clapperboard,
  Volume2,
  VolumeX,
  Cpu,
  Eye,
  EyeOff,
} from "lucide-react";
import type { TemplateSectionSpec } from "@/lib/motion/types";
import { tactileSound } from "@/lib/motion/TactileSoundEngine";
import {
  useOptionalWhiteboard,
  type EditableSlotKind,
} from "@/lib/whiteboard";
import { cn } from "@/lib/utils";

export interface FloatingInspectorProps {
  /** Optional section descriptors for friendly section visibility toggles */
  sections?: TemplateSectionSpec[];
}

const ACCENT_SWATCHES = [
  { hex: "#38BDF8", label: "冰川蓝" },
  { hex: "#6366F1", label: "靛蓝紫" },
  { hex: "#D94E28", label: "朱砂橙" },
  { hex: "#F97316", label: "博朗橙" },
  { hex: "#10B981", label: "翡翠绿" },
  { hex: "#EC4899", label: "霓虹洋红" },
  { hex: "#E2C7B5", label: "香槟金" },
  { hex: "#F8FAFC", label: "极简白" },
] as const;

const STAGE_PLUGINS = [
  { id: "default", label: "默认" },
  { id: "spatial-camera-3d", label: "3D 空间摄影机" },
  { id: "interactive-globe-3d", label: "3D 飞线地球" },
  { id: "aurora-fluid-shader", label: "流体极光" },
  { id: "silk-wave-shader", label: "液态丝绸" },
  { id: "chromatic-blob-shader", label: "弥散光球" },
  { id: "liquid-glass-grid", label: "液态玻璃" },
  { id: "particle-field-3d", label: "3D 星云粒子" },
] as const;

const HEADLINE_PLUGINS = [
  { id: "default", label: "默认" },
  { id: "kinetic-split-headline", label: "中文拆字升起" },
  { id: "scramble-decode-text", label: "矩阵字符解码" },
  { id: "scroll-highlight-story", label: "滚动逐词点亮" },
] as const;

const BUTTON_PLUGINS = [
  { id: "default", label: "默认" },
  { id: "magnetic-button", label: "弹簧磁吸按钮" },
] as const;

const GALLERY_PLUGINS = [
  { id: "default", label: "默认" },
  { id: "infinite-drag-canvas", label: "2.5D 无限拖拽画布" },
  { id: "card-stack-deck", label: "物理拖拽叠卡" },
  { id: "scroll-explode-viewer", label: "Apple 5层爆炸拆解" },
  { id: "curtain-reveal-image", label: "电影帷幕遮罩图" },
] as const;

const QUICK_SLOTS: {
  id: string;
  kind: EditableSlotKind;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "stage",
    kind: "stage",
    label: "背景画布",
    shortLabel: "选背景画布",
    icon: Layers,
  },
  {
    id: "headline",
    kind: "headline",
    label: "主标题",
    shortLabel: "选主标题",
    icon: Type,
  },
  {
    id: "cta",
    kind: "cta",
    label: "主按钮",
    shortLabel: "选按钮",
    icon: MousePointerClick,
  },
  {
    id: "gallery",
    kind: "gallery",
    label: "交互画廊",
    shortLabel: "选画廊",
    icon: LayoutGrid,
  },
  {
    id: "preloader",
    kind: "preloader",
    label: "开场帷幕",
    shortLabel: "开场帷幕",
    icon: Clapperboard,
  },
];

const FALLBACK_SECTION_LABELS: Record<string, string> = {
  hero: "首屏舞台",
  manifesto: "品牌宣言",
  gallery: "作品画廊",
  services: "服务能力",
  workflow: "交互工作流",
  bento: "Bento 矩阵",
  pricing: "定价方案",
  craft: "工艺拆解",
  specs: "参数矩阵",
  story: "长篇叙事",
  archive: "典藏档案",
  projects: "空间项目",
  studio: "事务所简介",
  reel: "宽银幕样片",
  credits: "主创字幕",
  lookbook: "高定画册",
  atelier: "工坊工艺",
  exhibitions: "当期展览",
  collection: "馆藏目录",
  chapters: "叙事章节",
  metrics: "数据指标",
  cta: "收尾行动",
};

function getTextFieldMeta(kind: EditableSlotKind): {
  field: "brandName" | "heroTitle" | "heroSubtitle" | "ctaText";
  placeholder: string;
  multiline: boolean;
} | null {
  switch (kind) {
    case "brand":
      return {
        field: "brandName",
        placeholder: "输入品牌 / 工作室名称...",
        multiline: false,
      };
    case "headline":
      return {
        field: "heroTitle",
        placeholder: "输入首屏大标题...",
        multiline: false,
      };
    case "subtitle":
      return {
        field: "heroSubtitle",
        placeholder: "输入副标题或宣言导语...",
        multiline: true,
      };
    case "cta":
      return {
        field: "ctaText",
        placeholder: "输入主按钮文案...",
        multiline: false,
      };
    default:
      return null;
  }
}

export function FloatingInspector({ sections }: FloatingInspectorProps) {
  const wb = useOptionalWhiteboard();

  // Render ONLY in edit mode. Never render any backdrop or blur overlay.
  if (!wb || wb.mode !== "edit") {
    return null;
  }

  const {
    config,
    selectedSlot,
    selectSlot,
    updateConfig,
    updatePlugins,
    resetToDefault,
    showToast,
  } = wb;

  const isTextSlot =
    selectedSlot !== null &&
    (selectedSlot.kind === "brand" ||
      selectedSlot.kind === "headline" ||
      selectedSlot.kind === "subtitle" ||
      selectedSlot.kind === "cta");

  const textMeta = selectedSlot ? getTextFieldMeta(selectedSlot.kind) : null;

  const sectionEntries =
    sections && sections.length > 0
      ? sections.map((s) => ({
          id: s.id,
          label: s.label,
          enabled: config.enabledSections[s.id] !== false,
        }))
      : Object.keys(config.enabledSections).map((id) => ({
          id,
          label: FALLBACK_SECTION_LABELS[id] ?? id,
          enabled: config.enabledSections[id] !== false,
        }));

  const renderAccentSwatches = () => (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-[11px] font-medium text-white/55">品牌色</span>
      {ACCENT_SWATCHES.map((swatch) => {
        const active =
          config.accentColor.toLowerCase() === swatch.hex.toLowerCase();
        return (
          <button
            key={swatch.hex}
            type="button"
            title={`${swatch.label} (${swatch.hex})`}
            aria-label={`选择品牌色 ${swatch.label}`}
            onClick={() => {
              tactileSound.playClick();
              updateConfig({ accentColor: swatch.hex });
            }}
            className={cn(
              "h-5 w-5 rounded-full border transition-transform hover:scale-110",
              active
                ? "scale-110 border-white ring-2 ring-[#38BDF8]/80"
                : "border-white/25"
            )}
            style={{ backgroundColor: swatch.hex }}
          />
        );
      })}
      <label
        title="自定义取色"
        className="ml-0.5 inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] font-mono text-white/75 transition hover:border-white/30 hover:text-white"
      >
        <input
          type="color"
          value={config.accentColor}
          onChange={(e) => updateConfig({ accentColor: e.target.value })}
          className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
        />
        <span>{config.accentColor.toUpperCase()}</span>
      </label>
    </div>
  );

  // Unselected state: compact 1-line hint pill + quick-pick slot buttons
  if (!selectedSlot) {
    return (
      <div
        role="region"
        aria-label="白板编辑提示栏"
        className="fixed bottom-4 left-1/2 z-[75] w-[min(760px,calc(100vw-24px))] -translate-x-1/2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-[#0C101A]/95 px-3.5 py-2.5 text-white shadow-[0_18px_50px_rgba(0,0,0,0.55)]">
          <div className="flex min-w-0 items-center gap-2 text-xs text-white/85">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
            <span className="truncate">
              ✨ 白板编辑已开启 — 点击页面上任意文字、背景、按钮或画廊即可直接修改并挂载 22 大动效积木
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_SLOTS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    selectSlot({
                      id: item.id,
                      kind: item.kind,
                      label: item.label,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-white/85 transition hover:border-[#38BDF8]/60 hover:bg-[#38BDF8]/15 hover:text-[#38BDF8]"
                >
                  <Icon className="h-3 w-3" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label={`正在编辑：${selectedSlot.label}`}
      onClick={(e) => e.stopPropagation()}
      className="fixed bottom-4 left-1/2 z-[75] w-[min(760px,calc(100vw-24px))] -translate-x-1/2"
    >
      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0B0F19]/96 text-white shadow-[0_22px_64px_rgba(0,0,0,0.62)]">
        {/* Compact Inspector Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: config.accentColor || "#38BDF8" }}
            />
            <span className="text-xs font-semibold tracking-tight text-white">
              正在编辑：{selectedSlot.label}
            </span>
            <div className="hidden items-center gap-1 pl-2 sm:flex">
              {QUICK_SLOTS.map((slot) => {
                const active = selectedSlot.kind === slot.kind;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() =>
                      selectSlot({
                        id: slot.id,
                        kind: slot.kind,
                        label: slot.label,
                      })
                    }
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] transition",
                      active
                        ? "bg-[#38BDF8]/20 font-medium text-[#38BDF8]"
                        : "text-white/50 hover:bg-white/10 hover:text-white/85"
                    )}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={resetToDefault}
              title="恢复模板默认配置"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-white/65 transition hover:border-white/25 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">重置</span>
            </button>
            <button
              type="button"
              onClick={() => {
                tactileSound.playClick();
                selectSlot(null);
              }}
              aria-label="关闭属性面板"
              className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Dynamic Inspector Body */}
        <div className="space-y-2.5 px-3.5 py-3">
          {/* 1. Text Slots: brand / headline / subtitle / cta */}
          {isTextSlot && textMeta && (
            <>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                {textMeta.multiline ? (
                  <textarea
                    rows={2}
                    value={config[textMeta.field]}
                    onChange={(e) =>
                      updateConfig({ [textMeta.field]: e.target.value })
                    }
                    placeholder={textMeta.placeholder}
                    className="w-full resize-none rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-sm text-white placeholder:text-white/35 focus:border-[#38BDF8] focus:outline-none"
                  />
                ) : (
                  <input
                    type="text"
                    value={config[textMeta.field]}
                    onChange={(e) =>
                      updateConfig({ [textMeta.field]: e.target.value })
                    }
                    placeholder={textMeta.placeholder}
                    className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-sm text-white placeholder:text-white/35 focus:border-[#38BDF8] focus:outline-none"
                  />
                )}
              </div>

              {selectedSlot.kind === "headline" && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-medium text-white/55">
                    标题动效积木
                  </span>
                  {HEADLINE_PLUGINS.map((plugin) => {
                    const active = config.plugins.headlinePlugin === plugin.id;
                    return (
                      <button
                        key={plugin.id}
                        type="button"
                        onClick={() => {
                          tactileSound.playClick();
                          updatePlugins({ headlinePlugin: plugin.id });
                          showToast(`已切换主标题动效：${plugin.label}`, plugin.id);
                        }}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                          active
                            ? "border-[#38BDF8] bg-[#38BDF8] text-[#050811]"
                            : "border-white/15 bg-white/5 text-white/80 hover:border-[#38BDF8]/50 hover:text-white"
                        )}
                      >
                        {plugin.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedSlot.kind === "cta" && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-medium text-white/55">
                    按钮动效积木
                  </span>
                  {BUTTON_PLUGINS.map((plugin) => {
                    const active = config.plugins.buttonPlugin === plugin.id;
                    return (
                      <button
                        key={plugin.id}
                        type="button"
                        onClick={() => {
                          tactileSound.playClick();
                          updatePlugins({ buttonPlugin: plugin.id });
                          showToast(`已切换按钮动效：${plugin.label}`, plugin.id);
                        }}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                          active
                            ? "border-[#38BDF8] bg-[#38BDF8] text-[#050811]"
                            : "border-white/15 bg-white/5 text-white/80 hover:border-[#38BDF8]/50 hover:text-white"
                        )}
                      >
                        {plugin.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {renderAccentSwatches()}
            </>
          )}

          {/* 2. Stage / Background 3D & WebGL Plugin Picker */}
          {selectedSlot.kind === "stage" && (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-medium text-white/55">
                  背景 / 3D 积木
                </span>
                {STAGE_PLUGINS.map((plugin) => {
                  const active = config.plugins.stagePlugin === plugin.id;
                  return (
                    <button
                      key={plugin.id}
                      type="button"
                      onClick={() => {
                        tactileSound.playChime();
                        updateConfig({
                          enableWebGL:
                            plugin.id === "default" ? config.enableWebGL : true,
                          plugins: {
                            ...config.plugins,
                            stagePlugin: plugin.id,
                          },
                        });
                        showToast(`已挂载背景积木：${plugin.label}`, plugin.id);
                      }}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                        active
                          ? "border-[#38BDF8] bg-[#38BDF8] text-[#050811]"
                          : "border-white/15 bg-white/5 text-white/80 hover:border-[#38BDF8]/50 hover:text-white"
                      )}
                    >
                      {plugin.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      tactileSound.playClick();
                      updateConfig({ enableWebGL: !config.enableWebGL });
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                      config.enableWebGL
                        ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-300"
                        : "border-white/15 bg-white/5 text-white/60"
                    )}
                  >
                    <Cpu className="h-3 w-3" />
                    <span>
                      WebGL / 3D {config.enableWebGL ? "已开启" : "已关闭"}
                    </span>
                  </button>

                  <label className="inline-flex items-center gap-2 text-[11px] text-white/75">
                    <span>速率</span>
                    <input
                      type="range"
                      min={0.5}
                      max={2}
                      step={0.1}
                      value={config.motionSpeed}
                      onChange={(e) =>
                        updateConfig({ motionSpeed: parseFloat(e.target.value) })
                      }
                      className="h-1.5 w-24 cursor-pointer accent-[#38BDF8]"
                    />
                    <span className="w-8 font-mono text-[#38BDF8]">
                      {config.motionSpeed.toFixed(1)}x
                    </span>
                  </label>
                </div>

                {renderAccentSwatches()}
              </div>
            </>
          )}

          {/* 3. Gallery Plugin Picker */}
          {selectedSlot.kind === "gallery" && (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-medium text-white/55">
                  交互画廊积木
                </span>
                {GALLERY_PLUGINS.map((plugin) => {
                  const active = config.plugins.galleryPlugin === plugin.id;
                  return (
                    <button
                      key={plugin.id}
                      type="button"
                      onClick={() => {
                        tactileSound.playChime();
                        updatePlugins({ galleryPlugin: plugin.id });
                        showToast(`已切换画廊积木：${plugin.label}`, plugin.id);
                      }}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                        active
                          ? "border-[#38BDF8] bg-[#38BDF8] text-[#050811]"
                          : "border-white/15 bg-white/5 text-white/80 hover:border-[#38BDF8]/50 hover:text-white"
                      )}
                    >
                      {plugin.label}
                    </button>
                  );
                })}
              </div>
              {renderAccentSwatches()}
            </>
          )}

          {/* 4. Preloader, Tactile Sound & Section Visibility */}
          {selectedSlot.kind === "preloader" && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = !config.plugins.enablePreloader;
                    tactileSound.playClick();
                    updatePlugins({ enablePreloader: next });
                    showToast(
                      next ? "已开启电影开场帷幕" : "已关闭电影开场帷幕",
                      "cinematic-preloader"
                    );
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition",
                    config.plugins.enablePreloader
                      ? "border-[#38BDF8] bg-[#38BDF8] text-[#050811]"
                      : "border-white/15 bg-white/5 text-white/80 hover:border-white/30"
                  )}
                >
                  <Clapperboard className="h-3.5 w-3.5" />
                  <span>
                    电影开场帷幕：{config.plugins.enablePreloader ? "开启" : "关闭"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = !config.plugins.soundEnabled;
                    tactileSound.setEnabled(next);
                    if (next) tactileSound.playChime();
                    updatePlugins({ soundEnabled: next });
                    showToast(
                      next ? "已开启微交互轻触音效" : "已静音微交互音效",
                      "tactile-sound-pad"
                    );
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition",
                    config.plugins.soundEnabled
                      ? "border-emerald-400/60 bg-emerald-400/15 text-emerald-300"
                      : "border-white/15 bg-white/5 text-white/80 hover:border-white/30"
                  )}
                >
                  {config.plugins.soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  <span>
                    微交互轻触音效：{config.plugins.soundEnabled ? "开启" : "静音"}
                  </span>
                </button>
              </div>

              {sectionEntries.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="mr-1 text-[11px] font-medium text-white/55">
                    页面区块
                  </span>
                  {sectionEntries.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        tactileSound.playClick();
                        updateConfig({
                          enabledSections: {
                            ...config.enabledSections,
                            [sec.id]: !sec.enabled,
                          },
                        });
                      }}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] transition",
                        sec.enabled
                          ? "border-white/25 bg-white/10 text-white"
                          : "border-white/10 bg-transparent text-white/40 line-through"
                      )}
                    >
                      {sec.enabled ? (
                        <Eye className="h-3 w-3 text-[#38BDF8]" />
                      ) : (
                        <EyeOff className="h-3 w-3 text-white/35" />
                      )}
                      <span>{sec.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
