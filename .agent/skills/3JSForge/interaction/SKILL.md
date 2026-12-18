---
name: 3jsforge-interaction
description: Use when implementing Three.js raycasting, pointer interaction, camera controls, dragging or scroll-linked scenes.
---

# 3JSForge Interaction

## DevForge Orchestration (Mandatory)
- When invoked directly, invoke the `AutoForge` skill first for routing, authorization and verification.
- Within an active AutoForge workflow, do not re-enter AutoForge; continue with this specialist.
- Use `AgentForge` only when AutoForge has selected actual subagent dispatch and the host supports it.

Map pointer coordinates to the canvas rectangle, use raycasting and controls appropriate to the scene, and manage listener lifecycle. Keep keyboard-accessible DOM equivalents for essential actions. Verify touch, resize, focus, reduced motion and scroll restoration as applicable.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r186 matches the installed package.
For scroll/camera work, see [cinematic interaction](../references/cinematic-interaction.md).
