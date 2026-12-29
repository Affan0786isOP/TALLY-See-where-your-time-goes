# Motion Quality Gates & Anti-Patterns

## Phase 4: Motion Diff

Compare your animations against the Motion Brief and Timing Sheet. Walk through every category. Any FAIL blocks delivery.

### Coverage Check (Run First — No Animation Quota)

Use the Motion Brief to identify which elements are meant to move. This checklist validates coverage of the agreed choreography; it does not require every static element to animate.

| Check | PASS/FAIL |
|---|---|
| Every animation explicitly requested or justified in the brief is accounted for | |
| Content remains visible and usable if animation initialization fails | |
| Functional data and frequently used controls remain immediate unless motion has a clear state/feedback purpose | |
| Hover-only effects are limited to hover-capable fine pointers | |
| Focus, keyboard, and touch interactions remain usable without animation | |
| Scroll motion is selective and does not hold content back | |
| Reduced-motion behavior is implemented for every movement effect | |
| No extra motion was added solely to fill a visual gap or satisfy this checklist | |

A static element is not a failure. Add motion only when the brief and user experience give it a reason.

### Feel Check

| Check | PASS/FAIL |
|---|---|
| Any optional entry sequence remains concise and never delays content or primary actions | |
| Essential content remains visible and usable without waiting for an entrance animation | |
| When a stagger is used, it follows visual hierarchy; static groups are valid | |
| Scroll reveals trigger at a natural point (~15-20% element visibility) | |
| Hover feedback is prompt and follows the shared timing policy; hover-only behavior is gated to fine pointers | |
| No animation feels "slow" or makes the user wait | |
| No animation draws attention to ITSELF rather than to the content | |
| **Cohesion test:** mute the page to just motion (blur your eyes). Do ALL animations feel like they belong to the same family? Same speed range, same intensity, same personality? | |
| **The compound test:** does the page feel "premium" without any single animation being showy? The goal is 20 invisible correct choices, not 1 theatrical one | |

### Easing Check

| Check | PASS/FAIL |
|---|---|
| Easing uses project tokens or the explicitly selected optional Awwwards palette; constant-speed loops may use linear | |
| Justified entrances use the selected entry token consistently | |
| Any hover interactions use the selected utility token and are gated to fine pointers | |
| State transitions use the selected state-change token consistently | |
| Easing palette is consistent across the entire page | |

### Performance Check

| Check | PASS/FAIL |
|---|---|
| Animated properties follow the shared property tiers; paint/layout exceptions are justified, constrained, and profiled | |
| Layout-sensitive properties are avoided by default; any exception is constrained and profiled under the shared policy | |
| No `transition: all` anywhere - every transition specifies exact properties | |
| `will-change` is applied only to elements that are actively animating | |
| `will-change` is removed after animation completes (for one-shot animations) | |
| No `backdrop-filter` on scrolling elements (only fixed/sticky) | |
| Scroll listeners use `{ passive: true }` | |
| Motion meets the target device's refresh-rate frame budget under representative load | |
| No layout thrashing (reading layout → writing layout in a loop) | |
| Motion shorthand acceleration is not assumed; verify the installed version and profile the actual animated properties | |
| No CSS variable on a parent driving child transforms (e.g., `--swipe-amount`) - set `transform` directly on the element to avoid style recalculation storms | |

### Accessibility Check

| Check | PASS/FAIL |
|---|---|
| All motion respects `prefers-reduced-motion: reduce` | |
| Reduced motion removes nonessential travel, parallax, and overshoot; content remains immediately available | |
| Hover animations gated behind `@media (hover: hover) and (pointer: fine)` - touch devices fire hover on tap, causing false activation | |
| Split text has `aria-label` preserving the original text | |
| No essential information is conveyed ONLY through animation | |
| Focus states are visible and not obscured by animations | |
| Auto-playing animations (marquee, floats, gradients) can be paused (WCAG 2.2.2) | |
| Custom cursor does not appear on touch devices | |

### Technical Check

| Check | PASS/FAIL |
|---|---|
| Scroll reveal uses IntersectionObserver, not scroll event listener | |
| Scroll-linked animations use `scrub` (not triggered by scroll events) | |
| Touch devices have `smoothTouch: false` if using Lenis | |
| No scroll-jacking (overriding native scroll behavior) without clear justification | |
| Parallax is disabled on mobile (too janky on underpowered devices) | |
| Custom cursor is disabled on mobile/touch | |
| No preloader hides essential content or introduces artificial delay | |
| No FOUC (flash of unstyled content) before animations initialize | |

### Composition Check

| Check | PASS/FAIL |
|---|---|
| Maximum 2-3 complex animations running simultaneously on screen | |
| No competing motion (two elements fighting for attention at the same time) | |
| Ambient motion (floats, gradients) does not compete with interactive motion | |
| Animation density matches the Motion Brief (minimal/moderate/rich) | |
| **Personality lock held:** every animation on the page belongs to the locked personality (Surgical/Physical/Cinematic). Zero personality drift. | |
| Optional three-curve palette constraint is respected only if it was explicitly chosen for this project | |
| **Intensity consistency:** related interactions use a coherent motion language; unrelated components need not share identical distance or delay values. | |
| Signature micro-animations are limited to zero through three focal elements, only when the brief calls for them | |

