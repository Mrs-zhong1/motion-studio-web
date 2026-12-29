"use client";

import React, { useEffect, useRef } from "react";
import { Color, Mesh, Program, Renderer, Triangle } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface CausticWaterShaderProps {
  /** Deep abyssal water backdrop color (hex) */
  colorDeep?: string;
  /** Mid-depth illuminated water refraction color (hex) */
  colorShallow?: string;
  /** Optical caustic filament highlight color (hex) */
  causticColor?: string;
  /** Spatial frequency of caustic light cells */
  scale?: number;
  /** Caustic filament luminous intensity */
  intensity?: number;
  /** Water ripple & caustic flow speed multiplier */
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
uniform vec3 uColorDeep;
uniform vec3 uColorShallow;
uniform vec3 uCausticColor;
uniform float uScale;
uniform float uIntensity;

varying vec2 vUv;

// Iterative wave-interference optical caustic network (5 fixed iterations, WebGL1-safe)
float causticField(vec2 p, float t) {
  vec2 i = p;
  float c = 1.0;
  float inten = 0.0055;

  for (int n = 0; n < 5; n++) {
    float fn = float(n + 1);
    float timeOffset = t * (1.0 - (3.1 / fn));
    i = p + vec2(
      cos(timeOffset - i.x) + sin(timeOffset + i.y),
      sin(timeOffset - i.y) + cos(timeOffset + i.x)
    );
    float denom = length(vec2(
      p.x / (sin(i.x + timeOffset) / inten),
      p.y / (cos(i.y + timeOffset) / inten)
    ));
    c += 1.0 / max(denom, 0.0001);
  }

  c /= 5.0;
  c = 1.16 - pow(max(c, 0.0), 1.42);
  return clamp(pow(abs(c), 7.5), 0.0, 1.5);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 ptr = (uMouse - 0.5) * vec2(aspect, 1.0);
  float t = uTime * 0.65;

  // Interactive concentric water ripple displacement around pointer
  vec2 toPtr = p - ptr;
  float distPtr = length(toPtr);
  vec2 dirPtr = toPtr / max(distPtr, 0.001);
  float rippleWave = sin(distPtr * 22.0 - uTime * 4.2) * exp(-distPtr * 3.2) * 0.045 * uMouseActive;
  vec2 warpedP = p + dirPtr * rippleWave;

  // Gentle large-scale current drift
  vec2 drift = vec2(sin(t * 0.38 + warpedP.y * 1.6), cos(t * 0.31 - warpedP.x * 1.4)) * 0.08;
  vec2 q = (warpedP + drift) * uScale;

  // Primary caustic layer with subtle chromatic prism dispersion across R/G/B
  vec2 dispVec = normalize(warpedP + vec2(0.001)) * 0.032;
  float cR = causticField(q + dispVec, t);
  float cG = causticField(q, t);
  float cB = causticField(q - dispVec, t);
  vec3 causticPrimary = vec3(cR, cG, cB);

  // Deeper secondary parallax caustic layer for realistic underwater depth
  vec2 qDeep = (warpedP * 0.72 - drift * 0.6) * uScale * 1.35 + vec2(1.7, -2.3);
  float causticSecondary = causticField(qDeep, t * 0.72 + 4.1);

  // Underwater depth lighting gradient (brighter near upper water column & pointer)
  float depthGrad = smoothstep(-0.65, 0.65, warpedP.y + sin(warpedP.x * 2.1 + t) * 0.16);
  float pointerGlow = exp(-distPtr * distPtr * 4.2) * uMouseActive;

  vec3 water = mix(uColorDeep, uColorShallow, clamp(depthGrad * 0.78 + pointerGlow * 0.32, 0.0, 1.0));

  // Blend deep soft caustics and sharp surface optical filaments
  water += mix(uColorShallow, uCausticColor, 0.65) * causticSecondary * 0.28 * uIntensity;
  water += causticPrimary * mix(uCausticColor, vec3(0.95, 0.99, 1.0), 0.38) * 0.78 * uIntensity;

  // Subtle bright crest along pointer ripple rings
  float rippleHighlight = max(0.0, rippleWave) * 14.0;
  water += uCausticColor * rippleHighlight * 0.45;

  // Soft peripheral underwater vignette
  float vignette = 1.0 - smoothstep(0.45, 1.28, length(p));
  water *= mix(0.68, 1.08, vignette);

  gl_FragColor = vec4(clamp(water, 0.0, 1.0), 1.0);
}
`;

interface CausticWaterCanvasProps {
  colorDeep: string;
  colorShallow: string;
  causticColor: string;
  scale: number;
  intensity: number;
  speed: number;
  isVisible: boolean;
  dpr: number;
}

function CausticWaterCanvas({
  colorDeep,
  colorShallow,
  causticColor,
  scale,
  intensity,
  speed,
  isVisible,
  dpr,
}: CausticWaterCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const safeDpr = Math.min(dpr, 1.5);
  const stateRef = useRef({
    colorDeep,
    colorShallow,
    causticColor,
    scale,
    intensity,
    speed,
    isVisible,
  });

  stateRef.current = {
    colorDeep,
    colorShallow,
    causticColor,
    scale,
    intensity,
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
    const initDeep = new Color(stateRef.current.colorDeep);
    const initShallow = new Color(stateRef.current.colorShallow);
    const initCaustic = new Color(stateRef.current.causticColor);
    gl.clearColor(initDeep.r, initDeep.g, initDeep.b, 1);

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
        uColorDeep: { value: [initDeep.r, initDeep.g, initDeep.b] },
        uColorShallow: { value: [initShallow.r, initShallow.g, initShallow.b] },
        uCausticColor: { value: [initCaustic.r, initCaustic.g, initCaustic.b] },
        uScale: { value: stateRef.current.scale },
        uIntensity: { value: stateRef.current.intensity },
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
    let lastDeep = stateRef.current.colorDeep;
    let lastShallow = stateRef.current.colorShallow;
    let lastCaustic = stateRef.current.causticColor;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.max(0, Math.min((now - lastTs) / 1000, 0.05));
      lastTs = now;

      const s = stateRef.current;
      if (!s.isVisible) return;

      elapsed += dt * s.speed;

      if (s.colorDeep !== lastDeep) {
        lastDeep = s.colorDeep;
        const next = new Color(s.colorDeep);
        program.uniforms.uColorDeep.value = [next.r, next.g, next.b];
      }
      if (s.colorShallow !== lastShallow) {
        lastShallow = s.colorShallow;
        const next = new Color(s.colorShallow);
        program.uniforms.uColorShallow.value = [next.r, next.g, next.b];
      }
      if (s.causticColor !== lastCaustic) {
        lastCaustic = s.causticColor;
        const next = new Color(s.causticColor);
        program.uniforms.uCausticColor.value = [next.r, next.g, next.b];
      }

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.08;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.08;
      currentActive += (targetActive - currentActive) * 0.05;

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uMouse.value = [currentMouse.x, currentMouse.y];
      program.uniforms.uMouseActive.value = currentActive;
      program.uniforms.uScale.value = s.scale;
      program.uniforms.uIntensity.value = s.intensity;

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

export function CausticWaterShader({
  colorDeep = "#04101E",
  colorShallow = "#0B3B5C",
  causticColor = "#67E8F9",
  scale = 3.2,
  intensity = 0.85,
  speed = 0.75,
  enabled = true,
  className,
}: CausticWaterShaderProps) {
  const fallback = (
    <div
      aria-hidden="true"
      className="h-full w-full"
      style={{
        backgroundColor: colorDeep,
        backgroundImage: `radial-gradient(ellipse 65% 55% at 30% 35%, ${causticColor}40, transparent 62%), radial-gradient(ellipse 70% 60% at 72% 62%, ${colorShallow}bb, transparent 68%), radial-gradient(ellipse 50% 45% at 55% 25%, ${causticColor}35, transparent 58%)`,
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
        <CausticWaterCanvas
          colorDeep={colorDeep}
          colorShallow={colorShallow}
          causticColor={causticColor}
          scale={scale}
          intensity={intensity}
          speed={speed}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
