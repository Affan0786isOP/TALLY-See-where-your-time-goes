# Horizontal reels

Adapted from [Scrolltide reel.md](https://github.com/scrolltide/ai-studio-skill/blob/c8f31ea93ee21ffc1531f7acdcc9a76d9775f062/skills/scrolltide-ai-studio/patterns/reel.md) (MIT). DevForge's [motion policy](../../../references/motion-policy.md) and the approved project architecture take precedence. Examples are illustrative, not a required new stack.

Use an ordered list of original cards as the default. If a horizontal reveal actually aids storytelling, enhance an explicitly bounded desktop section with vertical-scroll progress mapped to measured track travel. Do not intercept touch/wheel events, create root horizontal overflow, or force snapping. Cache measurements and recompute on resize; compute a focus position from geometry before writes, then update transform/opacity only.

```js
const travel = Math.max(0, track.scrollWidth - visibleTrackWidth);
track.style.transform = `translate3d(${-progress * travel}px, 0, 0)`;
```

On narrow/short screens, reduced motion, no JS or keyboard-focus conflict, use ordinary list/grid or a genuinely accessible native horizontal container with visible controls. Never leave offscreen focusable cards unreachable; preserve DOM order, alt text, labels and anchor navigation. Test Tab/Shift+Tab, fast reverse, resize, root overflow and all cards' reachability.
