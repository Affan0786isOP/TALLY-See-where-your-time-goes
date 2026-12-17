# Motion Policy — Shared Baseline

This file is the single source of truth for rules shared by the AnimForge skill family. Specialist skills own their narrow subject matter; they must not redefine these shared thresholds. When a specialist example conflicts with this policy, the policy wins unless the user explicitly requests a different direction and the change remains accessible, technically sound, and within the project's constraints.

## Authority and routing precedence

Apply constraints in this order:

1. User intent and explicit product requirements.
2. Accessibility, platform conventions, and safety.
3. The project's existing architecture, installed libraries, design tokens, and documented decisions.
4. This shared baseline.
5. Task-specific specialist guidance.
6. Examples and inspiration, which are illustrative rather than mandatory.

Do not combine incompatible recipes. Choose the smallest safe technique that meets the actual task. A style lens (Apple, Emil, or Awwwards) never grants permission to override the project, platform, accessibility, or user intent.

## Purpose and frequency

Every motion choice needs a functional reason: feedback, state indication, spatial continuity, preventing a jarring change, or explanation. Delight is reserved for rare, intentional moments. “It looks cool” is not sufficient on frequently used product surfaces.

| Exposure | Default |
| --- | --- |
| Keyboard-triggered actions or 100+ uses/day | No decorative animation. Keep the response immediate. |
| Tens of uses/day | None or near-imperceptible feedback; avoid staged entrances and delays. |
| Occasional actions | Use a short transition when it clarifies state or spatial change. |
| Rare or first-time moments | A little more expressive motion may be justified, without delaying access to content. |

These are decision aids, not telemetry claims. Judge frequency from the real workflow. A visual press state can be immediate; do not add a timed animation to every control by default.

## Timing and easing

The default product-UI budget is **300ms or less**. Longer motion requires a specific reason and must not hold up reading, navigation, or task completion.

| Interaction | Starting range |
| --- | --- |
| Press feedback | 100–160ms |
| Tooltip or small popover | 125–200ms |
| Dropdown or select | 150–250ms |
| Modal or in-app drawer | 200–300ms |
| Marketing/editorial sequence | Longer only when expressly requested and when content remains available |

Native platform navigation and system-owned transitions may use their platform duration; do not override them merely to meet a web timing target. A deliberate hold-to-confirm is an action-progress indicator, not a normal UI transition, and may take longer when the user controls the hold.

Prefer the project's existing motion tokens. Do not add a second token system or copy values into every specialist guide. When a web project has no motion tokens, these are the shared defaults:

```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
```

Use ease-out for entrances and system responses, ease-in-out for on-screen repositioning, and linear only for genuinely constant-speed progress or loops. Avoid ease-in for ordinary product UI. A three-curve maximum is an optional creative constraint, not a universal engineering rule.

## Property and rendering budget

**Default:** animate `transform` and `opacity`. They are the most dependable candidates for compositor-driven motion, but hardware acceleration is browser-, device-, property-, and context-dependent; never promise that a property is always on the GPU.

Use other properties only when they materially improve the result and have been checked on the target browsers/devices:

- **Paint-sensitive effects:** `color`, `background-color`, `box-shadow`, `border-radius`, `filter`, and `clip-path` can require paint or have inconsistent acceleration. Keep effects local and simple; profile before scaling them across many elements.
- **Layout-affecting properties:** `width`, `height`, `top`, `left`, `margin`, `padding`, `gap`, and grid/flex dimensions can trigger layout and repaint. Avoid animating them by default.

Narrow exceptions are allowed when the visual or semantic behavior genuinely needs them: a measured accordion/collapse, a small absolutely positioned childless progress fill or tab pill, or a layout animation that preserves important continuity. State the exception, constrain the affected content, and verify its cost. Do not present an exception as a general property rule.

Animated blur should usually stay around 2–5px, remain on a small surface, and be tested on Safari and lower-powered devices. Treat 20px as an upper warning boundary, not a performance guarantee. Do not animate large-area `backdrop-filter` or assume `filter: drop-shadow()` is automatically cheaper than a shadow.

Never use `transition: all`; name the properties intentionally. Avoid driving descendant transforms through a frequently updated inherited CSS custom property; write the transform on the element that moves.

## Interruption and technique choice

- Use CSS transitions for discrete state changes that may be retriggered or reversed.
- Use springs for direct manipulation, drag release, momentum handoff, and motion that must be redirected continuously.
- Use keyframes for finite one-shot or ambient motion that does not need mid-flight retargeting.
- Use `@starting-style` for supported CSS entry states when it fits the project.
- Choose CSS or WAAPI for predetermined motion that should not compete with main-thread work; use a motion library when its springs, layout, exit, or gesture capabilities are needed.

Do not use a spring merely because an interaction exists. A button press, color change, or simple state toggle usually needs a short transition, not a physics simulation.

For drag interactions, start from the current presented value, preserve grab offset, hand off release velocity when the API supports it, and allow reversal. Velocity units differ by library: pass absolute velocity to APIs that expect it; normalize only for APIs that explicitly require target-relative velocity.

## Accessibility and usable content

Every movement-based effect must respond to the platform's reduced-motion preference. Prefer removing travel, parallax, overshoot, and nonessential choreography while retaining a useful static state or restrained opacity/color feedback. Do not hide essential content while waiting for JavaScript, an observer, or an animation.

Gate hover-only motion with `@media (hover: hover) and (pointer: fine)`. Touch, keyboard, and assistive-technology users must receive equivalent information and usable controls. Motion must never be the only carrier of meaning, focus, or status.

For scroll work, preserve native scrolling and provide a visible no-JavaScript baseline. Use Intersection Observer for threshold/one-time triggers, scroll timelines or an existing scroll-progress API for genuinely linked motion, and avoid React state updates on every scroll frame.

## Platform and performance verification

Read the implementation reference for the actual target platform. Check installed framework/library versions before using version-specific APIs; examples are not permission to upgrade dependencies. In particular, React Native/Reanimated APIs differ by major version, so select the API from the project's installed version and Expo SDK.

Use **16.7ms per frame at 60Hz** and **8.3ms at 120Hz** as frame-budget references. Verify on representative target hardware and browsers; desktop CPU throttling alone does not simulate a weak GPU or low memory. Distinguish what was confirmed in code from what still needs a device recording or feel check.
