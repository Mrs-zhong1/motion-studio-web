"use client";

import React, { useEffect, useMemo, useRef } from "react";
import type {
  TemplateConfig,
  TemplateId,
  TemplateSectionSpec,
} from "@/lib/motion";
import { WhiteboardProvider, useWhiteboard } from "@/lib/whiteboard";
import {
  WhiteboardTopBar,
  StudioLeftPanel,
  StudioRightInspector,
  UniversalCanvasOverlay,
  FreeformLayer,
  StagePluginRenderer,
  CustomMediaStage,
} from "@/components/whiteboard";
import { CinematicPreloader } from "@/components/registry";
import {
  LiquidInkRevealTemplate,
  DEFAULT_LIQUID_INK_CONFIG,
  LIQUID_INK_SECTIONS,
} from "@/templates/liquid-ink-reveal";
import {
  ScrollytellingReelTemplate,
  DEFAULT_SCROLLYTELLING_CONFIG,
  SCROLLYTELLING_SECTIONS,
} from "@/templates/scrollytelling-reel";
import {
  GlobeStorytellerTemplate,
  DEFAULT_GLOBE_STORYTELLER_CONFIG,
  GLOBE_STORYTELLER_SECTIONS,
} from "@/templates/globe-storyteller";
import {
  GravityPlaygroundTemplate,
  DEFAULT_GRAVITY_PLAYGROUND_CONFIG,
  GRAVITY_PLAYGROUND_SECTIONS,
} from "@/templates/gravity-playground";
import {
  WebOsStudioTemplate,
  DEFAULT_WEB_OS_CONFIG,
  WEB_OS_SECTIONS,
} from "@/templates/web-os-studio";
import {
  ScrollExplodeTemplate,
  DEFAULT_SCROLL_EXPLODE_CONFIG,
  SCROLL_EXPLODE_SECTIONS,
} from "@/templates/scroll-explode";
import {
  ParticleMorphTemplate,
  DEFAULT_PARTICLE_MORPH_CONFIG,
  PARTICLE_MORPH_SECTIONS,
} from "@/templates/particle-morph";
import {
  MorphStudio3DTemplate,
  DEFAULT_MORPH_STUDIO_CONFIG,
  MORPH_STUDIO_SECTIONS,
} from "@/templates/morph-studio-3d";
import {
  CreatorPersonaTemplate,
  DEFAULT_CREATOR_PERSONA_CONFIG,
  CREATOR_PERSONA_SECTIONS,
} from "@/templates/creator-persona";
import {
  PrismOpticsTemplate,
  DEFAULT_PRISM_OPTICS_CONFIG,
  PRISM_OPTICS_SECTIONS,
} from "@/templates/prism-optics";
import {
  DepthTunnelTemplate,
  DEFAULT_DEPTH_TUNNEL_CONFIG,
  DEPTH_TUNNEL_SECTIONS,
} from "@/templates/depth-tunnel";
import {
  CinemaStageTemplate,
  DEFAULT_CINEMA_STAGE_CONFIG,
  CINEMA_STAGE_SECTIONS,
} from "@/templates/cinema-stage";
import {
  Spatial3DTemplate,
  DEFAULT_SPATIAL3D_CONFIG,
  SPATIAL3D_SECTIONS,
} from "@/templates/spatial-3d";
import {
  InfinitePortfolioTemplate,
  DEFAULT_INFINITE_CONFIG,
  INFINITE_SECTIONS,
} from "@/templates/infinite-portfolio";
import {
  InteractivePitchTemplate,
  DEFAULT_PITCH_CONFIG,
  PITCH_SECTIONS,
} from "@/templates/interactive-pitch";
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
import {
  BlankCanvasTemplate,
  DEFAULT_BLANK_CANVAS_CONFIG,
  BLANK_CANVAS_SECTIONS,
} from "@/templates/blank-canvas";
import { cn } from "@/lib/utils";

export interface TemplatePreviewClientProps {
  slug: TemplateId;
}

