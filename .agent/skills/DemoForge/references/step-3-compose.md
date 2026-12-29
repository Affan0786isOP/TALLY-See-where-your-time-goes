# Step 3: Direct, design and compose with HyperFrames

This step turns DemoForge's creative treatment into an actual edit. Do not reduce it to placing supplied assets into a safe template. Read `production-craft-standard.md` and make the creative direction visible in every scene, transition, motion choice and sound cue.

## Creative treatment and composition brief

Use `creative-treatment.md` from Step 2 as the editorial north star. If the user supplied a complete storyboard or edit plan, honor its locked sequence and use the treatment to define the visual execution. Do not stop to ask for a plan when the user supplied only a goal and usable material.

Write `output-dir/composition-brief.md` before implementing the HyperFrames composition. Keep it compact and actionable. Include:

- Creative premise and the viewer journey.
- Scene/beat map, source moments, timing and each scene's editorial purpose.
- Visual language: palette, typography, composition, imagery, materials, depth, camera behavior and recurring motifs.
- Transition choreography: what leaves, what enters, the relationship between them, how the transition is built, and how it settles.
- Motion hierarchy, key actions, deliberate holds and any signature visual payoff.
- Sound arc, approved/locked copy, factual boundaries, source mapping, technical profile and QA requirements.

## Design the edit, not a transition list

For each scene boundary, study the actual last settled image of the outgoing scene and the first meaningful image of the incoming scene. Find a visual, spatial, directional, semantic, rhythmic or sonic relationship that can carry the viewer across. Then invent the implementation.

Possible building blocks include masks, camera travel, perspective shifts, 2.5D/3D layers, depth reveals, object and typography morphs, shape matches, UI-to-environment transformations, continuous scrolls, graphic bridges, kinetic type, composited footage, action cuts, split/recompose, parallax and sound-led transitions. This is inspiration, not a catalogue or required set. Combine techniques when the material calls for it; use an uncompromised cut when that is stronger.

Do not repeat the same transition merely because it is convenient. Reuse a motion motif only when it creates intentional continuity or a recognizable visual grammar. Avoid generic wipes, card slides, repeated zooms and stock transition packs as defaults. Every flourish must be motivated by the content and survive full-speed playback.

## HyperFrames implementation

Load existing HyperFrames modules as needed: the [HyperFrames contract](hyperframes/hyperframes/SKILL.md) and its linked format; optional core recipes; animation/keyframes for deterministic, seek-safe motion; creative for visual implementation; audio when mixing; CLI for lint/check/render; registry before hand-building reusable blocks. Keep HyperFrames as the only composition and final-render system.

Implementation principles:
- Make the composition express the treatment's premise; do not let a default scaffold dictate the idea.
- Use source footage and genuine UI when the edit makes factual claims. Create original graphic, typographic, illustrative or spatial elements when they add meaning; clearly distinguish illustrative material from real product evidence.
- Compose for hierarchy, depth, scale, movement and rhythm—not a stack of equal cards. Vary shot scale and visual density intentionally.
- Make transitions bespoke to their neighboring shots, with clean anticipation, handoff and settle. Check both settled scenes and the in-between motion.
- Make motion intentional, deterministic, absolute-time/frame-driven and arbitrary-seek safe. Do not trade reliability for novelty; redesign a fragile idea rather than shipping a broken effect.
- Keep local assets, fonts and fallbacks verified. Preserve original media and exact locked copy.
- Honor `--no-music` and `--no-sfx` as hard opt-outs. Voiceover remains opt-in.

## Production craft gates

Apply [production-craft-standard.md](production-craft-standard.md) during implementation, not only during final review:

