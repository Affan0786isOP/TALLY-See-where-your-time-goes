"""Regression checks for search performance changes. Run this file directly."""
from collections import Counter
from difflib import SequenceMatcher
from pathlib import Path
import json
import random
import subprocess
import sys
import unittest

import core


class SearchParity(unittest.TestCase):
    def test_scores_match_dense_reference(self):
        rng = random.Random(11)
        terms = ["keyboard", "badge", "dark", "mobile", "navigation", "focus"]
        index = core.BM25()
        for size in (50, 0, 1, 70):
            documents = [" ".join(rng.choices(terms, k=rng.randrange(8))) for _ in range(size)]
            index.fit(documents)
            fresh = core.BM25()
            fresh.fit(documents)
            self.assertEqual(index.idf, fresh.idf)
            self.assertEqual(index.doc_freqs, fresh.doc_freqs)
            for query in ("badge badge focus", "dark", "", "unknown", "keyboard navigation"):
                expected = []
                for i, doc in enumerate(index.corpus):
                    counts = Counter(doc)
                    total = 0
                    for token in index.tokenize(query):
                        if token in index.idf:
                            tf = counts[token]
                            length = 1 - index.b + index.b * len(doc) / index.avgdl
                            total += index.idf[token] * (tf * (index.k1 + 1)) / (tf + index.k1 * length)
                    expected.append((i, total))
                self.assertEqual(index.score(query), sorted(expected, key=lambda row: -row[1]))

    def test_suggestion_cutoff_preserves_eligible_pairs(self):
        words = ["navbar", "navbars", "nabar", "menu", "accessibility", "نص", "نصوص",
                 "x" * 9, "x" * 16]
        for a in words:
            for b in words:
                exact = SequenceMatcher(None, a, b).ratio()
                actual = core._suggestion_ratio(a, b)
                self.assertEqual(actual >= .72, exact >= .72)
                if exact >= .72:
                    self.assertEqual(actual, exact)

    def test_compact_json_keeps_all_fields(self):
        for args in (["dashboard", "--domain", "style"], ["keyboard focus", "--stack", "react"],
                     ["mobile dashboard", "--design-system"]):
            cmd = [sys.executable, str(Path(__file__).with_name("search.py")), *args]
            pretty = subprocess.check_output(cmd + ["--json"])
            compact = subprocess.check_output(cmd + ["--compact"])
            self.assertEqual(json.loads(pretty), json.loads(compact))
            self.assertLess(len(compact), len(pretty))


if __name__ == "__main__":
    unittest.main()
