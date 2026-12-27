import type { TemplateConfig, TemplateId } from "@/lib/motion/types";
import {
  normalizeCustomMedia,
  normalizeNodeTransforms,
  type CustomMediaConfig,
  type NodeTransform,
} from "./types";
import {
  normalizeFreeformNodes,
  normalizeUniversalOverrides,
  type FreeformNode,
  type UniversalElementOverride,
} from "./universal-editor";

export type TemplateCustomConfig = TemplateConfig;

export interface SavedProjectSnapshot {
  config: TemplateCustomConfig;
  nodeTransforms: Record<string, NodeTransform>;
  customMedia: CustomMediaConfig | null;
  universalOverrides: Record<string, UniversalElementOverride>;
  freeNodes: FreeformNode[];
}

export interface SavedProjectRecord {
  id: string;
  title: string;
  templateId: TemplateId;
  updatedAt: number;
  createdAt: number;
  previewImage?: string;
  editCount: number;
  snapshot: SavedProjectSnapshot;
}

export interface ProjectFileEnvelope {
  schema: "ms-project-v1";
  exportedAt: string;
  project: SavedProjectRecord;
}

export const PROJECTS_DB_NAME = "motion-studio-v2-db";
export const PROJECTS_STORE_NAME = "projects";
export const PROJECTS_FALLBACK_STORAGE_KEY = "ms-v2-projects-fallback";
export const PROJECT_FILE_SCHEMA = "ms-project-v1" as const;

const DB_VERSION = 1;

export function createProjectId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `proj_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `proj_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function hasIndexedDB(): boolean {
  return isBrowser() && typeof window.indexedDB !== "undefined";
}

function openProjectsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDB()) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }

    try {
      const request = window.indexedDB.open(PROJECTS_DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(PROJECTS_STORE_NAME)) {
          db.createObjectStore(PROJECTS_STORE_NAME, { keyPath: "id" });
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(request.error ?? new Error("Failed to open IndexedDB"));
      };

      request.onblocked = () => {
        reject(new Error("IndexedDB open blocked"));
      };
    } catch (err) {
      reject(err);
    }
  });
}

function sortProjectsDesc(records: SavedProjectRecord[]): SavedProjectRecord[] {
  return [...records].sort((a, b) => b.updatedAt - a.updatedAt);
}

function normalizeSnapshot(raw: unknown): SavedProjectSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Record<string, unknown>;
  if (!candidate.config || typeof candidate.config !== "object") return null;

  return {
    config: candidate.config as TemplateCustomConfig,
    nodeTransforms: normalizeNodeTransforms(
      candidate.nodeTransforms as
        | Record<string, Partial<NodeTransform>>
        | undefined
    ),
    customMedia: normalizeCustomMedia(
      candidate.customMedia as Partial<CustomMediaConfig> | null | undefined
    ),
    universalOverrides: normalizeUniversalOverrides(
      candidate.universalOverrides as
        | Record<string, Partial<UniversalElementOverride>>
        | undefined
    ),
    freeNodes: normalizeFreeformNodes(
      candidate.freeNodes as Array<Partial<FreeformNode>> | undefined
    ),
  };
}

function normalizeProjectRecord(raw: unknown): SavedProjectRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Record<string, unknown>;
  const snapshot = normalizeSnapshot(candidate.snapshot);
  if (!snapshot) return null;

  if (
    typeof candidate.templateId !== "string" ||
    candidate.templateId.length === 0
  ) {
    return null;
  }

  const now = Date.now();
  const id =
    typeof candidate.id === "string" && candidate.id.trim().length > 0
      ? candidate.id.trim()
      : createProjectId();
  const title =
    typeof candidate.title === "string" && candidate.title.trim().length > 0
      ? candidate.title.trim()
      : snapshot.config.brandName || "未命名作品";
  const createdAt =
    typeof candidate.createdAt === "number" &&
    Number.isFinite(candidate.createdAt)
      ? candidate.createdAt
      : now;
  const updatedAt =
    typeof candidate.updatedAt === "number" &&
    Number.isFinite(candidate.updatedAt)
      ? candidate.updatedAt
      : createdAt;
  const editCount =
    typeof candidate.editCount === "number" &&
    Number.isFinite(candidate.editCount) &&
    candidate.editCount >= 0
      ? Math.floor(candidate.editCount)
      : 0;

  const record: SavedProjectRecord = {
    id,
    title,
    templateId: candidate.templateId as TemplateId,
    createdAt,
    updatedAt,
    editCount,
    snapshot,
  };

  if (
    typeof candidate.previewImage === "string" &&
    candidate.previewImage.length > 0
  ) {
    record.previewImage = candidate.previewImage;
  }

  return record;
}

