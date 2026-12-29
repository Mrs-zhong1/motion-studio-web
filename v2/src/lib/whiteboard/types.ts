import type {
  MotionSlotTarget,
  TemplateConfig,
  WhiteboardPluginBindings,
} from "@/lib/motion/types";
import type {
  FreeformNode,
  UniversalElementOverride,
} from "./universal-editor";

export type WhiteboardMode = "preview" | "edit";

export type ViewportPreviewMode = "desktop" | "mobile";

export type FreeNodeReorderDirection = "up" | "down";

export type EditableSlotKind =
  | "stage"
  | "headline"
  | "subtitle"
  | "brand"
  | "cta"
  | "gallery"
  | "preloader";

export interface SelectedSlotRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface SelectedSlotInfo {
  id: string;
  kind: EditableSlotKind;
  label: string;
  rect?: SelectedSlotRect;
}

export interface PendingLabPluginPayload {
  pluginId: string;
  slotTarget: MotionSlotTarget;
  params: Record<string, unknown>;
  timestamp: number;
}

export interface WhiteboardToast {
  id: number;
  message: string;
  pluginId?: string;
}

export interface NodeTransform {
  x: number;
  y: number;
  scale: number;
  fontSize?: number;
  color?: string;
  opacity?: number;
  zIndex?: number;
  hidden?: boolean;
}

export type CustomMediaEffect =
  | "ken-burns"
  | "parallax-dof"
  | "liquid-ripple"
  | "soft-blur"
  | "static";

export interface CustomMediaConfig {
  dataUrl: string;
  fileName?: string;
  effect: CustomMediaEffect;
  dimOpacity: number; // 0 to 0.85
  filmGrain: boolean;
  focalY: number; // 0 to 100
}

export interface WhiteboardDraftExtras {
  nodeTransforms: Record<string, NodeTransform>;
  customMedia: CustomMediaConfig | null;
  universalOverrides: Record<string, UniversalElementOverride>;
  freeNodes: FreeformNode[];
}

/**
 * TemplateConfig with guaranteed normalized `plugins` bindings.
 * Fully assignable to `TemplateConfig`.
 */
export interface NormalizedTemplateConfig extends TemplateConfig {
  plugins: WhiteboardPluginBindings;
}

export interface WhiteboardSnapshot extends WhiteboardDraftExtras {
  config: NormalizedTemplateConfig;
}

export interface SaveProjectOptions {
  asNew?: boolean;
  customTitle?: string;
  previewImage?: string;
}

export const DEFAULT_NODE_TRANSFORM: NodeTransform = {
  x: 0,
  y: 0,
  scale: 1,
  opacity: 1,
};

const VALID_CUSTOM_MEDIA_EFFECTS: ReadonlySet<CustomMediaEffect> = new Set([
  "ken-burns",
  "parallax-dof",
  "liquid-ripple",
  "soft-blur",
  "static",
]);

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizeNodeTransform(
  transform?: Partial<NodeTransform> | null
): NodeTransform {
  const normalized: NodeTransform = {
    x:
      typeof transform?.x === "number" && Number.isFinite(transform.x)
        ? transform.x
        : DEFAULT_NODE_TRANSFORM.x,
    y:
      typeof transform?.y === "number" && Number.isFinite(transform.y)
        ? transform.y
        : DEFAULT_NODE_TRANSFORM.y,
    scale:
      typeof transform?.scale === "number" && Number.isFinite(transform.scale)
        ? transform.scale
        : DEFAULT_NODE_TRANSFORM.scale,
    opacity:
      typeof transform?.opacity === "number" &&
      Number.isFinite(transform.opacity)
        ? clampNumber(transform.opacity, 0, 1)
        : DEFAULT_NODE_TRANSFORM.opacity,
  };

  if (
    typeof transform?.fontSize === "number" &&
    Number.isFinite(transform.fontSize)
  ) {
    normalized.fontSize = transform.fontSize;
  }
  if (typeof transform?.color === "string" && transform.color.length > 0) {
    normalized.color = transform.color;
  }
  if (
    typeof transform?.zIndex === "number" &&
    Number.isFinite(transform.zIndex)
  ) {
    normalized.zIndex = transform.zIndex;
  }
  if (typeof transform?.hidden === "boolean") {
    normalized.hidden = transform.hidden;
  }

  return normalized;
}

