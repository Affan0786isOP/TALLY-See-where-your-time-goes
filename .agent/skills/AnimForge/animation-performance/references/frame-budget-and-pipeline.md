# Frame Budget & Rendering Pipeline

## The Frame Budget

60fps is what the brain reads as fluid motion and matches most refresh rates. It gives the browser **16.7ms** (1000/60) per frame. On a 120Hz screen, it's **8.3ms**. Design against the smaller number.

For scale: a layout recalculation on a complex page can take over 100ms. That isn't one missed frame, it's a dozen.

Two things decide whether you stay inside the budget:

1. **What you animate**: how much work each frame costs.
2. **Where it runs**: whether that work can be blocked by everything else the page is doing.

## What You Animate

To show a visual change, the browser runs up to three steps:

- **Layout**: calculate the size and position of every element.
- **Paint**: draw the page into layers.
- **Composite**: put those layers on screen.

Every property enters this pipeline at one of three points, and the cost differs by an order of magnitude:

| Tier | Properties | Cost |
| --- | --- | --- |
| Reliable compositor candidates | `transform`, `opacity` | Most dependable candidates for compositor-driven motion; promotion is still browser- and context-dependent. |
| Context-dependent / paint-sensitive | `filter`, `clip-path`, `box-shadow`, `border-radius`, `color`, `background-color` | May require paint or composite differently across browsers, content, and devices. Measure rather than assuming acceleration. |
| Layout + paint + composite | `width`, `height`, `padding`, `margin`, `top`, `left`, `border-width`, grid/flex dimensions | Can trigger layout and move surrounding content on every frame. Use only for a justified, constrained exception. |

`transform` and `opacity` change how an element looks, not where it sits in the document flow, so nothing needs re-measuring. Other properties are not a portable 'composite-only' tier. Their cost depends on browser, layer size, content, and rendering conditions; test the target matrix.

**Swapping down a tier:**

| Instead of | Animate |
| --- | --- |
| `width` / `height` / `padding` to grow or shrink | `scale()` if scaling children and preserving the original layout space is appropriate |
| `top` / `left` / `margin` to move | `translate()` (percentages are relative to the element's own size) |
| Discrete hide after a fade | Animate `opacity`, then apply `visibility: hidden` once the fade completes so the hidden element stops receiving input |
| `box-shadow` | Consider `filter: drop-shadow(…)` only after profiling; neither technique is universally cheaper |

The last one is the one people miss. An animated shadow looks harmless but repaints the element every frame.

Two things follow:

- **Layout animations can be valid, but need evidence.** A measured accordion or a small, absolutely positioned indicator may justify layout-affecting motion when it materially improves continuity. Constrain its scope and profile it on target devices; do not treat the exception as a general recipe.
- **Layout properties also move the wrong things.** Animating a sidebar's `margin-left` pushes the content beside it on every frame; `translateX` doesn't. For a dashboard next to an opening sidebar, that's the whole page re-laid-out 60 times a second.

## Where It Runs

**JavaScript always runs on the main thread.** An animation driven by `requestAnimationFrame` competes with everything else the browser is doing. When the main thread is busy, the animation's code can't run and the frame is late.

| Driver | Thread |
| --- | --- |
| JS + `requestAnimationFrame` (GSAP, Motion layout animations) | Main thread, always |
| Web Animations API (`element.animate()`, Motion's `animate()` and `motion/react` components) | Can be hardware-accelerated |
| CSS transitions and keyframes | Can be hardware-accelerated |

When the browser promotes a supported animation to the compositor, it can continue while main-thread JavaScript is busy. This is conditional, not guaranteed. "JS" and "main thread" aren't synonyms: a JavaScript library may hand eligible properties to WAAPI, while a requestAnimationFrame loop remains main-thread work.

Most dependable candidates: `transform` and `opacity`. Acceleration of `filter` and `clip-path` is browser- and effect-dependent; `background-color` commonly requires paint. Profile the actual implementation.

**The pattern to watch for is motion that runs while the page is doing heavy work**: page transitions, tab indicators during navigation, anything that fires alongside data fetching or hydration. Vercel's dashboard animated its active tab indicator with a Framer Motion shared layout animation. The browser was loading the next page at exactly that moment, so it dropped frames. Moving it to a CSS animation fixed it.

Motion 14.2+ can run eligible independent transforms (such as `x`, `y`, `scale` and `rotate`) on its accelerated path. Older versions may require a full `transform` string for that path. Check the installed version and profile the exact properties and browser before choosing.

Do not assume a shorthand such as `x`, `y`, `scale`, or `rotate` uses the same rendering path across Motion versions. Likewise, layout animations, update callbacks, inertia, and continuously driven motion values may still require main-thread or JavaScript work. Profile the actual interaction under representative load.

**Acceleration is progressive enhancement.** Browsers silently decline it under conditions that change between versions; Chrome, for example, historically didn't accelerate percentage-based transforms. That's not a reason to stop using `translateY(100%)`. Percentages are the right call for elements of unknown size (it's how Sonner and Vaul position toasts and drawers), and correctness beats a best-effort optimization.

## React: Don't Animate Through State

Animation libraries animate outside React's render cycle, so they're fine. The trap is a hand-rolled animation that calls `setState` every frame: the component re-renders every 16.7ms and the render alone blows the budget.

```jsx
// Drops frames: one re-render per frame
setY(nextY);

// Smooth: no re-render
ref.current.style.transform = `translateY(${nextY}px)`;
// or with a motion value: y.set(nextY)
```

Look for state updates inside `requestAnimationFrame`, `pointermove`, `scroll`, or drag handlers.

## Two Traps That Look Correct

Both of these use `transform` and still drop frames.

**Inherited CSS variables.** Vaul's drag got laggy once a drawer held more than ~20 items, with no re-renders involved. The drag distance was written to a CSS variable that `translateY()` read:

```js
// Recalculates styles for every descendant, every frame
const style = { "--swipe-amount": `${draggedDistance}px` };

// Only touches this element
const style = { transform: `translateY(${draggedDistance}px)` };
```

CSS variables inherit, so changing one on a parent triggers style recalculation for every child. The more content, the slower each frame. Suspect this whenever a `transform` animation degrades as content grows.

**Blur.** `filter: blur()` can become expensive, especially in Safari. Follow the shared policy: keep animated blur localized and usually around 2–5px; treat 20px as an upper warning boundary, not a safe allowance.

## `will-change`

A browser can hand an animation from the CPU to the GPU mid-flight, and that hand-off can make the element shift by a pixel at the start or end. `will-change` promotes the element up front so no hand-off happens:

```css
.drawer {
  will-change: transform;
}
```

**Add it only once you see the shift or measured dropped frames.** Browsers already promote elements animating `transform` or `opacity`, so on the common path it does nothing, and every promoted layer costs GPU memory. Put it on the element that animates, never on `*` or large containers.

Where it may earn its place is a measured layer-promotion shift or expensive localized effect. Keep the layer small and remove the hint when it is no longer needed; promotion consumes memory and does not make an intrinsically expensive effect free.

## Should You Avoid JS Animation?

No. Main-thread animation only suffers when the page is busy during it, which is rare, and now you know how to spot it.

Framer Motion gives you things CSS can't: real springs, shared layout animations, exit animations for unmounted components, momentum gestures. The question is whether you need those, not whether JS animation is allowed.

**The working split:** CSS for simple motion and anything that plays while the page is busy; Framer Motion for complex, interruptible, gesture-driven motion.
