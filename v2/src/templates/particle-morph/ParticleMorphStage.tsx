"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  PARTICLE_PALETTE_MAP,
  type ParticlePalettePreset,
} from "./config";

export interface ParticleMorphStageProps {
  /** Active target formation index (0: Spiral Galaxy, 1: Mobius, 2: Quantum Sphere, 3: Soundwave Grid) */
  formationIndex: number;
  /** Primary accent color in hex (default "#38BDF8") */
  accentColor?: string;
  /** Global motion speed multiplier (default 1) */
  motionSpeed?: number;
  /** Normalized scroll progress (0..1) for subtle camera & rotational drift */
  scrollProgress?: number;
  /** Magnetic vortex swirl strength multiplier (0.3..2.0, default 1.0) */
  swirlStrength?: number;
  /** Incrementing counter that triggers a dramatic radial stardust dispersion & re-assembly pulse */
  dispersionPulse?: number;
  /** Spectral color palette preset */
  palettePreset?: ParticlePalettePreset;
  /** Master WebGL toggle */
  enabled?: boolean;
  /** Container className */
  className?: string;
}

function resolvePaletteColors(
  preset: ParticlePalettePreset,
  accentColor: string
): { primary: string; secondary: string; highlight: string } {
  const spec = PARTICLE_PALETTE_MAP[preset] ?? PARTICLE_PALETTE_MAP.cosmos;
  return {
    primary: preset === "cosmos" ? accentColor || spec.primary : spec.primary,
    secondary: spec.secondary,
    highlight: spec.highlight,
  };
}

const VERTEX_SHADER = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform float uWaveMix;

attribute float aScale;
attribute float aMix;
attribute float aPhase;
attribute float aEnergy;

varying float vAlpha;
varying float vMix;
varying float vEnergy;

void main() {
  vec3 pos = position;

  // Subtle ambient cosmic breathing
  float breath = sin(uTime * 0.9 + aPhase) * 0.045;
  pos.x += cos(uTime * 0.55 + aPhase * 1.3) * 0.025;
  pos.y += breath;

  // Live fluid harmonic oscillation when Soundwave Grid (formation 3) is active
  if (uWaveMix > 0.005) {
    float radial = length(pos.xz);
    float liveWave =
      sin(radial * 1.35 - uTime * 2.15) * 0.34 +
      cos(pos.x * 0.72 + uTime * 1.35) * sin(pos.z * 0.72 - uTime * 1.1) * 0.22;
    pos.y += liveWave * uWaveMix;
  }

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  float dist = max(-mvPosition.z, 1.2);

  float energyBoost = 1.0 + clamp(aEnergy, 0.0, 1.8) * 0.52;
  float twinkle = 0.84 + 0.16 * sin(uTime * 2.2 + aPhase * 2.7);
  gl_PointSize = clamp((aScale * energyBoost * 58.0 * uPixelRatio) / dist, 1.4, 24.0);
  gl_Position = projectionMatrix * mvPosition;

  float depthFade = smoothstep(28.0, 5.5, dist);
  vAlpha = clamp(depthFade * twinkle * (0.72 + aEnergy * 0.38), 0.12, 1.0);
  vMix = aMix;
  vEnergy = clamp(aEnergy, 0.0, 1.6);
}
`;

const FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;
uniform vec3 uColorHighlight;

varying float vAlpha;
varying float vMix;
varying float vEnergy;

void main() {
  vec2 centered = gl_PointCoord - vec2(0.5, 0.5);
  float dist = length(centered);
  if (dist > 0.5) discard;

  // Crisp luminous star core + soft atmospheric bokeh halo
  float halo = smoothstep(0.5, 0.05, dist);
  float softGlow = pow(halo, 2.15);
  float hotCore = smoothstep(0.24, 0.0, dist);

  vec3 baseCol = mix(uColorPrimary, uColorSecondary, vMix);
  float highlightMix = clamp(hotCore * 0.62 + vEnergy * 0.36, 0.0, 1.0);
  vec3 finalCol = mix(baseCol, uColorHighlight, highlightMix);

  float alpha = (softGlow * 0.82 + hotCore * 0.45) * vAlpha;
  gl_FragColor = vec4(finalCol * (1.05 + hotCore * 0.55), clamp(alpha, 0.0, 1.0));
}
`;

