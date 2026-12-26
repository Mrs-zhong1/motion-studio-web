"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface SpatialCamera3DStageProps {
  /** Primary metallic sculptural accent color (hex) */
  accentColor?: string;
  /** Deep studio backdrop & volumetric fog color (hex) */
  bgColor?: string;
  /** Normalized camera orbit / dolly progress (0..1) */
  cameraProgress?: number;
  /** Optional scroll-linked progress override (0..1) for templates */
  scrollProgress?: number;
  /** Ambient sculpture rotation & ring drift speed */
  speed?: number;
  /** Show subtle architectural corner crosshairs and telemetry HUD */
  showHud?: boolean;
  /** External toggle for WebGL rendering */
  enabled?: boolean;
  /** Container className */
  className?: string;
}

interface SpatialCanvasProps {
  accentColor: string;
  bgColor: string;
  progress: number;
  speed: number;
  isVisible: boolean;
  dpr: number;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function createStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  accentHex: string,
  bgHex: string
): THREE.Texture | null {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(bgHex);

    const accent = new THREE.Color(accentHex);
    const coolTint = accent.clone().offsetHSL(0.45, -0.1, 0.15);

    // Key overhead softbox
    const keyPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 7),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#FFF6E5").lerp(accent, 0.35),
        side: THREE.DoubleSide,
      })
    );
    keyPanel.position.set(4, 7, 5);
    keyPanel.lookAt(0, 0, 0);
    envScene.add(keyPanel);

    // Cool architectural rim panel
    const rimPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 12),
      new THREE.MeshBasicMaterial({
        color: coolTint,
        side: THREE.DoubleSide,
      })
    );
    rimPanel.position.set(-8, 2, -5);
    rimPanel.lookAt(0, 0, 0);
    envScene.add(rimPanel);

    // Warm floor bounce strip
    const floorStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 4),
      new THREE.MeshBasicMaterial({
        color: accent.clone().multiplyScalar(0.85),
        side: THREE.DoubleSide,
      })
    );
    floorStrip.position.set(0, -6, 3);
    floorStrip.lookAt(0, 0, 0);
    envScene.add(floorStrip);

    const envRT = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    keyPanel.geometry.dispose();
    (keyPanel.material as THREE.Material).dispose();
    rimPanel.geometry.dispose();
    (rimPanel.material as THREE.Material).dispose();
    floorStrip.geometry.dispose();
    (floorStrip.material as THREE.Material).dispose();

    return envRT.texture;
  } catch {
    return null;
  }
}

