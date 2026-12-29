#!/usr/bin/env python3
"""
Motion Studio V2 — Phase 3 Headless Playwright Verification Suite.

Verifies:
  1. / (Desktop 1440x900 & Mobile 390x844):
     - #templates renders all 8 flagship template cards
     - Component teaser grid renders all 16 items
     - 0 errors (console/page/hydration), 0 horizontal overflow
  2. /components (Desktop 1440x900):
     - 16 sidebar items
     - Click through all 6 new Phase 3 components:
       丝绸液态波纹, 弥散色散光球, 矩阵字符解码, 环形旋转印章, 物理拖拽叠卡, 帷幕遮罩揭示
     - 0 WebGL/console/page/hydration errors and non-empty Doubao/WorkBuddy Prompt
     - Save SilkWaveShader screenshot as lab-16components-desktop.png
  3. /templates/fashion (Desktop 1440x900 & Mobile 390x844):
     - fashion-01.png loads (naturalWidth > 0)
     - Click "AW26 暗夜流光" season tab
     - Open Light Customizer drawer and download motion-studio-fashion-standalone.html
     - 0 errors, 0 overflow; save fashion-desktop.png
  4. /templates/gallery (Desktop 1440x900 & Mobile 390x844):
     - gallery-01.png loads (naturalWidth > 0)
     - Click "二号厅 · 水墨光影" hall tab
     - Open Studio Bar 8-template switcher popover on 390px mobile (8 options & 0 clipping)
     - Download motion-studio-gallery-standalone.html
     - 0 errors, 0 overflow; save gallery-desktop.png and gallery-mobile.png
  5. Load both downloaded standalone HTML files via file:// on Desktop & Mobile:
     - 0 page errors, 0 console errors, 0 horizontal overflow
"""

from __future__ import annotations

import json
import os
import signal
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path
from typing import Any

from playwright.sync_api import BrowserContext, Page, sync_playwright

V2_DIR = Path("/home/antigravity/motion-studio-web/v2")
SCREENSHOT_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "d4a2561b-65ee-4741-b809-fcfa1073fa5e/v2_screenshots"
)
PORT = 3102
BASE_URL = f"http://127.0.0.1:{PORT}"

NEW_COMPONENTS = [
    ("液态丝绸波纹着色器", "SilkWaveShader"),
    ("虹彩弥散光斑着色器", "ChromaticBlobShader"),
    ("矩阵加密解码标题", "ScrambleDecodeText"),
    ("环形文字旋转印章", "CircularTextOrbit"),
    ("立体拖拽卡片牌堆", "CardStackDeck"),
    ("电影级幕布揭幕画幅", "CurtainRevealImage"),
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
    print(f"[verify_phase3] {msg}", file=sys.stderr, flush=True)


class ErrorCollector:
    def __init__(self, label: str) -> None:
        self.label = label
        self.console_errors: list[str] = []
        self.page_errors: list[str] = []
        self.hydration_errors: list[str] = []
        self.webgl_errors: list[str] = []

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
            elif msg.type == "warning" and any(p in lower for p in ("gl_invalid", "could not compile", "shader error")):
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

        page.on("console", on_console)
        page.on("pageerror", on_pageerror)


def wait_for_server(url: str, timeout_s: float = 30.0) -> None:
    deadline = time.time() + timeout_s
    last_err: Exception | None = None
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2.0) as resp:
                if resp.status < 500:
                    return
        except Exception as exc:  # noqa: BLE001
            last_err = exc
        time.sleep(0.35)
    raise RuntimeError(f"Server at {url} did not become ready within {timeout_s}s: {last_err}")


def check_horizontal_overflow(page: Page, label: str) -> dict[str, Any]:
    metrics = page.evaluate(
        """() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
        })"""
    )
    overflow = metrics["scrollWidth"] > metrics["innerWidth"] + 1
    return {
        "label": label,
        "scrollWidth": metrics["scrollWidth"],
        "innerWidth": metrics["innerWidth"],
        "overflow": overflow,
    }


def new_context(browser: Any, viewport: dict[str, int]) -> BrowserContext:
    ctx = browser.new_context(
        viewport=viewport,
        device_scale_factor=1,
        accept_downloads=True,
        permissions=["clipboard-read", "clipboard-write"],
    )
    ctx.set_default_timeout(15000)
    return ctx


