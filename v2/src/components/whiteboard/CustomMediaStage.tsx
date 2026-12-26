"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mesh, Program, Renderer, Texture, Triangle } from "ogl";
import { ViewportWebGLGuard } from "@/lib/motion";
import type { CustomMediaConfig } from "@/lib/whiteboard";
import { cn } from "@/lib/utils";

export interface CustomMediaStageProps {
  media: CustomMediaConfig;
  scrollProgress?: number;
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

const LIQUID_RIPPLE_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform sampler2D uTexture;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uImageSize;
uniform vec2 uMouse;
uniform float uRippleStrength;
uniform float uFocalY;
uniform float uScrollZoom;

varying vec2 vUv;

vec2 computeCoverUv(vec2 uv, vec2 viewSize, vec2 imgSize, float focalY) {
  float viewAspect = viewSize.x / max(viewSize.y, 1.0);
  float imgAspect = imgSize.x / max(imgSize.y, 1.0);
  vec2 scale = vec2(1.0);

  if (viewAspect > imgAspect) {
    scale.y = imgAspect / viewAspect;
  } else {
    scale.x = viewAspect / imgAspect;
  }

  // Apply gentle zoom to hide edge refraction seams
  float zoom = 1.04 + clamp(uScrollZoom, 0.0, 0.25);
  scale /= zoom;

  vec2 centered = (uv - 0.5) * scale;
  float yOffset = (0.5 - focalY) * (1.0 - scale.y);
  return centered + 0.5 + vec2(0.0, yOffset);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 mouse = (uMouse - 0.5) * vec2(aspect, 1.0);

  vec2 delta = p - mouse;
  float dist = length(delta);

  // Ambient gentle liquid swell + interactive pointer ripple refraction
  float ambientX = sin(vUv.y * 7.0 + uTime * 0.85) * 0.0028;
  float ambientY = cos(vUv.x * 6.0 - uTime * 0.72) * 0.0028;

  float ring = sin(dist * 24.0 - uTime * 4.8) * exp(-dist * 4.2);
  vec2 dir = dist > 0.0001 ? delta / dist : vec2(0.0);
  vec2 rippleOffset = dir * ring * (0.012 + uRippleStrength * 0.022);

  vec2 baseUv = computeCoverUv(vUv, uResolution, uImageSize, uFocalY);
  vec2 refractedUv = clamp(baseUv + vec2(ambientX, ambientY) + rippleOffset, 0.002, 0.998);

  // Subtle chromatic dispersion along active ripple crests
  vec2 chromaShift = rippleOffset * 0.28;
  float r = texture2D(uTexture, clamp(refractedUv + chromaShift, 0.002, 0.998)).r;
  float g = texture2D(uTexture, refractedUv).g;
  float b = texture2D(uTexture, clamp(refractedUv - chromaShift, 0.002, 0.998)).b;

  // Soft specular highlight on wave crest
  float sheen = max(ring, 0.0) * (0.04 + uRippleStrength * 0.06);
  vec3 col = clamp(vec3(r, g, b) + vec3(sheen), 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`;

const FILM_GRAIN_SVG = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`;

interface LiquidRippleCanvasProps {
  dataUrl: string;
  focalY: number;
  scrollProgress: number;
  isVisible: boolean;
  dpr: number;
  onFallback: () => void;
}

function LiquidRippleCanvas({
  dataUrl,
  focalY,
  scrollProgress,
  isVisible,
  dpr,
  onFallback,
}: LiquidRippleCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const safeDpr = Math.min(dpr, 1.5);
  const stateRef = useRef({
    focalY,
    scrollProgress,
    isVisible,
  });

  stateRef.current = { focalY, scrollProgress, isVisible };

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
      onFallback();
      return;
    }

    const gl = renderer.gl;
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
    });

