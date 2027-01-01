import unittest
from fastapi.testclient import TestClient
from api.search import app

client = TestClient(app)


class SearchTests(unittest.TestCase):
    def run_query(self, q, **options):
        docs = [{"title": "A", "body": "Hello\n\nRefunds take five days."},
                {"title": "B", "body": "Policy changes"}]
        return client.post("/api/search", json=dict(query=q, documents=options.pop("documents", docs), **options))

    def test_stemming_and_attribution(self):
        hit, = self.run_query("refund").json()["hits"]
        self.assertEqual((hit["document"], hit["passage"]), (0, 2))

    def test_same_passage(self):
        self.assertFalse(self.run_query("policy refund", match_all=True).json()["hits"])
        self.assertEqual(len(self.run_query("policy refund").json()["hits"]), 2)

    def test_query_syntax_is_data(self):
        self.assertEqual(self.run_query('refund*" OR (').status_code, 200)

    def test_no_leak_between_requests(self):
        self.run_query("refund")
        self.assertFalse(self.run_query("refund", documents=[{"title":"C","body":"tea"}]).json()["hits"])

    def test_limits(self):
        for query in ["", "!!!", "how do I", "x"*161]:
            self.assertEqual(self.run_query(query).status_code, 422)
