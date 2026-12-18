# Animation Review Standards

This reference records how to assess a motion diff. The shared [motion policy](../references/motion-policy.md) is the single source of truth for numerical thresholds, easing defaults, property tiers, reduced-motion behavior, hover gating, and exceptions. Do not duplicate those values here.

## Review criteria

1. **Purpose and frequency:** Is the motion useful for feedback, state, spatial continuity, explaining a change, or a justified rare delight moment? Check real usage frequency and avoid decorative motion on keyboard/high-frequency actions or functional data.
2. **Timing and easing:** Does the easing match the motion, use existing project tokens, and stay within the shared timing budget? Longer editorial or platform-owned motion needs a specific reason and must not delay interaction.
3. **Physicality and origin:** Does a surface originate from its trigger when appropriate? Are modals correctly treated as viewport anchored? Does a scale entrance avoid starting at zero?
4. **Interruptibility:** Can rapidly repeated state changes reverse smoothly? Do direct-manipulation gestures preserve current presentation and velocity? Are keyframes limited to effects that do not need retargeting?
5. **Rendering and performance:** Are the animated properties appropriate for their rendering cost? Are paint/layout exceptions constrained and profiled? Are there per-frame React renders, inherited variable updates, long main-thread tasks, or unnecessary layers?
6. **Accessibility:** Is reduced motion respected? Is essential content available without animation? Are keyboard/focus behavior and hover/touch alternatives intact?
7. **Cohesion:** Does motion match the product's established tokens and personality? Are any extra effects adding noise rather than clarity?

## Escalation triggers

Escalate when evidence shows:
- `transition: all` or accidental property animation.
- Motion on a keyboard-triggered or high-frequency workflow without a clear functional reason.
- A scale entrance beginning at zero.
- Sluggish or mismatched easing, or an unexplained long wait.
- A trigger-anchored popover that grows from the wrong origin.
- Keyframes restarting a rapidly retriggered state.
- Per-frame layout work, repeated style recalculation across descendants, or a measured frame drop.
- Missing reduced-motion behavior or content hidden behind JavaScript/animation initialization.

A fade-only entrance is not inherently defective. Flag it only when the task requires visible spatial continuity and the fade fails to provide it. A deliberate opacity-only reduced-motion variant is correct.

## Remedial preference

When a defect exists, recommend the least invasive remedy that preserves intent:

1. Remove motion with no purpose or harmful frequency.
2. Reduce magnitude, travel, surface area, or repetition.
3. Correct easing/timing using existing project tokens.
4. Correct spatial origin or scale starting state.
5. Make retriggered motion interruptible; use springs for direct manipulation.
6. Replace costly properties only when the visual meaning is preserved; verify any paint/layout exception.
7. Add missing reduced-motion, keyboard, focus, or hover/touch handling.
8. Consider optional polish only after the core motion is correct.

## Review verdict

- **Block** when a finding materially harms task speed, orientation, accessibility, or measured performance, or when a simple safe correction is clear.
- **Approve** when motion has a defensible purpose, appropriate timing, correct physical origin, suitable interruption behavior, acceptable measured cost, and accessible fallbacks.

Cite exact `file:line` evidence. Separate code-confirmed findings from anything that still needs a recording or a real-device feel check.
