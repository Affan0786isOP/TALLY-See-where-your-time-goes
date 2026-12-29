# Performance: common mistakes and related skills

Adapted from [upstream source](https://github.com/cloudai-x/threejs-skills/blob/208aaaf983468db1eb9d110ad3cb53afbd0039eb/skills/threejs-performance/SKILL.md); see [provenance](../../PROVENANCE.md) and [license](../../LICENSE). Target version in source: Three.js r188. Validate against the installed version. Examples may share setup with earlier sections.

## Contents

- Common Mistakes
- See Also

## Common Mistakes

- `function animate() { requestAnimationFrame(animate); renderer.render(scene, camera); }` → `renderer.setAnimationLoop(animate);`: a WebXR session runs only the callback given to setAnimationLoop, through the session's own frame loop, and under WebGPURenderer setAnimationLoop also awaits init() before the first frame.
- `const clock = new THREE.Clock(); const dt = clock.getDelta(); const t = clock.getElapsedTime();` → `const timer = new THREE.Timer(); timer.update(); const dt = timer.getDelta(); const t = timer.getElapsed();`: Clock is deprecated in r183, and getElapsedTime() calls getDelta() internally, so a later getDelta() in the same frame returns about zero.
- `console.log(renderer.info.render.calls); renderer.render(scene, camera);` → `renderer.render(scene, camera); console.log(renderer.info.render.calls);`: the counters reset at the start of render(), so reading before it reports the previous frame.
- `renderer.info.autoReset = false` → `renderer.info.autoReset = false; function animate() { renderer.render(scene, camera); console.log(renderer.info.render.calls); renderer.info.reset(); }`: with autoReset off, nothing clears the counters unless reset() runs once per frame after the last render(), so they accumulate across frames.
- `webgpuRenderer.info.render.calls` → `webgpuRenderer.info.render.drawCalls`: under WebGPURenderer, render.calls counts render passes since the app started, while drawCalls counts this frame's draw calls; WebGLRenderer has no drawCalls, and its render.calls is the per-render() draw count.
- `renderer.compile(scene, camera)` → `await renderer.compileAsync(scene, camera)`: compile() queues the builds and returns, so a render right after it still blocks on unfinished programs, while compileAsync() resolves only once KHR_parallel_shader_compile reports every program complete, where the browser exposes that extension.
- `renderer.shadowMap.type = THREE.PCFSoftShadowMap` → `renderer.shadowMap.type = THREE.PCFShadowMap`: PCFSoftShadowMap is deprecated in r182 and falls back to PCF with a console warning.
- `THREE.Object3D.DEFAULT_MATRIX_AUTO_UPDATE = false` → `scene.traverse((child) => { child.matrixAutoUpdate = false; child.updateMatrix(); })`: the global defaults were deprecated in r188; set matrixAutoUpdate on the objects that never move.
- `const ms = await renderer.resolveTimestampsAsync()` → `gpuTimer.begin(); renderer.render(scene, camera); const timing = await gpuTimer.end();`: resolveTimestampsAsync() and the trackTimestamp option were deprecated in r188 and only log a warning; GPUTimer replaces them.
- `mesh.material.dispose()` → `mesh.material.dispose(); for (const value of Object.values(mesh.material)) if (value?.isTexture) value.dispose();`: material.dispose() releases its shader programs, never the material's textures, so info.memory.textures only drops when each texture.dispose() runs.
- `gltf.scene.dispose()` → `gltf.scene.traverse((child) => { child.geometry?.dispose(); for (const material of [child.material ?? []].flat()) { for (const value of Object.values(material)) if (value?.isTexture) value.dispose(); material.dispose(); } child.dispose(); })`: Object3D.dispose() frees renderer state for that one object only, never its children, geometry, materials or textures.
- `const hits = raycaster.intersectObjects(scene.children, true)` → `raycaster.layers.set(1); const hits = raycaster.intersectObjects(pickables, false);`: the recursive call walks and tests every descendant on every event, while the layers check runs before each object's geometry test and an explicit list never visits the rest of the scene.
- `scene.traverse((child) => (child.frustumCulled = false))` → `geometry.computeBoundingSphere(); // after moving vertices on the CPU`: culling skips whole draw calls through each geometry's bounding sphere, so disabling it scene-wide draws everything every frame.
- `function animate() { mesh.position.add(new THREE.Vector3(0, 0.01, 0)); }` → `const offset = new THREE.Vector3(0, 0.01, 0); function animate() { mesh.position.add(offset); }`: every per-frame allocation becomes garbage that the collector must pause to reclaim, which shows up as periodic frame spikes.
- `const dt = uniform(0); /* fed from the timer each frame */` → `const dt = deltaTime;`: the built-in time and deltaTime nodes are uniforms the renderer already updates on every render, so a hand-fed copy duplicates them and needs its own Timer.

## See Also

- [3jsforge-fundamentals](../../fundamentals/SKILL.md) - renderer construction, the render loop and resize handling around everything measured here.
- [3jsforge-geometry](../../geometry/SKILL.md) - the full instancing, batching, merging and attribute APIs behind the draw-call cuts.
- [3jsforge-materials](../../materials/SKILL.md) - which material settings compile into the shader and force a rebuild.
- [3jsforge-loaders](../../loaders/SKILL.md) - the KTX2, Draco and meshopt loader wiring for the compressed files these levers produce.
- [3jsforge-lighting](../../lighting/SKILL.md) - light types, units and shadow setup whose costs this skill measures.
- [3jsforge-postprocessing](../../postprocessing/SKILL.md) - the composer's own buffers, MSAA and pixel-ratio settings.
- [3jsforge-asset-pipeline](../../asset-pipeline/SKILL.md) - the gltf-transform commands that produce KTX2 textures and compressed, instanced or joined glTF files.
