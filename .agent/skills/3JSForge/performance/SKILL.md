---
name: 3jsforge-performance
description: Use when profiling or optimizing native Three.js frame time, GPU resources, draw calls, memory or shader stalls.
---

# 3JSForge Performance

## DevForge Orchestration (Mandatory)
- When invoked directly, invoke the `AutoForge` skill first for routing, authorization and verification.
- Within an active AutoForge workflow, do not re-enter AutoForge; continue with this specialist.
- Use `AgentForge` only when AutoForge has selected actual subagent dispatch and the host supports it.

Profile representative target devices before optimizing. Separate CPU/GPU cost, frame-time variance, draw calls, fill rate, memory, shader compilation and loading. Use adaptive DPR, demand rendering, culling or instancing only when measured and appropriate. Compare before/after quality and resource plateau; no universal FPS or triangle threshold.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r186 matches the installed package.
For particle/GPU effects, see [procedural VFX](../references/procedural-vfx.md).