- **Editorial craft:** the sequence has a reason to exist, a clear progression and a satisfying payoff; no invented factual claims or unsupported evidence.
- **Originality:** visual choices are specific to the subject and not interchangeable with a generic AI slideshow or a stock promo template.
- **Transitions and continuity:** every boundary is designed from adjacent material; preserve screen direction, spatial anchors, source identity and pacing. Avoid repetitive preset effects.
- **Motion:** make animation absolute-time/frame-driven, deterministic and seek-safe. Preserve establish/action/settle and test transition boundaries and midpoints at arbitrary seeks.
- **Typography:** use project fonts when available, otherwise a licensed local fallback. Preserve locked copy verbatim; maintain hierarchy, contrast, safe margins, clean wrapping and sufficient reading time.
- **Visual evidence:** never fake product states, features, metrics, claims or outcomes. Label conceptual visuals where confusion is possible.
- **Audio:** treat opt-outs as hard boundaries. Balance enabled music/effects/voice, sync effects to visual events and review the final mix.
- **Reliability:** preserve originals, use verified local assets and avoid runtime network dependencies. HyperFrames remains the sole composition and final renderer.

Gate: `npx hyperframes@0.10.63 check --snapshots` passes with zero errors. Inspect overview PNGs and relevant finding crops; command success alone is not visual approval. Fix findings and rerun.

## Audio asset preparation

Read [audio.md](audio.md). Copy the planned music into `<output-dir>/composition/assets/music/` before building the composition.

```bash
mkdir -p <output-dir>/composition/assets/music
cp <skill-dir>/assets/music/<track>.mp3 <output-dir>/composition/assets/music/
```

`<skill-dir>` is this skill's own directory (the directory containing DemoForge's top-level `SKILL.md`).

Hyperframes copies any SFX it selects into the same `assets/` tree after choosing exact files.

For `--real-sfx`, only copy approved recordings whose original item pages and
licences were checked and whose exact trims passed Earshot realness review.
Keep their manifest and credit data in the output directory; Hyperframes still
chooses the final visual sync and clip placement.

For `--real-soundtrack`, do not add music or SFX elements to the Hyperframes
composition. Render the picture without an audio bed. Before the full vendored
Earshot workflow, copy that final video-only render to
`<output-dir>/out/film.mp4` and create `out/cues.json` from the exact
composition timeline constants (cue frames must come from the implemented
animation, not estimated by eye). The upstream real-sound process uses these
working paths for cue extraction and QA. Run the soundtrack workflow against
that exact picture, audit licences, generate credits, and mux its mastered
`out/audio/soundtrack.wav` onto `demoforge.mp4` in Step 4. The
real-sound module's cue list must be computed from the final picture timing.

---

## Voiceover (only when the user explicitly asks)

Voiceover is disabled unless the user explicitly requests it, for example
with `--voice` or "narrate this". Do not offer or enable narration during a
normal `/DemoForge` run.

When voice is disabled, do not write a voiceover script, generate narration,
transcribe audio, duck music, add a voice track, or merge narration into the
video. The normal video export must remain entirely voice-agnostic.

When voice is enabled, use only user-supplied narration or a supplied voiceover file. Do not write narration. Generate audio from the exact approved text through Kokoro:

```bash
npx hyperframes@0.10.63 tts "<narration text or path to script>" \
  --voice af_heart \
  --output <output-dir>/composition/assets/voiceover.wav
```

If the user wants a different Kokoro voice, run `npx hyperframes@0.10.63 tts --list`
to see the available options. The command above is the voice implementation
for this PR and should be used directly.

Wire it into the composition on its own track. Music ducks to 0.12–0.15 for the duration of the voiceover, then returns to its normal level:

```html
<audio id="vo" data-start="2" data-track-index="3" data-volume="1" src="assets/voiceover.wav"></audio>
```

Duck the music with a volume lane. The lane multiplies `data-volume`, so set the music element to `data-volume="1"` and put the actual levels in the lane. Keeping `0.35` there makes the music far too quiet, and no check reports it. For a voice from 2 s to 8 s:

```html
<audio id="bg-music" data-start="0" data-duration="12" data-track-index="10" data-volume="1" src="assets/music/<track>.mp3"
  data-automation='{"version":1,"lanes":[{"target":"volume","points":[{"t":0,"v":0.35},{"t":1.8,"v":0.35},{"t":2,"v":0.13},{"t":8,"v":0.13},{"t":8.3,"v":0.35}]}]}'></audio>
```

