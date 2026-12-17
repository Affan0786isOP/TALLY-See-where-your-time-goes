# Drawn paths

Adapted from [Scrolltide drawn.md](https://github.com/scrolltide/ai-studio-skill/blob/c8f31ea93ee21ffc1531f7acdcc9a76d9775f062/skills/scrolltide-ai-studio/patterns/drawn.md) (MIT). DevForge's [motion policy](../../../references/motion-policy.md) and the approved project architecture take precedence. Examples are illustrative, not a required new stack.

Use separate SVG paths for ordered legs, a subtle full-route baseline, and a marker/caption. Set pathLength="1" for normalized dash lengths; cache the real length once per geometry change if a marker follows getPointAtLength.

```js
function updateLegs(paths, marker, progress) {
  const u = Math.max(0, Math.min(1, progress)) * paths.length;
  const active = Math.min(paths.length - 1, Math.floor(u));
  paths.forEach(({el, length}, i) => {
    const k = Math.max(0, Math.min(1, u - i));
    el.style.strokeDasharray = "1 1";
    el.style.strokeDashoffset = String(1 - k);
    if (i === active) {
      const pt = el.getPointAtLength(length * k);
      marker.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
    }
  });
}
```

Keep the underlying route, ordered steps and numeric meaning available as normal DOM content. Animate only after enhancement succeeds. Never announce a counter every frame or force focus on a step change; provide static labels and accessible equivalents. Reduced motion draws every leg and exposes all steps. Test endpoints, reverse, clipped SVG, zero-length paths and narrow viewports.
