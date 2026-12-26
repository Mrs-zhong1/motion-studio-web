import type {
  MotionSlotTarget,
  TemplateConfig,
  WhiteboardPluginBindings,
} from "@/lib/motion/types";

export type WhiteboardMode = "preview" | "edit";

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

/**
 * TemplateConfig with guaranteed normalized `plugins` bindings.
 * Fully assignable to `TemplateConfig`.
 */
export interface NormalizedTemplateConfig extends TemplateConfig {
  plugins: WhiteboardPluginBindings;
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
