# Optional Visual Prescription Examples

> **Status: examples, not defaults.** This file is a reference for translating an already-approved design direction into CSS. Nothing below is a universal requirement. Do not copy a palette, font, radius, shadow, component shape or effect without checking it against the user's brief, the existing brand and the decision sheet.

## Before writing tokens

- Keep an existing design system when it is coherent and fits the product. Improve inconsistent use before replacing its values.
- Derive the neutral ramp, accent and semantic colors from the product's world and accessibility needs.
- Distinguish tonal values from hues. Several surface/text/border values can belong to one neutral ramp.
- Select typographic roles first. One family may serve display and text; multiple families need a reason.
- Choose one primary radius and a coherent nesting rule. Do not import a radius ladder by habit.
- Choose one elevation model for each surface: tonal separation, border or shadow. Layer them only when the result has a clear visual purpose.
- Describe the motion intent and trigger only. Motion Engineering owns timing, easing, spring behavior and implementation; do not define a second curve or duration system here.

## Example token shape

The following is a structural example. Replace every value and role to fit the actual project.

~~~css
:root {
  --color-ground: /* product-derived page background */;
  --color-surface: /* surface */;
  --color-ink: /* primary text */;
  --color-ink-muted: /* secondary text */;
  --color-rule: /* border or divider */;
  --color-accent: /* selected brand/product accent */;

  --font-display: /* chosen display role */;
  --font-text: /* chosen text role; may use the same family */;
  --font-utility: /* optional data/caption role */;

  --radius-control: /* chosen control radius */;
  --radius-surface: /* derived surface radius */;

  --ease-primary: /* chosen timed-transition curve */;
}
~~~

## Component styling

Treat these as design questions, not a preset component kit:

- **Buttons:** preserve clear primary/secondary hierarchy, visible focus and recognizable pressed/disabled states. Shape, fill, hover movement and shadow come from the design system; a pill and hover lift are not required.
- **Cards and panels:** use a card only when grouping helps comprehension. Choose border, tonal step or shadow deliberately. Static content does not need a hover effect.
- **Inputs:** preserve native semantics, labels, validation and visible focus. Do not remove outlines without providing an equally clear focus indicator.
- **Navigation:** choose a surface treatment that fits the page. Frosted glass, translucency and blur are optional, not a premium-design checklist.
- **Tables:** prioritize scanability, alignment and state clarity. Uppercase headers, hover rows and monospace labels are optional choices.

## Atmosphere

A flat surface is not automatically a defect. Add gradients, grain, texture, glow, section alternation or blur only when they express the product's subject or improve a real visual relationship. Do not add an effect merely because a page feels empty; fix composition and hierarchy first.

## Motion

Motion is optional. Use it for feedback, spatial continuity, state change or directing attention. Do not add page-load animation, blanket scroll reveals, hover lift or transitions to every element as routine polish. Keep content visible by default; motion may enhance an entrance but must never be required for content to appear.

Follow [`05-motion.md`](05-motion.md) for accessibility and interaction guidance. A reduced-motion preference should retain a clear state change with a gentle non-vestibular equivalent where useful; do not impose a blanket motion kill switch.
