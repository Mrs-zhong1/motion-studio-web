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
  Code2,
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
  X,
} from "lucide-react";
import { SiteNavbar } from "@/components/studio/SiteNavbar";
import {
  auditHtmlSecurity,
  buildCommunitySubmissionJson,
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
import { cn } from "@/lib/utils";

type CategoryFilterId =
  | "all"
  | "个人名片"
  | "品牌视觉"
  | "实验交互"
  | "桌面系统";

type LicenseFilterId = "all" | CommunityLicense;

const CATEGORY_FILTERS: { id: CategoryFilterId; label: string }[] = [
  { id: "all", label: "全部作品" },
  { id: "个人名片", label: "个人名片" },
  { id: "品牌视觉", label: "品牌视觉" },
  { id: "实验交互", label: "实验交互" },
  { id: "桌面系统", label: "桌面系统" },
];

const SUBMISSION_CATEGORIES = [
  "个人名片",
  "品牌视觉",
  "实验交互",
  "桌面系统",
] as const;

const LICENSE_FILTERS: { id: LicenseFilterId; label: string }[] = [
  { id: "all", label: "全部许可" },
  { id: "remix-attribution", label: "允许白板二创" },
  { id: "commercial-open", label: "允许二创与商用" },
  { id: "preview-only", label: "仅预览展示" },
];

const LICENSE_META: Record<
  CommunityLicense,
  {
    label: string;
    radioTitle: string;
    radioDesc: string;
    badgeClass: string;
  }
> = {
  "preview-only": {
    label: "仅预览展示",
    radioTitle: "仅限预览展示",
    radioDesc:
      "访客可在安全沙箱中全屏体验作品并查看署名，不开放白板二创或商业使用。",
    badgeClass:
      "border-amber-400/30 bg-amber-400/12 text-amber-200",
  },
  "remix-attribution": {
    label: "允许白板二创",
    radioTitle: "署名允许白板二创",
    radioDesc:
      "允许社区创作者保留原作者署名，并在 Motion Studio 白板中二次创作与学习。",
    badgeClass:
      "border-cyan-400/30 bg-cyan-400/12 text-cyan-200",
  },
  "commercial-open": {
    label: "允许二创与商用",
    radioTitle: "开放二创与商用",
    radioDesc:
      "允许社区创作者保留署名进行白板二创，并可用于个人或商业项目发布。",
    badgeClass:
      "border-emerald-400/30 bg-emerald-400/12 text-emerald-200",
  },
};

const GITHUB_REPO_NEW_ISSUE_BASE =
  "https://github.com/Mrs-zhong1/motion-studio-web/issues/new";

function matchesCategoryFilter(
  workCategory: string,
  filter: CategoryFilterId
): boolean {
  if (filter === "all") return true;
  if (workCategory === filter) return true;
  if (filter === "个人名片") {
    return workCategory === "作品集" || workCategory === "个人作品集";
  }
  if (filter === "品牌视觉") {
    return workCategory === "东方美学" || workCategory === "产品发布";
  }
  if (filter === "实验交互") {
    return workCategory === "创意展示" || workCategory === "3D交互";
  }
  if (filter === "桌面系统") {
    return workCategory === "Web OS";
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
  const licenseInfo = LICENSE_META[record.license];
  const issueTitle = `[作品投稿] ${record.title} — ${record.authorName}`;
  const bodyLines = [
    "### Motion Studio 创作者共创广场投稿审核单",
    "",
    `- **作品名称**：${record.title}`,
    `- **作者署名**：${record.authorName}`,
    record.authorUrl ? `- **作者主页**：${record.authorUrl}` : null,
    `- **作品分类**：${record.category}`,
    `- **投稿类型**：${record.submissionType === "whiteboard-project" ? "白板工程" : "独立 HTML"}`,
    record.templateId ? `- **底层模板**：\`${record.templateId}\`` : null,
    `- **授权协议**：${licenseInfo.radioTitle} (\`${record.license}\`)`,
    `- **安全沙箱校验**：${record.audit.passed ? "通过" : "待复核"}（${record.audit.score}/100 分，${record.audit.sizeKb} KB）`,
    "",
    "### 作品简介",
    record.summary || "（暂无简介）",
    "",
    "### 审核附件说明",
    "请将刚才下载的 `.community-submission.json` 标准化投稿审核包拖拽上传至此 Issue 评论区，审核通过后将同步上线至广场向所有访客展示。",
    "",
    "### 版权声明确认",
    "- [x] 本人确认该作品为原创或已获合法授权，不含侵权字体/图片/商标，并许可 Motion Studio 按上述协议公开展示。",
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

  // Fullscreen Sandbox Preview Modal
  const [previewWork, setPreviewWork] = useState<CommunityWorkRecord | null>(
    null
  );
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">(
    "desktop"
  );

  // Submission Modal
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
    useState<(typeof SUBMISSION_CATEGORIES)[number]>("实验交互");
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
      notify("读取 HTML 文件失败，请检查文件编码后重试");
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
      notify("作者主页链接需以 https:// 或 http:// 开头");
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
            ? "由 Motion Studio 交互白板创作并投稿展示的作品。"
            : "创作者独立制作的交互网页单页作品。"),
        authorName: formAuthor.trim(),
        authorUrl: cleanUrl ? sanitizeHttpUrl(cleanUrl) ?? undefined : undefined,
        category: formCategory,
        license: formLicense,
        submissionType: submitMode,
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
      notify(`作品「${saved.title}」已上线至本地广场，可导出审核包提交全站收录`);
    } catch {
      notify("投稿保存失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemixWork = async (work: CommunityWorkRecord) => {
    if (
      work.license === "preview-only" ||
      work.submissionType !== "whiteboard-project" ||
      !work.templateId ||
      !work.projectSnapshot
    ) {
      return;
    }

    setRemixingId(work.id);
    try {
      const now = Date.now();
      const newId = createProjectId();
      await saveProjectRecord({
        id: newId,
        title: `${work.title}（二创）`,
        templateId: work.templateId,
        createdAt: now,
        updatedAt: now,
        previewImage: work.coverImage,
        editCount: 0,
        snapshot: work.projectSnapshot,
      });
      notify(`已保存二创副本，正在打开「${work.title}」白板…`);
      router.push(
        `/templates/${work.templateId}?project=${encodeURIComponent(newId)}&edit=1`
      );
    } catch {
      setRemixingId(null);
      notify("创建二创副本失败，请重试");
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
    notify(`已导出审核包 ${slug}.community-submission.json`);
  };

  const handleDeleteLocalWork = async (work: CommunityWorkRecord) => {
    const ok = await deleteCommunityWork(work.id);
    if (ok) {
      await refreshData();
      if (previewWork?.id === work.id) setPreviewWork(null);
      notify(`已删除本地投稿「${work.title}」`);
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
              <span>Creator Community Showcase · 安全沙箱隔离展示</span>
            </div>
            <h1 className="mt-3.5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              创作者共创广场
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
              浏览经作者许可公开的优秀交互网页作品，支持安全沙箱实时预览、署名白板二创或投稿展示你的作品
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:border-white/28 hover:bg-white/[0.09] hover:text-white"
            >
              <FolderKanban className="h-3.5 w-3.5 text-sky-300" />
              <span>从我的作品投稿</span>
            </Link>
            <button
              type="button"
              data-testid="community-submit-open-btn"
              onClick={() => openSubmitModal()}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-[#06080F] shadow-[0_12px_32px_rgba(255,255,255,0.16)] transition hover:scale-[1.01] hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
              <span>投稿我的作品</span>
            </button>
          </div>
        </section>

        {/* Filter & License Bar */}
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

          {/* License Filter */}
          <div
            role="tablist"
            aria-label="授权许可筛选"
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

        {/* Community Works Grid */}
        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-96 animate-pulse rounded-3xl border border-white/10 bg-white/[0.03]"
              />
            ))}
          </div>
        ) : filteredWorks.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-20 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/12 bg-white/[0.05] text-slate-300">
              <Layers className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-white">
              当前筛选条件下暂无匹配作品
            </h2>
            <p className="mt-1.5 max-w-md text-xs text-slate-400">
              你可以切换分类或授权协议筛选，或者率先投稿属于你的交互网页作品。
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
                重置筛选
              </button>
              <button
                type="button"
                onClick={() => openSubmitModal()}
                className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#06080F] transition hover:bg-slate-100"
              >
                + 投稿我的作品
              </button>
            </div>
          </div>
        ) : (
          <div
            data-testid="community-works-grid"
            className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {filteredWorks.map((work) => {
              const licenseMeta = LICENSE_META[work.license];
              const safeAuthorUrl = sanitizeHttpUrl(work.authorUrl);
              const canRemix =
                work.license !== "preview-only" &&
                work.submissionType === "whiteboard-project" &&
                Boolean(work.templateId && work.projectSnapshot);

              return (
                <article
                  key={work.id}
                  data-testid="community-work-card"
                  className="group flex flex-col overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0B0E17]/95 shadow-[0_20px_60px_rgba(0,0,0,0.42)] transition-all duration-300 hover:-translate-y-1 hover:border-white/22"
                >
                  {/* Cover Preview */}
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
                    className="relative h-48 w-full cursor-pointer overflow-hidden border-b border-white/[0.08] bg-[#070911]"
                  >
                    {work.coverImage ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={work.coverImage}
                        alt={work.title}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full flex-col justify-end p-5"
                        style={{
                          background:
                            "radial-gradient(circle at 78% 22%, rgba(56,189,248,0.28), transparent 55%), radial-gradient(circle at 22% 80%, rgba(167,139,250,0.22), transparent 58%), linear-gradient(135deg, #090C16 0%, #111827 100%)",
                        }}
                      >
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-sky-300/80">
                          {work.submissionType === "whiteboard-project"
                            ? "WHITEBOARD PROJECT"
                            : "STANDALONE HTML"}
                        </span>
                        <div className="mt-1.5 line-clamp-2 text-lg font-semibold tracking-tight text-white">
                          {work.title}
                        </div>
                      </div>
                    )}

                    {/* Gradient Scrim */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E17] via-transparent to-black/30"
                    />

                    {/* Top Left Category & Type Pill */}
                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-md">
                        {work.category}
                      </span>
                      <span className="rounded-full border border-white/12 bg-black/60 px-2 py-0.5 font-mono text-[10px] text-slate-300 backdrop-blur-md">
                        {work.submissionType === "whiteboard-project"
                          ? "白板工程"
                          : "独立 HTML"}
                      </span>
                    </div>

                    {/* Top Right Local Draft Pill */}
                    {work.isLocalDraft && (
                      <div className="absolute top-3 right-3 rounded-full border border-sky-400/35 bg-sky-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-sky-200 backdrop-blur-md">
                        我的本地投稿
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col p-5">
                    {/* Badges Row: License + Security Audit */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                          licenseMeta.badgeClass
                        )}
                      >
                        {licenseMeta.label}
                      </span>

                      {work.audit.passed ? (
                        <span
                          title={`安全审计 ${work.audit.score}/100 分 · 体积 ${work.audit.sizeKb} KB`}
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
                        >
                          <ShieldCheck className="h-3 w-3" />
                          <span>✓ 安全沙箱已校验</span>
                        </span>
                      ) : (
                        <span
                          title={work.audit.warnings.join("；")}
                          className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/12 px-2.5 py-0.5 text-[11px] font-medium text-rose-200"
                        >
                          <AlertTriangle className="h-3 w-3" />
                          <span>安全提示 ({work.audit.score}分)</span>
                        </span>
                      )}
                    </div>

                    {/* Title & Summary */}
                    <h2 className="mt-3 text-base font-semibold tracking-tight text-white line-clamp-1">
                      {work.title}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {work.summary}
                    </p>

                    {/* Author Attribution Badge */}
                    <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-xs">
                      <div className="flex min-w-0 items-center gap-1.5 text-slate-300">
                        <User className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                        {safeAuthorUrl ? (
                          <a
                            href={safeAuthorUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-slate-100 underline decoration-white/25 underline-offset-4 transition hover:text-sky-300 hover:decoration-sky-300"
                          >
                            <span className="truncate">
                              作者：{work.authorName}
                            </span>
                            <ExternalLink className="h-3 w-3 shrink-0 opacity-75" />
                          </a>
                        ) : (
                          <span className="truncate font-medium text-slate-200">
                            作者：{work.authorName}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-slate-500">
                        {formatDate(work.createdAt)}
                      </span>
                    </div>

                    {/* Primary Action Buttons */}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-testid="community-preview-btn"
                        onClick={() => {
                          setPreviewViewport("desktop");
                          setPreviewWork(work);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2.5 text-xs font-semibold text-[#06080F] transition hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>全屏沙箱预览</span>
                      </button>

                      <button
                        type="button"
                        data-testid="community-remix-btn"
                        disabled={!canRemix || remixingId === work.id}
                        title={
                          canRemix
                            ? "复制为我的作品并在交互白板中二创"
                            : work.license === "preview-only"
                            ? "作者设置了「仅预览展示」协议，暂不开放二创"
                            : "外部独立 HTML 作品仅支持沙箱预览"
                        }
                        onClick={() => void handleRemixWork(work)}
                        className={cn(
                          "inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition",
                          canRemix
                            ? "border-cyan-400/35 bg-cyan-400/14 text-cyan-100 hover:border-cyan-300/60 hover:bg-cyan-400/22"
                            : "cursor-not-allowed border-white/[0.07] bg-white/[0.02] text-slate-500"
                        )}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>
                          {remixingId === work.id ? "创建副本中…" : "✨ 白板二创"}
                        </span>
                      </button>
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
                          <span>导出投稿审核包</span>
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

      {/* Fullscreen Sandboxed Preview Modal */}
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
                        LICENSE_META[previewWork.license].badgeClass
                      )}
                    >
                      {LICENSE_META[previewWork.license].label}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                      <ShieldCheck className="h-3 w-3" />
                      <span>
                        沙箱隔离运行 · {previewWork.audit.score}分
                      </span>
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    作者：{previewWork.authorName} · 严苛沙箱模式（禁止读取 Cookie 与本地存储）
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

                {previewWork.license !== "preview-only" &&
                  previewWork.submissionType === "whiteboard-project" &&
                  previewWork.templateId &&
                  previewWork.projectSnapshot && (
                    <button
                      type="button"
                      onClick={() => void handleRemixWork(previewWork)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-400/15 px-3.5 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-400/25"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>✨ 白板二创</span>
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => setPreviewWork(null)}
                  aria-label="关闭沙箱预览"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/14 bg-white/[0.06] text-slate-200 transition hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Strictly Sandboxed iframe Canvas */}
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
                  title={`安全沙箱预览：${previewWork.title}`}
                  sandbox="allow-scripts"
                  srcDoc={previewSrcDoc}
                  className="h-full w-full border-0 bg-[#070911]"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Submission Modal */}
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
              aria-label="投稿作品至创作者共创广场"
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
                    <span>Motion Studio 创作者投稿通道</span>
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-white">
                    {submittedRecord ? "投稿已生效 · 可提交全站策展审核" : "投稿我的交互作品"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmitOpen(false)}
                  aria-label="关闭投稿窗口"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-slate-400 transition hover:bg-white/12 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {submittedRecord ? (
                /* Post-Submit Success & Curator Submission View */
                <div className="mt-5 space-y-5">
                  <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                      <div>
                        <div className="text-sm font-semibold text-white">
                          「{submittedRecord.title}」已发布至当前广场！
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          作品已通过安全沙箱审计（{submittedRecord.audit.score}/100 分，{submittedRecord.audit.sizeKb} KB）并实时展示在你的广场列表中。如需面向所有访客全站公开展示，请下载标准化投稿审核包并提交 GitHub 策展审核单。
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
                      <span>1. 下载标准化投稿审核包 (.json)</span>
                    </button>

                    <a
                      href={buildGithubSubmissionUrl(submittedRecord)}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="community-github-review-link"
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-xs font-semibold text-[#06080F] transition hover:bg-slate-100"
                    >
                      <GitPullRequest className="h-4 w-4" />
                      <span>2. 前往 GitHub 提交策展审核</span>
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
                      <span>立即全屏沙箱预览</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSubmitOpen(false)}
                      className="rounded-xl bg-white/12 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                    >
                      返回创作者广场
                    </button>
                  </div>
                </div>
              ) : (
                /* Submission Form */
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
                          从「我的作品」选择白板工程
                        </div>
                        <div className="mt-0.5 text-[11px] opacity-75">
                          支持署名白板二创与预览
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
                          上传外部独立 HTML 文件 (.html)
                        </div>
                        <div className="mt-0.5 text-[11px] opacity-75">
                          实时安全沙箱扫描与体积校验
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
                        选择已保存的白板工程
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
                                {proj.title}（{proj.templateId} · {proj.editCount} 处修改）
                              </option>
                            ))}
                          </select>
                          <div className="mt-2.5 flex items-center gap-2 text-[11px] text-emerald-300">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>
                              白板工程将自动生成独立沙箱预览，并按你选择的协议开放白板二创
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="mt-2 flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-white/15 bg-black/25 p-3.5 sm:flex-row sm:items-center">
                          <span className="text-xs text-slate-400">
                            本地暂未保存白板作品。你可以先去创作保存，或切换到「上传外部独立 HTML 文件」。
                          </span>
                          <Link
                            href="/templates/particle-morph?edit=1"
                            className="shrink-0 rounded-lg bg-sky-400 px-3 py-1.5 text-[11px] font-semibold text-[#050811]"
                          >
                            去白板创作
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
                            上传独立单页 HTML 文件（≤ 2048 KB）
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            系统将实时检测外部脚本白名单、防跳出沙箱、Cookie 访问与移动端视口标签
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

                      {/* Real-time Security Audit Card */}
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
                                    ✓ 安全沙箱实时校验通过：{uploadedFileName}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="h-4 w-4 text-rose-400" />
                                  <span className="text-rose-200">
                                    未通过安全校验（不可提交）：{uploadedFileName}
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
                              <span className="text-slate-400">视口标签：</span>
                              <span className="text-white">
                                {liveAudit.hasViewportMeta ? "已配置" : "缺失"}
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
                        作者署名 <span className="text-rose-400">*</span>
                      </label>
                      <input
                        id="community-author"
                        type="text"
                        required
                        maxLength={40}
                        placeholder="例如：林屿设计研究室"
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
                        作者主页链接（选填）
                      </label>
                      <input
                        id="community-author-url"
                        type="url"
                        placeholder="https://github.com/your-handle"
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
                        分类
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

                  {/* 3-Tier Author License Radio Cards */}
                  <div>
                    <div className="text-xs font-medium text-slate-200">
                      作者授权许可协议 <span className="text-rose-400">*</span>
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {(
                        [
                          "preview-only",
                          "remix-attribution",
                          "commercial-open",
                        ] as CommunityLicense[]
                      ).map((licKey) => {
                        const meta = LICENSE_META[licKey];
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
                                {meta.radioTitle}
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
                              {meta.radioDesc}
                            </p>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mandatory Copyright Compliance Consent Checkbox */}
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] p-3.5 text-xs leading-relaxed text-slate-200">
                    <input
                      type="checkbox"
                      data-testid="community-consent-checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded accent-emerald-400"
                    />
                    <span>
                      本人确认该作品为原创或已获合法授权，不含侵权字体/图片/商标，并许可 Motion Studio 按上述协议公开展示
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
                      <Code2 className="h-3.5 w-3.5" />
                      <span>{submitting ? "正在校验并投稿…" : "确认投稿并上线预览"}</span>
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
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-96 animate-pulse rounded-3xl border border-white/10 bg-white/[0.03]"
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
