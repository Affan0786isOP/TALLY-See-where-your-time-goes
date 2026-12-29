# Animation Audit Playbook

This document defines the audit categories and evidence to collect. The shared [motion policy](../references/motion-policy.md) is the single source of truth for frequency, timing, easing, property tiers, reduced motion, hover gating, and performance exceptions. Do not copy those numerical values into findings or plans; cite the policy and use the project's established tokens.

## 1. Purpose and frequency

Every animation must have a defensible purpose: feedback, state indication, spatial continuity, preventing a jarring change, or explanation. Delight is reserved for rare, intentional moments. Check actual user workflow, not just the component name.

Look for:
- Keyboard-initiated or high-frequency actions with decorative motion.
- Motion on information the user is reading or manipulating.
- Effects that repeatedly delay access to content or make the interface feel slower.
- Existing documentation that explains a deliberate motion trade-off; preserve it unless new evidence changes the context.

## 2. Timing and easing

Compare the implementation with the shared policy and the project's existing tokens. Check whether entry/exit direction, duration, and easing fit the user action. A timing exception is not automatically a defect when it is native-platform behavior, a deliberate hold/progress interaction, or explicitly requested editorial choreography.

Do not report a duration solely because it differs from an example. Explain the actual usability or perceptual cost.

## 3. Physicality and origin

Check whether the element has a meaningful source or destination:
- Trigger-anchored popovers, menus, and tooltips should originate from their trigger.
- Viewport-anchored modals may remain centered.
- A scale entrance should not begin at zero.
- Enter and exit paths should preserve spatial continuity when it matters.
- Press, drag, and gesture feedback should respect how the user interacts with the element.

## 4. Interruptibility

Determine whether users can trigger or reverse the same transition before it finishes. Use transitions for discrete retargetable state changes and springs for direct manipulation or velocity-carrying gesture motion. One-shot keyframes are appropriate only when a restart cannot create a visible jump or interrupt the user.

Inspect exit/unmount behavior, rapid repeated input, and motion that waits on async callbacks.

## 5. Performance

Identify the actual property, driver, thread, content size, and device/browser conditions. Do not classify every non-transform property as equally expensive, or assume that `filter`, `clip-path`, or WAAPI is always accelerated. Use the rendering tiers and exceptions in the shared policy and the detailed browser pipeline reference in [animation-performance](../animation-performance/references/frame-budget-and-pipeline.md).

Look for:
- Layout work repeated on every frame.
- Paint-sensitive effects covering large regions.
- React state updates or inherited custom-property writes on every frame.
- Work that overlaps navigation, hydration, or other long main-thread tasks.
- Unsupported acceleration claims. Motion 14.2+ can accelerate eligible independent transforms. Verify the installed version and trace the actual interaction under load.

## 6. Accessibility

Verify reduced-motion behavior, keyboard and focus continuity, touch/hover equivalence, and that information remains visible without animation or JavaScript. Follow the shared policy; do not treat an opacity-only fallback as universally sufficient if it still creates unnecessary motion or hides meaning.

## 7. Cohesion and tokens

Check that the motion vocabulary is coherent with the product and uses its existing easing/duration tokens. Avoid parallel token systems and arbitrary “three-curve maximum” rules unless the user explicitly wants that creative constraint.

A stagger, blur bridge, or other polish technique is optional. Add it only when it improves hierarchy or continuity, not because a checklist says every group must animate.

## 8. Missed opportunities

Report additive opportunities separately and sparingly:
- A state change that teleports and genuinely harms orientation.
- A spatially connected surface that needs to show where it came from.
- A rare first-use or success moment where deliberate motion adds meaningful feedback.

Do not report static content as a defect merely because it has no animation. Every finding must be grounded in inspected code and include exact `file:line` evidence.
