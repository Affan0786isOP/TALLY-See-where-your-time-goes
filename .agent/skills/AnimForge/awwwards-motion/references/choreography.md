# Easing Palettes, Spring Tiers & Timing Sheets

This is an optional editorial palette, not the DevForge default. Follow the shared [motion policy](../../references/motion-policy.md) first; preserve project tokens when they exist. Use this creative palette only when the user explicitly requests this style, and never treat the examples as instructions to animate every section.

## Phase 2: Choreography

Motion is choreography. Each selected element has an entrance cue, a duration, an easing curve, and a relationship to the other selected elements. This phase creates the timing sheet - the score for the motion the brief actually needs.

### → The Easing Palette

This is the central creative option in this reference. The easing palette defines the emotional language of the selected choreography. Using the wrong curve is like playing a wrong note in a symphony - even non-musicians can feel it.

The palette has THREE tiers, ordered by quality. Use the highest tier your browser support allows.

---

**TIER 1: Spring Physics via CSS `linear()` — Expressive Option**

CSS `linear()` can approximate a sampled spring response with overshoot and settle. It is one expressive option for supported target browsers, not a universal quality requirement or a substitute for a native spring when direct manipulation is involved.

```css
/* BLUEPRINT: Spring-based easing palette via CSS linear()
   WHY: Real spring physics create motion that feels PHYSICAL.
   Objects in the real world don't follow cubic-bezier curves -
   they have mass, momentum, and elasticity. Springs overshoot
   their target and settle back, which reads as "alive" to the
   human eye. This can create a tactile feel when the interaction benefits from spring-like movement.

   These curves were generated from spring physics simulations
   with specific mass/stiffness/damping parameters. The linear()
   function plots the spring's position at discrete time steps,
   which the browser interpolates smoothly between. */

:root {
  /* Snappy spring for a selected focal entrance.
     Unit step from rest: mass=1, stiffness=400, damping=30.
     First peak: 2.8% overshoot. The final stop settles to 1. */
  --awwwards-spring-snappy: linear(
    0, 0.0774 4.00%, 0.2461 8.00%, 0.4384 12.00%, 0.6161 16.00%,
    0.7615 20.00%, 0.8699 24.00%, 0.9441 28.00%, 1.0050 34.00%, 1.0263 40.00%,
    1.0284 43.18%, 1.0229 50.00%, 1.0100 60.00%, 1.0021 70.00%, 0.9995 80.00%,
    0.9992 90.00%, 1
  );
  --awwwards-spring-snappy-duration: 0.55s;

  /* Smooth spring for a selected editorial position change.
     Unit step from rest: mass=1, stiffness=200, damping=24.
     First peak: 0.6% overshoot. The final stop settles to 1. */
  --awwwards-spring-smooth: linear(
    0, 0.0626 4.00%, 0.2003 8.00%, 0.3607 12.00%, 0.5147 16.00%,
    0.6480 20.00%, 0.7558 24.00%, 0.8383 28.00%, 0.9218 34.00%, 0.9692 40.00%,
    1.0010 50.00%, 1.0065 59.97%, 1.0065 60.00%, 1.0047 70.00%, 1.0023 80.00%,
    1.0008 90.00%, 1
  );
  --awwwards-spring-smooth-duration: 0.7s;

  /* Bouncy spring for an occasional, small accent.
     Unit step from rest: mass=1, stiffness=500, damping=18.
     First peak: 25.1% overshoot. The final stop settles to 1. */
  --awwwards-spring-bouncy: linear(
    0, 0.0876 4.00%, 0.2994 8.00%, 0.5629 12.00%, 0.8189 16.00%,
    1.0275 20.00%, 1.1684 24.00%, 1.2390 28.00%, 1.2513 30.70%, 1.2359 34.00%,
    1.1551 40.00%, 1.0011 50.00%, 0.9377 60.00%, 0.9582 70.00%, 0.9976 80.00%,
    1.0154 90.00%, 1
  );
  --awwwards-spring-bouncy-duration: 0.5s;

  /* 4. MATERIAL 3 EMPHASIZED - Google's expressive motion standard
     Source: Material Design 3 motion spec (legacy cubic-bezier fallback)
     Character: Fast start followed by a long, gentle deceleration.
     This is the M3 "emphasized" transition for container transforms,
     shared element transitions, and FAB expansions.
     Use on: container morphs, expand/collapse, shared transitions. */
  --awwwards-m3-emphasized: cubic-bezier(0.05, 0.7, 0.1, 1.0);
  --awwwards-m3-emphasized-duration: 0.5s;

  /* Editorial spring alternative to the emphasized easing.
     Unit step from rest: mass=1, stiffness=300, damping=22.
     First peak: 7.6% overshoot. The final stop settles to 1. */
  --awwwards-m3-spring: linear(
    0, 0.0720 4.00%, 0.2373 8.00%, 0.4357 12.00%, 0.6274 16.00%,
    0.7898 20.00%, 0.9134 24.00%, 0.9977 28.00%, 1.0622 34.00%, 1.0756 39.14%,
    1.0753 40.00%, 1.0469 50.00%, 1.0136 60.00%, 0.9972 70.00%, 0.9944 80.00%,
    0.9967 90.00%, 1
  );
  --awwwards-m3-spring-duration: 0.6s;
}
```

