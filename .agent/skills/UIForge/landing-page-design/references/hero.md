---
name: awwwards-hero-section
description: Hero-section pipeline for building Awwwards/FWA-tier hero sections. Extracts design direction from reference images, provides six hero architectures with implementation blueprints, and enforces the fundamentals that separate award-winning heroes from generic AI output - viewport-scale typography, single focal point, extreme whitespace, tight palette. Hero-only. Pair with other skills for full pages.
---

# Awwwards-Tier Hero Section

> This skill is HERO-SECTION ONLY. It does not govern full pages, navigation systems, footers, or feature sections. It fires when the user asks for a hero, a landing header, an above-the-fold section, or provides reference screenshots of hero designs.

---

## The Pipeline

```
┌──────────────────────────────────────────────────────────────────────┐
│                                                                      │
│   BRIEF IN ──→ Phase 1: Read ──→ Phase 2: Architecture              │
│                  (extract signals)  (pick one, commit)               │
│                                                                      │
│                              ──→ Phase 3: Build                      │
│                                   (type, palette, atmosphere,        │
│                                    motion, mobile)                   │
│                                                                      │
│                              ──→ Phase 4: Verify                     │
│                                   (visual diff against reference)    │
│                                                                      │
│   Each phase has a ✓ Quality Gate. Failing a gate blocks the next.   │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Phase 1: Read the Reference

Before writing any code, extract design signals from the user's reference images (or infer from their brief). Do not project your own aesthetic onto the reference. Read what is actually there.

### → Extract these signals from each image

| Signal | What to look for |
|---|---|
| **Mode** | Light or Dark background |
| **Focal element** | What dominates the viewport? Massive typography, 3D object, full-bleed photography, product mockup, abstract shape, video, scattered floating elements |
| **Typography style** | Serif, sans-serif, or mixed. Massive or restrained. Uppercase or mixed-case. Tight-tracked or normal. Italic presence |
| **Text-to-image relationship** | Text sits ABOVE image (layered)? BESIDE it (split)? BEHIND a subject (masked)? INSIDE it (clipped)? INTERTWINED with inline images between words? |
| **Layout gravity** | Where does visual weight sit? Center? Bottom-left? Split across edges? Full-bleed? |
| **Color count** | Count distinct hues. A compact palette often helps a hero stay focused, but choose the number required by the reference, brand, content and semantic roles; do not impose a fixed hue quota |
| **Navigation style** | Floating pill? Flat horizontal? Split (logo left, links right)? Minimal (logo + menu only)? |
| **Micro-details** | Rotating text badges, monospace metadata labels, glassmorphic cards, showreel links, CTA pill style |

### → Output a Hero Extraction before generating code

State in 2-3 lines exactly what you extracted:

> *"Hero Extraction: Dark mode, centered 3D card carousel with CSS perspective as focal element, massive sans-serif heading below in mixed-case, monospace micro-label above, single ghost CTA, floating pill nav. Palette: off-black + white + one muted accent. Feels like: dark cinematic agency with depth-layered cards."*

### → If no reference images are provided

Ask one concise question about the single missing decision that most affects the hero. Do not bundle separate choices or discovery requests. If the brief, existing brand or project context provides a reasonable direction, state that assumption in the Hero Extraction and proceed.

### ✓ Quality Gate: Read

Before moving to Phase 2, confirm:
- You have extracted all 8 signals from the reference (or inferred them from the brief)
- You have written the Hero Extraction summary
- You know the mode (light/dark), the focal element, and the palette direction

---

## Phase 2: Pick an Architecture

Select ONE architecture from the six below that best matches the reference. Do not blend two architectures. Commit fully to one.

---

### Architecture A: The Cinematic Center

*Best for: dark cinematic agency sites, immersive product launches, atmospheric brand pages*

The heading sits centered in the viewport. A cinematic visual (3D render, product shot, atmospheric photography) fills the background or floats behind/around the text. The CTA is a single centered pill or ghost button below the heading.

```
[viewport container: relative, min-h-[var(--mobile-marketing-hero-min-height)], overflow-hidden]
  [background visual: absolute inset-0, object-cover or positioned 3D element]
  [content overlay: relative z-10, flex flex-col items-center justify-center text-center]
    [optional eyebrow: small mono label]
    [H1: massive centered, max 2-3 lines]
    [optional subtext: max 20 words, muted color]
    [CTA: single pill button]
