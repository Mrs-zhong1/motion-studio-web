"use client";

import React, { useEffect, useRef } from "react";
import { Color, Mesh, Program, Renderer, Triangle } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface LiquidMetalSphereShaderProps {
  /** Deep studio backdrop base color (hex) */
  colorBase?: string;
  /** Specular liquid chrome reflection tint (hex) */
  colorChrome?: string;
  /** Iridescent rim & studio softbox accent color (hex) */
  accentColor?: string;
  /** Smooth-minimum blending viscosity between droplets (0.2..0.95) */
  viscosity?: number;
  /** Fresnel iridescent rim reflection strength (0..1.2) */
  iridescence?: number;
  /** Orbital liquid flow speed multiplier */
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
uniform vec3 uColorBase;
uniform vec3 uColorChrome;
uniform vec3 uAccentColor;
uniform float uViscosity;
uniform float uIridescence;

varying vec2 vUv;

// Polynomial smooth minimum for organic liquid mercury fusion
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.001), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdSphere(vec3 p, float r) {
  return length(p) - r;
}

// 3D liquid chrome metaball cluster with pointer-attracted mercury droplet
float mapScene(vec3 p, float t, vec3 pointerTarget, float blendK) {
  // Subtle organic breathing deformation on the central core
  float coreRipple = sin(p.x * 3.2 + t * 1.1) * cos(p.y * 3.0 - t * 0.9) * sin(p.z * 2.8 + t * 0.7) * 0.045;
  float d = sdSphere(p, 0.86 + coreRipple);

  // Orbiting satellite droplets that continuously fuse & split
  vec3 c1 = vec3(sin(t * 0.75) * 0.92, cos(t * 0.62) * 0.56, sin(t * 0.48 + 1.2) * 0.52);
  vec3 c2 = vec3(cos(t * 0.58 + 2.1) * 0.86, sin(t * 0.84 + 0.6) * 0.64, cos(t * 0.52) * 0.48);
  vec3 c3 = vec3(sin(t * 0.92 + 4.0) * 0.68, sin(t * 0.47 + 2.4) * 0.78, cos(t * 0.73 + 1.8) * 0.58);
  vec3 c4 = vec3(-cos(t * 0.66 + 1.1) * 0.96, -sin(t * 0.71) * 0.42, sin(t * 0.81 + 3.1) * 0.44);

  d = smin(d, sdSphere(p - c1, 0.44), blendK);
  d = smin(d, sdSphere(p - c2, 0.39), blendK);
  d = smin(d, sdSphere(p - c3, 0.35), blendK);
  d = smin(d, sdSphere(p - c4, 0.31), blendK);

  // Pointer-attracted liquid droplet (smoothly pulls out from the cluster)
  float pointerRadius = mix(0.28, 0.42, uMouseActive);
  d = smin(d, sdSphere(p - pointerTarget, pointerRadius), blendK * 1.18);

  return d;
}

// Tetrahedron finite-difference normal (100% WebGL1-safe analytic sampling)
vec3 calcNormal(vec3 p, float t, vec3 pointerTarget, float blendK) {
  vec2 e = vec2(0.0022, -0.0022);
  return normalize(
    e.xyy * mapScene(p + e.xyy, t, pointerTarget, blendK) +
    e.yyx * mapScene(p + e.yyx, t, pointerTarget, blendK) +
    e.yxy * mapScene(p + e.yxy, t, pointerTarget, blendK) +
    e.xxx * mapScene(p + e.xxx, t, pointerTarget, blendK)
  );
}

