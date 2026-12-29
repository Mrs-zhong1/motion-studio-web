"use client";

import React, { useEffect, useRef } from "react";
import { Color, Mesh, Program, Renderer, Triangle } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface SilkWaveShaderProps {
  /** Deep shadow base color (hex) */
  colorBase?: string;
  /** Glossy silk highlight & fold color (hex) */
  colorSilk?: string;
  /** Silk drapery wave speed multiplier */
  speed?: number;
  /** Spatial frequency of silk folds */
  foldScale?: number;
  /** Enable interactive cursor silk ripple */
  mouseReact?: boolean;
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
uniform float uMouseReact;
uniform vec3 uColorBase;
uniform vec3 uColorSilk;
uniform float uFoldScale;

varying vec2 vUv;

float silkHeight(vec2 p, float t, vec2 mouse, float mReact) {
  vec2 q = p * uFoldScale;

  // Multi-octave domain-warped drapery folds (WebGL1-safe)
  float w1 = sin(q.x * 0.85 + q.y * 0.45 + t * 0.72);
  float w2 = cos(q.y * 1.15 - q.x * 0.55 - t * 0.54);
  vec2 warp = vec2(w1, w2) * 0.42;

  vec2 r = q + warp;
  float foldA = sin(r.x * 1.35 + sin(r.y * 1.1 + t * 0.48) * 1.25 - t * 0.36);
  float foldB = cos(r.y * 1.65 - cos(r.x * 0.95 - t * 0.42) * 1.1 + t * 0.28);
  float micro = sin((r.x + r.y) * 2.8 - t * 0.85) * 0.14;

  float h = foldA * 0.52 + foldB * 0.34 + micro;

  // Interactive cursor silk depression & wave propagation
  if (mReact > 0.5) {
    vec2 d = p - mouse;
    float dist = length(d);
    float ripple = sin(dist * 11.0 - t * 3.4) * exp(-dist * 3.2) * 0.48;
    float pull = exp(-dist * 2.6) * 0.35;
    h += ripple + pull;
  }

  return h;
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 mouse = (uMouse - 0.5) * vec2(aspect, 1.0);
  float t = uTime;

  // Finite-difference surface normal (no fwidth/dFdx required)
  float eps = 0.0045;
  float hC = silkHeight(p, t, mouse, uMouseReact);
  float hX = silkHeight(p + vec2(eps, 0.0), t, mouse, uMouseReact);
  float hY = silkHeight(p + vec2(0.0, eps), t, mouse, uMouseReact);

  vec3 normal = normalize(vec3((hC - hX) / eps * 0.28, (hC - hY) / eps * 0.28, 1.0));

  // Dual studio key + rim lights for glossy liquid satin sheen
  vec3 lightDir1 = normalize(vec3(0.45, 0.62, 0.85));
  vec3 lightDir2 = normalize(vec3(-0.65, -0.35, 0.72));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);

  float diff1 = max(dot(normal, lightDir1), 0.0);
  float diff2 = max(dot(normal, lightDir2), 0.0);

  vec3 half1 = normalize(lightDir1 + viewDir);
  vec3 half2 = normalize(lightDir2 + viewDir);
  float spec1 = pow(max(dot(normal, half1), 0.0), 26.0);
  float spec2 = pow(max(dot(normal, half2), 0.0), 14.0);

  // Satin Fresnel grazing sheen
  float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.4);

  // Compose base shadow, silk midtone, and glossy specular highlights
  float foldTone = clamp(hC * 0.45 + 0.52, 0.0, 1.0);
  vec3 midTone = mix(uColorBase, uColorSilk, smoothstep(0.12, 0.92, foldTone * 0.65 + diff1 * 0.52));
  vec3 warmRim = mix(uColorSilk, vec3(1.0, 0.97, 0.94), 0.48);

  vec3 col = midTone;
  col += uColorSilk * diff2 * 0.16;
  col += warmRim * spec1 * 0.68;
  col += uColorSilk * spec2 * 0.24;
  col += mix(uColorSilk, vec3(1.0), 0.35) * fresnel * 0.32;

  // Subtle studio vignette
  float vignette = 1.0 - smoothstep(0.55, 1.55, length(p));
  col *= mix(0.68, 1.05, vignette);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

interface SilkWaveCanvasProps {
  colorBase: string;
  colorSilk: string;
  speed: number;
  foldScale: number;
  mouseReact: boolean;
  isVisible: boolean;
  dpr: number;
}

function SilkWaveCanvas({
  colorBase,
  colorSilk,
  speed,
  foldScale,
  mouseReact,
  isVisible,
  dpr,
}: SilkWaveCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const safeDpr = Math.min(dpr, 1.5);
  const stateRef = useRef({
    colorBase,
    colorSilk,
    speed,
    foldScale,
    mouseReact,
    isVisible,
  });

  stateRef.current = {
    colorBase,
    colorSilk,
    speed,
    foldScale,
    mouseReact,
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
    const initBase = new Color(stateRef.current.colorBase);
    const initSilk = new Color(stateRef.current.colorSilk);
    gl.clearColor(initBase.r, initBase.g, initBase.b, 1);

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
        uMouseReact: { value: stateRef.current.mouseReact ? 1 : 0 },
        uColorBase: { value: [initBase.r, initBase.g, initBase.b] },
        uColorSilk: { value: [initSilk.r, initSilk.g, initSilk.b] },
        uFoldScale: { value: stateRef.current.foldScale },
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
    let lastBase = stateRef.current.colorBase;
    let lastSilk = stateRef.current.colorSilk;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.max(0, Math.min((now - lastTs) / 1000, 0.05));
      lastTs = now;

      const s = stateRef.current;
      if (!s.isVisible) return;

      elapsed += dt * s.speed;

      if (s.colorBase !== lastBase) {
        lastBase = s.colorBase;
        const next = new Color(s.colorBase);
        program.uniforms.uColorBase.value = [next.r, next.g, next.b];
      }
      if (s.colorSilk !== lastSilk) {
        lastSilk = s.colorSilk;
        const next = new Color(s.colorSilk);
        program.uniforms.uColorSilk.value = [next.r, next.g, next.b];
      }

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.08;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.08;

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uMouse.value = [currentMouse.x, currentMouse.y];
      program.uniforms.uMouseReact.value = s.mouseReact ? 1 : 0;
      program.uniforms.uFoldScale.value = s.foldScale;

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

export function SilkWaveShader({
  colorBase = "#111118",
  colorSilk = "#E2C7B5",
  speed = 1,
  foldScale = 3.2,
  mouseReact = true,
  enabled = true,
  className,
}: SilkWaveShaderProps) {
  const fallback = (
    <div
      aria-hidden="true"
      className="h-full w-full"
      style={{
        backgroundColor: colorBase,
        backgroundImage: `radial-gradient(ellipse 75% 55% at 28% 32%, ${colorSilk}55, transparent 65%), radial-gradient(ellipse 65% 50% at 74% 68%, ${colorSilk}40, transparent 62%), linear-gradient(135deg, ${colorBase} 0%, ${colorSilk}28 48%, ${colorBase} 100%)`,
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
        <SilkWaveCanvas
          colorBase={colorBase}
          colorSilk={colorSilk}
          speed={speed}
          foldScale={foldScale}
          mouseReact={mouseReact}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
