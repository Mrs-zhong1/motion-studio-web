import type React from "react";

import { AuroraFluidShader } from "./AuroraFluidShader";
import { LiquidGlassGrid } from "./LiquidGlassGrid";
import { ParticleField3D } from "./ParticleField3D";
import { KineticSplitHeadline } from "./KineticSplitHeadline";
import { ScrollHighlightStory } from "./ScrollHighlightStory";
import { VelocityMarquee } from "./VelocityMarquee";
import { MagneticButton } from "./MagneticButton";
import { SpotlightTiltCard } from "./SpotlightTiltCard";
import { HorizontalPinGallery } from "./HorizontalPinGallery";
import { InteractiveDock } from "./InteractiveDock";
import { SilkWaveShader } from "./SilkWaveShader";
import { ChromaticBlobShader } from "./ChromaticBlobShader";
import { ScrambleDecodeText } from "./ScrambleDecodeText";
import { CircularTextOrbit } from "./CircularTextOrbit";
import { CardStackDeck } from "./CardStackDeck";
import { CurtainRevealImage } from "./CurtainRevealImage";
import { SpatialCamera3DStage } from "./SpatialCamera3DStage";
import { InteractiveGlobe3D } from "./InteractiveGlobe3D";
import { CinematicPreloader } from "./CinematicPreloader";
import { InfiniteDragCanvas } from "./InfiniteDragCanvas";
import { ScrollExplodeViewer } from "./ScrollExplodeViewer";
import { TactileSoundPad } from "./TactileSoundPad";
import { FlutedGlassShader } from "./FlutedGlassShader";
import { AsciiDitherShader } from "./AsciiDitherShader";
import { MouseTrailFluidShader } from "./MouseTrailFluidShader";
import { MeshAuroraGradient } from "./MeshAuroraGradient";
import { KineticTickerRibbon } from "./KineticTickerRibbon";

export { AuroraFluidShader } from "./AuroraFluidShader";
export type { AuroraFluidShaderProps } from "./AuroraFluidShader";

export { LiquidGlassGrid } from "./LiquidGlassGrid";
export type { LiquidGlassGridProps } from "./LiquidGlassGrid";

export { ParticleField3D } from "./ParticleField3D";
export type { ParticleField3DProps } from "./ParticleField3D";

export { KineticSplitHeadline } from "./KineticSplitHeadline";
export type { KineticSplitHeadlineProps } from "./KineticSplitHeadline";

export { ScrollHighlightStory } from "./ScrollHighlightStory";
export type { ScrollHighlightStoryProps } from "./ScrollHighlightStory";

export { VelocityMarquee } from "./VelocityMarquee";
export type { VelocityMarqueeProps } from "./VelocityMarquee";

export { MagneticButton } from "./MagneticButton";
export type { MagneticButtonProps } from "./MagneticButton";

export { SpotlightTiltCard } from "./SpotlightTiltCard";
export type { SpotlightTiltCardProps } from "./SpotlightTiltCard";

export { HorizontalPinGallery } from "./HorizontalPinGallery";
export type {
  HorizontalPinGalleryItem,
  HorizontalPinGalleryProps,
} from "./HorizontalPinGallery";

export { InteractiveDock } from "./InteractiveDock";
export type { InteractiveDockProps } from "./InteractiveDock";

export { SilkWaveShader } from "./SilkWaveShader";
export type { SilkWaveShaderProps } from "./SilkWaveShader";

export { ChromaticBlobShader } from "./ChromaticBlobShader";
export type { ChromaticBlobShaderProps } from "./ChromaticBlobShader";

export { ScrambleDecodeText } from "./ScrambleDecodeText";
export type { ScrambleDecodeTextProps } from "./ScrambleDecodeText";

export { CircularTextOrbit } from "./CircularTextOrbit";
export type { CircularTextOrbitProps } from "./CircularTextOrbit";

export { CardStackDeck } from "./CardStackDeck";
export type { CardStackDeckProps } from "./CardStackDeck";

export { CurtainRevealImage } from "./CurtainRevealImage";
export type {
  CurtainRevealDirection,
  CurtainRevealImageProps,
} from "./CurtainRevealImage";

export { SpatialCamera3DStage } from "./SpatialCamera3DStage";
export type { SpatialCamera3DStageProps } from "./SpatialCamera3DStage";

export { InteractiveGlobe3D } from "./InteractiveGlobe3D";
export type { InteractiveGlobe3DProps } from "./InteractiveGlobe3D";

export { CinematicPreloader } from "./CinematicPreloader";
export type {
  CinematicPreloaderStyle,
  CinematicPreloaderProps,
} from "./CinematicPreloader";

export { InfiniteDragCanvas } from "./InfiniteDragCanvas";
export type { InfiniteDragCanvasProps } from "./InfiniteDragCanvas";

export { ScrollExplodeViewer } from "./ScrollExplodeViewer";
export type { ScrollExplodeViewerProps } from "./ScrollExplodeViewer";

export { TactileSoundPad } from "./TactileSoundPad";
export type { TactileSoundPadProps } from "./TactileSoundPad";

export { FlutedGlassShader } from "./FlutedGlassShader";
export type { FlutedGlassShaderProps } from "./FlutedGlassShader";

export { AsciiDitherShader } from "./AsciiDitherShader";
export type { AsciiDitherShaderProps } from "./AsciiDitherShader";

export { MouseTrailFluidShader } from "./MouseTrailFluidShader";
export type { MouseTrailFluidShaderProps } from "./MouseTrailFluidShader";

export { MeshAuroraGradient } from "./MeshAuroraGradient";
export type { MeshAuroraGradientProps } from "./MeshAuroraGradient";

export { KineticTickerRibbon } from "./KineticTickerRibbon";
export type { KineticTickerRibbonProps } from "./KineticTickerRibbon";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const COMPONENT_RENDERERS: Record<string, React.ComponentType<any>> = {
  "aurora-fluid-shader": AuroraFluidShader,
  "liquid-glass-grid": LiquidGlassGrid,
  "particle-field-3d": ParticleField3D,
  "kinetic-split-headline": KineticSplitHeadline,
  "scroll-highlight-story": ScrollHighlightStory,
  "velocity-marquee": VelocityMarquee,
  "magnetic-button": MagneticButton,
  "spotlight-tilt-card": SpotlightTiltCard,
  "horizontal-pin-gallery": HorizontalPinGallery,
  "interactive-dock": InteractiveDock,
  "silk-wave-shader": SilkWaveShader,
  "chromatic-blob-shader": ChromaticBlobShader,
  "scramble-decode-text": ScrambleDecodeText,
  "circular-text-orbit": CircularTextOrbit,
  "card-stack-deck": CardStackDeck,
  "curtain-reveal-image": CurtainRevealImage,
  "spatial-camera-3d": SpatialCamera3DStage,
  "interactive-globe-3d": InteractiveGlobe3D,
  "cinematic-preloader": CinematicPreloader,
  "infinite-drag-canvas": InfiniteDragCanvas,
  "scroll-explode-viewer": ScrollExplodeViewer,
  "tactile-sound-pad": TactileSoundPad,
  "fluted-glass-shader": FlutedGlassShader,
  "ascii-dither-shader": AsciiDitherShader,
  "mouse-trail-fluid-shader": MouseTrailFluidShader,
  "mesh-aurora-gradient": MeshAuroraGradient,
  "kinetic-ticker-ribbon": KineticTickerRibbon,
};
