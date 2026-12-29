"use client";

import React, { useRef, useState } from "react";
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
  ImagePlus,
  Trash2,
  ArrowUpToLine,
  ArrowDownToLine,
  Move,
  Film,
} from "lucide-react";
import type { TemplateSectionSpec } from "@/lib/motion/types";
import { tactileSound } from "@/lib/motion/TactileSoundEngine";
import {
  useOptionalWhiteboard,
  type CustomMediaEffect,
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

const CUSTOM_MEDIA_EFFECTS: { id: CustomMediaEffect; label: string }[] = [
  { id: "ken-burns", label: "电影推镜" },
  { id: "parallax-dof", label: "2.5D 景深" },
  { id: "liquid-ripple", label: "液态波纹" },
  { id: "soft-blur", label: "柔焦光场" },
  { id: "static", label: "静态" },
];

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
  { id: "scroll-explode-viewer", label: "5层爆炸拆解" },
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
    shortLabel: "背景与图片",
    icon: Layers,
  },
  {
    id: "headline",
    kind: "headline",
    label: "主标题",
    shortLabel: "主标题",
    icon: Type,
  },
  {
    id: "cta",
    kind: "cta",
    label: "主按钮",
    shortLabel: "主按钮",
    icon: MousePointerClick,
  },
  {
    id: "gallery",
    kind: "gallery",
    label: "交互画廊",
    shortLabel: "画廊",
    icon: LayoutGrid,
  },
  {
    id: "preloader",
    kind: "preloader",
    label: "开场帷幕",
    shortLabel: "帷幕与区块",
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

const MAX_UPLOAD_DIMENSION = 1600;

async function compressImageFileToDataUrl(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Invalid file reader result"));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const srcW = img.naturalWidth || img.width || 1;
        const srcH = img.naturalHeight || img.height || 1;
        const ratio = Math.min(
          1,
          MAX_UPLOAD_DIMENSION / Math.max(srcW, srcH, 1)
        );
        const dstW = Math.max(1, Math.round(srcW * ratio));
        const dstH = Math.max(1, Math.round(srcH * ratio));

        const canvas = document.createElement("canvas");
        canvas.width = dstW;
        canvas.height = dstH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, dstW, dstH);

        const webpUrl = canvas.toDataURL("image/webp", 0.84);
        if (webpUrl.startsWith("data:image/webp")) {
          resolve(webpUrl);
          return;
        }
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export function FloatingInspector({ sections }: FloatingInspectorProps) {
  const wb = useOptionalWhiteboard();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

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
    getNodeTransform,
    updateNodeTransform,
    resetNodeTransform,
    customMedia,
    setCustomMedia,
    updateCustomMedia,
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
  const activeTransform = selectedSlot
    ? getNodeTransform(selectedSlot.id)
    : null;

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

  const handleImageFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingImage(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setCustomMedia({
        dataUrl,
        fileName: file.name,
        effect: "parallax-dof",
        dimOpacity: 0.35,
        filmGrain: true,
        focalY: 50,
      });
      tactileSound.playChime();
      showToast(`已应用自定义背景图「${file.name}」`);
    } catch {
      showToast("图片读取失败，请尝试换一张本地图片");
    } finally {
      setUploadingImage(false);
    }
  };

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
        className="ml-0.5 inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-white/75 transition hover:border-white/30 hover:text-white"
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
        className="fixed bottom-4 left-1/2 z-[75] w-[min(780px,calc(100vw-24px))] -translate-x-1/2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-[#0C101A]/96 px-3.5 py-2.5 text-white shadow-[0_18px_50px_rgba(0,0,0,0.55)]">
          <div className="flex min-w-0 items-center gap-2 text-xs text-white/85">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
            <span className="truncate">
              点击或拖拽页面元素自由排版 · 双击文字即时改字 · 点击背景可上传本地图片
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

  const isNonStageSlot = selectedSlot.kind !== "stage";

  return (
    <div
      role="region"
      aria-label={`正在编辑：${selectedSlot.label}`}
      onClick={(e) => e.stopPropagation()}
      className="fixed bottom-4 left-1/2 z-[75] w-[min(780px,calc(100vw-24px))] -translate-x-1/2"
    >
      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0B0F19]/97 text-white shadow-[0_22px_64px_rgba(0,0,0,0.62)]">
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
              <span className="hidden sm:inline">全部重置</span>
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
        <div className="max-h-[42vh] space-y-2.5 overflow-y-auto px-3.5 py-3">
          {/* Position & Size Controls for all non-stage slots */}
          {isNonStageSlot && activeTransform && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/65">
                  <Move className="h-3 w-3 text-[#38BDF8]" />
                  <span>位置与尺寸</span>
                </span>

                <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-[#38BDF8]">
                  X: {Math.round(activeTransform.x)} · Y:{" "}
                  {Math.round(activeTransform.y)}
                </span>

                <label className="inline-flex items-center gap-1.5 text-[11px] text-white/75">
                  <span>缩放</span>
                  <input
                    type="range"
                    min={0.6}
                    max={1.6}
                    step={0.05}
                    value={activeTransform.scale}
                    onChange={(e) =>
                      updateNodeTransform(selectedSlot.id, {
                        scale: parseFloat(e.target.value),
                      })
                    }
                    className="h-1.5 w-20 cursor-pointer accent-[#38BDF8]"
                  />
                  <span className="w-9 font-mono text-[#38BDF8]">
                    {activeTransform.scale.toFixed(2)}x
                  </span>
                </label>

                {isTextSlot && (
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-white/75">
                    <span>字号</span>
                    <input
                      type="range"
                      min={12}
                      max={96}
                      step={1}
                      value={activeTransform.fontSize ?? 32}
                      onChange={(e) =>
                        updateNodeTransform(selectedSlot.id, {
                          fontSize: parseInt(e.target.value, 10),
                        })
                      }
                      className="h-1.5 w-20 cursor-pointer accent-[#38BDF8]"
                    />
                    <span className="w-10 font-mono text-[#38BDF8]">
                      {activeTransform.fontSize
                        ? `${activeTransform.fontSize}px`
                        : "默认"}
                    </span>
                  </label>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    tactileSound.playClick();
                    updateNodeTransform(selectedSlot.id, {
                      zIndex: Math.max((activeTransform.zIndex ?? 10) + 10, 30),
                    });
                  }}
                  title="置于顶层"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2 py-1 text-[11px] text-white/80 transition hover:border-[#38BDF8]/50 hover:text-white"
                >
                  <ArrowUpToLine className="h-3 w-3" />
                  <span>置顶</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    tactileSound.playClick();
                    updateNodeTransform(selectedSlot.id, { zIndex: 1 });
                  }}
                  title="置于底层"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2 py-1 text-[11px] text-white/80 transition hover:border-[#38BDF8]/50 hover:text-white"
                >
                  <ArrowDownToLine className="h-3 w-3" />
                  <span>置底</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    tactileSound.playClick();
                    updateNodeTransform(selectedSlot.id, {
                      hidden: !activeTransform.hidden,
                    });
                  }}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] transition",
                    activeTransform.hidden
                      ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
                      : "border-white/12 bg-white/5 text-white/80 hover:border-[#38BDF8]/50 hover:text-white"
                  )}
                >
                  {activeTransform.hidden ? (
                    <>
                      <Eye className="h-3 w-3" />
                      <span>显示</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3 w-3" />
                      <span>隐藏</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    tactileSound.playClick();
                    resetNodeTransform(selectedSlot.id);
                    showToast(`已复位「${selectedSlot.label}」位置与尺寸`);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2 py-1 text-[11px] text-white/75 transition hover:border-white/30 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>复位位置</span>
                </button>
              </div>
            </div>
          )}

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

          {/* 2. Stage / Custom Local Image Upload + Motion Processing + 3D/WebGL Plugin Picker */}
          {selectedSlot.kind === "stage" && (
            <>
              {/* Local Image Upload + Real-Time Motion Processing */}
              <div className="space-y-2 rounded-xl border border-[#38BDF8]/25 bg-[#38BDF8]/[0.05] px-3 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      data-testid="whiteboard-image-upload"
                      onChange={handleImageFileChange}
                      className="sr-only"
                    />
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => {
                        tactileSound.playClick();
                        fileInputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#38BDF8] px-3 py-1.5 text-xs font-semibold text-[#050811] shadow-sm transition hover:bg-[#56CAF9] disabled:opacity-50"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>
                        {uploadingImage ? "正在处理图片..." : "上传本地图片"}
                      </span>
                    </button>
                    <span className="text-[11px] text-white/65">
                      {customMedia?.fileName
                        ? `当前背景：${customMedia.fileName}`
                        : "支持 JPG / PNG / WebP，自动优化并叠加实时动效"}
                    </span>
                  </div>

                  {customMedia && (
                    <button
                      type="button"
                      onClick={() => {
                        tactileSound.playClick();
                        setCustomMedia(null);
                        showToast("已清除自定义背景图片");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-200 transition hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>清除自定义图片</span>
                    </button>
                  )}
                </div>

                {customMedia && (
                  <div className="space-y-2 border-t border-white/10 pt-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[11px] font-medium text-white/60">
                        图片动效加工
                      </span>
                      {CUSTOM_MEDIA_EFFECTS.map((eff) => {
                        const active = customMedia.effect === eff.id;
                        return (
                          <button
                            key={eff.id}
                            type="button"
                            onClick={() => {
                              tactileSound.playClick();
                              updateCustomMedia({ effect: eff.id });
                            }}
                            className={cn(
                              "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition",
                              active
                                ? "border-[#38BDF8] bg-[#38BDF8] text-[#050811]"
                                : "border-white/15 bg-white/5 text-white/80 hover:border-[#38BDF8]/50 hover:text-white"
                            )}
                          >
                            {eff.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-white/75">
                        <span>暗化遮罩</span>
                        <input
                          type="range"
                          min={0}
                          max={0.8}
                          step={0.05}
                          value={customMedia.dimOpacity}
                          onChange={(e) =>
                            updateCustomMedia({
                              dimOpacity: parseFloat(e.target.value),
                            })
                          }
                          className="h-1.5 w-20 cursor-pointer accent-[#38BDF8]"
                        />
                        <span className="w-8 font-mono text-[#38BDF8]">
                          {Math.round(customMedia.dimOpacity * 100)}%
                        </span>
                      </label>

                      <label className="inline-flex items-center gap-1.5 text-[11px] text-white/75">
                        <span>焦点位置</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={customMedia.focalY}
                          onChange={(e) =>
                            updateCustomMedia({
                              focalY: parseInt(e.target.value, 10),
                            })
                          }
                          className="h-1.5 w-20 cursor-pointer accent-[#38BDF8]"
                        />
                        <span className="w-8 font-mono text-[#38BDF8]">
                          {Math.round(customMedia.focalY)}%
                        </span>
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          tactileSound.playClick();
                          updateCustomMedia({ filmGrain: !customMedia.filmGrain });
                        }}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition",
                          customMedia.filmGrain
                            ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-300"
                            : "border-white/15 bg-white/5 text-white/65"
                        )}
                      >
                        <Film className="h-3 w-3" />
                        <span>
                          胶片颗粒：{customMedia.filmGrain ? "开启" : "关闭"}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 3D / WebGL Stage Plugin Switcher */}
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