def check_image_loaded(page: Page, img_substring: str) -> dict[str, Any]:
    result = page.evaluate(
        """(substr) => {
            const imgs = Array.from(document.querySelectorAll('img'));
            const matched = imgs.filter(img => (img.getAttribute('src') || '').includes(substr) || (img.currentSrc || '').includes(substr));
            return matched.map(img => ({
                src: img.getAttribute('src'),
                currentSrc: img.currentSrc,
                complete: img.complete,
                naturalWidth: img.naturalWidth,
                naturalHeight: img.naturalHeight,
            }));
        }""",
        img_substring,
    )
    loaded = [m for m in result if m["complete"] and m["naturalWidth"] > 0]
    return {
        "substring": img_substring,
        "matched_count": len(result),
        "loaded_count": len(loaded),
        "images": result,
        "ok": len(loaded) > 0,
    }


def check_studio_bar_switcher(page: Page, label: str) -> dict[str, Any]:
    """Open the 8-template Studio Bar popover and verify 8 options & zero viewport clipping."""
    btn = page.get_by_role("button", name="切换旗舰模板")
    btn.wait_for(state="visible")
    btn.click()
    page.wait_for_timeout(350)

    listbox = page.get_by_role("listbox", name="选择 8 大旗舰模板")
    listbox.wait_for(state="visible")
    option_count = listbox.get_by_role("option").count()
    box = listbox.bounding_box()
    vp = page.viewport_size or {"width": 0, "height": 0}

    clipped = True
    if box is not None:
        clipped = (
            box["x"] < -0.5
            or box["y"] < -0.5
            or (box["x"] + box["width"]) > (vp["width"] + 1.0)
            or (box["y"] + box["height"]) > (vp["height"] + 1.0)
        )

    page.keyboard.press("Escape")
    page.wait_for_timeout(250)

    return {
        "label": label,
        "option_count": option_count,
        "box": box,
        "viewport": vp,
        "clipped": clipped,
        "ok": (option_count == 8 and not clipped),
    }


def download_standalone_html(page: Page, target_path: Path) -> dict[str, Any]:
    """Open Light Customizer drawer and trigger standalone HTML download."""
    trigger = page.get_by_role("button", name="轻编辑与导出")
    trigger.wait_for(state="visible")
    trigger.click()
    page.wait_for_timeout(450)

    drawer = page.locator('[aria-label="轻编辑与一键导出面板"]')
    drawer.wait_for(state="visible")

    dl_btn = drawer.get_by_role("button", name="下载独立成品 HTML")
    dl_btn.scroll_into_view_if_needed()
    with page.expect_download(timeout=15000) as dl_info:
        dl_btn.click()
    download = dl_info.value
    download.save_as(str(target_path))

    page.keyboard.press("Escape")
    page.wait_for_timeout(350)

    size_bytes = target_path.stat().st_size if target_path.exists() else 0
    return {
        "suggested_filename": download.suggested_filename,
        "saved_path": str(target_path),
        "size_bytes": size_bytes,
    }


def verify_standalone_html_file(
    browser: Any, html_path: Path, name: str
) -> dict[str, Any]:
    """Load exported standalone HTML via file:// on Desktop & Mobile."""
    results: dict[str, Any] = {"name": name, "path": str(html_path), "viewports": {}}
    file_url = html_path.resolve().as_uri()

    for vp_name, vp in [
        ("desktop", {"width": 1440, "height": 900}),
        ("mobile", {"width": 390, "height": 844}),
    ]:
        ctx = new_context(browser, vp)
        page = ctx.new_page()
        c = ErrorCollector(f"standalone-{name}-{vp_name}")
        c.attach(page)
        page.goto(file_url, wait_until="domcontentloaded", timeout=20000)
        page.wait_for_timeout(1200)
        overflow = check_horizontal_overflow(page, f"standalone-{name}-{vp_name}")
        title = page.title()
        body_len = page.evaluate("() => (document.body.innerText || '').trim().length")
        results["viewports"][vp_name] = {
            "title": title,
            "body_text_length": body_len,
            "overflow": overflow,
            "page_errors": c.page_errors,
            "console_errors": c.console_errors,
            "hydration_errors": c.hydration_errors,
            "ok": (
                len(c.page_errors) == 0
                and len(c.console_errors) == 0
                and not overflow["overflow"]
                and body_len > 100
            ),
        }
        ctx.close()

    return results


