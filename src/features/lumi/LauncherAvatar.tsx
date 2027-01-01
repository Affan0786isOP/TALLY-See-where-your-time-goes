import { canRenderAvatar } from './canRenderAvatar';
import { type ReactNode, useEffect, useState } from 'react';
import Avatar from './Avatar';

// Load WebGL outside the initial bundle and release the renderer when the tab is hidden.
export default function LauncherAvatar({ open }: { open: boolean }): ReactNode {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!window.matchMedia || !canRenderAvatar()) return;
    const compactOrForced = window.matchMedia('(forced-colors: active), (max-height: 519.98px)');
    const update = () => setVisible(!document.hidden && !compactOrForced.matches);
    update();
    document.addEventListener('visibilitychange', update);
    compactOrForced.addEventListener('change', update);
    return () => {
      document.removeEventListener('visibilitychange', update);
      compactOrForced.removeEventListener('change', update);
    };
  }, []);
  return <>
    {visible && <span aria-hidden="true" className="lumi-launcher-avatar">
      <Avatar launcher still={open} thinking={false} complete={false} matched={false} />
    </span>}
    <span aria-hidden="true" data-lumi-avatar-ready="">Lumi</span>
  </>;
}
