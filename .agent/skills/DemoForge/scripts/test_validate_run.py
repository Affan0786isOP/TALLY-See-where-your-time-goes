"""Fast deterministic tests for DemoForge delivery validation and SFX restoration."""
import io
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

from validate_run import _asset_errors, parse_plan, validate_delivery
from sync_sfx_assets import SOURCE_COMMIT, SOURCE_PATH, SOURCE_REPO, git_blob_sha, restore_assets, validate_manifest

BRIEF = """# Production brief
## Format: landscape — 1920x1080
## Duration: 18s
## Frame rate: 30/1
## Frame count: 540
## Audio mode: music=enabled; sfx=enabled; voiceover=disabled
## Audio profile: codec=aac; sample_rate=48000; channels=2
## Required asset: composition/assets/local-image.png
"""
VIDEO = {
    "streams": [
        {"index": 0, "codec_type": "video", "codec_name": "h264", "pix_fmt": "yuv420p", "width": 1920, "height": 1080,
         "avg_frame_rate": "30/1", "r_frame_rate": "30/1", "nb_read_frames": "540",
         "start_time": "0.000000", "duration": "18.000000"},
        {"index": 1, "codec_type": "audio", "codec_name": "aac", "sample_rate": "48000",
         "channels": 2, "channel_layout": "stereo", "start_time": "0.000000", "duration": "18.000000"},
    ],
    "format": {"format_name": "mov,mp4,m4a,3gp,3g2,mj2", "duration": "18.000000",
               "start_time": "0.000000", "tags": {"major_brand": "isom"}},
}
POSTER = {
    "streams": [{"index": 0, "codec_type": "video", "codec_name": "mjpeg",
                 "width": 1920, "height": 1080, "nb_read_frames": "1"}],
    "format": {"format_name": "image2", "tags": {}},
}


class InputTests(unittest.TestCase):
    def make_brief(self, root, text=BRIEF):
        path = root / "brief.md"
        path.write_text(text, encoding="utf-8")
        return path

    def test_complete_brief_parses_delivery_expectations(self):
        with tempfile.TemporaryDirectory() as tmp:
            result = parse_plan(self.make_brief(Path(tmp)))
        self.assertEqual(result["errors"], [])
        self.assertEqual(result["dimensions"], [1920, 1080])
        self.assertEqual(result["frame_rate_value"], 30)
        self.assertEqual(result["frame_count"], 540)
        self.assertTrue(result["audio_expected"])
        self.assertEqual(result["audio_profile"], {"codec": "aac", "sample_rate": 48000, "channels": 2})
        self.assertEqual(result["required_assets"], ["composition/assets/local-image.png"])

    def test_long_user_requested_duration_remains_valid(self):
        text = BRIEF.replace("Duration: 18s", "Duration: 72s").replace("Frame count: 540", "Frame count: 2160")
        with tempfile.TemporaryDirectory() as tmp:
            result = parse_plan(self.make_brief(Path(tmp), text))
        self.assertEqual(result["errors"], [])

    def test_missing_delivery_metadata_fails(self):
        text = BRIEF.replace("## Frame rate: 30/1\n", "").replace("## Frame count: 540\n", "")
        text = text.replace("## Audio mode: music=enabled; sfx=enabled; voiceover=disabled\n", "")
        with tempfile.TemporaryDirectory() as tmp:
            result = parse_plan(self.make_brief(Path(tmp), text))
        joined = "\n".join(result["errors"]).lower()
        self.assertIn("frame rate", joined)
        self.assertIn("frame count", joined)
        self.assertIn("audio mode", joined)

    def test_all_audio_disabled_does_not_require_audio_profile(self):
        text = BRIEF.replace(
            "music=enabled; sfx=enabled; voiceover=disabled",
            "music=disabled; sfx=disabled; voiceover=disabled",
        ).replace("## Audio profile: codec=aac; sample_rate=48000; channels=2\n", "")
        with tempfile.TemporaryDirectory() as tmp:
            result = parse_plan(self.make_brief(Path(tmp), text))
        self.assertFalse(result["audio_expected"])
        self.assertIsNone(result["audio_profile"])
        self.assertEqual(result["errors"], [])

    def test_frame_count_duration_and_rate_must_agree(self):
        text = BRIEF.replace("Frame count: 540", "Frame count: 500")
        with tempfile.TemporaryDirectory() as tmp:
            result = parse_plan(self.make_brief(Path(tmp), text))
        self.assertTrue(any("internally inconsistent" in error for error in result["errors"]))

    def test_missing_brief_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaisesRegex(ValueError, "Production brief not found"):
                parse_plan(Path(tmp) / "missing.md")


