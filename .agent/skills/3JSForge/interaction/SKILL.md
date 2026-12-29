---
name: 3jsforge-interaction
description: Use when implementing Three.js raycasting, pointer interaction, camera controls, dragging, scroll-linked scenes, labels or WebXR.
---

# 3JSForge Interaction

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.

Map pointer coordinates to the canvas rectangle, use raycasting and controls appropriate to the scene, and manage listener lifecycle. Keep keyboard-accessible DOM equivalents for essential actions. Verify touch, resize, focus, reduced motion and scroll restoration as applicable.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r188 matches the installed package.
For keyboard controls, reduced motion and context recovery, load the [accessible WebGL scene example](../references/accessible-webgl-scene.md).
For scroll/camera work, see [cinematic interaction](../references/cinematic-interaction.md).

Load [labels](references/labels.md) for in-scene annotations or [WebXR](references/webxr.md) for headset input and sessions.
