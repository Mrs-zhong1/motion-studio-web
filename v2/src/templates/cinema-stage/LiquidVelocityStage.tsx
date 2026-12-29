"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mesh, Program, Renderer, Texture, Triangle } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { CINEMA_STAGE_HERO_IMAGE } from "./config";

export interface LiquidVelocityStageProps {
  /** Photograph source URL or dataUrl */
  imageSrc?: string;
  /** Accessible alt text for the underlying photograph */
  alt?: string;
  /** Vertical focal point percentage (0..100, default 50) */
  focalY?: number;
  /** Motion speed multiplier */
  motionSpeed?: number;
  /** Enable WebGL liquid refraction stage */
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

uniform sampler2D uTexture;
uniform float uHasTexture;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uImageRes;
uniform float uFocalY;
uniform vec2 uMouse;
uniform vec2 uVelocity;
uniform float uSpeed;

varying vec2 vUv;

vec2 getCoverUv(vec2 uv, vec2 screenRes, vec2 imgRes, float focalY) {
  float screenAspect = screenRes.x / max(screenRes.y, 1.0);
  float imgAspect = imgRes.x / max(imgRes.y, 1.0);
  vec2 scale = vec2(1.0);

  if (screenAspect > imgAspect) {
    scale.y = imgAspect / screenAspect;
  } else {
    scale.x = screenAspect / imgAspect;
  }

  vec2 offset = vec2(
    (1.0 - scale.x) * 0.5,
    (1.0 - scale.y) * (1.0 - clamp(focalY, 0.0, 1.0))
  );

  return uv * scale + offset;
}

void main() {
  if (uHasTexture < 0.5) {
    gl_FragColor = vec4(0.06, 0.06, 0.07, 0.0);
    return;
  }

  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 diff = (vUv - uMouse) * vec2(aspect, 1.0);
  float dist = length(diff);

  // Smooth Gaussian influence field around cursor
  float field = exp(-dist * dist * 5.2);
  float wideField = exp(-dist * dist * 1.9);

  // Velocity-gated liquid wave refraction (strictly 0 when mouse rests)
  float velMag = clamp(uSpeed, 0.0, 1.35);
  float ripple = sin(dist * 18.0 - uTime * 4.2) * exp(-dist * 3.4);
  float crossRipple = cos((diff.x * 11.0 - diff.y * 9.0) + uTime * 2.6) * wideField;

  vec2 radialDir = dist > 0.0001 ? diff / dist : vec2(0.0);
  vec2 flowOffset =
    uVelocity * field * 0.085 +
    radialDir * ripple * velMag * 0.018 +
    vec2(-uVelocity.y, uVelocity.x) * crossRipple * 0.018;

  vec2 baseUv = getCoverUv(vUv, uResolution, uImageRes, uFocalY);
  vec2 refractedUv = clamp(baseUv - flowOffset, vec2(0.001), vec2(0.999));

  // Subtle optical RGB chromatic dispersion along velocity vector & refraction edge
  float edgeMask = smoothstep(0.04, 0.42, dist) * wideField + field * 0.55;
  vec2 chromaShift =
    (uVelocity * 0.011 + radialDir * ripple * velMag * 0.0045) * edgeMask;

  vec2 uvR = clamp(refractedUv + chromaShift, vec2(0.001), vec2(0.999));
  vec2 uvG = refractedUv;
  vec2 uvB = clamp(refractedUv - chromaShift * 1.15, vec2(0.001), vec2(0.999));

  float r = texture2D(uTexture, uvR).r;
  float g = texture2D(uTexture, uvG).g;
  float b = texture2D(uTexture, uvB).b;
  vec3 color = vec3(r, g, b);

  // Whisper-thin liquid specular sheen only while pointer is moving
  float crest = max(0.0, ripple) * field * velMag * 0.075;
  color += vec3(0.96, 0.92, 0.84) * crest;

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

interface LiquidVelocityCanvasProps {
  imageSrc: string;
  alt: string;
  focalY: number;
  motionSpeed: number;
  isVisible: boolean;
  dpr: number;
}

function LiquidVelocityCanvas({
  imageSrc,
  alt,
  focalY,
  motionSpeed,
  isVisible,
  dpr,
}: LiquidVelocityCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [textureReady, setTextureReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const stateRef = useRef({
    imageSrc,
    focalY,
    motionSpeed,
    isVisible,
  });

  stateRef.current = {
    imageSrc,
    focalY,
    motionSpeed,
    isVisible,
  };

  const textureRef = useRef<Texture | null>(null);
  const programRef = useRef<Program | null>(null);
  const glRef = useRef<Renderer["gl"] | null>(null);

  // Initialize OGL WebGL renderer & quad once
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
    glRef.current = gl;
    gl.clearColor(0, 0, 0, 0);

    const canvas = gl.canvas as HTMLCanvasElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    host.appendChild(canvas);

    const texture = new Texture(gl, {
      generateMipmaps: false,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
      wrapS: gl.CLAMP_TO_EDGE,
      wrapT: gl.CLAMP_TO_EDGE,
      flipY: true,
    });
    textureRef.current = texture;

    const geometry = new Triangle(gl);
    const program = new Program(gl, {
      vertex: VERTEX_SHADER,
      fragment: FRAGMENT_SHADER,
      uniforms: {
        uTexture: { value: texture },
        uHasTexture: { value: 0 },
        uTime: { value: 0 },
        uResolution: { value: [host.clientWidth || 1, host.clientHeight || 1] },
        uImageRes: { value: [1600, 1000] },
        uFocalY: { value: stateRef.current.focalY / 100 },
        uMouse: { value: [0.5, 0.5] },
        uVelocity: { value: [0, 0] },
        uSpeed: { value: 0 },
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

    programRef.current = program;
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

    // Pointer velocity tracking with inertial decay
    const pointer = {
      targetX: 0.5,
      targetY: 0.5,
      currX: 0.5,
      currY: 0.5,
      lastClientX: 0,
      lastClientY: 0,
      hasLast: false,
      targetVx: 0,
      targetVy: 0,
      vx: 0,
      vy: 0,
      speed: 0,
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

      if (!inside) {
        pointer.hasLast = false;
        return;
      }

      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(
        0,
        Math.min(1, 1 - (e.clientY - rect.top) / rect.height)
      );

      pointer.targetX = nx;
      pointer.targetY = ny;

      if (pointer.hasLast) {
        const dx = (e.clientX - pointer.lastClientX) / Math.max(rect.width, 320);
        const dy = -(e.clientY - pointer.lastClientY) / Math.max(rect.height, 320);
        // Clamp impulses so rapid trackpad/mouse flicks stay silky
        pointer.targetVx = Math.max(-0.55, Math.min(0.55, pointer.targetVx + dx * 4.8));
        pointer.targetVy = Math.max(-0.55, Math.min(0.55, pointer.targetVy + dy * 4.8));
      }

      pointer.lastClientX = e.clientX;
      pointer.lastClientY = e.clientY;
      pointer.hasLast = true;
    };

    const handlePointerLeave = () => {
      pointer.hasLast = false;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const renderFrame = (now: number) => {
      rafId = window.requestAnimationFrame(renderFrame);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!stateRef.current.isVisible) {
        return;
      }

      const speedMult = Math.max(0.25, Math.min(2.5, stateRef.current.motionSpeed));
      elapsed += dt * speedMult;

      // Smoothly lerp pointer & decay velocity to crisp photographic stillness
      const posLerp = 1 - Math.exp(-dt * 10.5);
      const velLerp = 1 - Math.exp(-dt * 12.0);
      const decay = Math.exp(-dt * 6.8);

      pointer.currX += (pointer.targetX - pointer.currX) * posLerp;
      pointer.currY += (pointer.targetY - pointer.currY) * posLerp;

      pointer.targetVx *= decay;
      pointer.targetVy *= decay;

      pointer.vx += (pointer.targetVx - pointer.vx) * velLerp;
      pointer.vy += (pointer.targetVy - pointer.vy) * velLerp;

      // Snap tiny residual velocity to 0 for razor-sharp stillness
      if (Math.abs(pointer.vx) < 0.0003) pointer.vx = 0;
      if (Math.abs(pointer.vy) < 0.0003) pointer.vy = 0;

      const instSpeed = Math.hypot(pointer.vx, pointer.vy) * 4.2;
      pointer.speed += (instSpeed - pointer.speed) * velLerp;
      if (pointer.speed < 0.0005) pointer.speed = 0;

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uFocalY.value = stateRef.current.focalY / 100;
      program.uniforms.uMouse.value = [pointer.currX, pointer.currY];
      program.uniforms.uVelocity.value = [pointer.vx, pointer.vy];
      program.uniforms.uSpeed.value = pointer.speed;

      renderer?.render({ scene: mesh });
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      ro.disconnect();
      textureRef.current = null;
      programRef.current = null;
      glRef.current = null;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      if (canvas.parentNode === host) {
        host.removeChild(canvas);
      }
    };
  }, [dpr]);

  // Load or swap image texture whenever imageSrc changes
  useEffect(() => {
    if (webglFailed) return;
    let cancelled = false;
    setTextureReady(false);

    const img = new Image();
    if (/^https?:\/\//i.test(imageSrc)) {
      img.crossOrigin = "anonymous";
    }
    img.decoding = "async";

    img.onload = () => {
      if (cancelled) return;
      const texture = textureRef.current;
      const program = programRef.current;
      if (!texture || !program) return;

      texture.image = img;
      texture.needsUpdate = true;
      program.uniforms.uImageRes.value = [
        img.naturalWidth || 1600,
        img.naturalHeight || 1000,
      ];
      program.uniforms.uHasTexture.value = 1;
      setTextureReady(true);
    };

    img.onerror = () => {
      if (!cancelled) {
        setWebglFailed(true);
      }
    };

    img.src = imageSrc;

    return () => {
      cancelled = true;
    };
  }, [imageSrc, webglFailed]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0E0E10]">
      {/* Underlying crisp photograph prevents load flash & provides fallback */}
      <img
        src={imageSrc}
        alt={alt}
        className={cn(
          "h-full w-full object-cover transition-opacity duration-500",
          textureReady && !webglFailed ? "opacity-0" : "opacity-100"
        )}
        style={{ objectPosition: `50% ${focalY}%` }}
      />
      {!webglFailed && (
        <div
          ref={hostRef}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
        />
      )}
    </div>
  );
}

/**
 * OGL WebGL1-safe velocity-reactive liquid refraction photograph stage.
 * Moving the pointer sweeps silky optical refraction waves and subtle RGB
 * dispersion across the photograph, smoothly damping back to razor-sharp
 * stillness when the pointer rests.
 */
export function LiquidVelocityStage({
  imageSrc = CINEMA_STAGE_HERO_IMAGE,
  alt = "光影剧场主视觉影像",
  focalY = 50,
  motionSpeed = 1,
  enabled = true,
  className,
}: LiquidVelocityStageProps) {
  const staticFallback = (
    <img
      src={imageSrc}
      alt={alt}
      className="h-full w-full object-cover"
      style={{ objectPosition: `50% ${focalY}%` }}
    />
  );

  return (
    <ViewportWebGLGuard
      enabled={enabled}
      maxDesktopDpr={1.5}
      maxMobileDpr={1.5}
      fallback={staticFallback}
      className={cn("h-full w-full", className)}
    >
      {({ isVisible, dpr }) => (
        <LiquidVelocityCanvas
          imageSrc={imageSrc}
          alt={alt}
          focalY={focalY}
          motionSpeed={motionSpeed}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
