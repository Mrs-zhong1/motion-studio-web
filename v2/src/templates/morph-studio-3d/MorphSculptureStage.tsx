"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { LOOK_PRESETS, type LookPreset, type LookPresetId } from "./config";

export interface MorphSculptureStageProps {
  /** Currently active look preset id */
  activeLookId: LookPresetId;
  /** Motion speed multiplier (from template config) */
  motionSpeed?: number;
  /** External master WebGL toggle */
  enabled?: boolean;
  /** Container className */
  className?: string;
}

interface MorphCanvasProps {
  preset: LookPreset;
  motionSpeed: number;
  isVisible: boolean;
  dpr: number;
}

/**
 * Generates a high-contrast procedural studio softbox environment via PMREMGenerator
 * so metallic, obsidian, and iridescent PBR surfaces reflect crisp studio light banks
 * rather than looking flat or plastic.
 */
function buildStudioSoftboxEnv(
  renderer: THREE.WebGLRenderer
): THREE.WebGLRenderTarget | null {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color("#06070B");

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const addLightPanel = (
      width: number,
      height: number,
      position: [number, number, number],
      colorHex: string,
      intensityBoost = 1
    ) => {
      const geo = new THREE.PlaneGeometry(width, height);
      const col = new THREE.Color(colorHex).multiplyScalar(intensityBoost);
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(position[0], position[1], position[2]);
      mesh.lookAt(0, 0, 0);
      envScene.add(mesh);
      geometries.push(geo);
      materials.push(mat);
    };

    // Main overhead softbox bank (crisp specular strip)
    addLightPanel(14, 4.5, [0, 8.5, 2.5], "#FFFFFF", 2.2);
    // Right warm key softbox
    addLightPanel(6.5, 11, [9, 2.5, 4.5], "#FFF4E0", 1.85);
    // Left cool cyan/silver rim bank
    addLightPanel(6, 12, [-9.5, 1.5, -3.5], "#CBEAFE", 1.9);
    // Rear top kicker strip for edge separation
    addLightPanel(12, 2.2, [0, 5.5, -9], "#E0E7FF", 2.0);
    // Subtle lower bounce strip so bottom facets retain depth
    addLightPanel(14, 3.5, [0, -7.5, 3], "#334155", 0.9);
    // Narrow vertical accent reflection bar
    addLightPanel(1.4, 10, [5.5, -0.5, -7.5], "#FDE68A", 1.45);

    const envRT = pmrem.fromScene(envScene, 0.035);
    pmrem.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());

    return envRT;
  } catch {
    return null;
  }
}

