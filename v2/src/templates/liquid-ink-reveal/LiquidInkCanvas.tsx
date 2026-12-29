"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Mesh, Program, Renderer, Triangle } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { LiquidInkModeId } from "./config";

export interface LiquidInkCanvasProps {
  /** Active fluid material mode */
  mode: LiquidInkModeId;
  /** Fluid viscosity (0.2 = mercurial/fast, 1.0 = thick/lingering) */
  viscosity: number;
  /** Aperture reveal radius (0.15..0.55) */
  revealRadius: number;
  /** Brand accent hex color (e.g. "#D4AF37") */
  accentColor: string;
  /** Global motion speed multiplier */
  motionSpeed?: number;
  /** Master WebGL toggle */
  enabled?: boolean;
  /** Optional container className */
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

// 100% WebGL1-safe fragment shader (no fwidth, no dFdx/dFdy, no WebGL2 syntax)
const FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform vec2 uVelocity;
uniform float uSpeed;
uniform float uPointerActive;
uniform float uMode;
uniform float uViscosity;
uniform float uRevealRadius;
uniform vec3 uAccent;
uniform vec2 uRippleCenter;
uniform float uRippleAge;

// 8-point ring buffer of recent pointer trail points: (x, y, strength, age)
uniform vec4 uTrail0;
uniform vec4 uTrail1;
uniform vec4 uTrail2;
uniform vec4 uTrail3;
uniform vec4 uTrail4;
uniform vec4 uTrail5;
uniform vec4 uTrail6;
uniform vec4 uTrail7;

varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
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

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    value += amp * valueNoise(p);
    p = rot * p * 2.02 + vec2(13.7, 9.2);
    amp *= 0.5;
  }
  return value;
}

// Smooth metaball kernel for a single trail point in aspect-corrected space
float trailBlob(vec2 p, vec4 trail, float aspect, float baseRadius) {
  float strength = trail.z;
  if (strength <= 0.001) return 0.0;
  vec2 tp = vec2((trail.x - 0.5) * aspect, trail.y - 0.5);
  float d = length(p - tp);
  float r = baseRadius * (0.55 + 0.55 * strength);
  return strength * exp(-(d * d) / max(r * r * 0.42, 0.0012));
}

