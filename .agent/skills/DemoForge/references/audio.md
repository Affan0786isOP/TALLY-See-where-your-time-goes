# Audio reference

All bundled SFX are CC0 (Kenney.nl, public domain). Music and SFX may be used by default unless the user passes `--no-music`, `--no-sfx`, required assets are missing, or the supplied edit explicitly calls for silence.

`--no-music` and `--no-sfx` are hard opt-outs across planning, asset selection, composition, restoration and rendering. Never add a replacement layer, audio-reactive treatment derived from a disabled music bed, or a fallback sound for a disabled category. A disabled layer must be absent from the final MP4.

Voiceover is opt-in only. Use a supplied voiceover or exact user-approved narration text; do not invent or rewrite narration. When voice is enabled, keep it intelligible, duck music only as needed, and listen to the final mix.

Bias toward a smooth, professional result: one tasteful music bed plus a small number of well-timed SFX usually feels better than silence. Keep effects subordinate to the edit and synchronize them with the visual events they reinforce.

## Real-audio modes (opt-in)

Normal `/DemoForge` runs keep the existing bundled CC0 SFX library, bundled music,
and Hyperframes-native audio placement. Do not install Earshot or make network
requests for a normal run.

### `--real-sfx`: real recordings for effects, existing music path

1. Read `references/earshot/OPENVERSE.md`. Use Openverse's free audio API
   (anonymous requests are sufficient for normal discovery) to find candidates;
   also use the upstream real-sound sourcing guidance for Freesound/Mixkit when
   it improves the result. Openverse is a discovery index, not proof of rights.
2. Open the original provider's item page (`foreign_landing_url` for Openverse)
   and read the exact licence and item restrictions there. Record the item URL,
   title, creator, exact licence/version, download URL, and a ready-to-use
   attribution line in the real-sound manifest. Never mark a licence confirmed
   from Openverse metadata or a search-result snippet alone.
3. Accept only CC0 / public domain or CC BY 2.0–4.0 with attribution. Reject
   NC, ND, SA, Sampling+, personal/editorial/custom, disputed, missing, or
   unknown terms. For CC BY, preserve title, creator, source URL, licence name
   and licence URL, and note that the recording was edited. The vendored audit
   script is the final policy check; do not loosen its allow-list.
4. Use Earshot `rank`, `find`, `describe`, `match`, and `realness` to
   shortlist and verify candidates. Run realness on the exact trim used, not
   only the full multi-take file. A likely-synthesized trim is rejected; an
   uncertain trim needs its evidence and a trim-level re-check recorded.
   Earshot's realness model is acoustic evidence, not proof of provenance or
   licensing: source-page and licence checks remain mandatory.
5. Copy only approved audio into
   `<output-dir>/composition/assets/sfx/` before rendering. Hyperframes owns
   clip placement, timing, track indices and mix in this mode. Keep source
   recordings under `<output-dir>/audio/assets/`, category manifests and
   `audit.json` under `<output-dir>/audio/assets/manifests/`, `CREDITS.md` at
   the output root, and `out/CREDITS_description.txt` for the video description.
   Never commit downloaded third-party audio into DevForge. If no approved
   real recording is available
   for a cue, leave that cue silent and disclose the gap; do not quietly swap in
   a generated effect or an unverified bundled sound.

### `--real-soundtrack`: full real-recording soundtrack

Read `references/earshot/real-sound/SKILL.md` and follow its staged workflow,
including cue extraction, sourcing, per-item licence audit, deterministic mix,
mastering, credits and final Earshot QA. Use its vendored scripts and templates.
Keep source audio in the run's output directory only.

In this mode Hyperframes owns the visual composition and video-only render;
Earshot owns the soundtrack mix. Do not also add Hyperframes music/SFX clips,
or the film will contain duplicate audio. Mux the verified
`out/audio/soundtrack.wav` onto the rendered picture using the vendored
`scripts/mux.mjs` after the audio audit and credits gate. Honour
`--no-music` / `--no-sfx` by omitting those layers in the sound brief.

### Runtime and privacy

Earshot is optional and runs locally on CPU. See
`references/earshot/README.md` for its pinned install and prerequisites.
The normal DemoForge workflow must not install the large PyTorch/Transformers
dependency set. Do not install or invoke Earshot's optional `llm` extra:
it can upload audio to Google for critique. Any such upload requires separate,
explicit user consent for that specific audio and must never happen by default.

---

## Audio-reactive visuals

When music is present, prefer a subtle audio-reactive treatment unless the tone asks for stillness or deadpan restraint. This does not mean beat detection. It means Hyperframes can pre-extract per-frame audio data and use RMS/frequency-band energy to modulate existing visual elements.

