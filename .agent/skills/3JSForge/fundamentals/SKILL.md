---
name: 3jsforge-fundamentals
description: Use when creating, configuring or debugging native Three.js scenes, cameras, transforms, renderers, resize or render loops.
---

# 3JSForge Fundamentals

## DevForge Orchestration (Mandatory)
- When invoked directly, invoke the `AutoForge` skill first for routing, authorization and verification.
- Within an active AutoForge workflow, do not re-enter AutoForge; continue with this specialist.
- Use `AgentForge` only when AutoForge has selected actual subagent dispatch and the host supports it.

Identify the installed Three.js version, renderer, target browsers, canvas owner and required fallback before selecting APIs. Keep renderer creation, sizing, timing and disposal explicit. Validate a minimal scene, repeated mounting, resizing and failure recovery.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r186 matches the installed package.