function readFallbackProjects(): SavedProjectRecord[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(PROJECTS_FALLBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const records: SavedProjectRecord[] = [];
    for (const item of parsed) {
      const normalized = normalizeProjectRecord(item);
      if (normalized) records.push(normalized);
    }
    return sortProjectsDesc(records);
  } catch {
    return [];
  }
}

function stripHeavyMediaFromRecord(
  record: SavedProjectRecord
): SavedProjectRecord {
  const cleanedOverrides: Record<string, UniversalElementOverride> = {};
  for (const [key, override] of Object.entries(
    record.snapshot.universalOverrides
  )) {
    if (override.imageSrc?.startsWith("data:")) {
      const rest = { ...override };
      delete rest.imageSrc;
      cleanedOverrides[key] = rest;
    } else {
      cleanedOverrides[key] = override;
    }
  }
  const cleanedFreeNodes = record.snapshot.freeNodes.map((node) => {
    if (node.imageSrc?.startsWith("data:")) {
      const rest = { ...node };
      delete rest.imageSrc;
      return rest;
    }
    return node;
  });

  const next: SavedProjectRecord = {
    ...record,
    snapshot: {
      ...record.snapshot,
      customMedia: null,
      universalOverrides: cleanedOverrides,
      freeNodes: cleanedFreeNodes,
    },
  };
  if (next.previewImage?.startsWith("data:")) {
    delete next.previewImage;
  }
  return next;
}

function writeFallbackProjects(records: SavedProjectRecord[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(
      PROJECTS_FALLBACK_STORAGE_KEY,
      JSON.stringify(records)
    );
  } catch {
    try {
      const slimmed = records.map(stripHeavyMediaFromRecord);
      window.localStorage.setItem(
        PROJECTS_FALLBACK_STORAGE_KEY,
        JSON.stringify(slimmed)
      );
    } catch {
      // Ignore storage quota or restriction errors.
    }
  }
}

export async function listSavedProjects(): Promise<SavedProjectRecord[]> {
  if (!isBrowser()) return [];

  if (hasIndexedDB()) {
    try {
      const db = await openProjectsDb();
      const records = await new Promise<SavedProjectRecord[]>(
        (resolve, reject) => {
          const tx = db.transaction(PROJECTS_STORE_NAME, "readonly");
          const store = tx.objectStore(PROJECTS_STORE_NAME);
          const req = store.getAll();
          req.onsuccess = () => {
            const rawList = Array.isArray(req.result) ? req.result : [];
            const valid: SavedProjectRecord[] = [];
            for (const item of rawList) {
              const normalized = normalizeProjectRecord(item);
              if (normalized) valid.push(normalized);
            }
            resolve(sortProjectsDesc(valid));
          };
          req.onerror = () =>
            reject(req.error ?? new Error("Failed to list projects"));
          tx.oncomplete = () => db.close();
          tx.onabort = () => db.close();
        }
      );
      return records;
    } catch {
      // Fall through to localStorage fallback.
    }
  }

  return readFallbackProjects();
}

export async function getSavedProject(
  id: string
): Promise<SavedProjectRecord | null> {
  if (!isBrowser() || !id) return null;

  if (hasIndexedDB()) {
    try {
      const db = await openProjectsDb();
      const record = await new Promise<SavedProjectRecord | null>(
        (resolve, reject) => {
          const tx = db.transaction(PROJECTS_STORE_NAME, "readonly");
          const store = tx.objectStore(PROJECTS_STORE_NAME);
          const req = store.get(id);
          req.onsuccess = () => {
            resolve(normalizeProjectRecord(req.result));
          };
          req.onerror = () =>
            reject(req.error ?? new Error("Failed to get project"));
          tx.oncomplete = () => db.close();
          tx.onabort = () => db.close();
        }
      );
      return record;
    } catch {
      // Fall through to localStorage fallback.
    }
  }

  const all = readFallbackProjects();
  return all.find((item) => item.id === id) ?? null;
}

