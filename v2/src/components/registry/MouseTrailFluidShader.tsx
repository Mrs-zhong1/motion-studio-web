"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface MouseTrailFluidShaderProps {
  /** Primary luminous ribbon color (hex) */
  colorA?: string;
  /** Mid-spectrum harmonic ribbon color (hex) */
  colorB?: string;
  /** Chromatic edge accent color (hex) */
  colorC?: string;
  /** Number of inertial trail segments */
  trailLength?: number;
  /** Additive glow bloom intensity (0.2..1.5) */
  glowIntensity?: number;
  /** External toggle for canvas animation */
  enabled?: boolean;
  /** Container className */
  className?: string;
}

interface TrailNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  const normalized =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = Number.parseInt(normalized, 16);
  if (Number.isNaN(num)) {
    return `rgba(56, 189, 248, ${alpha})`;
  }
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function MouseTrailFluidShader({
  colorA = "#38BDF8",
  colorB = "#818CF8",
  colorC = "#F472B6",
  trailLength = 26,
  glowIntensity = 0.85,
  enabled = true,
  className,
}: MouseTrailFluidShaderProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({
    colorA,
    colorB,
    colorC,
    trailLength,
    glowIntensity,
    enabled,
  });

  propsRef.current = {
    colorA,
    colorB,
    colorC,
    trailLength,
    glowIntensity,
    enabled,
  };

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = Math.max(host.clientWidth, 1);
    let height = Math.max(host.clientHeight, 1);
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let isVisible = true;

    const resize = () => {
      width = Math.max(host.clientWidth, 1);
      height = Math.max(host.clientHeight, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(host);

    const intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.02 }
          )
        : null;
    intersectionObserver?.observe(host);

    // Initialize trail nodes along a gentle starting curve so frame 0 is already alive
    const makeInitialNodes = (count: number): TrailNode[] => {
      const list: TrailNode[] = [];
      for (let i = 0; i < count; i++) {
        const phase = -i * 0.08;
        list.push({
          x: width * (0.5 + Math.sin(phase * 1.4) * 0.24),
          y: height * (0.5 + Math.sin(phase * 2.8) * 0.16),
          vx: 0,
          vy: 0,
        });
      }
      return list;
    };

    let nodes = makeInitialNodes(Math.max(8, Math.min(64, Math.round(trailLength))));
    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      active: false,
      lastMoveTs: 0,
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
      pointer.lastMoveTs = performance.now();
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    host.addEventListener("pointermove", handlePointerMove, { passive: true });
    host.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const drawRibbon = (
      pts: TrailNode[],
      color: string,
      offsetX: number,
      offsetY: number,
      baseWidth: number,
      alphaScale: number
    ) => {
      if (pts.length < 3) return;
      for (let i = 1; i < pts.length - 1; i++) {
        const t = 1 - i / pts.length;
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const p2 = pts[i + 1];

        const mx1 = (p0.x + p1.x) * 0.5 + offsetX * (1 - t * 0.35);
        const my1 = (p0.y + p1.y) * 0.5 + offsetY * (1 - t * 0.35);
        const mx2 = (p1.x + p2.x) * 0.5 + offsetX * (1 - t * 0.35);
        const my2 = (p1.y + p2.y) * 0.5 + offsetY * (1 - t * 0.35);

        const speedBoost = Math.min(Math.hypot(p1.vx, p1.vy) * 0.08, 12);
        const lineWidth = Math.max(1.2, (baseWidth + speedBoost) * Math.pow(t, 1.35));
        const alpha = Math.min(1, Math.pow(t, 1.5) * alphaScale);

        ctx.beginPath();
        ctx.moveTo(mx1, my1);
        ctx.quadraticCurveTo(p1.x + offsetX * (1 - t * 0.35), p1.y + offsetY * (1 - t * 0.35), mx2, my2);
        ctx.strokeStyle = hexToRgba(color, alpha);
        ctx.lineWidth = lineWidth;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
      }
    };

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.max(0.001, Math.min((now - lastTs) / 1000, 0.05));
      lastTs = now;

      const s = propsRef.current;
      if (!s.enabled || !isVisible || document.visibilityState === "hidden") return;

      const targetCount = Math.max(8, Math.min(64, Math.round(s.trailLength)));
      if (nodes.length !== targetCount) {
        const tail = nodes[nodes.length - 1] ?? { x: width * 0.5, y: height * 0.5, vx: 0, vy: 0 };
        while (nodes.length < targetCount) {
          nodes.push({ ...tail });
        }
        if (nodes.length > targetCount) {
          nodes = nodes.slice(0, targetCount);
        }
      }

      elapsed += prefersReduced ? dt * 0.15 : dt;

      // Auto-orbit Lissajous idle motion when pointer is still for >1.4s or outside
      const idle = !pointer.active || now - pointer.lastMoveTs > 1400;
      const orbitX =
        width * (0.5 + Math.sin(elapsed * 1.15) * 0.27 + Math.cos(elapsed * 0.53) * 0.08);
      const orbitY =
        height * (0.5 + Math.sin(elapsed * 2.1) * 0.18 + Math.cos(elapsed * 0.87) * 0.09);

      const targetX = idle ? orbitX : pointer.x;
      const targetY = idle ? orbitY : pointer.y;

      // Inertial spring follow for the lead node
      const head = nodes[0];
      const spring = 1 - Math.exp(-16 * dt);
      const prevX = head.x;
      const prevY = head.y;
      head.x += (targetX - head.x) * spring;
      head.y += (targetY - head.y) * spring;
      head.vx = (head.x - prevX) / dt;
      head.vy = (head.y - prevY) / dt;

      // Propagate smooth velocity-coupled chain down the ribbon
      const followRate = 1 - Math.exp(-26 * dt);
      for (let i = 1; i < nodes.length; i++) {
        const prev = nodes[i - 1];
        const curr = nodes[i];
        const oldX = curr.x;
        const oldY = curr.y;
        curr.x += (prev.x - curr.x) * followRate;
        curr.y += (prev.y - curr.y) * followRate;
        curr.vx = (curr.x - oldX) / dt;
        curr.vy = (curr.y - oldY) / dt;
      }

      // Deep obsidian backdrop
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#06080F";
      ctx.fillRect(0, 0, width, height);

      // Soft ambient backdrop aura anchored to the lead node
      const auraRadius = Math.max(width, height) * 0.42;
      const bgGrad = ctx.createRadialGradient(
        head.x,
        head.y,
        0,
        head.x,
        head.y,
        auraRadius
      );
      bgGrad.addColorStop(0, hexToRgba(s.colorB, 0.18 * s.glowIntensity));
      bgGrad.addColorStop(0.45, hexToRgba(s.colorA, 0.08 * s.glowIntensity));
      bgGrad.addColorStop(1, "rgba(6, 8, 15, 0)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Additive luminous fluid ribbons with velocity-based chromatic separation
      ctx.globalCompositeOperation = "lighter";
      const glow = Math.max(0.2, Math.min(1.6, s.glowIntensity));
      const headSpeed = Math.min(Math.hypot(head.vx, head.vy) * 0.012, 16);
      const perpAngle = Math.atan2(head.vy, head.vx) + Math.PI * 0.5;
      const spreadX = Math.cos(perpAngle) * (4 + headSpeed * 0.65);
      const spreadY = Math.sin(perpAngle) * (4 + headSpeed * 0.65);

      // Outer atmospheric bloom pass
      drawRibbon(nodes, s.colorB, 0, 0, 34 * glow, 0.16 * glow);
      drawRibbon(nodes, s.colorA, -spreadX, -spreadY, 22 * glow, 0.24 * glow);
      drawRibbon(nodes, s.colorC, spreadX, spreadY, 20 * glow, 0.22 * glow);

      // Crisp luminous core passes
      drawRibbon(nodes, s.colorA, -spreadX * 0.45, -spreadY * 0.45, 10, 0.65 * glow);
      drawRibbon(nodes, s.colorB, 0, 0, 8, 0.72 * glow);
      drawRibbon(nodes, s.colorC, spreadX * 0.45, spreadY * 0.45, 7, 0.6 * glow);
      drawRibbon(nodes, "#FFFFFF", 0, 0, 3.2, 0.78 * glow);

      // Luminous head orb
      const headGlow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 38 * glow);
      headGlow.addColorStop(0, hexToRgba("#FFFFFF", Math.min(1, 0.85 * glow)));
      headGlow.addColorStop(0.35, hexToRgba(s.colorA, Math.min(1, 0.52 * glow)));
      headGlow.addColorStop(0.7, hexToRgba(s.colorC, Math.min(1, 0.22 * glow)));
      headGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = headGlow;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 38 * glow, 0, Math.PI * 2);
      ctx.fill();
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      host.removeEventListener("pointermove", handlePointerMove);
      host.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [trailLength]);

  return (
    <div
      ref={hostRef}
      className={cn(
        "relative h-full min-h-[360px] w-full overflow-hidden rounded-2xl bg-[#06080F]",
        className
      )}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
