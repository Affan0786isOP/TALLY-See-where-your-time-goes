# Earshot reference modules for DemoForge

This folder vendors the agent-facing Earshot skills and the supporting
real-sound scripts/templates so `DemoForge` can use them as reference modules
without registering additional top-level skills.

## Upstream provenance

- Repository: https://github.com/Leonxlnx/earshot
- Pinned release: `v1.0.0`
- Release commit: `7a7f7c5c70d4a763a1eca4b3666af7c77e313f97`
- Upstream licence: MIT; see [LICENSE](LICENSE).
- The vendored skills, references, templates and scripts are from that pinned
  release. The runtime package is installed separately, outside DevForge.

## What is included

- `earshot/SKILL.md`: agent guidance for sound descriptions, matching,
  ranking, trim discovery, realness checks, mix timelines and critique.
- `earshot/synthesis.md`: optional generation recipes for explicitly requested synthesized effects.
- `real-sound/SKILL.md`: the complete licensed-recording soundtrack workflow.
- `real-sound/references/`, `templates/`, and `scripts/`: the upstream
  process, policy, manifest formats, deterministic mixer, QA, mastering,
  credits and mux tooling.
- `docs/launch-video-sound.md`: the upstream seven-film launch-sound profile.
- [OPENVERSE.md](OPENVERSE.md): DemoForge's Openverse discovery and verification
  adapter.

These are reference modules owned by `DemoForge`; do not expose either imported
`SKILL.md` as an additional top-level skill.

## Optional runtime setup

The default `DemoForge` workflow does not need Earshot. Only install this runtime
when the user requests `--real-sfx` or `--real-soundtrack`.

Prerequisites: Git, [uv](https://docs.astral.sh/uv/), Python 3.12, FFmpeg
(`ffmpeg` and `ffprobe` on PATH); Node.js is required for the final mux
script. For a soundtrack whose music is tempo-stretched, the FFmpeg build must
also expose the `rubberband` audio filter (FFmpeg must be built with
`--enable-librubberband`). Check with `ffmpeg -hide_banner -filters` and look
for `rubberband`; when it is unavailable, do not attempt tempo stretching—set
the design's music `stretch` to `none` or select a compatible FFmpeg build.
Earshot declares Python >=3.10 and core dependencies including scientific audio packages. The `listen` extra adds CPU PyTorch and Transformers, and `images` adds the image-report tooling. The vendored real-sound scripts also require pyloudnorm. This is a substantial optional install, not a
dependency of DevForge itself.

Clone the exact release outside the project repository and create its venv:

```bash
mkdir -p "$HOME/.cache/devforge"
git clone --depth 1 --branch v1.0.0 https://github.com/Leonxlnx/earshot.git "$HOME/.cache/devforge/earshot"
uv sync --project "$HOME/.cache/devforge/earshot" --python 3.12 --extra listen --extra images
uv pip install --python "$HOME/.cache/devforge/earshot/.venv/bin/python" pyloudnorm
"$HOME/.cache/devforge/earshot/.venv/bin/python" -m earshot doctor
```

Set `{{PY}}` in the upstream real-sound instructions to:

- macOS/Linux: `$HOME/.cache/devforge/earshot/.venv/bin/python`
- Windows PowerShell:
  `$env:USERPROFILE\.cache\devforge\earshot\.venv\Scripts\python.exe`

Use the same interpreter for every bundled Python script and every
`python -m earshot` command. Keep the checkout and venv outside DevForge so
large model/dependency files are not committed. Run `earshot doctor` before a
real-audio session. Model-backed checks may have a substantial first-run
download and warm-up; group checks in one process. Use the optional MCP server only after explicit authorization for that setup.

The upstream `mcp` extra is needed only when configuring Earshot as an MCP
server. The `llm` extra is deliberately excluded: its optional critique sends
audio to Google Gemini. Keep the LLM extra disabled and project audio local.

The setup instructions above and the on-demand link in `earshot/SKILL.md` are locally adapted to
match this rule: they use the pinned `uv sync` runtime setup and mention
`[mcp]` only for an explicit MCP configuration. The vendored
`real-sound/scripts/audit.py` and `credits.py` are also locally adapted:
the audit requires complete CC BY credit fields, and the generator completes each missing attribution field independently and supports HyperFrames mix credits. The other vendored real-sound scripts were checked against the
pinned upstream release and match their upstream Git blob SHAs.

## Updating the integration

Do not silently float to upstream `main`. A version update must re-audit the
release notes, Python dependencies, licence policy, scripts, templates and
references, then update the pinned tag/commit and this provenance record
together.
