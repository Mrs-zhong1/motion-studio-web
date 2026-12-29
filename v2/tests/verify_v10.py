#!/usr/bin/env python3
"""
Motion Studio V10 — Comprehensive Headless Playwright QA & Visual Verification Suite.

Serves `v2/out/` under `/motion-studio-web/v2/` on `http://127.0.0.1:3114`
(lightweight threaded Python HTTP server cleanly shut down in `finally`) and runs:
  1. Test 1 — P0 Official Template Data Isolation (unsaved discard + save isolation)
  2. Test 2 — Header Non-Collision (11 routes) & 0ms Load (5 routes, no blocking preloader)
  3. Test 3 — Globe Storyteller Zero-Overlap + 30-City Real Search + Custom Coords
  4. Test 4 — 灵感广场 (/community/) Zero Jargon + 4 Real Covers + Live Preview + Remix
  5. Test 5 — Motion Lab 36 Components + 3-Way Apply Modal + Blank Canvas
  6. Test 6 — Homepage 20 Pixel-Faithful Covers + Switcher Cleanup + Mobile 390px
  7. Global Assert — ZERO uncaught pageerror and ZERO console.error across the entire run
"""

from __future__ import annotations

import http.server
import json
import mimetypes
import posixpath
import re
import sys
import threading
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
PORT = 3114
BASE_PATH = "/motion-studio-web/v2"
BASE_URL = f"http://{HOST}:{PORT}{BASE_PATH}"

FORBIDDEN_HOME_BRANDS = [
    "豆包",
    "WorkBuddy",
    "DeepSeek",
    "Kimi",
    "Cursor",
    "Trae",
    "Claude",
    "ReactBits",
    "MotionSites",
    "Unicorn",
    "Jitter",
    "Framer",
    "创作者广场",
]

FORBIDDEN_COMMUNITY_JARGON = [
    "创作者广场",
    "安全沙箱",
    "沙箱预览",
    "白板工程",
    "独立 HTML",
    "许可协议",
    "允许白板二创",
    "CC-BY",
]

RETIRED_SLUGS = [
    "spatial-3d",
    "infinite-portfolio",
    "interactive-pitch",
]

OFFICIAL_20_SLUGS = [
    # 12 Immersive Flagships
    "liquid-ink-reveal",
    "scrollytelling-reel",
    "globe-storyteller",
    "gravity-playground",
    "web-os-studio",
    "scroll-explode",
    "cinema-stage",
    "particle-morph",
    "morph-studio-3d",
    "creator-persona",
    "prism-optics",
    "depth-tunnel",
    # 8 Classic Industry Flagships
    "agency",
    "saas",
    "product-3d",
    "editorial",
    "architecture",
    "cinematic",
    "fashion",
    "gallery",
]

HEADER_CHECK_ROUTES = [
    "scroll-explode",
    "agency",
    "cinematic",
    "fashion",
    "gallery",
    "globe-storyteller",
    "morph-studio-3d",
    "architecture",
    "saas",
    "editorial",
    "product-3d",
]

ZERO_MS_LOAD_ROUTES = [
    "cinema-stage",
    "creator-persona",
    "particle-morph",
    "prism-optics",
    "web-os-studio",
]

WEBGL_ERROR_PATTERNS = (
    "webgl",
    "shader",
    "gl_invalid",
    "could not compile",
    "program link",
    "context lost",
)


def log(msg: str) -> None:
    print(f"[verify_v10] {msg}", file=sys.stderr, flush=True)


class SubpathStaticHandler(http.server.BaseHTTPRequestHandler):
    """Serves `OUT_DIR` strictly under `/motion-studio-web/v2/...`."""

    out_dir: Path = OUT_DIR

    def log_message(self, format: str, *args: Any) -> None:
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

        norm = posixpath.normpath("/" + rel).lstrip("/")
        if norm.startswith(".."):
            return None

        candidate = self.out_dir / norm if norm else self.out_dir
        if candidate.is_dir():
            index_file = candidate / "index.html"
            return index_file if index_file.is_file() else None
        if candidate.is_file():
            return candidate
        html_candidate = candidate.with_suffix(".html")
        if html_candidate.is_file():
            return html_candidate
        return None

    def _serve(self, head_only: bool = False) -> None:
        resolved = self._resolve_path(self.path)
        if resolved is None:
            self.send_response(404)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            if not head_only:
                self.wfile.write(b"404 Not Found")
            return

        ctype, _ = mimetypes.guess_type(str(resolved))
        if not ctype:
            ctype = "application/octet-stream"
        data = resolved.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if not head_only:
            self.wfile.write(data)

    def do_GET(self) -> None:
        self._serve(head_only=False)

    def do_HEAD(self) -> None:
        self._serve(head_only=True)


class ReusableThreadingHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


class GlobalErrorRegistry:
    def __init__(self) -> None:
        self.console_errors: list[dict[str, str]] = []
        self.page_errors: list[dict[str, str]] = []

    def record_console_error(self, scope: str, url: str, text: str) -> None:
        self.console_errors.append({"scope": scope, "url": url, "text": text})

    def record_page_error(self, scope: str, url: str, text: str) -> None:
        self.page_errors.append({"scope": scope, "url": url, "text": text})

    def summary(self) -> dict[str, Any]:
        return {
            "console_error_count": len(self.console_errors),
            "page_error_count": len(self.page_errors),
            "console_errors": list(self.console_errors),
            "page_errors": list(self.page_errors),
            "passed": len(self.console_errors) == 0 and len(self.page_errors) == 0,
        }


