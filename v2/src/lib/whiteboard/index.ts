export {
  DEFAULT_WHITEBOARD_PLUGINS,
  normalizePluginBindings,
  normalizeTemplateConfig,
} from "./types";
export type {
  EditableSlotKind,
  NormalizedTemplateConfig,
  PendingLabPluginPayload,
  SelectedSlotInfo,
  SelectedSlotRect,
  WhiteboardMode,
  WhiteboardToast,
} from "./types";
export {
  DRAFT_STORAGE_KEY_PREFIX,
  MAX_HISTORY_ENTRIES,
  PENDING_LAB_PLUGIN_STORAGE_KEY,
  WhiteboardProvider,
  clearPendingLabPlugin,
  readPendingLabPlugin,
  savePendingLabPlugin,
  useOptionalWhiteboard,
  useWhiteboard,
} from "./WhiteboardContext";
export type {
  WhiteboardContextValue,
  WhiteboardProviderProps,
} from "./WhiteboardContext";
