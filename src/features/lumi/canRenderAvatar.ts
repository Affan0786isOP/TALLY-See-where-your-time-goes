// Browsers may expose WebGL yet refuse a context. Probe once for both Visi surfaces.
let supported: boolean | undefined;
export function canRenderAvatar() {
  if (supported !== undefined) return supported;
  if (!window.WebGLRenderingContext) return false;
  const gl = document.createElement('canvas').getContext('webgl');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  supported = Boolean(gl);
  return supported;
}
