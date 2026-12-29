"use client";

import React from "react";
import {
  AsciiDitherShader,
  AuroraFluidShader,
  BeforeAfterLensReveal,
  CardStackDeck,
  CausticWaterShader,
  ChromaticBlobShader,
  CurtainRevealImage,
  ElasticWaveText,
  FlutedGlassShader,
  GlitchSplitHeadline,
  HologramGridShader,
  InfiniteDragCanvas,
  InteractiveGlobe3D,
  KineticSplitHeadline,
  LiquidGlassGrid,
  LiquidMetalSphereShader,
  MagneticButton,
  MagneticOrbitMenu,
  MeshAuroraGradient,
  MouseTrailFluidShader,
  NumberCounterOdometer,
  ParticleField3D,
  RippleSurfaceCard,
  ScrambleDecodeText,
  ScrollExplodeViewer,
  ScrollHighlightStory,
  SilkWaveShader,
  SpatialCamera3DStage,
  type CurtainRevealDirection,
} from "@/components/registry";
import { cn } from "@/lib/utils";

function strParam(
  params: Record<string, unknown> | undefined,
  key: string
): string | undefined {
  const value = params?.[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function numParam(
  params: Record<string, unknown> | undefined,
  key: string
): number | undefined {
  const value = params?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function boolParam(
  params: Record<string, unknown> | undefined,
  key: string
): boolean | undefined {
  const value = params?.[key];
  return typeof value === "boolean" ? value : undefined;
}

export interface StagePluginRendererProps {
  /** Bound stage plugin id (or 'default' to render template fallback) */
  pluginId?: string;
  /** Brand accent color (hex) */
  accentColor?: string;
  /** Global motion speed multiplier */
  motionSpeed?: number;
  /** Optional scroll progress (0..1) forwarded to 3D camera stages */
  scrollProgress?: number;
  /** Optional per-plugin tuned parameters */
  params?: Record<string, unknown>;
  /** Toggle WebGL rendering */
  enabled?: boolean;
  /** Container className */
  className?: string;
  /** Default template background rendered when pluginId is 'default' */
  fallback?: React.ReactNode;
}

export function StagePluginRenderer({
  pluginId = "default",
  accentColor = "#38BDF8",
  motionSpeed = 1,
  scrollProgress,
  params,
  enabled = true,
  className,
  fallback = null,
}: StagePluginRendererProps) {
  if (!pluginId || pluginId === "default") {
    return <>{fallback}</>;
  }

  const stageClass = cn("h-full w-full", className);
  const effectiveSpeed = (numParam(params, "speed") ?? 1) * motionSpeed;

  switch (pluginId) {
    case "spatial-camera-3d":
      return (
        <SpatialCamera3DStage
          accentColor={strParam(params, "accentColor") ?? accentColor}
          bgColor={strParam(params, "bgColor") ?? "#07090F"}
          cameraProgress={numParam(params, "cameraProgress")}
          scrollProgress={scrollProgress}
          speed={effectiveSpeed}
          showHud={boolParam(params, "showHud") ?? true}
          enabled={enabled}
          className={stageClass}
        />
      );

    case "interactive-globe-3d":
      return (
        <InteractiveGlobe3D
          accentColor={strParam(params, "accentColor") ?? accentColor}
          arcColor={strParam(params, "arcColor") ?? "#A78BFA"}
          rotationSpeed={(numParam(params, "rotationSpeed") ?? 0.35) * motionSpeed}
          pointDensity={numParam(params, "pointDensity") ?? 1800}
          enabled={enabled}
          className={stageClass}
        />
      );

    case "aurora-fluid-shader":
      return (
        <AuroraFluidShader
          colorA={strParam(params, "colorA") ?? accentColor}
          colorB={strParam(params, "colorB") ?? "#818CF8"}
          colorC={strParam(params, "colorC") ?? "#F472B6"}
          speed={effectiveSpeed}
          amplitude={numParam(params, "amplitude") ?? 1.2}
          mouseReact={boolParam(params, "mouseReact") ?? true}
          enabled={enabled}
          className={stageClass}
        />
      );

    case "silk-wave-shader":
      return (
        <SilkWaveShader
          colorBase={strParam(params, "colorBase") ?? "#0E1018"}
          colorSilk={strParam(params, "colorSilk") ?? accentColor}
          speed={effectiveSpeed}
          foldScale={numParam(params, "foldScale") ?? 3.2}
          mouseReact={boolParam(params, "mouseReact") ?? true}
          enabled={enabled}
          className={stageClass}
        />
      );

    case "chromatic-blob-shader":
      return (
        <ChromaticBlobShader
          colorPrimary={strParam(params, "colorPrimary") ?? accentColor}
          colorSecondary={strParam(params, "colorSecondary") ?? "#EC4899"}
          colorAccent={strParam(params, "colorAccent") ?? "#38BDF8"}
          speed={effectiveSpeed}
          dispersion={numParam(params, "dispersion") ?? 0.55}
          enabled={enabled}
          className={stageClass}
        />
      );

    case "liquid-glass-grid":
      return (
        <LiquidGlassGrid
          color={strParam(params, "color") ?? accentColor}
          speed={effectiveSpeed}
          distortion={numParam(params, "distortion") ?? 0.45}
          gridScale={numParam(params, "gridScale") ?? 12}
          enabled={enabled}
          className={stageClass}
        />
      );

    case "particle-field-3d":
      return (
        <ParticleField3D
          count={numParam(params, "count") ?? 1600}
          color={strParam(params, "color") ?? accentColor}
          speed={(numParam(params, "speed") ?? 0.8) * motionSpeed}
          depth={numParam(params, "depth") ?? 45}
          enabled={enabled}
          className={stageClass}
        />
      );

    case "fluted-glass-shader":
      return (
        <FlutedGlassShader
          colorA={strParam(params, "colorA") ?? "#050811"}
          colorB={strParam(params, "colorB") ?? accentColor}
          accentColor={strParam(params, "accentColor") ?? "#818CF8"}
          distortion={numParam(params, "distortion") ?? 0.45}
          speed={effectiveSpeed}
          enabled={enabled}
          className={stageClass}
        />
      );

    case "ascii-dither-shader":
      return (
        <AsciiDitherShader
          colorA={strParam(params, "colorA") ?? "#050811"}
          colorB={strParam(params, "colorB") ?? accentColor}
          cellSize={numParam(params, "cellSize") ?? 10}
          speed={effectiveSpeed}
          enabled={enabled}
          className={stageClass}
        />
      );

    case "mouse-trail-fluid-shader":
      return (
        <MouseTrailFluidShader
          colorA={strParam(params, "colorA") ?? accentColor}
          colorB={strParam(params, "colorB") ?? "#818CF8"}
          colorC={strParam(params, "colorC") ?? "#F472B6"}
          glowIntensity={numParam(params, "glowIntensity") ?? 1.0}
          enabled={enabled}
          className={stageClass}
        />
      );

    case "mesh-aurora-gradient":
      return (
        <MeshAuroraGradient
          color1={strParam(params, "color1") ?? "#070B14"}
          color2={strParam(params, "color2") ?? accentColor}
          color3={strParam(params, "color3") ?? "#818CF8"}
          color4={strParam(params, "color4") ?? "#F472B6"}
          speed={effectiveSpeed}
          enabled={enabled}
          className={stageClass}
        />
      );

    case "liquid-metal-sphere-shader":
      return (
        <LiquidMetalSphereShader
          colorBase={strParam(params, "colorBase") ?? "#06080F"}
          colorChrome={strParam(params, "colorChrome") ?? "#E2E8F0"}
          accentColor={strParam(params, "accentColor") ?? accentColor}
          viscosity={numParam(params, "viscosity") ?? 0.55}
          iridescence={numParam(params, "iridescence") ?? 0.72}
          speed={effectiveSpeed}
          enabled={enabled}
          className={stageClass}
        />
      );

    case "hologram-grid-shader":
      return (
        <HologramGridShader
          colorBg={strParam(params, "colorBg") ?? "#050811"}
          gridColor={strParam(params, "gridColor") ?? accentColor}
          accentColor={strParam(params, "accentColor") ?? "#818CF8"}
          gridDensity={numParam(params, "gridDensity") ?? 1.2}
          elevation={numParam(params, "elevation") ?? 1.0}
          speed={effectiveSpeed}
          enabled={enabled}
          className={stageClass}
        />
      );

    case "caustic-water-shader":
      return (
        <CausticWaterShader
          colorDeep={strParam(params, "colorDeep") ?? "#04101E"}
          colorShallow={strParam(params, "colorShallow") ?? "#0E4B68"}
          causticColor={strParam(params, "causticColor") ?? accentColor}
          scale={numParam(params, "scale") ?? 4.2}
          intensity={numParam(params, "intensity") ?? 1.0}
          speed={effectiveSpeed}
          enabled={enabled}
          className={stageClass}
        />
      );

    default:
      return <>{fallback}</>;
  }
}

export interface HeadlinePluginRendererProps {
  /** Bound headline typography plugin id (or 'default') */
  pluginId?: string;
  /** Live headline text */
  text: string;
  /** Brand accent color (hex) */
  accentColor?: string;
  /** Global motion speed multiplier */
  motionSpeed?: number;
  /** Typography / layout className */
  className?: string;
  /** Optional per-plugin tuned parameters */
  params?: Record<string, unknown>;
  /** Default template headline element rendered when pluginId is 'default' */
  fallback?: React.ReactNode;
}

export function HeadlinePluginRenderer({
  pluginId = "default",
  text,
  accentColor = "#38BDF8",
  motionSpeed = 1,
  className,
  params,
  fallback,
}: HeadlinePluginRendererProps) {
  if (!pluginId || pluginId === "default") {
    return <>{fallback ?? <span className={className}>{text}</span>}</>;
  }

  switch (pluginId) {
    case "kinetic-split-headline": {
      const modeParam = strParam(params, "mode");
      const mode =
        modeParam === "char-stagger" || modeParam === "mask-lines"
          ? modeParam
          : "mask-lines";
      return (
        <KineticSplitHeadline
          text={text}
          mode={mode}
          speed={(numParam(params, "speed") ?? 1) * motionSpeed}
          stagger={numParam(params, "stagger") ?? 0.045}
          color={strParam(params, "color")}
          showReplay={false}
          className={className}
        />
      );
    }

    case "scramble-decode-text":
      return (
        <ScrambleDecodeText
          text={text}
          speed={(numParam(params, "speed") ?? 1) * motionSpeed}
          accentColor={strParam(params, "accentColor") ?? accentColor}
          triggerOnHover={boolParam(params, "triggerOnHover") ?? true}
          className={className}
        />
      );

    case "scroll-highlight-story":
      return (
        <ScrollHighlightStory
          text={text}
          accentColor={strParam(params, "accentColor") ?? accentColor}
          progress={numParam(params, "progress") ?? 0.85}
          className={className}
        />
      );

    case "elastic-wave-text":
      return (
        <ElasticWaveText
          text={text}
          accentColor={strParam(params, "accentColor") ?? accentColor}
          amplitude={numParam(params, "amplitude") ?? 28}
          radius={numParam(params, "radius") ?? 140}
          className={className}
        />
      );

    case "glitch-split-headline":
      return (
        <GlitchSplitHeadline
          text={text}
          accentColor={strParam(params, "accentColor") ?? accentColor}
          intensity={numParam(params, "intensity") ?? 0.75}
          triggerOnHover={boolParam(params, "triggerOnHover") ?? true}
          className={className}
        />
      );

    case "number-counter-odometer":
      return (
        <NumberCounterOdometer
          value={
            numParam(params, "value") ??
            strParam(params, "value") ??
            text
          }
          prefix={strParam(params, "prefix")}
          suffix={strParam(params, "suffix")}
          accentColor={strParam(params, "accentColor") ?? accentColor}
          duration={numParam(params, "duration") ?? 1.6}
          className={className}
        />
      );

    default:
      return <>{fallback ?? <span className={className}>{text}</span>}</>;
  }
}

export interface GalleryPluginRendererProps {
  /** Bound interactive gallery plugin id (or 'default') */
  pluginId?: string;
  /** Brand accent color (hex) */
  accentColor?: string;
  /** Optional per-plugin tuned parameters */
  params?: Record<string, unknown>;
  /** Container className */
  className?: string;
  /** Default template gallery rendered when pluginId is 'default' */
  fallback?: React.ReactNode;
}

export function GalleryPluginRenderer({
  pluginId = "default",
  accentColor = "#38BDF8",
  params,
  className,
  fallback = null,
}: GalleryPluginRendererProps) {
  if (!pluginId || pluginId === "default") {
    return <>{fallback}</>;
  }

  switch (pluginId) {
    case "infinite-drag-canvas":
      return (
        <InfiniteDragCanvas
          zoom={numParam(params, "zoom") ?? 1}
          cardTilt={boolParam(params, "cardTilt") ?? true}
          accentColor={strParam(params, "accentColor") ?? accentColor}
          className={cn("min-h-[520px] w-full", className)}
        />
      );

    case "card-stack-deck":
      return (
        <CardStackDeck
          cardOffset={numParam(params, "cardOffset") ?? 14}
          scaleStep={numParam(params, "scaleStep") ?? 0.055}
          rotationFactor={numParam(params, "rotationFactor") ?? 12}
          className={cn("min-h-[460px] w-full", className)}
        />
      );

    case "curtain-reveal-image": {
      const dirParam = strParam(params, "direction");
      const validDirs: CurtainRevealDirection[] = [
        "bottom",
        "left",
        "center",
        "blinds",
      ];
      const direction: CurtainRevealDirection =
        dirParam && validDirs.includes(dirParam as CurtainRevealDirection)
          ? (dirParam as CurtainRevealDirection)
          : "bottom";
      return (
        <CurtainRevealImage
          direction={direction}
          duration={numParam(params, "duration") ?? 1.05}
          curtainColor={strParam(params, "curtainColor") ?? accentColor}
          zoomScale={numParam(params, "zoomScale") ?? 1.14}
          imageSrc={strParam(params, "imageSrc")}
          caption={strParam(params, "caption")}
          className={cn("min-h-[460px] w-full", className)}
        />
      );
    }

    case "scroll-explode-viewer":
      return (
        <ScrollExplodeViewer
          explodeProgress={numParam(params, "explodeProgress") ?? 0.65}
          accentColor={strParam(params, "accentColor") ?? accentColor}
          showCallouts={boolParam(params, "showCallouts") ?? true}
          className={cn("min-h-[520px] w-full", className)}
        />
      );

    case "before-after-lens-reveal":
      return (
        <BeforeAfterLensReveal
          initialPosition={numParam(params, "initialPosition") ?? 50}
          beforeLabel={strParam(params, "beforeLabel")}
          afterLabel={strParam(params, "afterLabel")}
          accentColor={strParam(params, "accentColor") ?? accentColor}
          followHover={boolParam(params, "followHover") ?? false}
          imageSrc={strParam(params, "imageSrc")}
          className={cn("min-h-[420px] w-full", className)}
        />
      );

    case "ripple-surface-card":
      return (
        <RippleSurfaceCard
          title={strParam(params, "title")}
          subtitle={strParam(params, "subtitle")}
          accentColor={strParam(params, "accentColor") ?? accentColor}
          rippleSpeed={numParam(params, "rippleSpeed") ?? 1.0}
          tiltMax={numParam(params, "tiltMax") ?? 10}
          hoverRipples={boolParam(params, "hoverRipples") ?? true}
          className={cn("min-h-[360px] w-full", className)}
        />
      );

    default:
      return <>{fallback}</>;
  }
}

export interface ButtonPluginRendererProps {
  /** Bound CTA button plugin id (or 'default') */
  pluginId?: string;
  /** Button label text */
  label: string;
  /** Brand accent color (hex) */
  accentColor?: string;
  /** Optional click handler */
  onClick?: () => void;
  /** Optional per-plugin tuned parameters */
  params?: Record<string, unknown>;
  /** Container className */
  className?: string;
  /** Default template button rendered when pluginId is 'default' */
  fallback?: React.ReactNode;
}

export function ButtonPluginRenderer({
  pluginId = "default",
  label,
  accentColor = "#38BDF8",
  onClick,
  params,
  className,
  fallback = null,
}: ButtonPluginRendererProps) {
  if (!pluginId || pluginId === "default") {
    return <>{fallback}</>;
  }

  switch (pluginId) {
    case "magnetic-button":
      return (
        <MagneticButton
          label={label}
          strength={numParam(params, "strength") ?? 0.38}
          accentColor={strParam(params, "accentColor") ?? accentColor}
          onClick={onClick}
          className={className}
        />
      );

    case "magnetic-orbit-menu":
      return (
        <MagneticOrbitMenu
          orbitRadius={numParam(params, "orbitRadius") ?? 112}
          magnetStrength={numParam(params, "magnetStrength") ?? 0.42}
          accentColor={strParam(params, "accentColor") ?? accentColor}
          defaultOpen={boolParam(params, "defaultOpen") ?? true}
          className={className}
        />
      );

    default:
      return <>{fallback}</>;
  }
}
