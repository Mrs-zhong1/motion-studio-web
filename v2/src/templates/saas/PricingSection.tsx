"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

type BillingCycle = "monthly" | "yearly";

interface PricingTier {
  id: string;
  name: string;
  en: string;
  description: string;
  monthlyPrice: number | null;
  yearlyPrice: number | null;
  unit: string;
  featured?: boolean;
  badge?: string;
  cta: string;
  features: string[];
}

const PRICING_TIERS: PricingTier[] = [
  {
    id: "explore",
    name: "探索版",
    en: "EXPLORER",
    description: "适合独立开发者与早期产品团队快速验证研发闭环。",
    monthlyPrice: 0,
    yearlyPrice: 0,
    unit: "/ 席位 / 月",
    cta: "免费开始",
    features: [
      "最多 5 名团队成员与 3 个活跃工作区",
      "基础信号采集与 GitHub 双向同步",
      "全球边缘预览环境（每月 100 次构建）",
      "社区工单与标准文档支持",
    ],
  },
  {
    id: "pro",
    name: "专业版",
    en: "PRO STUDIO",
    description: "为高速迭代的成长型工程与产品团队提供完整 AI 编排能力。",
    monthlyPrice: 129,
    yearlyPrice: 99,
    unit: "/ 席位 / 月",
    featured: true,
    badge: "最受欢迎",
    cta: "开启 14 天试用",
    features: [
      "无限成员与无限项目迭代泳道",
      "AI 智能体自动拆解需求与回归测试生成",
      "全球 38 节点金丝雀发布与 300ms 原子回滚",
      "全链路 OpenTelemetry 追踪与 ⌘K 语义检索",
      "优先响应 SLA（2 小时内工程师接入）",
    ],
  },
  {
    id: "enterprise",
    name: "企业旗舰版",
    en: "ENTERPRISE",
    description: "面向大型研发组织，提供私有化部署、零信任合规与专属架构师。",
    monthlyPrice: null,
    yearlyPrice: null,
    unit: "按组织定制",
    cta: "预约架构演示",
    features: [
      "混合云 / 专有云 VPC 独立部署选项",
      "SAML SSO、SCIM 同步与细粒度 RBAC 审计",
      "国密 SM4 独立密钥托管与等保三级合规包",
      "99.99% 金融级可用性 SLA 协议保障",
      "专属解决方案架构师与季度性能巡检",
    ],
  },
];

export interface PricingSectionProps {
  motionSpeed: number;
  ctaText: string;
}