```

The background visual uses `position: absolute; inset: 0` with `object-fit: cover` (for images) or centered absolute positioning (for 3D/illustrations). Text sits on top via `position: relative; z-index: 10`. If text readability suffers, add a scrim gradient overlay between the image and text layers (`bg-gradient-to-t from-black/60 via-black/20 to-transparent`).

---

### Architecture B: The Asymmetric Split

*Best for: bold agency homepages, AI/tech product launches, statement brand pages*

Massive heading on one side (usually left, occupying 55-65% width). Supporting content (subtext, CTA, or a visual asset) on the other side, vertically offset. The two halves do NOT align to the same baseline - deliberate vertical tension.

```
[viewport container: min-h-[var(--mobile-marketing-hero-min-height)], grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] items-end lg:items-center gap-8 lg:gap-0]
  [left: H1, massive, left-aligned, takes up most of the width]
  [right: subtext + CTA OR visual asset, vertically offset from the H1 baseline]
```

Use `items-end` on the left column and `items-start` on the right (or vice versa) to create vertical tension. The heading should feel like it anchors the page to one side. On mobile (`< 768px`), collapse to single column, full-width.

---

### Architecture C: The Full-Bleed Subject

*Best for: athlete/personal brand sites, product photography heroes, editorial fashion or lifestyle*

A full-viewport photograph or 3D render IS the hero. Typography is overlaid directly on the image - either at the top-left, bottom-left, or bleeding across the bottom edge. No separate "text area" - the image and text coexist in the same spatial plane.

```
[viewport container: relative, min-h-[var(--mobile-marketing-hero-min-height)], overflow-hidden]
  [full-bleed image: absolute inset-0, object-cover]
  [gradient scrim: absolute inset-0, bg-gradient-to-t from-black/70 via-transparent to-black/20]
  [content: absolute bottom-0 left-0 p-12 lg:p-20, z-10]
    [H1: massive, white, mix-blend-mode: difference OR on top of scrim]
    [optional CTA]
```

The text MUST be readable against the photo. Use either a gradient scrim layer OR `mix-blend-mode: difference` on the text (which inverts text color against the background). Scrim is safer, blend mode is bolder. On mobile, increase scrim opacity.

---

### Architecture D: The Typographic Poster

*Best for: creative studio portfolios, personal brand statements, typography-led editorial*

Typography IS the visual. There is no hero image. The heading itself, at viewport-bleeding scale, IS the graphic element. Words may be split across the viewport edges. Different weights, sizes, or italics within the same heading create visual texture.

```
[viewport container: min-h-[var(--mobile-marketing-hero-min-height)], flex flex-col justify-between p-8 lg:p-16]
  [top: nav or micro-label]
  [center: H1 at viewport-scale (10vw-15vw), possibly split into multiple positioned lines]
  [bottom: CTA or micro-metadata strip]
```

Use `font-size: clamp(4rem, 12vw, 16rem)`. Words can be positioned with `text-align: left` on line 1, `text-align: right` on line 2, creating diagonal visual flow. Mix `font-weight: 900` with `font-weight: 300` or `font-style: italic` within the same heading using `<span>` wrappers.

---

### Architecture E: The Inline-Image Typography

*Best for: creative agency hero sections, brand pages with personality, editorial homepages*

Massive typography with small, rounded images embedded BETWEEN words in the headline. The images sit inline at type-height, acting as visual punctuation. The heading reads as a sentence with tiny photo interruptions.

```
[viewport container: min-h-[var(--mobile-marketing-hero-min-height)], flex items-center justify-center]
  [H1: massive, contains <span> wrappers for inline images]
    "Build " [inline-image: w-16 h-10 rounded-full object-cover align-middle mx-1] " a quieter, " [inline-image] " smarter AI agency presence."
```

```css
/* BLUEPRINT: Inline hero images
   WHY: The images must match the x-height of the surrounding text.
   They are punctuation, not focal elements. Making them too large
   turns the heading into a gallery instead of a sentence. */
