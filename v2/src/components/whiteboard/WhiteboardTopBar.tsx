"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  Check,
  Sparkles,
  Eye,
  Undo2,
  Redo2,
  Volume2,
  VolumeX,
  Download,
  Copy,
  FileCode2,
  FolderArchive,
  FolderKanban,
  Save,
  AlertTriangle,
  X,
  Monitor,
  Smartphone,
} from "lucide-react";
import type { TemplateId } from "@/lib/motion/types";
import { tactileSound } from "@/lib/motion/TactileSoundEngine";
import { useWhiteboard } from "@/lib/whiteboard";
import {
  buildTemplateDomesticPrompt,
  copyToClipboard,
  downloadBlob,
  downloadTextFile,
  exportReactProjectZip,
  generateStandaloneTemplateHtml,
  inlineHtmlAssetImages,
} from "@/lib/export";
import { cn } from "@/lib/utils";

interface TemplateMenuItem {
  id: TemplateId;
  shortName: string;
  subtitle: string;
  dotColor: string;
}

const BLANK_CANVAS_ITEM: TemplateMenuItem = {
  id: "blank-canvas",
  shortName: "空白自由画布",
  subtitle: "从零自由编排文字、图片、按钮与 WebGL 动效层",
  dotColor: "#38BDF8",
};

const IMMERSIVE_TEMPLATES: TemplateMenuItem[] = [
  {
    id: "liquid-ink-reveal",
    shortName: "水墨流光 · 流体交互",
    subtitle: "实时流体水墨与液态水银幕帘揭示",
    dotColor: "#D4AF37",
  },
  {
    id: "scrollytelling-reel",
    shortName: "卷轴叙事 · 电影分镜",
    subtitle: "滚轮驱动电影剪辑时间轴四幕叙事",
    dotColor: "#E11D48",
  },
  {
    id: "globe-storyteller",
    shortName: "星球坐标 · 3D 星球",
    subtitle: "实时 3D 发光行星与全球城市飞跃聚焦",
    dotColor: "#38BDF8",
  },
  {
    id: "gravity-playground",
    shortName: "重力游乐场 · 物理交互",
    subtitle: "2D 物理重力与磁力碰撞互动沙盒",
    dotColor: "#22D3EE",
  },
  {
    id: "web-os-studio",
    shortName: "云端桌面 · Web OS",
    subtitle: "多窗口拟态桌面与互动工作台",
    dotColor: "#60A5FA",
  },
  {
    id: "scroll-explode",
    shortName: "精密解构 · 3D 拆解",
    subtitle: "滚动驱动工业级 3D 爆炸视图",
    dotColor: "#F97316",
  },
  {
    id: "cinema-stage",
    shortName: "光影剧场 · 电影标杆",
    subtitle: "电影级宽银幕沉浸旗舰",
    dotColor: "#F59E0B",
  },
  {
    id: "particle-morph",
    shortName: "星尘形变 · 粒子宇宙",
    subtitle: "3D 粒子形态实时形变宇宙",
    dotColor: "#818CF8",
  },
  {
    id: "morph-studio-3d",
    shortName: "幻形工坊 · 3D 变装",
    subtitle: "3D 空间材质与形态交互工坊",
    dotColor: "#F472B6",
  },
  {
    id: "creator-persona",
    shortName: "个体引力 · 个人名片",
    subtitle: "创作者立体引力个人主页",
    dotColor: "#34D399",
  },
  {
    id: "prism-optics",
    shortName: "棱镜视界 · 长虹玻璃",
    subtitle: "长虹玻璃光学折射视觉画廊",
    dotColor: "#38BDF8",
  },
  {
    id: "depth-tunnel",
    shortName: "时空回廊 · 3D 隧道",
    subtitle: "纵深时空隧道沉浸漫游",
    dotColor: "#FB923C",
  },
];

