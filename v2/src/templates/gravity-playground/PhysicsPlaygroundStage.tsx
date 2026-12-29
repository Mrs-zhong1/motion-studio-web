"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { RotateCcw, Sparkles, Wind, Zap } from "lucide-react";
import { tactileSound } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { GRAVITY_PLAYGROUND_BODIES, type GravityBodySpec } from "./config";

export interface PhysicsPlaygroundStageProps {
  accentColor?: string;
  motionSpeed?: number;
  isEditMode?: boolean;
  soundEnabled?: boolean;
  bodies?: GravityBodySpec[];
  /** Optional className for the outer stage container */
  className?: string;
  /** Optional editorial content rendered behind/above the physics layer */
  children?: React.ReactNode;
}

interface RigidBody {
  id: string;
  spec: GravityBodySpec;
  w: number;
  h: number;
  hw: number;
  hh: number;
  radius: number;
  isCircle: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  omega: number;
  mass: number;
  invMass: number;
  inertia: number;
  invInertia: number;
  restitution: number;
  friction: number;
  hasEntered: boolean;
  phase: number;
}

interface ContactManifold {
  nx: number;
  ny: number;
  penetration: number;
  cx: number;
  cy: number;
}

interface PointerSample {
  x: number;
  y: number;
  t: number;
}

interface GrabState {
  bodyIndex: number;
  pointerId: number;
  offsetX: number;
  offsetY: number;
  targetX: number;
  targetY: number;
  samples: PointerSample[];
}

const SUBSTEPS = 4;
const BASE_GRAVITY = 1520; // px/s^2
const MAX_LINEAR_SPEED = 2400;
const MAX_ANGULAR_SPEED = 11;
const CONTROL_BAR_RESERVE_DESKTOP = 96;
const CONTROL_BAR_RESERVE_MOBILE = 128;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function getScaleForWidth(stageWidth: number): number {
  if (stageWidth < 430) return 0.62;
  if (stageWidth < 640) return 0.72;
  if (stageWidth < 900) return 0.86;
  return 1;
}

function getObbCorners(b: RigidBody): [number, number][] {
  const cos = Math.cos(b.angle);
  const sin = Math.sin(b.angle);
  const ux = cos * b.hw;
  const uy = sin * b.hw;
  const vx = -sin * b.hh;
  const vy = cos * b.hh;
  return [
    [b.x - ux - vx, b.y - uy - vy],
    [b.x + ux - vx, b.y + uy - vy],
    [b.x + ux + vx, b.y + uy + vy],
    [b.x - ux + vx, b.y - uy + vy],
  ];
}

function detectCircleCircle(a: RigidBody, b: RigidBody): ContactManifold | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = a.radius + b.radius;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist) return null;

  const dist = Math.sqrt(distSq);
  if (dist < 0.0001) {
    return {
      nx: 0,
      ny: -1,
      penetration: minDist,
      cx: a.x,
      cy: a.y,
    };
  }
  const nx = dx / dist;
  const ny = dy / dist;
  return {
    nx,
    ny,
    penetration: minDist - dist,
    cx: a.x + nx * (a.radius - (minDist - dist) * 0.5),
    cy: a.y + ny * (a.radius - (minDist - dist) * 0.5),
  };
}

function detectCircleObb(
  circle: RigidBody,
  box: RigidBody
): ContactManifold | null {
  const dx = circle.x - box.x;
  const dy = circle.y - box.y;
  const cos = Math.cos(box.angle);
  const sin = Math.sin(box.angle);

  // Circle center in box local coordinates
  const localX = dx * cos + dy * sin;
  const localY = -dx * sin + dy * cos;

  const clampedX = clamp(localX, -box.hw, box.hw);
  const clampedY = clamp(localY, -box.hh, box.hh);

  let diffX = localX - clampedX;
  let diffY = localY - clampedY;
  const distSq = diffX * diffX + diffY * diffY;

  if (distSq > circle.radius * circle.radius) return null;

  let localNx: number;
  let localNy: number;
  let penetration: number;
  let contactLocalX = clampedX;
  let contactLocalY = clampedY;

  if (distSq < 0.0001) {
    // Circle center is inside box: push out along nearest face
    const overlapX = box.hw - Math.abs(localX);
    const overlapY = box.hh - Math.abs(localY);
    if (overlapX < overlapY) {
      localNx = localX >= 0 ? 1 : -1;
      localNy = 0;
      penetration = overlapX + circle.radius;
      contactLocalX = localNx * box.hw;
    } else {
      localNx = 0;
      localNy = localY >= 0 ? 1 : -1;
      penetration = overlapY + circle.radius;
      contactLocalY = localNy * box.hh;
    }
  } else {
    const dist = Math.sqrt(distSq);
    localNx = diffX / dist;
    localNy = diffY / dist;
    penetration = circle.radius - dist;
  }

  // Convert normal (pointing from box -> circle) to world space, then flip so normal points circle -> box
  const worldNx = -(localNx * cos - localNy * sin);
  const worldNy = -(localNx * sin + localNy * cos);
  const cx = box.x + (contactLocalX * cos - contactLocalY * sin);
  const cy = box.y + (contactLocalX * sin + contactLocalY * cos);

  return {
    nx: worldNx,
    ny: worldNy,
    penetration,
    cx,
    cy,
  };
}

