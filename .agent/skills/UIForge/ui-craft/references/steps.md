# 9-Layer Unslopping Execution Steps

## 1. Spacing

- Start from the scale in [tokens.md](tokens.md) only when the project has no established system, and keep repeated relationships consistent. Do not flag an off-scale value by itself: retain deliberate values required by the brief, existing design system, content geometry or optical alignment. Remove one-off values only when they weaken rhythm or have no clear reason.
- Keep repeated items consistent by default. Rows in a list and sibling cards share dimensions and padding unless content, state, hierarchy or touch-target needs justify a difference.
- Space shows grouping. Space inside a group is smaller than space between groups, so a list reads as one block and sections read as separate ones.
- Things line up. Icons sit in one column, labels start on one line, numbers align right in one column. Nothing is nudged off the line with a stray translate or odd margin.
- Padding follows density. Use the starting values in [tokens.md](tokens.md) and preserve the project's established component spacing.
- For dense desktop or pointer-first navigation, use the starting proportions in [tokens.md](tokens.md); on touch interfaces, preserve the target-size guidance in Mobile Native without relying on a visually oversized row. Icons sit in one column and labels on one line. A section label sits closer to its own items than to the section above it. Measure the sidebar after the pass.

## 2. Color

- Use the neutral ramps, text roles, accent and semantic colors in [tokens.md](tokens.md) as the starting system. If the product needs a custom tint, derive one from its world and keep backgrounds, raised surfaces, borders and text within a coherent ramp.
- For dense apps and dashboards, start with low-chroma neutral surfaces so long sessions remain readable. A world-tinted surface is valid when the product, brand or brief gives it a clear role and contrast remains strong; landing pages may use a broader tint when it supports the story.
- Use the primary, secondary and muted text roles defined in the tokens; avoid many near-identical shades.
- Let one leading accent identify the primary action, selection or key figure. Add other hues only when they carry distinct meaning, such as separate data series.
- Keep a real brand color when one exists; otherwise derive the accent from the product world.
- Verify contrast against the actual foreground, background and text size using the token guidance and applicable accessibility threshold.
- Semantic colors carry meaning only (such as positive change or error) and should sit within the chosen palette.
- Remove decorative hue gradients, gradient text, colored glows/shadows, radial washes, generic blobs and neon borders. Preserve light effects only when they represent a real emitter or serve a deliberate product-specific purpose.
- Keep borders quiet using the canonical hairline token. On dark themes, use surface steps and hairlines rather than shadows; on light themes, use neutral restrained shadows when they express physical depth.
- A gradient may make a small tone shift within one neutral. Avoid unrelated hue-to-hue gradients unless the approved brand or subject specifically calls for them.


## 3. Icons

- Every emoji used as an icon or as decoration in a label becomes a line icon from one set. Use the set the project already has, otherwise lucide.
- Use the icon size, stroke and spacing values in [tokens.md](tokens.md); keep one coherent set across the interface.
- Use the icon color role from [tokens.md](tokens.md), usually muted or secondary; do not give decorative icons unrelated colors.
- Keep icon boxes aligned across rows and use the label gap from [tokens.md](tokens.md) so labels line up.
- Drop icons that add nothing, like an emoji in every card title or before every section label. Categories that need color get a small status dot.

## 4. Copy

- Headlines say what the product does for whom, in plain words, so they could not fit another product. Use the facts already on the page and do not invent new ones.
- Keep punctuation restrained. Avoid repeated exclamation marks as a default, but follow the approved brand voice and the meaning of the message; punctuation is not a pass/fail style ban.
- No greeting headlines like `Welcome back, Damir! 👋`. The title names the context, like the page name or the period, for example `October 2026`.
- Short labels. `Search`, not `Search anything...`.
- A change says what it compares to, like `+12% vs last month` or `3 fewer vs last month`.
- Short UI labels usually omit terminal periods; use punctuation when grammar, localization, accessibility or the product's established voice calls for it. Apply one consistent convention within a component.
- Avoid habitual hype words such as supercharge, seamless, unlock, magic, revolutionize or game-changing. Keep a term when it is accurate, product-specific and part of the approved voice; do not add `AI-powered` as a generic label.
- Claims that cannot be checked, like `Loved by 10,000+ teams` or `10x faster`, become quiet and specific if the user confirms they are real, and are removed otherwise. Ask, and list them in the report.
- Clearly labelled sample data uses plausible values rather than obvious filler such as `[X]` or `123,456`; never present invented names, metrics or records as real evidence.
- Badges like `PRO`, `New ✨` or `Beta 🚀` go away unless the product really needs them, and then they are quiet text.

