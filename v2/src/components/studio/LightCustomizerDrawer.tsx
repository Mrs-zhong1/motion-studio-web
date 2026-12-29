"use client";

import React, { useState, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  X,
  Download,
  Copy,
  Check,
  FileArchive,
  RotateCcw,
  Sparkles,
  SlidersHorizontal,
  Layers,
  Code2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Cpu,
} from "lucide-react";
import type {
  TemplateConfig,
  TemplateId,
  TemplateSectionSpec,
} from "@/lib/motion";
import {
  generateStandaloneTemplateHtml,
  buildTemplateDomesticPrompt,
  buildTemplateDeveloperPrompt,
  exportReactProjectZip,
  downloadTextFile,
  downloadBlob,
  copyToClipboard,
} from "@/lib/export";
import { cn } from "@/lib/utils";

export interface LightCustomizerDrawerProps {
  open: boolean;
  onClose: () => void;
  templateId: TemplateId;
  templateTitle: string;
  config: TemplateConfig;
  defaultConfig: TemplateConfig;
  sections: TemplateSectionSpec[];
  onChange: (next: TemplateConfig) => void;
}

const ACCENT_PRESETS: Record<TemplateId, { label: string; hex: string }[]> = {
  "cinema-stage": [
    { label: "鎏金香槟", hex: "#C9A86A" },
    { label: "银幕暖白", hex: "#E5E0D8" },
    { label: "冰蓝折射", hex: "#38BDF8" },
    { label: "绯红暗室", hex: "#DC2626" },
    { label: "松烟翡翠", hex: "#34D399" },
  ],
  agency: [
    { label: "朱砂暖红", hex: "#D94E28" },
    { label: "曜金琥珀", hex: "#C88A2B" },
    { label: "青黛松绿", hex: "#1F7A6E" },
    { label: "群青电蓝", hex: "#2563EB" },
    { label: "绛紫洋红", hex: "#C026D3" },
  ],
  saas: [
    { label: "星际青蓝", hex: "#38BDF8" },
    { label: "量子靛蓝", hex: "#818CF8" },
    { label: "翡翠极光", hex: "#34D399" },
    { label: "炽橙脉冲", hex: "#FB923C" },
    { label: "霓虹玫红", hex: "#F472B6" },
  ],
  "product-3d": [
    { label: "博朗炽橙", hex: "#F97316" },
    { label: "阳极钛银", hex: "#94A3B8" },
    { label: "钴蓝电弧", hex: "#3B82F6" },
    { label: "熔岩朱红", hex: "#EF4444" },
    { label: "冷翠荧光", hex: "#10B981" },
  ],
  editorial: [
    { label: "赤陶暖棕", hex: "#8C5A3C" },
    { label: "苔原橄榄", hex: "#5C6B47" },
    { label: "松烟徽墨", hex: "#262624" },
    { label: "靛蓝印泥", hex: "#2E4C6D" },
    { label: "朱砂藏红", hex: "#A83B2C" },
  ],
  architecture: [
    { label: "雪松原木", hex: "#9A6B4C" },
    { label: "清水灰岩", hex: "#6B7075" },
    { label: "青石板岩", hex: "#3B4A54" },
    { label: "苔藓古铜", hex: "#5A6E58" },
    { label: "耐候锈红", hex: "#8E4A36" },
  ],
  cinematic: [
    { label: "钨丝琥珀", hex: "#EAB308" },
    { label: "银幕绯红", hex: "#DC2626" },
    { label: "冷调冰蓝", hex: "#38BDF8" },
    { label: "霓虹青绿", hex: "#2DD4BF" },
    { label: "复古胶片橙", hex: "#F97316" },
  ],
  fashion: [
    { label: "高定绯红", hex: "#991B1B" },
    { label: "曜石炭黑", hex: "#1C1917" },
    { label: "香槟鎏金", hex: "#B4976C" },
    { label: "松林深绿", hex: "#14532D" },
    { label: "皇家钴蓝", hex: "#1E3A8A" },
  ],
  gallery: [
    { label: "群青克莱因", hex: "#1D4ED8" },
    { label: "朱砂印红", hex: "#C2410C" },
    { label: "策展古铜", hex: "#854D0E" },
    { label: "展墙石板", hex: "#475569" },
    { label: "画廊徽墨", hex: "#111827" },
  ],
  "spatial-3d": [
    { label: "曜金星芒", hex: "#D4AF37" },
    { label: "深海冰蓝", hex: "#38BDF8" },
    { label: "量子紫晶", hex: "#A78BFA" },
    { label: "极光翡翠", hex: "#34D399" },
    { label: "熔岩朱砂", hex: "#F97316" },
  ],
  "infinite-portfolio": [
    { label: "工坊翠绿", hex: "#22C55E" },
    { label: "冰川天蓝", hex: "#38BDF8" },
    { label: "电光紫罗兰", hex: "#A78BFA" },
    { label: "暖砂琥珀", hex: "#F59E0B" },
    { label: "霓虹洋红", hex: "#EC4899" },
  ],
  "interactive-pitch": [
    { label: "星图天蓝", hex: "#38BDF8" },
    { label: "增长翡翠", hex: "#10B981" },
    { label: "资本靛蓝", hex: "#818CF8" },
    { label: "旗舰琥珀", hex: "#F59E0B" },
    { label: "极简纯白", hex: "#F8FAFC" },
  ],
  "particle-morph": [
    { label: "星尘冰蓝", hex: "#38BDF8" },
    { label: "星云紫晶", hex: "#A78BFA" },
    { label: "极光翡翠", hex: "#34D399" },
    { label: "超新星琥珀", hex: "#F59E0B" },
    { label: "脉冲玫红", hex: "#F472B6" },
  ],
  "morph-studio-3d": [
    { label: "鎏金琥珀", hex: "#F59E0B" },
    { label: "液态液银", hex: "#E2E8F0" },
    { label: "虹彩青蓝", hex: "#38BDF8" },
    { label: "全息紫晶", hex: "#A78BFA" },
    { label: "熔岩绯红", hex: "#F43F5E" },
  ],
  "creator-persona": [
    { label: "霓虹紫晶", hex: "#A78BFA" },
    { label: "极光青蓝", hex: "#38BDF8" },
    { label: "薄荷翡翠", hex: "#34D399" },
    { label: "香槟暖金", hex: "#E2C7B5" },
    { label: "珊瑚脉冲", hex: "#FB7185" },
  ],
  "prism-optics": [
    { label: "棱镜冰蓝", hex: "#38BDF8" },
    { label: "色散紫罗兰", hex: "#818CF8" },
    { label: "长虹暖金", hex: "#F59E0B" },
    { label: "翠光折射", hex: "#2DD4BF" },
    { label: "洋红光晕", hex: "#F472B6" },
  ],
  "depth-tunnel": [
    { label: "暖砂香槟", hex: "#E2C7B5" },
    { label: "穹顶冰蓝", hex: "#38BDF8" },
    { label: "鎏金余晖", hex: "#C9A86A" },
    { label: "冷雾钛银", hex: "#CBD5E1" },
    { label: "苔原翡翠", hex: "#34D399" },
  ],
  "gravity-playground": [
    { label: "引力炽橙", hex: "#FF5E3A" },
    { label: "酸橙荧光", hex: "#A3E635" },
    { label: "电光天蓝", hex: "#38BDF8" },
    { label: "脉冲紫晶", hex: "#A78BFA" },
    { label: "糖果玫红", hex: "#FB7185" },
  ],
  "web-os-studio": [
    { label: "视窗冰蓝", hex: "#38BDF8" },
    { label: "极光紫晶", hex: "#A78BFA" },
    { label: "翡翠终端", hex: "#34D399" },
    { label: "暖金桌面", hex: "#F59E0B" },
    { label: "珊瑚聚焦", hex: "#FB7185" },
  ],
  "scroll-explode": [
    { label: "精密炽橙", hex: "#F97316" },
    { label: "阳极钛银", hex: "#94A3B8" },
    { label: "声学电蓝", hex: "#38BDF8" },
    { label: "激光翡翠", hex: "#10B981" },
    { label: "红宝石腔", hex: "#EF4444" },
  ],
  "liquid-ink-reveal": [
    { label: "熔融鎏金", hex: "#D4AF37" },
    { label: "液态水银", hex: "#E2E8F0" },
    { label: "青黛松烟", hex: "#34D399" },
    { label: "朱砂印泥", hex: "#E11D48" },
    { label: "冰川釉蓝", hex: "#38BDF8" },
  ],
  "scrollytelling-reel": [
    { label: "银幕绯红", hex: "#E11D48" },
    { label: "胶片琥珀", hex: "#F59E0B" },
    { label: "冷调冰蓝", hex: "#38BDF8" },
    { label: "霓虹翡翠", hex: "#10B981" },
    { label: "紫晶暗房", hex: "#A78BFA" },
  ],
  "globe-storyteller": [
    { label: "星际冰蓝", hex: "#38BDF8" },
    { label: "极光翡翠", hex: "#34D399" },
    { label: "经纬鎏金", hex: "#F59E0B" },
    { label: "量子靛蓝", hex: "#818CF8" },
    { label: "航线珊瑚", hex: "#FB7185" },
  ],
  "blank-canvas": [
    { label: "天穹青", hex: "#38BDF8" },
    { label: "柔光金", hex: "#E5C17B" },
    { label: "电光紫", hex: "#A855F7" },
    { label: "珊瑚粉", hex: "#F472B6" },
  ],
};

