#!/usr/bin/env python3
"""
Motion Studio V10 — Default Landing State Cover Capturer (All 20 Official Templates).

Serves `/home/antigravity/motion-studio-web/v2/out` under `/motion-studio-web/v2/`
on `http://127.0.0.1:3113` in a background thread, opens each of the 20 curated
official templates in headless Chromium (1440x900, DPR=1, SwiftShader WebGL) in
its pure default landing state (ZERO clicks, ZERO scroll, ZERO mid-interaction),
crops below the 48px WhiteboardTopBar (`x=0, y=48, width=1440, height=852`),
resizes smoothly with Pillow LANCZOS to 1200x710 JPEG (quality=88, optimize=True),
and validates file size (>12KB) and non-blank pixel variance.
"""

from __future__ import annotations

import http.server
import io
import mimetypes
import posixpath
import sys
import threading
import urllib.parse
from pathlib import Path
from typing import Any

from PIL import Image, ImageStat
from playwright.sync_api import Page, sync_playwright

V2_DIR = Path("/home/antigravity/motion-studio-web/v2")
OUT_DIR = V2_DIR / "out"
COVERS_DIR = V2_DIR / "public" / "assets" / "covers"

HOST = "127.0.0.1"
PORT = 3113
BASE_PATH = "/motion-studio-web/v2"
BASE_URL = f"http://{HOST}:{PORT}{BASE_PATH}"

VIEWPORT_WIDTH = 1440
VIEWPORT_HEIGHT = 900
TOPBAR_HEIGHT = 48
CLIP_RECT = {
    "x": 0,
    "y": TOPBAR_HEIGHT,
    "width": VIEWPORT_WIDTH,
    "height": VIEWPORT_HEIGHT - TOPBAR_HEIGHT,  # 852 (1.69:1)
}
TARGET_SIZE = (1200, 710)
MIN_FILE_BYTES = 12 * 1024  # 12 KB
MIN_STDDEV = 5.0

TEMPLATE_SLUGS: list[str] = [
    "liquid-ink-reveal",
    "scrollytelling-reel",
    "globe-storyteller",
    "gravity-playground",
    "web-os-studio",
    "scroll-explode",
    "particle-morph",
    "morph-studio-3d",
    "creator-persona",
    "prism-optics",
    "depth-tunnel",
    "cinema-stage",
    "agency",
    "saas",
    "product-3d",
    "editorial",
    "architecture",
    "cinematic",
    "fashion",
    "gallery",
]

SETTLE_MS_OVERRIDES: dict[str, int] = {
    "gravity-playground": 2200,
}
DEFAULT_SETTLE_MS = 1800


def log(msg: str) -> None:
    print(f"[capture_all_covers] {msg}", flush=True)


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


def wait_for_fonts_and_visible_images(page: Page, timeout_ms: int = 8000) -> dict[str, Any]:
    """Wait for document.fonts.ready and all visible <img> elements in viewport to complete."""
    return page.evaluate(
        """async (timeoutMs) => {
            if (document.fonts && document.fonts.ready) {
                await Promise.race([
                    document.fonts.ready,
                    new Promise(r => setTimeout(r, timeoutMs)),
                ]);
            }

            const isVisibleInViewport = (img) => {
                const style = window.getComputedStyle(img);
                if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) {
                    return false;
                }
                const rect = img.getBoundingClientRect();
                if (rect.width <= 0 || rect.height <= 0) return false;
                return rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;
            };

            const visibleImgs = Array.from(document.querySelectorAll('img')).filter(isVisibleInViewport);
            await Promise.race([
                Promise.all(
                    visibleImgs.map(img => {
                        if (img.complete) {
                            return typeof img.decode === 'function'
                                ? img.decode().catch(() => {})
                                : Promise.resolve();
                        }
                        return new Promise(resolve => {
                            const done = () => resolve();
                            img.addEventListener('load', done, { once: true });
                            img.addEventListener('error', done, { once: true });
                        });
                    })
                ),
                new Promise(r => setTimeout(r, timeoutMs)),
            ]);

            const loadedCount = visibleImgs.filter(img => img.complete && img.naturalWidth > 0).length;
            const broken = visibleImgs
                .filter(img => !img.complete || img.naturalWidth === 0)
                .map(img => img.currentSrc || img.getAttribute('src') || '');

            return {
                visibleImages: visibleImgs.length,
                loadedImages: loadedCount,
                brokenImages: broken,
            };
        }""",
        timeout_ms,
    )


