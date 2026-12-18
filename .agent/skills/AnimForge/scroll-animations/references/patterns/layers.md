# Layered stages

Adapted from [Scrolltide layers.md](https://github.com/scrolltide/ai-studio-skill/blob/c8f31ea93ee21ffc1531f7acdcc9a76d9775f062/skills/scrolltide-ai-studio/patterns/layers.md) (MIT). DevForge's [motion policy](../../../references/motion-policy.md) and the approved project architecture take precedence. Examples are illustrative, not a required new stack.

Compose multiple original transparent layers on a shared canvas, from backdrop to near foreground. Use the same aspect ratio and crop/focal point per set so edges do not drift apart. Prepare a portrait composition when landscape cropping loses the subject.

Use responsive pictures, meaningful alt text only for informational layers, and a semantic heading outside decorative media. Place text in the visual stack only when it stays legible. Drive far layers slowly and near layers faster using bounded transform/opacity; use named progress windows for handoff. Keep enough transparent overscan to prevent visible edges. Match the final layer to the next section's background for a seamless transition.

Avoid per-frame layout measurements and animated tracking or large blur. Limit promoted layers after profiling. Reduced motion and no JS use one composed static image and normal-flow copy. Verify the focal point, sticky bounds, viewport resize, text contrast, no horizontal overflow and visible content at every beat.
