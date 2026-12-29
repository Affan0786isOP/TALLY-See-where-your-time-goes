# Accessible WebGL scene controls and recovery

Use the following markup and module in a page that already resolves `three` through its bundler or import map. The camera and renderer use a fixed viewport for this example. For a responsive scene, follow the [renderer lifecycle](renderer-lifecycle.md) resize guidance.

```html
<div id="preview">
  <p data-status role="status">The preview shows a blue cube with equal sides.</p>
  <button type="button" data-turn>Turn cube 15 degrees</button>
  <button type="button" data-pause aria-pressed="false">Pause rotation</button>
</div>
```

```javascript
import * as THREE from "three";

function mountPreview(host) {
  const status = host.querySelector("[data-status]");
  const turn = host.querySelector("[data-turn]");
  const pause = host.querySelector("[data-pause]");
  const description = "The preview shows a blue cube with equal sides.";
  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch {
    status.textContent = `3D preview unavailable. ${description}`;
    turn.disabled = true;
    pause.disabled = true;
    return () => {};
  }

  const canvas = renderer.domElement;
  renderer.setSize(480, 320);
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 480 / 320, 0.1, 100);
  camera.position.z = 4;
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial({ color: 0x005fcc }),
  );
  cube.rotation.x = 0.3;
  scene.add(cube);

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let userPaused = false;
  let contextLost = false;
  let previousTime;

  function draw() {
    if (!contextLost) renderer.render(scene, camera);
  }

  function animate(time) {
    if (previousTime !== undefined) {
      cube.rotation.y += Math.min((time - previousTime) / 1000, 0.05) * 0.5;
    }
    previousTime = time;
    draw();
  }

  function updatePlayback() {
    const paused = motion.matches || userPaused;
    pause.disabled = motion.matches;
    pause.setAttribute("aria-pressed", String(paused));
    previousTime = undefined;
    renderer.setAnimationLoop(contextLost || paused ? null : animate);
    draw();
  }

  turn.addEventListener("click", () => {
    cube.rotation.y += Math.PI / 12;
    draw();
  }, options);
  pause.addEventListener("click", () => {
    userPaused = !userPaused;
    updatePlayback();
  }, options);
  motion.addEventListener("change", updatePlayback, options);

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault(); // allow restoration
    contextLost = true;
    canvas.hidden = true;
    status.textContent = `3D preview interrupted. ${description}`;
    updatePlayback();
  }, options);
  canvas.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    canvas.hidden = false;
    status.textContent = description;
    updatePlayback();
  }, options);

  updatePlayback();
  return () => {
    listeners.abort();
    renderer.setAnimationLoop(null);
    cube.geometry.dispose();
    cube.material.dispose();
    renderer.dispose();
    canvas.remove();
  };
}

const unmountPreview = mountPreview(document.querySelector("#preview"));
// Call unmountPreview() from the host page's teardown.
```

The native buttons work with keyboard focus, Enter and Space. The turn button redraws a single pose when motion is paused. An OS reduced-motion change pauses continuous rotation. The message stays present when WebGL is unavailable or the context is lost. For scenes with offscreen passes or custom WebGL resources, restore their contents before resuming the draw loop.

For verification with a supported WebGL context, exercise both buttons from the keyboard, switch reduced motion while the scene is running, and use `WEBGL_lose_context` to simulate loss and restoration when the extension is available. Verify that the scene remains paused after recovery when the user or OS paused it.
