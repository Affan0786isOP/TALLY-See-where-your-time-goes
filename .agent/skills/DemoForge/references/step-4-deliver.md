# Step 4: Validate, render, and deliver

## Validate

```bash
cd <output-dir>/composition
npx hyperframes check   # DemoForge's single pre-render gate — fix every error it reports
```

Fix all errors. `check` is DemoForge's single pre-render gate — run it and fix everything it reports, including WCAG contrast failures (they gate as errors, not warnings). Each contrast finding carries a suggested compliant color, so apply it or adjust within the palette family and re-run `check` — most fixes need no screenshot. There is no per-element contrast escape hatch for real text; the only bypass is `check --no-contrast`, which skips the entire WCAG pass (all-or-nothing), not a way to accept one borderline element. For exact contrast thresholds, layout escape hatches, and reporting details, follow the current hyperframes-cli `check` guidance. `check`'s layout pass backstops the "keep all text readable" creative law — fix any reported overflow.

Capture and inspect visual evidence before rendering:

```bash
npx hyperframes check --snapshots
```

Inspect the generated overview PNGs and the crops for relevant findings. The automated gate and human visual inspection are separate requirements: a passing report does not prove the composition looks right. Fix defects and rerun the check. Use `npx hyperframes snapshot` only when you need additional or targeted key frames.

Inspect the contrast coverage in the JSON report as well as the pass/fail status. If visible DOM text is present but the report shows `0/0 text checks` or zero audited elements, contrast is unverified. Inspect sampled frames and skipped elements; if unsupported `oklch()` colors prevent analysis, convert only the affected colors to equivalent sRGB `hex` or `rgb()` values, verify the palette visually, and rerun. Do not use `--no-contrast` to bypass this requirement.

## Preview

```bash
npx hyperframes preview
```

Tell the user the preview is running and give them the localhost URL. Invite them to check it before rendering.

When the production gates pass, render the final output; do not make the user manually operate an editor or approve routine rendering.

## Render

```bash
npx hyperframes render --output ../demoforge.mp4
```

This outputs to `<output-dir>/demoforge.mp4` (one level up from the composition directory).

For a faster iteration render:
```bash
npx hyperframes render --quality draft --output ../demoforge.mp4
```

For final delivery:
```bash
npx hyperframes render --quality high --output ../demoforge.mp4
```

## Optional FFmpeg technical QA

When source media needs a specific preparation operation or the final export needs independent technical inspection, read references/ffmpeg/SKILL.md and only the upstream section it routes to. Use it for source-media copies and read-only export probe/contact-sheet/loudness measurement. HyperFrames remains the sole composition and final-render engine. Do not use FFmpeg to edit or re-encode the finished MP4; fix the composition/mix and rerender. The final MP4 remains read-only except the separately documented Earshot audio mux workflow.

## Automated delivery check

After rendering and creating a separate poster (if required) and delivery-report.md, run:

```bash
python <skill-dir>/scripts/validate_run.py --plan <output-dir>/production-brief.md --output-dir <output-dir> --require-rendered
python -m unittest discover -s <skill-dir>/scripts -p 'test_validate_run.py'
```

The validator requires the brief's dimensions, duration, frame rate, exact frame count, audio mode and—when any audio is enabled—final audio codec/sample-rate/channel profile. It checks exactly one H.264 video stream in an MP4 container, requested dimensions/frame rate/frame count/duration, stream/container timing, audio presence or absence and A/V stream start/end alignment, a separately decodable JPEG poster with matching dimensions, required/local asset references, and the absence of alternative root-level video deliverables. It fully decodes the exported MP4 and poster. Both FFprobe and FFmpeg are mandatory for production delivery; missing tools are failures, not skipped passes. List dynamic/runtime assets as `## Required asset: <path-relative-to-output-dir>` in the factual production brief.

The MP4 contains a final mixed audio stream, so metadata validation can verify whether audio is present or absent and validate its codec/profile/timing. It cannot infer which individual source layers (music, SFX or voiceover) were mixed into that one stream; verify those flags in the composition/project and the final listening pass. Do not fabricate a plan just to satisfy the validator.

Fast deterministic checks:

```bash
python -m unittest discover -s <skill-dir>/scripts -p 'test_validate_run.py' -v
python -m unittest discover -s <skill-dir>/scripts -p 'test_render_helpers.py' -v
```

Real encoded-media validator tests generate disposable H.264/AAC MP4 and JPEG files, then run the validator against actual FFprobe and FFmpeg binaries:

```bash
python -m unittest discover -s <skill-dir>/scripts -p 'test_*integration.py' -v
```

Those fixtures exercise real media parsing/decoding, but do not replace a HyperFrames-rendered production fixture and visual review.

## Final exported-video QA

After the final MP4 is rendered, inspect the **exported file**, not just the live composition or preview.

