import json
import tempfile
import unittest
from pathlib import Path

from release.validate_r53_production_assets import audit_page_references


class R53StandaloneReferenceSchemaTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.path = Path(self.temp.name) / "audit.json"
        self.sha = "a" * 64
        self.row = {
            "slotId": "agency-1",
            "template": "agency",
            "chapter": 1,
            "file": "agency-1.png",
            "sha256": self.sha,
        }

    def tearDown(self):
        self.temp.cleanup()

    def write_audit(self, candidate_sha="candidate", rendered=True):
        self.path.write_text(json.dumps({
            "candidateSha": candidate_sha,
            "items": [{
                "slotId": "agency-1",
                "actualFileSha256": self.sha,
                "embeddedInStandaloneExport": True,
                "renderedOnStandalonePage": rendered,
                "status": "PASS" if rendered else "HOLD",
                "exportSha256": "b" * 64,
            }]
        }), encoding="utf-8")

    def test_uses_standalone_export_reference_schema(self):
        self.write_audit()
        result = audit_page_references([self.row], self.path, "candidate")
        self.assertEqual(result["status"], "PASS")
        self.assertTrue(result["items"][0]["referencedByStandaloneExport"])

    def test_rejects_candidate_sha_mismatch(self):
        self.write_audit(candidate_sha="different")
        result = audit_page_references([self.row], self.path, "candidate")
        self.assertEqual(result["status"], "HOLD")
        self.assertFalse(result["items"][0]["referencedByStandaloneExport"])

    def test_rejects_unrendered_slot(self):
        self.write_audit(rendered=False)
        result = audit_page_references([self.row], self.path, "candidate")
        self.assertEqual(result["status"], "HOLD")
        self.assertFalse(result["items"][0]["referencedByStandaloneExport"])


if __name__ == "__main__":
    unittest.main()
