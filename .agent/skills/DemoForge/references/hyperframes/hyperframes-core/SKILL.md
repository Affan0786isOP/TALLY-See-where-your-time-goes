---
name: hyperframes-core
description: Optional HyperFrames composition and editing recipes for DemoForge, including scene patterns, cuts, retiming and media.
---

<!-- Modified by DevForge from heygen-com/hyperframes. -->

# HyperFrames Core

Use the [HyperFrames composition contract](../hyperframes/SKILL.md) and [format reference](../hyperframes/references/format.md) for v0.10.63. These optional recipes cover specific implementation work. [DemoForge Step 4](../../step-4-deliver.md) governs preview and render.

## References

| File                                    | Read it to…                                                                                               |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `references/minimal-composition.md`     | start from the smallest renderable composition skeleton                                                   |
| `references/composition-patterns.md`    | choose monolithic vs modular; structure a modular `index.html`; pick a sub-comp archetype                 |
| `references/data-attributes.md`         | look up any `data-*` (root / clip / sub-comp host / legacy aliases); use `class="clip"`                   |
| `references/tracks-and-clips.md`        | understand what `data-track-index` does (and does not) control, z-index, time a clip relative to another  |
| `references/creator-editing-recipes.md` | copy truthful cut/trim/reorder/retime/freeze/camera/mask/crossfade/audio editing recipes and their limits |
| `references/sub-compositions.md`        | wire a sub-composition (host attrs, `<template>`, per-instance vars) and animate inside it                |
| `references/variables-and-media.md`     | declare variables; place `<video>`/`<audio>`, set volume, trim                                            |
| `references/determinism-rules.md`       | build a seekable timeline; determinism bans; layout / text fit                                            |
| `references/full-screen-motion.md`      | author full-frame motion with shared backgrounds                                                          |
| `references/tailwind.md`                | work in a Tailwind v4 project (`init --tailwind`; runtime contract differs from Studio's v3)              |

For animation runtime specifics (GSAP API, Lottie, Three.js, etc.) go to `hyperframes-animation` → `adapters/<runtime>.md`.

## Editing and troubleshooting

- Inspect the existing structure before making a targeted change. Match the project IDs, cut points and asset wiring. Use the editing recipes to preserve later clips when retiming one beat.
- Preserve user edits and keep existing component identifiers stable. `data-hidden` reversibly disables an item in both preview and render.
- Review GPU mode and timing in the renderer summary. On Linux, screenshot capture with software GPU can be substantially slower than BeginFrame.
- For layered shader transitions or HDR, put scene fills on full-bleed children. The layered compositor can clear the root background.

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.