"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  GLOBE_CITIES,
  WORLD_CITY_DICTIONARY,
  type GlobeCitySpec,
} from "./config";

export interface InteractiveGlobeStageProps {
  /** Active city hub index to smoothly fly-to and focus */
  activeCityIndex: number;
  /** Live city list rendered as 3D beacons & geodesic arcs (defaults to GLOBE_CITIES) */
  cities?: GlobeCitySpec[];
  /** Called when the user clicks a 3D city beacon on the planet */
  onSelectCity?: (cityIndex: number) => void;
  /** Primary accent color hex (defaults to "#38BDF8") */
  accentColor?: string;
  /** Global motion speed multiplier (default 1) */
  motionSpeed?: number;
  /** Master WebGL toggle */
  enabled?: boolean;
  /** Disable drag/click interaction when whiteboard is in edit mode */
  isEditMode?: boolean;
  /** Container className */
  className?: string;
}

const GLOBE_RADIUS = 2.02;
const CAMERA_FOV_DEG = 40;
const CLICK_DRAG_THRESHOLD_PX = 5;

/**
 * Compute camera Z distance so the full 3D planet, north/south poles,
 * atmospheric halo, tilted orbital ring, and elevated geodesic arcs
 * always sit cleanly inside the container with generous breathing room.
 */
function computeCameraDistance(width: number, height: number): number {
  const aspect = Math.max(0.45, width / Math.max(1, height));
  const vFovRad = THREE.MathUtils.degToRad(CAMERA_FOV_DEG);
  const tanHalfV = Math.tan(vFovRad / 2);
  const sinHalfV = Math.sin(vFovRad / 2);
  const tanHalfH = tanHalfV * aspect;
  const sinHalfH = tanHalfH / Math.sqrt(1 + tanHalfH * tanHalfH);
  const limitingSin = Math.min(sinHalfV, sinHalfH);
  // Fit core (2.02), atmosphere (2.32), orbital ring (2.55), and high arcs cleanly
  const fitRadius = GLOBE_RADIUS * 1.36;
  return Math.max(7.85, fitRadius / limitingSin);
}

/**
 * Convert geographic (lat, lng) in degrees to 3D Cartesian coordinates on a sphere.
 * Convention:
 * - (lat=0, lng=0)   -> (0, 0, +R) facing camera at +Z
 * - (lat=0, lng=+90) -> (+R, 0, 0) East to the right
 * - (lat=+90, lng=0) -> (0, +R, 0) North Pole up
 */
function latLngToVector3(
  lat: number,
  lng: number,
  radius = GLOBE_RADIUS
): THREE.Vector3 {
  const latRad = THREE.MathUtils.degToRad(lat);
  const lngRad = THREE.MathUtils.degToRad(lng);
  const cosLat = Math.cos(latRad);
  return new THREE.Vector3(
    radius * cosLat * Math.sin(lngRad),
    radius * Math.sin(latRad),
    radius * cosLat * Math.cos(lngRad)
  );
}

/**
 * Compute target quaternion for `globeGroup` so that the city at (lat, lng)
 * smoothly rotates into front-center camera focus (+Z) with North upright (+Y).
 */
function computeCityFocusQuaternion(lat: number, lng: number): THREE.Quaternion {
  const latRad = THREE.MathUtils.degToRad(lat);
  const lngRad = THREE.MathUtils.degToRad(lng);
  // Euler 'XYZ' applies Ry(-lng) first (moves meridian to front), then Rx(+lat*0.9)
  const euler = new THREE.Euler(latRad * 0.9, -lngRad, 0, "XYZ");
  return new THREE.Quaternion().setFromEuler(euler);
}

/**
 * Deterministic landmass & global metropolitan density mask for Fibonacci dots
 * so the luminous dot matrix reads as an illuminated architectural Earth without external textures.
 */
function computeContinentalWeight(latDeg: number, lngDeg: number): number {
  const lat = (latDeg * Math.PI) / 180;
  const lng = (lngDeg * Math.PI) / 180;

  // Multi-harmonic spherical wave approximating major continental bands
  const wave =
    Math.sin(lat * 2.1 + 0.35) * Math.cos(lng * 1.4 - 0.5) * 0.42 +
    Math.cos(lat * 3.2 - 0.6) * Math.sin(lng * 2.3 + 0.8) * 0.34 +
    Math.sin(lat * 4.8 + lng * 1.9) * 0.24;

  // Boost luminous density around major global metropolitan hubs
  let hubBoost = 0;
  for (let i = 0; i < WORLD_CITY_DICTIONARY.length; i++) {
    const c = WORLD_CITY_DICTIONARY[i];
    const dLat = (latDeg - c.lat) / 15;
    const dLng = (((lngDeg - c.lng + 540) % 360) - 180) / 20;
    const d2 = dLat * dLat + dLng * dLng;
    hubBoost = Math.max(hubBoost, Math.exp(-d2 * 1.35));
  }

  // Polar ice attenuation
  const polarFade = 1 - Math.pow(Math.abs(latDeg) / 92, 4.0) * 0.52;
  return Math.max(
    0.18,
    Math.min(1.0, (0.44 + wave * 0.52 + hubBoost * 0.56) * polarFade)
  );
}

