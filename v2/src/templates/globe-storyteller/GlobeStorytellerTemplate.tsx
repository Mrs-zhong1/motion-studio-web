"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  Compass,
  Globe2,
  MapPin,
  Move3d,
  Plus,
  Radio,
  Search,
  Sparkles,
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
} from "@/components/whiteboard";
import { CinematicPreloader } from "@/components/registry";
import { cn } from "@/lib/utils";
import {
  CUSTOM_CITY_FALLBACK_PHOTOS,
  DEFAULT_GLOBE_STORYTELLER_CONFIG,
  GLOBE_CITIES,
  WORLD_CITY_DICTIONARY,
  estimateLatencyFromShanghai,
  estimateTimezoneFromLng,
  formatCoordLabel,
  type GlobeCitySpec,
} from "./config";
import { InteractiveGlobeStage } from "./InteractiveGlobeStage";

export interface GlobeStorytellerTemplateProps {
  config?: Partial<TemplateConfig>;
  embedded?: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function deriveCustomCode(name: string, fallbackIndex: number): string {
  const ascii = name.replace(/[^a-zA-Z]/g, "").toUpperCase();
  if (ascii.length >= 3) return ascii.slice(0, 3);
  return `C${String(fallbackIndex + 1).padStart(2, "0")}`;
}

const CUSTOM_COORD_PRESETS = [
  { label: "拉萨", name: "拉萨 · 高原天文站", tagline: "海拔 3650 米星空观测与影像基地", lat: "29.65", lng: "91.17" },
  { label: "雷克雅未克", name: "雷克雅未克 · 极光实验室", tagline: "北极圈地热与极光沉浸声场站", lat: "64.15", lng: "-21.94" },
  { label: "开普敦", name: "开普敦 · 好望角工坊", tagline: "非洲南端当代建筑与海洋策展节点", lat: "-33.92", lng: "18.42" },
];

export function GlobeStorytellerTemplate({
  config,
  embedded = false,
}: GlobeStorytellerTemplateProps) {
  const wb = useOptionalWhiteboard();
  const globeSectionRef = useRef<HTMLElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const customPopoverRef = useRef<HTMLDivElement | null>(null);

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [cities, setCities] = useState<GlobeCitySpec[]>(() => [...GLOBE_CITIES]);
  const [activeCityIndex, setActiveCityIndex] = useState<number>(0);
  const [connectOpen, setConnectOpen] = useState(false);
  const [connectSubmitted, setConnectSubmitted] = useState(false);
  const [selectedHubId, setSelectedHubId] = useState<string>(GLOBE_CITIES[0].id);

  // Live 30-city search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  // Custom coordinate drop popover state
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customTagline, setCustomTagline] = useState("");
  const [customLat, setCustomLat] = useState("");
  const [customLng, setCustomLng] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  const mergedConfig = useMemo(() => {
    const base = normalizeTemplateConfig(DEFAULT_GLOBE_STORYTELLER_CONFIG);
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
  const effectivePlugins = mergedConfig.plugins;
  const accentColor = mergedConfig.accentColor || "#38BDF8";
  const soundEnabled = Boolean(effectivePlugins.soundEnabled);
  const motionSpeed = clamp(mergedConfig.motionSpeed || 1, 0.35, 2.5);
  const pluginParams = effectivePlugins.pluginParams ?? {};

  const sections = {
    globe: mergedConfig.enabledSections?.globe ?? true,
    network: mergedConfig.enabledSections?.network ?? true,
    cta: mergedConfig.enabledSections?.cta ?? true,
  };

  const activeCity = cities[activeCityIndex] ?? cities[0];

  const activeCityIdSet = useMemo(
    () => new Set(cities.map((c) => c.id)),
    [cities]
  );

  // Filter WORLD_CITY_DICTIONARY cleanly on search input
  const filteredDictionary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return WORLD_CITY_DICTIONARY;
    }
    return WORLD_CITY_DICTIONARY.filter((city) => {
      const haystack = [
        city.shortName,
        city.name,
        city.enName,
        city.code,
        city.country,
        city.role,
        city.id,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery]);

  // Close interactive overlays when entering whiteboard edit mode
  useEffect(() => {
    if (isEditMode) {
      setConnectOpen(false);
      setSearchOpen(false);
      setCustomOpen(false);
    }
  }, [isEditMode]);

  // Close search dropdown & custom popover on outside pointerdown or Escape
  useEffect(() => {
    if (!searchOpen && !customOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (searchOpen && searchBoxRef.current && target && !searchBoxRef.current.contains(target)) {
        setSearchOpen(false);
      }
      if (
        customOpen &&
        customPopoverRef.current &&
        target &&
        !customPopoverRef.current.contains(target)
      ) {
        setCustomOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setCustomOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [searchOpen, customOpen]);

  const scrollToSection = useCallback((sectionId: string) => {
    if (typeof document === "undefined") return;
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const handleSelectCity = useCallback(
    (index: number, scrollToGlobe = false) => {
      setCities((currentCities) => {
        const nextIndex = clamp(
          Math.round(index),
          0,
          Math.max(0, currentCities.length - 1)
        );
        setActiveCityIndex(nextIndex);
        if (currentCities[nextIndex]) {
          setSelectedHubId(currentCities[nextIndex].id);
        }
        return currentCities;
      });
      if (soundEnabled) {
        tactileSound.playClick();
      }
      if (scrollToGlobe && globeSectionRef.current) {
        globeSectionRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    },
    [soundEnabled]
  );

  // Fly to a city from WORLD_CITY_DICTIONARY, dynamically adding it if not yet in `cities`
  const handleSelectDictionaryCity = useCallback(
    (dictCity: GlobeCitySpec) => {
      const existingIdx = cities.findIndex((c) => c.id === dictCity.id);
      if (existingIdx !== -1) {
        setActiveCityIndex(existingIdx);
        setSelectedHubId(cities[existingIdx].id);
      } else {
        const nextIndex = cities.length;
        const addedCity: GlobeCitySpec = {
          ...dictCity,
          index: nextIndex,
        };
        setCities((prev) => [...prev, addedCity]);
        setActiveCityIndex(nextIndex);
        setSelectedHubId(addedCity.id);
      }
      setSearchQuery("");
      setSearchOpen(false);
      setHighlightedIdx(0);
      if (soundEnabled) {
        tactileSound.playClick();
      }
    },
    [cities, soundEnabled]
  );

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSearchOpen(true);
        setHighlightedIdx((prev) =>
          filteredDictionary.length === 0
            ? 0
            : (prev + 1) % filteredDictionary.length
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSearchOpen(true);
        setHighlightedIdx((prev) =>
          filteredDictionary.length === 0
            ? 0
            : (prev - 1 + filteredDictionary.length) % filteredDictionary.length
        );
      } else if (e.key === "Enter") {
        e.preventDefault();
        const picked =
          filteredDictionary[highlightedIdx] ?? filteredDictionary[0];
        if (picked) {
          handleSelectDictionaryCity(picked);
        }
      } else if (e.key === "Escape") {
        setSearchOpen(false);
      }
    },
    [filteredDictionary, handleSelectDictionaryCity, highlightedIdx]
  );

  const handleAddCustomCity = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmedName = customName.trim();
      const parsedLat = Number.parseFloat(customLat);
      const parsedLng = Number.parseFloat(customLng);

      if (!trimmedName) {
        setCustomError("请输入城市或门店名称");
        return;
      }
      if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
        setCustomError("纬度必须在 -90 至 90 之间");
        return;
      }
      if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
        setCustomError("经度必须在 -180 至 180 之间");
        return;
      }

      const nextIndex = cities.length;
      const shortName = trimmedName.split(/[·\-\s]/)[0]?.slice(0, 8) || trimmedName.slice(0, 8);
      const tagline =
        customTagline.trim() || "自定义实时落点与全球星链坐标枢纽";
      const code = deriveCustomCode(trimmedName, nextIndex);
      const photo =
        CUSTOM_CITY_FALLBACK_PHOTOS[
          nextIndex % CUSTOM_CITY_FALLBACK_PHOTOS.length
        ];

      const newCity: GlobeCitySpec = {
        id: `custom-${Date.now()}-${nextIndex}`,
        index: nextIndex,
        code,
        shortName,
        name: trimmedName,
        enName: `CUSTOM NODE · ${code}`,
        country: "自定义坐标",
        role: tagline,
        enRole: "CUSTOM GEODETIC BEACON",
        lat: Number(parsedLat.toFixed(2)),
        lng: Number(parsedLng.toFixed(2)),
        coordLabel: formatCoordLabel(parsedLat, parsedLng),
        timezone: estimateTimezoneFromLng(parsedLng),
        latencyMs: estimateLatencyFromShanghai(parsedLat, parsedLng),
        metricValue: "LIVE",
        metricLabel: "自定义经纬光点已激活",
        summary: `${trimmedName} — ${tagline}。已实时落点至三维行星表面并与总部建立大圆脉冲光弧连接。`,
        address: `经纬坐标 ${formatCoordLabel(parsedLat, parsedLng)}`,
        photo,
        photoAlt: `${trimmedName} 空间坐标实景`,
        accentHex: accentColor,
        capabilities: ["自定义落点", "实时光弧互联", "全球坐标同步"],
      };

      setCities((prev) => [...prev, newCity]);
      setActiveCityIndex(nextIndex);
      setSelectedHubId(newCity.id);
      setCustomName("");
      setCustomTagline("");
      setCustomLat("");
      setCustomLng("");
      setCustomError(null);
      setCustomOpen(false);
      if (soundEnabled) {
        tactileSound.playClick();
      }
    },
    [accentColor, cities.length, customLat, customLng, customName, customTagline, soundEnabled]
  );

  const handleOpenConnect = useCallback(() => {
    if (isEditMode) return;
    setConnectSubmitted(false);
    setSelectedHubId(activeCity.id);
    setConnectOpen(true);
    if (soundEnabled) {
      tactileSound.playClick();
    }
  }, [activeCity.id, isEditMode, soundEnabled]);

  const handleSubmitConnect = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setConnectSubmitted(true);
      if (soundEnabled) {
        tactileSound.playClick();
      }
    },
    [soundEnabled]
  );

