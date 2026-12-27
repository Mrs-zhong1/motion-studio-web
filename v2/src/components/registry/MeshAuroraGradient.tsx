"use client";

import React, { useEffect, useRef } from "react";
import { Color, Mesh, Program, Renderer, Triangle } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface MeshAuroraGradientProps {
  /** Mesh anchor color 1 - deep base tone (hex) */
  color1?: string;
  /** Mesh anchor color 2 - primary fluid tone (hex) */
  color2?: string;
  /** Mesh anchor color 3 - harmonic silk tone (hex) */
  color3?: string;
  /** Mesh anchor color 4 - warm luminous accent (hex) */
  color4?: string;
  /** Organic fluid warp speed multiplier */
  speed?: number;
  /** Subtle animated film grain amplitude (0..0.2) */
  grain?: number;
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
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;
uniform vec3 uColor4;
uniform float uGrain;

varying vec2 vUv;

// WebGL1-safe smooth hash & 2D organic noise
float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);

  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// 3-octave organic silk FBM
float fbm(vec2 p) {
  float val = 0.0;
  float amp = 0.52;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    val += amp * valueNoise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return val;
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float t = uTime;

  // Dual-pass domain warping for silky mesh fluid motion
  vec2 q = vec2(
    fbm(p * 1.45 + vec2(t * 0.24, -t * 0.18)),
    fbm(p * 1.45 + vec2(-t * 0.21, t * 0.27) + vec2(4.2, 1.8))
  );

  vec2 r = vec2(
    fbm(p * 1.85 + q * 1.65 + vec2(t * 0.16, t * 0.14)),
    fbm(p * 1.85 + q * 1.65 + vec2(-t * 0.19, t * 0.11) + vec2(2.6, 7.1))
  );

  // Subtle interactive pointer gravity pull
  vec2 mouseP = (uMouse - 0.5) * vec2(aspect, 1.0);
  vec2 toMouse = p - mouseP;
  float mousePull = exp(-dot(toMouse, toMouse) * 3.5) * uMouseActive;
  vec2 warped = p + (r - 0.5) * 0.72 - toMouse * mousePull * 0.22;

  // Four drifting organic mesh anchor poles
  vec2 anchor1 = vec2(-0.48 * aspect + sin(t * 0.42) * 0.22, -0.36 + cos(t * 0.35) * 0.18);
  vec2 anchor2 = vec2(0.46 * aspect + cos(t * 0.38) * 0.24, -0.28 + sin(t * 0.46) * 0.20);
  vec2 anchor3 = vec2(-0.34 * aspect + cos(t * 0.31) * 0.26, 0.38 + sin(t * 0.41) * 0.16);
  vec2 anchor4 = vec2(0.42 * aspect + sin(t * 0.49) * 0.22, 0.34 + cos(t * 0.37) * 0.20);

  // Smooth Gaussian-like radial weights for razor-smooth 4-color blending
  float w1 = exp(-dot(warped - anchor1, warped - anchor1) * 1.55);
  float w2 = exp(-dot(warped - anchor2, warped - anchor2) * 1.45);
  float w3 = exp(-dot(warped - anchor3, warped - anchor3) * 1.45);
  float w4 = exp(-dot(warped - anchor4, warped - anchor4) * 1.50);

  float wSum = max(w1 + w2 + w3 + w4, 0.0001);
  vec3 col = (uColor1 * w1 + uColor2 * w2 + uColor3 * w3 + uColor4 * w4) / wSum;

  // Silky specular crest along fluid ridges
  float ridge = smoothstep(0.45, 0.88, r.x * 0.65 + q.y * 0.45);
  col = mix(col, mix(uColor3, uColor4, 0.55) * 1.15, ridge * 0.18);

  // Gentle edge vignette to frame typography cleanly
  float vignette = 1.0 - smoothstep(0.45, 1.35, length(p));
  col *= mix(0.84, 1.04, vignette);

  // Crisp subtle film grain
  if (uGrain > 0.001) {
    float grainNoise = hash21(gl_FragCoord.xy + fract(t * 17.3) * 100.0) - 0.5;
    col += grainNoise * uGrain;
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

interface MeshAuroraCanvasProps {
  color1: string;
  color2: string;
  color3: string;
  color4: string;
  speed: number;
  grain: number;
  isVisible: boolean;
  dpr: number;
}

function MeshAuroraCanvas({
  color1,
  color2,
  color3,
  color4,
  speed,
  grain,
  isVisible,
  dpr,
}: MeshAuroraCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const safeDpr = Math.min(dpr, 1.5);
  const stateRef = useRef({
    color1,
    color2,
    color3,
    color4,
    speed,
    grain,
    isVisible,
  });

  stateRef.current = {
    color1,
    color2,
    color3,
    color4,
    speed,
    grain,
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
    const init1 = new Color(stateRef.current.color1);
    const init2 = new Color(stateRef.current.color2);
    const init3 = new Color(stateRef.current.color3);
    const init4 = new Color(stateRef.current.color4);
    gl.clearColor(init1.r, init1.g, init1.b, 1);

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
        uColor1: { value: [init1.r, init1.g, init1.b] },
        uColor2: { value: [init2.r, init2.g, init2.b] },
        uColor3: { value: [init3.r, init3.g, init3.b] },
        uColor4: { value: [init4.r, init4.g, init4.b] },
        uGrain: { value: stateRef.current.grain },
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
    let last1 = stateRef.current.color1;
    let last2 = stateRef.current.color2;
    let last3 = stateRef.current.color3;
    let last4 = stateRef.current.color4;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.max(0, Math.min((now - lastTs) / 1000, 0.05));
      lastTs = now;

      const s = stateRef.current;
      if (!s.isVisible) return;

      elapsed += dt * s.speed;

      if (s.color1 !== last1) {
        last1 = s.color1;
        const next = new Color(s.color1);
        program.uniforms.uColor1.value = [next.r, next.g, next.b];
      }
      if (s.color2 !== last2) {
        last2 = s.color2;
        const next = new Color(s.color2);
        program.uniforms.uColor2.value = [next.r, next.g, next.b];
      }
      if (s.color3 !== last3) {
        last3 = s.color3;
        const next = new Color(s.color3);
        program.uniforms.uColor3.value = [next.r, next.g, next.b];
      }
      if (s.color4 !== last4) {
        last4 = s.color4;
        const next = new Color(s.color4);
        program.uniforms.uColor4.value = [next.r, next.g, next.b];
      }

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.06;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.06;
      currentActive += (targetActive - currentActive) * 0.05;

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uMouse.value = [currentMouse.x, currentMouse.y];
      program.uniforms.uMouseActive.value = currentActive;
      program.uniforms.uGrain.value = s.grain;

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

export function MeshAuroraGradient({
  color1 = "#0F172A",
  color2 = "#2563EB",
  color3 = "#9333EA",
  color4 = "#F472B6",
  speed = 0.45,
  grain = 0.06,
  enabled = true,
  className,
}: MeshAuroraGradientProps) {
  const fallback = (
    <div
      aria-hidden="true"
      className="h-full w-full"
      style={{
        backgroundColor: color1,
        backgroundImage: `radial-gradient(ellipse 68% 60% at 18% 22%, ${color3}88, transparent 66%), radial-gradient(ellipse 66% 58% at 84% 26%, ${color4}80, transparent 64%), radial-gradient(ellipse 72% 62% at 74% 82%, ${color2}90, transparent 68%)`,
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
        <MeshAuroraCanvas
          color1={color1}
          color2={color2}
          color3={color3}
          color4={color4}
          speed={speed}
          grain={grain}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
