"use client";

import React, { Suspense, useMemo, useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  RotateCcw,
  RefreshCw,
  Copy,
  Check,
  Sparkles,
  Code2,
  Cpu,
  Type,
  Hand,
  LayoutGrid,
  SlidersHorizontal,
  ArrowRight,
  Search,
  X,
} from "lucide-react";
import { SiteNavbar } from "@/components/studio/SiteNavbar";
import { COMPONENT_RENDERERS } from "@/components/registry";
import { MOTION_COMPONENTS } from "@/data/components-registry";
import type {
  ComponentParamSpec,
  MotionCategory,
  MotionComponentMeta,
  TemplateId,
} from "@/lib/motion";
import { savePendingLabPlugin } from "@/lib/whiteboard";
import {
  buildComponentDomesticPrompt,
  copyToClipboard,
} from "@/lib/export";
import { cn } from "@/lib/utils";

type CategoryFilter = "all" | MotionCategory;

const PAGE_SIZE = 12;

const TARGET_TEMPLATES: { id: TemplateId; label: string }[] = [
  { id: "liquid-ink-reveal", label: "墨境香氛 · MÒ JÌNG" },
  { id: "scrollytelling-reel", label: "纪年影册 · CHRONICLE" },
  { id: "globe-storyteller", label: "星球坐标 · ATLAS" },
  { id: "gravity-playground", label: "重力实验室 · GRAVITY LAB" },
  { id: "web-os-studio", label: "云端桌面 · AETHER OS" },
  { id: "scroll-explode", label: "精密解构 · AURA PRO" },
  { id: "particle-morph", label: "星尘实验室 · AETHER" },
  { id: "morph-studio-3d", label: "幻形工坊 · FORMA" },
  { id: "creator-persona", label: "林序 · 个人交互名片" },
  { id: "prism-optics", label: "棱镜视界 · PRISM" },
  { id: "depth-tunnel", label: "时空回廊 · VORTEX" },
  { id: "cinema-stage", label: "光影剧场 · LUMINA" },
  { id: "agency", label: "光影工坊" },
  { id: "saas", label: "星枢 OS" },
  { id: "product-3d", label: "声律实验室" },
  { id: "editorial", label: "器物志" },
  { id: "architecture", label: "筑境空间" },
  { id: "cinematic", label: "暗房影业" },
  { id: "fashion", label: "素序高定" },
  { id: "gallery", label: "白盒美术馆" },
  { id: "spatial-3d", label: "境域 3D 空间" },
  { id: "infinite-portfolio", label: "无限拖拽作品集" },
  { id: "interactive-pitch", label: "3D 地球互动 BP" },
];

const CATEGORIES: {
  id: CategoryFilter;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "all", label: "全部", icon: LayoutGrid },
  { id: "webgl", label: "WebGL 着色器", icon: Cpu },
  { id: "typography", label: "中文排版与滚动", icon: Type },
  { id: "interaction", label: "物理交互", icon: Hand },
];

type ParamValue = number | string | boolean;
type ParamRecord = Record<string, ParamValue>;

function MotionComponentLabInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialId = searchParams.get("id");
  const initialComponent =
    MOTION_COMPONENTS.find((c) => c.id === initialId) ?? MOTION_COMPONENTS[0];

  const [selectedId, setSelectedId] = useState<string>(initialComponent.id);
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [paramsById, setParamsById] = useState<Record<string, ParamRecord>>(
    () => {
      const map: Record<string, ParamRecord> = {};
      for (const comp of MOTION_COMPONENTS) {
        map[comp.id] = { ...comp.defaultProps };
      }
      return map;
    }
  );
  const [replayKey, setReplayKey] = useState(0);
  const [targetTemplate, setTargetTemplate] =
    useState<TemplateId>("gravity-playground");
  const [outputTab, setOutputTab] = useState<"domestic" | "tsx">("domestic");
  const [copiedTab, setCopiedTab] = useState<"domestic" | "tsx" | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Sync if URL query ?id= changes externally
  useEffect(() => {
    const qId = searchParams.get("id");
    if (qId && MOTION_COMPONENTS.some((c) => c.id === qId) && qId !== selectedId) {
      setSelectedId(qId);
    }
  }, [searchParams, selectedId]);

  // Reset pagination whenever search or category changes
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [category, searchQuery]);

  const selected: MotionComponentMeta = useMemo(
    () =>
      MOTION_COMPONENTS.find((c) => c.id === selectedId) ?? MOTION_COMPONENTS[0],
    [selectedId]
  );

  const currentParams: ParamRecord = useMemo(
    () => paramsById[selected.id] ?? { ...selected.defaultProps },
    [paramsById, selected]
  );

  const filteredComponents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MOTION_COMPONENTS.filter((c) => {
      if (category !== "all" && c.category !== category) return false;
      if (!q) return true;
      const haystack = [
        c.nameZh,
        c.name,
        c.id,
        c.description,
        c.categoryLabel,
        ...c.tags,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [category, searchQuery]);

  const displayedComponents = useMemo(
    () => filteredComponents.slice(0, visibleCount),
    [filteredComponents, visibleCount]
  );
  const remainingCount = Math.max(
    0,
    filteredComponents.length - displayedComponents.length
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  const handleSelectComponent = (id: string) => {
    setSelectedId(id);
    setReplayKey((k) => k + 1);
    router.replace(`/components?id=${encodeURIComponent(id)}`, {
      scroll: false,
    });
  };

  const handleParamChange = (key: string, value: ParamValue) => {
    setParamsById((prev) => ({
      ...prev,
      [selected.id]: {
        ...(prev[selected.id] ?? selected.defaultProps),
        [key]: value,
      },
    }));
  };

  const handleResetParams = () => {
    setParamsById((prev) => ({
      ...prev,
      [selected.id]: { ...selected.defaultProps },
    }));
    setReplayKey((k) => k + 1);
    showToast("已重置为默认参数");
  };

  const handleApplyToWhiteboard = () => {
    savePendingLabPlugin({
      pluginId: selected.id,
      slotTarget: selected.slotTarget ?? "stage",
      params: currentParams,
      timestamp: Date.now(),
    });
    router.push(`/templates/${targetTemplate}`);
  };

  const domesticPrompt = useMemo(
    () => buildComponentDomesticPrompt(selected, currentParams),
    [selected, currentParams]
  );

  const tsxSource = useMemo(
    () =>
      selected.sourceCode ||
      `import { ${selected.name} } from "@/components/registry";\n\nexport function Demo() {\n  return <${selected.name} />;\n}`,
    [selected]
  );

  const handleCopyOutput = async (mode: "domestic" | "tsx") => {
    const content = mode === "domestic" ? domesticPrompt : tsxSource;
    const ok = await copyToClipboard(content);
    if (ok) {
      setCopiedTab(mode);
      showToast(
        mode === "domestic"
          ? "已复制 AI 提示词！"
          : "已复制 React 源码！"
      );
      window.setTimeout(() => setCopiedTab(null), 2200);
    } else {
      showToast("复制失败，请手动选中代码复制");
    }
  };

  const ActiveRenderer = COMPONENT_RENDERERS[selected.id];
  const isFullBleedStage = Boolean(selected.usesWebGL);

  return (
    <div className="min-h-screen bg-[#08090C] text-slate-100">
      <SiteNavbar />

      <main className="mx-auto max-w-[1440px] px-3 pt-22 pb-16 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-white/[0.07] pb-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-400/10 px-3 py-1 text-[11px] font-medium text-sky-300">
              <Sparkles className="h-3 w-3" />
              <span>
                Motion Studio · {MOTION_COMPONENTS.length} 个可交互动效组件
              </span>
            </div>
            <h1 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              动效组件库
            </h1>
          </div>
          <p className="max-w-md text-xs sm:text-sm text-slate-400 leading-relaxed">
            实时调节参数并预览动效，一键应用到模板白板，或复制 AI 提示词与 React 源码。
          </p>
        </div>

        {/* Search + Category Filter Toolbar */}
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              const count =
                cat.id === "all"
                  ? MOTION_COMPONENTS.length
                  : MOTION_COMPONENTS.filter((c) => c.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all",
                    active
                      ? "border-sky-400/45 bg-sky-400/15 text-white shadow-[0_0_20px_rgba(56,189,248,0.12)]"
                      : "border-white/[0.08] bg-white/[0.025] text-slate-400 hover:border-white/15 hover:text-slate-200"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{cat.label}</span>
                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.5 font-mono text-[10px]",
                      active
                        ? "bg-sky-400/25 text-sky-200"
                        : "bg-white/[0.06] text-slate-500"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Real-Time Search Input */}
          <div className="relative w-full md:w-80 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              data-testid="components-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索动效或着色器，如 长虹玻璃 / 粒子 / 拆字..."
              aria-label="搜索动效或着色器"
              className="w-full rounded-xl border border-white/12 bg-[#0D1018]/90 py-2 pl-9 pr-8 text-xs text-white placeholder:text-slate-500 outline-none transition-colors focus:border-sky-400/55 focus:bg-[#111521]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="清空搜索"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-white transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Horizontal Component Selector (< lg) */}
        <div className="mb-5 flex lg:hidden items-center gap-2 overflow-x-auto pb-2">
          {displayedComponents.map((comp) => {
            const active = comp.id === selected.id;
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => handleSelectComponent(comp.id)}
                className={cn(
                  "shrink-0 rounded-xl border px-3.5 py-2 text-left transition-all",
                  active
                    ? "border-sky-400/50 bg-sky-400/15 text-white"
                    : "border-white/[0.08] bg-[#10131C] text-slate-300"
                )}
              >
                <div className="text-xs font-medium">{comp.nameZh}</div>
                <div className="font-mono text-[10px] text-slate-400">
                  {comp.name}
                </div>
              </button>
            );
          })}
          {remainingCount > 0 && (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              className="shrink-0 rounded-xl border border-sky-400/35 bg-sky-400/10 px-3.5 py-2 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-400/20"
            >
              加载更多（剩余 {remainingCount} 项）
            </button>
          )}
        </div>

        {/* Main 3-Column Studio Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_minmax(0,1fr)_310px] items-start">
          {/* Left Sidebar (Desktop >= lg) */}
          <aside className="hidden lg:flex flex-col gap-1.5 rounded-2xl border border-white/[0.08] bg-[#0D1018]/90 p-2.5 sticky top-22 max-h-[calc(100vh-110px)] overflow-y-auto overscroll-contain" data-lenis-prevent>
            <div className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 flex items-center justify-between">
              <span>组件目录</span>
              <span className="font-mono">
                {displayedComponents.length}/{filteredComponents.length} 项
              </span>
            </div>
            {displayedComponents.length === 0 ? (
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-6 text-center">
                <p className="text-xs text-slate-400">
                  未找到匹配「{searchQuery}」的动效
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setCategory("all");
                  }}
                  className="mt-2.5 inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10"
                >
                  清空筛选条件
                </button>
              </div>
            ) : (
              <>
                {displayedComponents.map((comp) => {
                  const active = comp.id === selected.id;
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      data-testid="component-sidebar-item"
                      onClick={() => handleSelectComponent(comp.id)}
                      className={cn(
                        "group flex w-full flex-col gap-1 rounded-xl border px-3 py-2.5 text-left transition-all",
                        active
                          ? "border-sky-400/40 bg-sky-400/12 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                          : "border-transparent bg-transparent text-slate-300 hover:border-white/[0.06] hover:bg-white/[0.03] hover:text-white"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-medium truncate">
                          {comp.nameZh}
                        </span>
                        {comp.usesWebGL && (
                          <span className="shrink-0 rounded bg-fuchsia-500/18 px-1.5 py-0.5 font-mono text-[9px] text-fuchsia-300">
                            WebGL
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="font-mono truncate">{comp.name}</span>
                      </div>
                    </button>
                  );
                })}

                {remainingCount > 0 && (
                  <button
                    type="button"
                    data-testid="components-load-more"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="mt-1 flex w-full items-center justify-center rounded-xl border border-sky-400/30 bg-sky-400/10 px-3 py-2 text-xs font-medium text-sky-200 transition-colors hover:border-sky-400/50 hover:bg-sky-400/20"
                  >
                    加载更多（剩余 {remainingCount} 项）
                  </button>
                )}
              </>
            )}
          </aside>

          {/* Center Column: Live Stage + Dual-Mode Output */}
          <div className="min-w-0 space-y-5">
            {/* Component Info + Replay + Apply to Template Whiteboard Header */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#0D1018]/90 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5 sm:px-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base sm:text-lg font-semibold text-white">
                      {selected.nameZh}
                    </h2>
                    <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-slate-300">
                      {selected.name}
                    </span>
                    <span className="rounded-md bg-sky-400/15 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                      {selected.categoryLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                    {selected.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="inline-flex items-center rounded-xl border border-sky-400/35 bg-sky-500/10 p-0.5">
                    <select
                      aria-label="选择目标模板白板"
                      value={targetTemplate}
                      onChange={(e) =>
                        setTargetTemplate(e.target.value as TemplateId)
                      }
                      className="rounded-lg bg-transparent px-2 py-1 text-[11px] font-medium text-sky-100 outline-none cursor-pointer [&>option]:bg-[#0D1018] [&>option]:text-slate-100"
                    >
                      {TARGET_TEMPLATES.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleApplyToWhiteboard}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-400 to-indigo-400 px-3 py-1.5 text-xs font-semibold text-[#06080D] shadow-[0_4px_16px_rgba(56,189,248,0.28)] transition-all hover:brightness-110 whitespace-nowrap"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>应用到模板白板</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setReplayKey((k) => k + 1)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/40 hover:bg-sky-400/15 hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>重播动效</span>
                  </button>
                </div>
              </div>

              {/* Live Interactive Stage (Mounts ONLY the currently selected component) */}
              <div
                className={cn(
                  "relative w-full overflow-hidden bg-[#06070A]",
                  isFullBleedStage
                    ? "h-[420px] sm:h-[480px]"
                    : "min-h-[420px] sm:min-h-[480px] flex items-center justify-center p-5 sm:p-8"
                )}
              >
                {/* Subtle architectural dot grid behind non-WebGL components */}
                {!isFullBleedStage && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-35"
                    style={{
                      backgroundImage:
                        "radial-gradient(rgba(148,163,184,0.22) 1px, transparent 1px)",
                      backgroundSize: "24px 24px",
                    }}
                  />
                )}

                <div
                  key={`${selected.id}-${replayKey}`}
                  className={cn(
                    isFullBleedStage
                      ? "absolute inset-0 h-full w-full"
                      : "relative z-10 flex w-full items-center justify-center"
                  )}
                >
                  {ActiveRenderer ? (
                    <ActiveRenderer {...currentParams} />
                  ) : (
                    <div className="text-sm text-slate-400">
                      组件渲染器未注册：{selected.id}
                    </div>
                  )}
                </div>

                {/* Corner subtle status pill */}
                <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-center gap-2 rounded-full border border-white/10 bg-black/55 px-2.5 py-1 text-[10px] text-slate-300 backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span>实时渲染中 · {selected.usesWebGL ? "WebGL / GPU" : "GSAP / Motion"}</span>
                </div>
              </div>

              {/* Tags strip */}
              <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] bg-white/[0.015] px-4 py-2.5 sm:px-5">
                {selected.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-[11px] text-slate-400"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Dual-Mode Output Tabs */}
            <section className="rounded-2xl border border-white/[0.08] bg-[#0D1018]/90 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3 sm:px-5">
                <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.03] p-1">
                  <button
                    type="button"
                    onClick={() => setOutputTab("domestic")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                      outputTab === "domestic"
                        ? "bg-sky-400/20 text-white border border-sky-400/35"
                        : "text-slate-400 hover:text-slate-200 border border-transparent"
                    )}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                    <span>AI 提示词</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutputTab("tsx")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                      outputTab === "tsx"
                        ? "bg-white/12 text-white border border-white/15"
                        : "text-slate-400 hover:text-slate-200 border border-transparent"
                    )}
                  >
                    <Code2 className="h-3.5 w-3.5 text-slate-300" />
                    <span>React 源码</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyOutput(outputTab)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-all",
                    copiedTab === outputTab
                      ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                      : "border-sky-400/40 bg-sky-500/20 text-white hover:bg-sky-500/30"
                  )}
                >
                  {copiedTab === outputTab ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                      <span>已复制！</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>
                        {outputTab === "domestic"
                          ? "复制提示词"
                          : "复制源码"}
                      </span>
                    </>
                  )}
                </button>
              </div>

              <div className="relative bg-[#07080D]">
                {outputTab === "domestic" && (
                  <div className="border-b border-white/[0.06] bg-sky-400/[0.05] px-4 py-2 text-[11px] text-sky-200/90 sm:px-5">
                    提示：当前提示词已实时注入右侧调节的所有滑块、颜色与开关参数，可直接用于生成独立单文件网页。
                  </div>
                )}
                <pre
                  data-lenis-prevent
                  className="max-h-[340px] overflow-auto p-4 sm:p-5 font-mono text-xs leading-relaxed text-slate-300 whitespace-pre-wrap break-words"
                >
                  {outputTab === "domestic" ? domesticPrompt : tsxSource}
                </pre>
              </div>
            </section>
          </div>

          {/* Right Column: Live Param Controls Panel */}
          <aside className="rounded-2xl border border-white/[0.08] bg-[#0D1018]/90 p-4 sm:p-5 sticky top-22 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-sky-400" />
                <h3 className="text-sm font-semibold text-white">参数调谐台</h3>
              </div>
              <button
                type="button"
                onClick={handleResetParams}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>重置默认</span>
              </button>
            </div>

            <div className="space-y-4">
              {selected.params.map((spec) => (
                <ParamControlField
                  key={`${selected.id}-${spec.key}`}
                  spec={spec}
                  value={currentParams[spec.key] ?? spec.defaultValue}
                  onChange={(val) => handleParamChange(spec.key, val)}
                />
              ))}
            </div>
          </aside>
        </div>
      </main>

      {/* Global Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 12, opacity: 0 }}
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl border border-emerald-400/35 bg-[#0A1916]/95 px-4 py-3 text-xs font-medium text-emerald-200 shadow-2xl backdrop-blur-xl"
          >
            <Check className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ParamControlField({
  spec,
  value,
  onChange,
}: {
  spec: ComponentParamSpec;
  value: ParamValue;
  onChange: (next: ParamValue) => void;
}) {
  if (spec.type === "number") {
    const numVal = typeof value === "number" ? value : Number(spec.defaultValue);
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-200">{spec.label}</span>
          <span className="font-mono text-sky-300">
            {numVal}
            {spec.unit ?? ""}
          </span>
        </div>
        <input
          type="range"
          min={spec.min ?? 0}
          max={spec.max ?? 100}
          step={spec.step ?? 1}
          value={numVal}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="w-full accent-sky-400 cursor-pointer"
        />
        {spec.description && (
          <p className="text-[11px] text-slate-500">{spec.description}</p>
        )}
      </div>
    );
  }

  if (spec.type === "color") {
    const strVal = typeof value === "string" ? value : String(spec.defaultValue);
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-200">{spec.label}</span>
          <span className="font-mono text-[11px] uppercase text-slate-400">
            {strVal}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="color"
            aria-label={spec.label}
            value={strVal.startsWith("#") ? strVal : "#38BDF8"}
            onChange={(e) => onChange(e.target.value)}
            className="h-8 w-10 shrink-0 cursor-pointer rounded-lg border border-white/15 bg-transparent p-0.5"
          />
          <input
            type="text"
            value={strVal}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 font-mono text-xs text-slate-200 outline-none focus:border-sky-400/60"
          />
        </div>
        {spec.description && (
          <p className="text-[11px] text-slate-500">{spec.description}</p>
        )}
      </div>
    );
  }

  if (spec.type === "boolean") {
    const boolVal = Boolean(value);
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-200">{spec.label}</div>
          {spec.description && (
            <p className="mt-0.5 text-[11px] text-slate-500">
              {spec.description}
            </p>
          )}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={boolVal}
          onClick={() => onChange(!boolVal)}
          className={cn(
            "relative inline-flex h-5 w-10 shrink-0 items-center rounded-full border transition-colors",
            boolVal
              ? "border-sky-400/50 bg-sky-400/40"
              : "border-white/15 bg-white/10"
          )}
        >
          <span
            className={cn(
              "inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform",
              boolVal ? "translate-x-5" : "translate-x-0.5"
            )}
          />
        </button>
      </div>
    );
  }

  if (spec.type === "select" && spec.options && spec.options.length > 0) {
    const strVal = String(value);
    return (
      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-slate-200">
          {spec.label}
        </span>
        <div className="grid grid-cols-1 gap-1.5">
          {spec.options.map((opt) => {
            const active = strVal === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange(opt.value)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-left text-xs transition-all",
                  active
                    ? "border-sky-400/45 bg-sky-400/15 font-medium text-white"
                    : "border-white/[0.08] bg-white/[0.025] text-slate-400 hover:text-slate-200"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        {spec.description && (
          <p className="text-[11px] text-slate-500">{spec.description}</p>
        )}
      </div>
    );
  }

  // Default: string input
  const strVal = String(value);
  const isMultiline = strVal.length > 36;
  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-medium text-slate-200">
        {spec.label}
      </span>
      {isMultiline ? (
        <textarea
          rows={3}
          value={strVal}
          onChange={(e) => onChange(e.target.value)}
          className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs leading-relaxed text-slate-100 outline-none focus:border-sky-400/60"
        />
      ) : (
        <input
          type="text"
          value={strVal}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-100 outline-none focus:border-sky-400/60"
        />
      )}
      {spec.description && (
        <p className="text-[11px] text-slate-500">{spec.description}</p>
      )}
    </div>
  );
}

export default function MotionComponentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#08090C] text-slate-200 flex items-center justify-center text-sm">
          正在加载动效积木实验室...
        </div>
      }
    >
      <MotionComponentLabInner />
    </Suspense>
  );
}
