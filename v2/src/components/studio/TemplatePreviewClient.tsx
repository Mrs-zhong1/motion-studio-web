"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SlidersHorizontal, ArrowLeft, Sparkles } from "lucide-react";
import type { TemplateConfig, TemplateId } from "@/lib/motion";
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
import { LightCustomizerDrawer } from "./LightCustomizerDrawer";
import { cn } from "@/lib/utils";

export interface TemplatePreviewClientProps {
  slug: TemplateId;
}

export function TemplatePreviewClient({ slug }: TemplatePreviewClientProps) {
  const isAgency = slug === "agency";
  const defaultConfig = isAgency ? DEFAULT_AGENCY_CONFIG : DEFAULT_SAAS_CONFIG;
  const sections = isAgency ? AGENCY_SECTIONS : SAAS_SECTIONS;
  const templateTitle = isAgency
    ? "创意机构旗舰 · 光影工坊"
    : "现代 SaaS 旗舰 · 星枢 OS";

  const [config, setConfig] = useState<TemplateConfig>(() => ({
    ...defaultConfig,
    enabledSections: { ...defaultConfig.enabledSections },
  }));
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="relative min-h-screen w-full overflow-x-clip">
      {/* Floating Top-Right Studio Bar (placed below template h-16 navbar so it never overlaps) */}
      <div className="fixed top-[74px] right-2.5 sm:right-5 z-40 flex items-center gap-1 sm:gap-1.5 rounded-2xl border border-white/15 bg-[#0B0D14]/88 p-1 sm:p-1.5 text-[11px] sm:text-xs text-slate-200 shadow-[0_14px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl max-w-[calc(100vw-20px)]">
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

        <div className="flex items-center gap-0.5 sm:gap-1 rounded-xl bg-white/[0.04] p-0.5 shrink-0">
          <Link
            href="/templates/agency"
            className={cn(
              "rounded-lg px-2 py-1 sm:px-2.5 font-medium transition-colors whitespace-nowrap",
              isAgency
                ? "bg-white text-[#0B0B0D] shadow-sm"
                : "text-slate-300 hover:text-white"
            )}
          >
            <span className="sm:hidden">创意机构</span>
            <span className="hidden sm:inline">创意机构 Agency</span>
          </Link>
          <Link
            href="/templates/saas"
            className={cn(
              "rounded-lg px-2 py-1 sm:px-2.5 font-medium transition-colors whitespace-nowrap",
              !isAgency
                ? "bg-sky-400 text-[#070B12] shadow-sm"
                : "text-slate-300 hover:text-white"
            )}
          >
            <span className="sm:hidden">SaaS</span>
            <span className="hidden sm:inline">现代 SaaS</span>
          </Link>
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
      {isAgency ? (
        <AgencyTemplate config={config} />
      ) : (
        <SaasTemplate config={config} />
      )}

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
