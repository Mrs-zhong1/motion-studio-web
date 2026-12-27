/**
 * Universal DOM Click-to-Edit Engine types, defaults, normalization helpers,
 * and client-side image compression utility for the Motion Studio Whiteboard.
 */

export type UniversalElementKind =
  | "image"
  | "text"
  | "button"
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

export interface UniversalElementOverride {
  text?: string;
  imageSrc?: string;
  dx: number;
  dy: number;
  scale: number;
  fontSizeDelta?: number;
  color?: string;
  opacity?: number;
  borderRadius?: number;
  zIndex?: number;
  hidden?: boolean;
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
  effectId?: string; // e.g. 'aurora-fluid-shader' | 'silk-wave-shader' | 'chromatic-blob-shader'
  x: number;
  y: number;
  width: number;
  scale: number;
  color?: string;
  fontSize?: number;
  trigger?: MotionTrigger;
  motionPreset?: MotionPreset;
  hidden?: boolean;
}

export interface ScannedLayerItem {
  id: string;
  kind: "image" | "text" | "button" | "background";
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

  if (typeof node.text === "string") {
    normalized.text = node.text;
  }
  if (typeof node.imageSrc === "string" && node.imageSrc.length > 0) {
    normalized.imageSrc = node.imageSrc;
  }
  if (typeof node.effectId === "string" && node.effectId.length > 0) {
    normalized.effectId = node.effectId;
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
      return 420;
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
          motionPreset: "float-up",
        }
      : kind === "free-button"
        ? {
            text: "探索更多",
            color: "#FFFFFF",
            fontSize: 15,
            trigger: "hover",
            motionPreset: "magnetic",
          }
        : kind === "free-effect"
          ? {
              effectId: "aurora-fluid-shader",
              motionPreset: "none",
            }
          : {
              motionPreset: "zoom-focus",
            };

  return (
    normalizeFreeformNode({
      ...defaultsByKind,
      ...initial,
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
