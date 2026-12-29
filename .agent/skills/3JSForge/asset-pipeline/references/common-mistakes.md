# Asset Pipeline: common mistakes and related skills

Adapted from [upstream source](https://github.com/cloudai-x/threejs-skills/blob/208aaaf983468db1eb9d110ad3cb53afbd0039eb/skills/threejs-asset-pipeline/SKILL.md); see [provenance](../../PROVENANCE.md) and [license](../../LICENSE). Target version in source: Three.js r188. Validate against the installed version. Examples may share setup with earlier sections.

## Contents

- Common Mistakes
- See Also

## Common Mistakes

Check [the CLI version and installation approval](native-api.md) before running the corrected commands.

- `import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"` → `import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"`: the three/examples/jsm specifier does not resolve under the import map three.js documents.
- `npx @gltf-transform/cli@4.5.1 optimize model.glb out.glb --compress ktx2` → `npx @gltf-transform/cli@4.5.1 optimize model.glb out.glb --compress draco --texture-compress ktx2`: texture codecs belong to `--texture-compress`; `--compress` takes draco, meshopt or quantize.
- `npx @gltf-transform/cli@4.5.1 draco model.glb a.glb && npx @gltf-transform/cli@4.5.1 webp a.glb out.glb --quality 80` → `npx @gltf-transform/cli@4.5.1 webp model.glb a.glb --quality 80 && npx @gltf-transform/cli@4.5.1 draco a.glb out.glb`: every command except `draco`, `meshopt` and `optimize` decodes Draco and meshopt geometry when it reads a file and writes it uncompressed, so geometry compression runs last.
- `new GLTFLoader().loadAsync("draco.glb")` → `new GLTFLoader().setDRACOLoader(new DRACOLoader()).loadAsync("draco.glb")`: loading a KHR_draco_mesh_compression file without a DRACOLoader throws "No DRACOLoader instance provided".
- `new GLTFLoader().loadAsync("meshopt.glb")` → `new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("meshopt.glb")`: an EXT_meshopt_compression file throws "setMeshoptDecoder must be called before loading compressed files".
- `new GLTFLoader().loadAsync("ktx2.glb")` → `new GLTFLoader().setKTX2Loader(new KTX2Loader().detectSupport(renderer)).loadAsync("ktx2.glb")`: a KHR_texture_basisu file throws "setKTX2Loader must be called before loading KTX2 textures".
- `setKTX2Loader(new KTX2Loader())` → `setKTX2Loader(new KTX2Loader().detectSupport(renderer))`: a KTX2Loader that never ran detectSupport throws "Missing initialization with `.detectSupport( renderer )`".
- `dracoLoader.setDecoderPath(cdnPathFromAnotherRelease)` → `new GLTFLoader().setDRACOLoader(new DRACOLoader())`: the Draco decoder loads from the three package by default, and a path pinned to a different release mismatches the loader.
- `dracoLoader.setDecoderConfig({ type: "js" })` → `new DRACOLoader()`: setDecoderConfig is deprecated in r185; without it DRACOLoader uses the WASM decoder wherever WebAssembly exists.
- `ktx2Loader.detectSupportAsync(renderer)` → `await renderer.init(); ktx2Loader.detectSupport(renderer);`: detectSupportAsync is deprecated in r181; call detectSupport once the renderer is initialized.
- `npx @gltf-transform/cli@4.5.1 dequantize model.glb out.glb` → `npx @gltf-transform/cli@4.5.1 quantize model.glb out.glb`: GLTFLoader reads KHR_mesh_quantization attributes with no runtime setup, so dequantize only when your own code needs float vertex data in model units: quantized attributes hold normalized integers, and quantized positions are scaled back by their node's transform.

## See Also

- [3jsforge-loaders](../../loaders/SKILL.md) - the runtime side: loading progress, caching, cloning skinned models and disposal of what the pipeline produces.
- [Exporters](../../asset-pipeline/references/exporters.md) - producing the glTF from a three.js scene in the browser.
- [3jsforge-performance](../../performance/SKILL.md) - measuring what the pipeline bought: draw calls, GPU memory and renderer.info.
