#!/usr/bin/env python3
"""R53 exact-SHA browser audit: verify all 33 originals are embedded and rendered in standalone exports."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse, hashlib, json, subprocess, threading, traceback
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
STAGE = ROOT / "stage9"
EDITOR = STAGE / "Motion-Studio-Stage15-Meshopt-OFFLINE.html"
REGISTER = ROOT / "release" / "R53_PRODUCTION_ASSET_REGISTER.json"
TEMPLATES = ("editorial", "product-3d", "cinematic", "architecture", "agency", "fashion", "gallery", "saas")


def git_sha():
    return subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, check=True,
                          capture_output=True, text=True).stdout.strip()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--report", type=Path, default=STAGE / "R53_EXPORT_REFERENCE_AUDIT.json")
    args = parser.parse_args()
    candidate_sha = git_sha()
    register = json.loads(REGISTER.read_text(encoding="utf-8"))
    rows = register.get("assets", [])
    report = {
        "schema": "r53-standalone-export-reference-audit-v1",
        "candidateSha": candidate_sha, "expected": 33, "referenced": 0, "rendered": 0,
        "items": [], "templates": {}, "humanVisualApproval": False,
        "productionEligible": False, "status": "RUNNING", "errors": [],
    }
    if len(rows) != 33:
        report["errors"].append(f"expected 33 register rows, found {len(rows)}")
    server = None
    try:
        server = ThreadingHTTPServer(("127.0.0.1", 0),
            partial(SimpleHTTPRequestHandler, directory=str(STAGE)))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, args=[
                "--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader",
                "--enable-webgl", "--enable-unsafe-swiftshader",
            ])
            for template in TEMPLATES:
                template_rows = [row for row in rows if row.get("template") == template]
                page = browser.new_page(viewport={"width": 1440, "height": 900})
                editor_errors = []
                page.on("pageerror", lambda error: editor_errors.append(str(error)))
                export_page = None
                try:
                    page.goto(f"http://127.0.0.1:{server.server_port}/{EDITOR.name}",
                              wait_until="domcontentloaded", timeout=30000)
                    page.locator("#discoveryView").wait_for(state="visible", timeout=20000)
                    page.locator(f"[data-template-card='{template}']").click()
                    page.locator("#previewUse").click()
                    page.locator("#editorView").wait_for(state="visible", timeout=20000)
                    page.wait_for_function(
                        "(expected) => document.querySelectorAll('#sections [data-r53-review-slot]').length === expected",
                        arg=len(template_rows), timeout=45000
                    )
                    html = page.evaluate("exportDocument()")
                    export_sha = hashlib.sha256(html.encode("utf-8")).hexdigest()
                    page_rows = []
                    for row in template_rows:
                        slot, sha = row["slotId"], row["sha256"]
                        embedded = (
                            f'data-r53-review-slot="{slot}"' in html
                            and f'data-r53-review-sha256="{sha}"' in html
                        )
                        asset_path = STAGE / "ai-assets" / row["file"]
                        actual_sha = hashlib.sha256(asset_path.read_bytes()).hexdigest() if asset_path.is_file() else None
                        page_rows.append({
                            "slotId": slot, "template": template, "chapter": row["chapter"],
                            "file": row["file"], "expectedSha256": sha, "actualFileSha256": actual_sha,
                            "fileShaMatches": actual_sha == sha, "embeddedInStandaloneExport": embedded,
                            "renderedOnStandalonePage": False, "exportSha256": export_sha, "status": "HOLD",
                        })
                    export_page = browser.new_page(viewport={"width": 1440, "height": 900})
                    export_errors = []
                    export_page.on("pageerror", lambda error: export_errors.append(str(error)))
                    export_page.set_content(html, wait_until="domcontentloaded", timeout=30000)
                    export_page.wait_for_function(
                        """(expected) => {
                          const nodes = [...document.querySelectorAll('.page .section[data-r53-review-slot]')];
                          return nodes.length === expected && nodes.every(section => {
                            const art = section.querySelector('.section-art');
                            return art && getComputedStyle(art).backgroundImage.includes('data:image/');
                          });
                        }""",
                        arg=len(template_rows), timeout=45000
                    )
                    dom_rows = export_page.locator(".page .section[data-r53-review-slot]").evaluate_all(
                        """nodes => nodes.map(section => ({
                          slotId: section.getAttribute('data-r53-review-slot'),
                          sha256: section.getAttribute('data-r53-review-sha256'),
                          backgroundImage: getComputedStyle(section.querySelector('.section-art')).backgroundImage
                        }))"""
                    )
                    dom_by_slot = {item["slotId"]: item for item in dom_rows}
                    for item in page_rows:
                        dom = dom_by_slot.get(item["slotId"], {})
                        rendered = dom.get("sha256") == item["expectedSha256"] and "data:image/" in dom.get("backgroundImage", "")
                        item["renderedOnStandalonePage"] = rendered
                        item["status"] = "PASS" if item["fileShaMatches"] and item["embeddedInStandaloneExport"] and rendered else "HOLD"
                        report["items"].append(item)
                    passed = sum(1 for item in page_rows if item["status"] == "PASS")
                    report["templates"][template] = {
                        "expected": len(template_rows), "passed": passed, "failed": len(template_rows) - passed,
                        "exportSha256": export_sha, "editorErrors": editor_errors, "exportErrors": export_errors,
                        "status": "PASS" if passed == len(template_rows) and not editor_errors and not export_errors else "FAIL",
                    }
                    if editor_errors or export_errors:
                        report["errors"].append(f"{template}: browser page errors")
                except Exception:
                    report["templates"][template] = {
                        "expected": len(template_rows), "passed": 0, "failed": len(template_rows),
                        "editorErrors": editor_errors, "status": "FAIL",
                        "error": traceback.format_exc(limit=8),
                    }
                    for row in template_rows:
                        if not any(item.get("slotId") == row.get("slotId") for item in report["items"]):
                            report["items"].append({
                                "slotId": row.get("slotId"), "template": template, "chapter": row.get("chapter"),
                                "file": row.get("file"), "expectedSha256": row.get("sha256"), "actualFileSha256": None,
                                "fileShaMatches": False, "embeddedInStandaloneExport": False,
                                "renderedOnStandalonePage": False, "exportSha256": None, "status": "FAIL",
                            })
                finally:
                    if export_page:
                        export_page.close()
                    page.close()
            browser.close()
    except Exception:
        report["errors"].append(traceback.format_exc(limit=10))
    finally:
        if server:
            server.shutdown()
            server.server_close()
    report["referenced"] = sum(1 for item in report["items"] if (
        item.get("fileShaMatches") and item.get("embeddedInStandaloneExport")
        and item.get("renderedOnStandalonePage") and item.get("status") == "PASS"
    ))
    report["rendered"] = sum(1 for item in report["items"] if item.get("renderedOnStandalonePage"))
    report["status"] = "PASS" if (
        len(rows) == 33 and len(report["items"]) == 33 and report["referenced"] == 33
        and all(row.get("status") == "PASS" for row in report["templates"].values())
    ) else "FAIL"
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    assert report["status"] == "PASS", "R53 exact-SHA standalone export reference audit failed"


if __name__ == "__main__":
    main()
