#!/usr/bin/env python3
"""
Motion Studio V6.1 — Independent Headless Playwright QA & Visual Verification Suite.

Serves `v2/out/` under `/motion-studio-web/v2/` on `http://127.0.0.1:3108`
(shut down cleanly in `finally`) and verifies:
  1. v6-home-desktop.png (1440x900 at /motion-studio-web/v2/):
     - 0 console/page/WebGL/HTTP>=400 errors, 0 horizontal overflow
     - 0 forbidden third-party brand names in document.body.innerText
     - Native OS cursor (not cursor: none)
     - data-testid="compliance-modal-btn" opens and closes cleanly
  2. v6-particle-morph.png (1440x900 at /motion-studio-web/v2/templates/particle-morph/):
     - Wait 1000ms, click data-testid="formation-btn-1" (莫比乌斯), wait 700ms
     - 0 errors & 0 overflow
  3. v6-morph-3d.png (1440x900 at /motion-studio-web/v2/templates/morph-studio-3d/):
     - Wait 1000ms, click data-testid="look-btn-1" (虹彩琉璃), wait 700ms
     - 0 errors & 0 overflow
  4. v6-creator-persona.png (1440x900 at /motion-studio-web/v2/templates/creator-persona/):
     - Wait 800ms, verify hero holographic persona card renders crisply
  5. v6-prism-optics.png (1440x900 at /motion-studio-web/v2/templates/prism-optics/):
     - Wait 1000ms, verify FlutedGlassShader renders with 0 WebGL errors
     - Click data-testid="optics-mode-1" then back to data-testid="optics-mode-0", wait 500ms
  6. v6-depth-tunnel.png (1440x900 at /motion-studio-web/v2/templates/depth-tunnel/):
     - Wait 800ms, click data-testid="tunnel-stop-2", wait 700ms
  7. Whiteboard 3 Fixes End-to-End Verification (v6-projects-hub.png):
     - Newline Fix: /templates/agency/ has ZERO literal \\n or /n in document.body.innerText
     - Selection Clipping: /templates/creator-persona/?edit=1 -> click visible h1/h2[data-ms-id]
       -> scroll down 1200px -> verify NO selection box overlaps top bar (y < 48)
     - 2-line edit in right inspector <textarea> -> "未保存" badge appears & no literal \n or /n
     - Click ← 返回 -> data-testid="unsaved-exit-modal" visible
     - Click data-testid="modal-save-and-leave" -> navigate -> open /projects/ -> project card appears
       -> capture v6-projects-hub.png
     - Click 继续白板编辑 -> assert saved 2-line text "林序设计工坊" restored cleanly
  8. v6-particle-mobile.png (390x844 at /motion-studio-web/v2/templates/particle-morph/):
     - Wait 1000ms, 0 errors & 0 horizontal overflow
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

from playwright.sync_api import Browser, Page, sync_playwright

V2_DIR = Path("/home/antigravity/motion-studio-web/v2")
OUT_DIR = V2_DIR / "out"
SCREENSHOT_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "d4a2561b-65ee-4741-b809-fcfa1073fa5e/v2_screenshots"
)
HOST = "127.0.0.1"
PORT = 3108
BASE_PATH = "/motion-studio-web/v2"
BASE_URL = f"http://{HOST}:{PORT}{BASE_PATH}"

FORBIDDEN_BRAND_RE = re.compile(
    r"豆包|WorkBuddy|DeepSeek|Kimi|Trae|Claude|ReactBits|MotionSites|Unicorn|Jitter|Framer",
    re.IGNORECASE,
)

LITERAL_NEWLINE_RE = re.compile(r"\\n|/n")

WEBGL_ERROR_PATTERNS = (
    "webgl",
    "shader",
    "gl_invalid",
    "could not compile",
    "program link",
    "context lost",
)


def log(msg: str) -> None:
    print(f"[verify_v6] {msg}", file=sys.stderr, flush=True)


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


class ErrorCollector:
    def __init__(self, page: Page) -> None:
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
        if any(pat in lower for pat in WEBGL_ERROR_PATTERNS) and msg.type in (
            "error",
            "warning",
        ):
            self.webgl_errors.append(f"[{msg.type}] {text}")

    def _on_pageerror(self, exc: Exception) -> None:
        self.page_errors.append(str(exc))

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
            "total": (
                len(self.console_errors)
                + len(self.page_errors)
                + len(self.webgl_errors)
                + len(self.http_errors)
                + len(self.request_failures)
            ),
        }


def check_overflow(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const docEl = document.documentElement;
            const body = document.body;
            const scrollWidth = Math.max(docEl.scrollWidth, body ? body.scrollWidth : 0);
            const clientWidth = docEl.clientWidth;
            return {
                scrollWidth,
                clientWidth,
                overflowPx: Math.max(0, scrollWidth - clientWidth),
                hasOverflow: scrollWidth > clientWidth + 1
            };
        }"""
    )