## 5. Type

- Choose type for the character in the direction, from the families in the tokens. Keep the project's font when it is part of a real brand. A default like Inter that nobody chose may be swapped when another family fits the character better. Use the role and family guidance in [tokens.md](tokens.md); do not duplicate its font shortlist or type-scale values here.
- Use a restrained weight system and a clear type scale. Heavy display weights or gradient text are not defaults, but may be used when the brand and direction justify them.
- Build hierarchy with size, spacing, color and weight together; do not rely on weight alone.
- Sentence case is the default. Use uppercase labels only when they carry a real brand, content or navigation role, not as repeated decoration.
- Follow the letter-spacing starting values in [tokens.md](tokens.md); keep negative tracking for large display text, not small text.
- Numbers use `tabular-nums` and one format across the screen. If one figure is `$48,210`, the next is not `$124,860.40`.
- Use italics only when the brand, content or reference gives them a clear role; do not use a single italic word as a generic accent.

## 6. Layout

- Keep the sections and their order. Inside a section, alignment and proportions may change when that makes the screen clearer.
- Apps and dashboards keep real app proportions. Use [tokens.md](tokens.md) for starting shell and content-width values, then preserve the project's actual architecture. The page is as long as its content, with more sections below the first screen. Never shrink an app into a narrow centered column. If the original was drawn as a small window on a backdrop, keep it visibly a window, with its frame and backdrop, and still give it desktop proportions inside.
- **For marketing heroes:** A scene-led composition is one option when the product world supports it. Choose it only when it best communicates the brief; other hero architectures in the landing-page reference remain valid. Do not create a generated image unless the user or approved direction explicitly includes a generated asset.
- Without a scene, choose an asymmetric split, text over a product view, a stacked layout or another architecture suited to the content. Avoid defaulting to a centered stack without checking whether it serves the product.
- In a scene hero, the text block sits in the upper part, between navigation and product view, at its optical center.
- In a split hero, center the text block vertically against the visual so neither side leaves a big empty corner. If the visual is much taller, shorten it instead of pushing the text down. Floating cards and devices next to the text are hard to balance; prefer one solid visual.
- Long headlines align left. Centered text works for one or two short lines.
- In a hero, use one primary action and at most one secondary action next to it. Anything else moves out of the hero.
- For a marketing header, keep navigation quiet: logo, the necessary links and one primary button. Log in is usually a quiet text link, not a second button. A floating pill header is not required. On small screens the links collapse into one menu button. This does not prescribe app/dashboard navigation.
- For a scene-led or full-screen marketing hero, compose the first screen as a whole and use the canonical viewport sizing from Mobile Native. Do not force an app/dashboard screen to fill the viewport; keep app layouts content-driven.
- On small screens, stack hero content in a meaningful reading order, use the mobile type values from the tokens, and place the visual where it best supports the user's next action. Simplify dense previews with fewer rows and columns instead of zooming them down; no text in a preview goes below 11px.

## 7. Details

