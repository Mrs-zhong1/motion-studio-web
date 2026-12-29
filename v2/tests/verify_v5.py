#!/usr/bin/env python3
"""
Motion Studio V5.2 — Independent Headless Playwright QA & Visual Verification Suite.

Serves `v2/out/` under `/motion-studio-web/v2/` on `http://127.0.0.1:3107`
(always shut down cleanly in `finally`) and verifies:
  1. v5-home-desktop.png (1440x900 at /motion-studio-web/v2/):
     - `cinema-stage` (`光影剧场`) spotlighted as #1
     - 0 horizontal overflow, 0 console/page/WebGL/HTTP>=400 errors
     - 0 forbidden third-party brand strings in document.body.innerText
  2. v5-cinema-0pct.png (1440x900 at /motion-studio-web/v2/templates/cinema-stage/):
     - Preloader finishes (~2.5s), 0 console/page/WebGL/HTTP>=400 errors
     - 0 horizontal overflow, native cursor (not cursor: none)
  3. v5-cinema-30pct.png:
     - Smooth scroll to ~30% of document height (clip-path cinema frame expands), wait 600ms
  4. v5-cinema-65pct.png:
     - Scroll to ~65% of document height (editorial gallery section), wait 600ms
  5. v5-workbench-3pane.png (True "指哪打哪" Universal Workbench Verification):
     - Toggle Edit Mode in WhiteboardTopBar
     - Verify 3-pane Studio Workbench (Left panel + Center canvas + Right inspector)
       and NO old bottom FloatingInspector
     - Scroll to gallery section with multiple img[data-ms-id^="img-"]
     - Click a visible gallery <img> -> StudioRightInspector shows input[data-testid="element-image-upload"]
     - Drag that exact gallery <img> by (+70px, -30px) -> assert |dx| > 20
     - Upload fashion-02.png into input[data-testid="element-image-upload"] -> assert ONLY that
       <img> src starts with data:image/, while other gallery <img>s and page bg are untouched
     - Click `+ 文字` in StudioLeftPanel -> assert [data-freeform-node="true"] appears
     - Capture v5-workbench-3pane.png
     - Switch back to Preview Mode -> assert replaced <img> src and [data-freeform-node="true"] persist
  6. v5-cinema-mobile.png (390x844 at /motion-studio-web/v2/templates/cinema-stage/):
     - Wait for preloader, 0 console/page/HTTP>=400 errors, 0 horizontal overflow
"""

from __future__ import annotations

import http.server
import json
import mimetypes
import posixpath
import re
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
PORT = 3107
BASE_PATH = "/motion-studio-web/v2"
BASE_URL = f"http://{HOST}:{PORT}{BASE_PATH}"

