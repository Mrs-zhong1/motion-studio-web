"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FolderKanban,
  Layers,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { SiteNavbar } from "@/components/studio/SiteNavbar";
import type { TemplateId } from "@/lib/motion/types";
import {
  buildProjectFileJson,
  createProjectId,
  deleteSavedProject,
  duplicateSavedProject,
  listSavedProjects,
  parseProjectFileJson,
  renameSavedProject,
  saveProjectRecord,
  type SavedProjectRecord,
} from "@/lib/whiteboard";
import {
  downloadTextFile,
  generateStandaloneTemplateHtml,
} from "@/lib/export";

const TEMPLATE_META: Record<
  TemplateId,
  { name: string; color: string }
> = {
  "blank-canvas": { name: "空白画布", color: "#38BDF8" },
  "liquid-ink-reveal": { name: "水墨流光 · 流体交互", color: "#D4AF37" },
  "scrollytelling-reel": { name: "卷轴叙事 · 电影分镜", color: "#E11D48" },
  "globe-storyteller": { name: "星球坐标 · 3D 星球", color: "#38BDF8" },
  "gravity-playground": { name: "重力实验室 · 2D 物理", color: "#FF5E3A" },
  "web-os-studio": { name: "云端桌面 · Web OS", color: "#38BDF8" },
  "scroll-explode": { name: "精密解构 · 3D 拆解", color: "#F97316" },
  "cinema-stage": { name: "光影剧场 · 电影标杆", color: "#F59E0B" },
  "particle-morph": { name: "星尘形变 · 粒子宇宙", color: "#818CF8" },
  "morph-studio-3d": { name: "幻形工坊 · 3D 变装", color: "#F472B6" },
  "creator-persona": { name: "个体引力 · 个人名片", color: "#34D399" },
  "prism-optics": { name: "棱镜视界 · 长虹玻璃", color: "#38BDF8" },
  "depth-tunnel": { name: "时空回廊 · 3D 隧道", color: "#FB923C" },
  "spatial-3d": { name: "穹境空间", color: "#38BDF8" },
  "infinite-portfolio": { name: "林屿展墙", color: "#A78BFA" },
  "interactive-pitch": { name: "星图企划", color: "#34D399" },
  agency: { name: "光影工坊", color: "#D94E28" },
  saas: { name: "星枢 OS", color: "#38BDF8" },
  "product-3d": { name: "声律实验室", color: "#F97316" },
  editorial: { name: "器物志", color: "#8C5A3C" },
  architecture: { name: "筑境空间", color: "#64748B" },
  cinematic: { name: "暗房影业", color: "#EAB308" },
  fashion: { name: "素序高定", color: "#E2C7B5" },
  gallery: { name: "白盒美术馆", color: "#EC4899" },
};

