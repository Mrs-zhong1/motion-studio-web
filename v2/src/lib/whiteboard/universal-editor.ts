/**
 * Universal DOM Click-to-Edit Engine types, defaults, normalization helpers,
 * and client-side image compression utility for the Motion Studio Whiteboard.
 */

export type UniversalElementKind =
  | "image"
  | "text"
  | "button"
  | "container"
  | "background"
  | "free-text"
  | "free-image"
  | "free-button"
  | "free-effect";

export type MotionTrigger = "enter" | "scroll" | "hover";

export type MotionPreset =
  | "none"
  | "float-up"
  | "zoom-focus"
  | "parallax"
  | "hover-scale"
  | "magnetic"
  | "text-reveal";

export type ImageFilterEffect =
  | "none"
  | "ken-burns"
  | "parallax-dof"
  | "soft-blur"
  | "film-grain";

export type ElementFontFamily = "sans" | "serif" | "mono";

export type ElementTextAlign = "left" | "center" | "right";

export type EffectPlacement = "ambient-backdrop" | "feathered-patch";

export type EffectBlendMode = "screen" | "soft-light" | "overlay" | "normal";

export type EffectLayerOrder = "behind-content" | "above-content";

export interface UniversalElementOverride {
  text?: string;
  imageSrc?: string;
  dx: number;
  dy: number;
  scale: number;
  fontSizeDelta?: number;
  fontFamily?: ElementFontFamily;
  textAlign?: ElementTextAlign;
  color?: string;
  opacity?: number;
  borderRadius?: number;
  zIndex?: number;
  hidden?: boolean;
  /** True removal via display: none !important (distinct from soft hidden). */
  deleted?: boolean;
  trigger?: MotionTrigger;
  motionPreset?: MotionPreset;
  imageFilter?: ImageFilterEffect;
}

export interface FreeformNode {
  id: string;
  kind: "free-text" | "free-image" | "free-button" | "free-effect";
  label: string;
  text?: string;
  imageSrc?: string;
  effectId?: string; // e.g. 'fluted-glass-shader' | 'aurora-fluid-shader' | 'silk-wave-shader' | 'chromatic-blob-shader'
  effectPluginId?: string;
  x: number;
  y: number;
  width: number;
  height?: number;
  scale: number;
  color?: string;
  fontSize?: number;
  fontFamily?: ElementFontFamily;
  textAlign?: ElementTextAlign;
  opacity?: number;
  effectPlacement?: EffectPlacement;
  blendMode?: EffectBlendMode;
  feather?: number;
  syncTemplateAccent?: boolean;
  layerOrder?: EffectLayerOrder;
  trigger?: MotionTrigger;
  motionPreset?: MotionPreset;
  hidden?: boolean;
}

export interface ScannedLayerItem {
  id: string;
  kind: "image" | "text" | "button" | "container" | "background";
  label: string;
  tagName: string;
  previewText?: string;
  previewSrc?: string;
}

export const DEFAULT_UNIVERSAL_OVERRIDE: UniversalElementOverride = {
  dx: 0,
  dy: 0,
  scale: 1,
  opacity: 1,
  trigger: "enter",
  motionPreset: "none",
  imageFilter: "none",
};

const VALID_MOTION_TRIGGERS: ReadonlySet<MotionTrigger> = new Set([
  "enter",
  "scroll",
  "hover",
]);

const VALID_MOTION_PRESETS: ReadonlySet<MotionPreset> = new Set([
  "none",
  "float-up",
  "zoom-focus",
  "parallax",
  "hover-scale",
  "magnetic",
  "text-reveal",
]);

const VALID_IMAGE_FILTERS: ReadonlySet<ImageFilterEffect> = new Set([
  "none",
  "ken-burns",
  "parallax-dof",
  "soft-blur",
  "film-grain",
]);