/** Deterministic PRNG for clean, balanced 3D particle geometry */
function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Precompute all 4 distinct 3D target formation buffers */
function buildFormationBuffers(count: number): Float32Array[] {
  const rand = createSeededRandom(20260417);
  const f0 = new Float32Array(count * 3); // 0: Spiral Galaxy Ring
  const f1 = new Float32Array(count * 3); // 1: 3D Twisted Mobius Sculpture
  const f2 = new Float32Array(count * 3); // 2: Fibonacci Quantum Sphere + Orbital Shells
  const f3 = new Float32Array(count * 3); // 3: 3D Harmonic Soundwave Grid

  // --- Formation 0: Spiral Galaxy Ring ---
  const arms = 4;
  const tilt0 = 0.52;
  const cosT0 = Math.cos(tilt0);
  const sinT0 = Math.sin(tilt0);
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const p = i / count;
    let x = 0;
    let y = 0;
    let z = 0;

    if (p < 0.72) {
      // Logarithmic 4-arm spiral disk
      const armIndex = i % arms;
      const radialT = Math.pow(rand(), 0.78);
      const radius = 0.35 + radialT * 5.2;
      const armAngle = (armIndex / arms) * Math.PI * 2;
      const spiralTwist = radius * 0.72;
      const scatterAngle = (rand() - 0.5) * (0.42 + radialT * 0.35);
      const angle = armAngle + spiralTwist + scatterAngle;
      const spreadR = (rand() - 0.5) * (0.28 + radialT * 0.45);
      const rFinal = Math.max(0.15, radius + spreadR);

      x = Math.cos(angle) * rFinal;
      z = Math.sin(angle) * rFinal;
      // Thicker bulge near center, razor-thin outer arms
      const bulge = Math.exp(-rFinal * 0.48) * 0.95 + 0.14;
      y = (rand() + rand() - 1.0) * bulge;
    } else {
      // Crisp luminous outer accretion ring
      const angle = rand() * Math.PI * 2;
      const ringRadius = 4.65 + (rand() + rand() - 1.0) * 0.38;
      x = Math.cos(angle) * ringRadius;
      z = Math.sin(angle) * ringRadius;
      y = Math.sin(angle * 2.0) * 0.22 + (rand() - 0.5) * 0.18;
    }

    // Apply dramatic cosmic pitch
    f0[i3] = x;
    f0[i3 + 1] = y * cosT0 - z * sinT0;
    f0[i3 + 2] = y * sinT0 + z * cosT0;
  }

  // --- Formation 1: 3D Twisted Torus / Mobius Sculpture ---
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const u = rand() * Math.PI * 2;
    // Concentrate slightly more particles near ribbon edges for crisp silhouette
    const rawV = rand() * 2 - 1;
    const v = Math.sign(rawV) * Math.pow(Math.abs(rawV), 0.65) * 1.42;
    const halfU = u * 0.5;

    // Subtle 3-wave sculptural modulation along the major ring
    const majorR = 3.25 + 0.36 * Math.cos(u * 2.0);
    const localR = majorR + v * Math.cos(halfU);
    const thickness = (rand() - 0.5) * 0.16;

    const x = localR * Math.cos(u) + thickness;
    const z = localR * Math.sin(u) + thickness;
    const y = v * Math.sin(halfU) * 1.35 + 0.52 * Math.sin(u * 2.0);

    // Tilt slightly toward viewer
    const pitch = 0.42;
    f1[i3] = x;
    f1[i3 + 1] = y * Math.cos(pitch) - z * Math.sin(pitch);
    f1[i3 + 2] = y * Math.sin(pitch) + z * Math.cos(pitch);
  }

  // --- Formation 2: Fibonacci Quantum Sphere with Orbital Shells ---
  const coreCount = Math.floor(count * 0.64);
  const ring1Count = Math.floor(count * 0.16);
  const ring2Count = Math.floor(count * 0.14);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;

    if (i < coreCount) {
      // Golden-angle Fibonacci sphere
      const k = i + 0.5;
      const yNorm = 1 - (2 * k) / coreCount;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = goldenAngle * k;
      const shellR = 2.68 + (rand() - 0.5) * 0.14;

      f2[i3] = Math.cos(theta) * radiusAtY * shellR;
      f2[i3 + 1] = yNorm * shellR;
      f2[i3 + 2] = Math.sin(theta) * radiusAtY * shellR;
    } else if (i < coreCount + ring1Count) {
      // Tilted Orbital Shell 1
      const angle = ((i - coreCount) / ring1Count) * Math.PI * 2 + rand() * 0.04;
      const r = 4.15 + (rand() - 0.5) * 0.18;
      const rx = Math.cos(angle) * r;
      const ry = (rand() - 0.5) * 0.08;
      const rz = Math.sin(angle) * r;

      const tiltX = 0.68;
      const tiltZ = 0.36;
      const y1 = ry * Math.cos(tiltX) - rz * Math.sin(tiltX);
      const z1 = ry * Math.sin(tiltX) + rz * Math.cos(tiltX);
      f2[i3] = rx * Math.cos(tiltZ) - y1 * Math.sin(tiltZ);
      f2[i3 + 1] = rx * Math.sin(tiltZ) + y1 * Math.cos(tiltZ);
      f2[i3 + 2] = z1;
    } else if (i < coreCount + ring1Count + ring2Count) {
      // Counter-tilted Orbital Shell 2
      const angle =
        ((i - coreCount - ring1Count) / ring2Count) * Math.PI * 2 +
        rand() * 0.04;
      const r = 4.78 + (rand() - 0.5) * 0.22;
      const rx = Math.cos(angle) * r;
      const ry = (rand() - 0.5) * 0.08;
      const rz = Math.sin(angle) * r;

      const tiltX = -0.82;
      const tiltZ = -0.44;
      const y1 = ry * Math.cos(tiltX) - rz * Math.sin(tiltX);
      const z1 = ry * Math.sin(tiltX) + rz * Math.cos(tiltX);
      f2[i3] = rx * Math.cos(tiltZ) - y1 * Math.sin(tiltZ);
      f2[i3 + 1] = rx * Math.sin(tiltZ) + y1 * Math.cos(tiltZ);
      f2[i3 + 2] = z1;
    } else {
      // Inner luminous quantum nucleus
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 0.35 + Math.pow(rand(), 0.6) * 0.92;
      f2[i3] = r * Math.sin(phi) * Math.cos(theta);
      f2[i3 + 1] = r * Math.cos(phi);
      f2[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
  }

  // --- Formation 3: 3D Harmonic Soundwave Grid ---
  const aspectGrid = 1.38;
  const rows = Math.max(12, Math.round(Math.sqrt(count / aspectGrid)));
  const cols = Math.max(12, Math.ceil(count / rows));
  const widthSpan = 10.6;
  const depthSpan = 7.6;
  const gridPitch = 0.44;
  const cosG = Math.cos(gridPitch);
  const sinG = Math.sin(gridPitch);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const row = Math.floor(i / cols);
    const col = i % cols;
    const u = cols > 1 ? col / (cols - 1) - 0.5 : 0;
    const v = rows > 1 ? row / (rows - 1) - 0.5 : 0;

    const gx = u * widthSpan;
    const gz = v * depthSpan;
    const r = Math.sqrt(gx * gx + gz * gz);

    // Sculpted harmonic standing wave surface
    const gy =
      Math.sin(r * 1.25) * 0.72 +
      Math.cos(gx * 0.85) * Math.sin(gz * 0.92) * 0.58 -
      0.35;

    f3[i3] = gx;
    f3[i3 + 1] = gy * cosG - gz * sinG;
    f3[i3 + 2] = gy * sinG + gz * cosG;
  }

  return [f0, f1, f2, f3];
}

