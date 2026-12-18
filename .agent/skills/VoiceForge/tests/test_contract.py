"""Cross-check composite routing, upstream catalogues, and realistic rewrite invariants."""
from __future__ import annotations

import ast
import json
import re
import subprocess
import sys
import unittest
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CASES = json.loads((ROOT / "tests/fixtures/realistic-cases.json").read_text(encoding="utf-8"))
NUMBER_RE = re.compile(r"(?<![A-Za-z])\d[\d,]*(?:\.\d+)?")
FORBIDDEN_IMPORTS = {"socket", "urllib", "http", "httpx", "requests", "aiohttp", "ftplib", "smtplib"}


class HumanizationContractTests(unittest.TestCase):
    def test_router_keeps_roles_separate(self):
        router = (ROOT / "SKILL.md").read_text(encoding="utf-8")
        blader = (ROOT / "blader-rewrite/SKILL.md").read_text(encoding="utf-8")
        shir = (ROOT / "shir-validation/SKILL.md").read_text(encoding="utf-8")
        sloptrim = (ROOT / "sloptrim-validation/SKILL.md").read_text(encoding="utf-8")
        self.assertIn("only** primary rewriting engine", router)
        self.assertIn("only component allowed to rewrite", blader)
        self.assertIn("never generates or rewrites", shir)
        self.assertIn("Never rewrite", sloptrim)
        self.assertIn("one focused correction brief", router.lower())
        self.assertIn("revalidate once", router.lower())

    def test_all_four_catalogue_counts_are_pinned(self):
        legacy = (ROOT / "legacy-humanizer/references/patterns.md").read_text(encoding="utf-8")
        blader = (ROOT / "blader-rewrite/UPSTREAM-SKILL.md").read_text(encoding="utf-8")
        shir = (ROOT / "shir-validation/references/patterns.md").read_text(encoding="utf-8")
        sloptrim = (ROOT / "sloptrim-validation/references/patterns.md").read_text(encoding="utf-8")
        self.assertEqual(len(re.findall(r"^### \d+\.", legacy, re.M)), 32)
        self.assertEqual(len(re.findall(r"^### \d+\.", blader, re.M)), 26)
        self.assertEqual(len(re.findall(r"^### P\d+\.", shir, re.M)), 39)
        self.assertEqual(len(re.findall(r"^### \d+\.", sloptrim, re.M)), 71)

    def test_realistic_examples_preserve_required_spans_and_numbers(self):
        for name, case in CASES.items():
            with self.subTest(case=name):
                before, after = case["before"], case["after"]
                for span in case["preserve"]:
                    self.assertIn(span, before)
                    self.assertIn(span, after)
                self.assertFalse(
                    Counter(NUMBER_RE.findall(after)) - Counter(NUMBER_RE.findall(before)),
                    "candidate contains a new numeric token",
                )
                self.assertLessEqual(
                    len(after.split()), max(1, int(len(before.split()) * 1.25)) + 1,
                    "rewrite exceeded the 1.25x expansion ceiling",
                )

    def test_already_natural_case_is_unchanged(self):
        case = CASES["already_natural"]
        self.assertEqual(case["after"], case["before"])

    def test_both_detectors_accept_stdin_and_emit_json(self):
        sample = CASES["technical_factual"]["after"]
        shir = ROOT / "shir-validation/scripts/ai_pattern_lint.py"
        sloptrim = ROOT / "sloptrim-validation/scripts/detect.py"
        a = subprocess.run(
            [sys.executable, str(shir), "--json"],
            input=sample, text=True, capture_output=True, check=False, timeout=15,
        )
        self.assertIn(a.returncode, (0, 1))
        report_a = json.loads(a.stdout)
        self.assertIn("hit_count", report_a)
        b = subprocess.run(
            [sys.executable, str(sloptrim)],
            input=sample, text=True, capture_output=True, check=False, timeout=20,
        )
        self.assertEqual(b.returncode, 0, b.stderr)
        report_b = json.loads(b.stdout)
        self.assertIn("ai_tell_score", report_b["_metrics"])

    def test_sloptrim_detector_has_no_network_imports(self):
        detector = ast.parse(
            (ROOT / "sloptrim-validation/scripts/detect.py").read_text(encoding="utf-8")
        )
        imported = set()
        for node in ast.walk(detector):
            if isinstance(node, ast.Import):
                imported.update(alias.name.split(".")[0] for alias in node.names)
            elif isinstance(node, ast.ImportFrom) and node.module:
                imported.add(node.module.split(".")[0])
        self.assertFalse(imported & FORBIDDEN_IMPORTS, imported & FORBIDDEN_IMPORTS)

    def test_required_license_notices_exist(self):
        for path in (
            ROOT / "blader-rewrite/LICENSE",
            ROOT / "shir-validation/LICENSE",
            ROOT / "sloptrim-validation/LICENSE.txt",
            ROOT / "sloptrim-validation/NOTICE",
            ROOT / "THIRD_PARTY_NOTICES.md",
        ):
            self.assertTrue(path.is_file(), str(path))


if __name__ == "__main__":
    unittest.main()