const VALID_FONT_FAMILIES: ReadonlySet<ElementFontFamily> = new Set([
  "sans",
  "serif",
  "mono",
]);

const VALID_TEXT_ALIGNS: ReadonlySet<ElementTextAlign> = new Set([
  "left",
  "center",
  "right",
]);

const VALID_EFFECT_PLACEMENTS: ReadonlySet<EffectPlacement> = new Set([
  "ambient-backdrop",
  "feathered-patch",
]);

const VALID_EFFECT_BLEND_MODES: ReadonlySet<EffectBlendMode> = new Set([
  "screen",
  "soft-light",
  "overlay",
  "normal",
]);

const VALID_EFFECT_LAYER_ORDERS: ReadonlySet<EffectLayerOrder> = new Set([
  "behind-content",
  "above-content",
]);

const VALID_FREEFORM_KINDS: ReadonlySet<FreeformNode["kind"]> = new Set([
  "free-text",
  "free-image",
  "free-button",
  "free-effect",
]);

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizeUniversalOverride(
  override?: Partial<UniversalElementOverride> | null
): UniversalElementOverride {
  const normalized: UniversalElementOverride = {
    dx:
      typeof override?.dx === "number" && Number.isFinite(override.dx)
        ? override.dx
        : DEFAULT_UNIVERSAL_OVERRIDE.dx,
    dy:
      typeof override?.dy === "number" && Number.isFinite(override.dy)
        ? override.dy
        : DEFAULT_UNIVERSAL_OVERRIDE.dy,
    scale:
      typeof override?.scale === "number" && Number.isFinite(override.scale)
        ? clampNumber(override.scale, 0.1, 6)
        : DEFAULT_UNIVERSAL_OVERRIDE.scale,
    opacity:
      typeof override?.opacity === "number" && Number.isFinite(override.opacity)
        ? clampNumber(override.opacity, 0, 1)
        : DEFAULT_UNIVERSAL_OVERRIDE.opacity,
    trigger:
      typeof override?.trigger === "string" &&
      VALID_MOTION_TRIGGERS.has(override.trigger as MotionTrigger)
        ? (override.trigger as MotionTrigger)
        : DEFAULT_UNIVERSAL_OVERRIDE.trigger,
    motionPreset:
      typeof override?.motionPreset === "string" &&
      VALID_MOTION_PRESETS.has(override.motionPreset as MotionPreset)
        ? (override.motionPreset as MotionPreset)
        : DEFAULT_UNIVERSAL_OVERRIDE.motionPreset,
    imageFilter:
      typeof override?.imageFilter === "string" &&
      VALID_IMAGE_FILTERS.has(override.imageFilter as ImageFilterEffect)
        ? (override.imageFilter as ImageFilterEffect)
        : DEFAULT_UNIVERSAL_OVERRIDE.imageFilter,
  };

  if (typeof override?.text === "string") {
    normalized.text = override.text;
  }
  if (typeof override?.imageSrc === "string" && override.imageSrc.length > 0) {
    normalized.imageSrc = override.imageSrc;
  }
  if (
    typeof override?.fontSizeDelta === "number" &&
    Number.isFinite(override.fontSizeDelta)
  ) {
    normalized.fontSizeDelta = override.fontSizeDelta;
  }
  if (
    typeof override?.fontFamily === "string" &&
    VALID_FONT_FAMILIES.has(override.fontFamily as ElementFontFamily)
  ) {
    normalized.fontFamily = override.fontFamily as ElementFontFamily;
  }
  if (
    typeof override?.textAlign === "string" &&
    VALID_TEXT_ALIGNS.has(override.textAlign as ElementTextAlign)
  ) {
    normalized.textAlign = override.textAlign as ElementTextAlign;
  }
  if (typeof override?.color === "string" && override.color.length > 0) {
    normalized.color = override.color;
  }
  if (
    typeof override?.borderRadius === "number" &&
    Number.isFinite(override.borderRadius)
  ) {
    normalized.borderRadius = Math.max(0, override.borderRadius);
  }
  if (
    typeof override?.zIndex === "number" &&
    Number.isFinite(override.zIndex)
  ) {
    normalized.zIndex = override.zIndex;
  }
  if (typeof override?.hidden === "boolean") {
    normalized.hidden = override.hidden;
  }
  if (typeof override?.deleted === "boolean") {
    normalized.deleted = override.deleted;
  }

  return normalized;
}