---

## The Anti-Patterns

These are the specific failures that turn premium motion into amateur animation. Check for all of them.

### ❌ The Franken-Motion
Different sections use incompatible easing families and intensities, making the page feel assembled from unrelated parts. **Fix:** Lock a coherent motion personality and reuse existing project tokens. Apply the optional three-curve constraint only if the brief selected it; never create extra tokens merely to satisfy a palette count.

### ❌ The Slow Reveal
Everything fades in over 1.5 seconds. The page feels like it's buffering. **Fix:** Use the shared timing budget for product UI; an expressly requested editorial reveal may be longer only while content stays visible and interaction is not delayed.

### ❌ The Scroll Carnival
Every selected element has a different animation: this one slides left, that one bounces, this one rotates in. **Fix:** When scroll reveals are justified, use one restrained pattern for the selected sections. Leaving other content static is correct.

### ❌ The Hover Disco
Buttons scale to 1.1x, cards rotate, links flash different colors. **Fix:** Hover effects should be subtle: 2px lift + shadow expansion for cards, background-color shift for buttons. The user shouldn't be startled.

### ❌ The Parallax Soup
Five layers of parallax on every section. Foreground, midground, background, all moving at different speeds. **Fix:** Keep parallax sparse and subtle, respect reduced motion, and test it on representative devices. Remove or reduce it where it affects comfort or frame delivery.

### ❌ The Text Disassembly
Every heading character-splits and reassembles from random positions. **Fix:** Treat text splitting as a rare signature technique for one focal heading at most. Other headings and body copy may remain static.

### ❌ The Infinite Preloader
A full-screen preloader hides content while decorative choreography plays. **Fix:** Keep a visible page baseline, show only a genuine loading state, and never add artificial delay or wait for an entrance animation before exposing content.

### ❌ The Missing Reduced Motion
No reduced-motion behavior exists. **Fix:** Follow the shared policy: remove nonessential travel, parallax, overshoot, and choreography while retaining a usable static state; an opacity fade is not mandatory.

### ❌ The Layout Animator
Animating layout properties without a reason, or over a large subtree on every frame. **Fix:** Prefer `transform` and `opacity`; use only the constrained exceptions in the shared motion policy and verify their cost.

---

## Framework Decision Matrix

| If the project uses... | Use this motion stack |
|---|---|
| **Vanilla HTML/CSS/JS** | CSS keyframes + transitions + IntersectionObserver. Add GSAP only for scroll-pinning or complex timelines |
| **React (no framework)** | Framer Motion (`motion/react`). It handles AnimatePresence, layout animations, and gesture detection |
| **Next.js** | Existing Motion library + View Transitions API when justified and supported |
| **Vue** | `<Transition>` / `<TransitionGroup>` components + GSAP for scroll |
| **Astro** | View Transitions API (built-in) + CSS animations + GSAP for scroll |
| **Svelte** | Built-in `transition:` and `animate:` directives + GSAP for scroll |

**When to reach for GSAP:**
- Scroll-pinned (sticky) sequences where content changes as you scroll
- Horizontal scroll sections
- Complex timelines with overlapping animations
- Text splitting with the SplitText plugin when the installed GSAP version supports it

**When CSS is enough:**
- Entry animations (keyframes + animation-delay)
- Hover states (transitions)
- Simple scroll reveals (IntersectionObserver + CSS transitions)
- Floating/ambient motion (keyframes + infinite)
- Accordion/tab state changes (transitions)

---

## Creative Quality Principles

These principles apply to the optional editorial direction, but the shared motion policy, target platform, and project constraints remain authoritative.

> **Spring physics are optional, not mandatory.** Use CSS `linear()` or Motion springs when the requested interaction benefits from spring-like arrival or momentum. Discrete state changes and simple entrances may use the project's normal transition tokens.

> **Every curve needs a reason.** Material 3 Expressive is one possible style reference, not a universal minimum. Preserve project tokens unless the user explicitly requests a different visual direction.

> **Every curve is a conscious choice.** The same 400ms animation with `ease`, `cubic-bezier(0.16, 1, 0.3, 1)`, and a spring `linear()` produces three completely different emotional responses: generic, professional, and alive. You must be able to justify WHY you chose each curve.

> **Stagger is optional.** Use it only when sequence clarifies hierarchy or causality. A static group or simultaneous appearance is often more usable, especially for functional content.

> **Motion is restraint with intensity.** The most awarded sites have fewer animations, not more - but each one is more sophisticated. A single spring-physics text reveal with word masking is worth more than 20 generic fade-ins. Quality over quantity, always.

> **Performance is non-negotiable.** Use the shared property tiers; do not assume `filter` is compositor-only. Test on representative hardware and account for the target refresh rate. If profiling shows missed frames, simplify until the interaction meets the device frame budget. Use `will-change` only when measured evidence justifies it.

> **Reduced motion is not optional.** Every movement effect follows platform reduced-motion preferences. Remove nonessential movement, parallax, overshoot, and scroll choreography; preserve visible content and a useful static state. A fade is optional, not a required fallback.

> **The acid test.** Take a screenshot of your page. Put it next to apple.com, linear.app, vercel.com, or stripe.com. If your motion design looks like it belongs on a different planet, start over. If it looks like it could be a page on one of those sites, you've passed.