class ErrorCollector:
    def __init__(self, page: Page, scope: str, global_reg: GlobalErrorRegistry) -> None:
        self.page = page
        self.scope = scope
        self.global_reg = global_reg
        self.console_errors: list[str] = []
        self.page_errors: list[str] = []
        self.webgl_errors: list[str] = []
        self.http_errors: list[dict[str, Any]] = []
        self.request_failures: list[str] = []

        page.on("console", self._on_console)
        page.on("pageerror", self._on_pageerror)
        page.on("response", self._on_response)
        page.on("requestfailed", self._on_requestfailed)

    def _on_console(self, msg: Any) -> None:
        text = msg.text
        lower = text.lower()
        if msg.type == "error":
            self.console_errors.append(text)
            self.global_reg.record_console_error(self.scope, self.page.url, text)
        if any(pat in lower for pat in WEBGL_ERROR_PATTERNS) and msg.type in (
            "error",
            "warning",
        ):
            self.webgl_errors.append(f"[{msg.type}] {text}")

    def _on_pageerror(self, exc: Exception) -> None:
        txt = str(exc)
        self.page_errors.append(txt)
        self.global_reg.record_page_error(self.scope, self.page.url, txt)

    def _on_response(self, resp: Any) -> None:
        if resp.status >= 400:
            self.http_errors.append({"status": resp.status, "url": resp.url})

    def _on_requestfailed(self, req: Any) -> None:
        failure = req.failure or "unknown"
        if "ERR_ABORTED" in str(failure):
            return
        self.request_failures.append(f"{req.url} ({failure})")

    def summary(self) -> dict[str, Any]:
        return {
            "console_errors": list(self.console_errors),
            "page_errors": list(self.page_errors),
            "webgl_errors": list(self.webgl_errors),
            "http_errors": list(self.http_errors),
            "request_failures": list(self.request_failures),
            "total_critical": len(self.console_errors) + len(self.page_errors),
            "total_all": (
                len(self.console_errors)
                + len(self.page_errors)
                + len(self.webgl_errors)
                + len(self.http_errors)
                + len(self.request_failures)
            ),
        }


def edit_gravity_headline(page: Page, new_text: str) -> str:
    """
    Edits the gravity-playground hero headline in edit mode via either:
      1) Double-clicking `[data-inline-field="heroTitle"]` -> inline contentEditable
      2) Clicking `[data-inline-field="heroTitle"]` (or its h1) -> StudioRightInspector textarea
    Returns the editing method used.
    """
    slot = page.locator('[data-inline-field="heroTitle"]').first
    slot.wait_for(state="visible", timeout=8000)

    # Attempt 1: Double-click the EditableSlot to open inline contentEditable textbox
    slot.dblclick(force=True)
    page.wait_for_timeout(300)
    inline_box = slot.locator('[contenteditable="true"][role="textbox"]')
    if inline_box.count() > 0 and inline_box.first.is_visible():
        inline_box.first.click()
        page.keyboard.press("Control+A")
        page.keyboard.press("Backspace")
        page.keyboard.insert_text(new_text)
        page.wait_for_timeout(150)
        page.keyboard.press("Enter")
        page.wait_for_timeout(350)
        if new_text in (slot.inner_text() or ""):
            return "editable-slot-inline"

    # Attempt 2: Click headline to select in UniversalCanvasOverlay & edit in StudioRightInspector textarea
    h1 = slot.locator("h1").first
    if h1.count() > 0:
        h1.click(force=True)
    else:
        slot.click(force=True)
    page.wait_for_timeout(350)

    inspector = page.locator('aside[aria-label="右侧属性与动效面板"]')
    textarea = inspector.locator("textarea").first
    if textarea.count() > 0 and textarea.is_visible():
        textarea.fill(new_text)
        textarea.blur()
        page.wait_for_timeout(350)
        return "studio-right-inspector"

    # Attempt 3: Double-click h1 directly for UniversalCanvasOverlay contentEditable
    if h1.count() > 0:
        h1.dblclick(force=True)
        page.wait_for_timeout(300)
        page.keyboard.press("Control+A")
        page.keyboard.insert_text(new_text)
        page.keyboard.press("Enter")
        page.wait_for_timeout(350)
        return "universal-overlay-dblclick"

    return "failed"


