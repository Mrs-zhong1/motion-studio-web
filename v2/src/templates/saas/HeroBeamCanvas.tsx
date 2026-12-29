"use client";

import React, { useEffect, useRef } from "react";
import { ViewportWebGLGuard } from "@/lib/motion";
import { hexToRgbString } from "./config";

interface HeroBeamCanvasProps {
  accentColor: string;
  motionSpeed: number;
  enabled: boolean;
}

interface InnerCanvasProps {
  accentRgb: string;
  motionSpeed: number;
  isVisible: boolean;
  dpr: number;
}

function ArchitecturalGridRenderer({
  accentRgb,
  motionSpeed,
  isVisible,
  dpr,
}: InnerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let startTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const drawFrame = (now: number) => {
      if (width <= 0 || height <= 0) {
        if (isVisible) rafId = window.requestAnimationFrame(drawFrame);
        return;
      }

      const speed = Math.max(0.25, Math.min(motionSpeed, 3));
      const elapsedSec = Number.isFinite(now) ? Math.max(0, (now - startTime) / 1000) : 0;
      const t = elapsedSec * speed;

      ctx.clearRect(0, 0, width, height);

      // 1. Soft architectural top radial spotlight
      const spotX = width * 0.5 + Math.sin(t * 0.35) * Math.min(80, width * 0.08);
      const spotY = height * 0.12;
      const spotRadius = Math.max(width * 0.62, 420);
      const spotGrad = ctx.createRadialGradient(
        spotX,
        spotY,
        0,
        spotX,
        spotY,
        spotRadius
      );
      spotGrad.addColorStop(0, `rgba(${accentRgb}, 0.16)`);
      spotGrad.addColorStop(0.38, `rgba(${accentRgb}, 0.05)`);
      spotGrad.addColorStop(1, "rgba(9, 10, 15, 0)");
      ctx.fillStyle = spotGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Perspective horizon architectural grid
      const horizonY = height * 0.44;
      const vanishX = width * 0.5;
      const numVerticals = width < 640 ? 10 : 18;
      const spread = width * 1.45;

      ctx.save();
      ctx.lineWidth = 1;

      // Vertical perspective rays
      for (let i = -numVerticals / 2; i <= numVerticals / 2; i++) {
        const ratio = i / (numVerticals / 2);
        const bottomX = vanishX + ratio * spread;
        const alpha = Math.max(0.02, 0.085 - Math.abs(ratio) * 0.06);
        const grad = ctx.createLinearGradient(vanishX, horizonY, bottomX, height);
        grad.addColorStop(0, `rgba(${accentRgb}, 0)`);
        grad.addColorStop(0.25, `rgba(255, 255, 255, ${alpha})`);
        grad.addColorStop(1, `rgba(255, 255, 255, ${alpha * 0.2})`);
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(vanishX + ratio * (width * 0.14), horizonY);
        ctx.lineTo(bottomX, height);
        ctx.stroke();
      }

      // Scrolling horizontal depth lines
      const numHorizontals = 12;
      const phase = ((t * 0.22) % 1 + 1) % 1;
      for (let i = 0; i < numHorizontals; i++) {
        const p = Math.max(0, (i + phase) / numHorizontals);
        const depth = Math.pow(p, 2.15);
        const y = horizonY + depth * (height - horizonY);
        const alpha = Math.sin(p * Math.PI) * 0.1;
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(4)})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // 3. Sweeping luminous accent horizon beam
      const beamProgress = ((t * 0.18) % 1 + 1) % 1;
      const beamY = horizonY + Math.pow(beamProgress, 1.9) * (height - horizonY);
      const beamAlpha = Math.sin(beamProgress * Math.PI) * 0.32;
      const beamGrad = ctx.createLinearGradient(0, beamY, width, beamY);
      beamGrad.addColorStop(0, `rgba(${accentRgb}, 0)`);
      beamGrad.addColorStop(0.25, `rgba(${accentRgb}, ${beamAlpha * 0.45})`);
      beamGrad.addColorStop(0.5, `rgba(${accentRgb}, ${beamAlpha})`);
      beamGrad.addColorStop(0.75, `rgba(${accentRgb}, ${beamAlpha * 0.45})`);
      beamGrad.addColorStop(1, `rgba(${accentRgb}, 0)`);

      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, beamY);
      ctx.lineTo(width, beamY);
      ctx.stroke();

      // Subtle horizon hairline
      const horizonGrad = ctx.createLinearGradient(0, horizonY, width, horizonY);
      horizonGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
      horizonGrad.addColorStop(0.5, `rgba(${accentRgb}, 0.24)`);
      horizonGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.strokeStyle = horizonGrad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(width, horizonY);
      ctx.stroke();

      ctx.restore();

      if (isVisible) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    if (isVisible) {
      startTime = performance.now();
      rafId = window.requestAnimationFrame(drawFrame);
    } else {
      drawFrame(performance.now());
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [accentRgb, motionSpeed, isVisible, dpr]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="h-full w-full block pointer-events-none"
    />
  );
}

/**
 * Viewport-guarded architectural perspective grid + volumetric spotlight canvas.
 * Degrades cleanly to a static CSS architectural grid when WebGL/canvas effects
 * are disabled or prefers-reduced-motion is active.
 */
export function HeroBeamCanvas({
  accentColor,
  motionSpeed,
  enabled,
}: HeroBeamCanvasProps) {
  const accentRgb = hexToRgbString(accentColor);

  const staticFallback = (
    <div
      aria-hidden="true"
      className="h-full w-full relative overflow-hidden"
      style={{
        backgroundImage: `radial-gradient(ellipse 68% 45% at 50% 8%, rgba(${accentRgb}, 0.16), transparent 72%), linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)`,
        backgroundSize: "100% 100%, 48px 48px, 48px 48px",
        maskImage:
          "radial-gradient(ellipse 90% 80% at 50% 25%, black 35%, transparent 100%)",
      }}
    />
  );

  return (
    <ViewportWebGLGuard
      enabled={enabled}
      fallback={staticFallback}
      className="absolute inset-0 pointer-events-none"
    >
      {(state) => (
        <ArchitecturalGridRenderer
          accentRgb={accentRgb}
          motionSpeed={motionSpeed}
          isVisible={state.isVisible}
          dpr={state.dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
