#!/usr/bin/env python3
"""
Motion Studio V3 — Headless Playwright Verification Suite.

Serves the static export `v2/out/` under the exact GitHub Pages subpath
`/motion-studio-web/v2/` on `127.0.0.1:3105` (shut down in `finally`) and verifies:
  1. /motion-studio-web/v2/ (Desktop 1440x900 & Mobile 390x844)
  2. /motion-studio-web/v2/components/ (Desktop 1440x900)
  3. /motion-studio-web/v2/templates/spatial-3d/ (Desktop 1440x900 & Mobile 390x844 + Whiteboard live edit)
  4. /motion-studio-web/v2/templates/infinite-portfolio/ (Desktop 1440x900 & Mobile 390x844 + Dossier)
  5. /motion-studio-web/v2/templates/interactive-pitch/ (Desktop 1440x900 & Mobile 390x844 + ARR preset)
"""

from __future__ import annotations

import functools
import http.server
import json
import mimetypes
import os
import posixpath
import sys
import threading
import time
import urllib.parse
from pathlib import Path
from typing import Any

from playwright.sync_api import Browser, BrowserContext, Page, sync_playwright

V2_DIR = Path("/home/antigravity/motion-studio-web/v2")
OUT_DIR = V2_DIR / "out"
SCREENSHOT_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "d4a2561b-65ee-4741-b809-fcfa1073fa5e/v2_screenshots"
)
HOST = "127.0.0.1"
PORT = 3105
BASE_PATH = "/motion-studio-web/v2"
BASE_URL = f"http://{HOST}:{PORT}{BASE_PATH}"

NEW_V3_PLUGINS = [
    "SpatialCamera3DStage",
    "InteractiveGlobe3D",
    "CinematicPreloader",
    "InfiniteDragCanvas",
    "ScrollExplodeViewer",
    "TactileSoundPad",
]

HYDRATION_PATTERNS = (
    "hydration",
    "did not match",
    "text content does not match",
    "there was an error while hydrating",
    "minified react error #418",
    "minified react error #423",
    "minified react error #425",
)

WEBGL_ERROR_PATTERNS = (
    "webgl",
    "shader",
    "gl_invalid",
    "could not compile",
    "program link",
    "context lost",
)


def log(msg: str) -> None:
    print(f"[verify_v3] {msg}", file=sys.stderr, flush=True)


class SubpathStaticHandler(http.server.BaseHTTPRequestHandler):
    """Serves `OUT_DIR` strictly under `/motion-studio-web/v2/...`."""

    out_dir: Path = OUT_DIR

    def log_message(self, format: str, *args: Any) -> None:
        # Keep stderr clean; only log errors if needed.
        pass

    def _resolve_path(self, raw_path: str) -> Path | None:
        parsed = urllib.parse.urlsplit(raw_path)
        req_path = urllib.parse.unquote(parsed.path)
        if req_path == BASE_PATH:
            rel = ""
        elif req_path.startswith(BASE_PATH + "/"):
            rel = req_path[len(BASE_PATH) + 1 :]
        else:
            return None

        # Prevent path traversal
        norm = posixpath.normpath("/" + rel).lstrip("/")
        if norm.startswith(".."):
            return None

        candidate = self.out_dir / norm if norm else self.out_dir
        if candidate.is_dir():
            index_file = candidate / "index.html"
            return index_file if index_file.is_file() else None
        if candidate.is_file():
            return candidate
        # Next.js static export sometimes links to /route without trailing slash
        html_candidate = candidate.with_suffix(".html")
        if html_candidate.is_file():
            return html_candidate
        dir_index = candidate / "index.html"
        if dir_index.is_file():
            return dir_index
        return None

    def do_HEAD(self) -> None:
        target = self._resolve_path(self.path)
        if target is None:
            self.send_error(404, f"Not found under {BASE_PATH}: {self.path}")
            return
        ctype, _ = mimetypes.guess_type(str(target))
        self.send_response(200)
        self.send_header("Content-Type", ctype or "application/octet-stream")
        self.send_header("Content-Length", str(target.stat().st_size))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()

    def do_GET(self) -> None:
        target = self._resolve_path(self.path)
        if target is None:
            self.send_error(404, f"Not found under {BASE_PATH}: {self.path}")
            return
        ctype, _ = mimetypes.guess_type(str(target))
        data = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", ctype or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)


