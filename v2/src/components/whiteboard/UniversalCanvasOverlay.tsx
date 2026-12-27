"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff, ImagePlus, RotateCcw, Type } from "lucide-react";
import {
  compressImageFileToDataUrl,
  DEFAULT_UNIVERSAL_OVERRIDE,
  extractCleanDomText,
  normalizeMultilineText,
  useWhiteboard,
  type ScannedLayerItem,
  type UniversalElementKind,
  type UniversalElementOverride,
} from "@/lib/whiteboard";
import { cn } from "@/lib/utils";

export interface UniversalCanvasOverlayProps {
  canvasRef: React.RefObject<HTMLDivElement | null>;
}

interface BoxRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const MOTION_STYLES_ID = "ms-universal-motion-styles";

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

function classifyElement(el: HTMLElement): "image" | "text" | "button" | null {
  const tag = el.tagName.toUpperCase();
  if (tag === "IMG") return "image";
  if (tag === "H1" || tag === "H2" || tag === "H3" || tag === "H4" || tag === "P") {
    return "text";
  }
  if (tag === "BUTTON" || tag === "A") {
    // Avoid tagging large link/button containers that wrap headings or images
    if (el.querySelector("h1,h2,h3,h4,p,img")) {
      return null;
    }
    return "button";
  }
  return null;
}

