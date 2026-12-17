# Step 2: Develop the creative treatment and prepare inputs

This step turns the user's goal and inspected source material into a deliberate edit. DemoForge is expected to do the creative thinking; a supplied storyboard or shot list is useful input, not a prerequisite.

## Creative decision pass

1. Resolve the actual objective, audience, platform, duration and non-negotiable constraints from the user's message and project context. Infer sensible defaults when they are not stated.
2. Review the source inventory and inspection evidence. Identify the most compelling real moments, the story they can support, visual motifs, material limitations and opportunities for original motion or compositing.
3. Explore materially different creative directions internally when the project allows it. They must differ in premise, structure or visual language—not merely color or transition choice. Compare them for relevance, clarity, originality, source fit and feasibility.
4. Select the strongest direction. Do not ask the user to choose between routine creative alternatives. Ask only when a real ambiguity affects factual meaning, brand/legal constraints, rights, consent, essential material or an irreversible decision.
5. Build a concise `creative-treatment.md` for any edit with meaningful creative freedom. It is a working production decision, not a user approval form.

## Creative treatment

Include only what the project needs:

- **Premise:** the central idea or visual thesis that makes this edit specific to its subject.
- **Viewer journey:** the opening question/promise, progression, reveal and payoff. Do not force a three-act structure when another rhythm fits better.
- **Beat/scene map:** each scene's role, selected source material, what the viewer sees, what changes, and the intended duration/pacing.
- **Art direction:** visual language, palette, typography, composition, layering/depth, camera language, graphic motifs and how the identity stays coherent.
- **Transition choreography:** for every meaningful boundary, describe the outgoing visual, incoming visual, connecting idea, custom motion/mask/transform/cut, timing and settled result. Design from the two shots—not from a preset list. A clean cut is better than an unmotivated effect.
- **Motion system:** the key visual actions, hierarchy, establish/action/settle, deliberate stillness and any signature moment.
- **Sound arc:** music energy, intentional SFX, sync moments, silence and mix intent within the enabled/disabled layers.
- **Asset plan and constraints:** genuine evidence to use, original graphics/illustrations to create, local fonts/assets, locked copy/facts, licensing and any assumptions.

A simple edit may use a compact treatment or go directly to composition. Do not create paperwork for its own sake. If the user supplied a complete storyboard or explicit edit plan, preserve its locked sequence and use creative autonomy in execution details unless they authorize structural changes.

## Source media preflight

1. Inventory supplied media and project files. Record filenames, duration, frame size/rate, audio streams, orientation, codecs and integrity issues.
2. Preserve original assets. Put prepared/transcoded copies in the run's media folder and record their source mapping.
3. Record exact copy, claims, required shots, sequence constraints, output profile, audio flags, permissions and licensing.
4. Resolve missing fonts, broken links, unsupported codecs, missing media and technical blockers. Ask only when a missing input cannot be reasonably inferred or worked around.
5. Do not force a 15–25-second format. Use the user's target or a duration that serves the story; justify any inferred duration in the treatment.

## Factual production brief

Always create `production-brief.md` as the factual input/output manifest—not as a substitute for the creative treatment. Include the user's goal or supplied brief and its location, plus the creative treatment when created; source media and prepared copies; required/locked text and assets; technical constraints, permissions/licensing and unresolved blockers; and machine-readable delivery fields.

```markdown
## Format: landscape — 1920x1080
## Duration: 18s
## Frame rate: 30/1
## Frame count: 540
## Audio mode: music=enabled; sfx=enabled; voiceover=disabled
## Audio profile: codec=aac; sample_rate=48000; channels=2
## Required asset: composition/assets/music/selected-track.mp3
## Required asset: composition/assets/fonts/project-font.woff2
```

Frame rate uses a rational value such as `30/1` or `30000/1001`. Frame count is the exact expected decoded video-frame count; keep it and duration consistent. Record all three audio flags. When all layers are disabled, omit Audio profile. When any layer is enabled, declare the final mixed-track codec, sample rate and channel count. Include every required local asset, including dynamically referenced code assets and fonts.

Do not put invented product claims in the brief. Creative narrative and illustrative concepts belong in `creative-treatment.md`; verified facts and delivery constraints belong here. If the user supplied exact copy or a locked sequence, identify it as locked.

## Gate

Before composition, confirm the creative treatment (when needed) is coherent and source-specific, facts and locked copy are protected, required assets are available or explicitly marked unavailable, originals are preserved, and output specifications are understood. Do not wait for a user approval unless they asked for one or a genuine decision must be resolved.
