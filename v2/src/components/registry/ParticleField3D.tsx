"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ParticleField3DProps {
  /** Number of GPU nebula particles */
  count?: number;
  /** Primary particle emission color (hex) */
  color?: string;
  /** Forward drift & rotation speed multiplier */
  speed?: number;
  /** Z-axis starfield depth volume */
  depth?: number;
  /** External toggle for WebGL rendering */
  enabled?: boolean;
  /** Container className */
  className?: string;
}

const PARTICLE_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uSpeed;
uniform float uDepth;
uniform float uPixelRatio;

attribute float aScale;
attribute float aPhase;
attribute float aMix;

varying float vAlpha;
varying float vMix;

void main() {
  vec3 pos = position;
  float halfDepth = uDepth * 0.5;
  pos.z = mod(pos.z + uTime * uSpeed * 3.2 + halfDepth, uDepth) - halfDepth;

  // Subtle orbital sway
  pos.x += sin(uTime * 0.35 + aPhase) * 0.32;
  pos.y += cos(uTime * 0.28 + aPhase * 1.3) * 0.28;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  float dist = max(-mvPosition.z, 1.0);

  gl_PointSize = clamp((aScale * 95.0 * uPixelRatio) / dist, 1.5, 22.0);
  gl_Position = projectionMatrix * mvPosition;

  float depthFade = smoothstep(-halfDepth, -halfDepth + 8.0, pos.z) *
    smoothstep(halfDepth, halfDepth - 6.0, pos.z);
  float twinkle = 0.72 + 0.28 * sin(uTime * 2.1 + aPhase);
  vAlpha = depthFade * twinkle;
  vMix = aMix;
}
`;

const PARTICLE_FRAGMENT = /* glsl */ `
precision highp float;

uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;

varying float vAlpha;
varying float vMix;

void main() {
  vec2 centered = gl_PointCoord - 0.5;
  float r = length(centered);
  if (r > 0.5) discard;

  float core = smoothstep(0.5, 0.04, r);
  float glow = pow(core, 2.2);
  vec3 col = mix(uColorPrimary, uColorSecondary, vMix);

  gl_FragColor = vec4(col * (1.0 + glow * 0.45), glow * vAlpha);
}
`;

interface ParticleCanvasProps {
  count: number;
  color: string;
  speed: number;
  depth: number;
  isVisible: boolean;
  dpr: number;
}

function ParticleCanvas({
  count,
  color,
  speed,
  depth,
  isVisible,
  dpr,
}: ParticleCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ color, speed, depth, isVisible });
  stateRef.current = { color, speed, depth, isVisible };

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

    renderer.setPixelRatio(dpr);
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 140);
    camera.position.z = 16;

    const safeCount = Math.max(200, Math.min(Math.round(count), 6000));
    const safeDepth = Math.max(15, stateRef.current.depth);
    const positions = new Float32Array(safeCount * 3);
    const scales = new Float32Array(safeCount);
    const phases = new Float32Array(safeCount);
    const mixes = new Float32Array(safeCount);

    for (let i = 0; i < safeCount; i++) {
      const i3 = i * 3;
      const radius = 3.5 + Math.pow(Math.random(), 0.72) * 24;
      const theta = Math.random() * Math.PI * 2;
      positions[i3] = Math.cos(theta) * radius;
      positions[i3 + 1] = Math.sin(theta) * radius * 0.68;
      positions[i3 + 2] = (Math.random() - 0.5) * safeDepth;

      scales[i] = 0.55 + Math.random() * 1.9;
      phases[i] = Math.random() * Math.PI * 2;
      mixes[i] = Math.random();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute("aMix", new THREE.BufferAttribute(mixes, 1));

    const primary = new THREE.Color(stateRef.current.color);
    const secondary = primary.clone().offsetHSL(0.12, 0.05, -0.08);

    const material = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: stateRef.current.speed },
        uDepth: { value: safeDepth },
        uPixelRatio: { value: dpr },
        uColorPrimary: { value: primary },
        uColorSecondary: { value: secondary },
      },
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    const resize = () => {
      if (!host || !renderer) return;
      const w = Math.max(host.clientWidth, 1);
      const h = Math.max(host.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(host);

    const targetParallax = { x: 0, y: 0 };
    const currentParallax = { x: 0, y: 0 };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetParallax.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetParallax.y = -(((e.clientY - rect.top) / rect.height - 0.5) * 2);
    };

    const handlePointerLeave = () => {
      targetParallax.x = 0;
      targetParallax.y = 0;
    };

    host.addEventListener("pointermove", handlePointerMove, { passive: true });
    host.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let lastColor = stateRef.current.color;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      const s = stateRef.current;
      if (!s.isVisible) return;

      elapsed += dt;

      if (s.color !== lastColor) {
        lastColor = s.color;
        const pCol = new THREE.Color(s.color);
        const sCol = pCol.clone().offsetHSL(0.12, 0.05, -0.08);
        material.uniforms.uColorPrimary.value = pCol;
        material.uniforms.uColorSecondary.value = sCol;
      }

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uSpeed.value = s.speed;
      material.uniforms.uDepth.value = Math.max(15, s.depth);

      currentParallax.x += (targetParallax.x - currentParallax.x) * 0.06;
      currentParallax.y += (targetParallax.y - currentParallax.y) * 0.06;

      camera.position.x = currentParallax.x * 2.4;
      camera.position.y = currentParallax.y * 1.6;
      camera.lookAt(0, 0, -6);

      points.rotation.z = elapsed * 0.03 * s.speed;

      renderer?.render(scene, camera);
    };

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      host.removeEventListener("pointermove", handlePointerMove);
      host.removeEventListener("pointerleave", handlePointerLeave);
      geometry.dispose();
      material.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [count, dpr]);

  return <div ref={hostRef} className="h-full w-full bg-[#05070F]" />;
}

export function ParticleField3D({
  count = 1600,
  color = "#A5F3FC",
  speed = 0.8,
  depth = 45,
  enabled = true,
  className,
}: ParticleField3DProps) {
  const fallback = (
    <div
      aria-hidden="true"
      className="h-full w-full"
      style={{
        backgroundColor: "#05070F",
        backgroundImage: `radial-gradient(circle at 22% 30%, ${color}55 0px, transparent 2px), radial-gradient(circle at 68% 24%, ${color}44 0px, transparent 2px), radial-gradient(circle at 46% 68%, ${color}66 0px, transparent 2.5px), radial-gradient(circle at 82% 72%, ${color}40 0px, transparent 2px), radial-gradient(ellipse at 50% 50%, ${color}1f, transparent 65%)`,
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
        <ParticleCanvas
          count={count}
          color={color}
          speed={speed}
          depth={depth}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
