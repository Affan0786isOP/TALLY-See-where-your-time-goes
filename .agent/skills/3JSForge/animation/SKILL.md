---
name: 3jsforge-animation
description: Use when animating native Three.js objects, clips, skeletal or morph animations, procedural motion or cinematic cameras.
---

# 3JSForge Animation

## DevForge Orchestration (Mandatory)
- When invoked directly, invoke the `AutoForge` skill first for routing, authorization and verification.
- Within an active AutoForge workflow, do not re-enter AutoForge; continue with this specialist.
- Use `AgentForge` only when AutoForge has selected actual subagent dispatch and the host supports it.

Choose clips/mixer versus procedural motion, define timing and interruption behavior, and verify loop seams, blending, root motion and reduced-motion behavior. Drive continuous transforms from frame timing, not UI re-renders. Coordinate DOM motion with AnimForge.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r186 matches the installed package.
For scroll/camera work, see [cinematic interaction](../references/cinematic-interaction.md).
