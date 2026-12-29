#!/usr/bin/env python3
"""Validate DemoForge's factual production brief and rendered MP4 deliverables."""
from __future__ import annotations
import argparse, json, re, shutil, subprocess, sys
from fractions import Fraction
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

DURATION_RE = re.compile(r"^##\s*Duration:\s*([0-9]+(?:\.[0-9]+)?)\s*(?:s|sec(?:onds?)?)\b", re.I)
FORMAT_RE = re.compile(r"^##\s*Format:\s*(landscape|vertical|portrait|square|custom)\s*—\s*(\d+)\s*x\s*(\d+)\s*$", re.I)
FPS_RE = re.compile(r"^##\s*Frame rate:\s*([0-9]+(?:\.[0-9]+)?(?:/[0-9]+)?)\s*(?:fps)?\s*$", re.I)
COUNT_RE = re.compile(r"^##\s*Frame count:\s*(\d+)\s*$", re.I)
AUDIO_MODE_RE = re.compile(r"^##\s*Audio mode:\s*music=(enabled|disabled);\s*sfx=(enabled|disabled);\s*voiceover=(enabled|disabled)\s*$", re.I)
AUDIO_PROFILE_RE = re.compile(r"^##\s*Audio profile:\s*codec=([a-z0-9_]+);\s*sample_rate=(\d+);\s*channels=(\d+)\s*$", re.I)
CONTENT_EXCEPTION_RE = re.compile(r"^##\s*Intentional (black|silence):\s*(\S.*)$", re.I)
BLACK_DURATION_RE = re.compile(r"black_duration:([0-9.eE+-]+)")
MAX_VOLUME_RE = re.compile(r"max_volume:\s*(-inf|[0-9.+-]+) dB")
AUDIBLE_PEAK_DBFS = -60.0
ASSET_RE = re.compile(r"^##\s*Required asset:\s*(.+?)\s*$", re.I)
SCENE_RE = re.compile(r"^###\s+Scene\s+\d+.*?—\s*([0-9]+(?:\.[0-9]+)?)\s*s\s*$", re.I)
DELIVERABLES = ("demoforge.mp4", "demoforge.jpg", "delivery-report.md", "composition/index.html")
ALTERNATE_VIDEO_SUFFIXES = {".mov", ".webm", ".mkv", ".avi", ".m4v", ".mpg", ".mpeg", ".flv", ".wmv", ".3gp", ".ogv", ".ts", ".mts"}
AV_SYNC_TOLERANCE_SECONDS = 0.15
DURATION_TOLERANCE_SECONDS = 0.05
FPS_TOLERANCE = 0.01
SUPPORTED_AUDIO_CODECS = {"aac"}


def _fraction(value):
    if value in (None, "", "N/A", "0/0"):
        return None
    try:
        result = Fraction(str(value))
        return result if result > 0 else None
    except (ValueError, ZeroDivisionError, TypeError):
        return None


def _number(value):
    if value in (None, "", "N/A"):
        return None
    try:
        result = float(value)
        return result if result == result and abs(result) != float("inf") else None
    except (TypeError, ValueError):
        return None


def _stream_duration(stream):
    duration = _number(stream.get("duration"))
    if duration is not None:
        return duration
    ticks, base = _number(stream.get("duration_ts")), _fraction(stream.get("time_base"))
    return ticks * float(base) if ticks is not None and base is not None else None


