#!/usr/bin/env python3
"""
Motion Studio V9 — Independent Headless Playwright QA & Visual Verification Suite.

Serves `v2/out/` under `/motion-studio-web/v2/` on `http://127.0.0.1:3111`
(lightweight threaded Python HTTP server cleanly shut down in `finally`) and verifies:
  1. Refactored `web-os-studio` (`v9-web-os-refactored.png` at 1440x900 + `v9-web-os-mobile.png` at 390x844):
     - Both default windows (`关于我.md` & `作品放映厅.app`) visible inside 1440x900 viewport without clipping
     - Bottom Dock shows 4 Chinese labels (`关于我`/`作品集`/`声效台`/`联系我`)
     - Clicking `[data-testid="os-dock-item-1"]` keeps `作品放映厅.app` OPEN (does NOT hide/minimize it)
     - Bespoke `webos-reel-01.jpg` loaded (`naturalWidth > 0`)
     - 0 errors & 0 overflow on both desktop & 390x844 mobile
  2. Nano Banana 3 Bespoke Art Verification (`v9-bespoke-ink.png`, `v9-bespoke-persona.png`):
     - `liquid-ink-reveal`: `ink-perfume-hero.jpg` loaded (`naturalWidth > 0`), 0 errors & 0 overflow
     - `creator-persona`: `persona-avatar.jpg` & `persona-work-01.jpg` loaded (`naturalWidth > 0`), 0 errors & 0 overflow
     - `globe-storyteller`: `globe-shanghai.jpg` loaded (`naturalWidth > 0`), 0 errors
     - `prism-optics`: `prism-glass-01.jpg` loaded (`naturalWidth > 0`), 0 errors
  3. Pro Whiteboard Engine (`v9-pro-workbench-effects.png` & `v9-pro-workbench-button.png`):
     - `/templates/creator-persona/?edit=1` (1440x900)
     - Click `[data-testid="add-free-effect-btn"]` -> `[data-testid="effects-picker-modal"]` opens -> click effect card -> new `[data-freeform-node="true"]` appears
     - Record bounding box `(w0, h0)`, drag `[data-testid="freeform-resize-handle"]` by `(+110, +70)` -> assert `w1 > w0 + 40` and `h1 > h0 + 25`
     - Click `[data-testid="effect-palette-2"]` (落日熔岩) -> capture `v9-pro-workbench-effects.png`
     - Click `+ 按钮` in Left Panel -> click `[data-testid="btn-variant-gradient-border"]`, fill `[data-testid="btn-href-input"]` with `"https://example.com"`, press `ArrowRight` 5 times, right-click freeform button node -> assert `[data-testid="canvas-context-menu"]` visible -> capture `v9-pro-workbench-button.png`
  4. Creator Community Hub (`/community/` — `v9-community-hub.png` & `v9-community-sandbox.png`):
     - 3 seed works render with author names, license badges, and `安全沙箱已校验` green badges, 0 errors & 0 overflow -> `v9-community-hub.png`
     - Click first `[data-testid="community-preview-btn"]` -> `[data-testid="community-sandbox-modal"]` opens, `<iframe>` has `sandbox="allow-scripts"` (NO `allow-same-origin`) -> `v9-community-sandbox.png` -> close modal
     - Click `[data-testid="community-submit-open-btn"]` -> `[data-testid="community-submit-modal"]` opens; submit button disabled before checking `[data-testid="community-consent-checkbox"]`; switch to external `.html` upload mode, upload minimal safe HTML file, fill title/author, check consent, submit -> new work appears in community grid with 0 errors
     - Check `/community/` at 390x844 mobile -> 0 overflow, 0 errors
  5. Homepage Live Covers (`v9-home-live-covers.png`):
     - `/motion-studio-web/v2/` (1440x900)
     - Verify `创作者广场` link exists in navbar, all loaded images have `naturalWidth > 0`, 0 errors, 0 overflow, 0 forbidden third-party brand names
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
PORT = 3111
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
    print(f"[verify_v9] {msg}", file=sys.stderr, flush=True)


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


def verify_image_loaded(page: Page, filename_substr: str) -> dict[str, Any]:
    """
    Verifies an image matching `filename_substr` exists in DOM (or loaded image resource)
    and has `naturalWidth > 0`. If matching `<img>` is lazy-loaded below the fold, scrolls
    it into view briefly to ensure it finishes loading, then restores scroll position.
    """
    prev_scroll_y = page.evaluate("() => window.scrollY")

    def _inspect() -> dict[str, Any]:
        return page.evaluate(
            """(substr) => {
                const imgs = Array.from(document.querySelectorAll('img')).filter(img => {
                    const src = img.currentSrc || img.getAttribute('src') || '';
                    return src.includes(substr);
                });
                return {
                    count: imgs.length,
                    matches: imgs.map(img => ({
                        src: img.currentSrc || img.getAttribute('src') || '',
                        complete: img.complete,
                        naturalWidth: img.naturalWidth,
                        naturalHeight: img.naturalHeight,
                        loading: img.loading || ''
                    }))
                };
            }""",
            filename_substr,
        )

    info = _inspect()
    loaded = any(m["complete"] and m["naturalWidth"] > 0 for m in info["matches"])

    if info["count"] > 0 and not loaded:
        # Scroll first matching image into view to trigger lazy load
        page.evaluate(
            """(substr) => {
                const img = Array.from(document.querySelectorAll('img')).find(el => {
                    const src = el.currentSrc || el.getAttribute('src') || '';
                    return src.includes(substr);
                });
                if (img) img.scrollIntoView({ behavior: 'instant', block: 'center' });
            }""",
            filename_substr,
        )
        page.wait_for_timeout(700)
        info = _inspect()
        loaded = any(m["complete"] and m["naturalWidth"] > 0 for m in info["matches"])
        page.evaluate("(y) => window.scrollTo(0, y)", prev_scroll_y)
        page.wait_for_timeout(200)

    # Also check if loaded via JS Image() / Canvas / CSS background (performance resource timing)
    perf_entries = page.evaluate(
        """(substr) => {
            return performance.getEntriesByType('resource')
                .filter(e => e.name.includes(substr))
                .map(e => ({ name: e.name, initiatorType: e.initiatorType, transferSize: e.transferSize }));
        }""",
        filename_substr,
    )

    # If not found in <img> tags (e.g. WebGL texture or canvas Image), probe naturalWidth via Image()
    probe_result: dict[str, Any] | None = None
    if info["count"] == 0 and len(perf_entries) > 0:
        probe_result = page.evaluate(
            """(url) => new Promise(resolve => {
                const im = new Image();
                im.onload = () => resolve({ url, naturalWidth: im.naturalWidth, naturalHeight: im.naturalHeight });
                im.onerror = () => resolve({ url, naturalWidth: 0, naturalHeight: 0 });
                im.src = url;
            })""",
            perf_entries[0]["name"],
        )
        loaded = probe_result["naturalWidth"] > 0

    return {
        "target": filename_substr,
        "loaded": loaded,
        "img_tags": info,
        "perf_entries": perf_entries,
        "probe_result": probe_result,
    }


def wait_for_preloader_gone(page: Page, max_wait_ms: int = 2600) -> None:
    """Wait briefly past any CinematicPreloader overlay (e.g. '99%' / '100%') so screenshots show real UI."""
    step = 200
    waited = 0
    while waited < max_wait_ms:
        has_loader = page.evaluate(
            """() => {
                const fixed = Array.from(document.querySelectorAll('div.fixed.inset-0, section.fixed.inset-0'));
                return fixed.some(el => {
                    const style = getComputedStyle(el);
                    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.08) return false;
                    const txt = (el.innerText || '').trim();
                    return /\\d{1,3}%/.test(txt) && txt.length < 80;
                });
            }"""
        )
        if not has_loader:
            break
        page.wait_for_timeout(step)
        waited += step
    page.wait_for_timeout(250)


def verify_1_web_os_studio(browser: Browser, report: dict[str, Any]) -> None:
    log("Suite 1: Refactored web-os-studio (Desktop 1440x900 + Mobile 390x844)")
    # Desktop check
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        url = f"{BASE_URL}/templates/web-os-studio/"
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(800)
        wait_for_preloader_gone(page)

        # 1. Check both default windows (`关于我.md` & `作品放映厅.app`) are visible inside 1440x900 without clipping
        windows_info = page.evaluate(
            """() => {
                const articles = Array.from(document.querySelectorAll('article'));
                const findWin = (title) => {
                    const art = articles.find(a => (a.innerText || '').includes(title));
                    if (!art) return null;
                    const r = art.getBoundingClientRect();
                    const style = getComputedStyle(art);
                    return {
                        title,
                        visible: style.display !== 'none' && style.visibility !== 'hidden' && parseFloat(style.opacity) > 0.1 && r.width > 50 && r.height > 50,
                        x: Math.round(r.x),
                        y: Math.round(r.y),
                        width: Math.round(r.width),
                        height: Math.round(r.height),
                        right: Math.round(r.right),
                        bottom: Math.round(r.bottom),
                        insideViewport: r.x >= -1 && r.y >= -1 && r.right <= 1441 && r.bottom <= 901
                    };
                };
                const dockNav = document.querySelector('nav[aria-label="云端桌面程序坞"]');
                const dockRect = dockNav ? dockNav.getBoundingClientRect() : null;
                return {
                    about: findWin('关于我.md'),
                    reel: findWin('作品放映厅.app'),
                    dockAtTop: dockRect ? {
                        y: Math.round(dockRect.y),
                        bottom: Math.round(dockRect.bottom),
                        insideViewport: dockRect.y >= 0 && dockRect.bottom <= 901
                    } : null
                };
            }"""
        )

        for key, label in (("about", "关于我.md"), ("reel", "作品放映厅.app")):
            w = windows_info.get(key)
            if not w or not w["visible"]:
                failures.append(f"Default window '{label}' not visible: {w}")
            elif not w["insideViewport"]:
                failures.append(f"Default window '{label}' clipped outside 1440x900 viewport: {w}")

        # 2. Check bottom Dock shows 4 Chinese labels (`关于我`/`作品集`/`声效台`/`联系我`)
        dock_labels: list[str] = []
        expected_labels = ["关于我", "作品集", "声效台", "联系我"]
        for i in range(4):
            btn = page.locator(f'[data-testid="os-dock-item-{i}"]')
            if btn.count() == 0:
                failures.append(f"Dock button os-dock-item-{i} missing")
                dock_labels.append("")
            else:
                txt = btn.inner_text().strip()
                dock_labels.append(txt)
                if expected_labels[i] not in txt:
                    failures.append(
                        f"Dock item {i} expected label '{expected_labels[i]}', got '{txt}'"
                    )

        # 3. Click `[data-testid="os-dock-item-1"]` -> `作品放映厅.app` must remain OPEN (not hidden/minimized)
        page.locator('[data-testid="os-dock-item-1"]').click()
        page.wait_for_timeout(450)
        page.evaluate("() => window.scrollTo(0, 0)")
        page.wait_for_timeout(200)
        reel_after_click = page.evaluate(
            """() => {
                const articles = Array.from(document.querySelectorAll('article'));
                const art = articles.find(a => (a.innerText || '').includes('作品放映厅.app'));
                if (!art) return { exists: false, visible: false };
                const r = art.getBoundingClientRect();
                const style = getComputedStyle(art);
                return {
                    exists: true,
                    visible: style.display !== 'none' && style.visibility !== 'hidden' && parseFloat(style.opacity) > 0.1 && r.width > 50 && r.height > 50,
                    width: Math.round(r.width),
                    height: Math.round(r.height)
                };
            }"""
        )
        if not reel_after_click.get("visible"):
            failures.append(
                f"Clicking os-dock-item-1 hid/minimized '作品放映厅.app': {reel_after_click}"
            )

        # 4. Verify bespoke `webos-reel-01.jpg` loaded (`naturalWidth > 0`)
        img_check = verify_image_loaded(page, "webos-reel-01.jpg")
        if not img_check["loaded"]:
            failures.append(f"Bespoke image webos-reel-01.jpg failed to load: {img_check}")

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Desktop overflow detected: {overflow}")

        shot_desktop = SCREENSHOT_DIR / "v9-web-os-refactored.png"
        page.screenshot(path=str(shot_desktop), full_page=False)

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Desktop runtime errors: {err_summary}")

        report["checks"]["v9_web_os_desktop"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "windows": windows_info,
            "dock_labels": dock_labels,
            "reel_after_dock_click": reel_after_click,
            "bespoke_image": img_check,
            "overflow": overflow,
            "errors": err_summary,
            "screenshot": str(shot_desktop),
        }
    finally:
        context.close()

    # Mobile 390x844 check
    m_context = browser.new_context(viewport={"width": 390, "height": 844})
    m_page = m_context.new_page()
    m_errors = ErrorCollector(m_page)
    m_failures: list[str] = []

    try:
        m_page.goto(f"{BASE_URL}/templates/web-os-studio/", wait_until="networkidle", timeout=30000)
        m_page.wait_for_timeout(800)
        wait_for_preloader_gone(m_page)

        m_overflow = check_overflow(m_page)
        if m_overflow["hasOverflow"]:
            m_failures.append(f"Mobile horizontal overflow detected: {m_overflow}")

        shot_mobile = SCREENSHOT_DIR / "v9-web-os-mobile.png"
        m_page.screenshot(path=str(shot_mobile), full_page=False)

        m_err_summary = m_errors.summary()
        if m_err_summary["total"] > 0:
            m_failures.append(f"Mobile runtime errors: {m_err_summary}")

        report["checks"]["v9_web_os_mobile"] = {
            "passed": len(m_failures) == 0,
            "failures": m_failures,
            "overflow": m_overflow,
            "errors": m_err_summary,
            "screenshot": str(shot_mobile),
        }
    finally:
        m_context.close()


def verify_2_bespoke_art(browser: Browser, report: dict[str, Any]) -> None:
    log("Suite 2: Nano Banana 3 Bespoke Art Verification (4 templates)")
    targets = [
        {
            "key": "v9_bespoke_ink",
            "slug": "liquid-ink-reveal",
            "images": ["ink-perfume-hero.jpg"],
            "screenshot": "v9-bespoke-ink.png",
            "check_overflow": True,
        },
        {
            "key": "v9_bespoke_persona",
            "slug": "creator-persona",
            "images": ["persona-avatar.jpg", "persona-work-01.jpg"],
            "screenshot": "v9-bespoke-persona.png",
            "check_overflow": True,
        },
        {
            "key": "v9_bespoke_globe",
            "slug": "globe-storyteller",
            "images": ["globe-shanghai.jpg"],
            "screenshot": None,
            "check_overflow": True,
        },
        {
            "key": "v9_bespoke_prism",
            "slug": "prism-optics",
            "images": ["prism-glass-01.jpg"],
            "screenshot": None,
            "check_overflow": True,
        },
    ]

    for item in targets:
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()
        errors = ErrorCollector(page)
        failures: list[str] = []

        try:
            url = f"{BASE_URL}/templates/{item['slug']}/"
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(800)
            wait_for_preloader_gone(page)

            shot_path: str | None = None
            if item["screenshot"]:
                shot_file = SCREENSHOT_DIR / item["screenshot"]
                page.screenshot(path=str(shot_file), full_page=False)
                shot_path = str(shot_file)

            img_results = []
            for img_name in item["images"]:
                res = verify_image_loaded(page, img_name)
                img_results.append(res)
                if not res["loaded"]:
                    failures.append(f"Image {img_name} not loaded on {item['slug']}: {res}")

            overflow = check_overflow(page)
            if item["check_overflow"] and overflow["hasOverflow"]:
                failures.append(f"Horizontal overflow on {item['slug']}: {overflow}")

            err_summary = errors.summary()
            if err_summary["total"] > 0:
                failures.append(f"Runtime errors on {item['slug']}: {err_summary}")

            report["checks"][item["key"]] = {
                "passed": len(failures) == 0,
                "failures": failures,
                "images": img_results,
                "overflow": overflow,
                "errors": err_summary,
                "screenshot": shot_path,
            }
        finally:
            context.close()


def verify_3_pro_whiteboard(browser: Browser, report: dict[str, Any]) -> None:
    log("Suite 3: Pro Whiteboard Engine (Effects + Resize + Palette + Button + Context Menu)")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        url = f"{BASE_URL}/templates/creator-persona/?edit=1"
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(800)

        # 1. Click `[data-testid="add-free-effect-btn"]` -> modal opens -> click an effect card
        page.locator('[data-testid="add-free-effect-btn"]').click()
        modal = page.locator('[data-testid="effects-picker-modal"]')
        modal.wait_for(state="visible", timeout=5000)

        before_nodes = page.locator('[data-freeform-node="true"]').count()
        first_card = modal.locator('[data-testid^="effect-card-"]').first
        chosen_effect_testid = first_card.get_attribute("data-testid")
        first_card.click()
        page.wait_for_timeout(500)

        after_nodes = page.locator('[data-freeform-node="true"]').count()
        if after_nodes <= before_nodes:
            failures.append(
                f"Expected new freeform node after selecting effect card; before={before_nodes}, after={after_nodes}"
            )

        # 2. Record bounding box (w0, h0), drag `[data-testid="freeform-resize-handle"]` by (+110, +70)
        effect_node = page.locator('[data-freeform-node="true"]').last
        box0 = effect_node.bounding_box()
        resize_handle = page.locator('[data-testid="freeform-resize-handle"]').last
        resize_handle.wait_for(state="visible", timeout=5000)
        hbox = resize_handle.bounding_box()

        resize_metrics: dict[str, Any] = {"box0": box0, "box1": None}
        if not box0 or not hbox:
            failures.append(f"Could not measure effect node or resize handle: box0={box0}, hbox={hbox}")
        else:
            cx = hbox["x"] + hbox["width"] / 2
            cy = hbox["y"] + hbox["height"] / 2
            hit_info = page.evaluate(
                """([x, y]) => {
                    const el = document.elementFromPoint(x, y);
                    if (!el) return null;
                    return {
                        tag: el.tagName,
                        testid: el.getAttribute('data-testid'),
                        msId: el.getAttribute('data-ms-id'),
                        msLabel: el.getAttribute('data-ms-label'),
                        alt: el.getAttribute('alt'),
                        className: typeof el.className === 'string' ? el.className.slice(0, 120) : ''
                    };
                }""",
                [cx, cy],
            )
            resize_metrics["element_at_handle_center"] = hit_info
            page.mouse.move(cx, cy)
            page.mouse.down()
            page.mouse.move(cx + 110, cy + 70, steps=12)
            page.mouse.up()
            page.wait_for_timeout(350)

            box1 = effect_node.bounding_box()
            resize_metrics["box1"] = box1
            if not box1:
                failures.append("Effect node disappeared after resize")
            else:
                dw = box1["width"] - box0["width"]
                dh = box1["height"] - box0["height"]
                resize_metrics["dw"] = round(dw, 1)
                resize_metrics["dh"] = round(dh, 1)
                if not (dw > 40 and dh > 25):
                    failures.append(
                        f"Resize failed: expected dw>40 & dh>25, got dw={dw:.1f}, dh={dh:.1f} (box0={box0}, box1={box1}, element_at_handle={hit_info})"
                    )

        # 3. Click `[data-testid="effect-palette-2"]` (落日熔岩) -> capture `v9-pro-workbench-effects.png`
        inspector_diag = page.evaluate(
            """() => {
                const aside = document.querySelector('aside[aria-label="右侧属性与动效面板"]');
                const pal = document.querySelector('[data-testid="effect-palette-2"]');
                return {
                    asideFound: Boolean(aside),
                    asideTextSnippet: aside ? aside.innerText.slice(0, 260) : '',
                    paletteFound: Boolean(pal),
                    paletteRect: pal ? pal.getBoundingClientRect().toJSON() : null
                };
            }"""
        )
        palette_btn = page.locator('[data-testid="effect-palette-2"]')
        palette_clicked = False
        try:
            palette_btn.scroll_into_view_if_needed(timeout=4000)
            palette_btn.wait_for(state="visible", timeout=4000)
            palette_btn.click()
            palette_clicked = True
        except Exception as exc:
            failures.append(
                f"effect-palette-2 not clickable/visible: {exc} | inspector_diag={inspector_diag}"
            )
        page.wait_for_timeout(450)

        shot_effects = SCREENSHOT_DIR / "v9-pro-workbench-effects.png"
        page.screenshot(path=str(shot_effects), full_page=False)

        # 4. Click `+ 按钮` in Left Panel
        add_btn = page.locator("button", has_text="+ 按钮").first
        add_btn.wait_for(state="visible", timeout=5000)
        add_btn.click()
        page.wait_for_timeout(400)

        # Click `[data-testid="btn-variant-gradient-border"]`
        variant_btn = page.locator('[data-testid="btn-variant-gradient-border"]')
        variant_btn.scroll_into_view_if_needed(timeout=5000)
        variant_btn.wait_for(state="visible", timeout=5000)
        variant_btn.click()
        page.wait_for_timeout(250)

        # Fill `[data-testid="btn-href-input"]` with "https://example.com"
        href_input = page.locator('[data-testid="btn-href-input"]')
        href_input.scroll_into_view_if_needed(timeout=5000)
        href_input.wait_for(state="visible", timeout=5000)
        href_input.fill("https://example.com")
        href_value = href_input.input_value()
        # Blur input so keyboard ArrowRight nudges the selected freeform node
        href_input.blur()
        page.wait_for_timeout(150)

        # Press ArrowRight 5 times & verify nudge
        btn_node = page.locator('[data-freeform-node="true"]').last
        btn_box_before = btn_node.bounding_box()
        for _ in range(5):
            page.keyboard.press("ArrowRight")
        page.wait_for_timeout(250)
        btn_box_after = btn_node.bounding_box()

        nudge_dx = None
        if btn_box_before and btn_box_after:
            nudge_dx = round(btn_box_after["x"] - btn_box_before["x"], 1)
            if nudge_dx < 4:
                failures.append(
                    f"ArrowRight x5 nudge did not shift button node right as expected: dx={nudge_dx}"
                )

        # Right-click the freeform button node -> assert `[data-testid="canvas-context-menu"]` visible
        btn_node.click(button="right")
        ctx_menu = page.locator('[data-testid="canvas-context-menu"]')
        ctx_visible = False
        try:
            ctx_menu.wait_for(state="visible", timeout=4000)
            ctx_visible = ctx_menu.is_visible()
        except Exception as exc:
            failures.append(f"Context menu did not appear after right-clicking button node: {exc}")

        page.wait_for_timeout(250)
        shot_button = SCREENSHOT_DIR / "v9-pro-workbench-button.png"
        page.screenshot(path=str(shot_button), full_page=False)

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Pro whiteboard runtime errors: {err_summary}")

        report["checks"]["v9_pro_whiteboard"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "chosen_effect": chosen_effect_testid,
            "freeform_nodes_before_after": [before_nodes, after_nodes],
            "resize_metrics": resize_metrics,
            "inspector_diag": inspector_diag,
            "palette_clicked": palette_clicked,
            "href_value": href_value,
            "nudge_dx": nudge_dx,
            "context_menu_visible": ctx_visible,
            "errors": err_summary,
            "screenshots": {
                "effects": str(shot_effects),
                "button": str(shot_button),
            },
        }
    finally:
        context.close()


def verify_4_community_hub(browser: Browser, report: dict[str, Any]) -> None:
    log("Suite 4: Creator Community Hub (/community/ Desktop + Sandbox + Submit + Mobile)")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        url = f"{BASE_URL}/community/"
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(700)

        # 1. Assert 3 seed works render with author names, license badges, and `安全沙箱已校验` green badges
        seed_info = page.evaluate(
            """() => {
                const cards = Array.from(document.querySelectorAll('[data-testid="community-work-card"]'));
                return cards.map(card => {
                    const txt = card.innerText || '';
                    const hasSafetyBadge = txt.includes('安全沙箱已校验');
                    const hasLicenseBadge = /仅预览展示|允许白板二创|允许二创与商用|仅限展示预览|署名允许白板二创|开源免费商用/.test(txt);
                    const hasAuthor = txt.includes('作者') || txt.includes('工作室') || txt.includes('实验室') || txt.includes('设计');
                    const titleEl = card.querySelector('h2, h3');
                    return {
                        title: titleEl ? titleEl.innerText.trim() : '',
                        hasSafetyBadge,
                        hasLicenseBadge,
                        hasAuthor,
                        textSnippet: txt.slice(0, 180)
                    };
                });
            }"""
        )

        if len(seed_info) < 3:
            failures.append(f"Expected >= 3 seed works, found {len(seed_info)}: {seed_info}")
        for idx, card in enumerate(seed_info):
            if not card["hasSafetyBadge"]:
                failures.append(f"Seed card {idx} missing '安全沙箱已校验' badge: {card}")
            if not card["hasLicenseBadge"]:
                failures.append(f"Seed card {idx} missing license badge: {card}")
            if not card["hasAuthor"]:
                failures.append(f"Seed card {idx} missing author info: {card}")

        overflow_desktop = check_overflow(page)
        if overflow_desktop["hasOverflow"]:
            failures.append(f"Community desktop horizontal overflow: {overflow_desktop}")

        shot_hub = SCREENSHOT_DIR / "v9-community-hub.png"
        page.screenshot(path=str(shot_hub), full_page=False)

        # 2. Click first `[data-testid="community-preview-btn"]` -> sandbox modal + iframe sandbox="allow-scripts"
        page.locator('[data-testid="community-preview-btn"]').first.click()
        sandbox_modal = page.locator('[data-testid="community-sandbox-modal"]')
        sandbox_modal.wait_for(state="visible", timeout=5000)
        page.wait_for_timeout(500)

        iframe_el = sandbox_modal.locator("iframe").first
        sandbox_attr = iframe_el.get_attribute("sandbox") or ""
        sandbox_tokens = sandbox_attr.split()
        if sandbox_attr.strip() != "allow-scripts" or "allow-same-origin" in sandbox_tokens:
            failures.append(
                f"Expected iframe sandbox='allow-scripts' (without allow-same-origin), got '{sandbox_attr}'"
            )

        shot_sandbox = SCREENSHOT_DIR / "v9-community-sandbox.png"
        page.screenshot(path=str(shot_sandbox), full_page=False)

        # Close sandbox modal
        sandbox_modal.locator('button[aria-label="关闭沙箱预览"]').click()
        sandbox_modal.wait_for(state="hidden", timeout=4000)

        # 3. Click `[data-testid="community-submit-open-btn"]` -> submit modal
        page.locator('[data-testid="community-submit-open-btn"]').click()
        submit_modal = page.locator('[data-testid="community-submit-modal"]')
        submit_modal.wait_for(state="visible", timeout=5000)

        submit_confirm_btn = submit_modal.locator('[data-testid="community-submit-confirm-btn"]')
        disabled_before_consent = submit_confirm_btn.is_disabled()
        if not disabled_before_consent:
            failures.append("Submit confirm button should be disabled before checking consent checkbox")

        # Switch to external `.html` upload mode
        submit_modal.locator("button", has_text="上传外部独立 HTML 文件").click()
        page.wait_for_timeout(200)

        # Upload a minimal safe HTML file
        safe_html = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>V9 沙箱验证作品</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #070B14; color: #E2E8F0; font-family: system-ui, sans-serif; }
    .card { padding: 32px; border-radius: 20px; border: 1px solid rgba(56,189,248,0.35); background: rgba(15,23,42,0.85); text-align: center; }
  </style>
</head>
<body>
  <div class="card"><h1>霓虹声波验证页</h1><p>独立安全沙箱 HTML 作品</p></div>
</body>
</html>
"""
        upload_input = submit_modal.locator('[data-testid="community-html-upload-input"]')
        upload_input.set_input_files(
            {
                "name": "v9-safe-demo.html",
                "mimeType": "text/html",
                "buffer": safe_html.encode("utf-8"),
            }
        )
        page.wait_for_timeout(350)

        audit_panel = submit_modal.locator('[data-testid="community-live-audit-panel"]')
        audit_passed_visible = audit_panel.is_visible() and "安全沙箱实时校验通过" in audit_panel.inner_text()
        if not audit_passed_visible:
            failures.append("Live audit panel did not show pass status for safe HTML upload")

        submitted_title = "V9 霓虹声波实验页"
        submitted_author = "陈星河工作室"
        submit_modal.locator("#community-title").fill(submitted_title)
        submit_modal.locator("#community-author").fill(submitted_author)

        # Verify STILL disabled before consent checkbox is checked!
        disabled_with_fields_no_consent = submit_confirm_btn.is_disabled()
        if not disabled_with_fields_no_consent:
            failures.append("Submit button became enabled BEFORE consent checkbox was checked!")

        submit_modal.locator('[data-testid="community-consent-checkbox"]').check()
        page.wait_for_timeout(150)

        enabled_after_consent = not submit_confirm_btn.is_disabled()
        if not enabled_after_consent:
            failures.append("Submit button stayed disabled even after filling form and checking consent")

        submit_confirm_btn.click()
        page.wait_for_timeout(500)

        # Close success view to inspect updated grid
        back_btn = submit_modal.locator("button", has_text="返回创作者广场")
        back_btn.wait_for(state="visible", timeout=5000)
        back_btn.click()
        submit_modal.wait_for(state="hidden", timeout=4000)
        page.wait_for_timeout(300)

        grid_text = page.locator('[data-testid="community-works-grid"]').inner_text()
        new_card_count = page.locator('[data-testid="community-work-card"]').count()
        work_appeared = submitted_title in grid_text and submitted_author in grid_text
        if not work_appeared or new_card_count < 4:
            failures.append(
                f"Submitted work did not appear in community grid: count={new_card_count}, appeared={work_appeared}"
            )

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Community desktop runtime errors: {err_summary}")

        report["checks"]["v9_community_desktop"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "seed_count": len(seed_info),
            "seed_cards": seed_info,
            "iframe_sandbox": sandbox_attr,
            "disabled_before_consent": disabled_before_consent,
            "disabled_with_fields_no_consent": disabled_with_fields_no_consent,
            "enabled_after_consent": enabled_after_consent,
            "audit_passed_visible": audit_passed_visible,
            "post_submit_card_count": new_card_count,
            "submitted_work_appeared": work_appeared,
            "overflow": overflow_desktop,
            "errors": err_summary,
            "screenshots": {
                "hub": str(shot_hub),
                "sandbox": str(shot_sandbox),
            },
        }
    finally:
        context.close()

    # Mobile 390x844 check
    m_context = browser.new_context(viewport={"width": 390, "height": 844})
    m_page = m_context.new_page()
    m_errors = ErrorCollector(m_page)
    m_failures: list[str] = []

    try:
        m_page.goto(f"{BASE_URL}/community/", wait_until="networkidle", timeout=30000)
        m_page.wait_for_timeout(700)

        m_overflow = check_overflow(m_page)
        if m_overflow["hasOverflow"]:
            m_failures.append(f"Community mobile horizontal overflow: {m_overflow}")

        m_err_summary = m_errors.summary()
        if m_err_summary["total"] > 0:
            m_failures.append(f"Community mobile runtime errors: {m_err_summary}")

        report["checks"]["v9_community_mobile"] = {
            "passed": len(m_failures) == 0,
            "failures": m_failures,
            "overflow": m_overflow,
            "errors": m_err_summary,
        }
    finally:
        m_context.close()