- Extract and inspect representative frames: the opening hook, each key product reveal, transitions where defects are likely, and the settled ending. Use `ffmpeg`/the available media tools to sample frames; increase sampling around any suspicious moment.
- Check for clipping, overlap, unreadable or truncated typography, missing/black media, flicker, unintended blank frames, incorrect crop/aspect ratio, and timing that differs from the supplied approved edit material.
- When audio is present, listen to the final rendered mix. Check voice intelligibility, music/SFX balance, clipping/distortion, unintended silence, and audio/video sync. Use measurements as supporting evidence, not as a substitute for listening.
- If playback/listening is unavailable, state that explicitly; do not claim the audio was heard or fully QA'd.
- Fix defects in the composition/mix, rerender, and repeat the affected checks. Do not patch only the extracted QA frames.

- Verify typography at the final output size: project font/fallback loaded, supplied copy preserved, no clipping/overlap/truncation, platform-safe margins, readable contrast and adequate settled reading time.
- Review continuity across the full sequence: screen direction, spatial anchors, source identity, shot scale and pace. Inspect the boundary and settled frame of every transition.
- Confirm motion works from cold start and arbitrary frame seeks; no history-dependent, wall-clock, blank, stale, or flickering states remain.
- Confirm audio flags were honored exactly. When audio is enabled, listen to the complete export for intelligibility, music/SFX balance, clipping, unwanted silence and sync; state explicitly when listening was unavailable.
- Confirm all used media/fonts are local and verified and that source files were not modified.
- Record a concise QA result in the delivery notes: inspected timestamps/frames, audio check status, defects fixed, and any limitation.

Only after the exported MP4 passes this review should you choose a separate poster frame. Do not bake the poster into frame zero or re-encode the video solely for thumbnail control.

## Real SFX publication audit (only `--real-sfx` without `--real-soundtrack`)

Hyperframes places the chosen real recordings, but the licence and credit gate
is still required. Keep every downloaded source file and its manifest entry
under `audio/assets/`; the composition may use copies under
`composition/assets/sfx/`. Create `out/qa/mix_report.json` with a
`files_used` array containing only the original `audio/assets/...` paths
whose copies were actually used by the composition. Do not list candidates
that were auditioned but not used:

```json
{
  "files_used": [
    "audio/assets/ui/fs-1234_trackpad-click.ogg",
    "audio/assets/impacts/mk-5678_soft-impact.wav"
  ]
}
```

Replace the example paths with the real manifest `file` paths.

**Seed the licence audit before running `audit.py`.** The script does not open
provider pages or verify rights itself. It reads any existing
`audio/assets/manifests/audit.json`, preserves the human auditor's fields,
and recomputes the file/licence checks. Before the command below, open the
original `page_url` for every file in `files_used`, inspect the exact
item-level licence and restrictions, and create `audit.json` as a JSON list
with one record per used manifest `id`. Each record must include:

```json
[
  {
    "id": "<exact-manifest-id>",
    "licence_seen": "Original provider item page <URL>: exact licence wording '<text>' (read YYYY-MM-DD); page creator '<creator>', title '<title>'",
    "licence_confirmed": true,
    "agent_notes": []
  }
]
```

Use the exact Earshot manifest `id` (not an invented identifier), exact page
wording, and the real date checked. Set `licence_confirmed` to `true` only
after reading that page during this run. For missing, contradictory, or
disallowed terms, do not confirm the item: reject it or correct the manifest
and record the issue. Because `audit.py --out` also reads the existing output
file as its evidence input, this pre-populated file is merged into the
computed audit. If the script reports any blocker, fix the source manifest or
the evidence and rerun it before generating credits.

Then run from `<output-dir>/` using the Earshot interpreter configured in
`references/earshot/README.md`:

```bash
{{PY}} -I <skill-dir>/references/earshot/real-sound/scripts/audit.py \
  --root . \
  --report out/qa/mix_report.json \
  --manifests audio/assets/manifests \
  --out audio/assets/manifests/audit.json

{{PY}} -I <skill-dir>/references/earshot/real-sound/scripts/credits.py \
  --root . \
  --report out/qa/mix_report.json \
  --manifests audio/assets/manifests \
  --audit audio/assets/manifests/audit.json \
  --out CREDITS.md \
  --desc out/CREDITS_description.txt
```

**Review the generated credits before publishing.** In this `--real-sfx`-only
path, Hyperframes places and mixes the effects; no Earshot sound-design file
is passed to `credits.py`. Without `--design`, upstream `credits.py` uses a
generic processing description that can claim equalisation or panning even
when the composition did not apply them. Correct that sentence in both
`CREDITS.md` and `out/CREDITS_description.txt` so it describes only the edits
actually evidenced by the composition (for example, trimming, synchronising
to picture, layering, or level adjustment). Do not claim EQ, panning,
mastering, or other processing unless it happened. Keep every CC BY credit
complete: title, creator, original item-page URL, exact licence name and
licence URL, plus a statement that the recording was modified. Preserve any
additional credit wording required by the creator.

The Earshot report in this mode lists only the external SFX; it does not know
about the Hyperframes music track. When music is enabled, add the exact
selected bundled track's credit to both `CREDITS.md` and
`out/CREDITS_description.txt`, using
`<skill-dir>/assets/music/README.md`. Include the selected volume/title,
Sascha Ende, the ende.app source URL, the CC BY 4.0 licence URL, and the
actual edits made to the track. Do not add this credit when `--no-music` is
set. If a non-bundled music source was used, add its own verified credit
instead; never reuse the bundled-track credit for a different source.

