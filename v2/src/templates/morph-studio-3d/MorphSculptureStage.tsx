"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  LOOK_PRESETS,
  SCULPTURE_FORMS,
  type LookPreset,
  type LookPresetId,
  type SculptureFormType,
  type StudioLightPreset,
} from "./config";

export interface MorphSculptureStageProps {
  /** Currently active look preset id */
  activeLookId: LookPresetId;
  /** Active 3D sculptural form */
  formType?: SculptureFormType;
  /** Live metalness offset (-0.5 .. +0.5) from the Studio Lighting Lab */
  metalnessOffset?: number;
  /** Live roughness offset (-0.4 .. +0.5) from the Studio Lighting Lab */
  roughnessOffset?: number;
  /** Active studio lighting rig preset */
  lightPreset?: StudioLightPreset;
  /** Motion speed multiplier (from template config) */
  motionSpeed?: number;
  /** External master WebGL toggle */
  enabled?: boolean;
  /** Container className */
  className?: string;
}

interface MorphCanvasProps {
  preset: LookPreset;
  formType: SculptureFormType;
  metalnessOffset: number;
  roughnessOffset: number;
  lightPreset: StudioLightPreset;
  motionSpeed: number;
  isVisible: boolean;
  dpr: number;
}

interface LightRigModifier {
  keyPos: [number, number, number];
  rimPos: [number, number, number];
  fillPos: [number, number, number];
  keyMult: number;
  rimMult: number;
  fillMult: number;
  ambientMult: number;
  envMult: number;
  emissiveAdd: number;
  wireOpacityAdd: number;
  rimBlendColor: string | null;
  rimBlendAmount: number;
  fillBlendColor: string | null;
  fillBlendAmount: number;
}