export function normalizeUniversalOverrides(
  overrides?: Record<string, Partial<UniversalElementOverride>> | null
): Record<string, UniversalElementOverride> {
  if (!overrides || typeof overrides !== "object") return {};
  const result: Record<string, UniversalElementOverride> = {};
  for (const [id, value] of Object.entries(overrides)) {
    if (id && value && typeof value === "object") {
      result[id] = normalizeUniversalOverride(value);
    }
  }
  return result;
}

export function normalizeFreeformNode(
  node?: Partial<FreeformNode> | null
): FreeformNode | null {
  if (!node || typeof node !== "object") return null;
  if (typeof node.id !== "string" || node.id.length === 0) return null;
  if (
    typeof node.kind !== "string" ||
    !VALID_FREEFORM_KINDS.has(node.kind as FreeformNode["kind"])
  ) {
    return null;
  }

  const kind = node.kind as FreeformNode["kind"];
  const isEffect = kind === "free-effect";
  const normalized: FreeformNode = {
    id: node.id,
    kind,
    label:
      typeof node.label === "string" && node.label.length > 0
        ? node.label
        : getDefaultFreeformLabel(kind),
    x: typeof node.x === "number" && Number.isFinite(node.x) ? node.x : 120,
    y: typeof node.y === "number" && Number.isFinite(node.y) ? node.y : 120,
    width:
      typeof node.width === "number" && Number.isFinite(node.width)
        ? Math.max(40, node.width)
        : getDefaultFreeformWidth(kind),
    scale:
      typeof node.scale === "number" && Number.isFinite(node.scale)
        ? clampNumber(node.scale, 0.1, 6)
        : 1,
    opacity:
      typeof node.opacity === "number" && Number.isFinite(node.opacity)
        ? clampNumber(node.opacity, 0, 1)
        : isEffect
          ? 0.55
          : 1,
    trigger:
      typeof node.trigger === "string" &&
      VALID_MOTION_TRIGGERS.has(node.trigger as MotionTrigger)
        ? (node.trigger as MotionTrigger)
        : "enter",
    motionPreset:
      typeof node.motionPreset === "string" &&
      VALID_MOTION_PRESETS.has(node.motionPreset as MotionPreset)
        ? (node.motionPreset as MotionPreset)
        : "none",
  };

  if (typeof node.height === "number" && Number.isFinite(node.height)) {
    normalized.height = Math.max(40, node.height);
  } else if (isEffect) {
    normalized.height = 360;
  }

  if (typeof node.text === "string") {
    normalized.text = node.text;
  }
  if (typeof node.imageSrc === "string" && node.imageSrc.length > 0) {
    normalized.imageSrc = node.imageSrc;
  }

  const rawEffectPluginId =
    typeof node.effectPluginId === "string" && node.effectPluginId.length > 0
      ? node.effectPluginId
      : undefined;
  const rawEffectId =
    typeof node.effectId === "string" && node.effectId.length > 0
      ? node.effectId
      : undefined;

  if (isEffect) {
    const resolvedEffect = rawEffectPluginId ?? rawEffectId ?? "fluted-glass-shader";
    normalized.effectPluginId = resolvedEffect;
    normalized.effectId = rawEffectId ?? resolvedEffect;
    normalized.effectPlacement =
      typeof node.effectPlacement === "string" &&
      VALID_EFFECT_PLACEMENTS.has(node.effectPlacement as EffectPlacement)
        ? (node.effectPlacement as EffectPlacement)
        : "feathered-patch";
    normalized.blendMode =
      typeof node.blendMode === "string" &&
      VALID_EFFECT_BLEND_MODES.has(node.blendMode as EffectBlendMode)
        ? (node.blendMode as EffectBlendMode)
        : "screen";
    normalized.feather =
      typeof node.feather === "number" && Number.isFinite(node.feather)
        ? clampNumber(node.feather, 0, 100)
        : 72;
    normalized.syncTemplateAccent =
      typeof node.syncTemplateAccent === "boolean"
        ? node.syncTemplateAccent
        : true;
    normalized.layerOrder =
      typeof node.layerOrder === "string" &&
      VALID_EFFECT_LAYER_ORDERS.has(node.layerOrder as EffectLayerOrder)
        ? (node.layerOrder as EffectLayerOrder)
        : "behind-content";
  } else {
    if (rawEffectId) {
      normalized.effectId = rawEffectId;
    }
    if (rawEffectPluginId) {
      normalized.effectPluginId = rawEffectPluginId;
    }
    if (
      typeof node.effectPlacement === "string" &&
      VALID_EFFECT_PLACEMENTS.has(node.effectPlacement as EffectPlacement)
    ) {
      normalized.effectPlacement = node.effectPlacement as EffectPlacement;
    }
    if (
      typeof node.blendMode === "string" &&
      VALID_EFFECT_BLEND_MODES.has(node.blendMode as EffectBlendMode)
    ) {
      normalized.blendMode = node.blendMode as EffectBlendMode;
    }
    if (typeof node.feather === "number" && Number.isFinite(node.feather)) {
      normalized.feather = clampNumber(node.feather, 0, 100);
    }
    if (typeof node.syncTemplateAccent === "boolean") {
      normalized.syncTemplateAccent = node.syncTemplateAccent;
    }
    if (
      typeof node.layerOrder === "string" &&
      VALID_EFFECT_LAYER_ORDERS.has(node.layerOrder as EffectLayerOrder)
    ) {
      normalized.layerOrder = node.layerOrder as EffectLayerOrder;
    }
  }

  if (typeof node.color === "string" && node.color.length > 0) {
    normalized.color = node.color;
  }
  if (
    typeof node.fontSize === "number" &&
    Number.isFinite(node.fontSize) &&
    node.fontSize > 0
  ) {
    normalized.fontSize = node.fontSize;
  }
  if (
    typeof node.fontFamily === "string" &&
    VALID_FONT_FAMILIES.has(node.fontFamily as ElementFontFamily)
  ) {
    normalized.fontFamily = node.fontFamily as ElementFontFamily;
  }
  if (
    typeof node.textAlign === "string" &&
    VALID_TEXT_ALIGNS.has(node.textAlign as ElementTextAlign)
  ) {
    normalized.textAlign = node.textAlign as ElementTextAlign;
  }
  if (typeof node.hidden === "boolean") {
    normalized.hidden = node.hidden;
  }

  return normalized;
}