export function LightCustomizerDrawer({
  open,
  onClose,
  templateId,
  templateTitle,
  config,
  defaultConfig,
  sections,
  onChange,
}: LightCustomizerDrawerProps) {
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<"domestic" | "dev" | null>(null);
  const [zipLoading, setZipLoading] = useState(false);
  const [showDevPrompt, setShowDevPrompt] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const updateField = <K extends keyof TemplateConfig>(
    key: K,
    value: TemplateConfig[K]
  ) => {
    onChange({
      ...config,
      [key]: value,
    });
  };

  const toggleSection = (sectionId: string) => {
    const current = config.enabledSections[sectionId] !== false;
    onChange({
      ...config,
      enabledSections: {
        ...config.enabledSections,
        [sectionId]: !current,
      },
    });
  };

  const handleReset = () => {
    onChange({
      ...defaultConfig,
      enabledSections: { ...defaultConfig.enabledSections },
    });
    showToast("已恢复模板默认配置");
  };

  const handleDownloadHtml = () => {
    const html = generateStandaloneTemplateHtml(templateId, config);
    const filename = `motion-studio-${templateId}-standalone.html`;
    downloadTextFile(filename, html, "text/html;charset=utf-8");
    showToast("独立 HTML 已下载！双击文件即可在浏览器本地预览");
  };

  const handleCopyDomesticPrompt = async () => {
    const prompt = buildTemplateDomesticPrompt(templateId, config);
    const ok = await copyToClipboard(prompt);
    if (ok) {
      setCopiedKey("domestic");
      showToast("已复制 AI 提示词，可直接粘贴生成单文件网页！");
      window.setTimeout(() => setCopiedKey(null), 2200);
    } else {
      showToast("复制失败，请检查浏览器剪贴板权限");
    }
  };

  const handleCopyDevPrompt = async () => {
    const prompt = buildTemplateDeveloperPrompt(templateId, config);
    const ok = await copyToClipboard(prompt);
    if (ok) {
      setCopiedKey("dev");
      showToast("已复制开发者 React + GSAP 工程 Prompt！");
      window.setTimeout(() => setCopiedKey(null), 2200);
    } else {
      showToast("复制失败，请检查浏览器剪贴板权限");
    }
  };

  const handleDownloadZip = async () => {
    if (zipLoading) return;
    setZipLoading(true);
    try {
      const blob = await exportReactProjectZip(templateId, config);
      downloadBlob(`motion-studio-${templateId}-react.zip`, blob);
      showToast("Vite + React 源码工程 Zip 已开始下载");
    } catch {
      showToast("打包失败，请稍后重试");
    } finally {
      setZipLoading(false);
    }
  };

  const presets = ACCENT_PRESETS[templateId];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[3px]"
          onClick={onClose}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="轻编辑与一键导出面板"
            data-lenis-prevent
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 36 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-full w-full max-w-[440px] flex-col border-l border-white/12 bg-[#0B0D14]/96 text-slate-100 shadow-[-24px_0_64px_rgba(0,0,0,0.65)] backdrop-blur-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-sky-400" />
                  <h2 className="text-sm font-semibold tracking-tight text-white">
                    轻编辑与零门槛导出
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  当前模板：{templateTitle} · 所改即所得
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleReset}
                  title="恢复默认配置"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>重置</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="关闭编辑面板"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div
              data-lenis-prevent
              className="flex-1 overflow-y-auto px-5 py-5 space-y-6"
            >
              {/* Section 1: Content & Palette */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                    内容与品牌配色
                  </h3>
                  <span className="text-[11px] text-slate-500">实时生效</span>
                </div>

                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="studio-brand-name"
                      className="mb-1.5 block text-xs font-medium text-slate-300"
                    >
                      品牌 / 工作室名称
                    </label>
                    <input
                      id="studio-brand-name"
                      type="text"
                      value={config.brandName}
                      onChange={(e) => updateField("brandName", e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white outline-none transition-colors focus:border-sky-400/60 focus:bg-white/[0.06]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="studio-hero-title"
                      className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-300"
                    >
                      <span>首屏主标题</span>
                      <span className="text-[10px] text-slate-500">
                        支持换行符分隔多行
                      </span>
                    </label>
                    <textarea
                      id="studio-hero-title"
                      rows={2}
                      value={config.heroTitle}
                      onChange={(e) => updateField("heroTitle", e.target.value)}
                      className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white outline-none transition-colors focus:border-sky-400/60 focus:bg-white/[0.06]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="studio-hero-subtitle"
                      className="mb-1.5 block text-xs font-medium text-slate-300"
                    >
                      副标题 / 品牌宣言
                    </label>
                    <textarea
                      id="studio-hero-subtitle"
                      rows={3}
                      value={config.heroSubtitle}
                      onChange={(e) =>
                        updateField("heroSubtitle", e.target.value)
                      }
                      className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs leading-relaxed text-slate-200 outline-none transition-colors focus:border-sky-400/60 focus:bg-white/[0.06]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="studio-cta-text"
                      className="mb-1.5 block text-xs font-medium text-slate-300"
                    >
                      主行动按钮文案 (CTA)
                    </label>
                    <input
                      id="studio-cta-text"
                      type="text"
                      value={config.ctaText}
                      onChange={(e) => updateField("ctaText", e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white outline-none transition-colors focus:border-sky-400/60 focus:bg-white/[0.06]"
                    />
                  </div>

                  {/* Accent Color */}
                  <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">
                        品牌强调色
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label="自定义品牌强调色"
                          value={config.accentColor}
                          onChange={(e) =>
                            updateField("accentColor", e.target.value)
                          }
                          className="h-6 w-6 cursor-pointer rounded border border-white/20 bg-transparent p-0"
                        />
                        <span className="font-mono text-xs text-slate-300 uppercase">
                          {config.accentColor}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {presets.map((swatch) => {
                        const active =
                          config.accentColor.toLowerCase() ===
                          swatch.hex.toLowerCase();
                        return (
                          <button
                            key={swatch.hex}
                            type="button"
                            onClick={() =>
                              updateField("accentColor", swatch.hex)
                            }
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] transition-all",
                              active
                                ? "border-white/40 bg-white/12 text-white"
                                : "border-white/[0.08] bg-white/[0.03] text-slate-400 hover:text-white"
                            )}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: swatch.hex }}
                            />
                            <span>{swatch.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Motion Speed + WebGL Toggle */}
                  <div className="grid grid-cols-1 gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-300">
                          全局动效节奏
                        </span>
                        <span className="font-mono text-sky-300">
                          {config.motionSpeed.toFixed(1)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={2.0}
                        step={0.1}
                        value={config.motionSpeed}
                        onChange={(e) =>
                          updateField("motionSpeed", parseFloat(e.target.value))
                        }
                        className="w-full accent-sky-400 cursor-pointer"
                      />
                      <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                        <span>0.5x 电影缓释</span>
                        <span>1.0x 标准</span>
                        <span>2.0x 疾速</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-white/[0.06] pt-3">
                      <div className="flex items-center gap-2">
                        <Cpu className="h-3.5 w-3.5 text-slate-400" />
                        <div>
                          <div className="text-xs font-medium text-slate-200">
                            启用 WebGL 实时着色器
                          </div>
                          <div className="text-[11px] text-slate-500">
                            关闭时自动降级为低功耗 CSS 光效
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={config.enableWebGL}
                        onClick={() =>
                          updateField("enableWebGL", !config.enableWebGL)
                        }
                        className={cn(
                          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
                          config.enableWebGL
                            ? "border-sky-400/50 bg-sky-500/35"
                            : "border-white/15 bg-white/10"
                        )}
                      >
                        <span
                          className={cn(
                            "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform",
                            config.enableWebGL
                              ? "translate-x-5.5"
                              : "translate-x-1"
                          )}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 2: Modular Section Toggles */}
              <section className="space-y-3 border-t border-white/[0.08] pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-sky-400" />
                    自由组合页面区块
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    已启用{" "}
                    {
                      sections.filter(
                        (s) => config.enabledSections[s.id] !== false
                      ).length
                    }
                    /{sections.length}
                  </span>
                </div>

                <div className="space-y-2">
                  {sections.map((section) => {
                    const enabled = config.enabledSections[section.id] !== false;
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => toggleSection(section.id)}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all",
                          enabled
                            ? "border-sky-400/25 bg-sky-400/[0.06]"
                            : "border-white/[0.07] bg-white/[0.02] opacity-65 hover:opacity-90"
                        )}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-slate-100">
                            {section.label}
                          </div>
                          {section.description && (
                            <div className="mt-0.5 truncate text-[11px] text-slate-400">
                              {section.description}
                            </div>
                          )}
                        </div>
                        <span
                          className={cn(
                            "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors",
                            enabled
                              ? "border-sky-400/50 bg-sky-400/40"
                              : "border-white/15 bg-white/10"
                          )}
                        >
                          <span
                            className={cn(
                              "inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform",
                              enabled ? "translate-x-4.5" : "translate-x-0.5"
                            )}
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Section 3: Domestic Zero-Setup 3 Big Output Buttons */}
              <section className="space-y-3 border-t border-white/[0.08] pt-5 pb-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    一键导出
                  </h3>
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                    零环境直出
                  </span>
                </div>

                {/* Button 1: Standalone HTML */}
                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-sky-400/40 bg-gradient-to-r from-sky-500/25 via-indigo-500/20 to-sky-400/15 px-4 py-3.5 text-left transition-all hover:border-sky-300/70 hover:shadow-[0_0_28px_rgba(56,189,248,0.2)]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-400/20 text-sky-300">
                      <Download className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold text-white">
                        <span>下载独立成品 HTML</span>
                        <span className="rounded-full bg-sky-400/25 px-2 py-0.5 text-[10px] font-medium text-sky-200">
                          推荐 · 双击即跑
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-300">
                        包含全部文案、配色、区块开关与动效，零构建直接打开
                      </p>
                    </div>
                  </div>
                </button>

                {/* Button 2: AI Prompt */}
                <div className="rounded-2xl border border-white/12 bg-white/[0.04] overflow-hidden">
                  <button
                    type="button"
                    onClick={handleCopyDomesticPrompt}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.05]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/18 text-fuchsia-300">
                        {copiedKey === "domestic" ? (
                          <Check className="h-5 w-5 text-emerald-300" />
                        ) : (
                          <Copy className="h-5 w-5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">
                          {copiedKey === "domestic"
                            ? "已复制 AI 提示词"
                            : "复制 AI 提示词"}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          包含当前全部文案、配色与参数，直接生成可预览单文件网页
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* Expandable Developer React Prompt */}
                  <div className="border-t border-white/[0.06] bg-black/20">
                    <button
                      type="button"
                      onClick={() => setShowDevPrompt((v) => !v)}
                      className="flex w-full items-center justify-between px-4 py-2 text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Code2 className="h-3.5 w-3.5" />
                        <span>开发者模式：React 工程提示词</span>
                      </span>
                      {showDevPrompt ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                    {showDevPrompt && (
                      <div className="px-4 pb-3 pt-1">
                        <button
                          type="button"
                          onClick={handleCopyDevPrompt}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10"
                        >
                          {copiedKey === "dev" ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-300" />
                              <span>已复制开发者 React Prompt</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>复制开发者 React + GSAP Prompt</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Button 3: Vite + React Zip */}
                <button
                  type="button"
                  disabled={zipLoading}
                  onClick={handleDownloadZip}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.03] px-4 py-3.5 text-left transition-all hover:border-white/25 hover:bg-white/[0.06] disabled:opacity-60"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                      {zipLoading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <FileArchive className="h-5 w-5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">
                        {zipLoading
                          ? "正在打包 Vite + React 工程..."
                          : "下载 Vite + React 工程 Zip"}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        含完整 package.json、Tailwind、GSAP、Lenis 与中文部署说明
                      </p>
                    </div>
                  </div>
                </button>
              </section>
            </div>

            {/* Toast Banner */}
            <AnimatePresence>
              {toast && (
                <motion.div
                  initial={{ y: 16, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 12, opacity: 0 }}
                  className="pointer-events-none absolute inset-x-4 bottom-4 z-20 rounded-xl border border-emerald-400/35 bg-[#0A1916]/95 px-4 py-2.5 text-xs font-medium text-emerald-200 shadow-2xl backdrop-blur-md flex items-center gap-2"
                >
                  <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{toast}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
