#!/usr/bin/env python3
"""R53 fail-closed validator for all 33 approved replacement slots."""
import argparse, hashlib, json, os, re, xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlparse
from PIL import Image, UnidentifiedImageError

PROCEDURAL={"agency":{1,2,3,4,5},"product-3d":{2,3,4,5},"gallery":{2,3,4,5},"saas":{1,2,3,4,5},"architecture":{2,3,4,5},"cinematic":{2,3,4,5},"editorial":{2,3,4},"fashion":{2,3,4,5}}
PHOTOGRAPHY={}
LICENSES={"CC0-1.0","PDM-1.0","PUBLIC-DOMAIN","CC-BY-2.0","CC-BY-3.0","CC-BY-4.0","CC-BY-SA-2.0","CC-BY-SA-3.0","CC-BY-SA-4.0"}

def https(value):
 p=urlparse(value or "")
 return p.scheme=="https" and bool(p.netloc)

def valid_dimensions(dims):
 if not isinstance(dims,list) or len(dims)!=2: return False
 try: w,h=map(int,dims)
 except (TypeError,ValueError): return False
 return w>=1600 and h>=900 and abs((w/h)-(16/9))<=0.015

def validate_svg(path):
 root=ET.parse(path).getroot()
 if root.tag.split("}")[-1]!="svg": raise ValueError("root is not SVG")
 if root.attrib.get("viewBox")!="0 0 1600 900": raise ValueError("viewBox must be 0 0 1600 900")
 if root.attrib.get("width") not in ("1600","1600px") or root.attrib.get("height") not in ("900","900px"):
  raise ValueError("SVG width/height must be 1600x900")
 return (1600,900)

def audit_page_references(rows, export_audit_path, expected_sha=None):
 """Verify each candidate's source hash is attached to a rendered standalone export section."""
 try:
  audit=json.loads(export_audit_path.read_text(encoding="utf-8"))
  audit_rows=audit.get("items",[])
  if not isinstance(audit_rows,list): raise ValueError("items must be a list")
  by_slot={item.get("slotId"):item for item in audit_rows if isinstance(item,dict)}
  candidate_sha=audit.get("candidateSha")
  sha_matches=bool(candidate_sha and (not expected_sha or candidate_sha==expected_sha))
  available=True; error=None
 except (OSError,ValueError,TypeError) as exc:
  by_slot={}; candidate_sha=None; sha_matches=False; available=False; error=str(exc)
 items=[]
 for row in rows:
  slot=row.get("slotId","")
  evidence=by_slot.get(slot,{})
  embedded=evidence.get("embeddedInStandaloneExport") is True
  rendered=evidence.get("renderedOnStandalonePage") is True
  file_sha_matches=evidence.get("actualFileSha256")==row.get("sha256")
  referenced=bool(available and sha_matches and embedded and rendered and file_sha_matches and evidence.get("status")=="PASS")
  items.append({
   "slotId":slot,"template":row.get("template"),"chapter":row.get("chapter"),"file":row.get("file"),
   "referencedByStandaloneExport":referenced,"embeddedInStandaloneExport":embedded,
   "renderedOnStandalonePage":rendered,"actualFileSha256":evidence.get("actualFileSha256"),
   "exportSha256":evidence.get("exportSha256")
  })
 referenced=sum(1 for item in items if item["referencedByStandaloneExport"])
 rendered=sum(1 for item in items if item["renderedOnStandalonePage"] and item["embeddedInStandaloneExport"])
 return {
  "source":"exact-SHA standalone HTML export and rendered DOM",
  "reportPath":str(export_audit_path),"candidateSha":candidate_sha,
  "expectedCandidateSha":expected_sha,"candidateShaMatches":sha_matches,
  "reportAvailable":available,"expected":len(rows),"referenced":referenced,
  "rendered":rendered,"unreferenced":len(rows)-referenced,
  "unreferencedSlots":[item["slotId"] for item in items if not item["referencedByStandaloneExport"]],
  "items":items,"error":error,
  "status":"PASS" if available and sha_matches and referenced==len(rows) else "HOLD"
 }