    const geometry = new Triangle(gl);
    const program = new Program(gl, {
      vertex: VERTEX_SHADER,
      fragment: LIQUID_RIPPLE_FRAGMENT_SHADER,
      uniforms: {
        uTexture: { value: texture },
        uTime: { value: 0 },
        uResolution: { value: [host.clientWidth || 1, host.clientHeight || 1] },
        uImageSize: { value: [16, 9] },
        uMouse: { value: [0.5, 0.5] },
        uRippleStrength: { value: 0.25 },
        uFocalY: { value: stateRef.current.focalY / 100 },
        uScrollZoom: { value: stateRef.current.scrollProgress * 0.12 },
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
      onFallback();
      return;
    }

    const mesh = new Mesh(gl, { geometry, program });

    let textureReady = false;
    let disposed = false;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (disposed) return;
      texture.image = img;
      texture.needsUpdate = true;
      program.uniforms.uImageSize.value = [
        img.naturalWidth || 16,
        img.naturalHeight || 9,
      ];
      textureReady = true;
      renderer?.render({ scene: mesh });
    };
    img.onerror = () => {
      if (!disposed) {
        onFallback();
      }
    };
    img.src = dataUrl;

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
    let rippleEnergy = 0.25;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
      const ny = Math.min(
        Math.max(1 - (e.clientY - rect.top) / rect.height, 0),
        1
      );
      const moveDelta = Math.hypot(nx - targetMouse.x, ny - targetMouse.y);
      targetMouse.x = nx;
      targetMouse.y = ny;
      rippleEnergy = Math.min(1, rippleEnergy + moveDelta * 4.5);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.max(0, Math.min((now - lastTs) / 1000, 0.05));
      lastTs = now;

      const s = stateRef.current;
      if (!s.isVisible || !textureReady) return;

      elapsed += dt;
      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.08;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.08;
      rippleEnergy = Math.max(0.18, rippleEnergy * 0.965);

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uMouse.value = [currentMouse.x, currentMouse.y];
      program.uniforms.uRippleStrength.value = rippleEnergy;
      program.uniforms.uFocalY.value = s.focalY / 100;
      program.uniforms.uScrollZoom.value = s.scrollProgress * 0.12;

      renderer?.render({ scene: mesh });
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      if (canvas.parentNode === host) {
        host.removeChild(canvas);
      }
    };
  }, [dataUrl, safeDpr, onFallback]);

  return <div ref={hostRef} className="h-full w-full" />;
}

