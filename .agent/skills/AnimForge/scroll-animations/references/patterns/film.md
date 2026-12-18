# Frame-sequence films

Adapted from [Scrolltide film.md](https://github.com/scrolltide/ai-studio-skill/blob/c8f31ea93ee21ffc1531f7acdcc9a76d9775f062/skills/scrolltide-ai-studio/patterns/film.md) (MIT). DevForge's [motion policy](../../../references/motion-policy.md) and the approved project architecture take precedence. Examples are illustrative, not a required new stack.

A frame sequence gives deterministic scroll-to-frame mapping for a cinematic camera move or product reveal. Prefer an ordinary poster/video when a scrub is unnecessary; profile video seeking versus frames on the actual device.

1. Generate or license an original continuous shot and mobile composition. Choose frame count, resolution and compressed-byte budget from the device/network target, not the upstream 481-frame example. A 1600×900 RGBA decode alone is about 5.5 MiB.
2. Encode local responsive frames (e.g. WebP) with FFmpeg if available. Load a poster and coarse samples first; request nearby frames as the user approaches; cap concurrent requests and retained decoded bytes. Cancel pending loads on route change or when switching media sets. Use an LRU window, evict references and close ImageBitmaps if used; do not retain every full-size decoded frame.
3. Map normalized progress to frame time using ordered beat pairs. A repeated time across different progress values is a hold. Use monotone interpolation (linear first; monotone cubic if genuinely needed) to avoid overshoot. Reverse scrolling must reverse the mapping.

```js
function frameAt(p, beats, count) {
  if (count < 1) throw new RangeError("empty sequence");
  const u = Math.max(0, Math.min(1, p));
  let i = 0;
  while (i < beats.length - 2 && u > beats[i + 1][0]) i++;
  const [a, x] = beats[i], [b, y] = beats[i + 1];
  const t = Math.max(0, Math.min(1, (u - a) / (b - a)));
  return Math.max(0, Math.min(count - 1, Math.round(x + (y - x) * t)));
}
```

Validate at least two beat pairs, finite strictly increasing progress from 0 to 1 and nondecreasing valid frame indices. Draw only when the selected or newly decoded nearest frame changes; preserve the poster until a valid frame is ready. Cover-crop around a normalized focal point. Cap canvas DPR and resize safely. Do not block the entire page behind a frame preloader. Provide static poster and real text for reduced motion, data-saving, load failure and no JS. Check forward/reverse scrubbing, memory, slow network and mobile asset selection.