---

**TIER 2: Premium Cubic-Bezier Curves - STRONG FALLBACK**

For supported browsers, these named alternatives can be used when spring overshoot is inappropriate (ambient motion, background transitions, or color shifts). Prefer the project's existing tokens; these names are local to this optional Awwwards palette.

```css
:root {
  /* 6. SNAPPY DECEL - Tier 2 fallback for spring-snappy
     A decelerating fallback for the snappy spring without overshoot.
     Use when linear() is unavailable, or for secondary reveals. */
  --awwwards-ease-out: cubic-bezier(0.16, 1, 0.3, 1);

  /* 7. SMOOTH IN-OUT - for ambient position shifts
     Neither Material 3 nor Apple style - this is the Awwwards
     agency standard for smooth lateral movements, carousel
     auto-play, and background panning. */
  --awwwards-ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);

  /* 8. ENERGETIC SNAP - for hover responses, interactive feedback
     Faster than the Awwwards entry curve, designed for immediate tactile response.
     The curve front-loads 80% of the motion into the first 30% of
     the duration, creating a "snap" sensation. */
  --awwwards-ease-snap: cubic-bezier(0.22, 1, 0.36, 1);

  /* 9. DRAMATIC IN-OUT - for hero reveals, cinematic entrances
     Extremely slow start ("winding up"), explosive middle,
     graceful deceleration. Use for the ONE theatrical moment
     per page - the hero heading reveal, a page transition wipe. */
  --awwwards-ease-dramatic: cubic-bezier(0.77, 0, 0.175, 1);

  /* 10. CUBIC SPRING APPROXIMATION - bouncy without linear()
      The y2 value exceeds 1.0, causing overshoot. This is the
      closest cubic-bezier can get to a spring. Less natural than
      linear() springs but works everywhere. */
  --awwwards-ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
}
```

---

**TIER 3: Generic Keyword Easings — Use Deliberately**

For an explicitly requested Awwwards-style visual direction, prefer a small named palette when it adds cohesion. This is a style preference, not a ban on CSS keywords or on the project's existing tokens. The shared motion policy remains authoritative.

| CSS Keyword | Creative guidance | Preferred Awwwards alternative |
|---|---|---|
| `ease` | Generic; rarely communicates a deliberate feel | `--awwwards-spring-snappy` or `--awwwards-ease-out` |
| `ease-in` | Slow start can make ordinary UI feel delayed; reserve for an intentional editorial anticipation phase | `--awwwards-ease-dramatic` only for that editorial phase |
| `ease-out` | A reasonable default when no project token exists, but use the chosen palette for consistent commissioned choreography | `--awwwards-spring-snappy` or `--awwwards-ease-out` |
| `ease-in-out` | A reasonable option for position changes; project tokens take precedence | `--awwwards-spring-smooth` or `--awwwards-ease-in-out` |
| `linear` | Correct for constant-speed progress, marquees, and user-controlled hold progress | Keep `linear` for genuinely constant-speed motion |

Never use `transition: all`; name the properties intentionally. Reuse project tokens first. A named Awwwards palette is optional and local to the requested creative direction.

---

**→ The Three-Curve Maximum (CRITICAL)**

This is an optional creative constraint for an expressly commissioned Awwwards-style page. When the project benefits from a tightly locked palette, choose up to three curves (primary, secondary, utility). It is not a universal engineering rule; preserve existing design tokens and do not reject an otherwise sound animation solely for using another curve.

