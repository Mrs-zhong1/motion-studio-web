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
  normalizePluginBindings,
  normalizeTemplateConfig,
  type NormalizedTemplateConfig,
  type PendingLabPluginPayload,
  type SelectedSlotInfo,
  type WhiteboardMode,
  type WhiteboardToast,
} from "./types";

export const PENDING_LAB_PLUGIN_STORAGE_KEY = "motion-studio-pending-plugin";
export const DRAFT_STORAGE_KEY_PREFIX = "motion-studio-whiteboard-draft:";
export const MAX_HISTORY_ENTRIES = 30;

interface HistoryState {
  past: NormalizedTemplateConfig[];
  present: NormalizedTemplateConfig;
  future: NormalizedTemplateConfig[];
}

export interface WhiteboardContextValue {
  templateId: TemplateId;
  mode: WhiteboardMode;
  setMode: (mode: WhiteboardMode) => void;
  toggleMode: () => void;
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
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  resetToDefault: () => void;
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

function getDraftStorageKey(templateId: TemplateId): string {
  return `${DRAFT_STORAGE_KEY_PREFIX}${templateId}`;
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

function readDraftConfig(
  templateId: TemplateId,
  fallback: NormalizedTemplateConfig
): NormalizedTemplateConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getDraftStorageKey(templateId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return normalizeTemplateConfig(parsed as TemplateConfig, fallback);
  } catch {
    return null;
  }
}

function writeDraftConfig(
  templateId: TemplateId,
  config: NormalizedTemplateConfig
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getDraftStorageKey(templateId),
      JSON.stringify(config)
    );
  } catch {
    // Ignore quota or storage restriction errors.
  }
}

function removeDraftConfig(templateId: TemplateId): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(getDraftStorageKey(templateId));
  } catch {
    // Ignore storage restriction errors.
  }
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
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlotInfo | null>(null);
  const [toast, setToast] = useState<WhiteboardToast | null>(null);
  const [history, setHistory] = useState<HistoryState>(() => ({
    past: [],
    present: normalizedDefault,
    future: [],
  }));

  const hydratedTemplateRef = useRef<TemplateId | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // Hydrate per-template localStorage draft and consume any pending Motion Lab plugin handoff.
  useEffect(() => {
    const draft = readDraftConfig(templateId, normalizedDefault);
    let initialConfig = draft ?? normalizedDefault;

    const pending = readPendingLabPlugin();
    if (pending) {
      clearPendingLabPlugin();
      initialConfig = applyPendingPluginToConfig(initialConfig, pending);
      setModeState("edit");
      showToast(
        `已应用动效插件「${pending.pluginId}」到当前白板`,
        pending.pluginId
      );
      tactileSound.playChime();
    } else {
      setModeState(initialMode);
    }

    setSelectedSlot(null);
    setHistory({
      past: [],
      present: initialConfig,
      future: [],
    });
    hydratedTemplateRef.current = templateId;
  }, [templateId, normalizedDefault, initialMode, showToast]);

  // Persist draft edits per templateId after initial hydration.
  useEffect(() => {
    if (hydratedTemplateRef.current !== templateId) return;
    writeDraftConfig(templateId, history.present);
  }, [templateId, history.present]);

  // Keep tactile sound engine synced with current config.
  useEffect(() => {
    tactileSound.setEnabled(history.present.plugins.soundEnabled);
  }, [history.present.plugins.soundEnabled]);

  const setMode = useCallback((nextMode: WhiteboardMode) => {
    setModeState(nextMode);
    if (nextMode === "preview") {
      setSelectedSlot(null);
    }
    tactileSound.playWhoosh();
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => {
      const next: WhiteboardMode = prev === "preview" ? "edit" : "preview";
      if (next === "preview") {
        setSelectedSlot(null);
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

  const commitConfig = useCallback(
    (updater: (current: NormalizedTemplateConfig) => NormalizedTemplateConfig) => {
      setHistory((prev) => {
        const nextPresent = updater(prev.present);
        const nextPast = [...prev.past, prev.present].slice(-MAX_HISTORY_ENTRIES);
        return {
          past: nextPast,
          present: nextPresent,
          future: [],
        };
      });
    },
    []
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
    removeDraftConfig(templateId);
    setSelectedSlot(null);
    commitConfig(() => normalizedDefault);
    showToast("已重置为模板默认配置");
    tactileSound.playChime();
  }, [templateId, normalizedDefault, commitConfig, showToast]);

  const value = useMemo<WhiteboardContextValue>(
    () => ({
      templateId,
      mode,
      setMode,
      toggleMode,
      config: history.present,
      defaultConfig: normalizedDefault,
      selectedSlot,
      selectSlot,
      updateConfig,
      updatePlugins,
      updatePluginParams,
      undo,
      redo,
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
      resetToDefault,
      toast,
      showToast,
      dismissToast,
    }),
    [
      templateId,
      mode,
      setMode,
      toggleMode,
      history.present,
      history.past.length,
      history.future.length,
      normalizedDefault,
      selectedSlot,
      selectSlot,
      updateConfig,
      updatePlugins,
      updatePluginParams,
      undo,
      redo,
      resetToDefault,
      toast,
      showToast,
      dismissToast,
    ]
  );

  return (
    <WhiteboardContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-[9999] flex items-center gap-3 rounded-xl border border-white/15 bg-neutral-950/92 px-4 py-3 text-sm text-white shadow-2xl"
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: history.present.accentColor || "#38BDF8" }}
          />
          <span className="font-medium tracking-tight">{toast.message}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="关闭提示"
            className="ml-1 rounded-md px-1.5 py-0.5 text-xs text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}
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
