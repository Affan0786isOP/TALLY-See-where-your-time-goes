# Typography

Visual craft only. Nothing here is about word choice.

## The monocultures, in two generations

Detectors carry a list split by an in-source comment into two waves:

- **Older monoculture:** Inter, Roboto, Open Sans, Lato, Montserrat, Arial, Helvetica
- **Newer monoculture:** Fraunces, Instrument Sans, Instrument Serif, Geist, Mona Sans,
  Plus Jakarta Sans, Space Grotesk, Recoleta

Every face in the second list was, one generation ago, the recommended *escape* from the first.
That is the arms race in one data structure, and it is the reason not to treat this as a ban list.

**The rule is share-and-context, not name.** Detectors fire when the face is *primary* at ≥15% of
text-bearing elements, and they exempt brand faces on their own domains — Geist on `vercel.com`,
Mona Sans on `github.com`, Roboto on Google properties. Same typeface, opposite verdict. The tell
is imitation, not the typeface.

Practical position:

- A system stack for **body** text is fine, and defensible: system faces ship real optical sizing,
  tracking tables, and hinting.
- A monoculture face as the **display voice** of a page whose brief never asked for it is the
  finding.
- Note the contradiction between published rulesets here: one bans Inter/Helvetica/Arial outright,
  another prescribes `system-ui` as correct — and `system-ui` resolves to exactly the banned faces
  on macOS and Windows. The share-and-context rule is the only coherent way through.

Also: `Geist` recurring is not an aesthetic preference at all. It is the shipped Next.js/shadcn
default. A human running `create-next-app` produces it too. Framework defaults are the largest
single source of apparent "AI style."

## Pair for a reason

Two roles minimum: display and text. They may use one family with deliberate differences in optical size, weight, width and spacing, or two complementary families. Add a utility face only when it improves data or caption legibility.

Contrast axes that actually work: category (serif + sans), weight (light + heavy), width
(condensed + normal), and personality (geometric + humanist). Low-contrast pairings are often more
sophisticated than high-contrast ones.

The justification is the deliverable, not the face. If your pairing would appear on a different
project this month, it's a habit.

## Screen-first evaluation

Judge a typeface and its setting separately. **Legibility** asks whether individual characters can be distinguished; **readability** asks whether the composition can be read comfortably over time. A technically legible face can still be set unreadably through poor size, measure, leading, contrast or hierarchy.

Before committing to a family, inspect it at the actual sizes and on the screens where it will ship:

- **Letterforms:** check x-height, open counters and apertures, and whether easily confused forms remain distinct (such as I/l/1, O/0 and rn/m). Treat generous x-height as one useful screen-readability signal, not a universal quality score.
- **Spacing and rhythm:** inspect kerning pairs such as AV, To and Ty; check even visual colour in real paragraphs, not just isolated glyphs.
- **Family coverage:** verify the required weights, italics, punctuation, symbols and language glyphs. Test the scripts and diacritics the product actually supports; never assume a Latin subset is sufficient.
- **Real-content proof:** use representative interface copy, long and short labels, numbers, links and paragraphs. Lorem ipsum alone hides real word lengths, character frequency and wrapping failures.
- **Rendering proof:** inspect at small UI sizes, body sizes and display sizes on target browsers and devices. A specimen sheet is not a substitute for a rendered-page check.

A type choice should be explainable by the brief, content, audience and reading conditions. Do not reject or prescribe a family solely because its name appears on a popularity list.

## Reading context

Separate **type for a moment** from **type to live with**:

- Display headlines, navigation, buttons and brand marks can spend more of their budget on personality, impact and distinctiveness, provided they remain legible and usable.
- Body copy, documentation, articles and other sustained-reading surfaces should prioritize comfort, stable rhythm and low friction.
- Dense dashboards and data interfaces optimize for scanning and comparison; use clear weight/spacing groups and tabular figures where values align or change.
- Mobile reading may need larger body settings or adjusted measures because of viewing distance, ambient light and available width. Verify on real devices rather than applying a blanket mobile-size increase.

Use a workhorse face when the content needs endurance. Use a more expressive display face when the brief gives it a real job. One family can serve both roles when its optical sizes, widths and weights provide enough contrast.

## Responsive type and hierarchy checks

- Use `clamp()` when fluid scaling improves continuity between viewports; derive its minimum, preferred and maximum from the actual layout. Breakpoint-specific adjustments remain valid when the design needs them.
- Keep prose measures near the existing 45–75 character guidance. A `65ch` maximum is a useful starting point, not a fixed width for every script, font or content type.
- Preserve a clear heading hierarchy in both visual styling and semantic markup. Do not skip semantic heading levels to obtain a visual size; style the correct level instead.
- Use `text-wrap: balance` selectively on short headings when it improves line distribution. Check for awkward one-word final lines, clipping and unintended orphans; do not force manual breaks that fail at other widths.
- Verify text reflow and layout at 200% zoom, including navigation, dialogs, tables and forms. Fix clipped text, overlapping controls and avoidable horizontal scrolling.
- Links must be distinguishable from surrounding text by more than colour alone where their role is not otherwise obvious. Preserve visible focus indication.
- Never use small size, weak contrast or low visual prominence to bury fees, limitations, consent choices, legal notices or other material information.

## Web-font delivery and licensing

Treat font delivery as part of the design, not an afterthought:

