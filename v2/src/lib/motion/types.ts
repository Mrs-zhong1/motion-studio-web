/**
 * Shared TypeScript contracts for Motion Studio V2.
 * Consumed by the motion kernel, component registry, flagship templates,
 * light customizer drawer, and dual-track export / domestic AI prompt engine.
 */

export type MotionCategory = "webgl" | "typography" | "interaction";

export type ComponentParamType =
  | "number"
  | "color"
  | "boolean"
  | "string"
  | "select";

export interface ComponentParamOption {
  label: string;
  value: string;
}

export interface ComponentParamSpec {
  /** Prop key passed into the component */
  key: string;
  /** Human-readable Chinese/English label shown in the parameter drawer */
  label: string;
  /** Control type rendered in the live parameter editor */
  type: ComponentParamType;
  /** Initial value */
  defaultValue: number | string | boolean;
  /** Minimum value for numeric sliders */
  min?: number;
  /** Maximum value for numeric sliders */
  max?: number;
  /** Step increment for numeric sliders */
  step?: number;
  /** Optional display unit (e.g. "px", "s", "x", "%") */
  unit?: string;
  /** Options when type === "select" */
  options?: ComponentParamOption[];
  /** Optional short hint explaining the visual impact */
  description?: string;
}

export type MotionSlotTarget =
  | "stage"
  | "headline"
  | "button"
  | "gallery"
  | "preloader"
  | "widget";

export interface MotionComponentMeta {
  /** Unique kebab-case identifier (e.g. "aurora-fluid-shader") */
  id: string;
  /** English/technical component name (e.g. "AuroraFluidShader") */
  name: string;
  /** Localized Chinese display name (e.g. "流体极光着色器") */
  nameZh: string;
  /** Primary taxonomy group */
  category: MotionCategory;
  /** Localized category badge label */
  categoryLabel: string;
  /** Optional whiteboard slot target this component can bind to */
  slotTarget?: MotionSlotTarget;
  /** Concise description of the motion effect and best use case */
  description: string;
  /** Search / filter tags */
  tags: string[];
  /** Whether the component mounts a WebGL / Three.js / OGL canvas */
  usesWebGL?: boolean;
  /** Interactive parameter definitions for the Motion Lab drawer */
  params: ComponentParamSpec[];
  /** Default props matching params[].defaultValue */
  defaultProps: Record<string, number | string | boolean>;
  /** Copyable React/TSX usage snippet or standalone source code */
  sourceCode?: string;
  /** Prompt guidance hint for domestic AI single-file HTML generation */
  domesticPromptHint?: string;
}

export type TemplateId =
  | "cinema-stage"
  | "agency"
  | "saas"
  | "product-3d"
  | "editorial"
  | "architecture"
  | "cinematic"
  | "fashion"
  | "gallery"
  | "spatial-3d"
  | "infinite-portfolio"
  | "interactive-pitch"
  | "particle-morph"
  | "morph-studio-3d"
  | "creator-persona"
  | "prism-optics"
  | "depth-tunnel"
  | "gravity-playground"
  | "web-os-studio"
  | "scroll-explode"
  | "liquid-ink-reveal"
  | "scrollytelling-reel"
  | "globe-storyteller"
  | "blank-canvas";

export interface TemplateSectionSpec {
  /** Stable section key matching TemplateConfig.enabledSections */
  id: string;
  /** Display label in the light customizer drawer */
  label: string;
  /** Short description of the section */
  description?: string;
  /** Default visibility state */
  defaultEnabled: boolean;
}

export interface WhiteboardPluginBindings {
  /** Stage / hero background plugin id (e.g. 'default' | 'spatial-camera-3d' | 'interactive-globe-3d' | 'aurora-fluid-shader' | 'silk-wave-shader' | 'chromatic-blob-shader' | 'liquid-glass-grid' | 'particle-field-3d') */
  stagePlugin: string;
  /** Headline typography plugin id (e.g. 'default' | 'kinetic-split-headline' | 'scramble-decode-text' | 'scroll-highlight-story') */
  headlinePlugin: string;
  /** Primary button plugin id (e.g. 'default' | 'magnetic-button') */
  buttonPlugin: string;
  /** Gallery / showcase plugin id (e.g. 'default' | 'infinite-drag-canvas' | 'card-stack-deck' | 'curtain-reveal-image' | 'scroll-explode-viewer') */
  galleryPlugin: string;
  /** Enable opening preloader curtain sequence */
  enablePreloader: boolean;
  /** Enable tactile Web Audio micro-interaction sound effects */
  soundEnabled: boolean;
  /** Per-plugin tuned parameter overrides keyed by component id */
  pluginParams?: Record<string, Record<string, unknown>>;
}

export interface TemplateConfig {
  /** Brand or studio name displayed in navbar, hero, and footer */
  brandName: string;
  /** Optional custom browser tab / exported HTML <title> */
  customPageTitle?: string;
  /** Primary hero display headline */
  heroTitle: string;
  /** Supporting hero subtitle / manifesto lead */
  heroSubtitle: string;
  /** Primary brand accent color in hex (e.g. "#FF4D2E" or "#38BDF8") */
  accentColor: string;
  /** Global motion speed multiplier (0.5 = slow cinematic, 1 = default, 2 = snappy) */
  motionSpeed: number;
  /** Toggle WebGL shader / 3D backgrounds on or off */
  enableWebGL: boolean;
  /** Per-section visibility map keyed by section id */
  enabledSections: Record<string, boolean>;
  /** Primary call-to-action button text */
  ctaText: string;
  /** Optional whiteboard plugin bindings (defaults applied at runtime if omitted) */
  plugins?: WhiteboardPluginBindings;
}

export type ExportFormat =
  | "standalone-html"
  | "domestic-ai-prompt"
  | "react-zip"
  | "react-tsx";

export type CjkSplitMode = "mask-lines" | "char-stagger" | "scroll-scrub";

export type CjkGranularity = "word" | "grapheme";

export interface WebGLGuardState {
  /** Whether the container is currently intersecting the viewport and the tab is visible */
  isVisible: boolean;
  /** True when WebGL is enabled, supported, and reduced motion is not requested */
  shouldRenderWebGL: boolean;
  /** Safe device pixel ratio capped at <= 1.5 on mobile */
  dpr: number;
  /** True when prefers-reduced-motion: reduce is active */
  isReducedMotion: boolean;
  /** True on narrow/coarse-pointer mobile viewports */
  isMobile: boolean;
  /** True if the browser supports WebGL */
  webglSupported: boolean;
}
