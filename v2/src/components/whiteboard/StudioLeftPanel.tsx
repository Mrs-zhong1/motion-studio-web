"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  Image as ImageIcon,
  Layers,
  MousePointerClick,
  Sparkles,
  Trash2,
  Type,
  Wallpaper,
} from "lucide-react";
import { useWhiteboard, type ScannedLayerItem } from "@/lib/whiteboard";
import { cn } from "@/lib/utils";

export interface StudioLeftPanelProps {
  className?: string;
}

function scrollTargetIntoView(id: string, isFreeform: boolean): void {
  if (typeof document === "undefined") return;
  if (id === "page-background") {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  const selector = isFreeform
    ? `[data-freeform-id="${CSS.escape(id)}"]`
    : `[data-ms-id="${CSS.escape(id)}"]`;
  const target = document.querySelector<HTMLElement>(selector);
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

export function StudioLeftPanel({ className }: StudioLeftPanelProps) {
  const {
    mode,
    freeNodes,
    scannedLayers,
    selectedElementId,
    selectElement,
    addFreeNode,
    deleteFreeNode,
    showToast,
  } = useWhiteboard();

  const [mobileOpen, setMobileOpen] = useState(false);

  const groupedLayers = useMemo(() => {
    const images: ScannedLayerItem[] = [];
    const texts: ScannedLayerItem[] = [];
    const buttons: ScannedLayerItem[] = [];
    for (const item of scannedLayers) {
      if (item.kind === "image") images.push(item);
      else if (item.kind === "button") buttons.push(item);
      else texts.push(item);
    }
    return { images, texts, buttons };
  }, [scannedLayers]);

  if (mode !== "edit") {
    return null;
  }

  const handleInsert = (kind: "free-text" | "free-image" | "free-button" | "free-effect") => {
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const offset = (freeNodes.length % 5) * 28;
    addFreeNode(kind, {
      x: 100 + offset,
      y: Math.max(96, Math.round(scrollY + 110 + offset)),
    });
    const labels: Record<typeof kind, string> = {
      "free-text": "已插入自由文本，可拖拽或双击改字",
      "free-image": "已插入自由图片卡，可在右侧替换图片",
      "free-button": "已插入磁吸交互按钮",
      "free-effect": "已插入实时光影特效层",
    };
    showToast(labels[kind]);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile collapsible toggle pill (< md) */}
      {!mobileOpen && (
        <button
          type="button"
          data-wb-chrome="true"
          onClick={() => setMobileOpen(true)}
          className="fixed top-14 left-3 z-[72] inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0C101A]/95 px-3 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur-md md:hidden"
        >
          <Layers className="h-3.5 w-3.5 text-[#38BDF8]" />
          <span>图层</span>
        </button>
      )}

      <aside
        data-wb-chrome="true"
        aria-label="左侧插入与图层面板"
        className={cn(
          "fixed top-12 bottom-0 left-0 z-[70] flex w-[228px] flex-col border-r border-white/10 bg-[#0B0D14]/95 text-white backdrop-blur-xl transition-transform duration-200",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          className
        )}
      >
        {/* Mobile header close button */}
        <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5 md:hidden">
          <span className="text-xs font-semibold text-white">插入与图层</span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="收起左侧面板"
            className="rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>

        {/* Section 1: One-Click Insert */}
        <div className="border-b border-white/10 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-white/60">
              一键插入
            </span>
            <span className="text-[10px] text-white/35">自由叠加</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleInsert("free-text")}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs font-medium text-white/90 transition hover:border-[#38BDF8]/50 hover:bg-[#38BDF8]/12"
            >
              <Type className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
              <span>+ 文字</span>
            </button>

            <button
              type="button"
              onClick={() => handleInsert("free-image")}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs font-medium text-white/90 transition hover:border-[#38BDF8]/50 hover:bg-[#38BDF8]/12"
            >
              <ImageIcon className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>+ 图片</span>
            </button>

            <button
              type="button"
              onClick={() => handleInsert("free-button")}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs font-medium text-white/90 transition hover:border-[#38BDF8]/50 hover:bg-[#38BDF8]/12"
            >
              <MousePointerClick className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>+ 按钮</span>
            </button>

            <button
              type="button"
              onClick={() => handleInsert("free-effect")}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs font-medium text-white/90 transition hover:border-[#38BDF8]/50 hover:bg-[#38BDF8]/12"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-fuchsia-400" />
              <span>+ 特效层</span>
            </button>
          </div>
        </div>

        {/* Section 2: Page Layer Tree */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-white/60">
              页面图层
            </span>
            <span className="rounded-full bg-white/8 px-1.5 py-0.5 text-[10px] text-white/50">
              {1 + freeNodes.length + scannedLayers.length}
            </span>
          </div>

          <div className="space-y-1">
            {/* Background Layer */}
            <button
              type="button"
              onClick={() => {
                selectElement("page-background", "background", "页面背景");
                scrollTargetIntoView("page-background", false);
                setMobileOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition",
                selectedElementId === "page-background" || !selectedElementId
                  ? "bg-[#38BDF8]/18 text-white ring-1 ring-[#38BDF8]/40"
                  : "text-white/75 hover:bg-white/[0.06] hover:text-white"
              )}
            >
              <Wallpaper className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
              <span className="truncate font-medium">页面背景</span>
            </button>

            {/* Freeform Nodes */}
            {freeNodes.length > 0 && (
              <div className="pt-2">
                <div className="mb-1 px-1 text-[10px] font-medium text-white/40">
                  自由图层 ({freeNodes.length})
                </div>
                <div className="space-y-1">
                  {freeNodes.map((node) => {
                    const active = selectedElementId === node.id;
                    return (
                      <div
                        key={node.id}
                        className={cn(
                          "group flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-xs transition",
                          active
                            ? "bg-[#38BDF8]/18 text-white ring-1 ring-[#38BDF8]/40"
                            : "text-white/75 hover:bg-white/[0.06] hover:text-white"
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            selectElement(node.id, node.kind, node.label);
                            scrollTargetIntoView(node.id, true);
                            setMobileOpen(false);
                          }}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          {node.kind === "free-image" ? (
                            <ImageIcon className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          ) : node.kind === "free-button" ? (
                            <MousePointerClick className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                          ) : node.kind === "free-effect" ? (
                            <Sparkles className="h-3.5 w-3.5 shrink-0 text-fuchsia-400" />
                          ) : (
                            <Type className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                          )}
                          <span className="truncate">
                            {node.text || node.label}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteFreeNode(node.id)}
                          aria-label={`删除 ${node.label}`}
                          className="rounded p-0.5 text-white/35 opacity-0 transition hover:bg-rose-500/20 hover:text-rose-300 group-hover:opacity-100"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Scanned Images */}
            {groupedLayers.images.length > 0 && (
              <div className="pt-2">
                <div className="mb-1 px-1 text-[10px] font-medium text-white/40">
                  图片素材 ({groupedLayers.images.length})
                </div>
                <div className="space-y-1">
                  {groupedLayers.images.map((item) => {
                    const active = selectedElementId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          selectElement(item.id, item.kind, item.label);
                          scrollTargetIntoView(item.id, false);
                          setMobileOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition",
                          active
                            ? "bg-[#38BDF8]/18 text-white ring-1 ring-[#38BDF8]/40"
                            : "text-white/75 hover:bg-white/[0.06] hover:text-white"
                        )}
                      >
                        {item.previewSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.previewSrc}
                            alt=""
                            className="h-5 w-5 shrink-0 rounded object-cover ring-1 ring-white/15"
                          />
                        ) : (
                          <ImageIcon className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Scanned Headings & Text */}
            {groupedLayers.texts.length > 0 && (
              <div className="pt-2">
                <div className="mb-1 px-1 text-[10px] font-medium text-white/40">
                  标题与文案 ({groupedLayers.texts.length})
                </div>
                <div className="space-y-1">
                  {groupedLayers.texts.map((item) => {
                    const active = selectedElementId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          selectElement(item.id, item.kind, item.label);
                          scrollTargetIntoView(item.id, false);
                          setMobileOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition",
                          active
                            ? "bg-[#38BDF8]/18 text-white ring-1 ring-[#38BDF8]/40"
                            : "text-white/75 hover:bg-white/[0.06] hover:text-white"
                        )}
                      >
                        <Type className="h-3.5 w-3.5 shrink-0 text-white/45" />
                        <span className="truncate">
                          {item.previewText || item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Scanned Buttons & Links */}
            {groupedLayers.buttons.length > 0 && (
              <div className="pt-2">
                <div className="mb-1 px-1 text-[10px] font-medium text-white/40">
                  交互按钮 ({groupedLayers.buttons.length})
                </div>
                <div className="space-y-1">
                  {groupedLayers.buttons.map((item) => {
                    const active = selectedElementId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          selectElement(item.id, item.kind, item.label);
                          scrollTargetIntoView(item.id, false);
                          setMobileOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition",
                          active
                            ? "bg-[#38BDF8]/18 text-white ring-1 ring-[#38BDF8]/40"
                            : "text-white/75 hover:bg-white/[0.06] hover:text-white"
                        )}
                      >
                        <MousePointerClick className="h-3.5 w-3.5 shrink-0 text-amber-300/80" />
                        <span className="truncate">
                          {item.previewText || item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
