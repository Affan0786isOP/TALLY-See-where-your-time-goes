"""Real-media integration tests for DemoForge's delivery validator.

Generate disposable H.264/AAC MP4 and JPEG files with FFmpeg, then validate
them with real FFprobe and full FFmpeg decode. This tests real media handling;
it is not a substitute for a HyperFrames-rendered end-to-end fixture.
"""
from __future__ import annotations
import shutil, subprocess, tempfile, unittest
from pathlib import Path
from validate_run import parse_plan, validate_delivery

WIDTH, HEIGHT, FPS, FRAMES, DURATION = 1280, 720, 30, 60, 2.0
BRIEF = f"""# Production brief
## Format: landscape — {WIDTH}x{HEIGHT}
## Duration: {DURATION:g}s
## Frame rate: {FPS}/1
## Frame count: {FRAMES}
## Audio mode: music=enabled; sfx=enabled; voiceover=disabled
## Audio profile: codec=aac; sample_rate=48000; channels=2
## Required asset: composition/assets/product-evidence.png
"""


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"),
                     "FFmpeg and FFprobe are required for real-media validator integration tests")
class RealMediaValidatorTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="demoforge-validator-integration-")
        self.root = Path(self.temp.name)
        composition = self.root / "composition"
        (composition / "assets").mkdir(parents=True)
        (composition / "assets/product-evidence.png").write_bytes(b"fixture-local-asset")
        (composition / "index.html").write_text('<!doctype html><img src="assets/product-evidence.png">', encoding="utf-8")
        (self.root / "delivery-report.md").write_text("Integration fixture QA report", encoding="utf-8")
        self.brief_path = self.root / "production-brief.md"
        self.brief_path.write_text(BRIEF, encoding="utf-8")
        self.video, self.poster = self.root / "demoforge.mp4", self.root / "demoforge.jpg"
        self._generate_video()
        self._generate_poster()

    def tearDown(self):
        self.temp.cleanup()

    def run_ffmpeg(self, args):
        proc = subprocess.run(
            [shutil.which("ffmpeg"), "-hide_banner", "-loglevel", "error", *map(str, args)],
            capture_output=True, text=True, timeout=90, check=False,
        )
        self.assertEqual(proc.returncode, 0, f"FFmpeg fixture failed ({proc.returncode}):\n{proc.stderr[-3000:]}")

    def _generate_video(self, *, black=False, silent=False, pixel_format="yuv420p"):
        video = "color=c=black:" if black else "testsrc2="
        audio = "anullsrc=r=48000:cl=stereo" if silent else "sine=frequency=880:sample_rate=48000"
        self.run_ffmpeg([
            "-y", "-f", "lavfi", "-i", f"{video}size={WIDTH}x{HEIGHT}:rate={FPS}:duration={DURATION}",
            "-f", "lavfi", "-i", f"{audio}:duration={DURATION}",
            "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", pixel_format,
            "-r", str(FPS), "-frames:v", str(FRAMES),
            "-c:a", "aac", "-ar", "48000", "-ac", "2",
            "-t", str(DURATION), "-movflags", "+faststart", self.video,
        ])
        self.assertGreater(self.video.stat().st_size, 0)

    def _generate_poster(self):
        self.run_ffmpeg(["-ss", "1", "-i", self.video, "-frames:v", "1", "-q:v", "2", self.poster])
        self.assertGreater(self.poster.stat().st_size, 0)

    def validate(self, brief_path=None):
        brief = parse_plan(brief_path or self.brief_path)
        return brief, validate_delivery(self.root, brief, require_rendered=True)

    def test_real_h264_aac_video_and_separate_jpeg_pass(self):
        brief, result = self.validate()
        self.assertEqual(brief["errors"], [])
        self.assertEqual(result["errors"], [], result["errors"])
        self.assertEqual(result["video_decode"], "success")
        self.assertEqual(result["poster_decode"], "success")
        streams = result["video_metadata"]["streams"]
        self.assertEqual(next(s for s in streams if s["codec_type"] == "video")["codec_name"], "h264")
        self.assertEqual(next(s for s in streams if s["codec_type"] == "audio")["codec_name"], "aac")
        self.assertEqual(result["poster_metadata"]["streams"][0]["codec_name"], "mjpeg")

    def test_black_and_silent_export_requires_explicit_exceptions(self):
        self._generate_video(black=True, silent=True)
        _, result = self.validate()
        self.assertTrue(any("all black" in error for error in result["errors"]), result)
        self.assertTrue(any("effectively silent" in error for error in result["errors"]), result)
        self.brief_path.write_text(
            BRIEF + "## Intentional black: artistic opening test\n## Intentional silence: silent export test\n",
            encoding="utf-8",
        )
        _, result = self.validate()
        self.assertEqual(result["errors"], [])

    def test_yuv444p_export_fails_despite_audible_nonblack_media(self):
        self._generate_video(pixel_format="yuv444p")
        _, result = self.validate()
        self.assertEqual(result["errors"], ["Expected yuv420p pixel format, got 'yuv444p'."])

    def test_reachable_modular_assets_and_unused_dependency_examples(self):
        composition = self.root / "composition"
        (composition / "scenes").mkdir()
        (composition / "styles").mkdir()
        (composition / "node_modules/demo/examples").mkdir(parents=True)
        (composition / "index.html").write_text(
            '<div data-composition-src="scenes/hero.html"></div>', encoding="utf-8"
        )
        (composition / "scenes/hero.html").write_text(
            '<template><link rel="stylesheet" href="../styles/main.css">'
            '<style>.hero {background: url("../assets/product-evidence.png")}</style>'
            '<img srcset="data:image/png;base64,AAAA 1x, ../assets/product-evidence.png 2x">'
            '</template>', encoding="utf-8"
        )
        (composition / "styles/main.css").write_text('@import "base.css";', encoding="utf-8")
        (composition / "styles/base.css").write_text(".hero {color: white}", encoding="utf-8")
        (composition / "node_modules/demo/examples/unused.css").write_text(
            'body {background: url(https://example.invalid/unused.png)}', encoding="utf-8"
        )
        _, result = self.validate()
        self.assertEqual(result["errors"], [], result["errors"])
        self.assertIn("styles/base.css", result["assets"]["checked"])
        self.assertEqual(result["video_decode"], "success")
        (composition / "scenes/hero.html").write_text(
            '<template><style>@font-face {src: url("../assets/missing.woff2")}</style>'
            '<div style="background: url(https://example.invalid/runtime.png)"></div></template>',
            encoding="utf-8",
        )
        _, result = self.validate()
        self.assertIn("assets/missing.woff2", result["assets"]["missing"])
        self.assertIn("https://example.invalid/runtime.png", result["assets"]["external"])

    def test_audio_disabled_but_stream_present_fails(self):
        text = BRIEF.replace(
            "music=enabled; sfx=enabled; voiceover=disabled",
            "music=disabled; sfx=disabled; voiceover=disabled",
        ).replace("## Audio profile: codec=aac; sample_rate=48000; channels=2\n", "")
        path = self.root / "audio-disabled-brief.md"
        path.write_text(text, encoding="utf-8")
        _, result = self.validate(path)
        self.assertTrue(any("disables music, SFX and voiceover" in error for error in result["errors"]))

    def test_frame_count_and_missing_asset_fail(self):
        text = BRIEF.replace(f"Frame count: {FRAMES}", f"Frame count: {FRAMES - 1}")
        text = text.replace("composition/assets/product-evidence.png", "composition/assets/not-found.png")
        path = self.root / "invalid-brief.md"
        path.write_text(text, encoding="utf-8")
        _, result = self.validate(path)
        self.assertTrue(any("frames" in error for error in result["errors"]))
        self.assertTrue(any("not-found.png" in error for error in result["errors"]))

    def test_malformed_video_and_alternative_container_fail(self):
        self.video.write_bytes(b"this is not an MP4")
        (self.root / "alternate.webm").write_bytes(b"not an allowed deliverable")
        _, result = self.validate()
        self.assertTrue(any("MP4-only" in error for error in result["errors"]))
        self.assertTrue(any(
            "ffprobe could not validate MP4" in error or "malformed or not fully decodable" in error
            for error in result["errors"]
        ))


if __name__ == "__main__":
    unittest.main()