def parse_plan(path: Path, allow_custom_duration: bool = True) -> dict:
    """Parse required output, frame, audio and asset expectations from the brief."""
    if not path.is_file():
        raise ValueError(f"Production brief not found: {path}")
    lines = path.read_text(encoding="utf-8").splitlines()
    def find(regex):
        return next((m for line in lines if (m := regex.match(line.strip()))), None)
    duration_match, format_match = find(DURATION_RE), find(FORMAT_RE)
    fps_match, count_match = find(FPS_RE), find(COUNT_RE)
    mode_match, profile_match = find(AUDIO_MODE_RE), find(AUDIO_PROFILE_RE)
    scenes = [float(m.group(1)) for line in lines if (m := SCENE_RE.match(line.strip()))]
    assets = [m.group(1) for line in lines if (m := ASSET_RE.match(line.strip()))]
    errors = []
    target = float(duration_match.group(1)) if duration_match else None
    profile = format_match.group(1).lower() if format_match else None
    dimensions = [int(format_match.group(2)), int(format_match.group(3))] if format_match else None
    fps = _fraction(fps_match.group(1)) if fps_match else None
    frame_count = int(count_match.group(1)) if count_match else None
    if target is None or target <= 0:
        errors.append("Missing or invalid target duration (expected ## Duration: 24s).")
    if dimensions is None:
        errors.append("Missing output profile (expected ## Format: landscape — 1920x1080).")
    if fps is None:
        errors.append("Missing or invalid frame rate (expected ## Frame rate: 30/1).")
    if frame_count is None or frame_count <= 0:
        errors.append("Missing or invalid frame count (expected ## Frame count: 540).")
    if mode_match is None:
        errors.append("Missing audio mode (expected ## Audio mode: music=enabled; sfx=enabled; voiceover=disabled).")
    audio_mode = (
        {key: mode_match.group(i).lower() == "enabled" for i, key in enumerate(("music", "sfx", "voiceover"), 1)}
        if mode_match else None
    )
    audio_expected = bool(audio_mode and any(audio_mode.values()))
    audio_profile = None
    if profile_match:
        audio_profile = {"codec": profile_match.group(1).lower(), "sample_rate": int(profile_match.group(2)), "channels": int(profile_match.group(3))}
        if audio_profile["codec"] not in SUPPORTED_AUDIO_CODECS:
            errors.append(f"Unsupported expected audio codec {audio_profile['codec']!r}; supported: AAC.")
        if audio_profile["sample_rate"] <= 0 or audio_profile["channels"] not in (1, 2):
            errors.append("Audio profile requires a positive sample rate and 1 or 2 channels.")
    elif audio_expected:
        errors.append("Audio is enabled but Audio profile is missing (expected ## Audio profile: codec=aac; sample_rate=48000; channels=2).")
    if scenes and target is not None:
        total = round(sum(scenes), 3)
        if abs(total - target) > 0.05:
            errors.append(f"Supplied scene/clip durations total {total:g}s but target is {target:g}s (tolerance 0.05s).")
    if dimensions:
        width, height = dimensions
        if min(width, height) < 720 or max(width, height) > 4096:
            errors.append(f"Dimensions must be 720–4096 pixels per side; got {width}x{height}.")
        if width % 2 or height % 2:
            errors.append(f"H.264-compatible dimensions must be even; got {width}x{height}.")
        if profile == "landscape" and width <= height:
            errors.append("Landscape profile requires width greater than height.")
        if profile in ("vertical", "portrait") and height <= width:
            errors.append("Vertical/portrait profile requires height greater than width.")
        if profile == "square" and width != height:
            errors.append("Square profile requires equal width and height.")
        ratio = width / height
        if profile == "landscape" and not 1.30 <= ratio <= 2.40:
            errors.append(f"Landscape ratio {ratio:.3f} outside supported 1.30–2.40 range.")
        if profile in ("vertical", "portrait") and not 0.40 <= ratio <= 0.77:
            errors.append(f"Vertical ratio {ratio:.3f} outside supported 0.40–0.77 range.")
        if profile == "square" and not 0.98 <= ratio <= 1.02:
            errors.append("Square profile must be approximately 1:1.")
    if target is not None and fps and frame_count:
        timeline = frame_count / float(fps)
        if abs(timeline - target) > max(1 / float(fps), DURATION_TOLERANCE_SECONDS):
            errors.append(f"Brief is internally inconsistent: {frame_count} frames at {float(fps):g} fps span {timeline:.3f}s, not the requested {target:.3f}s.")
    exceptions = {}
    for line in lines:
        if match := CONTENT_EXCEPTION_RE.match(line.strip()):
            kind, reason = match.group(1).lower(), match.group(2)
            if kind in exceptions:
                errors.append(f"Duplicate Intentional {kind} declaration in production brief.")
            exceptions[kind] = reason
    if len(assets) != len(set(assets)):
        errors.append("Production brief contains duplicate Required asset entries.")
    return {
        "production_brief": str(path), "target_duration_seconds": target,
        "format": profile, "dimensions": dimensions,
        "frame_rate": str(fps) if fps else None, "frame_rate_value": float(fps) if fps else None,
        "frame_count": frame_count, "audio_mode": audio_mode,
        "audio_expected": audio_expected, "audio_profile": audio_profile,
        "required_assets": assets, "scene_durations_seconds": scenes, "content_exceptions": exceptions, "errors": errors,
    }


