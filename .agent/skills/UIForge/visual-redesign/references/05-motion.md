# Motion

This reference defines review principles only. Visual Redesign does not own web animation design or implementation, timing systems, gesture physics or animation-library selection. AnimForge owns those decisions. Use this file to identify risks and describe the desired outcome; do not implement motion from this checklist.

## Review principles

1. **Purpose:** Every nonessential animation needs a clear job—feedback, spatial continuity, state change or directing attention. If it has no job, recommend removing it.
2. **Performance:** Prefer compositor-friendly movement and opacity changes for continuous/spatial motion. Layout-driven animation can trigger repeated layout and must not be treated as compositor-only. If a required interaction needs size/layout animation, describe the behavior and ask AnimForge to choose and verify the technique.
3. **Reduced motion:** Respect `prefers-reduced-motion`. Remove nonessential decorative movement while preserving clear state changes and useful feedback through a suitable static or gentle alternative.
4. **Property scope:** Avoid `transition: all`; it can animate properties that were never intentionally selected. AnimForge should define the exact properties and timing in the project's established system.
5. **Content availability:** Content must be visible by default. JavaScript may enhance an entrance but must not be required for the content to appear.
6. **Interruptibility:** Gesture-driven interactions should remain responsive to input during movement. Do not lock input during a transition; the motion specialist should preserve continuity when users reverse or interrupt a gesture.

## Patterns to flag

- Repeated fade/slide entrances on every section or card.
- Decorative bounce, elastic easing or scale-on-hover without a meaningful interaction.
- Auto-scrolling marquees and logo belts that hide ordinary static content or demand attention without a live/time-based purpose.
- Pulsing indicators that do not represent genuinely live data.
- Fake typing cursors, floating loops, parallax and scroll-linked movement used only as atmosphere.
- Scroll-reveal systems that leave content at `opacity: 0` when JavaScript or an observer fails.

A genuinely live or time-based ticker can be an exception when movement communicates changing information. Keep a readable static/fallback presentation, do not hide essential content, and route implementation, pause behavior and reduced-motion handling through AnimForge.

## Handoff

When motion is in scope, record only:
- What changes and why.
- What triggers it (user action, state change, scroll or time-based data).
- Whether it is essential or decorative.
- What remains visible and usable with reduced motion.

Do not copy timing tables, easing curves, spring parameters or animation code into a Visual Redesign plan. Reuse the project's established motion system and let AnimForge select the implementation.
