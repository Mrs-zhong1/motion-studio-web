"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Link2,
  Palette,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Wallpaper,
} from "lucide-react";
import {
  compressImageFileToDataUrl,
  DEFAULT_UNIVERSAL_OVERRIDE,
  EFFECT_PALETTE_PRESETS,
  GLOBAL_MOOD_PRESETS,
  normalizeMultilineText,
  useWhiteboard,
  type CustomMediaEffect,
  type EffectBlendMode,
  type EffectLayerOrder,
  type EffectPlacement,
  type ElementFontFamily,
  type ElementTextAlign,
  type FreeButtonSize,
  type FreeButtonVariant,
  type ImageFilterEffect,
  type MotionPreset,
  type MotionTrigger,
} from "@/lib/whiteboard";
import { cn } from "@/lib/utils";
import { EffectsPickerModal } from "./EffectsPickerModal";

export interface StudioRightInspectorProps {
  className?: string;
}

const COLOR_DOTS = [
  { label: "纯白", value: "#FFFFFF" },
  { label: "深墨", value: "#0B0F19" },
  { label: "晴空蓝", value: "#38BDF8" },
  { label: "暖琥珀", value: "#F59E0B" },
  { label: "霓虹粉", value: "#F472B6" },
  { label: "翡翠绿", value: "#34D399" },
];

const FONT_FAMILY_OPTIONS: Array<{ id: ElementFontFamily; label: string }> = [
  { id: "sans", label: "黑体" },
  { id: "serif", label: "衬线" },
  { id: "mono", label: "等宽" },
];

const TEXT_ALIGN_OPTIONS: Array<{ id: ElementTextAlign; label: string }> = [
  { id: "left", label: "左" },
  { id: "center", label: "中" },
  { id: "right", label: "右" },
];

const BUTTON_VARIANT_OPTIONS: Array<{
  id: FreeButtonVariant;
  label: string;
}> = [
  { id: "solid", label: "实心" },
  { id: "glass", label: "液态玻璃" },
  { id: "gradient-fill", label: "渐变填充" },
  { id: "gradient-border", label: "流光描边" },
  { id: "outline", label: "极简线框" },
  { id: "brutal", label: "硬核波普" },
];

const BUTTON_SIZE_OPTIONS: Array<{ id: FreeButtonSize; label: string }> = [
  { id: "sm", label: "小" },
  { id: "md", label: "中" },
  { id: "lg", label: "大" },
];

const STAGE_EFFECT_OPTIONS = [
  { id: "default", label: "默认" },
  { id: "aurora-fluid-shader", label: "流体极光" },
  { id: "silk-wave-shader", label: "液态丝绸" },
  { id: "chromatic-blob-shader", label: "弥散光球" },
  { id: "liquid-glass-grid", label: "液态玻璃" },
  { id: "fluted-glass-shader", label: "长虹玻璃" },
  { id: "ascii-dither-shader", label: "点阵光场" },
  { id: "mouse-trail-fluid-shader", label: "流体光带" },
  { id: "mesh-aurora-gradient", label: "四色网格" },
];

const FREE_EFFECT_OPTIONS = [
  { id: "fluted-glass-shader", label: "长虹玻璃" },
  { id: "aurora-fluid-shader", label: "流体极光" },
  { id: "silk-wave-shader", label: "液态丝绸" },
  { id: "chromatic-blob-shader", label: "弥散光球" },
  { id: "ascii-dither-shader", label: "点阵光场" },
  { id: "mouse-trail-fluid-shader", label: "流体光带" },
  { id: "mesh-aurora-gradient", label: "四色网格" },
];

const EFFECT_PLACEMENT_OPTIONS: Array<{ id: EffectPlacement; label: string }> = [
  { id: "feathered-patch", label: "局部羽化光斑" },
  { id: "ambient-backdrop", label: "全局氛围背景" },
];

const EFFECT_BLEND_OPTIONS: Array<{ id: EffectBlendMode; label: string }> = [
  { id: "screen", label: "滤色" },
  { id: "soft-light", label: "柔光" },
  { id: "overlay", label: "叠加" },
  { id: "normal", label: "正常" },
];

const EFFECT_LAYER_ORDER_OPTIONS: Array<{ id: EffectLayerOrder; label: string }> = [
  { id: "behind-content", label: "置于文字后" },
  { id: "above-content", label: "置于最前" },
];

const TRIGGER_OPTIONS: Array<{ id: MotionTrigger; label: string }> = [
  { id: "enter", label: "入场" },
  { id: "scroll", label: "滚动" },
  { id: "hover", label: "悬停" },
];

const MOTION_PRESET_OPTIONS: Array<{ id: MotionPreset; label: string }> = [
  { id: "none", label: "无" },
  { id: "float-up", label: "轻盈上浮" },
  { id: "zoom-focus", label: "缩放聚焦" },
  { id: "parallax", label: "滚动视差" },
  { id: "hover-scale", label: "悬停放大" },
  { id: "magnetic", label: "磁吸跟随" },
  { id: "text-reveal", label: "逐字浮现" },
];

const TEXTURE_FILTER_OPTIONS: Array<{ id: ImageFilterEffect; label: string }> = [
  { id: "none", label: "原图" },
  { id: "ken-burns", label: "电影推镜" },
  { id: "parallax-dof", label: "景深视差" },
  { id: "soft-blur", label: "柔焦氛围" },
  { id: "film-grain", label: "胶片颗粒" },
];

