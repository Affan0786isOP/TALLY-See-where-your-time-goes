---
name: 3jsforge-animation
description: Use when animating native Three.js objects, clips, skeletal or morph animations, procedural motion or cinematic cameras.
---

# 3JSForge Animation

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.

Choose clips/mixer versus procedural motion, define timing and interruption behavior, and verify loop seams, blending, root motion and reduced-motion behavior. Drive continuous transforms from frame timing, not UI re-renders. Coordinate DOM motion with AnimForge.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r188 matches the installed package.
For scroll/camera work, see [cinematic interaction](../references/cinematic-interaction.md).
