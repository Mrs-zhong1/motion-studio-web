"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { ProductFinish } from "./config";
import { PRODUCT_FINISHES, hexToRgbString } from "./config";

export interface Product3DStageProps {
  finish: ProductFinish;
  accentColor: string;
  enableWebGL: boolean;
  motionSpeed: number;
  className?: string;
}

interface FinishMaterialPreset {
  bodyColor: THREE.Color;
  ringColor: THREE.Color;
  capColor: THREE.Color;
  bodyMetalness: number;
  bodyRoughness: number;
  ringMetalness: number;
  ringRoughness: number;
  coreIntensity: number;
}

function getFinishPreset(
  finish: ProductFinish,
  accentHex: string
): FinishMaterialPreset {
  if (finish === "obsidian") {
    return {
      bodyColor: new THREE.Color("#181a20"),
      ringColor: new THREE.Color("#323743"),
      capColor: new THREE.Color("#111318"),
      bodyMetalness: 0.66,
      bodyRoughness: 0.44,
      ringMetalness: 0.82,
      ringRoughness: 0.3,
      coreIntensity: 2.35,
    };
  }
  if (finish === "orange") {
    return {
      bodyColor: new THREE.Color(accentHex || "#F97316"),
      ringColor: new THREE.Color("#262932"),
      capColor: new THREE.Color("#1b1d24"),
      bodyMetalness: 0.46,
      bodyRoughness: 0.32,
      ringMetalness: 0.86,
      ringRoughness: 0.26,
      coreIntensity: 2.0,
    };
  }
  // Default: titanium
  return {
    bodyColor: new THREE.Color("#d5d9e0"),
    ringColor: new THREE.Color("#8b929e"),
    capColor: new THREE.Color("#b8bec9"),
    bodyMetalness: 0.88,
    bodyRoughness: 0.26,
    ringMetalness: 0.92,
    ringRoughness: 0.2,
    coreIntensity: 1.9,
  };
}

/**
 * Generates a procedural brushed-metal CanvasTexture so the cylinder exhibits
 * realistic CNC radial machining grain with zero external texture fetches.
 */
function createBrushedMetalTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, width, height);

    for (let y = 0; y < height; y++) {
      const shade = 112 + Math.floor(Math.sin(y * 0.7) * 10 + (Math.random() - 0.5) * 34);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, width, 1);
    }

    // Fine horizontal lathe streaks
    for (let i = 0; i < 420; i++) {
      const y = Math.random() * height;
      const x = Math.random() * width;
      const w = 40 + Math.random() * 180;
      const alpha = 0.05 + Math.random() * 0.12;
      ctx.fillStyle = Math.random() > 0.5
        ? `rgba(255,255,255,${alpha})`
        : `rgba(20,20,24,${alpha})`;
      ctx.fillRect(x, y, w, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Builds a minimal procedural studio softbox environment for crisp metallic reflections.
 */
function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#070709");

  const panelGeo = new THREE.PlaneGeometry(10, 6);

  const keyMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.6, 2.55, 2.45),
    side: THREE.DoubleSide,
  });
  const keyPanel = new THREE.Mesh(panelGeo, keyMat);
  keyPanel.position.set(6, 5, 5);
  keyPanel.lookAt(0, 0, 0);
  envScene.add(keyPanel);

  const rimMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.4, 1.7, 2.2),
    side: THREE.DoubleSide,
  });
  const rimPanel = new THREE.Mesh(panelGeo, rimMat);
  rimPanel.position.set(-7, 3, -5);
  rimPanel.lookAt(0, 0, 0);
  envScene.add(rimPanel);

  const stripGeo = new THREE.PlaneGeometry(14, 1.4);
  const topStripMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.2, 2.2, 2.25),
    side: THREE.DoubleSide,
  });
  const topStrip = new THREE.Mesh(stripGeo, topStripMat);
  topStrip.position.set(0, 8, 0);
  topStrip.rotation.x = Math.PI / 2;
  envScene.add(topStrip);

  const renderTarget = pmrem.fromScene(envScene, 0.04);

  panelGeo.dispose();
  stripGeo.dispose();
  keyMat.dispose();
  rimMat.dispose();
  topStripMat.dispose();
  pmrem.dispose();

  return renderTarget.texture;
}

