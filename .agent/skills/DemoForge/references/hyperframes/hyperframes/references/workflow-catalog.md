<!-- Modified by DevForge from heygen-com/hyperframes. -->

# Workflow catalog (moved)

> Historical HyperFrames v0.8.49 reference. For an active DemoForge video, use [DemoForge Steps 1–4](../../../../SKILL.md) and [Step 4 authorization](../../../step-4-deliver.md#preview-and-render-authorization).

Each workflow's input/output/trigger contract now lives in its own route file — one
small read per candidate instead of a whole catalog:

`references/routes/<workflow>.md` — e.g. `routes/product-launch-video.md`,
`routes/general-video.md`, `routes/remotion-to-hyperframes.md`.

The same file carries that route's interview entry (must-haves, conditionals, deferred
asks, run-shape), so confirming a route is exactly one read.