export function CustomMediaStage({
  media,
  scrollProgress = 0,
  className,
}: CustomMediaStageProps) {
  const [webglFailed, setWebglFailed] = useState(false);
  const parallaxLayerRef = useRef<HTMLDivElement | null>(null);

  // Reset WebGL fallback flag when switching back to liquid-ripple or changing image
  useEffect(() => {
    setWebglFailed(false);
  }, [media.dataUrl, media.effect]);

  // Smooth 2.5D pointer tilt/translate parallax for 'parallax-dof' mode
  useEffect(() => {
    if (media.effect !== "parallax-dof") return;

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let rafId = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      target.x = (e.clientX / vw - 0.5) * 2;
      target.y = (e.clientY / vh - 0.5) * 2;
    };

    const handlePointerLeave = () => {
      target.x = 0;
      target.y = 0;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    const tick = () => {
      rafId = window.requestAnimationFrame(tick);
      current.x += (target.x - current.x) * 0.065;
      current.y += (target.y - current.y) * 0.065;

      const el = parallaxLayerRef.current;
      if (el) {
        const tx = -current.x * 18;
        const ty = -current.y * 14;
        const rx = current.y * 2.2;
        const ry = -current.x * 2.6;
        const zoom = 1.09 + Math.min(Math.max(scrollProgress, 0), 1) * 0.08;
        el.style.transform = `perspective(1200px) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${zoom.toFixed(3)})`;
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [media.effect, scrollProgress]);

  const objectPosition = `50% ${media.focalY}%`;
  const clampedScroll = Math.min(Math.max(scrollProgress, 0), 1);

  const fallbackImage = (
    <img
      src={media.dataUrl}
      alt={media.fileName ?? "自定义背景图"}
      draggable={false}
      className="h-full w-full object-cover select-none"
      style={{ objectPosition }}
    />
  );

  return (
    <div
      data-custom-media-stage=""
      data-media-effect={media.effect}
      className={cn(
        "relative h-full w-full overflow-hidden bg-black select-none",
        className
      )}
    >
      {/* Inline keyframes for Ken Burns continuous cinematic slow drift */}
      {media.effect === "ken-burns" && (
        <style>{`
          @keyframes wbKenBurnsDrift {
            0% { transform: scale(1.04) translate3d(-1.2%, -0.8%, 0); }
            50% { transform: scale(1.13) translate3d(1.4%, 1.0%, 0); }
            100% { transform: scale(1.04) translate3d(-1.2%, -0.8%, 0); }
          }
        `}</style>
      )}

      {/* Mode 1: Ken Burns */}
      {media.effect === "ken-burns" && (
        <div
          className="h-full w-full will-change-transform"
          style={{
            transform: `scale(${(1 + clampedScroll * 0.14).toFixed(3)})`,
            transition: "transform 180ms ease-out",
          }}
        >
          <img
            src={media.dataUrl}
            alt={media.fileName ?? "自定义背景图"}
            draggable={false}
            className="h-full w-full object-cover will-change-transform"
            style={{
              objectPosition,
              animation: "wbKenBurnsDrift 24s ease-in-out infinite",
            }}
          />
        </div>
      )}

      {/* Mode 2: 2.5D Parallax + Depth-of-Field Edge Blur */}
      {media.effect === "parallax-dof" && (
        <>
          <div
            ref={parallaxLayerRef}
            className="h-full w-full will-change-transform"
            style={{
              transform: `scale(${(1.09 + clampedScroll * 0.08).toFixed(3)})`,
            }}
          >
            {fallbackImage}
          </div>
          {/* Subtle optical depth-of-field edge blur ring (crisp center, soft edges) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backdropFilter: "blur(5px)",
              WebkitBackdropFilter: "blur(5px)",
              maskImage:
                "radial-gradient(ellipse 62% 58% at 50% 50%, transparent 48%, rgba(0,0,0,0.85) 100%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 62% 58% at 50% 50%, transparent 48%, rgba(0,0,0,0.85) 100%)",
            }}
          />
        </>
      )}

      {/* Mode 3: Liquid Ripple WebGL1 OGL Shader with clean <img> fallback */}
      {media.effect === "liquid-ripple" && (
        <div className="relative h-full w-full">
          {/* Instant crisp image underneath to prevent any blank frame while WebGL initializes */}
          <div className="absolute inset-0">{fallbackImage}</div>
          {!webglFailed && (
            <ViewportWebGLGuard
              enabled={true}
              fallback={fallbackImage}
              className="absolute inset-0 h-full w-full"
            >
              {({ isVisible, dpr }) => (
                <LiquidRippleCanvas
                  dataUrl={media.dataUrl}
                  focalY={media.focalY}
                  scrollProgress={clampedScroll}
                  isVisible={isVisible}
                  dpr={dpr}
                  onFallback={() => setWebglFailed(true)}
                />
              )}
            </ViewportWebGLGuard>
          )}
        </div>
      )}

      {/* Mode 4: Serene Filmic Soft-Blur Atmosphere */}
      {media.effect === "soft-blur" && (
        <img
          src={media.dataUrl}
          alt={media.fileName ?? "自定义背景图"}
          draggable={false}
          className="h-full w-full object-cover"
          style={{
            objectPosition,
            filter: "blur(10px) saturate(1.08)",
            transform: `scale(${(1.08 + clampedScroll * 0.06).toFixed(3)})`,
            transition: "transform 240ms ease-out",
          }}
        />
      )}

      {/* Mode 5: Static Crisp Full-Bleed Image */}
      {media.effect === "static" && fallbackImage}

      {/* Smooth dark readability scrim so foreground typography is always legible */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          background:
            "radial-gradient(ellipse 90% 80% at 50% 45%, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.96) 100%)",
          opacity: media.dimOpacity,
        }}
      />

      {/* Optional CSS SVG noise film grain overlay */}
      {media.filmGrain && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-overlay"
          style={{
            backgroundImage: FILM_GRAIN_SVG,
            backgroundRepeat: "repeat",
            backgroundSize: "180px 180px",
            opacity: 0.2,
          }}
        />
      )}
    </div>
  );
}
