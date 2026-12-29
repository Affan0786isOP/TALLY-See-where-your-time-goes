"""Cross-check composite routing, upstream catalogues, and realistic rewrite invariants."""
from __future__ import annotations

import ast
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CASES = json.loads((ROOT / "tests/fixtures/realistic-cases.json").read_text(encoding="utf-8"))
PRESERVATION_CHECK = ROOT / "shir-validation/scripts/check_preservation.py"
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

    def test_blader_wrapper_preserves_pinned_prompt_overrides(self):
        upstream = (ROOT / "blader-rewrite/UPSTREAM-SKILL.md").read_text(encoding="utf-8")
        wrapper = (ROOT / "blader-rewrite/SKILL.md").read_text(encoding="utf-8")
        audit = (ROOT / "references/source-audit.md").read_text(encoding="utf-8")
        self.assertIn('version: "5.0.2"', upstream)
        self.assertIn("772ddef05eaca885ea74a24eb3ff56c96a200a3b", audit)
        for override in ("Add no facts", "inferred deadlines", "non-English", "review-only"):
            with self.subTest(override=override):
                self.assertIn(override, wrapper)

    def test_all_four_catalogue_counts_are_pinned(self):
        legacy = (ROOT / "legacy-humanizer/references/patterns.md").read_text(encoding="utf-8")
        blader = (ROOT / "blader-rewrite/UPSTREAM-SKILL.md").read_text(encoding="utf-8")
        shir = (ROOT / "shir-validation/references/patterns.md").read_text(encoding="utf-8")
        sloptrim = (ROOT / "sloptrim-validation/references/patterns.md").read_text(encoding="utf-8")
        self.assertEqual(len(re.findall(r"^### \d+\.", legacy, re.M)), 32)
        self.assertEqual(len(re.findall(r"^### \d+\.", blader, re.M)), 26)
        self.assertEqual(len(re.findall(r"^### P\d+\.", shir, re.M)), 39)
        self.assertEqual(len(re.findall(r"^### \d+\.", sloptrim, re.M)), 71)

    def test_legacy_entrypoint_points_to_voiceforge(self):
        entry = ROOT / "legacy-humanizer/SKILL.md"
        text = entry.read_text(encoding="utf-8")
        self.assertIn("name: humanizer", text)
        self.assertIn("license: MIT", text)
        self.assertIn("[VoiceForge](../SKILL.md)", text)
        self.assertTrue((entry.parent / "../SKILL.md").is_file())
        self.assertNotIn("Zero Em Dashes", text)

    def run_preservation_check(self, before, after):
        with tempfile.TemporaryDirectory() as temp:
            source = Path(temp) / "source draft.md"
            candidate = Path(temp) / "candidate draft.md"
            source.write_bytes(before.encode("utf-8"))
            candidate.write_bytes(after.encode("utf-8"))
            return subprocess.run(
                [sys.executable, str(PRESERVATION_CHECK), str(source), str(candidate)],
                cwd=PRESERVATION_CHECK.parent.parent,
                capture_output=True, check=False, timeout=15,
            )

    def test_preservation_checker_reports_additions_and_losses(self):
        before = 'It rose 12% to ₹4,100. “Keep it.” https://example.org/a. {{name}} {{name}} `old()`'
        after = 'It fell 18% to ₹4,100. “Drop it.” https://example.org/b. {{name}} ${name} `new()`'
        result = self.run_preservation_check(before, after)
        self.assertEqual(result.returncode, 1, result.stderr)
        self.assertEqual(json.loads(result.stdout), {
            "added": {
                "code": {"`new()`": 1},
                "quote": {"“Drop it.”": 1},
                "url": {"https://example.org/b": 1},
                "placeholder": {"${name}": 1},
                "number": {"18%": 1},
            },
            "removed": {
                "code": {"`old()`": 1},
                "quote": {"“Keep it.”": 1},
                "url": {"https://example.org/a": 1},
                "placeholder": {"{{name}}": 1},
                "number": {"12%": 1},
            },
        })

    def test_realistic_examples_preserve_required_spans_and_numbers(self):
        for name, case in CASES.items():
            with self.subTest(case=name):
                before, after = case["before"], case["after"]
                for span in case["preserve"]:
                    self.assertIn(span, before)
                    self.assertIn(span, after)
                result = self.run_preservation_check(before, after)
                self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
                self.assertEqual(json.loads(result.stdout), {"added": {}, "removed": {}})
                self.assertLessEqual(
                    len(after.split()), max(1, int(len(before.split()) * 1.25)) + 1,
                    "rewrite exceeded the 1.25x expansion ceiling",
                )

    def test_final_limit_cases(self):
        words = CASES["exact_words"]
        lint = ROOT / "shir-validation/scripts/ai_pattern_lint.py"
        for version in ("before", "after"):
            result = subprocess.run(
                [sys.executable, str(lint), "--json"], input=words[version],
                text=True, capture_output=True, timeout=15,
            )
            self.assertIn(result.returncode, (0, 1), result.stderr)
            measured = json.loads(result.stdout)["words"]
            self.assertEqual(measured == words["exact"], version == "after")

        case = CASES["unicode_limit"]
        final = case["after"]
        self.assertEqual(len(final), case["max_codepoints"])
        self.assertGreater(len(final + "."), case["max_codepoints"])
        self.assertGreater(len(final.encode("utf-16-le")) // 2, case["max_codepoints"])
        self.assertGreater(len(final.encode("utf-8")), case["max_codepoints"])
        # A tighter byte limit cannot fit even the single protected URL.
        self.assertGreater(len(case["preserve"][0].encode()), case["impossible_bytes"])
        truncated = final.encode()[:case["impossible_bytes"]].decode("utf-8", "ignore")
        self.assertEqual(self.run_preservation_check(final, truncated).returncode, 1)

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