function MorphSculptureCanvas({
  preset,
  motionSpeed,
  isVisible,
  dpr,
}: MorphCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const liveRef = useRef({
    preset,
    motionSpeed,
    isVisible,
    dpr,
  });
  liveRef.current = { preset, motionSpeed, isVisible, dpr };

  const morphBurstRef = useRef(0);
  const lastPresetIdRef = useRef<LookPresetId>(preset.id);

  // Trigger a crisp physical morph burst whenever the active look switches
  useEffect(() => {
    if (lastPresetIdRef.current !== preset.id) {
      lastPresetIdRef.current = preset.id;
      morphBurstRef.current = 1.0;
    }
  }, [preset.id]);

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

    renderer.setPixelRatio(Math.min(liveRef.current.dpr, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const initW = Math.max(host.clientWidth, 1);
    const initH = Math.max(host.clientHeight, 1);
    renderer.setSize(initW, initH, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "pan-y";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialStage = liveRef.current.preset.stage;
    const bgColor = new THREE.Color(initialStage.backdropHex);
    scene.background = bgColor;

    const envRT = buildStudioSoftboxEnv(renderer);
    if (envRT) {
      scene.environment = envRT.texture;
    }

    const camera = new THREE.PerspectiveCamera(38, initW / initH, 0.1, 100);
    camera.position.set(0, 0.12, 6.2);

    // 3-Point Dynamic Studio Lighting Rig + Ambient
    const ambientLight = new THREE.AmbientLight(
      initialStage.ambientColor,
      initialStage.ambientIntensity
    );
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(
      initialStage.keyColor,
      initialStage.keyIntensity
    );
    keyLight.position.set(4.5, 5.2, 4.8);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(
      initialStage.rimColor,
      initialStage.rimIntensity,
      24,
      1.6
    );
    rimLight.position.set(-4.8, 2.4, -3.2);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(
      initialStage.fillColor,
      initialStage.fillIntensity,
      20,
      1.7
    );
    fillLight.position.set(3.2, -3.5, 3.6);
    scene.add(fillLight);

    // Root sculpture pivot (receives user 360° orbit + idle rotation)
    const sculptureRoot = new THREE.Group();
    scene.add(sculptureRoot);

    // Shared PBR core material (smoothly mutated per look)
    const coreMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialStage.coreColor),
      metalness: initialStage.coreMetalness,
      roughness: initialStage.coreRoughness,
      emissive: new THREE.Color(initialStage.coreEmissive),
      emissiveIntensity: initialStage.coreEmissiveIntensity,
      clearcoat: initialStage.coreClearcoat,
      clearcoatRoughness: initialStage.coreClearcoatRoughness,
      iridescence: initialStage.coreIridescence,
      iridescenceIOR: initialStage.coreIridescenceIOR,
      envMapIntensity: initialStage.envIntensity,
    });

    // 1) Faceted Crystal Core (non-indexed for razor-sharp flat facets)
    const rawIco = new THREE.IcosahedronGeometry(1.16, 1);
    const crystalGeo = rawIco.toNonIndexed();
    rawIco.dispose();
    crystalGeo.computeVertexNormals();
    const crystalMesh = new THREE.Mesh(crystalGeo, coreMaterial);
    crystalMesh.scale.setScalar(initialStage.crystalScale);
    sculptureRoot.add(crystalMesh);

    // 2) Smooth Sculpted Fluid Core (morphs in for Iridescent & Velvet Gold)
    const sculptGeo = new THREE.TorusKnotGeometry(0.84, 0.27, 160, 28, 2, 3);
    const sculptMesh = new THREE.Mesh(sculptGeo, coreMaterial);
    sculptMesh.scale.setScalar(initialStage.sculptScale);
    sculptureRoot.add(sculptMesh);

    // 3) Inner Luminous Core (pulses inside Hologram & transparent transitions)
    const innerCoreGeo = new THREE.OctahedronGeometry(0.68, 0);
    const innerCoreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialStage.rimColor),
      emissive: new THREE.Color(initialStage.coreEmissive),
      emissiveIntensity: Math.max(0.45, initialStage.coreEmissiveIntensity),
      metalness: 0.4,
      roughness: 0.2,
    });
    const innerCoreMesh = new THREE.Mesh(innerCoreGeo, innerCoreMat);
    innerCoreMesh.scale.setScalar(initialStage.innerCoreScale);
    sculptureRoot.add(innerCoreMesh);

    // 4) Geodesic Wireframe Cage (electric neon in Hologram, subtle halo otherwise)
    const wireGeo = new THREE.IcosahedronGeometry(1.5, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialStage.wireColor),
      wireframe: true,
      transparent: true,
      opacity: initialStage.wireOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wireCageMesh = new THREE.Mesh(wireGeo, wireMat);
    wireCageMesh.scale.setScalar(initialStage.wireCageScale);
    sculptureRoot.add(wireCageMesh);

    // 5) 3 Precision Orbiting Metallic Rings
    const ringMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialStage.ringColor),
      metalness: initialStage.ringMetalness,
      roughness: initialStage.ringRoughness,
      emissive: new THREE.Color(initialStage.ringEmissive),
      emissiveIntensity: initialStage.ringEmissiveIntensity,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: initialStage.envIntensity * 1.1,
    });

    const ringsGroup = new THREE.Group();
    sculptureRoot.add(ringsGroup);

    const ringSpecs: Array<{
      radius: number;
      tube: number;
      tiltX: number;
      tiltZ: number;
      speedY: number;
      speedX: number;
    }> = [
      { radius: 1.78, tube: 0.024, tiltX: 1.15, tiltZ: 0.32, speedY: 0.34, speedX: 0.12 },
      { radius: 2.08, tube: 0.032, tiltX: -0.78, tiltZ: 0.65, speedY: -0.24, speedX: 0.18 },
      { radius: 2.38, tube: 0.016, tiltX: 0.42, tiltZ: -0.95, speedY: 0.19, speedX: -0.14 },
    ];

    const ringGeometries: THREE.TorusGeometry[] = [];
    const ringMeshes: THREE.Mesh[] = [];
    ringSpecs.forEach((spec) => {
      const geo = new THREE.TorusGeometry(spec.radius, spec.tube, 24, 128);
      const mesh = new THREE.Mesh(geo, ringMaterial);
      mesh.rotation.set(spec.tiltX, 0, spec.tiltZ);
      ringsGroup.add(mesh);
      ringGeometries.push(geo);
      ringMeshes.push(mesh);
    });

    // 6) 16 Floating Micro-Satellites
    const satGeo = new THREE.OctahedronGeometry(0.052, 0);
    const satellitesGroup = new THREE.Group();
    sculptureRoot.add(satellitesGroup);

    interface SatelliteOrbiter {
      mesh: THREE.Mesh;
      baseRadius: number;
      theta: number;
      phi: number;
      speed: number;
      bobPhase: number;
    }

    const satellites: SatelliteOrbiter[] = [];
    for (let i = 0; i < 16; i++) {
      const mesh = new THREE.Mesh(satGeo, ringMaterial);
      const goldenAngle = i * 2.3999632;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 16);
      const baseRadius = 1.95 + (i % 4) * 0.24;
      satellitesGroup.add(mesh);
      satellites.push({
        mesh,
        baseRadius,
        theta: goldenAngle,
        phi,
        speed: (i % 2 === 0 ? 1 : -1) * (0.22 + (i % 5) * 0.055),
        bobPhase: i * 0.7,
      });
    }

    // 7) Subtle Studio Pedestal Reflection Halo
    const pedestalGeo = new THREE.RingGeometry(1.42, 1.455, 96);
    const pedestalMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialStage.wireColor),
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pedestalMesh = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestalMesh.rotation.x = Math.PI / 2;
    pedestalMesh.position.y = -2.15;
    scene.add(pedestalMesh);

    // Reusable target Color objects (zero per-frame GC allocation)
    const tmpColorA = new THREE.Color();
    const tmpColorB = new THREE.Color();

    // Pointer 360° orbit state
    let isPointerDown = false;
    let pointerId: number | null = null;
    let lastPtrX = 0;
    let lastPtrY = 0;
    let targetRotY = 0.25;
    let targetRotX = 0.14;
    let currentRotY = 0.25;
    let currentRotX = 0.14;
    let hoverOffsetX = 0;
    let hoverOffsetY = 0;

    const canvas = renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      isPointerDown = true;
      pointerId = e.pointerId;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      setDragging(true);
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic events
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        hoverOffsetX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.28;
        hoverOffsetY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.2;
      }
      if (!isPointerDown || pointerId !== e.pointerId) return;
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      targetRotY += dx * 0.0085;
      targetRotX = Math.max(-1.15, Math.min(1.15, targetRotX + dy * 0.0065));
    };

    const endDrag = (e: PointerEvent) => {
      if (!isPointerDown || pointerId !== e.pointerId) return;
      isPointerDown = false;
      pointerId = null;
      setDragging(false);
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors
      }
    };

    const onDoubleClick = () => {
      targetRotY = 0.25;
      targetRotX = 0.14;
      morphBurstRef.current = Math.max(morphBurstRef.current, 0.55);
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("dblclick", onDoubleClick);

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || !renderer) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 1);
      const h = Math.max(Math.floor(entry.contentRect.height), 1);
      renderer.setPixelRatio(Math.min(liveRef.current.dpr, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Slightly pull camera back on narrow portrait viewports so rings never clip
      camera.position.z = w < 640 ? 7.4 : 6.2;
      camera.updateProjectionMatrix();
    });
    resizeObserver.observe(host);

    // Smooth animation loop (pauses cleanly when offscreen via ViewportWebGLGuard)
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (!liveRef.current.isVisible || !renderer) {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const speed = Math.max(0.2, Math.min(2.5, liveRef.current.motionSpeed));
      elapsed += dt * speed;

      const stage = liveRef.current.preset.stage;
      const damp = 1 - Math.exp(-dt * 6.5);
      const fastDamp = 1 - Math.exp(-dt * 9.0);

      // Decay morph burst impulse
      if (morphBurstRef.current > 0.001) {
        morphBurstRef.current *= Math.exp(-dt * 4.4);
      } else {
        morphBurstRef.current = 0;
      }
      const burst = morphBurstRef.current;

      // Gentle idle rotation + kinetic spin burst during look switch
      if (!isPointerDown) {
        targetRotY += dt * (0.24 * speed + burst * 4.2);
      }
      currentRotY += (targetRotY + hoverOffsetX - currentRotY) * fastDamp;
      currentRotX += (targetRotX + hoverOffsetY - currentRotX) * fastDamp;

      sculptureRoot.rotation.y = currentRotY;
      sculptureRoot.rotation.x = currentRotX;
      sculptureRoot.position.y = Math.sin(elapsed * 1.15) * 0.1;

      // Elastic scale pulse during look switch
      const pulseScale = 1 + Math.sin(burst * Math.PI) * 0.14;
      sculptureRoot.scale.setScalar(pulseScale);

      // Morph multi-part silhouette scales smoothly
      const nextCrystalScale = THREE.MathUtils.lerp(
        crystalMesh.scale.x,
        stage.crystalScale,
        damp
      );
      crystalMesh.scale.setScalar(nextCrystalScale);
      crystalMesh.visible = nextCrystalScale > 0.015;
      crystalMesh.rotation.y += dt * 0.16 * speed;

      const nextSculptScale = THREE.MathUtils.lerp(
        sculptMesh.scale.x,
        stage.sculptScale,
        damp
      );
      sculptMesh.scale.setScalar(nextSculptScale);
      sculptMesh.visible = nextSculptScale > 0.015;
      sculptMesh.rotation.z -= dt * 0.18 * speed;

      const nextInnerScale = THREE.MathUtils.lerp(
        innerCoreMesh.scale.x,
        stage.innerCoreScale * (1 + Math.sin(elapsed * 3.2) * 0.04),
        damp
      );
      innerCoreMesh.scale.setScalar(nextInnerScale);
      innerCoreMesh.rotation.y -= dt * 0.6 * speed;
      innerCoreMesh.rotation.x += dt * 0.35 * speed;

      const nextWireScale = THREE.MathUtils.lerp(
        wireCageMesh.scale.x,
        stage.wireCageScale + burst * 0.24,
        damp
      );
      wireCageMesh.scale.setScalar(nextWireScale);
      wireCageMesh.rotation.y -= dt * 0.12 * speed;
      wireCageMesh.rotation.z += dt * 0.09 * speed;

      const nextRingSpread = THREE.MathUtils.lerp(
        ringsGroup.scale.x,
        stage.ringSpread + burst * 0.15,
        damp
      );
      ringsGroup.scale.setScalar(nextRingSpread);

      for (let i = 0; i < ringMeshes.length; i++) {
        const ring = ringMeshes[i];
        const spec = ringSpecs[i];
        ring.rotation.y += dt * (spec.speedY * speed + burst * 1.6);
        ring.rotation.x += dt * spec.speedX * 0.35 * speed;
      }

      // Orbit micro-satellites with burst outward expansion
      const satExpansion = stage.satelliteRadius + burst * 0.42;
      for (let i = 0; i < satellites.length; i++) {
        const sat = satellites[i];
        const angle = sat.theta + elapsed * sat.speed;
        const r =
          sat.baseRadius * satExpansion +
          Math.sin(elapsed * 1.8 + sat.bobPhase) * 0.08;
        sat.mesh.position.set(
          r * Math.sin(sat.phi) * Math.cos(angle),
          r * Math.cos(sat.phi),
          r * Math.sin(sat.phi) * Math.sin(angle)
        );
        sat.mesh.rotation.x = elapsed * 0.8 + i;
        sat.mesh.rotation.y = elapsed * 1.1 + i;
      }

      // Interpolate PBR core material
      coreMaterial.color.lerp(tmpColorA.set(stage.coreColor), damp);
      coreMaterial.emissive.lerp(tmpColorB.set(stage.coreEmissive), damp);
      coreMaterial.metalness = THREE.MathUtils.lerp(
        coreMaterial.metalness,
        stage.coreMetalness,
        damp
      );
      coreMaterial.roughness = THREE.MathUtils.lerp(
        coreMaterial.roughness,
        stage.coreRoughness,
        damp
      );
      coreMaterial.emissiveIntensity = THREE.MathUtils.lerp(
        coreMaterial.emissiveIntensity,
        stage.coreEmissiveIntensity + burst * 0.65,
        damp
      );
      coreMaterial.clearcoat = THREE.MathUtils.lerp(
        coreMaterial.clearcoat,
        stage.coreClearcoat,
        damp
      );
      coreMaterial.clearcoatRoughness = THREE.MathUtils.lerp(
        coreMaterial.clearcoatRoughness,
        stage.coreClearcoatRoughness,
        damp
      );
      coreMaterial.iridescence = THREE.MathUtils.lerp(
        coreMaterial.iridescence,
        stage.coreIridescence,
        damp
      );
      coreMaterial.iridescenceIOR = THREE.MathUtils.lerp(
        coreMaterial.iridescenceIOR,
        stage.coreIridescenceIOR,
        damp
      );
      coreMaterial.envMapIntensity = THREE.MathUtils.lerp(
        coreMaterial.envMapIntensity,
        stage.envIntensity,
        damp
      );

      // Interpolate inner core, rings, wireframe & pedestal
      innerCoreMat.color.lerp(tmpColorA.set(stage.rimColor), damp);
      innerCoreMat.emissive.lerp(tmpColorB.set(stage.coreEmissive), damp);
      innerCoreMat.emissiveIntensity = THREE.MathUtils.lerp(
        innerCoreMat.emissiveIntensity,
        Math.max(0.4, stage.coreEmissiveIntensity * 1.35) + burst * 0.9,
        damp
      );

      ringMaterial.color.lerp(tmpColorA.set(stage.ringColor), damp);
      ringMaterial.emissive.lerp(tmpColorB.set(stage.ringEmissive), damp);
      ringMaterial.metalness = THREE.MathUtils.lerp(
        ringMaterial.metalness,
        stage.ringMetalness,
        damp
      );
      ringMaterial.roughness = THREE.MathUtils.lerp(
        ringMaterial.roughness,
        stage.ringRoughness,
        damp
      );
      ringMaterial.emissiveIntensity = THREE.MathUtils.lerp(
        ringMaterial.emissiveIntensity,
        stage.ringEmissiveIntensity + burst * 0.45,
        damp
      );
      ringMaterial.envMapIntensity = THREE.MathUtils.lerp(
        ringMaterial.envMapIntensity,
        stage.envIntensity * 1.1,
        damp
      );

      wireMat.color.lerp(tmpColorA.set(stage.wireColor), damp);
      wireMat.opacity = THREE.MathUtils.lerp(
        wireMat.opacity,
        Math.min(1, stage.wireOpacity + burst * 0.35),
        damp
      );

      pedestalMat.color.lerp(tmpColorA.set(stage.wireColor), damp);
      pedestalMat.opacity = THREE.MathUtils.lerp(
        pedestalMat.opacity,
        0.18 + burst * 0.3,
        damp
      );

      // Interpolate 3-point studio lights & backdrop
      bgColor.lerp(tmpColorA.set(stage.backdropHex), damp);
      keyLight.color.lerp(tmpColorA.set(stage.keyColor), damp);
      keyLight.intensity = THREE.MathUtils.lerp(
        keyLight.intensity,
        stage.keyIntensity + burst * 1.1,
        damp
      );
      rimLight.color.lerp(tmpColorA.set(stage.rimColor), damp);
      rimLight.intensity = THREE.MathUtils.lerp(
        rimLight.intensity,
        stage.rimIntensity + burst * 1.4,
        damp
      );
      fillLight.color.lerp(tmpColorA.set(stage.fillColor), damp);
      fillLight.intensity = THREE.MathUtils.lerp(
        fillLight.intensity,
        stage.fillIntensity,
        damp
      );
      ambientLight.color.lerp(tmpColorA.set(stage.ambientColor), damp);
      ambientLight.intensity = THREE.MathUtils.lerp(
        ambientLight.intensity,
        stage.ambientIntensity,
        damp
      );

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      canvas.removeEventListener("dblclick", onDoubleClick);

      crystalGeo.dispose();
      sculptGeo.dispose();
      innerCoreGeo.dispose();
      wireGeo.dispose();
      satGeo.dispose();
      pedestalGeo.dispose();
      ringGeometries.forEach((g) => g.dispose());

      coreMaterial.dispose();
      innerCoreMat.dispose();
      wireMat.dispose();
      ringMaterial.dispose();
      pedestalMat.dispose();

      if (envRT) {
        envRT.dispose();
      }

      renderer.dispose();
      if (canvas.parentElement === host) {
        host.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-label={`3D 实时变装雕塑舞台 — 当前造型：${preset.name}`}
      className={cn(
        "h-full w-full select-none",
        dragging ? "cursor-grabbing" : "cursor-grab"
      )}
    />
  );
}

