"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  SlidersHorizontal,
  ArrowLeft,
  Sparkles,
  ChevronDown,
  Check,
} from "lucide-react";
import type {
  TemplateConfig,
  TemplateId,
  TemplateSectionSpec,
} from "@/lib/motion";
import {
  AgencyTemplate,
  DEFAULT_AGENCY_CONFIG,
  AGENCY_SECTIONS,
} from "@/templates/agency";
import {
  SaasTemplate,
  DEFAULT_SAAS_CONFIG,
  SAAS_SECTIONS,
} from "@/templates/saas";
import {
  Product3DTemplate,
  DEFAULT_PRODUCT3D_CONFIG,
  PRODUCT3D_SECTIONS,
} from "@/templates/product-3d";
import {
  EditorialTemplate,
  DEFAULT_EDITORIAL_CONFIG,
  EDITORIAL_SECTIONS,
} from "@/templates/editorial";
import {
  ArchitectureTemplate,
  DEFAULT_ARCHITECTURE_CONFIG,
  ARCHITECTURE_SECTIONS,
} from "@/templates/architecture";
import {
  CinematicTemplate,
  DEFAULT_CINEMATIC_CONFIG,
  CINEMATIC_SECTIONS,
} from "@/templates/cinematic";
import {
  FashionTemplate,
  DEFAULT_FASHION_CONFIG,
  FASHION_SECTIONS,
} from "@/templates/fashion";
import {
  GalleryTemplate,
  DEFAULT_GALLERY_CONFIG,
  GALLERY_SECTIONS,
} from "@/templates/gallery";
import { LightCustomizerDrawer } from "./LightCustomizerDrawer";
import { cn } from "@/lib/utils";

export interface TemplatePreviewClientProps {
  slug: TemplateId;
}

interface TemplateRegistryEntry {
  slug: TemplateId;
  shortName: string;
  title: string;
  brand: string;
  styleTag: string;
  dotColor: string;
  defaultConfig: TemplateConfig;
  sections: TemplateSectionSpec[];
}

const TEMPLATE_LIST: TemplateRegistryEntry[] = [
  {
    slug: "agency",
    shortName: "创意机构",
    title: "创意机构旗舰 · 光影工坊",
    brand: "LUME STUDIO",
    styleTag: "编排美学 · 米白/曜黑",
    dotColor: "#D94E28",
    defaultConfig: DEFAULT_AGENCY_CONFIG,
    sections: AGENCY_SECTIONS,
  },
  {
    slug: "saas",
    shortName: "现代 SaaS",
    title: "现代 SaaS 旗舰 · 星枢 OS",
    brand: "NEXUS OS",
    styleTag: "暗曜工程 · 微光 Bento",
    dotColor: "#38BDF8",
    defaultConfig: DEFAULT_SAAS_CONFIG,
    sections: SAAS_SECTIONS,
  },
  {
    slug: "product-3d",
    shortName: "3D 硬件",
    title: "3D 硬件旗舰 · 声律实验室",
    brand: "AURA ONE",
    styleTag: "工业精密 · Three.js 展台",
    dotColor: "#F97316",
    defaultConfig: DEFAULT_PRODUCT3D_CONFIG,
    sections: PRODUCT3D_SECTIONS,
  },
  {
    slug: "editorial",
    shortName: "文化杂志",
    title: "文化杂志旗舰 · 器物志",
    brand: "MONOGRAPH",
    styleTag: "纸本画报 · Kinfolk 叙事",
    dotColor: "#8C5A3C",
    defaultConfig: DEFAULT_EDITORIAL_CONFIG,
    sections: EDITORIAL_SECTIONS,
  },
  {
    slug: "architecture",
    shortName: "建筑空间",
    title: "建筑空间旗舰 · 筑境空间",
    brand: "KOMA ARCHITECTS",
    styleTag: "清水混凝土 · 瑞士网格",
    dotColor: "#9A6B4C",
    defaultConfig: DEFAULT_ARCHITECTURE_CONFIG,
    sections: ARCHITECTURE_SECTIONS,
  },
  {
    slug: "cinematic",
    shortName: "电影首映",
    title: "电影首映旗舰 · 暗房影业",
    brand: "NOCTURNE FILMS",
    styleTag: "2.39:1 宽银幕 · 35mm 颗粒",
    dotColor: "#EAB308",
    defaultConfig: DEFAULT_CINEMATIC_CONFIG,
    sections: CINEMATIC_SECTIONS,
  },
  {
    slug: "fashion",
    shortName: "高定时装",
    title: "高定时装旗舰 · 素序高定",
    brand: "ATELIER VERA",
    styleTag: "纯白画廊 · 瑞士高定",
    dotColor: "#991B1B",
    defaultConfig: DEFAULT_FASHION_CONFIG,
    sections: FASHION_SECTIONS,
  },
  {
    slug: "gallery",
    shortName: "当代艺术展",
    title: "当代艺术展旗舰 · 白盒美术馆",
    brand: "KUNSTHALLE",
    styleTag: "白盒策展 · 语音灯箱",
    dotColor: "#1D4ED8",
    defaultConfig: DEFAULT_GALLERY_CONFIG,
    sections: GALLERY_SECTIONS,
  },
];

const TEMPLATE_MAP: Record<TemplateId, TemplateRegistryEntry> =
  TEMPLATE_LIST.reduce(
    (acc, item) => {
      acc[item.slug] = item;
      return acc;
    },
    {} as Record<TemplateId, TemplateRegistryEntry>
  );

