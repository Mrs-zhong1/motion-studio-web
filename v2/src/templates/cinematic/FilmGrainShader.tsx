"use client";

import React, { useEffect, useRef } from "react";
import { Color, Mesh, Program, Renderer, Triangle, Vec2 } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface FilmGrainShaderProps {
  /** Master WebGL toggle from TemplateConfig.enableWebGL */
  enabled?: boolean;
  /** Tungsten amber accent color (hex) */
  accentColor?: string;
  /** Global motion speed multiplier */
  motionSpeed?: number;
  /** Container className */
  className?: string;
}

interface FilmGrainCanvasProps {
  isVisible: boolean;
  dpr: number;
  accentColor: string;
  motionSpeed: number;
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

/**
 * Pure WebGL1-safe atmospheric 35mm film grain & warm anamorphic lens flare shader.
 * Avoids fwidth(), dFdx/dFdy, texelFetch, and all WebGL2-only builtins.
 */
const FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform vec3 uAccent;

  varying vec2 vUv;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float softNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i + vec2(0.0, 0.0)), hash12(i + vec2(1.0, 0.0)), u.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);

    // 24 FPS stepped film cadence for authentic silver-halide grain
    float frameTick = floor(uTime * 24.0);
    float fineGrain = hash12(gl_FragCoord.xy + vec2(frameTick * 17.3, frameTick * 9.1));
    float coarseGrain = hash12(floor(gl_FragCoord.xy * 0.5) + vec2(frameTick * 5.7, frameTick * 13.7));
    float grain = (fineGrain * 0.65 + coarseGrain * 0.35);

    // Subtle tungsten anamorphic horizontal lens flare streak
    vec2 pointerOffset = (uMouse - 0.5) * vec2(0.14, 0.08);
    float flareY = 0.48 + sin(uTime * 0.28) * 0.025 + pointerOffset.y;
    float flareX = 0.52 + cos(uTime * 0.19) * 0.06 + pointerOffset.x;

    float dy = abs(uv.y - flareY);
    float dx = abs(uv.x - flareX);

    // Thin horizontal anamorphic streak + broader warm halo
    float streakCore = exp(-dy * 46.0) * exp(-dx * 2.1);
    float streakWide = exp(-dy * 11.0) * exp(-dx * 1.15) * 0.42;
    float anamorphicFlare = (streakCore * 0.55 + streakWide * 0.45);

    // Subtle secondary lens bokeh ghost on opposite axis
    vec2 ghostPos = vec2(1.0 - flareX, 1.0 - flareY);
    float ghostDist = length((uv - ghostPos) * vec2(aspect * 0.65, 1.0));
    float bokehGhost = smoothstep(0.32, 0.02, ghostDist) * 0.16;

    // Gentle projector edge halation at horizon corners
    float drift = softNoise(vec2(uv.x * 2.2 + uTime * 0.05, uv.y * 1.8 - uTime * 0.04));
    float warmMist = smoothstep(0.95, 0.15, length((uv - vec2(0.5, 0.46)) * vec2(aspect * 0.55, 1.0))) * drift * 0.12;

    // Combine warm tungsten flare + neutral silver-halide grain
    vec3 tungstenWarm = mix(vec3(1.0, 0.86, 0.58), uAccent, 0.68);
    vec3 grainTint = vec3(0.88, 0.86, 0.82) * grain;

    vec3 color = tungstenWarm * (anamorphicFlare * 0.58 + bokehGhost + warmMist);
    color += grainTint * 0.18;

    // Subtle vertical vignette falloff near extreme top/bottom letterbox seam
    float edgeMask = smoothstep(0.0, 0.12, uv.y) * smoothstep(1.0, 0.88, uv.y);

    float alpha = clamp(
      (anamorphicFlare * 0.34 + bokehGhost * 0.45 + warmMist * 0.45) * edgeMask +
        grain * 0.085,
      0.0,
      0.42
    );

    gl_FragColor = vec4(color, alpha);
  }
