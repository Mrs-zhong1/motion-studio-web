#!/usr/bin/env python3
"""Persist exact-SHA browser screenshots for all eight Motion Studio templates.

This is review evidence only. It never grants human visual approval, media rights,
device certification, or production eligibility.
"""
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = Path(os.environ["GITHUB_WORKSPACE"]).resolve()
SCREENSHOTS = Path(os.environ.get("MOTION_SCREENSHOT_DIR", "/tmp/motion-studio-visual-audit"))
REPORT = ROOT / "TEMPLATE_VISUAL_AUDIT.json"
QUALITY = ROOT / "R17_QUALITY_GATE.json"
CANDIDATE_SHA = os.environ.get("CANDIDATE_SHA", "").strip()
REVIEW_BRANCH = os.environ.get("REVIEW_BRANCH", "").strip()
TEMPLATES = [
    "editorial", "product-3d", "cinematic", "architecture",
    "agency", "fashion", "gallery", "saas",
]
DEVICES = ("desktop", "mobile")


def run_git(args, *, check=True):
    return subprocess.run(
        ["git", *args], cwd=REPO, check=check, text=True,
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
    ).stdout.strip()


def sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main():
    if REVIEW_BRANCH != "design/r43-immersive-template-system":
        raise SystemExit("Refusing to publish screenshots outside the authorized review branch")
    if len(CANDIDATE_SHA) != 40 or any(ch not in "0123456789abcdef" for ch in CANDIDATE_SHA.lower()):
        raise SystemExit("CANDIDATE_SHA must be an exact 40-character commit SHA")
    if not REPORT.is_file() or not QUALITY.is_file():
        raise SystemExit("Visual audit or R17 quality report is missing")

    report = json.loads(REPORT.read_text(encoding="utf-8"))
    quality = json.loads(QUALITY.read_text(encoding="utf-8"))
    if report.get("candidateSha") != CANDIDATE_SHA:
        raise SystemExit(
            f"Visual audit SHA mismatch: report={report.get('candidateSha')} expected={CANDIDATE_SHA}"
        )
    if report.get("status") != "pass" or len(report.get("templates", [])) != 16:
        raise SystemExit("Expected a passing 8-template × 2-viewport visual audit")
    observed = {(row.get("template"), row.get("device")) for row in report["templates"]}
    expected = {(template, device) for template in TEMPLATES for device in DEVICES}
    if observed != expected:
        raise SystemExit("Visual audit is missing or duplicating a template/viewport pair")
    if quality.get("automatedGate") != "PASS" or quality.get("productionRelease") != "HOLD":
        raise SystemExit("R17 must PASS its automated geometry gate while keeping production HOLD")

    required = []
    for template in TEMPLATES:
        for device in DEVICES:
            required.extend([
                f"{template}-{device}.png",
                f"{template}-chapter3-{device}.png",
                f"{template}-ending-{device}.png",
                f"{template}-immersive-{device}.png",
            ])
            if template in ("editorial", "product-3d"):
                required.append(f"{template}-preview-{device}.png")
    missing = [
        name for name in required
        if not (SCREENSHOTS / name).is_file() or (SCREENSHOTS / name).stat().st_size <= 1000
    ]
    if missing:
        raise SystemExit("Missing/empty exact-SHA screenshots: " + ", ".join(missing))
    screenshot_files = sorted(SCREENSHOTS.glob("*.png"))
    if len(screenshot_files) < 68:
        raise SystemExit(f"Expected at least 68 review screenshots; found {len(screenshot_files)}")

    staged = Path(tempfile.mkdtemp(prefix="motion-studio-visual-evidence-"))
    for source in screenshot_files:
        shutil.copy2(source, staged / source.name)
    shutil.copy2(REPORT, staged / "TEMPLATE_VISUAL_AUDIT.json")
    shutil.copy2(QUALITY, staged / "R17_QUALITY_GATE.json")

    screenshot_rows = []
    for path in sorted(staged.glob("*.png")):
        name = path.name
        capture_type = "first-section"
        if "-chapter3-" in name:
            capture_type = "chapter-3"
        elif "-ending-" in name:
            capture_type = "designed-ending"
        elif "-immersive-" in name:
            capture_type = "immersive-preview"
        elif "-preview-" in name:
            capture_type = "preview-dialog"
        template = next((item for item in TEMPLATES if name.startswith(item + "-")), None)
        device = "desktop" if "-desktop" in name else ("mobile" if "-mobile" in name else None)
        screenshot_rows.append({
            "file": name,
            "template": template,
            "device": device,
            "captureType": capture_type,
            "bytes": path.stat().st_size,
            "sha256": sha256(path),
        })

    manifest = {
        "schema": "motion-studio-exact-sha-template-visual-evidence-v1",
        "candidateSha": CANDIDATE_SHA,
        "candidateShaSource": "GitHub Actions github.sha at checkout",
        "capturedAtUtc": datetime.now(timezone.utc).isoformat(),
        "browser": "Chromium / Playwright headless",
        "viewports": [
            {"name": "desktop", "width": 1440, "height": 900},
            {"name": "mobile", "width": 390, "height": 844},
        ],
        "templateCount": 8,
        "templateViewportPairs": 16,
        "screenshotCount": len(screenshot_rows),
        "reportSha256": sha256(staged / "TEMPLATE_VISUAL_AUDIT.json"),
        "qualityGateSha256": sha256(staged / "R17_QUALITY_GATE.json"),
        "status": "PASS_AUTOMATED_RENDERING_ONLY",
        "humanVisualApproval": False,
        "commercialMediaRightsApproved": False,
        "productionEligible": False,
        "scope": "Editor preview/immersive visual audit; Agency/SaaS standalone export evidence is separately recorded under R50.",
        "screenshots": screenshot_rows,
    }
    (staged / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    names = {
        "editorial": "Editorial Portfolio",
        "product-3d": "3D Product Experience",
        "cinematic": "Cinematic Journey",
        "architecture": "Architecture Studio",
        "agency": "Creative Agency",
        "fashion": "Fashion Lookbook",
        "gallery": "Interactive Gallery",
        "saas": "Modern SaaS",
    }
    lines = [
        "# Motion Studio — exact-SHA 8-template visual review",
        "",
        f"Candidate SHA: {CANDIDATE_SHA}",
        "",
        "Automated status: PASS — 8 templates × desktop/mobile; R17 geometry/media gate PASS.",
        "",
        "Human visual approval: HOLD. Commercial media rights: HOLD. Production: HOLD.",
        "",
        "These are actual Chromium captures of the built editor's template preview/immersive renderer. They are not standalone HTML export captures and do not certify native iOS/Android behavior. Agency/SaaS standalone export evidence is separately archived under the R50 report.",
        "",
        "## Template screenshots",
        "",
        "| Template | Desktop first section | Mobile first section | Desktop chapter 3 | Mobile chapter 3 |",
        "|---|---|---|---|---|",
    ]
    for template in TEMPLATES:
        lines.append(
            f"| {names[template]} | [Open](./{template}-desktop.png) | [Open](./{template}-mobile.png) | "
            f"[Open](./{template}-chapter3-desktop.png) | [Open](./{template}-chapter3-mobile.png) |"
        )
    lines += ["", "## Designed endings and immersive preview", ""]
    for template in TEMPLATES:
        lines += [
            f"### {names[template]}",
            "",
            f"- Desktop ending: [open](./{template}-ending-desktop.png)",
            f"- Mobile ending: [open](./{template}-ending-mobile.png)",
            f"- Desktop immersive: [open](./{template}-immersive-desktop.png)",
            f"- Mobile immersive: [open](./{template}-immersive-mobile.png)",
        ]
        if template in ("editorial", "product-3d"):
            lines += [
                f"- Desktop preview dialog: [open](./{template}-preview-desktop.png)",
                f"- Mobile preview dialog: [open](./{template}-preview-mobile.png)",
            ]
        lines.append("")
    lines += [
        "## Machine-readable evidence",
        "",
        "- [Full visual audit report](./TEMPLATE_VISUAL_AUDIT.json)",
        "- [R17 measurable quality gate](./R17_QUALITY_GATE.json)",
        "- [Full screenshot SHA-256 manifest](./manifest.json)",
        "",
        "R17 verifies rendering geometry, photo presence and distinct captured scenes. It explicitly keeps human art direction, commercial image rights, native-device performance and production release on HOLD. No approval is inferred from CI.",
        "",
    ]
    (staged / "README.md").write_text("\n".join(lines), encoding="utf-8")

    target_rel = Path("stage9/visual-evidence/r43-r55") / CANDIDATE_SHA / "template-visual-audit"
    run_git(["config", "user.name", "github-actions[bot]"])
    run_git(["config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"])

    pushed = False
    for attempt in range(1, 4):
        run_git(["fetch", "origin", REVIEW_BRANCH])
        run_git(["checkout", "-B", "visual-evidence-publish", f"origin/{REVIEW_BRANCH}"])
        target = REPO / target_rel
        if target.exists():
            existing = target / "manifest.json"
            if existing.is_file():
                prior = json.loads(existing.read_text(encoding="utf-8"))
                if prior.get("candidateSha") == CANDIDATE_SHA and prior.get("reportSha256") == manifest["reportSha256"]:
                    print("Exact-SHA visual evidence already exists; no duplicate commit created.")
                    pushed = True
                    break
            raise SystemExit(f"Refusing to overwrite existing evidence folder: {target_rel}")
        target.mkdir(parents=True, exist_ok=True)
        for source in staged.iterdir():
            shutil.copy2(source, target / source.name)
        run_git(["add", str(target_rel)])
        run_git(["commit", "-m", f"test(evidence): archive 8-template screenshots for {CANDIDATE_SHA} [skip ci]"])
        push = subprocess.run(
            ["git", "push", "origin", f"HEAD:{REVIEW_BRANCH}"],
            cwd=REPO, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        )
        if push.returncode == 0:
            pushed = True
            break
        print(f"Evidence push attempt {attempt}/3 failed:\n{push.stdout}", flush=True)
        run_git(["reset", "--hard", f"origin/{REVIEW_BRANCH}"])
        if attempt < 3:
            time.sleep(2)
    if not pushed:
        raise SystemExit("Could not publish exact-SHA visual evidence after three attempts")

    commit_sha = run_git(["rev-parse", "HEAD"])
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    url = (
        f"https://github.com/{os.environ['GITHUB_REPOSITORY']}/blob/"
        f"{REVIEW_BRANCH}/{target_rel}/README.md"
    )
    if summary:
        with open(summary, "a", encoding="utf-8") as stream:
            stream.write("### Exact-SHA 8-template visual evidence published\n\n")
            stream.write(f"- Candidate SHA: {CANDIDATE_SHA}\n")
            stream.write(f"- Evidence commit: {commit_sha}\n")
            stream.write(f"- Screenshots: {len(screenshot_rows)}; each has a full SHA-256 in the manifest.\n")
            stream.write(f"- [Open review gallery]({url})\n")
    print(json.dumps({
        "status": "PUBLISHED_REVIEW_EVIDENCE",
        "candidateSha": CANDIDATE_SHA,
        "evidenceCommit": commit_sha,
        "screenshotCount": len(screenshot_rows),
        "path": str(target_rel),
        "url": url,
        "humanVisualApproval": False,
        "productionEligible": False,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