def capture_template_cover(page: Page, slug: str) -> dict[str, Any]:
    url = f"{BASE_URL}/templates/{slug}/"
    page_errors: list[str] = []
    console_errors: list[str] = []
    page.on("pageerror", lambda exc: page_errors.append(str(exc)))
    page.on(
        "console",
        lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
    )

    page.goto(url, wait_until="networkidle", timeout=30000)

    # Pure default landing state: ZERO clicks, ZERO scroll, ZERO interaction.
    img_info = wait_for_fonts_and_visible_images(page)

    settle_ms = SETTLE_MS_OVERRIDES.get(slug, DEFAULT_SETTLE_MS)
    page.wait_for_timeout(settle_ms)

    raw_png = page.screenshot(clip=CLIP_RECT, type="png")
    with Image.open(io.BytesIO(raw_png)) as im:
        rgb = im.convert("RGB")
        resized = rgb.resize(TARGET_SIZE, Image.Resampling.LANCZOS)
        out_path = COVERS_DIR / f"{slug}.jpg"
        resized.save(out_path, format="JPEG", quality=88, optimize=True)

    # Re-open saved JPEG from disk to verify integrity, size, dimensions, and pixel variance
    file_size = out_path.stat().st_size
    with Image.open(out_path) as saved:
        width, height = saved.size
        stat = ImageStat.Stat(saved.convert("RGB"))
        mean_rgb = [round(v, 2) for v in stat.mean]
        std_rgb = [round(v, 2) for v in stat.stddev]
        avg_std = round(sum(stat.stddev) / 3.0, 2)
        max_std = round(max(stat.stddev), 2)

    assert (width, height) == TARGET_SIZE, (
        f"{slug}: expected {TARGET_SIZE}, got {(width, height)}"
    )
    assert file_size > MIN_FILE_BYTES, (
        f"{slug}: cover file too small ({file_size} bytes <= {MIN_FILE_BYTES} bytes)"
    )
    assert avg_std >= MIN_STDDEV and max_std >= MIN_STDDEV, (
        f"{slug}: cover appears blank/flat (mean={mean_rgb}, std={std_rgb})"
    )

    return {
        "slug": slug,
        "path": str(out_path),
        "width": width,
        "height": height,
        "bytes": file_size,
        "kb": round(file_size / 1024.0, 1),
        "mean_rgb": mean_rgb,
        "std_rgb": std_rgb,
        "avg_std": avg_std,
        "settle_ms": settle_ms,
        "visible_images": img_info["visibleImages"],
        "loaded_images": img_info["loadedImages"],
        "broken_images": img_info["brokenImages"],
        "page_errors": page_errors,
        "console_errors": console_errors,
    }


def main() -> int:
    if not OUT_DIR.is_dir():
        log(f"ERROR: Static export directory not found: {OUT_DIR}")
        return 2

    COVERS_DIR.mkdir(parents=True, exist_ok=True)

    server = ReusableThreadingHTTPServer((HOST, PORT), SubpathStaticHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    log(f"Serving {OUT_DIR} at {BASE_URL}/ (port {PORT})")

    results: list[dict[str, Any]] = []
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
                for idx, slug in enumerate(TEMPLATE_SLUGS, start=1):
                    context = browser.new_context(
                        viewport={"width": VIEWPORT_WIDTH, "height": VIEWPORT_HEIGHT},
                        device_scale_factor=1,
                    )
                    page = context.new_page()
                    try:
                        res = capture_template_cover(page, slug)
                        results.append(res)
                        warn = ""
                        if res["broken_images"]:
                            warn += f" [broken_imgs={res['broken_images']}]"
                        if res["page_errors"] or res["console_errors"]:
                            warn += (
                                f" [page_err={len(res['page_errors'])}, "
                                f"console_err={len(res['console_errors'])}]"
                            )
                        log(
                            f"[{idx:02d}/20] {slug:<22s} "
                            f"{res['width']}x{res['height']}  "
                            f"{res['kb']:6.1f} KB ({res['bytes']:>7d} B)  "
                            f"mean={res['mean_rgb']} std={res['std_rgb']} (avg={res['avg_std']:.1f}) "
                            f"settle={res['settle_ms']}ms{warn}"
                        )
                    except Exception as exc:
                        failures.append(f"{slug}: {exc}")
                        log(f"[{idx:02d}/20] FAILED {slug}: {exc}")
                    finally:
                        context.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        log("HTTP server shut down cleanly.")

    log(f"Summary: {len(results)}/{len(TEMPLATE_SLUGS)} covers captured and verified.")
    if failures:
        log("Failures:")
        for f in failures:
            log(f"  - {f}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