const CLASSIC_TEMPLATES: TemplateMenuItem[] = [
  {
    id: "agency",
    shortName: "光影工坊",
    subtitle: "创意机构大片站",
    dotColor: "#D94E28",
  },
  {
    id: "saas",
    shortName: "星枢 OS",
    subtitle: "现代 AI SaaS 产品站",
    dotColor: "#38BDF8",
  },
  {
    id: "product-3d",
    shortName: "声律实验室",
    subtitle: "3D 工业硬件旗舰站",
    dotColor: "#F97316",
  },
  {
    id: "editorial",
    shortName: "器物志",
    subtitle: "典藏文化杂志站",
    dotColor: "#8C5A3C",
  },
  {
    id: "architecture",
    shortName: "筑境空间",
    subtitle: "瑞士网格建筑事务所",
    dotColor: "#64748B",
  },
  {
    id: "cinematic",
    shortName: "暗房影业",
    subtitle: "35mm 宽银幕电影站",
    dotColor: "#EAB308",
  },
  {
    id: "fashion",
    shortName: "素序高定",
    subtitle: "极简奢华时装站",
    dotColor: "#E2C7B5",
  },
  {
    id: "gallery",
    shortName: "白盒美术馆",
    subtitle: "当代艺术策展站",
    dotColor: "#EC4899",
  },
];

const ALL_TEMPLATES: TemplateMenuItem[] = [
  BLANK_CANVAS_ITEM,
  ...IMMERSIVE_TEMPLATES,
  ...CLASSIC_TEMPLATES,
];

export interface WhiteboardTopBarProps {
  /** Optional className for outer bar container */
  className?: string;
}

