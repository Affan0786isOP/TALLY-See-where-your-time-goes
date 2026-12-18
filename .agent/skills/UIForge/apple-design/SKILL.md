---
name: apple-design
description: Apple's approach to interface design and fluid, physical motion, translated for the web. Use when building or reviewing gesture-driven UI, spring animations, drag/swipe/sheet interactions, momentum and interruptible transitions, translucent materials and depth, typography (optical sizing, tracking, leading), reduced-motion, or the design foundations (feedback, spatial consistency, restraint) behind Apple-style interfaces.
---

# Apple Design

A **web interaction-design lens** for fluid, Apple-style interfaces, tactile gestures, and physical spring behavior. Use `animation-engineering` for implementation; for React Native/Expo, use its platform reference first. Apply the shared [motion policy](../../AnimForge/references/motion-policy.md) wherever general timing, frequency, property, or accessibility rules apply.

## When to Use & Routing

Evaluate what aspect of Apple-grade interface design is needed:

1. **Quick Reference & Formula Sheet (Immediate Values)**
   - Spring configs, damping/response pairs, velocity handoff formulas, momentum projection math, type tracking scales, and blur tokens.
   - **Reference File:** Read [quick-reference.md](references/quick-reference.md).

2. **Full Interaction & Motion Engineering Principles**
   - In-depth procedures for response latency, 1:1 direct manipulation, interruptibility, spring behavior, velocity handoffs, momentum projection, rubber-banding, frame-level smoothness, materials/depth, and typography.
   - **Reference File:** Read [principles.md](references/principles.md).

## Core Universal Invariants
1. **Kill Latency:** Response starts within 16ms of pointer-down. Give visual feedback immediately on touch/click.
2. **Behavior Over Animation:** Use springs for direct manipulation, gesture release, momentum handoff, and motion that must remain interruptible. Short CSS transitions remain appropriate for discrete press, hover, and state feedback that does not need velocity continuity.
3. **Interruptibility:** Running animations must start from the current on-screen value and absorb release velocity.
4. **Velocity Handoff:** Preserve pointer release velocity when the target API supports it. Pass absolute velocity to APIs that expect px/s; normalize by `(target - current)` only for APIs that explicitly require target-relative velocity.
5. **Momentum Projection:** Project momentum to determine snap endpoints rather than snapping from the release position.
6. **Rubber-Banding:** Never hard-stop at boundaries; provide progressive resistance.


## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.