FORBIDDEN_BRAND_RE = re.compile(
    r"豆包|WorkBuddy|DeepSeek|Kimi|Cursor|Trae|Claude|ReactBits|MotionSites",
    re.IGNORECASE,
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
    print(f"[verify_v5] {msg}", file=sys.stderr, flush=True)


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
        if any(pat in lower for pat in WEBGL_ERROR_PATTERNS) and msg.type in ("error", "warning"):
            self.webgl_errors.append(f"[{msg.type}] {text}")

    def _on_pageerror(self, exc: Exception) -> None:
        self.page_errors.append(str(exc))

    def _on_response(self, resp: Any) -> None:
        if resp.status >= 400:
            self.http_errors.append({"status": resp.status, "url": resp.url})

    def _on_requestfailed(self, req: Any) -> None:
        failure = req.failure or "unknown"
        # Ignore benign aborted navigations if any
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


def wait_for_preloader(page: Page, wait_ms: int = 2600) -> None:
    page.wait_for_timeout(wait_ms)
    # Also poll briefly in case curtain is still fading
    for _ in range(10):
        curtain_visible = page.evaluate(
            """() => {
                const c = document.querySelector('#cs-curtain, .preloader, #preloader');
                if (!c) return false;
                const st = getComputedStyle(c);
                return st.display !== 'none' && parseFloat(st.opacity || '1') > 0.05 && st.pointerEvents !== 'none';
            }"""
        )
        if not curtain_visible:
            break
        page.wait_for_timeout(250)


def verify_home_desktop(browser: Browser, report: dict[str, Any]) -> None:
    log("1) Verifying Home Desktop (1440x900)...")
    context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = context.new_page()
    errs = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(f"{BASE_URL}/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(800)

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Horizontal overflow: {overflow}")

        body_text = page.evaluate("() => document.body.innerText || ''")
        brand_matches = sorted(set(FORBIDDEN_BRAND_RE.findall(body_text)))
        if brand_matches:
            failures.append(f"Forbidden third-party brand strings found: {brand_matches}")

        # Verify cinema-stage (光影剧场) is spotlighted as #1
        spotlight_info = page.evaluate(
            """() => {
                const links = Array.from(document.querySelectorAll('a[href*="/templates/"]'));
                const templateLinks = links.map((a, idx) => ({
                    index: idx,
                    href: a.getAttribute('href') || '',
                    text: (a.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 140),
                    rect: a.getBoundingClientRect().toJSON()
                }));
                const firstLink = templateLinks[0] || null;
                const firstCard = document.querySelector('[data-template-id], article, section a[href*="/templates/"]');
                const hasCinemaText = (document.body.innerText || '').includes('光影剧场');
                return {
                    totalTemplateLinks: templateLinks.length,
                    firstLink,
                    top3Links: templateLinks.slice(0, 3),
                    hasCinemaText
                };
            }"""
        )
        first_link = spotlight_info.get("firstLink")
        if not first_link or "cinema-stage" not in first_link.get("href", ""):
            failures.append(
                f"Expected first template link/spotlight to be cinema-stage, got: {first_link}"
            )
        if not spotlight_info.get("hasCinemaText"):
            failures.append("Expected '光影剧场' text on home page")

        err_summary = errs.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime/HTTP errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v5-home-desktop.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["home_desktop"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "overflow": overflow,
            "brand_matches": brand_matches,
            "spotlight": spotlight_info,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_cinema_desktop_and_workbench(browser: Browser, report: dict[str, Any]) -> None:
    log("2-5) Verifying Cinema Stage Desktop (0%, 30%, 65%) + 3-Pane Universal Workbench...")
    context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = context.new_page()
    errs = ErrorCollector(page)

    try:
        # --- 2) cinema-0pct ---
        failures_0: list[str] = []
        page.goto(f"{BASE_URL}/templates/cinema-stage/", wait_until="networkidle", timeout=30000)
        wait_for_preloader(page, 2600)

        overflow_0 = check_overflow(page)
        if overflow_0["hasOverflow"]:
            failures_0.append(f"Horizontal overflow at 0%: {overflow_0}")

        cursor_info = page.evaluate(
            """() => {
                const htmlCursor = getComputedStyle(document.documentElement).cursor;
                const bodyCursor = getComputedStyle(document.body).cursor;
                return { htmlCursor, bodyCursor };
            }"""
        )
        if cursor_info["htmlCursor"] == "none" or cursor_info["bodyCursor"] == "none":
            failures_0.append(f"Non-native cursor detected: {cursor_info}")

        err_0 = errs.summary()
        if err_0["total"] > 0:
            failures_0.append(f"Errors at 0%: {err_0}")

        shot_0 = SCREENSHOT_DIR / "v5-cinema-0pct.png"
        page.screenshot(path=str(shot_0), full_page=False)
        report["checks"]["cinema_0pct"] = {
            "passed": len(failures_0) == 0,
            "failures": failures_0,
            "overflow": overflow_0,
            "cursor": cursor_info,
            "errors": err_0,
            "screenshot": str(shot_0),
        }

        # --- 3) cinema-30pct ---
        log("3) Scrolling smoothly to ~30%...")
        doc_height = page.evaluate("() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)")
        target_30 = int(doc_height * 0.30)
        # Smooth incremental scroll so scroll-driven animations / clip-path update properly
        steps = 12
        for i in range(1, steps + 1):
            y = int(target_30 * i / steps)
            page.evaluate("(y) => window.scrollTo(0, y)", y)
            page.wait_for_timeout(40)
        page.wait_for_timeout(600)

        scroll_30_info = page.evaluate(
            """() => ({
                scrollY: window.scrollY,
                scrollHeight: document.documentElement.scrollHeight,
                ratio: +(window.scrollY / Math.max(1, document.documentElement.scrollHeight)).toFixed(3)
            })"""
        )
        shot_30 = SCREENSHOT_DIR / "v5-cinema-30pct.png"
        page.screenshot(path=str(shot_30), full_page=False)
        report["checks"]["cinema_30pct"] = {
            "passed": errs.summary()["total"] == 0,
            "scroll": scroll_30_info,
            "errors": errs.summary(),
            "screenshot": str(shot_30),
        }

        # --- 4) cinema-65pct ---
        log("4) Scrolling to ~65% (editorial gallery)...")
        target_65 = int(doc_height * 0.65)
        for i in range(1, 11):
            y = int(target_30 + (target_65 - target_30) * i / 10)
            page.evaluate("(y) => window.scrollTo(0, y)", y)
            page.wait_for_timeout(35)
        page.wait_for_timeout(600)

        scroll_65_info = page.evaluate(
            """() => ({
                scrollY: window.scrollY,
                scrollHeight: document.documentElement.scrollHeight,
                ratio: +(window.scrollY / Math.max(1, document.documentElement.scrollHeight)).toFixed(3)
            })"""
        )
        shot_65 = SCREENSHOT_DIR / "v5-cinema-65pct.png"
        page.screenshot(path=str(shot_65), full_page=False)
        report["checks"]["cinema_65pct"] = {
            "passed": errs.summary()["total"] == 0,
            "scroll": scroll_65_info,
            "errors": errs.summary(),
            "screenshot": str(shot_65),
        }

        # --- 5) True "指哪打哪" Universal Workbench Verification ---
        log("5) Testing 3-Pane Universal Workbench...")
        wb_failures: list[str] = []
        wb_metrics: dict[str, Any] = {}

        # Click Edit Mode toggle in WhiteboardTopBar
        edit_btn = page.locator('[aria-label="白板模式切换"] button', has_text="编辑白板").first
        edit_btn.click(timeout=10000)
        page.wait_for_timeout(800)

        # Verify 3-pane Studio Workbench is visible and NO old FloatingInspector exists
        left_panel = page.locator('[aria-label="左侧插入与图层面板"]')
        right_panel = page.locator('[aria-label="右侧属性与动效面板"]')
        old_inspector_count = (
            page.locator('[aria-label="白板编辑提示栏"]').count()
            + page.locator('[aria-label^="正在编辑："]').count()
        )

        left_visible = left_panel.is_visible()
        right_visible = right_panel.is_visible()
        left_box = left_panel.bounding_box() if left_visible else None
        right_box = right_panel.bounding_box() if right_visible else None

        wb_metrics["left_panel_visible"] = left_visible
        wb_metrics["right_panel_visible"] = right_visible
        wb_metrics["left_panel_box"] = left_box
        wb_metrics["right_panel_box"] = right_box
        wb_metrics["old_floating_inspector_count"] = old_inspector_count

        if not left_visible:
            wb_failures.append("StudioLeftPanel is not visible in Edit Mode")
        if not right_visible:
            wb_failures.append("StudioRightInspector is not visible in Edit Mode")
        if old_inspector_count > 0:
            wb_failures.append(f"Old bottom FloatingInspector still present (count={old_inspector_count})")
        if left_box and right_box:
            # Center canvas should have clear room between left and right panels
            center_gap = right_box["x"] - (left_box["x"] + left_box["width"])
            wb_metrics["center_canvas_gap_px"] = round(center_gap, 1)
            if center_gap < 400:
                wb_failures.append(f"Center canvas gap too narrow between left & right panels: {center_gap}px")

        # Find gallery images img[data-ms-id^="img-"]
        # Wait briefly for UniversalCanvasOverlay to assign data-ms-id
        page.wait_for_selector('img[data-ms-id^="img-"]', timeout=10000)
        all_imgs_info = page.evaluate(
            """() => {
                const imgs = Array.from(document.querySelectorAll('img[data-ms-id^="img-"]'));
                return imgs.map((img, idx) => {
                    const r = img.getBoundingClientRect();
                    return {
                        idx,
                        id: img.getAttribute('data-ms-id'),
                        src: img.getAttribute('src') || '',
                        width: r.width,
                        height: r.height,
                        top: r.top,
                        naturalWidth: img.naturalWidth
                    };
                });
            }"""
        )
        wb_metrics["total_ms_imgs"] = len(all_imgs_info)
        wb_metrics["initial_imgs"] = all_imgs_info

        if len(all_imgs_info) < 2:
            wb_failures.append(f"Expected multiple img[data-ms-id^='img-'] elements, found {len(all_imgs_info)}")

        # Pick a gallery image (prefer index 1 or later so it's in the gallery section, not just hero)
        candidate_imgs = [im for im in all_imgs_info if im["width"] >= 80 and im["height"] >= 80]
        target_img_meta = candidate_imgs[1] if len(candidate_imgs) >= 2 else (candidate_imgs[0] if candidate_imgs else None)

        if not target_img_meta:
            wb_failures.append("No visible gallery img[data-ms-id^='img-'] with size >= 80x80 found")
        else:
            target_id = target_img_meta["id"]
            wb_metrics["target_img_id"] = target_id
            target_loc = page.locator(f'img[data-ms-id="{target_id}"]').first

            # Scroll the target gallery image smoothly into the center of the viewport
            target_loc.scroll_into_view_if_needed(timeout=10000)
            page.evaluate(
                """(id) => {
                    const el = document.querySelector(`img[data-ms-id="${id}"]`);
                    if (el) el.scrollIntoView({ block: 'center', inline: 'center' });
                }""",
                target_id,
            )
            page.wait_for_timeout(500)

            # Record initial states right before interaction
            initial_box = target_loc.bounding_box()
            initial_src = target_loc.get_attribute("src") or ""
            other_initial_srcs = page.evaluate(
                """(targetId) => {
                    const out = {};
                    document.querySelectorAll('img[data-ms-id^="img-"]').forEach((img) => {
                        const id = img.getAttribute('data-ms-id');
                        if (id && id !== targetId) out[id] = img.getAttribute('src') || '';
                    });
                    return out;
                }""",
                target_id,
            )
            initial_bg_state = page.evaluate(
                """() => {
                    const bg = document.querySelector('#wb-custom-media-bg');
                    return {
                        exists: Boolean(bg),
                        html: bg ? bg.innerHTML.slice(0, 200) : '',
                        bodyBg: getComputedStyle(document.body).backgroundImage
                    };
                }"""
            )
            wb_metrics["initial_box"] = initial_box
            wb_metrics["initial_src"] = initial_src
            wb_metrics["initial_bg_state"] = initial_bg_state

            if not initial_box:
                wb_failures.append(f"Target image {target_id} has no boundingBox after scrollIntoView")
            else:
                cx = initial_box["x"] + initial_box["width"] / 2
                cy = initial_box["y"] + initial_box["height"] / 2

                # 1) Click that exact gallery <img>
                page.mouse.click(cx, cy)
                page.wait_for_timeout(400)

                upload_input = page.locator('input[data-testid="element-image-upload"]')
                upload_input_count = upload_input.count()
                wb_metrics["element_image_upload_present"] = upload_input_count > 0
                if upload_input_count == 0:
                    wb_failures.append(
                        f"Clicking gallery img {target_id} did not reveal input[data-testid='element-image-upload'] in StudioRightInspector"
                    )

                # 2) Drag that exact gallery <img> by (+70px, -30px)
                page.mouse.move(cx, cy)
                page.mouse.down()
                page.mouse.move(cx + 70, cy - 30, steps=12)
                page.mouse.up()
                page.wait_for_timeout(400)

                dragged_box = target_loc.bounding_box()
                wb_metrics["dragged_box"] = dragged_box
                if not dragged_box:
                    wb_failures.append(f"Target image {target_id} lost boundingBox after drag")
                else:
                    dx = dragged_box["x"] - initial_box["x"]
                    dy = dragged_box["y"] - initial_box["y"]
                    wb_metrics["drag_delta"] = {"dx": round(dx, 1), "dy": round(dy, 1)}
                    if abs(dx) <= 20:
                        wb_failures.append(
                            f"Dragging gallery img {target_id} by (+70, -30) did not move horizontally enough: dx={dx:.1f}, dy={dy:.1f}"
                        )

                # 3) Replace ONLY that <img> via input[data-testid="element-image-upload"]
                if upload_input_count > 0:
                    t_upload = time.monotonic()
                    upload_input.first.set_input_files(str(UPLOAD_ASSET))
                    try:
                        page.wait_for_function(
                            """(id) => {
                                const el = document.querySelector(`img[data-ms-id="${id}"]`);
                                return Boolean(el && (el.getAttribute('src') || '').startsWith('data:image/'));
                            }""",
                            arg=target_id,
                            timeout=4000,
                        )
                    except Exception:
                        pass
                    page.wait_for_timeout(200)
                    wb_metrics["upload_apply_ms"] = int((time.monotonic() - t_upload) * 1000)

                    replaced_src = target_loc.get_attribute("src") or ""
                    wb_metrics["replaced_src_prefix"] = replaced_src[:48]
                    if not replaced_src.startswith("data:image/"):
                        wb_failures.append(
                            f"Target image {target_id} src did not become data:image/... after upload; got: {replaced_src[:80]}"
                        )

                    # Assert other gallery <img> elements did NOT get replaced
                    other_after_srcs = page.evaluate(
                        """(targetId) => {
                            const out = {};
                            document.querySelectorAll('img[data-ms-id^="img-"]').forEach((img) => {
                                const id = img.getAttribute('data-ms-id');
                                if (id && id !== targetId) out[id] = img.getAttribute('src') || '';
                            });
                            return out;
                        }""",
                        target_id,
                    )
                    unexpected_changes = []
                    for oid, old_src in other_initial_srcs.items():
                        new_src = other_after_srcs.get(oid, "")
                        if new_src != old_src or new_src.startswith("data:image/"):
                            unexpected_changes.append({"id": oid, "old": old_src[:60], "new": new_src[:60]})
                    wb_metrics["other_imgs_unexpected_changes"] = unexpected_changes
                    if unexpected_changes:
                        wb_failures.append(f"Other gallery images were unexpectedly modified: {unexpected_changes}")

                    # Assert page background did NOT get replaced
                    after_bg_state = page.evaluate(
                        """() => {
                            const bg = document.querySelector('#wb-custom-media-bg');
                            return {
                                exists: Boolean(bg),
                                html: bg ? bg.innerHTML.slice(0, 200) : '',
                                bodyBg: getComputedStyle(document.body).backgroundImage
                            };
                        }"""
                    )
                    wb_metrics["after_bg_state"] = after_bg_state
                    if after_bg_state != initial_bg_state:
                        wb_failures.append(
                            f"Page background changed unexpectedly: before={initial_bg_state}, after={after_bg_state}"
                        )

        # 4) Freeform Insertion (+ 文字)
        freeform_before = page.locator('[data-freeform-node="true"]').count()
        add_text_btn = left_panel.locator("button", has_text="+ 文字").first
        add_text_btn.click(timeout=10000)
        page.wait_for_timeout(500)

        freeform_after = page.locator('[data-freeform-node="true"]').count()
        wb_metrics["freeform_count_before"] = freeform_before
        wb_metrics["freeform_count_after"] = freeform_after
        if freeform_after <= freeform_before:
            wb_failures.append(
                f"Clicking '+ 文字' did not insert a [data-freeform-node='true'] element (before={freeform_before}, after={freeform_after})"
            )

        # Capture v5-workbench-3pane.png showing 3-pane workbench with dragged & replaced gallery image + freeform text node
        shot_wb = SCREENSHOT_DIR / "v5-workbench-3pane.png"
        page.screenshot(path=str(shot_wb), full_page=False)

        # 5) Switch back to Preview Mode and assert persistence
        preview_btn = page.locator('[aria-label="白板模式切换"] button', has_text="浏览").first
        preview_btn.click(timeout=10000)
        page.wait_for_timeout(600)

        preview_freeform_count = page.locator('[data-freeform-node="true"]').count()
        wb_metrics["preview_freeform_count"] = preview_freeform_count
        if preview_freeform_count < freeform_after or preview_freeform_count == 0:
            wb_failures.append(
                f"Freeform node did not persist in Preview Mode (edit={freeform_after}, preview={preview_freeform_count})"
            )

        if target_img_meta:
            target_id = target_img_meta["id"]
            preview_src = page.evaluate(
                """(id) => {
                    const el = document.querySelector(`img[data-ms-id="${id}"]`);
                    return el ? (el.getAttribute('src') || '') : null;
                }""",
                target_id,
            )
            wb_metrics["preview_target_src_prefix"] = (preview_src or "")[:48]
            if not preview_src or not preview_src.startswith("data:image/"):
                wb_failures.append(
                    f"Replaced gallery img {target_id} src did not persist in Preview Mode: {str(preview_src)[:80]}"
                )

        wb_errors = errs.summary()
        if wb_errors["total"] > 0:
            wb_failures.append(f"Errors during workbench flow: {wb_errors}")

        report["checks"]["workbench_3pane"] = {
            "passed": len(wb_failures) == 0,
            "failures": wb_failures,
            "metrics": wb_metrics,
            "errors": wb_errors,
            "screenshot": str(shot_wb),
        }
    finally:
        context.close()


def verify_cinema_mobile(browser: Browser, report: dict[str, Any]) -> None:
    log("6) Verifying Cinema Stage Mobile (390x844)...")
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
        page.goto(f"{BASE_URL}/templates/cinema-stage/", wait_until="networkidle", timeout=30000)
        wait_for_preloader(page, 2600)

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Mobile horizontal overflow: {overflow}")

        err_summary = errs.summary()
        if err_summary["total"] > 0:
            failures.append(f"Mobile errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v5-cinema-mobile.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["cinema_mobile"] = {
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
    if not UPLOAD_ASSET.is_file():
        log(f"ERROR: Upload asset not found: {UPLOAD_ASSET}")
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
                verify_cinema_desktop_and_workbench(browser, report)
                verify_cinema_mobile(browser, report)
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
