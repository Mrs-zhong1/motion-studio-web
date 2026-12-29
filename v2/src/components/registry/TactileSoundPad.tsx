"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Volume2, VolumeX, Waves } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TactileSoundPadProps {
  /** Master synthesis gain (0.1..1.0) */
  volume?: number;
  /** Primary highlight & waveform color (hex) */
  accentColor?: string;
  /** Container className */
  className?: string;
}

type SoundPresetId = "tick" | "ping" | "swoosh" | "chime";

interface SoundPadSpec {
  id: SoundPresetId;
  titleZh: string;
  titleEn: string;
  spec: string;
  durationMs: number;
}

const SOUND_PADS: SoundPadSpec[] = [
  {
    id: "tick",
    titleZh: "机械微顿",
    titleEn: "Mechanical Tick",
    spec: "HP Noise + 1.8kHz Snap",
    durationMs: 28,
  },
  {
    id: "ping",
    titleZh: "玻璃悬停",
    titleEn: "Glass Hover Ping",
    spec: "1480Hz / 2960Hz Sine",
    durationMs: 180,
  },
  {
    id: "swoosh",
    titleZh: "空间气浪",
    titleEn: "Spatial Swoosh",
    spec: "Bandpass Air Sweep",
    durationMs: 320,
  },
  {
    id: "chime",
    titleZh: "和声共鸣",
    titleEn: "Harmonic Chime",
    spec: "C5 · E5 · G5 · B5 Bell",
    durationMs: 680,
  },
];

const BAR_COUNT = 28;