// WebGL1-safe GLSL shaders (GLSL ES 1.00)
const CORE_VERTEX_SHADER = /* glsl */ `
varying vec3 vNormalWorld;
varying vec3 vViewDir;
varying vec3 vLocalPos;

void main() {
  vLocalPos = position;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vNormalWorld = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const CORE_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform vec3 uAccentColor;
uniform float uTime;

varying vec3 vNormalWorld;
varying vec3 vViewDir;
varying vec3 vLocalPos;

void main() {
  vec3 N = normalize(vNormalWorld);
  vec3 V = normalize(vViewDir);
  vec3 keyLight = normalize(vec3(-0.42, 0.58, 0.72));

  float ndotl = max(dot(N, keyLight), 0.0);
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.1);

  vec3 obsidianDeep = vec3(0.022, 0.036, 0.075);
  vec3 slateMid = vec3(0.052, 0.095, 0.175);
  vec3 baseCol = mix(obsidianDeep, slateMid, ndotl * 0.85 + 0.12);

  // Subtle architectural latitude band sheen
  float eqBand = exp(-abs(vLocalPos.y) * 1.8) * 0.09;
  float pulse = 0.92 + 0.08 * sin(uTime * 1.1);

  vec3 rimGlow = uAccentColor * fresnel * 0.92 * pulse;
  vec3 eqGlow = uAccentColor * eqBand * (0.45 + ndotl * 0.55);

  vec3 finalCol = baseCol + rimGlow + eqGlow;
  gl_FragColor = vec4(finalCol, 0.98);
}
`;

const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform vec3 uAccentColor;
uniform float uTime;

varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  // BackSide halo: strongest near silhouette limb
  float viewDot = clamp(dot(normalize(-vNormal), normalize(vViewDir)), 0.0, 1.0);
  float intensity = pow(1.0 - viewDot, 3.6);
  float breath = 0.88 + 0.12 * sin(uTime * 0.95);
  vec3 col = mix(vec3(0.18, 0.48, 0.96), uAccentColor, 0.68);
  gl_FragColor = vec4(col * 1.15, intensity * 0.52 * breath);
}
`;

const DOTS_VERTEX_SHADER = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;

attribute float aScale;
attribute float aBrightness;
attribute float aPhase;

varying float vAlpha;
varying float vBrightness;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vec3 viewNormal = normalize(normalMatrix * normalize(position));
  vec3 viewDir = normalize(-mvPosition.xyz);

  // Crisp front-hemisphere emphasis with subtle back-hemisphere depth cue
  float facing = dot(viewNormal, viewDir);
  float hemiMask = smoothstep(-0.35, 0.35, facing);

  float twinkle = 0.82 + 0.18 * sin(uTime * 1.9 + aPhase);
  float dist = max(-mvPosition.z, 1.5);

  gl_PointSize = clamp((aScale * 22.5 * uPixelRatio) / dist, 1.5, 7.8);
  gl_Position = projectionMatrix * mvPosition;

  vAlpha = clamp((0.14 + hemiMask * 0.86) * aBrightness * twinkle, 0.08, 1.0);
  vBrightness = aBrightness;
}
`;

const DOTS_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform vec3 uAccentColor;

varying float vAlpha;
varying float vBrightness;

void main() {
  vec2 centered = gl_PointCoord - vec2(0.5, 0.5);
  float d = length(centered);
  if (d > 0.5) discard;

  float core = smoothstep(0.5, 0.08, d);
  vec3 coolWhite = vec3(0.88, 0.96, 1.0);
  vec3 deepCyan = mix(vec3(0.24, 0.52, 0.88), uAccentColor, 0.72);
  vec3 col = mix(deepCyan, coolWhite, smoothstep(0.52, 0.98, vBrightness) * 0.72 + core * 0.25);

  gl_FragColor = vec4(col, core * vAlpha * 0.92);
}
`;

const ARC_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const ARC_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uPhase;
uniform float uActive;
uniform vec3 uAccentColor;

varying vec2 vUv;

void main() {
  // Smooth traveling energy wave along the geodesic arc from HQ -> destination
  float travel = fract(vUv.x - uTime * 0.42 + uPhase);
  float pulse = exp(-pow((travel - 0.5) * 6.5, 2.0));
  float endpoints = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);

  vec3 baseCol = mix(vec3(0.25, 0.62, 0.98), uAccentColor, 0.75);
  vec3 hotCol = vec3(0.92, 0.98, 1.0);
  vec3 col = mix(baseCol, hotCol, pulse * (0.48 + uActive * 0.42));

  float baseAlpha = mix(0.22, 0.54, uActive);
  float alpha = (baseAlpha + pulse * (0.42 + uActive * 0.35)) * endpoints;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
}
`;

interface CityBeaconHandle {
  cityIndex: number;
  coreMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  stemMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  baseColor: THREE.Color;
}

interface ArcHandle {
  targetCityIndex: number;
  curve: THREE.QuadraticBezierCurve3;
  material: THREE.ShaderMaterial;
  pulseMesh: THREE.Mesh;
  pulseAuraMesh: THREE.Mesh;
  phaseOffset: number;
  speed: number;
}

interface GlobeCanvasProps {
  activeCityIndex: number;
  cities: GlobeCitySpec[];
  onSelectCity?: (cityIndex: number) => void;
  accentColor: string;
  motionSpeed: number;
  isVisible: boolean;
  isMobile: boolean;
  dpr: number;
  isEditMode: boolean;
}