const LIGHT_RIG_MODIFIERS: Record<StudioLightPreset, LightRigModifier> = {
  studio: {
    keyPos: [4.5, 5.2, 4.8],
    rimPos: [-4.8, 2.4, -3.2],
    fillPos: [3.2, -3.5, 3.6],
    keyMult: 1.0,
    rimMult: 1.0,
    fillMult: 1.2,
    ambientMult: 1.18,
    envMult: 1.15,
    emissiveAdd: 0,
    wireOpacityAdd: 0,
    rimBlendColor: null,
    rimBlendAmount: 0,
    fillBlendColor: null,
    fillBlendAmount: 0,
  },
  dramatic: {
    keyPos: [7.6, 2.6, 1.1],
    rimPos: [-6.4, 3.8, -4.4],
    fillPos: [2.2, -4.2, 1.8],
    keyMult: 1.9,
    rimMult: 1.45,
    fillMult: 0.24,
    ambientMult: 0.3,
    envMult: 0.72,
    emissiveAdd: -0.04,
    wireOpacityAdd: -0.04,
    rimBlendColor: "#F59E0B",
    rimBlendAmount: 0.25,
    fillBlendColor: "#0F172A",
    fillBlendAmount: 0.5,
  },
  neon: {
    keyPos: [3.6, 4.4, 4.2],
    rimPos: [-4.2, 2.2, -2.4],
    fillPos: [4.4, -2.6, 3.2],
    keyMult: 0.85,
    rimMult: 2.15,
    fillMult: 1.65,
    ambientMult: 0.78,
    envMult: 1.35,
    emissiveAdd: 0.28,
    wireOpacityAdd: 0.26,
    rimBlendColor: "#22D3EE",
    rimBlendAmount: 0.55,
    fillBlendColor: "#EC4899",
    fillBlendAmount: 0.55,
  },
};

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
  formType,
  metalnessOffset,
  roughnessOffset,
  lightPreset,
  motionSpeed,
  isVisible,
  dpr,
}: MorphCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const liveRef = useRef({
    preset,
    formType,
    metalnessOffset,
    roughnessOffset,
    lightPreset,
    motionSpeed,
    isVisible,
    dpr,
  });
  liveRef.current = {
    preset,
    formType,
    metalnessOffset,
    roughnessOffset,
    lightPreset,
    motionSpeed,
    isVisible,
    dpr,
  };

  const morphBurstRef = useRef(0);
  const lastPresetIdRef = useRef<LookPresetId>(preset.id);
  const lastFormTypeRef = useRef<SculptureFormType>(formType);
  const lastLightPresetRef = useRef<StudioLightPreset>(lightPreset);

  // Trigger a crisp physical morph burst whenever look, form, or light rig switches
  useEffect(() => {
    if (
      lastPresetIdRef.current !== preset.id ||
      lastFormTypeRef.current !== formType ||
      lastLightPresetRef.current !== lightPreset
    ) {
      lastPresetIdRef.current = preset.id;
      lastFormTypeRef.current = formType;
      lastLightPresetRef.current = lightPreset;
      morphBurstRef.current = 1.0;
    }
  }, [preset.id, formType, lightPreset]);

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

    // Shared PBR core material (smoothly mutated per look + live lab sliders)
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

    // Precision metallic accent material for rings & gyro gimbals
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

    // Inner luminous core material
    const innerCoreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialStage.rimColor),
      emissive: new THREE.Color(initialStage.coreEmissive),
      emissiveIntensity: Math.max(0.45, initialStage.coreEmissiveIntensity),
      metalness: 0.4,
      roughness: 0.2,
    });

    // =========================================================================
    // FORM 1: "mobius" — 莫比乌斯雕塑 (Sculpted Torus-Knot Centerpiece)
    // =========================================================================
    const mobiusGroup = new THREE.Group();
    const mobiusGeo = new THREE.TorusKnotGeometry(0.92, 0.28, 180, 32, 2, 3);
    const mobiusMesh = new THREE.Mesh(mobiusGeo, coreMaterial);
    mobiusGroup.add(mobiusMesh);

    const mobiusAccentGeo = new THREE.TorusKnotGeometry(0.96, 0.022, 128, 12, 2, 3);
    const mobiusAccentMesh = new THREE.Mesh(mobiusAccentGeo, ringMaterial);
    mobiusGroup.add(mobiusAccentMesh);

    mobiusGroup.scale.setScalar(liveRef.current.formType === "mobius" ? 1.06 : 0.001);
    sculptureRoot.add(mobiusGroup);

    // =========================================================================
    // FORM 2: "crystal" — 切面晶石 (Multi-Faceted Architectural Crystal Monolith)
    // =========================================================================
    const crystalGroup = new THREE.Group();

    const rawIco = new THREE.IcosahedronGeometry(1.16, 1);
    const crystalGeo = rawIco.toNonIndexed();
    rawIco.dispose();
    crystalGeo.computeVertexNormals();
    const crystalPrimaryMesh = new THREE.Mesh(crystalGeo, coreMaterial);
    crystalPrimaryMesh.scale.set(0.9, 1.24, 0.9);
    crystalGroup.add(crystalPrimaryMesh);

    const rawOcta = new THREE.OctahedronGeometry(0.94, 0);
    const crystalCrossGeo = rawOcta.toNonIndexed();
    rawOcta.dispose();
    crystalCrossGeo.computeVertexNormals();
    const crystalCrossMesh = new THREE.Mesh(crystalCrossGeo, coreMaterial);
    crystalCrossMesh.rotation.set(Math.PI / 4, Math.PI / 4, 0);
    crystalCrossMesh.scale.set(1.18, 0.72, 1.18);
    crystalGroup.add(crystalCrossMesh);

    const crystalShardGeo = new THREE.OctahedronGeometry(0.56, 0);
    const crystalShardMesh = new THREE.Mesh(crystalShardGeo, innerCoreMat);
    crystalShardMesh.scale.set(0.7, 1.35, 0.7);
    crystalGroup.add(crystalShardMesh);

    crystalGroup.scale.setScalar(liveRef.current.formType === "crystal" ? 1.04 : 0.001);
    sculptureRoot.add(crystalGroup);

    // =========================================================================
    // FORM 3: "orbital" — 悬浮星环 (Nested Gyroscopic Architectural Rings + Core Sphere)
    // =========================================================================
    const orbitalGroup = new THREE.Group();

    const coreSphereGeo = new THREE.SphereGeometry(0.62, 48, 48);
    const coreSphereMesh = new THREE.Mesh(coreSphereGeo, coreMaterial);
    orbitalGroup.add(coreSphereMesh);

    const coreHaloGeo = new THREE.IcosahedronGeometry(0.4, 1);
    const coreHaloMesh = new THREE.Mesh(coreHaloGeo, innerCoreMat);
    orbitalGroup.add(coreHaloMesh);

    const gyroSpecs: Array<{
      radius: number;
      tube: number;
      tiltX: number;
      tiltZ: number;
      speedX: number;
      speedY: number;
      speedZ: number;
      useCoreMat: boolean;
    }> = [
      { radius: 0.96, tube: 0.068, tiltX: 0.45, tiltZ: 0.25, speedX: 0.35, speedY: 0.55, speedZ: 0.12, useCoreMat: true },
      { radius: 1.28, tube: 0.048, tiltX: -0.92, tiltZ: 0.52, speedX: -0.22, speedY: 0.42, speedZ: 0.28, useCoreMat: false },
      { radius: 1.58, tube: 0.036, tiltX: 1.18, tiltZ: -0.68, speedX: 0.18, speedY: -0.34, speedZ: 0.22, useCoreMat: true },
      { radius: 1.88, tube: 0.024, tiltX: -0.38, tiltZ: -1.12, speedX: -0.15, speedY: 0.26, speedZ: -0.31, useCoreMat: false },
    ];

    const gyroGeometries: THREE.TorusGeometry[] = [];
    const gyroMeshes: THREE.Mesh[] = [];
    gyroSpecs.forEach((spec) => {
      const geo = new THREE.TorusGeometry(spec.radius, spec.tube, 28, 128);
      const mesh = new THREE.Mesh(geo, spec.useCoreMat ? coreMaterial : ringMaterial);
      mesh.rotation.set(spec.tiltX, 0, spec.tiltZ);
      orbitalGroup.add(mesh);
      gyroGeometries.push(geo);
      gyroMeshes.push(mesh);
    });

    orbitalGroup.scale.setScalar(liveRef.current.formType === "orbital" ? 1.02 : 0.001);
    sculptureRoot.add(orbitalGroup);

    // =========================================================================
    // AMBIENT STAGE ACCENTS (Geodesic Wireframe Cage, Outer Rings, Satellites)
    // =========================================================================
    const wireGeo = new THREE.IcosahedronGeometry(1.56, 1);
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
      { radius: 1.88, tube: 0.018, tiltX: 1.15, tiltZ: 0.32, speedY: 0.32, speedX: 0.1 },
      { radius: 2.22, tube: 0.022, tiltX: -0.78, tiltZ: 0.65, speedY: -0.22, speedX: 0.16 },
    ];

    const ringGeometries: THREE.TorusGeometry[] = [];
    const ringMeshes: THREE.Mesh[] = [];
    ringSpecs.forEach((spec) => {
      const geo = new THREE.TorusGeometry(spec.radius, spec.tube, 20, 128);
      const mesh = new THREE.Mesh(geo, ringMaterial);
      mesh.rotation.set(spec.tiltX, 0, spec.tiltZ);
      ringsGroup.add(mesh);
      ringGeometries.push(geo);
      ringMeshes.push(mesh);
    });

    // 16 Floating Micro-Satellites
    const satGeo = new THREE.OctahedronGeometry(0.05, 0);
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
      const baseRadius = 2.02 + (i % 4) * 0.22;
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

    // Subtle Studio Pedestal Reflection Halo
    const pedestalGeo = new THREE.RingGeometry(1.44, 1.48, 96);
    const pedestalMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialStage.wireColor),
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pedestalMesh = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestalMesh.rotation.x = Math.PI / 2;
    pedestalMesh.position.y = -2.18;
    scene.add(pedestalMesh);

    // Reusable scratch objects (zero per-frame GC allocation)
    const tmpColorA = new THREE.Color();
    const tmpColorB = new THREE.Color();
    const tmpColorC = new THREE.Color();
    const tmpVec3 = new THREE.Vector3();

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
      const activeForm = liveRef.current.formType;
      const rigMod = LIGHT_RIG_MODIFIERS[liveRef.current.lightPreset];
      const damp = 1 - Math.exp(-dt * 6.8);
      const fastDamp = 1 - Math.exp(-dt * 9.2);

      // Decay morph burst impulse
      if (morphBurstRef.current > 0.001) {
        morphBurstRef.current *= Math.exp(-dt * 4.4);
      } else {
        morphBurstRef.current = 0;
      }
      const burst = morphBurstRef.current;

      // Gentle idle rotation + kinetic spin burst during look/form switch
      if (!isPointerDown) {
        targetRotY += dt * (0.24 * speed + burst * 4.0);
      }
      currentRotY += (targetRotY + hoverOffsetX - currentRotY) * fastDamp;
      currentRotX += (targetRotX + hoverOffsetY - currentRotX) * fastDamp;

      sculptureRoot.rotation.y = currentRotY;
      sculptureRoot.rotation.x = currentRotX;
      sculptureRoot.position.y = Math.sin(elapsed * 1.15) * 0.1;

      // Elastic scale pulse during look/form switch
      const pulseScale = 1 + Math.sin(burst * Math.PI) * 0.12;
      sculptureRoot.scale.setScalar(pulseScale);

      // =======================================================================
      // Smoothly morph between the 3 sculptural forms
      // =======================================================================
      const targetMobiusScale = activeForm === "mobius" ? 1.06 : 0.001;
      const nextMobiusScale = THREE.MathUtils.lerp(
        mobiusGroup.scale.x,
        targetMobiusScale,
        damp
      );
      mobiusGroup.scale.setScalar(nextMobiusScale);
      mobiusGroup.visible = nextMobiusScale > 0.015;
      if (mobiusGroup.visible) {
        mobiusMesh.rotation.z -= dt * 0.16 * speed;
        mobiusAccentMesh.rotation.z += dt * 0.24 * speed;
      }

      const targetCrystalScale = activeForm === "crystal" ? 1.04 : 0.001;
      const nextCrystalScale = THREE.MathUtils.lerp(
        crystalGroup.scale.x,
        targetCrystalScale,
        damp
      );
      crystalGroup.scale.setScalar(nextCrystalScale);
      crystalGroup.visible = nextCrystalScale > 0.015;
      if (crystalGroup.visible) {
        crystalPrimaryMesh.rotation.y += dt * 0.18 * speed;
        crystalCrossMesh.rotation.y -= dt * 0.26 * speed;
        crystalShardMesh.rotation.y += dt * 0.55 * speed;
      }

      const targetOrbitalScale = activeForm === "orbital" ? 1.02 : 0.001;
      const nextOrbitalScale = THREE.MathUtils.lerp(
        orbitalGroup.scale.x,
        targetOrbitalScale,
        damp
      );
      orbitalGroup.scale.setScalar(nextOrbitalScale);
      orbitalGroup.visible = nextOrbitalScale > 0.015;
      if (orbitalGroup.visible) {
        coreHaloMesh.rotation.y -= dt * 0.65 * speed;
        coreHaloMesh.rotation.x += dt * 0.42 * speed;
        for (let i = 0; i < gyroMeshes.length; i++) {
          const gMesh = gyroMeshes[i];
          const gSpec = gyroSpecs[i];
          gMesh.rotation.x += dt * (gSpec.speedX * speed + burst * 1.1);
          gMesh.rotation.y += dt * (gSpec.speedY * speed + burst * 1.4);
          gMesh.rotation.z += dt * gSpec.speedZ * speed;
        }
      }

      // Wireframe cage & outer ambient rings
      const nextWireScale = THREE.MathUtils.lerp(
        wireCageMesh.scale.x,
        stage.wireCageScale + burst * 0.22,
        damp
      );
      wireCageMesh.scale.setScalar(nextWireScale);
      wireCageMesh.rotation.y -= dt * 0.12 * speed;
      wireCageMesh.rotation.z += dt * 0.09 * speed;

      const outerRingBase = activeForm === "orbital" ? 1.14 : stage.ringSpread;
      const nextRingSpread = THREE.MathUtils.lerp(
        ringsGroup.scale.x,
        outerRingBase + burst * 0.14,
        damp
      );
      ringsGroup.scale.setScalar(nextRingSpread);

      for (let i = 0; i < ringMeshes.length; i++) {
        const ring = ringMeshes[i];
        const spec = ringSpecs[i];
        ring.rotation.y += dt * (spec.speedY * speed + burst * 1.5);
        ring.rotation.x += dt * spec.speedX * 0.35 * speed;
      }

      // Orbit micro-satellites with burst outward expansion
      const satExpansion = stage.satelliteRadius + burst * 0.4;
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

      // =======================================================================
      // Interpolate PBR core material with live metalness & roughness offsets
      // =======================================================================
      const targetCoreMetalness = THREE.MathUtils.clamp(
        stage.coreMetalness + liveRef.current.metalnessOffset,
        0,
        1
      );
      const targetCoreRoughness = THREE.MathUtils.clamp(
        stage.coreRoughness + liveRef.current.roughnessOffset,
        0.02,
        1
      );

      coreMaterial.color.lerp(tmpColorA.set(stage.coreColor), damp);
      coreMaterial.emissive.lerp(tmpColorB.set(stage.coreEmissive), damp);
      coreMaterial.metalness = THREE.MathUtils.lerp(
        coreMaterial.metalness,
        targetCoreMetalness,
        damp
      );
      coreMaterial.roughness = THREE.MathUtils.lerp(
        coreMaterial.roughness,
        targetCoreRoughness,
        damp
      );
      coreMaterial.emissiveIntensity = THREE.MathUtils.lerp(
        coreMaterial.emissiveIntensity,
        Math.max(0, stage.coreEmissiveIntensity + rigMod.emissiveAdd) + burst * 0.6,
        damp
      );
      coreMaterial.clearcoat = THREE.MathUtils.lerp(
        coreMaterial.clearcoat,
        stage.coreClearcoat,
        damp
      );
      coreMaterial.clearcoatRoughness = THREE.MathUtils.lerp(
        coreMaterial.clearcoatRoughness,
        THREE.MathUtils.clamp(
          stage.coreClearcoatRoughness + liveRef.current.roughnessOffset * 0.5,
          0.02,
          1
        ),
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
        stage.envIntensity * rigMod.envMult,
        damp
      );

      // Interpolate inner core, rings, wireframe & pedestal
      innerCoreMat.color.lerp(tmpColorA.set(stage.rimColor), damp);
      innerCoreMat.emissive.lerp(tmpColorB.set(stage.coreEmissive), damp);
      innerCoreMat.emissiveIntensity = THREE.MathUtils.lerp(
        innerCoreMat.emissiveIntensity,
        Math.max(0.4, (stage.coreEmissiveIntensity + rigMod.emissiveAdd) * 1.35) +
          burst * 0.85,
        damp
      );

      const targetRingMetalness = THREE.MathUtils.clamp(
        stage.ringMetalness + liveRef.current.metalnessOffset * 0.6,
        0,
        1
      );
      const targetRingRoughness = THREE.MathUtils.clamp(
        stage.ringRoughness + liveRef.current.roughnessOffset * 0.6,
        0.02,
        1
      );
      ringMaterial.color.lerp(tmpColorA.set(stage.ringColor), damp);
      ringMaterial.emissive.lerp(tmpColorB.set(stage.ringEmissive), damp);
      ringMaterial.metalness = THREE.MathUtils.lerp(
        ringMaterial.metalness,
        targetRingMetalness,
        damp
      );
      ringMaterial.roughness = THREE.MathUtils.lerp(
        ringMaterial.roughness,
        targetRingRoughness,
        damp
      );
      ringMaterial.emissiveIntensity = THREE.MathUtils.lerp(
        ringMaterial.emissiveIntensity,
        Math.max(0, stage.ringEmissiveIntensity + rigMod.emissiveAdd * 0.8) +
          burst * 0.45,
        damp
      );
      ringMaterial.envMapIntensity = THREE.MathUtils.lerp(
        ringMaterial.envMapIntensity,
        stage.envIntensity * 1.1 * rigMod.envMult,
        damp
      );

      wireMat.color.lerp(tmpColorA.set(stage.wireColor), damp);
      wireMat.opacity = THREE.MathUtils.lerp(
        wireMat.opacity,
        THREE.MathUtils.clamp(
          stage.wireOpacity + rigMod.wireOpacityAdd + burst * 0.32,
          0.04,
          1
        ),
        damp
      );

      pedestalMat.color.lerp(tmpColorA.set(stage.wireColor), damp);
      pedestalMat.opacity = THREE.MathUtils.lerp(
        pedestalMat.opacity,
        0.18 + burst * 0.28,
        damp
      );

      // =======================================================================
      // Interpolate 3-point studio lights, positions & backdrop per lightPreset
      // =======================================================================
      bgColor.lerp(tmpColorA.set(stage.backdropHex), damp);

      keyLight.color.lerp(tmpColorA.set(stage.keyColor), damp);
      keyLight.intensity = THREE.MathUtils.lerp(
        keyLight.intensity,
        stage.keyIntensity * rigMod.keyMult + burst * 1.0,
        damp
      );
      keyLight.position.lerp(
        tmpVec3.set(rigMod.keyPos[0], rigMod.keyPos[1], rigMod.keyPos[2]),
        damp
      );

      tmpColorA.set(stage.rimColor);
      if (rigMod.rimBlendColor && rigMod.rimBlendAmount > 0) {
        tmpColorA.lerp(tmpColorC.set(rigMod.rimBlendColor), rigMod.rimBlendAmount);
      }
      rimLight.color.lerp(tmpColorA, damp);
      rimLight.intensity = THREE.MathUtils.lerp(
        rimLight.intensity,
        stage.rimIntensity * rigMod.rimMult + burst * 1.3,
        damp
      );
      rimLight.position.lerp(
        tmpVec3.set(rigMod.rimPos[0], rigMod.rimPos[1], rigMod.rimPos[2]),
        damp
      );

      tmpColorA.set(stage.fillColor);
      if (rigMod.fillBlendColor && rigMod.fillBlendAmount > 0) {
        tmpColorA.lerp(tmpColorC.set(rigMod.fillBlendColor), rigMod.fillBlendAmount);
      }
      fillLight.color.lerp(tmpColorA, damp);
      fillLight.intensity = THREE.MathUtils.lerp(
        fillLight.intensity,
        stage.fillIntensity * rigMod.fillMult,
        damp
      );
      fillLight.position.lerp(
        tmpVec3.set(rigMod.fillPos[0], rigMod.fillPos[1], rigMod.fillPos[2]),
        damp
      );

      ambientLight.color.lerp(tmpColorA.set(stage.ambientColor), damp);
      ambientLight.intensity = THREE.MathUtils.lerp(
        ambientLight.intensity,
        stage.ambientIntensity * rigMod.ambientMult,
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

      mobiusGeo.dispose();
      mobiusAccentGeo.dispose();
      crystalGeo.dispose();
      crystalCrossGeo.dispose();
      crystalShardGeo.dispose();
      coreSphereGeo.dispose();
      coreHaloGeo.dispose();
      gyroGeometries.forEach((g) => g.dispose());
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

  const formSpec =
    SCULPTURE_FORMS.find((f) => f.id === formType) ?? SCULPTURE_FORMS[0];

  return (
    <div
      ref={hostRef}
      aria-label={`3D 实时幻形雕塑舞台 — ${formSpec.name} × ${preset.name}`}
      className={cn(
        "h-full w-full select-none",
        dragging ? "cursor-grabbing" : "cursor-grab"
      )}
    />
  );
}

