---
name: 3jsforge-asset-pipeline
description: Use when validating, preparing or compressing glTF assets specifically for native Three.js loading.
---

# 3JSForge Asset Pipeline

## DevForge Orchestration (Mandatory)
- When invoked directly, invoke the `AutoForge` skill first for routing, authorization and verification.
- Within an active AutoForge workflow, do not re-enter AutoForge; continue with this specialist.
- Use `AgentForge` only when AutoForge has selected actual subagent dispatch and the host supports it.

Inspect representative glTF input, record size/quality/loader compatibility, choose reversible optimization settings, and validate resulting assets in the actual Three.js scene. Preserve required animation, materials, UVs, names and geometry. Obtain approval before installing optional gltf-transform tooling.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r186 matches the installed package.