export function StudioRightInspector({ className }: StudioRightInspectorProps) {
  const {
    mode,
    config,
    customMedia,
    setCustomMedia,
    updateCustomMedia,
    updatePlugins,
    universalOverrides,
    freeNodes,
    scannedLayers,
    selectedElementId,
    selectedElementKind,
    selectedElementLabel,
    selectElement,
    updateElementOverride,
    resetElementOverride,
    updateFreeNode,
    duplicateFreeNode,
    deleteFreeNode,
    applyGlobalMood,
    triggerMotionReplay,
    showToast,
  } = useWhiteboard();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [effectsModalOpen, setEffectsModalOpen] = useState(false);
  const elementFileRef = useRef<HTMLInputElement | null>(null);
  const bgFileRef = useRef<HTMLInputElement | null>(null);

  const activeFreeNode = useMemo(
    () =>
      selectedElementId
        ? freeNodes.find((n) => n.id === selectedElementId) ?? null
        : null,
    [freeNodes, selectedElementId]
  );

  const activeScannedLayer = useMemo(
    () =>
      selectedElementId
        ? scannedLayers.find((l) => l.id === selectedElementId) ?? null
        : null,
    [scannedLayers, selectedElementId]
  );

  if (mode !== "edit") {
    return null;
  }

  const effectiveKind =
    !selectedElementId || selectedElementId === "page-background"
      ? "background"
      : activeFreeNode?.kind ?? selectedElementKind ?? "background";

  const isBackground = effectiveKind === "background";
  const isImage = effectiveKind === "image" || effectiveKind === "free-image";
  const isTextLike =
    effectiveKind === "text" ||
    effectiveKind === "button" ||
    effectiveKind === "free-text" ||
    effectiveKind === "free-button";
  const isFreeButton = effectiveKind === "free-button";
  const isFreeEffect = effectiveKind === "free-effect";

  const domOverride =
    !isBackground && !activeFreeNode && selectedElementId
      ? universalOverrides[selectedElementId] ?? DEFAULT_UNIVERSAL_OVERRIDE
      : DEFAULT_UNIVERSAL_OVERRIDE;

  const headerTitle = isBackground
    ? "页面背景"
    : selectedElementLabel || activeFreeNode?.label || activeScannedLayer?.label || "选中元素";

  const currentTrigger: MotionTrigger = activeFreeNode
    ? activeFreeNode.trigger ?? "enter"
    : domOverride.trigger ?? "enter";

  const currentMotionPreset: MotionPreset = activeFreeNode
    ? activeFreeNode.motionPreset ?? "none"
    : domOverride.motionPreset ?? "none";

  const currentScale = activeFreeNode ? activeFreeNode.scale : domOverride.scale;
  const currentX = activeFreeNode ? activeFreeNode.x : domOverride.dx;
  const currentY = activeFreeNode ? activeFreeNode.y : domOverride.dy;
  const currentHidden = activeFreeNode
    ? Boolean(activeFreeNode.hidden)
    : Boolean(domOverride.hidden);

  const currentTextValue = activeFreeNode
    ? activeFreeNode.text ?? ""
    : domOverride.text ?? activeScannedLayer?.previewText ?? "";

  const currentColor = activeFreeNode
    ? activeFreeNode.color ?? ""
    : domOverride.color ?? "";

  const currentFontFamily = activeFreeNode
    ? activeFreeNode.fontFamily
    : domOverride.fontFamily;

  const currentTextAlign = activeFreeNode
    ? activeFreeNode.textAlign
    : domOverride.textAlign;

  const currentOpacity = domOverride.opacity ?? 1;
  const currentBorderRadius = domOverride.borderRadius ?? 0;

  // Map background customMedia effect to Card 3 pill
  const currentTextureFilter: ImageFilterEffect = isBackground
    ? customMedia?.filmGrain
      ? "film-grain"
      : customMedia?.effect === "ken-burns"
        ? "ken-burns"
        : customMedia?.effect === "parallax-dof"
          ? "parallax-dof"
          : customMedia?.effect === "soft-blur"
            ? "soft-blur"
            : "none"
    : domOverride.imageFilter ?? "none";

  const handleElementImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !selectedElementId) return;

    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1600);
      if (activeFreeNode) {
        updateFreeNode(activeFreeNode.id, {
          imageSrc: dataUrl,
          label: file.name.slice(0, 18),
        });
      } else {
        updateElementOverride(selectedElementId, { imageSrc: dataUrl });
      }
      showToast("已替换当前选中图片");
    } catch {
      showToast("图片读取失败，请尝试 JPG / PNG / WebP 格式");
    }
  };

  const handleBackgroundImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1920);
      setCustomMedia({
        dataUrl,
        fileName: file.name,
        effect: customMedia?.effect ?? "ken-burns",
        dimOpacity: customMedia?.dimOpacity ?? 0.32,
        filmGrain: customMedia?.filmGrain ?? false,
        focalY: customMedia?.focalY ?? 50,
      });
      showToast("已更换页面背景图片");
    } catch {
      showToast("背景图片读取失败，请稍后重试");
    }
  };

  const handleTriggerChange = (trigger: MotionTrigger) => {
    if (activeFreeNode) {
      updateFreeNode(activeFreeNode.id, { trigger });
    } else if (selectedElementId && !isBackground) {
      updateElementOverride(selectedElementId, { trigger });
    }
  };

  const handleMotionPresetChange = (motionPreset: MotionPreset) => {
    if (activeFreeNode) {
      updateFreeNode(activeFreeNode.id, { motionPreset });
    } else if (selectedElementId && !isBackground) {
      updateElementOverride(selectedElementId, { motionPreset });
    }
    triggerMotionReplay();
  };

  const handleTextureFilterChange = (filter: ImageFilterEffect) => {
    if (isBackground) {
      if (!customMedia) {
        showToast("请先上传背景图片再应用质感加工");
        return;
      }
      if (filter === "film-grain") {
        updateCustomMedia({ filmGrain: !customMedia.filmGrain });
      } else {
        const mapped: CustomMediaEffect =
          filter === "none" ? "static" : filter;
        updateCustomMedia({ effect: mapped, filmGrain: false });
      }
    } else if (selectedElementId && !activeFreeNode) {
      updateElementOverride(selectedElementId, { imageFilter: filter });
    }
  };

  return (
    <>
      {/* Mobile toggle pill (< md) */}
      {!mobileOpen && (
        <button
          type="button"
          data-wb-chrome="true"
          onClick={() => setMobileOpen(true)}
          className="fixed top-14 right-3 z-[72] inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0C101A]/95 px-3 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur-md md:hidden"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#38BDF8]" />
          <span>属性</span>
        </button>
      )}

      <aside
        data-wb-chrome="true"
        aria-label="右侧属性与动效面板"
        className={cn(
          "fixed top-12 right-0 bottom-0 z-[70] flex w-[264px] flex-col border-l border-white/10 bg-[#0B0D14]/95 text-white backdrop-blur-xl transition-transform duration-200",
          mobileOpen ? "translate-x-0" : "translate-x-full md:translate-x-0",
          className
        )}
      >
        {/* Header: Current Selection Summary */}
        <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2.5">
          <div className="min-w-0">
            <div className="text-[10px] font-medium tracking-wider text-[#38BDF8]">
              {isBackground ? "画布背景" : "当前选中"}
            </div>
            <div className="truncate text-xs font-semibold text-white">
              {headerTitle}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="收起右侧面板"
            className="rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white md:hidden"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-3">
          {/* Card 1: 内容与位置 */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
            <div className="mb-2.5 text-[11px] font-semibold text-white/85">
              内容与位置
            </div>

            {/* Image / Free-Image Controls */}
            {isImage && (
              <div className="space-y-3">
                <input
                  ref={elementFileRef}
                  data-testid="element-image-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleElementImageUpload}
                />
                <button
                  type="button"
                  onClick={() => elementFileRef.current?.click()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#38BDF8] px-3 py-2 text-xs font-semibold text-[#050811] transition hover:bg-[#7DD3FC]"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>替换这张图片</span>
                </button>
                <p className="text-[10px] leading-relaxed text-white/45">
                  请确保上传图片拥有合法使用权，仅保存在本地与导出包中
                </p>

                {!activeFreeNode && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-white/65">
                      <span>圆角</span>
                      <span>{currentBorderRadius}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={48}
                      step={2}
                      value={currentBorderRadius}
                      onChange={(e) => {
                        if (!selectedElementId) return;
                        updateElementOverride(selectedElementId, {
                          borderRadius: Number(e.target.value),
                        });
                      }}
                      className="h-1.5 w-full cursor-pointer accent-[#38BDF8]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Text / Button Controls */}
            {isTextLike && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-[11px] text-white/60">
                    文案内容
                  </label>
                  <textarea
                    rows={3}
                    value={currentTextValue}
                    onChange={(e) => {
                      const val = normalizeMultilineText(e.target.value);
                      if (activeFreeNode) {
                        updateFreeNode(activeFreeNode.id, { text: val });
                      } else if (selectedElementId) {
                        updateElementOverride(selectedElementId, { text: val });
                      }
                    }}
                    placeholder="输入文案（支持回车换行）..."
                    className="w-full resize-y rounded-xl border border-white/12 bg-black/40 px-2.5 py-1.5 text-xs leading-relaxed text-white outline-none transition focus:border-[#38BDF8]"
                  />
                </div>

                {/* Font Size A- / A+ */}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-white/65">字号</span>
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (activeFreeNode) {
                          updateFreeNode(activeFreeNode.id, {
                            fontSize: Math.max(12, (activeFreeNode.fontSize ?? 24) - 2),
                          });
                        } else if (selectedElementId) {
                          updateElementOverride(selectedElementId, {
                            fontSizeDelta: (domOverride.fontSizeDelta ?? 0) - 2,
                          });
                        }
                      }}
                      className="rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-white hover:bg-white/12"
                    >
                      A-
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (activeFreeNode) {
                          updateFreeNode(activeFreeNode.id, {
                            fontSize: Math.min(96, (activeFreeNode.fontSize ?? 24) + 2),
                          });
                        } else if (selectedElementId) {
                          updateElementOverride(selectedElementId, {
                            fontSizeDelta: (domOverride.fontSizeDelta ?? 0) + 2,
                          });
                        }
                      }}
                      className="rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-white hover:bg-white/12"
                    >
                      A+
                    </button>
                  </div>
                </div>

                {/* 字体气质 (sans / serif / mono) */}
                <div className="space-y-1">
                  <span className="block text-[11px] text-white/65">
                    字体气质
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/35 p-1">
                    {FONT_FAMILY_OPTIONS.map((opt) => {
                      const active = (currentFontFamily ?? "sans") === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (activeFreeNode) {
                              updateFreeNode(activeFreeNode.id, {
                                fontFamily: opt.id,
                              });
                            } else if (selectedElementId) {
                              updateElementOverride(selectedElementId, {
                                fontFamily: opt.id,
                              });
                            }
                          }}
                          className={cn(
                            "rounded-lg py-1 text-[11px] font-medium transition",
                            active
                              ? "bg-white text-[#080B12]"
                              : "text-white/70 hover:text-white"
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 对齐方式 (left / center / right) */}
                <div className="space-y-1">
                  <span className="block text-[11px] text-white/65">
                    对齐方式
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/35 p-1">
                    {TEXT_ALIGN_OPTIONS.map((opt) => {
                      const active = currentTextAlign === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (activeFreeNode) {
                              updateFreeNode(activeFreeNode.id, {
                                textAlign: opt.id,
                              });
                            } else if (selectedElementId) {
                              updateElementOverride(selectedElementId, {
                                textAlign: opt.id,
                              });
                            }
                          }}
                          className={cn(
                            "rounded-lg py-1 text-[11px] font-medium transition",
                            active
                              ? "bg-white text-[#080B12]"
                              : "text-white/70 hover:text-white"
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6 Color Dots + Custom Color Picker */}
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] text-white/65">文字颜色</span>
                  <div className="flex items-center gap-1.5">
                    {COLOR_DOTS.map((dot) => {
                      const active =
                        currentColor.toLowerCase() === dot.value.toLowerCase();
                      return (
                        <button
                          key={dot.value}
                          type="button"
                          title={dot.label}
                          aria-label={`文字颜色 ${dot.label}`}
                          onClick={() => {
                            if (activeFreeNode) {
                              updateFreeNode(activeFreeNode.id, {
                                color: dot.value,
                              });
                            } else if (selectedElementId) {
                              updateElementOverride(selectedElementId, {
                                color: dot.value,
                              });
                            }
                          }}
                          style={{ backgroundColor: dot.value }}
                          className={cn(
                            "h-4 w-4 rounded-full border transition-transform hover:scale-110",
                            active
                              ? "border-[#38BDF8] ring-2 ring-[#38BDF8]/50"
                              : "border-white/30"
                          )}
                        />
                      );
                    })}
                    <label
                      title="自定义文字颜色"
                      className="relative flex h-4 w-4 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-white/35 bg-[conic-gradient(from_0deg,#38BDF8,#A78BFA,#F472B6,#F59E0B,#34D399,#38BDF8)] transition-transform hover:scale-110"
                    >
                      <input
                        type="color"
                        aria-label="自定义文字颜色"
                        value={
                          /^#[0-9a-fA-F]{6}$/.test(currentColor)
                            ? currentColor
                            : "#ffffff"
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          if (activeFreeNode) {
                            updateFreeNode(activeFreeNode.id, { color: val });
                          } else if (selectedElementId) {
                            updateElementOverride(selectedElementId, {
                              color: val,
                            });
                          }
                        }}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>
                  </div>
                </div>

                {/* Pro 6-Style Button Designer (when free-button is selected) */}
                {isFreeButton && activeFreeNode && (
                  <div className="space-y-3 border-t border-white/10 pt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-white/85">
                        按钮风格设计
                      </span>
                      <span className="text-[10px] text-[#38BDF8]">6 种材质</span>
                    </div>

                    {/* 6 Variant Pills */}
                    <div className="grid grid-cols-2 gap-1.5">
                      {BUTTON_VARIANT_OPTIONS.map((opt) => {
                        const active =
                          (activeFreeNode.buttonVariant ?? "gradient-fill") ===
                          opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`btn-variant-${opt.id}`}
                            onClick={() =>
                              updateFreeNode(activeFreeNode.id, {
                                buttonVariant: opt.id,
                              })
                            }
                            className={cn(
                              "rounded-xl border px-2 py-1.5 text-[11px] font-medium transition",
                              active
                                ? "border-[#38BDF8] bg-[#38BDF8]/18 text-white shadow-[0_0_12px_rgba(56,189,248,0.22)]"
                                : "border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/10 hover:text-white"
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* 主色 / 渐变副色 */}
                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/35 px-2.5 py-1.5">
                        <span className="text-[11px] text-white/70">主色</span>
                        <span className="relative flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border border-white/30">
                          <span
                            className="h-full w-full"
                            style={{
                              backgroundColor:
                                activeFreeNode.buttonBgColor || "#38BDF8",
                            }}
                          />
                          <input
                            type="color"
                            aria-label="按钮主色"
                            value={
                              /^#[0-9a-fA-F]{6}$/.test(
                                activeFreeNode.buttonBgColor || ""
                              )
                                ? activeFreeNode.buttonBgColor
                                : "#38BDF8"
                            }
                            onChange={(e) =>
                              updateFreeNode(activeFreeNode.id, {
                                buttonBgColor: e.target.value,
                              })
                            }
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          />
                        </span>
                      </label>

                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/35 px-2.5 py-1.5">
                        <span className="text-[11px] text-white/70">渐变副色</span>
                        <span className="relative flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border border-white/30">
                          <span
                            className="h-full w-full"
                            style={{
                              backgroundColor:
                                activeFreeNode.buttonBgColorEnd || "#818CF8",
                            }}
                          />
                          <input
                            type="color"
                            aria-label="按钮渐变副色"
                            value={
                              /^#[0-9a-fA-F]{6}$/.test(
                                activeFreeNode.buttonBgColorEnd || ""
                              )
                                ? activeFreeNode.buttonBgColorEnd
                                : "#818CF8"
                            }
                            onChange={(e) =>
                              updateFreeNode(activeFreeNode.id, {
                                buttonBgColorEnd: e.target.value,
                              })
                            }
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          />
                        </span>
                      </label>
                    </div>

                    {/* 尺寸 (小 / 中 / 大) */}
                    <div className="space-y-1">
                      <span className="block text-[11px] text-white/65">
                        按钮尺寸
                      </span>
                      <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/35 p-1">
                        {BUTTON_SIZE_OPTIONS.map((opt) => {
                          const active =
                            (activeFreeNode.buttonSize ?? "md") === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updateFreeNode(activeFreeNode.id, {
                                  buttonSize: opt.id,
                                })
                              }
                              className={cn(
                                "rounded-lg py-1 text-[11px] font-medium transition",
                                active
                                  ? "bg-white text-[#080B12]"
                                  : "text-white/70 hover:text-white"
                              )}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 圆角滑块 */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-white/65">
                        <span>圆角</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-white/80">
                            {(activeFreeNode.buttonRadius ?? 999) >= 999
                              ? "胶囊"
                              : `${activeFreeNode.buttonRadius ?? 999}px`}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateFreeNode(activeFreeNode.id, {
                                buttonRadius:
                                  (activeFreeNode.buttonRadius ?? 999) >= 999
                                    ? 12
                                    : 999,
                              })
                            }
                            className={cn(
                              "rounded-md px-1.5 py-0.5 text-[10px] font-medium transition",
                              (activeFreeNode.buttonRadius ?? 999) >= 999
                                ? "bg-[#38BDF8] text-[#050811]"
                                : "bg-white/10 text-white/70 hover:bg-white/15"
                            )}
                          >
                            胶囊
                          </button>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={48}
                        step={2}
                        value={Math.min(48, activeFreeNode.buttonRadius ?? 48)}
                        onChange={(e) =>
                          updateFreeNode(activeFreeNode.id, {
                            buttonRadius: Number(e.target.value),
                          })
                        }
                        className="h-1.5 w-full cursor-pointer accent-[#38BDF8]"
                      />
                    </div>

                    {/* 跳转链接 URL */}
                    <div className="space-y-1">
                      <label
                        htmlFor="wb-btn-href-input"
                        className="flex items-center gap-1 text-[11px] text-white/65"
                      >
                        <Link2 className="h-3 w-3 text-[#38BDF8]" />
                        <span>跳转链接 URL（预览态生效）</span>
                      </label>
                      <input
                        id="wb-btn-href-input"
                        data-testid="btn-href-input"
                        type="text"
                        value={activeFreeNode.buttonHref ?? ""}
                        onChange={(e) =>
                          updateFreeNode(activeFreeNode.id, {
                            buttonHref: e.target.value,
                          })
                        }
                        placeholder="https://... 或 #section"
                        className="w-full rounded-xl border border-white/12 bg-black/40 px-2.5 py-1.5 text-xs text-white placeholder:text-white/35 outline-none transition focus:border-[#38BDF8]"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Free Effect Layer Controls */}
            {isFreeEffect && activeFreeNode && (
              <div className="space-y-3">
                {/* Top CTA: Open Unified Effects Library */}
                <button
                  type="button"
                  data-testid="inspector-open-effects-lib"
                  onClick={() => setEffectsModalOpen(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#38BDF8] px-3 py-2 text-xs font-semibold text-[#050811] shadow-[0_6px_20px_rgba(56,189,248,0.28)] transition hover:bg-[#7DD3FC]"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>从特效素材库更换...</span>
                </button>

                {/* Quick 7 Optical Shaders */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] text-white/65">
                    常用光学着色器
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {FREE_EFFECT_OPTIONS.map((opt) => {
                      const active =
                        (activeFreeNode.effectPluginId ??
                          activeFreeNode.effectId ??
                          "fluted-glass-shader") === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateFreeNode(activeFreeNode.id, {
                              effectPluginId: opt.id,
                              effectId: opt.id,
                              label: opt.label,
                            })
                          }
                          className={cn(
                            "rounded-lg px-2 py-1 text-[11px] font-medium transition",
                            active
                              ? "bg-[#38BDF8] text-[#050811]"
                              : "bg-white/[0.06] text-white/75 hover:bg-white/12"
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6 套一键高级渐变色板 */}
                <div className="space-y-1.5 border-t border-white/10 pt-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[11px] text-white/70">
                      <Palette className="h-3 w-3 text-[#38BDF8]" />
                      <span>高级渐变色板</span>
                    </span>
                    <span className="text-[10px] text-white/40">一键套用</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {EFFECT_PALETTE_PRESETS.map((preset, idx) => {
                      const isActive =
                        activeFreeNode.syncTemplateAccent === false &&
                        activeFreeNode.effectColorA?.toLowerCase() ===
                          preset.colorA.toLowerCase() &&
                        activeFreeNode.effectColorB?.toLowerCase() ===
                          preset.colorB.toLowerCase();
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`effect-palette-${idx}`}
                          onClick={() =>
                            updateFreeNode(activeFreeNode.id, {
                              syncTemplateAccent: false,
                              effectColorA: preset.colorA,
                              effectColorB: preset.colorB,
                              effectColorC: preset.colorC,
                              effectGradientAngle: preset.angle,
                            })
                          }
                          className={cn(
                            "flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-left text-[11px] font-medium transition",
                            isActive
                              ? "border-[#38BDF8] bg-[#38BDF8]/15 text-white"
                              : "border-white/10 bg-white/[0.04] text-white/80 hover:border-white/25 hover:bg-white/[0.08]"
                          )}
                        >
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-white/25"
                            style={{
                              backgroundImage: `linear-gradient(${preset.angle}deg, ${preset.colorA}, ${preset.colorB}, ${preset.colorC})`,
                            }}
                          />
                          <span className="truncate">{preset.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 三色自由取色器 */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] text-white/65">
                    三色光谱调谐
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        {
                          key: "effectColorA" as const,
                          label: "主色",
                          fallback: "#38BDF8",
                        },
                        {
                          key: "effectColorB" as const,
                          label: "过渡色",
                          fallback: "#818CF8",
                        },
                        {
                          key: "effectColorC" as const,
                          label: "高光色",
                          fallback: "#F472B6",
                        },
                      ] as const
                    ).map((slot) => {
                      const val = activeFreeNode[slot.key] || slot.fallback;
                      const safeHex = /^#[0-9a-fA-F]{6}$/.test(val)
                        ? val
                        : slot.fallback;
                      return (
                        <label
                          key={slot.key}
                          className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-white/10 bg-black/35 px-1.5 py-1.5 transition hover:border-white/25"
                        >
                          <span className="relative h-5 w-full overflow-hidden rounded-md border border-white/20">
                            <span
                              className="block h-full w-full"
                              style={{ backgroundColor: safeHex }}
                            />
                            <input
                              type="color"
                              aria-label={`特效${slot.label}`}
                              value={safeHex}
                              onChange={(e) =>
                                updateFreeNode(activeFreeNode.id, {
                                  syncTemplateAccent: false,
                                  [slot.key]: e.target.value,
                                })
                              }
                              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                            />
                          </span>
                          <span className="text-[10px] text-white/65">
                            {slot.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* 渐变角度 / 动效速度 / 光效强度 */}
                <div className="space-y-2 border-t border-white/10 pt-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-white/65">
                      <span>渐变角度</span>
                      <span className="font-mono">
                        {Math.round(activeFreeNode.effectGradientAngle ?? 135)}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={activeFreeNode.effectGradientAngle ?? 135}
                      onChange={(e) =>
                        updateFreeNode(activeFreeNode.id, {
                          effectGradientAngle: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#38BDF8]"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-white/65">
                      <span>动效速度</span>
                      <span className="font-mono">
                        {(activeFreeNode.effectSpeed ?? 1.0).toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={2.5}
                      step={0.1}
                      value={activeFreeNode.effectSpeed ?? 1.0}
                      onChange={(e) =>
                        updateFreeNode(activeFreeNode.id, {
                          effectSpeed: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#38BDF8]"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-white/65">
                      <span>光效强度</span>
                      <span className="font-mono">
                        {Math.round((activeFreeNode.effectIntensity ?? 1.0) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={1.6}
                      step={0.05}
                      value={activeFreeNode.effectIntensity ?? 1.0}
                      onChange={(e) =>
                        updateFreeNode(activeFreeNode.id, {
                          effectIntensity: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#38BDF8]"
                    />
                  </div>
                </div>

                {/* 宽度 / 高度 sliders (for feathered-patch) */}
                {(activeFreeNode.effectPlacement ?? "feathered-patch") !==
                  "ambient-backdrop" && (
                  <div className="space-y-2 border-t border-white/10 pt-2.5">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-white/65">
                        <span>宽度</span>
                        <span className="font-mono">
                          {Math.round(activeFreeNode.width)}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={140}
                        max={1600}
                        step={10}
                        value={Math.min(1600, Math.max(140, activeFreeNode.width))}
                        onChange={(e) =>
                          updateFreeNode(activeFreeNode.id, {
                            width: Number(e.target.value),
                          })
                        }
                        className="h-1.5 w-full cursor-pointer accent-[#38BDF8]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-white/65">
                        <span>高度</span>
                        <span className="font-mono">
                          {Math.round(activeFreeNode.height ?? 360)}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={80}
                        max={1200}
                        step={10}
                        value={Math.min(
                          1200,
                          Math.max(80, activeFreeNode.height ?? 360)
                        )}
                        onChange={(e) =>
                          updateFreeNode(activeFreeNode.id, {
                            height: Number(e.target.value),
                          })
                        }
                        className="h-1.5 w-full cursor-pointer accent-[#38BDF8]"
                      />
                    </div>
                  </div>
                )}

                {/* 融合范围 */}
                <div className="space-y-1 border-t border-white/10 pt-2.5">
                  <span className="block text-[11px] text-white/65">
                    融合范围
                  </span>
                  <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/35 p-1">
                    {EFFECT_PLACEMENT_OPTIONS.map((opt) => {
                      const active =
                        (activeFreeNode.effectPlacement ?? "feathered-patch") ===
                        opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateFreeNode(activeFreeNode.id, {
                              effectPlacement: opt.id,
                            })
                          }
                          className={cn(
                            "rounded-lg py-1 text-[11px] font-medium transition",
                            active
                              ? "bg-white text-[#080B12]"
                              : "text-white/70 hover:text-white"
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 混合模式 */}
                <div className="space-y-1">
                  <span className="block text-[11px] text-white/65">
                    混合模式
                  </span>
                  <div className="grid grid-cols-4 gap-1 rounded-xl bg-black/35 p-1">
                    {EFFECT_BLEND_OPTIONS.map((opt) => {
                      const active =
                        (activeFreeNode.blendMode ?? "screen") === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateFreeNode(activeFreeNode.id, {
                              blendMode: opt.id,
                            })
                          }
                          className={cn(
                            "rounded-lg py-1 text-[11px] font-medium transition",
                            active
                              ? "bg-white text-[#080B12]"
                              : "text-white/70 hover:text-white"
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 同步模板主色 toggle */}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-white/65">同步模板主色</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={activeFreeNode.syncTemplateAccent !== false}
                    onClick={() =>
                      updateFreeNode(activeFreeNode.id, {
                        syncTemplateAccent:
                          activeFreeNode.syncTemplateAccent === false,
                      })
                    }
                    className={cn(
                      "relative inline-flex h-5 w-9 items-center rounded-full transition",
                      activeFreeNode.syncTemplateAccent !== false
                        ? "bg-[#38BDF8]"
                        : "bg-white/15"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform",
                        activeFreeNode.syncTemplateAccent !== false
                          ? "translate-x-4.5"
                          : "translate-x-1"
                      )}
                    />
                  </button>
                </div>

                {/* 边缘羽化 slider (0-100%) */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-white/65">
                    <span>边缘羽化</span>
                    <span>{Math.round(activeFreeNode.feather ?? 72)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={2}
                    value={activeFreeNode.feather ?? 72}
                    onChange={(e) =>
                      updateFreeNode(activeFreeNode.id, {
                        feather: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#38BDF8]"
                  />
                </div>

                {/* 图层位置 */}
                <div className="space-y-1">
                  <span className="block text-[11px] text-white/65">
                    图层位置
                  </span>
                  <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/35 p-1">
                    {EFFECT_LAYER_ORDER_OPTIONS.map((opt) => {
                      const active =
                        (activeFreeNode.layerOrder ?? "behind-content") ===
                        opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateFreeNode(activeFreeNode.id, {
                              layerOrder: opt.id,
                            })
                          }
                          className={cn(
                            "rounded-lg py-1 text-[11px] font-medium transition",
                            active
                              ? "bg-white text-[#080B12]"
                              : "text-white/70 hover:text-white"
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 透明度 slider */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-white/65">
                    <span>透明度</span>
                    <span>
                      {Math.round((activeFreeNode.opacity ?? 0.55) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={activeFreeNode.opacity ?? 0.55}
                    onChange={(e) =>
                      updateFreeNode(activeFreeNode.id, {
                        opacity: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#38BDF8]"
                  />
                </div>
              </div>
            )}

            {/* Background Controls */}
            {isBackground && (
              <div className="space-y-3">
                {/* 一键全站氛围换肤 */}
                <div className="space-y-2 rounded-xl border border-white/10 bg-black/25 p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/90">
                      <Palette className="h-3.5 w-3.5 text-[#38BDF8]" />
                      <span>一键全站氛围换肤</span>
                    </span>
                    <span className="text-[10px] text-white/40">联动光效</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {GLOBAL_MOOD_PRESETS.map((preset, idx) => {
                      const active =
                        config.accentColor.toLowerCase() ===
                        preset.accentColor.toLowerCase();
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`global-mood-btn-${idx}`}
                          onClick={() => applyGlobalMood(preset.id)}
                          className={cn(
                            "flex flex-col gap-1 rounded-xl border p-2 text-left transition",
                            active
                              ? "border-[#38BDF8] bg-[#38BDF8]/15 text-white ring-1 ring-[#38BDF8]/40"
                              : "border-white/10 bg-white/[0.03] text-white/80 hover:border-white/25 hover:bg-white/[0.07]"
                          )}
                        >
                          <div className="flex items-center gap-1">
                            {preset.swatchColors.map((hex, sIdx) => (
                              <span
                                key={`${preset.id}-s-${sIdx}`}
                                className="h-2.5 w-2.5 rounded-full ring-1 ring-white/25"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <div className="truncate text-[11px] font-semibold">
                            {preset.name}
                          </div>
                          <div className="truncate text-[9px] text-white/50">
                            {preset.subtitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <input
                  ref={bgFileRef}
                  data-testid="whiteboard-image-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleBackgroundImageUpload}
                />
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => bgFileRef.current?.click()}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#38BDF8] px-3 py-2 text-xs font-semibold text-[#050811] transition hover:bg-[#7DD3FC]"
                  >
                    <Wallpaper className="h-3.5 w-3.5" />
                    <span>更换背景图片</span>
                  </button>
                  {customMedia && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomMedia(null);
                        showToast("已恢复模板默认背景");
                      }}
                      title="清除自定义背景"
                      className="rounded-xl border border-white/12 bg-white/[0.06] px-2.5 text-white/75 hover:bg-white/12 hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-[10px] leading-relaxed text-white/45">
                  请确保上传图片拥有合法使用权，仅保存在本地与导出包中
                </p>

                <div className="space-y-1.5">
                  <span className="block text-[11px] text-white/65">
                    背景动效
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {STAGE_EFFECT_OPTIONS.map((opt) => {
                      const active =
                        (config.plugins.stagePlugin || "default") === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            updatePlugins({ stagePlugin: opt.id });
                            showToast(`已切换背景动效：${opt.label}`);
                          }}
                          className={cn(
                            "rounded-lg px-2 py-1 text-[11px] font-medium transition",
                            active
                              ? "bg-[#38BDF8] text-[#050811]"
                              : "bg-white/[0.06] text-white/75 hover:bg-white/12"
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {customMedia && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-white/65">
                      <span>暗化遮罩</span>
                      <span>{Math.round(customMedia.dimOpacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.85}
                      step={0.05}
                      value={customMedia.dimOpacity}
                      onChange={(e) =>
                        updateCustomMedia({
                          dimOpacity: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#38BDF8]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Position, Scale & Actions (for any non-background element) */}
            {!isBackground && selectedElementId && (
              <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
                <div className="flex items-center justify-between text-[11px] text-white/65">
                  <span>坐标偏移</span>
                  <span className="font-mono text-white/85">
                    X {Math.round(currentX)} · Y {Math.round(currentY)}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-white/65">
                    <span>缩放</span>
                    <span>{Math.round(currentScale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={2.5}
                    step={0.05}
                    value={currentScale}
                    onChange={(e) => {
                      const nextScale = Number(e.target.value);
                      if (activeFreeNode) {
                        updateFreeNode(activeFreeNode.id, { scale: nextScale });
                      } else {
                        updateElementOverride(selectedElementId, {
                          scale: nextScale,
                        });
                      }
                    }}
                    className="h-1.5 w-full cursor-pointer accent-[#38BDF8]"
                  />
                </div>

                <div className="flex items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (activeFreeNode) {
                        updateFreeNode(activeFreeNode.id, {
                          hidden: !currentHidden,
                        });
                      } else {
                        updateElementOverride(selectedElementId, {
                          hidden: !currentHidden,
                        });
                      }
                    }}
                    className={cn(
                      "flex flex-1 items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition",
                      currentHidden
                        ? "border-amber-400/40 bg-amber-400/15 text-amber-200"
                        : "border-white/12 bg-white/[0.05] text-white/80 hover:bg-white/10"
                    )}
                  >
                    {currentHidden ? (
                      <Eye className="h-3 w-3" />
                    ) : (
                      <EyeOff className="h-3 w-3" />
                    )}
                    <span>{currentHidden ? "显示" : "隐藏"}</span>
                  </button>

                  {activeFreeNode ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          duplicateFreeNode(activeFreeNode.id);
                          showToast("已复制自由图层副本");
                        }}
                        title="复制副本 (Ctrl+D)"
                        className="flex items-center justify-center gap-1 rounded-xl border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-medium text-white/85 transition hover:bg-white/12"
                      >
                        <Copy className="h-3 w-3" />
                        <span>复制</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteFreeNode(activeFreeNode.id);
                          showToast("已删除自由图层");
                        }}
                        className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-medium text-rose-200 transition hover:bg-rose-500/25"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>删除</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        resetElementOverride(selectedElementId);
                        showToast("已复位元素位置与样式");
                      }}
                      className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-medium text-white/80 transition hover:bg-white/10"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>复位</span>
                    </button>
                  )}
                </div>

                {/* Prominent Delete Element button for DOM elements */}
                {!activeFreeNode && (
                  <button
                    type="button"
                    data-testid="inspector-delete-btn"
                    onClick={() => {
                      updateElementOverride(selectedElementId, {
                        deleted: true,
                      });
                      selectElement(null, null, "");
                      showToast("已删除，按 Ctrl+Z 可撤销");
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>删除此元素</span>
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Card 2: 交互动效 (3-Step Flow) */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-white/85">
                交互动效
              </span>
              <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
            </div>

            <div className="space-y-3">
              {/* Step 1: Trigger */}
              <div>
                <div className="mb-1.5 text-[11px] text-white/60">
                  ① 触发时机
                </div>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/35 p-1">
                  {TRIGGER_OPTIONS.map((opt) => {
                    const active = currentTrigger === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isBackground}
                        onClick={() => handleTriggerChange(opt.id)}
                        className={cn(
                          "rounded-lg py-1 text-[11px] font-medium transition disabled:opacity-40",
                          active
                            ? "bg-white text-[#080B12]"
                            : "text-white/70 hover:text-white"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Motion Preset */}
              <div>
                <div className="mb-1.5 text-[11px] text-white/60">
                  ② 动效效果
                </div>
                <div className="flex flex-wrap gap-1">
                  {MOTION_PRESET_OPTIONS.map((opt) => {
                    const active = currentMotionPreset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isBackground}
                        onClick={() => handleMotionPresetChange(opt.id)}
                        className={cn(
                          "rounded-lg px-2 py-1 text-[11px] font-medium transition disabled:opacity-40",
                          active
                            ? "bg-[#38BDF8] text-[#050811]"
                            : "bg-white/[0.06] text-white/75 hover:bg-white/12"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Replay Preview */}
              <button
                type="button"
                onClick={() => triggerMotionReplay()}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-3 py-2 text-xs font-semibold text-[#7DD3FC] transition hover:bg-[#38BDF8]/25"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>③ 预览动效</span>
              </button>
            </div>
          </section>

          {/* Card 3: 质感加工 (Images & Background) */}
          {(isImage || isBackground) && (
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="mb-2.5 text-[11px] font-semibold text-white/85">
                质感加工
              </div>

              <div className="flex flex-wrap gap-1">
                {TEXTURE_FILTER_OPTIONS.map((opt) => {
                  const active = currentTextureFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleTextureFilterChange(opt.id)}
                      className={cn(
                        "rounded-lg px-2 py-1 text-[11px] font-medium transition",
                        active
                          ? "bg-[#38BDF8] text-[#050811]"
                          : "bg-white/[0.06] text-white/75 hover:bg-white/12"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {!isBackground && !activeFreeNode && selectedElementId && (
                <div className="mt-3 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-white/65">
                    <span>透明度</span>
                    <span>{Math.round(currentOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={currentOpacity}
                    onChange={(e) =>
                      updateElementOverride(selectedElementId, {
                        opacity: Number(e.target.value),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer accent-[#38BDF8]"
                  />
                </div>
              )}
            </section>
          )}
        </div>
      </aside>

      <EffectsPickerModal
        open={effectsModalOpen}
        mode="replace"
        currentEffectId={
          activeFreeNode?.kind === "free-effect"
            ? activeFreeNode.effectPluginId ?? activeFreeNode.effectId
            : undefined
        }
        onClose={() => setEffectsModalOpen(false)}
        onSelectEffect={(componentId, label) => {
          if (activeFreeNode && activeFreeNode.kind === "free-effect") {
            updateFreeNode(activeFreeNode.id, {
              effectPluginId: componentId,
              effectId: componentId,
              label,
            });
            showToast(`已切换特效材质为「${label}」`);
          }
        }}
      />
    </>
  );
}