def check_native_cursor(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const htmlCursor = getComputedStyle(document.documentElement).cursor;
            const bodyCursor = getComputedStyle(document.body).cursor;
            const midEl = document.elementFromPoint(
                Math.floor(window.innerWidth / 2),
                Math.floor(window.innerHeight / 2)
            );
            const midCursor = midEl ? getComputedStyle(midEl).cursor : 'auto';
            const hiddenCursorEls = Array.from(document.querySelectorAll('*'))
                .filter(el => {
                    const r = el.getBoundingClientRect();
                    if (r.width < 100 || r.height < 100) return false;
                    return getComputedStyle(el).cursor === 'none';
                }).length;
            return {
                htmlCursor,
                bodyCursor,
                midCursor,
                hiddenCursorEls,
                isNative: htmlCursor !== 'none' && bodyCursor !== 'none' && midCursor !== 'none' && hiddenCursorEls === 0
            };
        }"""
    )


def check_canvas_info(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const canvases = Array.from(document.querySelectorAll('canvas'));
            return {
                count: canvases.length,
                items: canvases.map(c => {
                    const r = c.getBoundingClientRect();
                    return {
                        width: c.width,
                        height: c.height,
                        cssW: Math.round(r.width),
                        cssH: Math.round(r.height),
                        visible: r.width > 0 && r.height > 0 && getComputedStyle(c).opacity !== '0'
                    };
                })
            };
        }"""
    )


