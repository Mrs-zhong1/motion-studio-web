"use client";

import React, { useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface VelocityMarqueeProps {
  /** Repeating marquee headline text */
  text?: string;
  /** Base horizontal speed in pixels per second */
  baseVelocity?: number;
  /** Velocity-linked skew intensity (0..1) */
  skewFactor?: number;
  /** Accent separator & glow color (hex) */
  accentColor?: string;
  /** Container className */
  className?: string;
}

export function VelocityMarquee({
  text = "MOTION STUDIO · 流体动效 · 交互美学 · WEBGL SHADER · 中文排版",
  baseVelocity = 65,
  skewFactor = 0.35,
  accentColor = "#38BDF8",
  className,
}: VelocityMarqueeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const firstSegmentRef = useRef<HTMLDivElement | null>(null);

  const tokens = useMemo(() => {
    const parts = text
      .split("·")
      .map((item) => item.trim())
      .filter(Boolean);
    return parts.length > 0 ? parts : [text];
  }, [text]);

  useGSAP(
    () => {
      const container = containerRef.current;
      const track = trackRef.current;
      const segment = firstSegmentRef.current;
      if (!container || !track || !segment) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      let x = 0;
      let direction = -1;
      let velocityBoost = 0;
      let currentSkew = 0;

      const trigger = ScrollTrigger.create({
        onUpdate: (self) => {
          const vel = self.getVelocity();
          if (Math.abs(vel) > 15) {
            direction = vel > 0 ? -1 : 1;
            velocityBoost = gsap.utils.clamp(-420, 420, vel * 0.14);
          }
        },
      });

      const handleWheel = (e: WheelEvent) => {
        if (Math.abs(e.deltaY) > 2) {
          direction = e.deltaY > 0 ? -1 : 1;
          velocityBoost = gsap.utils.clamp(-360, 360, e.deltaY * 2.2);
        }
      };

      container.addEventListener("wheel", handleWheel, { passive: true });

      const setX = gsap.quickSetter(track, "x", "px");
      const setSkew = gsap.quickSetter(track, "skewX", "deg");

      const tick = (_time: number, deltaTime: number) => {
        const dt = Math.min(deltaTime / 1000, 0.05);
        const loopWidth = segment.offsetWidth || 1;

        // Smooth decay of scroll impulse back to base cruising velocity
        velocityBoost *= Math.pow(0.08, dt);

        const speed = direction * baseVelocity - velocityBoost;
        x += speed * dt;

        // Wrap seamlessly within [-loopWidth, 0)
        if (x <= -loopWidth) {
          x += loopWidth;
        } else if (x > 0) {
          x -= loopWidth;
        }

        const targetSkew = gsap.utils.clamp(
          -14,
          14,
          (-velocityBoost / 24) * skewFactor
        );
        currentSkew += (targetSkew - currentSkew) * 0.12;

        setX(x);
        setSkew(currentSkew);
      };

      gsap.ticker.add(tick);

      return () => {
        gsap.ticker.remove(tick);
        trigger.kill();
        container.removeEventListener("wheel", handleWheel);
      };
    },
    {
      scope: containerRef,
      dependencies: [text, baseVelocity, skewFactor],
      revertOnUpdate: true,
    }
  );

  const renderStrip = (keyPrefix: string) => (
    <div className="flex shrink-0 items-center gap-8 pr-8">
      {tokens.map((token, idx) => (
        <React.Fragment key={`${keyPrefix}-${idx}`}>
          <span className="whitespace-nowrap text-3xl font-semibold tracking-tight text-zinc-100 sm:text-4xl md:text-5xl">
            {token}
          </span>
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{
              backgroundColor: accentColor,
              boxShadow: `0 0 14px ${accentColor}`,
            }}
          />
        </React.Fragment>
      ))}
    </div>
  );

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex w-full select-none flex-col justify-center overflow-hidden py-10",
        className
      )}
      style={{
        maskImage:
          "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
      }}
    >
      <div
        ref={trackRef}
        className="flex w-max items-center will-change-transform"
      >
        <div ref={firstSegmentRef} className="flex shrink-0 items-center">
          {renderStrip("a")}
          {renderStrip("b")}
        </div>
        <div aria-hidden="true" className="flex shrink-0 items-center">
          {renderStrip("c")}
          {renderStrip("d")}
        </div>
      </div>
    </div>
  );
}
