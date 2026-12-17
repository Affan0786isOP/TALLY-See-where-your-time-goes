# Space, camera, and choreography

Treat these as three separate decisions. A good-looking style alone does not create a directed scene.

## Space and staging
Choose the simplest spatial model that communicates the idea:
- Flat: one visual plane; ideal for typography, UI, and precise diagrams.
- Layered: foreground, subject, and background planes create hierarchy and controlled overlap.
- Isometric: a stable angled view clarifies relationships between parts of a system.
- Volumetric: objects occupy a shared 3D space; reserve for concepts that benefit from depth or a physical camera.
- Miniature/stage: a contained world makes a process or product feel tangible.

Give each scene a focal subject, a supporting layer, and enough negative space for the message. Avoid depth for its own sake.

## Camera language
Use a small vocabulary with a reason for each move:
- Locked frame: confidence, clarity, precision, or deadpan timing.
- Push/pull: emphasize a reveal or establish scale.
- Pan/track: follow an object or connect two meaningful locations.
- Orbit: reveal the form or relationship of a genuinely spatial subject.
- Tilt: reveal vertical hierarchy or move attention between levels.
- Whip/rapid reframe: transfer energy between beats; use sparingly and preserve orientation.
- Parallax: separate depth layers and create controlled dimensionality.

Do not move the camera and every object simultaneously. Pick one dominant source of movement per beat. If camera motion makes text harder to read, hold the camera or move the text independently.

## Choreography: establish → act → settle
For each meaningful action, define:
1. Establish: what is visible and where attention starts.
2. Action: what enters, exits, transforms, connects, reacts, or gets selected.
3. Settle: the final readable state and the information the viewer should retain.

Useful choreography patterns:
- Reveal an object, then reveal its label.
- Show cause before effect; do not animate the result before the action that explains it.
- Assemble a system from meaningful parts, not arbitrary flying fragments.
- Move related elements together; separate unrelated elements in time or space.
- Use one clear transition motif across scenes when it reinforces continuity.
- Let a visual resolve and hold before introducing the next major idea.

## HyperFrames translation
These are creative intentions, not implementation recipes. Implement with the current HyperFrames core and animation modules:
- Keep the framework's single paused, seek-safe timeline and deterministic frame behavior.
- Animate visual wrappers and inner elements, not the timed clip container.
- Prefer precomputed layout values and supported transform properties; do not measure layout during tween execution.
- Avoid wall-clock time, timers, unseeded randomness, render-time network requests, or non-seekable loops.
- Do not import another player, renderer, preview page, or export pipeline.

When a direction requires genuine 3D, particles, or a complex effect, first check whether an existing HyperFrames-supported runtime or registry primitive is appropriate. Complexity must earn its place.