// Procedural architectural studio environment map for crisp liquid chrome reflections
vec3 sampleStudioEnv(vec3 r, float t) {
  float elev = clamp(r.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 baseEnv = mix(uColorBase * 0.75, uColorChrome * 0.38, smoothstep(0.15, 0.85, elev));

  // Overhead studio softbox strip
  float softbox = smoothstep(0.72, 0.96, r.y) * smoothstep(0.65, 0.12, abs(r.x + sin(t * 0.25) * 0.15));
  // Architectural rim light bands
  float horizonBand = exp(-pow((r.y - 0.06) * 6.5, 2.0));
  float keyStrip = exp(-pow((r.x * 0.82 - r.y * 0.55 - 0.48) * 5.4, 2.0)) * smoothstep(-0.3, 0.6, r.z);
  float coolStrip = exp(-pow((r.x * 0.78 + r.y * 0.62 + 0.56) * 4.8, 2.0));

  vec3 col = baseEnv;
  col += uColorChrome * (softbox * 1.45 + keyStrip * 1.05 + horizonBand * 0.42);
  col += uAccentColor * (coolStrip * 0.78 + horizonBand * 0.26);
  // Crisp dark studio contrast band for authentic liquid metal feel
  float darkStripe = exp(-pow((r.y + 0.18 + sin(r.x * 2.2) * 0.08) * 9.0, 2.0));
  col *= (1.0 - darkStripe * 0.68);
  return col;
}

// Thin-film iridescent palette for metallic Fresnel rim
vec3 iridescencePalette(float phase) {
  return 0.5 + 0.5 * cos(6.28318 * (phase + vec3(0.0, 0.33, 0.67)));
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 uv = (vUv - 0.5) * vec2(aspect, 1.0);
  float t = uTime;
  float blendK = mix(0.28, 0.78, clamp(uViscosity, 0.0, 1.0));

  // Subtle camera parallax driven by pointer
  vec2 ptrNdc = (uMouse - 0.5) * vec2(aspect, 1.0);
  vec3 ro = vec3(ptrNdc.x * 0.24 * uMouseActive, ptrNdc.y * 0.18 * uMouseActive, 3.35);
  vec3 rd = normalize(vec3(uv * 1.05, -1.55));

  // Pointer target orb in 3D space (gently orbits when idle)
  vec3 idleTarget = vec3(cos(t * 0.55) * 0.72, sin(t * 0.42) * 0.46, 0.38);
  vec3 activeTarget = vec3(clamp(ptrNdc.x * 1.75, -1.55, 1.55), clamp(ptrNdc.y * 1.45, -1.1, 1.1), 0.42);
  vec3 pointerTarget = mix(idleTarget, activeTarget, uMouseActive);

  // Studio backdrop with subtle atmospheric glow behind the chrome mass
  float radial = length(uv);
  float backdropGlow = exp(-radial * radial * 2.1);
  vec3 bg = uColorBase;
  bg += mix(uColorChrome * 0.12, uAccentColor * 0.22, 0.55) * backdropGlow;
  bg += uAccentColor * exp(-length(uv - ptrNdc * 0.65) * 3.8) * 0.14 * uMouseActive;

  // Raymarch liquid chrome SDF (fixed constant iteration count for WebGL1)
  float distTravel = 0.0;
  float hit = 0.0;
  vec3 hitPos = vec3(0.0);

  for (int i = 0; i < 46; i++) {
    vec3 p = ro + rd * distTravel;
    float d = mapScene(p, t, pointerTarget, blendK);
    if (d < 0.0025) {
      hit = 1.0;
      hitPos = p;
      break;
    }
    if (distTravel > 6.5) {
      break;
    }
    distTravel += d * 0.88;
  }

  vec3 col = bg;

  if (hit > 0.5) {
    vec3 N = calcNormal(hitPos, t, pointerTarget, blendK);
    vec3 V = -rd;
    vec3 R = reflect(-V, N);

    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 3.2);

    // Sample primary studio reflection + slight chromatic offset for prism metal sheen
    vec3 envR = sampleStudioEnv(normalize(R + vec3(0.018, 0.0, 0.0)), t);
    vec3 envG = sampleStudioEnv(R, t);
    vec3 envB = sampleStudioEnv(normalize(R - vec3(0.018, 0.0, 0.0)), t);
    vec3 envRefl = vec3(envR.r, envG.g, envB.b);

    // Sharp dual-studio specular highlights
    vec3 L1 = normalize(vec3(0.75, 0.88, 0.85));
    vec3 L2 = normalize(vec3(-0.85, -0.35, 0.65));
    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 64.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 32.0);

    // Thin-film iridescent interference along grazing angles
    vec3 irid = iridescencePalette(ndv * 1.15 + hitPos.y * 0.28 + t * 0.12);
    vec3 iridTint = mix(irid, uAccentColor, 0.45);

    vec3 metal = envRefl * mix(vec3(0.88), uColorChrome * 1.18, 0.62);
    metal += vec3(1.0, 0.99, 0.97) * spec1 * 1.15;
    metal += uAccentColor * spec2 * 0.55;
    metal += iridTint * fresnel * (0.48 + uIridescence * 0.72);

    // Smooth anti-aliased grazing rim blend into studio atmosphere
    float edgeSoft = smoothstep(0.0, 0.14, ndv);
    col = mix(bg + iridTint * 0.35, metal, edgeSoft);
  }

  // Subtle architectural vignette & smooth tone curve
  float vignette = 1.0 - smoothstep(0.55, 1.35, radial);
  col *= mix(0.78, 1.05, vignette);
  col = col / (1.0 + col * 0.22);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