  return (
    <div
      className={cn(
        "relative min-h-screen w-full overflow-x-clip bg-[#050811] text-[#F1F5F9] antialiased selection:bg-sky-400/25 selection:text-white",
        embedded && "min-h-full"
      )}
    >
      {/* Optional Cinematic Preloader */}
      {effectivePlugins.enablePreloader &&
        !preloaderDone &&
        !isEditMode &&
        !embedded && (
          <CinematicPreloader
            brandText={mergedConfig.brandName}
            style="minimal-dot"
            bgColor="#050811"
            accentColor={accentColor}
            contained={Boolean(embedded)}
            onComplete={() => setPreloaderDone(true)}
          />
        )}

      {/* Minimalist Architectural Top Header — sticky top-12 when standalone to clear 48px WhiteboardTopBar */}
      <header
        className={cn(
          "sticky z-30 w-full border-b border-white/[0.08] bg-[#050811]/85 backdrop-blur-xl",
          embedded ? "top-0" : "top-12"
        )}
      >
        <div className="mx-auto flex h-14 w-full max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full"
              style={{
                backgroundColor: accentColor,
                boxShadow: `0 0 12px ${accentColor}`,
              }}
            />
            <EditableSlot
              id="brand"
              kind="brand"
              label="品牌名称"
              inlineTextField="brandName"
            >
              <span className="truncate font-mono text-xs font-medium tracking-[0.2em] text-[#F1F5F9] uppercase sm:text-[13px]">
                {mergedConfig.brandName}
              </span>
            </EditableSlot>
          </div>

          <nav
            aria-label="页面导航"
            className="hidden items-center gap-7 text-xs tracking-[0.16em] text-white/60 md:flex"
          >
            {sections.globe && (
              <button
                type="button"
                onClick={() => scrollToSection("atlas-globe-stage")}
                className="transition-colors hover:text-white"
              >
                全球坐标
              </button>
            )}
            {sections.network && (
              <button
                type="button"
                onClick={() => scrollToSection("atlas-network-matrix")}
                className="transition-colors hover:text-white"
              >
                枢纽网络
              </button>
            )}
            {sections.cta && (
              <button
                type="button"
                onClick={() => scrollToSection("atlas-global-cta")}
                className="transition-colors hover:text-white"
              >
                全球连线
              </button>
            )}
          </nav>

          <button
            type="button"
            onClick={handleOpenConnect}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-medium tracking-[0.14em] text-white transition hover:border-white/35 hover:bg-white/12"
          >
            <span>{mergedConfig.ctaText}</span>
            <ArrowUpRight className="h-3.5 w-3.5" style={{ color: accentColor }} />
          </button>
        </div>
      </header>

      {/* SECTION 1: LIVE 3D LUMINOUS PLANETARY GLOBE HERO STAGE */}
      {sections.globe && (
        <section
          ref={globeSectionRef}
          id="atlas-globe-stage"
          className="relative w-full overflow-x-clip border-b border-white/[0.08] bg-[#050811]"
        >
          {/* Subtle Architectural Coordinate Grid & Atmospheric Ambient Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(148,163,184,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.04) 1px, transparent 1px)",
              backgroundSize: "64px 64px",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 38% 52%, ${accentColor}1c 0%, rgba(15,23,42,0.22) 34%, rgba(5,8,17,0.92) 74%)`,
            }}
          />

          <div className="relative mx-auto flex w-full max-w-[1380px] flex-col px-4 pt-6 pb-8 sm:px-8 sm:pt-8 lg:pb-10">
            {/* Top Editorial Title & Live Telemetry Row */}
            <div className="relative z-20 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-white/55 uppercase">
                  <span
                    className="inline-flex items-center gap-1.5"
                    style={{ color: accentColor }}
                  >
                    <Globe2 className="h-3.5 w-3.5" />
                    ATLAS ORBITAL NETWORK
                  </span>
                  <span aria-hidden="true">/</span>
                  <span>{cities.length} LIVE GLOBAL HUBS</span>
                </div>

                <div className="mt-2">
                  <EditableSlot
                    id="headline"
                    kind="headline"
                    label="主视觉标题"
                    inlineTextField="heroTitle"
                  >
                    <HeadlinePluginRenderer
                      pluginId={effectivePlugins.headlinePlugin}
                      text={mergedConfig.heroTitle}
                      accentColor={accentColor}
                      params={pluginParams[effectivePlugins.headlinePlugin]}
                      className="text-2xl font-medium tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.12]"
                      fallback={
                        <h1 className="text-2xl font-medium tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                          {mergedConfig.heroTitle}
                        </h1>
                      }
                    />
                  </EditableSlot>
                </div>

                <div className="mt-2.5">
                  <EditableSlot
                    id="subtitle"
                    kind="subtitle"
                    label="副标题文案"
                    inlineTextField="heroSubtitle"
                  >
                    <p className="max-w-xl text-xs leading-relaxed text-white/60 sm:text-sm">
                      {mergedConfig.heroSubtitle}
                    </p>
                  </EditableSlot>
                </div>
              </div>

              {/* Right Live Orbital Telemetry Readout */}
              <div className="flex flex-wrap items-center gap-3 self-start rounded-xl border border-white/10 bg-[#0A1020]/80 px-4 py-2.5 font-mono text-[11px] backdrop-blur-md">
                <div className="flex flex-col">
                  <span className="text-[9px] tracking-[0.18em] text-white/40 uppercase">
                    LOCKED COORDINATES
                  </span>
                  <span
                    className="mt-0.5 text-xs font-semibold tabular-nums sm:text-sm"
                    style={{ color: accentColor }}
                  >
                    {activeCity.coordLabel}
                  </span>
                </div>
                <span aria-hidden="true" className="h-6 w-px bg-white/10" />
                <div className="flex flex-col">
                  <span className="text-[9px] tracking-[0.18em] text-white/40 uppercase">
                    TIMEZONE / PING
                  </span>
                  <span className="mt-0.5 text-xs text-white/85 tabular-nums">
                    {activeCity.timezone} · {activeCity.latencyMs}ms
                  </span>
                </div>
              </div>
            </div>

            {/* 全球城市实时搜索与自定义落点栏 (Right above the 2-column globe stage) */}
            <div className="relative z-30 mt-5 flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#0A1020]/85 p-3 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
              {/* Live 30-City Search Input + Dropdown */}
              <div ref={searchBoxRef} className="relative flex-1">
                <div className="relative flex items-center">
                  <Search
                    className="pointer-events-none absolute left-3.5 h-4 w-4 text-white/45"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    data-testid="globe-city-search"
                    aria-label="搜索全球 30 座城市即刻飞跃"
                    placeholder="搜索全球 30 座城市即刻飞跃，如 深圳 / 纽约 / 伦敦..."
                    disabled={isEditMode}
                    onFocus={() => {
                      setSearchOpen(true);
                      setCustomOpen(false);
                    }}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSearchOpen(true);
                      setHighlightedIdx(0);
                    }}
                    onKeyDown={handleSearchKeyDown}
                    className="w-full rounded-xl border border-white/10 bg-[#050811]/80 py-2.5 pr-9 pl-10 text-xs text-white placeholder:text-white/40 transition focus:border-sky-400/60 focus:outline-none sm:text-sm"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="清空搜索"
                      onClick={() => {
                        setSearchQuery("");
                        setHighlightedIdx(0);
                      }}
                      className="absolute right-2.5 rounded-full p-1 text-white/45 transition hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Search Results Dropdown */}
                <AnimatePresence>
                  {searchOpen && !isEditMode && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.16 }}
                      role="listbox"
                      aria-label="全球 30 城检索结果"
                      className="absolute top-full right-0 left-0 z-40 mt-2 max-h-72 overflow-y-auto rounded-xl border border-white/15 bg-[#090F1E]/95 p-1.5 shadow-[0_24px_64px_rgba(0,0,0,0.75)] backdrop-blur-xl"
                    >
                      {filteredDictionary.length === 0 ? (
                        <div className="px-3 py-4 text-center text-xs text-white/50">
                          未找到匹配城市，可点击右侧「+ 自定义坐标」手动添加任意经纬坐标。
                        </div>
                      ) : (
                        filteredDictionary.map((city, idx) => {
                          const alreadyPinned = activeCityIdSet.has(city.id);
                          const isHighlighted = idx === highlightedIdx;
                          return (
                            <button
                              key={city.id}
                              type="button"
                              role="option"
                              aria-selected={isHighlighted}
                              data-testid={`globe-search-option-${city.id}`}
                              onMouseEnter={() => setHighlightedIdx(idx)}
                              onClick={() => handleSelectDictionaryCity(city)}
                              className={cn(
                                "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition",
                                isHighlighted
                                  ? "bg-white/10 text-white"
                                  : "text-white/75 hover:bg-white/[0.06] hover:text-white"
                              )}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className="inline-flex h-6 w-10 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] font-mono text-[10px] font-semibold tracking-[0.12em]"
                                  style={{ color: accentColor }}
                                >
                                  {city.code}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 text-xs font-medium text-white">
                                    <span>{city.shortName}</span>
                                    <span className="truncate text-[11px] font-normal text-white/45">
                                      {city.country} · {city.role}
                                    </span>
                                  </div>
                                  <div className="mt-0.5 font-mono text-[10px] text-white/40 tabular-nums">
                                    {city.coordLabel} · {city.timezone}
                                  </div>
                                </div>
                              </div>

                              <span
                                className={cn(
                                  "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px]",
                                  alreadyPinned
                                    ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                                    : "border-white/12 bg-white/[0.04] text-white/65"
                                )}
                              >
                                {alreadyPinned ? "已落点" : "飞跃落点"}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Right: + 自定义坐标 Trigger & Inline Popover */}
              <div ref={customPopoverRef} className="relative shrink-0">
                <button
                  type="button"
                  data-testid="globe-add-city-btn"
                  disabled={isEditMode}
                  onClick={() => {
                    setCustomOpen((prev) => !prev);
                    setSearchOpen(false);
                    setCustomError(null);
                  }}
                  className={cn(
                    "inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-medium transition sm:w-auto",
                    customOpen
                      ? "border-sky-400/70 bg-sky-400/15 text-white"
                      : "border-white/15 bg-white/[0.06] text-white hover:border-white/35 hover:bg-white/12"
                  )}
                  style={
                    customOpen
                      ? {
                          borderColor: `${accentColor}aa`,
                          backgroundColor: `${accentColor}22`,
                        }
                      : undefined
                  }
                >
                  <Plus className="h-3.5 w-3.5" style={{ color: accentColor }} />
                  <span>+ 自定义坐标</span>
                </button>

                {/* Inline Custom Coordinate Drop Popover */}
                <AnimatePresence>
                  {customOpen && !isEditMode && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.18 }}
                      className="absolute top-full right-0 z-40 mt-2 w-full min-w-[300px] rounded-2xl border border-white/15 bg-[#090F1E]/96 p-4 shadow-[0_24px_72px_rgba(0,0,0,0.82)] backdrop-blur-xl sm:w-[360px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p
                            className="font-mono text-[10px] tracking-[0.18em] uppercase"
                            style={{ color: accentColor }}
                          >
                            CUSTOM GEODETIC BEACON
                          </p>
                          <h3 className="mt-0.5 text-sm font-medium text-white">
                            添加自定义经纬落点
                          </h3>
                        </div>
                        <button
                          type="button"
                          aria-label="关闭自定义坐标弹窗"
                          onClick={() => setCustomOpen(false)}
                          className="rounded-full border border-white/10 p-1 text-white/55 transition hover:border-white/30 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Quick Sample Presets */}
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] text-white/40">快速填入：</span>
                        {CUSTOM_COORD_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              setCustomName(preset.name);
                              setCustomTagline(preset.tagline);
                              setCustomLat(preset.lat);
                              setCustomLng(preset.lng);
                              setCustomError(null);
                            }}
                            className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/65 transition hover:border-white/30 hover:text-white"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>

                      <form onSubmit={handleAddCustomCity} className="mt-3 space-y-2.5">
                        <div>
                          <label
                            htmlFor="atlas-custom-name"
                            className="block font-mono text-[10px] tracking-[0.14em] text-white/50 uppercase"
                          >
                            城市 / 门店名称 *
                          </label>
                          <input
                            id="atlas-custom-name"
                            data-testid="globe-custom-name"
                            type="text"
                            required
                            value={customName}
                            onChange={(e) => {
                              setCustomName(e.target.value);
                              setCustomError(null);
                            }}
                            placeholder="例如：三亚 · 海岸旗舰店"
                            className="mt-1 w-full rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-sky-400/60 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="atlas-custom-tagline"
                            className="block font-mono text-[10px] tracking-[0.14em] text-white/50 uppercase"
                          >
                            站点标语 / 定位
                          </label>
                          <input
                            id="atlas-custom-tagline"
                            data-testid="globe-custom-tagline"
                            type="text"
                            value={customTagline}
                            onChange={(e) => setCustomTagline(e.target.value)}
                            placeholder="例如：滨海空间体验与品牌展示中心"
                            className="mt-1 w-full rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-sky-400/60 focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label
                              htmlFor="atlas-custom-lat"
                              className="block font-mono text-[10px] tracking-[0.14em] text-white/50 uppercase"
                            >
                              纬度 (-90..90) *
                            </label>
                            <input
                              id="atlas-custom-lat"
                              data-testid="globe-custom-lat"
                              type="number"
                              step="any"
                              min={-90}
                              max={90}
                              required
                              value={customLat}
                              onChange={(e) => {
                                setCustomLat(e.target.value);
                                setCustomError(null);
                              }}
                              placeholder="18.25"
                              className="mt-1 w-full rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 font-mono text-xs text-white tabular-nums placeholder:text-white/30 focus:border-sky-400/60 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="atlas-custom-lng"
                              className="block font-mono text-[10px] tracking-[0.14em] text-white/50 uppercase"
                            >
                              经度 (-180..180) *
                            </label>
                            <input
                              id="atlas-custom-lng"
                              data-testid="globe-custom-lng"
                              type="number"
                              step="any"
                              min={-180}
                              max={180}
                              required
                              value={customLng}
                              onChange={(e) => {
                                setCustomLng(e.target.value);
                                setCustomError(null);
                              }}
                              placeholder="109.51"
                              className="mt-1 w-full rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 font-mono text-xs text-white tabular-nums placeholder:text-white/30 focus:border-sky-400/60 focus:outline-none"
                            />
                          </div>
                        </div>

                        {customError && (
                          <p className="text-[11px] text-rose-400">
                            {customError}
                          </p>
                        )}

                        <button
                          type="submit"
                          data-testid="globe-custom-submit"
                          className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-medium text-[#040812] transition hover:brightness-110"
                          style={{ backgroundColor: accentColor }}
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          <span>落点星球并即刻飞跃</span>
                        </button>
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Strictly Separated 2-Column Stage: Left 3D Globe Panel + Right City Card (0px overlap) */}
            <div className="relative mt-4 grid grid-cols-1 gap-6 lg:mt-5 lg:grid-cols-[minmax(0,1fr)_384px] lg:items-center lg:gap-8">
              {/* Left Column: Dedicated 3D Globe Canvas Panel */}
              <div
                data-testid="globe-canvas-panel"
                className="relative h-[380px] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#040710]/70 sm:h-[460px] lg:h-[560px]"
              >
                {/* Architectural Corner Registration Brackets */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 hidden sm:block"
                >
                  <span
                    className="absolute top-3 left-3 h-3.5 w-3.5 border-t border-l"
                    style={{ borderColor: `${accentColor}88` }}
                  />
                  <span
                    className="absolute top-3 right-3 h-3.5 w-3.5 border-t border-r"
                    style={{ borderColor: `${accentColor}88` }}
                  />
                  <span
                    className="absolute bottom-3 left-3 h-3.5 w-3.5 border-b border-l"
                    style={{ borderColor: `${accentColor}88` }}
                  />
                  <span
                    className="absolute right-3 bottom-3 h-3.5 w-3.5 border-r border-b"
                    style={{ borderColor: `${accentColor}88` }}
                  />
                </div>

                {/* Subtle Interactive Drag & Click Hint */}
                <div className="pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#070C18]/78 px-3 py-1 font-mono text-[10px] tracking-[0.12em] text-white/65 backdrop-blur-md sm:top-5 sm:left-5">
                  <Move3d className="h-3 w-3" style={{ color: accentColor }} />
                  <span>拖拽地球 360° 旋转 · 点击星球光点切换</span>
                </div>

                <InteractiveGlobeStage
                  activeCityIndex={activeCityIndex}
                  cities={cities}
                  onSelectCity={(idx) => handleSelectCity(idx, false)}
                  accentColor={accentColor}
                  motionSpeed={motionSpeed}
                  enabled={mergedConfig.enableWebGL}
                  isEditMode={isEditMode}
                  className="h-full w-full"
                />
              </div>

              {/* Right Column: Strictly Separated Live Focused City Showcase Card */}
              <div
                data-testid="globe-city-card"
                className="relative z-20 w-full"
              >
                <AnimatePresence mode="wait">
                  <motion.article
                    key={activeCity.id}
                    data-ms-card="true"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden rounded-2xl border border-white/12 bg-[#090F1E]/92 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl"
                  >
                    {/* Individually Whiteboard-Replaceable Studio Image */}
                    <div className="relative h-44 w-full overflow-hidden border-b border-white/10 bg-[#0B1224]">
                      <img
                        src={activeCity.photo}
                        alt={activeCity.photoAlt}
                        className="h-full w-full object-cover"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#090F1E] to-transparent" />
                      <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#050811]/80 px-2.5 py-1 font-mono text-[10px] tracking-[0.18em] text-white/90 backdrop-blur">
                        <Radio className="h-3 w-3" style={{ color: accentColor }} />
                        <span>
                          HUB {String(activeCityIndex + 1).padStart(2, "0")} ·{" "}
                          {activeCity.code}
                        </span>
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p
                            className="font-mono text-[10px] tracking-[0.2em] uppercase"
                            style={{ color: accentColor }}
                          >
                            {activeCity.enName}
                          </p>
                          <h2 className="mt-1 text-lg font-medium tracking-tight text-white">
                            {activeCity.name}
                          </h2>
                        </div>
                        <span className="shrink-0 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-white/70 tabular-nums">
                          {activeCity.timezone}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center gap-1.5 font-mono text-[11px] text-white/55 tabular-nums">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: accentColor }}
                        />
                        <span>{activeCity.coordLabel}</span>
                        <span aria-hidden="true" className="text-white/25">
                          ·
                        </span>
                        <span className="truncate">{activeCity.role}</span>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-white/68">
                        {activeCity.summary}
                      </p>

                      {/* Live Metric Strip */}
                      <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                        <div>
                          <div
                            className="font-mono text-lg font-semibold tracking-tight tabular-nums"
                            style={{ color: accentColor }}
                          >
                            {activeCity.metricValue}
                          </div>
                          <div className="mt-0.5 text-[11px] text-white/50">
                            {activeCity.metricLabel}
                          </div>
                        </div>
                        <div className="border-l border-white/[0.08] pl-3">
                          <div className="font-mono text-lg font-semibold tracking-tight text-white tabular-nums">
                            {activeCity.latencyMs} ms
                          </div>
                          <div className="mt-0.5 text-[11px] text-white/50">
                            骨干光缆延迟
                          </div>
                        </div>
                      </div>

                      {/* Capabilities Tags */}
                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {activeCity.capabilities.map((cap) => (
                          <span
                            key={cap}
                            className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] tracking-[0.06em] text-white/70"
                          >
                            {cap}
                          </span>
                        ))}
                      </div>
                    </div>
                  </motion.article>
                </AnimatePresence>
              </div>
            </div>

            {/* Bottom Prominent Global City Fly-To Switcher Bar (globe-city-0..N) */}
            <div className="relative z-20 mt-5 flex flex-col gap-3 border-t border-white/[0.08] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex shrink-0 items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-white/45 uppercase">
                <Compass className="h-3.5 w-3.5" style={{ color: accentColor }} />
                <span>全球城市飞跃切换 ({cities.length})</span>
              </div>

              <div
                role="tablist"
                aria-label="全球城市飞跃切换条"
                className="flex flex-wrap items-center gap-2"
              >
                {cities.map((city, idx) => {
                  const isActive = idx === activeCityIndex;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-testid={`globe-city-${idx}`}
                      onClick={() => handleSelectCity(idx, false)}
                      className={cn(
                        "group inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-all",
                        isActive
                          ? "border-sky-400/70 bg-sky-400/15 text-white shadow-[0_0_24px_rgba(56,189,248,0.22)]"
                          : "border-white/12 bg-white/[0.03] text-white/65 hover:border-white/30 hover:bg-white/[0.07] hover:text-white"
                      )}
                      style={
                        isActive
                          ? {
                              borderColor: `${accentColor}b3`,
                              backgroundColor: `${accentColor}22`,
                            }
                          : undefined
                      }
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full transition-transform group-hover:scale-125"
                        style={{
                          backgroundColor: isActive
                            ? accentColor
                            : "rgba(255,255,255,0.35)",
                          boxShadow: isActive ? `0 0 10px ${accentColor}` : "none",
                        }}
                      />
                      <span>{city.shortName}</span>
                      <span className="font-mono text-[10px] tracking-[0.14em] text-white/45">
                        {city.code}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: LIVE GLOBAL NETWORK MATRIX */}
      {sections.network && (
        <section
          id="atlas-network-matrix"
          className="relative w-full border-b border-white/[0.08] bg-[#060A15] py-16 sm:py-24"
        >
          <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p
                  className="font-mono text-[11px] tracking-[0.22em] uppercase"
                  style={{ color: accentColor }}
                >
                  GLOBAL STUDIO MATRIX /{" "}
                  {String(cities.length).padStart(2, "0")} HUBS
                </p>
                <h2 className="mt-2 text-2xl font-medium tracking-tight text-white sm:text-3xl">
                  跨洲枢纽矩阵，一触即达全球现场
                </h2>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-white/55 sm:text-right sm:text-sm">
                点击任意城市枢纽卡片，三维地球将自动沿最短大圆航线飞跃旋转至该城市经纬坐标。
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {cities.map((city, idx) => {
                const isActive = idx === activeCityIndex;
                return (
                  <article
                    key={city.id}
                    data-ms-card="true"
                    className={cn(
                      "group flex flex-col overflow-hidden rounded-2xl border bg-[#0A1020]/90 transition-all duration-300",
                      isActive
                        ? "border-sky-400/60 shadow-[0_0_32px_rgba(56,189,248,0.16)]"
                        : "border-white/[0.08] hover:border-white/25 hover:bg-[#0D1529]"
                    )}
                    style={
                      isActive
                        ? { borderColor: `${accentColor}99` }
                        : undefined
                    }
                  >
                    {/* Individually Whiteboard-Replaceable Hub Photo */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/[0.08] bg-[#0B1224]">
                      <img
                        src={city.photo}
                        alt={city.photoAlt}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                      <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full border border-white/15 bg-[#050811]/75 px-2 py-0.5 font-mono text-[10px] tracking-[0.16em] text-white/85 backdrop-blur">
                        {String(idx + 1).padStart(2, "0")} · {city.code}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <p className="font-mono text-[10px] tracking-[0.16em] text-white/45 tabular-nums">
                          {city.coordLabel}
                        </p>
                        <h3 className="mt-1.5 text-base font-medium text-white">
                          {city.name}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-white/55">
                          {city.role}
                        </p>
                      </div>

                      <div className="mt-5 border-t border-white/[0.08] pt-3.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className="font-mono text-base font-semibold tabular-nums"
                            style={{ color: accentColor }}
                          >
                            {city.metricValue}
                          </span>
                          <span className="truncate text-[11px] text-white/45">
                            {city.metricLabel}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectCity(idx, true)}
                          className={cn(
                            "mt-3.5 inline-flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition",
                            isActive
                              ? "border-sky-400/50 bg-sky-400/15 text-white"
                              : "border-white/10 bg-white/[0.03] text-white/75 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                          )}
                          style={
                            isActive
                              ? {
                                  borderColor: `${accentColor}88`,
                                  backgroundColor: `${accentColor}1f`,
                                }
                              : undefined
                          }
                        >
                          <span>{isActive ? "当前聚焦坐标" : "飞跃聚焦此城"}</span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5"
                            style={{ color: accentColor }}
                          />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: MINIMALIST GLOBAL PARTNERSHIP CTA & FOOTER */}
      {sections.cta && (
        <footer
          id="atlas-global-cta"
          className="relative w-full bg-[#050811] pt-16 pb-12 sm:pt-24 sm:pb-14"
        >
          <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-8">
            <div
              data-ms-card="true"
              className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#0B1224] to-[#060A15] px-6 py-12 text-center sm:px-12 sm:py-16"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-56 max-w-xl rounded-full opacity-30 blur-3xl"
                style={{ backgroundColor: accentColor }}
              />

              <div className="relative z-10 mx-auto max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1 font-mono text-[10px] tracking-[0.2em] text-white/70 uppercase">
                  <Sparkles className="h-3 w-3" style={{ color: accentColor }} />
                  <span>GLOBAL PARTNERSHIP &amp; BRIEFING</span>
                </div>

                <h2 className="mt-5 text-2xl font-medium tracking-tight text-white sm:text-4xl">
                  与我们的跨洲团队开启下一座地标项目
                </h2>
                <p className="mx-auto mt-3.5 max-w-xl text-xs leading-relaxed text-white/60 sm:text-sm">
                  无论您位于亚太、欧洲还是北美，我们的全球枢纽将在 24 小时内为您提供无缝跨时区建筑级数字与空间方案支持。
                </p>

                <div className="mt-8 flex justify-center">
                  <EditableSlot
                    id="cta"
                    kind="cta"
                    label="主行动按钮"
                    inlineTextField="ctaText"
                  >
                    <ButtonPluginRenderer
                      pluginId={effectivePlugins.buttonPlugin}
                      label={mergedConfig.ctaText}
                      accentColor={accentColor}
                      params={pluginParams[effectivePlugins.buttonPlugin]}
                      onClick={handleOpenConnect}
                      fallback={
                        <button
                          type="button"
                          onClick={handleOpenConnect}
                          className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-medium text-[#040812] shadow-lg transition hover:brightness-110"
                          style={{
                            backgroundColor: accentColor,
                            boxShadow: `0 12px 36px ${accentColor}44`,
                          }}
                        >
                          <span>{mergedConfig.ctaText}</span>
                          <ArrowUpRight className="h-4 w-4" />
                        </button>
                      }
                    />
                  </EditableSlot>
                </div>
              </div>
            </div>

            {/* Minimalist Architectural Coordinate Footer */}
            <div className="mt-12 flex flex-col gap-4 border-t border-white/[0.08] pt-7 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
                <span className="font-mono tracking-[0.18em] text-white/75 uppercase">
                  {mergedConfig.brandName}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] tracking-[0.14em] text-white/40">
                {cities.map((c) => (
                  <span key={c.id}>
                    {c.code} {Math.abs(c.lat).toFixed(1)}°
                    {c.lat >= 0 ? "N" : "S"}
                  </span>
                ))}
              </div>

              <p className="font-mono text-[10px] tracking-[0.14em] text-white/40 uppercase">
                © {new Date().getFullYear()} ATLAS GLOBE NETWORK
              </p>
            </div>
          </div>
        </footer>
      )}

      {/* Interactive Global Connection Modal (hidden in whiteboard edit mode) */}
      <AnimatePresence>
        {connectOpen && !isEditMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            onClick={() => setConnectOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-[#090F1E] p-6 text-left shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p
                    className="font-mono text-[10px] tracking-[0.2em] uppercase"
                    style={{ color: accentColor }}
                  >
                    GLOBAL BRIEFING REQUEST
                  </p>
                  <h3 className="mt-1 text-lg font-medium text-white">
                    预约跨洲枢纽连线
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="关闭连线面板"
                  onClick={() => setConnectOpen(false)}
                  className="rounded-full border border-white/10 p-1.5 text-white/60 transition hover:border-white/30 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {connectSubmitted ? (
                <div className="mt-6 rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-5 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                    <Check className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-sm font-medium text-white">
                    全球连线请求已同步至目标枢纽
                  </p>
                  <p className="mt-1 text-xs text-white/60">
                    对应时区项目总监将在 4 小时内通过邮件与您确认线上简报日程。
                  </p>
                  <button
                    type="button"
                    onClick={() => setConnectOpen(false)}
                    className="mt-5 inline-flex items-center justify-center rounded-full border border-white/15 bg-white/10 px-5 py-2 text-xs font-medium text-white transition hover:bg-white/20"
                  >
                    返回地球舞台
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitConnect} className="mt-5 space-y-4">
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.16em] text-white/50 uppercase">
                      选择优先对接枢纽
                    </label>
                    <div className="mt-2 grid max-h-36 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                      {cities.map((city) => {
                        const selected = selectedHubId === city.id;
                        return (
                          <button
                            key={city.id}
                            type="button"
                            onClick={() => setSelectedHubId(city.id)}
                            className={cn(
                              "truncate rounded-lg border px-2.5 py-2 text-xs transition",
                              selected
                                ? "border-sky-400/70 bg-sky-400/15 text-white"
                                : "border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25"
                            )}
                          >
                            {city.shortName} · {city.code}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="atlas-brief-email"
                      className="block font-mono text-[10px] tracking-[0.16em] text-white/50 uppercase"
                    >
                      工作邮箱
                    </label>
                    <input
                      id="atlas-brief-email"
                      type="email"
                      required
                      placeholder="director@company.com"
                      className="mt-1.5 w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-sky-400/60 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="atlas-brief-note"
                      className="block font-mono text-[10px] tracking-[0.16em] text-white/50 uppercase"
                    >
                      项目简述
                    </label>
                    <textarea
                      id="atlas-brief-note"
                      rows={3}
                      placeholder="例如：亚太与欧洲多站点旗舰数字平台升级、品牌空间交互策展..."
                      className="mt-1.5 w-full resize-none rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-sky-400/60 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium text-[#040812] transition hover:brightness-110"
                    style={{ backgroundColor: accentColor }}
                  >
                    <span>发送全球连线邀请</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