Good uses:
- Hero glow or sky warmth breathes slightly with RMS
- Product card, phone, or metric panel gains subtle presence on bass
- Title, quote, or logo gets a soft treble glow on stronger musical moments
- Background depth, vignette, or light layer gently swells with the bed

Avoid:
- Waveform displays, equalizer bars, musical notes, or generic visualizer graphics
- Strobing, heavy pulsing, or text scaling that hurts readability
- Treating audio-reactivity as a substitute for good scene timing
- Claiming exact beat/BPM sync unless a real beat detector is available

Suggested plan notation:
```
Audio-reactive treatment: subtle; use music RMS/bass to make the hero glow and product card presence breathe. No waveform/equalizer visuals.
```

Hyperframes implementation note: follow the audio-reactive guidance owned by the `hyperframes-creative` skill (let that skill locate its own files), to extract per-frame audio data and sample it synchronously inside the composition timeline. The extraction helper ships with that skill — `/DemoForge` does not provide it, so don't hardcode a path to it.

---

## Asset paths

Resolve `<skill-dir>` using [Output directory](../SKILL.md#output-directory). Copy every selected audio file into `<output-dir>/composition/assets/` and use paths relative to the composition directory. Keep licensed copies local so the renderer can work offline.

## SFX library

The shipped CC0 subset is under `assets/sfx/casino/`. Audition the two `card-fan` clips for a spread, the four `card-place` clips for a placement, and the three `card-shove` clips for a movement accent. Copy only the sound you select, for example:

```bash
mkdir -p <output-dir>/composition/assets/sfx/casino
cp <skill-dir>/assets/sfx/casino/card-place-1.ogg <output-dir>/composition/assets/sfx/casino/
```

For other effects, select exact paths from [the pinned inventory](../assets/sfx/source-manifest.json) using `assets/sfx/sfx-analysis.md` for guidance. Restore only the selected files into the run directory and verify their pinned size and blob hash, for example:

```bash
python <skill-dir>/scripts/sync_sfx_assets.py --destination <output-dir>/composition/assets/sfx --only interface/bong_001.ogg
```

Use that command only when that specific clip is wanted after selection. During an offline run, use local verified assets or leave the cue out and record the limitation. Prefer cues with low or medium high-frequency risk for repeated or polished moments. Audition exact trims in context before delivery.

## Tone and sound placement

- Default and playful edits can use a few well-timed cues at a reveal, interaction or payoff.
- Polished, cinematic and deadpan edits need a sparse palette with deliberate space around the primary beat.
- A fast, chaotic edit can layer accents where the picture supports them. Keep room for the important sounds.
- Match the visible gesture and timing, thin out repetitive actions, and keep a coherent palette throughout.

## Timing rules

These rules apply when Hyperframes is implementing the composition and the motion timings are known:

- Align SFX to the **start** of the animation, not the end
- Entry pop: 0.0–0.1s before the element's first visible frame
- Transition: at the transition start time
- Success ding: at the moment the metric/stat is fully visible
- For staggered elements: usually accent the first, final, or strongest beat; only score every item when that rhythm is intentional and still feels clean

Composition notation:
```
Scene 2 — Reveal — 3s
  "Horse Tinder" scales in at 0.3s  →  SFX: casino/card-place-1.ogg at 0.2s
  Tagline fades up at 0.8s          →  (no SFX, let the reveal carry)
  Transition at 3.0s                →  SFX: casino/card-shove-1.ogg at 2.9s
```

---

## Music

The five bundled tracks by Sascha Ende carry [CC BY 4.0 attribution](../assets/music/README.md#license). Include the selected track and actual edits in the delivery credits.

### Available tracks

All tracks are "Happy Beats / Business Moves" by ende.app. Upbeat, clean, corporate-adjacent. Good across multiple tones.

| Filename | Duration | Character | Best for |
|---|---|---|---|
| `happy-beats-business-moves-vol-1-by-ende-dot-app.mp3` | 2:44 | Full upbeat track, most energetic | `default`, `app-store` |
| `happy-beats-business-moves-vol-9-by-ende-dot-app.mp3` | 1:54 | Mid-energy, slightly more laid-back | `default`, `yc-parody` |
| `happy-beats-business-moves-vol-10-by-ende-dot-app.mp3` | 1:00 | Compact loop, punchy | `default`, `chaotic` |
| `happy-beats-business-moves-vol-11-by-ende-dot-app.mp3` | 1:28 | Warm and business-y | `yc-parody`, `app-store` |
| `happy-beats-business-moves-vol-12-by-ende-dot-app.mp3` | 1:58 | Steady and clean | `polished`, `cinematic` |

For `deadpan` tone: prefer vol-12 at very low volume (0.12-0.18). Skip music only if the plan explicitly chooses silence.

### In a composition

After copying files (see Asset paths above), reference them with relative paths from `composition/`:

```html
<audio id="bg-music" data-start="0" data-duration="[total]" data-track-index="10" data-volume="0.35" src="assets/music/happy-beats-business-moves-vol-1-by-ende-dot-app.mp3"></audio>
```

Volume: 0.3-0.4 for normal music beds. Use 0.12-0.22 for deadpan or very restrained parody. Never above 0.5. SFX at 0.55-0.85, with softer values for polished/deadpan.

If the music file doesn't exist, skip it and notify the user after rendering.

### Beat and cue sources

Beat sync needs a cue source. Three are available — use the richest one the environment supports. Beat sync now works on **any** track, not just bundled ones. The two any-track methods (2 and 3) have orthogonal requirements — option 2 needs Python, option 3 needs a recent Hyperframes — so when one is unavailable the other usually covers it.

1. **Bundled track → precomputed preset (richest, instant, no deps).** The bundled tracks ship with cue metadata. Read the matching markdown summary, and pass the JSON path in `composition-brief.md`:

```text
<skill-dir>/assets/music/cues/<track-stem>.music-cues.md
<skill-dir>/assets/music/cues/<track-stem>.music-cues.json
```

2. **Any track → extended analysis (richest for custom tracks; needs Python, any Hyperframes version).** For a custom track — or to refresh a bundled one — run `analyze_music_cues.py` on the audio file. It produces the same rich cue JSON/Markdown for any track. Run it via `uv`, which auto-provisions the deps (`librosa`, `numpy`, `scipy`, `soundfile`) from `<skill-dir>/scripts/pyproject.toml` — no manual `pip install` needed:

```bash
uv run --project <skill-dir>/scripts \
  python <skill-dir>/scripts/analyze_music_cues.py <track>.mp3 \
  --output-json <output-dir>/composition/assets/music/cues/<stem>.music-cues.json \
  --output-md  <output-dir>/composition/assets/music/cues/<stem>.music-cues.md
```

This is the fallback when `hyperframes beats` (option 3) is unavailable — e.g. an older pinned Hyperframes. If neither `uv` nor the Python deps are available, use option 3 instead.

3. **Any track → `hyperframes beats` (simple, no Python; needs Hyperframes ≥ 0.6.99).** After the music is wired into the composition, run:

```bash
npx hyperframes@0.10.63 beats <output-dir>/composition
```

It writes a per-track beat file: a beat grid with per-beat timing and a normalized `strength` (0-1), but no separate `strongCues` array — so derive "strong" beats by taking the highest-`strength` ones. (See the current hyperframes-cli `beats` guidance for the exact output path.) `beats` was added in Hyperframes 0.6.99; on an older pinned install it won't exist — fall back to option 2 (the script), or to the `unavailable` note below.

The preset and `analyze_music_cues.py` share the rich schema:

- `duration`, `tempo`
- `beats`: beat-grid points with `time` and normalized `intensity`
- `strongCues`: highest-value landing moments with `time`, `intensity`, and `kind` (`strong_beat` / `onset_peak`)
- `scoring`: feature and normalization metadata

`hyperframes beats` is the simpler floor: a plain beat grid with a per-beat strength, no strong-cue array.

Planning rules (apply to whichever source you have):

- Use cue metadata to bias timing, not control it.
- Major reveals may move toward strong cues within about `±0.15s`.
- Smaller entrances may align to nearby beat points within about `±0.10s`.
- Use 1-3 strong cue locks per 15-25s video.
- Ignore cues when they harm copy readability, scene pacing, or the product story.
- For deadpan or restraint-heavy tones, cues should be rare, quiet, or saved for the final logo.

Cue/beat metadata is not a substitute for Hyperframes audio-reactive visuals: it helps with beat/swell timing; audio-reactive data helps subtle visual properties breathe with the music.

If no source is available (no preset, no Python deps, and `hyperframes beats` not run), write:

```text
Music cue guidance: unavailable; continue without beat/cue sync.
```

### Adding SFX elements

Put the music bed on a low track and give each overlapping SFX its own ascending track-index (e.g. music at 10, SFX from 11 up). Never share a track-index between overlapping audio.

```html
<audio id="sfx-1" data-start="0.2" data-duration="1" data-track-index="11" data-volume="0.80" src="assets/sfx/casino/card-place-1.ogg"></audio>
```

Wire each `<audio>` clip per the current hyperframes Data Attributes + Video/Audio contract (`data-track-index`, `data-volume`, `data-start`, `data-duration`). DemoForge specifies the volume policy above and the track-allocation convention; Hyperframes owns the clip schema.