interface LiquidMetalCanvasProps {
  colorBase: string;
  colorChrome: string;
  accentColor: string;
  viscosity: number;
  iridescence: number;
  speed: number;
  isVisible: boolean;
  dpr: number;
}

function LiquidMetalCanvas({
  colorBase,
  colorChrome,
  accentColor,
  viscosity,
  iridescence,
  speed,
  isVisible,
  dpr,
}: LiquidMetalCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const safeDpr = Math.min(dpr, 1.5);
  const stateRef = useRef({
    colorBase,
    colorChrome,
    accentColor,
    viscosity,
    iridescence,
    speed,
    isVisible,
  });

  stateRef.current = {
    colorBase,
    colorChrome,
    accentColor,
    viscosity,
    iridescence,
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
    const initBase = new Color(stateRef.current.colorBase);
    const initChrome = new Color(stateRef.current.colorChrome);
    const initAccent = new Color(stateRef.current.accentColor);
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
        uMouseActive: { value: 0 },
        uColorBase: { value: [initBase.r, initBase.g, initBase.b] },
        uColorChrome: { value: [initChrome.r, initChrome.g, initChrome.b] },
        uAccentColor: { value: [initAccent.r, initAccent.g, initAccent.b] },
        uViscosity: { value: stateRef.current.viscosity },
        uIridescence: { value: stateRef.current.iridescence },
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
    let lastBase = stateRef.current.colorBase;
    let lastChrome = stateRef.current.colorChrome;
    let lastAccent = stateRef.current.accentColor;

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
      if (s.colorChrome !== lastChrome) {
        lastChrome = s.colorChrome;
        const next = new Color(s.colorChrome);
        program.uniforms.uColorChrome.value = [next.r, next.g, next.b];
      }
      if (s.accentColor !== lastAccent) {
        lastAccent = s.accentColor;
        const next = new Color(s.accentColor);
        program.uniforms.uAccentColor.value = [next.r, next.g, next.b];
      }

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.09;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.09;
      currentActive += (targetActive - currentActive) * 0.06;

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uMouse.value = [currentMouse.x, currentMouse.y];
      program.uniforms.uMouseActive.value = currentActive;
      program.uniforms.uViscosity.value = s.viscosity;
      program.uniforms.uIridescence.value = s.iridescence;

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

export function LiquidMetalSphereShader({
  colorBase = "#07090F",
  colorChrome = "#D8E3F2",
  accentColor = "#38BDF8",
  viscosity = 0.55,
  iridescence = 0.65,
  speed = 0.85,
  enabled = true,
  className,
}: LiquidMetalSphereShaderProps) {
  const fallback = (
    <div
      aria-hidden="true"
      className="flex h-full w-full items-center justify-center"
      style={{
        backgroundColor: colorBase,
        backgroundImage: `radial-gradient(circle at 50% 48%, ${accentColor}30 0%, transparent 56%)`,
      }}
    >
      <div
        className="h-44 w-44 rounded-full"
        style={{
          backgroundImage: `radial-gradient(circle at 34% 30%, #ffffff 0%, ${colorChrome} 28%, #20293d 66%, ${colorBase} 100%)`,
          boxShadow: `0 0 44px ${accentColor}44, inset -14px -18px 34px ${accentColor}55`,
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
        <LiquidMetalCanvas
          colorBase={colorBase}
          colorChrome={colorChrome}
          accentColor={accentColor}
          viscosity={viscosity}
          iridescence={iridescence}
          speed={speed}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