class SubpathServer:
    def __init__(self) -> None:
        self.httpd = http.server.ThreadingHTTPServer((HOST, PORT), SubpathStaticHandler)
        self.httpd.daemon_threads = True
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)

    def start(self) -> None:
        self.thread.start()
        log(f"Serving {OUT_DIR} at {BASE_URL}/")

    def stop(self) -> None:
        self.httpd.shutdown()
        self.httpd.server_close()
        self.thread.join(timeout=3)
        log("Static server stopped.")


class ErrorCollector:
    def __init__(self, label: str) -> None:
        self.label = label
        self.console_errors: list[str] = []
        self.page_errors: list[str] = []
        self.hydration_errors: list[str] = []
        self.webgl_errors: list[str] = []
        self.http_errors: list[str] = []

    def attach(self, page: Page) -> None:
        def on_console(msg: Any) -> None:
            text = msg.text
            lower = text.lower()
            if any(p in lower for p in HYDRATION_PATTERNS):
                self.hydration_errors.append(f"[{self.label}] console.{msg.type}: {text}")
            if msg.type == "error":
                self.console_errors.append(f"[{self.label}] console.error: {text}")
                if any(p in lower for p in WEBGL_ERROR_PATTERNS):
                    self.webgl_errors.append(f"[{self.label}] console.error: {text}")
            elif msg.type == "warning" and any(
                p in lower for p in ("gl_invalid", "could not compile", "shader error")
            ):
                self.webgl_errors.append(f"[{self.label}] console.warning: {text}")

        def on_pageerror(err: Any) -> None:
            stack = getattr(err, "stack", None)
            text = f"{err}\n{stack}" if stack else str(err)
            lower = text.lower()
            if any(p in lower for p in HYDRATION_PATTERNS):
                self.hydration_errors.append(f"[{self.label}] pageerror: {text}")
            if any(p in lower for p in WEBGL_ERROR_PATTERNS):
                self.webgl_errors.append(f"[{self.label}] pageerror: {text}")
            self.page_errors.append(f"[{self.label}] pageerror: {text}")

        def on_response(resp: Any) -> None:
            if resp.status >= 400 and resp.url.startswith(f"http://{HOST}:{PORT}"):
                # Ignore favicon.ico 404 if browser requests root favicon
                if resp.url.endswith("/favicon.ico"):
                    return
                self.http_errors.append(f"[{self.label}] HTTP {resp.status}: {resp.url}")

        page.on("console", on_console)
        page.on("pageerror", on_pageerror)
        page.on("response", on_response)

    def all_errors(self) -> list[str]:
        return (
            self.console_errors
            + self.page_errors
            + self.hydration_errors
            + self.webgl_errors
            + self.http_errors
        )


def check_horizontal_overflow(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const doc = document.documentElement;
            const body = document.body;
            const sw = Math.max(doc.scrollWidth, body ? body.scrollWidth : 0);
            const cw = doc.clientWidth;
            return { scrollWidth: sw, clientWidth: cw, overflow: sw > cw + 1 };
        }"""
    )


def check_images(page: Page) -> dict[str, Any]:
    # Scroll briefly through page to trigger any lazy-loaded images
    page.evaluate(
        """async () => {
            const imgs = Array.from(document.querySelectorAll('img'));
            for (const img of imgs) {
                img.loading = 'eager';
                img.scrollIntoView({ behavior: 'instant', block: 'center' });
            }
            window.scrollTo(0, 0);
        }"""
    )
    page.wait_for_timeout(800)
    return page.evaluate(
        """() => {
            const imgs = Array.from(document.querySelectorAll('img'));
            const broken = [];
            for (const img of imgs) {
                if (!img.complete || img.naturalWidth === 0) {
                    broken.append ? null : broken.push({
                        src: img.getAttribute('src') || img.src,
                        alt: img.alt,
                        complete: img.complete,
                        naturalWidth: img.naturalWidth,
                    });
                }
            }
            return { total: imgs.length, broken };
        }"""
    )


def check_canvas_present(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const canvases = Array.from(document.querySelectorAll('canvas'));
            const details = canvases.map((c) => {
                const r = c.getBoundingClientRect();
                return {
                    width: c.width,
                    height: c.height,
                    rectW: Math.round(r.width),
                    rectH: Math.round(r.height),
                    visible: r.width > 0 && r.height > 0,
                };
            });
            return { count: canvases.length, live: details.filter(d => d.width > 0 && d.height > 0 && d.visible).length, details };
        }"""
    )


