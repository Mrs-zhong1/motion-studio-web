"use client";

import React, { useRef, useState } from "react";
import {
  Command,
  Globe2,
  Play,
  ShieldCheck,
  Sparkles,
  Terminal,
  Type,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BentoCellProps {
  className?: string;
  children: React.ReactNode;
}

/**
 * Architectural Bento cell with cursor-tracking 1px radial spotlight border
 * and subtle CSS 3D tilt (never shares transform ownership with GSAP or Motion).
 */
function BentoCard({ className, children }: BentoCellProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el || e.pointerType === "touch") return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = ((y / rect.height) - 0.5) * -4;
    const ry = ((x / rect.width) - 0.5) * 4;

    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    el.style.setProperty("--spot-opacity", "1");
    el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--spot-opacity", "0");
    el.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn(
        "group relative rounded-2xl p-[1px] transition-transform duration-300 ease-out will-change-transform",
        className
      )}
      style={{
        background:
          "radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), rgba(var(--saas-accent-rgb), calc(0.55 * var(--spot-opacity, 0))), rgba(255,255,255,0.08) 65%)",
      }}
    >
      <div className="relative h-full w-full rounded-[15px] bg-[#0C0E15] p-5 sm:p-6 overflow-hidden flex flex-col justify-between">
        {/* Soft inner spotlight glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: "var(--spot-opacity, 0)" as unknown as number,
            background:
              "radial-gradient(300px circle at var(--mx, 50%) var(--my, 50%), rgba(var(--saas-accent-rgb), 0.09), transparent 70%)",
          }}
        />
        <div className="relative z-10 h-full flex flex-col justify-between gap-5">
          {children}
        </div>
      </div>
    </div>
  );
}

const COMMAND_ITEMS = [
  { id: "cmd-1", label: "新建迭代周期", shortcut: "C", category: "工作区" },
  { id: "cmd-2", label: "触发金丝雀发布 5%", shortcut: "D", category: "部署" },
  { id: "cmd-3", label: "回滚至 v4.2.8 稳定版", shortcut: "R", category: "安全" },
  { id: "cmd-4", label: "切换全球边缘遥测", shortcut: "T", category: "监控" },
];

const PIPELINE_STAGES = [
  { id: "build", label: "增量构建", time: "0.4s" },
  { id: "verify", label: "静态审计", time: "0.3s" },
  { id: "canary", label: "金丝雀 5%", time: "0.6s" },
  { id: "global", label: "全球生效", time: "0.5s" },
];

export function BentoMatrix() {
  const [selectedCmd, setSelectedCmd] = useState(0);
  const [pipelineStep, setPipelineStep] = useState(3);
  const [isRunningPipeline, setIsRunningPipeline] = useState(false);

  const runPipelineDemo = () => {
    if (isRunningPipeline) return;
    setIsRunningPipeline(true);
    setPipelineStep(0);
    window.setTimeout(() => setPipelineStep(1), 320);
    window.setTimeout(() => setPipelineStep(2), 680);
    window.setTimeout(() => {
      setPipelineStep(3);
      setIsRunningPipeline(false);
    }, 1050);
  };

  return (
    <section
      id="bento"
      className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 border-t border-white/[0.08]"
    >
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="max-w-2xl mb-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-xs font-mono tracking-wider text-slate-300 mb-4">
            <Sparkles className="h-3.5 w-3.5 text-[var(--saas-accent)]" />
            <span>ARCHITECTURE MATRIX // 核心能力图谱</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-slate-100 leading-tight">
            为高密度工程团队打造的
            <span className="text-slate-400"> 六维精密基础设施</span>
          </h2>
        </div>

        {/* Asymmetric 6-cell Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5">
          {/* Cell 1: Real-time Latency Sparkline (Span 7) */}
          <BentoCard className="lg:col-span-7 min-h-[270px]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--saas-accent)] mb-1.5">
                  <Globe2 className="h-3.5 w-3.5" />
                  <span>EDGE TELEMETRY</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-100">
                  全球边缘节点亚毫秒同步
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  38 个边缘接入点实时状态镜像，跨区域协作零感知抖动。
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono text-2xl font-semibold text-slate-100 tabular-nums">
                  11.4<span className="text-xs text-slate-400 ml-0.5">ms</span>
                </div>
                <div className="font-mono text-[11px] text-emerald-400">
                  P99 全球延迟
                </div>
              </div>
            </div>

            {/* Live SVG Sparkline Visualization */}
            <div className="mt-2 rounded-xl border border-white/[0.06] bg-[#080A10] p-3.5">
              <svg
                viewBox="0 0 420 92"
                className="w-full h-24 overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="saasSparkFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="var(--saas-accent)"
                      stopOpacity="0.28"
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--saas-accent)"
                      stopOpacity="0"
                    />
                  </linearGradient>
                </defs>
                {/* Reference horizontal hairlines */}
                <line
                  x1="0"
                  y1="22"
                  x2="420"
                  y2="22"
                  stroke="rgba(255,255,255,0.05)"
                  strokeDasharray="3 4"
                />
                <line
                  x1="0"
                  y1="56"
                  x2="420"
                  y2="56"
                  stroke="rgba(255,255,255,0.05)"
                  strokeDasharray="3 4"
                />
                <path
                  d="M0 68 C 35 62, 55 44, 90 48 C 125 52, 145 30, 185 34 C 225 38, 250 18, 290 25 C 330 32, 360 15, 420 19 L 420 92 L 0 92 Z"
                  fill="url(#saasSparkFill)"
                />
                <path
                  d="M0 68 C 35 62, 55 44, 90 48 C 125 52, 145 30, 185 34 C 225 38, 250 18, 290 25 C 330 32, 360 15, 420 19"
                  fill="none"
                  stroke="var(--saas-accent)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="290" cy="25" r="3.5" fill="var(--saas-accent)" />
                <circle
                  cx="420"
                  cy="19"
                  r="4"
                  fill="var(--saas-accent)"
                  className="animate-pulse"
                />
              </svg>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                <span>上海 8.2ms</span>
                <span>新加坡 11.4ms</span>
                <span>东京 12.1ms</span>
                <span>法兰克福 14.8ms</span>
              </div>
            </div>
          </BentoCard>

          {/* Cell 2: Command Palette ⌘K (Span 5) */}
          <BentoCard className="lg:col-span-5 min-h-[270px]">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--saas-accent)] mb-1.5">
                <Command className="h-3.5 w-3.5" />
                <span>KEYBOARD FIRST</span>
              </div>
              <h3 className="text-lg font-semibold text-slate-100">
                全键盘命令面板 ⌘K
              </h3>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#080A10] overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.06] text-xs text-slate-400 font-mono">
                <span className="inline-flex items-center gap-1.5">
                  <Terminal className="h-3.5 w-3.5 text-[var(--saas-accent)]" />
                  输入指令或跳转工作区...
                </span>
                <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-slate-300">
                  ⌘K
                </kbd>
              </div>
              <div className="p-1.5 space-y-1">
                {COMMAND_ITEMS.map((cmd, idx) => {
                  const active = selectedCmd === idx;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      onClick={() => setSelectedCmd(idx)}
                      className={cn(
                        "w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors text-left",
                        active
                          ? "bg-[rgba(var(--saas-accent-rgb),0.14)] text-slate-100"
                          : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                      )}
                    >
                      <span className="truncate">{cmd.label}</span>
                      <span className="inline-flex items-center gap-1.5 shrink-0 font-mono text-[10px]">
                        <span className="text-slate-500">{cmd.category}</span>
                        <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-slate-300">
                          {cmd.shortcut}
                        </kbd>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </BentoCard>

          {/* Cell 3: Security Compliance Shield (Span 4) */}
          <BentoCard className="lg:col-span-4 min-h-[250px]">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--saas-accent)] mb-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>ZERO TRUST</span>
              </div>
              <h3 className="text-lg font-semibold text-slate-100">
                端到端合规护盾
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                细粒度审计日志与独立密钥托管，满足金融级安全基线。
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.06] bg-[#080A10] p-4">
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                <span className="absolute inset-0 rounded-full border border-dashed border-[rgba(var(--saas-accent-rgb),0.4)] animate-[spin_14s_linear_infinite]" />
                <span className="absolute inset-2 rounded-full border border-white/10" />
                <ShieldCheck className="h-7 w-7 text-[var(--saas-accent)]" />
              </div>
              <div className="flex flex-wrap gap-1.5 justify-end">
                {["SOC2 Type II", "ISO 27001", "等保三级", "国密 SM4"].map(
                  (badge) => (
                    <span
                      key={badge}
                      className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-slate-300"
                    >
                      {badge}
                    </span>
                  )
                )}
              </div>
            </div>
          </BentoCard>

          {/* Cell 4: Animated Deployment Pipeline (Span 8) */}
          <BentoCard className="lg:col-span-8 min-h-[250px]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--saas-accent)] mb-1.5">
                  <Play className="h-3.5 w-3.5" />
                  <span>ATOMIC PIPELINE</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-100">
                  原子化全链路部署管线
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  自动并行静态审计与灰度流量切分，一键演练 1.8 秒全量生效。
                </p>
              </div>
              <button
                type="button"
                onClick={runPipelineDemo}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-mono text-slate-200 hover:border-[rgba(var(--saas-accent-rgb),0.5)] hover:text-[var(--saas-accent)] transition-colors"
              >
                <Play className="h-3 w-3" />
                <span>{isRunningPipeline ? "执行中..." : "重新演练"}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PIPELINE_STAGES.map((stage, idx) => {
                const done = idx <= pipelineStep;
                const current = idx === pipelineStep;
                return (
                  <div
                    key={stage.id}
                    className={cn(
                      "rounded-xl border p-3 transition-colors duration-300",
                      current
                        ? "border-[rgba(var(--saas-accent-rgb),0.5)] bg-[rgba(var(--saas-accent-rgb),0.1)]"
                        : done
                          ? "border-emerald-400/25 bg-emerald-400/[0.05]"
                          : "border-white/[0.06] bg-[#080A10]"
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-[10px] text-slate-500">
                        0{idx + 1}
                      </span>
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          current
                            ? "bg-[var(--saas-accent)] animate-pulse"
                            : done
                              ? "bg-emerald-400"
                              : "bg-white/15"
                        )}
                      />
                    </div>
                    <div className="text-xs font-medium text-slate-100">
                      {stage.label}
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                      {stage.time}
                    </div>
                  </div>
                );
              })}
            </div>
          </BentoCard>

          {/* Cell 5: Chinese CJK Typography Metric (Span 6) */}
          <BentoCard className="lg:col-span-6 min-h-[210px]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--saas-accent)] mb-1.5">
                  <Type className="h-3.5 w-3.5" />
                  <span>CJK TYPOGRAPHY ENGINE</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-100">
                  中文原生字体栈与分词动效
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  内置 <code className="font-mono text-xs text-slate-300">Intl.Segmenter</code> 语义切词与国产系统字体优先回退，零海外 CDN 阻塞。
                </p>
              </div>
              <div className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-xl font-semibold text-slate-100">
                枢
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 font-mono text-xs">
              <div className="rounded-lg border border-white/[0.06] bg-[#080A10] px-3 py-2">
                <div className="text-[10px] text-slate-500">首屏字体阻塞</div>
                <div className="text-slate-100 font-semibold mt-0.5">0 ms</div>
              </div>
              <div className="rounded-lg border border-white/[0.06] bg-[#080A10] px-3 py-2">
                <div className="text-[10px] text-slate-500">动效帧率</div>
                <div className="text-[var(--saas-accent)] font-semibold mt-0.5">
                  60 fps
                </div>
              </div>
              <div className="rounded-lg border border-white/[0.06] bg-[#080A10] px-3 py-2">
                <div className="text-[10px] text-slate-500">分词精度</div>
                <div className="text-emerald-300 font-semibold mt-0.5">
                  zh-CN
                </div>
              </div>
            </div>
          </BentoCard>

          {/* Cell 6: Real-time Multiplayer Presence (Span 6) */}
          <BentoCard className="lg:col-span-6 min-h-[210px]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--saas-accent)] mb-1.5">
                  <Users className="h-3.5 w-3.5" />
                  <span>CRDT MULTIPLAYER</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-100">
                  千人并发无冲突协同
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  基于 CRDT 增量状态引擎，需求文档、架构图与发布清单实时同步。
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#080A10] px-4 py-3">
              <div className="flex items-center -space-x-2">
                {[
                  { name: "林", bg: "bg-sky-500/20 text-sky-300 border-sky-400/30" },
                  { name: "陈", bg: "bg-emerald-500/20 text-emerald-300 border-emerald-400/30" },
                  { name: "周", bg: "bg-violet-500/20 text-violet-300 border-violet-400/30" },
                  { name: "苏", bg: "bg-amber-500/20 text-amber-300 border-amber-400/30" },
                ].map((member) => (
                  <span
                    key={member.name}
                    className={cn(
                      "inline-flex h-8 w-8 items-center justify-center rounded-full border text-xs font-medium",
                      member.bg
                    )}
                  >
                    {member.name}
                  </span>
                ))}
                <span className="inline-flex h-8 items-center rounded-full border border-white/10 bg-white/[0.04] px-2.5 text-[11px] font-mono text-slate-300 ml-3">
                  +24 在线
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                CRDT 已同步
              </span>
            </div>
          </BentoCard>
        </div>
      </div>
    </section>
  );
}
