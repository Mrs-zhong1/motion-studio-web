"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import {
  AsciiDitherShader,
  AuroraFluidShader,
  ChromaticBlobShader,
  FlutedGlassShader,
  MeshAuroraGradient,
  MouseTrailFluidShader,
  SilkWaveShader,
} from "@/components/registry";
import {
  compressImageFileToDataUrl,
  normalizeMultilineText,
  useWhiteboard,
  type ElementFontFamily,
  type FreeformNode,
} from "@/lib/whiteboard";
import { cn } from "@/lib/utils";

const FONT_FAMILY_CSS: Record<ElementFontFamily, string> = {
  sans: 'var(--font-geist-sans), "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  serif: '"Songti SC", "Noto Serif SC", Georgia, "Times New Roman", serif',
  mono: 'var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
};

const DEFAULT_EDITORIAL_SVG = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0F172A"/>
        <stop offset="50%" stop-color="#1E1B4B"/>
        <stop offset="100%" stop-color="#0C4A6E"/>
      </linearGradient>
      <radialGradient id="orb" cx="65%" cy="35%" r="55%">
        <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.72"/>
        <stop offset="55%" stop-color="#818CF8" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#0F172A" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="520" fill="url(#bg)"/>
    <rect width="800" height="520" fill="url(#orb)"/>
    <circle cx="520" cy="190" r="110" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
    <circle cx="520" cy="190" r="165" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
    <text x="56" y="420" fill="rgba(255,255,255,0.88)" font-family="system-ui, sans-serif" font-size="28" font-weight="600" letter-spacing="4">EDITORIAL FRAME</text>
    <text x="56" y="454" fill="rgba(255,255,255,0.52)" font-family="system-ui, sans-serif" font-size="14" letter-spacing="2">点击右上角或右侧面板替换你的摄影图片</text>
  </svg>`
)}`;

function getMotionAnimationStyle(
  preset: FreeformNode["motionPreset"]
): string | undefined {
  switch (preset) {
    case "float-up":
      return "msFloatUp 0.72s cubic-bezier(0.22, 1, 0.36, 1) both";
    case "zoom-focus":
      return "msZoomFocus 0.78s cubic-bezier(0.22, 1, 0.36, 1) both";
    case "text-reveal":
      return "msTextReveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) both";
    case "parallax":
      return "msParallaxBob 5.5s ease-in-out infinite";
    default:
      return undefined;
  }
}

function renderEffectShader(effectKey: string, primaryColor: string) {
  switch (effectKey) {
    case "fluted-glass-shader":
      return (
        <FlutedGlassShader
          colorA="#050811"
          colorB={primaryColor}
          accentColor={primaryColor}
          speed={1}
          enabled
          className="h-full w-full"
        />
      );
    case "silk-wave-shader":
      return (
        <SilkWaveShader
          colorBase="#0A0D16"
          colorSilk={primaryColor}
          speed={1}
          foldScale={3.2}
          mouseReact
          enabled
          className="h-full w-full"
        />
      );
    case "chromatic-blob-shader":
      return (
        <ChromaticBlobShader
          colorPrimary={primaryColor}
          colorSecondary="#EC4899"
          colorAccent="#38BDF8"
          speed={1}
          dispersion={0.55}
          enabled
          className="h-full w-full"
        />
      );
    case "ascii-dither-shader":
      return (
        <AsciiDitherShader
          colorA="#050811"
          colorB={primaryColor}
          cellSize={10}
          speed={1}
          enabled
          className="h-full w-full"
        />
      );
    case "mouse-trail-fluid-shader":
      return (
        <MouseTrailFluidShader
          colorA={primaryColor}
          colorB="#818CF8"
          colorC="#F472B6"
          enabled
          className="h-full w-full"
        />
      );
    case "mesh-aurora-gradient":
      return (
        <MeshAuroraGradient
          color1="#070B14"
          color2={primaryColor}
          color3="#818CF8"
          color4="#F472B6"
          speed={1}
          enabled
          className="h-full w-full"
        />
      );
    case "aurora-fluid-shader":
    default:
      return (
        <AuroraFluidShader
          colorA={primaryColor}
          colorB="#818CF8"
          colorC="#F472B6"
          speed={1}
          amplitude={1.2}
          mouseReact
          enabled
          className="h-full w-full"
        />
      );
  }
}

interface FreeformNodeCardProps {
  node: FreeformNode;
  isEdit: boolean;
  isSelected: boolean;
  accentColor: string;
  replayCounter: number;
  onSelect: () => void;
  onUpdate: (patch: Partial<FreeformNode>) => void;
  onDelete: () => void;
  onToast: (message: string) => void;
}

