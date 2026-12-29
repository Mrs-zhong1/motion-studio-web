"use client";

import React, { useEffect, useRef, useState } from "react";
import { Copy, ImagePlus, Trash2 } from "lucide-react";
import {
  AsciiDitherShader,
  AuroraFluidShader,
  CausticWaterShader,
  ChromaticBlobShader,
  FlutedGlassShader,
  HologramGridShader,
  LiquidGlassGrid,
  LiquidMetalSphereShader,
  MeshAuroraGradient,
  MouseTrailFluidShader,
  SilkWaveShader,
} from "@/components/registry";
import {
  compressImageFileToDataUrl,
  normalizeMultilineText,
  useWhiteboard,
  type ElementFontFamily,
  type FreeButtonSize,
  type FreeButtonVariant,
  type FreeformNode,
} from "@/lib/whiteboard";
import { cn } from "@/lib/utils";

export const WB_CONTEXT_MENU_EVENT = "ms-wb-contextmenu";

export interface WhiteboardContextMenuEventDetail {
  x: number;
  y: number;
  targetType: "freeform" | "dom";
  id: string;
}

const EFFECT_FALLBACK_STYLES_ID = "ms-freeform-effect-fallback-styles";
const EFFECT_FALLBACK_KEYFRAMES_CSS = `
@keyframes msFreeEffectOrbit {
  0% { transform: scale(1.12) rotate(0deg); }
  50% { transform: scale(1.22) rotate(180deg); }
  100% { transform: scale(1.12) rotate(360deg); }
}
@keyframes msFreeEffectPulse {
  0%, 100% { transform: translate3d(-4%, -3%, 0) scale(1.06); }
  50% { transform: translate3d(4%, 3%, 0) scale(1.16); }
}
`;

function ensureEffectFallbackStyles(): void {
  if (typeof document === "undefined") return;
  if (document.getElementById(EFFECT_FALLBACK_STYLES_ID)) return;
  const style = document.createElement("style");
  style.id = EFFECT_FALLBACK_STYLES_ID;
  style.setAttribute("data-wb-chrome", "true");
  style.textContent = EFFECT_FALLBACK_KEYFRAMES_CSS;
  document.head.appendChild(style);
}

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

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sanitizeSafeHref(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith("#") ||
    trimmed.startsWith("/") ||
    /^https?:\/\//i.test(trimmed) ||
    /^mailto:/i.test(trimmed) ||
    /^tel:/i.test(trimmed)
  ) {
    return trimmed;
  }
  return null;
}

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

interface EffectRenderParams {
  effectKey: string;
  colorA: string;
  colorB: string;
  colorC: string;
  angle: number;
  speed: number;
  intensity: number;
}

