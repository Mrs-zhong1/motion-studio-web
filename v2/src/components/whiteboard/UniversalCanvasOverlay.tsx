"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpFromLine,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  RotateCcw,
  Trash2,
  Type,
  X,
} from "lucide-react";
import {
  compressImageFileToDataUrl,
  DEFAULT_UNIVERSAL_OVERRIDE,
  extractCleanDomText,
  normalizeMultilineText,
  useWhiteboard,
  type ElementFontFamily,
  type ScannedLayerItem,
  type UniversalElementKind,
  type UniversalElementOverride,
} from "@/lib/whiteboard";
import { cn } from "@/lib/utils";
import {
  WB_CONTEXT_MENU_EVENT,
  type WhiteboardContextMenuEventDetail,
} from "./FreeformLayer";

export interface UniversalCanvasOverlayProps {
  canvasRef: React.RefObject<HTMLDivElement | null>;
}

interface BoxRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface ContextMenuState {
  x: number;
  y: number;
  targetType: "dom" | "freeform";
  id: string;
  kind: UniversalElementKind;
  label: string;
}

const ONBOARDING_HINT_STORAGE_KEY = "ms-v7-wb-hint-seen";
const MOTION_STYLES_ID = "ms-universal-motion-styles";

const FONT_FAMILY_CSS: Record<ElementFontFamily, string> = {
  sans: 'var(--font-geist-sans), "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  serif: '"Songti SC", "Noto Serif SC", Georgia, "Times New Roman", serif',
  mono: 'var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
};

const MOTION_KEYFRAMES_CSS = `
@keyframes msKenBurns {
  0% { transform: scale(1) translate3d(0, 0, 0); }
  100% { transform: scale(1.09) translate3d(-1.5%, -1%, 0); }
}
@keyframes msFloatUp {
  0% { opacity: 0; translate: 0 28px; }
  100% { opacity: 1; translate: 0 0; }
}
@keyframes msZoomFocus {
  0% { opacity: 0; scale: 0.88; filter: blur(6px); }
  100% { opacity: 1; scale: 1; filter: blur(0px); }
}
@keyframes msTextReveal {
  0% { opacity: 0; clip-path: inset(0 0 100% 0); translate: 0 14px; }
  100% { opacity: 1; clip-path: inset(0 0 0% 0); translate: 0 0; }
}
@keyframes msParallaxBob {
  0%, 100% { translate: 0 -6px; }
  50% { translate: 0 6px; }
}
[data-ms-motion="hover-scale"] {
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1) !important;
}
[data-ms-motion="hover-scale"]:hover {
  scale: 1.05;
}
[data-ms-motion="magnetic"] {
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), scale 0.25s ease !important;
}
[data-ms-motion="magnetic"]:hover {
  scale: 1.04;
}
`;

function ensureMotionStylesInjected(): void {
  if (typeof document === "undefined") return;
  if (document.getElementById(MOTION_STYLES_ID)) return;
  const style = document.createElement("style");
  style.id = MOTION_STYLES_ID;
  style.setAttribute("data-wb-chrome", "true");
  style.textContent = MOTION_KEYFRAMES_CSS;
  document.head.appendChild(style);
}

function isIgnoredNode(el: HTMLElement): boolean {
  return Boolean(
    el.closest('[data-wb-chrome="true"]') ||
      el.closest('[data-freeform-node="true"]')
  );
}

const LEAF_TEXT_TAGS = new Set([
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "P",
  "SPAN",
  "LI",
  "LABEL",
  "FIGCAPTION",
  "DT",
  "DD",
]);

const BLOCK_CHILD_SELECTOR =
  "div,p,h1,h2,h3,h4,h5,h6,section,article,ul,ol,li,img,button,a,figure,header,footer,nav,main,aside,table,form";

function hasDirectNonEmptyText(el: HTMLElement): boolean {
  for (let i = 0; i < el.childNodes.length; i += 1) {
    const node = el.childNodes[i];
    if (node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim().length > 0) {
      return true;
    }
  }
  return false;
}

function hasCardContainerStyling(el: HTMLElement): boolean {
  const cls = typeof el.className === "string" ? el.className : "";
  const hasBorderClass = /\bborder\b|\bborder-/.test(cls);
  const hasRoundedClass = /\brounded\b|\brounded-/.test(cls);
  if (hasBorderClass && hasRoundedClass) return true;
  if (/\bcard\b|\bbackdrop-blur/.test(cls) && hasRoundedClass) return true;
  if (typeof window !== "undefined") {
    const cs = window.getComputedStyle(el);
    const radius = parseFloat(cs.borderTopLeftRadius || "0");
    const borderW = parseFloat(cs.borderTopWidth || "0");
    if (radius >= 8 && borderW >= 1) return true;
  }
  return false;
}

function classifyElement(
  el: HTMLElement,
  root: HTMLElement
): "image" | "text" | "button" | "container" | null {
  if (el === root) return null;
  const tag = el.tagName.toUpperCase();

  if (tag === "IMG") return "image";

  if (tag === "BUTTON" || tag === "A") {
    if (el.querySelector("h1,h2,h3,h4,h5,h6,p,img,article,section")) {
      return el.children.length >= 2 ? "container" : null;
    }
    return "button";
  }

  if (LEAF_TEXT_TAGS.has(tag)) {
    // Allow headings/paragraphs even if they wrap inline spans, but skip list items/spans wrapping block/media content
    if (
      tag === "H1" ||
      tag === "H2" ||
      tag === "H3" ||
      tag === "H4" ||
      tag === "H5" ||
      tag === "H6" ||
      tag === "P"
    ) {
      if (el.querySelector("img,article,section,div")) return null;
      return "text";
    }
    // For span, li, label, figcaption, dt, dd: must be a leaf text node (no block or media children)
    if (el.querySelector(BLOCK_CHILD_SELECTOR)) {
      return null;
    }
    return "text";
  }

  if (el.hasAttribute("data-ms-card") || tag === "ARTICLE" || tag === "SECTION") {
    return "container";
  }

  if (tag === "DIV") {
    // Leaf div containing direct non-empty text with no block children
    if (hasDirectNonEmptyText(el) && !el.querySelector(BLOCK_CHILD_SELECTOR)) {
      return "text";
    }
    // Card/block container div with border/rounded card styling and >= 2 children
    if (el.children.length >= 2 && hasCardContainerStyling(el)) {
      return "container";
    }
  }

  return null;
}