function detectObbObb(a: RigidBody, b: RigidBody): ContactManifold | null {
  const cornersA = getObbCorners(a);
  const cornersB = getObbCorners(b);

  const cosA = Math.cos(a.angle);
  const sinA = Math.sin(a.angle);
  const cosB = Math.cos(b.angle);
  const sinB = Math.sin(b.angle);

  const axes: [number, number][] = [
    [cosA, sinA],
    [-sinA, cosA],
    [cosB, sinB],
    [-sinB, cosB],
  ];

  let minOverlap = Infinity;
  let bestAxisX = 0;
  let bestAxisY = 0;

  for (let i = 0; i < 4; i++) {
    const [ax, ay] = axes[i];
    let minA = Infinity;
    let maxA = -Infinity;
    for (let c = 0; c < 4; c++) {
      const p = cornersA[c][0] * ax + cornersA[c][1] * ay;
      if (p < minA) minA = p;
      if (p > maxA) maxA = p;
    }

    let minB = Infinity;
    let maxB = -Infinity;
    for (let c = 0; c < 4; c++) {
      const p = cornersB[c][0] * ax + cornersB[c][1] * ay;
      if (p < minB) minB = p;
      if (p > maxB) maxB = p;
    }

    const overlap = Math.min(maxA, maxB) - Math.max(minA, minB);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      bestAxisX = ax;
      bestAxisY = ay;
    }
  }

  // Ensure normal points from A -> B
  const dirX = b.x - a.x;
  const dirY = b.y - a.y;
  if (dirX * bestAxisX + dirY * bestAxisY < 0) {
    bestAxisX = -bestAxisX;
    bestAxisY = -bestAxisY;
  }

  // Find contact point by averaging deepest vertices of B along -normal and A along +normal
  let maxProjA = -Infinity;
  for (let i = 0; i < 4; i++) {
    const p = cornersA[i][0] * bestAxisX + cornersA[i][1] * bestAxisY;
    if (p > maxProjA) maxProjA = p;
  }
  let sumAx = 0;
  let sumAy = 0;
  let countA = 0;
  for (let i = 0; i < 4; i++) {
    const p = cornersA[i][0] * bestAxisX + cornersA[i][1] * bestAxisY;
    if (maxProjA - p <= 2.5) {
      sumAx += cornersA[i][0];
      sumAy += cornersA[i][1];
      countA++;
    }
  }

  let minProjB = Infinity;
  for (let i = 0; i < 4; i++) {
    const p = cornersB[i][0] * bestAxisX + cornersB[i][1] * bestAxisY;
    if (p < minProjB) minProjB = p;
  }
  let sumBx = 0;
  let sumBy = 0;
  let countB = 0;
  for (let i = 0; i < 4; i++) {
    const p = cornersB[i][0] * bestAxisX + cornersB[i][1] * bestAxisY;
    if (p - minProjB <= 2.5) {
      sumBx += cornersB[i][0];
      sumBy += cornersB[i][1];
      countB++;
    }
  }

  // Use the more localized contact support (1-vertex corner preferred over flat edge)
  let cx: number;
  let cy: number;
  if (countA === 1 && countB > 1) {
    cx = sumAx;
    cy = sumAy;
  } else if (countB === 1 && countA > 1) {
    cx = sumBx;
    cy = sumBy;
  } else {
    cx = (sumAx / Math.max(1, countA) + sumBx / Math.max(1, countB)) * 0.5;
    cy = (sumAy / Math.max(1, countA) + sumBy / Math.max(1, countB)) * 0.5;
  }

  return {
    nx: bestAxisX,
    ny: bestAxisY,
    penetration: minOverlap,
    cx,
    cy,
  };
}

function detectCollision(a: RigidBody, b: RigidBody): ContactManifold | null {
  // Fast broad-phase circle culling
  const maxR =
    (a.isCircle ? a.radius : Math.hypot(a.hw, a.hh)) +
    (b.isCircle ? b.radius : Math.hypot(b.hw, b.hh));
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx * dx + dy * dy > maxR * maxR) return null;

  if (a.isCircle && b.isCircle) {
    return detectCircleCircle(a, b);
  }
  if (a.isCircle && !b.isCircle) {
    return detectCircleObb(a, b);
  }
  if (!a.isCircle && b.isCircle) {
    const m = detectCircleObb(b, a);
    if (!m) return null;
    return {
      nx: -m.nx,
      ny: -m.ny,
      penetration: m.penetration,
      cx: m.cx,
      cy: m.cy,
    };
  }
  return detectObbObb(a, b);
}

