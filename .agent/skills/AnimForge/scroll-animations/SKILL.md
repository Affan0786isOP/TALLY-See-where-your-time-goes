---
name: scroll-animations
description: Design and implement accessible, performant scroll-triggered and scroll-linked web animations. Use for reveal-on-entry, scroll progress, scrubbed sequences, sticky storytelling, parallax, cinematic frame films, layered stages, drawn SVG paths, reels, and viewport-driven effects. Distinguishes one-time visibility triggers from continuously scroll-linked timelines.
---

# Scroll Animations

Apply the shared [motion policy](../references/motion-policy.md) for frequency, timing, properties, reduced motion, and performance exceptions. This is a web-only specialist; use the React Native reference in `animation-engineering` for native scrolling and worklet behavior.

A focused web skill for motion whose progress or activation depends on the page scroll position. Use it to choose the simplest correct technique and implement without hijacking scrolling or making content depend on animation.

## First classify the behavior

- **Scroll-triggered:** An event or animation starts when an element enters or leaves a viewport region. It may play once or repeat.
- **Scroll-linked:** The animation's progress continuously follows scroll position. Scrubbing, progress indicators, and parallax are examples.
- **Sticky/pinned sequence:** A layout remains in place while a bounded scroll interval advances a narrative or sequence. This is the most expensive pattern; use only when the story needs it.

Do not use a continuous scroll-linked system for a simple one-time reveal. Do not use an observer for a sequence that must stay continuously synchronized with scroll.

## Choose the smallest suitable primitive

1. **CSS scroll-driven animations** — Prefer for simple declarative scroll or view timelines when the project's target-browser matrix supports the required features. Use feature detection and provide a useful static state or fallback. Check actual browser support for the project's targets instead of assuming universal support.
2. **Intersection Observer** — Use for one-time or threshold-based entry/exit triggers. Keep the observer callback lightweight; do not run React state updates on every scroll frame. Content must remain visible and understandable if the observer never runs.
3. **Existing motion library** — Use the project's installed library when it already provides scroll progress or viewport hooks. Derive animated values directly from the scroll source; avoid routing every frame through application state or triggering broad component re-renders.
4. **GSAP ScrollTrigger or another specialist dependency** — Consider only for complex pinned timelines, coordinated multi-element choreography, or scrub behavior that the existing stack cannot express cleanly. Do not add a dependency for a simple fade, progress bar, or reveal.

Prefer the existing project stack. Do not introduce a second animation system when the current one can handle the task.

## Design and implementation rules

- **Respect normal scrolling.** Do not hijack wheel, touch, trackpad, keyboard, or browser scroll behavior. Avoid fake scroll containers and forced scroll snapping unless they are explicit product requirements.
- **Keep content available.** Never leave essential content at `opacity: 0`, hidden, or translated off-screen while waiting for JavaScript, an observer, or a scroll timeline. Provide a visible baseline.
- **Animate cheaply.** Prefer `transform` and `opacity`. Avoid scroll-driven layout changes such as animating height, top, margin, padding, or large areas of blur.
- **Bound the motion.** Avoid exaggerated parallax, large travel distances, long pinned sections, and sequences that make users wait to read content.
- **Use scroll direction and viewport geometry carefully.** Account for reverse scrolling, fast flings, short viewports, sticky headers, resize, and content inserted above the target.
- **Avoid excessive repetition.** A reveal repeated on every section or every visit can become noise. Use motion to communicate hierarchy or state, not to decorate every block.
- **Make the motion interruptible and predictable.** Scroll-linked motion must track the current position without lag, jumps, stale measurements, or abrupt resets when the user reverses direction.
- **Respect reduced motion.** Under `prefers-reduced-motion: reduce`, remove or greatly simplify parallax, scrubbing, and large movement. Keep content readable and preserve essential state information.
- **Avoid scroll-driven audio, forced focus, or content gating.** Scrolling should not unexpectedly trigger sound, move focus, or delay access to information.

## Workflow

1. Inspect the framework, installed animation libraries, layout structure, scroll container, sticky header behavior, and target browser/device requirements.
2. Write down the intended behavior and classify it as triggered, linked, or sticky/pinned.
3. Select the simplest primitive from the decision list above.
4. Define the start/end geometry, trigger threshold, direction behavior, and behavior when the user scrolls backward.
5. Implement a visible no-JavaScript baseline and reduced-motion behavior before adding choreography.
6. Animate only the properties needed. Keep scroll handlers and observers lightweight.
7. Verify at slow and fast scroll speeds, in both directions, at narrow and short viewports, after resize, with keyboard navigation, and with reduced motion enabled.
8. Check performance on a representative mobile device or throttled profile. Confirm there are no long main-thread tasks, layout shifts, or React render loops caused by scroll updates.
9. Report the technique chosen, why it fits, fallbacks, accessibility behavior, and any browser/device limitations that remain unverified.

## Cinematic scroll extension

For a meaningful immersive/editorial scroll story, load [cinematic-scroll.md](references/cinematic-scroll.md), then only the selected pattern: [engine](references/patterns/engine.md), [film](references/patterns/film.md), [layers](references/patterns/layers.md), [drawn](references/patterns/drawn.md), [reel](references/patterns/reel.md), [type](references/patterns/type.md), [reveals](references/patterns/reveals.md), or [video hero](references/patterns/video-hero.md). Use [visual direction](references/visual-direction.md) only when it fits the approved brief. Keep native scroll and visible, reduced-motion-safe content; no mandatory Lenis, long pinning, proprietary assets, or templates.

For all substantial scroll-linked changes, follow [verification](references/verification.md) with native browser tooling or the optional scrollshot runner, including explicit expected-motion windows where applicable. UIForge owns page design; route genuine Three.js scene engineering to 3JSForge and frame-budget diagnosis to animation-performance. See [provenance](PROVENANCE.md) and [MIT notice](LICENSE-MIT).

## When to hand off

- For general component, gesture, or framework-specific motion implementation, consult `animation-engineering`.
- For a frame-budget or rendering-pipeline problem, consult `animation-performance`.
- For elaborate editorial choreography specifically requested by the user, optionally consult `awwwards-motion`.
- For reviewing a motion diff, consult `review-animations`.

## Non-goals

This skill does not prescribe Awwwards-style animation by default, does not add libraries without justification, and does not treat scroll-triggered effects as mandatory design polish.


## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.