function renderEffectShader({
  effectKey,
  colorA,
  colorB,
  colorC,
  angle,
  speed,
  intensity,
}: EffectRenderParams) {
  const safeSpeed = clamp(speed, 0.2, 2.5);
  const safeIntensity = clamp(intensity, 0.2, 1.6);

  switch (effectKey) {
    case "fluted-glass-shader":
      return (
        <FlutedGlassShader
          colorA="#050811"
          colorB={colorA}
          accentColor={colorB}
          distortion={Number(clamp(0.45 * safeIntensity, 0.15, 1.2).toFixed(2))}
          speed={safeSpeed}
          enabled
          className="h-full w-full"
        />
      );
    case "silk-wave-shader":
      return (
        <SilkWaveShader
          colorBase={colorC}
          colorSilk={colorA}
          speed={safeSpeed}
          foldScale={Number(clamp(3.2 * safeIntensity, 1.2, 6.5).toFixed(2))}
          mouseReact
          enabled
          className="h-full w-full"
        />
      );
    case "chromatic-blob-shader":
      return (
        <ChromaticBlobShader
          colorPrimary={colorA}
          colorSecondary={colorB}
          colorAccent={colorC}
          speed={safeSpeed}
          dispersion={Number(clamp(0.55 * safeIntensity, 0.1, 1.2).toFixed(2))}
          enabled
          className="h-full w-full"
        />
      );
    case "ascii-dither-shader":
      return (
        <AsciiDitherShader
          colorA="#050811"
          colorB={colorA}
          cellSize={Math.max(6, Math.round(11 / Math.max(0.55, safeIntensity)))}
          speed={safeSpeed}
          enabled
          className="h-full w-full"
        />
      );
    case "mouse-trail-fluid-shader":
      return (
        <MouseTrailFluidShader
          colorA={colorA}
          colorB={colorB}
          colorC={colorC}
          glowIntensity={Number(clamp(safeIntensity, 0.2, 1.5).toFixed(2))}
          enabled
          className="h-full w-full"
        />
      );
    case "mesh-aurora-gradient":
      return (
        <MeshAuroraGradient
          color1="#070B14"
          color2={colorA}
          color3={colorB}
          color4={colorC}
          speed={safeSpeed}
          enabled
          className="h-full w-full"
        />
      );
    case "aurora-fluid-shader":
      return (
        <AuroraFluidShader
          colorA={colorA}
          colorB={colorB}
          colorC={colorC}
          speed={safeSpeed}
          amplitude={Number(clamp(1.2 * safeIntensity, 0.4, 2.2).toFixed(2))}
          mouseReact
          enabled
          className="h-full w-full"
        />
      );
    case "liquid-glass-grid":
      return (
        <LiquidGlassGrid
          color={colorA}
          speed={safeSpeed}
          distortion={Number(clamp(0.45 * safeIntensity, 0.1, 1.2).toFixed(2))}
          enabled
          className="h-full w-full"
        />
      );
    case "liquid-metal-sphere-shader":
      return (
        <LiquidMetalSphereShader
          colorBase="#06080F"
          colorChrome={colorB}
          accentColor={colorA}
          viscosity={Number(clamp(0.55 * safeIntensity, 0.2, 0.95).toFixed(2))}
          iridescence={Number(clamp(0.75 * safeIntensity, 0.1, 1.2).toFixed(2))}
          speed={safeSpeed}
          enabled
          className="h-full w-full"
        />
      );
    case "hologram-grid-shader":
      return (
        <HologramGridShader
          colorBg="#050811"
          gridColor={colorA}
          accentColor={colorB}
          gridDensity={Number(clamp(1.2 * safeIntensity, 0.5, 2.8).toFixed(2))}
          elevation={Number(clamp(1.0 * safeIntensity, 0.3, 2.2).toFixed(2))}
          speed={safeSpeed}
          enabled
          className="h-full w-full"
        />
      );
    case "caustic-water-shader":
      return (
        <CausticWaterShader
          colorDeep="#04101E"
          colorShallow={colorB}
          causticColor={colorA}
          scale={Number(clamp(4.2 * safeIntensity, 2.0, 8.0).toFixed(2))}
          intensity={Number(clamp(1.0 * safeIntensity, 0.3, 1.6).toFixed(2))}
          speed={safeSpeed}
          enabled
          className="h-full w-full"
        />
      );
    default: {
      // Ultra-smooth animated 3-color conic/linear/radial shader fallback
      // ensures every single registry component renders lushly and never breaks.
      const orbitDuration = `${Number((16 / safeSpeed).toFixed(2))}s`;
      const pulseDuration = `${Number((9 / safeSpeed).toFixed(2))}s`;
      return (
        <div
          className="relative h-full w-full overflow-hidden"
          style={{
            background: `linear-gradient(${angle}deg, ${colorA}28 0%, ${colorB}38 50%, ${colorC}28 100%)`,
          }}
        >
          <div
            className="absolute -inset-[22%] opacity-90"
            style={{
              background: `conic-gradient(from ${angle}deg at 50% 50%, ${colorA}00 0deg, ${colorA}cc 95deg, ${colorB}dd 190deg, ${colorC}cc 285deg, ${colorA}00 360deg)`,
              filter: `blur(${Math.round(28 + safeIntensity * 14)}px)`,
              animation: `msFreeEffectOrbit ${orbitDuration} linear infinite`,
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 28% 32%, ${colorA}aa 0%, transparent 56%), radial-gradient(circle at 74% 68%, ${colorC}99 0%, transparent 58%), radial-gradient(circle at 52% 52%, ${colorB}77 0%, transparent 62%)`,
              animation: `msFreeEffectPulse ${pulseDuration} ease-in-out infinite`,
            }}
          />
        </div>
      );
    }
  }
}

function getButtonSizeClasses(size: FreeButtonSize): string {
  switch (size) {
    case "sm":
      return "px-4 py-1.5";
    case "lg":
      return "px-8 py-3.5";
    case "md":
    default:
      return "px-6 py-2.5";
  }
}

function getButtonDefaultFontSize(size: FreeButtonSize): number {
  switch (size) {
    case "sm":
      return 13;
    case "lg":
      return 17;
    case "md":
    default:
      return 15;
  }
}

function getButtonVariantStyles(
  variant: FreeButtonVariant,
  bgStart: string,
  bgEnd: string,
  radius: number
): React.CSSProperties {
  const baseRadius = `${clamp(radius, 0, 999)}px`;
  switch (variant) {
    case "solid":
      return {
        borderRadius: baseRadius,
        backgroundColor: bgStart,
        border: "1px solid rgba(255,255,255,0.14)",
        boxShadow: `0 12px 28px ${bgStart}45`,
      };
    case "glass":
      return {
        borderRadius: baseRadius,
        backgroundImage: `linear-gradient(135deg, ${bgStart}38, ${bgEnd}24)`,
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        border: `1px solid ${bgStart}75`,
        boxShadow:
          "0 12px 32px rgba(0,0,0,0.38), inset 0 1px 0 rgba(255,255,255,0.24)",
      };
    case "gradient-border":
      return {
        borderRadius: baseRadius,
        border: "2px solid transparent",
        backgroundImage: `linear-gradient(#0B0F19, #0B0F19), linear-gradient(135deg, ${bgStart}, ${bgEnd})`,
        backgroundOrigin: "border-box",
        backgroundClip: "padding-box, border-box",
        boxShadow: `0 10px 26px ${bgStart}30`,
      };
    case "outline":
      return {
        borderRadius: baseRadius,
        backgroundColor: "transparent",
        border: `1.5px solid ${bgStart}`,
        boxShadow: `0 0 0 1px ${bgStart}20`,
      };
    case "brutal":
      return {
        borderRadius: baseRadius,
        backgroundColor: bgStart,
        border: "2px solid #0B0F19",
        boxShadow: "4px 4px 0px #0B0F19",
      };
    case "gradient-fill":
    default:
      return {
        borderRadius: baseRadius,
        backgroundImage: `linear-gradient(135deg, ${bgStart}, ${bgEnd})`,
        border: "1px solid rgba(255,255,255,0.2)",
        boxShadow: `0 12px 32px ${bgStart}44`,
      };
  }
}

interface LiveBehindTransform {
  id: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

interface FreeformNodeCardProps {
  node: FreeformNode;
  isEdit: boolean;
  isSelected: boolean;
  accentColor: string;
  replayCounter: number;
  suppressSelectedChrome?: boolean;
  externalLiveTransform?: LiveBehindTransform | null;
  onSelect: () => void;
  onUpdate: (patch: Partial<FreeformNode>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onToast: (message: string) => void;
}

function FreeformNodeCard({
  node,
  isEdit,
  isSelected,
  accentColor,
  replayCounter,
  suppressSelectedChrome = false,
  externalLiveTransform = null,
  onSelect,
  onUpdate,
  onDuplicate,
  onDelete,
  onToast,
}: FreeformNodeCardProps) {
  const [livePos, setLivePos] = useState<{ x: number; y: number } | null>(null);
  const [liveSize, setLiveSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [liveScale, setLiveScale] = useState<number | null>(null);
  const [editingText, setEditingText] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [magnetOffset, setMagnetOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const cardRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const syncedTransform =
    externalLiveTransform && externalLiveTransform.id === node.id
      ? externalLiveTransform
      : null;
  const posX = livePos ? livePos.x : (syncedTransform?.x ?? node.x);
  const posY = livePos ? livePos.y : (syncedTransform?.y ?? node.y);
  const width = liveSize ? liveSize.width : (syncedTransform?.width ?? node.width);
  const height = liveSize ? liveSize.height : (syncedTransform?.height ?? node.height);
  const scale = liveScale ?? node.scale;

  const isEffect = node.kind === "free-effect";
  const isButton = node.kind === "free-button";
  const effectPlacement = node.effectPlacement ?? "feathered-patch";
  const isAmbientBackdrop = isEffect && effectPlacement === "ambient-backdrop";
  const blendMode = node.blendMode ?? "screen";
  const feather = node.feather ?? 72;
  const effectOpacity = node.opacity ?? 0.55;
  const effectKey =
    node.effectPluginId || node.effectId || "fluted-glass-shader";
  const effectColorA =
    node.syncTemplateAccent !== false
      ? accentColor
      : node.effectColorA || node.color || "#38BDF8";
  const effectColorB = node.effectColorB || "#818CF8";
  const effectColorC = node.effectColorC || "#F472B6";
  const effectAngle = node.effectGradientAngle ?? 135;
  const effectSpeed = node.effectSpeed ?? 1.0;
  const effectIntensity = node.effectIntensity ?? 1.0;

  const dispatchContextMenu = (e: React.MouseEvent) => {
    if (!isEdit || isAmbientBackdrop) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect();
    if (typeof window !== "undefined") {
      const detail: WhiteboardContextMenuEventDetail = {
        x: e.clientX,
        y: e.clientY,
        targetType: "freeform",
        id: node.id,
      };
      window.dispatchEvent(new CustomEvent(WB_CONTEXT_MENU_EVENT, { detail }));
    }
  };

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

    // For free-button, drag adjusts scale smoothly
    if (isButton) {
      const origScale = node.scale;
      let nextScale = origScale;

      const onMove = (ev: PointerEvent) => {
        const delta = (ev.clientX - startX + (ev.clientY - startY)) / 240;
        nextScale =
          Math.round(clamp(origScale + delta, 0.4, 2.5) * 100) / 100;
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
      return;
    }

    // For free-effect / free-image / free-text, drag adjusts width & height (140x80 .. 1600x1200)
    const measuredW = cardRef.current?.offsetWidth || node.width || 320;
    const measuredH =
      cardRef.current?.offsetHeight ||
      node.height ||
      (isEffect ? 360 : 180);
    const origW = node.width || measuredW;
    const origH = node.height ?? measuredH;
    const currentScale = Math.max(0.25, node.scale || 1);
    let nextW = origW;
    let nextH = origH;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / currentScale;
      const dy = (ev.clientY - startY) / currentScale;
      nextW = Math.round(clamp(origW + dx, 140, 1600));
      nextH = Math.round(clamp(origH + dy, 80, 1200));
      setLiveSize({ width: nextW, height: nextH });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setLiveSize(null);
      onUpdate({ width: nextW, height: nextH });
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

  const handleMagneticMove = (e: React.MouseEvent<HTMLElement>) => {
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

    const delegatedToForeground = suppressSelectedChrome && isSelected && !isAmbientBackdrop;
    const showEditOutline =
      isEdit && !delegatedToForeground && (isSelected || isHovered);
    const intensityFilter =
      Math.abs(effectIntensity - 1) > 0.02
        ? `brightness(${Number((0.72 + effectIntensity * 0.28).toFixed(2))}) saturate(${Number((0.78 + effectIntensity * 0.28).toFixed(2))})`
        : undefined;

    return (
      <div
        ref={cardRef}
        key={`${node.id}-${replayCounter}`}
        data-freeform-node="true"
        data-freeform-id={node.id}
        data-freeform-effect="true"
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        onPointerDown={handleDragPointerDown}
        onContextMenu={dispatchContextMenu}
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
                zIndex: node.zIndex,
              }
            : {
                position: "absolute",
                left: posX,
                top: posY,
                width,
                height: height ?? 360,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                pointerEvents:
                  isEdit && !delegatedToForeground ? "auto" : "none",
                mixBlendMode: blendMode,
                opacity: node.hidden ? (isEdit ? 0.14 : 0) : effectOpacity,
                animation: animStyle,
                zIndex: node.zIndex,
              }
        }
        className={cn(
          "select-none",
          !isAmbientBackdrop &&
            isEdit &&
            !delegatedToForeground &&
            "cursor-grab active:cursor-grabbing",
          showEditOutline &&
            "rounded-2xl border border-dashed border-[#38BDF8]/80"
        )}
      >
        <div
          className="h-full w-full overflow-hidden"
          style={{
            WebkitMaskImage: featherMask,
            maskImage: featherMask,
            filter: intensityFilter,
          }}
        >
          {renderEffectShader({
            effectKey,
            colorA: effectColorA,
            colorB: effectColorB,
            colorC: effectColorC,
            angle: effectAngle,
            speed: effectSpeed,
            intensity: effectIntensity,
          })}
        </div>

        {/* Quick toolbar above selected feathered-patch effect in edit mode */}
        {isEdit && isSelected && !isAmbientBackdrop && !delegatedToForeground && (
          <div
            data-wb-chrome="true"
            className="absolute -top-10 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-white/15 bg-[#0C101A]/95 p-1 text-[11px] font-medium text-white shadow-lg"
            style={{ mixBlendMode: "normal", opacity: 1 }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span className="px-2 text-[10px] text-white/75">{node.label}</span>
            <button
              type="button"
              onClick={onDuplicate}
              aria-label="复制自由动效层"
              title="复制副本 (Ctrl+D)"
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-white/80 transition hover:bg-white/12 hover:text-white"
            >
              <Copy className="h-3 w-3" />
            </button>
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

        {/* Live size HUD badge during resize */}
        {isEdit && liveSize && !isAmbientBackdrop && !delegatedToForeground && (
          <div
            data-wb-chrome="true"
            style={{ mixBlendMode: "normal", opacity: 1 }}
            className="pointer-events-none absolute right-2 bottom-2 z-20 rounded-md bg-[#0B0F19]/92 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#38BDF8] shadow ring-1 ring-[#38BDF8]/40"
          >
            {liveSize.width} × {liveSize.height}
          </div>
        )}

        {/* Subtle corner anchor dots + interactive bottom-right resize handle */}
        {isEdit && isSelected && !isAmbientBackdrop && !delegatedToForeground && (
          <>
            <span
              aria-hidden="true"
              style={{ mixBlendMode: "normal", opacity: 1 }}
              className="pointer-events-none absolute -top-1 -left-1 z-20 h-2 w-2 rounded-full border border-[#38BDF8] bg-white"
            />
            <span
              aria-hidden="true"
              style={{ mixBlendMode: "normal", opacity: 1 }}
              className="pointer-events-none absolute -top-1 -right-1 z-20 h-2 w-2 rounded-full border border-[#38BDF8] bg-white"
            />
            <span
              aria-hidden="true"
              style={{ mixBlendMode: "normal", opacity: 1 }}
              className="pointer-events-none absolute -bottom-1 -left-1 z-20 h-2 w-2 rounded-full border border-[#38BDF8] bg-white"
            />
            <button
              type="button"
              data-wb-chrome="true"
              data-testid="freeform-resize-handle"
              aria-label="拖拽调整自由动效层宽高"
              onPointerDown={handleResizePointerDown}
              style={{ mixBlendMode: "normal", opacity: 1 }}
              className="absolute -right-2 -bottom-2 z-20 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-[#38BDF8] bg-white shadow-md transition-transform hover:scale-125"
            />
          </>
        )}
      </div>
    );
  }

  // Pro 6-style button configuration
  const buttonVariant: FreeButtonVariant =
    node.buttonVariant ?? "gradient-fill";
  const buttonBgStart = node.buttonBgColor || accentColor || "#38BDF8";
  const buttonBgEnd = node.buttonBgColorEnd || "#818CF8";
  const buttonRadius = node.buttonRadius ?? 999;
  const buttonSize: FreeButtonSize = node.buttonSize ?? "md";
  const safeHref = !isEdit ? sanitizeSafeHref(node.buttonHref) : null;
  const isExternalHref = Boolean(safeHref && /^https?:\/\//i.test(safeHref));
  const buttonStyle: React.CSSProperties = {
    ...getButtonVariantStyles(
      buttonVariant,
      buttonBgStart,
      buttonBgEnd,
      buttonRadius
    ),
    transform: `translate3d(${magnetOffset.x}px, ${magnetOffset.y}px, 0)`,
    color:
      node.color ||
      (buttonVariant === "brutal" || buttonVariant === "solid"
        ? "#050811"
        : "#FFFFFF"),
    fontSize: `${node.fontSize ?? getButtonDefaultFontSize(buttonSize)}px`,
    fontFamily: resolvedFontFamily,
    textAlign: node.textAlign,
  };
  const buttonClassName = cn(
    "inline-flex w-full items-center justify-center font-semibold tracking-wide transition-transform duration-200 hover:brightness-110 active:scale-[0.98]",
    getButtonSizeClasses(buttonSize)
  );

  return (
    <div
      ref={cardRef}
      key={`${node.id}-${replayCounter}`}
      data-freeform-node="true"
      data-freeform-id={node.id}
      onPointerDown={handleDragPointerDown}
      onContextMenu={dispatchContextMenu}
      style={{
        position: "absolute",
        left: posX,
        top: posY,
        width,
        height: !isButton && height ? height : undefined,
        transform: `scale(${scale})`,
        transformOrigin: "top left",
        pointerEvents: "auto",
        opacity: node.hidden ? 0.18 : (node.opacity ?? 1),
        animation: animStyle,
        zIndex: node.zIndex,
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
            onClick={onDuplicate}
            aria-label="复制自由图层"
            title="复制副本 (Ctrl+D)"
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-white/80 transition hover:bg-white/12 hover:text-white"
          >
            <Copy className="h-3 w-3" />
          </button>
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
          className="h-full w-full rounded-xl bg-black/25 px-4 py-3 backdrop-blur-sm"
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
              className="h-full w-full resize-none bg-transparent font-semibold leading-tight outline-none"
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
        <div className="h-full w-full overflow-hidden rounded-2xl border border-white/15 bg-[#0B0F19] shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={node.imageSrc || DEFAULT_EDITORIAL_SVG}
            alt={node.label}
            draggable={false}
            className={cn(
              "block w-full object-cover",
              height ? "h-full" : "h-auto"
            )}
          />
        </div>
      )}

      {node.kind === "free-button" &&
        (safeHref ? (
          <a
            href={safeHref}
            target={isExternalHref ? "_blank" : undefined}
            rel={isExternalHref ? "noopener noreferrer" : undefined}
            onClick={(e) => {
              if (safeHref.startsWith("#")) {
                const targetId = safeHref.slice(1);
                const anchorTarget = targetId
                  ? document.getElementById(targetId)
                  : null;
                if (anchorTarget) {
                  e.preventDefault();
                  anchorTarget.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
                }
              }
            }}
            onMouseMove={handleMagneticMove}
            onMouseLeave={() => setMagnetOffset({ x: 0, y: 0 })}
            style={buttonStyle}
            className={buttonClassName}
          >
            <span>{node.text || "探索更多"}</span>
          </a>
        ) : (
          <button
            type="button"
            onMouseMove={handleMagneticMove}
            onMouseLeave={() => setMagnetOffset({ x: 0, y: 0 })}
            onDoubleClick={(e) => {
              if (!isEdit) return;
              e.stopPropagation();
              setEditingText(true);
            }}
            style={buttonStyle}
            className={buttonClassName}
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
        ))}

      {/* Live dimension HUD while resizing */}
      {isEdit && liveSize && (
        <div
          data-wb-chrome="true"
          className="pointer-events-none absolute right-2 bottom-2 z-20 rounded-md bg-[#0B0F19]/92 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#38BDF8] shadow ring-1 ring-[#38BDF8]/40"
        >
          {liveSize.width} × {liveSize.height}
        </div>
      )}

      {/* Subtle corner anchor dots + interactive bottom-right resize handle in edit mode */}
      {isEdit && isSelected && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 -left-1 z-20 h-2 w-2 rounded-full border border-[#38BDF8] bg-white"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 -right-1 z-20 h-2 w-2 rounded-full border border-[#38BDF8] bg-white"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-1 -left-1 z-20 h-2 w-2 rounded-full border border-[#38BDF8] bg-white"
          />
          <button
            type="button"
            data-wb-chrome="true"
            data-testid="freeform-resize-handle"
            aria-label={isButton ? "拖拽缩放按钮" : "拖拽调整自由图层尺寸"}
            onPointerDown={handleResizePointerDown}
            className="absolute -right-2 -bottom-2 z-20 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-[#38BDF8] bg-white shadow-md transition-transform hover:scale-125"
          />
        </>
      )}
    </div>
  );
}

interface BehindEffectInteractiveOverlayProps {
  node: FreeformNode;
  liveTransform: LiveBehindTransform | null;
  onLiveTransform: (next: LiveBehindTransform | null) => void;
  onSelect: () => void;
  onUpdate: (patch: Partial<FreeformNode>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

function BehindEffectInteractiveOverlay({
  node,
  liveTransform,
  onLiveTransform,
  onSelect,
  onUpdate,
  onDuplicate,
  onDelete,
}: BehindEffectInteractiveOverlayProps) {
  const synced =
    liveTransform && liveTransform.id === node.id ? liveTransform : null;
  const posX = synced?.x ?? node.x;
  const posY = synced?.y ?? node.y;
  const width = synced?.width ?? node.width;
  const height = synced?.height ?? (node.height ?? 360);
  const scale = node.scale;
  const isResizing =
    synced !== null &&
    (synced.width !== undefined || synced.height !== undefined);

  const handleDragPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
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
      onLiveTransform({ id: node.id, x: nextX, y: nextY });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      onLiveTransform(null);
      if (moved) {
        onUpdate({ x: nextX, y: nextY });
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleResizePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;
    const origW = node.width || 520;
    const origH = node.height ?? 360;
    const currentScale = Math.max(0.25, node.scale || 1);
    let nextW = origW;
    let nextH = origH;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / currentScale;
      const dy = (ev.clientY - startY) / currentScale;
      nextW = Math.round(clamp(origW + dx, 140, 1600));
      nextH = Math.round(clamp(origH + dy, 80, 1200));
      onLiveTransform({ id: node.id, width: nextW, height: nextH });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      onLiveTransform(null);
      onUpdate({ width: nextW, height: nextH });
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onSelect();
    if (typeof window !== "undefined") {
      const detail: WhiteboardContextMenuEventDetail = {
        x: e.clientX,
        y: e.clientY,
        targetType: "freeform",
        id: node.id,
      };
      window.dispatchEvent(new CustomEvent(WB_CONTEXT_MENU_EVENT, { detail }));
    }
  };

  return (
    <div
      data-wb-chrome="true"
      data-freeform-overlay-for={node.id}
      onPointerDown={handleDragPointerDown}
      onContextMenu={handleContextMenu}
      style={{
        position: "absolute",
        left: posX,
        top: posY,
        width,
        height,
        transform: `scale(${scale})`,
        transformOrigin: "top left",
        pointerEvents: "auto",
      }}
      className="cursor-grab select-none rounded-2xl border border-dashed border-[#38BDF8]/85 shadow-[0_0_0_1px_rgba(56,189,248,0.22)] active:cursor-grabbing"
    >
      {/* Floating quick toolbar above selected behind-content effect */}
      <div
        data-wb-chrome="true"
        className="absolute -top-10 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-white/15 bg-[#0C101A]/95 p-1 text-[11px] font-medium text-white shadow-lg"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <span className="px-2 text-[10px] text-white/75">{node.label}</span>
        <button
          type="button"
          onClick={onDuplicate}
          aria-label="复制自由动效层"
          title="复制副本 (Ctrl+D)"
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-white/80 transition hover:bg-white/12 hover:text-white"
        >
          <Copy className="h-3 w-3" />
        </button>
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

      {/* Live size HUD badge during resize */}
      {isResizing && (
        <div
          data-wb-chrome="true"
          className="pointer-events-none absolute right-2 bottom-2 z-20 rounded-md bg-[#0B0F19]/92 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#38BDF8] shadow ring-1 ring-[#38BDF8]/40"
        >
          {width} × {height}
        </div>
      )}

      {/* Subtle corner anchor dots + foreground interactive bottom-right resize handle */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-1 -left-1 z-20 h-2 w-2 rounded-full border border-[#38BDF8] bg-white"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-1 -right-1 z-20 h-2 w-2 rounded-full border border-[#38BDF8] bg-white"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1 -left-1 z-20 h-2 w-2 rounded-full border border-[#38BDF8] bg-white"
      />
      <button
        type="button"
        data-wb-chrome="true"
        data-testid="freeform-resize-handle"
        aria-label="拖拽调整自由动效层宽高"
        onPointerDown={handleResizePointerDown}
        className="absolute -right-2 -bottom-2 z-20 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-[#38BDF8] bg-white shadow-md transition-transform hover:scale-125"
      />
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
    duplicateFreeNode,
    deleteFreeNode,
    replayCounter,
    showToast,
  } = useWhiteboard();

  const [liveBehindTransform, setLiveBehindTransform] =
    useState<LiveBehindTransform | null>(null);

  useEffect(() => {
    ensureEffectFallbackStyles();
  }, []);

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

  const selectedBehindNode = isEdit
    ? behindNodes.find(
        (n) =>
          n.id === selectedElementId &&
          (n.effectPlacement ?? "feathered-patch") !== "ambient-backdrop"
      ) ?? null
    : null;

  const renderNode = (
    node: FreeformNode,
    options?: { isBehindLayer?: boolean }
  ) => {
    if (node.hidden && !isEdit) return null;
    return (
      <FreeformNodeCard
        key={node.id}
        node={node}
        isEdit={isEdit}
        isSelected={selectedElementId === node.id}
        accentColor={accentColor}
        replayCounter={replayCounter}
        suppressSelectedChrome={Boolean(options?.isBehindLayer)}
        externalLiveTransform={
          options?.isBehindLayer ? liveBehindTransform : null
        }
        onSelect={() => selectElement(node.id, node.kind, node.label)}
        onUpdate={(patch) => updateFreeNode(node.id, patch)}
        onDuplicate={() => {
          duplicateFreeNode(node.id);
          showToast("已复制自由图层副本");
        }}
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
          {behindNodes.map((n) => renderNode(n, { isBehindLayer: true }))}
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
          {foregroundNodes.map((n) => renderNode(n))}
        </div>
      )}

      {/* Foreground interactive overlay (zIndex: 47) for selected behind-content free-effect nodes */}
      {selectedBehindNode && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            zIndex: 47,
          }}
          className="overflow-visible"
        >
          <BehindEffectInteractiveOverlay
            node={selectedBehindNode}
            liveTransform={liveBehindTransform}
            onLiveTransform={setLiveBehindTransform}
            onSelect={() =>
              selectElement(
                selectedBehindNode.id,
                selectedBehindNode.kind,
                selectedBehindNode.label
              )
            }
            onUpdate={(patch) => updateFreeNode(selectedBehindNode.id, patch)}
            onDuplicate={() => {
              duplicateFreeNode(selectedBehindNode.id);
              showToast("已复制自由图层副本");
            }}
            onDelete={() => {
              deleteFreeNode(selectedBehindNode.id);
              showToast("已删除自由图层");
            }}
          />
        </div>
      )}
    </>
  );
}