function FreeformNodeCard({
  node,
  isEdit,
  isSelected,
  accentColor,
  replayCounter,
  onSelect,
  onUpdate,
  onDelete,
  onToast,
}: FreeformNodeCardProps) {
  const [livePos, setLivePos] = useState<{ x: number; y: number } | null>(null);
  const [liveScale, setLiveScale] = useState<number | null>(null);
  const [editingText, setEditingText] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [magnetOffset, setMagnetOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const posX = livePos ? livePos.x : node.x;
  const posY = livePos ? livePos.y : node.y;
  const scale = liveScale ?? node.scale;

  const isEffect = node.kind === "free-effect";
  const effectPlacement = node.effectPlacement ?? "feathered-patch";
  const isAmbientBackdrop = isEffect && effectPlacement === "ambient-backdrop";
  const blendMode = node.blendMode ?? "screen";
  const feather = node.feather ?? 72;
  const effectOpacity = node.opacity ?? 0.55;
  const effectKey =
    node.effectPluginId || node.effectId || "fluted-glass-shader";
  const effectPrimaryColor =
    node.syncTemplateAccent !== false ? accentColor : node.color || "#38BDF8";

  const handleDragPointerDown = (e: React.PointerEvent) => {
    if (!isEdit || editingText || isAmbientBackdrop || e.button !== 0) return;
    e.stopPropagation();
    onSelect();

    const startX = e.clientX;
    const startY = e.clientY;
    const origX = node.x;
    const origY = node.y;
    let moved = false;
    let nextX = origX;
    let nextY = origY;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 3) return;
      moved = true;
      nextX = Math.round(origX + dx);
      nextY = Math.round(origY + dy);
      setLivePos({ x: nextX, y: nextY });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setLivePos(null);
      if (moved) {
        onUpdate({ x: nextX, y: nextY });
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleResizePointerDown = (e: React.PointerEvent) => {
    if (!isEdit || isAmbientBackdrop) return;
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;
    const origScale = node.scale;
    let nextScale = origScale;

    const onMove = (ev: PointerEvent) => {
      const delta = (ev.clientX - startX + (ev.clientY - startY)) / 240;
      nextScale =
        Math.round(Math.min(2.5, Math.max(0.4, origScale + delta)) * 100) / 100;
      setLiveScale(nextScale);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setLiveScale(null);
      onUpdate({ scale: nextScale });
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleReplaceImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1600);
      onUpdate({ imageSrc: dataUrl, label: file.name.slice(0, 18) });
      onToast("已更新自由图片图层");
    } catch {
      onToast("图片解析失败，请尝试 JPG / PNG / WebP");
    }
  };

  const handleMagneticMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isEdit) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left - rect.width / 2) * 0.22;
    const relY = (e.clientY - rect.top - rect.height / 2) * 0.22;
    setMagnetOffset({ x: relX, y: relY });
  };

  const animStyle = getMotionAnimationStyle(node.motionPreset);
  const resolvedFontFamily = node.fontFamily
    ? FONT_FAMILY_CSS[node.fontFamily]
    : undefined;

  // Seamless Blended Effects Layer (ambient-backdrop OR feathered-patch)
  if (isEffect) {
    const featherMask =
      !isAmbientBackdrop && feather > 0
        ? `radial-gradient(ellipse at center, rgba(0,0,0,1) ${Math.max(10, 100 - feather)}%, rgba(0,0,0,0) 96%)`
        : undefined;

    const showEditOutline = isEdit && (isSelected || isHovered);

    return (
      <div
        key={`${node.id}-${replayCounter}`}
        data-freeform-node="true"
        data-freeform-id={node.id}
        data-freeform-effect="true"
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        onPointerDown={handleDragPointerDown}
        style={
          isAmbientBackdrop
            ? {
                position: "fixed",
                inset: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
                mixBlendMode: blendMode,
                opacity: node.hidden ? (isEdit ? 0.12 : 0) : effectOpacity,
                animation: animStyle,
              }
            : {
                position: "absolute",
                left: posX,
                top: posY,
                width: node.width,
                height: node.height ?? 360,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                pointerEvents: isEdit ? "auto" : "none",
                mixBlendMode: blendMode,
                opacity: node.hidden ? (isEdit ? 0.14 : 0) : effectOpacity,
                animation: animStyle,
              }
        }
        className={cn(
          "select-none",
          !isAmbientBackdrop && isEdit && "cursor-grab active:cursor-grabbing",
          showEditOutline &&
            "rounded-2xl border border-dashed border-[#38BDF8]/75"
        )}
      >
        <div
          className="h-full w-full overflow-hidden"
          style={
            featherMask
              ? {
                  WebkitMaskImage: featherMask,
                  maskImage: featherMask,
                }
              : undefined
          }
        >
          {renderEffectShader(effectKey, effectPrimaryColor)}
        </div>

        {/* Quick toolbar above selected feathered-patch effect in edit mode */}
        {isEdit && isSelected && !isAmbientBackdrop && (
          <div
            data-wb-chrome="true"
            className="absolute -top-10 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-white/15 bg-[#0C101A]/95 p-1 text-[11px] font-medium text-white shadow-lg"
            style={{ mixBlendMode: "normal", opacity: 1 }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span className="px-2 text-[10px] text-white/70">{node.label}</span>
            <button
              type="button"
              onClick={onDelete}
              aria-label="删除自由动效层"
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-rose-300 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-3 w-3" />
              <span>删除</span>
            </button>
          </div>
        )}

        {/* Corner resize handle for feathered-patch effect */}
        {isEdit && isSelected && !isAmbientBackdrop && (
          <button
            type="button"
            data-wb-chrome="true"
            aria-label="拖拽缩放自由动效层"
            onPointerDown={handleResizePointerDown}
            style={{ mixBlendMode: "normal", opacity: 1 }}
            className="absolute -right-2 -bottom-2 z-20 h-3.5 w-3.5 cursor-nwse-resize rounded-full border-2 border-[#38BDF8] bg-white shadow transition-transform hover:scale-125"
          />
        )}
      </div>
    );
  }

  return (
    <div
      key={`${node.id}-${replayCounter}`}
      data-freeform-node="true"
      data-freeform-id={node.id}
      onPointerDown={handleDragPointerDown}
      style={{
        position: "absolute",
        left: posX,
        top: posY,
        width: node.width,
        transform: `scale(${scale})`,
        transformOrigin: "top left",
        pointerEvents: "auto",
        opacity: node.hidden ? 0.18 : (node.opacity ?? 1),
        animation: animStyle,
      }}
      data-ms-motion={
        node.motionPreset && node.motionPreset !== "none"
          ? node.motionPreset
          : undefined
      }
      className={cn(
        "group select-none transition-shadow",
        isEdit && "cursor-grab active:cursor-grabbing",
        isEdit &&
          isSelected &&
          "rounded-xl ring-2 ring-[#38BDF8] ring-offset-2 ring-offset-transparent",
        isEdit &&
          !isSelected &&
          "rounded-xl hover:ring-1 hover:ring-[#38BDF8]/65"
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleReplaceImage}
      />

      {/* Quick toolbar above selected freeform node */}
      {isEdit && isSelected && !editingText && (
        <div
          data-wb-chrome="true"
          className="absolute -top-10 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-white/15 bg-[#0C101A]/95 p-1 text-[11px] font-medium text-white shadow-lg"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {node.kind === "free-image" && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8] px-2.5 py-0.5 font-semibold text-[#050811] transition hover:bg-[#7DD3FC]"
            >
              <ImagePlus className="h-3 w-3" />
              <span>换此图</span>
            </button>
          )}
          <span className="px-2 text-[10px] text-white/60">{node.label}</span>
          <button
            type="button"
            onClick={onDelete}
            aria-label="删除自由图层"
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-rose-300 transition hover:bg-rose-500/20"
          >
            <Trash2 className="h-3 w-3" />
            <span>删除</span>
          </button>
        </div>
      )}

      {/* Node Body by Kind */}
      {node.kind === "free-text" && (
        <div
          onDoubleClick={(e) => {
            if (!isEdit) return;
            e.stopPropagation();
            setEditingText(true);
          }}
          className="rounded-xl bg-black/25 px-4 py-3 backdrop-blur-sm"
        >
          {editingText ? (
            <textarea
              autoFocus
              defaultValue={normalizeMultilineText(node.text ?? "")}
              onPointerDown={(e) => e.stopPropagation()}
              onBlur={(e) => {
                setEditingText(false);
                onUpdate({ text: normalizeMultilineText(e.target.value) });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  (e.target as HTMLTextAreaElement).blur();
                }
              }}
              style={{
                color: node.color || "#FFFFFF",
                fontSize: `${node.fontSize ?? 28}px`,
                fontFamily: resolvedFontFamily,
                textAlign: node.textAlign,
                whiteSpace: "pre-line",
              }}
              className="w-full resize-none bg-transparent font-semibold leading-tight outline-none"
              rows={2}
            />
          ) : (
            <div
              style={{
                color: node.color || "#FFFFFF",
                fontSize: `${node.fontSize ?? 28}px`,
                fontFamily: resolvedFontFamily,
                textAlign: node.textAlign,
                whiteSpace: "pre-line",
              }}
              className="whitespace-pre-line font-semibold leading-tight tracking-tight"
            >
              {normalizeMultilineText(node.text || "双击编辑自由文本")}
            </div>
          )}
        </div>
      )}

      {node.kind === "free-image" && (
        <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0B0F19] shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={node.imageSrc || DEFAULT_EDITORIAL_SVG}
            alt={node.label}
            draggable={false}
            className="block h-auto w-full object-cover"
          />
        </div>
      )}

      {node.kind === "free-button" && (
        <button
          type="button"
          onMouseMove={handleMagneticMove}
          onMouseLeave={() => setMagnetOffset({ x: 0, y: 0 })}
          onDoubleClick={(e) => {
            if (!isEdit) return;
            e.stopPropagation();
            setEditingText(true);
          }}
          style={{
            transform: `translate3d(${magnetOffset.x}px, ${magnetOffset.y}px, 0)`,
            color: node.color || "#FFFFFF",
            fontSize: `${node.fontSize ?? 15}px`,
            fontFamily: resolvedFontFamily,
            textAlign: node.textAlign,
            borderColor: `${accentColor}66`,
          }}
          className="inline-flex w-full items-center justify-center rounded-full border bg-[#0C1220]/85 px-6 py-3 font-semibold tracking-wide shadow-[0_12px_30px_rgba(0,0,0,0.4)] backdrop-blur-md transition-transform duration-200 hover:bg-[#141E33]"
        >
          {editingText ? (
            <input
              autoFocus
              defaultValue={node.text ?? "探索更多"}
              onPointerDown={(e) => e.stopPropagation()}
              onBlur={(e) => {
                setEditingText(false);
                onUpdate({ text: e.target.value });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  (e.target as HTMLInputElement).blur();
                }
              }}
              className="w-full bg-transparent text-center outline-none"
            />
          ) : (
            <span>{node.text || "探索更多"}</span>
          )}
        </button>
      )}

      {/* Corner resize handle in edit mode */}
      {isEdit && isSelected && (
        <button
          type="button"
          data-wb-chrome="true"
          aria-label="拖拽缩放自由图层"
          onPointerDown={handleResizePointerDown}
          className="absolute -right-2 -bottom-2 z-20 h-3.5 w-3.5 cursor-nwse-resize rounded-full border-2 border-[#38BDF8] bg-white shadow transition-transform hover:scale-125"
        />
      )}
    </div>
  );
}