- Follow the radius starting guidance in [tokens.md](tokens.md) and keep nested shapes coherent. Not everything is a pill.
- Counts and meta become quiet text, often mono and muted, instead of glowing pills.
- Keyboard shortcuts become small keycaps.
- Charts sit on a muted grid with muted mono labels. No rainbow bars inside one series, no glowing bars, no uppercase day labels. If the chart is placeholder noise, replace it with data that tells something real.
- Give charts a clear hierarchy. A primary chart with supporting data in a list or table is a useful default; use multiple charts of similar weight when the task genuinely compares equally important series, periods or categories.
- One accent per chart. The thing that matters, like the current month, the line you are tracking or the plan that grew, gets the accent, and everything else sits in neutral steps of the ramp. Several hues only when the chart really has to tell series apart, and even then one leads and the rest are quiet.
- Stat cards usually show a label, a figure and a change with what it compares to. Do not add sparklines, tallies, mini bars or icons just to fill space; include a small trend only when it represents real data and changes interpretation. A card can hold a real object when it is the thing its number counts, like a paid receipt next to paid revenue or bank cards next to spend. Use as many as make sense, and keep each card independently understandable.
- Let hierarchy determine size. Vary cards when their importance or media differs; keep dimensions consistent when items are genuinely parallel and easier to compare (for example, pricing tiers or compact stat cards). Avoid repeating an equal-card pattern when it obscures meaningful differences.
- Pick the chart type for the data. A trend is a line, a comparison is bars, a share is one stacked bar or a list with bars, a single goal is a progress bar.
- The active state is a small surface step with a hairline highlight, not a gradient with a glow.
- Hover feedback is gated by input capability as described in Mobile Native; keep `:active` feedback for touch and visible focus for keyboard users. All states stay inside the palette.
- The logo is the product name in the main family, plus a simple mark if there is one. Avoid generic gradient wordmarks and sparkle tiles; preserve an established, approved brand mark.
- The signature detail from the direction appears where it belongs and nowhere else.

## 8. Visuals

- Decorative filler goes. Glossy blobs, orbs, nebulas, floating cubes, glowing grids, holographic brains and robots say nothing about the product.
- When a landing hero uses a visual, it must show something true. A headline-led composition, live demo or product preview may be stronger; a visual is not mandatory.
- Dashboards and app screens almost never need generated images. Their moments come from the product itself: a chart drawn with care, figures set beautifully, real content like product photos or avatars, a status that feels alive. A physical thing the product deals with, like a payment card in a finance app, is usually better built in code with real materials, a soft gradient, a chip, a number.
- When a generated image is explicitly in scope, app uses are usually limited to empty states, onboarding and marketing moments unless the user requests another use.
- If the user explicitly requests a generated scene, or the approved direction already includes one, use an image tool for a wide scene from the product's world. Otherwise, prefer a truthful product demo, preview or headline-led composition; do not generate an image as an unrequested prerequisite.
- Under the scene, or as the visual when there is no tool, show the product. Build a preview in code of what the page already promises, with the project's components or careful HTML and clearly labelled plausible sample data, like the main screen, one key card or the result the product produces. Showing what the copy already claims is not inventing a feature. In a scene hero it rises from the bottom edge and runs past it.
- When a product preview is used, show a meaningful moment rather than an empty decorative card: a real state, useful data, or an object from the product world. Do not add an object just to satisfy a visual quota.
- Before this pass, look at the references in [refs.md](refs.md). Take qualities from them, like composition, light, restraint and how the moment is placed, never their subject or layout.
- Use an image tool only for an explicitly requested or approved generated asset. Otherwise, build what can be represented truthfully in code; if a required, user-requested asset cannot be made, leave a clearly documented slot and prompt rather than presenting filler as real.
- How to pick the subject, the prompt recipe and how to place the image are in [visuals.md](visuals.md). Read it before this pass.

## 9. Motion

- Remove motion that loops for no reason, like `animate-pulse` or `animate-ping` on things that are not live, shimmer on headings, breathing glows, floating elements and parallax.
- Remove `transition-all`, bouncy springs, `hover:scale` on cards and anything that moves more than a few pixels on hover.
- Keep motion only when it explains a state or spatial change. Treat examples such as press feedback, menu entrances and number changes as patterns to evaluate, not defaults.
- This pass is diagnostic only: flag unmotivated loops, blanket entrances, `transition: all`, hover-only feedback and layout-driven animation. Do not prescribe transition properties, timing values, easing curves or animation code; route approved motion intent and implementation through Motion Engineering.
- Keep content visible by default. JavaScript may enhance an entrance, but must not be required for the content to appear.