def probe(path: Path, ffprobe: str) -> dict:
    """Probe every stream and count decodable video frames."""
    entries = (
        "stream=index,codec_type,codec_name,width,height,pix_fmt,avg_frame_rate,r_frame_rate,"
        "nb_read_frames,nb_frames,start_time,duration,duration_ts,time_base,sample_rate,"
        "channels,channel_layout,bit_rate:"
        "format=format_name,duration,start_time,size:format_tags=major_brand"
    )
    proc = subprocess.run(
        [ffprobe, "-v", "error", "-count_frames", "-show_entries", entries, "-of", "json", str(path)],
        check=True, capture_output=True, text=True, timeout=120,
    )
    payload = json.loads(proc.stdout)
    if not isinstance(payload, dict):
        raise ValueError("ffprobe returned a non-object JSON response.")
    return payload


def _decode_media(path: Path, ffmpeg: str, image: bool = False, measure_audio: bool = False) -> str:
    """Fully decode mapped streams and collect content measurements in the same pass."""
    command = [ffmpeg, "-nostdin", "-hide_banner", "-nostats", "-v", "error" if image else "info", "-xerror", "-i", str(path)]
    if image:
        command += ["-frames:v", "1"]
    else:
        command += ["-map", "0:v:0", "-map", "0:a?", "-sn", "-dn", "-vf", "blackdetect=d=0:pic_th=0.98:pix_th=0.10"]
        if measure_audio:
            command += ["-af", "volumedetect"]
    proc = subprocess.run([*command, "-f", "null", "-"], check=True, capture_output=True, text=True, timeout=240)
    return proc.stderr


def _validate_content(log: str, brief: dict, measure_audio: bool, errors: list[str]) -> dict:
    black_intervals = BLACK_DURATION_RE.findall(log)
    black_seconds = max(map(float, black_intervals), default=0.0)
    peaks = [float(value) for value in MAX_VOLUME_RE.findall(log)]
    peak = max(peaks) if peaks else None
    exceptions = brief.get("content_exceptions", {})
    duration, fps = brief.get("target_duration_seconds"), brief.get("frame_rate_value")
    # At EOF blackdetect ends at the last frame's timestamp, excluding that frame.
    if duration and fps and black_intervals and black_seconds + 1 / fps >= duration * 0.98 and "black" not in exceptions:
        errors.append(f"Video is effectively all black ({black_seconds:.3f}s detected).")
    if measure_audio:
        if peak is None:
            errors.append("FFmpeg did not report a peak for the enabled audio mix.")
        elif peak <= AUDIBLE_PEAK_DBFS and "silence" not in exceptions:
            errors.append(f"Enabled audio mix is effectively silent (peak {peak:g} dBFS).")
    return {"longest_black_interval_seconds": black_seconds,
            "audio_peak_dbfs": peak if peak != float("-inf") else "-inf"}


def _within(path: Path, root: Path) -> bool:
    try:
        path.resolve().relative_to(root.resolve())
        return True
    except (OSError, ValueError):
        return False


CSS_REFERENCE_RE = re.compile(
    r"/\*.*?\*/|"
    r'''\burl\(\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|([^)]*?))\s*\)|'''
    r'''@import\s+(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')|'''
    r'''"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*' ''',
    re.I | re.S | re.X,
)


def _css_references(text):
    """Extract url()/quoted imports, skipping comments and ordinary strings."""
    for match in CSS_REFERENCE_RE.finditer(text):
        value = next((group for group in match.groups() if group is not None), None)
        if value is not None:
            yield value


