# Scroll engine

Adapted from [Scrolltide engine.md](https://github.com/scrolltide/ai-studio-skill/blob/c8f31ea93ee21ffc1531f7acdcc9a76d9775f062/skills/scrolltide-ai-studio/patterns/engine.md) (MIT). DevForge's [motion policy](../../../references/motion-policy.md) and the approved project architecture take precedence. Examples are illustrative, not a required new stack.

Use native scroll progress, CSS timelines, or the existing library first. For a genuinely complex stage, share one scheduler across active sections; never install Lenis by default. Keep normal keyboard, touch, wheel and anchor scrolling. Do not create a second RAF loop when an existing engine owns the frame.

- Use bounded sticky stages with a visible semantic baseline, short enough to reach content quickly. Account for sticky header height, dynamic browser chrome, resize, font loading and scroll restoration. Use supported viewport units and avoid overflow or transformed ancestors that break sticky positioning.
- Map section progress into named windows: entrance, travel, hold, exit. Clamp before easing; never apply CSS transitions to values directly scrubbed each frame.
- Separate geometry reads from DOM writes. Cache static geometry, invalidate on resize/layout changes, and update framework state only at discrete step boundaries.
- Schedule only when progress/layout is dirty; skip offscreen work and stop on unmount. On a live reduced-motion preference change, remove the sticky choreography and expose content in document order. Provide the same experience with JS absent.

```js
const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
const range = (p, a, b) => clamp((p - a) / Math.max(Number.EPSILON, b - a));
const smoothstep = t => t * t * (3 - 2 * t);
function progress(rect, viewportHeight, inset = 0) {
  return clamp((inset - rect.top) / Math.max(1, rect.height - (viewportHeight - inset)));
}
const BEATS = { enter: [0, .2], travel: [.2, .65], hold: [.65, .82], exit: [.82, 1] };
```

Use a passive scroll listener and coalesce requests into one RAF if the project has no suitable scheduler. Use ResizeObserver and preference listeners with cleanup. Reuse native anchor navigation, not a hard-coded smooth-scrolling duration. Test jump-to-end, reverse, resize, short screen, initial deep link and back navigation.
