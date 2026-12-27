"use client";

import React, { useEffect, useRef } from "react";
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
};

function TemplatePreviewStage({ entry }: { entry: TemplateRegistryEntry }) {
  const { mode, setMode, config, customMedia } = useWhiteboard();
  const canvasRef = useRef<HTMLDivElement>(null);

  // Allow direct entry into edit mode via ?edit=1 (composes seamlessly with ?project=<id> hydration in WhiteboardProvider)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("edit") === "1") {
      setMode("edit");
    }
  }, [setMode]);

  const stagePluginId = config.plugins.stagePlugin;
  const hasClassicCustomMedia = !entry.isV3Native && Boolean(customMedia);
  const hasAmbientStagePlugin =
    !entry.isV3Native &&
    !hasClassicCustomMedia &&
    Boolean(stagePluginId) &&
    stagePluginId !== "default" &&
    config.enableWebGL;

  const showClassicPreloader =
    !entry.isV3Native && Boolean(config.plugins.enablePreloader);

  const renderTemplate = () => {
    switch (entry.slug) {
      case "particle-morph":
        return <ParticleMorphTemplate config={config} />;
      case "morph-studio-3d":
        return <MorphStudio3DTemplate config={config} />;
      case "creator-persona":
        return <CreatorPersonaTemplate config={config} />;
      case "prism-optics":
        return <PrismOpticsTemplate config={config} />;
      case "depth-tunnel":
        return <DepthTunnelTemplate config={config} />;
      case "cinema-stage":
        return <CinemaStageTemplate config={config} />;
      case "spatial-3d":
        return <Spatial3DTemplate config={config} />;
      case "infinite-portfolio":
        return <InfinitePortfolioTemplate config={config} />;
      case "interactive-pitch":
        return <InteractivePitchTemplate config={config} />;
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
            accentColor={config.accentColor}
            motionSpeed={config.motionSpeed}
            params={config.plugins.pluginParams?.[stagePluginId]}
            enabled={config.enableWebGL}
            className="h-full w-full"
          />
        </div>
      )}

      {/* Optional Cinema Opening Curtain Preloader for Classic 8 Templates */}
      {showClassicPreloader && (
        <CinematicPreloader
          contained={false}
          brandText={config.brandName}
          accentColor={config.accentColor}
          bgColor={entry.isDark ? "#07090F" : "#F4F2ED"}
        />
      )}

      {/* Center Canvas Wrapper: Three-Pane Zero-Obscuration Layout */}
      <div
        className={cn(
          "relative pt-12 transition-[padding] duration-200 ease-out",
          mode === "edit" ? "md:pl-[228px] md:pr-[264px]" : "pl-0 pr-0"
        )}
      >
        <div ref={canvasRef} className="relative w-full min-h-[calc(100vh-3rem)]">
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