def _srcset_references(value):
    """Read URL tokens before descriptors; commas inside data URLs stay intact."""
    while value:
        value = value.lstrip(" \t\n\r\f,")
        match = re.match(r"\S+", value)
        if not match:
            break
        url = match.group()
        yield url.rstrip(",")
        value = value[match.end():]
        if not url.endswith(","):
            value = value.partition(",")[2]


class _ResourceParser(HTMLParser):
    def __init__(self, page):
        super().__init__(convert_charrefs=True)
        self.page, self.refs = page, []
        self.style_parts = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        values = []
        if tag in {"script", "img", "audio", "video", "source", "track", "iframe", "embed"} and attrs.get("src"):
            values.append(attrs["src"])
        if tag == "video" and attrs.get("poster"):
            values.append(attrs["poster"])
        if tag == "link" and attrs.get("href"):
            rel = set((attrs.get("rel") or "").lower().split())
            if rel.intersection({"stylesheet", "preload", "modulepreload", "icon"}):
                values.append(attrs["href"])
        if tag in {"use", "image"}:
            values.extend(v for k, v in attrs.items() if k in {"href", "xlink:href"} and v)
        if tag in {"img", "source"} and attrs.get("srcset"):
            values.extend(_srcset_references(attrs["srcset"]))
        if attrs.get("data-composition-src"):
            self.refs.append((self.page, attrs["data-composition-src"], True))
        if attrs.get("style"):
            values.extend(_css_references(attrs["style"]))
        if tag == "style":
            self.style_parts = []
        self.refs.extend((self.page, value, False) for value in values)

    def handle_data(self, data):
        if self.style_parts is not None:
            self.style_parts.append(data)

    def handle_endtag(self, tag):
        if tag == "style" and self.style_parts is not None:
            self.refs.extend((self.page, value, False) for value in _css_references("".join(self.style_parts)))
            self.style_parts = None


def _asset_errors(output_dir: Path, composition_dir: Path, required_assets: list[str]) -> dict:
    """Check the static dependency graph of the entry page and declared assets."""
    output_dir, composition_dir = output_dir.resolve(), composition_dir.resolve()
    missing, external, checked, errors = [], [], [], []
    pending, declared, visited = [], [], set()

    def check_local(candidate, root, label, mounted=False):
        checked.append(label)
        if not candidate.is_file() or candidate.stat().st_size <= 0:
            missing.append(label)
        elif candidate.suffix.lower() in {".html", ".htm", ".css"}:
            queue = declared if mounted is None else pending
            queue.append((candidate, root, mounted))

    def inspect(reference, page, root, mounted, subcomposition):
        reference = reference.strip()
        parsed = urlsplit(reference)
        if parsed.scheme in {"data", "blob", "javascript"} or reference.startswith("#"):
            return
        if reference.startswith("//") or parsed.scheme:
            external.append(reference)
            return
        if not parsed.path:
            return
        raw = unquote(parsed.path)
        candidate = root / raw.lstrip("/") if raw.startswith("/") else page.parent / raw
        # HyperFrames rebases mounted HTML: existing siblings win, otherwise
        # plain relative assets use the project root. Explicit ../ stays local.
        if (mounted and not raw.startswith(("/", "../")) and raw != ".."
                and _within(candidate, root) and not candidate.exists()):
            candidate = root / raw
        if not _within(candidate, root):
            errors.append(f"Asset reference escapes its project directory: {reference!r}.")
            return
        candidate = candidate.resolve()
        check_local(candidate, root, candidate.relative_to(root).as_posix(), subcomposition)

    if composition_dir.is_dir():
        check_local(composition_dir / "index.html", composition_dir, "index.html")
    for asset in required_assets:
        rel = Path(asset)
        candidate = (output_dir / rel).resolve()
        if rel.is_absolute() or ".." in rel.parts or not _within(candidate, output_dir):
            errors.append(f"Unsafe Required asset path in production brief: {asset!r}.")
            continue
        root = composition_dir if _within(candidate, composition_dir) else output_dir
        check_local(candidate, root, rel.as_posix(), mounted=None)
    while pending or declared:
        # Discover actual mount contexts before treating declared HTML as an
        # additional standalone root; a listed scene may already be mounted.
        page, root, mounted = (pending or declared).pop()
        if mounted is None:
            if (page, root, True) in visited:
                continue
            mounted = False
        if (page, root, mounted) in visited:
            continue
        visited.add((page, root, mounted))
        try:
            text = page.read_text(encoding="utf-8")
            if page.suffix.lower() == ".css":
                refs = ((page, value, False) for value in _css_references(text))
                mounted = False
            else:
                parser = _ResourceParser(page)
                parser.feed(text)
                parser.close()
                refs = parser.refs
            for source_page, reference, subcomposition in refs:
                inspect(reference, source_page, root, mounted, subcomposition)
        except (OSError, UnicodeDecodeError, ValueError) as exc:
            errors.append(f"Could not inspect composition resource {page}: {exc}")
    if missing:
        errors.extend(f"Required/local composition asset missing or empty: {value}" for value in sorted(set(missing)))
    if external:
        errors.extend(f"Runtime network asset is not allowed in the composition: {value}" for value in sorted(set(external)))
    return {"checked": sorted(set(checked)), "missing": sorted(set(missing)), "external": sorted(set(external)), "errors": errors}