function resolveCollision(
  a: RigidBody,
  b: RigidBody,
  m: ContactManifold,
  grabbedIndex: number,
  idxA: number,
  idxB: number
): void {
  const invMassA = idxA === grabbedIndex ? 0 : a.invMass;
  const invMassB = idxB === grabbedIndex ? 0 : b.invMass;
  const invInertiaA = idxA === grabbedIndex ? 0 : a.invInertia;
  const invInertiaB = idxB === grabbedIndex ? 0 : b.invInertia;
  const totalInvMass = invMassA + invMassB;
  if (totalInvMass <= 0) return;

  // Positional correction to prevent sinking
  const slop = 0.4;
  const percent = 0.48;
  const corrMag = (Math.max(m.penetration - slop, 0) / totalInvMass) * percent;
  a.x -= m.nx * corrMag * invMassA;
  a.y -= m.ny * corrMag * invMassA;
  b.x += m.nx * corrMag * invMassB;
  b.y += m.ny * corrMag * invMassB;

  const raX = m.cx - a.x;
  const raY = m.cy - a.y;
  const rbX = m.cx - b.x;
  const rbY = m.cy - b.y;

  // Relative velocity at contact point
  const rvx = b.vx - b.omega * rbY - (a.vx - a.omega * raY);
  const rvy = b.vy + b.omega * rbX - (a.vy + a.omega * raX);

  const velAlongNormal = rvx * m.nx + rvy * m.ny;
  if (velAlongNormal > 0) return;

  // Suppress micro-bouncing when resting
  const restitution =
    Math.abs(velAlongNormal) < 75 ? 0 : Math.min(a.restitution, b.restitution);

  const raCrossN = raX * m.ny - raY * m.nx;
  const rbCrossN = rbX * m.ny - rbY * m.nx;

  const denom =
    totalInvMass +
    raCrossN * raCrossN * invInertiaA +
    rbCrossN * rbCrossN * invInertiaB;

  if (denom <= 0) return;

  const j = (-(1 + restitution) * velAlongNormal) / denom;
  const impulseX = j * m.nx;
  const impulseY = j * m.ny;

  a.vx -= impulseX * invMassA;
  a.vy -= impulseY * invMassA;
  a.omega -= raCrossN * j * invInertiaA;

  b.vx += impulseX * invMassB;
  b.vy += impulseY * invMassB;
  b.omega += rbCrossN * j * invInertiaB;

  // Friction tangent impulse
  const rvx2 = b.vx - b.omega * rbY - (a.vx - a.omega * raY);
  const rvy2 = b.vy + b.omega * rbX - (a.vy + a.omega * raX);
  let tx = rvx2 - (rvx2 * m.nx + rvy2 * m.ny) * m.nx;
  let ty = rvy2 - (rvx2 * m.nx + rvy2 * m.ny) * m.ny;
  const tLen = Math.hypot(tx, ty);
  if (tLen > 0.001) {
    tx /= tLen;
    ty /= tLen;
    const raCrossT = raX * ty - raY * tx;
    const rbCrossT = rbX * ty - rbY * tx;
    const tDenom =
      totalInvMass +
      raCrossT * raCrossT * invInertiaA +
      rbCrossT * rbCrossT * invInertiaB;
    if (tDenom > 0) {
      let jt = -(rvx2 * tx + rvy2 * ty) / tDenom;
      const mu = Math.sqrt(a.friction * b.friction);
      jt = clamp(jt, -j * mu, j * mu);
      const fX = jt * tx;
      const fY = jt * ty;
      a.vx -= fX * invMassA;
      a.vy -= fY * invMassA;
      a.omega -= raCrossT * jt * invInertiaA;
      b.vx += fX * invMassB;
      b.vy += fY * invMassB;
      b.omega += rbCrossT * jt * invInertiaB;
    }
  }
}

function resolveWallContact(
  b: RigidBody,
  nx: number,
  ny: number,
  penetration: number,
  cx: number,
  cy: number
): void {
  b.x += nx * penetration;
  b.y += ny * penetration;

  const rx = cx - b.x;
  const ry = cy - b.y;
  const vx = b.vx - b.omega * ry;
  const vy = b.vy + b.omega * rx;
  const velAlongNormal = vx * nx + vy * ny;
  if (velAlongNormal >= 0) return;

  const restitution = Math.abs(velAlongNormal) < 70 ? 0 : b.restitution;
  const rCrossN = rx * ny - ry * nx;
  const denom = b.invMass + rCrossN * rCrossN * b.invInertia;
  const j = (-(1 + restitution) * velAlongNormal) / denom;

  b.vx += j * nx * b.invMass;
  b.vy += j * ny * b.invMass;
  b.omega += rCrossN * j * b.invInertia;

  // Wall friction
  const tx = -ny;
  const ty = nx;
  const vx2 = b.vx - b.omega * ry;
  const vy2 = b.vy + b.omega * rx;
  const vt = vx2 * tx + vy2 * ty;
  const rCrossT = rx * ty - ry * tx;
  const tDenom = b.invMass + rCrossT * rCrossT * b.invInertia;
  const jt = clamp(-vt / tDenom, -j * b.friction, j * b.friction);
  b.vx += jt * tx * b.invMass;
  b.vy += jt * ty * b.invMass;
  b.omega += rCrossT * jt * b.invInertia;
}

