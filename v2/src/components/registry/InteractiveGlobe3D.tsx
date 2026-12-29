"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { ViewportWebGLGuard } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface InteractiveGlobe3DProps {
  /** Primary dotted globe & hub node color (hex) */
  accentColor?: string;
  /** Flight arc & traveling pulse color (hex) */
  arcColor?: string;
  /** Auto-rotation angular speed */
  rotationSpeed?: number;
  /** Number of Fibonacci sphere points */
  pointDensity?: number;
  /** External toggle for WebGL rendering */
  enabled?: boolean;
  /** Container className */
  className?: string;
}

interface GlobeHub {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

const GLOBE_HUBS: GlobeHub[] = [
  { id: "shanghai", name: "上海", lat: 31.23, lng: 121.47 },
  { id: "beijing", name: "北京", lat: 39.9, lng: 116.4 },
  { id: "shenzhen", name: "深圳", lat: 22.54, lng: 114.06 },
  { id: "tokyo", name: "东京", lat: 35.68, lng: 139.65 },
  { id: "silicon-valley", name: "硅谷", lat: 37.39, lng: -122.08 },
  { id: "london", name: "伦敦", lat: 51.51, lng: -0.13 },
];

const FLIGHT_ROUTES: [number, number][] = [
  [0, 3], // 上海 -> 东京
  [0, 4], // 上海 -> 硅谷
  [1, 5], // 北京 -> 伦敦
  [2, 0], // 深圳 -> 上海
  [3, 4], // 东京 -> 硅谷
  [5, 4], // 伦敦 -> 硅谷
  [2, 5], // 深圳 -> 伦敦
];

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  return new THREE.Vector3(x, y, z);
}

/**
 * Lightweight procedural continent approximation (zero external textures)
 * so major landmasses shine brighter on the Fibonacci dotted globe.
 */
function sampleLandWeight(lat: number, lng: number): number {
  const blobs: Array<[number, number, number, number]> = [
    // East & Central Asia
    [35, 108, 22, 34],
    [52, 92, 16, 42],
    [22, 79, 14, 14],
    // Europe
    [50, 14, 13, 22],
    // Africa
    [6, 20, 26, 20],
    // North America
    [42, -100, 18, 28],
    // South America
    [-16, -58, 22, 14],
    // Australia
    [-25, 134, 12, 18],
    // Japan / Pacific rim
    [36, 138, 7, 7],
  ];

  let weight = 0;
  for (const [bLat, bLng, rLat, rLng] of blobs) {
    const dLat = (lat - bLat) / rLat;
    const dLng = (lng - bLng) / rLng;
    const d2 = dLat * dLat + dLng * dLng;
    if (d2 < 1.35) {
      weight = Math.max(weight, Math.exp(-d2 * 1.45));
    }
  }
  return weight;
}

const DOT_VERTEX = /* glsl */ `
uniform float uPixelRatio;
attribute float aSize;
attribute float aLand;
varying float vLand;

void main() {
  vLand = aLand;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  float dist = max(-mvPosition.z, 1.0);
  gl_PointSize = clamp((aSize * uPixelRatio * 24.0) / dist, 1.4, 7.0);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const DOT_FRAGMENT = /* glsl */ `
