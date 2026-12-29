# Special cases

## Gradients and scales

Use OKLab interpolation for a straight perceptual path. Use OKLCH for controlled hue travel, choosing the hue direction deliberately. For opposing anchors inspect the midpoint and add an intermediate stop if it becomes grey. Sample every stop and intermediate positions behind text at actual responsive sizes. Use a solid backplate when the worst case cannot be guaranteed. For repeating effects match endpoints and inspect the seam. A cosine palette can provide periodic variation, with independent phase and amplitude per channel.

## Charts

For ordered data, sample a single ramp in the correct direction and check monotonic lightness and roughly equal OKLab step distances. For divergence, anchor the neutral midpoint to a meaningful value and match lightness on either side. For categories, inspect pairwise separation in normal vision and all three simulations. Replace collisions, add labels, shapes, patterns or contrasting boundaries, and check adjacent marks. Simulations and greyscale are diagnostics. Never rely solely on colour.

## Display and naming

Use a tested sRGB fallback. For Display-P3 use a colour-managed tool such as an existing Color.js installation to check the target gamut and convert through OKLCH. Reduce chroma while holding lightness and hue when possible. Gate enhanced CSS with @supports and a color-gamut media query. Test both outputs separately. The bundled tools accept opaque sRGB only. Match sampled colours to named project swatches by smallest Euclidean OKLab distance and report ties or near matches with hex values.

## Contrast

Use WCAG AA targets of 4.5 for ordinary text and 3 for large text (18 pt regular or 14 pt bold) and applicable essential non-text boundaries. AAA text uses 7 and 4.5 respectively. Compare before rounding. Test focus against adjacent colours and ensure visibility beyond contrast. Resolve transparency against the actual backing layer first. When requested, run a separately available APCA calculator with foreground polarity, size and weight recorded. Report Lc separately and identify the implementation version. Do not infer Lc from WCAG or claim an unmeasured result.
