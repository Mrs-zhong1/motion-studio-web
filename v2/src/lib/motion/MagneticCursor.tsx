"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface MagneticCursorProps {
  /** Accent ring color when hovering interactive elements */
  accentColor?: string;
}

/**
 * Global semantic magnetic cursor (dot + ring).
 * - Morphs into a labeled pill/circle when hovering elements with `data-cursor-label` (e.g. "查看项目")
 * - Expands softly over interactive elements (`a`, `button`, `[data-cursor-magnetic]`)
 * - Automatically disabled on touch / coarse-pointer devices and when prefers-reduced-motion is active
 */
export function MagneticCursor({
  accentColor = "var(--ms-accent, #38BDF8)",
}: MagneticCursorProps) {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState<string>("");
  const [isInteractive, setIsInteractive] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const targetPos = useRef({ x: -100, y: -100 });
  const dotPos = useRef({ x: -100, y: -100 });
  const ringPos = useRef({ x: -100, y: -100 });
  const visibleRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const finePointerMq = window.matchMedia("(pointer: fine)");
    const hoverMq = window.matchMedia("(hover: hover)");
    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateEnabled = () => {
      const hasTouchOnly =
        !finePointerMq.matches ||
        !hoverMq.matches ||
        (navigator.maxTouchPoints > 0 && window.innerWidth < 768);
      setEnabled(!hasTouchOnly && !reducedMq.matches);
    };

    updateEnabled();
    finePointerMq.addEventListener("change", updateEnabled);
    hoverMq.addEventListener("change", updateEnabled);
    reducedMq.addEventListener("change", updateEnabled);

    return () => {
      finePointerMq.removeEventListener("change", updateEnabled);
      hoverMq.removeEventListener("change", updateEnabled);
      reducedMq.removeEventListener("change", updateEnabled);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let rafId = 0;

    const animate = () => {
      dotPos.current.x += (targetPos.current.x - dotPos.current.x) * 0.45;
      dotPos.current.y += (targetPos.current.y - dotPos.current.y) * 0.45;

      ringPos.current.x += (targetPos.current.x - ringPos.current.x) * 0.16;
      ringPos.current.y += (targetPos.current.y - ringPos.current.y) * 0.16;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${dotPos.current.x}px, ${dotPos.current.y}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringPos.current.x}px, ${ringPos.current.y}px, 0) translate(-50%, -50%)`;
      }

      rafId = window.requestAnimationFrame(animate);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        setEnabled(false);
        return;
      }

      targetPos.current.x = e.clientX;
      targetPos.current.y = e.clientY;

      if (!visibleRef.current) {
        dotPos.current.x = e.clientX;
        dotPos.current.y = e.clientY;
        ringPos.current.x = e.clientX;
        ringPos.current.y = e.clientY;
      }

      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (target.closest("[data-cursor-hide]")) {
        visibleRef.current = false;
        setVisible(false);
        return;
      }

      if (!visibleRef.current) {
        visibleRef.current = true;
        setVisible(true);
      }

      const labelEl = target.closest<HTMLElement>("[data-cursor-label]");
      const nextLabel = labelEl?.getAttribute("data-cursor-label")?.trim() ?? "";
      setLabel(nextLabel);

      if (nextLabel) {
        setIsInteractive(true);
        return;
      }

      const interactiveEl = target.closest(
        'a, button, [role="button"], input[type="range"], [data-cursor-magnetic]'
      );
      setIsInteractive(Boolean(interactiveEl));
    };

    const handlePointerDown = () => setIsPressed(true);
    const handlePointerUp = () => setIsPressed(false);
    const handlePointerLeave = () => {
      visibleRef.current = false;
      setVisible(false);
      setLabel("");
      setIsInteractive(false);
      setIsPressed(false);
    };

    rafId = window.requestAnimationFrame(animate);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      document.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const hasLabel = label.length > 0;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
    >
      {/* Outer semantic ring / pill */}
      <div
        ref={ringRef}
        style={{
          borderColor: hasLabel
            ? "rgba(255, 255, 255, 0.22)"
            : isInteractive
              ? accentColor
              : "rgba(255, 255, 255, 0.45)",
        }}
        className={cn(
          "fixed left-0 top-0 flex items-center justify-center rounded-full border transition-[width,height,background-color,opacity,border-color] duration-200 ease-out will-change-transform",
          !visible && "opacity-0",
          visible && "opacity-100",
          hasLabel
            ? "h-[78px] min-w-[78px] px-4 bg-neutral-950/90 text-white shadow-[0_12px_32px_rgba(0,0,0,0.35)] backdrop-blur-md"
            : isInteractive
              ? "h-11 w-11 bg-white/[0.06] mix-blend-difference"
              : "h-7 w-7 bg-transparent mix-blend-difference",
          isPressed && !hasLabel && "h-5 w-5"
        )}
      >
        {hasLabel ? (
          <span className="whitespace-nowrap text-[11px] font-medium tracking-[0.08em] text-white">
            {label}
          </span>
        ) : null}
      </div>

      {/* Crisp center dot */}
      <div
        ref={dotRef}
        className={cn(
          "fixed left-0 top-0 h-1.5 w-1.5 rounded-full bg-white mix-blend-difference transition-opacity duration-150 will-change-transform",
          !visible || hasLabel ? "opacity-0" : "opacity-100"
        )}
      />
    </div>
  );
}
