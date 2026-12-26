import tempfile
import unittest
from pathlib import Path

from backend import complaints


class ComplaintsTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.original_db = complaints.DB_FILE
        complaints.DB_FILE = Path(self.temp_dir.name) / "test.sqlite"
        complaints.init_db()

    def tearDown(self):
        complaints.DB_FILE = self.original_db
        self.temp_dir.cleanup()

    def valid_payload(self, allow_public=True):
        return {
            "title": "Falta de abrigo numa paragem de autocarro",
            "description": "A paragem fica exposta à chuva e ao vento e não tem abrigo para quem espera pelo transporte público.",
            "category": "transportes",
            "island": "Faial",
            "municipality": "Horta",
            "target_entity": "Entidade responsável pelo transporte",
            "allow_public": allow_public,
            "acknowledged": True,
        }

    def test_create_and_track_private_submission(self):
        created = complaints.create_complaint(self.valid_payload())
        tracked = complaints.track_complaint(created["reference"], created["access_code"])
        self.assertIsNotNone(tracked)
        self.assertEqual(tracked["moderation_state"], "pending")
        self.assertFalse(tracked["is_published"])
        self.assertEqual(complaints.list_public_complaints(), [])

    def test_publication_requires_explicit_consent(self):
        created = complaints.create_complaint(self.valid_payload(allow_public=False))
        with self.assertRaises(complaints.ComplaintError):
            complaints.moderate_complaint(created["reference"], {
                "moderation_state": "approved", "status": "under_review", "publish": True
            })

    def test_approved_consented_report_is_public(self):
        created = complaints.create_complaint(self.valid_payload(allow_public=True))
        complaints.moderate_complaint(created["reference"], {
            "moderation_state": "approved", "status": "under_review", "publish": True,
            "public_update": "Registo revisto e publicado de forma anonimizada.",
            "public_description": "O registo descreve uma situação de transporte público no concelho, sem identificar pessoas ou moradas particulares."
        })
        items = complaints.list_public_complaints()
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["reference"], created["reference"])
        self.assertIn("sem identificar pessoas", items[0]["description"])
        self.assertNotEqual(items[0]["description"], self.valid_payload()["description"])

    def test_wrong_access_code_does_not_retrieve_record(self):
        created = complaints.create_complaint(self.valid_payload())
        self.assertIsNone(complaints.track_complaint(created["reference"], "AAAA-BBBB-CCCC"))

    def test_missing_acknowledgement_is_rejected(self):
        payload = self.valid_payload()
        payload["acknowledged"] = False
        with self.assertRaises(complaints.ComplaintError):
            complaints.create_complaint(payload)


if __name__ == "__main__":
    unittest.main()