def check_no_fullscreen_blur_overlay(page: Page) -> list[dict[str, Any]]:
    return page.evaluate(
        """() => {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const offenders = [];
            for (const el of document.querySelectorAll('*')) {
                const style = window.getComputedStyle(el);
                if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.05) {
                    continue;
                }
                if (style.position !== 'fixed' && style.position !== 'absolute') continue;
                const rect = el.getBoundingClientRect();
                if (rect.width >= vw * 0.8 && rect.height >= vh * 0.8) {
                    const bf = style.backdropFilter || style.webkitBackdropFilter || '';
                    const hasBlur = bf && bf !== 'none' && bf.includes('blur');
                    const pe = style.pointerEvents;
                    // Check if it's a modal backdrop blocking the template
                    if (hasBlur) {
                        offenders.push({
                            tag: el.tagName,
                            className: String(el.className).slice(0, 160),
                            backdropFilter: bf,
                            pointerEvents: pe,
                            zIndex: style.zIndex,
                            width: Math.round(rect.width),
                            height: Math.round(rect.height),
                        });
                    }
                }
            }
            return offenders;
        }"""
    )


def new_context(browser: Browser, width: int, height: int) -> BrowserContext:
    ctx = browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=2 if width <= 430 else 1,
    )
    ctx.set_default_timeout(45000)
    return ctx


def take_screenshot(page: Page, path: Path) -> None:
    import base64

    cdp = page.context.new_cdp_session(page)
    try:
        res = cdp.send("Page.captureScreenshot", {"format": "png", "fromSurface": True})
        path.write_bytes(base64.b64decode(res["data"]))
    finally:
        cdp.detach()