function InteractiveGlobeCanvas({
  activeCityIndex,
  cities,
  onSelectCity,
  accentColor,
  motionSpeed,
  isVisible,
  isMobile,
  dpr,
  isEditMode,
}: GlobeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Live reactive refs read inside RAF loop without rebuilding the WebGL scene
  const citiesRef = useRef<GlobeCitySpec[]>(cities);
  const builtCitiesRef = useRef<GlobeCitySpec[] | null>(null);
  const rebuildCitiesRef = useRef<((nextCities: GlobeCitySpec[]) => void) | null>(
    null
  );
  const onSelectCityRef = useRef<((cityIndex: number) => void) | undefined>(
    onSelectCity
  );

  const activeCityRef = useRef<number>(activeCityIndex);
  const targetQuatRef = useRef<THREE.Quaternion>(
    computeCityFocusQuaternion(
      cities[activeCityIndex]?.lat ?? 31.23,
      cities[activeCityIndex]?.lng ?? 121.47
    )
  );
  const isFlyingRef = useRef<boolean>(true);
  const motionSpeedRef = useRef<number>(motionSpeed);
  const isVisibleRef = useRef<boolean>(isVisible);
  const isEditModeRef = useRef<boolean>(isEditMode);
  const accentColorRef = useRef<string>(accentColor);

  // Pointer drag & click detection refs
  const isDraggingRef = useRef<boolean>(false);
  const pointerIdRef = useRef<number | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragDistanceRef = useRef<number>(0);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragVelocityRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    onSelectCityRef.current = onSelectCity;
  }, [onSelectCity]);

  useEffect(() => {
    activeCityRef.current = activeCityIndex;
    const city = cities[activeCityIndex] ?? cities[0];
    if (city) {
      targetQuatRef.current.copy(computeCityFocusQuaternion(city.lat, city.lng));
      isFlyingRef.current = true;
      dragVelocityRef.current = { x: 0, y: 0 };
    }
  }, [activeCityIndex, cities]);

  useEffect(() => {
    citiesRef.current = cities;
    rebuildCitiesRef.current?.(cities);
  }, [cities]);

  useEffect(() => {
    motionSpeedRef.current = Math.max(0.3, Math.min(2.5, motionSpeed));
  }, [motionSpeed]);

  useEffect(() => {
    isVisibleRef.current = isVisible;
  }, [isVisible]);

  useEffect(() => {
    isEditModeRef.current = isEditMode;
  }, [isEditMode]);

  useEffect(() => {
    accentColorRef.current = accentColor;
  }, [accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const effectiveDpr = Math.min(dpr, 1.5);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      CAMERA_FOV_DEG,
      width / height,
      0.1,
      60
    );
    camera.position.set(0, 0, computeCameraDistance(width, height));
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(effectiveDpr);
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    container.appendChild(renderer.domElement);

    const staticGeometries: THREE.BufferGeometry[] = [];
    const staticMaterials: THREE.Material[] = [];

    const accentVec = new THREE.Color(accentColorRef.current || "#38BDF8");

    // Root rotating planetary group
    const globeGroup = new THREE.Group();
    globeGroup.quaternion.copy(targetQuatRef.current);
    scene.add(globeGroup);

    // 1. Dark Obsidian Planetary Core + Fresnel Atmospheric Rim
    const coreGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 0.992, 64, 48);
    const coreMat = new THREE.ShaderMaterial({
      vertexShader: CORE_VERTEX_SHADER,
      fragmentShader: CORE_FRAGMENT_SHADER,
      uniforms: {
        uAccentColor: { value: accentVec.clone() },
        uTime: { value: 0 },
      },
      transparent: true,
    });
    staticGeometries.push(coreGeo);
    staticMaterials.push(coreMat);
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    globeGroup.add(coreMesh);

    // 2. Outer Luminous Atmospheric Halo Shell (fixed in scene space so rim stays centered)
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.15, 48, 36);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: ATMOSPHERE_VERTEX_SHADER,
      fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
      uniforms: {
        uAccentColor: { value: accentVec.clone() },
        uTime: { value: 0 },
      },
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    staticGeometries.push(atmoGeo);
    staticMaterials.push(atmoMat);
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    scene.add(atmoMesh);

    // 3. Fibonacci-Distributed 2,400+ Crisp Glowing Surface Dots
    const dotCount = isMobile ? 2450 : 2850;
    const dotPositions = new Float32Array(dotCount * 3);
    const dotScales = new Float32Array(dotCount);
    const dotBrightness = new Float32Array(dotCount);
    const dotPhases = new Float32Array(dotCount);

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const dotRadius = GLOBE_RADIUS * 1.005;

    for (let i = 0; i < dotCount; i++) {
      const yNorm = 1 - (i / (dotCount - 1)) * 2;
      const rSlice = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = goldenAngle * i;

      const x = Math.cos(theta) * rSlice * dotRadius;
      const y = yNorm * dotRadius;
      const z = Math.sin(theta) * rSlice * dotRadius;

      dotPositions[i * 3] = x;
      dotPositions[i * 3 + 1] = y;
      dotPositions[i * 3 + 2] = z;

      const latDeg = THREE.MathUtils.radToDeg(
        Math.asin(Math.max(-1, Math.min(1, yNorm)))
      );
      const lngDeg = THREE.MathUtils.radToDeg(Math.atan2(x, z));
      const weight = computeContinentalWeight(latDeg, lngDeg);

      dotBrightness[i] = weight;
      dotScales[i] = 0.72 + weight * 1.25;
      dotPhases[i] = (i * 0.37) % (Math.PI * 2);
    }

    const dotsGeo = new THREE.BufferGeometry();
    dotsGeo.setAttribute("position", new THREE.BufferAttribute(dotPositions, 3));
    dotsGeo.setAttribute("aScale", new THREE.BufferAttribute(dotScales, 1));
    dotsGeo.setAttribute(
      "aBrightness",
      new THREE.BufferAttribute(dotBrightness, 1)
    );
    dotsGeo.setAttribute("aPhase", new THREE.BufferAttribute(dotPhases, 1));

    const dotsMat = new THREE.ShaderMaterial({
      vertexShader: DOTS_VERTEX_SHADER,
      fragmentShader: DOTS_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: effectiveDpr },
        uAccentColor: { value: accentVec.clone() },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    staticGeometries.push(dotsGeo);
    staticMaterials.push(dotsMat);
    const dotsPoints = new THREE.Points(dotsGeo, dotsMat);
    globeGroup.add(dotsPoints);

    // 4. Precision Latitude & Longitude Wireframe Rings
    const wireframeGroup = new THREE.Group();
    const ringRadius = GLOBE_RADIUS * 1.003;

    const latLineMat = new THREE.LineBasicMaterial({
      color: accentVec.clone(),
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    const equatorMat = new THREE.LineBasicMaterial({
      color: accentVec.clone(),
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const lngLineMat = new THREE.LineBasicMaterial({
      color: accentVec.clone(),
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
    });
    staticMaterials.push(latLineMat, equatorMat, lngLineMat);

    const latitudes = [-60, -30, 0, 30, 60];
    const ringSegments = 96;
    for (const lat of latitudes) {
      const latRad = THREE.MathUtils.degToRad(lat);
      const y = ringRadius * Math.sin(latRad);
      const r = ringRadius * Math.cos(latRad);
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= ringSegments; s++) {
        const a = (s / ringSegments) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      staticGeometries.push(geo);
      const line = new THREE.Line(geo, lat === 0 ? equatorMat : latLineMat);
      wireframeGroup.add(line);
    }

    const meridianSegments = 64;
    for (let m = 0; m < 12; m++) {
      const lngRad = THREE.MathUtils.degToRad(m * 30);
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= meridianSegments; s++) {
        const latRad = (s / meridianSegments - 0.5) * Math.PI;
        const cosLat = Math.cos(latRad);
        pts.push(
          new THREE.Vector3(
            ringRadius * cosLat * Math.sin(lngRad),
            ringRadius * Math.sin(latRad),
            ringRadius * cosLat * Math.cos(lngRad)
          )
        );
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      staticGeometries.push(geo);
      const line = new THREE.Line(geo, lngLineMat);
      wireframeGroup.add(line);
    }
    globeGroup.add(wireframeGroup);

    // Outer subtle tilted orbital telemetry ring (rotates independently in scene space)
    const orbitPts: THREE.Vector3[] = [];
    const orbitRadius = GLOBE_RADIUS * 1.25;
    for (let s = 0; s <= 128; s++) {
      const a = (s / 128) * Math.PI * 2;
      orbitPts.push(
        new THREE.Vector3(Math.cos(a) * orbitRadius, 0, Math.sin(a) * orbitRadius)
      );
    }
    const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPts);
    const orbitMat = new THREE.LineBasicMaterial({
      color: accentVec.clone(),
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    staticGeometries.push(orbitGeo);
    staticMaterials.push(orbitMat);
    const orbitRing = new THREE.Line(orbitGeo, orbitMat);
    orbitRing.rotation.set(0.42, 0.2, 0.18);
    scene.add(orbitRing);

    // Shared reusable primitives for dynamic beacons & arc pulses
    const beaconCoreGeo = new THREE.SphereGeometry(0.044, 16, 16);
    const beaconHaloGeo = new THREE.SphereGeometry(0.1, 16, 16);
    const beaconRingGeo = new THREE.RingGeometry(0.064, 0.09, 32);
    const beaconStemGeo = new THREE.CylinderGeometry(0.005, 0.011, 0.11, 8);
    const beaconHitGeo = new THREE.SphereGeometry(0.175, 12, 12);
    const pulseCoreGeo = new THREE.SphereGeometry(0.026, 12, 12);
    const pulseAuraGeo = new THREE.SphereGeometry(0.068, 12, 12);
    staticGeometries.push(
      beaconCoreGeo,
      beaconHaloGeo,
      beaconRingGeo,
      beaconStemGeo,
      beaconHitGeo,
      pulseCoreGeo,
      pulseAuraGeo
    );

    // Invisible raycast hit material (must keep visible: true so Three.js Raycaster hits it)
    const beaconHitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });
    staticMaterials.push(beaconHitMat);

    // Dynamic overlay container rebuilt cleanly whenever `cities` changes
    const dynamicOverlayGroup = new THREE.Group();
    globeGroup.add(dynamicOverlayGroup);

    let cityHandles: CityBeaconHandle[] = [];
    let arcHandles: ArcHandle[] = [];
    let hitMeshes: THREE.Mesh[] = [];
    let dynamicGeometries: THREE.BufferGeometry[] = [];
    let dynamicMaterials: THREE.Material[] = [];

    const zAxis = new THREE.Vector3(0, 0, 1);
    const yAxis = new THREE.Vector3(0, 1, 0);
    const xAxis = new THREE.Vector3(1, 0, 0);

    const disposeDynamicOverlay = () => {
      while (dynamicOverlayGroup.children.length > 0) {
        dynamicOverlayGroup.remove(dynamicOverlayGroup.children[0]);
      }
      dynamicGeometries.forEach((g) => g.dispose());
      dynamicMaterials.forEach((m) => m.dispose());
      dynamicGeometries = [];
      dynamicMaterials = [];
      cityHandles = [];
      arcHandles = [];
      hitMeshes = [];
    };

    const rebuildCities = (nextCities: GlobeCitySpec[]) => {
      if (builtCitiesRef.current === nextCities) return;
      builtCitiesRef.current = nextCities;
      disposeDynamicOverlay();

      const liveAccent = new THREE.Color(accentColorRef.current || "#38BDF8");

      // 5. Glowing City Beacons + Raycastable Hit-Spheres at Exact (lat, lng)
      nextCities.forEach((city, idx) => {
        const surfacePos = latLngToVector3(
          city.lat,
          city.lng,
          GLOBE_RADIUS * 1.008
        );
        const normal = surfacePos.clone().normalize();
        const baseColor = new THREE.Color(
          city.accentHex || accentColorRef.current || "#38BDF8"
        );

        const coreBeaconMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
        });
        const haloBeaconMat = new THREE.MeshBasicMaterial({
          color: baseColor,
          transparent: true,
          opacity: 0.48,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const ringBeaconMat = new THREE.MeshBasicMaterial({
          color: baseColor,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const stemBeaconMat = new THREE.MeshBasicMaterial({
          color: baseColor,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        dynamicMaterials.push(
          coreBeaconMat,
          haloBeaconMat,
          ringBeaconMat,
          stemBeaconMat
        );

        const beaconPos = normal.clone().multiplyScalar(GLOBE_RADIUS * 1.028);

        const coreBeaconMesh = new THREE.Mesh(beaconCoreGeo, coreBeaconMat);
        coreBeaconMesh.position.copy(beaconPos);
        dynamicOverlayGroup.add(coreBeaconMesh);

        const haloBeaconMesh = new THREE.Mesh(beaconHaloGeo, haloBeaconMat);
        haloBeaconMesh.position.copy(beaconPos);
        dynamicOverlayGroup.add(haloBeaconMesh);

        const ringBeaconMesh = new THREE.Mesh(beaconRingGeo, ringBeaconMat);
        ringBeaconMesh.position.copy(
          normal.clone().multiplyScalar(GLOBE_RADIUS * 1.012)
        );
        ringBeaconMesh.quaternion.setFromUnitVectors(zAxis, normal);
        dynamicOverlayGroup.add(ringBeaconMesh);

        const stemBeaconMesh = new THREE.Mesh(beaconStemGeo, stemBeaconMat);
        stemBeaconMesh.position.copy(
          normal.clone().multiplyScalar(GLOBE_RADIUS * 1.015)
        );
        stemBeaconMesh.quaternion.setFromUnitVectors(yAxis, normal);
        dynamicOverlayGroup.add(stemBeaconMesh);

        const hitMesh = new THREE.Mesh(beaconHitGeo, beaconHitMat);
        hitMesh.position.copy(beaconPos);
        hitMesh.userData.cityIndex = idx;
        dynamicOverlayGroup.add(hitMesh);
        hitMeshes.push(hitMesh);

        cityHandles.push({
          cityIndex: idx,
          coreMesh: coreBeaconMesh,
          haloMesh: haloBeaconMesh,
          ringMesh: ringBeaconMesh,
          stemMesh: stemBeaconMesh,
          hitMesh,
          baseColor,
        });
      });

      // 6. Animated Luminous Geodesic Arc Tubes from HQ (0) -> Hubs (1..N-1)
      const originCity = nextCities[0];
      if (originCity) {
        const startVec = latLngToVector3(
          originCity.lat,
          originCity.lng,
          GLOBE_RADIUS * 1.012
        );

        for (let i = 1; i < nextCities.length; i++) {
          const destCity = nextCities[i];
          const endVec = latLngToVector3(
            destCity.lat,
            destCity.lng,
            GLOBE_RADIUS * 1.012
          );

          const chordDist = startVec.distanceTo(endVec);
          if (chordDist < 0.025) continue;

          const midRaw = startVec.clone().add(endVec).multiplyScalar(0.5);
          if (midRaw.lengthSq() < 1e-4) {
            // Antipodal safeguard: lift perpendicularly over the globe
            midRaw.copy(startVec).cross(yAxis);
            if (midRaw.lengthSq() < 1e-4) {
              midRaw.copy(startVec).cross(xAxis);
            }
          }
          const arcAltitude = Math.min(1.08, 0.32 + chordDist * 0.22);
          const midPoint = midRaw
            .normalize()
            .multiplyScalar(GLOBE_RADIUS + arcAltitude);

          const curve = new THREE.QuadraticBezierCurve3(
            startVec,
            midPoint,
            endVec
          );
          const tubeGeo = new THREE.TubeGeometry(curve, 56, 0.011, 8, false);
          const arcMat = new THREE.ShaderMaterial({
            vertexShader: ARC_VERTEX_SHADER,
            fragmentShader: ARC_FRAGMENT_SHADER,
            uniforms: {
              uTime: { value: 0 },
              uPhase: { value: (i * 0.24) % 1 },
              uActive: { value: 0 },
              uAccentColor: { value: liveAccent.clone() },
            },
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          dynamicGeometries.push(tubeGeo);
          dynamicMaterials.push(arcMat);

          const arcMesh = new THREE.Mesh(tubeGeo, arcMat);
          dynamicOverlayGroup.add(arcMesh);

          const pulseMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.95,
          });
          const pulseAuraMat = new THREE.MeshBasicMaterial({
            color: new THREE.Color(
              destCity.accentHex || accentColorRef.current || "#38BDF8"
            ),
            transparent: true,
            opacity: 0.65,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          dynamicMaterials.push(pulseMat, pulseAuraMat);

          const pulseMesh = new THREE.Mesh(pulseCoreGeo, pulseMat);
          const pulseAuraMesh = new THREE.Mesh(pulseAuraGeo, pulseAuraMat);
          dynamicOverlayGroup.add(pulseMesh);
          dynamicOverlayGroup.add(pulseAuraMesh);

          arcHandles.push({
            targetCityIndex: i,
            curve,
            material: arcMat,
            pulseMesh,
            pulseAuraMesh,
            phaseOffset: (i * 0.23) % 1,
            speed: 0.28 + (i % 3) * 0.045,
          });
        }
      }
    };

    rebuildCitiesRef.current = rebuildCities;
    builtCitiesRef.current = null;
    rebuildCities(citiesRef.current);

    // Three.js Raycaster for 3D city beacon click & hover detection
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const worldBeaconPos = new THREE.Vector3();

    const pickFrontBeaconCityIndex = (clientX: number, clientY: number): number | null => {
      if (hitMeshes.length === 0) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const intersects = raycaster.intersectObjects(hitMeshes, false);
      for (let i = 0; i < intersects.length; i++) {
        const hitObj = intersects[i].object;
        hitObj.getWorldPosition(worldBeaconPos);
        // Only select beacons visible on the front hemisphere or limb
        if (worldBeaconPos.z > -0.15 && typeof hitObj.userData.cityIndex === "number") {
          return hitObj.userData.cityIndex as number;
        }
      }
      return null;
    };

    // Pointer 360° Drag + Raycaster Click Handlers
    const handlePointerDown = (e: PointerEvent) => {
      if (isEditModeRef.current) return;
      isDraggingRef.current = true;
      pointerIdRef.current = e.pointerId;
      pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      dragDistanceRef.current = 0;
      dragVelocityRef.current = { x: 0, y: 0 };
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failures on synthetic events
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isEditModeRef.current) return;

      if (!isDraggingRef.current) {
        // Hover cursor hint over clickable 3D city beacons
        const hoveredCity = pickFrontBeaconCityIndex(e.clientX, e.clientY);
        renderer.domElement.style.cursor = hoveredCity !== null ? "pointer" : "";
        return;
      }

      if (pointerIdRef.current !== e.pointerId) return;

      const totalDist = Math.hypot(
        e.clientX - pointerDownPosRef.current.x,
        e.clientY - pointerDownPosRef.current.y
      );
      dragDistanceRef.current = Math.max(dragDistanceRef.current, totalDist);

      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      if (dragDistanceRef.current <= 3) return;

      isFlyingRef.current = false;
      const rotY = dx * 0.0058;
      const rotX = dy * 0.0048;

      const qY = new THREE.Quaternion().setFromAxisAngle(yAxis, rotY);
      const qX = new THREE.Quaternion().setFromAxisAngle(xAxis, rotX);
      globeGroup.quaternion.premultiply(qY);
      globeGroup.quaternion.premultiply(qX);
      globeGroup.quaternion.normalize();

      dragVelocityRef.current = { x: rotY, y: rotX };
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (pointerIdRef.current !== e.pointerId) return;
      const movedDist = dragDistanceRef.current;
      isDraggingRef.current = false;
      pointerIdRef.current = null;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }

      // Click without dragging > 5px -> raycast 3D city beacon hit-spheres
      if (
        !isEditModeRef.current &&
        movedDist <= CLICK_DRAG_THRESHOLD_PX &&
        onSelectCityRef.current
      ) {
        const clickedCityIdx = pickFrontBeaconCityIndex(e.clientX, e.clientY);
        if (clickedCityIdx !== null) {
          onSelectCityRef.current(clickedCityIdx);
        }
      }
    };

    const handlePointerCancel = (e: PointerEvent) => {
      if (pointerIdRef.current !== e.pointerId) return;
      isDraggingRef.current = false;
      pointerIdRef.current = null;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    };

    const handlePointerLeave = () => {
      if (!isDraggingRef.current) {
        renderer.domElement.style.cursor = "";
      }
    };

    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);
    renderer.domElement.addEventListener("pointercancel", handlePointerCancel);
    renderer.domElement.addEventListener("pointerleave", handlePointerLeave);

    // ResizeObserver for responsive complete-polar container fitting
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nextW = Math.max(1, Math.round(entry.contentRect.width));
        const nextH = Math.max(1, Math.round(entry.contentRect.height));
        camera.aspect = nextW / nextH;
        camera.position.z = computeCameraDistance(nextW, nextH);
        camera.updateProjectionMatrix();
        renderer.setSize(nextW, nextH, false);
      }
    });
    resizeObserver.observe(container);

    // Animation loop
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    const tmpPoint = new THREE.Vector3();
    const tmpColor = new THREE.Color();
    const swayQuat = new THREE.Quaternion();
    const targetWithSway = new THREE.Quaternion();

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (!isVisibleRef.current) {
        lastTime = now;
        return;
      }

      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const speed = motionSpeedRef.current;
      elapsed += rawDt * speed;

      // Sync live accent color changes from whiteboard customizer
      tmpColor.set(accentColorRef.current || "#38BDF8");
      coreMat.uniforms.uAccentColor.value.copy(tmpColor);
      atmoMat.uniforms.uAccentColor.value.copy(tmpColor);
      dotsMat.uniforms.uAccentColor.value.copy(tmpColor);
      latLineMat.color.copy(tmpColor);
      equatorMat.color.copy(tmpColor);
      lngLineMat.color.copy(tmpColor);
      orbitMat.color.copy(tmpColor);

      coreMat.uniforms.uTime.value = elapsed;
      atmoMat.uniforms.uTime.value = elapsed;
      dotsMat.uniforms.uTime.value = elapsed;

      // Subtle outer telemetry ring rotation
      orbitRing.rotation.z = elapsed * 0.08;

      // Smooth 3D fly-to slerp OR inertial 360° drag coasting
      if (!isDraggingRef.current) {
        if (isFlyingRef.current) {
          const swayY = Math.sin(elapsed * 0.45) * 0.03;
          const swayX = Math.cos(elapsed * 0.35) * 0.016;
          swayQuat.setFromEuler(new THREE.Euler(swayX, swayY, 0, "XYZ"));
          targetWithSway.copy(targetQuatRef.current).premultiply(swayQuat);

          const slerpAlpha = 1 - Math.exp(-4.6 * rawDt * speed);
          globeGroup.quaternion.slerp(targetWithSway, slerpAlpha);
        } else {
          const vx = dragVelocityRef.current.x;
          const vy = dragVelocityRef.current.y;
          if (Math.abs(vx) > 0.00015 || Math.abs(vy) > 0.00015) {
            const qY = new THREE.Quaternion().setFromAxisAngle(yAxis, vx);
            const qX = new THREE.Quaternion().setFromAxisAngle(xAxis, vy);
            globeGroup.quaternion.premultiply(qY);
            globeGroup.quaternion.premultiply(qX);
            globeGroup.quaternion.normalize();
            const damping = Math.exp(-4.2 * rawDt);
            dragVelocityRef.current.x *= damping;
            dragVelocityRef.current.y *= damping;
          } else {
            const idleQ = new THREE.Quaternion().setFromAxisAngle(
              yAxis,
              rawDt * 0.075 * speed
            );
            globeGroup.quaternion.premultiply(idleQ);
          }
        }
      }

      // Animate all live city beacons & expanding surface radar rings
      const activeIdx = activeCityRef.current;
      for (let i = 0; i < cityHandles.length; i++) {
        const handle = cityHandles[i];
        const isActive = handle.cityIndex === activeIdx;
        const targetCoreScale = isActive ? 1.56 : 0.94;
        handle.coreMesh.scale.lerp(
          tmpPoint.set(targetCoreScale, targetCoreScale, targetCoreScale),
          0.14
        );

        const haloPulse = isActive
          ? 1.58 + Math.sin(elapsed * 3.8) * 0.28
          : 0.92 + Math.sin(elapsed * 2.1 + i) * 0.12;
        handle.haloMesh.scale.setScalar(haloPulse);
        (handle.haloMesh.material as THREE.MeshBasicMaterial).opacity = isActive
          ? 0.74
          : 0.36;

        const ringPhase = (elapsed * (isActive ? 0.95 : 0.52) + i * 0.21) % 1;
        const ringScale = 0.85 + ringPhase * (isActive ? 2.9 : 1.7);
        handle.ringMesh.scale.setScalar(ringScale);
        (handle.ringMesh.material as THREE.MeshBasicMaterial).opacity =
          (1 - ringPhase) * (isActive ? 0.9 : 0.44);
      }

      // Animate geodesic arcs & traveling light pulses
      for (let i = 0; i < arcHandles.length; i++) {
        const arc = arcHandles[i];
        const isHighlighted =
          activeIdx === 0 || activeIdx === arc.targetCityIndex;
        arc.material.uniforms.uTime.value = elapsed;
        arc.material.uniforms.uAccentColor.value.copy(tmpColor);
        const currentActive = arc.material.uniforms.uActive.value as number;
        arc.material.uniforms.uActive.value =
          currentActive + ((isHighlighted ? 1 : 0) - currentActive) * 0.08;

        const t = (elapsed * arc.speed + arc.phaseOffset) % 1;
        arc.curve.getPoint(t, tmpPoint);
        arc.pulseMesh.position.copy(tmpPoint);
        arc.pulseAuraMesh.position.copy(tmpPoint);

        const pulseScale = isHighlighted ? 1.28 : 0.78;
        arc.pulseMesh.scale.setScalar(pulseScale);
        arc.pulseAuraMesh.scale.setScalar(
          pulseScale * (1.0 + 0.18 * Math.sin(elapsed * 6 + i))
        );
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      renderer.domElement.removeEventListener("pointercancel", handlePointerCancel);
      renderer.domElement.removeEventListener("pointerleave", handlePointerLeave);

      rebuildCitiesRef.current = null;
      builtCitiesRef.current = null;
      disposeDynamicOverlay();

      staticGeometries.forEach((g) => g.dispose());
      staticMaterials.forEach((m) => m.dispose());
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [dpr, isMobile]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative h-full w-full select-none",
        !isEditMode && "cursor-grab active:cursor-grabbing"
      )}
      aria-label="实时三维星球坐标地球"
    />
  );
}

/**
 * Crisp architectural SVG orbital fallback rendered when WebGL is disabled or unavailable.
 * Dynamically projects all active cities (including searched & custom cities) and supports clicking.
 */
function GlobeSvgFallback({
  activeCityIndex,
  cities,
  accentColor,
  onSelectCity,
}: {
  activeCityIndex: number;
  cities: GlobeCitySpec[];
  accentColor: string;
  onSelectCity?: (cityIndex: number) => void;
}) {
  const activeCity = cities[activeCityIndex] ?? cities[0];
  const centerLng = activeCity?.lng ?? 121.47;

  const projectToSvg = (lat: number, lng: number) => {
    // Wrap relative longitude around the active city meridian for readable projection
    const relLng = ((lng - centerLng + 540) % 360) - 180;
    const xNorm = Math.sin((relLng * Math.PI) / 180) * Math.cos((lat * Math.PI) / 180);
    const yNorm = -Math.sin((lat * Math.PI) / 180);
    const visible = Math.cos((relLng * Math.PI) / 180) * Math.cos((lat * Math.PI) / 180) > -0.25;
    return {
      x: 320 + xNorm * 194,
      y: 320 + yNorm * 194,
      visible,
    };
  };

  const projectedNodes = cities.map((c) => projectToSvg(c.lat, c.lng));
  const origin = projectedNodes[0] ?? { x: 320, y: 320, visible: true };

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#050811]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${accentColor}24 0%, rgba(15,23,42,0.4) 36%, #050811 72%)`,
        }}
      />
      <svg
        viewBox="0 0 640 640"
        className="relative h-[86%] max-h-[500px] w-[86%] max-w-[500px]"
        role="img"
        aria-label="三维星球坐标轨道视图"
      >
        <defs>
          <radialGradient id="atlas-globe-core" cx="38%" cy="34%" r="65%">
            <stop offset="0%" stopColor="#12213F" />
            <stop offset="58%" stopColor="#080E1E" />
            <stop offset="100%" stopColor="#040710" />
          </radialGradient>
          <radialGradient id="atlas-globe-rim" cx="50%" cy="50%" r="50%">
            <stop offset="78%" stopColor={accentColor} stopOpacity="0" />
            <stop offset="96%" stopColor={accentColor} stopOpacity="0.34" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.65" />
          </radialGradient>
        </defs>

        {/* Outer Orbital Telemetry Ring */}
        <ellipse
          cx="320"
          cy="320"
          rx="268"
          ry="114"
          transform="rotate(-18 320 320)"
          fill="none"
          stroke={accentColor}
          strokeOpacity="0.24"
          strokeWidth="1"
          strokeDasharray="4 6"
        />

        {/* Core Sphere */}
        <circle cx="320" cy="320" r="204" fill="url(#atlas-globe-core)" />
        <circle cx="320" cy="320" r="204" fill="url(#atlas-globe-rim)" />
        <circle
          cx="320"
          cy="320"
          r="204"
          fill="none"
          stroke={accentColor}
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* Latitude & Longitude Wireframes */}
        <g fill="none" stroke={accentColor} strokeOpacity="0.16" strokeWidth="0.9">
          <ellipse cx="320" cy="320" rx="204" ry="60" />
          <ellipse cx="320" cy="252" rx="178" ry="42" />
          <ellipse cx="320" cy="388" rx="178" ry="42" />
          <ellipse cx="320" cy="320" rx="70" ry="204" />
          <ellipse cx="320" cy="320" rx="142" ry="204" />
          <line x1="320" y1="116" x2="320" y2="524" />
        </g>

        {/* Geodesic Arcs from HQ to other cities */}
        {projectedNodes.slice(1).map((pos, idx) => {
          const hubIdx = idx + 1;
          const highlighted = activeCityIndex === 0 || activeCityIndex === hubIdx;
          const midX = (origin.x + pos.x) / 2;
          const midY = Math.min(origin.y, pos.y) - 56;
          return (
            <path
              key={`arc-${hubIdx}`}
              d={`M ${origin.x} ${origin.y} Q ${midX} ${midY} ${pos.x} ${pos.y}`}
              fill="none"
              stroke={accentColor}
              strokeWidth={highlighted ? 1.8 : 1.1}
              strokeOpacity={highlighted ? 0.82 : 0.28}
              strokeDasharray={highlighted ? undefined : "4 5"}
            />
          );
        })}

        {/* Clickable City Beacons */}
        {projectedNodes.map((pos, idx) => {
          const isActive = idx === activeCityIndex;
          return (
            <g
              key={`node-${cities[idx]?.id ?? idx}`}
              onClick={() => onSelectCity?.(idx)}
              style={{
                cursor: onSelectCity ? "pointer" : "default",
                opacity: pos.visible || isActive ? 1 : 0.35,
              }}
            >
              {isActive && (
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="18"
                  fill={accentColor}
                  fillOpacity="0.18"
                  stroke={accentColor}
                  strokeOpacity="0.7"
                  strokeWidth="1.2"
                />
              )}
              <circle
                cx={pos.x}
                cy={pos.y}
                r={isActive ? 5.5 : 3.8}
                fill="#FFFFFF"
                stroke={accentColor}
                strokeWidth="2"
              />
            </g>
          );
        })}
      </svg>

      {activeCity && (
        <div className="pointer-events-none absolute bottom-4 left-4 rounded border border-white/10 bg-[#050811]/80 px-2.5 py-1 font-mono text-[10px] tracking-[0.18em] text-white/60 uppercase backdrop-blur">
          ORBITAL FALLBACK · {activeCity.coordLabel}
        </div>
      )}
    </div>
  );
}