.inline-hero-img {
  display: inline-block;
  width: clamp(3rem, 5vw, 5rem);
  height: clamp(2rem, 3.5vw, 3.5rem);
  border-radius: 9999px;       /* pill shape */
  object-fit: cover;
  vertical-align: middle;
  margin-inline: 0.25em;
}
```

On mobile, the inline images can either scale down with the text or stack below the heading (`hidden md:inline-block`).

---

### Architecture F: The Layered Depth (Z-Axis Composition)

*Best for: portfolio showcases, SaaS product demos, multi-project agency displays*

Multiple visual elements (cards, images, UI mockups) are arranged at different depths using CSS `perspective` and `transform: rotateY() rotateX()`. A single element is "closest" (largest, front-center). Others recede into the background (smaller, rotated, lower opacity). Typography anchors the composition above or below.

```
[viewport container: min-h-[var(--mobile-marketing-hero-min-height)], relative, perspective: 1200px on parent]
  [card layer: absolute, multiple cards with varying transform: rotateY(Xdeg) translateZ(Ypx)]
    [front card: scale(1), translateZ(0), centered]
    [left card: rotateY(25deg), translateZ(-200px), scale(0.85), opacity-70]
    [right card: rotateY(-25deg), translateZ(-200px), scale(0.85), opacity-70]
  [text layer: relative z-10, positioned below or overlapping the card cluster]
    [H1]
    [CTA]
```

```css
/* BLUEPRINT: Perspective card shelf
   WHY: perspective-origin centers the vanishing point. 
   preserve-3d lets child transforms create real depth.
   backface-visibility prevents render flicker on rotation. */
.perspective-container {
  perspective: 1200px;
  perspective-origin: center center;
}
.depth-card {
  transform-style: preserve-3d;
  /* If this depth composition is animated, route timing and implementation through AnimForge. */
  backface-visibility: hidden;
}
```

⚠ **Drift Warning:** The #1 AI failure mode for this architecture is scattering 8-10 cards randomly across the screen at random rotations. The layout MUST have a clear focal card (front-center, full opacity, largest) with 2-4 supporting cards receding symmetrically into depth. Think Apple TV app shelf, not a card explosion.

---

### ✓ Quality Gate: Architecture

Before moving to Phase 3, confirm:
- You selected ONE architecture from A-F
- Your selection matches the Hero Extraction from Phase 1
- You are not blending two architectures

---

## Phase 3: Build the Hero

### → Typography

Hero headings are not "big text." They are architectural elements that structure the entire viewport.

**Font selection - use the table as a starting shortlist, not a whitelist:**

| Vibe | Example candidates to consider |
|---|---|
| Clean modern / tech / SaaS | `Geist`, `Satoshi`, `Cabinet Grotesk`, `Outfit`, `PP Neue Montreal` |
| Bold statement / agency | `Clash Display`, `Cabinet Grotesk`, `Monument Extended`, `Sohne Breit` |
| Editorial / luxury | `PP Editorial New`, `GT Sectra Display`, `Canela`, `Reckless Neue` (serif only when reference shows serif) |
| Condensed / industrial | `Bebas Neue`, `Oswald`, `Barlow Condensed`, `Archivo Black` |

⚠ **Drift Warning:** A familiar interface font can read as an inherited default when nobody chose it for the brand. Do not ban typefaces by name: Inter, Roboto, Open Sans, Poppins, Arial and Helvetica can all be appropriate when the brand, reference or typographic role supports them. Choose a display voice deliberately and judge the actual rendering.

**Heading CSS blueprint:**

```css
/* BLUEPRINT: Hero heading — illustrative values only.
   Tune the type size, weight, tracking and leading to the selected face,
   actual copy, script, viewport and composition. No lower bound is universal. */
.hero-heading {
  font-size: clamp(2rem, 7vw, 8rem); /* starting point; adjust lower bound to fit the brief */
  font-weight: 500; /* example only; use the chosen display role's appropriate weight */
  letter-spacing: -0.02em; /* example only; tune optically */
  line-height: 1.05; /* example only; avoid clipping the chosen face and script */
  text-wrap: balance;
  max-width: 18ch; /* prevents 4+ line wraps */
}