interface Product3DCanvasProps {
  finish: ProductFinish;
  accentColor: string;
  motionSpeed: number;
  isVisible: boolean;
  dpr: number;
}

function Product3DCanvas({
  finish,
  accentColor,
  motionSpeed,
  isVisible,
  dpr,
}: Product3DCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Live reactive refs read inside the RAF loop without re-creating the WebGL context
  const finishRef = useRef<ProductFinish>(finish);
  const accentRef = useRef<string>(accentColor);
  const speedRef = useRef<number>(motionSpeed);
  const visibleRef = useRef<boolean>(isVisible);
  const dprRef = useRef<number>(dpr);

  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  useEffect(() => {
    accentRef.current = accentColor;
  }, [accentColor]);

  useEffect(() => {
    speedRef.current = Math.max(0.35, Math.min(motionSpeed || 1, 2.5));
  }, [motionSpeed]);

  useEffect(() => {
    visibleRef.current = isVisible;
  }, [isVisible]);

  useEffect(() => {
    dprRef.current = Math.min(dpr || 1, 1.5);
  }, [dpr]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.55, 6.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(dprRef.current, 1.5));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";

    container.appendChild(renderer.domElement);

    const envTexture = createStudioEnvironment(renderer);
    scene.environment = envTexture;

    const brushedTexture = createBrushedMetalTexture();

    // Disposables tracking for clean unmount
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const initialPreset = getFinishPreset(finishRef.current, accentRef.current);
    const accentThree = new THREE.Color(accentRef.current || "#F97316");

    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initialPreset.bodyColor.clone(),
        metalness: initialPreset.bodyMetalness,
        roughness: initialPreset.bodyRoughness,
        bumpMap: brushedTexture,
        bumpScale: 0.014,
        roughnessMap: brushedTexture,
        envMapIntensity: 1.35,
      })
    );

    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initialPreset.ringColor.clone(),
        metalness: initialPreset.ringMetalness,
        roughness: initialPreset.ringRoughness,
        envMapIntensity: 1.5,
      })
    );

    const capMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initialPreset.capColor.clone(),
        metalness: 0.85,
        roughness: 0.28,
        bumpMap: brushedTexture,
        bumpScale: 0.008,
        envMapIntensity: 1.4,
      })
    );

    const darkCavityMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color("#0b0c10"),
        metalness: 0.35,
        roughness: 0.72,
      })
    );

    const coreEmissiveMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: accentThree.clone(),
        emissive: accentThree.clone(),
        emissiveIntensity: initialPreset.coreIntensity,
        metalness: 0.15,
        roughness: 0.2,
      })
    );

    const glassShellMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#ffffff"),
        metalness: 0.05,
        roughness: 0.08,
        transmission: 0.78,
        thickness: 0.55,
        ior: 1.48,
        transparent: true,
        opacity: 0.72,
      })
    );

    // Master sculpture group
    const sculpture = new THREE.Group();
    scene.add(sculpture);

    // 1. Lower & Upper Brushed Metallic Monolith Cylinders (split to reveal the glowing acoustic chamber)
    const lowerBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.96, 1.02, 1.18, 64, 1)),
      bodyMat
    );
    lowerBody.position.y = -0.84;
    sculpture.add(lowerBody);

    const upperBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.92, 0.96, 0.72, 64, 1)),
      bodyMat
    );
    upperBody.position.y = 0.86;
    sculpture.add(upperBody);

    // Inner dark acoustic core column
    const innerCoreColumn = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.64, 0.64, 1.2, 48)),
      darkCavityMat
    );
    innerCoreColumn.position.y = 0.08;
    sculpture.add(innerCoreColumn);

    // 2. Top Precision Rotary Dial & Braun Index Pip
    const topCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.84, 0.9, 0.14, 64)),
      capMat
    );
    topCap.position.y = 1.29;
    sculpture.add(topCap);

    const topBevelRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.88, 0.032, 20, 72)),
      ringMat
    );
    topBevelRing.rotation.x = Math.PI / 2;
    topBevelRing.position.y = 1.23;
    sculpture.add(topBevelRing);

    const indexPip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.035, 0.24)),
      coreEmissiveMat
    );
    indexPip.position.set(0, 1.37, 0.54);
    sculpture.add(indexPip);

    // Base damping plinth
    const basePlinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.94, 0.98, 0.12, 64)),
      darkCavityMat
    );
    basePlinth.position.y = -1.49;
    sculpture.add(basePlinth);

    const baseRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.99, 0.028, 16, 72)),
      ringMat
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -1.42;
    sculpture.add(baseRing);

    // 3. Glowing Suspended Acoustic Core + Glass Dome
    const coreSphere = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.36, 48, 32)),
      coreEmissiveMat
    );
    coreSphere.position.y = 0.12;
    sculpture.add(coreSphere);

    const coreGlassDome = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.78, 0.78, 0.62, 48, 1, true)),
      glassShellMat
    );
    coreGlassDome.position.y = 0.12;
    sculpture.add(coreGlassDome);

    const glowingEquatorRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.72, 0.022, 16, 72)),
      coreEmissiveMat
    );
    glowingEquatorRing.rotation.x = Math.PI / 2;
    glowingEquatorRing.position.y = 0.12;
    sculpture.add(glowingEquatorRing);

    // 4. Anodized Concentric Acoustic Waveguide Rings (5 precision stacked + tilted rings)
    const concentricRings: {
      mesh: THREE.Mesh;
      baseY: number;
      phase: number;
      tiltX: number;
      tiltZ: number;
    }[] = [];

    const ringSpecs = [
      { radius: 1.34, tube: 0.042, y: 0.44, tiltX: 0.06, tiltZ: -0.04, phase: 0.0 },
      { radius: 1.52, tube: 0.036, y: 0.12, tiltX: -0.04, tiltZ: 0.05, phase: 1.1 },
      { radius: 1.38, tube: 0.04, y: -0.2, tiltX: 0.05, tiltZ: 0.03, phase: 2.2 },
      { radius: 1.18, tube: 0.028, y: -0.58, tiltX: 0.0, tiltZ: 0.0, phase: 3.1 },
      { radius: 1.14, tube: 0.024, y: 0.86, tiltX: 0.0, tiltZ: 0.0, phase: 4.0 },
    ];

    for (const spec of ringSpecs) {
      const mesh = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(spec.radius, spec.tube, 24, 96)),
        ringMat
      );
      mesh.rotation.x = Math.PI / 2 + spec.tiltX;
      mesh.rotation.y = spec.tiltZ;
      mesh.position.y = spec.y;
      sculpture.add(mesh);
      concentricRings.push({
        mesh,
        baseY: spec.y,
        phase: spec.phase,
        tiltX: spec.tiltX,
        tiltZ: spec.tiltZ,
      });
    }

    // 5. Outer Precision Calibration Halo (orbital hairline ring with 4 micro-nodes)
    const haloGroup = new THREE.Group();
    haloGroup.position.y = 0.12;
    haloGroup.rotation.z = 0.18;
    haloGroup.rotation.x = 0.22;
    sculpture.add(haloGroup);

    const haloRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.88, 0.008, 12, 120)),
      ringMat
    );
    haloRing.rotation.x = Math.PI / 2;
    haloGroup.add(haloRing);

    const nodeGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.06));
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const node = new THREE.Mesh(nodeGeo, i === 0 ? coreEmissiveMat : ringMat);
      node.position.set(Math.cos(angle) * 1.88, 0, Math.sin(angle) * 1.88);
      haloGroup.add(node);
    }

    // 6. Studio 3-Point + Rim Lighting
    const ambientLight = new THREE.AmbientLight("#d8dee9", 0.35);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight("#fff8f0", 2.4);
    keyLight.position.set(4.5, 5.5, 4.2);
    scene.add(keyLight);

    const coolRimLight = new THREE.DirectionalLight("#a5c8ff", 2.1);
    coolRimLight.position.set(-5.2, 2.4, -4.5);
    scene.add(coolRimLight);

    const accentRimLight = new THREE.PointLight(accentThree.clone(), 4.2, 11, 1.5);
    accentRimLight.position.set(2.8, -0.4, -2.6);
    scene.add(accentRimLight);

    const coreGlowLight = new THREE.PointLight(accentThree.clone(), 2.8, 5, 2);
    coreGlowLight.position.set(0, 0.12, 0.9);
    scene.add(coreGlowLight);

    // Pointer interaction state
    let pointerDown = false;
    let lastX = 0;
    let lastY = 0;
    let targetRotY = -0.35;
    let targetRotX = 0.16;
    let currentRotY = -0.35;
    let currentRotX = 0.16;
    let hoverTiltX = 0;
    let hoverTiltY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      pointerDown = true;
      lastX = e.clientX;
      lastY = e.clientY;
      setIsDragging(true);
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        hoverTiltY = nx * 0.18;
        hoverTiltX = ny * 0.12;
      }

      if (!pointerDown) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      targetRotY += dx * 0.009;
      targetRotX = Math.max(-0.55, Math.min(0.68, targetRotX + dy * 0.007));
    };

    const handlePointerUp = (e: PointerEvent) => {
      pointerDown = false;
      setIsDragging(false);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore if pointer capture was not active
      }
    };

    const handlePointerLeave = () => {
      hoverTiltX = 0;
      hoverTiltY = 0;
      if (pointerDown) {
        pointerDown = false;
        setIsDragging(false);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", handlePointerDown);
    domEl.addEventListener("pointermove", handlePointerMove);
    domEl.addEventListener("pointerup", handlePointerUp);
    domEl.addEventListener("pointercancel", handlePointerUp);
    domEl.addEventListener("pointerleave", handlePointerLeave);

    // ResizeObserver for crisp responsive framing
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 1);
      const h = Math.max(Math.floor(entry.contentRect.height), 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(dprRef.current, 1.5));
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    // Animation loop with offscreen pause
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    const targetAccentColor = new THREE.Color();

    const animate = (now: number) => {
      if (!visibleRef.current) {
        rafId = 0;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const speed = speedRef.current;
      elapsed += dt * speed;

      // Idle turntable drift when not dragging
      if (!pointerDown) {
        targetRotY += dt * 0.24 * speed;
      }

      // Smooth damped rotation
      const lerpAlpha = 1 - Math.exp(-8.5 * dt);
      currentRotY += (targetRotY + hoverTiltY - currentRotY) * lerpAlpha;
      currentRotX += (targetRotX + hoverTiltX - currentRotX) * lerpAlpha;

      sculpture.rotation.y = currentRotY;
      sculpture.rotation.x = currentRotX;
      sculpture.position.y = Math.sin(elapsed * 1.15) * 0.06;

      // Subtle concentric waveguide ring breathing & micro-tilt
      for (const item of concentricRings) {
        item.mesh.position.y =
          item.baseY + Math.sin(elapsed * 1.6 + item.phase) * 0.025;
        item.mesh.rotation.x =
          Math.PI / 2 + item.tiltX + Math.sin(elapsed * 0.9 + item.phase) * 0.025;
      }

      // Halo orbit
      haloGroup.rotation.y = -elapsed * 0.35;

      // Smooth finish material & accent color interpolation
      const preset = getFinishPreset(finishRef.current, accentRef.current);
      targetAccentColor.set(accentRef.current || "#F97316");
      const matLerp = 1 - Math.exp(-6.5 * dt);

      bodyMat.color.lerp(preset.bodyColor, matLerp);
      bodyMat.metalness += (preset.bodyMetalness - bodyMat.metalness) * matLerp;
      bodyMat.roughness += (preset.bodyRoughness - bodyMat.roughness) * matLerp;

      ringMat.color.lerp(preset.ringColor, matLerp);
      ringMat.metalness += (preset.ringMetalness - ringMat.metalness) * matLerp;
      ringMat.roughness += (preset.ringRoughness - ringMat.roughness) * matLerp;

      capMat.color.lerp(preset.capColor, matLerp);

      coreEmissiveMat.color.lerp(targetAccentColor, matLerp);
      coreEmissiveMat.emissive.lerp(targetAccentColor, matLerp);
      const pulse = 0.85 + Math.sin(elapsed * 2.6) * 0.22;
      coreEmissiveMat.emissiveIntensity = preset.coreIntensity * pulse;

      accentRimLight.color.lerp(targetAccentColor, matLerp);
      coreGlowLight.color.lerp(targetAccentColor, matLerp);
      coreGlowLight.intensity = 2.4 * pulse;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    const startLoop = () => {
      if (rafId === 0 && visibleRef.current) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(animate);
      }
    };

    // Expose a lightweight watcher for visibility transitions via interval-free effect below
    const visibilityTrigger = () => startLoop();
    container.addEventListener("p3d-resume", visibilityTrigger);

    // Render initial frame & start if visible
    renderer.render(scene, camera);
    startLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      container.removeEventListener("p3d-resume", visibilityTrigger);
      resizeObserver.disconnect();
      domEl.removeEventListener("pointerdown", handlePointerDown);
      domEl.removeEventListener("pointermove", handlePointerMove);
      domEl.removeEventListener("pointerup", handlePointerUp);
      domEl.removeEventListener("pointercancel", handlePointerUp);
      domEl.removeEventListener("pointerleave", handlePointerLeave);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      brushedTexture.dispose();
      envTexture.dispose();
      renderer.dispose();

      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  // Resume RAF loop whenever ViewportWebGLGuard reports isVisible = true again
  useEffect(() => {
    if (isVisible && hostRef.current) {
      hostRef.current.dispatchEvent(new Event("p3d-resume"));
    }
  }, [isVisible]);

  return (
    <div
      ref={hostRef}
      aria-label="AURA ONE 3D 交互式声学单体模型，可拖拽旋转观察"
      className={cn(
        "h-full w-full touch-none select-none",
        isDragging ? "cursor-grabbing" : "cursor-grab"
      )}
    />
  );
}

/**
 * Clean industrial-design CSS/SVG fallback when WebGL is disabled, unsupported,
 * or prefers-reduced-motion is active.
 */
function Product3DFallback({
  finish,
  accentColor,
}: {
  finish: ProductFinish;
  accentColor: string;
}) {
  const accentRgb = hexToRgbString(accentColor);
  const finishInfo =
    PRODUCT_FINISHES.find((f) => f.id === finish) ?? PRODUCT_FINISHES[0];

  const cylinderGradient =
    finish === "obsidian"
      ? "linear-gradient(90deg, #101217 0%, #2b2f3a 35%, #16181f 68%, #0c0d11 100%)"
      : finish === "orange"
        ? `linear-gradient(90deg, #9a3412 0%, ${accentColor} 38%, #c2410c 72%, #7c2d12 100%)`
        : "linear-gradient(90deg, #7f8794 0%, #eef0f4 36%, #adb4c0 68%, #5f6673 100%)";

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      style={{
        background: `radial-gradient(circle at 50% 48%, rgba(${accentRgb}, 0.14) 0%, rgba(16,18,24,0.6) 44%, #070709 78%)`,
      }}
    >
      {/* Concentric engineering reticle */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-[260px] w-[260px] rounded-full border border-white/10 sm:h-[320px] sm:w-[320px]" />
        <div className="absolute h-[200px] w-[200px] rounded-full border border-dashed border-white/15 sm:h-[246px] sm:w-[246px]" />
      </div>

      {/* Sculpted CSS Monolith Silhouette */}
      <div className="relative flex flex-col items-center">
        {/* Top rotary dial */}
        <div
          className="relative h-5 w-28 rounded-t-full border border-white/20"
          style={{ background: cylinderGradient }}
        >
          <span
            className="absolute right-6 top-1.5 h-1.5 w-4 rounded-full"
            style={{ backgroundColor: accentColor }}
          />
        </div>

        {/* Upper titanium cylinder */}
        <div
          className="h-16 w-32 border-x border-white/15"
          style={{ background: cylinderGradient }}
        />

        {/* Suspended glowing acoustic core */}
        <div className="relative flex h-20 w-36 items-center justify-center">
          <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-white/20" />
          <div
            className="h-12 w-12 rounded-full border border-white/30"
            style={{
              backgroundColor: accentColor,
              boxShadow: `0 0 36px rgba(${accentRgb}, 0.72), inset 0 0 12px rgba(255,255,255,0.45)`,
            }}
          />
        </div>

        {/* Lower titanium cylinder */}
        <div
          className="h-24 w-32 rounded-b-xl border-x border-b border-white/15"
          style={{ background: cylinderGradient }}
        />

        <span className="mt-5 font-mono text-[10px] tracking-[0.22em] text-zinc-400 uppercase">
          {finishInfo.code} · STATIC SCHEMATIC VIEW
        </span>
      </div>
    </div>
  );
}

export function Product3DStage({
  finish,
  accentColor,
  enableWebGL,
  motionSpeed,
  className,
}: Product3DStageProps) {
  const accentRgb = hexToRgbString(accentColor);
  const finishInfo =
    PRODUCT_FINISHES.find((f) => f.id === finish) ?? PRODUCT_FINISHES[0];

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/10 bg-[#0b0c10]",
        className
      )}
    >
      {/* Subtle studio radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 45%, rgba(${accentRgb}, 0.14) 0%, rgba(229,231,235,0.04) 38%, rgba(7,7,9,0.92) 78%)`,
        }}
      />

      {/* Precision Swiss corner registration marks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3.5 z-10 flex flex-col justify-between"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.18em] text-zinc-400 uppercase">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor: accentColor,
                boxShadow: `0 0 10px rgba(${accentRgb}, 0.85)`,
              }}
            />
            <span>LIVE 3D STAGE</span>
          </div>
          <span className="font-mono text-[10px] tracking-[0.16em] text-zinc-500 uppercase">
            {finishInfo.code}
          </span>
        </div>

        <div className="flex items-end justify-between gap-2">
          <span className="truncate font-mono text-[10px] tracking-[0.12em] text-zinc-400">
            {finishInfo.surfaceNote}
          </span>
          <span className="shrink-0 rounded-full border border-white/10 bg-black/50 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-zinc-300 backdrop-blur-md">
            {enableWebGL ? "拖拽 360° 检视" : "静态工程视图"}
          </span>
        </div>
      </div>

      {/* ViewportWebGLGuard: caps DPR <= 1.5, pauses offscreen, renders fallback if WebGL is off/unavailable */}
      <ViewportWebGLGuard
        enabled={enableWebGL}
        maxDesktopDpr={1.5}
        maxMobileDpr={1.5}
        rootMargin="120px 0px"
        className="h-full w-full"
        fallback={<Product3DFallback finish={finish} accentColor={accentColor} />}
      >
        {({ isVisible, dpr }) => (
          <Product3DCanvas
            finish={finish}
            accentColor={accentColor}
            motionSpeed={motionSpeed}
            isVisible={isVisible}
            dpr={dpr}
          />
        )}
      </ViewportWebGLGuard>
    </div>
  );
}
