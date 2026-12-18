# Motion typography

Adapted from [Scrolltide type.md](https://github.com/scrolltide/ai-studio-skill/blob/c8f31ea93ee21ffc1531f7acdcc9a76d9775f062/skills/scrolltide-ai-studio/patterns/type.md) (MIT). DevForge's [motion policy](../../../references/motion-policy.md) and the approved project architecture take precedence. Examples are illustrative, not a required new stack.

Use approved type tokens. Fit an optional decorative wordmark by measuring actual text at a probe size after fonts load, then constrain it to available width; remeasure on resize with cleanup and set legible min/max limits. Do not prevent wrapping for meaningful text or override zoom.

For a resolving title prefer restrained transform/opacity on a decorative duplicate while the accessible headline stays visible. Avoid animating letter spacing or large blur every frame. Use tabular numbers for scroll-linked counters; update only when the displayed value changes. Mark purely decorative readouts hidden from AT but give meaningful measurements static text. For a nav over moving imagery, prefer a tested stable scrim or explicit contrast states; blend modes are opt-in and must pass contrast at every checkpoint.

One contrasting type emphasis may be useful when aligned with the design system. Respect user fonts, contrast, text zoom and reduced motion; avoid artificial "cinematic" type defaults.
