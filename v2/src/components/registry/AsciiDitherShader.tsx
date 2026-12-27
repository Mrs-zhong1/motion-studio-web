"use client";

import React, { useEffect, useRef } from "react";
import { Color, Mesh, Program, Renderer, Triangle } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface AsciiDitherShaderProps {
  /** Deep background matrix color (hex) */
  colorA?: string;
  /** Luminous halftone dot & glyph color (hex) */
  colorB?: string;
  /** Logical pixel size of each halftone matrix cell */
  cellSize?: number;
  /** Luminance field animation speed multiplier */
  speed?: number;
  /** External toggle for WebGL rendering */
  enabled?: boolean;
  /** Container className */
  className?: string;
}

const VERTEX_SHADER = /* glsl */ `
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uMouseActive;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uCellSize;

varying vec2 vUv;

// WebGL1-safe 4x4 Bayer ordered dithering threshold in [0, 1)
float bayer4(vec2 cellIdx) {
  vec2 c = mod(floor(cellIdx), 4.0);
  float x = c.x;
  float y = c.y;

  float row0 = (x < 0.5) ? 0.0 : (x < 1.5) ? 8.0 : (x < 2.5) ? 2.0 : 10.0;
  float row1 = (x < 0.5) ? 12.0 : (x < 1.5) ? 4.0 : (x < 2.5) ? 14.0 : 6.0;
  float row2 = (x < 0.5) ? 3.0 : (x < 1.5) ? 11.0 : (x < 2.5) ? 1.0 : 9.0;
  float row3 = (x < 0.5) ? 15.0 : (x < 1.5) ? 7.0 : (x < 2.5) ? 13.0 : 5.0;

  float val = (y < 0.5) ? row0 : (y < 1.5) ? row1 : (y < 2.5) ? row2 : row3;
  return (val + 0.5) / 16.0;
}

// Organic flowing luminance field
float luminanceField(vec2 uv, float t, vec2 mouse, float mouseActive) {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (mouse - 0.5) * vec2(aspect, 1.0);

  // Domain-warped flowing waves
  float w1 = sin(p.x * 3.1 + t * 0.9 + cos(p.y * 2.4 - t * 0.65));
  float w2 = cos(p.y * 3.4 - t * 0.75 + sin(p.x * 2.7 + t * 0.55));
  float w3 = sin((p.x * 2.1 - p.y * 2.3) + (w1 + w2) * 0.65 - t * 0.8);

  float field = 0.44 + 0.24 * w1 + 0.20 * w2 + 0.16 * w3;

  // Drifting ambient pulse center
  vec2 pulseCenter = vec2(sin(t * 0.48) * 0.36 * aspect, cos(t * 0.37) * 0.24);
  float pulseDist = length(p - pulseCenter);
  field += exp(-pulseDist * pulseDist * 3.2) * 0.34;

  // Interactive mouse ripple glow
  float mDist = length(p - m);
  float ripple = sin(mDist * 16.0 - t * 5.2) * exp(-mDist * 3.4) * 0.28;
  float glow = exp(-mDist * mDist * 5.0) * 0.55;
  field += (ripple + glow) * (0.25 + 0.75 * mouseActive);

  // Edge falloff
  float radial = 1.0 - smoothstep(0.45, 1.25, length(p));
  return clamp(field * mix(0.68, 1.05, radial), 0.0, 1.0);
}

void main() {
  float cellPx = max(uCellSize, 3.0);
  vec2 gridCount = max(uResolution / cellPx, vec2(4.0));
  vec2 cellPos = vUv * gridCount;
  vec2 cellIdx = floor(cellPos);
  vec2 cellLocal = fract(cellPos) - 0.5;

  // Sample field at cell center for crisp quantized matrix feel
  vec2 cellCenterUv = (cellIdx + 0.5) / gridCount;
  float lum = luminanceField(cellCenterUv, uTime, uMouse, uMouseActive);

  // Ordered Bayer dither quantization
  float threshold = bayer4(cellIdx);
  float dithered = step(threshold, lum);

  // Halftone dot & geometric glyph shaping inside each cell
  float distCircle = length(cellLocal);
  float distBox = max(abs(cellLocal.x), abs(cellLocal.y));
  float distCross = min(abs(cellLocal.x), abs(cellLocal.y));

  float dotRadius = mix(0.11, 0.44, lum);
  float dotMask = 1.0 - smoothstep(dotRadius - 0.06, dotRadius + 0.05, distCircle);

  // High-luminance cells morph into crisp crosshair / square halftone glyphs
  float crossMask = (1.0 - smoothstep(0.08, 0.14, distCross)) * (1.0 - smoothstep(0.36, 0.42, distBox));
  float blockMask = 1.0 - smoothstep(0.34, 0.42, distBox);

  float glyph = dotMask;
  if (lum > 0.62) {
    glyph = max(dotMask, crossMask * 0.88);
  }
  if (lum > 0.80) {
    glyph = max(glyph, blockMask * 0.92);
  }

  // Blend ordered dither with halftone glyph density
  float intensity = clamp(glyph * (0.35 + 0.65 * dithered) * (0.28 + 0.95 * lum), 0.0, 1.0);

  // Subtle background matrix grid lines
  float gridLine = smoothstep(0.45, 0.5, distBox) * 0.06;

  // Color composition with luminous core lift on brightest cells
  vec3 peakTint = mix(uColorB, vec3(1.0, 1.0, 1.0), 0.45);
  vec3 fgCol = mix(uColorB, peakTint, smoothstep(0.68, 0.96, lum));
  vec3 col = mix(uColorA, fgCol, intensity);
  col += uColorB * gridLine;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

interface AsciiDitherCanvasProps {
  colorA: string;
  colorB: string;
  cellSize: number;
  speed: number;
  isVisible: boolean;
  dpr: number;
}

function AsciiDitherCanvas({
  colorA,
  colorB,
  cellSize,
  speed,
  isVisible,
  dpr,
}: AsciiDitherCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const safeDpr = Math.min(dpr, 1.5);
  const stateRef = useRef({
    colorA,
    colorB,
    cellSize,
    speed,
    isVisible,
  });

  stateRef.current = {
    colorA,
    colorB,
    cellSize,
    speed,
    isVisible,
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: Renderer | null = null;
    try {
      renderer = new Renderer({
        dpr: safeDpr,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const gl = renderer.gl;
    const initA = new Color(stateRef.current.colorA);
    const initB = new Color(stateRef.current.colorB);
    gl.clearColor(initA.r, initA.g, initA.b, 1);

    const canvas = gl.canvas as HTMLCanvasElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    host.appendChild(canvas);

    const geometry = new Triangle(gl);
    const program = new Program(gl, {
      vertex: VERTEX_SHADER,
      fragment: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: [host.clientWidth || 1, host.clientHeight || 1] },
        uMouse: { value: [0.5, 0.5] },
        uMouseActive: { value: 0 },
        uColorA: { value: [initA.r, initA.g, initA.b] },
        uColorB: { value: [initB.r, initB.g, initB.b] },
        uCellSize: { value: stateRef.current.cellSize },
      },
      transparent: false,
      depthTest: false,
      depthWrite: false,
    });

    if (!program.uniformLocations) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      if (canvas.parentNode === host) {
        host.removeChild(canvas);
      }
      return;
    }

    const mesh = new Mesh(gl, { geometry, program });

    const resize = () => {
      if (!host || !renderer) return;
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      renderer.setSize(width, height);
      program.uniforms.uResolution.value = [width, height];
    };

    resize();
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(host);

    const targetMouse = { x: 0.5, y: 0.5 };
    const currentMouse = { x: 0.5, y: 0.5 };
    let targetActive = 0;
    let currentActive = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetMouse.x = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
      targetMouse.y = Math.min(
        Math.max(1 - (e.clientY - rect.top) / rect.height, 0),
        1
      );
      targetActive = 1;
    };

    const handlePointerLeave = () => {
      targetActive = 0;
    };

    host.addEventListener("pointermove", handlePointerMove, { passive: true });
    host.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let lastA = stateRef.current.colorA;
    let lastB = stateRef.current.colorB;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.max(0, Math.min((now - lastTs) / 1000, 0.05));
      lastTs = now;

      const s = stateRef.current;
      if (!s.isVisible) return;

      elapsed += dt * s.speed;

      if (s.colorA !== lastA) {
        lastA = s.colorA;
        const next = new Color(s.colorA);
        program.uniforms.uColorA.value = [next.r, next.g, next.b];
      }
      if (s.colorB !== lastB) {
        lastB = s.colorB;
        const next = new Color(s.colorB);
        program.uniforms.uColorB.value = [next.r, next.g, next.b];
      }

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.1;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.1;
      currentActive += (targetActive - currentActive) * 0.08;

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uMouse.value = [currentMouse.x, currentMouse.y];
      program.uniforms.uMouseActive.value = currentActive;
      program.uniforms.uCellSize.value = s.cellSize;

      renderer?.render({ scene: mesh });
    };

    renderer.render({ scene: mesh });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      host.removeEventListener("pointermove", handlePointerMove);
      host.removeEventListener("pointerleave", handlePointerLeave);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      if (canvas.parentNode === host) {
        host.removeChild(canvas);
      }
    };
  }, [safeDpr]);

  return <div ref={hostRef} className="h-full w-full" />;
}

export function AsciiDitherShader({
  colorA = "#080B12",
  colorB = "#38BDF8",
  cellSize = 8,
  speed = 0.7,
  enabled = true,
  className,
}: AsciiDitherShaderProps) {
  const safeCell = Math.max(4, Math.round(cellSize));
  const fallback = (
    <div
      aria-hidden="true"
      className="h-full w-full"
      style={{
        backgroundColor: colorA,
        backgroundImage: `radial-gradient(${colorB}55 1.25px, transparent 1.25px), radial-gradient(circle at 50% 45%, ${colorB}28, transparent 62%)`,
        backgroundSize: `${safeCell}px ${safeCell}px, 100% 100%`,
      }}
    />
  );

  return (
    <ViewportWebGLGuard
      enabled={enabled}
      fallback={fallback}
      className={cn("h-full min-h-[360px] w-full rounded-2xl", className)}
    >
      {({ isVisible, dpr }) => (
        <AsciiDitherCanvas
          colorA={colorA}
          colorB={colorB}
          cellSize={cellSize}
          speed={speed}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