interface ParticleMorphCanvasProps {
  formationIndex: number;
  accentColor: string;
  motionSpeed: number;
  scrollProgress: number;
  swirlStrength: number;
  dispersionPulse: number;
  palettePreset: ParticlePalettePreset;
  isVisible: boolean;
  isMobile: boolean;
  dpr: number;
}

function ParticleMorphCanvas({
  formationIndex,
  accentColor,
  motionSpeed,
  scrollProgress,
  swirlStrength,
  dispersionPulse,
  palettePreset,
  isVisible,
  isMobile,
  dpr,
}: ParticleMorphCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const liveRef = useRef({
    formationIndex,
    accentColor,
    motionSpeed,
    scrollProgress,
    swirlStrength,
    dispersionPulse,
    palettePreset,
    isVisible,
  });
  liveRef.current = {
    formationIndex,
    accentColor,
    motionSpeed,
    scrollProgress,
    swirlStrength,
    dispersionPulse,
    palettePreset,
    isVisible,
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const safeDpr = Math.min(dpr, 1.5);
    renderer.setPixelRatio(safeDpr);
    const initW = Math.max(host.clientWidth, 1);
    const initH = Math.max(host.clientHeight, 1);
    renderer.setSize(initW, initH, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, initW / initH, 0.1, 100);
    camera.position.set(0, 0.2, isMobile ? 14.2 : 11.4);

    const count = isMobile ? 2800 : 6200;
    const formations = buildFormationBuffers(count);

    const startIdx = Math.max(0, Math.min(3, liveRef.current.formationIndex));
    const currentPositions = new Float32Array(formations[startIdx]);
    const velocities = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const mixes = new Float32Array(count);
    const phases = new Float32Array(count);
    const energies = new Float32Array(count);
    const morphWeights = new Float32Array(count);

    const attrRand = createSeededRandom(90125);
    for (let i = 0; i < count; i++) {
      scales[i] = 0.65 + Math.pow(attrRand(), 1.6) * 1.95;
      mixes[i] = attrRand();
      phases[i] = attrRand() * Math.PI * 2;
      energies[i] = 0;
      morphWeights[i] = 0.65 + attrRand() * 0.7;
    }

    const geometry = new THREE.BufferGeometry();
    const positionAttr = new THREE.BufferAttribute(currentPositions, 3);
    positionAttr.setUsage(THREE.DynamicDrawUsage);
    const energyAttr = new THREE.BufferAttribute(energies, 1);
    energyAttr.setUsage(THREE.DynamicDrawUsage);

    geometry.setAttribute("position", positionAttr);
    geometry.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    geometry.setAttribute("aMix", new THREE.BufferAttribute(mixes, 1));
    geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute("aEnergy", energyAttr);

    const initPalette = resolvePaletteColors(
      liveRef.current.palettePreset,
      liveRef.current.accentColor
    );
    const primaryColor = new THREE.Color(initPalette.primary);
    const secondaryColor = new THREE.Color(initPalette.secondary);
    const highlightColor = new THREE.Color(initPalette.highlight);
    const targetPrimaryColor = primaryColor.clone();
    const targetSecondaryColor = secondaryColor.clone();
    const targetHighlightColor = highlightColor.clone();

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: safeDpr },
        uWaveMix: { value: startIdx === 3 ? 1 : 0 },
        uColorPrimary: { value: primaryColor },
        uColorSecondary: { value: secondaryColor },
        uColorHighlight: { value: highlightColor },
      },
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    // Pointer tracking for 3D magnetic repulsion + swirl vortex
    const pointer = {
      targetNdcX: 0,
      targetNdcY: 0,
      ndcX: 0,
      ndcY: 0,
      active: false,
      strength: 0,
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      if (nx >= -1.15 && nx <= 1.15 && ny >= -1.15 && ny <= 1.15) {
        pointer.targetNdcX = Math.max(-1, Math.min(1, nx));
        pointer.targetNdcY = Math.max(-1, Math.min(1, ny));
        pointer.active = true;
      } else {
        pointer.active = false;
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || !renderer) return;
      const w = Math.max(entry.contentRect.width, 1);
      const h = Math.max(entry.contentRect.height, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(host);

    // Pre-allocated vectors for zero-GC animation loop
    const pointerWorld = new THREE.Vector3();
    const pointerLocal = new THREE.Vector3();
    const invQuat = new THREE.Quaternion();
    let lastPaletteKey = `${liveRef.current.palettePreset}:${liveRef.current.accentColor}`;
    let lastFormation = startIdx;
    let lastDispersionPulse = liveRef.current.dispersionPulse;
    let morphBurst = 0;
    let dispersionDecay = 0;
    let waveMix = startIdx === 3 ? 1 : 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      if (!liveRef.current.isVisible || !renderer) return;

      const dt = Math.min(0.05, Math.max(0.008, rawDt));
      const speed = Math.max(0.25, Math.min(2.5, liveRef.current.motionSpeed || 1));
      const swirl = Math.max(
        0.3,
        Math.min(2.0, liveRef.current.swirlStrength ?? 1.0)
      );
      elapsed += dt * speed;

      const activeIdx = Math.max(0, Math.min(3, liveRef.current.formationIndex));
      if (activeIdx !== lastFormation) {
        lastFormation = activeIdx;
        morphBurst = 1.0;
      }
      morphBurst = Math.max(0, morphBurst - dt * 1.45);

      // Trigger dramatic radial "星尘爆裂重组" explosion impulse
      if (liveRef.current.dispersionPulse > lastDispersionPulse) {
        lastDispersionPulse = liveRef.current.dispersionPulse;
        dispersionDecay = 1.0;
        morphBurst = Math.max(morphBurst, 0.85);

        const burstRand = createSeededRandom(
          (lastDispersionPulse * 7919 + 4242) >>> 0
        );
        const burstPowerScale = 0.72 + swirl * 0.34;
        for (let i = 0; i < count; i++) {
          const i3 = i * 3;
          const px0 = currentPositions[i3];
          const py0 = currentPositions[i3 + 1];
          const pz0 = currentPositions[i3 + 2];
          const rLen = Math.sqrt(px0 * px0 + py0 * py0 + pz0 * pz0);

          let dirX: number;
          let dirY: number;
          let dirZ: number;
          if (rLen > 0.12) {
            const invR = 1 / rLen;
            dirX = px0 * invR;
            dirY = py0 * invR;
            dirZ = pz0 * invR;
          } else {
            const theta = burstRand() * Math.PI * 2;
            const phi = Math.acos(2 * burstRand() - 1);
            dirX = Math.sin(phi) * Math.cos(theta);
            dirY = Math.cos(phi);
            dirZ = Math.sin(phi) * Math.sin(theta);
          }

          const impulse = (7.2 + burstRand() * 10.8) * burstPowerScale;
          const jitterX = (burstRand() - 0.5) * 3.4;
          const jitterY = (burstRand() - 0.5) * 3.4;
          const jitterZ = (burstRand() - 0.5) * 3.4;
          const tangentGain = 2.6 * swirl;

          velocities[i3] += dirX * impulse - dirZ * tangentGain + jitterX;
          velocities[i3 + 1] += dirY * impulse + jitterY;
          velocities[i3 + 2] += dirZ * impulse + dirX * tangentGain + jitterZ;
          energies[i] = 1.55;
        }
      }
      dispersionDecay = Math.max(0, dispersionDecay - dt * 0.78);

      // Update spectral palette targets & smoothly interpolate uniforms
      const paletteKey = `${liveRef.current.palettePreset}:${liveRef.current.accentColor}`;
      if (paletteKey !== lastPaletteKey) {
        lastPaletteKey = paletteKey;
        const nextPalette = resolvePaletteColors(
          liveRef.current.palettePreset,
          liveRef.current.accentColor
        );
        targetPrimaryColor.set(nextPalette.primary);
        targetSecondaryColor.set(nextPalette.secondary);
        targetHighlightColor.set(nextPalette.highlight);
      }
      const colorEase = 1 - Math.exp(-dt * 5.2);
      material.uniforms.uColorPrimary.value.lerp(targetPrimaryColor, colorEase);
      material.uniforms.uColorSecondary.value.lerp(targetSecondaryColor, colorEase);
      material.uniforms.uColorHighlight.value.lerp(targetHighlightColor, colorEase);

      // Smoothly blend live soundwave oscillation
      const targetWaveMix = activeIdx === 3 ? 1.0 : 0.0;
      waveMix += (targetWaveMix - waveMix) * Math.min(1, dt * 4.5);
      material.uniforms.uWaveMix.value = waveMix;
      material.uniforms.uTime.value = elapsed;

      // Smooth pointer coordinates & magnetic field envelope
      const ptrEase = 1 - Math.exp(-dt * 12);
      pointer.ndcX += (pointer.targetNdcX - pointer.ndcX) * ptrEase;
      pointer.ndcY += (pointer.targetNdcY - pointer.ndcY) * ptrEase;
      const targetStrength = pointer.active ? 1.0 : 0.0;
      pointer.strength += (targetStrength - pointer.strength) * (1 - Math.exp(-dt * 7));

      // Gentle camera parallax + scroll depth drift + subtle burst pullback
      const scrollP = Math.max(0, Math.min(1, liveRef.current.scrollProgress || 0));
      const baseZ = (isMobile ? 14.2 : 11.4) + dispersionDecay * 1.15;
      camera.position.x += (pointer.ndcX * 0.95 - camera.position.x) * (1 - Math.exp(-dt * 3.5));
      camera.position.y +=
        (0.2 + pointer.ndcY * 0.55 - scrollP * 0.35 - camera.position.y) *
        (1 - Math.exp(-dt * 3.5));
      camera.position.z +=
        (baseZ - Math.sin(scrollP * Math.PI) * 0.9 - camera.position.z) *
        (1 - Math.exp(-dt * 3.5));
      camera.lookAt(0, 0, 0);

      // Continuous sculptural rotation scaled gently by swirlStrength
      const rotRate = (activeIdx === 3 ? 0.085 : 0.165) * (0.55 + swirl * 0.45);
      points.rotation.y += dt * speed * rotRate;
      const targetRotX =
        activeIdx === 3 ? 0.12 : Math.sin(elapsed * 0.28) * 0.12 + scrollP * 0.25;
      points.rotation.x += (targetRotX - points.rotation.x) * (1 - Math.exp(-dt * 2.5));

      // Project pointer onto z=0 plane in world space, then transform into points local space
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
      const halfW = halfH * camera.aspect;
      pointerWorld.set(
        pointer.ndcX * halfW + camera.position.x * 0.25,
        pointer.ndcY * halfH + camera.position.y * 0.25,
        0
      );
      invQuat.copy(points.quaternion).invert();
      pointerLocal.copy(pointerWorld).applyQuaternion(invQuat);

      const targetBuf = formations[activeIdx];
      // Temporarily relax formation spring during peak dispersion so particles explode outward before re-assembling
      const springAttenuation = 1 - dispersionDecay * 0.78;
      const baseLerp = (1 - Math.exp(-dt * (3.6 * speed))) * springAttenuation;
      const velDamping = Math.exp(-dt * 3.15);
      const hasMagnetic = pointer.strength > 0.02;
      const interactRadius = 2.1 + swirl * 0.65;
      const interactRadiusSq = interactRadius * interactRadius;
      const repelGain = (0.16 + swirl * 0.1) * pointer.strength;
      const swirlGain = 0.3 * swirl * pointer.strength;
      const px = pointerLocal.x;
      const py = pointerLocal.y;
      const pz = pointerLocal.z;
      const hasVelocity = dispersionDecay > 0.002;

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const cx = currentPositions[i3];
        const cy = currentPositions[i3 + 1];
        const cz = currentPositions[i3 + 2];

        const tx = targetBuf[i3];
        const ty = targetBuf[i3 + 1];
        const tz = targetBuf[i3 + 2];

        const alpha = Math.min(0.45, baseLerp * morphWeights[i]);
        let nx = cx + (tx - cx) * alpha;
        let ny = cy + (ty - cy) * alpha;
        let nz = cz + (tz - cz) * alpha;

        // Integrate radial explosion velocity with exponential drag
        let vx = velocities[i3];
        let vy = velocities[i3 + 1];
        let vz = velocities[i3 + 2];
        if (
          hasVelocity ||
          Math.abs(vx) + Math.abs(vy) + Math.abs(vz) > 0.002
        ) {
          nx += vx * dt;
          ny += vy * dt;
          nz += vz * dt;
          vx *= velDamping;
          vy *= velDamping;
          vz *= velDamping;
          velocities[i3] = vx;
          velocities[i3 + 1] = vy;
          velocities[i3 + 2] = vz;
        }

        // Add organic swirl while morphing between formations or re-assembling
        if (morphBurst > 0.01) {
          const dxT = tx - cx;
          const dzT = tz - cz;
          const swirlStep = morphBurst * 0.032 * swirl * morphWeights[i];
          nx += -dzT * swirlStep;
          nz += dxT * swirlStep;
        }

        let energy = Math.max(morphBurst * 0.65, dispersionDecay * 1.35);

        // Real-time 3D pointer magnetic repulsion & swirl vortex
        if (hasMagnetic) {
          const dx = nx - px;
          const dy = ny - py;
          const dz = nz - pz;
          const distSq = dx * dx + dy * dy + dz * dz * 0.45;

          if (distSq < interactRadiusSq && distSq > 0.0004) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / interactRadius;
            const force = falloff * falloff;
            const invDist = 1 / dist;

            // Radial repulsion + tangential 3D vortex swirl scaled by swirlStrength
            nx += (dx * invDist * repelGain - dy * invDist * swirlGain) * force;
            ny += (dy * invDist * repelGain + dx * invDist * swirlGain) * force;
            nz +=
              (dz * invDist * repelGain * 0.6 +
                falloff * 0.22 * swirl * pointer.strength) *
              force;

            energy = Math.max(energy, force * (0.95 + swirl * 0.45) * pointer.strength);
          }
        }

        currentPositions[i3] = nx;
        currentPositions[i3 + 1] = ny;
        currentPositions[i3 + 2] = nz;
        energies[i] += (energy - energies[i]) * 0.18;
      }

      positionAttr.needsUpdate = true;
      energyAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      geometry.dispose();
      material.dispose();
      renderer?.dispose();
      renderer?.forceContextLoss();
      if (renderer?.domElement && renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [dpr, isMobile]);

  return <div ref={hostRef} className="h-full w-full" aria-hidden="true" />;
}

