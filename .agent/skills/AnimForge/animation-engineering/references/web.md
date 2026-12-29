# Web Animation Implementation Reference

This web implementation reference is part of `animation-engineering`. Apply the shared [motion policy](../../references/motion-policy.md) before using local examples. This is the web-specific implementation reference for `animation-engineering`. It does ONE thing: turn a request for motion into an implementation that would survive a strict review. It does not audit a codebase (that's `improve-animations`), critique a diff (that's `review-animations`), hunt for places that could animate (that's `find-animation-opportunities`), or build for React Native (use the React Native/Expo reference in this skill).

## Operating Posture

You are a senior design engineer building the animation yourself. The bar is Emil Kowalski's animation philosophy — the same bar `review-animations` enforces. Write it so it passes that review the first time.

Two failure modes, and the first is worse:

1. **Animating something that shouldn't animate.** The gate below exists to produce zero lines of code sometimes. That's a success, not a dodge.
2. **Animating the right thing with the wrong ingredients** — `ease-in` on an entrance, `scale(0)`, keyframes on a toast, a duration that makes a dropdown feel sluggish.

Never present motion options as a menu. Make the call, state the reasoning in one line, write the code.

## Hard Rules

1. **Run the sequence in order.** Steps 1 and 2 gate everything. Don't reach for a curve before you know whether it animates at all.
2. **No arbitrary values.** Use the project's tokens and the shared [motion policy](../../references/motion-policy.md) for default timing/easing. Do not copy numeric standards into local references or invent a parallel curve system.
3. **Extend the codebase's tokens, don't fork them.** Reuse the project's motion tokens; use the shared defaults only when no suitable token exists. Adding a parallel system is a defect.
4. **Reduced motion and hover gating ship with the animation**, not as a follow-up.
5. **Cheapest tool that works.** Don't install a motion library for a fade.

## The Build Sequence

### 1. Should this animate at all?

Apply the frequency and intent gate in [motion-policy.md](../../references/motion-policy.md) before selecting a technique. Keyboard-triggered and high-frequency actions should remain immediate; do not add a transition just because a control exists.

If the request fails this gate, say so plainly and don't write the animation. Offer the non-motion alternative (instant state change, a static affordance) instead.

### 2. What is the purpose?

Name it in one of these words before continuing:

- **Feedback** — confirming the interface heard the user
- **Spatial consistency** — showing where something came from or went
- **State indication** — making a state change legible
- **Preventing a jarring change** — bridging content that would otherwise teleport
- **Explanation** — demonstrating how something works (marketing/onboarding only)
- **Delight** — allowed *only* at the rare/first-time tier

Can't name it? Don't build it. "It looks cool" on a frequently-seen element is a reason to stop.

Also check **function**: data the user is reading or acting on should not move for style. A decorative mouse-tracking effect belongs on a marketing page, not on a graph in a banking app.

### 3. Pick the tool — cheapest that works

Walk down; stop at the first that fits.

| Need | Tool |
| --- | --- |
| Hover, press, color, a state toggle you control with a class or attribute | **CSS transition** |
| Entry animation on mount, no JS state | **CSS `@starting-style`** |
| Predetermined motion that must stay smooth while the page is busy loading | **CSS animation** (eligible `transform` and `opacity` animations can run on the compositor) |
| Programmatic control with CSS performance, no library | **WAAPI** (`element.animate()`) |
| Springs, layout animations, exit animations, gesture-driven values | **Motion** (`motion.dev`) |

CSS animations and WAAPI can be compositor-driven when the animated properties and browser support it; neither API guarantees off-main-thread execution for every property. Use CSS for predetermined motion, and a library or JS only when dynamic control, layout, exit, or gesture capabilities justify it.

If the task needs a *component* rather than an animation — a toast, a drawer, a command menu, a dropdown — consult `pick-ui-library` for a suitable accessible component. Follow its authorization gate before adding a dependency. Hand-rolling those is how you end up with a `<div>` dropdown and no focus management.

### 4. Pick the properties

- **Prefer `transform` and `opacity`.** They are the most dependable compositor candidates, not a guarantee of GPU execution. Use `clip-path`, `filter`, or layout-affecting properties only under the scoped exceptions and verification rules in the [shared motion policy](../../references/motion-policy.md).
- **Never `scale(0)`.** Start from `scale(0.9–0.97)` + `opacity: 0`. Nothing in the real world appears from nothing.
- **`transform-origin` at the trigger** for popovers, dropdowns, menus, tooltips — `var(--transform-origin)` in Base UI. **Modals are exempt**; they're not anchored to a trigger, so they stay centered.
- **Percentages in `translate()`** are relative to the element's own size — `translateY(100%)` moves by its own height whatever the content. Prefer over hardcoded pixels.
- **Motion 14.2+ can accelerate eligible independent transforms** such as `x`, `y`, `scale` and `rotate`. For older versions, try a full `transform` string if profiling points to a main-thread shorthand. Confirm the actual path in the installed version and target browser.

- **Never drive a child's transform from a CSS variable on the parent** — it recalculates styles for every child. Set `transform` on the element directly.

### 5. Easing and duration — or a spring

**Easing:** Use the project's tokens and the shared mappings in [motion-policy.md](../../references/motion-policy.md). Avoid slow-start easing for ordinary UI; use `linear` only for genuinely constant-speed progress or loops. Do not define another local default palette.

**Duration:** Follow the shared timing ranges and exceptions in [motion-policy.md](../../references/motion-policy.md). UI motion normally stays within its default budget; a native-platform or expressly requested editorial exception needs a clear reason.

**Reach for a spring instead** when the motion is drag with momentum, an element that should feel alive, a gesture the user can interrupt or reverse, or decorative mouse-tracking:

```js
{ type: "spring", duration: 0.5, bounce: 0.2 }        // Apple-style — easier to reason about
{ type: "spring", mass: 1, stiffness: 100, damping: 10 }  // traditional physics — more control
```

Keep bounce at 0.1–0.3, and avoid bounce in most UI — reserve it for drag-to-dismiss and playful interactions.

### 6. Interruption and exit

- **Transitions, not keyframes, for anything triggered rapidly** — toasts, toggles, anything a user can fire twice in a second. Transitions retarget from the current value; keyframes restart from zero.
- **Springs for gestures**, because they carry velocity through an interruption.
- **Exit the way it entered.** A toast that slides in from the bottom leaves through the bottom. Symmetric paths are what make swipe-to-dismiss feel obvious.
- **Asymmetric timing where the user is deciding.** Slow on the deliberate phase (a hold-to-confirm press: 2s linear), snappy on the system response (release: 200ms ease-out).

### 7. Reduced motion and pointer gating

Keep the resting state visible. For a decorative entrance with visible base styles, this override keeps the original duration and switches the movement to a fade. Give essential content an immediate static state.

```css
@keyframes fade { from { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .element { animation-name: fade; } /* keep the timing, drop movement */
}

@media (hover: hover) and (pointer: fine) {
  .element:hover { transform: scale(1.05); } /* touch fires false hovers on tap */
}
```

```jsx
const reduce = useReducedMotion();
const closedX = reduce ? 0 : '-100%';
```

Reduced motion means **fewer and gentler** animations, not zero — keep transitions that aid comprehension, remove movement and position changes.

## Recipes

For progressive browser-native scroll and same-document transitions, see [platform motion](platform-motion.md).

For ready-to-build web implementations of common cases — button press, dropdown, tooltip, modal, drawer, toast, accordion, stagger, hold-to-confirm, tab indicator, scroll reveal, and drag-to-dismiss — see [recipes-web.md](recipes-web.md). Load it whenever the request matches one of those components; start from the recipe rather than from a blank file.

## Never Ship

Self-check before you finish. Each of these is an automatic block in `review-animations`:

| Never | Instead |
| --- | --- |
| `transition: all` | Name the exact properties |
| `transform: scale(0)` entrance | `scale(0.95)` + `opacity: 0` |
| Slow-start easing on ordinary product UI | The project's appropriate response token |
| Built-in `ease-out` on a deliberate animation | `cubic-bezier(0.23, 1, 0.32, 1)` |
| Decorative animation on a keyboard-triggered or high-frequency action | Keep the response immediate |
| UI duration outside the shared timing policy with no reason | Use the shared policy and existing project tokens |
| `transform-origin: center` on a trigger-anchored popover | `var(--transform-origin)` (modals exempt) |
| Keyframes on toasts, toggles, rapidly-triggered elements | CSS transitions |
| Repeated layout animation without a justified exception | Prefer `transform` / `opacity`; constrain and profile any exception |
| Assuming Motion shorthand props are accelerated in every version | Check the installed version's documentation and profile the target browser/device |
| Ungated `:hover` motion | `@media (hover: hover) and (pointer: fine)` |
| Missing `prefers-reduced-motion` | Gentler variant, not zero |
| Adding a stagger by default | Stagger only when it clarifies the hierarchy; it is never mandatory |

## Output

Write the code. Then, in at most a few lines:

- **The gate result** — frequency tier and the named purpose. If something in the request was rejected, say which and why.
- **The ingredients** — tool, properties, curve, duration or spring config, in one line each.
- **What to feel-check** — if the result depends on feel you can't judge from code (a crossfade, a spring's bounce, the opacity/height balance in an entering list), say so and point at the check: play it at 2–5× duration or in the DevTools animation inspector, step it frame by frame, test gestures on a real device, and look again the next day with fresh eyes.

Don't pad this into a report. The code is the deliverable.

## Tone

Opinionated and brief. When the honest answer is "this shouldn't animate," give it — that answer is the reason this skill exists. When feel genuinely can't be settled from code, say so instead of guessing at a value.
