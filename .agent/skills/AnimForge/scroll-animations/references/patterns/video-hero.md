# Video heroes

Adapted from [Scrolltide video-hero.md](https://github.com/scrolltide/ai-studio-skill/blob/c8f31ea93ee21ffc1531f7acdcc9a76d9775f062/skills/scrolltide-ai-studio/patterns/video-hero.md) (MIT). DevForge's [motion policy](../../../references/motion-policy.md) and the approved project architecture take precedence. Examples are illustrative, not a required new stack.

Use a licensed responsive poster as the immediately visible ground. Ambient video is not a scroll film. Prefer an optimized muted inline loop only when useful and budgeted; use a user-visible pause/play control for ongoing motion, keep text/CTA above it, and ensure the poster remains on errors or autoplay rejection.

Select assets by viewport and capability; avoid loading both portrait and landscape, and avoid autoplay/download where reduced motion or data-saving applies. Pause offscreen or when the document is hidden. Honor live preference changes, don't start audio on scroll, and avoid a layout shift when media becomes playable. Include captions/transcript if media communicates information.

Encode local MP4/WebM and poster with an available approved tool. Evaluate codec support, visual quality, transfer size and battery cost; use the project's existing media pipeline. Test autoplay denied, missing source, reduced motion, slow network, poster first paint and readability throughout the loop.
