"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface LenisContextValue {
  lenis: Lenis | null;
  isReducedMotion: boolean;
}

const LenisContext = createContext<LenisContextValue>({
  lenis: null,
  isReducedMotion: false,
});

export function useLenis(): LenisContextValue {
  return useContext(LenisContext);
}

export interface LenisProviderProps {
  children: React.ReactNode;
  /** Smoothness lerp factor (0.05 - 0.2). Default: 0.1 */
  lerp?: number;
  /** Wheel multiplier. Default: 1 */
  wheelMultiplier?: number;
}

/**
 * Syncs Lenis smooth scrolling with gsap.ticker and ScrollTrigger.update.
 * Automatically respects prefers-reduced-motion, resets scroll and refreshes
 * ScrollTrigger on Next.js App Router route transitions, and cleans up cleanly.
 */
export function LenisProvider({
  children,
  lerp = 0.1,
  wheelMultiplier = 1,
}: LenisProviderProps) {
  const pathname = usePathname();
  const [lenisInstance, setLenisInstance] = useState<Lenis | null>(null);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateReducedMotion = () => {
      setIsReducedMotion(mediaQuery.matches);
    };
    updateReducedMotion();

    mediaQuery.addEventListener("change", updateReducedMotion);
    return () => {
      mediaQuery.removeEventListener("change", updateReducedMotion);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (isReducedMotion) {
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
        setLenisInstance(null);
      }
      return;
    }

    const lenis = new Lenis({
      lerp,
      wheelMultiplier,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: false,
    });

    lenisRef.current = lenis;
    setLenisInstance(lenis);

    const handleScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on("scroll", handleScroll);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.off("scroll", handleScroll);
      lenis.destroy();
      lenisRef.current = null;
      setLenisInstance(null);
    };
  }, [isReducedMotion, lerp, wheelMultiplier]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }

    let rafId1 = 0;
    let rafId2 = 0;
    rafId1 = window.requestAnimationFrame(() => {
      rafId2 = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    });

    return () => {
      window.cancelAnimationFrame(rafId1);
      window.cancelAnimationFrame(rafId2);
    };
  }, [pathname]);

  return (
    <LenisContext.Provider
      value={{ lenis: lenisInstance, isReducedMotion }}
    >
      {children}
    </LenisContext.Provider>
  );
}