def verify_home_desktop(browser: Browser, report: dict[str, Any]) -> None:
    log("1) Verifying Home Desktop (1440x900)...")
    context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = context.new_page()
    errs = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(f"{BASE_URL}/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(900)

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Horizontal overflow: {overflow}")

        cursor_info = check_native_cursor(page)
        if not cursor_info["isNative"]:
            failures.append(f"Non-native cursor detected: {cursor_info}")

        body_text = page.evaluate("() => document.body.innerText || ''")
        brand_matches = sorted(set(FORBIDDEN_BRAND_RE.findall(body_text)))
        if brand_matches:
            failures.append(f"Forbidden third-party brand names found: {brand_matches}")

        # Capture clean desktop home screenshot before scrolling to footer
        shot_path = SCREENSHOT_DIR / "v6-home-desktop.png"
        page.screenshot(path=str(shot_path), full_page=False)

        # Verify compliance modal opens and closes cleanly
        modal_btn = page.locator('[data-testid="compliance-modal-btn"]')
        if modal_btn.count() == 0:
            failures.append('data-testid="compliance-modal-btn" not found')
            compliance_modal_ok = False
        else:
            modal_btn.scroll_into_view_if_needed()
            page.wait_for_timeout(200)
            modal_btn.click()
            page.wait_for_timeout(350)
            dialog = page.locator('[role="dialog"][aria-modal="true"]')
            opened = dialog.is_visible()
            if not opened:
                failures.append("Compliance modal did not open after clicking compliance-modal-btn")
            close_btn = dialog.locator('button[aria-label="关闭合规说明"]')
            if close_btn.count() > 0:
                close_btn.click()
            else:
                dialog.get_by_role("button", name="我知道了").click()
            page.wait_for_timeout(350)
            closed = not dialog.is_visible()
            if not closed:
                failures.append("Compliance modal did not close cleanly")
            compliance_modal_ok = opened and closed

        err_summary = errs.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        report["checks"]["home_desktop"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "overflow": overflow,
            "cursor": cursor_info,
            "forbidden_brands": brand_matches,
            "compliance_modal_ok": compliance_modal_ok,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_particle_morph(browser: Browser, report: dict[str, Any]) -> None:
    log("2) Verifying Particle Morph (1440x900)...")
    context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = context.new_page()
    errs = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(f"{BASE_URL}/templates/particle-morph/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(1000)

        btn = page.locator('[data-testid="formation-btn-1"]')
        if btn.count() == 0:
            failures.append('data-testid="formation-btn-1" not found')
            btn_text = ""
        else:
            btn_text = (btn.inner_text() or "").strip()
            btn.click()
            page.wait_for_timeout(700)

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Horizontal overflow: {overflow}")

        canvases = check_canvas_info(page)
        if canvases["count"] == 0 or not any(c["visible"] for c in canvases["items"]):
            failures.append(f"No visible canvas rendered: {canvases}")

        err_summary = errs.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v6-particle-morph.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["particle_morph"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "formation_btn_1_text": btn_text,
            "overflow": overflow,
            "canvases": canvases,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_morph_3d(browser: Browser, report: dict[str, Any]) -> None:
    log("3) Verifying Morph Studio 3D (1440x900)...")
    context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = context.new_page()
    errs = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(f"{BASE_URL}/templates/morph-studio-3d/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(1000)

        btn = page.locator('[data-testid="look-btn-1"]')
        if btn.count() == 0:
            failures.append('data-testid="look-btn-1" not found')
            btn_text = ""
        else:
            btn_text = (btn.inner_text() or "").strip()
            btn.click()
            page.wait_for_timeout(700)

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Horizontal overflow: {overflow}")

        canvases = check_canvas_info(page)
        if canvases["count"] == 0 or not any(c["visible"] for c in canvases["items"]):
            failures.append(f"No visible canvas rendered: {canvases}")

        err_summary = errs.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v6-morph-3d.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["morph_3d"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "look_btn_1_text": btn_text,
            "overflow": overflow,
            "canvases": canvases,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def wait_preloader_gone(page: Page, max_wait_ms: int = 2600) -> None:
    """Wait until any fullscreen opening preloader curtain fades out."""
    step = 200
    elapsed = 0
    while elapsed < max_wait_ms:
        still_loading = page.evaluate(
            """() => {
                const fixeds = Array.from(document.querySelectorAll('div.fixed.inset-0'));
                for (const el of fixeds) {
                    const st = getComputedStyle(el);
                    if (st.display === 'none' || parseFloat(st.opacity || '1') < 0.05) continue;
                    const z = parseInt(st.zIndex || '0', 10);
                    if (z >= 40 && (el.innerText || '').includes('%')) {
                        return true;
                    }
                }
                return false;
            }"""
        )
        if not still_loading:
            return
        page.wait_for_timeout(step)
        elapsed += step


def verify_creator_persona(browser: Browser, report: dict[str, Any]) -> None:
    log("4) Verifying Creator Persona (1440x900)...")
    context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = context.new_page()
    errs = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(f"{BASE_URL}/templates/creator-persona/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(800)
        wait_preloader_gone(page, 2600)
        page.wait_for_timeout(300)

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Horizontal overflow: {overflow}")

        hero_info = page.evaluate(
            """() => {
                const h1 = document.querySelector('h1');
                const h1Rect = h1 ? h1.getBoundingClientRect() : null;
                const imgs = Array.from(document.querySelectorAll('img')).map(img => ({
                    src: img.getAttribute('src') || '',
                    complete: img.complete,
                    naturalWidth: img.naturalWidth,
                    naturalHeight: img.naturalHeight
                }));
                const brokenImgs = imgs.filter(i => !i.complete || i.naturalWidth === 0);
                return {
                    h1Text: h1 ? h1.innerText.trim() : '',
                    h1Visible: !!(h1Rect && h1Rect.width > 0 && h1Rect.height > 0),
                    imgCount: imgs.length,
                    brokenImgs
                };
            }"""
        )
        if not hero_info["h1Visible"]:
            failures.append(f"Hero heading not visible: {hero_info}")
        if hero_info["brokenImgs"]:
            failures.append(f"Broken images detected: {hero_info['brokenImgs']}")

        err_summary = errs.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v6-creator-persona.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["creator_persona"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "hero_info": hero_info,
            "overflow": overflow,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_prism_optics(browser: Browser, report: dict[str, Any]) -> None:
    log("5) Verifying Prism Optics (1440x900)...")
    context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = context.new_page()
    errs = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(f"{BASE_URL}/templates/prism-optics/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(1000)

        mode1 = page.locator('[data-testid="optics-mode-1"]')
        mode0 = page.locator('[data-testid="optics-mode-0"]')
        if mode1.count() == 0 or mode0.count() == 0:
            failures.append("optics-mode-1 or optics-mode-0 button not found")
        else:
            mode1.click()
            page.wait_for_timeout(400)
            mode0.click()
            page.wait_for_timeout(500)

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Horizontal overflow: {overflow}")

        canvases = check_canvas_info(page)
        if canvases["count"] == 0 or not any(c["visible"] for c in canvases["items"]):
            failures.append(f"FlutedGlassShader canvas not visible: {canvases}")

        err_summary = errs.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime/WebGL errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v6-prism-optics.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["prism_optics"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "overflow": overflow,
            "canvases": canvases,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_depth_tunnel(browser: Browser, report: dict[str, Any]) -> None:
    log("6) Verifying Depth Tunnel (1440x900)...")
    context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = context.new_page()
    errs = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(f"{BASE_URL}/templates/depth-tunnel/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(800)

        stop2 = page.locator('[data-testid="tunnel-stop-2"]')
        if stop2.count() == 0:
            failures.append('data-testid="tunnel-stop-2" not found')
            stop2_text = ""
        else:
            stop2_text = (stop2.inner_text() or "").strip()
            stop2.click()
            page.wait_for_timeout(700)

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Horizontal overflow: {overflow}")

        err_summary = errs.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v6-depth-tunnel.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["depth_tunnel"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "tunnel_stop_2_text": stop2_text,
            "overflow": overflow,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_whiteboard_e2e(browser: Browser, report: dict[str, Any]) -> None:
    log("7) Verifying Whiteboard 3 Fixes E2E + /projects Hub...")
    context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = context.new_page()
    errs = ErrorCollector(page)
    failures: list[str] = []
    details: dict[str, Any] = {}

    try:
        # 7a) Newline Fix on /templates/agency/
        page.goto(f"{BASE_URL}/templates/agency/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(800)
        agency_text = page.evaluate("() => document.body.innerText || ''")
        agency_literal_newlines = LITERAL_NEWLINE_RE.findall(agency_text)
        details["agency_literal_newlines"] = agency_literal_newlines
        if agency_literal_newlines:
            failures.append(f"Literal \\n or /n found in /templates/agency/: {agency_literal_newlines}")

        # 7b) Selection Clipping + Unsaved Exit Modal + /projects Hub
        page.goto(
            f"{BASE_URL}/templates/creator-persona/?edit=1",
            wait_until="networkidle",
            timeout=30000,
        )
        page.wait_for_timeout(900)

        edit_mode_from_query = page.locator("aside").count() > 0
        details["edit_mode_from_query"] = edit_mode_from_query
        if not edit_mode_from_query:
            failures.append(
                "?edit=1 did not enter edit mode (WhiteboardProvider useEffect resets mode to preview after child TemplatePreviewStage useEffect)"
            )
            # Fallback click so we can still verify the remaining whiteboard E2E checks & capture v6-projects-hub.png
            edit_toggle = page.locator('button:has-text("编辑白板")').first
            if edit_toggle.count() > 0:
                edit_toggle.click()
                page.wait_for_timeout(600)

        # Find a visible heading h1[data-ms-id] or h2[data-ms-id]
        heading_info = page.evaluate(
            """() => {
                const candidates = Array.from(document.querySelectorAll('h1[data-ms-id], h2[data-ms-id]'));
                for (const el of candidates) {
                    const r = el.getBoundingClientRect();
                    if (r.width > 20 && r.height > 10 && r.top >= 48 && r.bottom <= window.innerHeight) {
                        return {
                            msId: el.getAttribute('data-ms-id'),
                            tag: el.tagName.toLowerCase(),
                            text: el.innerText.trim(),
                            rect: { x: r.x, y: r.y, w: r.width, h: r.height }
                        };
                    }
                }
                return null;
            }"""
        )
        details["selected_heading"] = heading_info
        if not heading_info:
            failures.append("No visible h1[data-ms-id] or h2[data-ms-id] found in creator-persona?edit=1")
        else:
            ms_id = heading_info["msId"]
            heading_loc = page.locator(f'[data-ms-id="{ms_id}"]').first
            heading_loc.click()
            page.wait_for_timeout(400)

            # Scroll down 1200px and verify NO selection box overlaps top bar (y < 48)
            page.evaluate("() => window.scrollTo(0, 1200)")
            page.wait_for_timeout(400)

            clip_check = page.evaluate(
                """() => {
                    const handle = document.querySelector('button[aria-label="拖拽缩放元素"]');
                    const overlayContainer = handle ? handle.closest('[data-wb-chrome="true"]') : null;
                    const selBox = handle ? handle.parentElement : null;

                    let overlayRect = null;
                    let overlayOverflow = null;
                    let rawSelRect = null;
                    let clippedTop = null;
                    let visibleOverlapTopBar = false;

                    if (overlayContainer) {
                        const cr = overlayContainer.getBoundingClientRect();
                        overlayRect = { top: cr.top, left: cr.left, width: cr.width, height: cr.height };
                        overlayOverflow = getComputedStyle(overlayContainer).overflow;
                    }
                    if (selBox) {
                        const sr = selBox.getBoundingClientRect();
                        rawSelRect = { top: sr.top, bottom: sr.bottom, left: sr.left, width: sr.width, height: sr.height };
                        if (overlayContainer && overlayOverflow === 'hidden') {
                            const cr = overlayContainer.getBoundingClientRect();
                            const effTop = Math.max(sr.top, cr.top);
                            const effBottom = Math.min(sr.bottom, cr.bottom);
                            clippedTop = effTop;
                            if (effBottom > effTop && effTop < 47.5) {
                                visibleOverlapTopBar = true;
                            }
                        } else if (sr.bottom > 0 && sr.top < 47.5) {
                            visibleOverlapTopBar = true;
                        }
                    }

                    // Also check elementsFromPoint across the top bar (y = 24)
                    const topBarPoints = [360, 560, 720, 900, 1080];
                    const topBarIntrusion = [];
                    for (const x of topBarPoints) {
                        const els = document.elementsFromPoint(x, 24);
                        for (const el of els) {
                            const cls = typeof el.className === 'string' ? el.className : '';
                            if (cls.includes('border-[#38BDF8]') || el.getAttribute('aria-label') === '拖拽缩放元素') {
                                topBarIntrusion.push({ x, tag: el.tagName, cls });
                            }
                        }
                    }

                    return {
                        scrollY: window.scrollY,
                        hasSelectionBox: !!selBox,
                        overlayRect,
                        overlayOverflow,
                        rawSelRect,
                        clippedTop,
                        visibleOverlapTopBar,
                        topBarIntrusion
                    };
                }"""
            )
            details["selection_clip_check"] = clip_check
            if clip_check["visibleOverlapTopBar"] or clip_check["topBarIntrusion"]:
                failures.append(f"Selection box overlapped top bar (y < 48): {clip_check}")

            # Scroll back up
            page.evaluate("() => window.scrollTo(0, 0)")
            page.wait_for_timeout(400)

            # Edit the heading in right inspector <textarea> with 2-line string
            textarea = page.locator('aside textarea, textarea[placeholder*="输入文案"]').first
            if textarea.count() == 0:
                failures.append("Right inspector <textarea> not found after selecting heading")
            else:
                new_text = "林序设计工坊\n用代码雕刻光影"
                textarea.fill(new_text)
                page.wait_for_timeout(450)

                dirty_badge = page.locator('[data-testid="whiteboard-dirty-badge"]')
                dirty_visible = dirty_badge.is_visible() and ("未保存" in (dirty_badge.inner_text() or ""))
                details["dirty_badge_visible"] = dirty_visible
                if not dirty_visible:
                    failures.append('Expected "未保存" dirty badge to be visible after edit')

                canvas_heading_text = heading_loc.inner_text() or ""
                canvas_literal_nl = LITERAL_NEWLINE_RE.findall(canvas_heading_text)
                details["canvas_heading_text_after_edit"] = canvas_heading_text
                details["canvas_literal_nl_after_edit"] = canvas_literal_nl
                if "林序设计工坊" not in canvas_heading_text or "用代码雕刻光影" not in canvas_heading_text:
                    failures.append(f"Edited 2-line text did not render on canvas: {canvas_heading_text!r}")
                if canvas_literal_nl:
                    failures.append(f"Literal \\n or /n rendered on canvas after edit: {canvas_heading_text!r}")

                # Click ← 返回 in WhiteboardTopBar
                back_btn = page.locator('[aria-label="返回首页"]').first
                if back_btn.count() == 0:
                    failures.append('Back button (aria-label="返回首页") not found in WhiteboardTopBar')
                else:
                    back_btn.click()
                    page.wait_for_timeout(400)

                    exit_modal = page.locator('[data-testid="unsaved-exit-modal"]')
                    modal_visible = exit_modal.is_visible()
                    details["unsaved_exit_modal_visible"] = modal_visible
                    if not modal_visible:
                        failures.append('data-testid="unsaved-exit-modal" did not appear on clicking 返回')
                    else:
                        save_leave_btn = page.locator('[data-testid="modal-save-and-leave"]')
                        save_leave_btn.click()
                        page.wait_for_load_state("networkidle", timeout=15000)
                        page.wait_for_timeout(600)
                        details["url_after_save_and_leave"] = page.url

                        # Open /motion-studio-web/v2/projects/
                        page.goto(f"{BASE_URL}/projects/", wait_until="networkidle", timeout=30000)
                        page.wait_for_timeout(800)

                        projects_overflow = check_overflow(page)
                        details["projects_overflow"] = projects_overflow
                        if projects_overflow["hasOverflow"]:
                            failures.append(f"/projects/ horizontal overflow: {projects_overflow}")

                        continue_btn = page.locator('a:has-text("继续白板编辑"), button:has-text("继续白板编辑")').first
                        card_found = continue_btn.count() > 0 and continue_btn.is_visible()
                        details["saved_project_card_found"] = card_found

                        shot_path = SCREENSHOT_DIR / "v6-projects-hub.png"
                        page.screenshot(path=str(shot_path), full_page=False)
                        details["screenshot"] = str(shot_path)

                        if not card_found:
                            failures.append("Newly saved project card with '继续白板编辑' not found on /projects/")
                        else:
                            continue_btn.click()
                            page.wait_for_load_state("networkidle", timeout=20000)
                            page.wait_for_timeout(1200)
                            wait_preloader_gone(page, 2600)
                            details["url_after_continue_edit"] = page.url

                            restored_body = page.evaluate("() => document.body.innerText || ''")
                            restored_ok = (
                                "林序设计工坊" in restored_body
                                and "用代码雕刻光影" in restored_body
                                and len(LITERAL_NEWLINE_RE.findall(restored_body)) == 0
                            )
                            details["restored_text_ok"] = restored_ok
                            if not restored_ok:
                                failures.append(
                                    "Saved 2-line text '林序设计工坊' / '用代码雕刻光影' did not restore cleanly after clicking 继续白板编辑"
                                )

        err_summary = errs.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        report["checks"]["whiteboard_e2e"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "details": details,
            "errors": err_summary,
            "screenshot": details.get("screenshot", str(SCREENSHOT_DIR / "v6-projects-hub.png")),
        }
    finally:
        context.close()


def verify_particle_mobile(browser: Browser, report: dict[str, Any]) -> None:
    log("8) Verifying Particle Morph Mobile (390x844)...")
    context = browser.new_context(
        viewport={"width": 390, "height": 844},
        device_scale_factor=2,
        is_mobile=True,
        has_touch=True,
    )
    page = context.new_page()
    errs = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(f"{BASE_URL}/templates/particle-morph/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(1000)
        wait_preloader_gone(page, 2600)
        page.wait_for_timeout(300)

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Mobile horizontal overflow: {overflow}")

        err_summary = errs.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v6-particle-mobile.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["particle_mobile"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "overflow": overflow,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def main() -> int:
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    if not OUT_DIR.is_dir():
        log(f"ERROR: Static export dir not found: {OUT_DIR}")
        return 2

    server = ReusableThreadingHTTPServer((HOST, PORT), SubpathStaticHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    log(f"Serving {OUT_DIR} at {BASE_URL}/")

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
                verify_home_desktop(browser, report)
                verify_particle_morph(browser, report)
                verify_morph_3d(browser, report)
                verify_creator_persona(browser, report)
                verify_prism_optics(browser, report)
                verify_depth_tunnel(browser, report)
                verify_whiteboard_e2e(browser, report)
                verify_particle_mobile(browser, report)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        log("HTTP server shut down cleanly.")

    all_passed = all(c.get("passed", False) for c in report["checks"].values())
    report["all_passed"] = all_passed

    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if all_passed else 1


if __name__ == "__main__":
    sys.exit(main())
