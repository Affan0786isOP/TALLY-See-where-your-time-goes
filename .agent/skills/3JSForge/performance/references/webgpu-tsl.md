# Performance: WebGPU and TSL

Adapted from [upstream source](https://github.com/cloudai-x/threejs-skills/blob/208aaaf983468db1eb9d110ad3cb53afbd0039eb/skills/threejs-performance/SKILL.md); see [provenance](../../PROVENANCE.md) and [license](../../LICENSE). Target version in source: Three.js r188. Validate against the installed version. Examples may share setup with earlier sections.

## WebGPU and TSL

```javascript
import * as THREE from "three/webgpu";
const renderer = new THREE.WebGPURenderer({ antialias: true });
await renderer.init(); // before any other use of the renderer
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111111); // the WebGPU canvas is transparent by default
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 4, 18);
function animate() {
  renderer.render(scene, camera);
  // autoReset clears per-frame counters at each loop tick; render.calls counts render passes since the app started
  console.log(`${renderer.info.render.drawCalls} draw calls, ${renderer.info.memory.total} bytes of GPU memory`);
}
renderer.setAnimationLoop(animate);
```

Compute moves particle work off the CPU: no per-particle loop, no buffer re-upload per frame, one dispatch updates every particle:

```javascript
import * as THREE from "three/webgpu";
import { Fn, cos, hash, instanceIndex, instancedArray, sin, time, TWO_PI, vec3 } from "three/tsl";
const count = 100000;
const positionBuffer = instancedArray(count, "vec3"); // a storage buffer living on the GPU
const simulate = Fn(() => {
  const rand = hash(instanceIndex);
  const angle = rand.mul(TWO_PI).add(time); // time updates itself every frame
  positionBuffer.element(instanceIndex).assign(vec3(cos(angle).mul(8), sin(rand.mul(97).add(time.mul(2))).mul(2).add(2), sin(angle).mul(8)));
});
const simulateCompute = simulate().compute(count); // one compute thread per particle
const material = new THREE.SpriteNodeMaterial();
material.positionNode = positionBuffer.toAttribute(); // the material reads the storage buffer directly
material.colorNode = vec3(1, 0.7, 0.3);
const particles = new THREE.Sprite(material);
particles.count = count; // the sprite draws once per buffer element
particles.frustumCulled = false; // culling tests one small sphere at the sprite origin, not the particles
scene.add(particles);
function animate() {
  renderer.compute(simulateCompute); // GPU updates the buffer, then the draw reads it
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);
```

- The WebGPU counters have their own names: `info.render.drawCalls` per frame, `info.render.calls` (render passes: each `render()` and internal ones such as the output pass) and `info.calls` (render and compute calls) cumulative since the app started, `info.compute.frameCalls` per frame, and `info.memory.total` — a byte estimate over vertex, index and storage buffers, textures, uniform buffers and programs (`memory.texturesSize`, `memory.attributesSize` and the other `*Size` fields hold the parts). Compressed textures count at their compressed size, mip levels included, so the saving from KTX2 is visible there.
- On r188+ with timer-query support, `THREE.GPUTimer` measures GPU milliseconds: `const gpuTimer = new THREE.GPUTimer(renderer);` once, then `gpuTimer.begin(); renderer.render(scene, camera); const timing = await gpuTimer.end();`. Read `timing.delta`; `timing` is null where the GPU offers no timer queries.
- `lod.transition = true` crossfades LOD levels instead of popping. The third argument of `addLevel(object, distance, hysteresis)` becomes the width of the blend (0.2 = the last 20% before `distance`), both levels draw inside it, and every level's node material needs `material.maskNode = lodDither();` (from `three/tsl`) to share the pixels.
- The second block's loop replaces the first block's `animate`; `renderer.compute()` submits directly because `await renderer.init()` has already run.