| Personality | Primary (entries, reveals) | Secondary (state changes, transitions) | Utility (hover, feedback, ambient) |
|---|---|---|---|
| **Surgical** | `--awwwards-ease-out` | `--awwwards-ease-in-out` | `--awwwards-ease-snap` |
| **Physical** | `--awwwards-spring-snappy` | `--awwwards-spring-smooth` | `--awwwards-ease-snap` |
| **Cinematic** | `--awwwards-ease-dramatic` | `--awwwards-spring-smooth` | `--awwwards-ease-in-out` |

If the brief explicitly chooses the three-curve constraint, stay within three curves for this optional creative palette. Otherwise, preserve the project's established tokens and do not force a palette count.

**→ How to choose between Tier 1 and Tier 2:**

| Animation type | Use this tier | Why |
|---|---|---|
| **Selected hero entrance** | Tier 1 (`--awwwards-spring-snappy`) | When the brief calls for a focal, expressive entrance. Static content is also valid. |
| **Selected scroll reveal** | Tier 1 (`--awwwards-spring-snappy`) | Only for a section where movement clarifies hierarchy or continuity. |
| **Button/card hover** | Tier 2 (`--awwwards-ease-snap`) | Hover is fast and functional. Spring overshoot on hover feels jittery. |
| **Optional button press** | Tier 2 (`--awwwards-ease-snap`) | Use subtle feedback only when it passes the shared frequency gate; a spring bounce is not the default. |
| **Optional editorial modal** | Tier 2 (`--awwwards-ease-out`) | Use a restrained entrance only when it adds spatial clarity; native/system transitions take precedence. |
| **Occasional carousel/segmented selection** | Tier 1 (`--awwwards-spring-smooth`) | Position changes may benefit from momentum and settle; not for frequent primary tab navigation. |
| **Background color shift** | Tier 2 (`--awwwards-ease-in-out`) | Color doesn't have mass. Springs on color feel wrong. |
| **Gradient animation** | Tier 2 (`--awwwards-ease-in-out`) or `linear` | Ambient motion. No spring needed. |
| **Requested editorial page transition** | Tier 1 (`--awwwards-spring-smooth`) | Only for a deliberately choreographed, user-requested transition; preserve native navigation where appropriate. |
| **Tooltip appear** | Tier 2 (`--awwwards-ease-snap`) | Fast, functional, non-theatrical. |
| **Accordion expand** | Use a bounded layout exception only when needed | Expansion should communicate state; follow the shared property and performance policy. |
| **Floating/ambient** | CSS `linear` keyword | Continuous loops don't need easing - constant speed IS correct. |

---

**→ Framer Motion / Motion spring equivalents:**

```tsx
/* BLUEPRINT: Framer Motion spring presets matching the CSS palette
   WHY: When using Framer Motion (React), use these spring configs
   instead of the CSS linear() values. Framer Motion's spring()
   computes physics natively, giving even smoother results than
   the CSS approximation. These match the FEEL of the CSS palette. */

const springs = {
  // Matches --awwwards-spring-snappy: fast, minimal overshoot
  snappy: { type: "spring", stiffness: 400, damping: 30, mass: 1 },

  // Matches --awwwards-spring-smooth: gentle, visible settle
  smooth: { type: "spring", stiffness: 200, damping: 24, mass: 1 },

  // Matches --awwwards-spring-bouncy: playful pop
  bouncy: { type: "spring", stiffness: 500, damping: 18, mass: 1 },

  // Matches --awwwards-m3-spring: Material 3 emphasized
  emphasized: { type: "spring", stiffness: 300, damping: 22, mass: 1 },

  // For hover responses (no spring, just fast decel)
  snap: { type: "tween", duration: 0.14, ease: [0.22, 1, 0.36, 1] },
};

// Usage:
// <motion.div transition={springs.snappy} />
// <motion.div transition={springs.smooth} />
```

---

**→ GSAP spring equivalents:**

```javascript
/* BLUEPRINT: GSAP spring-like easing
   WHY: GSAP doesn't use spring physics natively, but its
   CustomEase plugin can replicate the feel. For standard use,
   these "power" easings are the closest GSAP equivalents. */

// snappy: "power3.out" or CustomEase
// smooth: "power2.inOut"
// bouncy: "back.out(1.7)"  - the 1.7 controls overshoot amount
// dramatic: "expo.inOut"
// snap: "power4.out"

```