interface TemplateRegistryEntry {
  slug: TemplateId;
  defaultConfig: TemplateConfig;
  sections: TemplateSectionSpec[];
  /** Whether the template uses a dark backdrop (controls ambient plugin blend mode) */
  isDark: boolean;
  /** Whether the template natively mounts StagePluginRenderer & CinematicPreloader */
  isV3Native: boolean;
}

const TEMPLATE_MAP: Record<TemplateId, TemplateRegistryEntry> = {
  "liquid-ink-reveal": {
    slug: "liquid-ink-reveal",
    defaultConfig: DEFAULT_LIQUID_INK_CONFIG,
    sections: LIQUID_INK_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "scrollytelling-reel": {
    slug: "scrollytelling-reel",
    defaultConfig: DEFAULT_SCROLLYTELLING_CONFIG,
    sections: SCROLLYTELLING_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "globe-storyteller": {
    slug: "globe-storyteller",
    defaultConfig: DEFAULT_GLOBE_STORYTELLER_CONFIG,
    sections: GLOBE_STORYTELLER_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "gravity-playground": {
    slug: "gravity-playground",
    defaultConfig: DEFAULT_GRAVITY_PLAYGROUND_CONFIG,
    sections: GRAVITY_PLAYGROUND_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "web-os-studio": {
    slug: "web-os-studio",
    defaultConfig: DEFAULT_WEB_OS_CONFIG,
    sections: WEB_OS_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "scroll-explode": {
    slug: "scroll-explode",
    defaultConfig: DEFAULT_SCROLL_EXPLODE_CONFIG,
    sections: SCROLL_EXPLODE_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "particle-morph": {
    slug: "particle-morph",
    defaultConfig: DEFAULT_PARTICLE_MORPH_CONFIG,
    sections: PARTICLE_MORPH_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "morph-studio-3d": {
    slug: "morph-studio-3d",
    defaultConfig: DEFAULT_MORPH_STUDIO_CONFIG,
    sections: MORPH_STUDIO_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "creator-persona": {
    slug: "creator-persona",
    defaultConfig: DEFAULT_CREATOR_PERSONA_CONFIG,
    sections: CREATOR_PERSONA_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "prism-optics": {
    slug: "prism-optics",
    defaultConfig: DEFAULT_PRISM_OPTICS_CONFIG,
    sections: PRISM_OPTICS_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "depth-tunnel": {
    slug: "depth-tunnel",
    defaultConfig: DEFAULT_DEPTH_TUNNEL_CONFIG,
    sections: DEPTH_TUNNEL_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "cinema-stage": {
    slug: "cinema-stage",
    defaultConfig: DEFAULT_CINEMA_STAGE_CONFIG,
    sections: CINEMA_STAGE_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "spatial-3d": {
    slug: "spatial-3d",
    defaultConfig: DEFAULT_SPATIAL3D_CONFIG,
    sections: SPATIAL3D_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "infinite-portfolio": {
    slug: "infinite-portfolio",
    defaultConfig: DEFAULT_INFINITE_CONFIG,
    sections: INFINITE_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  "interactive-pitch": {
    slug: "interactive-pitch",
    defaultConfig: DEFAULT_PITCH_CONFIG,
    sections: PITCH_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
  agency: {
    slug: "agency",
    defaultConfig: DEFAULT_AGENCY_CONFIG,
    sections: AGENCY_SECTIONS,
    isDark: false,
    isV3Native: false,
  },
  saas: {
    slug: "saas",
    defaultConfig: DEFAULT_SAAS_CONFIG,
    sections: SAAS_SECTIONS,
    isDark: true,
    isV3Native: false,
  },
  "product-3d": {
    slug: "product-3d",
    defaultConfig: DEFAULT_PRODUCT3D_CONFIG,
    sections: PRODUCT3D_SECTIONS,
    isDark: true,
    isV3Native: false,
  },
  editorial: {
    slug: "editorial",
    defaultConfig: DEFAULT_EDITORIAL_CONFIG,
    sections: EDITORIAL_SECTIONS,
    isDark: false,
    isV3Native: false,
  },
  architecture: {
    slug: "architecture",
    defaultConfig: DEFAULT_ARCHITECTURE_CONFIG,
    sections: ARCHITECTURE_SECTIONS,
    isDark: false,
    isV3Native: false,
  },
  cinematic: {
    slug: "cinematic",
    defaultConfig: DEFAULT_CINEMATIC_CONFIG,
    sections: CINEMATIC_SECTIONS,
    isDark: true,
    isV3Native: false,
  },
  fashion: {
    slug: "fashion",
    defaultConfig: DEFAULT_FASHION_CONFIG,
    sections: FASHION_SECTIONS,
    isDark: false,
    isV3Native: false,
  },
  gallery: {
    slug: "gallery",
    defaultConfig: DEFAULT_GALLERY_CONFIG,
    sections: GALLERY_SECTIONS,
    isDark: false,
    isV3Native: false,
  },
  "blank-canvas": {
    slug: "blank-canvas",
    defaultConfig: DEFAULT_BLANK_CANVAS_CONFIG,
    sections: BLANK_CANVAS_SECTIONS,
    isDark: true,
    isV3Native: true,
  },
};

function TemplatePreviewStage({ entry }: { entry: TemplateRegistryEntry }) {
  const { mode, setMode, config, customMedia, viewportPreview } =
    useWhiteboard();
  const canvasRef = useRef<HTMLDivElement>(null);

  // Allow direct entry into edit mode via ?edit=1 (composes seamlessly with ?project=<id> hydration in WhiteboardProvider)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("edit") === "1") {
      setMode("edit");
    }
  }, [setMode]);

  // Entering edit mode suppresses any opening preloader so workbench access has 0ms delay
  const effectiveConfig = useMemo(() => {
    if (mode !== "edit") return config;
    return {
      ...config,
      plugins: {
        ...config.plugins,
        enablePreloader: false,
      },
    };
  }, [config, mode]);

  const stagePluginId = effectiveConfig.plugins.stagePlugin;
  const hasClassicCustomMedia = !entry.isV3Native && Boolean(customMedia);
  const hasAmbientStagePlugin =
    !entry.isV3Native &&
    !hasClassicCustomMedia &&
    Boolean(stagePluginId) &&
    stagePluginId !== "default" &&
    effectiveConfig.enableWebGL;

  const showClassicPreloader =
    mode !== "edit" &&
    !entry.isV3Native &&
    Boolean(effectiveConfig.plugins.enablePreloader);

  const isMobilePreview = viewportPreview === "mobile";

  const renderTemplate = () => {
    switch (entry.slug) {
      case "blank-canvas":
        return <BlankCanvasTemplate config={effectiveConfig} />;
      case "liquid-ink-reveal":
        return <LiquidInkRevealTemplate config={effectiveConfig} />;
      case "scrollytelling-reel":
        return <ScrollytellingReelTemplate config={effectiveConfig} />;
      case "globe-storyteller":
        return <GlobeStorytellerTemplate config={effectiveConfig} />;
      case "gravity-playground":
        return <GravityPlaygroundTemplate config={effectiveConfig} />;
      case "web-os-studio":
        return <WebOsStudioTemplate config={effectiveConfig} />;
      case "scroll-explode":
        return <ScrollExplodeTemplate config={effectiveConfig} />;
      case "particle-morph":
        return <ParticleMorphTemplate config={effectiveConfig} />;
      case "morph-studio-3d":
        return <MorphStudio3DTemplate config={effectiveConfig} />;
      case "creator-persona":
        return <CreatorPersonaTemplate config={effectiveConfig} />;
      case "prism-optics":
        return <PrismOpticsTemplate config={effectiveConfig} />;
      case "depth-tunnel":
        return <DepthTunnelTemplate config={effectiveConfig} />;
      case "cinema-stage":
        return <CinemaStageTemplate config={effectiveConfig} />;
      case "spatial-3d":
        return <Spatial3DTemplate config={effectiveConfig} />;
      case "infinite-portfolio":
        return <InfinitePortfolioTemplate config={effectiveConfig} />;
      case "interactive-pitch":
        return <InteractivePitchTemplate config={effectiveConfig} />;
      case "agency":
        return <AgencyTemplate config={effectiveConfig} />;
      case "saas":
        return <SaasTemplate config={effectiveConfig} />;
      case "product-3d":
        return <Product3DTemplate config={effectiveConfig} />;
      case "editorial":
        return <EditorialTemplate config={effectiveConfig} />;
      case "architecture":
        return <ArchitectureTemplate config={effectiveConfig} />;
      case "cinematic":
        return <CinematicTemplate config={effectiveConfig} />;
      case "fashion":
        return <FashionTemplate config={effectiveConfig} />;
      case "gallery":
        return <GalleryTemplate config={effectiveConfig} />;
    }
  };

  return (
    <div
      className={cn(
        "relative min-h-screen w-full overflow-x-clip",
        isMobilePreview && "bg-[#06070B]"
      )}
    >
      {/* Dedicated Full-Width Studio Top Bar (h-12) */}
      <WhiteboardTopBar />

      {/* Custom Uploaded Media Stage Overlay for Classic 8 Templates */}
      {hasClassicCustomMedia && customMedia && (
        <CustomMediaStage
          media={customMedia}
          className="fixed inset-0 z-[5] pointer-events-none"
        />
      )}

      {/* Ambient Stage Plugin Overlay for Classic 8 Templates when swapped in Whiteboard */}
      {hasAmbientStagePlugin && (
        <div
          aria-hidden="true"
          className={cn(
            "fixed inset-0 z-[5] pointer-events-none transition-opacity duration-500",
            entry.isDark ? "opacity-35 mix-blend-screen" : "opacity-25"
          )}
        >
          <StagePluginRenderer
            pluginId={stagePluginId}
            accentColor={effectiveConfig.accentColor}
            motionSpeed={effectiveConfig.motionSpeed}
            params={effectiveConfig.plugins.pluginParams?.[stagePluginId]}
            enabled={effectiveConfig.enableWebGL}
            className="h-full w-full"
          />
        </div>
      )}

      {/* Optional Cinema Opening Curtain Preloader for Classic 8 Templates */}
      {showClassicPreloader && (
        <CinematicPreloader
          contained={false}
          brandText={effectiveConfig.brandName}
          accentColor={effectiveConfig.accentColor}
          bgColor={entry.isDark ? "#07090F" : "#F4F2ED"}
        />
      )}

      {/* Center Canvas Wrapper: Three-Pane Zero-Obscuration Layout + Optional Mobile Device Frame */}
      <div
        className={cn(
          "relative pt-12 transition-[padding] duration-200 ease-out",
          mode === "edit" ? "md:pl-[228px] md:pr-[264px]" : "pl-0 pr-0",
          isMobilePreview && "min-h-screen px-3 pb-10"
        )}
        style={
          isMobilePreview
            ? {
                backgroundImage:
                  "radial-gradient(circle at 50% 0%, rgba(56,189,248,0.08), transparent 55%), radial-gradient(rgba(148,163,184,0.14) 1px, transparent 1px)",
                backgroundSize: "100% 100%, 24px 24px",
              }
            : undefined
        }
      >
        <div
          ref={canvasRef}
          data-viewport-preview={viewportPreview}
          className={cn(
            "relative transition-all duration-300 ease-out",
            isMobilePreview
              ? "w-full max-w-[390px] mx-auto my-4 rounded-[28px] border border-white/15 shadow-2xl overflow-hidden min-h-[calc(100vh-5rem)] bg-[#08090C]"
              : "w-full min-h-[calc(100vh-3rem)]"
          )}
        >
          {renderTemplate()}
          <FreeformLayer />
          <UniversalCanvasOverlay canvasRef={canvasRef} />
        </div>
      </div>

      {/* Three-Pane Left & Right Fixed Studio Panels (visible only when mode === "edit") */}
      <StudioLeftPanel />
      <StudioRightInspector />
    </div>
  );
}

export function TemplatePreviewClient({ slug }: TemplatePreviewClientProps) {
  const entry = TEMPLATE_MAP[slug] ?? TEMPLATE_MAP["cinema-stage"];

  return (
    <WhiteboardProvider
      key={entry.slug}
      templateId={entry.slug}
      defaultConfig={entry.defaultConfig}
    >
      <TemplatePreviewStage entry={entry} />
    </WhiteboardProvider>
  );
}