def test_1_data_isolation(
    shared_context: BrowserContext,
    global_reg: GlobalErrorRegistry,
    report: dict[str, Any],
) -> None:
    log("Test 1: P0 Official Template Data Isolation")
    page = shared_context.new_page()
    errors = ErrorCollector(page, "test_1_data_isolation", global_reg)
    failures: list[str] = []
    details: dict[str, Any] = {}

    # Accept native beforeunload dialogs if triggered
    page.on("dialog", lambda d: d.accept())

    ORIGINAL_TITLE = "打破秩序，让灵感自由坠落"
    TEMP_TITLE = "测试临时修改标题_V10"
    SAVED_TITLE = "我的专属保存副本_V10"

    try:
        # Step A: Open edit mode & verify initial headline
        edit_url = f"{BASE_URL}/templates/gravity-playground/?edit=1"
        page.goto(edit_url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(700)

        initial_text = page.locator("body").inner_text()
        details["initial_contains_original"] = ORIGINAL_TITLE in initial_text
        if ORIGINAL_TITLE not in initial_text:
            failures.append(
                f"Initial /templates/gravity-playground/?edit=1 missing expected headline '{ORIGINAL_TITLE}'"
            )

        # Step B: Edit headline WITHOUT saving
        method_temp = edit_gravity_headline(page, TEMP_TITLE)
        details["temp_edit_method"] = method_temp
        page.wait_for_timeout(350)

        after_temp_text = page.locator("body").inner_text()
        details["dom_updated_to_temp"] = TEMP_TITLE in after_temp_text
        if TEMP_TITLE not in after_temp_text:
            failures.append(
                f"DOM did not update to '{TEMP_TITLE}' after editing (method={method_temp})"
            )

        # Step C: Navigate away to `/` WITHOUT saving (dismissing unsaved modal if shown)
        home_link = page.locator('header[data-wb-chrome="true"] a[aria-label="返回首页"]').first
        navigated_via_ui = False
        if home_link.count() > 0 and home_link.is_visible():
            home_link.click()
            page.wait_for_timeout(450)
            discard_btn = page.locator('[data-testid="modal-discard-and-leave"]')
            if discard_btn.count() > 0 and discard_btn.is_visible():
                details["unsaved_modal_shown"] = True
                discard_btn.click()
                page.wait_for_load_state("networkidle", timeout=15000)
                page.wait_for_timeout(400)
                navigated_via_ui = True
            else:
                details["unsaved_modal_shown"] = False
        if not navigated_via_ui or "/templates/" in page.url:
            page.goto(f"{BASE_URL}/", wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(400)
        details["after_discard_url"] = page.url

        # Step D: Open clean official template URL (no ?project=) -> must be pristine
        clean_url = f"{BASE_URL}/templates/gravity-playground/"
        page.goto(clean_url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(700)

        pristine_text_1 = page.locator("body").inner_text()
        details["after_unsaved_pristine"] = (
            ORIGINAL_TITLE in pristine_text_1 and TEMP_TITLE not in pristine_text_1
        )
        if ORIGINAL_TITLE not in pristine_text_1 or TEMP_TITLE in pristine_text_1:
            failures.append(
                f"Official template polluted after unsaved edit! has_original={ORIGINAL_TITLE in pristine_text_1}, has_temp={TEMP_TITLE in pristine_text_1}"
            )

        # Step E: Open edit mode again, edit to SAVED_TITLE, click Save, wait for project= in URL
        page.goto(edit_url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(700)

        method_saved = edit_gravity_headline(page, SAVED_TITLE)
        details["saved_edit_method"] = method_saved
        page.wait_for_timeout(350)

        if SAVED_TITLE not in page.locator("body").inner_text():
            failures.append(
                f"DOM did not update to '{SAVED_TITLE}' before saving (method={method_saved})"
            )

        save_btn = page.locator('[data-testid="whiteboard-save-btn"]')
        if save_btn.count() == 0:
            save_btn = page.locator('header[data-wb-chrome="true"] button', has_text="保存").first
        save_btn.wait_for(state="visible", timeout=5000)
        save_btn.click()

        # Wait up to 8s for URL to include `project=`
        saved_url = ""
        for _ in range(40):
            if "project=" in page.url:
                saved_url = page.url
                break
            page.wait_for_timeout(200)

        details["saved_url"] = saved_url
        if "project=" not in saved_url:
            failures.append(
                f"Clicking Save did not update URL with 'project=' param; current URL={page.url}"
            )

        # Give IndexedDB persistence a brief moment to settle
        page.wait_for_timeout(500)

        # Step F: Reopen clean official URL -> STILL pristine
        page.goto(clean_url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(700)

        pristine_text_2 = page.locator("body").inner_text()
        details["after_save_official_still_pristine"] = (
            ORIGINAL_TITLE in pristine_text_2 and SAVED_TITLE not in pristine_text_2
        )
        if ORIGINAL_TITLE not in pristine_text_2 or SAVED_TITLE in pristine_text_2:
            failures.append(
                f"Official template polluted after saving personal copy! has_original={ORIGINAL_TITLE in pristine_text_2}, has_saved={SAVED_TITLE in pristine_text_2}"
            )

        # Step G: Reopen saved_url -> MUST retain SAVED_TITLE
        if saved_url:
            page.goto(saved_url, wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(800)
            reopened_text = page.locator("body").inner_text()
            details["saved_copy_retains_title"] = SAVED_TITLE in reopened_text
            if SAVED_TITLE not in reopened_text:
                failures.append(
                    f"Reopening saved_url ({saved_url}) lost saved headline '{SAVED_TITLE}'!"
                )
        else:
            details["saved_copy_retains_title"] = False

        err_summary = errors.summary()
        if err_summary["total_critical"] > 0:
            failures.append(f"Runtime errors in Test 1: {err_summary}")

        report["checks"]["test_1_data_isolation"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "details": details,
            "errors": err_summary,
        }
    finally:
        page.close()


def test_2_headers_and_0ms_load(
    browser: Browser,
    global_reg: GlobalErrorRegistry,
    report: dict[str, Any],
) -> None:
    log("Test 2: Header Non-Collision (11 routes) & 0ms Load (5 routes)")
    failures: list[str] = []
    header_results: dict[str, Any] = {}
    zero_ms_results: dict[str, Any] = {}

    context = browser.new_context(viewport={"width": 1440, "height": 900})
    try:
        # Part A: Header Non-Collision across 11 routes
        for slug in HEADER_CHECK_ROUTES:
            page = context.new_page()
            errors = ErrorCollector(page, f"test_2_header_{slug}", global_reg)
            try:
                url = f"{BASE_URL}/templates/{slug}/"
                page.goto(url, wait_until="networkidle", timeout=30000)
                page.wait_for_timeout(600)

                headers = page.evaluate(
                    """() => {
                        const els = Array.from(document.querySelectorAll('header'));
                        const results = [];
                        for (const el of els) {
                            if (el.matches('[data-wb-chrome="true"]') || el.closest('[data-wb-chrome="true"]')) {
                                continue;
                            }
                            const style = getComputedStyle(el);
                            const r = el.getBoundingClientRect();
                            const visible =
                                style.display !== 'none' &&
                                style.visibility !== 'hidden' &&
                                parseFloat(style.opacity) > 0.05 &&
                                r.width > 10 &&
                                r.height > 10;
                            if (!visible) continue;
                            results.push({
                                top: Math.round(r.top * 10) / 10,
                                bottom: Math.round(r.bottom * 10) / 10,
                                height: Math.round(r.height * 10) / 10,
                                position: style.position,
                                textSnippet: (el.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 80)
                            });
                        }
                        return results;
                    }"""
                )

                colliding = [h for h in headers if h["top"] < 44]
                err_summary = errors.summary()
                header_results[slug] = {
                    "visible_headers": headers,
                    "colliding": colliding,
                    "passed": len(colliding) == 0 and err_summary["total_critical"] == 0,
                    "errors": err_summary,
                }
                if colliding:
                    failures.append(
                        f"Header collision on '{slug}': {colliding} (expected rect.top >= 44)"
                    )
                if err_summary["total_critical"] > 0:
                    failures.append(f"Runtime errors on '{slug}': {err_summary}")
            finally:
                page.close()

        # Part B: 0ms Load across 5 routes (check at t=300ms after load)
        for slug in ZERO_MS_LOAD_ROUTES:
            page = context.new_page()
            errors = ErrorCollector(page, f"test_2_0ms_{slug}", global_reg)
            try:
                url = f"{BASE_URL}/templates/{slug}/"
                page.goto(url, wait_until="domcontentloaded", timeout=30000)
                page.wait_for_timeout(300)

                probe = page.evaluate(
                    """() => {
                        const vw = window.innerWidth;
                        const vh = window.innerHeight;

                        // Check for any blocking fullscreen preloader curtain
                        const allFixed = Array.from(document.querySelectorAll('div, section, aside'));
                        const curtains = [];
                        for (const el of allFixed) {
                            if (el.matches('[data-wb-chrome="true"]') || el.closest('[data-wb-chrome="true"]')) {
                                continue;
                            }
                            const style = getComputedStyle(el);
                            if (style.position !== 'fixed') continue;
                            if (style.display === 'none' || style.visibility === 'hidden') continue;
                            const opacity = parseFloat(style.opacity || '1');
                            if (opacity < 0.25) continue;
                            const r = el.getBoundingClientRect();
                            const coversViewport = r.width >= vw * 0.9 && r.height >= vh * 0.85;
                            const z = parseInt(style.zIndex || '0', 10) || 0;
                            if (!coversViewport || z < 30) continue;
                            // Ignore background canvases / pointer-events-none backdrops
                            if (style.pointerEvents === 'none' && !/\\d{1,3}%|加载|loading/i.test(el.innerText || '')) continue;
                            const bg = style.backgroundColor || '';
                            const hasOpaqueBg = bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent';
                            const txt = (el.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 100);
                            const looksLikePreloader =
                                /\\d{1,3}%|正在加载|加载中|loading/i.test(txt) ||
                                (hasOpaqueBg && z >= 50 && el.querySelectorAll('h1, article, main').length === 0);
                            if (looksLikePreloader) {
                                curtains.push({
                                    tag: el.tagName,
                                    zIndex: z,
                                    opacity,
                                    rect: { w: Math.round(r.width), h: Math.round(r.height) },
                                    text: txt,
                                    className: typeof el.className === 'string' ? el.className.slice(0, 100) : ''
                                });
                            }
                        }

                        // Find main heading or primary visible content outside WhiteboardTopBar
                        const candidates = Array.from(document.querySelectorAll('h1, h2, article, main'));
                        let visibleMain = null;
                        for (const el of candidates) {
                            if (el.closest('[data-wb-chrome="true"]')) continue;
                            const style = getComputedStyle(el);
                            const r = el.getBoundingClientRect();
                            const txt = (el.innerText || '').trim();
                            if (
                                style.display !== 'none' &&
                                style.visibility !== 'hidden' &&
                                parseFloat(style.opacity || '1') > 0.1 &&
                                r.width > 30 &&
                                r.height > 12 &&
                                txt.length >= 2 &&
                                r.bottom > 48 &&
                                r.top < vh
                            ) {
                                visibleMain = {
                                    tag: el.tagName,
                                    opacity: parseFloat(style.opacity || '1'),
                                    top: Math.round(r.top),
                                    text: txt.replace(/\\s+/g, ' ').slice(0, 80)
                                };
                                break;
                            }
                        }

                        return { curtains, visibleMain };
                    }"""
                )

                # Wait briefly to catch any async console errors during hydration
                page.wait_for_timeout(400)
                err_summary = errors.summary()

                passed_route = (
                    len(probe["curtains"]) == 0
                    and probe["visibleMain"] is not None
                    and err_summary["total_critical"] == 0
                )
                zero_ms_results[slug] = {
                    "passed": passed_route,
                    "curtains": probe["curtains"],
                    "visible_main": probe["visibleMain"],
                    "errors": err_summary,
                }
                if probe["curtains"]:
                    failures.append(
                        f"Blocking preloader curtain detected at t=300ms on '{slug}': {probe['curtains']}"
                    )
                if not probe["visibleMain"]:
                    failures.append(
                        f"Main heading/content not visible at t=300ms on '{slug}'"
                    )
                if err_summary["total_critical"] > 0:
                    failures.append(f"Runtime errors on '{slug}': {err_summary}")
            finally:
                page.close()

        report["checks"]["test_2_headers_and_0ms_load"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "header_checks": header_results,
            "zero_ms_checks": zero_ms_results,
        }
    finally:
        context.close()


def test_3_globe_storyteller(
    browser: Browser,
    global_reg: GlobalErrorRegistry,
    report: dict[str, Any],
) -> None:
    log("Test 3: Globe Storyteller Zero-Overlap + 30-City Real Search + Custom Coords")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page, "test_3_globe_storyteller", global_reg)
    failures: list[str] = []
    details: dict[str, Any] = {}

    try:
        url = f"{BASE_URL}/templates/globe-storyteller/"
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(1800)

        canvas_panel = page.locator('[data-testid="globe-canvas-panel"]')
        city_card = page.locator('[data-testid="globe-city-card"]')
        canvas_panel.wait_for(state="visible", timeout=8000)
        city_card.wait_for(state="visible", timeout=8000)

        box_canvas = canvas_panel.bounding_box()
        box_card = city_card.bounding_box()
        details["globe_canvas_box"] = box_canvas
        details["globe_city_card_box"] = box_card

        if not box_canvas or not box_card:
            failures.append(
                f"Could not read bounding boxes: canvas={box_canvas}, card={box_card}"
            )
        else:
            canvas_right = box_canvas["x"] + box_canvas["width"]
            card_left = box_card["x"]
            gap_px = round(card_left - canvas_right, 2)
            details["canvas_right"] = round(canvas_right, 2)
            details["card_left"] = round(card_left, 2)
            details["gap_px"] = gap_px
            if canvas_right > card_left + 2:
                failures.append(
                    f"Globe canvas overlaps city card! canvas_right={canvas_right:.1f} > card_left+2={card_left + 2:.1f} (overlap={canvas_right - card_left:.1f}px)"
                )

        # Scroll stage neatly into view if needed so screenshot frames both canvas and card
        page.evaluate(
            """() => {
                const el = document.querySelector('[data-testid="globe-canvas-panel"]');
                if (el) {
                    const r = el.getBoundingClientRect();
                    if (r.top < 52 || r.bottom > window.innerHeight) {
                        window.scrollTo({ top: Math.max(0, window.scrollY + r.top - 120), behavior: 'instant' });
                    }
                }
            }"""
        )
        page.wait_for_timeout(300)

        shot_fixed = SCREENSHOT_DIR / "v10-globe-fixed.png"
        page.screenshot(path=str(shot_fixed), full_page=False)

        # Search for "纽约"
        search_input = page.locator('[data-testid="globe-city-search"]')
        search_input.scroll_into_view_if_needed()
        search_input.click()
        search_input.fill("纽约")
        page.wait_for_timeout(350)

        ny_option = page.locator('[role="option"]', has_text="纽约").first
        if ny_option.count() > 0 and ny_option.is_visible():
            ny_option.click()
            details["ny_select_method"] = "dropdown-click"
        else:
            search_input.press("Enter")
            details["ny_select_method"] = "enter-key"

        page.wait_for_timeout(600)

        card_text_after_ny = city_card.inner_text()
        details["city_card_contains_ny"] = "纽约" in card_text_after_ny
        details["city_card_snippet"] = card_text_after_ny.replace("\n", " ")[:180]
        if "纽约" not in card_text_after_ny:
            failures.append(
                f"Globe city card did not update to '纽约' after search! text='{details['city_card_snippet']}'"
            )

        shot_ny = SCREENSHOT_DIR / "v10-globe-ny.png"
        page.screenshot(path=str(shot_ny), full_page=False)

        # Click custom coordinate button -> verify inputs appear cleanly
        add_btn = page.locator('[data-testid="globe-add-city-btn"]')
        add_btn.click()
        page.wait_for_timeout(350)

        custom_name = page.locator('[data-testid="globe-custom-name"]')
        custom_lat = page.locator('[data-testid="globe-custom-lat"]')
        custom_lng = page.locator('[data-testid="globe-custom-lng"]')
        custom_submit = page.locator('[data-testid="globe-custom-submit"]')

        custom_visible = {
            "name": custom_name.is_visible(),
            "lat": custom_lat.is_visible(),
            "lng": custom_lng.is_visible(),
            "submit": custom_submit.is_visible(),
        }
        details["custom_coord_inputs"] = custom_visible
        if not all(custom_visible.values()):
            failures.append(
                f"Custom coordinate inputs did not all appear after clicking globe-add-city-btn: {custom_visible}"
            )

        err_summary = errors.summary()
        if err_summary["total_critical"] > 0:
            failures.append(f"Runtime errors in Test 3: {err_summary}")

        report["checks"]["test_3_globe_storyteller"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "details": details,
            "errors": err_summary,
            "screenshots": {
                "fixed": str(shot_fixed),
                "ny": str(shot_ny),
            },
        }
    finally:
        context.close()


def test_4_community_clean_and_remix(
    browser: Browser,
    global_reg: GlobalErrorRegistry,
    report: dict[str, Any],
) -> None:
    log("Test 4: 灵感广场 (/community/) Zero Jargon + 4 Real Covers + Live Preview + Remix")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page, "test_4_community", global_reg)
    failures: list[str] = []
    details: dict[str, Any] = {}

    try:
        url = f"{BASE_URL}/community/"
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(800)

        # Scroll gently so lazy images load, then return to top
        page.evaluate(
            """async () => {
                for (let y = 0; y <= document.body.scrollHeight; y += 500) {
                    window.scrollTo(0, y);
                    await new Promise(r => setTimeout(r, 70));
                }
                window.scrollTo(0, 0);
            }"""
        )
        page.wait_for_timeout(500)

        # 1. Zero technical jargon
        body_text = page.evaluate("() => document.body.innerText || ''")
        jargon_found = [term for term in FORBIDDEN_COMMUNITY_JARGON if term in body_text]
        details["jargon_found"] = jargon_found
        if jargon_found:
            failures.append(f"Forbidden jargon found on /community/: {jargon_found}")

        # 2. At least 4 real cover <img> cards with complete === true && naturalWidth > 200
        cards_audit = page.evaluate(
            """() => {
                const cards = Array.from(document.querySelectorAll('[data-testid="community-work-card"], article'));
                const uniqueCards = Array.from(new Set(cards));
                const coverImgs = [];
                const disabledButtons = [];
                for (const card of uniqueCards) {
                    const img = card.querySelector('img');
                    if (img) {
                        coverImgs.push({
                            src: img.currentSrc || img.getAttribute('src') || '',
                            complete: img.complete,
                            naturalWidth: img.naturalWidth,
                            naturalHeight: img.naturalHeight,
                            isValid: img.complete && img.naturalWidth > 200
                        });
                    }
                    const dis = Array.from(card.querySelectorAll('button:disabled'));
                    for (const b of dis) {
                        disabledButtons.push((b.innerText || '').trim());
                    }
                }
                return {
                    cardCount: uniqueCards.length,
                    validCoverCount: coverImgs.filter(c => c.isValid).length,
                    coverImgs,
                    disabledButtons
                };
            }"""
        )
        details["cards_audit"] = cards_audit
        if cards_audit["validCoverCount"] < 4:
            failures.append(
                f"Expected >= 4 valid cover images (complete && naturalWidth > 200), got {cards_audit['validCoverCount']}: {cards_audit['coverImgs']}"
            )

        # 3. Zero disabled buttons inside cards
        if len(cards_audit["disabledButtons"]) > 0:
            failures.append(
                f"Disabled buttons found inside community cards: {cards_audit['disabledButtons']}"
            )

        shot_clean = SCREENSHOT_DIR / "v10-community-clean.png"
        page.screenshot(path=str(shot_clean), full_page=False)

        # 4. Click 在线预览 on first card -> iframe sandbox === "allow-scripts"
        first_preview_btn = page.locator('[data-testid="community-preview-btn"]').first
        first_preview_btn.wait_for(state="visible", timeout=5000)
        first_preview_btn.click()

        modal = page.locator('[data-testid="community-sandbox-modal"]')
        modal.wait_for(state="visible", timeout=5000)
        page.wait_for_timeout(800)

        iframe_el = modal.locator("iframe").first
        sandbox_attr = (iframe_el.get_attribute("sandbox") or "").strip()
        sandbox_tokens = sandbox_attr.split()
        details["iframe_sandbox"] = sandbox_attr
        if sandbox_attr != "allow-scripts" or "allow-same-origin" in sandbox_tokens:
            failures.append(
                f"Expected iframe sandbox='allow-scripts' (NO allow-same-origin), got '{sandbox_attr}'"
            )

        shot_preview = SCREENSHOT_DIR / "v10-community-preview.png"
        page.screenshot(path=str(shot_preview), full_page=False)

        # Close modal
        close_btn = modal.locator('button[aria-label="关闭预览"]')
        if close_btn.count() == 0:
            close_btn = modal.locator('button[aria-label*="关闭"]').first
        close_btn.click()
        modal.wait_for(state="hidden", timeout=4000)
        page.wait_for_timeout(300)

        # 5. Click 做同款 on first card -> navigate to /templates/liquid-ink-reveal/ with project= & edit=1
        first_remix_btn = page.locator('[data-testid="community-remix-btn"]').first
        first_remix_btn.wait_for(state="visible", timeout=5000)
        first_remix_btn.click()

        page.wait_for_url("**/templates/liquid-ink-reveal/**", timeout=15000)
        page.wait_for_load_state("networkidle", timeout=15000)
        try:
            page.wait_for_function(
                "() => { const t = document.body.innerText || ''; return t.includes('墨韵 · SHANGHAI') || t.includes('一滴沉香'); }",
                timeout=10000,
            )
        except Exception:
            page.wait_for_timeout(1200)

        remix_url = page.url
        details["remix_url"] = remix_url
        if (
            "/templates/liquid-ink-reveal/" not in remix_url
            or "project=" not in remix_url
            or "edit=1" not in remix_url
        ):
            failures.append(
                f"Remix navigation URL missing required segments (/templates/liquid-ink-reveal/, project=, edit=1): got '{remix_url}'"
            )

        remix_text = page.evaluate("() => document.body.innerText || ''")
        has_custom_brand = ("墨韵 · SHANGHAI" in remix_text) or ("一滴沉香" in remix_text)
        details["remix_has_custom_text"] = has_custom_brand
        details["remix_text_snippet"] = remix_text.replace("\n", " ")[:240]
        if not has_custom_brand:
            failures.append(
                f"Remix page did not render customized community title/brand ('墨韵 · SHANGHAI' / '一滴沉香'): snippet='{details['remix_text_snippet']}'"
            )

        err_summary = errors.summary()
        if err_summary["total_critical"] > 0:
            failures.append(f"Runtime errors in Test 4: {err_summary}")

        report["checks"]["test_4_community"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "details": details,
            "errors": err_summary,
            "screenshots": {
                "clean": str(shot_clean),
                "preview": str(shot_preview),
            },
        }
    finally:
        context.close()


def test_5_motion_lab_and_blank_canvas(
    shared_context: BrowserContext,
    global_reg: GlobalErrorRegistry,
    report: dict[str, Any],
) -> None:
    log("Test 5: Motion Lab 36 Components + 3-Way Apply Modal + Blank Canvas")
    page = shared_context.new_page()
    errors = ErrorCollector(page, "test_5_motion_lab", global_reg)
    failures: list[str] = []
    details: dict[str, Any] = {}

    try:
        url = f"{BASE_URL}/components/"
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(700)

        # Load all sidebar items so we verify exact count == 36
        for _ in range(10):
            load_more = page.locator('[data-testid="components-load-more"]')
            if load_more.count() > 0 and load_more.is_visible():
                load_more.click()
                page.wait_for_timeout(200)
            else:
                break

        sidebar_items = page.locator('[data-testid="component-sidebar-item"]')
        total_items = sidebar_items.count()
        body_text = page.evaluate("() => document.body.innerText || ''")
        details["sidebar_component_count"] = total_items
        details["page_mentions_36"] = "36" in body_text
        if total_items != 36 or "36" not in body_text:
            failures.append(
                f"Expected 36 components total on /components/, got sidebar_count={total_items}, mentions_36={'36' in body_text}"
            )

        # Select V10 component: 液态金属熔球着色器
        metal_btn = sidebar_items.filter(has_text="液态金属熔球着色器").first
        if metal_btn.count() == 0:
            failures.append("Component '液态金属熔球着色器' not found in sidebar")
        else:
            metal_btn.scroll_into_view_if_needed()
            metal_btn.click()
            page.wait_for_timeout(1000)
            canvas_info = page.evaluate(
                """() => {
                    const canvases = Array.from(document.querySelectorAll('canvas'));
                    return canvases.map(c => {
                        const r = c.getBoundingClientRect();
                        return { w: Math.round(r.width), h: Math.round(r.height), pw: c.width, ph: c.height };
                    });
                }"""
            )
            details["metal_shader_canvases"] = canvas_info
            if not any(c["w"] > 100 and c["h"] > 100 for c in canvas_info):
                failures.append(
                    f"液态金属熔球着色器 did not render a visible <canvas>: {canvas_info}"
                )

        # Verify 物理弹性波浪字 and 光学拉帘对比画框 exist & switch cleanly
        for extra_name in ("物理弹性波浪字", "光学拉帘对比画框"):
            btn = sidebar_items.filter(has_text=extra_name).first
            exists = btn.count() > 0
            details[f"exists_{extra_name}"] = exists
            if not exists:
                failures.append(f"Component '{extra_name}' not found in sidebar")
            else:
                btn.scroll_into_view_if_needed()
                btn.click()
                page.wait_for_timeout(450)

        # Switch back to 液态金属熔球着色器
        if metal_btn.count() > 0:
            metal_btn.scroll_into_view_if_needed()
            metal_btn.click()
            page.wait_for_timeout(600)

        # Open 3-way Apply Effect Modal
        open_modal_btn = page.locator('[data-testid="open-apply-effect-modal"]')
        open_modal_btn.wait_for(state="visible", timeout=5000)
        open_modal_btn.click()

        modal = page.locator('[data-testid="apply-effect-modal"]')
        modal.wait_for(state="visible", timeout=5000)
        page.wait_for_timeout(300)

        tab_blank = modal.locator('[data-testid="apply-tab-blank"]')
        tab_projects = modal.locator('[data-testid="apply-tab-projects"]')
        tab_templates = modal.locator('[data-testid="apply-tab-templates"]')

        tabs_visible = {
            "blank": tab_blank.is_visible(),
            "projects": tab_projects.is_visible(),
            "templates": tab_templates.is_visible(),
        }
        details["modal_tabs_visible"] = tabs_visible
        if not all(tabs_visible.values()):
            failures.append(f"Not all 3 modal tabs visible: {tabs_visible}")

        # Tab: apply-tab-templates -> 20 official templates, 0 retired V3/V4 slugs
        tab_templates.click()
        page.wait_for_timeout(300)
        tpl_cards = modal.locator('[data-testid^="apply-template-"]')
        tpl_count = tpl_cards.count()
        tpl_ids = [
            (tpl_cards.nth(i).get_attribute("data-testid") or "").replace("apply-template-", "")
            for i in range(tpl_count)
        ]
        modal_tpl_text = modal.inner_text()
        retired_found = [
            s for s in RETIRED_SLUGS if s in tpl_ids or s in modal_tpl_text
        ]
        details["modal_template_count"] = tpl_count
        details["modal_retired_found"] = retired_found
        if tpl_count != 20:
            failures.append(
                f"Expected 20 official templates in ApplyEffectModal, got {tpl_count}: {tpl_ids}"
            )
        if retired_found:
            failures.append(
                f"Retired V3/V4 templates found in ApplyEffectModal: {retired_found}"
            )

        # Tab: apply-tab-projects -> project saved in Test 1 appears!
        tab_projects.click()
        page.wait_for_timeout(600)
        project_items = modal.locator('[data-testid="apply-project-item"]')
        proj_count = project_items.count()
        proj_texts = [project_items.nth(i).inner_text().replace("\n", " ") for i in range(proj_count)]
        details["saved_projects_in_modal"] = proj_texts
        details["active_tab_aria"] = {
            "blank": tab_blank.get_attribute("aria-selected"),
            "projects": tab_projects.get_attribute("aria-selected"),
            "templates": tab_templates.get_attribute("aria-selected"),
        }
        has_test1_project = any(
            (
                "我的专属保存副本_V10" in t
                or "重力实验室" in t
                or "GRAVITY LAB" in t
                or "重力游乐场" in t
            )
            for t in proj_texts
        )
        if proj_count < 1 or not has_test1_project:
            failures.append(
                f"Test 1 saved project not found in apply-tab-projects! count={proj_count}, items={proj_texts}"
            )

        shot_modal = SCREENSHOT_DIR / "v10-components-modal.png"
        page.screenshot(path=str(shot_modal), full_page=False)

        # Tab: apply-tab-blank -> click apply-confirm-blank -> navigate to /templates/blank-canvas/?edit=1
        tab_blank.click()
        page.wait_for_timeout(250)
        confirm_blank = modal.locator('[data-testid="apply-confirm-blank"]')
        confirm_blank.wait_for(state="visible", timeout=5000)
        confirm_blank.click()

        page.wait_for_url("**/templates/blank-canvas/**", timeout=15000)
        page.wait_for_load_state("networkidle", timeout=15000)
        # Allow SwiftShader software WebGL shader compilation + mount
        try:
            page.locator("canvas").first.wait_for(state="attached", timeout=10000)
        except Exception:
            pass
        page.wait_for_timeout(1200)

        blank_url = page.url
        details["blank_canvas_url"] = blank_url
        if "/templates/blank-canvas/" not in blank_url or "edit=1" not in blank_url:
            failures.append(
                f"Expected navigation to /templates/blank-canvas/?edit=1, got '{blank_url}'"
            )

        blank_probe = page.evaluate(
            """() => {
                const canvases = Array.from(document.querySelectorAll('canvas')).map(c => {
                    const r = c.getBoundingClientRect();
                    return { w: Math.round(r.width), h: Math.round(r.height), pw: c.width, ph: c.height };
                });
                const freeNodes = document.querySelectorAll('[data-freeform-node="true"]').length;
                const editBar = Boolean(document.querySelector('header[data-wb-chrome="true"]'));
                const inspector = Boolean(document.querySelector('aside[aria-label="右侧属性与动效面板"]'));
                return { canvases, freeNodes, editBar, inspector };
            }"""
        )
        details["blank_canvas_probe"] = blank_probe
        has_live_canvas = any(c["w"] > 100 and c["h"] > 100 for c in blank_probe["canvases"])
        if not has_live_canvas:
            failures.append(
                f"Blank canvas did not render live shader/effect <canvas>: {blank_probe}"
            )
        if not blank_probe["editBar"]:
            failures.append("Blank canvas missing WhiteboardTopBar edit chrome")

        shot_blank = SCREENSHOT_DIR / "v10-blank-canvas.png"
        page.screenshot(path=str(shot_blank), full_page=False)

        err_summary = errors.summary()
        if err_summary["total_critical"] > 0 or len(err_summary["webgl_errors"]) > 0:
            failures.append(f"Runtime/WebGL errors in Test 5: {err_summary}")

        report["checks"]["test_5_motion_lab_and_blank_canvas"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "details": details,
            "errors": err_summary,
            "screenshots": {
                "modal": str(shot_modal),
                "blank_canvas": str(shot_blank),
            },
        }
    finally:
        page.close()


def test_6_homepage_switcher_mobile(
    browser: Browser,
    global_reg: GlobalErrorRegistry,
    report: dict[str, Any],
) -> None:
    log("Test 6: Homepage 20 Pixel-Faithful Covers + Switcher Cleanup + Mobile 390px")
    failures: list[str] = []
    details: dict[str, Any] = {}

    # Desktop 1440x900 homepage + switcher
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page, "test_6_homepage_desktop", global_reg)

    try:
        page.goto(f"{BASE_URL}/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(700)

        # Scroll through full page to trigger all lazy images, then back to top
        page.evaluate(
            """async () => {
                for (let y = 0; y <= document.body.scrollHeight; y += 500) {
                    window.scrollTo(0, y);
                    await new Promise(r => setTimeout(r, 90));
                }
                window.scrollTo(0, document.body.scrollHeight);
                await new Promise(r => setTimeout(r, 250));
                window.scrollTo(0, 0);
            }"""
        )
        page.wait_for_timeout(800)

        # Audit all 20 cover images (/assets/covers/<slug>.jpg)
        cover_audit = page.evaluate(
            """(expectedSlugs) => {
                const imgs = Array.from(document.querySelectorAll('img'));
                const bySlug = {};
                for (const slug of expectedSlugs) {
                    const needle = `/assets/covers/${slug}.jpg`;
                    const match = imgs.find(im => (im.currentSrc || im.getAttribute('src') || '').includes(needle));
                    if (!match) {
                        bySlug[slug] = { found: false, complete: false, naturalWidth: 0, naturalHeight: 0, src: '' };
                    } else {
                        bySlug[slug] = {
                            found: true,
                            complete: match.complete,
                            naturalWidth: match.naturalWidth,
                            naturalHeight: match.naturalHeight,
                            src: match.currentSrc || match.getAttribute('src') || ''
                        };
                    }
                }
                const brokenAny = imgs
                    .filter(im => !im.complete || im.naturalWidth === 0)
                    .map(im => ({ src: im.currentSrc || im.getAttribute('src') || '', nw: im.naturalWidth }));
                return { bySlug, totalImgs: imgs.length, brokenAny };
            }""",
            OFFICIAL_20_SLUGS,
        )

        failed_covers = {
            slug: info
            for slug, info in cover_audit["bySlug"].items()
            if not (info["found"] and info["complete"] and info["naturalWidth"] >= 400)
        }
        details["covers_passed_count"] = len(OFFICIAL_20_SLUGS) - len(failed_covers)
        details["failed_covers"] = failed_covers
        details["total_imgs_on_home"] = cover_audit["totalImgs"]
        if failed_covers:
            failures.append(
                f"{len(failed_covers)}/20 cover images failed (need complete && naturalWidth >= 400): {failed_covers}"
            )

        # Forbidden brands & "创作者广场" check
        body_text = page.evaluate("() => document.body.innerText || ''")
        forbidden_found = [
            term
            for term in FORBIDDEN_HOME_BRANDS
            if re.search(re.escape(term), body_text, re.IGNORECASE)
        ]
        details["forbidden_brands_found"] = forbidden_found
        if forbidden_found:
            failures.append(
                f"Forbidden brand/jargon strings found on homepage: {forbidden_found}"
            )

        # Desktop scrollWidth <= 1440
        desktop_scroll_width = page.evaluate("() => document.documentElement.scrollWidth")
        details["desktop_scroll_width"] = desktop_scroll_width
        if desktop_scroll_width > 1440:
            failures.append(
                f"Desktop horizontal overflow on /: scrollWidth={desktop_scroll_width} > 1440"
            )

        shot_home = SCREENSHOT_DIR / "v10-home-20-covers.png"
        page.screenshot(path=str(shot_home), full_page=True)

        # Check WhiteboardTopBar template switcher dropdown on /templates/liquid-ink-reveal/
        switcher_page = context.new_page()
        switcher_errors = ErrorCollector(switcher_page, "test_6_switcher", global_reg)
        try:
            switcher_page.goto(
                f"{BASE_URL}/templates/liquid-ink-reveal/",
                wait_until="networkidle",
                timeout=30000,
            )
            switcher_page.wait_for_timeout(900)

            switcher_trigger = switcher_page.locator(
                'header[data-wb-chrome="true"] button[aria-expanded]'
            ).first
            switcher_trigger.wait_for(state="visible", timeout=15000)
            switcher_trigger.click()
            switcher_page.wait_for_timeout(350)

            switcher_audit = switcher_page.evaluate(
                """(retiredSlugs) => {
                    const bar = document.querySelector('header[data-wb-chrome="true"]');
                    if (!bar) return { foundBar: false, text: '', hrefs: [], retiredFound: [] };
                    const links = Array.from(bar.querySelectorAll('a'));
                    const hrefs = links.map(a => a.getAttribute('href') || '');
                    const text = bar.innerText || '';
                    const retiredFound = retiredSlugs.filter(
                        s => text.includes(s) || hrefs.some(h => h.includes(s))
                    );
                    return {
                        foundBar: true,
                        hasBlankCanvas: text.includes('空白自由画布'),
                        linkCount: links.length,
                        retiredFound
                    };
                }""",
                RETIRED_SLUGS,
            )
            details["switcher_audit"] = switcher_audit
            if not switcher_audit.get("hasBlankCanvas"):
                failures.append(
                    f"WhiteboardTopBar switcher dropdown missing '空白自由画布': {switcher_audit}"
                )
            if switcher_audit.get("retiredFound"):
                failures.append(
                    f"Retired V3/V4 templates found in WhiteboardTopBar switcher: {switcher_audit['retiredFound']}"
                )

            err_switcher = switcher_errors.summary()
            if err_switcher["total_critical"] > 0:
                failures.append(f"Switcher page runtime errors in Test 6: {err_switcher}")
        finally:
            switcher_page.close()

        err_desktop = errors.summary()
        if err_desktop["total_critical"] > 0:
            failures.append(f"Desktop runtime errors in Test 6: {err_desktop}")
    finally:
        context.close()

    # Mobile 390x844 homepage check
    m_context = browser.new_context(viewport={"width": 390, "height": 844})
    m_page = m_context.new_page()
    m_errors = ErrorCollector(m_page, "test_6_homepage_mobile", global_reg)

    try:
        m_page.goto(f"{BASE_URL}/", wait_until="networkidle", timeout=30000)
        m_page.wait_for_timeout(800)

        mobile_scroll_width = m_page.evaluate(
            "() => document.documentElement.scrollWidth"
        )
        details["mobile_scroll_width"] = mobile_scroll_width
        if mobile_scroll_width > 390:
            failures.append(
                f"Mobile horizontal overflow on /: scrollWidth={mobile_scroll_width} > 390"
            )

        shot_mobile = SCREENSHOT_DIR / "v10-home-mobile.png"
        m_page.screenshot(path=str(shot_mobile), full_page=False)

        err_mobile = m_errors.summary()
        if err_mobile["total_critical"] > 0:
            failures.append(f"Mobile runtime errors in Test 6: {err_mobile}")

        report["checks"]["test_6_homepage_switcher_mobile"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "details": details,
            "errors": {
                "desktop": err_desktop,
                "mobile": err_mobile,
            },
            "screenshots": {
                "home_20_covers": str(shot_home),
                "home_mobile": str(shot_mobile),
            },
        }
    finally:
        m_context.close()


def main() -> int:
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    if not OUT_DIR.is_dir():
        log(f"ERROR: Static export dir not found: {OUT_DIR}")
        return 2

    server = ReusableThreadingHTTPServer((HOST, PORT), SubpathStaticHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    log(f"Serving {OUT_DIR} at {BASE_URL}/")

    global_reg = GlobalErrorRegistry()
    report: dict[str, Any] = {
        "base_url": BASE_URL,
        "screenshot_dir": str(SCREENSHOT_DIR),
        "checks": {},
    }

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                ],
            )
            try:
                # Shared context for Test 1 & Test 5 so saved project in Test 1 persists to Test 5
                shared_ctx = browser.new_context(viewport={"width": 1440, "height": 900})
                try:
                    test_1_data_isolation(shared_ctx, global_reg, report)
                    test_2_headers_and_0ms_load(browser, global_reg, report)
                    test_3_globe_storyteller(browser, global_reg, report)
                    test_4_community_clean_and_remix(browser, global_reg, report)
                    test_5_motion_lab_and_blank_canvas(shared_ctx, global_reg, report)
                    test_6_homepage_switcher_mobile(browser, global_reg, report)
                finally:
                    shared_ctx.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        log("HTTP server shut down cleanly.")

    global_summary = global_reg.summary()
    report["global_errors"] = global_summary

    all_passed = all(
        c.get("passed", False) for c in report["checks"].values()
    ) and global_summary["passed"]
    report["all_passed"] = all_passed

    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if all_passed else 1


if __name__ == "__main__":
    sys.exit(main())
