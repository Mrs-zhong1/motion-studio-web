#!/usr/bin/env python3
"""
Motion Studio V2 — Phase 2 Headless Playwright Verification Suite.

Verifies:
  - / (6-template showcase on Desktop 1440x900 & Mobile 390x844)
  - /templates/product-3d (Desktop + Mobile; finish switcher pill & craft tabs;
    live 3D stage renders with 0 console/page errors; Light Customizer drawer
    standalone HTML download)
  - /templates/editorial (Desktop + Mobile; scroll through essay & spread;
    click plate switcher; 0 errors & 0 overflow)
  - /templates/architecture (Desktop + Mobile; click "L2 悬挑水景茶室" tab;
    verify SVG floorplan updates; 0 errors & 0 overflow)
  - /templates/cinematic (Desktop + Mobile; click "第二幕" storyboard tab;
    verify FilmGrainShader runs with 0 WebGL/console errors; open Studio Bar
    6-template switcher dropdown on both desktop & 390px mobile and confirm
    zero clipping; Light Customizer standalone HTML download)
  - Load exported standalone HTML files (product-3d and cinematic) via file://
    in Playwright and verify 0 uncaught page errors and 0 horizontal overflow.
  - Captures all 6 required verification screenshots and cleanly stops next start.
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

HYDRATION_PATTERNS = (
    "hydration",
    "did not match",
    "text content does not match",
    "there was an error while hydrating",
    "minified react error #418",
    "minified react error #423",
    "minified react error #425",
)


def log(msg: str) -> None:
    print(f"[verify_phase2] {msg}", file=sys.stderr, flush=True)


class ErrorCollector:
    def __init__(self, label: str) -> None:
        self.label = label
        self.console_errors: list[str] = []
        self.page_errors: list[str] = []
        self.hydration_errors: list[str] = []

    def attach(self, page: Page) -> None:
        def on_console(msg: Any) -> None:
            text = msg.text
            lower = text.lower()
            if any(p in lower for p in HYDRATION_PATTERNS):
                self.hydration_errors.append(f"[{self.label}] console.{msg.type}: {text}")
            if msg.type == "error":
                self.console_errors.append(f"[{self.label}] console.error: {text}")

        def on_pageerror(err: Any) -> None:
            stack = getattr(err, "stack", None)
            text = f"{err}\n{stack}" if stack else str(err)
            lower = text.lower()
            if any(p in lower for p in HYDRATION_PATTERNS):
                self.hydration_errors.append(f"[{self.label}] pageerror: {text}")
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


def check_studio_bar_switcher(page: Page, label: str) -> dict[str, Any]:
    """Open the 6-template Studio Bar popover and verify zero viewport clipping."""
    btn = page.get_by_role("button", name="切换旗舰模板")
    btn.wait_for(state="visible")
    btn.click()
    page.wait_for_timeout(350)

    listbox = page.get_by_role("listbox", name="选择 6 大旗舰模板")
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

    # Close popover with Escape
    page.keyboard.press("Escape")
    page.wait_for_timeout(250)

    return {
        "label": label,
        "option_count": option_count,
        "box": box,
        "viewport": vp,
        "clipped": clipped,
        "ok": (option_count == 6 and not clipped),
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

    # Close drawer via Escape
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

    for vp_name, vp in [("desktop", {"width": 1440, "height": 900}), ("mobile", {"width": 390, "height": 844})]:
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
            "hydration_errors": c.hydration_errors,
            "console_errors_count": len(c.console_errors),
        }
        ctx.close()

    return results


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
        "screenshots": [],
        "standalone_html": {},
    }

    collectors: list[ErrorCollector] = []
    tmp_dir = Path(tempfile.mkdtemp(prefix="motion-studio-v2-p2-export-"))
    product3d_html_path = tmp_dir / "product-3d.html"
    cinematic_html_path = tmp_dir / "cinematic.html"

    try:
        wait_for_server(BASE_URL, timeout_s=30.0)
        log(f"Server is up on {BASE_URL}")

        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                    "--no-sandbox",
                ],
            )

            try:
                # ============================================================
                # 1. HOMEPAGE (/) — 6-template showcase (Desktop + Mobile)
                # ============================================================
                log("Testing / (desktop)")
                ctx = new_context(browser, {"width": 1440, "height": 900})
                page = ctx.new_page()
                c = ErrorCollector("home-desktop")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/", wait_until="load", timeout=20000)
                page.wait_for_timeout(1200)
                report["overflows"].append(check_horizontal_overflow(page, "home-desktop"))

                # Scroll to #templates 6-card showcase
                templates_section = page.locator("#templates")
                templates_section.wait_for(state="visible")
                templates_section.scroll_into_view_if_needed()
                page.wait_for_timeout(900)

                template_links = templates_section.locator('a[href^="/templates/"]')
                link_hrefs = sorted(
                    set(
                        template_links.nth(i).get_attribute("href") or ""
                        for i in range(template_links.count())
                    )
                )
                report["checks"]["home_templates_showcase"] = {
                    "unique_template_hrefs": link_hrefs,
                    "count": len(link_hrefs),
                    "ok": len(link_hrefs) == 6,
                }
                if len(link_hrefs) != 6:
                    report["passed"] = False

                shot = SCREENSHOT_DIR / "home-6templates-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))
                ctx.close()

                log("Testing / (mobile)")
                ctx = new_context(browser, {"width": 390, "height": 844})
                page = ctx.new_page()
                c = ErrorCollector("home-mobile")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/", wait_until="load", timeout=20000)
                page.wait_for_timeout(1200)
                page.locator("#templates").scroll_into_view_if_needed()
                page.wait_for_timeout(600)
                report["overflows"].append(check_horizontal_overflow(page, "home-mobile"))
                ctx.close()

                # ============================================================
                # 2. PRODUCT-3D (/templates/product-3d) (Desktop + Mobile)
                # ============================================================
                log("Testing /templates/product-3d (desktop)")
                ctx = new_context(browser, {"width": 1440, "height": 900})
                page = ctx.new_page()
                c = ErrorCollector("product3d-desktop")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/templates/product-3d", wait_until="load", timeout=20000)
                page.wait_for_timeout(1400)
                report["overflows"].append(check_horizontal_overflow(page, "product3d-desktop"))

                # Verify 3D stage renders
                stage_box = page.locator("canvas").first.bounding_box()
                stage_visible = bool(stage_box and stage_box["width"] > 100 and stage_box["height"] > 100)

                # Capture hero 3D desktop screenshot before switching
                shot = SCREENSHOT_DIR / "product3d-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))

                # Click finish switcher pills (role="radio")
                finish_group = page.locator('[aria-label="外观材质切换"]')
                finish_group.scroll_into_view_if_needed()
                page.wait_for_timeout(300)
                orange_radio = finish_group.get_by_role("radio", name="阳极氧化橙")
                orange_radio.click()
                page.wait_for_timeout(400)
                finish_orange_active = orange_radio.get_attribute("aria-checked") == "true"
                finish_group.get_by_role("radio", name="曜石磨砂黑").click()
                page.wait_for_timeout(350)

                # Click craft tabs (AnimatePresence mode="wait" needs ~600ms exit+enter)
                craft_tablist = page.locator('[aria-label="声学层级切换"]')
                craft_tablist.scroll_into_view_if_needed()
                page.wait_for_timeout(400)
                tab_02 = craft_tablist.get_by_role("tab", name="02 悬浮声学腔")
                tab_02.click()
                page.get_by_text("双磁路同轴悬浮腔").first.wait_for(state="visible", timeout=3000)
                craft_02_visible = (
                    tab_02.get_attribute("aria-selected") == "true"
                    and page.get_by_text("双磁路同轴悬浮腔").first.is_visible()
                )

                tab_03 = craft_tablist.get_by_role("tab", name="03 零延迟空间芯片")
                tab_03.click()
                page.get_by_text("AURA-S1 自研声学 DSP").first.wait_for(state="visible", timeout=3000)
                craft_03_visible = (
                    tab_03.get_attribute("aria-selected") == "true"
                    and page.get_by_text("AURA-S1 自研声学 DSP").first.is_visible()
                )

                # Open Light Customizer drawer & download standalone HTML
                p3d_dl = download_standalone_html(page, product3d_html_path)

                report["checks"]["product3d_desktop"] = {
                    "stage_visible": stage_visible,
                    "stage_box": stage_box,
                    "finish_orange_state": finish_orange_active,
                    "craft_02_visible": craft_02_visible,
                    "craft_03_visible": craft_03_visible,
                    "download": p3d_dl,
                    "ok": bool(stage_visible and craft_02_visible and craft_03_visible and p3d_dl["size_bytes"] > 5000),
                }
                if not report["checks"]["product3d_desktop"]["ok"]:
                    report["passed"] = False
                ctx.close()

                log("Testing /templates/product-3d (mobile)")
                ctx = new_context(browser, {"width": 390, "height": 844})
                page = ctx.new_page()
                c = ErrorCollector("product3d-mobile")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/templates/product-3d", wait_until="load", timeout=20000)
                page.wait_for_timeout(1200)
                report["overflows"].append(check_horizontal_overflow(page, "product3d-mobile"))
                ctx.close()

                # ============================================================
                # 3. EDITORIAL (/templates/editorial) (Desktop + Mobile)
                # ============================================================
                log("Testing /templates/editorial (desktop)")
                ctx = new_context(browser, {"width": 1440, "height": 900})
                page = ctx.new_page()
                c = ErrorCollector("editorial-desktop")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/templates/editorial", wait_until="load", timeout=20000)
                page.wait_for_timeout(1200)
                report["overflows"].append(check_horizontal_overflow(page, "editorial-desktop"))

                shot = SCREENSHOT_DIR / "editorial-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))

                # Scroll through essay & spread
                page.evaluate("() => window.scrollTo(0, document.body.scrollHeight * 0.35)")
                page.wait_for_timeout(700)
                plate_tablist = page.locator('[aria-label="摄影图版切换"]')
                plate_tablist.scroll_into_view_if_needed()
                page.wait_for_timeout(500)

                plate_2 = plate_tablist.get_by_role("tab", name="图版二 · 素陶枝影")
                plate_2.click()
                page.wait_for_timeout(450)
                plate_2_selected = plate_2.get_attribute("aria-selected") == "true"

                plate_3 = plate_tablist.get_by_role("tab", name="图版三 · 光影局部")
                plate_3.click()
                page.wait_for_timeout(450)
                plate_3_selected = plate_3.get_attribute("aria-selected") == "true"

                report["checks"]["editorial_desktop"] = {
                    "plate_2_selected": plate_2_selected,
                    "plate_3_selected": plate_3_selected,
                    "ok": bool(plate_2_selected and plate_3_selected),
                }
                if not report["checks"]["editorial_desktop"]["ok"]:
                    report["passed"] = False
                ctx.close()

                log("Testing /templates/editorial (mobile)")
                ctx = new_context(browser, {"width": 390, "height": 844})
                page = ctx.new_page()
                c = ErrorCollector("editorial-mobile")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/templates/editorial", wait_until="load", timeout=20000)
                page.wait_for_timeout(1000)
                report["overflows"].append(check_horizontal_overflow(page, "editorial-mobile"))
                ctx.close()

                # ============================================================
                # 4. ARCHITECTURE (/templates/architecture) (Desktop + Mobile)
                # ============================================================
                log("Testing /templates/architecture (desktop)")
                ctx = new_context(browser, {"width": 1440, "height": 900})
                page = ctx.new_page()
                c = ErrorCollector("architecture-desktop")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/templates/architecture", wait_until="load", timeout=20000)
                page.wait_for_timeout(1200)
                report["overflows"].append(check_horizontal_overflow(page, "architecture-desktop"))

                shot = SCREENSHOT_DIR / "architecture-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))

                level_tablist = page.locator('[aria-label="建筑楼层平面切换"]')
                level_tablist.scroll_into_view_if_needed()
                page.wait_for_timeout(500)

                svg_before = page.locator('svg[aria-label*="建筑平面蓝图"]').first.get_attribute("aria-label")
                l2_tab = level_tablist.get_by_role("tab", name="L2 悬挑水景茶室")
                l2_tab.click()
                page.wait_for_timeout(550)
                svg_after = page.locator('svg[aria-label*="建筑平面蓝图"]').first.get_attribute("aria-label")

                svg_updated = (svg_before != svg_after) and bool(svg_after and "L2" in svg_after)
                report["checks"]["architecture_desktop"] = {
                    "svg_before": svg_before,
                    "svg_after": svg_after,
                    "svg_updated": svg_updated,
                    "ok": svg_updated,
                }
                if not svg_updated:
                    report["passed"] = False
                ctx.close()

                log("Testing /templates/architecture (mobile)")
                ctx = new_context(browser, {"width": 390, "height": 844})
                page = ctx.new_page()
                c = ErrorCollector("architecture-mobile")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/templates/architecture", wait_until="load", timeout=20000)
                page.wait_for_timeout(1000)
                report["overflows"].append(check_horizontal_overflow(page, "architecture-mobile"))
                ctx.close()

                # ============================================================
                # 5. CINEMATIC (/templates/cinematic) (Desktop + Mobile)
                # ============================================================
                log("Testing /templates/cinematic (desktop)")
                ctx = new_context(browser, {"width": 1440, "height": 900})
                page = ctx.new_page()
                c = ErrorCollector("cinematic-desktop")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/templates/cinematic", wait_until="load", timeout=20000)
                page.wait_for_timeout(1300)
                report["overflows"].append(check_horizontal_overflow(page, "cinematic-desktop"))

                # Verify FilmGrainShader canvas exists
                grain_canvas_count = page.locator("canvas").count()

                # Capture clean cinematic desktop screenshot
                shot = SCREENSHOT_DIR / "cinematic-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))

                # Open Studio Bar 6-template switcher on desktop
                switcher_desktop = check_studio_bar_switcher(page, "cinematic-desktop-switcher")

                # Click 第二幕 storyboard tab
                act_tablist = page.locator('[aria-label="三幕分镜切换"]')
                act_tablist.scroll_into_view_if_needed()
                page.wait_for_timeout(500)
                act2_tab = act_tablist.get_by_role("tab", name="第二幕 · 雨夜霓虹")
                act2_tab.click()
                page.wait_for_timeout(500)
                act2_selected = act2_tab.get_attribute("aria-selected") == "true"

                # Open Light Customizer drawer & download standalone HTML for cinematic
                cin_dl = download_standalone_html(page, cinematic_html_path)

                report["checks"]["cinematic_desktop"] = {
                    "grain_canvas_count": grain_canvas_count,
                    "act2_selected": act2_selected,
                    "switcher_desktop": switcher_desktop,
                    "download": cin_dl,
                    "ok": bool(
                        grain_canvas_count >= 1
                        and act2_selected
                        and switcher_desktop["ok"]
                        and cin_dl["size_bytes"] > 5000
                    ),
                }
                if not report["checks"]["cinematic_desktop"]["ok"]:
                    report["passed"] = False
                ctx.close()

                log("Testing /templates/cinematic (mobile)")
                ctx = new_context(browser, {"width": 390, "height": 844})
                page = ctx.new_page()
                c = ErrorCollector("cinematic-mobile")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/templates/cinematic", wait_until="load", timeout=20000)
                page.wait_for_timeout(1200)
                report["overflows"].append(check_horizontal_overflow(page, "cinematic-mobile"))

                # Capture clean cinematic mobile screenshot
                shot = SCREENSHOT_DIR / "cinematic-mobile.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))

                # Open Studio Bar 6-template switcher on 390px mobile & confirm zero clipping
                switcher_mobile = check_studio_bar_switcher(page, "cinematic-mobile-switcher")
                report["checks"]["cinematic_mobile_switcher"] = switcher_mobile
                if not switcher_mobile["ok"]:
                    report["passed"] = False
                ctx.close()

                # ============================================================
                # 6. STANDALONE EXPORTED HTML VERIFICATION (file://)
                # ============================================================
                log("Verifying exported standalone HTML files via file://")
                p3d_standalone = verify_standalone_html_file(browser, product3d_html_path, "product-3d")
                cin_standalone = verify_standalone_html_file(browser, cinematic_html_path, "cinematic")
                report["standalone_html"]["product-3d"] = p3d_standalone
                report["standalone_html"]["cinematic"] = cin_standalone

                for item in (p3d_standalone, cin_standalone):
                    for vp_name, vp_data in item["viewports"].items():
                        if vp_data["page_errors"]:
                            report["page_errors"].extend(vp_data["page_errors"])
                            report["passed"] = False
                        if vp_data["overflow"]["overflow"]:
                            report["overflows"].append(vp_data["overflow"])
                            report["passed"] = False

            finally:
                browser.close()

    finally:
        log("Stopping Next.js server cleanly...")
        try:
            os.killpg(os.getpgid(server_proc.pid), signal.SIGTERM)
            server_proc.wait(timeout=8)
        except Exception:  # noqa: BLE001
            try:
                os.killpg(os.getpgid(server_proc.pid), signal.SIGKILL)
            except Exception:  # noqa: BLE001
                pass
        log("Server stopped.")

    # Aggregate errors & overflows
    for c in collectors:
        report["console_errors"].extend(c.console_errors)
        report["page_errors"].extend(c.page_errors)
        report["hydration_errors"].extend(c.hydration_errors)

    if report["console_errors"] or report["page_errors"] or report["hydration_errors"]:
        report["passed"] = False
    if any(o["overflow"] for o in report["overflows"]):
        report["passed"] = False

    return report


def main() -> None:
    report = run_verification()
    print(json.dumps(report, ensure_ascii=False, indent=2))
    sys.exit(0 if report["passed"] else 1)


if __name__ == "__main__":
    main()
