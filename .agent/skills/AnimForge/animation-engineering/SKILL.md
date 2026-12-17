---
name: animation-engineering
description: Complete animation engineering pipeline for building high-fidelity animations, micro-interactions, gestures, and transitions across Web and Mobile. Covers web motion (CSS, WAAPI, Motion/Framer Motion, layout transitions, exit choreography) and mobile native motion in React Native and Expo (Reanimated, Gesture Handler, Expo Router transitions, expo-haptics, sheet dismissals). Use whenever asked to animate a UI component, build fluid transitions, implement physics springs, wire gesture-driven interactions, or fix stuttering motion.
---

# Animation Engineering

Unified animation engineering engine for web and native mobile environments.

## When to Use & Platform Routing

Evaluate the target platform and stack before writing code, then load the appropriate reference:

1. **Web Animations (React, Next.js, HTML/CSS, Vanilla JS)**
   - **Scope:** Web micro-interactions, popover enter/exits, layout animations (layoutId), staggered lists, page transitions, CSS vs WAAPI vs Motion/Framer Motion decisions.
   - **Reference File:** Read [web.md](references/web.md) for decision hierarchy, property rules, curves, and interruptibility.
   - **Code Recipes:** Read [recipes-web.md](references/recipes-web.md) for copy-paste implementation recipes.

2. **React Native & Expo Animations (iOS, Android)**
   - **Scope:** UI-thread worklet execution, Reanimated and Gesture Handler gestures, Expo Router screen transitions, expo-haptics tactile feedback, and draggable bottom sheets. Inspect the installed Reanimated/Expo versions before using version-specific APIs; the current Expo recipes target Reanimated 4.
   - **Reference File:** Read [react-native.md](references/react-native.md) for worklet thread rules, gesture handoffs, spring configs, and device degradation.
   - **Code Recipes:** Read [recipes-expo.md](references/recipes-expo.md) for production React Native recipes.

## Universal Motion Invariants

1. **Purpose First:** Every animation must justify its existence and pass the frequency gate in [motion-policy.md](../references/motion-policy.md).
2. **Property Budget:** Prefer `transform` and `opacity`; apply the shared policy's scoped paint/layout exceptions rather than using an absolute transform-only rule.
3. **Interruptibility:** Running animations must redirect from their current presented state without jumping or freezing.
4. **Choose the right behavior:** Use springs for direct manipulation and momentum handoff; use short transitions for discrete state changes.
5. **Reduced Motion:** Always respect web and native accessibility motion settings.

The shared policy is the source of truth for timing, easing, property tiers, and accessibility. Platform references own only implementation-specific APIs.

## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.