function buildElementLabel(
  el: HTMLElement,
  kind: "image" | "text" | "button",
  index: number
): string {
  if (kind === "image") {
    const alt = (el.getAttribute("alt") || "").trim();
    if (alt) return alt.slice(0, 20);
    return `图片 ${index + 1}`;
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
    el.style.zIndex = "";
    el.style.visibility = "";
    el.style.filter = "";
    el.style.animation = "";
    el.style.outline = "";
    delete el.dataset.msMotion;
    delete el.dataset.msApplied;
    return;
  }

  el.dataset.msApplied = "true";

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

  // 4. Font size delta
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
    selectedElementId,
    selectedElementKind,
    selectElement,
    updateElementOverride,
    resetElementOverride,
    setScannedLayers,
    replayCounter,
    showToast,
  } = useWhiteboard();

  const [selectedRect, setSelectedRect] = useState<BoxRect | null>(null);
  const [hoverRect, setHoverRect] = useState<BoxRect | null>(null);
  const [hoverLabel, setHoverLabel] = useState<string>("");
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);

  const overlayContainerRef = useRef<HTMLDivElement | null>(null);
  const lastSelectedRectRef = useRef<BoxRect | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastLayersSigRef = useRef<string>("");
  const lastReplayRef = useRef<number>(replayCounter);
  const overridesRef = useRef(universalOverrides);
  overridesRef.current = universalOverrides;

  const selectedIdRef = useRef(selectedElementId);
  selectedIdRef.current = selectedElementId;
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

  // Clear selection cleanly whenever templateId changes
  useEffect(() => {
    selectElement(null, null, "");
    updateSelectedRectIfChanged(null);
    setHoverRect(null);
    setHoverLabel("");
    setInlineEditingId(null);
  }, [templateId, selectElement, updateSelectedRectIfChanged]);

  // Clear selection on Escape key when not inline editing
  useEffect(() => {
    if (mode !== "edit") return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (inlineEditingRef.current) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (selectedIdRef.current) {
        selectElement(null, null, "");
        updateSelectedRectIfChanged(null);
        setHoverRect(null);
        setHoverLabel("");
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [mode, selectElement, updateSelectedRectIfChanged]);

  // Scan DOM inside canvasRef for editable elements and assign deterministic data-ms-id
  const scanCanvasDom = useCallback(() => {
    const root = canvasRef.current;
    if (!root) return;

    const counters = { image: 0, text: 0, button: 0 };
    const existingIds = new Set<string>();
    const layers: ScannedLayerItem[] = [];

    const candidates = root.querySelectorAll<HTMLElement>(
      "img, h1, h2, h3, h4, p, button, a"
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
      const kind = classifyElement(el);
      if (!kind) return;

      const existingId = el.dataset.msId;
      const rect = el.getBoundingClientRect();
      const isHiddenByOverride = Boolean(
        existingId && overridesRef.current[existingId]?.hidden
      );

      if (!isHiddenByOverride && rect.width < 4 && rect.height < 4) {
        return;
      }

      if (kind !== "image") {
        const text = extractCleanDomText(el).replace(/\s+/g, " ").trim();
        if (!text && !existingId) return;
      }

      let id = existingId;
      if (!id) {
        const prefix = kind === "image" ? "img" : kind === "button" ? "btn" : "text";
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
        item.previewSrc = (el as HTMLImageElement).currentSrc || (el as HTMLImageElement).src;
      } else {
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

      // Drag-to-move setup
      const startX = e.clientX;
      const startY = e.clientY;
      const base = overridesRef.current[id] ?? DEFAULT_UNIVERSAL_OVERRIDE;
      const origDx = base.dx || 0;
      const origDy = base.dy || 0;
      const currentScale = base.scale ?? 1;
      let moved = false;
      let latestDx = origDx;
      let latestDy = origDy;
      let rafId: number | null = null;

      const onWindowMove = (ev: PointerEvent) => {
        const deltaX = ev.clientX - startX;
        const deltaY = ev.clientY - startY;
        if (!moved && Math.hypot(deltaX, deltaY) < 4) return;
        moved = true;
        latestDx = Math.round(origDx + deltaX);
        latestDy = Math.round(origDy + deltaY);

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
      if (!id || kind === "image") return;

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

    root.addEventListener("pointermove", handlePointerMove, true);
    root.addEventListener("pointerleave", handlePointerLeave);
    root.addEventListener("pointerdown", handlePointerDown, true);
    root.addEventListener("dblclick", handleDblClick, true);
    root.addEventListener("click", handleClickCapture, true);

    return () => {
      root.removeEventListener("pointermove", handlePointerMove, true);
      root.removeEventListener("pointerleave", handlePointerLeave);
      root.removeEventListener("pointerdown", handlePointerDown, true);
      root.removeEventListener("dblclick", handleDblClick, true);
      root.removeEventListener("click", handleClickCapture, true);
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

  if (mode !== "edit") {
    return null;
  }

  const activeOverride = selectedElementId
    ? universalOverrides[selectedElementId]
    : undefined;
  const isImageSelected = selectedElementKind === "image";
  const isHidden = Boolean(activeOverride?.hidden);

  // Clamp pill position inside the viewport-clipped center canvas container
  const containerWidth =
    overlayContainerRef.current?.clientWidth ??
    (typeof window !== "undefined"
      ? Math.max(320, window.innerWidth - (window.innerWidth >= 768 ? 492 : 0))
      : 800);
  const pillTop = selectedRect ? Math.max(8, selectedRect.top - 40) : 8;
  const pillLeft = selectedRect
    ? Math.max(
        104,
        Math.min(containerWidth - 104, selectedRect.left + selectedRect.width / 2)
      )
    : 104;

  return (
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

      {/* Tiny 3-Button Quick Action Pill floating above selected element */}
      {selectedRect && selectedElementId && !inlineEditingId && (
        <div
          className="pointer-events-auto absolute flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-[#0C101A]/95 p-1 text-[11px] font-medium text-white shadow-[0_12px_32px_rgba(0,0,0,0.55)] backdrop-blur-md"
          style={{
            top: pillTop,
            left: pillLeft,
          }}
        >
          {isImageSelected ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8] px-2.5 py-1 text-[11px] font-semibold text-[#050811] transition hover:bg-[#7DD3FC]"
            >
              <ImagePlus className="h-3 w-3" />
              <span>换此图</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleQuickEditText}
              className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8] px-2.5 py-1 text-[11px] font-semibold text-[#050811] transition hover:bg-[#7DD3FC]"
            >
              <Type className="h-3 w-3" />
              <span>双击改字</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              updateElementOverride(selectedElementId, { hidden: !isHidden })
            }
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition",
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
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            <span>复位</span>
          </button>
        </div>
      )}
    </div>
  );
}