export function TactileSoundPad({
  volume = 0.65,
  accentColor = "#38BDF8",
  className,
}: TactileSoundPadProps) {
  const [muted, setMuted] = useState(false);
  const [activeId, setActiveId] = useState<SoundPresetId | null>(null);
  const [lastTriggered, setLastTriggered] = useState<SoundPadSpec>(SOUND_PADS[0]);
  const [bars, setBars] = useState<number[]>(() =>
    Array.from({ length: BAR_COUNT }, () => 0.08)
  );

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const energyRef = useRef<number>(0);

  const ensureAudio = useCallback((): {
    ctx: AudioContext;
    analyser: AnalyserNode;
  } | null => {
    if (typeof window === "undefined") return null;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        const ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.72;
        analyser.connect(ctx.destination);
        audioCtxRef.current = ctx;
        analyserRef.current = analyser;
      }
      if (audioCtxRef.current.state === "suspended") {
        void audioCtxRef.current.resume();
      }
      if (!analyserRef.current) return null;
      return { ctx: audioCtxRef.current, analyser: analyserRef.current };
    } catch {
      return null;
    }
  }, []);

  // Live waveform visualizer loop
  useEffect(() => {
    let rafId = 0;
    const freqData = new Uint8Array(32);

    const tick = () => {
      rafId = window.requestAnimationFrame(tick);
      const analyser = analyserRef.current;
      energyRef.current *= 0.91;

      if (analyser && energyRef.current > 0.02) {
        analyser.getByteFrequencyData(freqData);
        const nextBars = Array.from({ length: BAR_COUNT }, (_, i) => {
          const bin = Math.min(freqData.length - 1, Math.floor((i / BAR_COUNT) * 20));
          const audioVal = freqData[bin] / 255;
          const centerBias = 1 - Math.abs(i / (BAR_COUNT - 1) - 0.5) * 1.15;
          const synthetic =
            energyRef.current *
            Math.max(0.18, centerBias) *
            (0.65 + 0.35 * Math.sin(performance.now() * 0.025 + i * 0.8));
          return Math.min(1, Math.max(0.08, Math.max(audioVal, synthetic)));
        });
        setBars(nextBars);
      } else {
        setBars((prev) =>
          prev.some((v) => v > 0.09)
            ? prev.map((v) => Math.max(0.08, v * 0.86))
            : prev
        );
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Cleanup AudioContext on unmount
  useEffect(() => {
    return () => {
      try {
        void audioCtxRef.current?.close();
      } catch {
        // ignore close errors
      }
    };
  }, []);

  const synthesize = useCallback(
    (preset: SoundPresetId, isSubtleHover = false) => {
      const padSpec = SOUND_PADS.find((p) => p.id === preset) ?? SOUND_PADS[0];
      if (!isSubtleHover) {
        setActiveId(preset);
        setLastTriggered(padSpec);
        window.setTimeout(() => {
          setActiveId((curr) => (curr === preset ? null : curr));
        }, Math.min(360, padSpec.durationMs + 80));
      }

      energyRef.current = isSubtleHover ? 0.32 : 1.0;

      if (muted) return;
      const engine = ensureAudio();
      if (!engine) return;

      const { ctx, analyser } = engine;
      const now = ctx.currentTime;
      const masterGain = Math.max(0.05, Math.min(1, volume)) * (isSubtleHover ? 0.28 : 0.72);

      if (preset === "tick") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(1850, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.022);
        gain.gain.setValueAtTime(masterGain * 0.42, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);
        osc.connect(gain);
        gain.connect(analyser);
        osc.start(now);
        osc.stop(now + 0.03);
        return;
      }

      if (preset === "ping") {
        [1480, 2960].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now);
          const amp = i === 0 ? masterGain * 0.32 : masterGain * 0.14;
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(amp, now + 0.006);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
          osc.connect(gain);
          gain.connect(analyser);
          osc.start(now);
          osc.stop(now + 0.21);
        });
        return;
      }

      if (preset === "swoosh") {
        const bufferLen = Math.floor(ctx.sampleRate * 0.34);
        const buffer = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferLen; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.setValueAtTime(2.6, now);
        filter.frequency.setValueAtTime(280, now);
        filter.frequency.exponentialRampToValueAtTime(1950, now + 0.14);
        filter.frequency.exponentialRampToValueAtTime(420, now + 0.32);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(masterGain * 0.45, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.33);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(analyser);
        noise.start(now);
        noise.stop(now + 0.34);
        return;
      }

      // Warm harmonic chime (Cmaj7 bell)
      const notes = [523.25, 659.25, 783.99, 987.77];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const startAt = now + idx * 0.032;
        osc.frequency.setValueAtTime(freq, startAt);
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.linearRampToValueAtTime(masterGain * 0.2, startAt + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.65);
        osc.connect(gain);
        gain.connect(analyser);
        osc.start(startAt);
        osc.stop(startAt + 0.68);
      });
    },
    [ensureAudio, muted, volume]
  );

  return (
    <div
      className={cn(
        "relative flex h-full min-h-[360px] w-full flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#090B10] p-5 text-white",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Waves className="h-4 w-4" style={{ color: accentColor }} />
          <div>
            <div className="text-xs font-semibold tracking-wide text-white">
              触觉微声效合成板
            </div>
            <div className="font-mono text-[10px] text-white/45">
              WEB AUDIO SYNTH · ZERO EXTERNAL FILES
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] text-white/80 transition hover:bg-white/15"
        >
          {muted ? (
            <>
              <VolumeX className="h-3.5 w-3.5 text-rose-400" />
              <span>已静音</span>
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5" style={{ color: accentColor }} />
              <span>{Math.round(volume * 100)}%</span>
            </>
          )}
        </button>
      </div>

      {/* Live mini waveform visualizer */}
      <div className="my-4 flex flex-col gap-2 rounded-xl border border-white/10 bg-black/45 px-4 py-3">
        <div className="flex h-14 items-end justify-between gap-1">
          {bars.map((value, idx) => (
            <div
              key={idx}
              className="flex-1 rounded-full transition-all duration-75"
              style={{
                height: `${Math.round(value * 100)}%`,
                backgroundColor: accentColor,
                opacity: 0.3 + value * 0.7,
                boxShadow: value > 0.55 ? `0 0 10px ${accentColor}88` : "none",
              }}
            />
          ))}
        </div>
        <div className="flex items-center justify-between font-mono text-[10px] text-white/50">
          <span>
            ACTIVE · {lastTriggered.titleZh} ({lastTriggered.titleEn})
          </span>
          <span>
            {lastTriggered.spec} · {lastTriggered.durationMs}ms
          </span>
        </div>
      </div>

      {/* 4 tactile sound pads */}
      <div className="grid grid-cols-2 gap-2.5">
        {SOUND_PADS.map((pad) => {
          const isFired = activeId === pad.id;
          return (
            <motion.button
              key={pad.id}
              type="button"
              whileTap={{ scale: 0.96 }}
              onMouseEnter={() => synthesize("tick", true)}
              onClick={() => synthesize(pad.id, false)}
              className={cn(
                "group relative flex flex-col items-start justify-between overflow-hidden rounded-xl border px-3.5 py-3 text-left transition-colors",
                isFired
                  ? "border-white/40 bg-white/12"
                  : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.07]"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-xs font-semibold text-white">
                  {pad.titleZh}
                </span>
                <span
                  className="h-2 w-2 rounded-full transition-transform duration-200 group-hover:scale-125"
                  style={{
                    backgroundColor: isFired ? "#FFFFFF" : accentColor,
                    boxShadow: isFired ? `0 0 12px ${accentColor}` : "none",
                  }}
                />
              </div>
              <div className="mt-1 font-mono text-[10px] text-white/50">
                {pad.titleEn}
              </div>
              <div className="mt-2 font-mono text-[9px] text-white/35">
                {pad.spec}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