export function PricingSection({ motionSpeed, ctaText }: PricingSectionProps) {
  const [billing, setBilling] = useState<BillingCycle>("yearly");

  const springConfig = useMemo(() => {
    const speed = Math.max(0.5, Math.min(motionSpeed, 2.5));
    return {
      type: "spring" as const,
      stiffness: Math.round(420 * speed),
      damping: Math.round(34 * Math.sqrt(speed)),
    };
  }, [motionSpeed]);

  return (
    <section
      id="pricing"
      className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8 border-t border-white/[0.08]"
    >
      <div className="mx-auto max-w-6xl">
        {/* Header + billing cycle toggle */}
        <div className="flex flex-col items-start md:items-center md:text-center mb-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-xs font-mono tracking-wider text-slate-300 mb-4">
            <Layers className="h-3.5 w-3.5 text-[var(--saas-accent)]" />
            <span>TRANSPARENT PRICING // 弹性订阅方案</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-slate-100 leading-tight">
            按团队节奏平滑扩展，
            <span className="text-slate-400">无隐性计费陷阱</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-400 max-w-xl">
            随时按席位升降配，所有方案均包含完整中文原生工作台与无损数据导出。
          </p>

          {/* Motion layoutId billing toggle */}
          <div className="mt-8 inline-flex items-center rounded-full border border-white/[0.1] bg-[#0D0F16] p-1">
            {(
              [
                { id: "monthly" as const, label: "月付方案" },
                { id: "yearly" as const, label: "年付方案", tag: "省 23%" },
              ] as const
            ).map((opt) => {
              const active = billing === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBilling(opt.id)}
                  data-cursor-magnetic
                  className={cn(
                    "relative rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition-colors",
                    active ? "text-slate-100" : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="saas-billing-toggle"
                      transition={springConfig}
                      className="absolute inset-0 rounded-full border border-[rgba(var(--saas-accent-rgb),0.45)] bg-[rgba(var(--saas-accent-rgb),0.16)]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span>{opt.label}</span>
                    {"tag" in opt && opt.tag && (
                      <span className="rounded-full bg-[var(--saas-accent)]/20 px-1.5 py-0.5 font-mono text-[10px] text-[var(--saas-accent)]">
                        {opt.tag}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3-tier pricing cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
          {PRICING_TIERS.map((tier) => {
            const price =
              billing === "yearly" ? tier.yearlyPrice : tier.monthlyPrice;
            return (
              <div
                key={tier.id}
                className={cn(
                  "relative flex flex-col justify-between rounded-2xl border p-6 sm:p-7 transition-colors",
                  tier.featured
                    ? "border-[rgba(var(--saas-accent-rgb),0.45)] bg-[#0E121B] shadow-[0_0_50px_rgba(var(--saas-accent-rgb),0.09)]"
                    : "border-white/[0.08] bg-[#0B0D14] hover:border-white/[0.15]"
                )}
              >
                {/* Luminous top hairline on featured tier */}
                {tier.featured && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 top-0 h-px"
                    style={{
                      background:
                        "linear-gradient(90deg, transparent, var(--saas-accent), transparent)",
                    }}
                  />
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div>
                      <span className="font-mono text-[10px] tracking-widest text-slate-500">
                        {tier.en}
                      </span>
                      <h3 className="text-xl font-semibold text-slate-100">
                        {tier.name}
                      </h3>
                    </div>
                    {tier.badge && (
                      <span className="rounded-full border border-[rgba(var(--saas-accent-rgb),0.38)] bg-[rgba(var(--saas-accent-rgb),0.14)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--saas-accent)]">
                        {tier.badge}
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-slate-400 leading-relaxed min-h-[42px]">
                    {tier.description}
                  </p>

                  {/* Animated price display */}
                  <div className="mt-6 mb-6 flex items-baseline gap-1.5 border-y border-white/[0.06] py-5">
                    {price === null ? (
                      <div className="text-3xl font-semibold tracking-tight text-slate-100">
                        定制报价
                      </div>
                    ) : (
                      <>
                        <span className="text-lg font-medium text-slate-400">
                          ¥
                        </span>
                        <div className="relative h-10 overflow-hidden flex items-center">
                          <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span
                              key={`${tier.id}-${billing}`}
                              initial={{ y: 18, opacity: 0 }}
                              animate={{ y: 0, opacity: 1 }}
                              exit={{ y: -18, opacity: 0 }}
                              transition={springConfig}
                              className="inline-block font-mono text-4xl font-semibold tracking-tight text-slate-100 tabular-nums"
                            >
                              {price}
                            </motion.span>
                          </AnimatePresence>
                        </div>
                        <span className="text-xs text-slate-500 ml-1">
                          {tier.unit}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Feature list */}
                  <ul className="space-y-3 mb-8">
                    {tier.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2.5 text-sm text-slate-300"
                      >
                        <Check
                          className={cn(
                            "h-4 w-4 mt-0.5 shrink-0",
                            tier.featured
                              ? "text-[var(--saas-accent)]"
                              : "text-slate-400"
                          )}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href="#cta"
                  data-cursor-magnetic
                  className={cn(
                    "inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all",
                    tier.featured
                      ? "bg-[var(--saas-accent)] text-[#06080D] hover:brightness-110 shadow-[0_8px_28px_rgba(var(--saas-accent-rgb),0.28)]"
                      : "border border-white/[0.1] bg-white/[0.04] text-slate-100 hover:bg-white/[0.08] hover:border-white/[0.18]"
                  )}
                >
                  <span>{tier.featured ? ctaText : tier.cta}</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
