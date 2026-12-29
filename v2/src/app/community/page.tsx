"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileCode2,
  FolderKanban,
  GitPullRequest,
  Layers,
  Monitor,
  Plus,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  User,
  Wand2,
  X,
} from "lucide-react";
import { SiteNavbar } from "@/components/studio/SiteNavbar";
import {
  auditHtmlSecurity,
  buildCommunitySubmissionJson,
  COMMUNITY_LICENSE_META,
  deleteCommunityWork,
  listCommunityWorks,
  submitCommunityWork,
  type CommunityLicense,
  type CommunitySecurityAudit,
  type CommunitySubmissionType,
  type CommunityWorkRecord,
} from "@/lib/community/community-store";
import {
  createProjectId,
  listSavedProjects,
  saveProjectRecord,
  type SavedProjectRecord,
} from "@/lib/whiteboard";
import {
  downloadTextFile,
  generateStandaloneTemplateHtml,
} from "@/lib/export";
import { assetPath, cn } from "@/lib/utils";

type CategoryFilterId =
  | "all"
  | "品牌官网"
  | "3D 交互"
  | "创意海报"
  | "数字艺术";

type LicenseFilterId = "all" | CommunityLicense;

const CATEGORY_FILTERS: { id: CategoryFilterId; label: string }[] = [
  { id: "all", label: "全部作品" },
  { id: "品牌官网", label: "品牌官网" },
  { id: "3D 交互", label: "3D 交互" },
  { id: "创意海报", label: "创意海报" },
  { id: "数字艺术", label: "数字艺术" },
];

const SUBMISSION_CATEGORIES = [
  "品牌官网",
  "3D 交互",
  "创意海报",
  "数字艺术",
] as const;

const LICENSE_FILTERS: { id: LicenseFilterId; label: string }[] = [
  { id: "all", label: "全部方式" },
  { id: "remix-attribution", label: COMMUNITY_LICENSE_META["remix-attribution"].label },
  { id: "commercial-open", label: COMMUNITY_LICENSE_META["commercial-open"].label },
  { id: "preview-only", label: COMMUNITY_LICENSE_META["preview-only"].label },
];

const LICENSE_OPTIONS: readonly CommunityLicense[] = [
  "remix-attribution",
  "commercial-open",
  "preview-only",
];

const GITHUB_REPO_NEW_ISSUE_BASE =
  "https://github.com/Mrs-zhong1/motion-studio-web/issues/new";

function resolveCoverSrc(src?: string): string | undefined {
  if (!src) return undefined;
  const trimmed = src.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/assets/")) {
    return assetPath(trimmed);
  }
  return trimmed;
}

function isWorkRemixable(work: CommunityWorkRecord): boolean {
  return Boolean(
    work.allowRemix &&
      work.license !== "preview-only" &&
      work.submissionType === "whiteboard-project" &&
      work.templateId &&
      work.projectSnapshot
  );
}

function matchesCategoryFilter(
  workCategory: string,
  filter: CategoryFilterId
): boolean {
  if (filter === "all") return true;
  if (workCategory === filter) return true;
  if (filter === "品牌官网") {
    return (
      workCategory === "品牌视觉" ||
      workCategory === "东方美学" ||
      workCategory === "产品发布"
    );
  }
  if (filter === "3D 交互") {
    return workCategory === "3D交互" || workCategory === "桌面系统";
  }
  if (filter === "创意海报") {
    return workCategory === "个人名片" || workCategory === "作品集";
  }
  if (filter === "数字艺术") {
    return workCategory === "实验交互" || workCategory === "创意展示";
  }
  return false;
}

function sanitizeHttpUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function sanitizeFileSlug(title: string, fallback: string): string {
  const cleaned = title
    .trim()
    .replace(/[^\u4e00-\u9fa5a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || fallback;
}

function formatDate(ts: number): string {
  try {
    const d = new Date(ts);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}/${mm}/${dd}`;
  } catch {
    return "";
  }
}

function extractHtmlTitle(html: string): string {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return match?.[1]?.trim() ?? "";
}

function resolveWorkPreviewHtml(work: CommunityWorkRecord): string {
  if (work.htmlContent && work.htmlContent.trim().length > 0) {
    return work.htmlContent;
  }
  if (work.templateId && work.projectSnapshot) {
    try {
      return generateStandaloneTemplateHtml(
        work.templateId,
        work.projectSnapshot.config,
        {
          nodeTransforms: work.projectSnapshot.nodeTransforms,
          customMedia: work.projectSnapshot.customMedia,
          universalOverrides: work.projectSnapshot.universalOverrides,
          freeNodes: work.projectSnapshot.freeNodes,
        }
      );
    } catch {
      // Fallback below
    }
  }
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${work.title}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#08090C;color:#E2E8F0;font-family:system-ui,sans-serif;padding:24px;text-align:center}h1{font-size:22px;margin-bottom:8px}p{font-size:13px;color:#94A3B8;max-width:44ch;line-height:1.7}</style></head><body><div><h1>${work.title.replace(/[<>&]/g, "")}</h1><p>${work.summary.replace(/[<>&]/g, "")}</p></div></body></html>`;
}

function buildGithubSubmissionUrl(record: CommunityWorkRecord): string {
  const licenseInfo = COMMUNITY_LICENSE_META[record.license];
  const issueTitle = `[灵感广场分享] ${record.title} — ${record.authorName}`;
  const bodyLines = [
    "### Motion Studio 灵感广场精选收录申请",
    "",
    `- **作品名称**：${record.title}`,
    `- **创作者署名**：${record.authorName}`,
    record.authorUrl ? `- **个人主页**：${record.authorUrl}` : null,
    `- **作品分类**：${record.category}`,
    `- **作品来源**：${record.submissionType === "whiteboard-project" ? "我的创作项目" : "上传网页文件"}`,
    record.templateId ? `- **模板基底**：\`${record.templateId}\`` : null,
    `- **开放方式**：${licenseInfo.label}`,
    `- **安全检测**：${record.audit.passed ? "已通过" : "待复核"}（${record.audit.score}/100 分，${record.audit.sizeKb} KB）`,
    "",
    "### 作品简介",
    record.summary || "（暂无简介）",
    "",
    "### 附件说明",
    "请将刚下载的 `.community-submission.json` 作品分享包拖拽上传至此评论区，通过精选收录后将向所有访客公开展示。",
    "",
    "### 原创与展示确认",
    "- [x] 本人确认该作品为原创或已获合法授权，不含侵权字体、图片或商标，并同意在 Motion Studio 灵感广场公开展示。",
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  const params = new URLSearchParams({
    title: issueTitle,
    body: bodyLines,
    labels: "community-submission",
  });
  return `${GITHUB_REPO_NEW_ISSUE_BASE}?${params.toString()}`;
}

function CommunityPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const submitQueryProjectId = searchParams.get("submit");

  const [works, setWorks] = useState<CommunityWorkRecord[]>([]);
  const [savedProjects, setSavedProjects] = useState<SavedProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilterId>("all");
  const [licenseFilter, setLicenseFilter] = useState<LicenseFilterId>("all");

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fullscreen Live Preview Modal
  const [previewWork, setPreviewWork] = useState<CommunityWorkRecord | null>(
    null
  );
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">(
    "desktop"
  );

  // Share Modal
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitMode, setSubmitMode] =
    useState<CommunitySubmissionType>("whiteboard-project");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [uploadedFileName, setUploadedFileName] = useState<string>("");
  const [uploadedHtml, setUploadedHtml] = useState<string>("");
  const [liveAudit, setLiveAudit] = useState<CommunitySecurityAudit | null>(
    null
  );
  const [formTitle, setFormTitle] = useState("");
  const [formAuthor, setFormAuthor] = useState("");
  const [formAuthorUrl, setFormAuthorUrl] = useState("");
  const [formCategory, setFormCategory] =
    useState<(typeof SUBMISSION_CATEGORIES)[number]>("品牌官网");
  const [formSummary, setFormSummary] = useState("");
  const [formLicense, setFormLicense] =
    useState<CommunityLicense>("remix-attribution");
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] =
    useState<CommunityWorkRecord | null>(null);
  const [remixingId, setRemixingId] = useState<string | null>(null);

  const htmlFileInputRef = useRef<HTMLInputElement | null>(null);
  const didAutoOpenSubmitRef = useRef(false);

  const notify = useCallback((msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMsg(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 3800);
  }, []);

  const refreshData = useCallback(async () => {
    const [communityList, projectList] = await Promise.all([
      listCommunityWorks(),
      listSavedProjects(),
    ]);
    setWorks(communityList);
    setSavedProjects(projectList);
    setLoading(false);
    return { communityList, projectList };
  }, []);

  useEffect(() => {
    void refreshData();
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [refreshData]);

  // Auto-open & preselect project when ?submit=<projectId> is present
  useEffect(() => {
    if (loading || didAutoOpenSubmitRef.current || !submitQueryProjectId) return;
    didAutoOpenSubmitRef.current = true;
    const matched = savedProjects.find((p) => p.id === submitQueryProjectId);
    setSubmitMode("whiteboard-project");
    if (matched) {
      setSelectedProjectId(matched.id);
      setFormTitle(matched.title);
      setFormSummary(matched.snapshot.config.heroSubtitle || "");
    } else if (savedProjects.length > 0) {
      setSelectedProjectId(savedProjects[0].id);
      setFormTitle(savedProjects[0].title);
      setFormSummary(savedProjects[0].snapshot.config.heroSubtitle || "");
    }
    setSubmittedRecord(null);
    setConsentChecked(false);
    setSubmitOpen(true);
  }, [loading, savedProjects, submitQueryProjectId]);

  // Escape key closes modals
  useEffect(() => {
    if (!previewWork && !submitOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (previewWork) setPreviewWork(null);
        else if (submitOpen) setSubmitOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewWork, submitOpen]);

  const filteredWorks = useMemo(() => {
    return works.filter((work) => {
      if (!matchesCategoryFilter(work.category, categoryFilter)) return false;
      if (licenseFilter !== "all" && work.license !== licenseFilter) {
        return false;
      }
      return true;
    });
  }, [works, categoryFilter, licenseFilter]);

  const selectedProject = useMemo(
    () => savedProjects.find((p) => p.id === selectedProjectId) ?? null,
    [savedProjects, selectedProjectId]
  );

  const openSubmitModal = useCallback(
    (preferredMode?: CommunitySubmissionType) => {
      const nextMode =
        preferredMode ??
        (savedProjects.length > 0 ? "whiteboard-project" : "standalone-html");
      setSubmitMode(nextMode);
      setSubmittedRecord(null);
      setConsentChecked(false);
      if (nextMode === "whiteboard-project" && savedProjects.length > 0) {
        const target =
          savedProjects.find((p) => p.id === selectedProjectId) ??
          savedProjects[0];
        setSelectedProjectId(target.id);
        if (!formTitle.trim()) setFormTitle(target.title);
        if (!formSummary.trim() && target.snapshot.config.heroSubtitle) {
          setFormSummary(target.snapshot.config.heroSubtitle);
        }
      }
      setSubmitOpen(true);
    },
    [formSummary, formTitle, savedProjects, selectedProjectId]
  );

  const handleProjectDropdownChange = (nextId: string) => {
    setSelectedProjectId(nextId);
    const found = savedProjects.find((p) => p.id === nextId);
    if (found) {
      setFormTitle(found.title);
      if (found.snapshot.config.heroSubtitle) {
        setFormSummary(found.snapshot.config.heroSubtitle);
      }
    }
  };

  const handleHtmlFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const auditResult = auditHtmlSecurity(text);
      setUploadedFileName(file.name);
      setUploadedHtml(text);
      setLiveAudit(auditResult);
      if (!formTitle.trim()) {
        const extracted = extractHtmlTitle(text);
        const fallbackName = file.name.replace(/\.(html?|htm)$/i, "");
        setFormTitle(extracted || fallbackName);
      }
    } catch {
      notify("读取网页文件失败，请检查文件编码后重试");
    }
  };

  const canSubmit = useMemo(() => {
    if (!consentChecked || submitting) return false;
    if (!formTitle.trim() || !formAuthor.trim()) return false;
    if (submitMode === "whiteboard-project") {
      return Boolean(selectedProject);
    }
    return Boolean(uploadedHtml.trim().length > 0 && liveAudit?.passed);
  }, [
    consentChecked,
    formAuthor,
    formTitle,
    liveAudit,
    selectedProject,
    submitMode,
    submitting,
    uploadedHtml,
  ]);

  const handleSubmitWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    const cleanUrl = formAuthorUrl.trim();
    if (cleanUrl && !sanitizeHttpUrl(cleanUrl)) {
      notify("个人主页链接需以 https:// 或 http:// 开头");
      return;
    }

    setSubmitting(true);
    try {
      let generatedHtml: string | undefined;
      if (submitMode === "whiteboard-project" && selectedProject) {
        try {
          generatedHtml = generateStandaloneTemplateHtml(
            selectedProject.templateId,
            selectedProject.snapshot.config,
            {
              nodeTransforms: selectedProject.snapshot.nodeTransforms,
              customMedia: selectedProject.snapshot.customMedia,
              universalOverrides: selectedProject.snapshot.universalOverrides,
              freeNodes: selectedProject.snapshot.freeNodes,
            }
          );
        } catch {
          generatedHtml = undefined;
        }
      }

      const saved = await submitCommunityWork({
        title: formTitle.trim(),
        summary:
          formSummary.trim() ||
          (submitMode === "whiteboard-project"
            ? "由 Motion Studio 创作并分享到灵感广场的交互动效作品。"
            : "创作者精心打磨的交互动效网页作品。"),
        authorName: formAuthor.trim(),
        authorUrl: cleanUrl ? sanitizeHttpUrl(cleanUrl) ?? undefined : undefined,
        category: formCategory,
        license: formLicense,
        submissionType: submitMode,
        allowRemix:
          submitMode === "whiteboard-project" && formLicense !== "preview-only",
        templateId:
          submitMode === "whiteboard-project"
            ? selectedProject?.templateId
            : undefined,
        projectSnapshot:
          submitMode === "whiteboard-project"
            ? selectedProject?.snapshot
            : undefined,
        htmlContent:
          submitMode === "standalone-html" ? uploadedHtml : generatedHtml,
        coverImage:
          submitMode === "whiteboard-project"
            ? selectedProject?.previewImage ||
              selectedProject?.snapshot.customMedia?.dataUrl ||
              undefined
            : undefined,
        isLocalDraft: true,
      });

      await refreshData();
      setSubmittedRecord(saved);
      notify(`作品「${saved.title}」已发布到灵感广场`);
    } catch {
      notify("分享保存失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemixWork = async (work: CommunityWorkRecord) => {
    if (!isWorkRemixable(work) || !work.templateId || !work.projectSnapshot) {
      return;
    }

    setRemixingId(work.id);
    try {
      const now = Date.now();
      const newId = createProjectId();
      await saveProjectRecord({
        id: newId,
        title: `${work.title}（同款）`,
        templateId: work.templateId,
        createdAt: now,
        updatedAt: now,
        previewImage: resolveCoverSrc(work.coverImage),
        editCount: 0,
        snapshot: work.projectSnapshot,
      });
      notify(`已为你创建同款副本，正在进入编辑…`);
      router.push(
        `/templates/${work.templateId}/?project=${encodeURIComponent(newId)}&edit=1`
      );
    } catch {
      setRemixingId(null);
      notify("创建同款副本失败，请重试");
    }
  };

  const handleDownloadSubmissionJson = (work: CommunityWorkRecord) => {
    const json = buildCommunitySubmissionJson(work);
    const slug = sanitizeFileSlug(work.title, work.id);
    downloadTextFile(
      `${slug}.community-submission.json`,
      json,
      "application/json;charset=utf-8"
    );
    notify(`已导出作品分享包 ${slug}.community-submission.json`);
  };

  const handleDeleteLocalWork = async (work: CommunityWorkRecord) => {
    const ok = await deleteCommunityWork(work.id);
    if (ok) {
      await refreshData();
      if (previewWork?.id === work.id) setPreviewWork(null);
      notify(`已移除本地分享「${work.title}」`);
    }
  };

  const previewSrcDoc = useMemo(
    () => (previewWork ? resolveWorkPreviewHtml(previewWork) : ""),
    [previewWork]
  );

  return (
    <div className="min-h-screen bg-[#06080F] text-slate-100 selection:bg-sky-400/30">
      <SiteNavbar />

      {/* Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 z-[60] flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-2.5 rounded-full border border-white/15 bg-[#0C101A]/96 px-4 py-2 text-xs font-medium text-white shadow-[0_14px_40px_rgba(0,0,0,0.55)] backdrop-blur-md"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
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

      {/* Subtle top ambient light */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] opacity-60"
        style={{
          background:
            "radial-gradient(640px circle at 20% 0%, rgba(56,189,248,0.14), transparent 65%), radial-gradient(560px circle at 82% 5%, rgba(167,139,250,0.12), transparent 65%)",
        }}
      />

      <main className="relative z-10 mx-auto max-w-6xl px-4 pt-28 pb-24 sm:px-6 lg:px-8">
        {/* Header */}
        <section className="flex flex-col gap-6 border-b border-white/10 pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-[11px] font-medium text-cyan-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span>精选交互灵感 · 一键体验与二创</span>
            </div>
            <h1 className="mt-3.5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              灵感广场
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
              发现创作者分享的高级动效网页，支持一键实时体验或直接做同款二创。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:border-white/28 hover:bg-white/[0.09] hover:text-white"
            >
              <FolderKanban className="h-3.5 w-3.5 text-sky-300" />
              <span>我的作品</span>
            </Link>
            <button
              type="button"
              data-testid="community-submit-open-btn"
              onClick={() => openSubmitModal()}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-[#06080F] shadow-[0_12px_32px_rgba(255,255,255,0.16)] transition hover:scale-[1.01] hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
              <span>分享我的作品</span>
            </button>
          </div>
        </section>

        {/* Filter Bar */}
        <section
          aria-label="作品筛选栏"
          className="mt-7 flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#0B0E17]/85 p-4 backdrop-blur-md lg:flex-row lg:items-center lg:justify-between"
        >
          {/* Category Filter */}
          <div
            role="tablist"
            aria-label="作品分类筛选"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          >
            {CATEGORY_FILTERS.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={cn(
                    "shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all",
                    active
                      ? "border border-white/18 bg-white/[0.12] text-white"
                      : "border border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
                  )}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Sharing Mode Filter */}
          <div
            role="tablist"
            aria-label="开放方式筛选"
            className="flex items-center gap-1.5 overflow-x-auto border-t border-white/[0.07] pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4"
          >
            {LICENSE_FILTERS.map((lic) => {
              const active = licenseFilter === lic.id;
              return (
                <button
                  key={lic.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setLicenseFilter(lic.id)}
                  className={cn(
                    "shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition-all",
                    active
                      ? "border border-cyan-400/35 bg-cyan-400/15 text-cyan-100"
                      : "border border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
                  )}
                >
                  {lic.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Community Works Gallery Grid */}
        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-[430px] animate-pulse rounded-3xl border border-white/10 bg-white/[0.03]"
              />
            ))}
          </div>
        ) : filteredWorks.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-20 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/12 bg-white/[0.05] text-slate-300">
              <Layers className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-white">
              当前筛选下暂无作品
            </h2>
            <p className="mt-1.5 max-w-md text-xs text-slate-400">
              你可以切换其他分类或开放方式，或者率先分享你的创意动效作品。
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter("all");
                  setLicenseFilter("all");
                }}
                className="rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-medium text-white transition hover:bg-white/10"
              >
                查看全部作品
              </button>
              <button
                type="button"
                onClick={() => openSubmitModal()}
                className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#06080F] transition hover:bg-slate-100"
              >
                + 分享我的作品
              </button>
            </div>
          </div>
        ) : (
          <div
            data-testid="community-works-grid"
            className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2"
          >
            {filteredWorks.map((work) => {
              const licenseMeta = COMMUNITY_LICENSE_META[work.license];
              const safeAuthorUrl = sanitizeHttpUrl(work.authorUrl);
              const canRemix = isWorkRemixable(work);
              const coverSrc = resolveCoverSrc(work.coverImage);

              return (
                <article
                  key={work.id}
                  data-testid="community-work-card"
                  className="group flex flex-col overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0B0E17]/95 shadow-[0_20px_60px_rgba(0,0,0,0.42)] transition-all duration-300 hover:-translate-y-1 hover:border-white/22"
                >
                  {/* Editorial Cover Showcase */}
                  <div
                    onClick={() => {
                      setPreviewViewport("desktop");
                      setPreviewWork(work);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setPreviewViewport("desktop");
                        setPreviewWork(work);
                      }
                    }}
                    className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden border-b border-white/[0.08] bg-[#070911]"
                  >
                    {coverSrc ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={coverSrc}
                        alt={work.title}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full flex-col justify-end p-6"
                        style={{
                          background:
                            "radial-gradient(circle at 78% 22%, rgba(56,189,248,0.28), transparent 55%), radial-gradient(circle at 22% 80%, rgba(167,139,250,0.22), transparent 58%), linear-gradient(135deg, #090C16 0%, #111827 100%)",
                        }}
                      >
                        <div className="line-clamp-2 text-lg font-semibold tracking-tight text-white">
                          {work.title}
                        </div>
                      </div>
                    )}

                    {/* Subtle Gradient Scrim */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E17]/90 via-transparent to-black/35"
                    />

                    {/* Top Left Clean Status Pill + Category Tag */}
                    <div className="absolute top-3.5 left-3.5 flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-md",
                          licenseMeta.badgeClass
                        )}
                      >
                        {licenseMeta.label}
                      </span>
                      <span className="rounded-full border border-white/15 bg-black/55 px-2.5 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-md">
                        {work.category}
                      </span>
                    </div>

                    {/* Top Right Local Draft Tag */}
                    {work.isLocalDraft && (
                      <div className="absolute top-3.5 right-3.5 rounded-full border border-sky-400/35 bg-sky-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-sky-100 backdrop-blur-md">
                        我的分享
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    {/* Title + Discreet Security Tooltip Icon */}
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-base font-semibold tracking-tight text-white line-clamp-1 sm:text-lg">
                        {work.title}
                      </h2>
                      {work.audit.passed && (
                        <span
                          title="已通过安全隔离检测"
                          aria-label="已通过安全隔离检测"
                          className="mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-500/10 p-1 text-emerald-300/90"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>

                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-400 sm:text-[13px]">
                      {work.summary}
                    </p>

                    {/* Creator Row */}
                    <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-xs">
                      <div className="flex min-w-0 items-center gap-1.5 text-slate-300">
                        <User className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                        {safeAuthorUrl ? (
                          <a
                            href={safeAuthorUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-slate-100 underline decoration-white/25 underline-offset-4 transition hover:text-sky-300 hover:decoration-sky-300"
                          >
                            <span className="truncate">{work.authorName}</span>
                            <ExternalLink className="h-3 w-3 shrink-0 opacity-75" />
                          </a>
                        ) : (
                          <span className="truncate font-medium text-slate-200">
                            {work.authorName}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-slate-500">
                        {formatDate(work.createdAt)}
                      </span>
                    </div>

                    {/* Primary Action Buttons: 2 buttons for remixable works, 1 full-width button for view-only */}
                    <div
                      className={cn(
                        "mt-4 grid gap-2.5",
                        canRemix ? "grid-cols-2" : "grid-cols-1"
                      )}
                    >
                      <button
                        type="button"
                        data-testid="community-preview-btn"
                        onClick={() => {
                          setPreviewViewport("desktop");
                          setPreviewWork(work);
                        }}
                        className={cn(
                          "inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition",
                          canRemix
                            ? "border border-white/15 bg-white/[0.06] text-white hover:border-white/30 hover:bg-white/[0.12]"
                            : "bg-white text-[#06080F] hover:bg-slate-100"
                        )}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>在线预览</span>
                      </button>

                      {canRemix && (
                        <button
                          type="button"
                          data-testid="community-remix-btn"
                          disabled={remixingId === work.id}
                          onClick={() => void handleRemixWork(work)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#06080F] shadow-[0_8px_24px_rgba(255,255,255,0.14)] transition hover:bg-slate-100 disabled:opacity-60"
                        >
                          <Wand2 className="h-3.5 w-3.5" />
                          <span>
                            {remixingId === work.id ? "准备中…" : "做同款"}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Local Submission Actions */}
                    {work.isLocalDraft && (
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
                        <button
                          type="button"
                          onClick={() => handleDownloadSubmissionJson(work)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium text-sky-300 transition hover:bg-sky-400/10 hover:text-sky-200"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>导出分享包</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteLocalWork(work)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-rose-300/85 transition hover:bg-rose-500/15 hover:text-rose-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>删除</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Fullscreen Live Interactive Preview Modal */}
      <AnimatePresence>
        {previewWork && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            data-testid="community-sandbox-modal"
            className="fixed inset-0 z-50 flex flex-col bg-[#05070C]/95 backdrop-blur-xl"
          >
            {/* Preview Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0A0D16]/95 px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-sm font-semibold text-white">
                      {previewWork.title}
                    </h2>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                        COMMUNITY_LICENSE_META[previewWork.license].badgeClass
                      )}
                    >
                      {COMMUNITY_LICENSE_META[previewWork.license].label}
                    </span>
                    <span
                      title="已通过安全隔离检测"
                      aria-label="已通过安全隔离检测"
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/12 text-emerald-300"
                    >
                      <ShieldCheck className="h-3 w-3" />
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    创作者：{previewWork.authorName} · {previewWork.category}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Desktop / Mobile Viewport Toggle */}
                <div
                  role="group"
                  aria-label="预览视口切换"
                  className="inline-flex items-center rounded-xl border border-white/12 bg-white/[0.04] p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewViewport("desktop")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                      previewViewport === "desktop"
                        ? "bg-white text-[#06080F]"
                        : "text-slate-300 hover:text-white"
                    )}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">桌面</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport("mobile")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                      previewViewport === "mobile"
                        ? "bg-white text-[#06080F]"
                        : "text-slate-300 hover:text-white"
                    )}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">手机</span>
                  </button>
                </div>

                {isWorkRemixable(previewWork) && (
                  <button
                    type="button"
                    disabled={remixingId === previewWork.id}
                    onClick={() => void handleRemixWork(previewWork)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#06080F] transition hover:bg-slate-100 disabled:opacity-60"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>
                      {remixingId === previewWork.id
                        ? "准备中…"
                        : "做同款（进入白板编辑）"}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setPreviewWork(null)}
                  aria-label="关闭预览"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/14 bg-white/[0.06] text-slate-200 transition hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Strictly Isolated Interactive Preview Canvas */}
            <div className="flex flex-1 items-center justify-center overflow-auto p-3 sm:p-5">
              <div
                className={cn(
                  "relative h-full overflow-hidden rounded-2xl border border-white/14 bg-[#070911] shadow-[0_24px_80px_rgba(0,0,0,0.65)] transition-all duration-300",
                  previewViewport === "mobile"
                    ? "w-[390px] max-w-full"
                    : "w-full"
                )}
              >
                <iframe
                  key={`${previewWork.id}-${previewViewport}`}
                  title={`作品预览：${previewWork.title}`}
                  sandbox="allow-scripts"
                  referrerPolicy="no-referrer"
                  srcDoc={previewSrcDoc}
                  className="h-full w-full border-0 bg-[#070911]"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Friendly Share Modal */}
      <AnimatePresence>
        {submitOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setSubmitOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="分享我的作品到灵感广场"
              data-testid="community-submit-modal"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/14 bg-[#0B0E17]/98 p-6 text-slate-100 shadow-[0_28px_90px_rgba(0,0,0,0.72)]"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-cyan-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>灵感广场 · 分享作品</span>
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-white">
                    {submittedRecord
                      ? "作品已发布到灵感广场"
                      : "分享我的作品到灵感广场"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmitOpen(false)}
                  aria-label="关闭分享窗口"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-slate-400 transition hover:bg-white/12 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {submittedRecord ? (
                /* Post-Share Success View */
                <div className="mt-5 space-y-5">
                  <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                      <div>
                        <div className="text-sm font-semibold text-white">
                          「{submittedRecord.title}」已发布到灵感广场！
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          作品已通过安全检测（{submittedRecord.audit.score}/100 分，
                          {submittedRecord.audit.sizeKb} KB）并立即出现在广场中。如需提交全站精选展示，可下载作品分享包并提交收录申请。
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      data-testid="community-download-json-btn"
                      onClick={() =>
                        handleDownloadSubmissionJson(submittedRecord)
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-2xl border border-sky-400/35 bg-sky-400/15 px-4 py-3 text-xs font-semibold text-sky-100 transition hover:bg-sky-400/25"
                    >
                      <Download className="h-4 w-4" />
                      <span>1. 下载作品分享包 (.json)</span>
                    </button>

                    <a
                      href={buildGithubSubmissionUrl(submittedRecord)}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="community-github-review-link"
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-xs font-semibold text-[#06080F] transition hover:bg-slate-100"
                    >
                      <GitPullRequest className="h-4 w-4" />
                      <span>2. 提交全站精选收录</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitOpen(false);
                        setPreviewViewport("desktop");
                        setPreviewWork(submittedRecord);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-medium text-white transition hover:bg-white/10"
                    >
                      <Eye className="h-3.5 w-3.5 text-cyan-300" />
                      <span>立即在线预览</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSubmitOpen(false)}
                      className="rounded-xl bg-white/12 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                    >
                      返回灵感广场
                    </button>
                  </div>
                </div>
              ) : (
                /* Share Form */
                <form onSubmit={handleSubmitWork} className="mt-5 space-y-5">
                  {/* 2 Modes Switcher */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setSubmitMode("whiteboard-project")}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border p-3.5 text-left transition",
                        submitMode === "whiteboard-project"
                          ? "border-sky-400/50 bg-sky-400/12 text-white"
                          : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200"
                      )}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-black/30 text-sky-300">
                        <FolderKanban className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold">
                          从我的作品选择
                        </div>
                        <div className="mt-0.5 text-[11px] opacity-75">
                          可开放给大家在线体验与做同款
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSubmitMode("standalone-html")}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border p-3.5 text-left transition",
                        submitMode === "standalone-html"
                          ? "border-cyan-400/50 bg-cyan-400/12 text-white"
                          : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200"
                      )}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-black/30 text-cyan-300">
                        <FileCode2 className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold">
                          上传网页文件 (.html)
                        </div>
                        <div className="mt-0.5 text-[11px] opacity-75">
                          自动检测页面安全性与手机适配
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Mode-specific Source Picker */}
                  {submitMode === "whiteboard-project" ? (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
                      <label
                        htmlFor="community-project-select"
                        className="block text-xs font-medium text-slate-200"
                      >
                        选择已保存的作品
                      </label>
                      {savedProjects.length > 0 ? (
                        <>
                          <select
                            id="community-project-select"
                            data-testid="community-project-select"
                            value={selectedProjectId}
                            onChange={(e) =>
                              handleProjectDropdownChange(e.target.value)
                            }
                            className="mt-2 w-full rounded-xl border border-white/15 bg-[#070911] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-400"
                          >
                            {savedProjects.map((proj) => (
                              <option key={proj.id} value={proj.id}>
                                {proj.title}（{proj.editCount} 处自定义修改）
                              </option>
                            ))}
                          </select>
                          <div className="mt-2.5 flex items-center gap-2 text-[11px] text-emerald-300">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>
                              发布后将自动生成可交互预览，并按你选择的开放方式向大家展示
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="mt-2 flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-white/15 bg-black/25 p-3.5 sm:flex-row sm:items-center">
                          <span className="text-xs text-slate-400">
                            本地还没有保存的作品。你可以先挑选模板创作，或切换到「上传网页文件 (.html)」。
                          </span>
                          <Link
                            href="/templates/liquid-ink-reveal/?edit=1"
                            className="shrink-0 rounded-lg bg-sky-400 px-3 py-1.5 text-[11px] font-semibold text-[#050811]"
                          >
                            去挑选模板
                          </Link>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
                      <input
                        ref={htmlFileInputRef}
                        type="file"
                        accept=".html,.htm,text/html"
                        data-testid="community-html-upload-input"
                        onChange={(e) => void handleHtmlFileUpload(e)}
                        className="hidden"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-xs font-medium text-slate-200">
                            上传单页网页文件（≤ 2048 KB）
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            系统会自动检测页面脚本安全性、体积与手机端适配
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => htmlFileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-400/12 px-3.5 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-400/22"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>
                            {uploadedFileName ? "重新选择 .html" : "选择 .html 文件"}
                          </span>
                        </button>
                      </div>

                      {/* Real-time Safety Check Card */}
                      {liveAudit && (
                        <div
                          data-testid="community-live-audit-panel"
                          className={cn(
                            "mt-3.5 rounded-xl border p-3.5 text-xs",
                            liveAudit.passed
                              ? "border-emerald-400/30 bg-emerald-500/10"
                              : "border-rose-400/35 bg-rose-500/10"
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 font-semibold">
                              {liveAudit.passed ? (
                                <>
                                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                                  <span className="text-emerald-200">
                                    已通过安全检测：{uploadedFileName}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="h-4 w-4 text-rose-400" />
                                  <span className="text-rose-200">
                                    暂未通过安全检测：{uploadedFileName}
                                  </span>
                                </>
                              )}
                            </div>
                            <span className="font-mono text-[11px] text-white/85">
                              {liveAudit.score} / 100 分
                            </span>
                          </div>

                          <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px]">
                            <div className="rounded-lg bg-black/30 px-2.5 py-1.5">
                              <span className="text-slate-400">文件体积：</span>
                              <span className="font-mono text-white">
                                {liveAudit.sizeKb} KB
                              </span>
                            </div>
                            <div className="rounded-lg bg-black/30 px-2.5 py-1.5">
                              <span className="text-slate-400">外部脚本：</span>
                              <span className="font-mono text-white">
                                {liveAudit.externalScriptCount} 个
                              </span>
                            </div>
                            <div className="rounded-lg bg-black/30 px-2.5 py-1.5">
                              <span className="text-slate-400">手机适配：</span>
                              <span className="text-white">
                                {liveAudit.hasViewportMeta ? "已适配" : "未配置"}
                              </span>
                            </div>
                          </div>

                          {liveAudit.warnings.length > 0 && (
                            <ul className="mt-2.5 space-y-1 text-[11px] text-amber-200/95">
                              {liveAudit.warnings.map((warn, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <span>•</span>
                                  <span>{warn}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Metadata Inputs */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="community-title"
                        className="block text-xs font-medium text-slate-200"
                      >
                        作品名称 <span className="text-rose-400">*</span>
                      </label>
                      <input
                        id="community-title"
                        type="text"
                        required
                        maxLength={60}
                        placeholder="例如：星海粒子互动名片"
                        value={formTitle}
                        onChange={(e) => setFormTitle(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-white/14 bg-[#070911] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-400"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="community-author"
                        className="block text-xs font-medium text-slate-200"
                      >
                        创作者署名 <span className="text-rose-400">*</span>
                      </label>
                      <input
                        id="community-author"
                        type="text"
                        required
                        maxLength={40}
                        placeholder="例如：林屿 · 视觉设计"
                        value={formAuthor}
                        onChange={(e) => setFormAuthor(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-white/14 bg-[#070911] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-400"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="community-author-url"
                        className="block text-xs font-medium text-slate-200"
                      >
                        个人主页链接（选填）
                      </label>
                      <input
                        id="community-author-url"
                        type="url"
                        placeholder="https://your-portfolio.com"
                        value={formAuthorUrl}
                        onChange={(e) => setFormAuthorUrl(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-white/14 bg-[#070911] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-400"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="community-category"
                        className="block text-xs font-medium text-slate-200"
                      >
                        作品分类
                      </label>
                      <select
                        id="community-category"
                        value={formCategory}
                        onChange={(e) =>
                          setFormCategory(
                            e.target
                              .value as (typeof SUBMISSION_CATEGORIES)[number]
                          )
                        }
                        className="mt-1.5 w-full rounded-xl border border-white/14 bg-[#070911] px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                      >
                        {SUBMISSION_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="community-summary"
                      className="block text-xs font-medium text-slate-200"
                    >
                      作品简介
                    </label>
                    <textarea
                      id="community-summary"
                      rows={2}
                      maxLength={220}
                      placeholder="简要介绍你的设计灵感、动效亮点或适用场景…"
                      value={formSummary}
                      onChange={(e) => setFormSummary(e.target.value)}
                      className="mt-1.5 w-full resize-none rounded-xl border border-white/14 bg-[#070911] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-400"
                    />
                  </div>

                  {/* Sharing Mode Radio Cards */}
                  <div>
                    <div className="text-xs font-medium text-slate-200">
                      开放方式 <span className="text-rose-400">*</span>
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {LICENSE_OPTIONS.map((licKey) => {
                        const meta = COMMUNITY_LICENSE_META[licKey];
                        const selected = formLicense === licKey;
                        return (
                          <label
                            key={licKey}
                            className={cn(
                              "flex cursor-pointer flex-col justify-between rounded-2xl border p-3 transition",
                              selected
                                ? "border-cyan-400/55 bg-cyan-400/12"
                                : "border-white/10 bg-white/[0.025] hover:border-white/22"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-white">
                                {meta.label}
                              </span>
                              <input
                                type="radio"
                                name="community-license"
                                value={licKey}
                                checked={selected}
                                onChange={() => setFormLicense(licKey)}
                                className="h-3.5 w-3.5 accent-cyan-400"
                              />
                            </div>
                            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                              {meta.description}
                            </p>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mandatory Originality Consent Checkbox */}
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] p-3.5 text-xs leading-relaxed text-slate-200">
                    <input
                      type="checkbox"
                      data-testid="community-consent-checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded accent-emerald-400"
                    />
                    <span>
                      本人确认该作品为原创或已获合法授权，不含侵权字体、图片或商标，并同意在灵感广场公开展示
                    </span>
                  </label>

                  {/* Submit Actions */}
                  <div className="flex items-center justify-end gap-2.5 border-t border-white/10 pt-4">
                    <button
                      type="button"
                      onClick={() => setSubmitOpen(false)}
                      className="rounded-xl border border-white/14 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      data-testid="community-submit-confirm-btn"
                      disabled={!canSubmit}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold transition",
                        canSubmit
                          ? "bg-white text-[#06080F] hover:bg-slate-100"
                          : "cursor-not-allowed bg-white/15 text-slate-500"
                      )}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{submitting ? "正在发布…" : "发布到灵感广场"}</span>
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function CommunityPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#06080F] text-white">
          <SiteNavbar />
          <div className="mx-auto max-w-6xl px-4 pt-32 sm:px-6">
            <div className="h-10 w-56 animate-pulse rounded-xl bg-white/[0.06]" />
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-[430px] animate-pulse rounded-3xl border border-white/10 bg-white/[0.03]"
                />
              ))}
            </div>
          </div>
        </div>
      }
    >
      <CommunityPageContent />
    </Suspense>
  );
}