precision highp float;
uniform vec3 uAccent;
varying float vLand;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;
  float alpha = smoothstep(0.5, 0.12, r) * mix(0.24, 0.96, vLand);
  vec3 col = mix(uAccent * 0.55, uAccent * 1.25 + vec3(0.18), vLand);
  gl_FragColor = vec4(col, alpha);
}
`;

const HALO_VERTEX = /* glsl */ `
varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPos.xyz);
  gl_Position = projectionMatrix * mvPos;
}
`;

const HALO_FRAGMENT = /* glsl */ `
precision highp float;
uniform vec3 uGlowColor;
varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  float fresnel = pow(1.0 - clamp(dot(vNormal, vViewDir), 0.0, 1.0), 3.2);
  gl_FragColor = vec4(uGlowColor, fresnel * 0.52);
}
`;

interface GlobeCanvasProps {
  accentColor: string;
  arcColor: string;
  rotationSpeed: number;
  pointDensity: number;
  isVisible: boolean;
  dpr: number;
}

function InteractiveGlobeCanvas({
  accentColor,
  arcColor,
  rotationSpeed,
  pointDensity,
  isVisible,
  dpr,
}: GlobeCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    accentColor,
    arcColor,
    rotationSpeed,
    isVisible,
  });
  stateRef.current = { accentColor, arcColor, rotationSpeed, isVisible };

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

    const safeDpr = Math.min(dpr, 1.5);
    renderer.setPixelRatio(safeDpr);
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 5.4);
    camera.lookAt(0, 0, 0);

    const globeRadius = 1.75;
    const globeGroup = new THREE.Group();
    // Initial rotation facing East Asia / Pacific
    globeGroup.rotation.y = -2.25;
    globeGroup.rotation.x = 0.28;
    scene.add(globeGroup);

    const accentCol = new THREE.Color(stateRef.current.accentColor);
    const arcCol = new THREE.Color(stateRef.current.arcColor);

    // 1. Dark inner occluding core sphere
    const coreGeo = new THREE.SphereGeometry(globeRadius * 0.985, 48, 48);
    const coreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#070D1C"),
      transparent: true,
      opacity: 0.94,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    globeGroup.add(coreMesh);

    // 2. Atmospheric Fresnel halo
    const haloGeo = new THREE.SphereGeometry(globeRadius * 1.12, 48, 48);
    const haloMat = new THREE.ShaderMaterial({
      vertexShader: HALO_VERTEX,
      fragmentShader: HALO_FRAGMENT,
      uniforms: {
        uGlowColor: { value: accentCol.clone() },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    globeGroup.add(haloMesh);

    // 3. Fibonacci dotted sphere
    const count = Math.max(600, Math.min(4500, Math.floor(pointDensity)));
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const lands = new Float32Array(count);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < count; i += 1) {
      const y = 1 - (i / (count - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * rAtY;
      const z = Math.sin(theta) * rAtY;

      positions[i * 3] = x * globeRadius;
      positions[i * 3 + 1] = y * globeRadius;
      positions[i * 3 + 2] = z * globeRadius;

      const lat = Math.asin(y) * (180 / Math.PI);
      const lng = Math.atan2(z, -x) * (180 / Math.PI) - 180;
      const wrappedLng = ((lng + 540) % 360) - 180;
      const land = sampleLandWeight(lat, wrappedLng);

      lands[i] = land;
      sizes[i] = 0.72 + land * 0.95;
    }

    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    dotGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    dotGeo.setAttribute("aLand", new THREE.BufferAttribute(lands, 1));

    const dotMat = new THREE.ShaderMaterial({
      vertexShader: DOT_VERTEX,
      fragmentShader: DOT_FRAGMENT,
      uniforms: {
        uPixelRatio: { value: safeDpr },
        uAccent: { value: accentCol.clone() },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dots = new THREE.Points(dotGeo, dotMat);
    globeGroup.add(dots);

    // 4. Hub nodes + pulsing rings
    const hubVectors = GLOBE_HUBS.map((h) =>
      latLngToVec3(h.lat, h.lng, globeRadius * 1.008)
    );

    const hubDotGeo = new THREE.SphereGeometry(0.036, 14, 14);
    const hubDotMat = new THREE.MeshBasicMaterial({ color: "#FFFFFF" });
    const pulseRingGeo = new THREE.RingGeometry(0.048, 0.072, 28);
    const pulseRings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }> = [];

    hubVectors.forEach((pos, idx) => {
      const dot = new THREE.Mesh(hubDotGeo, hubDotMat);
      dot.position.copy(pos);
      globeGroup.add(dot);

      const ringMat = new THREE.MeshBasicMaterial({
        color: accentCol.clone(),
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const ring = new THREE.Mesh(pulseRingGeo, ringMat);
      ring.position.copy(pos.clone().multiplyScalar(1.004));
      ring.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(ring);
      pulseRings.push({ mesh: ring, mat: ringMat, phase: idx * 0.95 });
    });

    // 5. Animated flight arcs + traveling packets
    const arcMaterials: THREE.LineBasicMaterial[] = [];
    const arcGeometries: THREE.BufferGeometry[] = [];
    const packetGeo = new THREE.SphereGeometry(0.028, 12, 12);
    const packetMat = new THREE.MeshBasicMaterial({ color: "#FFFFFF" });
    const arcPackets: Array<{
      curve: THREE.QuadraticBezierCurve3;
      mesh: THREE.Mesh;
      offset: number;
      speed: number;
    }> = [];

    FLIGHT_ROUTES.forEach(([fromIdx, toIdx], idx) => {
      const start = hubVectors[fromIdx];
      const end = hubVectors[toIdx];
      const dist = start.distanceTo(end);
      const mid = start
        .clone()
        .add(end)
        .multiplyScalar(0.5)
        .normalize()
        .multiplyScalar(globeRadius + 0.25 + dist * 0.26);

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const curvePts = curve.getPoints(48);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
      const lineMat = new THREE.LineBasicMaterial({
        color: arcCol.clone(),
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      globeGroup.add(line);
      arcGeometries.push(lineGeo);
      arcMaterials.push(lineMat);

      const packet = new THREE.Mesh(packetGeo, packetMat);
      globeGroup.add(packet);
      arcPackets.push({
        curve,
        mesh: packet,
        offset: idx * 0.17,
        speed: 0.28 + (idx % 3) * 0.08,
      });
    });

    // Drag inertia state
    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let velocityX = 0;
    let velocityY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      host.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;

      velocityY = dx * 0.0065;
      velocityX = dy * 0.0045;
      globeGroup.rotation.y += velocityY;
      globeGroup.rotation.x = Math.max(
        -1.05,
        Math.min(1.05, globeGroup.rotation.x + velocityX)
      );
    };

    const handlePointerUp = () => {
      isDragging = false;
    };

    host.addEventListener("pointerdown", handlePointerDown);
    host.addEventListener("pointermove", handlePointerMove);
    host.addEventListener("pointerup", handlePointerUp);
    host.addEventListener("pointercancel", handlePointerUp);
    host.addEventListener("pointerleave", handlePointerUp);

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
    let lastArc = stateRef.current.arcColor;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const s = stateRef.current;
      if (!s.isVisible) return;

      elapsed += dt;

      if (s.accentColor !== lastAccent) {
        lastAccent = s.accentColor;
        const c = new THREE.Color(s.accentColor);
        dotMat.uniforms.uAccent.value.copy(c);
        haloMat.uniforms.uGlowColor.value.copy(c);
        pulseRings.forEach((p) => p.mat.color.copy(c));
      }

      if (s.arcColor !== lastArc) {
        lastArc = s.arcColor;
        const c = new THREE.Color(s.arcColor);
        arcMaterials.forEach((m) => m.color.copy(c));
      }

      if (!isDragging) {
        globeGroup.rotation.y += velocityY + dt * 0.24 * s.rotationSpeed;
        globeGroup.rotation.x = Math.max(
          -1.05,
          Math.min(1.05, globeGroup.rotation.x + velocityX)
        );
        velocityX *= 0.92;
        velocityY *= 0.92;
      }

      // Pulse hub rings
      for (const ring of pulseRings) {
        const cycle = (elapsed * 0.85 + ring.phase) % 1;
        const scale = 0.8 + cycle * 2.1;
        ring.mesh.scale.set(scale, scale, 1);
        ring.mat.opacity = (1 - cycle) * 0.85;
      }

      // Advance flight packets
      for (const packet of arcPackets) {
        const t = (elapsed * packet.speed + packet.offset) % 1;
        packet.curve.getPoint(t, packet.mesh.position);
      }

      renderer?.render(scene, camera);
    };

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      host.removeEventListener("pointerdown", handlePointerDown);
      host.removeEventListener("pointermove", handlePointerMove);
      host.removeEventListener("pointerup", handlePointerUp);
      host.removeEventListener("pointercancel", handlePointerUp);
      host.removeEventListener("pointerleave", handlePointerUp);

      coreGeo.dispose();
      coreMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      dotGeo.dispose();
      dotMat.dispose();
      hubDotGeo.dispose();
      hubDotMat.dispose();
      pulseRingGeo.dispose();
      pulseRings.forEach((p) => p.mat.dispose());
      arcGeometries.forEach((g) => g.dispose());
      arcMaterials.forEach((m) => m.dispose());
      packetGeo.dispose();
      packetMat.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [pointDensity, dpr]);

  return (
    <div
      ref={hostRef}
      className="h-full w-full cursor-grab active:cursor-grabbing touch-none"
    />
  );
}

export function InteractiveGlobe3D({
  accentColor = "#38BDF8",
  arcColor = "#818CF8",
  rotationSpeed = 0.45,
  pointDensity = 2200,
  enabled = true,
  className,
}: InteractiveGlobe3DProps) {
  const fallback = (
    <div
      aria-hidden="true"
      className="flex h-full w-full items-center justify-center bg-[#040814]"
      style={{
        backgroundImage: `radial-gradient(circle at 50% 50%, ${accentColor}2e 0%, ${arcColor}14 34%, transparent 65%)`,
      }}
    >
      <div
        className="h-48 w-48 rounded-full border border-dashed opacity-70"
        style={{
          borderColor: `${accentColor}88`,
          boxShadow: `0 0 50px ${accentColor}33`,
        }}
      />
    </div>
  );

  return (
    <div
      className={cn(
        "relative h-full min-h-[380px] w-full overflow-hidden rounded-2xl bg-[#040814]",
        className
      )}
    >
      <ViewportWebGLGuard
        enabled={enabled}
        fallback={fallback}
        className="h-full w-full"
      >
        {({ isVisible, dpr }) => (
          <InteractiveGlobeCanvas
            accentColor={accentColor}
            arcColor={arcColor}
            rotationSpeed={rotationSpeed}
            pointDensity={pointDensity}
            isVisible={isVisible}
            dpr={dpr}
          />
        )}
      </ViewportWebGLGuard>

      {/* Top-left subtle interaction hint */}
      <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/35 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-white/70 backdrop-blur-md">
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{
            backgroundColor: accentColor,
            boxShadow: `0 0 8px ${accentColor}`,
          }}
        />
        <span>DRAG TO ORBIT · 6 GLOBAL HUBS</span>
      </div>

      {/* Bottom hub pills */}
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-center gap-1.5">
        {GLOBE_HUBS.map((hub) => (
          <span
            key={hub.id}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-2.5 py-0.5 text-[11px] text-white/75 backdrop-blur-md"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: arcColor }}
            />
            {hub.name}
          </span>
        ))}
      </div>
    </div>
  );
}
