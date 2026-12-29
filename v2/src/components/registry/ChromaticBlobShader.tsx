"use client";

import React, { useEffect, useRef } from "react";
import { Color, Mesh, Program, Renderer, Triangle } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ChromaticBlobShaderProps {
  /** Primary iridescent blob hue (hex) */
  colorPrimary?: string;
  /** Secondary warm/magenta blob hue (hex) */
  colorSecondary?: string;
  /** Tertiary cyan/highlight accent hue (hex) */
  colorAccent?: string;
  /** Organic motion speed multiplier */
  speed?: number;
  /** Chromatic RGB dispersion intensity */
  dispersion?: number;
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
uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;
uniform vec3 uColorAccent;
uniform float uDispersion;

varying vec2 vUv;

float blobField(vec2 p, float t, vec2 mouse) {
  vec2 c1 = vec2(sin(t * 0.62) * 0.36, cos(t * 0.51) * 0.24);
  vec2 c2 = vec2(cos(t * 0.48 + 1.4) * 0.34, sin(t * 0.66 + 0.9) * 0.26);
  vec2 c3 = vec2(sin(t * 0.39 - 2.1) * 0.28, cos(t * 0.58 - 1.2) * 0.30);
  vec2 c4 = mix(vec2(cos(t * 0.53) * 0.22, sin(t * 0.44) * 0.22), mouse * 0.65, 0.55);

  float b1 = 0.085 / (dot(p - c1, p - c1) + 0.055);
  float b2 = 0.078 / (dot(p - c2, p - c2) + 0.052);
  float b3 = 0.072 / (dot(p - c3, p - c3) + 0.058);
  float b4 = 0.068 / (dot(p - c4, p - c4) + 0.050);

  return b1 + b2 + b3 + b4;
}

vec3 sampleIridescence(vec2 p, float t, vec2 mouse) {
  // Subtle organic liquid domain warp
  vec2 warp = vec2(
    sin(p.y * 2.8 + t * 0.7),
    cos(p.x * 2.6 - t * 0.62)
  ) * 0.065;

  float field = blobField(p + warp, t, mouse);
  float softMask = smoothstep(1.35, 3.35, field);
  float coreGlow = smoothstep(2.6, 5.2, field);

  float angle = atan(p.y, p.x);
  float waveA = 0.5 + 0.5 * sin(p.x * 2.4 + p.y * 1.6 + t * 0.75 + field * 0.45);
  float waveB = 0.5 + 0.5 * cos(p.y * 2.8 - p.x * 1.9 - t * 0.62 + angle);

  vec3 grad1 = mix(uColorPrimary, uColorSecondary, waveA);
  vec3 grad2 = mix(grad1, uColorAccent, waveB * 0.65);

  // Pearlescent edge & glass highlight
  float rim = smoothstep(1.45, 2.35, field) * (1.0 - smoothstep(2.55, 4.1, field));
  vec3 col = grad2 * softMask;
  col += mix(uColorAccent, vec3(1.0), 0.55) * rim * 0.42;
  col += vec3(0.95, 0.97, 1.0) * coreGlow * 0.26;
  return col;
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 mouse = (uMouse - 0.5) * vec2(aspect, 1.0);
  float t = uTime;

  // Radial RGB chromatic dispersion (WebGL1-safe)
  float dist = length(p);
  vec2 dir = dist > 0.0001 ? p / dist : vec2(1.0, 0.0);
  float shift = 0.022 * uDispersion * (0.45 + smoothstep(0.0, 0.9, dist));

  vec3 colR = sampleIridescence(p + dir * shift, t, mouse);
  vec3 colG = sampleIridescence(p, t, mouse);
  vec3 colB = sampleIridescence(p - dir * shift, t, mouse);

  vec3 chromatic = vec3(colR.r, colG.g, colB.b);

  // Deep obsidian canvas backdrop with subtle ambient bloom
  vec3 backdrop = vec3(0.024, 0.027, 0.045);
  float ambient = exp(-dist * 1.55) * 0.16;
  vec3 col = backdrop + mix(uColorPrimary, uColorSecondary, 0.5) * ambient + chromatic;

  // Subtle dither to eliminate smooth gradient banding
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  col += (grain - 0.5) * 0.012;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

interface ChromaticBlobCanvasProps {
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
  speed: number;
  dispersion: number;
  isVisible: boolean;
  dpr: number;
}

function ChromaticBlobCanvas({
  colorPrimary,
  colorSecondary,
  colorAccent,
  speed,
  dispersion,
  isVisible,
  dpr,
}: ChromaticBlobCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const safeDpr = Math.min(dpr, 1.5);
  const stateRef = useRef({
    colorPrimary,
    colorSecondary,
    colorAccent,
    speed,
    dispersion,
    isVisible,
  });

  stateRef.current = {
    colorPrimary,
    colorSecondary,
    colorAccent,
    speed,
    dispersion,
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
    gl.clearColor(0.024, 0.027, 0.045, 1);

    const canvas = gl.canvas as HTMLCanvasElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    host.appendChild(canvas);

    const geometry = new Triangle(gl);
    const c1 = new Color(stateRef.current.colorPrimary);
    const c2 = new Color(stateRef.current.colorSecondary);
    const c3 = new Color(stateRef.current.colorAccent);

    const program = new Program(gl, {
      vertex: VERTEX_SHADER,
      fragment: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: [host.clientWidth || 1, host.clientHeight || 1] },
        uMouse: { value: [0.5, 0.5] },
        uColorPrimary: { value: [c1.r, c1.g, c1.b] },
        uColorSecondary: { value: [c2.r, c2.g, c2.b] },
        uColorAccent: { value: [c3.r, c3.g, c3.b] },
        uDispersion: { value: stateRef.current.dispersion },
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

    const handlePointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetMouse.x = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
      targetMouse.y = Math.min(
        Math.max(1 - (e.clientY - rect.top) / rect.height, 0),
        1
      );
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
    let lastPrimary = stateRef.current.colorPrimary;
    let lastSecondary = stateRef.current.colorSecondary;
    let lastAccent = stateRef.current.colorAccent;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.max(0, Math.min((now - lastTs) / 1000, 0.05));
      lastTs = now;

      const s = stateRef.current;
      if (!s.isVisible) return;

      elapsed += dt * s.speed;

      if (s.colorPrimary !== lastPrimary) {
        lastPrimary = s.colorPrimary;
        const next = new Color(s.colorPrimary);
        program.uniforms.uColorPrimary.value = [next.r, next.g, next.b];
      }
      if (s.colorSecondary !== lastSecondary) {
        lastSecondary = s.colorSecondary;
        const next = new Color(s.colorSecondary);
        program.uniforms.uColorSecondary.value = [next.r, next.g, next.b];
      }
      if (s.colorAccent !== lastAccent) {
        lastAccent = s.colorAccent;
        const next = new Color(s.colorAccent);
        program.uniforms.uColorAccent.value = [next.r, next.g, next.b];
      }

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.07;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.07;

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uMouse.value = [currentMouse.x, currentMouse.y];
      program.uniforms.uDispersion.value = s.dispersion;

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

export function ChromaticBlobShader({
  colorPrimary = "#6366F1",
  colorSecondary = "#EC4899",
  colorAccent = "#38BDF8",
  speed = 1,
  dispersion = 0.55,
  enabled = true,
  className,
}: ChromaticBlobShaderProps) {
  const fallback = (
    <div
      aria-hidden="true"
      className="h-full w-full"
      style={{
        backgroundColor: "#06070C",
        backgroundImage: `radial-gradient(circle at 36% 42%, ${colorPrimary}66, transparent 52%), radial-gradient(circle at 64% 48%, ${colorSecondary}59, transparent 50%), radial-gradient(circle at 50% 66%, ${colorAccent}52, transparent 48%)`,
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
        <ChromaticBlobCanvas
          colorPrimary={colorPrimary}
          colorSecondary={colorSecondary}
          colorAccent={colorAccent}
          speed={speed}
          dispersion={dispersion}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
