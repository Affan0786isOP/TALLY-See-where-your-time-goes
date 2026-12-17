---
name: awwwards-motion
description: Optional creative extension for users who explicitly request award-caliber, editorial, immersive, or highly choreographed web motion. Provides expressive easing palettes, kinetic typography, selective scroll choreography, and signature interactions. It does not replace the shared AnimForge policy, does not mandate animation coverage, and must not be used as the default product-UI style.
---

# Awwwards-Tier Motion Design

An optional creative layer for an explicitly requested editorial direction. Follow the shared [motion policy](../references/motion-policy.md) and preserve the project's architecture, accessibility, and performance constraints. None of the examples below require an element to animate merely because it exists.

## When to Use & Phase Routing

Evaluate which motion design phase is active and load references on demand:

1. **Easing Palettes, Spring Tiers & Timing Calculations (Phase 2)**
   - Spring-based easing via CSS `linear()` (Apple snappy/smooth springs), cubic-bezier curves, timing sheets, and stagger choreography.
   - **Reference File:** Read [choreography.md](references/choreography.md).

2. **Framework-Agnostic Implementation Rules (Phase 3)**
   - Physical correctness rules, page load entry animations, scroll reveals, interruptibility, state transitions, gesture/drag physics, and preloaders.
   - **Reference File:** Read [implementation-rules.md](references/implementation-rules.md).

3. **Motion Verification & Anti-Pattern Auditing (Phase 4)**
   - 7-point motion diff (coverage, feel, easing, performance, accessibility, technical, composition) and hard anti-patterns (Franken-motion, layout animations, hover discos).
   - **Reference File:** Read [motion-diff-and-anti-patterns.md](references/motion-diff-and-anti-patterns.md).

## Creative Extension Constraints
1. **Motion Justification:** Animate only selected elements when the choreography has a clear purpose; never add motion to meet a coverage quota.
2. **Property Budget:** Prefer `transform` and `opacity`; use the shared policy for paint-sensitive and layout exceptions. Do not claim that `clip-path`, `filter`, or every WAAPI animation is automatically GPU accelerated.
3. **Reduced Motion:** Provide a reduced-motion treatment that removes nonessential travel, parallax, overshoot, and scroll choreography while keeping content available.
4. **Performance:** Design for the target display/device frame budget and verify with profiling. Do not promise a fixed frame rate from code alone.


## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.