export function normalizeFreeformNodes(
  nodes?: Array<Partial<FreeformNode>> | null
): FreeformNode[] {
  if (!Array.isArray(nodes)) return [];
  const result: FreeformNode[] = [];
  for (const item of nodes) {
    const normalized = normalizeFreeformNode(item);
    if (normalized) {
      result.push(normalized);
    }
  }
  return result;
}

function getDefaultFreeformLabel(kind: FreeformNode["kind"]): string {
  switch (kind) {
    case "free-text":
      return "自由文本";
    case "free-image":
      return "自由图片";
    case "free-button":
      return "自由按钮";
    case "free-effect":
      return "自由动效层";
  }
}

function getDefaultFreeformWidth(kind: FreeformNode["kind"]): number {
  switch (kind) {
    case "free-text":
      return 320;
    case "free-image":
      return 360;
    case "free-button":
      return 180;
    case "free-effect":
      return 520;
  }
}

export function createFreeformNode(
  kind: FreeformNode["kind"],
  initial?: Partial<FreeformNode>
): FreeformNode {
  const id =
    typeof initial?.id === "string" && initial.id.length > 0
      ? initial.id
      : `${kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  const defaultsByKind: Partial<FreeformNode> =
    kind === "free-text"
      ? {
          text: "双击编辑自由文本",
          color: "#FFFFFF",
          fontSize: 28,
          opacity: 1,
          motionPreset: "float-up",
        }
      : kind === "free-button"
        ? {
            text: "探索更多",
            color: "#FFFFFF",
            fontSize: 15,
            opacity: 1,
            trigger: "hover",
            motionPreset: "magnetic",
          }
        : kind === "free-effect"
          ? {
              width: 520,
              height: 360,
              effectPlacement: "feathered-patch",
              blendMode: "screen",
              feather: 72,
              syncTemplateAccent: true,
              layerOrder: "behind-content",
              opacity: 0.55,
              effectPluginId: "fluted-glass-shader",
              effectId: "fluted-glass-shader",
              motionPreset: "none",
            }
          : {
              opacity: 1,
              motionPreset: "zoom-focus",
            };

  const resolvedInitialEffect =
    initial?.effectPluginId ?? initial?.effectId;

  return (
    normalizeFreeformNode({
      ...defaultsByKind,
      ...initial,
      ...(kind === "free-effect" && resolvedInitialEffect
        ? {
            effectPluginId: resolvedInitialEffect,
            effectId: resolvedInitialEffect,
          }
        : {}),
      id,
      kind,
      label: initial?.label ?? getDefaultFreeformLabel(kind),
      x: initial?.x ?? 120,
      y: initial?.y ?? 140,
      width: initial?.width ?? getDefaultFreeformWidth(kind),
      scale: initial?.scale ?? 1,
    }) ?? {
      id,
      kind,
      label: getDefaultFreeformLabel(kind),
      x: 120,
      y: 140,
      width: getDefaultFreeformWidth(kind),
      scale: 1,
      opacity: kind === "free-effect" ? 0.55 : 1,
      trigger: "enter",
      motionPreset: "none",
    }
  );
}

/**
 * Compress an uploaded image File into a bounded WebP/JPEG DataURL (<= maxDim on the longest edge)
 * using an offscreen HTMLCanvasElement so it renders crisply and fits comfortably in localStorage.
 */
export async function compressImageFileToDataUrl(
  file: File,
  maxDim = 1600
): Promise<string> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    throw new Error("compressImageFileToDataUrl must run in a browser environment.");
  }

  const safeMaxDim = Number.isFinite(maxDim) && maxDim > 0 ? Math.round(maxDim) : 1600;

  // Preserve vector SVGs directly as DataURL without rasterizing.
  if (file.type === "image/svg+xml") {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("Failed to read SVG file as DataURL."));
        }
      };
      reader.onerror = () => reject(new Error("Failed to read SVG file."));
      reader.readAsDataURL(file);
    });
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Failed to decode image file."));
      image.src = objectUrl;
    });

    const naturalW = img.naturalWidth || img.width || 1;
    const naturalH = img.naturalHeight || img.height || 1;
    const longestEdge = Math.max(naturalW, naturalH);
    const ratio = longestEdge > safeMaxDim ? safeMaxDim / longestEdge : 1;

    const targetW = Math.max(1, Math.round(naturalW * ratio));
    const targetH = Math.max(1, Math.round(naturalH * ratio));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Unable to acquire 2D canvas context for image compression.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Prefer WebP for smaller payload with alpha support; fall back to JPEG if WebP encoding isn't supported.
    const webpUrl = canvas.toDataURL("image/webp", 0.85);
    if (webpUrl.startsWith("data:image/webp")) {
      return webpUrl;
    }

    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