function SpatialCameraCanvas({
  accentColor,
  bgColor,
  progress,
  speed,
  isVisible,
  dpr,
}: SpatialCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ accentColor, bgColor, progress, speed, isVisible });
  stateRef.current = { accentColor, bgColor, progress, speed, isVisible };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(dpr, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialBg = new THREE.Color(stateRef.current.bgColor);
    const initialAccent = new THREE.Color(stateRef.current.accentColor);
    scene.background = initialBg;
    scene.fog = new THREE.FogExp2(initialBg.getHex(), 0.055);

    const envTexture = createStudioEnvironment(
      renderer,
      stateRef.current.accentColor,
      stateRef.current.bgColor
    );
    if (envTexture) {
      scene.environment = envTexture;
    }

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.35, 7.2);

    // 3-point studio lighting
    const ambient = new THREE.AmbientLight("#ffffff", 0.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight("#FFF4DF", 2.4);
    keyLight.position.set(5.5, 6.5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight("#7DD3FC", 26, 26, 1.8);
    rimLight.position.set(-5.2, 2.8, -4.5);
    scene.add(rimLight);

    const accentFillLight = new THREE.PointLight(initialAccent, 22, 22, 1.6);
    accentFillLight.position.set(3.5, -3.2, 3.8);
    scene.add(accentFillLight);

    // Master sculpture group
    const monolithGroup = new THREE.Group();
    scene.add(monolithGroup);

    // 1. Primary organic metallic torus-knot monolith
    const knotGeometry = new THREE.TorusKnotGeometry(1.38, 0.36, 220, 42, 2, 3);
    const knotMaterial = new THREE.MeshPhysicalMaterial({
      color: initialAccent,
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      iridescence: 0.82,
      iridescenceIOR: 1.45,
      iridescenceThicknessRange: [120, 460],
      emissive: initialAccent.clone().multiplyScalar(0.08),
    });
    const knotMesh = new THREE.Mesh(knotGeometry, knotMaterial);
    monolithGroup.add(knotMesh);

    // 2. Sculpted inner architectural core
    const coreGeometry = new THREE.IcosahedronGeometry(0.62, 1);
    const coreMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#F8FAFC"),
      metalness: 0.78,
      roughness: 0.25,
      wireframe: true,
      transparent: true,
      opacity: 0.24,
    });
    const coreMesh = new THREE.Mesh(coreGeometry, coreMaterial);
    monolithGroup.add(coreMesh);

    // 3. Orbiting glass rings
    const ringGeoA = new THREE.TorusGeometry(2.35, 0.032, 24, 140);
    const ringMatA = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#E2E8F0"),
      metalness: 0.12,
      roughness: 0.08,
      transmission: 0.72,
      thickness: 0.4,
      transparent: true,
      opacity: 0.65,
      clearcoat: 1,
    });
    const ringA = new THREE.Mesh(ringGeoA, ringMatA);
    ringA.rotation.set(Math.PI * 0.34, Math.PI * 0.12, 0);
    monolithGroup.add(ringA);

    const ringGeoB = new THREE.TorusGeometry(2.85, 0.02, 20, 140);
    const ringMatB = new THREE.MeshPhysicalMaterial({
      color: initialAccent,
      metalness: 0.85,
      roughness: 0.22,
      transparent: true,
      opacity: 0.48,
    });
    const ringB = new THREE.Mesh(ringGeoB, ringMatB);
    ringB.rotation.set(-Math.PI * 0.28, Math.PI * 0.24, 0.2);
    monolithGroup.add(ringB);

    // 4. Subtle volumetric floating motes
    const moteCount = 160;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i += 1) {
      const radius = 3.2 + Math.random() * 5.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      motePositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      motePositions[i * 3 + 1] = radius * Math.cos(phi) * 0.72;
      motePositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: initialAccent.clone().lerp(new THREE.Color("#FFFFFF"), 0.55),
      size: 0.055,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // Pointer parallax state
    const targetParallax = { x: 0, y: 0 };
    const currentParallax = { x: 0, y: 0 };
    let smoothProgress = clamp01(stateRef.current.progress);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetParallax.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetParallax.y = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const handlePointerLeave = () => {
      targetParallax.x = 0;
      targetParallax.y = 0;
    };
    host.addEventListener("pointermove", handlePointerMove, { passive: true });
    host.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    const resize = () => {
      if (!renderer || !host) return;
      const w = Math.max(host.clientWidth, 1);
      const h = Math.max(host.clientHeight, 1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(host);

    let lastAccent = stateRef.current.accentColor;
    let lastBg = stateRef.current.bgColor;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const s = stateRef.current;
      if (!s.isVisible) return;

      elapsed += dt * Math.max(0.1, s.speed);

      if (s.accentColor !== lastAccent) {
        lastAccent = s.accentColor;
        const c = new THREE.Color(s.accentColor);
        knotMaterial.color.copy(c);
        knotMaterial.emissive.copy(c).multiplyScalar(0.08);
        ringMatB.color.copy(c);
        accentFillLight.color.copy(c);
        moteMat.color.copy(c).lerp(new THREE.Color("#FFFFFF"), 0.55);
      }

      if (s.bgColor !== lastBg) {
        lastBg = s.bgColor;
        const b = new THREE.Color(s.bgColor);
        scene.background = b;
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.copy(b);
        }
      }

      smoothProgress += (clamp01(s.progress) - smoothProgress) * 0.08;
      currentParallax.x += (targetParallax.x - currentParallax.x) * 0.06;
      currentParallax.y += (targetParallax.y - currentParallax.y) * 0.06;

      // Scroll / cameraProgress drives orbit azimuth, dolly-in, and vertical elevation
      const azimuth = smoothProgress * Math.PI * 1.45 + currentParallax.x * 0.42;
      const radius = 7.4 - smoothProgress * 2.15;
      const elevation = -0.35 + smoothProgress * 1.65 + currentParallax.y * 0.55;

      camera.position.set(
        Math.sin(azimuth) * radius,
        elevation,
        Math.cos(azimuth) * radius
      );
      camera.lookAt(0, smoothProgress * 0.15, 0);

      // Organic sculpture drift
      knotMesh.rotation.y = elapsed * 0.28;
      knotMesh.rotation.x = Math.sin(elapsed * 0.22) * 0.18;
      coreMesh.rotation.y = -elapsed * 0.45;
      coreMesh.rotation.z = elapsed * 0.2;

      ringA.rotation.z = elapsed * 0.22;
      ringA.rotation.x = Math.PI * 0.34 + Math.sin(elapsed * 0.3) * 0.08;
      ringB.rotation.z = -elapsed * 0.16;
      ringB.rotation.y = Math.PI * 0.24 + Math.cos(elapsed * 0.25) * 0.1;

      motes.rotation.y = elapsed * 0.04;

      renderer?.render(scene, camera);
    };

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      host.removeEventListener("pointermove", handlePointerMove);
      host.removeEventListener("pointerleave", handlePointerLeave);
      knotGeometry.dispose();
      knotMaterial.dispose();
      coreGeometry.dispose();
      coreMaterial.dispose();
      ringGeoA.dispose();
      ringMatA.dispose();
      ringGeoB.dispose();
      ringMatB.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      envTexture?.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [dpr]);

  return (
    <div
      ref={hostRef}
      className="h-full w-full"
      style={{ backgroundColor: bgColor }}
    />
  );
}

