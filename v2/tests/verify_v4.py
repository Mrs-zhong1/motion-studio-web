#!/usr/bin/env python3
"""
Motion Studio V4 — Headless Playwright Verification Suite.

Serves `v2/out/` under `/motion-studio-web/v2/` on `127.0.0.1:3106`
(always shut down in `finally`) and verifies:
  1. /motion-studio-web/v2/ (Desktop 1440x900 & Mobile 390x844)
     - ZERO custom circle cursor DOM (no `pointer-events-none fixed` magnetic cursor overlay)
     - ZERO third-party brand names: 豆包, WorkBuddy, DeepSeek, Kimi, ReactBits, MotionSites
     - 0 console/page/HTTP>=400 errors, 0 horizontal overflow, all images loaded
     - Save v4-home-desktop.png
  2. /motion-studio-web/v2/templates/spatial-3d/ (Desktop 1440x900 & Mobile 390x844)
     - Wait for preloader to lift; verify crisp architectural photography stage (NO torus knot!),
       0 errors, 0 overflow; save v4-spatial-desktop.png
     - Click `✨ 编辑白板`:
       - Locate `[data-wb-slot="hero-headline"]` (or first headline slot), record boundingBox(),
         drag with page.mouse by (+90, +45), assert new_box["x"] > old_box["x"] + 40 and
         new_box["y"] > old_box["y"] + 20
       - Select stage/background canvas, upload fashion-02.png into
         `input[data-testid="whiteboard-image-upload"]`, verify custom media controls appear
         (`电影推镜` / `液态波纹` / `清除自定义图片`), click `液态波纹` and verify 0 WebGL/console errors
       - Save v4-whiteboard-drag-upload.png
  3. /motion-studio-web/v2/templates/infinite-portfolio/ (Desktop 1440x900 & Mobile 390x844)
     - 0 errors, 0 overflow, click `查看履历与联系` modal and verify modal_box["y"] >= 48
     - Save v4-infinite-desktop.png
  4. /motion-studio-web/v2/templates/interactive-pitch/ (Desktop 1440x900 & Mobile 390x844)
     - 0 errors, 0 overflow, click `乐观` scenario pill and verify live update
     - Save v4-pitch-desktop.png
"""

from __future__ import annotations

import http.server
import json
import mimetypes
import posixpath
import sys
import threading
import time
import urllib.parse
from pathlib import Path
from typing import Any

from playwright.sync_api import Browser, Page, sync_playwright

V2_DIR = Path("/home/antigravity/motion-studio-web/v2")
OUT_DIR = V2_DIR / "out"
UPLOAD_ASSET = V2_DIR / "public/assets/templates/fashion-02.png"
SCREENSHOT_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "d4a2561b-65ee-4741-b809-fcfa1073fa5e/v2_screenshots"
)
HOST = "127.0.0.1"
PORT = 3106
BASE_PATH = "/motion-studio-web/v2"
BASE_URL = f"http://{HOST}:{PORT}{BASE_PATH}"

