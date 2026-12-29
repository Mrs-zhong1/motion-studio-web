"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  TemplateConfig,
  TemplateId,
  WhiteboardPluginBindings,
} from "@/lib/motion/types";
import { tactileSound } from "@/lib/motion/TactileSoundEngine";
import {
  normalizeCustomMedia,
  normalizeNodeTransform,
  normalizeNodeTransforms,
  normalizePluginBindings,
  normalizeTemplateConfig,
  type CustomMediaConfig,
  type FreeNodeReorderDirection,
  type NodeTransform,
  type NormalizedTemplateConfig,
  type PendingLabPluginPayload,
  type SaveProjectOptions,
  type SelectedSlotInfo,
  type ViewportPreviewMode,
  type WhiteboardMode,
  type WhiteboardSnapshot,
  type WhiteboardToast,
} from "./types";
import {
  createProjectId,
  getSavedProject,
  saveProjectRecord,
  type SavedProjectRecord,
} from "./projects-store";
import {
  GLOBAL_MOOD_PRESETS,
  createFreeformNode,
  normalizeFreeformNode,
  normalizeFreeformNodes,
  normalizeUniversalOverride,
  normalizeUniversalOverrides,
  type FreeformNode,
  type ScannedLayerItem,
  type UniversalElementKind,
  type UniversalElementOverride,
} from "./universal-editor";

export const PENDING_LAB_PLUGIN_STORAGE_KEY = "motion-studio-pending-plugin";
export const DRAFT_STORAGE_KEY_PREFIX = "motion-studio-whiteboard-draft:";
export const MAX_HISTORY_ENTRIES = 30;

interface HistoryState {
  past: WhiteboardSnapshot[];
  present: WhiteboardSnapshot;
  future: WhiteboardSnapshot[];
}

export interface WhiteboardContextValue {
  templateId: TemplateId;
  mode: WhiteboardMode;
  setMode: (mode: WhiteboardMode) => void;
  toggleMode: () => void;
  viewportPreview: ViewportPreviewMode;
  setViewportPreview: (v: ViewportPreviewMode) => void;
  config: NormalizedTemplateConfig;
  defaultConfig: NormalizedTemplateConfig;
  selectedSlot: SelectedSlotInfo | null;
  selectSlot: (slot: SelectedSlotInfo | null) => void;
  updateConfig: (patch: Partial<TemplateConfig>) => void;
  updatePlugins: (patch: Partial<WhiteboardPluginBindings>) => void;
  updatePluginParams: (
    pluginId: string,
    params: Record<string, unknown>
  ) => void;
  nodeTransforms: Record<string, NodeTransform>;
  getNodeTransform: (slotId: string) => NodeTransform;
  updateNodeTransform: (slotId: string, patch: Partial<NodeTransform>) => void;
  resetNodeTransform: (slotId: string) => void;
  customMedia: CustomMediaConfig | null;
  setCustomMedia: (media: CustomMediaConfig | null) => void;
  updateCustomMedia: (patch: Partial<CustomMediaConfig>) => void;
  universalOverrides: Record<string, UniversalElementOverride>;
  freeNodes: FreeformNode[];
  selectedElementId: string | null;
  selectedElementKind: UniversalElementKind | null;
  selectedElementLabel: string;
  selectElement: (
    id: string | null,
    kind?: UniversalElementKind | null,
    label?: string
  ) => void;
  updateElementOverride: (
    id: string,
    patch: Partial<UniversalElementOverride>
  ) => void;
  resetElementOverride: (id: string) => void;
  addFreeNode: (
    kind: FreeformNode["kind"],
    initialPatch?: Partial<FreeformNode>
  ) => string;
  updateFreeNode: (id: string, patch: Partial<FreeformNode>) => void;
  deleteFreeNode: (id: string) => void;
  duplicateFreeNode: (id: string) => void;
  reorderFreeNode: (id: string, direction: FreeNodeReorderDirection) => void;
  applyGlobalMood: (moodId: string) => void;
  scannedLayers: ScannedLayerItem[];
  setScannedLayers: (layers: ScannedLayerItem[]) => void;
  replayCounter: number;
  triggerMotionReplay: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  resetToDefault: () => void;
  isDirty: boolean;
  lastSavedAt: number | null;
  activeProjectId: string | null;
  projectTitle: string;
  setProjectTitle: (title: string) => void;
  saveCurrentProject: (
    options?: SaveProjectOptions
  ) => Promise<SavedProjectRecord | null>;
  loadSavedProject: (id: string) => Promise<boolean>;
  toast: WhiteboardToast | null;
  showToast: (message: string, pluginId?: string) => void;
  dismissToast: () => void;
}

export interface WhiteboardProviderProps {
  templateId: TemplateId;
  defaultConfig: TemplateConfig;
  initialMode?: WhiteboardMode;
  children: React.ReactNode;
}

const WhiteboardContext = createContext<WhiteboardContextValue | null>(null);

function createDefaultSnapshot(
  config: NormalizedTemplateConfig
): WhiteboardSnapshot {
  return {
    config,
    nodeTransforms: {},
    customMedia: null,
    universalOverrides: {},
    freeNodes: [],
  };
}

