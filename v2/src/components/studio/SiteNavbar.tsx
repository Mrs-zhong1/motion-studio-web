"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X, ArrowUpRight, Layers } from "lucide-react";
import { listSavedProjects } from "@/lib/whiteboard";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "首页", matchPrefix: "/" },
  { href: "/#templates", label: "精选模板", matchPrefix: "/templates" },
  { href: "/components", label: "动效库", matchPrefix: "/components" },
  { href: "/community", label: "创作者广场", matchPrefix: "/community" },
  { href: "/projects", label: "我的作品", matchPrefix: "/projects" },
] as const;

export function SiteNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [projectCount, setProjectCount] = useState<number>(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    const refreshCount = () => {
      void listSavedProjects().then((records) => {
        if (active) setProjectCount(records.length);
      });
    };
    refreshCount();
    window.addEventListener("focus", refreshCount);
    window.addEventListener("storage", refreshCount);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshCount);
      window.removeEventListener("storage", refreshCount);
    };
  }, [pathname]);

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
            "pointer-events-auto mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 rounded-2xl border px-3.5 sm:px-5 transition-all duration-300",
            scrolled
              ? "border-white/12 bg-[#0B0D14]/84 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl"
              : "border-white/[0.08] bg-[#0B0D14]/60 backdrop-blur-lg"
          )}
        >
          {/* Brand */}
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 text-sm font-semibold tracking-tight text-white shrink-0"
          >
            <span className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-sky-300 transition-transform duration-300 group-hover:scale-105">
              <Layers className="h-4 w-4" />
            </span>
            <span className="font-semibold tracking-tight text-white">
              Motion Studio
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="站点主导航"
            className="hidden md:flex items-center gap-0.5 lg:gap-1 rounded-xl border border-white/[0.06] bg-white/[0.025] p-1"
          >
            {NAV_LINKS.map((item) => {
              const isActive =
                item.matchPrefix === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(item.matchPrefix);
              const showBadge = item.href === "/projects" && projectCount > 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 lg:px-3.5 py-1.5 text-[13px] font-medium transition-colors",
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
                  {showBadge && (
                    <span
                      data-testid="nav-projects-count"
                      className="relative z-10 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sky-400/20 px-1 text-[10px] font-semibold text-sky-300"
                    >
                      {projectCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right CTA + Mobile Trigger */}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={pathname === "/components" ? "/#templates" : "/components"}
              className="hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-slate-100 transition-all hover:border-white/25 hover:bg-white/[0.12] hover:text-white"
            >
              <span>{pathname === "/components" ? "浏览模板" : "动效库"}</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-75" />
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
                  const showBadge =
                    item.href === "/projects" && projectCount > 0;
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
                      <span className="inline-flex items-center gap-2">
                        <span>{item.label}</span>
                        {showBadge && (
                          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-sky-400/20 px-1.5 text-[11px] font-semibold text-sky-300">
                            {projectCount}
                          </span>
                        )}
                      </span>
                      <ArrowUpRight className="h-4 w-4 opacity-50" />
                    </Link>
                  );
                })}
              </div>

              <div className="mt-3 border-t border-white/[0.08] pt-3 px-2 pb-1 text-[11px] text-slate-400">
                Motion Studio · 交互动效网页工坊
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
