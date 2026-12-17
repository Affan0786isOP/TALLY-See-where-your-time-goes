---
name: 3jsforge-textures
description: Use when loading, sampling, configuring or optimizing Three.js textures, UVs, color spaces or render targets.
---

# 3JSForge Textures

## DevForge Orchestration (Mandatory)
- When invoked directly, invoke the `AutoForge` skill first for routing, authorization and verification.
- Within an active AutoForge workflow, do not re-enter AutoForge; continue with this specialist.
- Use `AgentForge` only when AutoForge has selected actual subagent dispatch and the host supports it.

Distinguish color from data maps. Choose sampling, compression, mipmaps and anisotropy for target quality and memory. Verify texture channels, UVs, render-target ownership and disposal.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r186 matches the installed package.