function isValidPendingPayload(value: unknown): value is PendingLabPluginPayload {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.pluginId === "string" &&
    candidate.pluginId.length > 0 &&
    typeof candidate.slotTarget === "string" &&
    typeof candidate.params === "object" &&
    candidate.params !== null &&
    typeof candidate.timestamp === "number"
  );
}

/**
 * Save a tuned Motion Lab plugin handoff payload to localStorage so the next
 * opened template whiteboard automatically applies it and enters edit mode.
 */
export function savePendingLabPlugin(payload: PendingLabPluginPayload): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      PENDING_LAB_PLUGIN_STORAGE_KEY,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore quota or storage restriction errors.
  }
}

export function readPendingLabPlugin(): PendingLabPluginPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PENDING_LAB_PLUGIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidPendingPayload(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function clearPendingLabPlugin(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PENDING_LAB_PLUGIN_STORAGE_KEY);
  } catch {
    // Ignore storage restriction errors.
  }
}

const STAGE_PLUGIN_RENDERER_IDS: ReadonlySet<string> = new Set([
  "spatial-camera-3d",
  "interactive-globe-3d",
  "aurora-fluid-shader",
  "silk-wave-shader",
  "chromatic-blob-shader",
  "liquid-glass-grid",
  "particle-field-3d",
]);

const FREEFORM_EFFECT_SHADER_IDS: ReadonlySet<string> = new Set([
  "fluted-glass-shader",
  "ascii-dither-shader",
  "mouse-trail-fluid-shader",
  "mesh-aurora-gradient",
  "aurora-fluid-shader",
  "silk-wave-shader",
  "chromatic-blob-shader",
  "liquid-glass-grid",
]);

const TEMPLATES_WITH_STAGE_RENDERER: ReadonlySet<TemplateId> = new Set([
  "blank-canvas",
  "cinema-stage",
  "web-os-studio",
  "liquid-ink-reveal",
  "spatial-3d",
  "particle-morph",
  "prism-optics",
  "interactive-pitch",
  "morph-studio-3d",
  "gravity-playground",
  "creator-persona",
  "infinite-portfolio",
]);