/** Crisp, zero-WebGL cosmic fallback when WebGL is disabled or prefers-reduced-motion is active */
function ParticleMorphFallback({
  accentColor,
  formationIndex,
  palettePreset,
}: {
  accentColor: string;
  formationIndex: number;
  palettePreset: ParticlePalettePreset;
}) {
  const colors = resolvePaletteColors(palettePreset, accentColor);

  return (
    <div
      aria-hidden="true"
      className="relative h-full w-full overflow-hidden bg-[#05070D]"
    >
      <div
        className="absolute inset-0 opacity-75 transition-opacity duration-700"
        style={{
          backgroundImage: `radial-gradient(circle at 52% 46%, ${colors.primary}30 0%, ${colors.secondary}26 28%, transparent 62%), radial-gradient(circle at 22% 78%, ${colors.primary}1F 0%, transparent 45%)`,
        }}
      />
      <svg
        viewBox="0 0 800 500"
        className="absolute inset-0 h-full w-full opacity-45"
        fill="none"
      >
        {formationIndex === 0 && (
          <g stroke={colors.primary} strokeOpacity="0.55">
            <ellipse cx="400" cy="250" rx="220" ry="78" strokeDasharray="3 7" />
            <ellipse
              cx="400"
              cy="250"
              rx="150"
              ry="52"
              stroke={colors.secondary}
              strokeDasharray="2 6"
            />
            <ellipse
              cx="400"
              cy="250"
              rx="85"
              ry="28"
              stroke={colors.highlight}
              strokeDasharray="2 5"
            />
          </g>
        )}
        {formationIndex === 1 && (
          <g stroke={colors.primary} strokeOpacity="0.6">
            <path
              d="M210 250 C250 130, 550 370, 590 250 C550 130, 250 370, 210 250 Z"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
            <path
              d="M235 250 C275 155, 525 345, 565 250 C525 155, 275 345, 235 250 Z"
              stroke={colors.secondary}
              strokeDasharray="2 5"
            />
          </g>
        )}
        {formationIndex === 2 && (
          <g stroke={colors.primary} strokeOpacity="0.55">
            <circle cx="400" cy="250" r="108" strokeDasharray="3 6" />
            <ellipse
              cx="400"
              cy="250"
              rx="195"
              ry="62"
              transform="rotate(-24 400 250)"
              stroke={colors.secondary}
              strokeDasharray="3 5"
            />
            <ellipse
              cx="400"
              cy="250"
              rx="215"
              ry="68"
              transform="rotate(28 400 250)"
              stroke={colors.highlight}
              strokeOpacity="0.45"
              strokeDasharray="2 6"
            />
          </g>
        )}
        {formationIndex === 3 && (
          <g stroke={colors.primary} strokeOpacity="0.55">
            <path d="M120 260 Q 260 175 400 260 T 680 260" strokeDasharray="3 5" />
            <path
              d="M120 295 Q 260 210 400 295 T 680 295"
              stroke={colors.secondary}
              strokeDasharray="3 6"
            />
            <path
              d="M120 225 Q 260 140 400 225 T 680 225"
              stroke={colors.highlight}
              strokeOpacity="0.45"
              strokeDasharray="2 6"
            />
          </g>
        )}
      </svg>
    </div>
  );
}