export function SpatialCamera3DStage({
  accentColor = "#D4AF37",
  bgColor = "#0B2239",
  cameraProgress = 0.25,
  scrollProgress,
  speed = 1,
  showHud = true,
  enabled = true,
  className,
}: SpatialCamera3DStageProps) {
  const effectiveProgress = clamp01(scrollProgress ?? cameraProgress);
  const azimuthDeg = Math.round(effectiveProgress * 260);
  const dollyMeters = (7.4 - effectiveProgress * 2.15).toFixed(2);
  const elevationMeters = (-0.35 + effectiveProgress * 1.65).toFixed(2);

  const fallback = (
    <div
      aria-hidden="true"
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      style={{
        backgroundColor: bgColor,
        backgroundImage: `radial-gradient(circle at 50% 48%, ${accentColor}52 0%, ${accentColor}1a 26%, transparent 64%), radial-gradient(circle at 22% 24%, rgba(125,211,252,0.18), transparent 45%)`,
      }}
    >
      <div
        className="h-44 w-44 rounded-full border opacity-60 blur-[1px]"
        style={{
          borderColor: `${accentColor}88`,
          boxShadow: `0 0 60px ${accentColor}44, inset 0 0 40px ${accentColor}33`,
        }}
      />
    </div>
  );

  return (
    <div
      className={cn(
        "relative h-full min-h-[380px] w-full overflow-hidden rounded-2xl",
        className
      )}
      style={{ backgroundColor: bgColor }}
    >
      <ViewportWebGLGuard
        enabled={enabled}
        fallback={fallback}
        className="h-full w-full"
      >
        {({ isVisible, dpr }) => (
          <SpatialCameraCanvas
            accentColor={accentColor}
            bgColor={bgColor}
            progress={effectiveProgress}
            speed={speed}
            isVisible={isVisible}
            dpr={dpr}
          />
        )}
      </ViewportWebGLGuard>

      {showHud && (
        <div className="pointer-events-none absolute inset-0 select-none">
          {/* Architectural corner crosshairs */}
          <span className="absolute left-4 top-4 font-mono text-xs text-white/45">+</span>
          <span className="absolute right-4 top-4 font-mono text-xs text-white/45">+</span>
          <span className="absolute bottom-4 left-4 font-mono text-xs text-white/45">+</span>
          <span className="absolute bottom-4 right-4 font-mono text-xs text-white/45">+</span>

          {/* Top-left studio badge */}
          <div className="absolute left-9 top-4 flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-white/60 uppercase">
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor: accentColor,
                boxShadow: `0 0 10px ${accentColor}`,
              }}
            />
            <span>SPATIAL CAM · 3-PT STUDIO</span>
          </div>

          {/* Bottom-right live camera telemetry */}
          <div className="absolute bottom-4 right-9 flex items-center gap-3 rounded-full border border-white/10 bg-black/30 px-3 py-1 font-mono text-[10px] tracking-wider text-white/65 backdrop-blur-md">
            <span>AZ {String(azimuthDeg).padStart(3, "0")}°</span>
            <span className="text-white/25">|</span>
            <span>Z {dollyMeters}m</span>
            <span className="text-white/25">|</span>
            <span>Y {elevationMeters}m</span>
          </div>
        </div>
      )}
    </div>
  );
}
