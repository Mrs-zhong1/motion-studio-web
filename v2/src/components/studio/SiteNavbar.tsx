"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X, Sparkles, ArrowUpRight, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "首页", matchPrefix: "/" },
  { href: "/components", label: "22 大动效插件", matchPrefix: "/components" },
  { href: "/#templates", label: "11 套沉浸标杆", matchPrefix: "/templates" },
] as const;

export function SiteNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4 pointer-events-none">
        <div
          className={cn(
            "pointer-events-auto mx-auto flex h-14 max-w-6xl items-center justify-between rounded-2xl border px-3.5 sm:px-5 transition-all duration-300",
            scrolled
              ? "border-white/12 bg-[#0B0D14]/82 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl"
              : "border-white/[0.08] bg-[#0B0D14]/60 backdrop-blur-lg"
          )}
        >
          {/* Brand */}
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 text-sm font-semibold tracking-tight text-white shrink-0"
          >
            <span className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-sky-400/35 bg-gradient-to-br from-sky-400/20 via-indigo-500/20 to-fuchsia-500/15 text-sky-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition-transform duration-300 group-hover:scale-105">
              <Layers className="h-4 w-4" />
            </span>
            <span className="flex items-center gap-1.5">
              <span className="font-semibold tracking-tight text-white">
                Motion Studio
              </span>
              <span className="rounded-md border border-sky-400/30 bg-sky-400/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                V3
              </span>
              <span className="hidden sm:inline text-white/30">·</span>
              <span className="hidden sm:inline text-slate-300 font-medium">
                活体白板工坊
              </span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="站点主导航"
            className="hidden md:flex items-center gap-1 rounded-xl border border-white/[0.06] bg-white/[0.025] p-1"
          >
            {NAV_LINKS.map((item) => {
              const isActive =
                item.matchPrefix === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(item.matchPrefix);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                    isActive
                      ? "text-white"
                      : "text-slate-400 hover:text-slate-100"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="studio-nav-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-lg border border-white/12 bg-white/[0.09]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right CTA + Mobile Trigger */}
          <div className="flex items-center gap-2">
            <Link
              href={pathname === "/components" ? "/#templates" : "/components"}
              data-cursor-magnetic
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-400/12 px-3.5 py-1.5 text-xs font-medium text-sky-200 transition-all hover:border-sky-300/50 hover:bg-sky-400/20 hover:text-white"
            >
              <Sparkles className="h-3.5 w-3.5 text-sky-300" />
              <span>
                {pathname === "/components" ? "浏览 11 套沉浸标杆" : "调试 22 大插件"}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-80" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "关闭导航菜单" : "打开导航菜单"}
              aria-expanded={mobileOpen}
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-200 transition-colors hover:bg-white/10"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm md:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.nav
              aria-label="移动端导航"
              initial={{ y: -16, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -12, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="mx-3 mt-20 overflow-hidden rounded-2xl border border-white/12 bg-[#0D1018]/95 p-3 shadow-2xl backdrop-blur-xl"
            >
              <div className="flex flex-col gap-1">
                {NAV_LINKS.map((item) => {
                  const isActive =
                    item.matchPrefix === "/"
                      ? pathname === "/"
                      : pathname?.startsWith(item.matchPrefix);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                        isActive
                          ? "border border-sky-400/25 bg-sky-400/12 text-white"
                          : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
                      )}
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="h-4 w-4 opacity-50" />
                    </Link>
                  );
                })}
              </div>

              <div className="mt-3 border-t border-white/[0.08] pt-3 px-2 pb-1 flex items-center justify-between text-[11px] text-slate-400">
                <span>零遮罩活体白板 · 国内 AI 直出</span>
                <span className="font-mono text-sky-300/90">V3.0</span>
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