FORBIDDEN_BRANDS = [
    "豆包",
    "WorkBuddy",
    "DeepSeek",
    "Kimi",
    "ReactBits",
    "MotionSites",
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
    print(f"[verify_v4] {msg}", file=sys.stderr, flush=True)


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


class ReusableThreadingHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_static_server() -> tuple[ReusableThreadingHTTPServer, threading.Thread]:
    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("application/javascript", ".mjs")
    mimetypes.add_type("text/css", ".css")
    mimetypes.add_type("image/svg+xml", ".svg")
    mimetypes.add_type("image/webp", ".webp")
    mimetypes.add_type("font/woff2", ".woff2")
    server = ReusableThreadingHTTPServer((HOST, PORT), SubpathStaticHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    log(f"Static server listening at {BASE_URL}/ -> {OUT_DIR}")
    return server, thread


class Telemetry:
    def __init__(self) -> None:
        self.console_errors: list[str] = []
        self.page_errors: list[str] = []
        self.http_errors: list[dict[str, Any]] = []
        self.hydration_errors: list[str] = []
        self.webgl_errors: list[str] = []

    def attach(self, page: Page) -> None:
        def on_console(msg: Any) -> None:
            msg_type = msg.type
            text = msg.text
            lower = text.lower()
            if any(p in lower for p in HYDRATION_PATTERNS):
                self.hydration_errors.append(f"[{msg_type}] {text}")
            if msg_type == "error":
                self.console_errors.append(text)
                if any(p in lower for p in WEBGL_ERROR_PATTERNS):
                    self.webgl_errors.append(text)

        def on_pageerror(err: Any) -> None:
            text = str(err)
            lower = text.lower()
            self.page_errors.append(text)
            if any(p in lower for p in HYDRATION_PATTERNS):
                self.hydration_errors.append(f"[pageerror] {text}")
            if any(p in lower for p in WEBGL_ERROR_PATTERNS):
                self.webgl_errors.append(text)

        def on_response(resp: Any) -> None:
            if resp.status >= 400:
                self.http_errors.append({"status": resp.status, "url": resp.url})

        page.on("console", on_console)
        page.on("pageerror", on_pageerror)
        page.on("response", on_response)

    def summary(self) -> dict[str, Any]:
        return {
            "console_errors": list(self.console_errors),
            "page_errors": list(self.page_errors),
            "http_errors": list(self.http_errors),
            "hydration_errors": list(self.hydration_errors),
            "webgl_errors": list(self.webgl_errors),
        }

    def is_clean(self) -> bool:
        return (
            not self.console_errors
            and not self.page_errors
            and not self.http_errors
            and not self.hydration_errors
            and not self.webgl_errors
        )


def check_layout_and_images(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const docEl = document.documentElement;
            const overflowPx = Math.max(0, docEl.scrollWidth - window.innerWidth);
            const imgs = Array.from(document.querySelectorAll('img'));
            const brokenImgs = [];
            let loadedCount = 0;
            for (const img of imgs) {
                const style = window.getComputedStyle(img);
                const hidden = style.display === 'none' || style.visibility === 'hidden';
                if (img.complete && img.naturalWidth > 0) {
                    loadedCount += 1;
                } else if (!hidden) {
                    brokenImgs.push({
                        src: img.getAttribute('src') || '',
                        currentSrc: img.currentSrc || '',
                        complete: img.complete,
                        naturalWidth: img.naturalWidth,
                    });
                }
            }
            return {
                innerWidth: window.innerWidth,
                scrollWidth: docEl.scrollWidth,
                overflowPx,
                totalImgs: imgs.length,
                loadedImgs: loadedCount,
                brokenImgs,
            };
        }"""
    )


def check_custom_cursor_dom(page: Page) -> list[dict[str, Any]]:
    """Detect any custom circle/magnetic cursor overlay (`pointer-events-none fixed`)."""
    return page.evaluate(
        """() => {
            const suspects = [];
            const all = Array.from(document.querySelectorAll('*'));
            for (const el of all) {
                const cls = typeof el.className === 'string' ? el.className : '';
                const hasDataCursor = Array.from(el.attributes).some(
                    (a) => a.name.toLowerCase().includes('cursor')
                );
                const isFixedPointerNone =
                    cls.includes('pointer-events-none') && cls.includes('fixed');
                if (hasDataCursor) {
                    suspects.push({
                        reason: 'data-cursor-attr',
                        tag: el.tagName,
                        className: cls.slice(0, 160),
                    });
                    continue;
                }
                if (isFixedPointerNone) {
                    const rect = el.getBoundingClientRect();
                    const style = window.getComputedStyle(el);
                    const isSmallCircle =
                        cls.includes('rounded-full') &&
                        rect.width > 0 && rect.width <= 120 &&
                        rect.height > 0 && rect.height <= 120;
                    const looksLikeCursor =
                        cls.toLowerCase().includes('cursor') ||
                        (isSmallCircle && (parseInt(style.zIndex || '0', 10) >= 50 || cls.includes('z-[')));
                    if (looksLikeCursor) {
                        suspects.push({
                            reason: 'fixed-pointer-events-none-circle',
                            tag: el.tagName,
                            className: cls.slice(0, 160),
                            width: rect.width,
                            height: rect.height,
                            zIndex: style.zIndex,
                        });
                    }
                }
            }
            return suspects;
        }"""
    )


def check_forbidden_brands(page: Page) -> list[str]:
    body_text = page.evaluate("() => document.body ? document.body.innerText : ''")
    found = []
    lower_body = body_text.lower()
    for brand in FORBIDDEN_BRANDS:
        if brand.lower() in lower_body:
            found.append(brand)
    return found


def open_context(browser: Browser, width: int, height: int) -> tuple[Any, Page, Telemetry]:
    context = browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=1,
    )
    page = context.new_page()
    telemetry = Telemetry()
    telemetry.attach(page)
    return context, page, telemetry


def verify_home(browser: Browser, results: dict[str, Any], failures: list[str]) -> None:
    url = f"{BASE_URL}/"
    home_res: dict[str, Any] = {}

    for label, (w, h) in [("desktop", (1440, 900)), ("mobile", (390, 844))]:
        log(f"[1/4] Home ({label} {w}x{h}) -> {url}")
        ctx, page, tel = open_context(browser, w, h)
        try:
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(1200)
            # Scroll down and back up to trigger lazy-loaded images
            page.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
            page.wait_for_timeout(800)
            page.evaluate("() => window.scrollTo(0, 0)")
            page.wait_for_timeout(600)

            layout = check_layout_and_images(page)
            cursors = check_custom_cursor_dom(page)
            brands = check_forbidden_brands(page)

            if label == "desktop":
                shot = SCREENSHOT_DIR / "v4-home-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                log(f"Saved {shot}")

            home_res[label] = {
                "layout": layout,
                "custom_cursors": cursors,
                "forbidden_brands": brands,
                "telemetry": tel.summary(),
            }

            if not tel.is_clean():
                failures.append(f"Home ({label}) telemetry errors: {tel.summary()}")
            if layout["overflowPx"] > 1:
                failures.append(f"Home ({label}) horizontal overflow: {layout['overflowPx']}px")
            if layout["brokenImgs"]:
                failures.append(f"Home ({label}) broken images: {layout['brokenImgs']}")
            if cursors:
                failures.append(f"Home ({label}) custom circle cursor DOM found: {cursors}")
            if brands:
                failures.append(f"Home ({label}) forbidden brand strings found: {brands}")
        finally:
            ctx.close()

    results["home"] = home_res


def wait_for_preloader_lift(page: Page, timeout_ms: int = 8000) -> None:
    """Wait until the cinematic preloader finishes and lifts out of the way."""
    deadline = time.time() + timeout_ms / 1000.0
    while time.time() < deadline:
        blocking = page.evaluate(
            """() => {
                const els = Array.from(document.querySelectorAll('[data-preloader], [aria-label*="加载"], [aria-label*="帷幕"]'));
                for (const el of els) {
                    const style = window.getComputedStyle(el);
                    if (style.display !== 'none' && parseFloat(style.opacity || '1') > 0.05) {
                        return true;
                    }
                }
                return false;
            }"""
        )
        if not blocking:
            break
        page.wait_for_timeout(200)
    page.wait_for_timeout(1500)


def verify_spatial_3d(browser: Browser, results: dict[str, Any], failures: list[str]) -> None:
    url = f"{BASE_URL}/templates/spatial-3d/"
    spatial_res: dict[str, Any] = {}

    for label, (w, h) in [("desktop", (1440, 900)), ("mobile", (390, 844))]:
        log(f"[2/4] Spatial-3D ({label} {w}x{h}) -> {url}")
        ctx, page, tel = open_context(browser, w, h)
        try:
            page.goto(url, wait_until="networkidle", timeout=30000)
            wait_for_preloader_lift(page)

            layout = check_layout_and_images(page)
            cursors = check_custom_cursor_dom(page)
            brands = check_forbidden_brands(page)

            # Verify architectural photography stage (loaded hero stage img, no torus knot)
            stage_info = page.evaluate(
                r"""() => {
                    const stage = document.querySelector('[data-wb-slot="stage"]') || document.body;
                    const imgs = Array.from(stage.querySelectorAll('img'));
                    const loadedStageImgs = imgs
                        .filter((i) => i.complete && i.naturalWidth > 0)
                        .map((i) => ({ src: i.getAttribute('src'), w: i.naturalWidth, h: i.naturalHeight }));
                    const bodyText = document.body ? document.body.innerText : '';
                    const hasTorusText = /torus\s*knot/i.test(bodyText);
                    return {
                        loadedStageImgs,
                        hasTorusText,
                    };
                }"""
            )

            entry: dict[str, Any] = {
                "layout": layout,
                "custom_cursors": cursors,
                "forbidden_brands": brands,
                "stage_info": stage_info,
            }

            if label == "desktop":
                shot = SCREENSHOT_DIR / "v4-spatial-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                log(f"Saved {shot}")

                # --- Whiteboard Edit Mode: Drag-to-move + Image Upload + Liquid Ripple ---
                log("Entering Whiteboard edit mode on spatial-3d...")
                edit_btn = page.get_by_role("button", name="✨ 编辑白板")
                edit_btn.wait_for(state="visible", timeout=10000)
                edit_btn.click()
                page.wait_for_timeout(500)

                # Locate hero-headline slot
                headline_slot = page.locator('[data-wb-slot="hero-headline"]').first
                if headline_slot.count() == 0:
                    headline_slot = page.locator('[data-wb-slot*="headline"]').first
                headline_slot.wait_for(state="visible", timeout=10000)
                old_box = headline_slot.bounding_box()
                if not old_box:
                    failures.append("Spatial-3D whiteboard: hero-headline boundingBox() is None")
                    entry["drag"] = {"error": "old_box is None"}
                else:
                    start_x = old_box["x"] + old_box["width"] * 0.5
                    start_y = old_box["y"] + old_box["height"] * 0.5
                    end_x = start_x + 90
                    end_y = start_y + 45

                    page.mouse.move(start_x, start_y)
                    page.mouse.down()
                    page.mouse.move(end_x, end_y, steps=12)
                    page.mouse.up()
                    page.wait_for_timeout(400)

                    new_box = headline_slot.bounding_box()
                    entry["drag"] = {
                        "old_box": old_box,
                        "new_box": new_box,
                        "dx": (new_box["x"] - old_box["x"]) if new_box else None,
                        "dy": (new_box["y"] - old_box["y"]) if new_box else None,
                    }
                    log(
                        f"Drag result: old=({old_box['x']:.1f}, {old_box['y']:.1f}) -> "
                        f"new=({new_box['x']:.1f}, {new_box['y']:.1f}) "
                        f"delta=({new_box['x'] - old_box['x']:.1f}, {new_box['y'] - old_box['y']:.1f})"
                    )
                    if (
                        not new_box
                        or not (new_box["x"] > old_box["x"] + 40)
                        or not (new_box["y"] > old_box["y"] + 20)
                    ):
                        failures.append(
                            f"Spatial-3D drag failed: old={old_box}, new={new_box}"
                        )

                # Select background canvas / stage in inspector
                inspector = page.locator('[role="region"]').first
                stage_btn = None
                for candidate_label in ["选背景画布", "背景画布", "背景与图片"]:
                    loc = inspector.get_by_role("button", name=candidate_label, exact=True)
                    if loc.count() > 0 and loc.first.is_visible():
                        stage_btn = loc.first
                        break
                if stage_btn is None:
                    failures.append("Spatial-3D whiteboard: could not find stage selector button")
                else:
                    stage_btn.click()
                    page.wait_for_timeout(400)

                upload_input = page.locator('input[data-testid="whiteboard-image-upload"]')
                upload_input.wait_for(state="attached", timeout=10000)
                upload_input.set_input_files(str(UPLOAD_ASSET))

                # Poll briefly with wait_for_timeout so FileReader + canvas encode completes smoothly
                for _ in range(15):
                    page.wait_for_timeout(400)
                    if inspector.get_by_role("button", name="清除自定义图片", exact=True).count() > 0:
                        break

                # Verify custom media controls appear: 电影推镜 / 液态波纹 / 清除自定义图片
                media_controls = {}
                for ctrl_text in ["电影推镜", "液态波纹", "清除自定义图片"]:
                    ctrl = inspector.get_by_role("button", name=ctrl_text, exact=True).first
                    visible = ctrl.count() > 0 and ctrl.is_visible()
                    media_controls[ctrl_text] = visible
                    if not visible:
                        failures.append(
                            f"Spatial-3D whiteboard: custom media control '{ctrl_text}' not visible after upload"
                        )

                # Click 液态波纹 and verify 0 WebGL/console errors
                ripple_btn = page.get_by_role("button", name="液态波纹")
                if ripple_btn.count() == 0:
                    ripple_btn = page.get_by_text("液态波纹", exact=False).first
                ripple_btn.click()
                page.wait_for_timeout(1200)

                custom_stage_present = page.locator('[data-custom-media-stage]').count() > 0
                entry["upload"] = {
                    "asset": str(UPLOAD_ASSET),
                    "media_controls": media_controls,
                    "custom_stage_present": custom_stage_present,
                }
                if not custom_stage_present:
                    failures.append("Spatial-3D whiteboard: [data-custom-media-stage] not rendered after upload")

                shot_wb = SCREENSHOT_DIR / "v4-whiteboard-drag-upload.png"
                page.screenshot(path=str(shot_wb), full_page=False)
                log(f"Saved {shot_wb}")

            entry["telemetry"] = tel.summary()
            spatial_res[label] = entry

            if not tel.is_clean():
                failures.append(f"Spatial-3D ({label}) telemetry errors: {tel.summary()}")
            if layout["overflowPx"] > 1:
                failures.append(f"Spatial-3D ({label}) horizontal overflow: {layout['overflowPx']}px")
            if layout["brokenImgs"]:
                failures.append(f"Spatial-3D ({label}) broken images: {layout['brokenImgs']}")
            if not stage_info["loadedStageImgs"]:
                failures.append(f"Spatial-3D ({label}) no loaded architectural photography img in stage")
            if stage_info["hasTorusText"]:
                failures.append(f"Spatial-3D ({label}) unexpected TorusKnot reference in DOM")
            if cursors:
                failures.append(f"Spatial-3D ({label}) custom circle cursor DOM found: {cursors}")
            if brands:
                failures.append(f"Spatial-3D ({label}) forbidden brand strings found: {brands}")
        finally:
            ctx.close()

    results["spatial_3d"] = spatial_res


def verify_infinite_portfolio(browser: Browser, results: dict[str, Any], failures: list[str]) -> None:
    url = f"{BASE_URL}/templates/infinite-portfolio/"
    inf_res: dict[str, Any] = {}

    for label, (w, h) in [("desktop", (1440, 900)), ("mobile", (390, 844))]:
        log(f"[3/4] Infinite-Portfolio ({label} {w}x{h}) -> {url}")
        ctx, page, tel = open_context(browser, w, h)
        try:
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(1200)

            layout = check_layout_and_images(page)
            cursors = check_custom_cursor_dom(page)
            brands = check_forbidden_brands(page)

            entry: dict[str, Any] = {
                "layout": layout,
                "custom_cursors": cursors,
                "forbidden_brands": brands,
            }

            # Click `查看履历与联系` and verify modal top y >= 48
            cta = page.get_by_text("查看履历与联系", exact=False).first
            cta.wait_for(state="visible", timeout=10000)
            cta.click()
            page.wait_for_timeout(500)

            dialog = page.locator('[role="dialog"]').first
            dialog.wait_for(state="visible", timeout=10000)
            modal_box = dialog.bounding_box()
            entry["modal_box"] = modal_box
            if not modal_box or modal_box["y"] < 48:
                failures.append(
                    f"Infinite-Portfolio ({label}) modal overlaps 48px top bar: modal_box={modal_box}"
                )
            else:
                log(f"Infinite-Portfolio ({label}) modal_box y={modal_box['y']:.1f} >= 48 OK")

            if label == "desktop":
                shot = SCREENSHOT_DIR / "v4-infinite-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                log(f"Saved {shot}")

            entry["telemetry"] = tel.summary()
            inf_res[label] = entry

            if not tel.is_clean():
                failures.append(f"Infinite-Portfolio ({label}) telemetry errors: {tel.summary()}")
            if layout["overflowPx"] > 1:
                failures.append(f"Infinite-Portfolio ({label}) horizontal overflow: {layout['overflowPx']}px")
            if layout["brokenImgs"]:
                failures.append(f"Infinite-Portfolio ({label}) broken images: {layout['brokenImgs']}")
            if cursors:
                failures.append(f"Infinite-Portfolio ({label}) custom circle cursor DOM found: {cursors}")
            if brands:
                failures.append(f"Infinite-Portfolio ({label}) forbidden brand strings found: {brands}")
        finally:
            ctx.close()

    results["infinite_portfolio"] = inf_res


def verify_interactive_pitch(browser: Browser, results: dict[str, Any], failures: list[str]) -> None:
    url = f"{BASE_URL}/templates/interactive-pitch/"
    pitch_res: dict[str, Any] = {}

    for label, (w, h) in [("desktop", (1440, 900)), ("mobile", (390, 844))]:
        log(f"[4/4] Interactive-Pitch ({label} {w}x{h}) -> {url}")
        ctx, page, tel = open_context(browser, w, h)
        try:
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(1200)

            layout = check_layout_and_images(page)
            cursors = check_custom_cursor_dom(page)
            brands = check_forbidden_brands(page)

            # Capture model section text before clicking `乐观`
            optimistic_btn = page.get_by_role("button", name="乐观").first
            optimistic_btn.scroll_into_view_if_needed()
            page.wait_for_timeout(400)

            before_text = page.evaluate(
                """() => {
                    const sec = document.querySelector('#model') || document.body;
                    return sec.innerText;
                }"""
            )

            optimistic_btn.click()
            page.wait_for_timeout(500)

            after_text = page.evaluate(
                """() => {
                    const sec = document.querySelector('#model') || document.body;
                    return sec.innerText;
                }"""
            )
            live_updated = before_text != after_text
            if not live_updated:
                failures.append(f"Interactive-Pitch ({label}) clicking '乐观' did not update model DOM text")
            else:
                log(f"Interactive-Pitch ({label}) '乐观' scenario live update verified")

            if label == "desktop":
                # Scroll back to top for hero screenshot or keep model? Let's check hero + top cleanly
                page.evaluate("() => window.scrollTo(0, 0)")
                page.wait_for_timeout(500)
                shot = SCREENSHOT_DIR / "v4-pitch-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                log(f"Saved {shot}")

            pitch_res[label] = {
                "layout": layout,
                "custom_cursors": cursors,
                "forbidden_brands": brands,
                "optimistic_live_updated": live_updated,
                "telemetry": tel.summary(),
            }

            if not tel.is_clean():
                failures.append(f"Interactive-Pitch ({label}) telemetry errors: {tel.summary()}")
            if layout["overflowPx"] > 1:
                failures.append(f"Interactive-Pitch ({label}) horizontal overflow: {layout['overflowPx']}px")
            if layout["brokenImgs"]:
                failures.append(f"Interactive-Pitch ({label}) broken images: {layout['brokenImgs']}")
            if cursors:
                failures.append(f"Interactive-Pitch ({label}) custom circle cursor DOM found: {cursors}")
            if brands:
                failures.append(f"Interactive-Pitch ({label}) forbidden brand strings found: {brands}")
        finally:
            ctx.close()

    results["interactive_pitch"] = pitch_res


def main() -> int:
    if not OUT_DIR.is_dir():
        log(f"ERROR: Static export directory missing: {OUT_DIR}")
        return 2
    if not UPLOAD_ASSET.is_file():
        log(f"ERROR: Upload test asset missing: {UPLOAD_ASSET}")
        return 2

    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    server, _thread = start_static_server()
    results: dict[str, Any] = {}
    failures: list[str] = []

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
                verify_home(browser, results, failures)
                verify_spatial_3d(browser, results, failures)
                verify_infinite_portfolio(browser, results, failures)
                verify_interactive_pitch(browser, results, failures)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        log("Static server shut down cleanly.")

    report = {
        "passed": len(failures) == 0,
        "failure_count": len(failures),
        "failures": failures,
        "results": results,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if not failures else 1


if __name__ == "__main__":
    sys.exit(main())