export function WhiteboardTopBar({ className }: WhiteboardTopBarProps) {
  const router = useRouter();
  const {
    templateId,
    mode,
    setMode,
    toggleMode,
    viewportPreview,
    setViewportPreview,
    config,
    nodeTransforms,
    customMedia,
    universalOverrides,
    freeNodes,
    updateConfig,
    updatePlugins,
    undo,
    redo,
    canUndo,
    canRedo,
    isDirty,
    lastSavedAt,
    saveCurrentProject,
    toast,
    showToast,
    dismissToast,
  } = useWhiteboard();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [htmlBusy, setHtmlBusy] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingNavHref, setPendingNavHref] = useState<string | null>(null);

  const barRef = useRef<HTMLDivElement>(null);

  const handleSaveProject = useCallback(async () => {
    if (saving) return null;
    setSaving(true);
    try {
      return await saveCurrentProject();
    } finally {
      setSaving(false);
    }
  }, [saving, saveCurrentProject]);

  const handleModalSaveAndLeave = useCallback(async () => {
    const target = pendingNavHref;
    if (!target || saving) return;
    setSaving(true);
    try {
      await saveCurrentProject();
    } finally {
      setSaving(false);
    }
    setPendingNavHref(null);
    router.push(target);
  }, [pendingNavHref, saving, saveCurrentProject, router]);

  const handleModalDiscardAndLeave = useCallback(() => {
    const target = pendingNavHref;
    setPendingNavHref(null);
    if (target) {
      router.push(target);
    }
  }, [pendingNavHref, router]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
        setExportOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSwitcherOpen(false);
        setExportOpen(false);
        setPendingNavHref(null);
        return;
      }

      if (
        mode === "edit" &&
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "s"
      ) {
        e.preventDefault();
        void handleSaveProject();
        return;
      }

      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isEditable || mode !== "edit") return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mode, undo, redo, handleSaveProject]);

  const currentTemplate =
    ALL_TEMPLATES.find((item) => item.id === templateId) ?? ALL_TEMPLATES[0];

  const exportExtras = {
    nodeTransforms,
    customMedia,
    universalOverrides,
    freeNodes,
  };

  const handleDownloadStandaloneHtml = async () => {
    if (htmlBusy) return;
    setHtmlBusy(true);
    try {
      const rawHtml = generateStandaloneTemplateHtml(
        templateId,
        config,
        exportExtras
      );
      if (typeof rawHtml === "string" && rawHtml.length > 0) {
        const html = await inlineHtmlAssetImages(rawHtml);
        downloadTextFile(
          `motion-studio-${templateId}.html`,
          html,
          "text/html;charset=utf-8"
        );
        tactileSound.playChime();
        showToast("已导出独立 HTML（已内嵌离线高清图片），双击即可运行");
        setExportOpen(false);
        return;
      }
      throw new Error("empty html");
    } catch {
      const prompt = buildTemplateDomesticPrompt(
        templateId,
        config,
        exportExtras
      );
      downloadTextFile(
        `motion-studio-${templateId}-prompt.md`,
        prompt,
        "text/markdown;charset=utf-8"
      );
      showToast("已导出当前模板的 AI 提示词文档");
      setExportOpen(false);
    } finally {
      setHtmlBusy(false);
    }
  };

  const handleCopyAiPrompt = async () => {
    const prompt = buildTemplateDomesticPrompt(
      templateId,
      config,
      exportExtras
    );
    const ok = await copyToClipboard(prompt);
    if (ok) {
      setCopiedPrompt(true);
      tactileSound.playChime();
      showToast("已复制当前白板的 AI 提示词");
      window.setTimeout(() => setCopiedPrompt(false), 2200);
    } else {
      showToast("复制失败，请检查浏览器剪贴板权限");
    }
  };

  const handleDownloadReactZip = async () => {
    if (zipBusy) return;
    setZipBusy(true);
    try {
      const blob = await exportReactProjectZip(templateId, config);
      downloadBlob(`motion-studio-${templateId}-project.zip`, blob);
      tactileSound.playChime();
      showToast("已导出工程源码压缩包");
      setExportOpen(false);
    } catch {
      showToast("工程源码导出失败，请稍后重试");
    } finally {
      setZipBusy(false);
    }
  };

  return (
    <>
      {/* Clean toast notification positioned safely below the 48px top studio bar */}
      {toast && (
        <div
          data-wb-chrome="true"
          role="status"
          aria-live="polite"
          className="fixed top-14 left-1/2 z-[90] flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-2.5 rounded-full border border-white/15 bg-[#0C101A]/96 px-4 py-2 text-xs font-medium text-white shadow-[0_14px_40px_rgba(0,0,0,0.5)]"
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: config.accentColor || "#38BDF8" }}
          />
          <span className="truncate">{toast.message}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="关闭通知"
            className="ml-0.5 rounded-full p-0.5 text-white/55 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Dedicated Full-Width Top Studio Bar (h-12, paired with pt-12 wrapper) */}
      <header
        ref={barRef}
        data-wb-chrome="true"
        className={cn(
          "fixed top-0 inset-x-0 z-[80] h-12 border-b border-white/10 bg-[#0B0C10]/92 text-white backdrop-blur-md",
          className
        )}
      >
        <div className="relative mx-auto flex h-full w-full items-center justify-between gap-2 px-2.5 sm:px-4">
          {/* Left: Return + 17-Template Switcher + My Projects */}
          <div className="flex min-w-0 items-center gap-1.5">
            <Link
              href="/"
              onClick={(e) => {
                if (isDirty) {
                  e.preventDefault();
                  setSwitcherOpen(false);
                  setExportOpen(false);
                  setPendingNavHref("/");
                }
              }}
              aria-label="返回首页"
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">返回</span>
            </Link>

            <span
              className="hidden h-4 w-px bg-white/12 md:block"
              aria-hidden="true"
            />

            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => {
                  tactileSound.playClick();
                  setExportOpen(false);
                  setSwitcherOpen((v) => !v);
                }}
                aria-expanded={switcherOpen}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-white/90 transition hover:bg-white/10"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: currentTemplate.dotColor }}
                />
                <span className="max-w-[92px] truncate sm:max-w-[140px]">
                  {currentTemplate.shortName}
                </span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-white/60 transition-transform",
                    switcherOpen && "rotate-180"
                  )}
                />
              </button>

              {switcherOpen && (
                <div className="absolute top-[calc(100%+8px)] left-0 z-[85] max-h-[70vh] w-[min(288px,calc(100vw-24px))] overflow-y-auto rounded-2xl border border-white/15 bg-[#0B0F19]/98 p-2 text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
                  <div className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-emerald-300">
                    自由创作画布
                  </div>
                  <Link
                    href="/templates/blank-canvas/?edit=1"
                    onClick={(e) => {
                      tactileSound.playClick();
                      setSwitcherOpen(false);
                      if (templateId === "blank-canvas") {
                        e.preventDefault();
                        return;
                      }
                      if (isDirty) {
                        e.preventDefault();
                        setPendingNavHref("/templates/blank-canvas/?edit=1");
                      }
                    }}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition",
                      templateId === "blank-canvas"
                        ? "bg-[#38BDF8]/15 text-white"
                        : "text-white/85 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: BLANK_CANVAS_ITEM.dotColor }}
                      />
                      <div className="min-w-0">
                        <div className="truncate font-medium">
                          {BLANK_CANVAS_ITEM.shortName}
                        </div>
                        <div className="truncate text-[11px] text-white/50">
                          {BLANK_CANVAS_ITEM.subtitle}
                        </div>
                      </div>
                    </div>
                    {templateId === "blank-canvas" && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                    )}
                  </Link>

                  <div className="my-2 h-px bg-white/10" />

                  <div className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-[#38BDF8]">
                    沉浸交互 {IMMERSIVE_TEMPLATES.length} 套
                  </div>
                  <div className="space-y-0.5">
                    {IMMERSIVE_TEMPLATES.map((item) => {
                      const active = item.id === templateId;
                      return (
                        <Link
                          key={item.id}
                          href={`/templates/${item.id}`}
                          onClick={(e) => {
                            tactileSound.playClick();
                            setSwitcherOpen(false);
                            if (active) {
                              e.preventDefault();
                              return;
                            }
                            if (isDirty) {
                              e.preventDefault();
                              setPendingNavHref(`/templates/${item.id}`);
                            }
                          }}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition",
                            active
                              ? "bg-[#38BDF8]/15 text-white"
                              : "text-white/80 hover:bg-white/10 hover:text-white"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: item.dotColor }}
                            />
                            <div className="min-w-0">
                              <div className="truncate font-medium">
                                {item.shortName}
                              </div>
                              <div className="truncate text-[11px] text-white/50">
                                {item.subtitle}
                              </div>
                            </div>
                          </div>
                          {active && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                          )}
                        </Link>
                      );
                    })}
                  </div>

                  <div className="my-2 h-px bg-white/10" />

                  <div className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-white/50">
                    经典行业旗舰 {CLASSIC_TEMPLATES.length} 套
                  </div>
                  <div className="space-y-0.5">
                    {CLASSIC_TEMPLATES.map((item) => {
                      const active = item.id === templateId;
                      return (
                        <Link
                          key={item.id}
                          href={`/templates/${item.id}`}
                          onClick={(e) => {
                            tactileSound.playClick();
                            setSwitcherOpen(false);
                            if (active) {
                              e.preventDefault();
                              return;
                            }
                            if (isDirty) {
                              e.preventDefault();
                              setPendingNavHref(`/templates/${item.id}`);
                            }
                          }}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition",
                            active
                              ? "bg-[#38BDF8]/15 text-white"
                              : "text-white/80 hover:bg-white/10 hover:text-white"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: item.dotColor }}
                            />
                            <div className="min-w-0">
                              <div className="truncate font-medium">
                                {item.shortName}
                              </div>
                              <div className="truncate text-[11px] text-white/50">
                                {item.subtitle}
                              </div>
                            </div>
                          </div>
                          {active && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/projects"
              onClick={(e) => {
                if (isDirty) {
                  e.preventDefault();
                  setSwitcherOpen(false);
                  setExportOpen(false);
                  setPendingNavHref("/projects");
                }
              }}
              className="hidden h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-white/70 transition hover:bg-white/10 hover:text-white xl:inline-flex"
            >
              <FolderKanban className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>我的作品</span>
            </Link>
          </div>

          {/* Center: Prominent Segmented Mode Toggle (浏览 | ✨ 编辑白板) */}
          <div
            role="group"
            aria-label="白板模式切换"
            className="static inline-flex shrink-0 items-center rounded-xl border border-white/10 bg-white/[0.05] p-0.5 md:absolute md:left-1/2 md:-translate-x-1/2"
          >
            <button
              type="button"
              onClick={() => {
                if (mode !== "preview") toggleMode();
                else setMode("preview");
              }}
              aria-pressed={mode === "preview"}
              className={cn(
                "inline-flex items-center gap-1 rounded-[9px] px-2.5 py-1 text-xs font-medium transition",
                mode === "preview"
                  ? "bg-white text-[#080B12] shadow-sm"
                  : "text-white/70 hover:text-white"
              )}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>浏览</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (mode !== "edit") toggleMode();
                else setMode("edit");
              }}
              aria-pressed={mode === "edit"}
              className={cn(
                "inline-flex items-center gap-1 rounded-[9px] px-2.5 py-1 text-xs font-semibold transition",
                mode === "edit"
                  ? "bg-[#38BDF8] text-[#050811] shadow-sm"
                  : "text-white/85 hover:text-white"
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>✨ 编辑白板</span>
            </button>
          </div>

          {/* Right: Viewport Switcher / Dirty Status / Save / Undo / Redo / Sound / Export */}
          <div className="flex shrink-0 items-center gap-1">
            {/* Desktop / Mobile Viewport Preview Switcher (hidden on < md mobile) */}
            <div
              role="group"
              aria-label="视口预览切换"
              className="mr-0.5 hidden items-center rounded-lg border border-white/10 bg-white/[0.04] p-0.5 md:inline-flex"
            >
              <button
                type="button"
                data-testid="viewport-toggle-desktop"
                onClick={() => {
                  tactileSound.playClick();
                  setViewportPreview("desktop");
                }}
                aria-pressed={viewportPreview === "desktop"}
                title="桌面视口预览"
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition",
                  viewportPreview === "desktop"
                    ? "bg-white text-[#080B12] shadow-sm"
                    : "text-white/65 hover:text-white"
                )}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">桌面</span>
              </button>
              <button
                type="button"
                data-testid="viewport-toggle-mobile"
                onClick={() => {
                  tactileSound.playClick();
                  setViewportPreview("mobile");
                }}
                aria-pressed={viewportPreview === "mobile"}
                title="手机视口预览 (390px)"
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition",
                  viewportPreview === "mobile"
                    ? "bg-white text-[#080B12] shadow-sm"
                    : "text-white/65 hover:text-white"
                )}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">手机</span>
              </button>
            </div>

            {mode === "edit" && (
              <>
                {isDirty ? (
                  <span
                    data-testid="whiteboard-dirty-badge"
                    className="hidden items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-400/12 px-2 py-0.5 text-[11px] font-medium text-amber-300 lg:inline-flex"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                    <span>未保存</span>
                  </span>
                ) : lastSavedAt ? (
                  <span
                    data-testid="whiteboard-saved-badge"
                    className="hidden items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/12 px-2 py-0.5 text-[11px] font-medium text-emerald-300 lg:inline-flex"
                  >
                    <Check className="h-3 w-3" />
                    <span>已保存</span>
                  </span>
                ) : null}

                <button
                  type="button"
                  data-testid="whiteboard-save-btn"
                  disabled={saving}
                  onClick={() => void handleSaveProject()}
                  title="保存作品 (Ctrl/Cmd+S)"
                  className={cn(
                    "hidden h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition disabled:opacity-50 sm:inline-flex",
                    isDirty
                      ? "bg-[#38BDF8] text-[#050811] hover:bg-[#7DD3FC]"
                      : "border border-white/12 bg-white/[0.07] text-white/90 hover:bg-white/15"
                  )}
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{saving ? "保存中..." : "保存作品"}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              title="撤销 (Ctrl+Z)"
              aria-label="撤销"
              className="hidden h-8 w-8 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 sm:inline-flex"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              title="重做 (Ctrl+Shift+Z)"
              aria-label="重做"
              className="hidden h-8 w-8 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 sm:inline-flex"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !config.plugins.soundEnabled;
                tactileSound.setEnabled(next);
                if (next) tactileSound.playChime();
                updatePlugins({ soundEnabled: next });
              }}
              title={config.plugins.soundEnabled ? "音效已开启" : "音效已静音"}
              aria-label="切换微交互音效"
              className={cn(
                "hidden h-8 w-8 items-center justify-center rounded-lg transition sm:inline-flex",
                config.plugins.soundEnabled
                  ? "bg-emerald-400/15 text-emerald-300"
                  : "text-white/65 hover:bg-white/10 hover:text-white"
              )}
            >
              {config.plugins.soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>

            <span
              className="mx-0.5 hidden h-4 w-px bg-white/12 sm:block"
              aria-hidden="true"
            />

            {/* Export Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  tactileSound.playClick();
                  setSwitcherOpen(false);
                  setExportOpen((v) => !v);
                }}
                aria-expanded={exportOpen}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/12 px-3 text-xs font-medium text-white transition hover:bg-white/20"
              >
                <Download className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>导出</span>
              </button>

              {exportOpen && (
                <div className="absolute top-[calc(100%+8px)] right-0 z-[85] w-[min(308px,calc(100vw-24px))] rounded-2xl border border-white/15 bg-[#0B0F19]/98 p-2.5 text-white shadow-[0_24px_60px_rgba(0,0,0,0.68)]">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="text-xs font-semibold text-white">
                      导出当前作品
                    </span>
                    <span className="rounded-full bg-[#38BDF8]/15 px-2 py-0.5 text-[10px] font-medium text-[#38BDF8]">
                      含白板排版与背景
                    </span>
                  </div>

                  {/* Custom HTML <title> input */}
                  <div className="mb-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2">
                    <label
                      htmlFor="wb-export-page-title"
                      className="mb-1 block text-[10px] font-medium text-white/60"
                    >
                      网页标题 (&lt;title&gt;)
                    </label>
                    <input
                      id="wb-export-page-title"
                      type="text"
                      value={config.customPageTitle ?? ""}
                      onChange={(e) =>
                        updateConfig({ customPageTitle: e.target.value })
                      }
                      placeholder={config.brandName || "输入浏览器标签页标题..."}
                      className="w-full rounded-lg border border-white/10 bg-black/45 px-2 py-1 text-xs text-white placeholder:text-white/35 outline-none transition focus:border-[#38BDF8]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <button
                      type="button"
                      disabled={htmlBusy}
                      onClick={() => void handleDownloadStandaloneHtml()}
                      className="flex w-full items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-left transition hover:border-[#38BDF8]/50 hover:bg-[#38BDF8]/10 disabled:opacity-50"
                    >
                      <FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white">
                          {htmlBusy ? "正在内嵌离线图片..." : "导出独立 HTML"}
                        </div>
                        <div className="mt-0.5 text-[11px] text-white/55">
                          单文件内嵌离线高清图片，本地双击直接打开
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyAiPrompt}
                      className="flex w-full items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-left transition hover:border-[#38BDF8]/50 hover:bg-[#38BDF8]/10"
                    >
                      {copiedPrompt ? (
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Copy className="mt-0.5 h-4 w-4 shrink-0 text-[#A78BFA]" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white">
                          {copiedPrompt ? "已复制 AI 提示词" : "复制 AI 提示词"}
                        </div>
                        <div className="mt-0.5 text-[11px] text-white/55">
                          含完整排版坐标、配色与动效规格，可直接二创
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadReactZip}
                      disabled={zipBusy}
                      className="flex w-full items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-left transition hover:border-[#38BDF8]/50 hover:bg-[#38BDF8]/10 disabled:opacity-50"
                    >
                      <FolderArchive className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white">
                          {zipBusy ? "正在打包工程源码..." : "导出工程源码"}
                        </div>
                        <div className="mt-0.5 text-[11px] text-white/55">
                          完整 Vite + React + TypeScript + Tailwind 项目包
                        </div>
                      </div>
                    </button>

                    <div className="my-1.5 h-px bg-white/10" />

                    <Link
                      href="/projects"
                      onClick={(e) => {
                        setExportOpen(false);
                        if (isDirty) {
                          e.preventDefault();
                          setPendingNavHref("/projects");
                        }
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FolderKanban className="h-3.5 w-3.5 text-[#38BDF8]" />
                        <span>管理我的作品</span>
                      </span>
                      <span className="text-[11px] text-white/45">/projects</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Unsaved Exit Confirmation Modal */}
      {pendingNavHref && (
        <div
          data-testid="unsaved-exit-modal"
          data-wb-chrome="true"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-exit-title"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setPendingNavHref(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0C101A]/98 p-5 text-white shadow-[0_28px_80px_rgba(0,0,0,0.75)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/12 text-amber-300">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="unsaved-exit-title"
                  className="text-sm font-semibold text-white"
                >
                  当前有未保存的修改
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-white/60">
                  离开前可将当前白板修改保存到「我的作品」中心，随时继续编辑或导出。
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingNavHref(null)}
                className="rounded-xl border border-white/12 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                继续编辑
              </button>
              <button
                type="button"
                data-testid="modal-discard-and-leave"
                onClick={handleModalDiscardAndLeave}
                className="rounded-xl border border-rose-400/25 bg-rose-500/15 px-3.5 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/25"
              >
                放弃修改
              </button>
              <button
                type="button"
                data-testid="modal-save-and-leave"
                disabled={saving}
                onClick={() => void handleModalSaveAndLeave()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#38BDF8] px-4 py-2 text-xs font-semibold text-[#050811] transition hover:bg-[#7DD3FC] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? "保存中..." : "保存并离开"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