function formatTimestamp(ts: number): string {
  try {
    const d = new Date(ts);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${yyyy}/${mm}/${dd} ${hh}:${min}`;
  } catch {
    return "";
  }
}

function sanitizeFileSlug(title: string, fallback: string): string {
  const cleaned = title
    .trim()
    .replace(/[^\u4e00-\u9fa5a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || fallback;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<SavedProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMsg(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  const refreshProjects = useCallback(async () => {
    const list = await listSavedProjects();
    setProjects(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refreshProjects();
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [refreshProjects]);

  const handleStartRename = (record: SavedProjectRecord) => {
    setEditingId(record.id);
    setEditingTitle(record.title);
  };

  const handleCommitRename = async (id: string) => {
    const trimmed = editingTitle.trim();
    setEditingId(null);
    if (!trimmed) return;
    const updated = await renameSavedProject(id, trimmed);
    if (updated) {
      await refreshProjects();
      notify(`已重命名为「${updated.title}」`);
    }
  };

  const handleExportHtml = (record: SavedProjectRecord) => {
    try {
      const html = generateStandaloneTemplateHtml(
        record.templateId,
        record.snapshot.config,
        {
          nodeTransforms: record.snapshot.nodeTransforms,
          customMedia: record.snapshot.customMedia,
          universalOverrides: record.snapshot.universalOverrides,
          freeNodes: record.snapshot.freeNodes,
        }
      );
      const slug = sanitizeFileSlug(record.title, record.templateId);
      downloadTextFile(`${slug}.html`, html, "text/html;charset=utf-8");
      notify(`已导出「${record.title}」的独立 HTML`);
    } catch {
      notify("导出 HTML 失败，请进入白板后重试");
    }
  };

  const handleBackupProjectFile = (record: SavedProjectRecord) => {
    const json = buildProjectFileJson(record);
    const slug = sanitizeFileSlug(record.title, record.templateId);
    downloadTextFile(
      `${slug}.msproj.json`,
      json,
      "application/json;charset=utf-8"
    );
    notify(`已备份工程文件 ${slug}.msproj.json`);
  };

  const handleDuplicate = async (id: string) => {
    const copy = await duplicateSavedProject(id);
    if (copy) {
      await refreshProjects();
      notify(`已复制副本「${copy.title}」`);
    }
  };

  const handleDelete = async (record: SavedProjectRecord) => {
    const ok = await deleteSavedProject(record.id);
    if (ok) {
      await refreshProjects();
      notify(`已删除作品「${record.title}」`);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseProjectFileJson(text);
      if (!parsed) {
        notify("文件格式无效，请选择有效的 .msproj.json 工程文件");
        return;
      }

      const existingIds = new Set(projects.map((p) => p.id));
      const recordToSave: SavedProjectRecord = existingIds.has(parsed.id)
        ? {
            ...parsed,
            id: createProjectId(),
            title: `${parsed.title} (导入)`,
            updatedAt: Date.now(),
          }
        : {
            ...parsed,
            updatedAt: Date.now(),
          };

      const saved = await saveProjectRecord(recordToSave);
      await refreshProjects();
      notify(`已成功导入作品「${saved.title}」`);
    } catch {
      notify("读取工程文件失败，请重试");
    }
  };

  return (
    <div className="min-h-screen bg-[#06080F] text-white selection:bg-sky-400/30">
      <SiteNavbar />

      {/* Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 z-50 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-2.5 rounded-full border border-white/15 bg-[#0C101A]/96 px-4 py-2 text-xs font-medium text-white shadow-[0_14px_40px_rgba(0,0,0,0.55)] backdrop-blur-md"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#38BDF8]" />
          <span className="truncate">{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            aria-label="关闭通知"
            className="rounded-full p-0.5 text-white/55 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 pt-28 pb-20 sm:px-6">
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-white/10 pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-400/10 px-3 py-1 text-[11px] font-medium text-sky-300">
              <FolderKanban className="h-3.5 w-3.5" />
              <span>本地作品中心 · IndexedDB 持久存储</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              我的作品
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              管理你保存的所有白板创意作品，支持随时继续编辑、导出独立 HTML 或备份 .msproj.json 工程文件。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={importInputRef}
              data-testid="import-project-input"
              type="file"
              accept=".json,.msproj.json,application/json"
              className="hidden"
              onChange={(e) => void handleImportFile(e)}
            />
            <button
              type="button"
              data-testid="import-project-btn"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs font-medium text-white/90 transition hover:border-white/30 hover:bg-white/10"
            >
              <Upload className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>导入 .msproj.json 工程文件</span>
            </button>

            <Link
              href="/templates/blank-canvas/?edit=1"
              data-testid="projects-new-blank-canvas-btn"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#38BDF8] px-4 py-2.5 text-xs font-semibold text-[#050811] transition hover:bg-[#7DD3FC]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>新建空白画布</span>
            </Link>

            <Link
              href="/templates/particle-morph"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs font-medium text-white/90 transition hover:border-white/30 hover:bg-white/10"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>从模板新建</span>
            </Link>
          </div>
        </div>

        {/* Body */}
        {loading ? (
          <div className="grid grid-cols-1 gap-5 pt-8 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
              />
            ))}
          </div>
        ) : projects.length === 0 ? (
          /* Empty State */
          <div
            data-testid="projects-empty-state"
            className="mt-12 flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-20 text-center"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-400/10 text-sky-300">
              <Layers className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-lg font-semibold text-white">
              还没有保存的作品
            </h2>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-400">
              打开任意交互模板或空白画布进入「编辑白板」，修改文案、图片或光影背景后点击「保存作品」（或按 Ctrl/Cmd + S），作品就会自动出现在这里。
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/templates/blank-canvas/?edit=1"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#38BDF8] px-5 py-2.5 text-xs font-semibold text-[#050811] transition hover:bg-[#7DD3FC]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>新建空白画布</span>
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-5 py-2.5 text-xs font-medium text-white/90 transition hover:bg-white/10"
              >
                <span>浏览全部 20 套模板</span>
              </Link>
            </div>
          </div>
        ) : (
          /* Project Card Grid */
          <div
            data-testid="projects-grid"
            className="grid grid-cols-1 gap-5 pt-8 md:grid-cols-2 lg:grid-cols-3"
          >
            {projects.map((project) => {
              const meta = TEMPLATE_META[project.templateId] ?? {
                name: project.templateId,
                color: "#38BDF8",
              };
              const accent = project.snapshot.config.accentColor || meta.color;
              const thumbSrc =
                project.previewImage ||
                project.snapshot.customMedia?.dataUrl ||
                null;
              const isEditing = editingId === project.id;

              return (
                <article
                  key={project.id}
                  data-testid="project-card"
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0B0F19]/90 transition hover:border-white/20 hover:shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
                >
                  {/* Visual Preview Header */}
                  <div className="relative h-36 w-full overflow-hidden border-b border-white/10 bg-[#070A12]">
                    {thumbSrc ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={thumbSrc}
                        alt={project.title}
                        className="h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full flex-col justify-end p-4"
                        style={{
                          background: `radial-gradient(circle at 80% 20%, ${accent}40, transparent 58%), linear-gradient(135deg, #0A0E1A 0%, #111827 100%)`,
                        }}
                      >
                        <div className="line-clamp-2 text-sm font-semibold tracking-tight text-white/90">
                          {project.snapshot.config.heroTitle || project.title}
                        </div>
                      </div>
                    )}

                    {/* Template Badge */}
                    <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span>{meta.name}</span>
                    </div>

                    {/* Edit Count Pill */}
                    <div className="absolute top-3 right-3 rounded-full border border-white/12 bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white/75 backdrop-blur-md">
                      {project.editCount} 处修改
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="flex flex-1 flex-col p-4">
                    {/* Editable Title */}
                    <div className="flex items-center gap-1.5">
                      {isEditing ? (
                        <div className="flex flex-1 items-center gap-1.5">
                          <input
                            type="text"
                            autoFocus
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            onBlur={() => void handleCommitRename(project.id)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                void handleCommitRename(project.id);
                              } else if (e.key === "Escape") {
                                setEditingId(null);
                              }
                            }}
                            className="w-full rounded-lg border border-[#38BDF8] bg-black/50 px-2 py-1 text-sm font-semibold text-white outline-none"
                          />
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              void handleCommitRename(project.id);
                            }}
                            aria-label="确认重命名"
                            className="rounded-lg bg-[#38BDF8] p-1.5 text-[#050811]"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <h2
                            onClick={() => handleStartRename(project)}
                            title="点击重命名作品"
                            className="flex-1 cursor-pointer truncate text-sm font-semibold text-white transition hover:text-[#38BDF8]"
                          >
                            {project.title}
                          </h2>
                          <button
                            type="button"
                            onClick={() => handleStartRename(project)}
                            aria-label="重命名作品"
                            className="rounded-lg p-1 text-white/45 transition hover:bg-white/10 hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>

                    {/* Updated Timestamp */}
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                      <Clock className="h-3 w-3" />
                      <span>更新于 {formatTimestamp(project.updatedAt)}</span>
                    </div>

                    {/* Primary Actions */}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Link
                        href={`/templates/${project.templateId}?project=${encodeURIComponent(project.id)}&edit=1`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#38BDF8] px-3 py-2 text-xs font-semibold text-[#050811] transition hover:bg-[#7DD3FC]"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>继续白板编辑</span>
                      </Link>
                      <Link
                        href={`/templates/${project.templateId}?project=${encodeURIComponent(project.id)}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-xs font-medium text-white/90 transition hover:bg-white/10"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>全屏预览</span>
                      </Link>
                    </div>

                    {/* Secondary Utility Actions */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-1 border-t border-white/10 pt-3">
                      <Link
                        href={`/community?submit=${encodeURIComponent(project.id)}`}
                        data-testid="project-submit-community-btn"
                        className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition hover:border-cyan-300/50 hover:bg-cyan-400/20 hover:text-white"
                      >
                        <Send className="h-3 w-3" />
                        <span>投稿广场</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleExportHtml(project)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
                      >
                        <FileCode2 className="h-3 w-3 text-[#38BDF8]" />
                        <span>导出 HTML</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleBackupProjectFile(project)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
                      >
                        <Download className="h-3 w-3 text-emerald-400" />
                        <span>备份工程 (.msproj.json)</span>
                      </button>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => void handleDuplicate(project.id)}
                          title="复制副本"
                          aria-label="复制副本"
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-white/70 transition hover:bg-white/10 hover:text-white"
                        >
                          <Copy className="h-3 w-3" />
                          <span>复制副本</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(project)}
                          title="删除作品"
                          aria-label="删除作品"
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-rose-300/85 transition hover:bg-rose-500/15 hover:text-rose-200"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>删除</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
