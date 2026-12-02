import importlib.util,json,tempfile,unittest
from pathlib import Path

def load(name,path):
    spec=importlib.util.spec_from_file_location(name,path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
ROOT=Path(__file__).resolve().parents[2]
R52=load("r52_validator",ROOT/"release/validate_r52_photo_rights.py")
R53=load("r53_validator",ROOT/"release/validate_r53_production_assets.py")
R52_DISCOVERY=load("r52_discovery",ROOT/"release/discover_r52_commons_candidates.py")

class AssetGateUnitTests(unittest.TestCase):
    def test_r52_discovery_preserves_overflow_csv_cells(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"ledger.csv";p.write_text('candidate_id,proposed_slot,notes\nR52-CAND-001,cinematic-02,"legacy note",preserve-this-cell\n',encoding="utf-8")
            fields,rows=R52_DISCOVERY.read_ledger(p);self.assertIn("legacy_extra_1",fields);self.assertEqual(rows[0]["legacy_extra_1"],"preserve-this-cell")
            R52_DISCOVERY.write_ledger(p,fields,rows);fields2,rows2=R52_DISCOVERY.read_ledger(p)
            self.assertEqual(rows2[0]["legacy_extra_1"],"preserve-this-cell");self.assertEqual(rows2[0]["notes"],"legacy note")
    def test_r52_native_dimensions_accepts_1600x900(self):
        self.assertTrue(R52.valid_dimensions(1600,900));self.assertTrue(R52.valid_dimensions(1920,1080))
    def test_r52_rejects_low_or_wrong_ratio(self):
        self.assertFalse(R52.valid_dimensions(1599,900));self.assertFalse(R52.valid_dimensions(1600,1000));self.assertFalse(R52.valid_dimensions(2560,1080))
    def test_r52_candidate_lead_never_auto_approves_slot(self):
        row={"slot_id":"architecture-02","template":"architecture","chapter":"2","review_status":"NOT_SOURCED"}
        candidate={"candidateId":"R52-CAND-002","proposedSlot":"architecture-02","productionEligible":False}
        result=R52.slot_evidence(row,[candidate])
        self.assertEqual(result["status"],"CANDIDATE_REVIEW_REQUIRED");self.assertFalse(result["accepted"]);self.assertFalse(result["productionEligible"])
        self.assertIn("explicit_human_approval_missing",result["holdReasons"])
    def test_r52_missing_slot_is_explicit_hold(self):
        row={"slot_id":"editorial-03","template":"editorial","chapter":"3","review_status":"NOT_SOURCED"}
        result=R52.slot_evidence(row,[]);self.assertEqual(result["status"],"NOT_SOURCED");self.assertFalse(result["accepted"]);self.assertGreater(len(result["missingFields"]),0)
    def test_r53_native_dimensions(self):
        self.assertTrue(R53.valid_dimensions([1600,900]));self.assertTrue(R53.valid_dimensions([1920,1080]))
        self.assertFalse(R53.valid_dimensions([1599,900]));self.assertFalse(R53.valid_dimensions([1600,1000]));self.assertFalse(R53.valid_dimensions([1600]))
    def test_r53_page_reference_audit_requires_rendered_exact_sha_exports(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"export-audit.json"
            rows=[{"slotId":"agency-1","file":"agency-1.png","template":"agency","chapter":1,"sha256":"a"*64},
                  {"slotId":"saas-1","file":"saas-1.svg","template":"saas","chapter":1,"sha256":"b"*64},
                  {"slotId":"gallery-2","file":"gallery-2.png","template":"gallery","chapter":2,"sha256":"c"*64}]
            items=[
                {"slotId":"agency-1","embeddedInStandaloneExport":True,"renderedOnStandalonePage":True,"actualFileSha256":"a"*64,"status":"PASS"},
                {"slotId":"saas-1","embeddedInStandaloneExport":True,"renderedOnStandalonePage":True,"actualFileSha256":"b"*64,"status":"PASS"}
            ]
            p.write_text(json.dumps({"candidateSha":"abc123","items":items}),encoding="utf-8")
            audit=R53.audit_page_references(rows,p,expected_sha="abc123")
            self.assertEqual(audit["expected"],3);self.assertEqual(audit["referenced"],2)
            self.assertEqual(audit["unreferencedSlots"],["gallery-2"]);self.assertEqual(audit["status"],"HOLD")
            mismatched=R53.audit_page_references(rows,p,expected_sha="different")
            self.assertEqual(mismatched["referenced"],0);self.assertFalse(mismatched["candidateShaMatches"])
    def test_r53_svg_requires_real_svg_root_and_canvas(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"good.svg";p.write_text('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900"><rect width="10" height="10"/></svg>')
            self.assertEqual(R53.validate_svg(p),(1600,900));p.write_text('<html width="1600" height="900" viewBox="0 0 1600 900"></html>')
            with self.assertRaises(ValueError):R53.validate_svg(p)
            p.write_text('<svg width="1600" height="900" viewBox="0 0 800 600"></svg>')
            with self.assertRaises(ValueError):R53.validate_svg(p)
if __name__=="__main__":unittest.main()
