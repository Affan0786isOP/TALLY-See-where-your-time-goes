# AnimForge Routing Smoke Tests

Use these realistic requests to verify that [`../SKILL.md`](../SKILL.md) selects the smallest correct skill set. These examples are acceptance tests for the router, not additional motion standards.

| User request | Primary route | Load / add only when needed |
|---|---|---|
| "Add a tooltip entrance to this React web component." | `animation-engineering` | `web.md` and the tooltip section in `recipes-web.md` |
| "Implement a swipe-to-dismiss sheet in Expo." | `animation-engineering` | `react-native.md` and the matching `recipes-expo.md` section |
| "The animation drops frames in Chrome." | `animation-performance` | Browser pipeline reference; delegate implementation to `animation-engineering` only if a code fix is requested |
| "The React Native gesture stutters on Android." | `animation-engineering` | React Native reference; never route to web-only `animation-performance` |
| "Audit all motion and produce a prioritized fix plan." | `improve-animations` | `AUDIT.md`, `PLAN-TEMPLATE.md`, and shared motion policy |
| "Review this animation PR." | Suggest `/review-animations` | Load no specialist on this request alone |
| "/review-animations on this PR" | `review-animations` | Apply the review criteria and shared motion policy. Make no edits. |
| "Remove the decorative reveal animations and clean up." | `remove-animations` | No design lens; subtractive edits only |
| "Find any static moments that genuinely need motion." | `find-animation-opportunities` | Read-only discovery; do not implement |
| "What is the stretchy snap-back effect called?" | `animation-vocabulary` | `glossary.md` only |
| "Create a cinematic Awwwards-style landing-page sequence." | `awwwards-motion` | Add `scroll-animations` for scroll-linked behavior and `animation-engineering` for code implementation |
| "Make all animations slower and more dramatic." | Clarify/audit with `improve-animations` | Do not load `awwwards-motion` unless the user confirms an editorial direction |