export function InteractiveGlobeStage({
  activeCityIndex,
  cities = GLOBE_CITIES,
  onSelectCity,
  accentColor = "#38BDF8",
  motionSpeed = 1,
  enabled = true,
  isEditMode = false,
  className,
}: InteractiveGlobeStageProps) {
  const safeIndex = Math.max(
    0,
    Math.min(cities.length - 1, Math.round(activeCityIndex))
  );

  return (
    <ViewportWebGLGuard
      enabled={enabled}
      maxDesktopDpr={1.5}
      maxMobileDpr={1.5}
      className={cn(
        "relative h-full w-full overflow-hidden bg-[#050811]",
        className
      )}
      fallback={
        <GlobeSvgFallback
          activeCityIndex={safeIndex}
          cities={cities}
          accentColor={accentColor}
          onSelectCity={onSelectCity}
        />
      }
    >
      {({ isVisible, isMobile, dpr }) => (
        <InteractiveGlobeCanvas
          activeCityIndex={safeIndex}
          cities={cities}
          onSelectCity={onSelectCity}
          accentColor={accentColor}
          motionSpeed={motionSpeed}
          isVisible={isVisible}
          isMobile={isMobile}
          dpr={dpr}
          isEditMode={isEditMode}
        />
      )}
    </ViewportWebGLGuard>
  );
}
