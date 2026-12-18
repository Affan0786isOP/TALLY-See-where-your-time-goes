# Geometry: common mistakes and related skills

Adapted from [upstream source](https://github.com/cloudai-x/threejs-skills/blob/0e181866f095b5f06d005133876e926515390d95/skills/threejs-geometry/SKILL.md); see [provenance](../../PROVENANCE.md) and [license](../../LICENSE). Target version in source: Three.js r186. Validate against the installed version. Examples may share setup with earlier sections.

## Contents

- Common Mistakes
- See Also

## Common Mistakes

- `BufferGeometryUtils.computeTangents(geometry)` → `geometry.computeTangents()`: BufferGeometryUtils exports no computeTangents; the core method needs an index plus position, normal and uv attributes.
- `new THREE.BufferAttribute(new Uint8Array(rgbBytes), 3)` → `new THREE.BufferAttribute(new Uint8Array(rgbBytes), 3, true)`: unnormalized bytes reach the shader as 0.0 to 255.0 and the colors blow out.
- `geometry.copy(new THREE.BoxGeometry(1, 1, 1));` → `geometry.copy(new THREE.BoxGeometry(1, 1, 1)); geometry.instanceCount = count;`: InstancedBufferGeometry.copy() overwrites instanceCount with the source's undefined, and WebGLRenderer then draws no instances.
- `batchedMesh.addGeometry(boxGeometry)` → `batchedMesh.addInstance(batchedMesh.addGeometry(boxGeometry))`: a geometry added to a BatchedMesh renders only through an instance created with addInstance (required since r166).
- `new THREE.LineLoop(geometry, material)` → `new THREE.Line(new THREE.BufferGeometry().setFromPoints([...linePoints, linePoints[0]]), material)`: WebGPURenderer does not support LineLoop; it logs an error and skips the object, so repeat the first point to close a Line.
- `import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js"` → `import { TextGeometry } from "three/addons/geometries/TextGeometry.js"`: the examples/jsm specifier does not resolve under the documented import maps, which map three/addons/ but not three/examples/.
- `capsule.parameters.length` → `capsule.parameters.height`: the CapsuleGeometry parameter was renamed from `length` to `height` in r176, and a fifth parameter `heightSegments` was added.
- `{ font: font, size: 1, height: 0.2 }` → `{ font: font, size: 1, depth: 0.2 }`: the TextGeometry extrusion option was renamed from `height` to `depth` in r163; an old height is ignored and the text extrudes the default 50 units.
- `new THREE.Points(cloud, new THREE.PointsMaterial({ size: 10 }))` → `new THREE.Sprite(new THREE.PointsNodeMaterial({ positionNode: instancedBufferAttribute(attr) }))`: the WebGPU backend draws Points at one pixel whatever the size, so larger points need the instanced Sprite form.
- `new THREE.ShaderMaterial({ vertexShader: offsetVertexShader })` → `material.positionNode = positionLocal.add(instancedBufferAttribute(offsetAttribute))`: WebGPURenderer has no node version of ShaderMaterial; it logs that the material is not compatible and falls back to a plain NodeMaterial, so per-instance data there is a TSL node.
- `material.positionNode = positionGeometry.add(offset)` → `material.positionNode = positionLocal.add(offset)`: positionLocal already carries skinning, morph targets, batching and instancing; positionGeometry is the raw attribute.
- `mesh.morphTargetInfluences[0] = 0.5` → `mesh.updateMorphTargets(); mesh.morphTargetInfluences[0] = 0.5;`: influences exist only for morph attributes the mesh saw at construction, so refresh them after adding targets to an existing mesh.
- `gltf.scene.dispose()` → `gltf.scene.traverse((child) => { child.geometry?.dispose(); for (const material of [child.material ?? []].flat()) { for (const value of Object.values(material)) if (value?.isTexture) value.dispose(); material.dispose(); } child.dispose(); })`: Object3D.dispose() frees renderer state for that one object only; it does not visit children or dispose geometries, materials or textures.
- `new THREE.BoxBufferGeometry(1, 1, 1)` → `new THREE.BoxGeometry(1, 1, 1)`: the `*BufferGeometry` aliases of the built-in shapes no longer exist; every built-in geometry is already a BufferGeometry.
- `BufferGeometryUtils.mergeBufferGeometries([geo1, geo2])` → `BufferGeometryUtils.mergeGeometries([geo1, geo2])`: the old name is not exported, so the call throws a TypeError.
- `geometry.setAttribute("uv2", geometry.attributes.uv)` → `material.aoMap = aoTexture;`: an aoMap reads `uv` (channel 0) by default; only a separate baked unwrap goes in `uv1`, with `aoTexture.channel = 1`.
- `new THREE.LineBasicMaterial({ linewidth: 4 })` → `new Line2(new LineGeometry().setPositions(xyzArray), new LineMaterial({ linewidth: 4 }))`: WebGL and WebGPU draw line primitives one pixel wide whatever linewidth says; Line2, LineGeometry and LineMaterial from three/addons/lines/ draw thick lines on WebGLRenderer, and under WebGPURenderer the Line2 from three/addons/lines/webgpu/Line2.js takes a Line2NodeMaterial from three/webgpu.

## See Also

- [3jsforge-fundamentals](../../fundamentals/SKILL.md) - scene setup, the render loop, Object3D transforms and disposal.
- [3jsforge-materials](../../materials/SKILL.md) - material types and settings for the meshes built here.
- [3jsforge-shaders](../../shaders/SKILL.md) - ShaderMaterial vertex and fragment code for WebGLRenderer.
- [3jsforge-animation](../../animation/SKILL.md) - animating morph target influences and transforms over time.
- [3jsforge-loaders](../../loaders/SKILL.md) - glTF and other formats that bring their own geometry.
- [3jsforge-performance](../../performance/SKILL.md) - choosing between merging, instancing, batching and LOD by measured draw calls.
