"""Fast render-runner regressions without HyperFrames, FFmpeg or Pillow."""
import io
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import run_hyperframes_render_tests as runner


class LoudnessTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.folder = self.root / "fixture"
        project = self.folder / "composition"
        project.mkdir(parents=True)
        (project / "index.html").write_text("", encoding="utf-8")
        self.qa = self.folder / "qa"
        self.qa.mkdir()
        # These are mocked tool outputs, never treated as playable media.
        (self.folder / "demoforge.mp4").write_bytes(b"mock render")
        (self.qa / "final-contact-sheet.png").write_bytes(b"mock contact sheet")
        for name in ("gsap.min.js", "music-bed.wav", "sfx-track.wav"):
            (self.root / name).write_bytes(b"mock source")

    def render(self, measurement, no_music=False, no_sfx=False):
        def run(argv, *args, **kwargs):
            output = measurement if Path(argv[1]).name == "loudness.py" else "{}"
            return subprocess.CompletedProcess(argv, 0, stdout=output, stderr="")

        with (patch.object(runner, "run", side_effect=run) as command,
              patch.object(runner, "find_snapshot", return_value=self.folder / "snapshot.png"),
              patch.object(runner, "archive_snapshots", return_value=1),
              patch.object(runner, "save_poster"),
              patch.object(runner, "validate", return_value=({"ok": True}, 0)),
              patch.object(runner, "make_report"),
              patch("sys.stdout", new_callable=io.StringIO)):
            runner.render_variant(self.root, "fixture", 18.0, 18.0, 540,
                                  no_music, no_sfx, self.root / "gsap.min.js",
                                  self.root, {})
        return [call.args[0] for call in command.call_args_list]

    def test_enabled_audio_rejects_silent_measurement_and_keeps_evidence(self):
        for value in ("-inf", "-23.0"):
            with self.subTest(input_i=value):
                content = json.dumps({"measured": {"silent": True, "input_i": value}})
                with self.assertRaisesRegex(RuntimeError, "silent") as error:
                    self.render(content)
                self.assertEqual((self.qa / "loudness-measurement.txt").read_text(), content)
                self.assertIn(str(self.qa / "loudness-measurement.txt"), str(error.exception))
                self.assertIn(str(self.qa / "commands/ffmpeg-loudness.log"), str(error.exception))

    def test_enabled_audio_rejects_nonfinite_loudness(self):
        for value in ("-inf", "inf", "nan", float("inf"), float("nan")):
            with self.subTest(input_i=value):
                content = json.dumps({"measured": {"silent": False, "input_i": value}})
                with self.assertRaisesRegex(RuntimeError, "finite"):
                    self.render(content)

    def test_enabled_audio_requires_valid_json_measurement(self):
        invalid = ["", "measurement complete", "[]", "{}", '{"measured": []}',
                   '{"measured": {}}', '{"measured": {"input_i": null}}',
                   '{"measured": {"input_i": "invalid"}}',
                   '{"measured": {"input_i": true}}']
        for content in invalid:
            with self.subTest(content=content):
                with self.assertRaisesRegex(RuntimeError, "[Ll]oudness"):
                    self.render(content)

    def test_each_enabled_audio_variant_accepts_finite_measurement(self):
        # The vendored tool omits `silent` on its successful measure-only path.
        content = json.dumps({"measured": {"input_i": "-23.1", "input_tp": "-3.0"}})
        for no_music, no_sfx in ((False, False), (True, False), (False, True)):
            with self.subTest(no_music=no_music, no_sfx=no_sfx):
                commands = self.render(content, no_music, no_sfx)
                self.assertTrue(any(Path(argv[1]).name == "loudness.py" for argv in commands))
                self.assertEqual((self.qa / "loudness-measurement.txt").read_text(), content)

    def test_disabled_audio_does_not_require_measurement(self):
        commands = self.render("", no_music=True, no_sfx=True)
        self.assertFalse(any(Path(argv[1]).name == "loudness.py" for argv in commands))
        self.assertFalse((self.qa / "loudness-measurement.txt").exists())


class SummaryTests(unittest.TestCase):
    def run_main(self, flags, failures=()):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "renders"

            def run(argv, *args, **kwargs):
                if argv[0] == "npm":
                    gsap = root / "ci-setup/runtime/node_modules/gsap/dist/gsap.min.js"
                    gsap.parent.mkdir(parents=True)
                    gsap.write_text("mock gsap", encoding="utf-8")
                return subprocess.CompletedProcess(argv, 0, stdout="", stderr="")

            def render(root, name, *args):
                if name in failures:
                    raise RuntimeError("mock render failure")

            argv = ["render-tests", "--duration", "18", "--output-dir", str(root), *flags]
            with (patch("sys.argv", argv),
                  patch.object(runner.shutil, "which", return_value="available"),
                  patch.object(runner, "FFMPEG", Path(tmp)),
                  patch.object(runner, "run", side_effect=run),
                  patch.object(runner, "make_audio"),
                  patch.object(runner, "render_variant", side_effect=render),
                  patch("sys.stdout", new_callable=io.StringIO),
                  patch("sys.stderr", new_callable=io.StringIO)):
                code = runner.main()
            report = (root / "README.md").read_text(encoding="utf-8")
        rows = [line.strip("| ").split(" | ") for line in report.splitlines()
                if line.startswith("| ") and not line.startswith("| Variant ")]
        return code, rows, report

    def test_single_variant_summary_only_lists_requested_variant(self):
        cases = [([], ["normal", "on", "on", "PASS"]),
                 (["--no-music"], ["no-music", "off", "on", "PASS"]),
                 (["--no-sfx"], ["no-sfx", "on", "off", "PASS"]),
                 (["--no-music", "--no-sfx"], ["both disabled", "off", "off", "PASS"])]
        for flags, expected in cases:
            with self.subTest(flags=flags):
                code, rows, _ = self.run_main(flags)
                self.assertEqual(code, 0)
                self.assertEqual(rows, [expected])

    def test_single_variant_failure_is_reported_without_unrequested_rows(self):
        code, rows, report = self.run_main(["--no-sfx"], failures=("no-sfx",))
        self.assertEqual(code, 1)
        self.assertEqual(rows, [["no-sfx", "on", "off", "FAILED"]])
        self.assertIn("no-sfx: mock render failure", report)

    def test_suite_summary_preserves_each_attempted_result(self):
        code, rows, _ = self.run_main(["--suite"], failures=("no-music",))
        self.assertEqual(code, 1)
        self.assertEqual(rows, [["normal", "on", "on", "PASS"],
                                ["no-music", "off", "on", "FAILED"],
                                ["no-sfx", "on", "off", "PASS"],
                                ["both disabled", "off", "off", "PASS"]])


if __name__ == "__main__":
    unittest.main()
