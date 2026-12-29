# Three.js r186 through r188 compatibility

Read the project's lockfile before copying imports and choose the renderer the project already uses. The examples target `three@0.188.0`. Keep the renderer, addons, and any self-hosted decoder files on the same Three.js revision. An installation, package upgrade or renderer change requires authorization.

| Feature | r186 | r187 and r188 |
|---|---|---|
| Custom WebGPU light node | Register through `renderer.library.addLight(NodeClass, LightClass)` | Call `LightClass.registerNode(NodeClass)` before rendering |
| Physical-material iridescence thickness | Set `iridescenceThicknessRange` | Set `iridescenceThicknessMinimum` and `iridescenceThicknessMaximum` |
| WebGPU ArrayCamera culling | Visibility uses the union of sub-camera frusta | Set `perCameraFrustumCulled` to opt into culling per sub-camera |
| ClusteredLighting | Point lights | Point and spot lights |
| BatchedMesh on WebGPU | Budget for individual draws | Consecutive instances with the same geometry can merge in r188. Check sorting, geometry grouping and actual draw counts |
| WebGPU output dithering | Check the installed renderer before setting it | Set `renderer.dithering` on r188+ |
| WebGPU timing | Check the installed renderer's timestamp API and hardware support | On r188+, use `GPUTimer` and handle unavailable timing |

For MikkTSpace, use the module and geometry utility from the same release, await `MikkTSpace.ready`, and account for conversion to non-indexed geometry.

## Post-processing

WebGL projects on r186/r187 can still use the [legacy SSAO example](https://github.com/mrdoob/three.js/blob/r187/examples/webgl_postprocessing_ssao.html) with their installed revision's EffectComposer and passes. In r188, `SSAOPass`, `SAOPass`, `GTAOPass` and `SSRPass` were removed. Use a baked `aoMap` with native WebGL, or use the WebGPU `ao()`/`ssao()` recipes when WebGPU is the chosen renderer.

Third-party `postprocessing@6.39.6` declares `three >= 0.168.0 < 0.188.0`. Check the exact peer ranges of any approved `postprocessing` or `n8ao` integration before adding it.

See the [Three.js migration guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide) for release-specific changes and the [upstream source record](../PROVENANCE.md) for the imported examples.
