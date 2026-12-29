export {
  DEFAULT_NODE_TRANSFORM,
  DEFAULT_WHITEBOARD_PLUGINS,
  normalizeCustomMedia,
  normalizeNodeTransform,
  normalizeNodeTransforms,
  normalizePluginBindings,
  normalizeTemplateConfig,
} from "./types";
export type {
  CustomMediaConfig,
  CustomMediaEffect,
  EditableSlotKind,
  NodeTransform,
  NormalizedTemplateConfig,
  PendingLabPluginPayload,
  SaveProjectOptions,
  SelectedSlotInfo,
  SelectedSlotRect,
  ViewportPreviewMode,
  WhiteboardDraftExtras,
  WhiteboardMode,
  WhiteboardSnapshot,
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
export {
  DEFAULT_UNIVERSAL_OVERRIDE,
  compressImageFileToDataUrl,
  createFreeformNode,
  normalizeFreeformNode,
  normalizeFreeformNodes,
  normalizeUniversalOverride,
  normalizeUniversalOverrides,
} from "./universal-editor";
export type {
  EffectBlendMode,
  EffectLayerOrder,
  EffectPlacement,
  ElementFontFamily,
  ElementTextAlign,
  FreeformNode,
  ImageFilterEffect,
  MotionPreset,
  MotionTrigger,
  ScannedLayerItem,
  UniversalElementKind,
  UniversalElementOverride,
} from "./universal-editor";
export {
  extractCleanDomText,
  normalizeMultilineText,
} from "./text-utils";
export {
  PROJECTS_DB_NAME,
  PROJECTS_FALLBACK_STORAGE_KEY,
  PROJECTS_STORE_NAME,
  PROJECT_FILE_SCHEMA,
  buildProjectFileJson,
  createProjectId,
  deleteSavedProject,
  duplicateSavedProject,
  getSavedProject,
  listSavedProjects,
  parseProjectFileJson,
  renameSavedProject,
  saveProjectRecord,
} from "./projects-store";
export type {
  ProjectFileEnvelope,
  SavedProjectRecord,
  SavedProjectSnapshot,
  TemplateCustomConfig,
} from "./projects-store";
