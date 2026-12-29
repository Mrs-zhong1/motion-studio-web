"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Plus, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export interface NumberCounterOdometerProps {
  /** Target numeric KPI / milestone value */
  value?: number | string;
  /** Optional leading currency or unit prefix */
  prefix?: string;
  /** Optional trailing unit or milestone suffix */
  suffix?: string;
  /** Accent highlight color for mechanical trim & glow (hex) */
  accentColor?: string;
  /** Roll settling duration in seconds */
  duration?: number;
  /** Container className */
  className?: string;
}

const DIGIT_STRIP = Array.from({ length: 30 }, (_, idx) => idx % 10);
const ODOMETER_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function formatNumberDisplay(raw: number | string): string {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
    }).format(raw);
  }
  const str = String(raw).trim();
  const parsed = Number(str.replace(/,/g, ""));
  if (str.length > 0 && Number.isFinite(parsed) && !str.includes(" ")) {
    const decimalPart = str.includes(".") ? str.split(".")[1]?.length ?? 0 : 0;
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: Math.min(decimalPart, 2),
      maximumFractionDigits: Math.min(decimalPart, 2),
    }).format(parsed);
  }
  return str || "0";
}

interface DigitDrumProps {
  digit: number;
  colIndex: number;
  totalDigits: number;
  duration: number;
  accentColor: string;
  cycleKey: number;
}

function DigitDrum({
  digit,
  colIndex,
  totalDigits,
  duration,
  accentColor,
  cycleKey,
}: DigitDrumProps) {
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    setSettled(false);
    const frame = window.requestAnimationFrame(() => {
      setSettled(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [cycleKey]);

  // Rightmost digits complete an extra full mechanical drum rotation
  const fromRight = Math.max(0, totalDigits - 1 - colIndex);
  const revolutions = fromRight === 0 ? 2 : 1;
  const targetSlot = revolutions * 10 + digit;
  const startSlot = 0;

  return (
    <span className="relative inline-flex h-[1.32em] w-[0.82em] items-center justify-center overflow-hidden rounded-xl border border-white/12 bg-zinc-950/90 shadow-[inset_0_10px_18px_rgba(0,0,0,0.85),inset_0_-10px_18px_rgba(0,0,0,0.85)]">
      {/* Subtle mechanical horizontal split hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-20 h-px -translate-y-1/2 bg-white/[0.08]"
      />
      {/* Top specular highlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1 top-0 z-20 h-px opacity-60"
        style={{
          background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
        }}
      />

      <motion.span
        key={cycleKey}
        initial={{ y: `${-startSlot * 100}%` }}
        animate={{ y: settled ? `${-targetSlot * 100}%` : `${-startSlot * 100}%` }}
        transition={{
          duration: Math.max(0.45, duration + colIndex * 0.09),
          delay: colIndex * 0.045,
          ease: ODOMETER_EASE,
        }}
        className="absolute inset-x-0 top-0 flex flex-col items-center will-change-transform"
      >
        {DIGIT_STRIP.map((num, slotIdx) => (
          <span
            key={slotIdx}
            className="flex h-[1.32em] w-full shrink-0 items-center justify-center font-mono font-semibold text-zinc-50 tabular-nums"
          >
            {num}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function NumberCounterOdometer({
  value = 12840,
  prefix = "¥",
  suffix = "+",
  accentColor = "#38BDF8",
  duration = 1.35,
  className,
}: NumberCounterOdometerProps) {
  const [bonus, setBonus] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);

  // Reset interactive bonus when prop value changes externally
  useEffect(() => {
    setBonus(0);
    setCycleKey((k) => k + 1);
  }, [value]);

  const effectiveValue = useMemo(() => {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value + bonus;
    }
    const parsed = Number(String(value).replace(/,/g, ""));
    if (Number.isFinite(parsed) && bonus !== 0) {
      return parsed + bonus;
    }
    return value;
  }, [value, bonus]);

  const formatted = useMemo(
    () => formatNumberDisplay(effectiveValue),
    [effectiveValue]
  );

  const tokens = useMemo(() => Array.from(formatted), [formatted]);
  const digitCount = useMemo(
    () => tokens.filter((ch) => /[0-9]/.test(ch)).length,
    [tokens]
  );

  let runningDigitIdx = 0;

  return (
    <div
      className={cn(
        "relative flex w-full flex-col items-start justify-center gap-6 px-6 py-10 md:px-10",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium uppercase tracking-[0.22em] text-zinc-400">
        <span
          className="h-2 w-2 rounded-full"
          style={{
            backgroundColor: accentColor,
            boxShadow: `0 0 12px ${accentColor}`,
          }}
        />
        <span>MECHANICAL ODOMETER · 机械翻牌数字滚轮</span>
      </div>

      {/* Odometer Display Chassis */}
      <div className="relative flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.025] px-5 py-5 text-4xl shadow-[0_24px_64px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:text-6xl">
        {prefix && (
          <span
            className="mr-1 font-mono text-[0.68em] font-semibold tracking-tight"
            style={{ color: accentColor }}
          >
            {prefix}
          </span>
        )}

        <div
          className="inline-flex items-center gap-1"
          aria-label={`${prefix}${formatted}${suffix}`}
        >
          {tokens.map((token, idx) => {
            if (/[0-9]/.test(token)) {
              const colIdx = runningDigitIdx;
              runningDigitIdx += 1;
              return (
                <DigitDrum
                  key={`d-${colIdx}-${digitCount}`}
                  digit={Number(token)}
                  colIndex={colIdx}
                  totalDigits={digitCount}
                  duration={duration}
                  accentColor={accentColor}
                  cycleKey={cycleKey}
                />
              );
            }
            return (
              <span
                key={`s-${idx}-${token}`}
                className="inline-flex h-[1.32em] items-end pb-1 font-mono text-[0.72em] font-semibold text-zinc-400"
              >
                {token}
              </span>
            );
          })}
        </div>

        {suffix && (
          <span
            className="ml-1.5 font-mono text-[0.58em] font-semibold tracking-tight"
            style={{ color: accentColor }}
          >
            {suffix}
          </span>
        )}
      </div>

      {/* Interactive Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            setBonus(0);
            setCycleKey((k) => k + 1);
          }}
          className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/[0.1] active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-rotate-180" />
          <span>重播滚轮计数</span>
        </button>

        <button
          type="button"
          onClick={() => setBonus((b) => b + 256)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/[0.1] active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" style={{ color: accentColor }} />
          <span>里程碑 +256</span>
        </button>
      </div>
    </div>
  );
}
