"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Clock,
  FolderKanban,
  Info,
  LayoutGrid,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { MotionComponentMeta, TemplateId } from "@/lib/motion";
import {
  listSavedProjects,
  type SavedProjectRecord,
} from "@/lib/whiteboard";
import { assetPath, cn } from "@/lib/utils";

export interface ApplyEffectModalProps {
  open: boolean;
  onClose: () => void;
  component: MotionComponentMeta | null;
  params: Record<string, unknown>;
  onConfirmBlankCanvas: () => void;
  onConfirmSavedProject: (project: SavedProjectRecord) => void;
  onConfirmOfficialTemplate: (templateId: TemplateId) => void;
}

type ApplyTab = "blank" | "projects" | "templates";

interface OfficialTemplateOption {
  id: TemplateId;
  title: string;
  subtitle: string;
  accent: string;
}

const FLAGSHIP_OFFICIAL_TEMPLATES: OfficialTemplateOption[] = [
  {
    id: "liquid-ink-reveal",
    title: "墨境香氛 · MÒ JÌNG",
    subtitle: "流体水墨与液态水银幕帘交互",
    accent: "#D4AF37",
  },
  {
    id: "scrollytelling-reel",
    title: "纪年影册 · CHRONICLE",
    subtitle: "电影剪辑时间轴四幕卷轴叙事",
    accent: "#E11D48",
  },
  {
    id: "globe-storyteller",
    title: "星球坐标 · ATLAS",
    subtitle: "3D 发光行星与全球城市飞跃聚焦",
    accent: "#38BDF8",
  },
  {
    id: "gravity-playground",
    title: "重力实验室 · GRAVITY LAB",
    subtitle: "2D 物理重力碰撞与反重力沙盒",
    accent: "#FF5E3A",
  },
  {
    id: "web-os-studio",
    title: "云端桌面 · AETHER OS",
    subtitle: "多窗口可拖拽 Web OS 创意工作室",
    accent: "#38BDF8",
  },
  {
    id: "scroll-explode",
    title: "精密解构 · AURA PRO",
    subtitle: "5 层硬件滚动 3D 透视爆炸拆解",
    accent: "#F97316",
  },
  {
    id: "particle-morph",
    title: "星尘实验室 · AETHER",
    subtitle: "GPU 粒子宇宙形变与磁力漩涡",
    accent: "#818CF8",
  },
  {
    id: "morph-studio-3d",
    title: "幻形工坊 · FORMA",
    subtitle: "3D 实时变装与 PBR 材质工坊",
    accent: "#F59E0B",
  },
  {
    id: "creator-persona",
    title: "林序 · 交互设计师",
    subtitle: "3D 全息个人名片与作品 Bento 墙",
    accent: "#A78BFA",
  },
  {
    id: "prism-optics",
    title: "棱镜视界 · PRISM",
    subtitle: "长虹玻璃折射与光学色散画廊",
    accent: "#38BDF8",
  },
  {
    id: "depth-tunnel",
    title: "时空回廊 · VORTEX",
    subtitle: "Z 轴三维纵深建筑透视展廊",
    accent: "#E2C7B5",
  },
  {
    id: "cinema-stage",
    title: "光影剧场 · LUMINA",
    subtitle: "电影级宽银幕视口扩张与倾斜画廊",
    accent: "#C9A86A",
  },
];

const CLASSIC_OFFICIAL_TEMPLATES: OfficialTemplateOption[] = [
  {
    id: "agency",
    title: "光影工坊",
    subtitle: "现代编排美学创意机构",
    accent: "#D94E28",
  },
  {
    id: "saas",
    title: "星枢 OS",
    subtitle: "暗曜现代 SaaS 交互产品站",
    accent: "#38BDF8",
  },
  {
    id: "product-3d",
    title: "声律实验室",
    subtitle: "工业级 3D 交互硬件发布站",
    accent: "#F97316",
  },
  {
    id: "editorial",
    title: "器物志",
    subtitle: "东方器物与文化特辑杂志",
    accent: "#8C5A3C",
  },
  {
    id: "architecture",
    title: "筑境空间",
    subtitle: "瑞士空间网格建筑事务所",
    accent: "#64748B",
  },
  {
    id: "cinematic",
    title: "暗房影业",
    subtitle: "2.39:1 宽银幕电影首映站",
    accent: "#EAB308",
  },
  {
    id: "fashion",
    title: "素序高定",
    subtitle: "极简画廊式高定时装屋",
    accent: "#E2C7B5",
  },
  {
    id: "gallery",
    title: "白盒美术馆",
    subtitle: "当代艺术瑞士策展画廊",
    accent: "#EC4899",
  },
];