export function MorphSculptureStage({
  activeLookId,
  motionSpeed = 1,
  enabled = true,
  className,
}: MorphSculptureStageProps) {
  const activePreset = useMemo(
    () => LOOK_PRESETS.find((p) => p.id === activeLookId) ?? LOOK_PRESETS[0],
    [activeLookId]
  );

  const staticFallback = (
    <div
      aria-label={`静态造型预览 — ${activePreset.name}`}
      className="relative flex h-full w-full items-center justify-center overflow-hidden transition-colors duration-700"
      style={{
        backgroundColor: activePreset.atmosphere.bg,
        backgroundImage: `radial-gradient(circle at 50% 42%, ${activePreset.atmosphere.radialTop}, transparent 58%), radial-gradient(circle at 30% 75%, ${activePreset.atmosphere.radialBottom}, transparent 55%)`,
      }}
    >
      <div className="relative flex h-56 w-56 items-center justify-center sm:h-72 sm:w-72">
        <div
          className="absolute inset-0 rounded-full border opacity-45"
          style={{ borderColor: activePreset.accent }}
        />
        <div
          className="absolute inset-6 rotate-45 rounded-3xl border opacity-60"
          style={{ borderColor: activePreset.swatch[0] }}
        />
        <div
          className="h-32 w-32 rounded-full shadow-2xl sm:h-40 sm:w-40"
          style={{
            background: `linear-gradient(135deg, ${activePreset.swatch[0]}, ${activePreset.swatch[1]})`,
          }}
        />
      </div>
    </div>
  );

  return (
    <ViewportWebGLGuard
      enabled={enabled}
      maxDesktopDpr={2}
      maxMobileDpr={1.5}
      fallback={staticFallback}
      className={cn("h-full w-full", className)}
    >
      {({ isVisible, dpr }) => (
        <MorphSculptureCanvas
          preset={activePreset}
          motionSpeed={motionSpeed}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
