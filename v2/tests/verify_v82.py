#!/usr/bin/env python3
"""
Motion Studio V8.2 — Independent Headless Playwright QA & Visual Verification Suite.

Serves `v2/out/` under `/motion-studio-web/v2/` on `http://127.0.0.1:3110`
(lightweight threaded Python HTTP server shut down cleanly in `finally`) and verifies:
  1. `v82-liquid-ink.png` (1440x900 at `/motion-studio-web/v2/templates/liquid-ink-reveal/`):
     - Wait 900ms, sweep pointer across canvas `(400, 420) -> (760, 450) -> (980, 400)`
     - Click `[data-testid="ink-mode-1"]` (液态水银) then `[data-testid="ink-mode-2"]` (鎏金香氛)
     - Wait 500ms, assert 0 console/page/WebGL/HTTP>=400 errors & 0 horizontal overflow
     - Capture screenshot
  2. `v82-scrollytelling-reel.png` (1440x900 at `/motion-studio-web/v2/templates/scrollytelling-reel/`):
     - Wait 800ms, click `[data-testid="reel-chapter-2"]` (03 增长曲线), wait 600ms
     - Verify SVG curve rendered
     - Click `[data-testid="reel-chapter-3"]` (04 光影对比), wait 600ms
     - Verify `[data-testid="reel-split-slider"]` exists
     - Assert 0 errors & 0 overflow, capture screenshot
  3. `v82-globe-storyteller.png` (1440x900 at `/motion-studio-web/v2/templates/globe-storyteller/`):
     - Wait 1000ms, click `[data-testid="globe-city-2"]` (巴黎 · 造型工坊), wait 800ms for 3D fly-to
     - Assert 0 console/page/WebGL/HTTP>=400 errors & 0 overflow, capture screenshot
  4. `v82-globe-mobile.png` (390x844 at `/motion-studio-web/v2/templates/globe-storyteller/`):
     - Wait 900ms, assert 0 errors & 0 horizontal overflow, capture screenshot
  5. Homepage count check (`/motion-studio-web/v2/`):
     - Assert `"全部精选"` shows `20`, 0 errors, 0 horizontal overflow, 0 forbidden third-party brand names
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
PORT = 3110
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
    print(f"[verify_v82] {msg}", file=sys.stderr, flush=True)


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


def inspect_canvases(page: Page) -> dict[str, Any]:
    return page.evaluate(
        """() => {
            const canvases = Array.from(document.querySelectorAll('canvas'));
            return {
                count: canvases.length,
                details: canvases.map(c => {
                    const r = c.getBoundingClientRect();
                    return {
                        width: Math.round(r.width),
                        height: Math.round(r.height),
                        attrWidth: c.width,
                        attrHeight: c.height
                    };
                })
            };
        }"""
    )


def verify_1_liquid_ink(browser: Browser, report: dict[str, Any]) -> None:
    log("Check 1: liquid-ink-reveal (1440x900)")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(
            f"{BASE_URL}/templates/liquid-ink-reveal/",
            wait_until="networkidle",
            timeout=30000,
        )
        page.wait_for_timeout(900)

        # Sweep pointer across canvas: (400, 420) -> (760, 450) -> (980, 400)
        page.mouse.move(400, 420)
        page.wait_for_timeout(80)
        page.mouse.move(760, 450, steps=12)
        page.wait_for_timeout(80)
        page.mouse.move(980, 400, steps=12)
        page.wait_for_timeout(120)

        mode1 = page.locator('[data-testid="ink-mode-1"]')
        mode2 = page.locator('[data-testid="ink-mode-2"]')
        mode1_text = ""
        mode2_text = ""

        if mode1.count() == 0:
            failures.append('[data-testid="ink-mode-1"] not found')
        else:
            mode1_text = mode1.first.inner_text().strip()
            mode1.first.click()
            page.wait_for_timeout(250)

        if mode2.count() == 0:
            failures.append('[data-testid="ink-mode-2"] not found')
        else:
            mode2_text = mode2.first.inner_text().strip()
            mode2.first.click()

        page.wait_for_timeout(500)

        canvases = inspect_canvases(page)
        if canvases["count"] == 0 or not any(
            d["width"] > 100 and d["height"] > 100 for d in canvases["details"]
        ):
            failures.append(f"Expected active large canvas on liquid-ink-reveal: {canvases}")

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Horizontal overflow detected: {overflow}")

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v82-liquid-ink.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["v82_liquid_ink"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "mode1_text": mode1_text,
            "mode2_text": mode2_text,
            "canvases": canvases,
            "overflow": overflow,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_2_scrollytelling_reel(browser: Browser, report: dict[str, Any]) -> None:
    log("Check 2: scrollytelling-reel (1440x900)")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(
            f"{BASE_URL}/templates/scrollytelling-reel/",
            wait_until="networkidle",
            timeout=30000,
        )
        page.wait_for_timeout(800)

        ch2 = page.locator('[data-testid="reel-chapter-2"]')
        ch2_text = ""
        svg_curve_info: dict[str, Any] = {}
        if ch2.count() == 0:
            failures.append('[data-testid="reel-chapter-2"] not found')
        else:
            ch2_text = ch2.first.inner_text().strip()
            ch2.first.click()
            page.wait_for_timeout(600)

            svg_curve_info = page.evaluate(
                """() => {
                    const svgs = Array.from(document.querySelectorAll('svg'));
                    const curves = [];
                    for (const svg of svgs) {
                        const sr = svg.getBoundingClientRect();
                        if (sr.width < 120 || sr.height < 60) continue;
                        const paths = Array.from(svg.querySelectorAll('path, polyline'));
                        let maxLen = 0;
                        let validPaths = 0;
                        for (const p of paths) {
                            const pr = p.getBoundingClientRect();
                            if (pr.width > 50 || pr.height > 20) {
                                validPaths++;
                                if (typeof p.getTotalLength === 'function') {
                                    try {
                                        maxLen = Math.max(maxLen, p.getTotalLength());
                                    } catch (e) {}
                                }
                            }
                        }
                        if (validPaths > 0) {
                            curves.push({
                                svgWidth: Math.round(sr.width),
                                svgHeight: Math.round(sr.height),
                                validPaths,
                                maxPathLength: Math.round(maxLen)
                            });
                        }
                    }
                    return { count: curves.length, curves };
                }"""
            )
            if svg_curve_info.get("count", 0) == 0:
                failures.append(
                    f"SVG curve not rendered after clicking reel-chapter-2: {svg_curve_info}"
                )

        ch3 = page.locator('[data-testid="reel-chapter-3"]')
        ch3_text = ""
        slider_exists = False
        slider_visible = False
        if ch3.count() == 0:
            failures.append('[data-testid="reel-chapter-3"] not found')
        else:
            ch3_text = ch3.first.inner_text().strip()
            ch3.first.click()
            page.wait_for_timeout(600)

            slider = page.locator('[data-testid="reel-split-slider"]')
            slider_exists = slider.count() > 0
            slider_visible = slider.first.is_visible() if slider_exists else False
            if not slider_exists or not slider_visible:
                failures.append(
                    f'[data-testid="reel-split-slider"] missing or hidden (exists={slider_exists}, visible={slider_visible})'
                )

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Horizontal overflow detected: {overflow}")

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v82-scrollytelling-reel.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["v82_scrollytelling_reel"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "chapter2_text": ch2_text,
            "svg_curve_info": svg_curve_info,
            "chapter3_text": ch3_text,
            "split_slider_exists": slider_exists,
            "split_slider_visible": slider_visible,
            "overflow": overflow,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_3_globe_storyteller_desktop(browser: Browser, report: dict[str, Any]) -> None:
    log("Check 3: globe-storyteller desktop (1440x900)")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(
            f"{BASE_URL}/templates/globe-storyteller/",
            wait_until="networkidle",
            timeout=30000,
        )
        page.wait_for_timeout(1000)

        city2 = page.locator('[data-testid="globe-city-2"]')
        city2_text = ""
        if city2.count() == 0:
            failures.append('[data-testid="globe-city-2"] not found')
        else:
            city2_text = city2.first.inner_text().strip()
            city2.first.click()

        page.wait_for_timeout(800)

        canvases = inspect_canvases(page)
        if canvases["count"] == 0 or not any(
            d["width"] > 100 and d["height"] > 100 for d in canvases["details"]
        ):
            failures.append(f"Expected active 3D canvas on globe-storyteller: {canvases}")

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Horizontal overflow detected: {overflow}")

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v82-globe-storyteller.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["v82_globe_storyteller"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "city2_text": city2_text,
            "canvases": canvases,
            "overflow": overflow,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_4_globe_storyteller_mobile(browser: Browser, report: dict[str, Any]) -> None:
    log("Check 4: globe-storyteller mobile (390x844)")
    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(
            f"{BASE_URL}/templates/globe-storyteller/",
            wait_until="networkidle",
            timeout=30000,
        )
        page.wait_for_timeout(900)

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Mobile horizontal overflow detected: {overflow}")

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        shot_path = SCREENSHOT_DIR / "v82-globe-mobile.png"
        page.screenshot(path=str(shot_path), full_page=False)

        report["checks"]["v82_globe_mobile"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "overflow": overflow,
            "errors": err_summary,
            "screenshot": str(shot_path),
        }
    finally:
        context.close()


def verify_5_homepage_count_and_brands(browser: Browser, report: dict[str, Any]) -> None:
    log("Check 5: Homepage 全部精选=20, 0 errors, 0 forbidden brands")
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    errors = ErrorCollector(page)
    failures: list[str] = []

    try:
        page.goto(
            f"{BASE_URL}/",
            wait_until="networkidle",
            timeout=30000,
        )
        page.wait_for_timeout(700)

        body_text = page.evaluate("() => document.body.innerText")
        forbidden_matches = sorted(set(FORBIDDEN_BRAND_RE.findall(body_text)))
        if forbidden_matches:
            failures.append(f"Forbidden third-party brand names found: {forbidden_matches}")

        # Inspect elements containing "全部精选" to verify count is 20
        all_featured_info = page.evaluate(
            """() => {
                const candidates = Array.from(document.querySelectorAll('button, a, span, div'))
                    .filter(el => {
                        const t = (el.innerText || '').trim();
                        return t.includes('全部精选') && t.length <= 40;
                    })
                    .map(el => (el.innerText || '').replace(/\\s+/g, ' ').trim());
                return Array.from(new Set(candidates));
            }"""
        )

        has_count_20 = any(
            re.search(r"全部精选\D*20\b", text) for text in all_featured_info
        )
        if not has_count_20:
            failures.append(
                f'Expected "全部精选" to show 20, got candidates: {all_featured_info}'
            )

        overflow = check_overflow(page)
        if overflow["hasOverflow"]:
            failures.append(f"Homepage horizontal overflow detected: {overflow}")

        err_summary = errors.summary()
        if err_summary["total"] > 0:
            failures.append(f"Runtime errors: {err_summary}")

        report["checks"]["v82_homepage"] = {
            "passed": len(failures) == 0,
            "failures": failures,
            "all_featured_matches": all_featured_info,
            "has_count_20": has_count_20,
            "forbidden_brands": forbidden_matches,
            "overflow": overflow,
            "errors": err_summary,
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
                verify_1_liquid_ink(browser, report)
                verify_2_scrollytelling_reel(browser, report)
                verify_3_globe_storyteller_desktop(browser, report)
                verify_4_globe_storyteller_mobile(browser, report)
                verify_5_homepage_count_and_brands(browser, report)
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