def verify_home(browser: Browser) -> dict[str, Any]:
    log("1) Verifying /motion-studio-web/v2/ (Desktop & Mobile)...")
    res: dict[str, Any] = {}
    for mode, (w, h) in [("desktop", (1440, 900)), ("mobile", (390, 844))]:
        ctx = new_context(browser, w, h)
        page = ctx.new_page()
        errs = ErrorCollector(f"home-{mode}")
        errs.attach(page)

        page.goto(f"{BASE_URL}/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(1200)

        overflow = check_horizontal_overflow(page)
        imgs = check_images(page)

        counts = page.evaluate(
            """() => {
                const links = Array.from(document.querySelectorAll('a[href*="/templates/"]'));
                const slugs = new Set();
                for (const a of links) {
                    const m = a.getAttribute('href').match(/\\/templates\\/([^\\/?#]+)/);
                    if (m) slugs.add(m[1]);
                }
                const v3Slugs = ['spatial-3d', 'infinite-portfolio', 'interactive-pitch'];
                const classicSlugs = ['agency', 'saas', 'product-3d', 'editorial', 'architecture', 'cinematic', 'fashion', 'gallery'];
                const foundV3 = v3Slugs.filter(s => slugs.has(s));
                const foundClassic = classicSlugs.filter(s => slugs.has(s));
                const text = document.body.innerText;
                return {
                    allTemplateSlugs: Array.from(slugs),
                    v3Count: foundV3.length,
                    classicCount: foundClassic.length,
                    has22Copy: text.includes('22'),
                };
            }"""
        )

        # Count plugin teaser cards rendered by MOTION_COMPONENTS.map(...)
        plugin_teaser_count = page.evaluate(
            """() => {
                const anchors = Array.from(document.querySelectorAll('a[href*="/components/?id="], a[href*="/components?id="]'));
                return anchors.length;
            }"""
        )
        counts["pluginTeaserCount"] = plugin_teaser_count

        res[mode] = {
            "overflow": overflow,
            "images": imgs,
            "counts": counts,
            "errors": errs.all_errors(),
        }
        ctx.close()
    return res


def verify_components_lab(browser: Browser) -> dict[str, Any]:
    log("2) Verifying /motion-studio-web/v2/components/ (Desktop)...")
    ctx = new_context(browser, 1440, 900)
    page = ctx.new_page()
    errs = ErrorCollector("components")
    errs.attach(page)

    page.goto(f"{BASE_URL}/components/", wait_until="networkidle", timeout=30000)
    page.wait_for_timeout(1200)

    # Count sidebar items (buttons inside aside)
    sidebar_count = page.evaluate(
        """() => {
            const aside = document.querySelector('aside');
            if (!aside) return 0;
            return aside.querySelectorAll('button').length;
        }"""
    )

    clicked_plugins: list[str] = []
    missing_plugins: list[str] = []

    for plugin_name in NEW_V3_PLUGINS:
        btn = page.locator("aside button", has_text=plugin_name).first
        if btn.count() == 0:
            missing_plugins.append(plugin_name)
            continue
        btn.scroll_into_view_if_needed()
        btn.click()
        page.wait_for_timeout(700)
        clicked_plugins.append(plugin_name)

    # Select SilkWaveShader and click 「✨ 应用到模板白板 →」
    silk_btn = page.locator("aside button", has_text="SilkWaveShader").first
    assert silk_btn.count() > 0, "SilkWaveShader button not found in sidebar"
    silk_btn.scroll_into_view_if_needed()
    silk_btn.click()
    page.wait_for_timeout(700)

    apply_btn = page.locator("button", has_text="应用到模板白板").first
    assert apply_btn.count() > 0, "Apply to template whiteboard button not found"
    apply_btn.click()

    # Wait for navigation to /motion-studio-web/v2/templates/spatial-3d/
    page.wait_for_url("**/templates/spatial-3d**", timeout=15000)
    # Wait for WhiteboardProvider hydration to consume pending lab plugin, enter edit mode, and show toast
    try:
        page.wait_for_selector("text=选背景画布", timeout=15000)
    except Exception:
        pass
    page.wait_for_timeout(400)

    nav_url = page.url
    # Check edit mode active & toast shown & stage plugin applied
    post_nav_state = page.evaluate(
        """() => {
            const text = document.body.innerText;
            return {
                hasEditPill: text.includes('选背景画布') || text.includes('正在编辑') || text.includes('退出编辑'),
                hasToastText: text.includes('已应用动效插件') || text.includes('已从组件库') || text.includes('已挂载') || text.includes('silk-wave-shader'),
                hasSilkStage: text.includes('SILK-WAVE-SHADER') || text.includes('silk-wave-shader'),
            };
        }"""
    )

    res = {
        "sidebarCount": sidebar_count,
        "clickedPlugins": clicked_plugins,
        "missingPlugins": missing_plugins,
        "navUrl": nav_url,
        "postNavState": post_nav_state,
        "errors": errs.all_errors(),
    }
    ctx.close()
    return res


def verify_spatial3d(browser: Browser) -> dict[str, Any]:
    log("3) Verifying /motion-studio-web/v2/templates/spatial-3d/ (Desktop, Mobile & Whiteboard Edit)...")
    res: dict[str, Any] = {}

    # Desktop
    ctx = new_context(browser, 1440, 900)
    page = ctx.new_page()
    errs = ErrorCollector("spatial3d-desktop")
    errs.attach(page)

    log("  3a) Loading spatial-3d desktop...")
    page.goto(f"{BASE_URL}/templates/spatial-3d/", wait_until="load", timeout=25000)
    # Wait for preloader to lift (preloader runs ~1.8-2.4s)
    page.wait_for_timeout(3200)
    log("  3b) Checking overflow/canvas/images on spatial-3d desktop...")

    overflow_d = check_horizontal_overflow(page)
    canvas_d = check_canvas_present(page)
    imgs_d = check_images(page)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(400)
    log("  3c) Taking v3-spatial3d-desktop.png...")
    take_screenshot(page, SCREENSHOT_DIR / "v3-spatial3d-desktop.png")

    # Enter Whiteboard edit mode
    log("  3d) Entering Whiteboard edit mode...")
    edit_btn = page.locator("button", has_text="编辑白板").first
    if edit_btn.count() > 0:
        edit_btn.click()
        page.wait_for_timeout(600)

    blur_overlays = check_no_fullscreen_blur_overlay(page)

    # Click 选背景画布 and swap to 流体极光 (aurora-fluid-shader)
    log("  3e) Clicking 选背景画布 -> 流体极光...")
    bg_slot_btn = page.locator("button", has_text="选背景画布").first
    if bg_slot_btn.count() == 0:
        bg_slot_btn = page.locator("button", has_text="背景画布").first
    assert bg_slot_btn.count() > 0, "Could not find 选背景画布 button"
    bg_slot_btn.click()
    page.wait_for_timeout(400)

    aurora_btn = page.locator("button", has_text="流体极光").first
    assert aurora_btn.count() > 0, "Could not find 流体极光 button in stage plugin picker"
    aurora_btn.click(timeout=60000)
    page.wait_for_timeout(800)

    # Click 选主标题 (or 主标题 tab inside open inspector) and live-edit title text
    log("  3f) Clicking 主标题 and live-editing title...")
    headline_btn = page.locator("button", has_text="主标题").first
    assert headline_btn.count() > 0, "Could not find 主标题 button"
    headline_btn.click()
    page.wait_for_timeout(400)

    edited_title = "V3 活体白板 · 实时热替换验证"
    input_el = page.locator("input[type='text'], textarea").first
    assert input_el.count() > 0, "Could not find headline text input in FloatingInspector"
    input_el.fill(edited_title)
    page.wait_for_timeout(700)

    title_applied = page.evaluate(
        "(t) => document.body.innerText.includes(t)", edited_title
    )
    blur_overlays_after = check_no_fullscreen_blur_overlay(page)

    log("  3g) Taking v3-whiteboard-edit-desktop.png...")
    take_screenshot(page, SCREENSHOT_DIR / "v3-whiteboard-edit-desktop.png")

    res["desktop"] = {
        "overflow": overflow_d,
        "canvas": canvas_d,
        "images": imgs_d,
        "blurOverlays": blur_overlays + blur_overlays_after,
        "titleApplied": title_applied,
        "errors": errs.all_errors(),
    }
    ctx.close()

    # Mobile
    log("  3h) Loading spatial-3d mobile...")
    ctx_m = new_context(browser, 390, 844)
    page_m = ctx_m.new_page()
    errs_m = ErrorCollector("spatial3d-mobile")
    errs_m.attach(page_m)

    page_m.goto(f"{BASE_URL}/templates/spatial-3d/", wait_until="load", timeout=25000)
    page_m.wait_for_timeout(3200)

    overflow_m = check_horizontal_overflow(page_m)
    canvas_m = check_canvas_present(page_m)
    page_m.evaluate("window.scrollTo(0, 0)")
    page_m.wait_for_timeout(400)
    log("  3i) Taking v3-spatial3d-mobile.png...")
    take_screenshot(page_m, SCREENSHOT_DIR / "v3-spatial3d-mobile.png")

    res["mobile"] = {
        "overflow": overflow_m,
        "canvas": canvas_m,
        "errors": errs_m.all_errors(),
    }
    ctx_m.close()
    return res


def verify_infinite_portfolio(browser: Browser) -> dict[str, Any]:
    log("4) Verifying /motion-studio-web/v2/templates/infinite-portfolio/ (Desktop & Mobile)...")
    res: dict[str, Any] = {}

    for mode, (w, h) in [("desktop", (1440, 900)), ("mobile", (390, 844))]:
        ctx = new_context(browser, w, h)
        page = ctx.new_page()
        errs = ErrorCollector(f"infinite-{mode}")
        errs.attach(page)

        page.goto(
            f"{BASE_URL}/templates/infinite-portfolio/",
            wait_until="load",
            timeout=25000,
        )
        page.wait_for_timeout(1500)

        overflow = check_horizontal_overflow(page)
        imgs = check_images(page)

        dossier_opened = False
        if mode == "desktop":
            dossier_btn = page.locator("button", has_text="展开互动简历档案").first
            assert dossier_btn.count() > 0, "Could not find 展开互动简历档案 button"
            dossier_btn.click()
            page.wait_for_timeout(700)
            dossier_opened = page.evaluate(
                """() => {
                    const text = document.body.innerText;
                    return text.includes('履历时间轴') || text.includes('CAREER TIMELINE');
                }"""
            )
            take_screenshot(page, SCREENSHOT_DIR / "v3-infinite-desktop.png")

        res[mode] = {
            "overflow": overflow,
            "images": imgs,
            "dossierOpened": dossier_opened if mode == "desktop" else None,
            "errors": errs.all_errors(),
        }
        ctx.close()
    return res


def verify_interactive_pitch(browser: Browser) -> dict[str, Any]:
    log("5) Verifying /motion-studio-web/v2/templates/interactive-pitch/ (Desktop & Mobile)...")
    res: dict[str, Any] = {}

    for mode, (w, h) in [("desktop", (1440, 900)), ("mobile", (390, 844))]:
        ctx = new_context(browser, w, h)
        page = ctx.new_page()
        errs = ErrorCollector(f"pitch-{mode}")
        errs.attach(page)

        page.goto(
            f"{BASE_URL}/templates/interactive-pitch/",
            wait_until="load",
            timeout=25000,
        )
        page.wait_for_timeout(1500)

        overflow = check_horizontal_overflow(page)
        canvas = check_canvas_present(page)
        imgs = check_images(page)

        arr_changed = False
        if mode == "desktop":
            preset_btn = page.locator("button", has_text="保守情景").first
            assert preset_btn.count() > 0, "Could not find 保守情景 ARR preset button"
            preset_btn.scroll_into_view_if_needed()
            page.wait_for_timeout(400)
            before_text = page.evaluate("() => document.body.innerText")
            preset_btn.click()
            page.wait_for_timeout(500)
            after_text = page.evaluate("() => document.body.innerText")
            arr_changed = before_text != after_text
            globe_canvas = page.locator("canvas").first
            if globe_canvas.count() > 0:
                globe_canvas.scroll_into_view_if_needed()
                page.wait_for_timeout(600)
            take_screenshot(page, SCREENSHOT_DIR / "v3-pitch-desktop.png")

        res[mode] = {
            "overflow": overflow,
            "canvas": canvas,
            "images": imgs,
            "arrChanged": arr_changed if mode == "desktop" else None,
            "errors": errs.all_errors(),
        }
        ctx.close()
    return res


def main() -> int:
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    if not OUT_DIR.is_dir():
        log(f"ERROR: Static export directory not found: {OUT_DIR}")
        return 1

    server = SubpathServer()
    server.start()
    report: dict[str, Any] = {}
    failures: list[str] = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-unsafe-swiftshader",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                ],
            )
            try:
                report["home"] = verify_home(browser)
                report["components"] = verify_components_lab(browser)
                report["spatial3d"] = verify_spatial3d(browser)
                report["infinite_portfolio"] = verify_infinite_portfolio(browser)
                report["interactive_pitch"] = verify_interactive_pitch(browser)
            finally:
                browser.close()
    finally:
        server.stop()

    # Evaluate assertions
    # 1. Home
    for mode in ("desktop", "mobile"):
        h = report["home"][mode]
        if h["errors"]:
            failures.append(f"home.{mode} errors: {h['errors']}")
        if h["overflow"]["overflow"]:
            failures.append(f"home.{mode} horizontal overflow: {h['overflow']}")
        if h["images"]["broken"]:
            failures.append(f"home.{mode} broken images: {h['images']['broken']}")
        if h["counts"]["v3Count"] != 3:
            failures.append(f"home.{mode} expected 3 V3 templates, got {h['counts']['v3Count']}")
        if h["counts"]["classicCount"] != 8:
            failures.append(f"home.{mode} expected 8 classic templates, got {h['counts']['classicCount']}")
        if h["counts"]["pluginTeaserCount"] < 22:
            failures.append(f"home.{mode} expected 22 plugins, got {h['counts']['pluginTeaserCount']}")

    # 2. Components Lab
    c = report["components"]
    if c["errors"]:
        failures.append(f"components errors: {c['errors']}")
    if c["sidebarCount"] != 22:
        failures.append(f"components expected 22 sidebar items, got {c['sidebarCount']}")
    if c["missingPlugins"]:
        failures.append(f"components missing new plugins: {c['missingPlugins']}")
    if "/templates/spatial-3d" not in c["navUrl"]:
        failures.append(f"components apply did not navigate to spatial-3d: {c['navUrl']}")
    if not c["postNavState"]["hasEditPill"]:
        failures.append(f"components apply did not activate edit mode: {c['postNavState']}")
    if not c["postNavState"]["hasToastText"]:
        failures.append(f"components apply did not show toast: {c['postNavState']}")

    # 3. Spatial 3D
    s_d = report["spatial3d"]["desktop"]
    if s_d["errors"]:
        failures.append(f"spatial3d.desktop errors: {s_d['errors']}")
    if s_d["overflow"]["overflow"]:
        failures.append(f"spatial3d.desktop overflow: {s_d['overflow']}")
    if s_d["canvas"]["live"] < 1:
        failures.append(f"spatial3d.desktop no live canvas: {s_d['canvas']}")
    if s_d["images"]["broken"]:
        failures.append(f"spatial3d.desktop broken images: {s_d['images']['broken']}")
    if s_d["blurOverlays"]:
        failures.append(f"spatial3d.desktop fullscreen blur overlay found: {s_d['blurOverlays']}")
    if not s_d["titleApplied"]:
        failures.append("spatial3d.desktop live title edit did not update DOM")

    s_m = report["spatial3d"]["mobile"]
    if s_m["errors"]:
        failures.append(f"spatial3d.mobile errors: {s_m['errors']}")
    if s_m["overflow"]["overflow"]:
        failures.append(f"spatial3d.mobile overflow: {s_m['overflow']}")
    if s_m["canvas"]["live"] < 1:
        failures.append(f"spatial3d.mobile no live canvas: {s_m['canvas']}")

    # 4. Infinite Portfolio
    for mode in ("desktop", "mobile"):
        inf = report["infinite_portfolio"][mode]
        if inf["errors"]:
            failures.append(f"infinite.{mode} errors: {inf['errors']}")
        if inf["overflow"]["overflow"]:
            failures.append(f"infinite.{mode} overflow: {inf['overflow']}")
        if inf["images"]["broken"]:
            failures.append(f"infinite.{mode} broken images: {inf['images']['broken']}")
    if not report["infinite_portfolio"]["desktop"]["dossierOpened"]:
        failures.append("infinite.desktop resume dossier did not open")

    # 5. Interactive Pitch
    for mode in ("desktop", "mobile"):
        pt = report["interactive_pitch"][mode]
        if pt["errors"]:
            failures.append(f"pitch.{mode} errors: {pt['errors']}")
        if pt["overflow"]["overflow"]:
            failures.append(f"pitch.{mode} overflow: {pt['overflow']}")
        if pt["canvas"]["live"] < 1:
            failures.append(f"pitch.{mode} no live 3D globe canvas: {pt['canvas']}")
        if pt["images"]["broken"]:
            failures.append(f"pitch.{mode} broken images: {pt['images']['broken']}")
    if not report["interactive_pitch"]["desktop"]["arrChanged"]:
        failures.append("pitch.desktop ARR scenario preset interaction did not change output")

    print(json.dumps({"report": report, "failures": failures}, ensure_ascii=False, indent=2))
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
