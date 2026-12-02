import unittest
from unittest.mock import patch
from urllib.error import URLError

from release import discover_r52_commons_candidates as discovery
from release import fetch_r52_candidate_evidence as download


class R52DiscoveryPaginationTests(unittest.TestCase):
    @patch.object(discovery, "api")
    def test_search_pages_follows_continuation(self, mock_api):
        mock_api.side_effect = [
            {
                "query": {"pages": [{"title": "first"}]},
                "continue": {"continue": "||", "gsroffset": 50},
            },
            {"query": {"pages": [{"title": "second"}]}},
        ]

        pages = list(discovery.search_pages("architecture facade", max_pages=2))

        self.assertEqual([page["title"] for page in pages], ["first", "second"])
        self.assertEqual(mock_api.call_count, 2)
        self.assertEqual(mock_api.call_args_list[1].args[0]["gsroffset"], 50)

    @patch.object(discovery, "api")
    def test_search_pages_respects_page_limit(self, mock_api):
        mock_api.return_value = {
            "query": {"pages": [{"title": "first"}]},
            "continue": {"continue": "||", "gsroffset": 50},
        }

        pages = list(discovery.search_pages("cinematography", max_pages=1))

        self.assertEqual([page["title"] for page in pages], ["first"])
        self.assertEqual(mock_api.call_count, 1)

    @patch.object(discovery, "api")
    def test_search_pages_respects_five_page_cap(self, mock_api):
        mock_api.side_effect = [
            {"query": {"pages": [{"title": f"page-{index}"}]},
             "continue": {"continue": "||", "gsroffset": 50 * (index + 1)}}
            for index in range(5)
        ]
        pages = list(discovery.search_pages("cinematic set", max_pages=5))
        self.assertEqual(len(pages), 5)
        self.assertEqual(mock_api.call_count, 5)

    def test_api_retry_limit_is_three(self):
        self.assertEqual(discovery.API_MAX_ATTEMPTS, 3)
        with patch.object(discovery.urllib.request, "urlopen", side_effect=URLError("offline")) as urlopen, patch.object(discovery.time, "sleep") as sleep:
            with self.assertRaises(URLError):
                discovery.api({"gsrsearch": "test"})
        self.assertEqual(urlopen.call_count, 3)
        self.assertEqual(sleep.call_count, 2)

    def test_original_download_retry_limit_is_three(self):
        self.assertEqual(download.MAX_DOWNLOAD_ATTEMPTS, 3)


if __name__ == "__main__":
    unittest.main()