function createBodies(
  specs: GravityBodySpec[],
  stageWidth: number,
  stageHeight: number,
  settledStatic: boolean
): RigidBody[] {
  const scale = getScaleForWidth(stageWidth);
  const cols = stageWidth < 520 ? 3 : stageWidth < 900 ? 4 : 6;
  const usableWidth = Math.max(220, stageWidth - 48);
  const colWidth = usableWidth / cols;
  const floorReserve =
    stageWidth < 640 ? CONTROL_BAR_RESERVE_MOBILE : CONTROL_BAR_RESERVE_DESKTOP;
  const floorY = Math.max(260, stageHeight - floorReserve);

  return specs.map((spec, i) => {
    const w = Math.round(spec.width * scale);
    const h = Math.round(spec.height * scale);
    const hw = w * 0.5;
    const hh = h * 0.5;
    const isCircle = spec.shape === "circle";
    const radius = w * 0.5;

    const area = isCircle ? Math.PI * radius * radius : w * h;
    const mass = Math.max(1, area / 4200);
    const inertia = isCircle
      ? 0.5 * mass * radius * radius
      : (mass * (w * w + h * h)) / 12;

    const col = i % cols;
    const row = Math.floor(i / cols);

    // Deterministic pseudo-random jitter so SSR/initial layout is balanced
    const seedA = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
    const randA = seedA - Math.floor(seedA);
    const seedB = Math.sin(i * 78.233 + 4.56) * 43758.5453;
    const randB = seedB - Math.floor(seedB);

    const xBase = 24 + colWidth * (col + 0.5);
    const xJitter = (randA - 0.5) * Math.min(48, colWidth * 0.45);
    const x = clamp(xBase + xJitter, hw + 18, Math.max(hw + 18, stageWidth - hw - 18));

    const y = settledStatic
      ? Math.max(120, floorY - hh - row * (h * 0.92 + 6))
      : -50 - row * (96 * scale) - randB * 75 - (i % 3) * 28;

    return {
      id: spec.id,
      spec,
      w,
      h,
      hw,
      hh,
      radius,
      isCircle,
      x,
      y,
      vx: settledStatic ? 0 : (randA - 0.5) * 140,
      vy: settledStatic ? 0 : 40 + randB * 90,
      angle: (randB - 0.5) * (settledStatic ? 0.24 : 0.65),
      omega: settledStatic ? 0 : (randA - 0.5) * 2.4,
      mass,
      invMass: 1 / mass,
      inertia,
      invInertia: 1 / inertia,
      restitution: isCircle ? 0.56 : 0.46,
      friction: 0.36,
      hasEntered: settledStatic,
      phase: i * 0.85,
    };
  });
}