`;

function safeParseColor(hex: string, fallback: string): Color {
  try {
    return new Color(hex);
  } catch {
    return new Color(fallback);
  }
}

function hasValidUniformLocations(program: Program | null): boolean {
  if (!program || !program.program) return false;
  const locations = (
    program as unknown as { uniformLocations?: Map<unknown, unknown> }
  ).uniformLocations;
  return Boolean(locations && locations.size > 0);
}

function FilmGrainCanvas({
  isVisible,
  dpr,
  accentColor,
  motionSpeed,
}: FilmGrainCanvasProps) {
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

  useEffect(() => {
    const program = programRef.current;
    if (!program || !hasValidUniformLocations(program)) return;
    if (program.uniforms?.uAccent) {
      program.uniforms.uAccent.value = safeParseColor(accentColor, "#EAB308");
    }
  }, [accentColor]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let renderer: Renderer | null = null;
    try {
      renderer = new Renderer({
        dpr: Math.min(dpr, 1.5),
        alpha: true,
        premultipliedAlpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    const gl = renderer.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.canvas.style.width = "100%";
    gl.canvas.style.height = "100%";
    gl.canvas.style.display = "block";
    container.appendChild(gl.canvas);

    let program: Program;
    let mesh: Mesh;
    const resolution = new Vec2(
      Math.max(container.clientWidth, 1),
      Math.max(container.clientHeight, 1)
    );
    const mouse = new Vec2(0.5, 0.5);
    const targetMouse = new Vec2(0.5, 0.5);

    try {
      const geometry = new Triangle(gl);
      program = new Program(gl, {
        vertex: VERTEX_SHADER,
        fragment: FRAGMENT_SHADER,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uResolution: { value: resolution },
          uMouse: { value: mouse },
          uAccent: { value: safeParseColor(accentColor, "#EAB308") },
        },
      });
      mesh = new Mesh(gl, { geometry, program });
    } catch {
      if (gl.canvas.parentNode === container) {
        container.removeChild(gl.canvas);
      }
      return;
    }

    if (!hasValidUniformLocations(program)) {
      if (gl.canvas.parentNode === container) {
        container.removeChild(gl.canvas);
      }
      return;
    }

    programRef.current = program;

    let rafId = 0;
    let disposed = false;
    let contextLost = false;
    let lastTimestamp = performance.now();
    let elapsed = 0;

    const safeRender = () => {
      if (
        disposed ||
        contextLost ||
        !renderer ||
        gl.isContextLost() ||
        !hasValidUniformLocations(program)
      ) {
        return;
      }
      try {
        renderer.render({ scene: mesh });
      } catch {
        contextLost = true;
      }
    };

    const resize = () => {
      if (!container || !renderer || disposed || contextLost) return;
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      renderer.setSize(width, height);
      resolution.set(width, height);
      safeRender();
    };

    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isVisibleRef.current || contextLost) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = 1 - (e.clientY - rect.top) / rect.height;
      targetMouse.set(
        Math.max(0, Math.min(1, nx)),
        Math.max(0, Math.min(1, ny))
      );
    };

    gl.canvas.addEventListener("webglcontextlost", handleContextLost, false);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || contextLost || !isVisibleRef.current || !renderer) return;

      const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;

      elapsed += dt * speedRef.current;
      mouse.x += (targetMouse.x - mouse.x) * 0.05;
      mouse.y += (targetMouse.y - mouse.y) * 0.05;
      program.uniforms.uTime.value = elapsed;
      safeRender();

      if (!contextLost) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (disposed || contextLost || rafId !== 0 || !isVisibleRef.current) {
        return;
      }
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
      gl.canvas.removeEventListener("webglcontextlost", handleContextLost);
      window.removeEventListener("pointermove", handlePointerMove);
      programRef.current = null;
      if (gl.canvas.parentNode === container) {
        container.removeChild(gl.canvas);
      }
      if (!gl.isContextLost()) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }, [dpr]);

  return <div ref={hostRef} aria-hidden="true" className="h-full w-full" />;
}

/**
 * Subtle OGL WebGL1-safe atmospheric film-grain & warm anamorphic lens flare overlay,
 * wrapped in ViewportWebGLGuard with a pure-CSS fallback when WebGL is disabled.
 */
export function FilmGrainShader({
  enabled = true,
  accentColor = "#EAB308",
  motionSpeed = 1,
  className,
}: FilmGrainShaderProps) {
  const cssFallback = (
    <div aria-hidden="true" className="relative h-full w-full overflow-hidden">
      {/* Horizontal tungsten anamorphic lens flare streak */}
      <div
        className="absolute inset-x-0 top-[47%] h-[2px] opacity-35 blur-[2px]"
        style={{
          background: `linear-gradient(90deg, transparent 5%, ${accentColor} 50%, transparent 95%)`,
        }}
      />
      <div
        className="absolute inset-x-[10%] top-[44%] h-14 opacity-15 blur-2xl"
        style={{
          background: `radial-gradient(ellipse at center, ${accentColor}, transparent 72%)`,
        }}
      />
      {/* Subtle 35mm matte atmospheric grain dots */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.65) 0.5px, transparent 0.5px)",
          backgroundSize: "3px 3px",
        }}
      />
    </div>
  );

  return (
    <ViewportWebGLGuard
      enabled={enabled}
      fallback={cssFallback}
      maxDesktopDpr={1.5}
      maxMobileDpr={1.25}
      className={cn("pointer-events-none h-full w-full", className)}
    >
      {({ isVisible, dpr }) => (
        <FilmGrainCanvas
          isVisible={isVisible}
          dpr={dpr}
          accentColor={accentColor}
          motionSpeed={motionSpeed}
        />
      )}
    </ViewportWebGLGuard>
  );
}
