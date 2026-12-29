"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Film,
  LayoutGrid,
  Mail,
  Maximize2,
  Minimize2,
  Minus,
  Play,
  Send,
  Sliders,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { tactileSound, type TemplateConfig } from "@/lib/motion";
import {
  normalizePluginBindings,
  normalizeTemplateConfig,
  useOptionalWhiteboard,
} from "@/lib/whiteboard";
import {
  ButtonPluginRenderer,
  EditableSlot,
  HeadlinePluginRenderer,
  StagePluginRenderer,
} from "@/components/whiteboard";
import { CinematicPreloader, MeshAuroraGradient } from "@/components/registry";
import { cn } from "@/lib/utils";
import {
  DEFAULT_WEB_OS_CONFIG,
  WEB_OS_APPS,
  WEB_OS_REEL_CASES,
  WEB_OS_SOUND_PADS,
  WEB_OS_STUDIO_PROFILE,
  WEB_OS_WALLPAPER_THEMES,
  type WallpaperThemeId,
  type WebOsAppDefinition,
  type WebOsAppId,
  type WebOsSoundPad,
} from "./config";

export interface WebOsStudioTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

interface WindowRuntimeState {
  isOpen: boolean;
  isMinimized: boolean;
  isExpanded: boolean;
  zIndex: number;
  x: number;
  y: number;
  width: number;
}

type AudioContextCtor = typeof AudioContext;