export function PhysicsPlaygroundStage({
  accentColor = "#FF5E3A",
  motionSpeed = 1,
  isEditMode = false,
  soundEnabled = false,
  bodies: bodySpecs = GRAVITY_PLAYGROUND_BODIES,
  className,
  children,
}: PhysicsPlaygroundStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const bodyElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const bodiesRef = useRef<RigidBody[]>([]);
  const grabRef = useRef<GrabState | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({
    width: 1200,
    height: 760,
  });
  const zeroGravityRef = useRef(false);
  const isEditModeRef = useRef(isEditMode);
  const motionSpeedRef = useRef(motionSpeed);

  const [zeroGravity, setZeroGravity] = useState(false);
  const [shockwaveTick, setShockwaveTick] = useState(0);
  const [grabbedId, setGrabbedId] = useState<string | null>(null);
  const [stageWidth, setStageWidth] = useState<number>(1200);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    zeroGravityRef.current = zeroGravity;
  }, [zeroGravity]);

  useEffect(() => {
    isEditModeRef.current = isEditMode;
    if (isEditMode) {
      grabRef.current = null;
      setGrabbedId(null);
    }
  }, [isEditMode]);

  useEffect(() => {
    motionSpeedRef.current = clamp(motionSpeed || 1, 0.35, 2.2);
  }, [motionSpeed]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const syncDomPositions = useCallback(() => {
    const list = bodiesRef.current;
    for (let i = 0; i < list.length; i++) {
      const el = bodyElsRef.current[i];
      if (!el) continue;
      const b = list[i];
      el.style.transform = `translate3d(${(b.x - b.hw).toFixed(1)}px, ${(b.y - b.hh).toFixed(1)}px, 0) rotate(${b.angle.toFixed(4)}rad)`;
    }
  }, []);

  // Initialize stage dimensions & spawn cascading bodies on mount
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const measureAndInit = () => {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(480, Math.round(rect.height));
      const prevW = sizeRef.current.width;
      sizeRef.current = { width: w, height: h };
      setStageWidth(w);

      if (bodiesRef.current.length === 0) {
        bodiesRef.current = createBodies(bodySpecs, w, h, reducedMotion);
        syncDomPositions();
      } else if (Math.abs(prevW - w) > 80) {
        // Rescale dimensions & keep bodies inside new bounds
        const scale = getScaleForWidth(w);
        const floorReserve =
          w < 640 ? CONTROL_BAR_RESERVE_MOBILE : CONTROL_BAR_RESERVE_DESKTOP;
        const floorY = Math.max(260, h - floorReserve);
        bodiesRef.current.forEach((b) => {
          b.w = Math.round(b.spec.width * scale);
          b.h = Math.round(b.spec.height * scale);
          b.hw = b.w * 0.5;
          b.hh = b.h * 0.5;
          b.radius = b.w * 0.5;
          b.x = clamp(b.x, b.hw + 12, Math.max(b.hw + 12, w - b.hw - 12));
          if (b.hasEntered) {
            b.y = clamp(b.y, b.hh + 12, Math.max(b.hh + 12, floorY - b.hh));
          }
        });
        syncDomPositions();
      }
    };

    measureAndInit();

    const ro = new ResizeObserver(() => {
      measureAndInit();
    });
    ro.observe(stage);

    return () => {
      ro.disconnect();
    };
  }, [bodySpecs, reducedMotion, syncDomPositions]);

  // Main 60fps rigid-body physics loop
  useEffect(() => {
    if (reducedMotion) {
      syncDomPositions();
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const stepPhysics = (now: number) => {
      rafId = window.requestAnimationFrame(stepPhysics);

      const rawDt = Math.min((now - lastTime) / 1000, 1 / 30);
      lastTime = now;
      if (rawDt <= 0 || isEditModeRef.current) return;

      const list = bodiesRef.current;
      if (list.length === 0) return;

      const { width, height } = sizeRef.current;
      const floorReserve =
        width < 640 ? CONTROL_BAR_RESERVE_MOBILE : CONTROL_BAR_RESERVE_DESKTOP;
      const wallLeft = 10;
      const wallRight = width - 10;
      const wallTop = 10;
      const wallFloor = Math.max(260, height - floorReserve);

      const speed = motionSpeedRef.current;
      const dt = (rawDt * speed) / SUBSTEPS;
      const isZeroG = zeroGravityRef.current;
      const grab = grabRef.current;
      const grabbedIndex = grab ? grab.bodyIndex : -1;

      for (let sub = 0; sub < SUBSTEPS; sub++) {
        elapsed += dt;

        // 1. Integrate forces & velocities
        for (let i = 0; i < list.length; i++) {
          const b = list[i];

          if (i === grabbedIndex && grab) {
            const dx = grab.targetX - b.x;
            const dy = grab.targetY - b.y;
            const followRate = Math.min(1, dt * 36);
            const nextX = b.x + dx * followRate;
            const nextY = b.y + dy * followRate;
            b.vx = clamp((nextX - b.x) / Math.max(dt, 0.001), -MAX_LINEAR_SPEED, MAX_LINEAR_SPEED);
            b.vy = clamp((nextY - b.y) / Math.max(dt, 0.001), -MAX_LINEAR_SPEED, MAX_LINEAR_SPEED);
            b.x = nextX;
            b.y = nextY;
            b.omega *= 0.88;
            b.angle += b.omega * dt;
            b.hasEntered = true;
            continue;
          }

          if (isZeroG) {
            // Gentle harmonic buoyant float in zero gravity
            const driftX = Math.sin(elapsed * 1.15 + b.phase) * 42;
            const driftY = Math.cos(elapsed * 0.95 + b.phase * 1.3) * 38;
            b.vx += driftX * dt;
            b.vy += driftY * dt;
            b.vx *= 0.996;
            b.vy *= 0.996;
            b.omega *= 0.994;
          } else {
            b.vy += BASE_GRAVITY * dt;
            b.vx *= 0.9985;
            b.vy *= 0.999;
            b.omega *= 0.992;
          }

          b.vx = clamp(b.vx, -MAX_LINEAR_SPEED, MAX_LINEAR_SPEED);
          b.vy = clamp(b.vy, -MAX_LINEAR_SPEED, MAX_LINEAR_SPEED);
          b.omega = clamp(b.omega, -MAX_ANGULAR_SPEED, MAX_ANGULAR_SPEED);

          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.angle += b.omega * dt;

          // Mark body as inside stage once it passes the top boundary
          if (!b.hasEntered && b.y - b.hh > wallTop + 6) {
            b.hasEntered = true;
          }
        }

        // 2. Pairwise rigid-body collisions
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            const manifold = detectCollision(list[i], list[j]);
            if (manifold) {
              resolveCollision(list[i], list[j], manifold, grabbedIndex, i, j);
            }
          }
        }

        // 3. Stage boundary collisions with rotational torque
        for (let i = 0; i < list.length; i++) {
          if (i === grabbedIndex) continue;
          const b = list[i];

          if (b.isCircle) {
            if (b.x - b.radius < wallLeft) {
              resolveWallContact(b, 1, 0, wallLeft - (b.x - b.radius), wallLeft, b.y);
            } else if (b.x + b.radius > wallRight) {
              resolveWallContact(b, -1, 0, b.x + b.radius - wallRight, wallRight, b.y);
            }
            if (b.y + b.radius > wallFloor) {
              resolveWallContact(b, 0, -1, b.y + b.radius - wallFloor, b.x, wallFloor);
            } else if (b.hasEntered && b.y - b.radius < wallTop) {
              resolveWallContact(b, 0, 1, wallTop - (b.y - b.radius), b.x, wallTop);
            }
          } else {
            const corners = getObbCorners(b);
            let minX = Infinity;
            let maxX = -Infinity;
            let minY = Infinity;
            let maxY = -Infinity;
            let minXi = 0;
            let maxXi = 0;
            let minYi = 0;
            let maxYi = 0;

            for (let c = 0; c < 4; c++) {
              const [cx, cy] = corners[c];
              if (cx < minX) {
                minX = cx;
                minXi = c;
              }
              if (cx > maxX) {
                maxX = cx;
                maxXi = c;
              }
              if (cy < minY) {
                minY = cy;
                minYi = c;
              }
              if (cy > maxY) {
                maxY = cy;
                maxYi = c;
              }
            }

            if (minX < wallLeft) {
              resolveWallContact(
                b,
                1,
                0,
                wallLeft - minX,
                corners[minXi][0],
                corners[minXi][1]
              );
            } else if (maxX > wallRight) {
              resolveWallContact(
                b,
                -1,
                0,
                maxX - wallRight,
                corners[maxXi][0],
                corners[maxXi][1]
              );
            }

            if (maxY > wallFloor) {
              // Average bottom-most corners if landing nearly flat for stable stacking
              let sumX = 0;
              let count = 0;
              for (let c = 0; c < 4; c++) {
                if (maxY - corners[c][1] <= 3) {
                  sumX += corners[c][0];
                  count++;
                }
              }
              resolveWallContact(
                b,
                0,
                -1,
                maxY - wallFloor,
                count > 0 ? sumX / count : corners[maxYi][0],
                wallFloor
              );
            } else if (b.hasEntered && minY < wallTop) {
              resolveWallContact(
                b,
                0,
                1,
                wallTop - minY,
                corners[minYi][0],
                wallTop
              );
            }
          }
        }
      }

      syncDomPositions();
    };

    rafId = window.requestAnimationFrame(stepPhysics);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion, syncDomPositions]);

  // Interactive control handlers
  const handleToggleZeroGravity = useCallback(() => {
    if (soundEnabled) tactileSound.playClick();
    setZeroGravity((prev) => {
      const next = !prev;
      zeroGravityRef.current = next;
      if (next) {
        // Give every body a buoyant lift & gentle spin when entering 0G
        bodiesRef.current.forEach((b, idx) => {
          b.hasEntered = true;
          const dir = idx % 2 === 0 ? 1 : -1;
          b.vy = -180 - ((idx * 37) % 190);
          b.vx += dir * (40 + ((idx * 23) % 90));
          b.omega += dir * (0.6 + ((idx * 13) % 12) * 0.12);
        });
      }
      return next;
    });
  }, [soundEnabled]);

  const handleDropFresh = useCallback(() => {
    if (soundEnabled) tactileSound.playClick();
    grabRef.current = null;
    setGrabbedId(null);
    setZeroGravity(false);
    zeroGravityRef.current = false;
    const { width, height } = sizeRef.current;
    bodiesRef.current = createBodies(bodySpecs, width, height, reducedMotion);
    syncDomPositions();
  }, [bodySpecs, reducedMotion, soundEnabled, syncDomPositions]);

  const handleShockwave = useCallback(() => {
    if (soundEnabled) tactileSound.playClick();
    setShockwaveTick((t) => t + 1);
    const { width, height } = sizeRef.current;
    const originX = width * 0.5;
    const originY = height - 80;

    bodiesRef.current.forEach((b, idx) => {
      b.hasEntered = true;
      const dx = b.x - originX;
      const dy = b.y - originY;
      const dist = Math.max(40, Math.hypot(dx, dy));
      const nx = dx / dist;
      const strength = clamp(1280 - dist * 0.45, 580, 1180);
      const jitter = ((idx % 5) - 2) * 75;
      b.vx += nx * strength * 0.72 + jitter;
      b.vy = Math.min(b.vy, 0) - (strength * 0.92 + ((idx * 41) % 240));
      b.omega += (nx >= 0 ? 1 : -1) * (2.6 + ((idx * 17) % 10) * 0.35);
    });
  }, [soundEnabled]);

  // Pointer grab & throw handlers
  const handleBodyPointerDown = useCallback(
    (index: number, e: React.PointerEvent<HTMLDivElement>) => {
      if (isEditModeRef.current || reducedMotion) return;
      const stage = stageRef.current;
      const body = bodiesRef.current[index];
      if (!stage || !body) return;

      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }

      if (soundEnabled) tactileSound.playClick();

      const rect = stage.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const now = performance.now();

      grabRef.current = {
        bodyIndex: index,
        pointerId: e.pointerId,
        offsetX: px - body.x,
        offsetY: py - body.y,
        targetX: body.x,
        targetY: body.y,
        samples: [{ x: px, y: py, t: now }],
      };
      setGrabbedId(body.id);
    },
    [reducedMotion, soundEnabled]
  );

  const handleBodyPointerMove = useCallback(
    (index: number, e: React.PointerEvent<HTMLDivElement>) => {
      const grab = grabRef.current;
      if (!grab || grab.bodyIndex !== index || grab.pointerId !== e.pointerId) {
        return;
      }
      const stage = stageRef.current;
      if (!stage) return;

      const rect = stage.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const now = performance.now();

      grab.targetX = clamp(px - grab.offsetX, 24, Math.max(24, rect.width - 24));
      grab.targetY = clamp(py - grab.offsetY, 24, Math.max(24, rect.height - 56));

      grab.samples.push({ x: px, y: py, t: now });
      // Keep only last 90ms of samples for responsive release velocity
      while (grab.samples.length > 2 && now - grab.samples[0].t > 90) {
        grab.samples.shift();
      }
    },
    []
  );

  const releaseGrab = useCallback(
    (index: number, e: React.PointerEvent<HTMLDivElement>) => {
      const grab = grabRef.current;
      if (!grab || grab.bodyIndex !== index || grab.pointerId !== e.pointerId) {
        return;
      }
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }

      const body = bodiesRef.current[index];
      if (body && grab.samples.length >= 2) {
        const first = grab.samples[0];
        const last = grab.samples[grab.samples.length - 1];
        const dtSec = Math.max(0.012, (last.t - first.t) / 1000);
        const flingVx = clamp(
          ((last.x - first.x) / dtSec) * 1.05,
          -MAX_LINEAR_SPEED,
          MAX_LINEAR_SPEED
        );
        const flingVy = clamp(
          ((last.y - first.y) / dtSec) * 1.05,
          -MAX_LINEAR_SPEED,
          MAX_LINEAR_SPEED
        );
        body.vx = flingVx;
        body.vy = flingVy;
        // Torque from grab offset cross fling vector
        body.omega = clamp(
          ((grab.offsetX * flingVy - grab.offsetY * flingVx) / 14000),
          -MAX_ANGULAR_SPEED,
          MAX_ANGULAR_SPEED
        );
      }

      grabRef.current = null;
      setGrabbedId(null);
    },
    []
  );

  const scale = useMemo(() => getScaleForWidth(stageWidth), [stageWidth]);

  return (
    <div
      ref={stageRef}
      className={cn(
        "relative flex min-h-[88vh] w-full flex-col justify-between overflow-hidden select-none",
        className
      )}
    >
      {/* Subtle Swiss Architectural Grid Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(rgba(17, 17, 17, 0.14) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Shockwave Visual Pulse Ring */}
      {shockwaveTick > 0 && (
        <div
          key={shockwaveTick}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-16 left-1/2 z-10 h-24 w-24 -translate-x-1/2 rounded-full border-2 animate-ping"
          style={{
            borderColor: accentColor,
            animationDuration: "650ms",
            animationIterationCount: 1,
          }}
        />
      )}

      {/* Editorial Hero Content Slot (Headline / Header / Subtitle) */}
      <div className="relative z-10 flex flex-1 flex-col justify-between">
        {children}
      </div>

      {/* 2D Rigid-Body Physics Layer (16 Tactile Badges & Stickers) */}
      <div
        aria-label="可拖拽物理徽章舞台"
        className={cn(
          "absolute inset-0 z-20 overflow-hidden",
          isEditMode ? "pointer-events-none opacity-80" : "pointer-events-none"
        )}
      >
        {bodySpecs.map((spec, index) => {
          const w = Math.round(spec.width * scale);
          const h = Math.round(spec.height * scale);
          const bgColor = spec.bg === "accent" ? accentColor : spec.bg;
          const isGrabbed = grabbedId === spec.id;
          const radiusClass =
            spec.shape === "circle"
              ? "rounded-full"
              : spec.shape === "pill"
                ? "rounded-full"
                : "rounded-xl";

          return (
            <div
              key={spec.id}
              ref={(el) => {
                bodyElsRef.current[index] = el;
              }}
              data-gravity-body={spec.id}
              onPointerDown={(e) => handleBodyPointerDown(index, e)}
              onPointerMove={(e) => handleBodyPointerMove(index, e)}
              onPointerUp={(e) => releaseGrab(index, e)}
              onPointerCancel={(e) => releaseGrab(index, e)}
              className={cn(
                "absolute left-0 top-0 flex items-center justify-center touch-none will-change-transform",
                radiusClass,
                isEditMode
                  ? "pointer-events-none"
                  : "pointer-events-auto cursor-grab active:cursor-grabbing",
                isGrabbed
                  ? "z-30 ring-2 ring-[#111111] ring-offset-2 ring-offset-[#F3F1EB]"
                  : "z-20"
              )}
              style={{
                width: `${w}px`,
                height: `${h}px`,
                backgroundColor: bgColor,
                color: spec.fg,
                border: spec.border
                  ? `2px solid ${spec.border}`
                  : "2px solid #111111",
                boxShadow: isGrabbed
                  ? "8px 10px 0px rgba(17, 17, 17, 0.92)"
                  : "4px 5px 0px rgba(17, 17, 17, 0.9)",
                transform: "translate3d(-999px, -999px, 0)",
              }}
            >
              {spec.shape === "circle" ? (
                <span
                  className={cn(
                    "font-bold leading-none tracking-tight",
                    spec.emphasis === "symbol"
                      ? "text-2xl sm:text-3xl"
                      : "font-mono text-sm sm:text-base"
                  )}
                >
                  {spec.label}
                </span>
              ) : (
                <div className="flex items-center gap-2 px-3 sm:gap-2.5 sm:px-4">
                  <span
                    className={cn(
                      "whitespace-nowrap font-bold leading-none tracking-[-0.02em]",
                      spec.emphasis === "mono"
                        ? "font-mono text-xs sm:text-sm"
                        : "text-xs sm:text-[15px]"
                    )}
                  >
                    {spec.label}
                  </span>
                  {spec.subLabel && (
                    <span
                      className="rounded-full border border-current/25 px-1.5 py-0.5 font-mono text-[9px] font-semibold leading-none tracking-[0.08em] uppercase sm:text-[10px]"
                      style={{ color: spec.subFg ?? spec.fg }}
                    >
                      {spec.subLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Tactile Swiss Physics Control Bar */}
      <div className="relative z-30 mx-auto w-full max-w-[1440px] px-4 pb-5 pt-2 sm:px-8 md:px-10 md:pb-7">
        <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border-2 border-[#111111] bg-[#F3F1EB]/95 p-2.5 shadow-[5px_5px_0px_#111111] backdrop-blur-md sm:flex-row sm:items-center sm:px-4 sm:py-2.5">
          {/* Live Telemetry Readout */}
          <div className="flex items-center justify-between gap-3 px-1.5 sm:justify-start">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "h-2.5 w-2.5 rounded-full border border-[#111111]",
                  zeroGravity ? "animate-pulse" : ""
                )}
                style={{
                  backgroundColor: zeroGravity ? "#2563EB" : accentColor,
                }}
              />
              <span className="font-mono text-[11px] font-bold tracking-[0.12em] text-[#111111] uppercase">
                {zeroGravity ? "0.0 G · 失重场" : "9.8 m/s² · 重力场"}
              </span>
            </div>
            <span className="hidden h-3.5 w-px bg-[#111111]/25 sm:inline-block" />
            <span className="font-mono text-[11px] text-[#111111]/65">
              {isEditMode
                ? "编辑模式 · 物理已暂停"
                : `${bodySpecs.length} BODIES · 拖拽抛掷任意徽章`}
            </span>
          </div>

          {/* 3 Interactive Physics Trigger Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="gravity-zero-btn"
              onClick={handleToggleZeroGravity}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#111111] px-3.5 py-2 text-xs font-bold tracking-[0.04em] transition-transform active:translate-y-0.5 sm:flex-none",
                zeroGravity
                  ? "bg-[#2563EB] text-white shadow-[2px_2px_0px_#111111]"
                  : "bg-[#FFFFFF] text-[#111111] hover:bg-[#C6F432]"
              )}
            >
              <Wind className="h-3.5 w-3.5 shrink-0" />
              <span>{zeroGravity ? "恢复重力" : "失重漂浮"}</span>
            </button>

            <button
              type="button"
              data-testid="gravity-drop-btn"
              onClick={handleDropFresh}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#111111] bg-[#FFFFFF] px-3.5 py-2 text-xs font-bold tracking-[0.04em] text-[#111111] transition-transform hover:bg-[#C4B5FD] active:translate-y-0.5 sm:flex-none"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>重新抛落</span>
            </button>

            <button
              type="button"
              data-testid="gravity-shake-btn"
              onClick={handleShockwave}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#111111] px-3.5 py-2 text-xs font-bold tracking-[0.04em] text-[#111111] shadow-[2px_2px_0px_#111111] transition-transform hover:brightness-105 active:translate-y-0.5 sm:flex-none"
              style={{ backgroundColor: accentColor }}
            >
              <Zap className="h-3.5 w-3.5 shrink-0" />
              <span>冲击波震荡</span>
            </button>
          </div>
        </div>
      </div>

      {/* Subtle Edit Mode Indicator */}
      {isEditMode && (
        <div className="pointer-events-none absolute right-4 top-20 z-30 inline-flex items-center gap-1.5 rounded-full border-2 border-[#111111] bg-[#C6F432] px-3 py-1 text-[11px] font-bold text-[#111111] shadow-[2px_2px_0px_#111111]">
          <Sparkles className="h-3 w-3" />
          <span>画布编辑中 · 物理交互已锁定</span>
        </div>
      )}
    </div>
  );
}