export function FreeformLayer() {
  const {
    mode,
    config,
    freeNodes,
    selectedElementId,
    selectElement,
    updateFreeNode,
    deleteFreeNode,
    replayCounter,
    showToast,
  } = useWhiteboard();

  if (freeNodes.length === 0) {
    return null;
  }

  const isEdit = mode === "edit";
  const accentColor = config.accentColor || "#38BDF8";

  const behindNodes = freeNodes.filter(
    (n) =>
      n.kind === "free-effect" &&
      (n.layerOrder ?? "behind-content") === "behind-content"
  );
  const foregroundNodes = freeNodes.filter(
    (n) =>
      !(
        n.kind === "free-effect" &&
        (n.layerOrder ?? "behind-content") === "behind-content"
      )
  );

  const renderNode = (node: FreeformNode) => {
    if (node.hidden && !isEdit) return null;
    return (
      <FreeformNodeCard
        key={node.id}
        node={node}
        isEdit={isEdit}
        isSelected={selectedElementId === node.id}
        accentColor={accentColor}
        replayCounter={replayCounter}
        onSelect={() => selectElement(node.id, node.kind, node.label)}
        onUpdate={(patch) => updateFreeNode(node.id, patch)}
        onDelete={() => {
          deleteFreeNode(node.id);
          showToast("已删除自由图层");
        }}
        onToast={showToast}
      />
    );
  };

  return (
    <>
      {behindNodes.length > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            zIndex: 2,
          }}
          className="overflow-hidden"
        >
          {behindNodes.map(renderNode)}
        </div>
      )}

      {foregroundNodes.length > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            zIndex: 45,
          }}
          className="overflow-hidden"
        >
          {foregroundNodes.map(renderNode)}
        </div>
      )}
    </>
  );
}
