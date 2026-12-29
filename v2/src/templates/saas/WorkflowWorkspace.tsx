"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  Filter,
  GitBranch,
  Layers,
  Radio,
  Rocket,
  Sparkles,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

type StepId = "capture" | "orchestrate" | "deliver";
type SignalStatus = "queued" | "orchestrating" | "ready";
type SignalPriority = "P0" | "P1" | "P2";
type FilterKey = "all" | "P0" | "orchestrating" | "ready";

interface SignalItem {
  id: string;
  code: string;
  title: string;
  source: string;
  priority: SignalPriority;
  status: SignalStatus;
  latency: string;
  agent: string;
  stepAffinity: StepId;
}

const WORKFLOW_STEPS: {
  id: StepId;
  index: string;
  title: string;
  en: string;
  summary: string;
  metricLabel: string;
  metricValue: string;
}[] = [
  {
    id: "capture",
    index: "01",
    title: "信号采集",
    en: "SIGNAL INGESTION",
    summary:
      "跨 GitHub PR、客户工单与 APM 告警自动聚类，12ms 内完成去重与优先级定级。",
    metricLabel: "日均归并信号",
    metricValue: "48,290",
  },
  {
    id: "orchestrate",
    index: "02",
    title: "智能编排",
    en: "AGENT ORCHESTRATION",
    summary:
      "AI 工程智能体自动拆解依赖图、生成回归用例并分配至最优迭代泳道，无需人工分拣。",
    metricLabel: "自动编排命中率",
    metricValue: "96.4%",
  },
  {
    id: "deliver",
    index: "03",
    title: "极速交付",
    en: "EDGE DELIVERY",
    summary:
      "一键触发全球边缘节点金丝雀灰度，实时监控 p99 延迟并在异常时 300ms 内原子回滚。",
    metricLabel: "全球发布耗时",
    metricValue: "1.8s",
  },
];

const INITIAL_SIGNALS: SignalItem[] = [
  {
    id: "sig-1",
    code: "NX-409",
    title: "边缘网关 WebSocket 断连重连抖动优化",
    source: "APM 告警",
    priority: "P0",
    status: "orchestrating",
    latency: "9.2ms",
    agent: "NetOps-Agent",
    stepAffinity: "capture",
  },
  {
    id: "sig-2",
    code: "NX-412",
    title: "多租户 RBAC 权限矩阵实时热更新",
    source: "企业客户反馈",
    priority: "P0",
    status: "ready",
    latency: "14.1ms",
    agent: "Auth-Core",
    stepAffinity: "deliver",
  },
  {
    id: "sig-3",
    code: "NX-418",
    title: "增量构建缓存命中率提升至 98.5%",
    source: "CI 遥测流",
    priority: "P1",
    status: "orchestrating",
    latency: "6.4ms",
    agent: "Build-Planner",
    stepAffinity: "orchestrate",
  },
  {
    id: "sig-4",
    code: "NX-421",
    title: "暗曜控制台 ⌘K 语义搜索索引重构",
    source: "GitHub #812",
    priority: "P1",
    status: "queued",
    latency: "4.8ms",
    agent: "Search-Index",
    stepAffinity: "capture",
  },
  {
    id: "sig-5",
    code: "NX-427",
    title: "亚太区边缘函数冷启动预热管线",
    source: "金丝雀发布",
    priority: "P2",
    status: "ready",
    latency: "11.0ms",
    agent: "Edge-Deploy",
    stepAffinity: "deliver",
  },
];

const STATUS_CYCLE: Record<SignalStatus, SignalStatus> = {
  queued: "orchestrating",
  orchestrating: "ready",
  ready: "queued",
};

const PRIORITY_CYCLE: Record<SignalPriority, SignalPriority> = {
  P0: "P1",
  P1: "P2",
  P2: "P0",
};

