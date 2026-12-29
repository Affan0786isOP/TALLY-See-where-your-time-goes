---
name: 3jsforge-fundamentals
description: Use when creating, configuring or debugging native Three.js scenes, cameras, transforms, renderers, resize or render loops and scene audio.
---

# 3JSForge Fundamentals

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.

Identify the installed Three.js version, renderer, target browsers, canvas owner and required fallback before selecting APIs. Keep renderer creation, sizing, timing and disposal explicit. Validate a minimal scene, repeated mounting, resizing and failure recovery.

Load [native API and examples](references/native-api.md) for the relevant API, [WebGPU and TSL](references/webgpu-tsl.md) only for a relevant renderer path, and [common mistakes](references/common-mistakes.md) when debugging, porting or reviewing. Read [shared renderer and lifecycle](../references/renderer-lifecycle.md) and [verification](../references/verification.md) as applicable. Do not assume source r188 matches the installed package.

For sound, load [audio](references/audio.md) for playback controls, positional audio and teardown.
