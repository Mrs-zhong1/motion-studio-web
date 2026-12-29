"use client";

import React, { useEffect, useRef } from "react";
import { Color, Mesh, Program, Renderer, Triangle } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface AuroraFluidShaderProps {
  /** Primary aurora ribbon color (hex) */
  colorA?: string;
  /** Secondary harmonic aurora color (hex) */
  colorB?: string;
  /** Tertiary highlight accent color (hex) */
  colorC?: string;
  /** Fluid time multiplier */
  speed?: number;
  /** Wave fold amplitude */
  amplitude?: number;
  /** Enable cursor-driven fluid warp */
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
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform float uAmplitude;
uniform float uMouseReact;

varying vec2 vUv;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(
    0.211324865405187,
    0.366025403784439,
    -0.577350269189626,
    0.024390243902439
  );
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(
    permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0)
  );
  vec3 m = max(
    0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)),
    0.0
  );
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    value += amp * snoise(p);
    p = rot * p * 2.02;
    amp *= 0.5;
  }
  return value;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

  vec2 mouseOffset = (uMouse - 0.5) * vec2(aspect, 1.0);
  float mouseDist = length(p - mouseOffset);
  float mousePull = exp(-mouseDist * 2.2) * uMouseReact;

  float t = uTime * 0.28;
  vec2 warp = vec2(
    fbm(p * 1.35 + vec2(t, -t * 0.6)),
    fbm(p * 1.45 + vec2(-t * 0.7, t * 0.9) + 3.1)
  );

  vec2 warped = p + warp * (0.38 * uAmplitude) + (mouseOffset - p) * (mousePull * 0.28);

  float ribbon1 = snoise(vec2(warped.x * 1.4 + t * 0.5, warped.y * 2.1 - t * 0.35));
  float ribbon2 = snoise(vec2(warped.x * 2.1 - t * 0.4, warped.y * 1.6 + t * 0.45) + 4.2);

  float bandA = smoothstep(-0.35, 0.75, ribbon1 * uAmplitude);
  float bandB = smoothstep(-0.25, 0.85, ribbon2 * uAmplitude);
  float ridge = pow(max(0.0, 1.0 - abs(ribbon1 + ribbon2 * 0.55)), 2.6);

  // Obsidian studio backdrop
  vec3 base = vec3(0.025, 0.032, 0.058);

  vec3 col = mix(base, uColorA, bandA * 0.72);
  col = mix(col, uColorB, bandB * 0.62);
  col += uColorC * ridge * 0.78;
  col += mix(uColorA, uColorC, 0.5) * mousePull * 0.24;

  // Vertical atmospheric falloff & soft vignette
  float verticalGlow = smoothstep(0.0, 0.48, uv.y) * smoothstep(1.05, 0.32, uv.y);
  col *= mix(0.55, 1.18, verticalGlow);

  float vignette = 1.0 - smoothstep(0.45, 1.35, length(p));
  col *= mix(0.72, 1.0, vignette);

  // Subtle film grain dithering to prevent banding
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.018;
  col += grain;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

interface AuroraCanvasProps {
  colorA: string;
  colorB: string;
  colorC: string;
  speed: number;
  amplitude: number;
  mouseReact: boolean;
  isVisible: boolean;
  dpr: number;
}

function AuroraCanvas({
  colorA,
  colorB,
  colorC,
  speed,
  amplitude,
  mouseReact,
  isVisible,
  dpr,
}: AuroraCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    colorA,
    colorB,
    colorC,
    speed,
    amplitude,
    mouseReact,
    isVisible,
  });

  stateRef.current = {
    colorA,
    colorB,
    colorC,
    speed,
    amplitude,
    mouseReact,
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
    gl.clearColor(0.025, 0.032, 0.058, 1);
    const canvas = gl.canvas as HTMLCanvasElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    host.appendChild(canvas);

    const geometry = new Triangle(gl);
    const cA = new Color(stateRef.current.colorA);
    const cB = new Color(stateRef.current.colorB);
    const cC = new Color(stateRef.current.colorC);

    const program = new Program(gl, {
      vertex: VERTEX_SHADER,
      fragment: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: [host.clientWidth || 1, host.clientHeight || 1] },
        uMouse: { value: [0.5, 0.5] },
        uColorA: { value: [cA.r, cA.g, cA.b] },
        uColorB: { value: [cB.r, cB.g, cB.b] },
        uColorC: { value: [cC.r, cC.g, cC.b] },
        uAmplitude: { value: stateRef.current.amplitude },
        uMouseReact: { value: stateRef.current.mouseReact ? 1 : 0 },
      },
      transparent: false,
      depthTest: false,
      depthWrite: false,
    });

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
    let lastColorA = stateRef.current.colorA;
    let lastColorB = stateRef.current.colorB;
    let lastColorC = stateRef.current.colorC;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      const s = stateRef.current;
      if (!s.isVisible) return;

      elapsed += dt * s.speed;

      if (s.colorA !== lastColorA) {
        lastColorA = s.colorA;
        const next = new Color(s.colorA);
        program.uniforms.uColorA.value = [next.r, next.g, next.b];
      }
      if (s.colorB !== lastColorB) {
        lastColorB = s.colorB;
        const next = new Color(s.colorB);
        program.uniforms.uColorB.value = [next.r, next.g, next.b];
      }
      if (s.colorC !== lastColorC) {
        lastColorC = s.colorC;
        const next = new Color(s.colorC);
        program.uniforms.uColorC.value = [next.r, next.g, next.b];
      }

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.07;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.07;

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uMouse.value = [currentMouse.x, currentMouse.y];
      program.uniforms.uAmplitude.value = s.amplitude;
      program.uniforms.uMouseReact.value = s.mouseReact ? 1 : 0;

      renderer?.render({ scene: mesh });
    };

    // Render initial frame immediately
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

export function AuroraFluidShader({
  colorA = "#38BDF8",
  colorB = "#818CF8",
  colorC = "#F472B6",
  speed = 1,
  amplitude = 1.2,
  mouseReact = true,
  enabled = true,
  className,
}: AuroraFluidShaderProps) {
  const fallback = (
    <div
      aria-hidden="true"
      className="h-full w-full"
      style={{
        backgroundColor: "#070912",
        backgroundImage: `radial-gradient(ellipse 80% 60% at 20% 25%, ${colorA}44, transparent 60%), radial-gradient(ellipse 70% 60% at 80% 35%, ${colorB}44, transparent 62%), radial-gradient(ellipse 65% 55% at 50% 80%, ${colorC}38, transparent 65%)`,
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
        <AuroraCanvas
          colorA={colorA}
          colorB={colorB}
          colorC={colorC}
          speed={speed}
          amplitude={amplitude}
          mouseReact={mouseReact}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