interface ActivePadVoice {
  oscillators: OscillatorNode[];
  gain: GainNode;
  filter: BiquadFilterNode;
}

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as Window & {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  const normalized =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean;
  const parsed = Number.parseInt(normalized, 16);
  if (Number.isNaN(parsed)) {
    return `rgba(56, 189, 248, ${alpha})`;
  }
  const r = (parsed >> 16) & 255;
  const g = (parsed >> 8) & 255;
  const b = parsed & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function formatClockTime(date: Date): string {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function buildInitialWindowStates(stageWidth: number): Record<WebOsAppId, WindowRuntimeState> {
  const safeWidth = Math.max(960, stageWidth || 1280);
  const states = {} as Record<WebOsAppId, WindowRuntimeState>;

  WEB_OS_APPS.forEach((app, idx) => {
    const clampedWidth = Math.min(app.defaultWidth, Math.max(360, safeWidth - 48));
    const desiredX = Math.round((app.defaultPos.xPct / 100) * safeWidth);
    const maxX = Math.max(16, safeWidth - clampedWidth - 20);
    states[app.id] = {
      isOpen: app.defaultOpen,
      isMinimized: false,
      isExpanded: false,
      zIndex: 10 + idx,
      x: Math.max(16, Math.min(desiredX, maxX)),
      y: app.defaultPos.yPx,
      width: clampedWidth,
    };
  });

  return states;
}

function getAppIcon(id: WebOsAppId, className = "h-4 w-4") {
  switch (id) {
    case "about":
      return <FileText className={className} />;
    case "reel":
      return <Film className={className} />;
    case "sound":
      return <Sliders className={className} />;
    case "contact":
      return <Mail className={className} />;
  }
}

export function WebOsStudioTemplate({
  config,
  embedded = false,
}: WebOsStudioTemplateProps) {
  const wb = useOptionalWhiteboard();
  const desktopStageRef = useRef<HTMLDivElement | null>(null);
  const topZRef = useRef<number>(20);

  // Ambient Web Audio synth refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeVoicesRef = useRef<Map<string, ActivePadVoice>>(new Map());

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [clockText, setClockText] = useState<string>("--:--");
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [wallpaperId, setWallpaperId] = useState<WallpaperThemeId>("aurora-night");
  const [focusedApp, setFocusedApp] = useState<WebOsAppId>("reel");
  const [windows, setWindows] = useState<Record<WebOsAppId, WindowRuntimeState>>(() =>
    buildInitialWindowStates(1280)
  );
  const [draggingApp, setDraggingApp] = useState<WebOsAppId | null>(null);

  // App-specific states
  const [activeReelIdx, setActiveReelIdx] = useState<number>(0);
  const [activePads, setActivePads] = useState<Record<string, boolean>>({});
  const [synthVolume, setSynthVolume] = useState<number>(0.45);
  const [eqBars, setEqBars] = useState<number[]>(() =>
    Array.from({ length: 20 }, (_, i) => 18 + ((i * 11) % 24))
  );
  const [audioMuted, setAudioMuted] = useState<boolean>(false);

  // Contact app states
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [selectedScope, setSelectedScope] = useState<string>(
    WEB_OS_STUDIO_PROFILE.briefScopes[0]
  );
  const [selectedTimeline, setSelectedTimeline] = useState<string>(
    WEB_OS_STUDIO_PROFILE.briefTimelines[0]
  );
  const [briefNote, setBriefNote] = useState<string>("");
  const [briefSubmitted, setBriefSubmitted] = useState(false);

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(DEFAULT_WEB_OS_CONFIG);
    if (wb) {
      return wb.config;
    }
    if (!config) return base;
    return normalizeTemplateConfig(
      {
        ...base,
        ...config,
        enabledSections: {
          ...base.enabledSections,
          ...(config.enabledSections ?? {}),
        },
        plugins: normalizePluginBindings(config.plugins, base.plugins),
      },
      base
    );
  }, [wb, config]);

  const isEditMode = wb?.mode === "edit";
  const customMedia = wb?.customMedia ?? null;
  const effectivePlugins = mergedConfig.plugins;
  const accentColor = mergedConfig.accentColor || "#38BDF8";
  const pluginParams = effectivePlugins.pluginParams ?? {};

  const sections = useMemo(
    () => ({
      desktop: mergedConfig.enabledSections?.desktop ?? true,
      cta: mergedConfig.enabledSections?.cta ?? true,
    }),
    [mergedConfig.enabledSections]
  );

  const activeWallpaper = useMemo(
    () =>
      WEB_OS_WALLPAPER_THEMES.find((theme) => theme.id === wallpaperId) ??
      WEB_OS_WALLPAPER_THEMES[0],
    [wallpaperId]
  );

  const activeAppMeta = useMemo(
    () => WEB_OS_APPS.find((a) => a.id === focusedApp) ?? WEB_OS_APPS[0],
    [focusedApp]
  );

  const activePadCount = useMemo(
    () => Object.values(activePads).filter(Boolean).length,
    [activePads]
  );

  const canPlayTactile = !audioMuted && (effectivePlugins.soundEnabled || activePadCount > 0);

  // Live clock (client-only to avoid hydration mismatch)
  useEffect(() => {
    const updateClock = () => setClockText(formatClockTime(new Date()));
    updateClock();
    const timer = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Responsive viewport listener & initial stage width layout alignment
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const syncViewport = () => {
      setIsMobileViewport(mq.matches);
    };
    syncViewport();
    mq.addEventListener("change", syncViewport);

    const stageEl = desktopStageRef.current;
    if (stageEl && stageEl.clientWidth > 768) {
      setWindows(buildInitialWindowStates(stageEl.clientWidth));
    }

    return () => mq.removeEventListener("change", syncViewport);
  }, []);

  // Sync tactileSound with plugin config
  useEffect(() => {
    if (effectivePlugins.soundEnabled && !audioMuted) {
      tactileSound.setEnabled(true);
    } else if (audioMuted) {
      tactileSound.setEnabled(false);
    }
  }, [effectivePlugins.soundEnabled, audioMuted]);

  // Animate visual frequency bars when any synth pad is active
  useEffect(() => {
    if (activePadCount === 0 || isEditMode) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let rafId = 0;
    let tick = 0;
    const renderBars = () => {
      tick += 0.14;
      setEqBars((prev) =>
        prev.map((_, idx) => {
          const waveA = Math.sin(tick * 1.4 + idx * 0.55);
          const waveB = Math.cos(tick * 0.85 - idx * 0.35);
          const energy = Math.min(1, 0.45 + activePadCount * 0.18);
          const pct = Math.round(
            Math.max(14, Math.min(96, (44 + waveA * 26 + waveB * 18) * energy))
          );
          return pct;
        })
      );
      rafId = window.requestAnimationFrame(renderBars);
    };
    rafId = window.requestAnimationFrame(renderBars);
    return () => window.cancelAnimationFrame(rafId);
  }, [activePadCount, isEditMode]);

  // Update active synth voice gain when master volume or mute changes
  useEffect(() => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    const targetGain = audioMuted ? 0.0001 : Math.max(0.01, synthVolume * 0.09);
    const now = ctx.currentTime;
    activeVoicesRef.current.forEach((voice) => {
      try {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setTargetAtTime(targetGain, now, 0.08);
      } catch {
        // Ignore audio scheduling race conditions
      }
    });
  }, [synthVolume, audioMuted]);

  // Clean up all Web Audio voices on unmount
  useEffect(() => {
    return () => {
      activeVoicesRef.current.forEach((voice) => {
        try {
          voice.oscillators.forEach((osc) => osc.stop());
          voice.gain.disconnect();
        } catch {
          // Ignore teardown errors
        }
      });
      activeVoicesRef.current.clear();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const ensureSynthContext = useCallback((): AudioContext | null => {
    try {
      if (!audioCtxRef.current) {
        const Ctor = getAudioContextCtor();
        if (!Ctor) return null;
        audioCtxRef.current = new Ctor();
      }
      if (audioCtxRef.current.state === "suspended") {
        void audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const stopPadVoice = useCallback((padId: string) => {
    const voice = activeVoicesRef.current.get(padId);
    const ctx = audioCtxRef.current;
    if (!voice) return;
    activeVoicesRef.current.delete(padId);
    try {
      const now = ctx ? ctx.currentTime : 0;
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(0.0001, now, 0.07);
      window.setTimeout(() => {
        try {
          voice.oscillators.forEach((osc) => osc.stop());
          voice.gain.disconnect();
          voice.filter.disconnect();
        } catch {
          // Already stopped
        }
      }, 260);
    } catch {
      // Ignore cleanup errors
    }
  }, []);

  const startPadVoice = useCallback(
    (pad: WebOsSoundPad) => {
      const ctx = ensureSynthContext();
      if (!ctx) return;

      try {
        const now = ctx.currentTime;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(920, now);
        filter.Q.setValueAtTime(1.2, now);

        const gain = ctx.createGain();
        const level = audioMuted ? 0.0001 : Math.max(0.01, synthVolume * 0.09);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(level, now + 0.35);

        filter.connect(gain);
        gain.connect(ctx.destination);

        const oscillators: OscillatorNode[] = pad.frequencies.map((freq, idx) => {
          const osc = ctx.createOscillator();
          osc.type = pad.waveform;
          osc.frequency.setValueAtTime(freq, now);
          osc.detune.setValueAtTime((idx - 1) * 4, now);
          osc.connect(filter);
          osc.start(now);
          return osc;
        });

        activeVoicesRef.current.set(pad.id, { oscillators, gain, filter });
      } catch {
        // Never throw on Web Audio unavailability
      }
    },
    [audioMuted, ensureSynthContext, synthVolume]
  );

  const handleToggleSoundPad = useCallback(
    (pad: WebOsSoundPad) => {
      if (!audioMuted) {
        tactileSound.setEnabled(true);
        if (pad.cue === "chime") tactileSound.playChime();
        else if (pad.cue === "whoosh") tactileSound.playWhoosh();
        else tactileSound.playClick();
      }

      setActivePads((prev) => {
        const nextActive = !prev[pad.id];
        if (nextActive) {
          startPadVoice(pad);
        } else {
          stopPadVoice(pad.id);
        }
        return { ...prev, [pad.id]: nextActive };
      });
    },
    [audioMuted, startPadVoice, stopPadVoice]
  );

  const handleStopAllPads = useCallback(() => {
    WEB_OS_SOUND_PADS.forEach((pad) => stopPadVoice(pad.id));
    setActivePads({});
    if (canPlayTactile) tactileSound.playClick();
  }, [canPlayTactile, stopPadVoice]);

  const bringToFront = useCallback((id: WebOsAppId) => {
    topZRef.current += 1;
    const nextZ = topZRef.current;
    setFocusedApp(id);
    setWindows((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        zIndex: nextZ,
      },
    }));
  }, []);

  const openOrFocusApp = useCallback(
    (id: WebOsAppId) => {
      if (canPlayTactile) tactileSound.playClick();
      topZRef.current += 1;
      const nextZ = topZRef.current;
      setFocusedApp(id);
      setWindows((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          isOpen: true,
          isMinimized: false,
          zIndex: nextZ,
        },
      }));
    },
    [canPlayTactile]
  );

  const handleDockClick = useCallback(
    (id: WebOsAppId) => {
      if (canPlayTactile) tactileSound.playClick();
      setWindows((prev) => {
        const current = prev[id];
        const isVisibleAndFocused =
          current.isOpen && !current.isMinimized && focusedApp === id;

        if (!isMobileViewport && isVisibleAndFocused) {
          return {
            ...prev,
            [id]: {
              ...current,
              isMinimized: true,
            },
          };
        }

        topZRef.current += 1;
        setFocusedApp(id);
        return {
          ...prev,
          [id]: {
            ...current,
            isOpen: true,
            isMinimized: false,
            zIndex: topZRef.current,
          },
        };
      });
    },
    [canPlayTactile, focusedApp, isMobileViewport]
  );

  const handleCloseWindow = useCallback(
    (id: WebOsAppId) => {
      if (canPlayTactile) tactileSound.playWhoosh();
      setWindows((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          isOpen: false,
          isMinimized: false,
          isExpanded: false,
        },
      }));
    },
    [canPlayTactile]
  );

  const handleMinimizeWindow = useCallback(
    (id: WebOsAppId) => {
      if (canPlayTactile) tactileSound.playWhoosh();
      setWindows((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          isMinimized: true,
          isExpanded: false,
        },
      }));
    },
    [canPlayTactile]
  );

  const handleToggleExpandWindow = useCallback(
    (id: WebOsAppId) => {
      if (canPlayTactile) tactileSound.playClick();
      topZRef.current += 1;
      const nextZ = topZRef.current;
      setFocusedApp(id);
      setWindows((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          isExpanded: !prev[id].isExpanded,
          isMinimized: false,
          zIndex: nextZ,
        },
      }));
    },
    [canPlayTactile]
  );

  const handleResetLayout = useCallback(() => {
    if (canPlayTactile) tactileSound.playWhoosh();
    const stageWidth = desktopStageRef.current?.clientWidth || 1280;
    setWindows(buildInitialWindowStates(stageWidth));
    setFocusedApp("reel");
  }, [canPlayTactile]);

  const handleStartDrag = useCallback(
    (id: WebOsAppId, e: React.PointerEvent<HTMLDivElement>) => {
      if (isEditMode || isMobileViewport) return;
      if ((e.target as HTMLElement)?.closest("button")) return;
      const winState = windows[id];
      if (!winState || winState.isExpanded) return;

      e.preventDefault();
      bringToFront(id);
      setDraggingApp(id);

      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const originX = winState.x;
      const originY = winState.y;
      const stageRect = desktopStageRef.current?.getBoundingClientRect();
      const stageW = stageRect?.width ?? 1280;
      const stageH = stageRect?.height ?? 780;

      const handleMove = (moveEvent: PointerEvent) => {
        const dx = moveEvent.clientX - startClientX;
        const dy = moveEvent.clientY - startClientY;
        const maxX = Math.max(16, stageW - winState.width - 16);
        const maxY = Math.max(96, stageH - 180);
        const nextX = Math.max(12, Math.min(originX + dx, maxX));
        const nextY = Math.max(58, Math.min(originY + dy, maxY));

        setWindows((prev) => ({
          ...prev,
          [id]: {
            ...prev[id],
            x: nextX,
            y: nextY,
          },
        }));
      };

      const handleUp = () => {
        setDraggingApp(null);
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
      };

      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp);
    },
    [bringToFront, isEditMode, isMobileViewport, windows]
  );

  const handleCopyEmail = useCallback(async () => {
    if (!audioMuted) {
      tactileSound.setEnabled(true);
      tactileSound.playChime();
    }
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(WEB_OS_STUDIO_PROFILE.email);
      }
    } catch {
      // Fallback silently if clipboard access is blocked
    }
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2400);
  }, [audioMuted]);

  const handleSubmitBrief = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!audioMuted) {
        tactileSound.setEnabled(true);
        tactileSound.playChime();
      }
      setBriefSubmitted(true);
    },
    [audioMuted]
  );

  const handleCtaLaunchContact = useCallback(() => {
    openOrFocusApp("contact");
    if (!isEditMode && desktopStageRef.current) {
      desktopStageRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [isEditMode, openOrFocusApp]);

  const activeReel = WEB_OS_REEL_CASES[activeReelIdx] ?? WEB_OS_REEL_CASES[0];

  const openVisibleApps = useMemo(
    () =>
      WEB_OS_APPS.filter((app) => {
        const st = windows[app.id];
        return st.isOpen && !st.isMinimized;
      }),
    [windows]
  );

  const renderAppContent = (app: WebOsAppDefinition) => {
    if (app.id === "about") {
      return (
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-white/45 uppercase">
                {WEB_OS_STUDIO_PROFILE.studioCode}
              </p>
              <h3 className="mt-1 text-base font-semibold tracking-tight text-white">
                工作室宣言 · MANIFESTO
              </h3>
            </div>
            <span
              className="rounded-full border px-2.5 py-0.5 font-mono text-[10px]"
              style={{
                borderColor: hexToRgba(accentColor, 0.45),
                backgroundColor: hexToRgba(accentColor, 0.14),
                color: "#E0F2FE",
              }}
            >
              {WEB_OS_STUDIO_PROFILE.version}
            </span>
          </div>

          <p className="text-sm font-medium leading-relaxed text-white/90">
            {WEB_OS_STUDIO_PROFILE.manifestoLead}
          </p>
          <p className="text-xs leading-relaxed text-white/65">
            {WEB_OS_STUDIO_PROFILE.manifestoBody}
          </p>

          {/* Studio Metrics */}
          <div className="grid grid-cols-3 gap-2.5">
            {WEB_OS_STUDIO_PROFILE.stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-center"
              >
                <div
                  className="font-mono text-base font-semibold tracking-tight"
                  style={{ color: accentColor }}
                >
                  {stat.value}
                </div>
                <div className="mt-0.5 text-[10px] text-white/55">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Core Disciplines */}
          <div className="flex flex-wrap gap-1.5">
            {WEB_OS_STUDIO_PROFILE.disciplines.map((item) => (
              <span
                key={item}
                className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/75"
              >
                {item}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-white/45">
              {WEB_OS_STUDIO_PROFILE.location}
            </span>
            <button
              type="button"
              onClick={() => openOrFocusApp("contact")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
            >
              <span>打开合作联络</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      );
    }

    if (app.id === "reel") {
      return (
        <div className="space-y-3.5 p-4 sm:p-5">
          {/* Viewer Meta Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold text-[#060913]"
                style={{ backgroundColor: accentColor }}
              >
                {activeReel.index} / 0{WEB_OS_REEL_CASES.length}
              </span>
              <span className="text-xs font-medium text-white/90">
                {activeReel.category}
              </span>
              <span className="hidden font-mono text-[10px] text-white/45 sm:inline">
                {activeReel.resolution}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="上一个案例"
                onClick={() => {
                  if (canPlayTactile) tactileSound.playClick();
                  setActiveReelIdx(
                    (prev) =>
                      (prev - 1 + WEB_OS_REEL_CASES.length) %
                      WEB_OS_REEL_CASES.length
                  );
                }}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-white/75 transition hover:border-white/25 hover:text-white"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="下一个案例"
                onClick={() => {
                  if (canPlayTactile) tactileSound.playClick();
                  setActiveReelIdx(
                    (prev) => (prev + 1) % WEB_OS_REEL_CASES.length
                  );
                }}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-white/75 transition hover:border-white/25 hover:text-white"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Active Spotlight Frame */}
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/12 bg-black/50">
            <img
              src={activeReel.image}
              alt={activeReel.title}
              className="h-full w-full object-cover transition-transform duration-500"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-3.5">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-white/60">
                    {activeReel.enTitle} · {activeReel.year}
                  </p>
                  <h4 className="mt-0.5 text-sm font-semibold text-white">
                    {activeReel.title}
                  </h4>
                </div>
                <span className="shrink-0 rounded-full border border-white/20 bg-black/45 px-2.5 py-0.5 font-mono text-[10px] text-white/85 backdrop-blur-md">
                  {activeReel.duration}
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-white/65">
            {activeReel.summary}
          </p>

          {/* 4-Case Switchable Thumbnail Strip (all 4 <img> mounted for whiteboard image editing) */}
          <div className="grid grid-cols-4 gap-2">
            {WEB_OS_REEL_CASES.map((item, idx) => {
              const isSelected = idx === activeReelIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (canPlayTactile) tactileSound.playClick();
                    setActiveReelIdx(idx);
                  }}
                  className={cn(
                    "group relative cursor-pointer overflow-hidden rounded-lg border text-left transition",
                    isSelected
                      ? "ring-2 ring-offset-1 ring-offset-[#0A101C]"
                      : "border-white/10 opacity-70 hover:opacity-100"
                  )}
                  style={
                    isSelected
                      ? {
                          borderColor: accentColor,
                          boxShadow: `0 0 18px ${hexToRgba(accentColor, 0.35)}`,
                        }
                      : undefined
                  }
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-black/40">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="bg-black/65 px-1.5 py-1">
                    <div className="truncate font-mono text-[9px] text-white/80">
                      {item.index} · {item.category}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (app.id === "sound") {
      return (
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] tracking-[0.18em] text-white/45 uppercase">
                WEB AUDIO AMBIENT SYNTH
              </p>
              <h3 className="mt-0.5 text-sm font-semibold text-white">
                氛围声效合成台
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-white/75">
                {activePadCount > 0 ? `${activePadCount} 轨运行中` : "待机中"}
              </span>
              {activePadCount > 0 && (
                <button
                  type="button"
                  onClick={handleStopAllPads}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[11px] font-medium text-rose-200 transition hover:bg-rose-500/25"
                >
                  <Square className="h-2.5 w-2.5 fill-current" />
                  <span>全部停止</span>
                </button>
              )}
            </div>
          </div>

          {/* Live Frequency Visualizer */}
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black/40 p-3">
            <div className="flex h-20 items-end justify-between gap-1">
              {eqBars.map((heightPct, idx) => (
                <div
                  key={idx}
                  className="w-full rounded-t-sm transition-all duration-150"
                  style={{
                    height: `${activePadCount > 0 ? heightPct : 14 + ((idx * 7) % 14)}%`,
                    background:
                      activePadCount > 0
                        ? `linear-gradient(180deg, ${accentColor} 0%, rgba(129,140,248,0.45) 100%)`
                        : "rgba(255,255,255,0.16)",
                    opacity: activePadCount > 0 ? 0.92 : 0.45,
                  }}
                />
              ))}
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-white/10 pt-2">
              <span className="font-mono text-[10px] text-white/50">
                MASTER GAIN
              </span>
              <input
                type="range"
                aria-label="声效主音量"
                min={0.1}
                max={1}
                step={0.05}
                value={synthVolume}
                onChange={(e) => setSynthVolume(Number(e.target.value))}
                className="h-1.5 w-32 cursor-pointer accent-sky-400"
              />
              <span className="font-mono text-[10px] text-white/70">
                {Math.round(synthVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Interactive Synthesizer Pads */}
          <div className="grid grid-cols-2 gap-2.5">
            {WEB_OS_SOUND_PADS.map((pad) => {
              const isPlaying = Boolean(activePads[pad.id]);
              return (
                <button
                  key={pad.id}
                  type="button"
                  onClick={() => handleToggleSoundPad(pad)}
                  className={cn(
                    "group cursor-pointer rounded-xl border p-3 text-left transition",
                    isPlaying
                      ? "bg-white/[0.11] text-white"
                      : "border-white/10 bg-white/[0.03] text-white/75 hover:border-white/25 hover:bg-white/[0.06]"
                  )}
                  style={
                    isPlaying
                      ? {
                          borderColor: hexToRgba(pad.accent, 0.7),
                          boxShadow: `0 0 24px ${hexToRgba(pad.accent, 0.24)}`,
                        }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      {pad.label}
                    </span>
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full border"
                      style={{
                        borderColor: hexToRgba(pad.accent, 0.6),
                        backgroundColor: isPlaying
                          ? hexToRgba(pad.accent, 0.3)
                          : "transparent",
                        color: pad.accent,
                      }}
                    >
                      {isPlaying ? (
                        <Square className="h-2.5 w-2.5 fill-current" />
                      ) : (
                        <Play className="h-2.5 w-2.5 fill-current" />
                      )}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-white/45">
                    {pad.note}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-white/60">
                    {pad.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // contact app
    return (
      <div className="space-y-4 p-4 sm:p-5">
        {/* Direct Email Copy Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/12 bg-white/[0.04] p-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.16em] text-white/45 uppercase">
              DIRECT STUDIO MAIL
            </p>
            <p className="mt-0.5 truncate font-mono text-xs font-medium text-white">
              {WEB_OS_STUDIO_PROFILE.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
          >
            {copiedEmail ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>已复制邮箱</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>一键复制</span>
              </>
            )}
          </button>
        </div>

        {/* Interactive Project Brief Card */}
        {briefSubmitted ? (
          <div className="space-y-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-center">
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
              <Check className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">
                项目需求卡片已收录
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-white/70">
                方向：{selectedScope} · 周期：{selectedTimeline}。我们将在 24
                小时内通过邮件回复详细排期。
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setBriefSubmitted(false);
                setBriefNote("");
              }}
              className="cursor-pointer rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-white transition hover:bg-white/20"
            >
              填写新的需求
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmitBrief} className="space-y-3">
            <div>
              <label className="block text-[11px] font-medium text-white/65">
                合作类型
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {WEB_OS_STUDIO_PROFILE.briefScopes.map((scope) => {
                  const active = selectedScope === scope;
                  return (
                    <button
                      key={scope}
                      type="button"
                      onClick={() => {
                        if (canPlayTactile) tactileSound.playClick();
                        setSelectedScope(scope);
                      }}
                      className={cn(
                        "cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] transition",
                        active
                          ? "text-white"
                          : "border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white"
                      )}
                      style={
                        active
                          ? {
                              borderColor: hexToRgba(accentColor, 0.7),
                              backgroundColor: hexToRgba(accentColor, 0.2),
                            }
                          : undefined
                      }
                    >
                      {scope}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-white/65">
                预期周期
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {WEB_OS_STUDIO_PROFILE.briefTimelines.map((timeline) => {
                  const active = selectedTimeline === timeline;
                  return (
                    <button
                      key={timeline}
                      type="button"
                      onClick={() => {
                        if (canPlayTactile) tactileSound.playClick();
                        setSelectedTimeline(timeline);
                      }}
                      className={cn(
                        "cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] transition",
                        active
                          ? "text-white"
                          : "border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white"
                      )}
                      style={
                        active
                          ? {
                              borderColor: hexToRgba(accentColor, 0.7),
                              backgroundColor: hexToRgba(accentColor, 0.2),
                            }
                          : undefined
                      }
                    >
                      {timeline}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-white/65">
                项目简述（选填）
              </label>
              <textarea
                rows={2}
                value={briefNote}
                onChange={(e) => setBriefNote(e.target.value)}
                placeholder="例如：希望打造一套带有交互演示与动态视觉的产品官网..."
                className="mt-1.5 w-full resize-none rounded-xl border border-white/12 bg-black/35 px-3 py-2 text-xs text-white placeholder:text-white/35 focus:border-sky-400/60 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#060913] transition hover:brightness-110"
              style={{ backgroundColor: accentColor }}
            >
              <Send className="h-3.5 w-3.5" />
              <span>发送项目需求卡</span>
            </button>
          </form>
        )}
      </div>
    );
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#060913] text-[#F4F7FB] selection:bg-sky-400/30 selection:text-white">
      {/* Optional Preloader */}
      {effectivePlugins.enablePreloader && !isEditMode && !preloaderDone && (
        <CinematicPreloader
          brandText="AETHER OS"
          style="minimal-dot"
          bgColor="#060913"
          accentColor={accentColor}
          contained={Boolean(embedded)}
          onComplete={() => setPreloaderDone(true)}
        />
      )}

      {/* Ambient Wallpaper Background Layer */}
      <div
        className={cn(
          "inset-0 z-0 overflow-hidden",
          embedded ? "absolute" : "fixed"
        )}
      >
        <EditableSlot
          id="stage"
          kind="stage"
          label="云端桌面流体壁纸"
          className="h-full w-full"
        >
          <StagePluginRenderer
            pluginId={effectivePlugins.stagePlugin}
            accentColor={accentColor}
            motionSpeed={mergedConfig.motionSpeed}
            params={pluginParams[effectivePlugins.stagePlugin]}
            enabled={mergedConfig.enableWebGL}
            className="h-full w-full"
            fallback={
              <div
                className="relative h-full w-full transition-all duration-700"
                style={{ background: activeWallpaper.fallbackGradient }}
              >
                {customMedia?.dataUrl ? (
                  <>
                    <img
                      src={customMedia.dataUrl}
                      alt="自定义桌面壁纸"
                      className="h-full w-full object-cover"
                      style={{
                        objectPosition: `50% ${customMedia.focalY ?? 50}%`,
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[#060913]"
                      style={{
                        opacity: Math.max(0.32, customMedia.dimOpacity ?? 0.48),
                      }}
                    />
                  </>
                ) : (
                  <MeshAuroraGradient
                    color1={activeWallpaper.colors[0]}
                    color2={activeWallpaper.colors[1]}
                    color3={activeWallpaper.colors[2]}
                    color4={activeWallpaper.colors[3]}
                    speed={0.42 * (mergedConfig.motionSpeed || 1)}
                    grain={0.045}
                    enabled={mergedConfig.enableWebGL && !isEditMode}
                    className="h-full w-full opacity-95"
                  />
                )}
              </div>
            }
          />
        </EditableSlot>
      </div>

      {/* Main Content Foreground */}
      <div className="relative z-10 flex min-h-screen flex-col">
        {/* SECTION 1: Full-Viewport Interactive Web OS Desktop */}
        {sections.desktop && (
          <section
            ref={desktopStageRef}
            aria-label="AETHER OS 交互桌面"
            className="relative flex min-h-screen w-full flex-col justify-between overflow-x-clip pb-28 md:min-h-[820px] md:h-screen md:overflow-hidden md:pb-24"
          >
            {/* Subtle Frosted Top OS Menu Bar */}
            <header className="sticky top-0 z-40 flex h-11 w-full items-center justify-between gap-2 border-b border-white/10 bg-[#070B14]/70 px-3 backdrop-blur-2xl sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: accentColor,
                    boxShadow: `0 0 12px ${hexToRgba(accentColor, 0.8)}`,
                  }}
                />
                <EditableSlot
                  id="brand"
                  kind="brand"
                  label="桌面系统品牌名"
                  className="min-w-0"
                >
                  <span className="block truncate text-xs font-semibold tracking-wide text-white">
                    {mergedConfig.brandName}
                  </span>
                </EditableSlot>

                <span className="hidden h-3.5 w-px bg-white/15 sm:inline-block" />

                <span className="hidden truncate rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-white/75 sm:inline-block">
                  {activeAppMeta.title}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
                {/* Wallpaper Theme Switcher */}
                <div
                  role="group"
                  aria-label="切换桌面壁纸主题"
                  className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-0.5"
                >
                  {WEB_OS_WALLPAPER_THEMES.map((theme) => {
                    const isActive = theme.id === wallpaperId;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          if (canPlayTactile) tactileSound.playClick();
                          setWallpaperId(theme.id);
                        }}
                        title={`壁纸：${theme.label}`}
                        className={cn(
                          "flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium transition",
                          isActive
                            ? "bg-white/15 text-white"
                            : "text-white/55 hover:text-white"
                        )}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-white/30"
                          style={{ background: theme.swatchGradient }}
                        />
                        <span className="hidden lg:inline">{theme.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Reset Layout (Desktop) */}
                <button
                  type="button"
                  onClick={handleResetLayout}
                  title="整理并重置窗口布局"
                  className="hidden cursor-pointer items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] text-white/70 transition hover:border-white/25 hover:text-white md:inline-flex"
                >
                  <LayoutGrid className="h-3 w-3" />
                  <span>整理桌面</span>
                </button>

                {/* Sound Toggle */}
                <button
                  type="button"
                  aria-label={audioMuted ? "开启桌面声效" : "静音桌面声效"}
                  onClick={() => setAudioMuted((prev) => !prev)}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/75 transition hover:border-white/25 hover:text-white"
                >
                  {audioMuted ? (
                    <VolumeX className="h-3.5 w-3.5 text-white/45" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" style={{ color: accentColor }} />
                  )}
                </button>

                {/* Live Clock HH:MM */}
                <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-white/90">
                  {clockText}
                </span>
              </div>
            </header>

            {/* Desktop Editorial Header (Editable Headline + Subtitle) */}
            <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 md:pt-6">
              <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/30 px-3 py-1 font-mono text-[10px] tracking-[0.18em] text-white/70 backdrop-blur-md">
                    <Sparkles className="h-3 w-3" style={{ color: accentColor }} />
                    <span>INTERACTIVE DESKTOP PORTFOLIO</span>
                  </div>
                  <EditableSlot
                    id="headline"
                    kind="headline"
                    label="桌面主标题"
                    className="mt-2.5"
                  >
                    <HeadlinePluginRenderer
                      pluginId={effectivePlugins.headlinePlugin}
                      text={mergedConfig.heroTitle}
                      accentColor={accentColor}
                      motionSpeed={mergedConfig.motionSpeed}
                      params={pluginParams[effectivePlugins.headlinePlugin]}
                      className="text-2xl font-semibold tracking-tight text-white sm:text-3xl md:text-4xl"
                    />
                  </EditableSlot>
                  <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-white/65 sm:text-sm">
                    {mergedConfig.heroSubtitle}
                  </p>
                </div>

                {/* Desktop Quick Hints */}
                <div className="hidden items-center gap-2 text-[11px] text-white/55 md:flex">
                  <span className="rounded-full border border-white/10 bg-black/30 px-3 py-1 backdrop-blur-md">
                    拖拽标题栏移动窗口 · 点击底部 Dock 切换应用
                  </span>
                </div>
              </div>
            </div>

            {/* Windows Workspace Layer */}
            <div className="relative z-20 mx-auto mt-5 flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 md:static md:mt-0 md:block md:max-w-none md:px-0">
              <AnimatePresence>
                {openVisibleApps.map((app) => {
                  const st = windows[app.id];
                  const isFocused = focusedApp === app.id;
                  const isDragging = draggingApp === app.id;

                  const desktopPositionStyle: React.CSSProperties = isMobileViewport
                    ? {}
                    : st.isExpanded
                    ? {
                        position: "absolute",
                        top: 56,
                        left: 24,
                        right: 24,
                        bottom: 92,
                        width: "auto",
                        zIndex: st.zIndex,
                      }
                    : {
                        position: "absolute",
                        left: st.x,
                        top: st.y,
                        width: st.width,
                        zIndex: st.zIndex,
                      };

                  return (
                    <motion.article
                      key={app.id}
                      data-ms-card="true"
                      data-os-window={app.id}
                      initial={{ opacity: 0, scale: 0.96, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.94, y: 16 }}
                      transition={{
                        duration: 0.22 / (mergedConfig.motionSpeed || 1),
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      onPointerDown={() => {
                        if (!isFocused) bringToFront(app.id);
                      }}
                      style={{
                        ...desktopPositionStyle,
                        backgroundColor: activeWallpaper.surfaceTint,
                        borderColor: isFocused
                          ? hexToRgba(accentColor, 0.45)
                          : "rgba(255,255,255,0.14)",
                        boxShadow: isFocused
                          ? `0 28px 80px rgba(0,0,0,0.62), 0 0 0 1px ${hexToRgba(accentColor, 0.22)}`
                          : "0 20px 54px rgba(0,0,0,0.45)",
                      }}
                      className={cn(
                        "flex w-full flex-col overflow-hidden rounded-2xl border backdrop-blur-2xl transition-shadow",
                        isDragging && "select-none",
                        st.isExpanded && !isMobileViewport && "max-h-full"
                      )}
                    >
                      {/* Window Titlebar (Draggable on Desktop) */}
                      <div
                        onPointerDown={(e) => handleStartDrag(app.id, e)}
                        className={cn(
                          "flex h-10 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-white/[0.04] px-3.5",
                          !isMobileViewport && !st.isExpanded && !isEditMode
                            ? "cursor-grab active:cursor-grabbing"
                            : "cursor-default"
                        )}
                      >
                        {/* Traffic Light Controls */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`关闭 ${app.title}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCloseWindow(app.id);
                            }}
                            className="group flex h-3 w-3 cursor-pointer items-center justify-center rounded-full bg-[#FF5F57] transition hover:brightness-110"
                          >
                            <X className="h-2 w-2 text-[#4D0000] opacity-0 transition group-hover:opacity-100" />
                          </button>
                          <button
                            type="button"
                            aria-label={`最小化 ${app.title}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMinimizeWindow(app.id);
                            }}
                            className="group flex h-3 w-3 cursor-pointer items-center justify-center rounded-full bg-[#FEBC2E] transition hover:brightness-110"
                          >
                            <Minus className="h-2 w-2 text-[#5A3A00] opacity-0 transition group-hover:opacity-100" />
                          </button>
                          <button
                            type="button"
                            aria-label={`展开或还原 ${app.title}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleExpandWindow(app.id);
                            }}
                            className="group hidden h-3 w-3 cursor-pointer items-center justify-center rounded-full bg-[#28C840] transition hover:brightness-110 md:flex"
                          >
                            {st.isExpanded ? (
                              <Minimize2 className="h-1.5 w-1.5 text-[#004D00] opacity-0 transition group-hover:opacity-100" />
                            ) : (
                              <Maximize2 className="h-1.5 w-1.5 text-[#004D00] opacity-0 transition group-hover:opacity-100" />
                            )}
                          </button>
                        </div>

                        {/* Window Title */}
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span style={{ color: app.accent }}>
                            {getAppIcon(app.id, "h-3.5 w-3.5")}
                          </span>
                          <span className="truncate font-mono text-xs font-medium text-white/90">
                            {app.title}
                          </span>
                        </div>

                        {/* File Tag */}
                        <span className="hidden font-mono text-[9px] tracking-[0.14em] text-white/40 sm:inline">
                          {app.fileTag}
                        </span>
                      </div>

                      {/* Window Body */}
                      <div
                        className={cn(
                          "overflow-y-auto",
                          st.isExpanded && !isMobileViewport
                            ? "flex-1"
                            : "max-h-[540px]"
                        )}
                      >
                        {renderAppContent(app)}
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>

              {/* Empty Desktop State when all windows are closed/minimized */}
              {openVisibleApps.length === 0 && (
                <div className="mx-auto my-12 flex max-w-sm flex-col items-center rounded-2xl border border-white/12 bg-[#0A101C]/70 p-6 text-center backdrop-blur-2xl">
                  <p className="text-sm font-medium text-white">
                    所有桌面窗口已收起
                  </p>
                  <p className="mt-1 text-xs text-white/55">
                    点击下方程序坞图标即可随时唤醒任意应用，或一键恢复默认工作区。
                  </p>
                  <button
                    type="button"
                    onClick={handleResetLayout}
                    className="mt-4 cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-[#060913] transition hover:brightness-110"
                    style={{ backgroundColor: accentColor }}
                  >
                    恢复默认桌面窗口
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Magnetic Floating Dock */}
            <nav
              aria-label="云端桌面程序坞"
              className="fixed inset-x-0 bottom-4 z-40 mx-auto flex w-full max-w-[calc(100vw-24px)] justify-center px-2 md:absolute md:bottom-5"
            >
              <div className="grid w-full max-w-[360px] grid-cols-4 items-center gap-1.5 rounded-2xl border border-white/15 bg-[#080D18]/80 p-1.5 shadow-[0_20px_60px_rgba(0,0,0,0.65)] backdrop-blur-2xl md:flex md:w-auto md:max-w-none md:gap-2 md:px-2.5 md:py-2">
                {WEB_OS_APPS.map((app, index) => {
                  const st = windows[app.id];
                  const isOpen = st.isOpen;
                  const isFocused = isOpen && !st.isMinimized && focusedApp === app.id;

                  return (
                    <motion.button
                      key={app.id}
                      type="button"
                      data-testid={`os-dock-item-${index}`}
                      aria-label={`打开或切换 ${app.title}`}
                      onClick={() => handleDockClick(app.id)}
                      whileHover={isMobileViewport ? undefined : { y: -6, scale: 1.08 }}
                      whileTap={{ scale: 0.95 }}
                      transition={{ type: "spring", stiffness: 420, damping: 26 }}
                      className={cn(
                        "group relative flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 transition md:px-3 md:py-2",
                        isFocused
                          ? "bg-white/[0.14]"
                          : "bg-transparent hover:bg-white/[0.08]"
                      )}
                    >
                      {/* Hover Tooltip on Desktop */}
                      <span className="pointer-events-none absolute -top-9 hidden whitespace-nowrap rounded-lg border border-white/15 bg-[#080D18]/95 px-2.5 py-1 font-mono text-[10px] text-white opacity-0 shadow-lg transition group-hover:opacity-100 md:block">
                        {app.title}
                      </span>

                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-xl border transition md:h-10 md:w-10"
                        style={{
                          borderColor: isFocused
                            ? hexToRgba(app.accent, 0.75)
                            : "rgba(255,255,255,0.14)",
                          backgroundColor: hexToRgba(
                            app.accent,
                            isFocused ? 0.24 : 0.12
                          ),
                          color: "#FFFFFF",
                        }}
                      >
                        {getAppIcon(app.id, "h-4 w-4 md:h-5 md:w-5")}
                      </span>

                      <span className="max-w-full truncate text-[10px] font-medium text-white/80 md:hidden">
                        {app.shortLabel}
                      </span>

                      {/* Active Indicator Dot */}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-1 w-1 rounded-full transition-all",
                          isOpen
                            ? st.isMinimized
                              ? "w-1.5 bg-white/40"
                              : "w-3.5"
                            : "bg-transparent"
                        )}
                        style={
                          isOpen && !st.isMinimized
                            ? {
                                backgroundColor: isFocused
                                  ? accentColor
                                  : "rgba(255,255,255,0.75)",
                              }
                            : undefined
                        }
                      />
                    </motion.button>
                  );
                })}
              </div>
            </nav>
          </section>
        )}

        {/* SECTION 2: Studio Commission CTA Band */}
        {sections.cta && (
          <section className="relative z-20 border-t border-white/10 bg-[#060913]/85 px-4 py-14 backdrop-blur-2xl sm:px-6 md:py-16">
            <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <p
                  className="font-mono text-[11px] tracking-[0.2em] uppercase"
                  style={{ color: accentColor }}
                >
                  AETHER OS // CREATIVE STUDIO
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  把你的品牌官网，做成令人难忘的数字作品
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-white/60">
                  支持品牌互动官网、产品发布空间与定制化桌面级 Web 交互体验，从概念到代码级交付一站完成。
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <EditableSlot id="cta" kind="cta" label="底部行动按钮">
                  <ButtonPluginRenderer
                    pluginId={effectivePlugins.buttonPlugin}
                    label={mergedConfig.ctaText}
                    accentColor={accentColor}
                    params={pluginParams[effectivePlugins.buttonPlugin]}
                    onClick={handleCtaLaunchContact}
                  />
                </EditableSlot>
              </div>
            </div>

            <div className="mx-auto mt-10 flex max-w-5xl flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 font-mono text-[11px] text-white/40 sm:flex-row sm:items-center">
              <span>{mergedConfig.brandName}</span>
              <span>{WEB_OS_STUDIO_PROFILE.studioCode}</span>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