export function MorphSculptureStage({
  activeLookId,
  formType = "mobius",
  metalnessOffset = 0,
  roughnessOffset = 0,
  lightPreset = "studio",
  motionSpeed = 1,
  enabled = true,
  className,
}: MorphSculptureStageProps) {
  const activePreset = useMemo(
    () => LOOK_PRESETS.find((p) => p.id === activeLookId) ?? LOOK_PRESETS[0],
    [activeLookId]
  );

  const activeForm = useMemo(
    () => SCULPTURE_FORMS.find((f) => f.id === formType) ?? SCULPTURE_FORMS[0],
    [formType]
  );

  const staticFallback = (
    <div
      aria-label={`静态造型预览 — ${activeForm.name} × ${activePreset.name}`}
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
          className={cn(
            "absolute inset-6 border opacity-60 transition-all duration-500",
            formType === "crystal"
              ? "rotate-45 rounded-xl"
              : formType === "orbital"
                ? "rounded-full scale-95"
                : "rotate-12 rounded-[2.5rem]"
          )}
          style={{ borderColor: activePreset.swatch[0] }}
        />
        <div
          className={cn(
            "h-32 w-32 shadow-2xl transition-all duration-500 sm:h-40 sm:w-40",
            formType === "crystal" ? "rotate-45 rounded-2xl" : "rounded-full"
          )}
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
          formType={formType}
          metalnessOffset={metalnessOffset}
          roughnessOffset={roughnessOffset}
          lightPreset={lightPreset}
          motionSpeed={motionSpeed}
          isVisible={isVisible}
          dpr={dpr}
        />
      )}
    </ViewportWebGLGuard>
  );
}