def merge_errors(report: dict[str, Any], collector: ErrorCollector) -> None:
    report["console_errors"].extend(collector.console_errors)
    report["page_errors"].extend(collector.page_errors)
    report["hydration_errors"].extend(collector.hydration_errors)
    report["webgl_errors"].extend(collector.webgl_errors)


def run_verification() -> dict[str, Any]:
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    next_bin = V2_DIR / "node_modules" / ".bin" / "next"
    cmd = (
        [str(next_bin), "start", "-p", str(PORT), "-H", "127.0.0.1"]
        if next_bin.exists()
        else ["npx", "next", "start", "-p", str(PORT), "-H", "127.0.0.1"]
    )
    log(f"Starting Next.js server: {' '.join(cmd)}")
    server_proc = subprocess.Popen(
        cmd,
        cwd=str(V2_DIR),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        start_new_session=True,
    )

    report: dict[str, Any] = {
        "passed": True,
        "checks": {},
        "overflows": [],
        "console_errors": [],
        "page_errors": [],
        "hydration_errors": [],
        "webgl_errors": [],
        "screenshots": [],
        "standalone_html": {},
    }

    tmp_dir = Path(tempfile.mkdtemp(prefix="motion-studio-p3-"))

    try:
        wait_for_server(BASE_URL, timeout_s=30.0)
        log(f"Server is ready at {BASE_URL}")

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

            # ------------------------------------------------------------------
            # 1. / (Desktop 1440x900 & Mobile 390x844)
            # ------------------------------------------------------------------
            home_result: dict[str, Any] = {}
            for vp_name, vp in [
                ("desktop", {"width": 1440, "height": 900}),
                ("mobile", {"width": 390, "height": 844}),
            ]:
                log(f"Checking / on {vp_name} ({vp['width']}x{vp['height']})")
                ctx = new_context(browser, vp)
                page = ctx.new_page()
                c = ErrorCollector(f"home-{vp_name}")
                c.attach(page)
                page.goto(f"{BASE_URL}/", wait_until="networkidle", timeout=30000)
                page.wait_for_timeout(800)

                template_cards = page.locator('section#templates a[href^="/templates/"]').count()
                teaser_cards = page.locator('a[href^="/components?id="]').count()
                ov = check_horizontal_overflow(page, f"home-{vp_name}")
                if ov["overflow"]:
                    report["overflows"].append(ov)
                merge_errors(report, c)

                home_result[vp_name] = {
                    "template_cards": template_cards,
                    "teaser_cards": teaser_cards,
                    "overflow": ov,
                    "ok": (
                        template_cards == 8
                        and teaser_cards == 16
                        and not ov["overflow"]
                        and len(c.console_errors) == 0
                        and len(c.page_errors) == 0
                        and len(c.hydration_errors) == 0
                    ),
                }
                ctx.close()
            report["checks"]["home"] = home_result

            # ------------------------------------------------------------------
            # 2. /components (Desktop 1440x900)
            # ------------------------------------------------------------------
            log("Checking /components on desktop (1440x900)")
            ctx = new_context(browser, {"width": 1440, "height": 900})
            page = ctx.new_page()
            c = ErrorCollector("components-desktop")
            c.attach(page)
            page.goto(f"{BASE_URL}/components", wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(800)

            sidebar_aside = page.locator("aside", has_text="组件目录").first
            sidebar_count = sidebar_aside.locator("button").count()
            comp_checks: list[dict[str, Any]] = []

            for name_zh, name_en in NEW_COMPONENTS:
                log(f"  Clicking component: {name_zh} ({name_en})")
                btn = sidebar_aside.locator("button", has_text=name_zh).first
                btn.scroll_into_view_if_needed()
                btn.click()
                page.wait_for_timeout(700)

                # Ensure Doubao / WorkBuddy prompt tab is active & non-empty
                prompt_tab = page.get_by_role("button", name="豆包 / WorkBuddy 直出 Prompt（单文件 HTML）")
                if prompt_tab.count() > 0:
                    prompt_tab.first.click()
                    page.wait_for_timeout(200)

                prompt_text = page.locator("pre").first.inner_text().strip()
                has_canvas = page.locator("canvas").count() > 0
                comp_checks.append(
                    {
                        "nameZh": name_zh,
                        "name": name_en,
                        "prompt_length": len(prompt_text),
                        "prompt_non_empty": len(prompt_text) > 100,
                        "has_canvas": has_canvas,
                    }
                )

                if name_en == "SilkWaveShader":
                    # Scroll to top so the live stage and sidebar are framed cleanly
                    page.evaluate("() => window.scrollTo(0, 0)")
                    page.wait_for_timeout(500)
                    shot = SCREENSHOT_DIR / "lab-16components-desktop.png"
                    page.screenshot(path=str(shot), full_page=False)
                    report["screenshots"].append(str(shot))

            ov_comp = check_horizontal_overflow(page, "components-desktop")
            if ov_comp["overflow"]:
                report["overflows"].append(ov_comp)
            merge_errors(report, c)

            report["checks"]["components"] = {
                "sidebar_count": sidebar_count,
                "new_components": comp_checks,
                "overflow": ov_comp,
                "ok": (
                    sidebar_count == 16
                    and all(x["prompt_non_empty"] for x in comp_checks)
                    and not ov_comp["overflow"]
                    and len(c.console_errors) == 0
                    and len(c.page_errors) == 0
                    and len(c.hydration_errors) == 0
                    and len(c.webgl_errors) == 0
                ),
            }
            ctx.close()

            # ------------------------------------------------------------------
            # 3. /templates/fashion (Desktop 1440x900 & Mobile 390x844)
            # ------------------------------------------------------------------
            fashion_result: dict[str, Any] = {}
            fashion_html_path = tmp_dir / "motion-studio-fashion-standalone.html"

            for vp_name, vp in [
                ("desktop", {"width": 1440, "height": 900}),
                ("mobile", {"width": 390, "height": 844}),
            ]:
                log(f"Checking /templates/fashion on {vp_name}")
                ctx = new_context(browser, vp)
                page = ctx.new_page()
                c = ErrorCollector(f"fashion-{vp_name}")
                c.attach(page)
                page.goto(f"{BASE_URL}/templates/fashion", wait_until="networkidle", timeout=30000)
                page.wait_for_timeout(1000)

                img_info = check_image_loaded(page, "fashion-01.png")

                if vp_name == "desktop":
                    shot = SCREENSHOT_DIR / "fashion-desktop.png"
                    page.screenshot(path=str(shot), full_page=False)
                    report["screenshots"].append(str(shot))

                # Click AW26 暗夜流光 season tab
                aw26_btn = page.locator('[role="tab"]', has_text="AW26 暗夜流光").first
                aw26_btn.scroll_into_view_if_needed()
                aw26_btn.click()
                page.wait_for_timeout(450)
                aw26_active = page.evaluate(
                    "() => document.body.innerText.includes('AV-AW26')"
                )

                dl_info = None
                if vp_name == "desktop":
                    dl_info = download_standalone_html(page, fashion_html_path)

                ov = check_horizontal_overflow(page, f"fashion-{vp_name}")
                if ov["overflow"]:
                    report["overflows"].append(ov)
                merge_errors(report, c)

                fashion_result[vp_name] = {
                    "image": img_info,
                    "aw26_tab_clicked_ok": aw26_active,
                    "download": dl_info,
                    "overflow": ov,
                    "ok": (
                        img_info["ok"]
                        and aw26_active
                        and (dl_info is None or (dl_info["suggested_filename"] == "motion-studio-fashion-standalone.html" and dl_info["size_bytes"] > 1000))
                        and not ov["overflow"]
                        and len(c.console_errors) == 0
                        and len(c.page_errors) == 0
                        and len(c.hydration_errors) == 0
                    ),
                }
                ctx.close()
            report["checks"]["fashion"] = fashion_result

            # ------------------------------------------------------------------
            # 4. /templates/gallery (Desktop 1440x900 & Mobile 390x844)
            # ------------------------------------------------------------------
            gallery_result: dict[str, Any] = {}
            gallery_html_path = tmp_dir / "motion-studio-gallery-standalone.html"

            for vp_name, vp in [
                ("desktop", {"width": 1440, "height": 900}),
                ("mobile", {"width": 390, "height": 844}),
            ]:
                log(f"Checking /templates/gallery on {vp_name}")
                ctx = new_context(browser, vp)
                page = ctx.new_page()
                c = ErrorCollector(f"gallery-{vp_name}")
                c.attach(page)
                page.goto(f"{BASE_URL}/templates/gallery", wait_until="networkidle", timeout=30000)
                page.wait_for_timeout(1000)

                img_info = check_image_loaded(page, "gallery-01.png")

                if vp_name == "desktop":
                    shot = SCREENSHOT_DIR / "gallery-desktop.png"
                    page.screenshot(path=str(shot), full_page=False)
                    report["screenshots"].append(str(shot))
                else:
                    shot = SCREENSHOT_DIR / "gallery-mobile.png"
                    page.screenshot(path=str(shot), full_page=False)
                    report["screenshots"].append(str(shot))

                # Click 二号厅 · 水墨光影 hall tab
                hall2_btn = page.locator('[role="tab"]', has_text="二号厅 · 水墨光影").first
                hall2_btn.scroll_into_view_if_needed()
                hall2_btn.click()
                page.wait_for_timeout(450)
                hall2_active = page.evaluate(
                    "() => document.body.innerText.includes('85 Lux')"
                )

                # Test Studio Bar 8-template switcher popover (especially on 390px mobile)
                switcher_info = check_studio_bar_switcher(page, f"gallery-{vp_name}")

                dl_info = None
                if vp_name == "desktop":
                    dl_info = download_standalone_html(page, gallery_html_path)

                ov = check_horizontal_overflow(page, f"gallery-{vp_name}")
                if ov["overflow"]:
                    report["overflows"].append(ov)
                merge_errors(report, c)

                gallery_result[vp_name] = {
                    "image": img_info,
                    "hall2_tab_clicked_ok": hall2_active,
                    "studio_bar_switcher": switcher_info,
                    "download": dl_info,
                    "overflow": ov,
                    "ok": (
                        img_info["ok"]
                        and hall2_active
                        and switcher_info["ok"]
                        and (dl_info is None or (dl_info["suggested_filename"] == "motion-studio-gallery-standalone.html" and dl_info["size_bytes"] > 1000))
                        and not ov["overflow"]
                        and len(c.console_errors) == 0
                        and len(c.page_errors) == 0
                        and len(c.hydration_errors) == 0
                    ),
                }
                ctx.close()
            report["checks"]["gallery"] = gallery_result

            # ------------------------------------------------------------------
            # 5. Standalone HTML verification via file:// (Desktop & Mobile)
            # ------------------------------------------------------------------
            log("Verifying downloaded standalone HTML files via file://")
            for name, path in [
                ("fashion", fashion_html_path),
                ("gallery", gallery_html_path),
            ]:
                st_res = verify_standalone_html_file(browser, path, name)
                report["standalone_html"][name] = st_res
                for vp_name, vp_data in st_res["viewports"].items():
                    if vp_data["overflow"]["overflow"]:
                        report["overflows"].append(vp_data["overflow"])
                    report["page_errors"].extend(vp_data["page_errors"])
                    report["console_errors"].extend(vp_data["console_errors"])
                    report["hydration_errors"].extend(vp_data["hydration_errors"])

            browser.close()

        # Compute overall pass/fail
        all_checks_ok = (
            report["checks"]["home"]["desktop"]["ok"]
            and report["checks"]["home"]["mobile"]["ok"]
            and report["checks"]["components"]["ok"]
            and report["checks"]["fashion"]["desktop"]["ok"]
            and report["checks"]["fashion"]["mobile"]["ok"]
            and report["checks"]["gallery"]["desktop"]["ok"]
            and report["checks"]["gallery"]["mobile"]["ok"]
            and report["standalone_html"]["fashion"]["viewports"]["desktop"]["ok"]
            and report["standalone_html"]["fashion"]["viewports"]["mobile"]["ok"]
            and report["standalone_html"]["gallery"]["viewports"]["desktop"]["ok"]
            and report["standalone_html"]["gallery"]["viewports"]["mobile"]["ok"]
            and len(report["overflows"]) == 0
            and len(report["console_errors"]) == 0
            and len(report["page_errors"]) == 0
            and len(report["hydration_errors"]) == 0
            and len(report["webgl_errors"]) == 0
        )
        report["passed"] = all_checks_ok

    finally:
        log("Stopping Next.js server...")
        try:
            os.killpg(os.getpgid(server_proc.pid), signal.SIGTERM)
        except ProcessLookupError:
            pass
        try:
            server_proc.wait(timeout=8)
        except subprocess.TimeoutExpired:
            try:
                os.killpg(os.getpgid(server_proc.pid), signal.SIGKILL)
            except ProcessLookupError:
                pass
        log("Server stopped cleanly.")

    return report


if __name__ == "__main__":
    result = run_verification()
    print(json.dumps(result, ensure_ascii=False, indent=2))
    sys.exit(0 if result["passed"] else 1)
