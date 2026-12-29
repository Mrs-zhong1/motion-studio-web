"use client";

import React, { useEffect, useRef } from "react";
import { Color, Mesh, Program, Renderer, Triangle } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface LiquidGlassGridProps {
  /** Primary chromatic refraction tint (hex) */
  color?: string;
  /** Ambient ripple speed multiplier */
  speed?: number;
  /** Refraction & liquid lens distortion strength */
  distortion?: number;
  /** Grid density scale */
  gridScale?: number;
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
uniform float uMouseEnergy;
uniform vec3 uColor;
uniform float uDistortion;
uniform float uGridScale;

varying vec2 vUv;

float glassGridPattern(vec2 p, float scale) {
  vec2 scaled = p * scale;
  vec2 f = abs(fract(scaled - 0.5) - 0.5);
  float lineX = smoothstep(0.045, 0.0, f.x);
  float lineY = smoothstep(0.045, 0.0, f.y);
  float major = max(lineX, lineY);

  // Subtle intersection node glint
  float node = smoothstep(0.11, 0.0, length(f));
  return clamp(major * 0.72 + node * 0.55, 0.0, 1.0);
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 mouse = (uMouse - 0.5) * vec2(aspect, 1.0);

  vec2 delta = p - mouse;
  float dist = length(delta);

  // Interactive cursor ripple + ambient glass wave
  float ripple = sin(dist * 18.0 - uTime * 3.8) * exp(-dist * 3.2);
  float cursorLens = exp(-dist * 4.0) * (0.35 + uMouseEnergy * 0.85);
  vec2 dir = dist > 0.0001 ? delta / dist : vec2(0.0);

  vec2 ambientWave = vec2(
    sin(p.y * 4.5 + uTime * 0.9),
    cos(p.x * 4.5 - uTime * 0.85)
  ) * 0.025;

  vec2 offset = (dir * (ripple * 0.075 + cursorLens * 0.09) + ambientWave) * uDistortion;

  // Chromatic dispersion across R, G, B refraction channels
  float chroma = 0.014 * uDistortion * (0.4 + cursorLens * 1.4);
  float gR = glassGridPattern(p + offset + dir * chroma, uGridScale);
  float gG = glassGridPattern(p + offset, uGridScale);
  float gB = glassGridPattern(p + offset - dir * chroma, uGridScale);

  vec3 base = vec3(0.028, 0.035, 0.055);

  // Subtle frosted glass bevel gradient per cell
  vec2 cellUv = fract((p + offset) * uGridScale);
  float bevel = smoothstep(0.0, 0.22, cellUv.x) * smoothstep(0.0, 0.22, cellUv.y) * 0.05;

  // Chromatic glass shimmer
  vec3 prism = vec3(gR, gG, gB);
  vec3 tint = mix(vec3(0.75, 0.88, 1.0), uColor, 0.72);
  vec3 shimmer = prism * tint;

  // Specular caustic halo around cursor
  float specular = exp(-dist * 3.6) * (0.28 + 0.35 * sin(dist * 12.0 - uTime * 2.5));
  vec3 halo = uColor * max(specular, 0.0) * (0.55 + uMouseEnergy * 0.7);

  vec3 col = base + vec3(bevel) + shimmer * 0.78 + halo;

  // Soft edge fade
  float vignette = 1.0 - smoothstep(0.55, 1.45, length(p));
  col *= mix(0.65, 1.08, vignette);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

interface LiquidGlassCanvasProps {
  color: string;
  speed: number;
  distortion: number;
  gridScale: number;
  isVisible: boolean;
  dpr: number;
}

function LiquidGlassCanvas({
  color,
  speed,
  distortion,
  gridScale,
  isVisible,
  dpr,
}: LiquidGlassCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    color,
    speed,
    distortion,
    gridScale,
    isVisible,
  });

  stateRef.current = {
    color,
    speed,
    distortion,
    gridScale,
    isVisible,
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: Renderer | null = null;
    try {
      renderer = new Renderer({
        dpr,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const gl = renderer.gl;
    gl.clearColor(0.028, 0.035, 0.055, 1);
    const canvas = gl.canvas as HTMLCanvasElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    host.appendChild(canvas);

    const geometry = new Triangle(gl);
    const initColor = new Color(stateRef.current.color);

    const program = new Program(gl, {
      vertex: VERTEX_SHADER,
      fragment: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: [host.clientWidth || 1, host.clientHeight || 1] },
        uMouse: { value: [0.5, 0.5] },
        uMouseEnergy: { value: 0 },
        uColor: { value: [initColor.r, initColor.g, initColor.b] },
        uDistortion: { value: stateRef.current.distortion },
        uGridScale: { value: stateRef.current.gridScale },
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
    let mouseEnergy = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetMouse.x = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
      targetMouse.y = Math.min(
        Math.max(1 - (e.clientY - rect.top) / rect.height, 0),
        1
      );
      mouseEnergy = 1;
    };

    const handlePointerLeave = () => {
      targetMouse.x = 0.5;
      targetMouse.y = 0.5;
    };

    host.addEventListener("pointermove", handlePointerMove, { passive: true });
    host.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let lastColor = stateRef.current.color;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.max(0, Math.min((now - lastTs) / 1000, 0.05));
      lastTs = now;

      const s = stateRef.current;
      if (!s.isVisible) return;

      elapsed += dt * s.speed;
      mouseEnergy = Math.max(0, mouseEnergy - dt * 1.4);

      if (s.color !== lastColor) {
        lastColor = s.color;
        const next = new Color(s.color);
        program.uniforms.uColor.value = [next.r, next.g, next.b];
      }

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.1;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.1;

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uMouse.value = [currentMouse.x, currentMouse.y];
      program.uniforms.uMouseEnergy.value = mouseEnergy;
      program.uniforms.uDistortion.value = s.distortion;
      program.uniforms.uGridScale.value = s.gridScale;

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
  }, [dpr]);

  return <div ref={hostRef} className="h-full w-full" />;
}

export function LiquidGlassGrid({
  color = "#38BDF8",
  speed = 1,
  distortion = 0.45,
  gridScale = 12,
  enabled = true,
  className,
}: LiquidGlassGridProps) {
  const cellPx = Math.max(20, Math.round(420 / Math.max(gridScale, 4)));

  const fallback = (
    <div
      aria-hidden="true"
      className="h-full w-full"
      style={{
        backgroundColor: "#080B14",
        backgroundImage: `radial-gradient(circle at 50% 45%, ${color}2e, transparent 60%), linear-gradient(to right, ${color}24 1px, transparent 1px), linear-gradient(to bottom, ${color}24 1px, transparent 1px)`,
        backgroundSize: `100% 100%, ${cellPx}px ${cellPx}px, ${cellPx}px ${cellPx}px`,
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
        <LiquidGlassCanvas
          color={color}
          speed={speed}
          distortion={distortion}
          gridScale={gridScale}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
