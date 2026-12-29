#!/usr/bin/env python3
"""
Motion Studio V2 — End-to-End Headless Playwright Verification Suite.

Verifies:
  - Desktop (1440x900) and Mobile (390x844) across all 4 routes:
      /, /components, /templates/agency, /templates/saas
  - Component Lab: switching >= 4 components across WebGL / Typography / Interaction,
    verifying Doubao/WorkBuddy single-file HTML prompt & React TSX tab
  - Agency Template: scrolling through manifesto & gallery, opening Light Customizer drawer,
    updating brandName and verifying live DOM update
  - SaaS Template: clicking workflow tabs ("02 智能编排", "03 极速交付") and pricing toggle,
    opening Light Customizer drawer, triggering download & copy actions
  - Standalone HTML Export: capturing downloaded standalone HTML and opening it in headless
    Chromium to verify 0 uncaught page errors
  - Zero console errors, zero uncaught page errors, zero React hydration errors,
    zero horizontal overflow (scrollWidth <= innerWidth + 1) across all routes & viewports
  - Captures all 10 required verification screenshots.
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
BASE_URL = "http://127.0.0.1:3100"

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
    print(f"[verify_v2] {msg}", file=sys.stderr, flush=True)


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
    ctx.set_default_timeout(12000)
    return ctx


def run_verification() -> dict[str, Any]:
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    next_bin = V2_DIR / "node_modules" / ".bin" / "next"
    cmd = [str(next_bin), "start", "-p", "3100", "-H", "127.0.0.1"] if next_bin.exists() else [
        "npx", "next", "start", "-p", "3100", "-H", "127.0.0.1"
    ]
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
    tmp_dir = Path(tempfile.mkdtemp(prefix="motion-studio-v2-export-"))
    agency_html_path: Path | None = None
    saas_html_path: Path | None = None

    try:
        wait_for_server(BASE_URL, timeout_s=30.0)
        log("Server is up on http://127.0.0.1:3100")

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
                # 1. HOMEPAGE (Desktop + Mobile)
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
                shot = SCREENSHOT_DIR / "home-desktop.png"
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
                report["overflows"].append(check_horizontal_overflow(page, "home-mobile"))
                shot = SCREENSHOT_DIR / "home-mobile.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))
                ctx.close()

                # ============================================================
                # 2. COMPONENT LAB (/components) (Desktop + Mobile)
                # ============================================================
                log("Testing /components (desktop)")
                ctx = new_context(browser, {"width": 1440, "height": 900})
                page = ctx.new_page()
                c = ErrorCollector("lab-desktop")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/components", wait_until="load", timeout=20000)
                page.wait_for_timeout(1000)

                aside_buttons = page.locator("aside").first.locator("button")
                report["checks"]["lab_sidebar_count"] = aside_buttons.count()

                switched_components: list[str] = [page.locator("h2").first.inner_text().strip()]

                # Verify Doubao/WorkBuddy Prompt tab (default)
                prompt_text = page.locator("pre").first.inner_text().strip()
                has_chinese = any("\u4e00" <= ch <= "\u9fff" for ch in prompt_text)
                has_html_hint = ("HTML" in prompt_text) or ("html" in prompt_text) or ("单文件" in prompt_text)
                report["checks"]["lab_domestic_prompt"] = {
                    "length": len(prompt_text),
                    "has_chinese": has_chinese,
                    "has_html_hint": has_html_hint,
                }
                if not (len(prompt_text) > 100 and has_chinese and has_html_hint):
                    report["passed"] = False

                # Switch to React/TSX tab and verify
                page.get_by_role("button", name="React / Tailwind 源码（TSX）").click()
                page.wait_for_timeout(300)
                tsx_text = page.locator("pre").first.inner_text().strip()
                report["checks"]["lab_tsx_tab"] = {
                    "length": len(tsx_text),
                    "has_import_or_export": ("import" in tsx_text or "export" in tsx_text or "function" in tsx_text),
                }
                if len(tsx_text) <= 40:
                    report["passed"] = False

                # Switch back to domestic prompt tab
                page.get_by_role("button", name="豆包 / WorkBuddy 直出 Prompt（单文件 HTML）").click()
                page.wait_for_timeout(300)

                # Capture initial healthy lab-desktop screenshot before switching
                shot = SCREENSHOT_DIR / "lab-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))

                # Click through 4 components across WebGL / Typography / Interaction
                try:
                    page.get_by_role("button", name="WebGL 着色器").click()
                    page.wait_for_timeout(300)
                    webgl_btns = page.locator("aside").first.locator("button")
                    if webgl_btns.count() >= 2:
                        btn_label = webgl_btns.nth(1).inner_text().strip().replace("\n", " / ")
                        log(f"Lab: clicking 2nd WebGL component: {btn_label}")
                        webgl_btns.nth(1).click()
                        page.wait_for_timeout(700)
                        switched_components.append(f"{btn_label}")

                    page.get_by_role("button", name="中文排版与滚动").click(timeout=5000)
                    page.wait_for_timeout(300)
                    typo_btns = page.locator("aside").first.locator("button")
                    if typo_btns.count() >= 1:
                        btn_label = typo_btns.nth(0).inner_text().strip().replace("\n", " / ")
                        log(f"Lab: clicking Typography component: {btn_label}")
                        typo_btns.nth(0).click()
                        page.wait_for_timeout(700)
                        switched_components.append(btn_label)

                    page.get_by_role("button", name="物理交互").click(timeout=5000)
                    page.wait_for_timeout(300)
                    inter_btns = page.locator("aside").first.locator("button")
                    if inter_btns.count() >= 1:
                        btn_label = inter_btns.nth(0).inner_text().strip().replace("\n", " / ")
                        log(f"Lab: clicking Interaction component: {btn_label}")
                        inter_btns.nth(0).click()
                        page.wait_for_timeout(700)
                        switched_components.append(btn_label)

                    page.get_by_role("button", name="全部").click(timeout=5000)
                    page.wait_for_timeout(300)
                    page.locator("aside").first.locator("button").nth(0).click()
                    page.wait_for_timeout(900)
                except Exception as lab_exc:  # noqa: BLE001
                    log(f"Lab switch error: {lab_exc}")
                    report["checks"]["lab_switch_error"] = repr(lab_exc)
                    report["passed"] = False

                report["checks"]["lab_switched_components"] = switched_components
                if len(set(switched_components)) < 4:
                    report["passed"] = False

                report["overflows"].append(check_horizontal_overflow(page, "lab-desktop"))
                ctx.close()

                log("Testing /components (mobile)")
                ctx = new_context(browser, {"width": 390, "height": 844})
                page = ctx.new_page()
                c = ErrorCollector("lab-mobile")
                c.attach(page)
                collectors.append(c)
                page.goto(f"{BASE_URL}/components", wait_until="load", timeout=20000)
                page.wait_for_timeout(1000)
                report["overflows"].append(check_horizontal_overflow(page, "lab-mobile"))
                ctx.close()

                # ============================================================
                # 3. AGENCY TEMPLATE (/templates/agency) (Desktop + Mobile)
                # ============================================================
                log("Testing /templates/agency (desktop)")
                ctx = new_context(browser, {"width": 1440, "height": 900})
                page = ctx.new_page()
                c = ErrorCollector("agency-desktop")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/templates/agency", wait_until="load", timeout=20000)
                page.wait_for_timeout(1200)
                report["overflows"].append(check_horizontal_overflow(page, "agency-desktop-top"))

                shot = SCREENSHOT_DIR / "agency-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))

                # Scroll down gradually to trigger ScrollTrigger / manifesto / gallery
                total_h = page.evaluate("() => document.documentElement.scrollHeight")
                for frac in (0.25, 0.45, 0.62):
                    page.evaluate(f"() => window.scrollTo(0, {int(total_h * frac)})")
                    page.wait_for_timeout(550)

                gallery_locator = page.locator("section").nth(2)
                if gallery_locator.count() > 0:
                    gallery_locator.scroll_into_view_if_needed()
                    page.wait_for_timeout(900)

                report["overflows"].append(check_horizontal_overflow(page, "agency-desktop-gallery"))
                shot = SCREENSHOT_DIR / "agency-gallery-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))

                # Scroll back to top, open Light Customizer drawer, edit brandName
                page.evaluate("() => window.scrollTo(0, 0)")
                page.wait_for_timeout(400)
                page.get_by_role("button", name="轻编辑与导出").click()
                page.wait_for_timeout(500)

                brand_input = page.locator("#studio-brand-name")
                test_brand = "霓虹光影测试所"
                brand_input.fill(test_brand)
                page.wait_for_timeout(400)

                body_text = page.evaluate("() => document.body.innerText")
                brand_occurrences = body_text.count(test_brand)
                report["checks"]["agency_brand_live_update"] = {
                    "new_brand": test_brand,
                    "occurrences_in_dom": brand_occurrences,
                }
                if brand_occurrences < 1:
                    report["passed"] = False

                shot = SCREENSHOT_DIR / "customizer-drawer.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))

                with page.expect_download(timeout=12000) as dl_info:
                    page.get_by_role("button", name="下载独立成品 HTML").click()
                agency_dl = dl_info.value
                agency_html_path = tmp_dir / (agency_dl.suggested_filename or "agency-standalone.html")
                agency_dl.save_as(str(agency_html_path))
                report["standalone_html"]["agency_file"] = str(agency_html_path)
                report["standalone_html"]["agency_bytes"] = agency_html_path.stat().st_size
                ctx.close()

                log("Testing /templates/agency (mobile)")
                ctx = new_context(browser, {"width": 390, "height": 844})
                page = ctx.new_page()
                c = ErrorCollector("agency-mobile")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/templates/agency", wait_until="load", timeout=20000)
                page.wait_for_timeout(1200)
                report["overflows"].append(check_horizontal_overflow(page, "agency-mobile"))
                shot = SCREENSHOT_DIR / "agency-mobile.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))
                ctx.close()

                # ============================================================
                # 4. SAAS TEMPLATE (/templates/saas) (Desktop + Mobile)
                # ============================================================
                log("Testing /templates/saas (desktop)")
                ctx = new_context(browser, {"width": 1440, "height": 900})
                page = ctx.new_page()
                c = ErrorCollector("saas-desktop")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/templates/saas", wait_until="load", timeout=20000)
                page.wait_for_timeout(1200)
                report["overflows"].append(check_horizontal_overflow(page, "saas-desktop-top"))

                shot = SCREENSHOT_DIR / "saas-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))

                log("SaaS: clicking workflow tabs 02 & 03")
                tab_02 = page.locator("button").filter(has_text="02").filter(has_text="智能编排").first
                tab_02.scroll_into_view_if_needed()
                page.wait_for_timeout(400)
                tab_02.click()
                page.wait_for_timeout(600)

                shot = SCREENSHOT_DIR / "saas-workflow-desktop.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))

                tab_03 = page.locator("button").filter(has_text="03").filter(has_text="极速交付").first
                tab_03.click()
                page.wait_for_timeout(500)
                report["checks"]["saas_workflow_tabs"] = "clicked 02 智能编排 and 03 极速交付"

                log("SaaS: toggling pricing")
                monthly_btn = page.locator("#pricing button").filter(has_text="月付方案").first
                monthly_btn.scroll_into_view_if_needed()
                page.wait_for_timeout(400)
                monthly_btn.click()
                page.wait_for_timeout(500)
                pricing_text_monthly = page.locator("#pricing").inner_text()
                if "129" not in pricing_text_monthly:
                    report["passed"] = False
                    report["checks"]["saas_pricing_toggle"] = "FAILED: 129 not found"
                else:
                    report["checks"]["saas_pricing_toggle"] = "monthly 129 verified"

                log("SaaS: opening customizer drawer & testing exports")
                page.get_by_role("button", name="轻编辑与导出").click()
                page.wait_for_timeout(500)

                copy_btn = page.locator("button").filter(has_text="复制豆包 / WorkBuddy 直出 Prompt").first
                copy_btn.scroll_into_view_if_needed()
                copy_btn.click()
                page.wait_for_timeout(350)

                html_btn = page.locator("button").filter(has_text="下载独立成品 HTML").first
                html_btn.scroll_into_view_if_needed()
                with page.expect_download(timeout=12000) as saas_dl_info:
                    html_btn.click()
                saas_dl = saas_dl_info.value
                saas_html_path = tmp_dir / (saas_dl.suggested_filename or "saas-standalone.html")
                saas_dl.save_as(str(saas_html_path))
                report["standalone_html"]["saas_file"] = str(saas_html_path)
                report["standalone_html"]["saas_bytes"] = saas_html_path.stat().st_size

                zip_btn = page.locator("button").filter(has_text="下载 Vite + React 工程 Zip").first
                zip_btn.scroll_into_view_if_needed()
                with page.expect_download(timeout=15000) as zip_dl_info:
                    zip_btn.click()
                zip_dl = zip_dl_info.value
                zip_path = tmp_dir / (zip_dl.suggested_filename or "saas-react.zip")
                zip_dl.save_as(str(zip_path))
                report["checks"]["saas_zip_bytes"] = zip_path.stat().st_size
                if zip_path.stat().st_size <= 1000:
                    report["passed"] = False

                report["overflows"].append(check_horizontal_overflow(page, "saas-desktop-end"))
                ctx.close()

                log("Testing /templates/saas (mobile)")
                ctx = new_context(browser, {"width": 390, "height": 844})
                page = ctx.new_page()
                c = ErrorCollector("saas-mobile")
                c.attach(page)
                collectors.append(c)

                page.goto(f"{BASE_URL}/templates/saas", wait_until="load", timeout=20000)
                page.wait_for_timeout(1200)
                report["overflows"].append(check_horizontal_overflow(page, "saas-mobile"))
                shot = SCREENSHOT_DIR / "saas-mobile.png"
                page.screenshot(path=str(shot), full_page=False)
                report["screenshots"].append(str(shot))
                ctx.close()

                # ============================================================
                # 5. STANDALONE HTML EXPORT VERIFICATION (Agency + SaaS)
                # ============================================================
                for name, html_path in (("agency", agency_html_path), ("saas", saas_html_path)):
                    if not html_path:
                        continue
                    log(f"Testing standalone HTML: {name}")
                    ctx = new_context(browser, {"width": 1440, "height": 900})
                    page = ctx.new_page()
                    sc = ErrorCollector(f"standalone-{name}")
                    sc.attach(page)
                    page.goto(html_path.as_uri(), wait_until="domcontentloaded", timeout=12000)
                    page.wait_for_timeout(800)
                    ov = check_horizontal_overflow(page, f"standalone-{name}")
                    body_len = page.evaluate("() => document.body.innerText.trim().length")
                    report["standalone_html"][f"{name}_page_errors"] = sc.page_errors
                    report["standalone_html"][f"{name}_console_errors"] = sc.console_errors
                    report["standalone_html"][f"{name}_body_len"] = body_len
                    report["standalone_html"][f"{name}_overflow"] = ov["overflow"]
                    if sc.page_errors:
                        report["page_errors"].extend(sc.page_errors)
                    if ov["overflow"]:
                        report["overflows"].append(ov)
                    ctx.close()

            finally:
                browser.close()

    finally:
        log("Shutting down Next.js server")
        try:
            os.killpg(os.getpgid(server_proc.pid), signal.SIGTERM)
            server_proc.wait(timeout=5)
        except Exception:
            try:
                os.killpg(os.getpgid(server_proc.pid), signal.SIGKILL)
            except Exception:
                pass

    for col in collectors:
        report["console_errors"].extend(col.console_errors)
        report["page_errors"].extend(col.page_errors)
        report["hydration_errors"].extend(col.hydration_errors)

    any_overflow = any(o["overflow"] for o in report["overflows"])
    if (
        report["console_errors"]
        or report["page_errors"]
        or report["hydration_errors"]
        or any_overflow
    ):
        report["passed"] = False

    return report


if __name__ == "__main__":
    result = run_verification()
    print(json.dumps(result, ensure_ascii=False, indent=2))
    sys.exit(0 if result["passed"] else 1)