// Compute organic fluid surface height and metaball parting field at aspect-corrected point p
vec2 evalFluidField(vec2 p, float aspect, float t) {
  float flowRate = mix(0.42, 0.14, clamp(uViscosity, 0.2, 1.0));
  vec2 drift = vec2(t * flowRate * 0.45, -t * flowRate * 0.32);

  // Domain-warped organic liquid FBM
  vec2 q = vec2(
    fbm(p * 2.35 + drift),
    fbm(p * 2.35 - drift.yx + vec2(4.1, 2.7))
  );

  // Stretch fluid gently along pointer velocity vector
  vec2 velWarp = uVelocity * 0.26 * exp(-length(p - vec2((uMouse.x - 0.5) * aspect, uMouse.y - 0.5)) * 2.2);
  float n = fbm(p * 3.1 + q * mix(1.35, 2.1, uViscosity) - velWarp + vec2(0.0, t * flowRate * 0.2));

  // Metaball sum across 8-point pointer trail + active cursor
  float baseR = clamp(uRevealRadius, 0.15, 0.55);
  float metaball = 0.0;
  metaball += trailBlob(p, uTrail0, aspect, baseR);
  metaball += trailBlob(p, uTrail1, aspect, baseR);
  metaball += trailBlob(p, uTrail2, aspect, baseR);
  metaball += trailBlob(p, uTrail3, aspect, baseR);
  metaball += trailBlob(p, uTrail4, aspect, baseR);
  metaball += trailBlob(p, uTrail5, aspect, baseR);
  metaball += trailBlob(p, uTrail6, aspect, baseR);
  metaball += trailBlob(p, uTrail7, aspect, baseR);

  // Live cursor core with velocity stretch
  vec2 mp = vec2((uMouse.x - 0.5) * aspect, uMouse.y - 0.5);
  vec2 toMouse = p - mp;
  float distM = length(toMouse);
  float cursorField = uPointerActive * exp(-(distM * distM) / max(baseR * baseR * 0.48, 0.002));
  metaball += cursorField * (1.05 + clamp(uSpeed, 0.0, 1.4) * 0.35);

  // Gentle ambient breathing pocket when idle so the veil feels alive immediately
  vec2 ambientPos = vec2(
    sin(t * 0.38) * 0.18 * aspect,
    cos(t * 0.29) * 0.11 + 0.03
  );
  float distAmb = length(p - ambientPos);
  float ambientPocket = (1.0 - uPointerActive * 0.75) * 0.68 * exp(-(distAmb * distAmb) / max(baseR * baseR * 0.68, 0.005));
  metaball += ambientPocket;

  // Expanding concentric click/tap ripple wave
  vec2 rp = vec2((uRippleCenter.x - 0.5) * aspect, uRippleCenter.y - 0.5);
  float distR = length(p - rp);
  float rippleFront = uRippleAge * mix(0.85, 0.42, uViscosity);
  float rippleDecay = exp(-uRippleAge * mix(1.9, 1.1, uViscosity)) * step(0.001, uRippleAge);
  float rippleWave = sin((distR - rippleFront) * 24.0) * exp(-abs(distR - rippleFront) * 7.5) * rippleDecay;

  // Pointer motion capillary ripples
  float pointerRipple = sin(distM * 26.0 - t * 5.2) * exp(-distM * 4.5) * clamp(uSpeed, 0.0, 1.2) * 0.14;

  // Organic FBM edge modulation on the parting field
  float edgeNoise = (n - 0.48) * mix(0.42, 0.68, uViscosity);
  float parting = metaball + edgeNoise + rippleWave * 0.38;

  // Surface height rises into a curved meniscus ridge right around the parting rim
  float rimRidge = exp(-pow((parting - 0.62) * 3.6, 2.0)) * 0.48;
  float height = n * 0.55 + rimRidge + rippleWave * 0.25 + pointerRipple;

  return vec2(parting, height);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = vec2((vUv.x - 0.5) * aspect, vUv.y - 0.5);

  vec2 field = evalFluidField(p, aspect, uTime);
  float parting = field.x;
  float h = field.y;

  // Finite-difference normal (WebGL1-safe, no dFdx/dFdy/fwidth)
  float eps = 0.0065;
  float hx = evalFluidField(p + vec2(eps, 0.0), aspect, uTime).y;
  float hy = evalFluidField(p + vec2(0.0, eps), aspect, uTime).y;
  vec3 normal = normalize(vec3((h - hx) * 4.8, (h - hy) * 4.8, 1.0));

  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 lightDir1 = normalize(vec3(-0.45, 0.68, 0.85));
  vec3 lightDir2 = normalize(vec3(0.62, -0.35, 0.72));

  vec3 half1 = normalize(lightDir1 + viewDir);
  vec3 half2 = normalize(lightDir2 + viewDir);

  float diff1 = max(dot(normal, lightDir1), 0.0);
  float diff2 = max(dot(normal, lightDir2), 0.0);
  float specSharp = pow(max(dot(normal, half1), 0.0), mix(42.0, 96.0, 1.0 - uViscosity * 0.5));
  float specBroad = pow(max(dot(normal, half2), 0.0), 16.0);
  float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);

  // Soft ink-wash parting threshold: 1.0 = covered by fluid veil, 0.0 = parted/revealed
  float veilCoverage = 1.0 - smoothstep(0.50, 0.92, parting);
  // Meniscus luminous rim right where the fluid parts
  float rimGlow = smoothstep(0.38, 0.66, parting) * (1.0 - smoothstep(0.68, 1.04, parting));
  // Subtle inner ink wash mist inside the revealed window
  float innerHalo = smoothstep(0.55, 1.15, parting) * (1.0 - smoothstep(1.15, 1.65, parting));

  vec3 fluidColor = vec3(0.05);
  vec3 rimColor = uAccent;

  if (uMode < 0.5) {
    // 01 东方墨韵 — Obsidian sumi ink over warm alabaster & gold
    vec3 inkDeep = vec3(0.035, 0.032, 0.030);
    vec3 inkMid = vec3(0.105, 0.098, 0.090);
    vec3 alabaster = vec3(0.93, 0.90, 0.84);
    vec3 gold = mix(vec3(0.83, 0.69, 0.22), uAccent, 0.65);

    fluidColor = mix(inkDeep, inkMid, smoothstep(0.22, 0.82, h));
    fluidColor += alabaster * (specSharp * 0.34 + fresnel * 0.14);
    fluidColor += gold * (specBroad * 0.16 + rimGlow * 0.55);
    rimColor = mix(alabaster, gold, 0.68);
  } else if (uMode < 1.5) {
    // 02 液态水银 — Liquid chrome ripples over deep indigo
    vec3 indigoDeep = vec3(0.045, 0.068, 0.145);
    vec3 chromeMid = vec3(0.28, 0.34, 0.45);
    vec3 chromeBright = vec3(0.86, 0.91, 0.97);
    vec3 coolGlow = mix(vec3(0.58, 0.77, 0.99), uAccent, 0.25);

    // Chrome environment reflection bands
    float envBand = smoothstep(0.2, 0.85, sin(normal.x * 5.5 + normal.y * 4.2 + h * 5.0) * 0.5 + 0.5);
    fluidColor = mix(indigoDeep, chromeMid, diff1 * 0.65 + envBand * 0.45);
    fluidColor = mix(fluidColor, chromeBright, specSharp * 0.88 + fresnel * 0.42);
    fluidColor += coolGlow * (specBroad * 0.26 + rimGlow * 0.48);
    rimColor = mix(chromeBright, coolGlow, 0.52);
  } else {
    // 03 鎏金香氛 — Molten amber/gold fluid over charcoal
    vec3 charcoal = vec3(0.068, 0.052, 0.042);
    vec3 amberDark = vec3(0.36, 0.21, 0.06);
    vec3 moltenGold = mix(vec3(0.88, 0.69, 0.24), uAccent, 0.55);
    vec3 highlightCream = vec3(0.99, 0.92, 0.72);

    float goldVein = smoothstep(0.38, 0.78, h + diff2 * 0.22);
    fluidColor = mix(charcoal, amberDark, smoothstep(0.20, 0.72, h));
    fluidColor = mix(fluidColor, moltenGold, goldVein * 0.78);
    fluidColor += highlightCream * (specSharp * 0.68 + fresnel * 0.24);
    fluidColor += moltenGold * (rimGlow * 0.62);
    rimColor = mix(moltenGold, highlightCream, 0.45);
  }

  // Subtle vignette at viewport edges for gallery framing
  float edgeVig = smoothstep(0.95, 0.28, length(vUv - 0.5));
  fluidColor *= mix(0.80, 1.05, edgeVig);

  // Combine fluid veil with glowing meniscus rim
  vec3 finalRgb = fluidColor + rimColor * (rimGlow * 0.58 + innerHalo * 0.14);
  float finalAlpha = clamp(veilCoverage * 0.91 + rimGlow * 0.52, 0.0, 0.96);

  gl_FragColor = vec4(clamp(finalRgb, 0.0, 1.0), finalAlpha);
}
`;

function hexToRgbNormalized(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r / 255, g / 255, b / 255];
    }
  } else if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r / 255, g / 255, b / 255];
    }
  }
  return [0.831, 0.686, 0.216]; // Default #D4AF37
}

function modeToIndex(mode: LiquidInkModeId): number {
  if (mode === "mercury") return 1;
  if (mode === "gilded") return 2;
  return 0;
}

interface TrailPoint {
  x: number;
  y: number;
  strength: number;
  age: number;
}

interface LiquidInkFallbackProps {
  mode: LiquidInkModeId;
  accentColor: string;
}

function LiquidInkCssFallback({ mode, accentColor }: LiquidInkFallbackProps) {
  const gradient = useMemo(() => {
    if (mode === "mercury") {
      return `radial-gradient(circle at 48% 42%, rgba(203,213,225,0.18) 0%, rgba(15,23,42,0.72) 44%, rgba(6,10,22,0.92) 100%)`;
    }
    if (mode === "gilded") {
      return `radial-gradient(circle at 52% 44%, ${accentColor}30 0%, rgba(36,24,12,0.76) 46%, rgba(14,10,8,0.94) 100%)`;
    }
    return `radial-gradient(circle at 50% 44%, rgba(237,230,216,0.16) 0%, rgba(16,14,12,0.76) 44%, rgba(7,6,6,0.94) 100%)`;
  }, [mode, accentColor]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full transition-all duration-700"
      style={{ background: gradient }}
    />
  );
}

interface InnerCanvasProps {
  mode: LiquidInkModeId;
  viscosity: number;
  revealRadius: number;
  accentColor: string;
  motionSpeed: number;
  isVisible: boolean;
  dpr: number;
}

function LiquidInkWebGLCanvas({
  mode,
  viscosity,
  revealRadius,
  accentColor,
  motionSpeed,
  isVisible,
  dpr,
}: InnerCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const stateRef = useRef({
    mode,
    viscosity,
    revealRadius,
    accentColor,
    motionSpeed,
    isVisible,
  });

  stateRef.current = {
    mode,
    viscosity,
    revealRadius,
    accentColor,
    motionSpeed,
    isVisible,
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const safeDpr = Math.min(dpr, 1.5);
    let renderer: Renderer | null = null;

    try {
      renderer = new Renderer({
        dpr: safeDpr,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const gl = renderer.gl;
    gl.clearColor(0, 0, 0, 0);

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
        uMouse: { value: [0.5, 0.52] },
        uVelocity: { value: [0, 0] },
        uSpeed: { value: 0 },
        uPointerActive: { value: 0 },
        uMode: { value: modeToIndex(stateRef.current.mode) },
        uViscosity: { value: stateRef.current.viscosity },
        uRevealRadius: { value: stateRef.current.revealRadius },
        uAccent: { value: hexToRgbNormalized(stateRef.current.accentColor) },
        uRippleCenter: { value: [0.5, 0.5] },
        uRippleAge: { value: 0 },
        uTrail0: { value: [0.5, 0.5, 0, 1] },
        uTrail1: { value: [0.5, 0.5, 0, 1] },
        uTrail2: { value: [0.5, 0.5, 0, 1] },
        uTrail3: { value: [0.5, 0.5, 0, 1] },
        uTrail4: { value: [0.5, 0.5, 0, 1] },
        uTrail5: { value: [0.5, 0.5, 0, 1] },
        uTrail6: { value: [0.5, 0.5, 0, 1] },
        uTrail7: { value: [0.5, 0.5, 0, 1] },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    if (!program.uniformLocations) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      if (canvas.parentNode === host) {
        host.removeChild(canvas);
      }
      setWebglFailed(true);
      return;
    }

    const mesh = new Mesh(gl, { geometry, program });

    const resize = () => {
      if (!host || !renderer) return;
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height);
      program.uniforms.uResolution.value = [width, height];
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // 8-point ring buffer for organic ink/mercury trail parting
    const trail: TrailPoint[] = Array.from({ length: 8 }, () => ({
      x: 0.5,
      y: 0.5,
      strength: 0,
      age: 1,
    }));
    let trailHead = 0;
    let lastStampX = 0.5;
    let lastStampY = 0.5;

    const pointer = {
      targetX: 0.5,
      targetY: 0.52,
      currX: 0.5,
      currY: 0.52,
      lastClientX: 0,
      lastClientY: 0,
      hasLast: false,
      inside: false,
      active: 0,
      targetVx: 0,
      targetVy: 0,
      vx: 0,
      vy: 0,
      speed: 0,
      rippleX: 0.5,
      rippleY: 0.5,
      rippleAge: 0,
      rippleActive: false,
    };

    const stampTrail = (nx: number, ny: number, strength: number) => {
      trail[trailHead] = {
        x: nx,
        y: ny,
        strength: Math.min(1.15, Math.max(0.25, strength)),
        age: 0,
      };
      trailHead = (trailHead + 1) % 8;
      lastStampX = nx;
      lastStampY = ny;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!host) return;
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      pointer.inside = inside;
      if (!inside) {
        pointer.hasLast = false;
        return;
      }

      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));

      pointer.targetX = nx;
      pointer.targetY = ny;

      if (pointer.hasLast) {
        const dx = (e.clientX - pointer.lastClientX) / Math.max(rect.width, 320);
        const dy = -(e.clientY - pointer.lastClientY) / Math.max(rect.height, 320);
        pointer.targetVx = Math.max(-0.8, Math.min(0.8, pointer.targetVx + dx * 6.5));
        pointer.targetVy = Math.max(-0.8, Math.min(0.8, pointer.targetVy + dy * 6.5));
      }

      const distSinceStamp = Math.hypot(nx - lastStampX, ny - lastStampY);
      if (distSinceStamp > 0.028) {
        stampTrail(nx, ny, 0.85 + Math.min(0.3, distSinceStamp * 3.0));
      }

      pointer.lastClientX = e.clientX;
      pointer.lastClientY = e.clientY;
      pointer.hasLast = true;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!host) return;
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      if (!inside) return;

      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
      pointer.targetX = nx;
      pointer.targetY = ny;
      pointer.inside = true;
      pointer.rippleX = nx;
      pointer.rippleY = ny;
      pointer.rippleAge = 0.01;
      pointer.rippleActive = true;
      stampTrail(nx, ny, 1.15);
    };

    const handlePointerLeave = () => {
      pointer.inside = false;
      pointer.hasLast = false;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    const trailUniformKeys = [
      "uTrail0",
      "uTrail1",
      "uTrail2",
      "uTrail3",
      "uTrail4",
      "uTrail5",
      "uTrail6",
      "uTrail7",
    ] as const;

    const renderFrame = (now: number) => {
      rafId = window.requestAnimationFrame(renderFrame);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!stateRef.current.isVisible) {
        return;
      }

      const visc = Math.max(0.2, Math.min(1.0, stateRef.current.viscosity));
      const speedMult = Math.max(0.25, Math.min(2.5, stateRef.current.motionSpeed));
      elapsed += dt * speedMult;

      // Viscosity controls pointer inertia and trail persistence
      const followRate = 13.5 - visc * 7.2;
      const posLerp = 1 - Math.exp(-dt * followRate);
      const velLerp = 1 - Math.exp(-dt * (12.0 - visc * 4.5));
      const velDecay = Math.exp(-dt * (7.5 - visc * 3.8));
      const activeTarget = pointer.inside ? 1 : 0;
      const activeLerp = 1 - Math.exp(-dt * (pointer.inside ? 7.0 : 2.2 - visc * 0.9));

      pointer.currX += (pointer.targetX - pointer.currX) * posLerp;
      pointer.currY += (pointer.targetY - pointer.currY) * posLerp;
      pointer.active += (activeTarget - pointer.active) * activeLerp;

      pointer.targetVx *= velDecay;
      pointer.targetVy *= velDecay;
      pointer.vx += (pointer.targetVx - pointer.vx) * velLerp;
      pointer.vy += (pointer.targetVy - pointer.vy) * velLerp;

      if (Math.abs(pointer.vx) < 0.0002) pointer.vx = 0;
      if (Math.abs(pointer.vy) < 0.0002) pointer.vy = 0;

      const instSpeed = Math.hypot(pointer.vx, pointer.vy) * 4.5;
      pointer.speed += (instSpeed - pointer.speed) * velLerp;
      if (pointer.speed < 0.0005) pointer.speed = 0;

      // Decay trail points (higher viscosity = ink trail lingers longer)
      const trailDecay = Math.exp(-dt * (2.6 - visc * 1.65));
      for (let i = 0; i < 8; i++) {
        const pt = trail[i];
        if (pt.strength > 0.001) {
          pt.strength *= trailDecay;
          pt.age = Math.min(2.0, pt.age + dt);
          if (pt.strength < 0.004) pt.strength = 0;
        }
        program.uniforms[trailUniformKeys[i]].value = [
          pt.x,
          pt.y,
          pt.strength,
          pt.age,
        ];
      }

      if (pointer.rippleActive) {
        pointer.rippleAge += dt * speedMult;
        if (pointer.rippleAge > 3.2) {
          pointer.rippleActive = false;
          pointer.rippleAge = 0;
        }
      }

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uMouse.value = [pointer.currX, pointer.currY];
      program.uniforms.uVelocity.value = [pointer.vx, pointer.vy];
      program.uniforms.uSpeed.value = pointer.speed;
      program.uniforms.uPointerActive.value = pointer.active;
      program.uniforms.uMode.value = modeToIndex(stateRef.current.mode);
      program.uniforms.uViscosity.value = visc;
      program.uniforms.uRevealRadius.value = Math.max(
        0.15,
        Math.min(0.55, stateRef.current.revealRadius)
      );
      program.uniforms.uAccent.value = hexToRgbNormalized(
        stateRef.current.accentColor
      );
      program.uniforms.uRippleCenter.value = [pointer.rippleX, pointer.rippleY];
      program.uniforms.uRippleAge.value = pointer.rippleActive
        ? pointer.rippleAge
        : 0;

      renderer?.render({ scene: mesh });
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerleave", handlePointerLeave);
      ro.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      if (canvas.parentNode === host) {
        host.removeChild(canvas);
      }
    };
  }, [dpr]);

  if (webglFailed) {
    return <LiquidInkCssFallback mode={mode} accentColor={accentColor} />;
  }

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

/**
 * Real-time OGL WebGL1-safe Fluid / Metaball Ink Reveal Shader.
 * Tracks an 8-point pointer trail ring buffer + velocity + click ripple so
 * moving or dragging across the stage ripples, stretches, and parts the
 * liquid ink, mercury, or gilded resin surface.
 */
export function LiquidInkCanvas({
  mode,
  viscosity,
  revealRadius,
  accentColor,
  motionSpeed = 1,
  enabled = true,
  className,
}: LiquidInkCanvasProps) {
  const fallback = (
    <LiquidInkCssFallback mode={mode} accentColor={accentColor} />
  );

  return (
    <ViewportWebGLGuard
      enabled={enabled}
      maxDesktopDpr={1.5}
      maxMobileDpr={1.5}
      fallback={fallback}
      className={cn("pointer-events-none relative h-full w-full", className)}
    >
      {({ isVisible, dpr }) => (
        <LiquidInkWebGLCanvas
          mode={mode}
          viscosity={viscosity}
          revealRadius={revealRadius}
          accentColor={accentColor}
          motionSpeed={motionSpeed}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