In the generated `CREDITS.md`, replace the generic sentence
`Nothing in the soundtrack is synthesized` with the narrower factual
statement `The listed sound effects are real recordings.` This avoids
overclaiming when optional generated narration or other audio is present.

Also replace the generic `## Tools` paragraph from `credits.py`:
`Edited, mixed and mastered with the real-sound skill (mix.py, master.py)...`
That statement is false in this mode because Hyperframes, not Earshot's
`mix.py` / `master.py`, places and mixes the real SFX. Credit only tools
actually used: identify Earshot for discovery/analysis/licence audit and
Hyperframes for composition/mix; mention FFmpeg only if actually used for
audio processing. Do not claim the real-sound mixer or mastering pipeline ran.

Both commands must exit 0. The licence auditor must have read and recorded
the original item-page licence for every used file; do not set
`licence_confirmed` for pages that were not personally checked in this run.
Keep `CREDITS.md`, `out/CREDITS_description.txt`, the per-category
manifests and `audit.json` with the delivered output. Never publish while a
used asset is blocked, missing or unconfirmed.

## Real soundtrack finalization (only `--real-soundtrack`)

Before selecting the poster frame, complete the Earshot gates from
`references/earshot/real-sound/SKILL.md`: the used-asset licence audit must
exit 0, credits must be generated from the confirmed audit, and the final mix
must pass the module's QA/master gates. The upstream workflow writes its
mastered mix to `out/audio/soundtrack.wav`. The video-only render must have
been copied to `out/film.mp4` before cue extraction (Step 3).

Then mux that soundtrack onto `demoforge.mp4` (run from `<output-dir>/`):

```bash
node <skill-dir>/references/earshot/real-sound/scripts/mux.mjs \
  --root . \
  --video demoforge.mp4 \
  --audio out/audio/soundtrack.wav \
  --out demoforge.mp4 \
  --keep-old out/superseded/demoforge-video-only.mp4
```

Run `earshot critique demoforge.mp4` on the muxed result and resolve critical /
major findings. The mux script stream-copies the video and verifies that both
streams exist. Only after this gate should you extract a separate poster image. Never bake it into frame zero. Keep `CREDITS.md` and `out/CREDITS_description.txt` in the output
directory for the user's publication workflow. Never claim licence-clean
delivery while any used asset is unconfirmed or blocked.

## Pick the poster frame

The poster is a separate still used by video embeds or platforms that accept thumbnails. Choose a settled, fully rendered moment—not a fade, transition, or half-animated frame.

Choose a settled frame that represents the supplied edit, at a timestamp confirmed by inspecting the rendered video. Extract it using the available media tool or FFmpeg reference. Keep the image separate from the MP4.

```bash
# use the timestamp of your strongest settled beat, e.g. 3.2s
ffmpeg -ss 3.2 -i ../demoforge.mp4 -frames:v 1 -q:v 2 ../demoforge.jpg
```

Aim for a frame that's postable on its own (the "show the thing" law — any frozen frame should be shareable). If the pulled frame lands on a transition or mid-animation, nudge the timestamp a few tenths of a second and re-extract.

### Keep the poster separate

The poster is a separate JPEG for platforms or embeds that accept a thumbnail. Keep demoforge.jpg alongside the MP4 and reference it through the destination's poster/thumbnail setting. Do not replace frame zero, mux the poster into the MP4, or re-encode the final video solely to control thumbnails. This preserves the original render's frames, duration and audio.

## Write the delivery report

Write delivery-report.md with factual production evidence: output codec/container, dimensions, frame rate and duration; source and prepared media; HyperFrames checks; inspected timestamps and transition boundaries; audio/listening status; defects fixed; used-asset licences/credits; and checks not performed. Never claim an unperformed check. Do not generate social captions unless separately requested.

## Final output structure

Keep the browser evidence used by the video in `<output-dir>/evidence/`, including screenshots, recordings, any successful HyperFrames capture project and `evidence-index.md`. Do not delete evidence after composition; it is the provenance for the product footage and supports future revisions.

After this step, `<output-dir>/` should contain:

```
<output-dir>/
  demoforge.mp4                — the rendered video
  demoforge.jpg                — the poster (best frame, for <video poster>)
  production-brief.md         — factual input/output manifest
  creative-treatment.md       — authored creative direction, when needed
  composition-brief.md    — the Hyperframes handoff brief
  delivery-report.md       — factual QA and delivery evidence
  composition/            — the Hyperframes project
    index.html
    ...
```

## Telling the user

After everything is done, tell the user:
- Where the video is (`<output-dir>/demoforge.mp4`)
- Where the delivery report is
- A concise summary of delivered formats and actual QA status
- Optionally: offer to re-roll a scene, change tone, or try a different angle


## Production quality standard

Apply production-craft-standard.md. Final delivery requires technical metadata validation, exported-file visual inspection, transition-boundary checks, and audio review when audio is present. Use existing FFmpeg/Media-use references for independent media checks and HyperFrames/AnimForge references for robust motion and transitions.
