#!/usr/bin/env python3
"""Render deterministic DemoForge fixture projects through HyperFrames itself."""
from __future__ import annotations

import argparse
import json
import math
import os
import shutil
import struct
import subprocess
import sys
import wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKILL = HERE.parent
FFMPEG = SKILL / "references" / "ffmpeg" / "upstream" / "scripts"
HF_VERSION = "0.10.63"
GSAP_VERSION = "3.14.2"
WIDTH, HEIGHT, FPS, RATE = 1280, 720, 30, 48000
MIN_DURATION, MAX_DURATION = 12.0, 180.0

HTML = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=1280,height=720">
<title>DemoForge HyperFrames render fixture</title>
<script src="assets/gsap.min.js"></script>
<style>
*{box-sizing:border-box}html,body{width:100%;height:100%;margin:0;overflow:hidden;background:#101820;color:#f7f5f0;font-family:system-ui,sans-serif}
#root{position:relative;width:100%;height:100%;overflow:hidden}.clip{position:absolute;inset:0;overflow:hidden}.scene{display:grid;place-items:center}
.scene-inner{position:relative;width:100%;height:100%;padding:76px 96px;display:flex;flex-direction:column;justify-content:center;overflow:hidden}
.eyebrow{margin:0 0 28px;font-size:18px;line-height:1.2;letter-spacing:.22em;text-transform:uppercase;font-weight:700;color:#a8c4bd}
.headline{max-width:1000px;margin:0;font-size:82px;line-height:.99;letter-spacing:-.045em;font-weight:750}.headline>span{display:block}
.subline{max-width:760px;margin:28px 0 0;color:#c7d2ce;font-size:28px;line-height:1.42;font-weight:400}
.scene-number{position:absolute;right:96px;bottom:76px;font-size:15px;letter-spacing:.16em;color:#b9c5c1}
#scene-one{z-index:1;background:radial-gradient(ellipse at 82% 18%,rgba(83,135,124,.34),transparent 38%),linear-gradient(128deg,#101820,#1b2c31)}
#scene-two{z-index:2}#scene-two-panel{position:relative;background:radial-gradient(ellipse at 75% 72%,rgba(194,166,113,.23),transparent 38%),linear-gradient(130deg,#253d3e,#17272f)}
#scene-two .scene-inner{padding-right:430px}#scene-two .headline{font-size:76px}#scene-two .eyebrow{color:#e3c99e}#scene-two .subline{color:#e0e5e1}
.orbital-mark{position:absolute;width:300px;height:300px;right:92px;top:190px;opacity:.94}
#scene-three{z-index:3}#scene-three-panel{position:relative;background:radial-gradient(ellipse at 82% 18%,rgba(174,192,148,.25),transparent 34%),linear-gradient(128deg,#1c2937,#101820)}
#scene-three .eyebrow{color:#c6d8ae}#scene-three .headline{max-width:960px}#scene-three .subline{color:#d2d9de}
.signal-mark{position:absolute;width:150px;height:150px;right:102px;top:112px;opacity:.88}
.rule{display:block;width:150px;height:5px;margin-top:38px;border-radius:5px;background:#b7c9a3;transform-origin:left center}
#progress{position:absolute;z-index:10;left:0;bottom:0;width:100%;height:4px;background:#b7c9a3;transform-origin:left center}
</style></head>
<body>
<div id="root" data-composition-id="demoforge-fixture" data-start="0" data-width="1280" data-height="720" data-duration="__DURATION__">
<section id="scene-one" class="clip scene" data-start="0" data-duration="__SCENE_ONE_END__" data-track-index="1">
<div class="scene-inner"><p id="scene-one-eyebrow" class="eyebrow">DemoForge / Production fixture</p>
<h1 id="scene-one-title" class="headline"><span>A clear signal.</span><span>One frame at a time.</span></h1>
<p id="scene-one-subline" class="subline">A deterministic composition built to test real project checks, snapshots and delivery.</p><span class="scene-number">01 / 03</span></div></section>
<section id="scene-two" class="clip scene" data-start="__TWO_START__" data-duration="__TWO_DURATION__" data-track-index="2">
<div id="scene-two-panel" class="scene-inner"><p id="scene-two-eyebrow" class="eyebrow">Transition 01 / Directional wipe</p>
<h2 id="scene-two-title" class="headline">Motion with a reason.</h2>
<p id="scene-two-subline" class="subline">A local visual asset and a deliberate handoff between scenes.</p>
<img class="orbital-mark" src="assets/signal-orbit.svg" alt="Abstract local orbital signal illustration"><span class="scene-number">02 / 03</span></div></section>
<section id="scene-three" class="clip scene" data-start="__THREE_START__" data-duration="__THREE_DURATION__" data-track-index="3">
<div id="scene-three-panel" class="scene-inner"><p id="scene-three-eyebrow" class="eyebrow">Transition 02 / Vertical push</p>
<h2 id="scene-three-title" class="headline">Rendered. Measured. Ready for review.</h2>
<p id="scene-three-subline" class="subline">The final MP4, separate poster and evidence stay together in the CI artifact.</p>
<img id="signal-mark" class="signal-mark" src="assets/signal-orbit.svg" alt=""><span id="scene-three-rule" class="rule"></span><span class="scene-number">03 / 03</span></div></section>
__AUDIO__
<div id="progress" data-layout-ignore></div>
</div>
<script>
const timeline=gsap.timeline({paused:true});const t2=Number("__TWO_START__");const t3=Number("__THREE_START__");
timeline.fromTo("#scene-one-eyebrow",{y:22,opacity:0},{y:0,opacity:1,duration:.55,ease:"power3.out"},.20);
timeline.fromTo("#scene-one-title",{y:36,opacity:0},{y:0,opacity:1,duration:.78,ease:"power3.out"},.32);
timeline.fromTo("#scene-one-subline",{y:18,opacity:0},{y:0,opacity:1,duration:.60,ease:"power2.out"},.92);
// Transition one is a left-to-right wipe.
timeline.fromTo("#scene-two-panel",{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0 0% 0 0)",duration:.78,ease:"power2.inOut"},t2);
timeline.fromTo("#scene-two-eyebrow",{y:20,opacity:0},{y:0,opacity:1,duration:.48,ease:"power3.out"},t2+.82);
timeline.fromTo("#scene-two-title",{y:30,opacity:0},{y:0,opacity:1,duration:.66,ease:"power3.out"},t2+.86);
timeline.fromTo("#scene-two-subline",{y:18,opacity:0},{y:0,opacity:1,duration:.55,ease:"power2.out"},t2+1.08);
// Transition two is a vertical push.
timeline.fromTo("#scene-three-panel",{yPercent:100},{yPercent:0,duration:.82,ease:"power3.inOut"},t3);
timeline.fromTo("#scene-three-eyebrow",{y:18,opacity:0},{y:0,opacity:1,duration:.48,ease:"power3.out"},t3+.84);
timeline.fromTo("#scene-three-title",{y:30,opacity:0},{y:0,opacity:1,duration:.70,ease:"power3.out"},t3+.88);
timeline.fromTo("#scene-three-subline",{y:18,opacity:0},{y:0,opacity:1,duration:.54,ease:"power2.out"},t3+1.08);
// The restrained progress indicator supplies intentional motion throughout the timeline.
timeline.fromTo("#progress",{scaleX:0},{scaleX:1,duration:Number("__DURATION__"),ease:"none"},0);
timeline.to("#signal-mark",{rotation:92,duration:6,ease:"none"},t3+.2);
timeline.to("#scene-three-rule",{scaleX:.70,duration:2.6,yoyo:true,repeat:2,ease:"sine.inOut"},t3+1.0);
window.__timelines["demoforge-fixture"]=timeline;
</script></body></html>"""


def run(argv: list[str], cwd: Path, env: dict[str, str], log: Path,
        timeout: int = 600, check: bool = True) -> subprocess.CompletedProcess[str]:
    log.parent.mkdir(parents=True, exist_ok=True)
    if os.name == "nt" and argv[0] in {"npm", "npx"}:
        command = argv[0]
        launcher = shutil.which(command)
        if launcher is None:
            raise RuntimeError(f"Could not locate {command}.")
        # Execute npm's JS entry point with Node. A .cmd wrapper invokes
        # cmd.exe, which can reinterpret project paths containing metacharacters.
        entrypoint = Path(launcher).parent / "node_modules" / "npm" / "bin" / f"{command}-cli.js"
        if not entrypoint.is_file():
            raise RuntimeError(f"Could not locate npm's {entrypoint.name} next to {launcher}.")
        argv = [shutil.which("node") or "node", str(entrypoint), *argv[1:]]
    try:
        proc = subprocess.run(argv, cwd=cwd, env=env, text=True,
                              capture_output=True, timeout=timeout, check=False)
    except (OSError, subprocess.SubprocessError) as exc:
        log.write_text(f"COMMAND: {argv!r}\nERROR: {exc}\n", encoding="utf-8")
        raise RuntimeError(f"Could not run {argv[0]}: {exc}") from exc
    log.write_text("COMMAND: " + " ".join(map(str, argv)) + f"\nEXIT: {proc.returncode}\n\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}", encoding="utf-8")
    if check and proc.returncode:
        raise RuntimeError(f"Command failed ({proc.returncode}): {' '.join(map(str, argv))}\n{(proc.stderr or proc.stdout)[-3500:]}\nLog: {log}")
    return proc


def require_tools() -> None:
    missing = [name for name in ("node", "npm", "npx", "ffmpeg", "ffprobe") if shutil.which(name) is None]
    if missing:
        raise RuntimeError("Missing required tools: " + ", ".join(missing))
    if not FFMPEG.is_dir():
        raise RuntimeError(f"Vendored FFmpeg scripts missing: {FFMPEG}")


def make_audio(path: Path, duration: float, kind: str) -> None:
    """Create deterministic original stereo PCM source for this test fixture."""
    path.parent.mkdir(parents=True, exist_ok=True)
    pack = struct.Struct("<hh").pack
    with wave.open(str(path), "wb") as output:
        output.setnchannels(2); output.setsampwidth(2); output.setframerate(RATE)
        chunk = bytearray()
        for frame in range(round(duration * RATE)):
            t = frame / RATE
            if kind == "music":
                fade = min(1.0, t/.6) * min(1.0, max(0.0, (duration-t)/.8))
                value = fade * (.78 + .12*math.sin(2*math.pi*.42*t)) * (
                    .19*math.sin(2*math.pi*110*t) + .14*math.sin(2*math.pi*164.81*t) + .11*math.sin(2*math.pi*220*t))
            else:
                value = 0.0
                for cue in (duration/3, 2*duration/3):
                    local = t-cue
                    if 0 <= local <= .34:
                        value += .52*math.sin(2*math.pi*(760-420*local)*local)*math.exp(-13*local)
            sample = max(-32767, min(32767, int(value*32767)))
            chunk.extend(pack(sample, sample))
            if len(chunk) >= 262144:
                output.writeframesraw(chunk); chunk.clear()
        if chunk:
            output.writeframesraw(chunk)


def write_svg(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("""<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">
<defs><linearGradient id="line" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3c99e"/><stop offset="1" stop-color="#a8c4bd"/></linearGradient></defs>
<circle cx="320" cy="320" r="220" fill="none" stroke="#a8c4bd" stroke-opacity=".32" stroke-width="3"/>
<circle cx="320" cy="320" r="154" fill="none" stroke="#e3c99e" stroke-opacity=".55" stroke-width="2"/>
<ellipse cx="320" cy="320" rx="245" ry="94" fill="none" stroke="url(#line)" stroke-width="8" transform="rotate(-34 320 320)"/>
<path d="M92 390 L208 318 L286 348 L386 218 L506 258" fill="none" stroke="#f7f5f0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="386" cy="218" r="15" fill="#e3c99e"/><circle cx="506" cy="258" r="11" fill="#a8c4bd"/></svg>
""", encoding="utf-8")


def composition_html(duration: float, no_music: bool, no_sfx: bool) -> str:
    slot = duration/3
    transition = .78
    t2, t3 = slot-transition/2, 2*slot-transition/2
    audio = []
    if not no_music:
        audio.append(f'<audio id="fixture-music" src="assets/music-bed.wav" data-start="0" data-duration="{duration:.6f}" data-track-index="10" data-volume=".24"></audio>')
    if not no_sfx:
        audio.append(f'<audio id="fixture-sfx" src="assets/sfx-track.wav" data-start="0" data-duration="{duration:.6f}" data-track-index="11" data-volume=".46"></audio>')
    values = {
        "__DURATION__": f"{duration:.6f}",
        "__SCENE_ONE_END__": f"{slot+transition/2:.6f}",
        "__TWO_START__": f"{t2:.6f}",
        "__TWO_DURATION__": f"{slot+transition:.6f}",
        "__THREE_START__": f"{t3:.6f}",
        "__THREE_DURATION__": f"{duration-t3:.6f}",
        "__AUDIO__": "\n".join(audio),
    }
    html = HTML
    for key, value in values.items():
        html = html.replace(key, value)
    return html


def write_brief(folder: Path, duration: float, frames: int, no_music: bool, no_sfx: bool) -> Path:
    slot = duration/3
    lines = [
        "# DemoForge HyperFrames integration fixture", "",
        "Deterministic CI fixture; contains no external product claims or media.",
        f"## Format: landscape — {WIDTH}x{HEIGHT}",
        f"## Duration: {duration:.6f}s",
        f"## Frame rate: {FPS}/1",
        f"## Frame count: {frames}",
        f"## Audio mode: music={'disabled' if no_music else 'enabled'}; sfx={'disabled' if no_sfx else 'enabled'}; voiceover=disabled",
    ]
    if not (no_music and no_sfx):
        lines.append("## Audio profile: codec=aac; sample_rate=48000; channels=2")
    lines += [
        "", f"### Scene 1 — Signal — {slot:.6f}s",
        f"### Scene 2 — Motion — {slot:.6f}s",
        f"### Scene 3 — Delivery — {slot:.6f}s", "",
        "## Required asset: composition/assets/gsap.min.js",
        "## Required asset: composition/assets/signal-orbit.svg",
    ]
    if not no_music:
        lines.append("## Required asset: composition/assets/music-bed.wav")
    if not no_sfx:
        lines.append("## Required asset: composition/assets/sfx-track.wav")
    brief = folder / "production-brief.md"
    brief.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return brief


def find_snapshot(project: Path) -> Path:
    from PIL import Image

    candidates = []
    for image_path in project.rglob("*.png"):
        if "node_modules" in image_path.parts or ".git" in image_path.parts:
            continue
        try:
            with Image.open(image_path) as image:
                if image.format == "PNG" and image.size == (WIDTH, HEIGHT):
                    candidates.append(image_path)
        except (OSError, ValueError):
            continue
    if not candidates:
        raise RuntimeError("HyperFrames snapshot did not create a full-frame 1280x720 PNG.")
    return max(candidates, key=lambda item: item.stat().st_mtime_ns)


def archive_snapshots(project: Path, qa: Path) -> int:
    count = 0
    destination = qa / "hyperframes-snapshots"
    for root in (project / "snapshots", project / ".hyperframes" / "artifacts" / "snapshots"):
        if root.is_dir():
            for item in root.rglob("*"):
                if item.is_file():
                    target = destination / root.name / item.relative_to(root)
                    target.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(item, target); count += 1
    if not count:
        target = destination / "hyperframes-poster-source.png"
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(find_snapshot(project), target)
        count = 1
    return count


def save_poster(source: Path, output: Path) -> None:
    from PIL import Image

    with Image.open(source) as image:
        if image.size != (WIDTH, HEIGHT):
            raise RuntimeError(f"HyperFrames poster snapshot is {image.size}, expected {(WIDTH, HEIGHT)}.")
        image.convert("RGB").save(output, "JPEG", quality=94, optimize=True)
    with Image.open(output) as image:
        if image.format != "JPEG" or image.size != (WIDTH, HEIGHT):
            raise RuntimeError("Poster is not a valid matching-size JPEG.")


def validate(folder: Path, brief: Path, env: dict[str, str], qa: Path, suffix: str) -> tuple[dict, int]:
    proc = run([sys.executable, str(HERE / "validate_run.py"), "--plan", str(brief),
                "--output-dir", str(folder), "--require-rendered", "--allow-custom-duration"],
               folder, env, qa / f"delivery-validator-{suffix}.log", timeout=900, check=False)
    try:
        payload = json.loads(proc.stdout)
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"Delivery validator output was not JSON: {exc}") from exc
    return payload, proc.returncode


def make_report(folder: Path, variant: str, requested: float, duration: float,
                frames: int, flags: list[str], node: str, poster_source: Path,
                snapshot_count: int, validation: dict, loudness_note: str) -> None:
    delivery = validation.get("delivery", {})
    meta = delivery.get("video_metadata", {})
    poster_meta = delivery.get("poster_metadata", {})
    streams = meta.get("streams", [])
    video = next((s for s in streams if s.get("codec_type") == "video"), {})
    audios = [s for s in streams if s.get("codec_type") == "audio"]
    poster = next((s for s in poster_meta.get("streams", []) if s.get("codec_type") == "video"), {})
    fmt = meta.get("format", {})
    lines = [
        "# DemoForge fixture delivery and QA report", "",
        "## Test identity",
        f"- Audio variant: {variant}",
        f"- Flags: {' '.join(flags) if flags else 'none'}",
        f"- HyperFrames CLI: {HF_VERSION}",
        f"- Node.js: {node}",
        "- Renderer: HyperFrames CLI (not FFmpeg-generated media)", "",
        "## Requested output",
        f"- User-selected duration: {requested:g}s",
        f"- Frame-aligned duration: {duration:.6f}s",
        f"- Dimensions: {WIDTH}x{HEIGHT}",
        f"- Frame rate: {FPS} fps; frame count: {frames}",
        f"- Music: {'disabled' if '--no-music' in flags else 'enabled'}",
        f"- SFX: {'disabled' if '--no-sfx' in flags else 'enabled'}",
        "- Voiceover: disabled", "",
        "## HyperFrames pre-render gates",
        "- check --snapshots: passed (see command log)",
        "- snapshot scene samples: passed (see command log)",
        f"- Archived HyperFrames snapshot files: {snapshot_count}",
        f"- Poster source snapshot: {poster_source.relative_to(folder)}",
        "- render --quality delivery: passed", "",
        "## Rendered demoforge.mp4",
        f"- File size: {(folder / 'demoforge.mp4').stat().st_size} bytes",
        f"- Container: {fmt.get('format_name', 'not reported')}",
        f"- Video: {video.get('codec_name', 'not reported')} {video.get('width', '?')}x{video.get('height', '?')}",
        f"- Average frame rate: {video.get('avg_frame_rate', 'not reported')}",
        f"- Decoded frames: {video.get('nb_read_frames', 'not reported')}",
        f"- Container duration: {fmt.get('duration', 'not reported')}s",
        f"- Audio streams: {len(audios)}",
    ]
    for index, item in enumerate(audios, 1):
        lines.append(f"- Audio stream {index}: {item.get('codec_name')} / {item.get('sample_rate')} Hz / {item.get('channels')} channels / {item.get('duration', 'not reported')}s")
    lines += [
        "", "## Separate demoforge.jpg",
        f"- File size: {(folder / 'demoforge.jpg').stat().st_size} bytes",
        f"- Image codec: {poster.get('codec_name', 'not reported')}",
        f"- Dimensions: {poster.get('width', '?')}x{poster.get('height', '?')}",
        "- Source: HyperFrames snapshot, not a video frame extraction", "",
        "## Read-only FFmpeg QA",
        "- Vendored probe.py --json: completed",
        "- Vendored look.py: qa/final-contact-sheet.png",
        f"- Vendored loudness.py: {loudness_note}", "",
        "## DemoForge delivery validator",
        f"- Result: {'PASS' if validation.get('ok') else 'FAIL'}",
        f"- Errors: {len(validation.get('errors', []))}",
    ]
    lines += [f"- {error}" for error in validation.get("errors", [])]
    lines += ["", "## Human-review boundary",
              "- CI verifies HyperFrames checks, snapshots and render completion; metadata, decoding, stream presence/timing, local assets, poster validity and read-only FFmpeg QA.",
              "- Human visual review and listening to each final mix are not simulated or claimed by this report.", ""]
    (folder / "delivery-report.md").write_text("\n".join(lines), encoding="utf-8")


def validate_loudness_measurement(content: str) -> None:
    """Require measured, non-silent audio for an enabled fixture audio layer."""
    if not content.strip():
        raise RuntimeError("Vendored loudness.py returned no measurement.")
    try:
        payload = json.loads(content)
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"Vendored loudness.py returned invalid JSON: {exc}") from exc
    measured = payload.get("measured") if isinstance(payload, dict) else None
    if not isinstance(measured, dict):
        raise RuntimeError("Vendored loudness.py returned no measured audio object.")
    if measured.get("silent"):
        raise RuntimeError("Enabled fixture audio is silent according to loudness.py.")
    value = measured.get("input_i")
    try:
        finite = not isinstance(value, bool) and math.isfinite(float(value))
    except (TypeError, ValueError, OverflowError):
        finite = False
    if not finite:
        raise RuntimeError(f"Vendored loudness.py returned invalid or non-finite integrated loudness: measured.input_i={value!r}.")


def render_variant(root: Path, name: str, duration: float, requested: float,
                   frames: int, no_music: bool, no_sfx: bool, gsap: Path,
                   shared: Path, env: dict[str, str]) -> None:
    folder, project = root / name, root / name / "composition"
    qa, logs = folder / "qa", folder / "qa" / "commands"
    qa.mkdir(parents=True, exist_ok=True)
    flags = (["--no-music"] if no_music else []) + (["--no-sfx"] if no_sfx else [])
    run(["npx", "--yes", f"hyperframes@{HF_VERSION}", "init", str(project), "--non-interactive", "--skip-skills"],
        root, env, logs / "hyperframes-init.log", timeout=900)
    index = project / "index.html"
    if not index.is_file():
        raise RuntimeError("HyperFrames init did not create composition/index.html.")
    assets = project / "assets"
    assets.mkdir(parents=True, exist_ok=True)
    shutil.copy2(gsap, assets / "gsap.min.js")
    write_svg(assets / "signal-orbit.svg")
    if not no_music:
        shutil.copy2(shared / "music-bed.wav", assets / "music-bed.wav")
    if not no_sfx:
        shutil.copy2(shared / "sfx-track.wav", assets / "sfx-track.wav")
    index.write_text(composition_html(duration, no_music, no_sfx), encoding="utf-8")
    brief = write_brief(folder, duration, frames, no_music, no_sfx)

    # All project checks and snapshots run before HyperFrames renders the MP4.
    run(["npx", "--yes", f"hyperframes@{HF_VERSION}", "check", "--snapshots"],
        project, env, logs / "hyperframes-check-snapshots.log", timeout=1500)
    slot = duration/3
    sample_times = sorted({round(.55, 3), round(max(.8, slot-1), 3),
                           round(min(duration-1.5, slot+.9), 3),
                           round(max(slot+1, 2*slot-1), 3),
                           round(min(duration-1, 2*slot+.9), 3),
                           round(duration-.8, 3)})
    sample_times = [value for value in sample_times if 0 < value < duration]
    run(["npx", "--yes", f"hyperframes@{HF_VERSION}", "snapshot",
         "--at", ",".join(f"{value:g}" for value in sample_times)],
        project, env, logs / "hyperframes-snapshot-scenes.log", timeout=900)
    poster_time = round(duration-.8, 3)
    run(["npx", "--yes", f"hyperframes@{HF_VERSION}", "snapshot",
         "--at", f"{poster_time:g}"],
        project, env, logs / "hyperframes-snapshot-poster.log", timeout=600)
    poster_source = find_snapshot(project)
    snapshots = archive_snapshots(project, qa)
    save_poster(poster_source, folder / "demoforge.jpg")

    video = folder / "demoforge.mp4"
    run(["npx", "--yes", f"hyperframes@{HF_VERSION}", "render",
         "--quality", "delivery", "--output", str(video)],
        project, env, logs / "hyperframes-render.log", timeout=3600)
    if not video.is_file() or video.stat().st_size == 0:
        raise RuntimeError("HyperFrames did not create a non-empty demoforge.mp4.")

    # Only read-only diagnostics are run against the final HyperFrames export.
    probe = run([sys.executable, str(FFMPEG / "probe.py"), str(video), "--json"],
                folder, env, logs / "ffmpeg-probe.log", timeout=300)
    try:
        probe_json = json.loads(probe.stdout)
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"Vendored FFmpeg probe returned invalid JSON: {exc}") from exc
    (qa / "ffmpeg-probe.json").write_text(json.dumps(probe_json, indent=2, sort_keys=True)+"\n", encoding="utf-8")
    contact = qa / "final-contact-sheet.png"
    run([sys.executable, str(FFMPEG / "look.py"), str(video), "--tiles", "4x3",
         "--width", "1280", "-o", str(contact)],
        folder, env, logs / "ffmpeg-look.log", timeout=300)
    if not contact.is_file() or contact.stat().st_size == 0:
        raise RuntimeError("Vendored look.py did not create a contact sheet.")
    if no_music and no_sfx:
        loudness_note = "not applicable; both audio layers disabled"
    else:
        measured = run([sys.executable, str(FFMPEG / "loudness.py"), str(video),
                        "--measure-only", "--json"],
                       folder, env, logs / "ffmpeg-loudness.log", timeout=300)
        content = measured.stdout or measured.stderr
        measurement_path = qa / "loudness-measurement.txt"
        measurement_path.write_text(content, encoding="utf-8")
        try:
            validate_loudness_measurement(content)
        except RuntimeError as exc:
            raise RuntimeError(f"{exc}\nMeasurement: {measurement_path}\nLog: {logs / 'ffmpeg-loudness.log'}") from exc
        loudness_note = "measured; see qa/loudness-measurement.txt"

    # The validator requires the report to exist; validate once, then write the
    # measured report and perform a final complete validation.
    (folder / "delivery-report.md").write_text("# Delivery report\n\nDetailed QA follows.\n", encoding="utf-8")
    initial, _ = validate(folder, brief, env, qa, "initial")
    node = run(["node", "--version"], folder, env, logs / "node-version.log", timeout=30).stdout.strip()
    make_report(folder, name, requested, duration, frames, flags, node,
                poster_source, snapshots, initial, loudness_note)
    final, code = validate(folder, brief, env, qa, "final")
    (qa / "validator.json").write_text(json.dumps(final, indent=2, sort_keys=True)+"\n", encoding="utf-8")
    if code or not final.get("ok"):
        raise RuntimeError("DemoForge delivery validation failed:\n" + "\n".join(final.get("errors", [])))
    print(f"PASS HyperFrames render: {name}, {duration:.3f}s, {frames} frames")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--duration", required=True, type=float,
                        help="User-selected duration in seconds; frame-aligned at 30 fps (12–180)")
    parser.add_argument("--output-dir", required=True, type=Path)
    parser.add_argument("--suite", action="store_true",
                        help="Render normal, --no-music, --no-sfx and both disabled")
    parser.add_argument("--no-music", action="store_true")
    parser.add_argument("--no-sfx", action="store_true")
    args = parser.parse_args()
    if not MIN_DURATION <= args.duration <= MAX_DURATION:
        parser.error(f"Duration must be between {MIN_DURATION:g} and {MAX_DURATION:g} seconds.")
    if args.suite and (args.no_music or args.no_sfx):
        parser.error("--suite cannot be combined with individual audio flags.")
    root = args.output_dir.resolve()
    if root.exists() and any(root.iterdir()):
        parser.error(f"Output directory must be fresh and empty: {root}")
    root.mkdir(parents=True, exist_ok=True)
    setup = root / "ci-setup"
    setup.mkdir(parents=True, exist_ok=True)
    try:
        missing = [tool for tool in ("node", "npm", "npx", "ffmpeg", "ffprobe") if not shutil.which(tool)]
        if missing:
            raise RuntimeError("Missing required tools: " + ", ".join(missing))
        if not FFMPEG.is_dir():
            raise RuntimeError(f"Vendored FFmpeg scripts are missing: {FFMPEG}")
        env = os.environ.copy()
        env["DO_NOT_TRACK"] = "1"
        env["HYPERFRAMES_SKIP_SKILLS"] = "1"
        env["CI"] = "true"
        run(["npx", "--yes", f"hyperframes@{HF_VERSION}", "browser", "ensure"],
            root, env, setup / "hyperframes-browser-ensure.log", timeout=1800)
        runtime = setup / "runtime"
        run(["npm", "install", "--prefix", str(runtime), "--no-audit", "--no-fund",
             "--save-exact", f"gsap@{GSAP_VERSION}"],
            root, env, setup / "gsap-install.log", timeout=900)
        gsap = runtime / "node_modules" / "gsap" / "dist" / "gsap.min.js"
        if not gsap.is_file() or gsap.stat().st_size == 0:
            raise RuntimeError("Pinned local GSAP package was not installed.")
        frames = round(args.duration * FPS)
        duration = frames / FPS
        shared = setup / "source-audio"
        if args.suite or not args.no_music:
            make_audio(shared / "music-bed.wav", duration, "music")
        if args.suite or not args.no_sfx:
            make_audio(shared / "sfx-track.wav", duration, "sfx")
        variants = ([("normal", False, False), ("no-music", True, False),
                     ("no-sfx", False, True), ("no-music-no-sfx", True, True)]
                    if args.suite else
                    [("no-music-no-sfx" if args.no_music and args.no_sfx else
                      "no-music" if args.no_music else "no-sfx" if args.no_sfx else "normal",
                      args.no_music, args.no_sfx)])
        passed, failed = [], []
        for name, no_music, no_sfx in variants:
            try:
                render_variant(root, name, duration, args.duration, frames,
                               no_music, no_sfx, gsap, shared, env)
                passed.append(name)
            except Exception as exc:
                failed.append(f"{name}: {exc}")
                path = root / name / "qa" / "failure.txt"
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(str(exc)+"\n", encoding="utf-8")
                print(f"FAIL {name}: {exc}", file=sys.stderr)
        rows = [
            "# DemoForge HyperFrames render artifacts", "",
            f"- User-selected duration: {args.duration:g}s",
            f"- Frame-aligned duration: {duration:.6f}s",
            f"- Canvas: {WIDTH}x{HEIGHT} at {FPS} fps",
            "- Renderer: HyperFrames CLI; FFmpeg is read-only QA only", "",
            "| Variant | Music | SFX | Result |", "|---|---|---|---|",
        ]
        for name, no_music, no_sfx in variants:
            label = "both disabled" if no_music and no_sfx else name
            rows.append(f"| {label} | {'off' if no_music else 'on'} | {'off' if no_sfx else 'on'} | {'PASS' if name in passed else 'FAILED'} |")
        rows += ["", "Each successful variant directory contains demoforge.mp4, demoforge.jpg, delivery-report.md, the HyperFrames composition, snapshots, contact sheet and QA logs.", ""]
        if failed:
            rows += ["## Failures", ""] + [f"- {item}" for item in failed] + [""]
        (root / "README.md").write_text("\n".join(rows), encoding="utf-8")
        if failed:
            return 1
        print(f"All {len(passed)} HyperFrames-rendered variants passed at {duration:.3f}s.")
        return 0
    except Exception as exc:
        (setup / "failure.txt").write_text(str(exc)+"\n", encoding="utf-8")
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