class DeliveryTests(unittest.TestCase):
    def make_output(self, root):
        composition = root / "composition"
        (composition / "assets").mkdir(parents=True)
        (composition / "index.html").write_text('<!doctype html><img src="assets/local-image.png">', encoding="utf-8")
        (composition / "assets/local-image.png").write_bytes(b"local-image")
        (root / "demoforge.mp4").write_bytes(b"mock-media")
        (root / "demoforge.jpg").write_bytes(b"mock-poster")
        (root / "delivery-report.md").write_text("QA evidence", encoding="utf-8")

    def parsed_brief(self, root, text=BRIEF):
        path = root / "production-brief.md"
        path.write_text(text, encoding="utf-8")
        return parse_plan(path)

    def validated(self, root, brief, video_meta=None, poster_meta=None):
        def fake_probe(path, ffprobe):
            return (poster_meta or POSTER) if path.suffix.lower() == ".jpg" else (video_meta or VIDEO)
        with (
            patch("validate_run.shutil.which", side_effect=lambda name: f"/usr/bin/{name}"),
            patch("validate_run.probe", side_effect=fake_probe),
            patch("validate_run._decode_media", return_value="max_volume: -12.0 dB"),
        ):
            return validate_delivery(root, brief, True)

    def test_valid_mp4_and_separate_jpeg_pass(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_output(root)
            result = self.validated(root, self.parsed_brief(root))
        self.assertEqual(result["errors"], [])

    def test_missing_media_tools_fail_explicitly(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_output(root)
            with patch("validate_run.shutil.which", return_value=None):
                result = validate_delivery(root, self.parsed_brief(root), True)
        joined = "\n".join(result["errors"])
        self.assertIn("ffprobe is required", joined)
        self.assertIn("ffmpeg is required", joined)

    def test_wrong_video_codec_dimensions_rate_and_frame_count_fail(self):
        meta = json.loads(json.dumps(VIDEO))
        meta["streams"][0].update(codec_name="mpeg4", width=1280, avg_frame_rate="25/1", nb_read_frames="450")
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_output(root)
            result = self.validated(root, self.parsed_brief(root), video_meta=meta)
        joined = "\n".join(result["errors"])
        self.assertIn("Expected H.264", joined)
        self.assertIn("dimensions", joined)
        self.assertIn("frame rate", joined)
        self.assertIn("frames", joined)

    def test_audio_must_be_present_when_any_layer_is_enabled(self):
        meta = json.loads(json.dumps(VIDEO))
        meta["streams"] = [meta["streams"][0]]
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_output(root)
            result = self.validated(root, self.parsed_brief(root), video_meta=meta)
        self.assertTrue(any("contains no audio stream" in error for error in result["errors"]))

    def test_audio_must_be_absent_when_all_layers_are_disabled(self):
        text = BRIEF.replace(
            "music=enabled; sfx=enabled; voiceover=disabled",
            "music=disabled; sfx=disabled; voiceover=disabled",
        ).replace("## Audio profile: codec=aac; sample_rate=48000; channels=2\n", "")
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_output(root)
            result = self.validated(root, self.parsed_brief(root, text))
        self.assertTrue(any("disables music, SFX and voiceover" in error for error in result["errors"]))

    def test_audio_codec_sample_rate_channels_and_start_sync_are_checked(self):
        meta = json.loads(json.dumps(VIDEO))
        meta["streams"][1].update(codec_name="mp3", sample_rate="44100", channels=1, start_time="0.500000")
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_output(root)
            result = self.validated(root, self.parsed_brief(root), video_meta=meta)
        joined = "\n".join(result["errors"])
        self.assertIn("codec", joined)
        self.assertIn("sample rate", joined)
        self.assertIn("channels", joined)
        self.assertIn("starts", joined)

    def test_audio_and_video_end_times_must_match(self):
        meta = json.loads(json.dumps(VIDEO))
        meta["streams"][1]["duration"] = "17.500000"
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_output(root)
            result = self.validated(root, self.parsed_brief(root), video_meta=meta)
        self.assertTrue(any("end differs from video end" in error for error in result["errors"]))

    def test_poster_must_be_jpeg_with_matching_dimensions(self):
        poster = json.loads(json.dumps(POSTER))
        poster["streams"][0].update(codec_name="png", width=1280)
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_output(root)
            result = self.validated(root, self.parsed_brief(root), poster_meta=poster)
        joined = "\n".join(result["errors"])
        self.assertIn("Poster must be JPEG", joined)
        self.assertIn("Poster dimensions", joined)

    def test_alternative_video_container_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_output(root)
            (root / "alternate.mov").write_bytes(b"not-allowed")
            result = self.validated(root, self.parsed_brief(root))
        self.assertTrue(any("MP4-only" in error for error in result["errors"]))

    def test_missing_declared_and_html_referenced_assets_fail(self):
        text = BRIEF.replace("composition/assets/local-image.png", "composition/assets/missing-image.png")
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_output(root)
            (root / "composition/assets/local-image.png").unlink()
            result = self.validated(root, self.parsed_brief(root, text))
        self.assertTrue(any("missing-image.png" in error for error in result["errors"]))

    def test_runtime_network_resource_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_output(root)
            (root / "composition/index.html").write_text(
                '<script src="https://example.invalid/app.js"></script>', encoding="utf-8"
            )
            result = self.validated(root, self.parsed_brief(root))
        self.assertTrue(any("Runtime network asset" in error for error in result["errors"]))

    def test_probe_and_decode_errors_are_failures(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_output(root)
            with (
                patch("validate_run.shutil.which", side_effect=lambda name: f"/usr/bin/{name}"),
                patch("validate_run.probe", side_effect=ValueError("malformed media")),
                patch("validate_run._decode_media", side_effect=subprocess.CalledProcessError(1, ["ffmpeg"], stderr="decode failed")),
            ):
                result = validate_delivery(root, self.parsed_brief(root), True)
        self.assertTrue(any("ffprobe could not validate" in error for error in result["errors"]))
        self.assertTrue(any("malformed or not fully decodable" in error for error in result["errors"]))

    def test_non_rendered_preflight_skips_media_checks(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_output(root)
            result = validate_delivery(root, self.parsed_brief(root), False)
        self.assertEqual(result["errors"], [])


class AssetTests(unittest.TestCase):
    def symlink_or_skip(self, link, target):
        try:
            link.symlink_to(target)
        except (NotImplementedError, OSError) as exc:
            if isinstance(exc, NotImplementedError) or getattr(exc, "winerror", None) == 1314:
                self.skipTest("Creating test symlinks requires Windows Developer Mode or symlink privileges")
            raise

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.composition = self.root / "composition"
        self.write("composition/index.html", "<!doctype html><div>Local composition</div>")

    def write(self, relative, text):
        path = self.root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
        return path

    def validate(self, required=()):
        return _asset_errors(self.root, self.composition, list(required))

    def test_inline_styles_check_missing_fonts_backgrounds_and_network_urls(self):
        cases = [
            '<style>@font-face {src: url("assets/missing.woff2")} '
            '.hero {background: url(https://fonts.example.invalid/remote.png)}</style>',
            '<div style="background: url(assets/missing.woff2); '
            'mask: url(https://fonts.example.invalid/remote.png)"></div>',
        ]
        for markup in cases:
            with self.subTest(markup=markup):
                self.write("composition/index.html", markup)
                result = self.validate()
                self.assertIn("assets/missing.woff2", result["missing"])
                self.assertIn("https://fonts.example.invalid/remote.png", result["external"])

    def test_srcset_checks_candidates_without_splitting_data_urls(self):
        for tag in ("img", "source"):
            with self.subTest(tag=tag):
                self.write("composition/index.html", (
                    f'<{tag} srcset="data:image/png;base64,AAAA 1x, '
                    'assets/missing.png 2x, //cdn.example.invalid/large.png 3x">'
                ))
                result = self.validate()
                self.assertEqual(result["missing"], ["assets/missing.png"])
                self.assertEqual(result["external"], ["//cdn.example.invalid/large.png"])

    def test_subcomposition_sources_check_missing_empty_and_remote_files(self):
        self.write("composition/scenes/empty.html", "")
        self.write("composition/index.html", (
            '<div data-composition-src="scenes/deleted.html"></div>'
            '<div data-composition-src="scenes/empty.html"></div>'
            '<div data-composition-src="https://example.invalid/scene.html"></div>'
        ))
        result = self.validate()
        self.assertEqual(result["missing"], ["scenes/deleted.html", "scenes/empty.html"])
        self.assertEqual(result["external"], ["https://example.invalid/scene.html"])

    def test_modular_composition_follows_stylesheets_imports_and_nested_templates(self):
        self.write("composition/index.html", '<div data-composition-src="scenes/hero.html"></div>')
        self.write("composition/scenes/hero.html", (
            '<template><link rel="stylesheet" href="../styles/hero.css">'
            '<div data-composition-src="detail.htm"></div></template>'
        ))
        self.write("composition/scenes/detail.htm", (
            '<template><style>@font-face {src: url("../fonts/brand.woff2")}</style>'
            '<img src="../assets/product%20shot.png?v=1#crop"></template>'
        ))
        self.write("composition/styles/hero.css", '@import "base.css";')
        self.write("composition/styles/base.css", '@import url("hero.css"); .hero {background: url(/assets/bg.png)}')
        font = self.write("composition/fonts/brand.woff2", "fixture-local-font")
        self.write("composition/assets/product shot.png", "fixture-local-image")
        self.write("composition/assets/bg.png", "fixture-local-background")
        result = self.validate()
        self.assertEqual(result["errors"], [], result["errors"])
        self.assertIn("fonts/brand.woff2", result["checked"])
        self.assertIn("assets/product shot.png", result["checked"])
        font.unlink()
        self.assertIn("fonts/brand.woff2", self.validate()["missing"])

    def test_unreferenced_drafts_and_dependency_examples_are_ignored(self):
        self.write("composition/drafts/unused.html", '<img src="missing-draft.png">')
        self.write("composition/node_modules/demo/examples/demo.css", 'body {background: url(https://example.invalid/example.png)}')
        self.write("composition/styles/unused.css", '@import "deleted.css";')
        result = self.validate()
        self.assertEqual(result["errors"], [], result["errors"])
        self.assertNotIn("drafts/missing-draft.png", result["checked"])

    def test_mounted_subcomposition_uses_project_assets_when_no_sibling_exists(self):
        self.write("composition/index.html", '<div data-composition-src="scenes/hero.html"></div>')
        self.write("composition/scenes/hero.html", (
            '<template><link rel="stylesheet" href="styles/shared.css">'
            '<style>@font-face {src: url("assets/brand.woff2")}</style>'
            '<img src="assets/logo.svg" srcset="assets/logo.svg 1x, assets/logo.svg 2x">'
            '<div style="background: url(assets/logo.svg)"></div></template>'
        ))
        self.write("composition/styles/shared.css", ".hero {color: white}")
        self.write("composition/assets/brand.woff2", "fixture-local-font")
        self.write("composition/assets/logo.svg", "<svg/>")
        result = self.validate()
        self.assertEqual(result["errors"], [], result["errors"])
        self.assertIn("assets/logo.svg", result["checked"])
        self.assertIn("assets/brand.woff2", result["checked"])
        self.assertIn("styles/shared.css", result["checked"])
        (self.composition / "assets/logo.svg").unlink()
        self.write("composition/assets/brand.woff2", "")
        self.assertEqual(self.validate()["missing"], ["assets/brand.woff2", "assets/logo.svg"])

    def test_declared_mounted_html_is_not_rescanned_as_standalone(self):
        self.write("composition/index.html", '<div data-composition-src="scenes/hero.html"></div>')
        self.write("composition/scenes/hero.html", '<template><img src="assets/logo.svg"></template>')
        self.write("composition/assets/logo.svg", "<svg/>")
        result = self.validate(["composition/scenes/hero.html"])
        self.assertEqual(result["errors"], [], result["errors"])
        self.assertNotIn("scenes/assets/logo.svg", result["checked"])

    def test_mounted_subcomposition_prefers_existing_sibling_even_when_empty(self):
        self.write("composition/index.html", '<div data-composition-src="scenes/hero.html"></div>')
        self.write("composition/scenes/hero.html", '<template><img src="assets/logo.svg"></template>')
        self.write("composition/assets/logo.svg", "<svg/>")
        self.write("composition/scenes/assets/logo.svg", "")
        result = self.validate()
        self.assertEqual(result["missing"], ["scenes/assets/logo.svg"])
        self.assertNotIn("assets/logo.svg", result["checked"])
        self.write("composition/scenes/assets/logo.svg", "<svg/>")
        self.assertEqual(self.validate()["errors"], [])

    def test_mounted_parent_paths_keep_source_relative_resolution(self):
        self.write("composition/index.html", '<div data-composition-src="scenes/nested/hero.html"></div>')
        self.write("composition/scenes/nested/hero.html", (
            '<template><img src="../assets/logo.svg">'
            '<img src="../../assets/logo.svg">'
            '<img src="../../../outside.svg"></template>'
        ))
        self.write("composition/assets/logo.svg", "<svg/>")
        self.write("outside.svg", "<svg/>")
        result = self.validate()
        self.assertEqual(result["missing"], ["scenes/assets/logo.svg"])
        self.assertIn("assets/logo.svg", result["checked"])
        self.assertEqual(sum("escapes its project directory" in error for error in result["errors"]), 1)

    def test_iframe_standalone_html_and_external_css_keep_file_relative_paths(self):
        self.write("composition/index.html", (
            '<div data-composition-src="scenes/hero.html"></div>'
            '<iframe src="scenes/hero.html"></iframe>'
        ))
        self.write("composition/scenes/hero.html", (
            '<!doctype html><html><head><link rel="stylesheet" href="styles/shared.css"></head>'
            '<body><img src="assets/logo.svg"></body></html>'
        ))
        self.write("composition/scenes/styles/shared.css", '.hero {background: url(assets/bg.svg)}')
        self.write("composition/scenes/standalone.html", '<img src="assets/standalone.svg">')
        for name in ("logo", "bg", "standalone"):
            self.write(f"composition/assets/{name}.svg", "<svg/>")
        result = self.validate(["composition/scenes/standalone.html"])
        self.assertEqual(result["missing"], [
            "scenes/assets/logo.svg", "scenes/assets/standalone.svg", "scenes/styles/assets/bg.svg",
        ])

    def test_mounted_project_fallback_cannot_follow_symlink_outside_project(self):
        self.write("composition/index.html", '<div data-composition-src="scenes/hero.html"></div>')
        self.write("composition/scenes/hero.html", '<template><img src="assets/logo.svg"></template>')
        outside = self.write("outside.svg", "<svg/>")
        (self.composition / "assets").mkdir()
        self.symlink_or_skip(self.composition / "assets/logo.svg", outside)
        result = self.validate()
        self.assertTrue(any("escapes its project directory" in error for error in result["errors"]))

    def test_declared_html_and_css_assets_are_additional_traversal_roots(self):
        self.write("extras/required.html", '<img src="images/missing.png">')
        self.write("extras/required.css", '@import "theme.css";')
        self.write("extras/theme.css", '@font-face {src: url(fonts/missing.woff2)}')
        result = self.validate(["extras/required.html", "extras/required.css"])
        self.assertEqual(result["missing"], ["extras/fonts/missing.woff2", "extras/images/missing.png"])

    def test_css_comments_content_strings_and_embedded_data_are_not_dependencies(self):
        self.write("composition/index.html", '<link rel="stylesheet" href="styles/main.css">')
        self.write("composition/styles/main.css", (
            '/* @import "https://example.invalid/unused.css"; url(missing.png) */\n'
            '.label::after {content: "url(https://example.invalid/text.png)";}\n'
            '.icon {background: url("data:image/svg+xml,%3Csvg%3E(hi)%3C/svg%3E");}\n'
        ))
        self.assertEqual(self.validate()["errors"], [])

    def test_new_reference_forms_preserve_path_containment_and_empty_checks(self):
        self.write("composition/assets/empty.png", "")
        self.write("outside.png", "outside composition")
        self.write("composition/index.html", (
            '<style>.hero {background: url(../outside.png)}</style>'
            '<img srcset="%2e%2e/outside.png 1x, assets/empty.png 2x">'
            '<div data-composition-src="../outside.html"></div>'
        ))
        result = self.validate()
        self.assertEqual(result["missing"], ["assets/empty.png"])
        self.assertEqual(sum("escapes its project directory" in error for error in result["errors"]), 3)

    def test_symlinks_and_unsafe_required_paths_still_fail(self):
        with tempfile.TemporaryDirectory() as outside:
            external = Path(outside) / "outside.png"
            external.write_bytes(b"outside")
            self.symlink_or_skip(self.composition / "linked.png", external)
            self.write("composition/index.html", '<img src="linked.png">')
            result = self.validate(["../outside.png", str(external)])
        self.assertEqual(sum("Unsafe Required asset path" in error for error in result["errors"]), 2)
        self.assertTrue(any("escapes its project directory" in error for error in result["errors"]))

    def test_network_hosts_without_path_are_rejected(self):
        self.write("composition/index.html", '<script src="https://example.invalid"></script>')
        self.assertEqual(self.validate()["external"], ["https://example.invalid"])


class SfxRestoreTests(unittest.TestCase):
    def make_manifest(self, entries):
        return {"source_repository": SOURCE_REPO, "source_commit": SOURCE_COMMIT,
                "source_path": SOURCE_PATH, "asset_count": len(entries), "assets": entries}

    def entry(self, path, data):
        return {"path": path, "git_blob_sha": git_blob_sha(data), "size_bytes": len(data)}

    def opener_for(self, data, calls=None):
        def open_url(request, timeout):
            if calls is not None:
                calls.append((request.full_url, timeout))
            return io.BytesIO(data)
        return open_url

    def test_restore_and_rehash_written_bytes(self):
        data = b"verified-pinned-audio"
        manifest = self.make_manifest([self.entry("ui/click.ogg", data)])
        with tempfile.TemporaryDirectory() as tmp:
            destination = Path(tmp) / "sfx"
            calls = []
            result = restore_assets(manifest, destination, opener=self.opener_for(data, calls), expected_asset_count=None)
            written_sha = git_blob_sha((destination / "ui/click.ogg").read_bytes())
        self.assertTrue(result["ok"], result)
        self.assertEqual(result["restored"], 1)
        self.assertEqual(result["verified_final"], 1)
        self.assertEqual(written_sha, manifest["assets"][0]["git_blob_sha"])
        self.assertEqual(len(calls), 1)
        self.assertIn(SOURCE_COMMIT, calls[0][0])

    def test_reject_wrong_download_hash_without_writing(self):
        manifest = self.make_manifest([self.entry("impact/hit.wav", b"expected source bytes")])
        with tempfile.TemporaryDirectory() as tmp:
            destination = Path(tmp) / "sfx"
            result = restore_assets(manifest, destination, opener=self.opener_for(b"tampered bytes"), expected_asset_count=None)
            self.assertFalse((destination / "impact/hit.wav").exists())
        self.assertFalse(result["ok"])
        self.assertEqual(result["restored"], 0)
        self.assertTrue(any("Source blob hash mismatch" in error for error in result["failed"]))

    def test_mismatched_existing_file_is_preserved_by_default(self):
        manifest = self.make_manifest([self.entry("ui/click.ogg", b"correct source")])
        with tempfile.TemporaryDirectory() as tmp:
            destination = Path(tmp) / "sfx"
            target = destination / "ui/click.ogg"
            target.parent.mkdir(parents=True)
            target.write_bytes(b"local user file")
            result = restore_assets(manifest, destination, opener=self.opener_for(b"correct source"), expected_asset_count=None)
            unchanged = target.read_bytes()
        self.assertFalse(result["ok"])
        self.assertEqual(unchanged, b"local user file")
        self.assertEqual(result["invalid_final"], ["ui/click.ogg"])

    def test_overwrite_replaces_only_after_source_hash_passes(self):
        expected = b"correct source"
        manifest = self.make_manifest([self.entry("ui/click.ogg", expected)])
        with tempfile.TemporaryDirectory() as tmp:
            destination = Path(tmp) / "sfx"
            target = destination / "ui/click.ogg"
            target.parent.mkdir(parents=True)
            target.write_bytes(b"old content")
            result = restore_assets(manifest, destination, overwrite=True, opener=self.opener_for(expected), expected_asset_count=None)
            written = target.read_bytes()
        self.assertTrue(result["ok"], result)
        self.assertEqual(written, expected)
        self.assertEqual(result["verified_final"], 1)

    def test_verify_only_never_downloads(self):
        manifest = self.make_manifest([self.entry("keyboard/key.wav", b"keyboard")])
        with tempfile.TemporaryDirectory() as tmp:
            result = restore_assets(
                manifest, Path(tmp) / "sfx", verify_only=True,
                opener=lambda *args, **kwargs: self.fail("verify-only must not access network"),
                expected_asset_count=None,
            )
        self.assertFalse(result["ok"])
        self.assertEqual(result["missing_final"], ["keyboard/key.wav"])

    def test_manifest_rejects_traversal_and_duplicate_paths(self):
        traversal = self.make_manifest([self.entry("../escape.wav", b"x")])
        duplicate = self.make_manifest([self.entry("ui/click.wav", b"x"), self.entry("ui/click.wav", b"y")])
        with self.assertRaisesRegex(ValueError, "Unsafe manifest path"):
            validate_manifest(traversal, expected_asset_count=None)
        with self.assertRaisesRegex(ValueError, "Duplicate manifest path"):
            validate_manifest(duplicate, expected_asset_count=None)

    def test_pinned_manifest_has_260_unique_entries(self):
        path = Path(__file__).resolve().parents[1] / "assets" / "sfx" / "source-manifest.json"
        assets = validate_manifest(json.loads(path.read_text(encoding="utf-8")))
        self.assertEqual(len(assets), 260)
        self.assertEqual(len({item["path"] for item in assets}), 260)

    def test_git_blob_sha_matches_git_object_format(self):
        self.assertEqual(git_blob_sha(b"test"), "30d74d258442c7c65512eafab474568dd706c430")


if __name__ == "__main__":
    unittest.main()