function extractParamString(
  params: Record<string, unknown>,
  keys: string[]
): string | undefined {
  for (const key of keys) {
    const value = params[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return undefined;
}

function extractParamNumber(
  params: Record<string, unknown>,
  keys: string[]
): number | undefined {
  for (const key of keys) {
    const value = params[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
  }
  return undefined;
}

function applyPendingPluginToConfig(
  base: NormalizedTemplateConfig,
  payload: PendingLabPluginPayload
): NormalizedTemplateConfig {
  const existingParams = base.plugins.pluginParams ?? {};
  const mergedPluginParams: Record<string, Record<string, unknown>> = {
    ...existingParams,
    [payload.pluginId]: {
      ...(existingParams[payload.pluginId] ?? {}),
      ...payload.params,
    },
  };

  const pluginPatch: Partial<WhiteboardPluginBindings> = {
    pluginParams: mergedPluginParams,
  };

  switch (payload.slotTarget) {
    case "stage":
      pluginPatch.stagePlugin = payload.pluginId;
      break;
    case "headline":
      pluginPatch.headlinePlugin = payload.pluginId;
      break;
    case "button":
      pluginPatch.buttonPlugin = payload.pluginId;
      break;
    case "gallery":
      pluginPatch.galleryPlugin = payload.pluginId;
      break;
    case "preloader":
      pluginPatch.enablePreloader = true;
      break;
    case "widget":
    default:
      break;
  }

  return {
    ...base,
    enableWebGL: payload.slotTarget === "stage" ? true : base.enableWebGL,
    plugins: normalizePluginBindings(pluginPatch, base.plugins),
  };
}

function applyPendingPluginToSnapshot(
  snapshot: WhiteboardSnapshot,
  payload: PendingLabPluginPayload,
  templateId: TemplateId
): WhiteboardSnapshot {
  const nextConfig = applyPendingPluginToConfig(snapshot.config, payload);
  let nextFreeNodes = snapshot.freeNodes;

  const isStageOrBlankEffect =
    payload.slotTarget === "stage" || templateId === "blank-canvas";
  const renderedByStageSlot =
    payload.slotTarget === "stage" &&
    TEMPLATES_WITH_STAGE_RENDERER.has(templateId) &&
    STAGE_PLUGIN_RENDERER_IDS.has(payload.pluginId);

  if (
    isStageOrBlankEffect &&
    !renderedByStageSlot &&
    FREEFORM_EFFECT_SHADER_IDS.has(payload.pluginId)
  ) {
    const alreadyExists = snapshot.freeNodes.some(
      (node) =>
        node.kind === "free-effect" &&
        (node.effectPluginId === payload.pluginId ||
          node.effectId === payload.pluginId)
    );
    if (!alreadyExists) {
      const colorA =
        extractParamString(payload.params, [
          "colorA",
          "colorPrimary",
          "colorSilk",
          "color",
          "color2",
          "accentColor",
        ]) ?? nextConfig.accentColor;
      const colorB =
        extractParamString(payload.params, [
          "colorB",
          "colorSecondary",
          "color3",
        ]) ?? "#818CF8";
      const colorC =
        extractParamString(payload.params, [
          "colorC",
          "colorAccent",
          "colorBase",
          "color4",
        ]) ?? "#F472B6";
      const speed = extractParamNumber(payload.params, ["speed"]);

      const effectNode = createFreeformNode("free-effect", {
        label: `动效层 · ${payload.pluginId}`,
        effectId: payload.pluginId,
        effectPluginId: payload.pluginId,
        effectPlacement: "ambient-backdrop",
        layerOrder: "behind-content",
        blendMode: "screen",
        opacity: 0.72,
        syncTemplateAccent: false,
        effectColorA: colorA,
        effectColorB: colorB,
        effectColorC: colorC,
        ...(speed !== undefined ? { effectSpeed: speed } : {}),
      });
      nextFreeNodes = [...snapshot.freeNodes, effectNode];
    }
  }

  return {
    ...snapshot,
    config: nextConfig,
    freeNodes: nextFreeNodes,
  };
}

function computeSnapshotEditCount(
  snapshot: WhiteboardSnapshot,
  defaultConfig: NormalizedTemplateConfig
): number {
  let count =
    Object.keys(snapshot.nodeTransforms).length +
    Object.keys(snapshot.universalOverrides).length +
    snapshot.freeNodes.length +
    (snapshot.customMedia ? 1 : 0);

  if (snapshot.config.brandName !== defaultConfig.brandName) count += 1;
  if (
    (snapshot.config.customPageTitle ?? "") !==
    (defaultConfig.customPageTitle ?? "")
  ) {
    count += 1;
  }
  if (snapshot.config.heroTitle !== defaultConfig.heroTitle) count += 1;
  if (snapshot.config.heroSubtitle !== defaultConfig.heroSubtitle) count += 1;
  if (snapshot.config.accentColor !== defaultConfig.accentColor) count += 1;
  if (snapshot.config.ctaText !== defaultConfig.ctaText) count += 1;
  if (snapshot.config.motionSpeed !== defaultConfig.motionSpeed) count += 1;
  if (snapshot.config.enableWebGL !== defaultConfig.enableWebGL) count += 1;

  const plugins = snapshot.config.plugins;
  const defPlugins = defaultConfig.plugins;
  if (plugins.stagePlugin !== defPlugins.stagePlugin) count += 1;
  if (plugins.headlinePlugin !== defPlugins.headlinePlugin) count += 1;
  if (plugins.buttonPlugin !== defPlugins.buttonPlugin) count += 1;
  if (plugins.galleryPlugin !== defPlugins.galleryPlugin) count += 1;
  if (plugins.enablePreloader !== defPlugins.enablePreloader) count += 1;
  if (plugins.soundEnabled !== defPlugins.soundEnabled) count += 1;

  return count;
}

export function WhiteboardProvider({
  templateId,
  defaultConfig,
  initialMode = "preview",
  children,
}: WhiteboardProviderProps) {
  const normalizedDefault = useMemo(
    () => normalizeTemplateConfig(defaultConfig),
    [defaultConfig]
  );

  const [mode, setModeState] = useState<WhiteboardMode>(initialMode);
  const [viewportPreview, setViewportPreview] =
    useState<ViewportPreviewMode>("desktop");
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlotInfo | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [selectedElementKind, setSelectedElementKind] =
    useState<UniversalElementKind | null>(null);
  const [selectedElementLabel, setSelectedElementLabel] = useState<string>("");
  const [scannedLayers, setScannedLayers] = useState<ScannedLayerItem[]>([]);
  const [replayCounter, setReplayCounter] = useState<number>(0);
  const [toast, setToast] = useState<WhiteboardToast | null>(null);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [projectTitle, setProjectTitleState] = useState<string>(
    () => normalizedDefault.brandName || "未命名作品"
  );
  const [history, setHistory] = useState<HistoryState>(() => ({
    past: [],
    present: createDefaultSnapshot(normalizedDefault),
    future: [],
  }));

  const historyPresentRef = useRef<WhiteboardSnapshot>(history.present);
  const activeProjectCreatedAtRef = useRef<number | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  historyPresentRef.current = history.present;

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((message: string, pluginId?: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, pluginId });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Hydrate strictly from pristine official template (when no ?project=<id>),
  // or load the user's saved project (?project=<id>), applying any pending Motion Lab handoff on top.
  useEffect(() => {
    let cancelled = false;
    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;
    const projectId = params?.get("project") || null;
    const hasEditParam = params?.get("edit") === "1";
    const pending = readPendingLabPlugin();

    setViewportPreview("desktop");
    setSelectedSlot(null);
    setSelectedElementId(null);
    setSelectedElementKind(null);
    setSelectedElementLabel("");
    setScannedLayers([]);
    setActiveProjectId(null);
    setLastSavedAt(null);
    activeProjectCreatedAtRef.current = null;

    if (projectId) {
      const pristineSnapshot = createDefaultSnapshot(normalizedDefault);
      setModeState(hasEditParam ? "edit" : initialMode);
      setProjectTitleState(normalizedDefault.brandName || "未命名作品");
      setIsDirty(false);
      setHistory({
        past: [],
        present: pristineSnapshot,
        future: [],
      });

      void getSavedProject(projectId).then((record) => {
        if (cancelled) return;
        if (record) {
          const loadedSnapshot: WhiteboardSnapshot = {
            config: normalizeTemplateConfig(
              record.snapshot.config,
              normalizedDefault
            ),
            nodeTransforms: normalizeNodeTransforms(
              record.snapshot.nodeTransforms
            ),
            customMedia: normalizeCustomMedia(record.snapshot.customMedia),
            universalOverrides: normalizeUniversalOverrides(
              record.snapshot.universalOverrides
            ),
            freeNodes: normalizeFreeformNodes(record.snapshot.freeNodes),
          };
          activeProjectCreatedAtRef.current = record.createdAt;
          setActiveProjectId(record.id);
          setProjectTitleState(record.title);
          setLastSavedAt(record.updatedAt);
          setSelectedSlot(null);
          setSelectedElementId(null);
          setSelectedElementKind(null);
          setSelectedElementLabel("");

          if (pending) {
            clearPendingLabPlugin();
            const mergedSnapshot = applyPendingPluginToSnapshot(
              loadedSnapshot,
              pending,
              templateId
            );
            setModeState("edit");
            setIsDirty(true);
            setHistory({
              past: [],
              present: mergedSnapshot,
              future: [],
            });
            showToast(
              `已加载作品「${record.title}」并应用动效插件「${pending.pluginId}」`,
              pending.pluginId
            );
            tactileSound.playChime();
          } else {
            setIsDirty(false);
            setHistory({
              past: [],
              present: loadedSnapshot,
              future: [],
            });
            showToast(`已加载作品「${record.title}」`);
          }
          return;
        }

        if (pending) {
          clearPendingLabPlugin();
          const appliedSnapshot = applyPendingPluginToSnapshot(
            createDefaultSnapshot(normalizedDefault),
            pending,
            templateId
          );
          setModeState("edit");
          setIsDirty(true);
          setHistory({
            past: [],
            present: appliedSnapshot,
            future: [],
          });
          showToast(
            `已应用动效插件「${pending.pluginId}」到当前白板`,
            pending.pluginId
          );
          tactileSound.playChime();
        }
      });

      return () => {
        cancelled = true;
      };
    }

    // No ?project=<id>: ALWAYS initialize from pristine official template (never mutated by localStorage drafts).
    let initialSnapshot = createDefaultSnapshot(normalizedDefault);
    if (pending) {
      initialSnapshot = applyPendingPluginToSnapshot(
        initialSnapshot,
        pending,
        templateId
      );
      void Promise.resolve().then(() => {
        if (!cancelled) {
          clearPendingLabPlugin();
        }
      });
      setModeState("edit");
      setIsDirty(true);
      showToast(
        `已应用动效插件「${pending.pluginId}」到当前白板`,
        pending.pluginId
      );
      tactileSound.playChime();
    } else {
      setModeState(hasEditParam ? "edit" : initialMode);
      setIsDirty(false);
    }

    setProjectTitleState(
      initialSnapshot.config.brandName ||
        normalizedDefault.brandName ||
        "未命名作品"
    );
    setHistory({
      past: [],
      present: initialSnapshot,
      future: [],
    });

    return () => {
      cancelled = true;
    };
  }, [templateId, normalizedDefault, initialMode, showToast]);

  // Warn user before leaving page with unsaved edits in edit mode.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (mode !== "edit" || !isDirty) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [mode, isDirty]);

  // Keep tactile sound engine synced with current config.
  useEffect(() => {
    tactileSound.setEnabled(history.present.config.plugins.soundEnabled);
  }, [history.present.config.plugins.soundEnabled]);

  const setMode = useCallback((nextMode: WhiteboardMode) => {
    setModeState(nextMode);
    if (nextMode === "preview") {
      setSelectedSlot(null);
      setSelectedElementId(null);
      setSelectedElementKind(null);
      setSelectedElementLabel("");
    }
    tactileSound.playWhoosh();
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => {
      const next: WhiteboardMode = prev === "preview" ? "edit" : "preview";
      if (next === "preview") {
        setSelectedSlot(null);
        setSelectedElementId(null);
        setSelectedElementKind(null);
        setSelectedElementLabel("");
      }
      tactileSound.playWhoosh();
      return next;
    });
  }, []);

  const selectSlot = useCallback((slot: SelectedSlotInfo | null) => {
    setSelectedSlot(slot);
    if (slot) {
      tactileSound.playClick();
    }
  }, []);

  const selectElement = useCallback(
    (
      id: string | null,
      kind?: UniversalElementKind | null,
      label?: string
    ) => {
      setSelectedElementId(id);
      if (id === null) {
        setSelectedElementKind(null);
        setSelectedElementLabel("");
      } else {
        setSelectedElementKind(kind ?? null);
        setSelectedElementLabel(label ?? "");
        tactileSound.playClick();
      }
    },
    []
  );

  const commitSnapshot = useCallback(
    (updater: (current: WhiteboardSnapshot) => WhiteboardSnapshot) => {
      setHistory((prev) => {
        const nextPresent = updater(prev.present);
        const nextPast = [...prev.past, prev.present].slice(-MAX_HISTORY_ENTRIES);
        return {
          past: nextPast,
          present: nextPresent,
          future: [],
        };
      });
      setIsDirty(true);
    },
    []
  );

  const commitConfig = useCallback(
    (updater: (current: NormalizedTemplateConfig) => NormalizedTemplateConfig) => {
      commitSnapshot((current) => ({
        ...current,
        config: updater(current.config),
      }));
    },
    [commitSnapshot]
  );

  const updateConfig = useCallback(
    (patch: Partial<TemplateConfig>) => {
      commitConfig((current) => {
        const nextEnabledSections = patch.enabledSections
          ? { ...current.enabledSections, ...patch.enabledSections }
          : current.enabledSections;

        const nextPlugins = patch.plugins
          ? normalizePluginBindings(patch.plugins, current.plugins)
          : current.plugins;

        return {
          ...current,
          ...patch,
          enabledSections: nextEnabledSections,
          plugins: nextPlugins,
        };
      });
    },
    [commitConfig]
  );

  const updatePlugins = useCallback(
    (patch: Partial<WhiteboardPluginBindings>) => {
      commitConfig((current) => ({
        ...current,
        plugins: normalizePluginBindings(patch, current.plugins),
      }));
    },
    [commitConfig]
  );

  const updatePluginParams = useCallback(
    (pluginId: string, params: Record<string, unknown>) => {
      commitConfig((current) => {
        const prevMap = current.plugins.pluginParams ?? {};
        const nextMap: Record<string, Record<string, unknown>> = {
          ...prevMap,
          [pluginId]: {
            ...(prevMap[pluginId] ?? {}),
            ...params,
          },
        };
        return {
          ...current,
          plugins: {
            ...current.plugins,
            pluginParams: nextMap,
          },
        };
      });
    },
    [commitConfig]
  );

  const getNodeTransform = useCallback(
    (slotId: string): NodeTransform =>
      normalizeNodeTransform(history.present.nodeTransforms[slotId]),
    [history.present.nodeTransforms]
  );

  const updateNodeTransform = useCallback(
    (slotId: string, patch: Partial<NodeTransform>) => {
      if (!slotId) return;
      commitSnapshot((current) => {
        const existing = normalizeNodeTransform(current.nodeTransforms[slotId]);
        const nextTransform = normalizeNodeTransform({
          ...existing,
          ...patch,
        });
        return {
          ...current,
          nodeTransforms: {
            ...current.nodeTransforms,
            [slotId]: nextTransform,
          },
        };
      });
    },
    [commitSnapshot]
  );

  const resetNodeTransform = useCallback(
    (slotId: string) => {
      if (!slotId) return;
      if (!(slotId in historyPresentRef.current.nodeTransforms)) return;
      commitSnapshot((current) => {
        if (!(slotId in current.nodeTransforms)) return current;
        const nextTransforms = { ...current.nodeTransforms };
        delete nextTransforms[slotId];
        return {
          ...current,
          nodeTransforms: nextTransforms,
        };
      });
    },
    [commitSnapshot]
  );

  const setCustomMedia = useCallback(
    (media: CustomMediaConfig | null) => {
      const normalized = normalizeCustomMedia(media);
      commitSnapshot((current) => ({
        ...current,
        customMedia: normalized,
      }));
    },
    [commitSnapshot]
  );

  const updateCustomMedia = useCallback(
    (patch: Partial<CustomMediaConfig>) => {
      const base = historyPresentRef.current.customMedia;
      const candidate = base ? { ...base, ...patch } : patch;
      const nextMedia = normalizeCustomMedia(candidate);
      if (!nextMedia) return;
      commitSnapshot((current) => ({
        ...current,
        customMedia: nextMedia,
      }));
    },
    [commitSnapshot]
  );

  const updateElementOverride = useCallback(
    (id: string, patch: Partial<UniversalElementOverride>) => {
      if (!id) return;
      commitSnapshot((current) => {
        const existing = normalizeUniversalOverride(
          current.universalOverrides[id]
        );
        const nextOverride = normalizeUniversalOverride({
          ...existing,
          ...patch,
        });
        return {
          ...current,
          universalOverrides: {
            ...current.universalOverrides,
            [id]: nextOverride,
          },
        };
      });
    },
    [commitSnapshot]
  );

  const resetElementOverride = useCallback(
    (id: string) => {
      if (!id) return;
      if (!(id in historyPresentRef.current.universalOverrides)) return;
      commitSnapshot((current) => {
        if (!(id in current.universalOverrides)) return current;
        const nextOverrides = { ...current.universalOverrides };
        delete nextOverrides[id];
        return {
          ...current,
          universalOverrides: nextOverrides,
        };
      });
    },
    [commitSnapshot]
  );

  const addFreeNode = useCallback(
    (
      kind: FreeformNode["kind"],
      initialPatch?: Partial<FreeformNode>
    ): string => {
      const node = createFreeformNode(kind, initialPatch);
      commitSnapshot((current) => ({
        ...current,
        freeNodes: [...current.freeNodes, node],
      }));
      setSelectedElementId(node.id);
      setSelectedElementKind(node.kind);
      setSelectedElementLabel(node.label);
      tactileSound.playClick();
      return node.id;
    },
    [commitSnapshot]
  );

  const updateFreeNode = useCallback(
    (id: string, patch: Partial<FreeformNode>) => {
      if (!id) return;
      const currentIdx = historyPresentRef.current.freeNodes.findIndex(
        (n) => n.id === id
      );
      if (currentIdx === -1) return;
      commitSnapshot((current) => {
        const idx = current.freeNodes.findIndex((n) => n.id === id);
        if (idx === -1) return current;
        const existing = current.freeNodes[idx];
        const syncedEffectPatch: Partial<FreeformNode> =
          patch.effectPluginId && !patch.effectId
            ? { effectId: patch.effectPluginId }
            : patch.effectId && !patch.effectPluginId
              ? { effectPluginId: patch.effectId }
              : {};
        const nextNode = normalizeFreeformNode({
          ...existing,
          ...patch,
          ...syncedEffectPatch,
          id: existing.id,
          kind: existing.kind,
        });
        if (!nextNode) return current;
        const nextNodes = current.freeNodes.slice();
        nextNodes[idx] = nextNode;
        return {
          ...current,
          freeNodes: nextNodes,
        };
      });
    },
    [commitSnapshot]
  );

  const deleteFreeNode = useCallback(
    (id: string) => {
      if (!id) return;
      const exists = historyPresentRef.current.freeNodes.some(
        (n) => n.id === id
      );
      if (exists) {
        commitSnapshot((current) => ({
          ...current,
          freeNodes: current.freeNodes.filter((n) => n.id !== id),
        }));
      }
      setSelectedElementId((prevId) => {
        if (prevId === id) {
          setSelectedElementKind(null);
          setSelectedElementLabel("");
          return null;
        }
        return prevId;
      });
      tactileSound.playClick();
    },
    [commitSnapshot]
  );

  const duplicateFreeNode = useCallback(
    (id: string) => {
      if (!id) return;
      const nodes = historyPresentRef.current.freeNodes;
      const source = nodes.find((n) => n.id === id);
      if (!source) return;

      const maxZ = nodes.reduce((acc, item, idx) => {
        const z =
          typeof item.zIndex === "number" && Number.isFinite(item.zIndex)
            ? item.zIndex
            : idx + 1;
        return Math.max(acc, z);
      }, 0);

      const { id: _discardId, ...restSource } = source;
      void _discardId;
      const cloneLabel = source.label.endsWith(" 副本")
        ? source.label
        : `${source.label} 副本`;

      const clone = createFreeformNode(source.kind, {
        ...restSource,
        label: cloneLabel,
        x: source.x + 28,
        y: source.y + 28,
        zIndex: Math.min(9999, maxZ + 1),
      });

      commitSnapshot((current) => ({
        ...current,
        freeNodes: [...current.freeNodes, clone],
      }));
      setSelectedElementId(clone.id);
      setSelectedElementKind(clone.kind);
      setSelectedElementLabel(clone.label);
      tactileSound.playClick();
    },
    [commitSnapshot]
  );

  const reorderFreeNode = useCallback(
    (id: string, direction: FreeNodeReorderDirection) => {
      if (!id) return;
      const existingNodes = historyPresentRef.current.freeNodes;
      const existingIdx = existingNodes.findIndex((n) => n.id === id);
      if (existingIdx === -1) return;

      const preSorted = existingNodes
        .map((node, idx) => ({
          node,
          idx,
          z:
            typeof node.zIndex === "number" && Number.isFinite(node.zIndex)
              ? node.zIndex
              : idx + 1,
        }))
        .sort((a, b) => (a.z !== b.z ? a.z - b.z : a.idx - b.idx));
      const prePos = preSorted.findIndex((item) => item.node.id === id);
      if (prePos === -1) return;
      const preTargetPos = direction === "up" ? prePos + 1 : prePos - 1;
      if (preTargetPos < 0 || preTargetPos >= preSorted.length) {
        const curZ = preSorted[prePos].z;
        const nextZ =
          direction === "up"
            ? Math.min(9999, curZ + 1)
            : Math.max(0, curZ - 1);
        if (nextZ === preSorted[prePos].node.zIndex) return;
      }

      commitSnapshot((current) => {
        const sorted = current.freeNodes
          .map((node, idx) => ({
            node,
            idx,
            z:
              typeof node.zIndex === "number" && Number.isFinite(node.zIndex)
                ? node.zIndex
                : idx + 1,
          }))
          .sort((a, b) => (a.z !== b.z ? a.z - b.z : a.idx - b.idx));

        const pos = sorted.findIndex((item) => item.node.id === id);
        if (pos === -1) return current;

        const targetPos = direction === "up" ? pos + 1 : pos - 1;
        if (targetPos >= 0 && targetPos < sorted.length) {
          const temp = sorted[pos];
          sorted[pos] = sorted[targetPos];
          sorted[targetPos] = temp;

          return {
            ...current,
            freeNodes: sorted.map((item, orderIdx) => ({
              ...item.node,
              zIndex: orderIdx + 1,
            })),
          };
        }

        const currentZ = sorted[pos].z;
        const nextZ =
          direction === "up"
            ? Math.min(9999, currentZ + 1)
            : Math.max(0, currentZ - 1);
        if (nextZ === sorted[pos].node.zIndex) return current;

        return {
          ...current,
          freeNodes: current.freeNodes.map((n) =>
            n.id === id ? { ...n, zIndex: nextZ } : n
          ),
        };
      });
      tactileSound.playClick();
    },
    [commitSnapshot]
  );

  const applyGlobalMood = useCallback(
    (moodId: string) => {
      const mood = GLOBAL_MOOD_PRESETS.find((item) => item.id === moodId);
      if (!mood) return;

      commitSnapshot((current) => ({
        ...current,
        config: {
          ...current.config,
          accentColor: mood.accentColor,
        },
        freeNodes: current.freeNodes.map((node) => {
          if (node.kind !== "free-effect" || node.syncTemplateAccent === false) {
            return node;
          }
          return (
            normalizeFreeformNode({
              ...node,
              effectColorA: mood.accentColor,
              effectColorB: mood.secondaryColor,
              effectColorC: mood.tertiaryColor,
            }) ?? node
          );
        }),
      }));

      showToast(`已切换全站氛围「${mood.name}」`);
      tactileSound.playChime();
    },
    [commitSnapshot, showToast]
  );

  const triggerMotionReplay = useCallback(() => {
    setReplayCounter((c) => c + 1);
    tactileSound.playWhoosh();
  }, []);

  const undo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      const nextPast = prev.past.slice(0, -1);
      const nextFuture = [prev.present, ...prev.future].slice(
        0,
        MAX_HISTORY_ENTRIES
      );
      tactileSound.playClick();
      return {
        past: nextPast,
        present: previous,
        future: nextFuture,
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const [next, ...restFuture] = prev.future;
      const nextPast = [...prev.past, prev.present].slice(-MAX_HISTORY_ENTRIES);
      tactileSound.playClick();
      return {
        past: nextPast,
        present: next,
        future: restFuture,
      };
    });
  }, []);

  const resetToDefault = useCallback(() => {
    setSelectedSlot(null);
    setSelectedElementId(null);
    setSelectedElementKind(null);
    setSelectedElementLabel("");
    commitSnapshot(() => createDefaultSnapshot(normalizedDefault));
    showToast("已重置为模板默认配置");
    tactileSound.playChime();
  }, [normalizedDefault, commitSnapshot, showToast]);

  const setProjectTitle = useCallback((title: string) => {
    setProjectTitleState(title);
    setIsDirty(true);
  }, []);

  const saveCurrentProject = useCallback(
    async (
      options?: SaveProjectOptions
    ): Promise<SavedProjectRecord | null> => {
      try {
        const snapshotToSave = historyPresentRef.current;
        const now = Date.now();
        const isCreatingNew = Boolean(options?.asNew) || !activeProjectId;
        const id = isCreatingNew ? createProjectId() : activeProjectId;

        let createdAt = now;
        if (!isCreatingNew) {
          if (activeProjectCreatedAtRef.current !== null) {
            createdAt = activeProjectCreatedAtRef.current;
          } else {
            const existing = await getSavedProject(id);
            if (existing) {
              createdAt = existing.createdAt;
            }
          }
        }

        const resolvedTitle =
          options?.customTitle?.trim() ||
          projectTitle.trim() ||
          snapshotToSave.config.brandName ||
          "未命名作品";

        const record: SavedProjectRecord = {
          id,
          title: resolvedTitle,
          templateId,
          createdAt,
          updatedAt: now,
          editCount: computeSnapshotEditCount(snapshotToSave, normalizedDefault),
          snapshot: {
            config: snapshotToSave.config,
            nodeTransforms: snapshotToSave.nodeTransforms,
            customMedia: snapshotToSave.customMedia,
            universalOverrides: snapshotToSave.universalOverrides,
            freeNodes: snapshotToSave.freeNodes,
          },
        };

        if (options?.previewImage) {
          record.previewImage = options.previewImage;
        }

        const saved = await saveProjectRecord(record);
        activeProjectCreatedAtRef.current = saved.createdAt;
        setActiveProjectId(saved.id);
        setProjectTitleState(saved.title);
        setLastSavedAt(saved.updatedAt);
        setIsDirty(historyPresentRef.current !== snapshotToSave);

        if (isCreatingNew && typeof window !== "undefined") {
          try {
            const url = new URL(window.location.href);
            url.searchParams.set("project", saved.id);
            url.searchParams.set("edit", "1");
            const nextUrl = `${url.pathname}${url.search}${url.hash}`;
            window.history.replaceState(null, "", nextUrl);
          } catch {
            // Ignore history API restriction errors.
          }
        }

        showToast(`已保存作品「${saved.title}」`);
        tactileSound.playChime();
        return saved;
      } catch {
        showToast("保存作品失败，请检查浏览器存储权限");
        return null;
      }
    },
    [activeProjectId, projectTitle, templateId, normalizedDefault, showToast]
  );

  const loadSavedProject = useCallback(
    async (id: string): Promise<boolean> => {
      if (!id) return false;
      try {
        const record = await getSavedProject(id);
        if (!record) return false;

        const loadedSnapshot: WhiteboardSnapshot = {
          config: normalizeTemplateConfig(
            record.snapshot.config,
            normalizedDefault
          ),
          nodeTransforms: normalizeNodeTransforms(
            record.snapshot.nodeTransforms
          ),
          customMedia: normalizeCustomMedia(record.snapshot.customMedia),
          universalOverrides: normalizeUniversalOverrides(
            record.snapshot.universalOverrides
          ),
          freeNodes: normalizeFreeformNodes(record.snapshot.freeNodes),
        };

        activeProjectCreatedAtRef.current = record.createdAt;
        setActiveProjectId(record.id);
        setProjectTitleState(record.title);
        setLastSavedAt(record.updatedAt);
        setIsDirty(false);
        setSelectedSlot(null);
        setSelectedElementId(null);
        setSelectedElementKind(null);
        setSelectedElementLabel("");
        setHistory({
          past: [],
          present: loadedSnapshot,
          future: [],
        });
        showToast(`已加载作品「${record.title}」`);
        tactileSound.playChime();
        return true;
      } catch {
        return false;
      }
    },
    [normalizedDefault, showToast]
  );

  const value = useMemo<WhiteboardContextValue>(
    () => ({
      templateId,
      mode,
      setMode,
      toggleMode,
      viewportPreview,
      setViewportPreview,
      config: history.present.config,
      defaultConfig: normalizedDefault,
      selectedSlot,
      selectSlot,
      updateConfig,
      updatePlugins,
      updatePluginParams,
      nodeTransforms: history.present.nodeTransforms,
      getNodeTransform,
      updateNodeTransform,
      resetNodeTransform,
      customMedia: history.present.customMedia,
      setCustomMedia,
      updateCustomMedia,
      universalOverrides: history.present.universalOverrides,
      freeNodes: history.present.freeNodes,
      selectedElementId,
      selectedElementKind,
      selectedElementLabel,
      selectElement,
      updateElementOverride,
      resetElementOverride,
      addFreeNode,
      updateFreeNode,
      deleteFreeNode,
      duplicateFreeNode,
      reorderFreeNode,
      applyGlobalMood,
      scannedLayers,
      setScannedLayers,
      replayCounter,
      triggerMotionReplay,
      undo,
      redo,
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
      resetToDefault,
      isDirty,
      lastSavedAt,
      activeProjectId,
      projectTitle,
      setProjectTitle,
      saveCurrentProject,
      loadSavedProject,
      toast,
      showToast,
      dismissToast,
    }),
    [
      templateId,
      mode,
      setMode,
      toggleMode,
      viewportPreview,
      history.present.config,
      history.present.nodeTransforms,
      history.present.customMedia,
      history.present.universalOverrides,
      history.present.freeNodes,
      history.past.length,
      history.future.length,
      normalizedDefault,
      selectedSlot,
      selectSlot,
      updateConfig,
      updatePlugins,
      updatePluginParams,
      getNodeTransform,
      updateNodeTransform,
      resetNodeTransform,
      setCustomMedia,
      updateCustomMedia,
      selectedElementId,
      selectedElementKind,
      selectedElementLabel,
      selectElement,
      updateElementOverride,
      resetElementOverride,
      addFreeNode,
      updateFreeNode,
      deleteFreeNode,
      duplicateFreeNode,
      reorderFreeNode,
      applyGlobalMood,
      scannedLayers,
      replayCounter,
      triggerMotionReplay,
      undo,
      redo,
      resetToDefault,
      isDirty,
      lastSavedAt,
      activeProjectId,
      projectTitle,
      setProjectTitle,
      saveCurrentProject,
      loadSavedProject,
      toast,
      showToast,
      dismissToast,
    ]
  );

  return (
    <WhiteboardContext.Provider value={value}>
      {children}
    </WhiteboardContext.Provider>
  );
}

/**
 * Access the active Whiteboard context. Throws if called outside WhiteboardProvider.
 */
export function useWhiteboard(): WhiteboardContextValue {
  const ctx = useContext(WhiteboardContext);
  if (!ctx) {
    throw new Error("useWhiteboard must be used within a <WhiteboardProvider>.");
  }
  return ctx;
}

/**
 * Access the active Whiteboard context if present, or null when rendered standalone.
 */
export function useOptionalWhiteboard(): WhiteboardContextValue | null {
  return useContext(WhiteboardContext);
}
