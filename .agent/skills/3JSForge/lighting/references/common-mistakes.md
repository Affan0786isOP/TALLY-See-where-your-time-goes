# Lighting: common mistakes and related skills

Adapted from [upstream source](https://github.com/cloudai-x/threejs-skills/blob/208aaaf983468db1eb9d110ad3cb53afbd0039eb/skills/threejs-lighting/SKILL.md); see [provenance](../../PROVENANCE.md) and [license](../../LICENSE). Target version in source: Three.js r188. Validate against the installed version. Examples may share setup with earlier sections.

## Contents

- Common Mistakes
- See Also

## Common Mistakes

- `light.layers.set(1);` → `material.lightsNode = lights([keyLight, fillLight]);`: lights are not filtered per mesh by layers — a light's layers are tested against the camera's, so this switches the light off for the whole scene; per-material selection needs a node material, under WebGPURenderer or under WebGLRenderer through the WebGLNodesHandler addon.
- `new THREE.PointLight(0xffffff, 1, 100);` → `new THREE.PointLight(0xffffff, 100, 20);`: point and spot intensity is candela with inverse-square falloff, so 1 contributes almost nothing at range; typical values run to the hundreds.
- `renderer.useLegacyLights = true;` → `const bulb = new THREE.PointLight(0xffffff, 100, 20);`: legacy light units no longer exist and neither useLegacyLights nor physicallyCorrectLights does anything, so retune point and spot lights in candela instead.
- `renderer.shadowMap.type = THREE.PCFSoftShadowMap;` → `renderer.shadowMap.type = THREE.PCFShadowMap;`: PCFSoftShadowMap was deprecated in r182; both renderers warn and fall back to PCFShadowMap, which is already soft.
- `scene.add(LightProbeGenerator.fromCubeTexture(cubeTexture));` → `const grid = new LightProbeGridWebGL(10, 4, 10, 1, 1, 1); scene.add(grid); grid.bake(renderer, scene);`: LightProbe and LightProbeGenerator were deprecated in r188; neither renderer evaluates a LightProbe, so adding one lights nothing.
- `renderer.library.addLight(SunLightNode, SunLight);` → `SunLight.registerNode(SunLightNode);`: addLight() was deprecated in r187; every light class now registers its own node.
- `new ContactShadows({ opacity: 0.5 });` → `new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ transparent: true, map: blobTexture }));`: three.js has no ContactShadows class; fake the contact shadow with a radial-gradient plane.
- `scene.environment = pmremGenerator.fromEquirectangular(texture).texture;` → `texture.mapping = THREE.EquirectangularReflectionMapping; scene.environment = texture;`: the renderer prefilters an equirect environment itself, so manual PMREM adds no quality; keep PMREMGenerator for fromScene.
- `scene.background = hdr;` → `hdr.mapping = THREE.EquirectangularReflectionMapping; scene.background = hdr;`: HDRLoader returns a texture with UV mapping, so without the line the background draws as a flat screen-space image.
- `import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";` → `import { HDRLoader } from "three/addons/loaders/HDRLoader.js";`: RGBELoader was renamed HDRLoader in r180, and addons must be imported from three/addons/ for the import map to resolve.
- `spotLight.shadow.camera.fov = 30;` → `spotLight.shadow.focus = 0.9;`: the shadow camera's fov is recomputed each pass as 2 × angle × focus in degrees, so control it through the light's angle and focus.
- `const lamp = new THREE.PointLight(0xffffff, 100, 20); lamp.shadow.camera.far = 50;` → `const lamp = new THREE.PointLight(0xffffff, 100, 50);`: a non-zero distance overwrites the shadow camera's far on every shadow pass, so set the shadow range through distance; a manual far is kept only while distance is 0.
- `material.envMapIntensity = 0.5;` → `scene.environmentIntensity = 0.5;`: envMapIntensity scales only a material's own envMap, not scene.environment.
- `const clock = new THREE.Clock();` → `const timer = new THREE.Timer(); timer.connect(document);`: Clock was deprecated in r183; call timer.update() each frame before getDelta() or getElapsed().
- `RectAreaLightUniformsLib.init();` → `THREE.RectAreaLightNode.setLTC(RectAreaLightTexturesLib.init());`: under WebGPURenderer the uniforms lib is never read, and the light's node dereferences a null LTC library until the textures are registered.

## See Also

- [3jsforge-materials](../../materials/SKILL.md) — how materials respond to light (roughness, metalness, material.envMap).
- [3jsforge-textures](../../textures/SKILL.md) — loading environment maps and setting texture color spaces.
- [3jsforge-shaders](../../shaders/SKILL.md) — custom GLSL effects such as fresnel rims, extending lit built-in materials with onBeforeCompile, and lit node materials in TSL.
- [3jsforge-postprocessing](../../postprocessing/SKILL.md) — bloom and other light-adjacent effects.
- [3jsforge-fundamentals](../../fundamentals/SKILL.md) — renderer setup, tone mapping and exposure for physically scaled lights and HDR environments.
