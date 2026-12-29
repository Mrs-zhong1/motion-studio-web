"use client";

import React, { useEffect, useRef } from "react";
import { Color, Mesh, Program, Renderer, Triangle } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface FlutedGlassShaderProps {
  /** Deep architectural base shadow color (hex) */
  colorA?: string;
  /** Primary glass refraction midtone color (hex) */
  colorB?: string;
  /** Luminous optical sweep & caustic highlight color (hex) */
  accentColor?: string;
  /** Number of vertical fluted glass ribs */
  ribCount?: number;
  /** Optical refraction distortion strength */
  distortion?: number;
  /** Ambient light flow speed multiplier */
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
uniform vec3 uAccentColor;
uniform float uRibCount;
uniform float uDistortion;

varying vec2 vUv;

const float PI = 3.14159265359;

// Sample the architectural light field behind the fluted glass
vec3 sampleLightField(vec2 uv, float t, vec2 lightPos) {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 lp = (lightPos - 0.5) * vec2(aspect, 1.0);

  // Flowing architectural light curtains
  float wave1 = sin(p.x * 2.2 + p.y * 1.4 - t * 0.65);
  float wave2 = cos(p.y * 2.6 - p.x * 1.1 + t * 0.48);
  float curtain = 0.5 + 0.5 * sin((p.x * 1.8 - p.y * 0.9) + wave1 * 0.85 + wave2 * 0.55 - t * 0.35);

  // Diagonal architectural light beam
  float diag = exp(-pow((p.x * 0.72 + p.y * 0.55 - sin(t * 0.42) * 0.32), 2.0) * 5.2);

  // Smooth interactive / idle light sweep
  float distToLight = length((p - lp) * vec2(0.85, 1.15));
  float sweepGlow = exp(-distToLight * distToLight * 2.8);
  float sweepCore = exp(-distToLight * distToLight * 11.5);

  // Secondary ambient counter-glow
  vec2 ambientPos = vec2(cos(t * 0.31) * 0.48 * aspect, sin(t * 0.27) * 0.34);
  float ambientDist = length(p - ambientPos);
  float ambientGlow = exp(-ambientDist * ambientDist * 2.2);

  vec3 col = mix(uColorA, uColorB, smoothstep(0.12, 0.92, curtain * 0.72 + ambientGlow * 0.55));
  col = mix(col, uColorB * 1.28, diag * 0.45);
  col += uAccentColor * (sweepGlow * 0.58 + sweepCore * 0.52 + diag * 0.24);
  col += mix(uColorB, uAccentColor, 0.55) * ambientGlow * 0.28;

  return col;
}

void main() {
  float t = uTime;
  float ribs = max(uRibCount, 4.0);

  // Cylindrical fluted rib local coordinate in [-1, 1]
  float ribCoord = vUv.x * ribs;
  float ribPhase = fract(ribCoord) * 2.0 - 1.0;

  // Cylindrical lens curvature normal & thickness profile
  float lensCurve = sin(ribPhase * PI * 0.5);
  float lensProfile = sqrt(max(0.02, 1.0 - ribPhase * ribPhase));
  float grooveEdge = smoothstep(0.76, 1.0, abs(ribPhase));

  // Subtle vertical glass wave imperfection
  float verticalRipple = sin(vUv.y * 5.5 + floor(ribCoord) * 0.7 + t * 0.5) * 0.004;

  // Compute interactive light sweep position (blends smoothly with gentle idle orbit)
  vec2 idleLight = vec2(
    0.5 + sin(t * 0.52) * 0.28,
    0.5 + cos(t * 0.39) * 0.22
  );
  vec2 lightPos = mix(idleLight, uMouse, uMouseActive);

  // Optical refraction displacement & subtle chromatic dispersion across R/G/B
  float refractMag = lensCurve * uDistortion * 0.085;
  float caSpread = (0.008 + grooveEdge * 0.014) * uDistortion;

  vec2 uvR = vec2(vUv.x - refractMag * (1.0 + caSpread * 18.0), vUv.y + verticalRipple);
  vec2 uvG = vec2(vUv.x - refractMag, vUv.y + verticalRipple * 0.7);
  vec2 uvB = vec2(vUv.x - refractMag * (1.0 - caSpread * 18.0), vUv.y - verticalRipple * 0.5);

  float rChan = sampleLightField(uvR, t, lightPos).r;
  float gChan = sampleLightField(uvG, t, lightPos).g;
  float bChan = sampleLightField(uvB, t, lightPos).b;
  vec3 refracted = vec3(rChan, gChan, bChan);

  // Glass flute specular ridge & internal caustic sheen
  vec3 normal = normalize(vec3(lensCurve * 0.92, verticalRipple * 12.0, lensProfile));
  vec3 lightDir = normalize(vec3((lightPos.x - vUv.x) * 1.8, (lightPos.y - vUv.y) * 1.2, 0.65));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 halfVec = normalize(lightDir + viewDir);

  float spec = pow(max(dot(normal, halfVec), 0.0), 28.0);
  float rimSheen = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);

  // Subtle dark contact shadow inside each glass groove
  float grooveShadow = 1.0 - grooveEdge * 0.28;
  vec3 col = refracted * grooveShadow;

  // Add crisp glass highlights and subtle prismatic edge glint
  vec3 specTint = mix(vec3(1.0, 0.98, 0.95), uAccentColor, 0.35);
  col += specTint * spec * (0.42 + uDistortion * 0.25);
  col += mix(uColorB, uAccentColor, 0.6) * rimSheen * 0.16;

  // Fine architectural vignette
  vec2 centered = vUv - 0.5;
  float vignette = 1.0 - smoothstep(0.38, 0.92, length(centered));
  col *= mix(0.74, 1.06, vignette);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

interface FlutedGlassCanvasProps {
  colorA: string;
  colorB: string;
  accentColor: string;
  ribCount: number;
  distortion: number;
  speed: number;
  isVisible: boolean;
  dpr: number;
}

function FlutedGlassCanvas({
  colorA,
  colorB,
  accentColor,
  ribCount,
  distortion,
  speed,
  isVisible,
  dpr,
}: FlutedGlassCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const safeDpr = Math.min(dpr, 1.5);
  const stateRef = useRef({
    colorA,
    colorB,
    accentColor,
    ribCount,
    distortion,
    speed,
    isVisible,
  });

  stateRef.current = {
    colorA,
    colorB,
    accentColor,
    ribCount,
    distortion,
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
    const initAccent = new Color(stateRef.current.accentColor);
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
        uAccentColor: { value: [initAccent.r, initAccent.g, initAccent.b] },
        uRibCount: { value: stateRef.current.ribCount },
        uDistortion: { value: stateRef.current.distortion },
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
    let lastAccent = stateRef.current.accentColor;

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
      if (s.accentColor !== lastAccent) {
        lastAccent = s.accentColor;
        const next = new Color(s.accentColor);
        program.uniforms.uAccentColor.value = [next.r, next.g, next.b];
      }

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.08;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.08;
      currentActive += (targetActive - currentActive) * 0.06;

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uMouse.value = [currentMouse.x, currentMouse.y];
      program.uniforms.uMouseActive.value = currentActive;
      program.uniforms.uRibCount.value = s.ribCount;
      program.uniforms.uDistortion.value = s.distortion;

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

export function FlutedGlassShader({
  colorA = "#0A0D18",
  colorB = "#25468A",
  accentColor = "#E8C184",
  ribCount = 28,
  distortion = 0.45,
  speed = 0.6,
  enabled = true,
  className,
}: FlutedGlassShaderProps) {
  const fallback = (
    <div
      aria-hidden="true"
      className="h-full w-full"
      style={{
        backgroundColor: colorA,
        backgroundImage: `repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.01) 6px, rgba(0,0,0,0.22) 12px, rgba(255,255,255,0.05) 14px), radial-gradient(ellipse 65% 55% at 32% 38%, ${accentColor}55, transparent 65%), radial-gradient(ellipse 70% 60% at 72% 64%, ${colorB}75, transparent 68%)`,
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
        <FlutedGlassCanvas
          colorA={colorA}
          colorB={colorB}
          accentColor={accentColor}
          ribCount={ribCount}
          distortion={distortion}
          speed={speed}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
