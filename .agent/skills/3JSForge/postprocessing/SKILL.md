---
name: 3jsforge-postprocessing
description: Use when adding Three.js bloom, depth of field, outlines, screen effects or WebGPU postprocessing.
---

# 3JSForge Postprocessing

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.

Choose the renderer-specific effect pipeline, pass order, color management, resolution and disposal. Validate tone mapping exactly once, effect resizing and fallback. Measure fill rate and render-target memory before adding expensive passes.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r188 matches the installed package.
