---
name: 3jsforge
description: Use when designing, implementing, debugging or optimizing native Three.js browser scenes, WebGL/WebGPU rendering, shaders and TSL, procedural geometry, asset loading, 3D animation, interaction or prepare and export glTF assets. Includes WebXR, scene labels and spatial audio.
---

# 3JSForge

## Optional creative direction

CreativeForge may inform open scene concepts, visual treatment or art direction. 3JSForge retains native Three.js, renderer, asset, interaction and measured performance ownership; do not activate it for engineering-only tasks.

**Direct invocation** — route through `AutoForge` once for approval and verification. In an active workflow, do not re-enter AutoForge. Use `AgentForge` only for authorized, supported delegation.

Own native Three.js only: the installed `three` package and official addons, in JS/TS. WebGL and WebGPU/TSL are renderer paths, not separate engines. Do not add React Three Fiber, Drei, gltfjsx, Unity, Unreal, Blender, Godot, Spline, CAD or standalone DCC/game-engine workflows. An existing React or other UI host may mount native Three.js without adopting a scene abstraction. Optional glTF preparation tools require authorization.

## Route by task

| Task | Specialist |
|---|---|
| Fundamentals | [fundamentals](fundamentals/SKILL.md) |
| Geometry | [geometry](geometry/SKILL.md) |
| Materials | [materials](materials/SKILL.md) |
| Lighting | [lighting](lighting/SKILL.md) |
| Textures | [textures](textures/SKILL.md) |
| Animation | [animation](animation/SKILL.md) |
| Loaders | [loaders](loaders/SKILL.md) |
| Shaders | [shaders](shaders/SKILL.md) |
| Postprocessing, including TSL bloom, outlines and ambient occlusion | [postprocessing](postprocessing/SKILL.md) |
| Interaction | [interaction](interaction/SKILL.md) |
| Performance | [performance](performance/SKILL.md) |
| glTF preparation and compression | [asset-pipeline](asset-pipeline/SKILL.md) |

Load only the relevant specialist and selected references. Use [renderer and lifecycle](references/renderer-lifecycle.md) for shared version, ownership and fallback rules; [verification](references/verification.md) for target checks and evidence. See [version compatibility](references/version-compatibility.md) for r186 through r188. For immersive websites use [cinematic interaction](references/cinematic-interaction.md) with animation/interaction, and [procedural VFX](references/procedural-vfx.md) with geometry/shaders when relevant.

## Boundaries

AutoForge owns lifecycle and approvals. UIForge owns general UI/UX, AnimForge owns DOM/product motion, DemoForge owns composition/delivery and QualityForge owns independent audit. Route only actual Three.js work here, including scenes within those products. Do not route standalone Blender, Unity, R3F or generic UI requests here. Do not install tools, change renderer or upgrade packages without authorization. Verify installed versions, target hardware, renderer and measured constraints; numerical budgets are project-specific.

Upstream examples are pinned reference material, not an automatic upgrade requirement. See [provenance](PROVENANCE.md) and [license](LICENSE).
