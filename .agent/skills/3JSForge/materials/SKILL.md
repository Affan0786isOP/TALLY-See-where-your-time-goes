---
name: 3jsforge-materials
description: Use when selecting or tuning native Three.js PBR, physical, unlit, toon, line, point or node materials.
---

# 3JSForge Materials

## DevForge Orchestration (Mandatory)
- When invoked directly, invoke the `AutoForge` skill first for routing, authorization and verification.
- Within an active AutoForge workflow, do not re-enter AutoForge; continue with this specialist.
- Use `AgentForge` only when AutoForge has selected actual subagent dispatch and the host supports it.

Choose the least expensive material that meets the visual goal. Verify linear/color maps, lighting, tone mapping and transparency in the target renderer. Avoid recompiles in hot loops; track shared materials and textures.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r186 matches the installed package.
