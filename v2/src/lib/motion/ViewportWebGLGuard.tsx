"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { WebGLGuardState } from "./types";

export interface ViewportWebGLGuardProps {
  /**
   * Render-prop receiving live viewport visibility, safe DPR, and WebGL eligibility,
   * or standard ReactNode children (mounted only when eligible).
   */
  children: React.ReactNode | ((state: WebGLGuardState) => React.ReactNode);
  /** Static fallback rendered when WebGL is disabled, unsupported, or reduced-motion is active */
  fallback?: React.ReactNode;
  /** External master toggle (e.g. from LightCustomizerDrawer). Default: true */
  enabled?: boolean;
  /** IntersectionObserver rootMargin to pre-warm slightly before entering viewport */
  rootMargin?: string;
  /** IntersectionObserver threshold */
  threshold?: number;
  /** Max device pixel ratio on desktop. Default: 2 */
  maxDesktopDpr?: number;
  /** Max device pixel ratio on mobile (strictly capped <= 1.5). Default: 1.5 */
  maxMobileDpr?: number;
  /** If true, unmounts children completely when offscreen instead of keeping them mounted with isVisible=false */
  unmountWhenHidden?: boolean;
  /** Container className */
  className?: string;
}

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    if (!gl) return false;
    const loseExt = (gl as WebGLRenderingContext).getExtension(
      "WEBGL_lose_context"
    );
    loseExt?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Viewport-aware WebGL lifecycle guard.
 * - Uses IntersectionObserver + document.visibilitychange to pause offscreen RAF loops
 * - Caps mobile DPR to <= 1.5 to prevent thermal throttling and frame drops
 * - Degrades gracefully to a static fallback on prefers-reduced-motion or missing WebGL
 */
export function ViewportWebGLGuard({
  children,
  fallback,
  enabled = true,
  rootMargin = "150px 0px",
  threshold = 0.01,
  maxDesktopDpr = 2,
  maxMobileDpr = 1.5,
  unmountWhenHidden = false,
  className,
}: ViewportWebGLGuardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [inViewport, setInViewport] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [dpr, setDpr] = useState(1);
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    setMounted(true);
    setWebglSupported(detectWebGLSupport());

    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarseMq = window.matchMedia("(pointer: coarse)");

    const updateEnv = () => {
      const mobile = window.innerWidth < 768 || coarseMq.matches;
      const rawDpr = window.devicePixelRatio || 1;
      const safeMobileCap = Math.min(maxMobileDpr, 1.5);
      const nextDpr = mobile
        ? Math.min(rawDpr, safeMobileCap)
        : Math.min(rawDpr, maxDesktopDpr);

      setIsReducedMotion(motionMq.matches);
      setIsMobile(mobile);
      setDpr(Number(nextDpr.toFixed(2)));
    };

    const handleVisibility = () => {
      setTabVisible(document.visibilityState !== "hidden");
    };

    updateEnv();
    handleVisibility();

    motionMq.addEventListener("change", updateEnv);
    coarseMq.addEventListener("change", updateEnv);
    window.addEventListener("resize", updateEnv, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      motionMq.removeEventListener("change", updateEnv);
      coarseMq.removeEventListener("change", updateEnv);
      window.removeEventListener("resize", updateEnv);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [maxDesktopDpr, maxMobileDpr]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInViewport(entry.isIntersecting);
        }
      },
      { rootMargin, threshold }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [rootMargin, threshold]);

  const isVisible = inViewport && tabVisible;
  const shouldRenderWebGL =
    mounted && enabled && webglSupported && !isReducedMotion;

  const state: WebGLGuardState = {
    isVisible: shouldRenderWebGL && isVisible,
    shouldRenderWebGL,
    dpr,
    isReducedMotion,
    isMobile,
    webglSupported,
  };

  const defaultFallback = (
    <div
      aria-hidden="true"
      className="h-full w-full bg-[radial-gradient(ellipse_at_top_right,rgba(56,189,248,0.18),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(244,114,182,0.14),transparent_60%)]"
    />
  );

  return (
    <div ref={containerRef} className={cn("relative overflow-hidden", className)}>
      {!shouldRenderWebGL ? (
        fallback ?? defaultFallback
      ) : unmountWhenHidden && !isVisible ? (
        fallback ?? defaultFallback
      ) : typeof children === "function" ? (
        children(state)
      ) : (
        children
      )}
    </div>
  );
}