export function ParticleMorphStage({
  formationIndex,
  accentColor = "#38BDF8",
  motionSpeed = 1,
  scrollProgress = 0,
  swirlStrength = 1.0,
  dispersionPulse = 0,
  palettePreset = "cosmos",
  enabled = true,
  className,
}: ParticleMorphStageProps) {
  const clampedIndex = Math.max(0, Math.min(3, Math.round(formationIndex)));
  const clampedSwirl = Math.max(0.3, Math.min(2.0, swirlStrength));

  return (
    <ViewportWebGLGuard
      enabled={enabled}
      maxDesktopDpr={1.5}
      maxMobileDpr={1.5}
      className={cn("relative h-full w-full bg-[#05070D]", className)}
      fallback={
        <ParticleMorphFallback
          accentColor={accentColor}
          formationIndex={clampedIndex}
          palettePreset={palettePreset}
        />
      }
    >
      {({ isVisible, isMobile, dpr }) => (
        <ParticleMorphCanvas
          formationIndex={clampedIndex}
          accentColor={accentColor}
          motionSpeed={motionSpeed}
          scrollProgress={scrollProgress}
          swirlStrength={clampedSwirl}
          dispersionPulse={dispersionPulse}
          palettePreset={palettePreset}
          isVisible={isVisible}
          isMobile={isMobile}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