export async function saveProjectRecord(
  record: SavedProjectRecord
): Promise<SavedProjectRecord> {
  const normalized = normalizeProjectRecord(record) ?? {
    ...record,
    id: record.id || createProjectId(),
    title: record.title?.trim() || "未命名作品",
    updatedAt: record.updatedAt || Date.now(),
    createdAt: record.createdAt || Date.now(),
    editCount: Math.max(0, Math.floor(record.editCount || 0)),
  };

  if (!isBrowser()) return normalized;

  if (hasIndexedDB()) {
    try {
      const db = await openProjectsDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(PROJECTS_STORE_NAME, "readwrite");
        const store = tx.objectStore(PROJECTS_STORE_NAME);
        const req = store.put(normalized);
        req.onerror = () =>
          reject(req.error ?? new Error("Failed to save project"));
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error("Transaction failed"));
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error ?? new Error("Transaction aborted"));
        };
      });
      return normalized;
    } catch {
      // Fall through to localStorage fallback.
    }
  }

  const existing = readFallbackProjects();
  const next = [
    normalized,
    ...existing.filter((item) => item.id !== normalized.id),
  ];
  writeFallbackProjects(sortProjectsDesc(next));
  return normalized;
}

export async function duplicateSavedProject(
  id: string
): Promise<SavedProjectRecord | null> {
  const existing = await getSavedProject(id);
  if (!existing) return null;

  const now = Date.now();
  const clonedSnapshot: SavedProjectSnapshot = JSON.parse(
    JSON.stringify(existing.snapshot)
  ) as SavedProjectSnapshot;

  const copy: SavedProjectRecord = {
    ...existing,
    id: createProjectId(),
    title: `${existing.title} (副本)`,
    createdAt: now,
    updatedAt: now,
    snapshot: clonedSnapshot,
  };

  return saveProjectRecord(copy);
}

export async function renameSavedProject(
  id: string,
  title: string
): Promise<SavedProjectRecord | null> {
  const existing = await getSavedProject(id);
  if (!existing) return null;

  const trimmed = title.trim();
  const updated: SavedProjectRecord = {
    ...existing,
    title: trimmed.length > 0 ? trimmed : existing.title,
    updatedAt: Date.now(),
  };

  return saveProjectRecord(updated);
}

export async function deleteSavedProject(id: string): Promise<boolean> {
  if (!isBrowser() || !id) return false;

  if (hasIndexedDB()) {
    try {
      const db = await openProjectsDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(PROJECTS_STORE_NAME, "readwrite");
        const store = tx.objectStore(PROJECTS_STORE_NAME);
        const req = store.delete(id);
        req.onerror = () =>
          reject(req.error ?? new Error("Failed to delete project"));
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error("Delete transaction failed"));
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error ?? new Error("Delete transaction aborted"));
        };
      });
      return true;
    } catch {
      // Fall through to localStorage fallback.
    }
  }

  const existing = readFallbackProjects();
  const filtered = existing.filter((item) => item.id !== id);
  if (filtered.length === existing.length) return false;
  writeFallbackProjects(filtered);
  return true;
}

export function buildProjectFileJson(record: SavedProjectRecord): string {
  const envelope: ProjectFileEnvelope = {
    schema: PROJECT_FILE_SCHEMA,
    exportedAt: new Date().toISOString(),
    project: record,
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseProjectFileJson(text: string): SavedProjectRecord | null {
  if (typeof text !== "string" || text.trim().length === 0) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object") return null;
    const envelope = parsed as Record<string, unknown>;

    if (envelope.schema === PROJECT_FILE_SCHEMA && envelope.project) {
      return normalizeProjectRecord(envelope.project);
    }

    // Tolerate bare SavedProjectRecord JSON if valid.
    return normalizeProjectRecord(envelope);
  } catch {
    return null;
  }
}
