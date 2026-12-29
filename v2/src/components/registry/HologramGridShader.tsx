"use client";

import React, { useEffect, useRef } from "react";
import { Color, Mesh, Program, Renderer, Triangle } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface HologramGridShaderProps {
  /** Deep architectural void background color (hex) */
  colorBg?: string;
  /** Primary holographic wireframe grid color (hex) */
  gridColor?: string;
  /** Horizon atmospheric glow & laser sweep accent color (hex) */
  accentColor?: string;
  /** Topographic wireframe grid density multiplier */
  gridDensity?: number;
  /** 3D terrain undulation height amplitude */
  elevation?: number;
  /** Forward camera flyover speed multiplier */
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
uniform vec3 uColorBg;
uniform vec3 uGridColor;
uniform vec3 uAccentColor;
uniform float uGridDensity;
uniform float uElevation;

varying vec2 vUv;

// Smooth multi-harmonic architectural topographic terrain heightfield
float terrainHeight(vec2 xz, float t, float elev, vec2 ptrPeak) {
  float valley = smoothstep(0.4, 3.8, abs(xz.x));
  float ridge1 = sin(xz.x * 0.42 + cos(xz.y * 0.28) * 1.4) * cos(xz.y * 0.31);
  float ridge2 = sin(xz.x * 0.85 - xz.y * 0.52 + t * 0.35) * 0.42;
  float ridge3 = cos((xz.x + xz.y) * 0.22 - t * 0.18) * 0.58;
  float h = (ridge1 * 0.72 + ridge2 + ridge3) * elev * (0.35 + valley * 0.95);

  // Pointer creates a gentle holographic topographic peak in the mid-ground
  float dPtr = length(xz - ptrPeak);
  h += exp(-dPtr * dPtr * 0.14) * elev * 0.95 * uMouseActive;
  return h;
}

// Analytic anti-aliased grid line using smoothstep (100% WebGL1-safe)
float gridLine(float coord, float lineWidth, float aa) {
  float d = abs(fract(coord - 0.5) - 0.5);
  return 1.0 - smoothstep(lineWidth, lineWidth + aa, d);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 uv = (vUv - 0.5) * vec2(aspect, 1.0);
  float t = uTime;

  vec2 ptrOffset = (uMouse - 0.5) * uMouseActive;

  // Camera glides forward along -Z over the holographic topographic grid
  float travelZ = -t * 2.15;
  vec3 ro = vec3(ptrOffset.x * 2.2, 2.35 + ptrOffset.y * 0.65, travelZ);

  // Slight camera pitch down so horizon sits at an architectural golden ratio
  float pitch = -0.22 + ptrOffset.y * 0.12;
  float cp = cos(pitch);
  float sp = sin(pitch);

  vec3 rd = normalize(vec3(uv.x, uv.y * cp + (-1.35) * sp, uv.y * sp - 1.35 * cp));

  // Pointer-projected terrain peak coordinate ahead of camera
  vec2 ptrPeak = vec2(ptrOffset.x * 5.2, travelZ - 6.8 + ptrOffset.y * 2.4);

  // Deep architectural sky & horizon band
  float horizonMask = exp(-abs(rd.y + 0.02) * 14.0);
  float upperGlow = exp(-max(rd.y, 0.0) * 4.8);
  vec3 skyCol = uColorBg;
  skyCol += mix(uGridColor, uAccentColor, 0.58) * horizonMask * 0.62;
  skyCol += uAccentColor * upperGlow * 0.18;

  // Subtle architectural vertical coordinate ticks in the distant sky
  float skyGrid = gridLine(uv.x * 6.0, 0.008, 0.025) * smoothstep(0.0, 0.35, rd.y) * exp(-rd.y * 5.0);
  skyCol += uGridColor * skyGrid * 0.14;

  vec3 col = skyCol;

  // Raymarch the undulating holographic terrain (constant 52 steps, WebGL1-safe)
  if (rd.y < 0.18) {
    float dist = 0.6;
    float hit = 0.0;
    vec3 hitP = vec3(0.0);

    for (int i = 0; i < 52; i++) {
      vec3 p = ro + rd * dist;
      float h = terrainHeight(p.xz, t, uElevation, ptrPeak);
      float diff = p.y - h;
      if (diff < 0.025) {
        // Binary refinement step for crisp horizon silhouette
        dist -= max(diff * 0.5, -0.15);
        hitP = ro + rd * dist;
        hit = 1.0;
        break;
      }
      if (dist > 34.0) {
        break;
      }
      dist += max(0.08, diff * 0.48 + dist * 0.018);
    }

    if (hit > 0.5) {
      float density = max(uGridDensity, 0.4);
      // Distance-scaled analytic anti-aliasing width (WebGL1-safe)
      float aa = clamp(dist * 0.009 * density, 0.014, 0.18);

      float majorX = gridLine(hitP.x * density, 0.018, aa);
      float majorZ = gridLine(hitP.z * density, 0.018, aa);
      float majorGrid = max(majorX, majorZ);

      float minorX = gridLine(hitP.x * density * 3.0, 0.009, aa * 2.2);
      float minorZ = gridLine(hitP.z * density * 3.0, 0.009, aa * 2.2);
      float minorGrid = max(minorX, minorZ) * exp(-dist * 0.14);

      // Topographic elevation contour lines
      float contour = gridLine(hitP.y * 2.4, 0.02, 0.055) * 0.65;

      // Intersection nodes glow softly where major X and Z lines cross
      float nodes = majorX * majorZ;

      // Sweeping holographic scanner wave along Z
      float scanWave = exp(-pow(fract((hitP.z + t * 4.5) * 0.065) - 0.5, 2.0) * 140.0);

      // Elevation-based color gradient from cool grid cyan to luminous accent peaks
      float peakFactor = clamp((hitP.y + 0.4) / max(uElevation * 1.4, 0.35), 0.0, 1.0);
      vec3 lineTint = mix(uGridColor, uAccentColor, peakFactor * 0.72 + scanWave * 0.55);

      vec3 terrainCol = uColorBg * (0.85 + peakFactor * 0.35);
      terrainCol += lineTint * (majorGrid * 1.15 + minorGrid * 0.28 + contour * 0.48);
      terrainCol += vec3(0.95, 0.98, 1.0) * nodes * 0.65;
      terrainCol += uAccentColor * scanWave * (0.22 + majorGrid * 0.95);

      // Smooth exponential depth fog blending cleanly into the glowing horizon
      float fog = 1.0 - exp(-dist * dist * 0.0042);
      col = mix(terrainCol, skyCol, clamp(fog, 0.0, 1.0));
    }
  }

  // Crisp horizon bloom line & subtle edge vignette
  col += mix(uGridColor, uAccentColor, 0.45) * exp(-abs(uv.y - 0.06) * 24.0) * 0.22;
  float vignette = 1.0 - smoothstep(0.55, 1.38, length(uv));
  col *= mix(0.72, 1.06, vignette);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

interface HologramGridCanvasProps {
  colorBg: string;
  gridColor: string;
  accentColor: string;
  gridDensity: number;
  elevation: number;
  speed: number;
  isVisible: boolean;
  dpr: number;
}

function HologramGridCanvas({
  colorBg,
  gridColor,
  accentColor,
  gridDensity,
  elevation,
  speed,
  isVisible,
  dpr,
}: HologramGridCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const safeDpr = Math.min(dpr, 1.5);
  const stateRef = useRef({
    colorBg,
    gridColor,
    accentColor,
    gridDensity,
    elevation,
    speed,
    isVisible,
  });

  stateRef.current = {
    colorBg,
    gridColor,
    accentColor,
    gridDensity,
    elevation,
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
    const initBg = new Color(stateRef.current.colorBg);
    const initGrid = new Color(stateRef.current.gridColor);
    const initAccent = new Color(stateRef.current.accentColor);
    gl.clearColor(initBg.r, initBg.g, initBg.b, 1);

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
        uColorBg: { value: [initBg.r, initBg.g, initBg.b] },
        uGridColor: { value: [initGrid.r, initGrid.g, initGrid.b] },
        uAccentColor: { value: [initAccent.r, initAccent.g, initAccent.b] },
        uGridDensity: { value: stateRef.current.gridDensity },
        uElevation: { value: stateRef.current.elevation },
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
    let lastBg = stateRef.current.colorBg;
    let lastGrid = stateRef.current.gridColor;
    let lastAccent = stateRef.current.accentColor;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.max(0, Math.min((now - lastTs) / 1000, 0.05));
      lastTs = now;

      const s = stateRef.current;
      if (!s.isVisible) return;

      elapsed += dt * s.speed;

      if (s.colorBg !== lastBg) {
        lastBg = s.colorBg;
        const next = new Color(s.colorBg);
        program.uniforms.uColorBg.value = [next.r, next.g, next.b];
      }
      if (s.gridColor !== lastGrid) {
        lastGrid = s.gridColor;
        const next = new Color(s.gridColor);
        program.uniforms.uGridColor.value = [next.r, next.g, next.b];
      }
      if (s.accentColor !== lastAccent) {
        lastAccent = s.accentColor;
        const next = new Color(s.accentColor);
        program.uniforms.uAccentColor.value = [next.r, next.g, next.b];
      }

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.07;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.07;
      currentActive += (targetActive - currentActive) * 0.05;

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uMouse.value = [currentMouse.x, currentMouse.y];
      program.uniforms.uMouseActive.value = currentActive;
      program.uniforms.uGridDensity.value = s.gridDensity;
      program.uniforms.uElevation.value = s.elevation;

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

export function HologramGridShader({
  colorBg = "#050814",
  gridColor = "#38BDF8",
  accentColor = "#818CF8",
  gridDensity = 1.2,
  elevation = 0.75,
  speed = 0.7,
  enabled = true,
  className,
}: HologramGridShaderProps) {
  const fallback = (
    <div
      aria-hidden="true"
      className="relative h-full w-full overflow-hidden"
      style={{
        backgroundColor: colorBg,
        backgroundImage: `radial-gradient(ellipse 80% 35% at 50% 44%, ${accentColor}44, transparent 70%), linear-gradient(180deg, ${colorBg} 0%, ${colorBg} 44%, ${gridColor}22 46%, ${colorBg} 100%)`,
      }}
    >
      <div
        className="absolute inset-x-0 bottom-0 h-[56%]"
        style={{
          backgroundImage: `linear-gradient(${gridColor}33 1px, transparent 1px), linear-gradient(90deg, ${gridColor}33 1px, transparent 1px)`,
          backgroundSize: "34px 24px",
          maskImage: "linear-gradient(180deg, transparent 0%, black 35%, black 100%)",
        }}
      />
    </div>
  );

  return (
    <ViewportWebGLGuard
      enabled={enabled}
      fallback={fallback}
      className={cn("h-full min-h-[360px] w-full rounded-2xl", className)}
    >
      {({ isVisible, dpr }) => (
        <HologramGridCanvas
          colorBg={colorBg}
          gridColor={gridColor}
          accentColor={accentColor}
          gridDensity={gridDensity}
          elevation={elevation}
          speed={speed}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
