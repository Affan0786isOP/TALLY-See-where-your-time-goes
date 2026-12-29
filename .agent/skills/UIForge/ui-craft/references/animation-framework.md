# Animation Decision Framework & Springs

This reference adds Emil-style decision discipline and spring craft. The shared frequency, timing, easing, accessibility, and property rules live in [motion-policy.md](../../../AnimForge/references/motion-policy.md); use that file rather than maintaining another copy of its tables.

## 1. Decide whether motion earns its place

Before writing code, name its purpose using the shared policy: feedback, state indication, spatial continuity, preventing a jarring change, or explanation. If the reason is only decoration on a frequently used product surface, don't animate it.

Keep data that people are reading still. Avoid motion that delays keyboard workflows, repeated navigation, or access to essential content. The absence of animation is a valid result.

## 2. Choose the right behavior

- **Discrete state change** (press, toggle, color, hover): use a short transition when it adds useful feedback.
- **Direct manipulation** (drag, swipe, pointer-following, momentum): use a spring or interactive motion system that can be redirected without a jump.
- **Predetermined one-shot sequence:** CSS or WAAPI is usually simpler.
- **Complex layout, exit, or gesture behavior:** use the project's installed motion library when its capabilities justify it.

Do not use a spring just because the interface is interactive. A button press rarely needs physics; a card released after a flick does.

## 3. Spring behavior

Springs are useful because they preserve continuity when a target changes during motion. Start with a calm, critically damped response; add visible bounce only when momentum or the product's intentional personality justifies it.

The following are illustrative Motion API configurations, not global tokens. Check the installed package and match its supported API before using them:

```jsx
import { useSpring, useTransform } from 'motion/react';

// Decorative pointer-following value: soften the raw pointer input.
// mouseX is a MotionValue updated by pointer input.
const rotation = useTransform(mouseX, (x) => x * 0.1);
const springRotation = useSpring(rotation, {
  stiffness: 100,
  damping: 10,
});

// A small, controlled spring when the interaction actually has momentum.
const momentumSpring = {
  type: "spring",
  duration: 0.5,
  bounce: 0.2,
};
```

A traditional spring may be configured with mass, stiffness, and damping. A designer-oriented API may expose duration and bounce or damping ratio and response. These parameterizations are not interchangeable; use the installed library's documented units and names.

## 4. Preserve continuity

When a user interrupts an animation, continue from its current presented value rather than jumping to an old target. For gestures, preserve the grab offset and hand off release velocity using the units expected by the animation API. See the platform implementation reference for exact APIs.

## 5. Perceived performance

Perceived speed comes from prompt response, clear hierarchy, and no unnecessary waiting—not from making every spinner faster or every transition more dramatic. Keep common interactions immediate and use movement only when it makes cause, state, or spatial relationships easier to understand.