def audit_asset_integrity(rows, asset_root, page_reference_audit):
    """Expose per-file integrity separately from human approval and live-page use."""
    references = {
        item.get("slotId"): bool(item.get("referencedByStandaloneExport"))
        for item in page_reference_audit.get("items", [])
    }
    items = []
    for row in rows:
        slot = row.get("slotId", "")
        filename = row.get("file", "")
        path = asset_root / filename if filename and Path(filename).name == filename else None
        errors = []
        exists = bool(path and path.is_file())
        actual_sha = None
        actual_dims = None
        decoded = False
        file_bytes = None
        if not exists:
            errors.append("asset_file_missing_or_unsafe")
        else:
            raw = path.read_bytes()
            file_bytes = len(raw)
            actual_sha = hashlib.sha256(raw).hexdigest()
            if actual_sha != row.get("sha256"):
                errors.append("asset_sha256_mismatch")
            declared_dims = row.get("nativeDimensions")
            if not valid_dimensions(declared_dims):
                errors.append("declared_dimensions_invalid")
            try:
                if path.suffix.lower() == ".svg":
                    actual_dims = list(validate_svg(path))
                else:
                    with Image.open(path) as image:
                        image.load()
                        actual_dims = list(image.size)
                decoded = True
                if actual_dims != declared_dims:
                    errors.append("decoded_dimensions_mismatch")
            except (OSError, ValueError, ET.ParseError, UnidentifiedImageError) as exc:
                errors.append("asset_decode_failed:" + str(exc))
        source_path = None
        source_actual_sha = None
        source_matches = None
        if row.get("mediaClass") == "procedural":
            source_name = row.get("sourceCodePath", "")
            source_path = Path(source_name) if source_name else None
            if not source_path or not source_path.is_file():
                errors.append("procedural_source_missing")
            else:
                source_actual_sha = hashlib.sha256(source_path.read_bytes()).hexdigest()
                source_matches = source_actual_sha == row.get("sourceCodeSha256")
                if not source_matches:
                    errors.append("procedural_source_sha256_mismatch")
        approval_ok = (
            row.get("humanVisualApproval") is True
            and row.get("productionEligible") is True
            and row.get("reviewStatus") == "APPROVED"
        )
        items.append({
            "slotId": slot,
            "template": row.get("template"),
            "chapter": row.get("chapter"),
            "file": filename,
            "exists": exists,
            "bytes": file_bytes,
            "expectedSha256": row.get("sha256"),
            "actualSha256": actual_sha,
            "sha256Matches": bool(actual_sha and actual_sha == row.get("sha256")),
            "declaredDimensions": row.get("nativeDimensions"),
            "actualDimensions": actual_dims,
            "decoded": decoded,
            "sourceCodePath": str(source_path) if source_path else None,
            "sourceCodeSha256": row.get("sourceCodeSha256"),
            "actualSourceCodeSha256": source_actual_sha,
            "sourceCodeSha256Matches": source_matches,
            "referencedByStandaloneExport": references.get(slot, False),
            "humanVisualApproval": row.get("humanVisualApproval") is True,
            "reviewStatus": row.get("reviewStatus"),
            "productionEligible": row.get("productionEligible") is True,
            "integrityStatus": "PASS" if not errors else "FAIL",
            "approvalStatus": "PASS" if approval_ok else "HOLD",
            "integrityErrors": errors,
        })
    passed = sum(1 for item in items if item["integrityStatus"] == "PASS")
    failed = len(items) - passed
    return {
        "expected": len(rows),
        "passed": passed,
        "failed": failed,
        "status": "PASS" if len(rows) == 33 and failed == 0 else "FAIL",
        "items": items,
    }


