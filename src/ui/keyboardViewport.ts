// Some browsers pan the visual viewport over a full-height layout when typing.
// Keep fixed editors inside that visible strip without following pinch zoom.
const viewport = window.visualViewport;
if (viewport) {
  const sync = () => {
    const style = document.documentElement.style;
    const top = viewport.scale === 1 ? viewport.offsetTop : 0;
    const bottom = viewport.scale === 1 ? Math.max(0, innerHeight - viewport.height - top) : 0;
    style.setProperty('--view-top', top + 'px');
    style.setProperty('--view-bottom', bottom + 'px');
  };
  viewport.addEventListener('scroll', sync);
  viewport.addEventListener('resize', () => {
    sync();
    if (viewport.scale === 1) {
      document.querySelector('.modal-backdrop :focus, .lumi-panel :focus')?.scrollIntoView({ block: 'nearest' });
    }
  });
  sync();
}
