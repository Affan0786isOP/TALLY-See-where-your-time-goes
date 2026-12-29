---
name: 3jsforge-shaders
description: Use when authoring or debugging Three.js GLSL shaders, TSL node materials, vertex displacement or GPU effects.
---

# 3JSForge Shaders

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.

Select GLSL for WebGL or TSL/node materials for supported WebGPU paths; do not assume cross-backend compatibility. Check color output, precision, coordinates, variants and resource ownership. Compile and render on the actual target backend, profile before optimizing.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r188 matches the installed package.
For particle/GPU effects, see [procedural VFX](../references/procedural-vfx.md).