const PROJECT_TEMPLATE_BADGE: Partial<
  Record<TemplateId, { name: string; color: string }>
> = {
  "blank-canvas": { name: "空白画布", color: "#38BDF8" },
  "liquid-ink-reveal": { name: "墨境香氛", color: "#D4AF37" },
  "scrollytelling-reel": { name: "纪年影册", color: "#E11D48" },
  "globe-storyteller": { name: "星球坐标", color: "#38BDF8" },
  "gravity-playground": { name: "重力实验室", color: "#FF5E3A" },
  "web-os-studio": { name: "云端桌面", color: "#38BDF8" },
  "scroll-explode": { name: "精密解构", color: "#F97316" },
  "particle-morph": { name: "星尘实验室", color: "#818CF8" },
  "morph-studio-3d": { name: "幻形工坊", color: "#F59E0B" },
  "creator-persona": { name: "个体引力", color: "#A78BFA" },
  "prism-optics": { name: "棱镜视界", color: "#38BDF8" },
  "depth-tunnel": { name: "时空回廊", color: "#E2C7B5" },
  "cinema-stage": { name: "光影剧场", color: "#C9A86A" },
  agency: { name: "光影工坊", color: "#D94E28" },
  saas: { name: "星枢 OS", color: "#38BDF8" },
  "product-3d": { name: "声律实验室", color: "#F97316" },
  editorial: { name: "器物志", color: "#8C5A3C" },
  architecture: { name: "筑境空间", color: "#64748B" },
  cinematic: { name: "暗房影业", color: "#EAB308" },
  fashion: { name: "素序高定", color: "#E2C7B5" },
  gallery: { name: "白盒美术馆", color: "#EC4899" },
};