/* For 1–3 word headings, a larger scale may fit; do not force it */
.hero-heading--short {
  font-size: clamp(3rem, 14vw, 18rem); /* example only; tune the lower bound */
  letter-spacing: -0.02em; /* example only; tune optically */
  line-height: 1.0; /* example only; avoid clipping */
}
```

**Supporting text hierarchy:**

| Element | Specification |
|---|---|
| **Eyebrow** (optional, above heading) | Use only when it carries useful context or navigation. Sentence case is the default; uppercase with tracking is an intentional style choice, not a required hero ingredient. |
| **Subtext** (below heading) | `font-size: clamp(1rem, 1.25vw, 1.25rem)`, `max-width: 45ch`, `line-height: 1.6`, muted color. Keep it concise without deleting necessary information. |
| **CTA button** | Choose a control shape that belongs to the design system. Sentence case is the default; uppercase or a pill shape is optional when supported by the brand and reference. Use the number of actions the task needs; don't remove a useful secondary action just to satisfy a template. |

---

### → Palette

Prefer a compact, coherent palette in the hero. Three hues is a useful starting constraint, not a hard cap: allow additional colors when the product, imagery, data or semantic states genuinely require them.

**Dark hero palette:**
```css
/* BLUEPRINT: Dark hero atmosphere
   WHY: #0a0a0a reads as black but has enough data for 
   subtle gradients to register. Pure #000000 is a dead 
   flat surface that cannot hold atmospheric effects. */
.hero-dark {
  background: #0a0a0a;
  color: #f5f5f5;
  /* Accent: one muted hue, used on max 1-2 small elements */
}
```

**Light hero palette:**
```css
.hero-light {
  background: #FAFAF9; /* illustrative neutral only; derive the actual tint from the product */
  color: #1a1a1a;      /* or #111111 - near-black, not pure black */
  /* Accent: one considered hue */
}
```

⚠ **Drift Warning:** More than one saturated accent in the hero guarantees a busy, unfocused feel. One accent on CTAs and active states. Everything else is the base palette (background + text + muted text).

---

### → Atmosphere

A flat background is valid when it serves the product and composition. Add grain, glow, gradients or texture only when they have a clear role grounded in the brief; atmosphere is not a required layer.

**Dark mode - radial ambient glow:**
```css
/* BLUEPRINT: Ambient glow
   WHY: A barely-visible radial gradient centered slightly 
   above the midpoint creates the illusion of a light source,
   adding depth without any visible element. At 0.03 opacity 
   it's felt, not seen. */
.hero-dark::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 60% 50% at 50% 40%, rgba(255,255,255,0.03) 0%, transparent 70%);
  pointer-events: none;
}
```

**Noise grain overlay:**
```css
/* BLUEPRINT: Film grain
   WHY: Breaks the digital flatness of solid CSS backgrounds.
   position:fixed prevents the grain from scrolling with content.
   pointer-events:none makes it non-interactive.
   0.04 opacity is the threshold where grain is felt but 
   doesn't interfere with text readability. */
.hero-dark::after {
  content: '';
  position: fixed;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 50;
}
```

**Light mode - subtle warm radial:**
```css
.hero-light {
  background: radial-gradient(ellipse at 30% 20%, rgba(250,235,215,0.4) 0%, transparent 50%), #FAFAF9;
}
```

---

### → Motion

Motion is optional. Describe the intended purpose and sequence only; AnimForge owns implementation, library choice, timing, interaction behavior and reduced-motion handling. A static hero is valid.

If the hero needs an entrance, state the intended order (for example: background, heading, supporting copy, then CTA) and ensure content and controls are visible immediately. Do not provide animation-library code or CSS transition/animation recipes here.

**CTA state styling:** Keep hover, focus and pressed appearances clear. Hover-only styles must be capability-gated; focus-visible and pressed states remain available to keyboard and touch users. The following shows visual states only. AnimForge adds transitions if the brief needs them.

```css
.hero-cta:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
}
@media (hover: hover) and (pointer: fine) {
  .hero-cta:hover {
    background-color: var(--button-hover-background);
    color: var(--button-hover-foreground);
    border-color: var(--button-hover-border);
  }
}
.hero-cta:active {
  transform: scale(0.98);
}
```

**Parallax structure (if the approved reference implies it):** This is a DOM-layering illustration only. Keep the background and content as separate layers; route all scroll-linked motion implementation, timing, performance and reduced-motion behavior through AnimForge. Do not add `will-change` until the motion implementation has been profiled.

```html
<section class="hero relative min-h-[var(--mobile-marketing-hero-min-height)] overflow-hidden">
  <div class="hero-bg absolute inset-0">
    <img ... class="w-full h-full object-cover" />
  </div>
  <div class="hero-content relative z-10">
    ...
  </div>