def _validate_video(meta: dict, brief: dict, errors: list[str]) -> None:
    streams, fmt = meta.get("streams") or [], meta.get("format") or {}
    videos = [s for s in streams if s.get("codec_type") == "video"]
    audios = [s for s in streams if s.get("codec_type") == "audio"]
    if len(videos) != 1:
        errors.append(f"Expected exactly one decodable video stream, found {len(videos)}.")
    if not videos:
        return
    video = videos[0]
    if video.get("codec_name") != "h264":
        errors.append(f"Expected H.264 video, got {video.get('codec_name')!r}.")
    if video.get("pix_fmt") != "yuv420p":
        errors.append(f"Expected yuv420p pixel format, got {video.get('pix_fmt')!r}.")
    actual_dims = [video.get("width"), video.get("height")]
    if brief.get("dimensions") and actual_dims != brief["dimensions"]:
        errors.append(f"Video dimensions {actual_dims[0]}x{actual_dims[1]} do not match brief {brief['dimensions'][0]}x{brief['dimensions'][1]}.")
    actual_fps, expected_fps = _fraction(video.get("avg_frame_rate")), brief.get("frame_rate_value")
    if actual_fps is None:
        errors.append("Video average frame rate is missing or invalid.")
    elif expected_fps is not None and abs(float(actual_fps) - expected_fps) > FPS_TOLERANCE:
        errors.append(f"Video frame rate {float(actual_fps):g} fps does not match requested {expected_fps:g} fps (tolerance {FPS_TOLERANCE:g}).")
    try:
        actual_frames = int(video.get("nb_read_frames"))
    except (TypeError, ValueError):
        actual_frames = 0
    if actual_frames <= 0:
        errors.append("ffprobe could not count any decodable video frames.")
    elif brief.get("frame_count") is not None and actual_frames != brief["frame_count"]:
        errors.append(f"Video contains {actual_frames} frames; production brief requires {brief['frame_count']}.")
    container_duration, target = _number(fmt.get("duration")), brief.get("target_duration_seconds")
    if container_duration is None or container_duration <= 0:
        errors.append("MP4 container duration is missing or invalid.")
    elif target is not None and abs(container_duration - target) > DURATION_TOLERANCE_SECONDS:
        errors.append(f"MP4 duration {container_duration:.3f}s differs from requested {target:.3f}s by more than {DURATION_TOLERANCE_SECONDS:.2f}s.")
    video_duration = _stream_duration(video)
    if video_duration is None or video_duration <= 0:
        errors.append("Video stream duration is missing or invalid.")
    elif target is not None and abs(video_duration - target) > max(DURATION_TOLERANCE_SECONDS, 1 / expected_fps if expected_fps else 0):
        errors.append(f"Video stream duration {video_duration:.3f}s differs from requested {target:.3f}s.")
    if actual_frames and actual_fps and video_duration:
        frame_span = actual_frames / float(actual_fps)
        if abs(frame_span - video_duration) > max(1 / float(actual_fps) + 0.01, DURATION_TOLERANCE_SECONDS):
            errors.append(f"Decoded frame count/rate imply {frame_span:.3f}s but video stream duration is {video_duration:.3f}s.")
    formats = set((fmt.get("format_name") or "").split(","))
    brand = ((fmt.get("tags") or {}).get("major_brand") or "").strip().lower()
    if "mp4" not in formats or brand == "qt":
        errors.append(f"Expected an MP4 container/brand, got format={fmt.get('format_name')!r}, major_brand={brand or 'not reported'!r}.")

    if brief.get("audio_expected"):
        if not audios:
            errors.append("Audio mode enables at least one audio layer, but the MP4 contains no audio stream.")
        profile = brief.get("audio_profile") or {}
        for index, audio in enumerate(audios, 1):
            if audio.get("codec_name") != profile.get("codec"):
                errors.append(f"Audio stream {index} codec {audio.get('codec_name')!r} does not match requested {profile.get('codec')!r}.")
            try:
                sample_rate = int(audio.get("sample_rate"))
            except (TypeError, ValueError):
                sample_rate = None
            if sample_rate != profile.get("sample_rate"):
                errors.append(f"Audio stream {index} sample rate {sample_rate!r} does not match requested {profile.get('sample_rate')!r}.")
            try:
                channels = int(audio.get("channels"))
            except (TypeError, ValueError):
                channels = None
            if channels != profile.get("channels"):
                errors.append(f"Audio stream {index} has {channels!r} channels; requested {profile.get('channels')!r}.")
            audio_duration, audio_start = _stream_duration(audio), _number(audio.get("start_time"))
            video_start = _number(video.get("start_time"))
            video_start = video_start if video_start is not None else 0.0
            if audio_duration is None or audio_duration <= 0:
                errors.append(f"Audio stream {index} duration is missing or invalid; A/V sync cannot be checked.")
            elif audio_start is None:
                errors.append(f"Audio stream {index} start time is missing; A/V sync cannot be checked.")
            else:
                audio_end, video_end = audio_start + audio_duration, video_start + (video_duration or 0.0)
                if abs(audio_start - video_start) > AV_SYNC_TOLERANCE_SECONDS:
                    errors.append(f"Audio stream {index} starts {abs(audio_start-video_start):.3f}s away from video (limit {AV_SYNC_TOLERANCE_SECONDS:.2f}s).")
                if video_duration is not None and abs(audio_end - video_end) > AV_SYNC_TOLERANCE_SECONDS:
                    errors.append(f"Audio stream {index} end differs from video end by {abs(audio_end-video_end):.3f}s (limit {AV_SYNC_TOLERANCE_SECONDS:.2f}s).")
    elif audios:
        errors.append("Production brief disables music, SFX and voiceover, but the MP4 contains audio stream(s).")