def main():
 ap=argparse.ArgumentParser()
 ap.add_argument("--register",type=Path,default=Path("release/R53_PRODUCTION_ASSET_REGISTER.json"))
 ap.add_argument("--asset-root",type=Path,default=Path("stage9/ai-assets"))
 ap.add_argument("--report",type=Path)
 ap.add_argument("--export-audit",type=Path,default=Path("stage9/R53_EXPORT_REFERENCE_AUDIT.json"))
 ap.add_argument("--require-release",action="store_true")
 a=ap.parse_args(); doc=json.loads(a.register.read_text()); rows=doc.get("assets",[])
 errors=[]; accepted=[]; seen=set()
 page_reference_audit=audit_page_references(rows,a.export_audit,os.environ.get("MOTION_CANDIDATE_SHA"))
 asset_integrity=audit_asset_integrity(rows,a.asset_root,page_reference_audit)
 for item in page_reference_audit["items"]:
  if not item["referencedByLiveExportManifest"]:
   errors.append(f"{item.get('slotId','')}: candidate is not SHA-matched and rendered in the standalone export; remains review-only")
 expected={(t,c,"procedural") for t,cs in PROCEDURAL.items() for c in cs}|{(t,c,"photography") for t,cs in PHOTOGRAPHY.items() for c in cs}
 if len(rows)!=33: errors.append(f"expected 33 records, found {len(rows)}")
 for row in rows:
  slot=row.get("slotId",""); key=(row.get("template"),row.get("chapter"),row.get("mediaClass"))
  if key in seen: errors.append(f"duplicate slot {key}")
  seen.add(key)
  if key not in expected: errors.append(f"{slot}: unexpected slot {key}"); continue
  approval_ok=(row.get("productionEligible") is True and row.get("humanVisualApproval") is True and row.get("reviewStatus")=="APPROVED")
  if not approval_ok:
   errors.append(f"{slot}: human approval and productionEligible=true required")
  filename=row.get("file","")
  if not filename or Path(filename).name!=filename: errors.append(f"{slot}: unsafe/missing filename"); continue
  path=a.asset_root/filename
  if not path.is_file(): errors.append(f"{slot}: missing file {filename}"); continue
  raw=path.read_bytes()
  if hashlib.sha256(raw).hexdigest()!=row.get("sha256"): errors.append(f"{slot}: file SHA-256 mismatch"); continue
  dims=row.get("nativeDimensions")
  if not valid_dimensions(dims): errors.append(f"{slot}: declared dimensions must be >=1600x900 and 16:9"); continue
  if key[2]=="procedural":
   if row.get("thirdPartyAssets") is not False or row.get("commercialUseTermsChecked") is not True:
    errors.append(f"{slot}: procedural source or terms declaration incomplete"); continue
   source=row.get("sourceCodePath","")
   if not source or not Path(source).is_file(): errors.append(f"{slot}: reproducible source code missing"); continue
   if not re.fullmatch(r"[0-9a-f]{64}",row.get("sourceCodeSha256","")) or hashlib.sha256(Path(source).read_bytes()).hexdigest()!=row.get("sourceCodeSha256"):
    errors.append(f"{slot}: source code hash mismatch"); continue
   try:
    if key[0]=="saas":
     if path.suffix.lower()!=".svg": raise ValueError("SaaS requires SVG")
     actual=validate_svg(path)
    else:
     if path.suffix.lower()!=".png": raise ValueError("procedural 3D render must be PNG")
     with Image.open(path) as im:
      im.load(); actual=im.size
   except (OSError,ValueError,ET.ParseError,UnidentifiedImageError) as exc:
    errors.append(f"{slot}: invalid native asset ({exc})"); continue
   if actual!=(dims[0],dims[1]): errors.append(f"{slot}: manifest dimensions differ from decoded asset"); continue
  else:
   required=("creator","sourcePageUrl","licenseId","licenseUrl","attribution","downloadedAtUtc")
   if not all(row.get(k) for k in required): errors.append(f"{slot}: photo rights evidence incomplete"); continue
   lic=row.get("licenseId","").upper().replace("_","-")
   if lic not in LICENSES: errors.append(f"{slot}: license not explicitly approved for commercial reuse: {lic}"); continue
   if not https(row.get("sourcePageUrl")) or not https(row.get("licenseUrl")): errors.append(f"{slot}: source and exact license URLs must use HTTPS"); continue
   if lic.startswith("CC-BY-SA-") and row.get("shareAlikeCompatibilityReviewed") is not True:
    errors.append(f"{slot}: CC BY-SA compatibility review missing"); continue
   try:
    from datetime import datetime
    stamp=datetime.fromisoformat(row["downloadedAtUtc"].replace("Z","+00:00"))
    if stamp.tzinfo is None: raise ValueError()
   except ValueError: errors.append(f"{slot}: downloadedAtUtc requires ISO-8601 timezone"); continue
   if path.suffix.lower() not in (".jpg",".jpeg",".png"): errors.append(f"{slot}: unsupported photography format"); continue
   try:
    with Image.open(path) as im:
     im.load(); actual=im.size
   except (OSError,UnidentifiedImageError): errors.append(f"{slot}: photo cannot be decoded"); continue
   if actual!=(dims[0],dims[1]): errors.append(f"{slot}: manifest dimensions differ from decoded photo"); continue
  if approval_ok: accepted.append(slot)
 missing=expected-seen
 if missing: errors.append(f"missing slots: {sorted(missing)}")
 report={"candidateSha":os.environ.get("MOTION_CANDIDATE_SHA"),"expected":33,"accepted":len(accepted),"acceptedSlots":accepted,
         "assetIntegrity":asset_integrity,
         "humanApproval":{"approved":sum(1 for item in rows if item.get("humanVisualApproval") is True and item.get("productionEligible") is True and item.get("reviewStatus")=="APPROVED"),
                          "held":sum(1 for item in rows if not (item.get("humanVisualApproval") is True and item.get("productionEligible") is True and item.get("reviewStatus")=="APPROVED"))},
         "pageReferenceAudit":page_reference_audit,"errors":errors,"status":"PASS" if not errors and len(accepted)==33 and page_reference_audit["status"]=="PASS" else "HOLD"}
 print(json.dumps(report,indent=2))
 if a.report: a.report.write_text(json.dumps(report,indent=2)+"\n")
 if a.require_release and report["status"]!="PASS": raise SystemExit(1)
if __name__=="__main__": main()