</section>
```

**Rotating text badge:** Keep it static by default. If rotation communicates meaning or the approved reference requires it, describe that intent and route the animation to AnimForge. Use SVG `textPath` for curved text when appropriate; do not ship a permanent rotation loop as decoration.

### → Mobile Collapse

Every architecture MUST degrade cleanly at widths where its content no longer fits. Use `768px` as a useful test point, not a universal breakpoint.

| Element | Mobile behavior |
|---|---|
| **Heading** | Use fluid sizing such as `clamp()` and test the actual copy, script and viewport; `2rem` is a starting reference, not a hard minimum |
| **Layout** | Multi-column splits adapt or collapse when their minimum readable width is reached; a single-column stack is one option |
| **Inline images** (Architecture E) | Either scale proportionally with text or hide (`hidden md:inline-block`) |
| **3D perspective cards** (Architecture F) | Remove `rotateY`/`rotateX` transforms when the composition no longer fits; Tailwind `md` is only an example if it matches the tested content-fit point. Stack vertically or show only the focal card |
| **Full-bleed images** (Architecture C) | Increase scrim gradient opacity for text readability |
| **Touch targets** | CTA hit areas follow the canonical Mobile Native target-size guidance; verify both dimensions |
| **Horizontal overflow** | Wrap hero in `overflow-x-hidden` to prevent 3D-transformed elements from creating scrollbars |

---

### → Performance

| Rule | Why |
|---|---|
| For continuous or spatial animation, prefer `transform` and `opacity` | Avoid animating layout-driving properties such as `top`, `left`, `width` and `height`. Short state-feedback transitions may also use color, background, border and outline when useful and accessible |
| If AnimForge uses `will-change`, apply it only while an element is actively animating | Persistent or broad `will-change` wastes GPU memory |
| Avoid large `backdrop-filter` blur on scrolling full-bleed backgrounds | Small, bounded translucent surfaces may use blur when it serves the design; profile the actual surface rather than treating fixed/sticky positioning as a requirement |
| Hero image uses `loading="eager"` (or `priority` in Next.js) | The hero image is above-the-fold - lazy loading causes LCP failure |
| Noise/grain on `position: fixed` pseudo-element | Never on a scrolling container - it repaints on every frame |
| Respect `prefers-reduced-motion` | Remove nonessential decorative motion or provide a gentle, non-vestibular equivalent; preserve clear state changes and feedback |

---

### ✓ Quality Gate: Build

Before moving to Phase 4, confirm:
- Architecture from Phase 2 was followed without blending
- Heading typography has a deliberate display role and remains readable for the chosen face, language and content
- Use fluid sizing such as `clamp()` where it improves responsive control; do not force a minimum size that harms the composition
- Heading line count suits the content and viewport without awkward wrapping
- Tracking is optically tuned for the chosen face, size and script
- Line-height supports the heading's size, face and language without clipping
- Palette is coherent and derived from the brand and subject; add hues when the content or semantics require them
- Define `--mobile-marketing-hero-min-height` using the canonical viewport-unit guidance in [Mobile Native](../../mobile-native/references/fixes.md): stable small-viewport sizing for marketing heroes, dynamic sizing only for app shells or UI that must track the changing visible viewport.
- Add an entry animation only when it has a clear purpose and fits the page's motion budget; a static first render is valid
- Any animation uses appropriate properties and respects reduced-motion preferences
- Mobile collapse is explicit

---

## Phase 4: Verify

Compare your hero against the reference (or against the Hero Extraction if no reference was provided). Walk through every category. Any FAIL blocks delivery.

### Composition Diff

| Check | PASS/FAIL |
|---|---|
| ONE focal point dominates the viewport (not 3+ competing elements) | |
| Primary message and action are easy to find at common desktop sizes; fitting one viewport is a goal, not a hard requirement | |
| Heading wraps to max 2-3 lines on desktop | |
| Content is vertically centered or intentionally anchored (not shoved to the top) | |
| Whitespace feels extreme and intentional (not cramped, not accidental) | |

### Typography Diff

| Check | PASS/FAIL |
|---|---|
| Heading typeface is chosen for this brand and content; no typeface is banned by name | |
| Heading font-size uses fluid `clamp()` | |
| Tracking is optically tuned for the chosen face, size and script | |
| Line-height supports the heading's size, face and language without clipping | |
| Subtext is concise, readable and constrained without deleting necessary information | |

### Color Diff

| Check | PASS/FAIL |
|---|---|
| Palette is compact and coherent; additional hues have a clear product or semantic purpose | |
| Background treatment follows the brief; flat, textured or atmospheric treatments are all valid when intentional | |
| Purple/blue gradients are supported by the brief or brand, not inherited as a default | |
| Neon, mesh or multi-hue treatments have a clear subject-specific role rather than serving as generic atmosphere | |

### Component Diff

| Check | PASS/FAIL |
|---|---|
| One primary CTA is clear; add a secondary action only when it helps the user's next decision | |
| CTA has visible hover, active and focus feedback consistent with the project's interaction tokens | |
| No "Scroll to explore" / bouncing chevron / scroll indicators | |
| Social proof appears only when verified, approved and useful to the visitor | |
| No version labels (v0.6, BETA) unless the brief is literally a product launch | |
| Avoid decorative emoji; retain emoji or symbols when they are meaningful product content or part of the approved brand | |

### Motion Diff

| Check | PASS/FAIL |
|---|---|
| Any entry animation has a clear purpose; a static mount is valid | |
| When present, entry motion is brief and does not delay access to content or controls | |
| `prefers-reduced-motion` is respected | |
| Avoid unnecessary layout-driven animation; any essential size/layout transition has a measured purpose and performance check | |

### Mobile Diff

| Check | PASS/FAIL |
|---|---|
| Layout adapts cleanly at constrained widths; 768px is a test point, not a fixed breakpoint | |
| No horizontal overflow | |
| Interactive targets meet the shared mobile target guidance in the Mobile Collapse table above | |
| Heading remains readable at the actual mobile viewport and for the chosen script; no fixed minimum overrides fit or composition | |
| Text is readable over images (scrim opacity increased if needed) | |

### Content Diff

| Check | PASS/FAIL |
|---|---|
| No AI copywriting cliches ("Elevate", "Seamless", "Unleash", "Next-Gen", "Revolutionize") | |
| Use punctuation appropriate to meaning and readability; do not impose a blanket em-dash ban | |
| Do not present generic stock or placeholder imagery as real product evidence; clearly label temporary prototype assets | |
| The hero feels specific to this product, audience and brief rather than optimized for an awards-site trend | |

---

## The Core Principles

These are the fundamentals that separate award-winning heroes from generic AI output. They apply regardless of which architecture you pick.

> **One focal point.** The hero has ONE dominant visual element. Count elements competing for attention at the same scale. If the count exceeds 2, reduce until one clearly dominates.

> **Viewport-scale typography.** Hero headings are architectural elements, not "big text." Use fluid sizing such as `clamp()` as a starting technique, then tune the lower and upper bounds to the actual copy, script, viewport and composition. Values such as `clamp(2.5rem, 7vw, 8rem)` or `clamp(4rem, 12vw, 15rem)` are examples, not minimums or defaults. Tight tracking and compressed line-height are optional, face- and size-dependent decisions.

> **Extreme whitespace.** The background is not wasted space - it IS the design. Content vertically centered via flex/grid, not pushed to the top with excessive padding.

> **Tight palette.** Prefer a small, coherent set of hues. Off-black or warm cream can be appropriate examples, not defaults; derive the neutral and accent from the brand and subject. Add further colors when content or semantics need them.

> **First-screen clarity.** Make the primary message and action discoverable early. Fit the whole composition into one viewport when that suits the content; do not compress or remove necessary information to satisfy a fixed screen height.