`t` counts from the start of the music clip.

Scene durations must flex to match the generated audio — check the WAV duration after generation and adjust `data-duration` values accordingly. Do not hardcode scene lengths when voiceover is present; let the voice set the pace.

---

## Audio-reactive extraction (when music is present)

When music is present and the treatment is not `none`, the composition can react to per-frame audio data. **Delegate the extraction to the Hyperframes audio-reactive workflow** — `/DemoForge` does not ship an extraction script and must not hardcode a path to one.

In the composition step, follow the audio-reactive guidance owned by the `hyperframes-creative` skill (let that skill locate its own files). It owns the data format, the extraction helper (which ships with that skill, not with `/DemoForge`, so don't hardcode a path to it), and the per-frame sampling pattern. Ask Hyperframes to extract the audio data and wire at least one visual element to it.

If extraction is unavailable (no helper, or ffmpeg missing), note it in the brief and skip audio-reactive — do not block the render.

---

## Beat sync (when a cue source is available)

Get a cue source first (see `audio.md` → "Beat and cue sources"): a bundled preset, `analyze_music_cues.py` on any track (needs Python; run via `uv`), or `npx hyperframes@0.10.63 beats` (no Python; needs Hyperframes ≥ 0.6.99). The rich sources (preset / `analyze_music_cues.py`) give two arrays; `hyperframes beats` gives one.

- **`strongCues`** — high-intensity beats (drops, swells, accents). Use for **major moments**: scene transitions, hero reveals, match payoff, logo landing. Lock 1–3 per video. With `hyperframes beats` (no `strongCues`), take the highest-`strength` beats instead.
- **`beats`** — the full beat grid. Use to **snap small sequential events** into the music's pulse: cards arriving one by one, stats popping in, sequenced SFX hits.

### How to implement

**Major moments (strong cues):**
1. Load the cue source: the preset/analysis JSON (`strongCues` + `beats`), or the beat-grid JSON that `hyperframes beats` writes (a plain beat list; see the current hyperframes-cli skill for its location).
2. Pick 1–3 strong timestamps near a planned major visual moment — `strongCues`, or the highest-`strength` beats.
3. Shift the reveal's start time to land within ±0.15s of the cue.
4. Mark it: `// beat-locked: 5.80s`

**Sequential events (beats):**
1. Decide how many sequential items there are (e.g. 3 stats, 4 profile cards).
2. Find the nearest beat to your intended start time for the first item.
3. Use consecutive beats from that point for each subsequent item — snap each within ±0.10s of a beat timestamp.
4. Mark it: `// beat-grid: stat 1 at 12.65s, stat 2 at 13.17s, stat 3 at 13.70s`

**Readable text vs the beat grid:** if the sequential items are text the viewer reads (stat labels, list rows, callouts) and the beats are close (under ~0.6s apart at fast tempos), do not reveal a new line on every beat — it outruns reading (this rushed the bicycles spec rows). Snap to every other beat, or reveal them quickly and hold the full set on screen afterward. Non-text accents (glows, dots, ticks) may still hit every beat. Apply the typography and settled-reading requirements in `production-craft-standard.md`.

This gives you two layers of musicality: the big moments land on the strongest hits, and the small events tick along with the pulse.

Do not force every tween onto a beat — readability and scene pacing come first. If snapping a tween to a beat hurts copy legibility or the product story, use the natural timing instead.

If SFX are enabled, also pass `<skill-dir>/assets/sfx/sfx-analysis.md` as selection guidance. Prefer low high-frequency-risk files for repeated or polished moments. SFX on sequential events should fire at the same timestamp as the visual — the sound and motion land together.

---


## Visual-direction handoff (optional)

If the user supplied a visual concept, treat it as a creative constraint alongside source identity—not as permission to replace the brand. Load [visual-direction/README.md](visual-direction/README.md) only when a relevant existing reference is needed.

Translate the plan into HyperFrames-native composition:
- Build depth with deliberate foreground, subject, and background layers; use spatial hierarchy and negative space to direct attention.
- Use camera language as seek-safe transforms on the appropriate visual wrapper; never animate the timed clip container itself.
- Give each scene a clear visual action and focal point. Motion should reveal, connect, transform, or emphasize information—not decorate every element.
- Use restrained, coherent choreography: establish → act → settle. Preserve adequate settled reading time for all text.
- Keep all motion deterministic and arbitrary-frame seekable under the `hyperframes-core` contract. No wall-clock animation, timers, unseeded randomness, or render-time network dependencies.
- Prefer existing HyperFrames primitives and runtimes. Do not import BangMotion's standalone player, preview/export scripts, custom render loop, or a second rendering engine.

Visual QA supplement: after the normal HyperFrames check and snapshot review, use [story-and-visual-qa.md](visual-direction/story-and-visual-qa.md) to assess composition, motion purpose, rhythm, continuity, and anti-slideshow quality. This supplements—not replaces—`npx hyperframes@0.10.63 check --snapshots` and exported-MP4 review.

## Call Hyperframes

After inspecting the source material and preparing the creative treatment (when needed), factual production brief, composition-brief.md, and enabled audio assets:

1. Load the Hyperframes domain skills (`hyperframes-core`, `hyperframes-animation`, `hyperframes-creative`, `hyperframes-keyframes`, `hyperframes-cli`) to create or update `<output-dir>/composition/`. /DemoForge is its own workflow — do not enter the `hyperframes` entry-point intent interview or route into its generic promo / launch-video workflow.
2. Pass Hyperframes `composition-brief.md`, `production-brief.md`, the creative treatment or supplied storyboard, and the source files it should reference. Honor any approval checkpoint the user requested; otherwise continue with DemoForge's authored direction.
3. Let Hyperframes choose the implementation details.
4. Run Hyperframes check (the single gate before render).
5. Render to `<output-dir>/demoforge.mp4`.

Do not manually copy stale composition snippets from this skill into the output. The point of delegating is to benefit from the latest Hyperframes guidance.

---

## Self-review checklist

Before moving to delivery, verify:

- [ ] `<output-dir>/composition-brief.md` exists.
- [ ] The brief clearly identifies the exact product moments to show.
- [ ] The composition uses the current Hyperframes workflow, not a hardcoded `/DemoForge` template.
- [ ] Every transition is motivated and seek-safe; screen direction, spatial anchors and pacing stay coherent.
- [ ] All typography uses stable local fonts, exact approved copy, readable hierarchy, safe margins and settled reading time.
- [ ] Genuine product evidence is not fabricated or confused with illustration.
- [ ] `--no-music` and `--no-sfx` remove their layers completely; voiceover is never enabled without explicit user intent.
- [ ] Original media remains untouched and every used local asset is verified.
- [ ] Music is used only when requested or consistent with the supplied brief; disabled audio stays disabled.
- [ ] Audio-reactive treatment is used only when it serves the supplied edit; otherwise document that it was unnecessary.
- [ ] Beat alignment is used only when it improves the supplied edit and preserves readability.
- [ ] Sequential events have deliberate timing; they are not forced onto beats when it harms the cut.
- [ ] The composition shows at least one real UI, copy, or visual element from the project.
- [ ] Duration matches the supplied edit or user's target.
- [ ] Hyperframes check passes, or any blocker is documented for the user.


## Editor-grade transition and motion gate

Inspect every scene boundary as a connected edit. Use a motivated match, spatial handoff, action cut, transform, camera continuation, graphic bridge or audio bridge when it serves the supplied material. Avoid default crossfades and unrelated preset transitions. Vary shot scale and visual rhythm, but keep a coherent motion language. Every transition must seek/render correctly at arbitrary timestamps and must not leave stale state, blank frames, or clipped elements. Load existing AnimForge/UIForge specialists and 3JSForge for actual native Three.js scenes only when needed; search the existing skill catalog before considering a missing capability.