export function normalizeNodeTransforms(
  transforms?: Record<string, Partial<NodeTransform>> | null
): Record<string, NodeTransform> {
  if (!transforms || typeof transforms !== "object") return {};
  const result: Record<string, NodeTransform> = {};
  for (const [slotId, value] of Object.entries(transforms)) {
    if (slotId && value && typeof value === "object") {
      result[slotId] = normalizeNodeTransform(value);
    }
  }
  return result;
}

export function normalizeCustomMedia(
  media?: Partial<CustomMediaConfig> | null
): CustomMediaConfig | null {
  if (!media || typeof media !== "object") return null;
  if (typeof media.dataUrl !== "string" || media.dataUrl.length === 0) {
    return null;
  }

  const effect: CustomMediaEffect =
    typeof media.effect === "string" &&
    VALID_CUSTOM_MEDIA_EFFECTS.has(media.effect as CustomMediaEffect)
      ? (media.effect as CustomMediaEffect)
      : "ken-burns";

  const dimOpacity =
    typeof media.dimOpacity === "number" && Number.isFinite(media.dimOpacity)
      ? clampNumber(media.dimOpacity, 0, 0.85)
      : 0.35;

  const focalY =
    typeof media.focalY === "number" && Number.isFinite(media.focalY)
      ? clampNumber(media.focalY, 0, 100)
      : 50;

  const normalized: CustomMediaConfig = {
    dataUrl: media.dataUrl,
    effect,
    dimOpacity,
    filmGrain: Boolean(media.filmGrain),
    focalY,
  };

  if (typeof media.fileName === "string" && media.fileName.length > 0) {
    normalized.fileName = media.fileName;
  }

  return normalized;
}

export const DEFAULT_WHITEBOARD_PLUGINS: WhiteboardPluginBindings = {
  stagePlugin: "default",
  headlinePlugin: "default",
  buttonPlugin: "default",
  galleryPlugin: "default",
  enablePreloader: false,
  soundEnabled: false,
  pluginParams: {},
};

export function normalizePluginBindings(
  plugins?: Partial<WhiteboardPluginBindings>,
  fallback?: Partial<WhiteboardPluginBindings>
): WhiteboardPluginBindings {
  const baseParams = fallback?.pluginParams ?? {};
  const nextParams = plugins?.pluginParams ?? {};
  const mergedParams: Record<string, Record<string, unknown>> = {};

  for (const [key, value] of Object.entries(baseParams)) {
    if (value && typeof value === "object") {
      mergedParams[key] = { ...value };
    }
  }
  for (const [key, value] of Object.entries(nextParams)) {
    if (value && typeof value === "object") {
      mergedParams[key] = { ...(mergedParams[key] ?? {}), ...value };
    }
  }

  return {
    stagePlugin:
      plugins?.stagePlugin ??
      fallback?.stagePlugin ??
      DEFAULT_WHITEBOARD_PLUGINS.stagePlugin,
    headlinePlugin:
      plugins?.headlinePlugin ??
      fallback?.headlinePlugin ??
      DEFAULT_WHITEBOARD_PLUGINS.headlinePlugin,
    buttonPlugin:
      plugins?.buttonPlugin ??
      fallback?.buttonPlugin ??
      DEFAULT_WHITEBOARD_PLUGINS.buttonPlugin,
    galleryPlugin:
      plugins?.galleryPlugin ??
      fallback?.galleryPlugin ??
      DEFAULT_WHITEBOARD_PLUGINS.galleryPlugin,
    enablePreloader:
      plugins?.enablePreloader ??
      fallback?.enablePreloader ??
      DEFAULT_WHITEBOARD_PLUGINS.enablePreloader,
    soundEnabled:
      plugins?.soundEnabled ??
      fallback?.soundEnabled ??
      DEFAULT_WHITEBOARD_PLUGINS.soundEnabled,
    pluginParams: mergedParams,
  };
}

export function normalizeTemplateConfig(
  config: TemplateConfig,
  fallback?: TemplateConfig
): NormalizedTemplateConfig {
  return {
    ...(fallback ?? config),
    ...config,
    enabledSections: {
      ...(fallback?.enabledSections ?? {}),
      ...(config.enabledSections ?? {}),
    },
    plugins: normalizePluginBindings(config.plugins, fallback?.plugins),
  };
}