const STATUS_META: Record<
  SignalStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  queued: {
    label: "待分拣",
    dotClass: "bg-slate-400",
    badgeClass: "border-white/10 bg-white/[0.04] text-slate-300",
  },
  orchestrating: {
    label: "AI 编排中",
    dotClass: "bg-[var(--saas-accent)]",
    badgeClass:
      "border-[rgba(var(--saas-accent-rgb),0.32)] bg-[rgba(var(--saas-accent-rgb),0.12)] text-[var(--saas-accent)]",
  },
  ready: {
    label: "已就绪",
    dotClass: "bg-emerald-400",
    badgeClass: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  },
};

export interface WorkflowWorkspaceProps {
  motionSpeed: number;
}

export function WorkflowWorkspace({ motionSpeed }: WorkflowWorkspaceProps) {
  const [activeStep, setActiveStep] = useState<StepId>("capture");
  const [signals, setSignals] = useState<SignalItem[]>(INITIAL_SIGNALS);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [deployCount, setDeployCount] = useState(42);
  const [justDeployed, setJustDeployed] = useState(false);

  const springConfig = useMemo(() => {
    const speed = Math.max(0.5, Math.min(motionSpeed, 2.5));
    return {
      type: "spring" as const,
      stiffness: Math.round(380 * speed),
      damping: Math.round(32 * Math.sqrt(speed)),
    };
  }, [motionSpeed]);

  const counts = useMemo(() => {
    return {
      total: signals.length,
      p0: signals.filter((s) => s.priority === "P0").length,
      orchestrating: signals.filter((s) => s.status === "orchestrating").length,
      ready: signals.filter((s) => s.status === "ready").length,
    };
  }, [signals]);

  const filteredSignals = useMemo(() => {
    return signals.filter((item) => {
      if (filter === "P0") return item.priority === "P0";
      if (filter === "orchestrating") return item.status === "orchestrating";
      if (filter === "ready") return item.status === "ready";
      return true;
    });
  }, [signals, filter]);

  const handleStepSelect = (stepId: StepId) => {
    setActiveStep(stepId);
    if (stepId === "capture") setFilter("all");
    if (stepId === "orchestrate") setFilter("orchestrating");
    if (stepId === "deliver") setFilter("ready");
  };

  const togglePriority = (id: string) => {
    setSignals((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, priority: PRIORITY_CYCLE[item.priority] }
          : item
      )
    );
  };

  const cycleStatus = (id: string) => {
    setSignals((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: STATUS_CYCLE[item.status] }
          : item
      )
    );
  };

  const triggerCanaryDeploy = () => {
    setDeployCount((c) => c + 1);
    setJustDeployed(true);
    setSignals((prev) =>
      prev.map((item) =>
        item.status === "orchestrating" ? { ...item, status: "ready" } : item
      )
    );
    window.setTimeout(() => setJustDeployed(false), 1800);
  };

  const currentStep =
    WORKFLOW_STEPS.find((s) => s.id === activeStep) ?? WORKFLOW_STEPS[0];

  const filterTabs: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "全部", count: counts.total },
    { key: "P0", label: "P0 紧急", count: counts.p0 },
    { key: "orchestrating", label: "AI 编排", count: counts.orchestrating },
    { key: "ready", label: "已就绪", count: counts.ready },
  ];

  return (
    <section
      id="workflow"
      className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 border-t border-white/[0.08]"
    >
      <div className="mx-auto max-w-6xl">
        {/* Section header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-12">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-xs font-mono tracking-wider text-slate-300 mb-4">
              <Radio className="h-3.5 w-3.5 text-[var(--saas-accent)]" />
              <span>WORKFLOW ENGINE // 实时交互工作流</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-slate-100 leading-tight">
              从噪声信号到生产发布，
              <span className="text-slate-400">三步闭环零切换损耗</span>
            </h2>
          </div>
          <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
            右侧为真实可交互工作台：点击优先级标签或状态胶囊，即可实时演练信号编排与灰度状态流转。
          </p>
        </div>

        {/* Main 2-column interactive grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left: 3-step vertical pill tabs */}
          <div className="lg:col-span-5 flex flex-col gap-3 min-w-0">
            {WORKFLOW_STEPS.map((step) => {
              const isActive = activeStep === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => handleStepSelect(step.id)}
                  data-cursor-magnetic
                  className={cn(
                    "relative w-full text-left rounded-2xl p-5 transition-colors border focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--saas-accent)]",
                    isActive
                      ? "border-[rgba(var(--saas-accent-rgb),0.36)] bg-white/[0.04]"
                      : "border-white/[0.08] bg-white/[0.015] hover:bg-white/[0.03] hover:border-white/[0.14]"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="saas-workflow-pill"
                      transition={springConfig}
                      className="pointer-events-none absolute inset-0 rounded-2xl border border-[rgba(var(--saas-accent-rgb),0.55)]"
                      style={{
                        background:
                          "linear-gradient(135deg, rgba(var(--saas-accent-rgb), 0.11), rgba(255,255,255,0.01) 60%)",
                      }}
                    />
                  )}

                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "inline-flex h-6 items-center rounded-md px-2 font-mono text-xs font-medium",
                            isActive
                              ? "bg-[rgba(var(--saas-accent-rgb),0.18)] text-[var(--saas-accent)]"
                              : "bg-white/[0.05] text-slate-400"
                          )}
                        >
                          {step.index}
                        </span>
                        <span className="text-base font-semibold text-slate-100">
                          {step.title}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] tracking-widest text-slate-500">
                        {step.en}
                      </span>
                    </div>

                    <p className="text-sm text-slate-400 leading-relaxed mb-3.5">
                      {step.summary}
                    </p>

                    <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-xs">
                      <span className="text-slate-500">{step.metricLabel}</span>
                      <span
                        className={cn(
                          "font-mono font-medium tabular-nums",
                          isActive
                            ? "text-[var(--saas-accent)]"
                            : "text-slate-300"
                        )}
                      >
                        {step.metricValue}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Live real-code interactive product workspace */}
          <div className="lg:col-span-7 min-w-0 rounded-2xl border border-white/[0.09] bg-[#0D0F16] shadow-[0_24px_80px_rgba(0,0,0,0.55)] overflow-hidden">
            {/* Workspace top bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-white/[0.08] bg-white/[0.02]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                </div>
                <span className="h-3.5 w-px bg-white/10" />
                <span className="font-mono text-xs text-slate-300 truncate">
                  nexus-os / {currentStep.index}-{currentStep.id}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300 tabular-nums">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  就绪 {counts.ready}/{counts.total}
                </span>
                <button
                  type="button"
                  onClick={triggerCanaryDeploy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(var(--saas-accent-rgb),0.4)] bg-[rgba(var(--saas-accent-rgb),0.14)] px-2.5 py-1 text-xs font-medium text-[var(--saas-accent)] hover:bg-[rgba(var(--saas-accent-rgb),0.22)] transition-colors"
                >
                  <Rocket className="h-3.5 w-3.5" />
                  <span>{justDeployed ? "已灰度生效" : `灰度 #${deployCount}`}</span>
                </button>
              </div>
            </div>

            {/* Interactive filter strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-white/[0.06] bg-[#0B0D13]">
              <div className="flex flex-wrap items-center gap-1.5">
                <Filter className="h-3.5 w-3.5 text-slate-500 mr-1" />
                {filterTabs.map((tab) => {
                  const selected = filter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setFilter(tab.key)}
                      className={cn(
                        "relative rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                        selected
                          ? "text-slate-100"
                          : "text-slate-400 hover:text-slate-200"
                      )}
                    >
                      {selected && (
                        <motion.span
                          layoutId="saas-filter-pill"
                          transition={springConfig}
                          className="absolute inset-0 rounded-lg border border-white/[0.12] bg-white/[0.07]"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        <span>{tab.label}</span>
                        <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                          {tab.count}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <span className="text-[11px] font-mono text-slate-500 hidden sm:inline">
                点击行内标签可实时变更状态
              </span>
            </div>

            {/* Live interactive signal rows */}
            <div className="p-3 sm:p-4 space-y-2 min-h-[310px]">
              <AnimatePresence mode="popLayout">
                {filteredSignals.length === 0 ? (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="flex flex-col items-center justify-center py-14 text-center"
                  >
                    <Sparkles className="h-5 w-5 text-slate-500 mb-2" />
                    <p className="text-sm text-slate-400">
                      当前筛选条件下无待处理信号
                    </p>
                    <button
                      type="button"
                      onClick={() => setFilter("all")}
                      className="mt-3 text-xs text-[var(--saas-accent)] hover:underline"
                    >
                      查看全部 {counts.total} 条信号
                    </button>
                  </motion.div>
                ) : (
                  filteredSignals.map((item) => {
                    const st = STATUS_META[item.status];
                    const isHighlighted = item.stepAffinity === activeStep;
                    return (
                      <motion.div
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={springConfig}
                        className={cn(
                          "group flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-colors",
                          isHighlighted
                            ? "border-[rgba(var(--saas-accent-rgb),0.26)] bg-white/[0.035]"
                            : "border-white/[0.06] bg-white/[0.015] hover:border-white/[0.12] hover:bg-white/[0.03]"
                        )}
                      >
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                          {/* Clickable priority pill */}
                          <button
                            type="button"
                            onClick={() => togglePriority(item.id)}
                            title="点击切换优先级"
                            className={cn(
                              "shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-semibold transition-colors",
                              item.priority === "P0"
                                ? "border-rose-400/35 bg-rose-500/15 text-rose-300"
                                : item.priority === "P1"
                                  ? "border-amber-400/30 bg-amber-500/10 text-amber-300"
                                  : "border-white/10 bg-white/[0.04] text-slate-400"
                            )}
                          >
                            {item.priority}
                          </button>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-[11px] text-slate-500 shrink-0">
                                {item.code}
                              </span>
                              <p className="text-sm font-medium text-slate-100 truncate">
                                {item.title}
                              </p>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 font-mono">
                              <span className="inline-flex items-center gap-1">
                                <GitBranch className="h-3 w-3" />
                                {item.source}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Cpu className="h-3 w-3" />
                                {item.agent}
                              </span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Activity className="h-3 w-3" />
                                {item.latency}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Clickable status cycle button */}
                        <button
                          type="button"
                          onClick={() => cycleStatus(item.id)}
                          title="点击推进状态"
                          className={cn(
                            "self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-transform active:scale-95",
                            st.badgeClass
                          )}
                        >
                          <span
                            className={cn("h-1.5 w-1.5 rounded-full", st.dotClass)}
                          />
                          <span>{st.label}</span>
                          <ArrowUpRight className="h-3 w-3 opacity-70" />
                        </button>
                      </motion.div>
                    );
                  })
                )}
              </AnimatePresence>
            </div>

            {/* Live bottom telemetry footer */}
            <div className="grid grid-cols-3 divide-x divide-white/[0.06] border-t border-white/[0.08] bg-white/[0.015] text-center">
              <div className="py-2.5 px-2">
                <div className="font-mono text-[10px] text-slate-500 uppercase">
                  P0 优先
                </div>
                <div className="font-mono text-sm font-semibold text-slate-200 tabular-nums">
                  {counts.p0}
                </div>
              </div>
              <div className="py-2.5 px-2">
                <div className="font-mono text-[10px] text-slate-500 uppercase">
                  编排中
                </div>
                <div className="font-mono text-sm font-semibold text-[var(--saas-accent)] tabular-nums">
                  {counts.orchestrating}
                </div>
              </div>
              <div className="py-2.5 px-2">
                <div className="font-mono text-[10px] text-slate-500 uppercase">
                  已就绪
                </div>
                <div className="font-mono text-sm font-semibold text-emerald-300 tabular-nums inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {counts.ready}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Subtle capability strip */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.015] px-4 py-3">
            <Layers className="h-4 w-4 text-[var(--saas-accent)] shrink-0" />
            <span>支持 Linear / Jira / 飞书项目双向毫秒级同步</span>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.015] px-4 py-3">
            <Zap className="h-4 w-4 text-[var(--saas-accent)] shrink-0" />
            <span>本地优先乐观更新，离线编辑自动冲突合并</span>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.015] px-4 py-3">
            <CheckCircle2 className="h-4 w-4 text-[var(--saas-accent)] shrink-0" />
            <span>全链路 OpenTelemetry 追踪，一键定位根因提交</span>
          </div>
        </div>
      </div>
    </section>
  );
}