function buildElementLabel(
  el: HTMLElement,
  kind: "image" | "text" | "button" | "container",
  index: number
): string {
  if (kind === "image") {
    const alt = (el.getAttribute("alt") || "").trim();
    if (alt) return alt.slice(0, 20);
    return `图片 ${index + 1}`;
  }
  if (kind === "container") {
    const heading = el.querySelector<HTMLElement>("h1,h2,h3,h4,h5,h6,p,span");
    const headingText = heading
      ? extractCleanDomText(heading).replace(/\s+/g, " ").trim()
      : "";
    if (headingText) return `模块 · ${headingText.slice(0, 14)}`;
    return `卡片模块 ${index + 1}`;
  }
  const text = extractCleanDomText(el).replace(/\s+/g, " ").trim();
  if (text) return text.slice(0, 20);
  return kind === "button" ? `按钮 ${index + 1}` : `文案 ${index + 1}`;
}

function getBoxRect(
  el: HTMLElement | null,
  containerEl?: HTMLElement | null
): BoxRect | null {
  if (!el || !el.isConnected) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 && r.height <= 0) return null;
  // Hide selection cleanly when element has scrolled completely out of the visible center canvas
  if (r.bottom <= 52 || r.top >= window.innerHeight) return null;

  let topOffset = 48;
  let leftOffset = window.innerWidth >= 768 ? 228 : 0;
  if (containerEl) {
    const cr = containerEl.getBoundingClientRect();
    if (r.right <= cr.left || r.left >= cr.right) return null;
    topOffset = cr.top;
    leftOffset = cr.left;
  }

  return {
    top: r.top - topOffset,
    left: r.left - leftOffset,
    width: r.width,
    height: r.height,
  };
}

function rectsEqual(a: BoxRect | null, b: BoxRect | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    Math.abs(a.top - b.top) < 0.35 &&
    Math.abs(a.left - b.left) < 0.35 &&
    Math.abs(a.width - b.width) < 0.35 &&
    Math.abs(a.height - b.height) < 0.35
  );
}

