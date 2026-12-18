# Apple Motion Quick Reference

Apply the shared [motion policy](../../../AnimForge/references/motion-policy.md) for frequency, timing, accessibility, and rendering constraints. This table is a gesture/interactions reference, not a second global timing standard; spring values are starting points to validate against the actual API and target device.

## Quick Reference

| Need | Technique | Concrete value |
| --- | --- | --- |
| Direct-manipulation spring | Begin critically damped; no decorative overshoot | `damping 1.0` as an API-specific starting point |
| Momentum / flick spring | Slightly under-damped only when release momentum warrants it | `damping ~0.8` as an API-specific starting point |
| Gesture → spring velocity | Hand off release velocity | `gestureVelocity / (target − current)` if normalized |
| Flick landing point | Project momentum | `current + (v/1000)·d/(1−d)`, `d ≈ 0.998` |
| Interrupt cleanly | Start from presentation (live) value | read the on-screen transform |
| Avoid reversal "brick wall" | Carry velocity through re-target | spring that blends velocity |
| Decide reverse vs. commit | Snap to the point nearest the projected endpoint | at release |
| 1:1 drag | Pointer Events + capture | respect the grab offset |
| Feedback | On pointer-down, continuous | never only at the end |
| Boundary | Rubber-band, don't hard-stop | progressive resistance |
| Translucent chrome | Small, localized `backdrop-filter` surface | Keep static where possible; profile on target devices and avoid large animated blur areas |
| Type tracking | Size-specific, never fixed | tighten large text (`-0.02em`), body near `0` |
| Reduced motion | Prefer a useful static state; use a subtle cross-fade only when it improves comprehension | `@media (prefers-reduced-motion)` |
