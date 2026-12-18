"use client";

import React, { useEffect, useRef } from "react";
import { Color, Mesh, Program, Renderer, Triangle, Vec2 } from "ogl";

export interface WarmLightShaderProps {
  /** Controlled by ViewportWebGLGuard to pause RAF offscreen */
  isVisible: boolean;
  /** Safe DPR capped by ViewportWebGLGuard */
  dpr: number;
  /** Primary editorial accent color (hex) */
  accentColor: string;
  /** Global motion speed multiplier */
  motionSpeed: number;
  className?: string;
}

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 uv;
  attribute vec2 position;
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
  uniform vec3 uBaseColor;
  uniform vec3 uWarmShadow;
  uniform vec3 uSunGlow;
  uniform vec3 uAccent;

  varying vec2 vUv;

  // Lightweight value noise for architectural sunlight drift
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      value += amp * noise(p);
      p = rot * p * 1.95 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return value;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 st = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

    // Subtle pointer parallax
    vec2 pointer = (uMouse - 0.5) * 0.16;

    float t = uTime * 0.14;
    vec2 q = vec2(
      fbm(st * 1.45 + vec2(t * 0.45, -t * 0.25) + pointer * 0.4),
      fbm(st * 1.45 + vec2(-t * 0.35, t * 0.4) - pointer * 0.3)
    );

    float flow = fbm(st * 1.85 + q * 1.15 + vec2(t * 0.2, t * 0.15));

    // Diagonal gallery window sunlight shaft
    float shaftCoord = (uv.x * 0.85 + uv.y * 0.55) - 0.72 + (q.x - 0.5) * 0.18 + pointer.x * 0.35;
    float sunShaft = smoothstep(0.55, -0.15, abs(shaftCoord));

    // Soft radial warmth near upper-right editorial focal point
    float radialWarmth = smoothstep(1.15, 0.05, length((uv - vec2(0.76, 0.28) - pointer * 0.35) * vec2(aspect * 0.72, 1.0)));

    // Subtle accent bloom tucked far in the periphery (editorial, never neon)
    float accentWhisper = smoothstep(0.95, 0.05, length((uv - vec2(0.84, 0.20) - pointer * 0.5) * vec2(aspect * 0.8, 1.0))) * (0.28 + 0.22 * flow);

    vec3 col = mix(uWarmShadow, uBaseColor, smoothstep(0.18, 0.78, flow));
    col = mix(col, uSunGlow, sunShaft * 0.42 + radialWarmth * 0.26);
    col = mix(col, uAccent, accentWhisper * 0.14);

    // Tactile mineral paper micro-grain
    float grain = (hash(gl_FragCoord.xy + fract(uTime * 0.05)) - 0.5) * 0.022;
    col += grain;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function safeParseColor(hex: string, fallback: string): Color {
  try {
    return new Color(hex);
  } catch {
    return new Color(fallback);
  }
}

export function WarmLightShader({
  isVisible,
  dpr,
  accentColor,
  motionSpeed,
  className,
}: WarmLightShaderProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const isVisibleRef = useRef(isVisible);
  const speedRef = useRef(motionSpeed);
  const programRef = useRef<Program | null>(null);
  const wakeLoopRef = useRef<(() => void) | null>(null);

  isVisibleRef.current = isVisible;
  speedRef.current = Math.max(0.25, Math.min(motionSpeed, 3));

  useEffect(() => {
    if (isVisible) {
      wakeLoopRef.current?.();
    }
  }, [isVisible]);

  // Sync accent color uniform reactively without recreating the WebGL context
  useEffect(() => {
    const program = programRef.current;
    if (!program) return;
    program.uniforms.uAccent.value = safeParseColor(accentColor, "#D94E28");
  }, [accentColor]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let renderer: Renderer | null = null;
    try {
      renderer = new Renderer({
        dpr,
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    const gl = renderer.gl;
    gl.canvas.style.width = "100%";
    gl.canvas.style.height = "100%";
    gl.canvas.style.display = "block";
    container.appendChild(gl.canvas);

    const geometry = new Triangle(gl);
    const resolution = new Vec2(
      Math.max(container.clientWidth, 1),
      Math.max(container.clientHeight, 1)
    );
    const mouse = new Vec2(0.5, 0.5);
    const targetMouse = new Vec2(0.5, 0.5);

    const program = new Program(gl, {
      vertex: VERTEX_SHADER,
      fragment: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: resolution },
        uMouse: { value: mouse },
        uBaseColor: { value: new Color("#F4F2ED") },
        uWarmShadow: { value: new Color("#E5DFD5") },
        uSunGlow: { value: new Color("#FFFDF8") },
        uAccent: { value: safeParseColor(accentColor, "#D94E28") },
      },
    });
    programRef.current = program;

    const mesh = new Mesh(gl, { geometry, program });

    const resize = () => {
      if (!container || !renderer) return;
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      renderer.setSize(width, height);
      resolution.set(width, height);
      renderer.render({ scene: mesh });
    };

    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const handlePointerMove = (e: PointerEvent) => {
      if (!isVisibleRef.current) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = 1 - (e.clientY - rect.top) / rect.height;
      targetMouse.set(
        Math.max(0, Math.min(1, nx)),
        Math.max(0, Math.min(1, ny))
      );
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    let rafId = 0;
    let disposed = false;
    let lastTimestamp = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || !isVisibleRef.current || !renderer) return;

      const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;

      elapsed += dt * speedRef.current;
      mouse.x += (targetMouse.x - mouse.x) * 0.06;
      mouse.y += (targetMouse.y - mouse.y) * 0.06;
      program.uniforms.uTime.value = elapsed;
      renderer.render({ scene: mesh });

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (disposed || rafId !== 0 || !isVisibleRef.current) return;
      lastTimestamp = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    wakeLoopRef.current = startLoop;
    startLoop();

    return () => {
      disposed = true;
      wakeLoopRef.current = null;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      programRef.current = null;
      if (gl.canvas.parentNode === container) {
        container.removeChild(gl.canvas);
      }
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [dpr]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={className ?? "h-full w-full"}
    />
  );
}
