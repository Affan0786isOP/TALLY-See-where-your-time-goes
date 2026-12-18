---
name: 3jsforge-lighting
description: Use when setting up Three.js lights, shadows, HDR environments, probes or cinematic lighting.
---

# 3JSForge Lighting

## DevForge Orchestration (Mandatory)
- When invoked directly, invoke the `AutoForge` skill first for routing, authorization and verification.
- Within an active AutoForge workflow, do not re-enter AutoForge; continue with this specialist.
- Use `AgentForge` only when AutoForge has selected actual subagent dispatch and the host supports it.

Establish the intended light, exposure and shadow quality in a representative scene. Verify physical units and environment color management for the installed version. Profile shadow maps, lights and reflections; avoid universal budgets.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r186 matches the installed package.