def validate_delivery(output_dir: Path, brief: dict, require_rendered: bool = False) -> dict:
    result = {"output_dir": str(output_dir), "files": {}, "errors": [], "assets": {}}
    if not require_rendered:
        return result
    for name in DELIVERABLES:
        path = output_dir / name
        exists = path.is_file()
        size = path.stat().st_size if exists else 0
        result["files"][name] = {"exists": exists, "size_bytes": size}
        if size <= 0:
            result["errors"].append(f"Required deliverable missing or empty: {name}")
    for path in output_dir.iterdir() if output_dir.is_dir() else []:
        if path.is_file() and path.suffix.lower() in ALTERNATE_VIDEO_SUFFIXES:
            result["errors"].append(f"Alternative video deliverable is not allowed (MP4-only): {path.name}.")
        elif path.is_file() and path.suffix.lower() == ".mp4" and path.name != "demoforge.mp4":
            result["errors"].append(f"Unexpected additional root-level MP4 deliverable: {path.name}.")
    result["assets"] = _asset_errors(output_dir, output_dir / "composition", brief.get("required_assets", []))
    result["errors"].extend(result["assets"]["errors"])
    ffprobe, ffmpeg = shutil.which("ffprobe"), shutil.which("ffmpeg")
    if not ffprobe:
        result["errors"].append("ffprobe is required for production delivery but was not found on PATH.")
    if not ffmpeg:
        result["errors"].append("ffmpeg is required to fully decode production media but was not found on PATH.")

    video, poster = output_dir / "demoforge.mp4", output_dir / "demoforge.jpg"
    if video.is_file() and video.stat().st_size > 0:
        if ffprobe:
            try:
                metadata = probe(video, ffprobe)
                _validate_video(metadata, brief, result["errors"])
                result["video_metadata"] = metadata
            except (OSError, subprocess.SubprocessError, json.JSONDecodeError, ValueError, KeyError) as exc:
                result["errors"].append(f"ffprobe could not validate MP4 {video.name}: {exc}")
        if ffmpeg:
            try:
                measure_audio = bool(brief.get("audio_expected") and any(
                    stream.get("codec_type") == "audio"
                    for stream in result.get("video_metadata", {}).get("streams", [])
                ))
                log = _decode_media(video, ffmpeg, measure_audio=measure_audio)
                result["video_decode"] = "success"
                result["content_checks"] = _validate_content(log, brief, measure_audio, result["errors"])
            except (OSError, subprocess.SubprocessError) as exc:
                detail = getattr(exc, "stderr", "") or str(exc)
                result["errors"].append(f"MP4 is malformed or not fully decodable: {str(detail)[-1200:]}")
    if poster.is_file() and poster.stat().st_size > 0:
        if ffprobe:
            try:
                metadata = probe(poster, ffprobe)
                images = [s for s in metadata.get("streams", []) if s.get("codec_type") == "video"]
                if len(images) != 1:
                    result["errors"].append(f"Poster must contain exactly one readable image stream; found {len(images)}.")
                else:
                    image = images[0]
                    if image.get("codec_name") != "mjpeg":
                        result["errors"].append(f"Poster must be JPEG, got {image.get('codec_name')!r}.")
                    if brief.get("dimensions") and [image.get("width"), image.get("height")] != brief["dimensions"]:
                        result["errors"].append(f"Poster dimensions {image.get('width')}x{image.get('height')} do not match video dimensions {brief['dimensions'][0]}x{brief['dimensions'][1]}.")
                result["poster_metadata"] = metadata
            except (OSError, subprocess.SubprocessError, json.JSONDecodeError, ValueError, KeyError) as exc:
                result["errors"].append(f"ffprobe could not validate poster {poster.name}: {exc}")
        if ffmpeg:
            try:
                _decode_media(poster, ffmpeg, image=True)
                result["poster_decode"] = "success"
            except (OSError, subprocess.SubprocessError) as exc:
                detail = getattr(exc, "stderr", "") or str(exc)
                result["errors"].append(f"Poster is malformed or not fully decodable: {str(detail)[-1200:]}")
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plan", type=Path, required=True, help="Factual production brief with output and audio metadata")
    parser.add_argument("--output-dir", type=Path, default=Path("."))
    parser.add_argument("--require-rendered", action="store_true")
    parser.add_argument("--allow-custom-duration", action="store_true", help="Compatibility flag; user-directed durations are supported")
    args = parser.parse_args()
    try:
        brief = parse_plan(args.plan, args.allow_custom_duration)
    except (OSError, ValueError) as exc:
        print(json.dumps({"ok": False, "errors": [str(exc)]}, indent=2))
        return 2
    delivery = validate_delivery(args.output_dir, brief, args.require_rendered)
    errors = brief["errors"] + delivery["errors"]
    stage = "delivery" if args.require_rendered else "brief_only"
    result = {"ok": not errors, "stage": stage, "brief": brief, "delivery": delivery, "errors": errors}
    print(json.dumps(result, indent=2, sort_keys=True))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