def verify_5_homepage_live_covers(browser: Browser, report: dict[str, Any]) -> None:
    log("Suite 5: Homepage Live Covers & Brand/Image/Overflow Check (1440x900)")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        url = f"{BASE_URL}/"
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(800)

        # Capture top viewport live covers first
        shot_home = SCREENSHOT_DIR / "v9-home-live-covers.png"
        page.screenshot(path=str(shot_home), full_page=False)

        # Verify `创作者广场` link exists in navbar
        nav_community = page.evaluate(
            """() => {
                const nav = document.querySelector('header, nav');
                if (!nav) return { found: false, href: null };
                const links = Array.from(nav.querySelectorAll('a'));
                const target = links.find(a => (a.innerText || '').includes('创作者广场'));
                return target ? { found: true, text: target.innerText.trim(), href: target.getAttribute('href') } : { found: false, href: null };
            }"""
        )
        if not nav_community["found"]:
            failures.append(f"Navbar missing '创作者广场' link: {nav_community}")

        # Scroll gently through the page so any lazy cover images load, then check all <img> naturalWidth > 0
        page.evaluate(
            """async () => {
                const step = 650;
                for (let y = 0; y <= document.body.scrollHeight; y += step) {
                    window.scrollTo(0, y);
                    await new Promise(r => setTimeout(r, 80));
                }
                window.scrollTo(0, 0);
            }"""
        )
        page.wait_for_timeout(600)

        images_audit = page.evaluate(
            """() => {
                const imgs = Array.from(document.querySelectorAll('img'));
                const broken = [];
                for (const img of imgs) {
                    if (!img.complete || img.naturalWidth === 0) {
                        broken.push({
                            src: img.currentSrc || img.getAttribute('src') || '',
                            alt: img.alt || '',
                            complete: img.complete,
                            naturalWidth: img.naturalWidth
                        });
                    }
                }
                return { total: imgs.length, broken };
            }"""
        )
        if len(images_audit["broken"]) > 0:
            failures.append(f"Broken images on homepage: {images_audit['broken']}")

        body_text = page.evaluate("() => document.body.innerText || ''")
        forbidden_matches = sorted(set(FORBIDDEN_BRAND_RE.findall(body_text)))
        if forbidden_matches:
            failures.append(f"Forbidden third-party brand names found: {forbidden_matches}")

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Homepage horizontal overflow: {overflow}")

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Homepage runtime errors: {err_summary}")

        report["checks"]["v9_homepage"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "nav_community_link": nav_community,
            "images_audit": images_audit,
            "forbidden_brands": forbidden_matches,
            "overflow": overflow,
            "errors": err_summary,
            "screenshot": str(shot_home),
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
                verify_1_web_os_studio(browser, report)
                verify_2_bespoke_art(browser, report)
                verify_3_pro_whiteboard(browser, report)
                verify_4_community_hub(browser, report)
                verify_5_homepage_live_covers(browser, report)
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