export function TemplatePreviewClient({ slug }: TemplatePreviewClientProps) {
  const entry = TEMPLATE_MAP[slug] ?? TEMPLATE_MAP.agency;
  const { defaultConfig, sections, title: templateTitle } = entry;

  const [config, setConfig] = useState<TemplateConfig>(() => ({
    ...defaultConfig,
    enabledSections: { ...defaultConfig.enabledSections },
  }));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setConfig({
      ...entry.defaultConfig,
      enabledSections: { ...entry.defaultConfig.enabledSections },
    });
    setSwitcherOpen(false);
  }, [slug, entry.defaultConfig]);

  useEffect(() => {
    if (!switcherOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        switcherRef.current &&
        !switcherRef.current.contains(e.target as Node)
      ) {
        setSwitcherOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSwitcherOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [switcherOpen]);

  const renderTemplate = () => {
    switch (slug) {
      case "agency":
        return <AgencyTemplate config={config} />;
      case "saas":
        return <SaasTemplate config={config} />;
      case "product-3d":
        return <Product3DTemplate config={config} />;
      case "editorial":
        return <EditorialTemplate config={config} />;
      case "architecture":
        return <ArchitectureTemplate config={config} />;
      case "cinematic":
        return <CinematicTemplate config={config} />;
      case "fashion":
        return <FashionTemplate config={config} />;
      case "gallery":
        return <GalleryTemplate config={config} />;
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-clip">
      {/* Floating Top-Right Studio Bar (placed below template h-16 navbar so it never overlaps) */}
      <div className="fixed top-[74px] right-2.5 sm:right-5 z-40 flex items-center gap-1 sm:gap-1.5 rounded-2xl border border-white/15 bg-[#0B0D14]/90 p-1 sm:p-1.5 text-[11px] sm:text-xs text-slate-200 shadow-[0_14px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl max-w-[calc(100vw-20px)]">
        <Link
          href="/"
          title="返回平台首页"
          aria-label="返回平台首页"
          className="inline-flex items-center gap-1 rounded-xl px-2 py-1.5 sm:px-2.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">返回平台</span>
        </Link>

        <span className="h-4 w-px bg-white/12 shrink-0" aria-hidden="true" />

        {/* Compact 8-Template Popover Switcher */}
        <div ref={switcherRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setSwitcherOpen((prev) => !prev)}
            aria-expanded={switcherOpen}
            aria-haspopup="listbox"
            aria-label="切换旗舰模板"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap",
              switcherOpen
                ? "border-white/25 bg-white/12 text-white"
                : "border-white/[0.08] bg-white/[0.05] text-slate-100 hover:bg-white/10"
            )}
          >
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: entry.dotColor }}
            />
            <span>{entry.shortName}</span>
            <span className="hidden md:inline text-[10px] font-mono text-slate-400">
              · 8 套
            </span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 text-slate-400 transition-transform duration-200",
                switcherOpen && "rotate-180 text-white"
              )}
            />
          </button>

          <AnimatePresence>
            {switcherOpen && (
              <motion.div
                role="listbox"
                aria-label="选择 8 大旗舰模板"
                data-lenis-prevent
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-[-96px] sm:right-0 top-[calc(100%+10px)] z-50 w-[min(308px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-white/15 bg-[#0B0D14]/96 p-1.5 shadow-[0_20px_60px_rgba(0,0,0,0.65)] backdrop-blur-2xl"
              >
                <div className="flex items-center justify-between px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  <span>8 大行业旗舰模板</span>
                  <span>SWITCH</span>
                </div>
                <div className="mt-0.5 flex flex-col gap-0.5 max-h-[min(65vh,460px)] overflow-y-auto overscroll-contain">
                  {TEMPLATE_LIST.map((item) => {
                    const active = item.slug === slug;
                    return (
                      <Link
                        key={item.slug}
                        href={`/templates/${item.slug}`}
                        role="option"
                        aria-selected={active}
                        onClick={() => setSwitcherOpen(false)}
                        className={cn(
                          "group flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 transition-colors",
                          active
                            ? "bg-white/12 text-white"
                            : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0 ring-2 ring-white/15"
                            style={{ backgroundColor: item.dotColor }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-medium truncate">
                              <span>{item.shortName}</span>
                              <span className="text-[10px] font-mono text-slate-400 truncate">
                                {item.brand}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {item.styleTag}
                            </div>
                          </div>
                        </div>
                        {active && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                        )}
                      </Link>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          data-cursor-magnetic
          className="inline-flex items-center gap-1 sm:gap-1.5 rounded-xl border border-sky-400/40 bg-gradient-to-r from-sky-500/25 to-indigo-500/25 px-2.5 py-1.5 sm:px-3 font-semibold text-white transition-all hover:border-sky-300/70 hover:from-sky-500/35 hover:to-indigo-500/35 shrink-0 whitespace-nowrap"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-sky-300" />
          <span>轻编辑与导出</span>
          <Sparkles className="hidden sm:inline h-3 w-3 text-sky-300" />
        </button>
      </div>

      {/* Full-Bleed Live Flagship Template */}
      {renderTemplate()}

      {/* Slide-Over Light Customizer & Domestic Export Drawer */}
      <LightCustomizerDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        templateId={slug}
        templateTitle={templateTitle}
        config={config}
        defaultConfig={defaultConfig}
        sections={sections}
        onChange={setConfig}
      />
    </div>
  );
}
