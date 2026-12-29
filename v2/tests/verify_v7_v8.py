#!/usr/bin/env python3
"""
Motion Studio V7 + V8 — Independent Headless Playwright QA & Visual Verification Suite.

Serves `v2/out/` under `/motion-studio-web/v2/` on `http://127.0.0.1:3109`
(shut down cleanly in `finally`) and verifies:
  1. Problem 3 (Preview Back -> ZERO Unsaved Modal):
     - /templates/morph-studio-3d/ in pure preview mode, wait 800ms, click [aria-label="返回首页"]
     - Assert [data-testid="unsaved-exit-modal"] count == 0 and clean navigation to /motion-studio-web/v2/
  2. Problem 5 & Real Covers (v7-home-real-covers.png + /components/ search & pagination):
     - / (1440x900): [data-testid="home-effects-showcase"] renders <= 6 cards (not 27),
       0 console/page/WebGL/HTTP>=400 errors, 0 overflow, 0 forbidden brands, native OS cursor
     - /components/: [data-testid="components-load-more"] visible (paginated at 12),
       fill [data-testid="components-search-input"] with "长虹玻璃" -> filtered result contains "长虹玻璃"
  3. Problem 1 & 2 (Universal True Delete + Parent Select + Undo + Seamless Blended Effects
     + Mobile Viewport Toggle — v7-blended-effect-workbench.png):
     - /templates/morph-studio-3d/?edit=1 (1440x900), wait 700ms
     - Scroll to [data-ms-card="true"], click inner text/span of first card
     - Click [data-testid="pill-select-parent"] -> click [data-testid="pill-delete-btn"]
     - Assert first card has computed display === "none"
     - Press Control+z -> assert card restores (display !== "none")
     - Click "+ 特效层" in Left Panel -> assert inserted [data-freeform-node="true"] has
       mix-blend-mode != "normal" (expected "screen") and radial-gradient mask-image/-webkit-mask-image
     - Capture v7-blended-effect-workbench.png
     - Click [data-testid="viewport-toggle-mobile"] -> assert center canvas container width <= 400px
  4. Problem 4 (Theme Cohesion — v7-morph3d-cohesive.png):
     - /templates/morph-studio-3d/: body.innerText does NOT contain "数字高定造型画册",
       click [data-testid="form-btn-1"] & [data-testid="look-btn-3"], wait 600ms,
       capture v7-morph3d-cohesive.png
     - /templates/particle-morph/: body.innerText does NOT contain "视觉实验档案",
       [data-testid="particle-burst-btn"] exists & clicks with 0 errors
  5. V8 Showstopper Templates:
     - v8-gravity-playground.png (1440x900)
     - v8-web-os-studio.png (1440x900)
     - v8-scroll-explode.png (1440x900)
     - v8-gravity-mobile.png (390x844)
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
PORT = 3109
BASE_PATH = "/motion-studio-web/v2"
BASE_URL = f"http://{HOST}:{PORT}{BASE_PATH}"

FORBIDDEN_BRAND_RE = re.compile(
    r"豆包|WorkBuddy|DeepSeek|Kimi|Trae|Claude|ReactBits|MotionSites|Unicorn|Jitter|Framer",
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
    print(f"[verify_v7_v8] {msg}", file=sys.stderr, flush=True)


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


def verify_1_preview_back_no_modal(browser: Browser, report: dict[str, Any]) -> None:
    log("Check 1: Problem 3 — Preview Back -> ZERO Unsaved Modal")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        url = f"{BASE_URL}/templates/morph-studio-3d/"
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(800)

        back_btn = page.locator('[aria-label="返回首页"]').first
        if back_btn.count() == 0:
            failures.append('[aria-label="返回首页"] button not found')
            modal_count = -1
            final_url = page.url
        else:
            back_btn.click()
            page.wait_for_timeout(600)
            modal_count = page.locator('[data-testid="unsaved-exit-modal"]').count()
            if modal_count != 0:
                failures.append(f"Expected unsaved-exit-modal count == 0, got {modal_count}")
            try:
                page.wait_for_url(re.compile(rf".*{re.escape(BASE_PATH)}/?$"), timeout=8000)
            except Exception as exc:
                failures.append(f"Did not navigate cleanly to {BASE_PATH}/: current={page.url} ({exc})")
            final_url = page.url

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        report["checks"]["problem3_preview_back"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "unsaved_modal_count": modal_count,
            "final_url": final_url,
            "errors": err_summary,
        }
    finally:
        context.close()


def verify_2_home_and_components(browser: Browser, report: dict[str, Any]) -> None:
    log("Check 2: Problem 5 & Real Covers — Home + /components/ pagination & search")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        # 2a. Home page
        page.goto(f"{BASE_URL}/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(900)

        overflow_home = check_overflow(page)
        cursor_home = check_native_cursor(page)

        body_text = page.evaluate("() => document.body.innerText || ''")
        brand_matches = sorted(set(FORBIDDEN_BRAND_RE.findall(body_text)))

        showcase_info = page.evaluate(
            """() => {
                const section = document.querySelector('[data-testid="home-effects-showcase"]');
                if (!section) return { found: false, cardCount: 0, directGridChildren: 0 };
                const grid = section.querySelector('.grid') || section;
                const cards = section.querySelectorAll('a, article, [data-testid*="effect-card"]');
                const directGridChildren = grid ? grid.children.length : 0;
                return {
                    found: true,
                    directGridChildren,
                    linkOrArticleCount: cards.length,
                };
            }"""
        )

        if not showcase_info["found"]:
            failures.append('[data-testid="home-effects-showcase"] not found on home')
        else:
            card_count = showcase_info["directGridChildren"]
            if card_count == 0 or card_count > 6:
                failures.append(
                    f"Expected home-effects-showcase to render 1..6 cards, got {card_count} "
                    f"(linkOrArticleCount={showcase_info['linkOrArticleCount']})"
                )

        if overflow_home["hasOverflow"]:
            failures.append(f"Home horizontal overflow: {overflow_home}")
        if not cursor_home["isNative"]:
            failures.append(f"Home cursor is not native OS cursor: {cursor_home}")
        if brand_matches:
            failures.append(f"Forbidden brand names on home: {brand_matches}")

        shot_path = SCREENSHOT_DIR / "v7-home-real-covers.png"
        page.screenshot(path=str(shot_path), full_page=False)

        # 2b. /components/ search & pagination
        page.goto(f"{BASE_URL}/components/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(700)

        overflow_comp = check_overflow(page)
        if overflow_comp["hasOverflow"]:
            failures.append(f"/components/ horizontal overflow: {overflow_comp}")

        load_more = page.locator('[data-testid="components-load-more"]')
        load_more_visible = load_more.count() > 0 and load_more.first.is_visible()
        if not load_more_visible:
            failures.append('[data-testid="components-load-more"] is not visible on /components/')

        search_input = page.locator('[data-testid="components-search-input"]')
        filtered_contains = False
        filtered_snippet = ""
        if search_input.count() == 0:
            failures.append('[data-testid="components-search-input"] not found')
        else:
            search_input.first.fill("长虹玻璃")
            page.wait_for_timeout(400)
            comp_text = page.evaluate("() => document.body.innerText || ''")
            filtered_contains = "长虹玻璃" in comp_text
            # Check card count after filtering
            filtered_cards = page.evaluate(
                """() => {
                    const main = document.querySelector('main') || document.body;
                    const text = main.innerText || '';
                    const idx = text.indexOf('长虹玻璃');
                    return {
                        found: idx >= 0,
                        snippet: idx >= 0 ? text.slice(Math.max(0, idx - 30), idx + 80) : ''
                    };
                }"""
            )
            filtered_contains = bool(filtered_cards["found"])
            filtered_snippet = filtered_cards["snippet"]
            if not filtered_contains:
                failures.append('Filtered /components/ result did not contain "长虹玻璃"')

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        report["checks"]["problem5_home_and_components"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "home_overflow": overflow_home,
            "home_cursor": cursor_home,
            "home_forbidden_brands": brand_matches,
            "home_effects_showcase": showcase_info,
            "components_overflow": overflow_comp,
            "components_load_more_visible": load_more_visible,
            "components_search_found_changhong": filtered_contains,
            "components_search_snippet": filtered_snippet,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_3_workbench_delete_undo_blend_mobile(
    browser: Browser, report: dict[str, Any]
) -> None:
    log(
        "Check 3: Problem 1 & 2 — True Delete + Parent Select + Undo + Blended Effects + Mobile Toggle"
    )
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        url = f"{BASE_URL}/templates/morph-studio-3d/?edit=1"
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(700)

        # Scroll to the 5-material cards ([data-ms-card="true"])
        cards = page.locator('[data-ms-card="true"]')
        card_count = cards.count()
        delete_display_after = None
        undo_display_after = None
        first_card_id = None

        if card_count == 0:
            failures.append('No [data-ms-card="true"] elements found on morph-studio-3d/?edit=1')
        else:
            first_card = cards.first
            first_card.scroll_into_view_if_needed()
            page.wait_for_timeout(300)

            first_card_id = first_card.get_attribute("data-ms-id")

            # Click an inner text/span inside the first card (not a wrapper div)
            inner_target = first_card.locator("h3").first
            if inner_target.count() == 0:
                inner_target = first_card.locator("span, p").first
            inner_target_text = inner_target.inner_text() if inner_target.count() > 0 else ""
            if inner_target.count() > 0:
                inner_target.click(force=True)
            else:
                first_card.click(force=True)
            page.wait_for_timeout(350)

            # Click [data-testid="pill-select-parent"] (⇧ 选整块)
            parent_btn = page.locator('[data-testid="pill-select-parent"]')
            if parent_btn.count() == 0:
                failures.append('[data-testid="pill-select-parent"] not visible after clicking inner card text')
            else:
                parent_btn.first.click()
                page.wait_for_timeout(300)

            # Click [data-testid="pill-delete-btn"] (删除)
            del_btn = page.locator('[data-testid="pill-delete-btn"]')
            if del_btn.count() == 0:
                failures.append('[data-testid="pill-delete-btn"] not found')
            else:
                del_btn.first.click()
                page.wait_for_timeout(350)

                delete_display_after = first_card.evaluate(
                    "el => getComputedStyle(el).display"
                )
                if delete_display_after != "none":
                    failures.append(
                        f'Expected deleted card computed display === "none", got "{delete_display_after}"'
                    )

                # Press Control+z -> assert card restores
                page.keyboard.press("Control+z")
                page.wait_for_timeout(350)
                undo_display_after = first_card.evaluate(
                    "el => getComputedStyle(el).display"
                )
                if undo_display_after == "none":
                    failures.append(
                        f'Expected Control+z to restore card (display !== "none"), still "{undo_display_after}"'
                    )

        # Click "+ 特效层" in Left Panel
        effect_btn = page.get_by_role("button", name=re.compile(r"\+?\s*特效层")).first
        if effect_btn.count() == 0:
            effect_btn = page.locator('button:has-text("特效层")').first

        freeform_info: dict[str, Any] = {"found": False}
        if effect_btn.count() == 0:
            failures.append('"+ 特效层" button not found in Left Panel')
        else:
            effect_btn.click()
            page.wait_for_timeout(600)

            freeform_info = page.evaluate(
                """() => {
                    const nodes = Array.from(document.querySelectorAll('[data-freeform-node="true"]'));
                    if (nodes.length === 0) return { found: false, count: 0 };
                    const node = nodes[nodes.length - 1];
                    const cs = getComputedStyle(node);
                    // Also inspect descendants in case blend/mask is on inner wrapper
                    const descendants = Array.from(node.querySelectorAll('*'));
                    const blendValues = [cs.mixBlendMode, ...descendants.map(d => getComputedStyle(d).mixBlendMode)];
                    const maskValues = [
                        cs.maskImage,
                        cs.webkitMaskImage,
                        ...descendants.flatMap(d => {
                            const dcs = getComputedStyle(d);
                            return [dcs.maskImage, dcs.webkitMaskImage];
                        })
                    ].filter(v => v && v !== 'none');
                    const rect = node.getBoundingClientRect();
                    return {
                        found: true,
                        count: nodes.length,
                        nodeMixBlendMode: cs.mixBlendMode,
                        nodeMaskImage: cs.maskImage,
                        nodeWebkitMaskImage: cs.webkitMaskImage,
                        nonNormalBlendModes: [...new Set(blendValues.filter(v => v && v !== 'normal'))],
                        activeMasks: [...new Set(maskValues)],
                        rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
                    };
                }"""
            )
            if not freeform_info.get("found"):
                failures.append('Inserted [data-freeform-node="true"] not found after clicking "+ 特效层"')
            else:
                if not freeform_info.get("nonNormalBlendModes"):
                    failures.append(
                        f"Expected freeform effect layer to have non-normal mix-blend-mode (e.g. screen), got {freeform_info}"
                    )
                active_masks = freeform_info.get("activeMasks") or []
                has_radial_mask = any("radial-gradient" in m for m in active_masks)
                if not has_radial_mask:
                    failures.append(
                        f"Expected freeform effect layer to have radial-gradient mask-image/-webkit-mask-image, got {active_masks}"
                    )

        # Capture workbench screenshot showing the seamlessly blended effect layer
        shot_path = SCREENSHOT_DIR / "v7-blended-effect-workbench.png"
        page.screenshot(path=str(shot_path), full_page=False)

        # Click [data-testid="viewport-toggle-mobile"] -> assert center canvas container width <= 400px
        mobile_btn = page.locator('[data-testid="viewport-toggle-mobile"]')
        mobile_canvas_info: dict[str, Any] = {}
        if mobile_btn.count() == 0:
            failures.append('[data-testid="viewport-toggle-mobile"] not found')
        else:
            mobile_btn.first.click()
            page.wait_for_timeout(450)
            mobile_canvas_info = page.evaluate(
                """() => {
                    // Find the center canvas wrapper (either data-testid or the container wrapping template root / data-ms-card)
                    const byTestId = document.querySelector(
                        '[data-testid="whiteboard-canvas-frame"], [data-testid="workbench-canvas"], [data-testid="canvas-viewport-frame"]'
                    );
                    if (byTestId) {
                        const r = byTestId.getBoundingClientRect();
                        return { selector: byTestId.getAttribute('data-testid'), width: Math.round(r.width), height: Math.round(r.height) };
                    }
                    // Walk up from first [data-ms-card="true"] or [data-ms-id] to find constrained <= 420px wrapper
                    const probe = document.querySelector('[data-ms-card="true"]') || document.querySelector('[data-ms-id]');
                    let cur = probe;
                    const chain = [];
                    while (cur && cur !== document.body) {
                        const r = cur.getBoundingClientRect();
                        const cs = getComputedStyle(cur);
                        chain.push({
                            tag: cur.tagName,
                            width: Math.round(r.width),
                            maxWidth: cs.maxWidth,
                            className: (cur.className || '').toString().slice(0, 80)
                        });
                        cur = cur.parentElement;
                    }
                    const constrained = chain.find(c => c.maxWidth && (c.maxWidth.includes('390') || c.maxWidth.includes('375') || c.maxWidth.includes('400')))
                        || chain.find(c => c.width > 300 && c.width <= 400);
                    return {
                        selector: constrained ? constrained.className : 'not-found',
                        width: constrained ? constrained.width : (chain[chain.length - 1]?.width ?? 9999),
                        maxWidth: constrained ? constrained.maxWidth : 'none',
                        chainTail: chain.slice(-6)
                    };
                }"""
            )
            w = mobile_canvas_info.get("width", 9999)
            if not (0 < w <= 400):
                failures.append(
                    f"Expected center canvas container width <= 400px after mobile toggle, got {mobile_canvas_info}"
                )

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        report["checks"]["problem1_2_workbench"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "ms_card_count": card_count,
            "first_card_id": first_card_id,
            "delete_display_after": delete_display_after,
            "undo_display_after": undo_display_after,
            "freeform_effect_layer": freeform_info,
            "mobile_viewport_canvas": mobile_canvas_info,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_4_theme_cohesion(browser: Browser, report: dict[str, Any]) -> None:
    log("Check 4: Problem 4 — Theme Cohesion (morph-studio-3d + particle-morph)")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        # 4a. morph-studio-3d
        page.goto(f"{BASE_URL}/templates/morph-studio-3d/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(700)

        morph_text = page.evaluate("() => document.body.innerText || ''")
        has_old_morph_copy = "数字高定造型画册" in morph_text
        if has_old_morph_copy:
            failures.append('morph-studio-3d still contains old unrelated copy "数字高定造型画册"')

        form_btn = page.locator('[data-testid="form-btn-1"]')
        look_btn = page.locator('[data-testid="look-btn-3"]')
        if form_btn.count() == 0:
            failures.append('[data-testid="form-btn-1"] not found on morph-studio-3d')
        else:
            form_btn.first.click()
            page.wait_for_timeout(250)
        if look_btn.count() == 0:
            failures.append('[data-testid="look-btn-3"] not found on morph-studio-3d')
        else:
            look_btn.first.click()

        page.wait_for_timeout(600)
        overflow_morph = check_overflow(page)
        if overflow_morph["hasOverflow"]:
            failures.append(f"morph-studio-3d overflow: {overflow_morph}")

        shot_path = SCREENSHOT_DIR / "v7-morph3d-cohesive.png"
        page.screenshot(path=str(shot_path), full_page=False)

        # 4b. particle-morph
        page.goto(f"{BASE_URL}/templates/particle-morph/", wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(700)

        particle_text = page.evaluate("() => document.body.innerText || ''")
        has_old_particle_copy = "视觉实验档案" in particle_text
        if has_old_particle_copy:
            failures.append('particle-morph still contains old unrelated copy "视觉实验档案"')

        burst_btn = page.locator('[data-testid="particle-burst-btn"]')
        burst_clicked = False
        if burst_btn.count() == 0:
            failures.append('[data-testid="particle-burst-btn"] not found on particle-morph')
        else:
            burst_btn.first.click()
            page.wait_for_timeout(400)
            burst_clicked = True

        overflow_particle = check_overflow(page)
        if overflow_particle["hasOverflow"]:
            failures.append(f"particle-morph overflow: {overflow_particle}")

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        report["checks"]["problem4_theme_cohesion"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "morph_has_old_copy": has_old_morph_copy,
            "morph_overflow": overflow_morph,
            "particle_has_old_copy": has_old_particle_copy,
            "particle_burst_clicked": burst_clicked,
            "particle_overflow": overflow_particle,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_5a_gravity_playground_desktop(browser: Browser, report: dict[str, Any]) -> None:
    log("Check 5a: V8 gravity-playground desktop (1440x900)")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(
            f"{BASE_URL}/templates/gravity-playground/",
            wait_until="networkidle",
            timeout=30000,
        )
        page.wait_for_timeout(1300)

        zero_btn = page.locator('[data-testid="gravity-zero-btn"]')
        drop_btn = page.locator('[data-testid="gravity-drop-btn"]')
        zero_exists = zero_btn.count() > 0
        drop_exists = drop_btn.count() > 0
        if not zero_exists:
            failures.append('[data-testid="gravity-zero-btn"] not found')
        if not drop_exists:
            failures.append('[data-testid="gravity-drop-btn"] not found')

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"gravity-playground desktop overflow: {overflow}")

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v8-gravity-playground.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["v8_gravity_playground_desktop"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "gravity_zero_btn_exists": zero_exists,
            "gravity_drop_btn_exists": drop_exists,
            "overflow": overflow,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_5b_web_os_studio(browser: Browser, report: dict[str, Any]) -> None:
    log("Check 5b: V8 web-os-studio desktop (1440x900)")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(
            f"{BASE_URL}/templates/web-os-studio/",
            wait_until="networkidle",
            timeout=30000,
        )
        page.wait_for_timeout(800)

        dock_item = page.locator('[data-testid="os-dock-item-1"]')
        dock_clicked = False
        if dock_item.count() == 0:
            failures.append('[data-testid="os-dock-item-1"] not found')
        else:
            dock_item.first.click()
            page.wait_for_timeout(400)
            dock_clicked = True

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"web-os-studio overflow: {overflow}")

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v8-web-os-studio.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["v8_web_os_studio"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "dock_item_1_clicked": dock_clicked,
            "overflow": overflow,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_5c_scroll_explode(browser: Browser, report: dict[str, Any]) -> None:
    log("Check 5c: V8 scroll-explode desktop (1440x900)")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(
            f"{BASE_URL}/templates/scroll-explode/",
            wait_until="networkidle",
            timeout=30000,
        )
        page.wait_for_timeout(800)

        stage3_btn = page.locator('[data-testid="explode-stage-3"]')
        stage3_clicked = False
        if stage3_btn.count() == 0:
            failures.append('[data-testid="explode-stage-3"] not found')
        else:
            stage3_btn.first.click()
            page.wait_for_timeout(700)
            stage3_clicked = True

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"scroll-explode overflow: {overflow}")

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v8-scroll-explode.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["v8_scroll_explode"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "stage_3_clicked": stage3_clicked,
            "overflow": overflow,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_5d_gravity_playground_mobile(browser: Browser, report: dict[str, Any]) -> None:
    log("Check 5d: V8 gravity-playground mobile (390x844)")
    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(
            f"{BASE_URL}/templates/gravity-playground/",
            wait_until="networkidle",
            timeout=30000,
        )
        page.wait_for_timeout(1000)

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"gravity-playground mobile overflow: {overflow}")

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v8-gravity-mobile.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["v8_gravity_playground_mobile"] = {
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
                verify_1_preview_back_no_modal(browser, report)
                verify_2_home_and_components(browser, report)
                verify_3_workbench_delete_undo_blend_mobile(browser, report)
                verify_4_theme_cohesion(browser, report)
                verify_5a_gravity_playground_desktop(browser, report)
                verify_5b_web_os_studio(browser, report)
                verify_5c_scroll_explode(browser, report)
                verify_5d_gravity_playground_mobile(browser, report)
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
