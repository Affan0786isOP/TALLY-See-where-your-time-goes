# Component Performance & Craft Checklist

This file is for component-specific craft and review. Shared property tiers, frame budgets, reduced-motion rules, hover gating, blur limits, and Motion-version caveats live in [motion-policy.md](../../../AnimForge/references/motion-policy.md) and [frame-budget-and-pipeline.md](../../../AnimForge/animation-performance/references/frame-budget-and-pipeline.md). Do not copy those shared rules into this checklist.

## Component cohesion

Motion should match the component and product personality. A playful interaction can be more expressive; a professional dashboard should remain crisp. Timing, easing, shape, and visual design should read as one system.

Sonner is a useful case study in cohesive component design: simple integration, good defaults, invisible handling of edge cases, and a carefully tuned relationship between toast arrival, stacking, drag, and dismissal. Treat it as a reference, not as a universal duration prescription.

## State changes in lists

When items enter or leave a list, opacity and reflow may compete visually. There is no universal formula. Prefer the simplest transition that preserves orientation, ensure content is usable immediately, and inspect the result with real content at realistic list sizes.

## Deliberate and responsive phases

A user-controlled hold or confirmation phase may take as long as the task requires; the system's response on release should be prompt. Do not confuse an intentional progress indicator with a normal UI transition. See the shared motion policy for the default UI timing budget.

## Feel-check workflow

When the result depends on perception, inspect it rather than guessing:
- Play the interaction at normal speed, then slow it down.
- Check whether color, opacity, and movement arrive together.
- Confirm the origin matches the control that triggered the surface.
- Interrupt and reverse interactions that are meant to be interruptible.
- Revisit the component with fresh eyes after the initial implementation.
- Test gestures on a physical device; desktop-only inspection cannot validate touch feel.

Use the relevant platform and performance skill for device-specific profiling. This checklist does not authorize adding motion to every component.
