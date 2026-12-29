---
name: 3jsforge-loaders
description: Use when loading or managing Three.js assets, glTF/GLB, textures, compression decoders, loading errors or cleanup.
---

# 3JSForge Loaders

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.

Check asset format and version-compatible loaders. Configure only required decoders and paths, handle progress/errors and stale async loads, and explicitly track ownership of cloned/shared assets. Test with representative compressed and uncompressed inputs.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r188 matches the installed package.
