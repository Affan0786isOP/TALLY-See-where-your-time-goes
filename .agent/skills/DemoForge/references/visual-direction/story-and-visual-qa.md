# Story-to-visual direction and QA

## Narration and image should cooperate
A visual beat should add evidence, context, emotion, or a useful metaphor—not merely repeat the spoken sentence. For each narration line or key on-screen claim, decide whether the image should:
- Demonstrate the claim with real product behavior or a specific UI moment.
- Explain a relationship or process that is difficult to show literally.
- Contrast the expected state with the actual result.
- Humanize an abstract capability through a grounded metaphor.
- Pause and let a strong image or line land without extra motion.

Prefer source-traceable visuals. Label conceptual illustrations as illustrative when there is any risk they could be mistaken for captured product behavior. Never invent features, metrics, users, or outcomes.

## Storyboard shot notes
For each scene, keep the DemoForge treatment and storyboard structure and add only what is useful:
- Subject and focal point.
- Framing / spatial arrangement.
- Intended action or transformation.
- Camera behavior, if any.
- What must remain still or readable.
- Transition relationship to the next scene.

Do not turn every scene into a complex shot. One clear action per scene is usually stronger than a stack of unrelated effects.

## Visual QA checklist
Use this after the existing HyperFrames automated check and snapshot review. It is a human craft pass, not a substitute for technical validation.

### Composition and style
- [ ] The visual concept supports the product and feels coherent across scenes.
- [ ] The source brand remains recognizable; colors, type, and product UI are not arbitrarily redesigned.
- [ ] Each frame has a clear focal point, useful hierarchy, and intentional negative space.
- [ ] Depth, texture, lighting, and decoration serve meaning rather than fill empty space.
- [ ] Important content remains legible at the final output size and aspect ratio.

### Motion and camera
- [ ] Every major movement reveals, connects, transforms, or emphasizes something.
- [ ] Camera movement has a clear motivation and does not compete with object motion.
- [ ] Motion has a readable establish/action/settle shape; no accidental perpetual motion.
- [ ] Transitions preserve spatial or narrative continuity where appropriate.
- [ ] Text gets its planned settled reading time; beat sync never outruns comprehension.

### Typography and text

- [ ] Correct project fonts/weights load from local, available assets; fallback is deliberate and licensed.
- [ ] User-supplied copy remains verbatim; no invented claims, labels, metrics, or CTA text appears.
- [ ] Hierarchy, line breaks, line height, tracking and alignment remain consistent across scenes.
- [ ] Text stays inside platform/output safe areas with no clipping, overlap, truncation or collision.
- [ ] Contrast and small-size legibility pass at the final resolution.
- [ ] Every required line receives enough settled screen time to be read.

### Audio and mix

- [ ] `--no-music` and `--no-sfx` are hard opt-outs; no disabled or substitute layer is present.
- [ ] Voiceover appears only when explicitly requested and uses supplied/approved text.
- [ ] Enabled music supports rather than competes with voice/product sounds; ducking is deliberate.
- [ ] SFX are sparse, purposeful, licensed and synchronized to their visual events.
- [ ] The complete final mix has been listened to for intelligibility, balance, clipping, silence and sync—or unavailable listening is disclosed.

### Story and rhythm
- [ ] The opening earns attention with a product-specific hook.
- [ ] Visuals add evidence or meaning rather than simply restating narration.
- [ ] The sequence has variation in scale, composition, and energy without feeling random.
- [ ] There are deliberate quiet moments; not every element animates.
- [ ] The ending resolves the story and gives the viewer a clean final image.

### Technical and export
- [ ] HyperFrames check and snapshot review pass; deterministic arbitrary-frame seeking is preserved.
- [ ] No black/blank frames, clipping, overlap, flicker, unintended jumps, or missing media.
- [ ] Review representative frames from the exported MP4, not only the source composition.
- [ ] Final audio and sync are reviewed when available; disclose unavailable listening.

If a scene feels like a slideshow, first improve the relationship between elements: show an action, transformation, spatial connection, or purposeful camera move. Do not simply add more transitions or random motion.


## Editor-grade continuity and anti-template pass
- [ ] The edit has a clear creative thesis and purposeful story progression; DemoForge authored missing creative direction instead of treating its absence as a blocker.
- [ ] The video has a specific visual language rather than a generic AI preset or repeated card/fade pattern.
- [ ] Transitions connect adjacent scenes through motion, shape, action, space, or sound rather than acting as decorative interruptions.
- [ ] There is purposeful variation in shot scale, composition, pace, and stillness.
- [ ] Visual language, scene composition, pacing and transition choreography are specific to the source—not interchangeable template choices.
- [ ] A memorable visual moment or signature device was considered; any restraint is an intentional editorial choice.
- [ ] Creative invention remains truthful: no fake features, UI states, metrics, users, testimonials or outcomes.
- [ ] Every transition was inspected in the exported file at its boundary and settles cleanly.
- [ ] No poster frame was baked into frame zero; the final video was not needlessly re-encoded after QA.
