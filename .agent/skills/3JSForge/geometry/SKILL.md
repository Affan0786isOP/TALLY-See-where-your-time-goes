---
name: 3jsforge-geometry
description: Use when building Three.js geometry, custom vertex buffers, text, points, lines, instancing or batching.
---

# 3JSForge Geometry

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.

Choose indexed/non-indexed geometry and attributes for the actual shader and topology. Check normals, bounds, index types, winding, buffer updates, disposal and target appearance. Measure batching/instancing before adoption.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r188 matches the installed package.
For particle/GPU effects, see [procedural VFX](../references/procedural-vfx.md).