function formatUpdatedAt(ts: number): string {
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

export function ApplyEffectModal({
  open,
  onClose,
  component,
  params,
  onConfirmBlankCanvas,
  onConfirmSavedProject,
  onConfirmOfficialTemplate,
}: ApplyEffectModalProps) {
  const [activeTab, setActiveTab] = useState<ApplyTab>("blank");
  const [projects, setProjects] = useState<SavedProjectRecord[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [templateQuery, setTemplateQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setProjectsLoading(true);
    listSavedProjects()
      .then((list) => {
        if (!cancelled) {
          setProjects(list);
          setProjectsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProjects([]);
          setProjectsLoading(false);
        }
      });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  const filteredFlagships = useMemo(() => {
    const q = templateQuery.trim().toLowerCase();
    if (!q) return FLAGSHIP_OFFICIAL_TEMPLATES;
    return FLAGSHIP_OFFICIAL_TEMPLATES.filter((t) =>
      `${t.title} ${t.subtitle} ${t.id}`.toLowerCase().includes(q)
    );
  }, [templateQuery]);

  const filteredClassics = useMemo(() => {
    const q = templateQuery.trim().toLowerCase();
    if (!q) return CLASSIC_OFFICIAL_TEMPLATES;
    return CLASSIC_OFFICIAL_TEMPLATES.filter((t) =>
      `${t.title} ${t.subtitle} ${t.id}`.toLowerCase().includes(q)
    );
  }, [templateQuery]);

  const tunedParamCount = Object.keys(params ?? {}).length;

  return (
    <AnimatePresence>
      {open && component && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-md"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="应用动效到白板"
            data-testid="apply-effect-modal"
            data-lenis-prevent
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/14 bg-[#0B0E16]/98 text-slate-100 shadow-[0_28px_90px_rgba(0,0,0,0.72)] backdrop-blur-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/12 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
                    <Sparkles className="h-3 w-3" />
                    <span>应用动效到白板</span>
                  </span>
                  <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-slate-300">
                    {component.nameZh}
                  </span>
                  {tunedParamCount > 0 && (
                    <span className="text-[11px] text-slate-400">
                      已携带 {tunedParamCount} 项当前参数
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-lg font-semibold tracking-tight text-white">
                  选择要挂载「{component.nameZh}」的画布或作品
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="关闭弹窗"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 3-Way Tab Bar */}
            <div className="border-b border-white/[0.07] bg-white/[0.015] px-6 py-3">
              <div
                role="tablist"
                aria-label="应用目标方式"
                className="grid grid-cols-3 gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "blank"}
                  data-testid="apply-tab-blank"
                  onClick={() => setActiveTab("blank")}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all",
                    activeTab === "blank"
                      ? "border-sky-400/45 bg-sky-400/16 text-white shadow-[0_0_24px_rgba(56,189,248,0.14)]"
                      : "border-white/[0.08] bg-white/[0.025] text-slate-400 hover:border-white/15 hover:text-slate-200"
                  )}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>新建空白画布</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "projects"}
                  data-testid="apply-tab-projects"
                  onClick={() => setActiveTab("projects")}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all",
                    activeTab === "projects"
                      ? "border-sky-400/45 bg-sky-400/16 text-white shadow-[0_0_24px_rgba(56,189,248,0.14)]"
                      : "border-white/[0.08] bg-white/[0.025] text-slate-400 hover:border-white/15 hover:text-slate-200"
                  )}
                >
                  <FolderKanban className="h-3.5 w-3.5" />
                  <span>应用到我的作品</span>
                  {projects.length > 0 && (
                    <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-sky-200">
                      {projects.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "templates"}
                  data-testid="apply-tab-templates"
                  onClick={() => setActiveTab("templates")}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all",
                    activeTab === "templates"
                      ? "border-sky-400/45 bg-sky-400/16 text-white shadow-[0_0_24px_rgba(56,189,248,0.14)]"
                      : "border-white/[0.08] bg-white/[0.025] text-slate-400 hover:border-white/15 hover:text-slate-200"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>套用到官方模板</span>
                </button>
              </div>
            </div>

            {/* Tab Content Body */}
            <div
              data-lenis-prevent
              className="flex-1 overflow-y-auto px-6 py-5"
            >
              {/* Tab 1: New Blank Canvas */}
              {activeTab === "blank" && (
                <div className="space-y-5">
                  <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#07090F]">
                    {/* Crisp Dark / Light Studio Canvas Preview */}
                    <div className="relative grid h-48 grid-cols-2 overflow-hidden border-b border-white/[0.08]">
                      {/* Dark Half */}
                      <div
                        className="relative flex flex-col justify-between bg-[#07090F] p-5"
                        style={{
                          backgroundImage:
                            "radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)",
                          backgroundSize: "20px 20px",
                        }}
                      >
                        <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-0.5 text-[10px] font-medium text-slate-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                          <span>深色画布</span>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-[#0D111C]/85 p-3 backdrop-blur-md">
                          <div className="text-xs font-semibold text-white">
                            {component.nameZh}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-sky-300">
                            {component.name}
                          </div>
                        </div>
                      </div>

                      {/* Light Half */}
                      <div
                        className="relative flex flex-col justify-between border-l border-white/10 bg-[#F5F3EE] p-5"
                        style={{
                          backgroundImage:
                            "radial-gradient(rgba(17,18,22,0.15) 1px, transparent 1px)",
                          backgroundSize: "20px 20px",
                        }}
                      >
                        <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-black/10 bg-black/[0.05] px-2.5 py-0.5 text-[10px] font-medium text-[#111216]">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          <span>浅色画布</span>
                        </div>
                        <div className="rounded-xl border border-black/10 bg-white/85 p-3 backdrop-blur-md">
                          <div className="text-xs font-semibold text-[#111216]">
                            自由排版 · 明暗可切换
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-600">
                            文字 / 图片 / 按钮 / WebGL 层
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">
                          空白自由画布 · Blank Canvas
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                          从零搭建，直接挂载该动效/着色器并在白板中自由排版
                        </p>
                      </div>

                      <button
                        type="button"
                        data-testid="apply-confirm-blank"
                        onClick={onConfirmBlankCanvas}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-indigo-400 px-5 py-2.5 text-xs font-semibold text-[#06080D] shadow-[0_8px_28px_rgba(56,189,248,0.28)] transition-all hover:brightness-110"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>立即创建空白画布并应用</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: My Saved Projects */}
              {activeTab === "projects" && (
                <div>
                  {projectsLoading ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {[0, 1].map((idx) => (
                        <div
                          key={idx}
                          className="h-24 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
                        />
                      ))}
                    </div>
                  ) : projects.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-12 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-400/10 text-sky-300">
                        <FolderKanban className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 text-sm font-semibold text-white">
                        还没有已保存的作品
                      </h3>
                      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-400">
                        你可以先新建空白画布，或者将当前动效套用到任意官方模板，在白板中点击保存后即可在「我的作品」中持续编辑。
                      </p>
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setActiveTab("blank")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2 text-xs font-semibold text-[#06080D] transition hover:bg-sky-300"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>新建空白画布</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab("templates")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-medium text-white transition hover:bg-white/10"
                        >
                          <LayoutGrid className="h-3.5 w-3.5" />
                          <span>套用到官方模板</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {projects.map((project) => {
                        const badge = PROJECT_TEMPLATE_BADGE[
                          project.templateId
                        ] ?? {
                          name: project.templateId,
                          color: "#38BDF8",
                        };
                        return (
                          <button
                            key={project.id}
                            type="button"
                            data-testid="apply-project-item"
                            onClick={() => onConfirmSavedProject(project)}
                            className="group flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition-all hover:border-sky-400/45 hover:bg-sky-400/[0.07]"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="truncate text-sm font-semibold text-white group-hover:text-sky-200">
                                  {project.title}
                                </div>
                                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/40 px-2 py-0.5 text-[10px] font-medium text-slate-200">
                                    <span
                                      className="h-1.5 w-1.5 rounded-full"
                                      style={{ backgroundColor: badge.color }}
                                    />
                                    <span>{badge.name}</span>
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                    <Clock className="h-3 w-3" />
                                    <span>{formatUpdatedAt(project.updatedAt)}</span>
                                  </span>
                                </div>
                              </div>
                              <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-300" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Apply to 20 Curated Official Templates */}
              {activeTab === "templates" && (
                <div className="space-y-4">
                  {/* Subtle isolation note + search bar */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.07] px-3 py-2 text-[11px] text-emerald-200/90">
                      <Info className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                      <span>以官方原版副本打开，不会修改官方模板库</span>
                    </div>

                    <div className="relative w-full sm:w-64 shrink-0">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={templateQuery}
                        onChange={(e) => setTemplateQuery(e.target.value)}
                        placeholder="搜索 20 套官方模板..."
                        aria-label="搜索官方模板"
                        className="w-full rounded-xl border border-white/12 bg-white/[0.04] py-2 pl-8 pr-7 text-xs text-white placeholder:text-slate-500 outline-none transition-colors focus:border-sky-400/55"
                      />
                      {templateQuery && (
                        <button
                          type="button"
                          onClick={() => setTemplateQuery("")}
                          aria-label="清空模板搜索"
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {filteredFlagships.length === 0 &&
                  filteredClassics.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.02] py-10 text-center text-xs text-slate-400">
                      未找到匹配「{templateQuery}」的官方模板
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {filteredFlagships.length > 0 && (
                        <div>
                          <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                            <span>12 款高阶沉浸旗舰</span>
                            <span className="font-mono text-slate-500">
                              {filteredFlagships.length} 款
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredFlagships.map((tpl) => (
                              <button
                                key={tpl.id}
                                type="button"
                                data-testid={`apply-template-${tpl.id}`}
                                onClick={() => onConfirmOfficialTemplate(tpl.id)}
                                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025] text-left transition-all hover:border-sky-400/45 hover:bg-sky-400/[0.07]"
                              >
                                <div
                                  className="relative h-24 w-full overflow-hidden border-b border-white/[0.06]"
                                  style={{
                                    background: `radial-gradient(circle at 80% 20%, ${tpl.accent}35, transparent 60%), #070A12`,
                                  }}
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={assetPath(`/assets/covers/${tpl.id}.jpg`)}
                                    alt={tpl.title}
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  />
                                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E16]/70 via-transparent to-transparent" />
                                </div>
                                <div className="flex items-center justify-between gap-2 p-3">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                                        style={{ backgroundColor: tpl.accent }}
                                      />
                                      <span className="truncate text-xs font-semibold text-white">
                                        {tpl.title}
                                      </span>
                                    </div>
                                    <div className="mt-0.5 truncate text-[10px] text-slate-400">
                                      {tpl.subtitle}
                                    </div>
                                  </div>
                                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-300" />
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {filteredClassics.length > 0 && (
                        <div>
                          <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            <span>8 款经典行业模板</span>
                            <span className="font-mono text-slate-500">
                              {filteredClassics.length} 款
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                            {filteredClassics.map((tpl) => (
                              <button
                                key={tpl.id}
                                type="button"
                                data-testid={`apply-template-${tpl.id}`}
                                onClick={() => onConfirmOfficialTemplate(tpl.id)}
                                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025] text-left transition-all hover:border-sky-400/45 hover:bg-sky-400/[0.07]"
                              >
                                <div
                                  className="relative h-20 w-full overflow-hidden border-b border-white/[0.06]"
                                  style={{
                                    background: `radial-gradient(circle at 80% 20%, ${tpl.accent}35, transparent 60%), #070A12`,
                                  }}
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={assetPath(`/assets/covers/${tpl.id}.jpg`)}
                                    alt={tpl.title}
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  />
                                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E16]/70 via-transparent to-transparent" />
                                </div>
                                <div className="p-2.5">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                                      style={{ backgroundColor: tpl.accent }}
                                    />
                                    <span className="truncate text-xs font-semibold text-white">
                                      {tpl.title}
                                    </span>
                                  </div>
                                  <div className="mt-0.5 truncate text-[10px] text-slate-400">
                                    {tpl.subtitle}
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