function applyOverrideToElement(
  el: HTMLElement,
  override: UniversalElementOverride | undefined,
  mode: "preview" | "edit",
  replayTrigger: boolean
): void {
  const isApplied = el.dataset.msApplied === "true";

  if (!override) {
    if (!isApplied) return;
    // Restore original content and clear our inline overrides
    if (el.tagName === "IMG" && el.dataset.msOrigSrc !== undefined) {
      (el as HTMLImageElement).src = el.dataset.msOrigSrc;
      delete el.dataset.msOrigSrc;
    }
    if (el.tagName !== "IMG" && el.dataset.msOrigText !== undefined) {
      if (document.activeElement !== el) {
        el.textContent = el.dataset.msOrigText;
      }
      delete el.dataset.msOrigText;
    }
    if (el.dataset.msOrigWs !== undefined) {
      el.style.whiteSpace = el.dataset.msOrigWs;
      delete el.dataset.msOrigWs;
    }
    if (el.dataset.msOrigFs !== undefined) {
      el.style.fontSize = el.dataset.msOrigFs;
      delete el.dataset.msOrigFs;
    }
    el.style.transform = "";
    el.style.opacity = "";
    el.style.borderRadius = "";
    el.style.color = "";
    el.style.fontFamily = "";
    el.style.textAlign = "";
    el.style.zIndex = "";
    el.style.visibility = "";
    el.style.removeProperty("display");
    el.style.filter = "";
    el.style.animation = "";
    el.style.outline = "";
    delete el.dataset.msDeleted;
    delete el.dataset.msMotion;
    delete el.dataset.msApplied;
    return;
  }

  el.dataset.msApplied = "true";

  // 0. True delete: display: none !important in BOTH edit & preview modes
  if (override.deleted === true) {
    el.style.setProperty("display", "none", "important");
    el.dataset.msDeleted = "true";
    return;
  } else if (el.dataset.msDeleted === "true") {
    el.style.removeProperty("display");
    delete el.dataset.msDeleted;
  }

  // 1. Image src replacement — strictly on this <img> only
  if (el.tagName === "IMG") {
    const imgEl = el as HTMLImageElement;
    if (override.imageSrc) {
      if (el.dataset.msOrigSrc === undefined) {
        el.dataset.msOrigSrc = imgEl.getAttribute("src") ?? "";
      }
      if (imgEl.src !== override.imageSrc) {
        imgEl.src = override.imageSrc;
      }
    } else if (el.dataset.msOrigSrc !== undefined) {
      imgEl.src = el.dataset.msOrigSrc;
      delete el.dataset.msOrigSrc;
    }
  } else if (override.text !== undefined) {
    // 2. Text replacement with multiline normalization
    const cleanText = normalizeMultilineText(override.text);
    if (el.dataset.msOrigText === undefined) {
      el.dataset.msOrigText = extractCleanDomText(el);
    }
    if (document.activeElement !== el && el.textContent !== cleanText) {
      el.textContent = cleanText;
    }
    if (cleanText.includes("\n")) {
      if (el.dataset.msOrigWs === undefined) {
        el.dataset.msOrigWs = el.style.whiteSpace || "";
      }
      el.style.whiteSpace = "pre-line";
    } else if (el.dataset.msOrigWs !== undefined) {
      el.style.whiteSpace = el.dataset.msOrigWs;
      delete el.dataset.msOrigWs;
    }
  }

  // 3. Transform (translate3d + scale)
  const dx = override.dx || 0;
  const dy = override.dy || 0;
  const scale = override.scale ?? 1;
  if (dx !== 0 || dy !== 0 || scale !== 1) {
    el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`;
  } else {
    el.style.transform = "";
  }

  // 4. Font size delta, fontFamily, textAlign
  if (override.fontSizeDelta && override.fontSizeDelta !== 0) {
    if (el.dataset.msOrigFs === undefined) {
      el.dataset.msOrigFs = el.style.fontSize || "";
      el.dataset.msBaseFsPx = String(
        parseFloat(window.getComputedStyle(el).fontSize) || 16
      );
    }
    const basePx = parseFloat(el.dataset.msBaseFsPx || "16") || 16;
    el.style.fontSize = `${Math.max(10, Math.round(basePx + override.fontSizeDelta))}px`;
  } else if (el.dataset.msOrigFs !== undefined) {
    el.style.fontSize = el.dataset.msOrigFs;
    delete el.dataset.msOrigFs;
    delete el.dataset.msBaseFsPx;
  }

  el.style.fontFamily = override.fontFamily
    ? FONT_FAMILY_CSS[override.fontFamily]
    : "";
  el.style.textAlign = override.textAlign ? override.textAlign : "";

  // 5. Color, borderRadius, zIndex
  el.style.color = override.color ? override.color : "";
  el.style.borderRadius =
    override.borderRadius !== undefined ? `${override.borderRadius}px` : "";
  el.style.zIndex =
    override.zIndex !== undefined ? String(override.zIndex) : "";

  // 6. Hidden & opacity
  if (override.hidden) {
    if (mode === "preview") {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
      el.style.outline = "";
    } else {
      el.style.visibility = "visible";
      el.style.opacity = "0.16";
      el.style.outline = "1px dashed rgba(255,255,255,0.35)";
    }
  } else {
    el.style.visibility = "";
    el.style.outline = "";
    el.style.opacity =
      override.opacity !== undefined && override.opacity !== 1
        ? String(override.opacity)
        : "";
  }

  // 7. Image filter effects
  const filterEffect = override.imageFilter ?? "none";
  let filterCss = "";
  let filterAnim = "";
  if (filterEffect === "soft-blur") {
    filterCss = "blur(2.5px) brightness(1.03)";
  } else if (filterEffect === "film-grain") {
    filterCss = "contrast(1.1) saturate(0.88) sepia(0.1)";
  } else if (filterEffect === "ken-burns") {
    filterAnim = "msKenBurns 14s ease-in-out infinite alternate";
  } else if (filterEffect === "parallax-dof") {
    filterCss = "contrast(1.04) saturate(1.05)";
  }
  el.style.filter = filterCss;

  // 8. Motion presets (re-triggered on replayCounter)
  const preset = override.motionPreset ?? "none";
  if (preset && preset !== "none") {
    el.dataset.msMotion = preset;
  } else {
    delete el.dataset.msMotion;
  }

  let motionAnim = "";
  if (preset === "float-up") {
    motionAnim = "msFloatUp 0.72s cubic-bezier(0.22, 1, 0.36, 1) both";
  } else if (preset === "zoom-focus") {
    motionAnim = "msZoomFocus 0.78s cubic-bezier(0.22, 1, 0.36, 1) both";
  } else if (preset === "text-reveal") {
    motionAnim = "msTextReveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) both";
  } else if (preset === "parallax") {
    motionAnim = "msParallaxBob 5.5s ease-in-out infinite";
  }

  const combinedAnim = [motionAnim, filterAnim].filter(Boolean).join(", ");
  if (replayTrigger && combinedAnim) {
    el.style.animation = "none";
    // Force reflow so keyframe animation replays cleanly
    void el.offsetWidth;
    el.style.animation = combinedAnim;
  } else {
    el.style.animation = combinedAnim;
  }
}

export function UniversalCanvasOverlay({
  canvasRef,
}: UniversalCanvasOverlayProps) {
  const {
    templateId,
    mode,
    universalOverrides,
    freeNodes,
    selectedElementId,
    selectedElementKind,
    selectElement,
    updateElementOverride,
    resetElementOverride,
    updateFreeNode,
    duplicateFreeNode,
    reorderFreeNode,
    deleteFreeNode,
    setScannedLayers,
    replayCounter,
    showToast,
  } = useWhiteboard();

  const [selectedRect, setSelectedRect] = useState<BoxRect | null>(null);
  const [hoverRect, setHoverRect] = useState<BoxRect | null>(null);
  const [hoverLabel, setHoverLabel] = useState<string>("");
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [snapGuides, setSnapGuides] = useState<{
    x: number | null;
    y: number | null;
  }>({ x: null, y: null });
  const [showOnboardingHint, setShowOnboardingHint] = useState(false);

  const overlayContainerRef = useRef<HTMLDivElement | null>(null);
  const lastSelectedRectRef = useRef<BoxRect | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastLayersSigRef = useRef<string>("");
  const lastReplayRef = useRef<number>(replayCounter);
  const overridesRef = useRef(universalOverrides);
  overridesRef.current = universalOverrides;
  const freeNodesRef = useRef(freeNodes);
  freeNodesRef.current = freeNodes;
  const contextMenuRef = useRef(contextMenu);
  contextMenuRef.current = contextMenu;

  const selectedIdRef = useRef(selectedElementId);
  selectedIdRef.current = selectedElementId;
  const selectedKindRef = useRef(selectedElementKind);
  selectedKindRef.current = selectedElementKind;
  const inlineEditingRef = useRef(inlineEditingId);
  inlineEditingRef.current = inlineEditingId;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const updateSelectedRectIfChanged = useCallback((next: BoxRect | null) => {
    if (!rectsEqual(lastSelectedRectRef.current, next)) {
      lastSelectedRectRef.current = next;
      setSelectedRect(next);
    }
  }, []);

  // Inject CSS keyframes once
  useEffect(() => {
    ensureMotionStylesInjected();
  }, []);

  // 1-time 5s onboarding hint when user first enters edit mode
  useEffect(() => {
    if (mode !== "edit" || typeof window === "undefined") {
      setShowOnboardingHint(false);
      return;
    }
    try {
      if (window.localStorage.getItem(ONBOARDING_HINT_STORAGE_KEY) === "1") {
        return;
      }
      window.localStorage.setItem(ONBOARDING_HINT_STORAGE_KEY, "1");
    } catch {
      // Ignore storage restrictions
    }
    setShowOnboardingHint(true);
    const timer = window.setTimeout(() => {
      setShowOnboardingHint(false);
    }, 5000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [mode]);

  // Clear selection cleanly whenever templateId changes
  useEffect(() => {
    selectElement(null, null, "");
    updateSelectedRectIfChanged(null);
    setHoverRect(null);
    setHoverLabel("");
    setInlineEditingId(null);
    setContextMenu(null);
    setSnapGuides({ x: null, y: null });
  }, [templateId, selectElement, updateSelectedRectIfChanged]);

  // Subscribe to FreeformLayer right-click context menu events & auto-dismiss on outside click/scroll
  useEffect(() => {
    if (mode !== "edit") {
      setContextMenu(null);
      return;
    }

    const handleCustomContextMenu = (ev: Event) => {
      const customEv = ev as CustomEvent<WhiteboardContextMenuEventDetail>;
      const detail = customEv.detail;
      if (!detail || !detail.id) return;
      if (detail.targetType === "freeform") {
        const node = freeNodesRef.current.find((n) => n.id === detail.id);
        if (!node) return;
        setContextMenu({
          x: detail.x,
          y: detail.y,
          targetType: "freeform",
          id: node.id,
          kind: node.kind,
          label: node.label,
        });
      }
    };

    const handleDismissOnPointerDown = (e: PointerEvent) => {
      if (!contextMenuRef.current) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest('[data-testid="canvas-context-menu"]')) return;
      setContextMenu(null);
    };

    const handleDismissOnScroll = () => {
      if (contextMenuRef.current) {
        setContextMenu(null);
      }
    };

    window.addEventListener(WB_CONTEXT_MENU_EVENT, handleCustomContextMenu);
    window.addEventListener("pointerdown", handleDismissOnPointerDown, true);
    window.addEventListener("scroll", handleDismissOnScroll, true);

    return () => {
      window.removeEventListener(WB_CONTEXT_MENU_EVENT, handleCustomContextMenu);
      window.removeEventListener("pointerdown", handleDismissOnPointerDown, true);
      window.removeEventListener("scroll", handleDismissOnScroll, true);
    };
  }, [mode]);

  // Keyboard shortcuts in edit mode:
  // Escape to close menu / deselect, Delete/Backspace to delete,
  // Arrow keys for 1px (Shift=10px) nudge, Cmd/Ctrl+D to duplicate freeform node
  useEffect(() => {
    if (mode !== "edit") return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (inlineEditingRef.current) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "Escape") {
        if (contextMenuRef.current) {
          setContextMenu(null);
          return;
        }
        if (selectedIdRef.current) {
          selectElement(null, null, "");
          updateSelectedRectIfChanged(null);
          setHoverRect(null);
          setHoverLabel("");
        }
        return;
      }

      const activeId = selectedIdRef.current;
      const activeKind = selectedKindRef.current;

      // Cmd/Ctrl + D: Duplicate selected freeform node
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        if (activeId && activeKind?.startsWith("free-")) {
          e.preventDefault();
          duplicateFreeNode(activeId);
          showToast("已复制自由图层副本");
        }
        return;
      }

      // Arrow keys: 1px precision nudge (Shift+Arrow = 10px)
      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        if (!activeId || activeId === "page-background") return;
        const step = e.shiftKey ? 10 : 1;
        const deltaX =
          e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const deltaY =
          e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;

        if (activeKind?.startsWith("free-")) {
          const node = freeNodesRef.current.find((n) => n.id === activeId);
          if (
            !node ||
            (node.kind === "free-effect" &&
              node.effectPlacement === "ambient-backdrop")
          ) {
            return;
          }
          e.preventDefault();
          updateFreeNode(activeId, {
            x: Math.round(node.x + deltaX),
            y: Math.round(node.y + deltaY),
          });
        } else {
          e.preventDefault();
          const base =
            overridesRef.current[activeId] ?? DEFAULT_UNIVERSAL_OVERRIDE;
          updateElementOverride(activeId, {
            dx: Math.round((base.dx || 0) + deltaX),
            dy: Math.round((base.dy || 0) + deltaY),
          });
        }
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        if (!activeId || activeId === "page-background") return;
        e.preventDefault();
        setContextMenu(null);
        if (activeKind?.startsWith("free-")) {
          deleteFreeNode(activeId);
        } else {
          updateElementOverride(activeId, { deleted: true });
        }
        selectElement(null, null, "");
        updateSelectedRectIfChanged(null);
        setHoverRect(null);
        setHoverLabel("");
        showToast("已删除，按 Ctrl+Z 可撤销");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    mode,
    selectElement,
    updateSelectedRectIfChanged,
    updateElementOverride,
    updateFreeNode,
    duplicateFreeNode,
    deleteFreeNode,
    showToast,
  ]);

  // Scan DOM inside canvasRef for editable elements and assign deterministic data-ms-id
  const scanCanvasDom = useCallback(() => {
    const root = canvasRef.current;
    if (!root) return;

    const counters = { image: 0, text: 0, button: 0, container: 0 };
    const existingIds = new Set<string>();
    const layers: ScannedLayerItem[] = [];

    const candidates = root.querySelectorAll<HTMLElement>(
      "img, h1, h2, h3, h4, h5, h6, p, span, li, label, figcaption, dt, dd, a, button, article, section, [data-ms-card], div"
    );

    // First pass: collect existing IDs so we don't collide when new nodes mount
    candidates.forEach((el) => {
      if (isIgnoredNode(el)) return;
      if (el.dataset.msId) {
        existingIds.add(el.dataset.msId);
      }
    });

    candidates.forEach((el) => {
      if (isIgnoredNode(el)) return;
      const kind = classifyElement(el, root);
      if (!kind) return;

      const existingId = el.dataset.msId;
      const rect = el.getBoundingClientRect();
      const existingOv = existingId
        ? overridesRef.current[existingId]
        : undefined;
      const isHiddenOrDeleted = Boolean(
        existingOv?.hidden || existingOv?.deleted
      );

      if (!isHiddenOrDeleted && rect.width < 4 && rect.height < 4) {
        return;
      }

      if (kind !== "image" && kind !== "container") {
        const text = extractCleanDomText(el).replace(/\s+/g, " ").trim();
        if (!text && !existingId) return;
      }

      let id = existingId;
      if (!id) {
        const prefix =
          kind === "image"
            ? "img"
            : kind === "button"
              ? "btn"
              : kind === "container"
                ? "box"
                : "text";
        while (existingIds.has(`${prefix}-${counters[kind]}`)) {
          counters[kind] += 1;
        }
        id = `${prefix}-${counters[kind]}`;
        counters[kind] += 1;
        existingIds.add(id);
        el.dataset.msId = id;
        el.dataset.msKind = kind;
      } else if (!el.dataset.msKind) {
        el.dataset.msKind = kind;
      }

      if (overridesRef.current[id]) {
        applyOverrideToElement(
          el,
          overridesRef.current[id],
          modeRef.current,
          false
        );
      }

      const label = buildElementLabel(el, kind, layers.length);
      el.dataset.msLabel = label;

      const item: ScannedLayerItem = {
        id,
        kind,
        label,
        tagName: el.tagName.toLowerCase(),
      };
      if (kind === "image") {
        item.previewSrc =
          (el as HTMLImageElement).currentSrc || (el as HTMLImageElement).src;
      } else if (kind !== "container") {
        item.previewText = extractCleanDomText(el).trim().slice(0, 80);
      }
      layers.push(item);
    });

    const sig = layers
      .map((l) => `${l.id}:${l.kind}:${l.label}:${l.previewSrc ? "1" : "0"}`)
      .join("|");
    if (sig !== lastLayersSigRef.current) {
      lastLayersSigRef.current = sig;
      setScannedLayers(layers);
    }
  }, [canvasRef, setScannedLayers]);

  // Run scan on mount, template switch, and DOM subtree changes
  useEffect(() => {
    lastLayersSigRef.current = "";
    const timer = window.setTimeout(scanCanvasDom, 60);
    const secondTimer = window.setTimeout(scanCanvasDom, 450);

    const root = canvasRef.current;
    let observer: MutationObserver | null = null;
    let debounceTimer: number | null = null;

    if (root && typeof MutationObserver !== "undefined") {
      observer = new MutationObserver(() => {
        if (debounceTimer !== null) window.clearTimeout(debounceTimer);
        debounceTimer = window.setTimeout(scanCanvasDom, 180);
      });
      observer.observe(root, { childList: true, subtree: true });
    }

    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(secondTimer);
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      observer?.disconnect();
    };
  }, [canvasRef, templateId, scanCanvasDom]);

  // Apply universalOverrides to DOM elements in BOTH preview and edit modes
  useEffect(() => {
    const root = canvasRef.current;
    if (!root) return;

    const shouldReplay = lastReplayRef.current !== replayCounter;
    lastReplayRef.current = replayCounter;

    const nodes = root.querySelectorAll<HTMLElement>("[data-ms-id]");
    nodes.forEach((el) => {
      const id = el.dataset.msId;
      if (!id) return;
      applyOverrideToElement(el, universalOverrides[id], mode, shouldReplay);
    });
  }, [canvasRef, universalOverrides, mode, replayCounter, templateId]);

  // Keep selectedRect synced with DOM element position
  const syncSelectedRect = useCallback(() => {
    const root = canvasRef.current;
    const id = selectedIdRef.current;
    if (
      mode !== "edit" ||
      !root ||
      !id ||
      id === "page-background" ||
      selectedElementKind?.startsWith("free-")
    ) {
      updateSelectedRectIfChanged(null);
      return;
    }
    const target = root.querySelector<HTMLElement>(
      `[data-ms-id="${CSS.escape(id)}"]`
    );
    updateSelectedRectIfChanged(getBoxRect(target, overlayContainerRef.current));
  }, [canvasRef, mode, selectedElementKind, updateSelectedRectIfChanged]);

  useEffect(() => {
    syncSelectedRect();
    if (mode !== "edit") {
      setHoverRect(null);
      setHoverLabel("");
      return;
    }

    const handleScrollOrResize = () => syncSelectedRect();
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    // Lightweight rAF loop while an element is selected so Lenis inertial scroll & GSAP pins never lag
    let rafId: number | null = null;
    const shouldTrack =
      Boolean(selectedElementId) &&
      selectedElementId !== "page-background" &&
      !selectedElementKind?.startsWith("free-");

    if (shouldTrack) {
      const tick = () => {
        syncSelectedRect();
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [
    mode,
    selectedElementId,
    selectedElementKind,
    universalOverrides,
    syncSelectedRect,
  ]);

  // Start inline contentEditable editing for a text/button DOM node
  const startInlineEdit = useCallback(
    (el: HTMLElement, id: string) => {
      if (el.tagName === "IMG") return;
      if (el.dataset.msOrigText === undefined) {
        el.dataset.msOrigText = extractCleanDomText(el);
      }
      setInlineEditingId(id);
      el.contentEditable = "true";
      el.spellcheck = false;
      el.style.outline = "2px solid #38BDF8";
      el.style.outlineOffset = "4px";
      el.focus();

      try {
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      } catch {
        // Ignore selection errors
      }

      const finish = () => {
        el.contentEditable = "false";
        el.removeAttribute("contenteditable");
        el.style.outline = "";
        el.style.outlineOffset = "";
        el.removeEventListener("blur", finish);
        el.removeEventListener("keydown", onKeyDown);
        setInlineEditingId(null);
        const nextText = extractCleanDomText(el);
        updateElementOverride(id, { text: nextText });
        syncSelectedRect();
      };

      const onKeyDown = (ev: KeyboardEvent) => {
        if (ev.key === "Enter" && !ev.shiftKey) {
          ev.preventDefault();
          el.blur();
        } else if (ev.key === "Escape") {
          ev.preventDefault();
          el.blur();
        }
      };

      el.addEventListener("blur", finish);
      el.addEventListener("keydown", onKeyDown);
    },
    [updateElementOverride, syncSelectedRect]
  );

  // Capture-phase direct manipulation in edit mode
  useEffect(() => {
    const root = canvasRef.current;
    if (!root || mode !== "edit") return;

    const findEditableTarget = (rawTarget: EventTarget | null): HTMLElement | null => {
      if (!(rawTarget instanceof HTMLElement)) return null;
      if (isIgnoredNode(rawTarget)) return null;
      const found = rawTarget.closest<HTMLElement>("[data-ms-id]");
      if (!found || !root.contains(found) || isIgnoredNode(found)) return null;
      return found;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (inlineEditingRef.current) return;
      const target = findEditableTarget(e.target);
      if (!target || target.dataset.msId === selectedIdRef.current) {
        setHoverRect(null);
        setHoverLabel("");
        return;
      }
      setHoverRect(getBoxRect(target, overlayContainerRef.current));
      setHoverLabel(target.dataset.msLabel || target.tagName.toLowerCase());
    };

    const handlePointerLeave = () => {
      setHoverRect(null);
      setHoverLabel("");
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const rawTarget = e.target;
      if (!(rawTarget instanceof HTMLElement)) return;
      if (isIgnoredNode(rawTarget)) return;

      const target = findEditableTarget(rawTarget);
      if (!target) {
        // Clicked empty canvas background
        selectElement("page-background", "background", "页面背景");
        updateSelectedRectIfChanged(null);
        return;
      }

      const id = target.dataset.msId;
      if (!id) return;

      // If currently inline editing this element, let native caret work
      if (inlineEditingRef.current === id) return;

      e.preventDefault();
      e.stopPropagation();

      const kind = (target.dataset.msKind as UniversalElementKind) || "text";
      const label = target.dataset.msLabel || id;
      selectElement(id, kind, label);
      updateSelectedRectIfChanged(getBoxRect(target, overlayContainerRef.current));
      setHoverRect(null);

      // Drag-to-move setup with smart center alignment guides (6px threshold)
      const startX = e.clientX;
      const startY = e.clientY;
      const base = overridesRef.current[id] ?? DEFAULT_UNIVERSAL_OVERRIDE;
      const origDx = base.dx || 0;
      const origDy = base.dy || 0;
      const currentScale = base.scale ?? 1;
      const initRect = target.getBoundingClientRect();
      const initCenterX = initRect.left + initRect.width / 2;
      const initCenterY = initRect.top + initRect.height / 2;
      let moved = false;
      let latestDx = origDx;
      let latestDy = origDy;
      let rafId: number | null = null;

      const onWindowMove = (ev: PointerEvent) => {
        const deltaX = ev.clientX - startX;
        const deltaY = ev.clientY - startY;
        if (!moved && Math.hypot(deltaX, deltaY) < 4) return;
        moved = true;

        let nextDx = Math.round(origDx + deltaX);
        let nextDy = Math.round(origDy + deltaY);
        let guideX: number | null = null;
        let guideY: number | null = null;

        const overlayEl = overlayContainerRef.current;
        if (overlayEl) {
          const cr = overlayEl.getBoundingClientRect();
          const canvasCenterX = cr.left + cr.width / 2;
          const viewportCenterY = window.innerHeight / 2;
          const predictedCenterX = initCenterX + deltaX;
          const predictedCenterY = initCenterY + deltaY;

          if (Math.abs(predictedCenterX - canvasCenterX) <= 6) {
            nextDx = Math.round(origDx + (canvasCenterX - initCenterX));
            guideX = cr.width / 2;
          }
          if (Math.abs(predictedCenterY - viewportCenterY) <= 6) {
            nextDy = Math.round(origDy + (viewportCenterY - initCenterY));
            guideY = viewportCenterY - cr.top;
          }
        }

        latestDx = nextDx;
        latestDy = nextDy;
        setSnapGuides((prev) =>
          prev.x === guideX && prev.y === guideY ? prev : { x: guideX, y: guideY }
        );

        if (rafId === null) {
          rafId = window.requestAnimationFrame(() => {
            rafId = null;
            target.style.transform = `translate3d(${latestDx}px, ${latestDy}px, 0) scale(${currentScale})`;
            updateSelectedRectIfChanged(
              getBoxRect(target, overlayContainerRef.current)
            );
          });
        }
      };

      const onWindowUp = () => {
        window.removeEventListener("pointermove", onWindowMove);
        window.removeEventListener("pointerup", onWindowUp);
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
        }
        setSnapGuides({ x: null, y: null });
        if (moved) {
          updateElementOverride(id, { dx: latestDx, dy: latestDy });
          updateSelectedRectIfChanged(
            getBoxRect(target, overlayContainerRef.current)
          );
        }
      };

      window.addEventListener("pointermove", onWindowMove);
      window.addEventListener("pointerup", onWindowUp);
    };

    const handleDblClick = (e: MouseEvent) => {
      const target = findEditableTarget(e.target);
      if (!target) return;
      const id = target.dataset.msId;
      const kind = target.dataset.msKind;
      if (!id || kind === "image" || kind === "container") return;

      e.preventDefault();
      e.stopPropagation();
      startInlineEdit(target, id);
    };

    // Suppress link navigation / button clicks in edit mode
    const handleClickCapture = (e: MouseEvent) => {
      const rawTarget = e.target;
      if (!(rawTarget instanceof HTMLElement)) return;
      if (isIgnoredNode(rawTarget)) return;
      if (inlineEditingRef.current) return;
      const target = findEditableTarget(rawTarget);
      if (target) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    // Right-click context menu on editable DOM elements
    const handleContextMenu = (e: MouseEvent) => {
      const rawTarget = e.target;
      if (!(rawTarget instanceof HTMLElement)) return;
      if (isIgnoredNode(rawTarget)) return;
      if (inlineEditingRef.current) return;

      const target = findEditableTarget(rawTarget);
      if (!target) {
        setContextMenu(null);
        return;
      }

      const id = target.dataset.msId;
      if (!id) return;

      e.preventDefault();
      e.stopPropagation();

      const kind = (target.dataset.msKind as UniversalElementKind) || "text";
      const label = target.dataset.msLabel || id;
      selectElement(id, kind, label);
      updateSelectedRectIfChanged(getBoxRect(target, overlayContainerRef.current));
      setHoverRect(null);
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        targetType: "dom",
        id,
        kind,
        label,
      });
    };

    root.addEventListener("pointermove", handlePointerMove, true);
    root.addEventListener("pointerleave", handlePointerLeave);
    root.addEventListener("pointerdown", handlePointerDown, true);
    root.addEventListener("dblclick", handleDblClick, true);
    root.addEventListener("click", handleClickCapture, true);
    root.addEventListener("contextmenu", handleContextMenu, true);

    return () => {
      root.removeEventListener("pointermove", handlePointerMove, true);
      root.removeEventListener("pointerleave", handlePointerLeave);
      root.removeEventListener("pointerdown", handlePointerDown, true);
      root.removeEventListener("dblclick", handleDblClick, true);
      root.removeEventListener("click", handleClickCapture, true);
      root.removeEventListener("contextmenu", handleContextMenu, true);
    };
  }, [
    canvasRef,
    mode,
    selectElement,
    updateElementOverride,
    startInlineEdit,
    updateSelectedRectIfChanged,
  ]);

  // Bottom-right corner resize handle drag -> scale (0.4..2.5)
  const handleResizePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const root = canvasRef.current;
    const id = selectedElementId;
    if (!root || !id) return;

    const target = root.querySelector<HTMLElement>(
      `[data-ms-id="${CSS.escape(id)}"]`
    );
    if (!target) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const base = overridesRef.current[id] ?? DEFAULT_UNIVERSAL_OVERRIDE;
    const origScale = base.scale ?? 1;
    const dx = base.dx || 0;
    const dy = base.dy || 0;
    let latestScale = origScale;
    let rafId: number | null = null;

    const onMove = (ev: PointerEvent) => {
      const delta = (ev.clientX - startX + (ev.clientY - startY)) / 240;
      latestScale = Math.round(Math.min(2.5, Math.max(0.4, origScale + delta)) * 100) / 100;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          target.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${latestScale})`;
          updateSelectedRectIfChanged(
            getBoxRect(target, overlayContainerRef.current)
          );
        });
      }
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      updateElementOverride(id, { scale: latestScale });
      updateSelectedRectIfChanged(
        getBoxRect(target, overlayContainerRef.current)
      );
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Replace ONLY the clicked <img> via hidden file input
  const handleQuickImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !selectedElementId) return;

    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1600);
      updateElementOverride(selectedElementId, { imageSrc: dataUrl });
      showToast("已替换该图片（不影响背景与其他图片）");
    } catch {
      showToast("图片读取失败，请尝试 JPG / PNG / WebP 格式");
    }
  };

  const handleQuickEditText = () => {
    const root = canvasRef.current;
    if (!root || !selectedElementId) return;
    const target = root.querySelector<HTMLElement>(
      `[data-ms-id="${CSS.escape(selectedElementId)}"]`
    );
    if (target) {
      startInlineEdit(target, selectedElementId);
    }
  };

  // Walk up DOM to nearest enclosing container/card block and select it
  const handleSelectParentContainer = () => {
    const root = canvasRef.current;
    if (!root || !selectedElementId) return;
    const currentEl = root.querySelector<HTMLElement>(
      `[data-ms-id="${CSS.escape(selectedElementId)}"]`
    );
    if (!currentEl) return;

    let parent: HTMLElement | null = currentEl.parentElement;
    let found: HTMLElement | null = null;
    while (parent && parent !== root && root.contains(parent)) {
      if (isIgnoredNode(parent)) {
        parent = parent.parentElement;
        continue;
      }
      if (parent.dataset.msKind === "container") {
        found = parent;
        break;
      }
      const tag = parent.tagName.toUpperCase();
      if (
        parent.hasAttribute("data-ms-card") ||
        tag === "ARTICLE" ||
        tag === "SECTION" ||
        (tag === "DIV" && parent.children.length >= 2 && hasCardContainerStyling(parent))
      ) {
        found = parent;
        break;
      }
      parent = parent.parentElement;
    }

    if (!found) {
      showToast("已选中最外层模块");
      return;
    }

    if (!found.dataset.msId) {
      found.dataset.msId = `box-up-${Date.now().toString(36)}`;
    }
    found.dataset.msKind = "container";
    const label =
      found.dataset.msLabel || buildElementLabel(found, "container", 0);
    found.dataset.msLabel = label;

    selectElement(found.dataset.msId, "container", label);
    updateSelectedRectIfChanged(getBoxRect(found, overlayContainerRef.current));
  };

  const handleQuickDelete = () => {
    if (!selectedElementId) return;
    updateElementOverride(selectedElementId, { deleted: true });
    selectElement(null, null, "");
    updateSelectedRectIfChanged(null);
    setHoverRect(null);
    setHoverLabel("");
    showToast("已删除，按 Ctrl+Z 可撤销");
  };

  if (mode !== "edit") {
    return null;
  }

  const activeOverride = selectedElementId
    ? universalOverrides[selectedElementId]
    : undefined;
  const isImageSelected = selectedElementKind === "image";
  const isContainerSelected = selectedElementKind === "container";
  const isHidden = Boolean(activeOverride?.hidden);

  // Clamp pill position inside the viewport-clipped center canvas container
  const containerWidth =
    overlayContainerRef.current?.clientWidth ??
    (typeof window !== "undefined"
      ? Math.max(320, window.innerWidth - (window.innerWidth >= 768 ? 492 : 0))
      : 800);
  const pillTop = selectedRect ? Math.max(8, selectedRect.top - 42) : 8;
  const pillLeft = selectedRect
    ? Math.max(
        152,
        Math.min(containerWidth - 152, selectedRect.left + selectedRect.width / 2)
      )
    : 152;

  const ctxFreeNode =
    contextMenu?.targetType === "freeform"
      ? freeNodes.find((n) => n.id === contextMenu.id) ?? null
      : null;
  const ctxDomOverride =
    contextMenu?.targetType === "dom"
      ? universalOverrides[contextMenu.id]
      : undefined;
  const ctxIsHidden =
    contextMenu?.targetType === "freeform"
      ? Boolean(ctxFreeNode?.hidden)
      : Boolean(ctxDomOverride?.hidden);

  const menuWidth = 204;
  const menuHeight = contextMenu?.targetType === "freeform" ? 232 : 296;
  const clampedMenuX = contextMenu
    ? Math.max(
        12,
        Math.min(
          (typeof window !== "undefined" ? window.innerWidth : 1280) -
            menuWidth -
            12,
          contextMenu.x
        )
      )
    : 0;
  const clampedMenuY = contextMenu
    ? Math.max(
        56,
        Math.min(
          (typeof window !== "undefined" ? window.innerHeight : 800) -
            menuHeight -
            12,
          contextMenu.y
        )
      )
    : 0;

  return (
    <>
      <div
        ref={overlayContainerRef}
        data-wb-chrome="true"
        className="pointer-events-none fixed top-12 right-0 bottom-0 left-0 z-[48] overflow-hidden md:right-[264px] md:left-[228px]"
      >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleQuickImageFile}
      />

      {/* Smart Center Alignment Guides */}
      {snapGuides.x !== null && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#22D3EE] shadow-[0_0_8px_rgba(34,211,238,0.85)]"
          style={{ left: snapGuides.x }}
        />
      )}
      {snapGuides.y !== null && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 left-0 h-px bg-[#22D3EE] shadow-[0_0_8px_rgba(34,211,238,0.85)]"
          style={{ top: snapGuides.y }}
        />
      )}

      {/* Subtle hover highlight box */}
      {hoverRect && (
        <div
          className="pointer-events-none absolute rounded-[4px] border border-dashed border-[#38BDF8]/70 bg-[#38BDF8]/[0.04]"
          style={{
            top: hoverRect.top,
            left: hoverRect.left,
            width: hoverRect.width,
            height: hoverRect.height,
          }}
        >
          {hoverLabel && (
            <span className="absolute -top-5 left-0 max-w-[160px] truncate rounded bg-[#0B0F19]/90 px-1.5 py-0.5 text-[10px] font-medium text-[#38BDF8] shadow">
              {hoverLabel}
            </span>
          )}
        </div>
      )}

      {/* Active selection box + bottom-right resize handle */}
      {selectedRect && selectedElementId && (
        <div
          className="pointer-events-none absolute rounded-[4px] border-[1.5px] border-[#38BDF8] shadow-[0_0_0_1px_rgba(56,189,248,0.25)]"
          style={{
            top: selectedRect.top,
            left: selectedRect.left,
            width: selectedRect.width,
            height: selectedRect.height,
          }}
        >
          {/* Corner anchor indicators */}
          <span className="absolute -top-1 -left-1 h-2 w-2 rounded-full border border-[#38BDF8] bg-white" />
          <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full border border-[#38BDF8] bg-white" />
          <span className="absolute -bottom-1 -left-1 h-2 w-2 rounded-full border border-[#38BDF8] bg-white" />

          {/* Interactive bottom-right scale handle */}
          <button
            type="button"
            aria-label="拖拽缩放元素"
            onPointerDown={handleResizePointerDown}
            className="pointer-events-auto absolute -right-1.5 -bottom-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-full border-2 border-[#38BDF8] bg-white shadow transition-transform hover:scale-125"
          />
        </div>
      )}

      {/* Upgraded Quick Action Pill floating above selected element */}
      {selectedRect && selectedElementId && !inlineEditingId && (
        <div
          className="pointer-events-auto absolute flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-white/15 bg-[#0C101A]/95 p-1 text-[11px] font-medium text-white shadow-[0_12px_32px_rgba(0,0,0,0.55)] backdrop-blur-md"
          style={{
            top: pillTop,
            left: pillLeft,
          }}
        >
          <button
            type="button"
            data-testid="pill-select-parent"
            onClick={handleSelectParentContainer}
            title="选中外层卡片/模块容器"
            className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2 py-1 text-[11px] font-medium text-white/90 transition hover:bg-white/15 hover:text-white"
          >
            <ArrowUpFromLine className="h-3 w-3 text-[#38BDF8]" />
            <span>⇧ 选整块</span>
          </button>

          {isImageSelected ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8] px-2.5 py-1 text-[11px] font-semibold text-[#050811] transition hover:bg-[#7DD3FC]"
            >
              <ImagePlus className="h-3 w-3" />
              <span>换此图</span>
            </button>
          ) : !isContainerSelected ? (
            <button
              type="button"
              onClick={handleQuickEditText}
              className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8] px-2.5 py-1 text-[11px] font-semibold text-[#050811] transition hover:bg-[#7DD3FC]"
            >
              <Type className="h-3 w-3" />
              <span>双击改字</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() =>
              updateElementOverride(selectedElementId, { hidden: !isHidden })
            }
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-1 transition",
              isHidden
                ? "bg-amber-400/20 text-amber-300"
                : "text-white/80 hover:bg-white/10 hover:text-white"
            )}
          >
            {isHidden ? (
              <Eye className="h-3 w-3" />
            ) : (
              <EyeOff className="h-3 w-3" />
            )}
            <span>{isHidden ? "显示" : "隐藏"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              resetElementOverride(selectedElementId);
              showToast("已复位当前元素");
            }}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            <span>复位</span>
          </button>

          <button
            type="button"
            data-testid="pill-delete-btn"
            onClick={handleQuickDelete}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-rose-300 transition hover:bg-rose-500/20 hover:text-rose-200"
          >
            <Trash2 className="h-3 w-3" />
            <span>删除</span>
          </button>
        </div>
      )}

      {/* 1-Time 5s Onboarding Hint Pill */}
      {showOnboardingHint && (
        <div
          role="status"
          className="pointer-events-auto absolute bottom-5 left-1/2 z-30 flex max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-2 rounded-full border border-[#38BDF8]/35 bg-[#0C101A]/94 px-4 py-2 text-xs font-medium text-white/90 shadow-[0_14px_40px_rgba(0,0,0,0.6)] backdrop-blur-md"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#38BDF8]" />
          <span className="truncate">
            双击任意文字改字 · 点「⇧ 选整块」可删整张卡片 · Ctrl+Z 随时撤销
          </span>
          <button
            type="button"
            onClick={() => setShowOnboardingHint(false)}
            aria-label="关闭新手提示"
            className="ml-1 rounded-full p-0.5 text-white/55 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}
      </div>

      {/* Sleek Dark Canvas Right-Click Context Menu */}
      {contextMenu && (
        <div
          data-wb-chrome="true"
          data-testid="canvas-context-menu"
          role="menu"
          style={{
            left: clampedMenuX,
            top: clampedMenuY,
            width: menuWidth,
          }}
          onContextMenu={(e) => e.preventDefault()}
          className="fixed z-[95] overflow-hidden rounded-2xl border border-white/15 bg-[#0C101A]/96 p-1.5 text-xs text-white shadow-[0_20px_56px_rgba(0,0,0,0.68)] backdrop-blur-xl"
        >
          <div className="mb-1 flex items-center justify-between border-b border-white/10 px-2.5 py-1.5">
            <span className="truncate text-[10px] font-semibold text-white/60">
              {contextMenu.label}
            </span>
            <span className="rounded bg-white/8 px-1.5 py-0.5 text-[9px] text-[#38BDF8]">
              {contextMenu.targetType === "freeform" ? "自由层" : "页面元素"}
            </span>
          </div>

          <div className="space-y-0.5">
            {/* Primary edit action for DOM elements */}
            {contextMenu.targetType === "dom" &&
              contextMenu.kind === "image" && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setContextMenu(null);
                    fileInputRef.current?.click();
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-white/90 transition hover:bg-[#38BDF8]/18 hover:text-white"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>换此图</span>
                </button>
              )}

            {contextMenu.targetType === "dom" &&
              contextMenu.kind !== "image" &&
              contextMenu.kind !== "container" && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setContextMenu(null);
                    handleQuickEditText();
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-white/90 transition hover:bg-[#38BDF8]/18 hover:text-white"
                >
                  <Type className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>双击改字</span>
                </button>
              )}

            {contextMenu.targetType === "dom" && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setContextMenu(null);
                  handleSelectParentContainer();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-white/85 transition hover:bg-white/10 hover:text-white"
              >
                <ArrowUpFromLine className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>⇧ 选整块</span>
              </button>
            )}

            {/* Duplicate (Ctrl+D) for freeform nodes */}
            {contextMenu.targetType === "freeform" && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  duplicateFreeNode(contextMenu.id);
                  setContextMenu(null);
                  showToast("已复制自由图层副本");
                }}
                className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-white/90 transition hover:bg-[#38BDF8]/18 hover:text-white"
              >
                <span className="inline-flex items-center gap-2">
                  <Copy className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>复制副本</span>
                </span>
                <span className="font-mono text-[10px] text-white/40">
                  Ctrl+D
                </span>
              </button>
            )}

            {/* Layer Up / Down */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                if (contextMenu.targetType === "freeform") {
                  reorderFreeNode(contextMenu.id, "up");
                } else {
                  const curZ = ctxDomOverride?.zIndex ?? 0;
                  updateElementOverride(contextMenu.id, { zIndex: curZ + 1 });
                }
                setContextMenu(null);
                showToast("已上移一层");
              }}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-white/85 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowUp className="h-3.5 w-3.5 text-white/65" />
              <span>上移一层</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                if (contextMenu.targetType === "freeform") {
                  reorderFreeNode(contextMenu.id, "down");
                } else {
                  const curZ = ctxDomOverride?.zIndex ?? 0;
                  updateElementOverride(contextMenu.id, { zIndex: curZ - 1 });
                }
                setContextMenu(null);
                showToast("已下移一层");
              }}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-white/85 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowDown className="h-3.5 w-3.5 text-white/65" />
              <span>下移一层</span>
            </button>

            {/* Hide / Show */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                if (contextMenu.targetType === "freeform") {
                  updateFreeNode(contextMenu.id, { hidden: !ctxIsHidden });
                } else {
                  updateElementOverride(contextMenu.id, {
                    hidden: !ctxIsHidden,
                  });
                }
                setContextMenu(null);
              }}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-white/85 transition hover:bg-white/10 hover:text-white"
            >
              {ctxIsHidden ? (
                <Eye className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <EyeOff className="h-3.5 w-3.5 text-white/65" />
              )}
              <span>{ctxIsHidden ? "显示" : "隐藏"}</span>
            </button>

            {/* Reset style (DOM element) */}
            {contextMenu.targetType === "dom" && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  resetElementOverride(contextMenu.id);
                  setContextMenu(null);
                  showToast("已复位元素样式");
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-white/85 transition hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5 text-white/65" />
                <span>复位样式</span>
              </button>
            )}

            <div className="my-1 border-t border-white/10" />

            {/* Delete */}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const targetId = contextMenu.id;
                const isFree = contextMenu.targetType === "freeform";
                setContextMenu(null);
                if (isFree) {
                  deleteFreeNode(targetId);
                  showToast("已删除自由图层");
                } else {
                  updateElementOverride(targetId, { deleted: true });
                  selectElement(null, null, "");
                  updateSelectedRectIfChanged(null);
                  setHoverRect(null);
                  setHoverLabel("");
                  showToast("已删除，按 Ctrl+Z 可撤销");
                }
              }}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left font-medium text-rose-300 transition hover:bg-rose-500/20 hover:text-rose-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>删除</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