### → The Timing Sheet

Map only the animations selected in the brief. Static content does not need a timing row.

| Element | Trigger | Delay | Duration | Easing | Transform | Notes |
|---|---|---|---|---|---|---|
| Nav | Page load | 0ms | 160ms | --awwwards-ease-out | opacity 0→1, y -8→0 | Only if the nav needs an entrance |
| Hero eyebrow | Page load | 40ms | 200ms | --awwwards-ease-out | opacity 0→1, y 12→0, blur 4→0 | Supporting cue |
| Hero heading | Page load | 80ms | 260ms | --awwwards-ease-out | opacity 0→1, y 16→0, blur 3→0 | Main focal point |
| Hero subtext | Page load | 140ms | 220ms | --awwwards-ease-out | opacity 0→1, y 10→0 | Only if it supports the heading |
| Hero CTA | Immediate | 0ms | Static | — | — | Keep the primary action visible and usable |
| Selected section heading | Scroll (20% visible) | 0ms | 350ms | --awwwards-ease-out | opacity 0→1, y 12→0 | Only for sections that benefit from a reveal |
| Selected cards | Scroll (15% visible) | 0/60/120ms | 300ms | --awwwards-ease-out | opacity 0→1, y 8→0 | Stagger a small, purposeful group only |
| CTA buttons | Hover | 0ms | 140ms | --awwwards-ease-snap | y 0→-2px | Fine-pointer devices only |
| Cards | Hover | 0ms | 140ms | --awwwards-ease-snap | y 0→-2px | Only for interactive cards; fine-pointer devices only |

**Timing Rules:**

| Rule | Value | Why |
|---|---|---|
| Optional editorial entry sequence | Keep it concise (for example, under 800ms total) | A sequence is never allowed to hide or delay primary content or actions |
| Editorial stagger increment | Roughly 50–100ms when useful | Keep the selected group small and use shorter delays when appropriate |
| Hover response | Use the shared UI timing budget | The interaction must feel immediate and must be gated to hover-capable pointers |
| Selected editorial reveal duration | 300-500ms | Only for a small number of sections; product UI uses the shared policy |
| Explicit editorial page transition | 300-500ms | Use only when the user requested a cinematic page-level transition; normal product navigation follows the shared policy |
| Micro-interaction (toggle, checkbox) | Use the shared policy and project tokens | Keep activation immediate and use a brief discrete transition only when useful |

⚠ **Drift Warning:** Do not turn a creative sequence into a loading barrier. Follow the shared timing policy for product UI; longer editorial motion is permitted only when explicitly requested and content remains available. Keep selected reveals concise and primary actions immediately usable.

### → Stagger Choreography

Stagger is not "delay each item by 100ms." Stagger follows visual hierarchy.

**Correct stagger order (top to bottom = first to last):**
```
1. Container/background (instant or 0ms)
2. Primary content accent - 50ms
3. Supporting content accent - 110ms
4. Decorative elements (badges, accents) - 180ms
Keep the heading, readable content and interactive elements available throughout.
```

**Stagger within grids (cards, features):**
```
For a 3-column grid, stagger left-to-right only when the grid's entrance is useful:
  Card 1: 0ms
  Card 2: 60ms
  Card 3: 120ms

For a 2x3 grid, group the entrance rather than delaying every card:
  First row: 0ms, 60ms, 120ms
  Second row: 120ms, 180ms, 240ms
```

⚠ **Drift Warning:** Never stagger an entire dense grid. Stagger only a small, purposeful group (at most 4–6 focal items), then reveal the remaining content together or leave it static. A 12-item stagger takes 1.2+ seconds and the user loses patience watching items appear one by one.

### ✓ Quality Gate: Choreography

Before moving to Phase 3, confirm:
- Easing uses project tokens or a deliberately chosen editorial palette
- Timing sheet covers every moving element
- No ordinary product-UI animation exceeds the shared budget; only expressly requested editorial sequences may be longer
- Any optional entry sequence stays concise and never delays content or primary actions
- The stagger serves the hierarchy and stays short
- Stagger follows visual hierarchy, not DOM order
- No more than 4-6 focal items are individually staggered

---
