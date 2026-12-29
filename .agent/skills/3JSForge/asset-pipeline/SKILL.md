---
name: 3jsforge-asset-pipeline
description: Use when validating, preparing or compressing glTF assets specifically for native Three.js loading and exporting Three.js scenes.
---

# 3JSForge Asset Pipeline

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.

Inspect representative glTF input, record size/quality/loader compatibility, choose reversible optimization settings, and validate resulting assets in the actual Three.js scene. Preserve required animation, materials, UVs, names and geometry. Obtain approval before installing optional gltf-transform tooling.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r188 matches the installed package.

For files produced by a Three.js scene, load [exporters](references/exporters.md) for glTF, meshes and image export.