- Confirm that the licence explicitly permits web embedding and the intended distribution. A desktop or print licence does not automatically grant web use.
- Prefer WOFF2 where supported. Use a variable font when its supported axes and file size make it a better fit than several static files; do not assume it is always smaller.
- Keep a deliberate fallback stack for every custom family so text remains available while fonts load and if loading fails. `font-display: swap` is a sensible default for most content; choose another strategy only for a documented reason.
- Preload only fonts needed for the initial viewport and ensure preload declarations match the actual font resource, format and cross-origin behavior. Do not preload every weight or every language subset.
- Subset only when the complete character coverage needed by the product is retained. Include punctuation, symbols, diacritics and all supported scripts; verify fallback behavior for content outside a subset.
- Keep the total transferred font payload around or below **200KB as a performance target**, not a universal pass/fail threshold. Record actual compressed transfer size and justify exceptions for multilingual coverage, brand requirements or reading quality.
- Avoid shipping unused weights, styles and duplicate families. Confirm that the chosen loading strategy does not create unacceptable layout shift or invisible text.

## Typography audit checklist

For a focused typography audit, check the applicable items and report concrete evidence rather than assigning an automatic universal score:

1. Body text is generally at least 16px; reading-heavy content may benefit from 18px or more. Smaller dense-UI exceptions must remain usable and justified.
2. Prose measure is controlled, usually within 45–75 characters at the intended reading width.
3. Body leading supports the content and face; the existing 1.5–1.7 guidance remains the default for ordinary prose.
4. Display, body and utility roles have a clear hierarchy without a flat stack of near-identical sizes.
5. Typeface letterforms, kerning, weights and glyph coverage have been checked at real use sizes.
6. The fallback stack and font-loading behavior keep text available during loading and on failure.
7. Font licences and actual transferred font payload are understood; performance exceptions are documented.
8. The page remains usable at 200% zoom and across the supported viewport range.
9. Headings wrap intentionally without clipping or awkward orphans at narrow and wide widths.
10. Links and other interactive text remain distinguishable, including keyboard focus states.

Report the exact file, selector or component, viewport and observed value for implementation findings. Distinguish a verified failure from a contextual recommendation. Use the wider visual audit's evidence and uncertainty standards; do not turn a single typeface choice or isolated measurement into a verdict that the design is generic.

## Scale

`flat-type-hierarchy` fires at **≥3 distinct computed sizes with max/min < 2.0.** Read that
carefully — the failure is *many sizes spanning too narrow a range*. Generated pages use lots of
steps that all look similar. Designed pages use fewer steps with more contrast.

- Build a modular scale on a ratio (1.2 minor third, 1.25 major third, 1.333 perfect fourth) and
  stay on it. Bigger ratios for editorial, smaller for dense UI.
- Span more than 2× between your smallest and largest.
- **Hierarchy is not size alone.** Weight, color, case, and space are all hierarchy tools, and
  weight in particular adds presence without consuming layout. A page that expresses every level
  through size is why the scale ends up flat.

## Tracking is size-specific

A fixed `letter-spacing` is wrong somewhere by definition:

| Size band | Tracking |
|---|---|
| Display (40px+) | −0.02em, tightening as size grows |
| Body | ~0 |
| Small / caption | slightly positive |
| Uppercase labels, when intentionally used | +0.05em to +0.12em is a useful starting range |

Uppercase text generally benefits from tracking, but neither uppercase labels nor eyebrows are required. Their use must carry real context or hierarchy rather than decorate every section.

Detectors flag tracking tighter than about −0.05em as crushed. Note that Tailwind's own
`tracking-tighter` is exactly `-0.05em`, so the framework default lands on the trigger. Tighten
optically, by eye, at the size you're actually shipping.

## Leading

- Body: **1.5–1.7**. Below 1.3 fires as too tight.
- Display: **1.05–1.2**. Large type needs proportionally less.
- Increase for scripts with tall ascenders/descenders; tighten for dense data UI.

**The Tailwind v4 inversion, worth knowing:** `--text-5xl/6xl/7xl--line-height: 1` but
`--leading-tight: 1.25`. So `text-7xl leading-tight` *widens* display leading versus the default.
The model reaches for a utility named "tight" and makes the type looser. Set display leading
explicitly.

One more: italic display words containing descenders (`y g j p q`) clip under `leading-none`.
Use `leading-[1.1]` with a little bottom padding.

## Measure

**45–75 characters**, 65 ideal. This is the most-cited readability rule and the most-broken one in
responsive layouts. Constrain text containers with `max-width: 65ch`, not the page container.

The generated failure is a paragraph inheriting the full grid width, running 140 characters on a
desktop viewport.

## Numerals

Use `font-variant-numeric: tabular-nums` anywhere digits align or change: stat bands, tables,
timers, prices, dashboards. Proportional figures jitter as values update, which is a small tell
that reads as carelessness.

Oldstyle figures (`onum`) sit better in running prose if the face has them.

## Craft details worth the two minutes

- `text-wrap: balance` on headings prevents one-word last lines.
- Curly quotes and apostrophes, real ellipsis, en dash for ranges, em dash for breaks.
  **Do not** adopt the "ban all em dashes" rule — prescribing a hyphen where an en dash is correct
  damages typography to fool a classifier. Set punctuation correctly for the reader.
- Non-breaking spaces between a number and its unit (`10 MB`, `⌘ K`).
- Turn kerning on. Turn ligatures on where the face needs them.
- Don't underline for emphasis; don't combine bold and italic.
- Use all-caps or italic styling only when the brand, content or reference gives it a clear role; do not apply either as a generic accent treatment.

## Source and licence

This reference incorporates and adapts material from [WondelAI's Web Typography skill](https://github.com/wondelai/skills/blob/main/web-typography/SKILL.md), version 1.5.0, by Wondel.ai sp. z o.o. The upstream work is licensed under the MIT License. The following notice is retained for the adapted material:

Copyright (c) 2025 Wondel.ai sp. z o.o.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

