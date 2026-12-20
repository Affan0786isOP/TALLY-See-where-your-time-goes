import { type ReactNode, useEffect, useState } from 'react';
import Avatar from './Avatar';

// Load WebGL outside the initial bundle and release the renderer when the tab is hidden.
export default function LauncherAvatar({ open }: { open: boolean }): ReactNode {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!window.WebGLRenderingContext || !window.matchMedia) return;
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const forced = window.matchMedia('(forced-colors: active)');
    const update = () => setVisible(!document.hidden && !forced.matches);
    update();
    document.addEventListener('visibilitychange', update);
    forced.addEventListener('change', update);
    return () => {
      document.removeEventListener('visibilitychange', update);
      forced.removeEventListener('change', update);
    };
  }, []);
  return <>
    {visible && <span aria-hidden="true" className="lumi-launcher-avatar">
      <Avatar launcher still={open} thinking={false} complete={false} matched={false} />
    </span>}
    <span aria-hidden="true">Lumi</span>
  </>;
}
