# Signs of slop

Go through every group and note each sign you find with where it lives. Each line pairs the sign with its fix.

## Surfaces and color

- Generic purple-to-blue or violet-to-pink gradients on backgrounds, cards, buttons or active navigation → use neutral surfaces and a purposeful accent; retain a gradient when it is an approved, subject-specific brand treatment.
- Gradient text in headings, numbers or the logo → prefer solid text when the gradient is decorative or hurts legibility; retain a deliberate brand treatment when contrast remains clear.
- Decorative colored glows, like `shadow-[0_0_20px_rgba(139,92,246,0.5)]`, `drop-shadow` on emoji or glowing pills → remove; use surface steps and hairlines for depth. Keep a glow only when the element is genuinely emitting light and the effect communicates that.
- Radial color washes or blurred blobs behind content → remove generic atmosphere; retain a subject-specific environmental layer only when it depicts the product world and does not obscure content.
- Neon or high contrast colored borders → hairline at 6 to 10% opacity
- Many near identical tints of the same hue for text, like five lavenders → three text roles from one neutral ramp
- Every element highlighted, so nothing stands out → establish one leading accent; add other hues only when they carry distinct meaning, such as data series or status
- Glass cards with a white inner highlight and a colored shadow → plain raised surface with a hairline

## Type

- Headings at weight 800 or 900 → check whether the weight is generic emphasis; use a lighter display weight unless the typeface, brand or reference calls for heavier.
- Unmotivated repeated uppercase labels with wide tracking, like `NAVIGATION` or `PAID THIS MONTH` → sentence case at normal or slightly open tracking; keep uppercase when the brand or content gives it a real role
- Too many sizes and weights on one screen → a few sizes from the scale, weights 400 and 500
- Numbers in mixed formats, like `$48,210` next to `$124,860.40`, or `07` → one format, tabular figures
- Negative letter spacing on small text → zero or slightly positive
- A single italic word used as a generic headline accent → use a treatment derived from the brand and content; retain italics when they have a genuine typographic role

## Icons

- Emoji as nav icons, label decoration or status, like 🏠 📥 🚀 💰 ⚠️ 📈 🔥 😬 → one line icon set or nothing
- Emoji inside pills and counts, like `18 👤` → plain number
- Icons in many sizes and colors → one size, one stroke, text role color
- Icons nudged off the column → same icon box width in every row
- A sparkle ✨ for anything AI → remove or use a plain icon only where it explains something

## Spacing

- Unexplained one-off values, like `mt-[13px]`, `ml-[7px]`, `h-[31px]` → check whether a coherent scale or existing token would better express the intended rhythm; keep deliberate exceptions
- Rows in one list with unexplained different heights or gaps → consistent sizing, unless content, state or touch-target requirements justify a difference
- Groups that sit closer to their neighbours than to their own items → smaller gaps inside groups, bigger between them
- Uneven padding inside sibling cards → one padding
- Big empty gaps above a section and cramped space below it → balanced rhythm

## Copy

- Greeting headlines, like `Welcome back, Damir! 👋` → prefer the page or period as the title unless a personal greeting is meaningful to the product and its voice.
- Repeated or hype-driven exclamation marks, especially `!!` → check whether a plain statement better fits the product voice
- Changes without a reference, like `+12%!!` or `3 less!!` → `+12% vs last month`, `3 fewer vs last month`
- Wordy placeholders, like `Search anything...` → `Search`
- Hype words, like supercharge, seamless, unlock, magic, revolutionize → replace generic hype with what the thing actually does; retain a term when it is accurate, product-specific and part of the approved voice.
- Inconsistent terminal punctuation on short labels and buttons → apply the component's established content and localization convention consistently
- Fake looking data, like `$123,456` or `[X]` → plausible numbers

## Components

- Glowing pills for counts, plans, shortcuts or status → quiet mono text or a keycap
- `PRO`, `New ✨`, `Beta 🚀` badges everywhere → remove or one quiet text badge
- Every element a full pill, from search to buttons to cards → radius by size, nested radius math
- Charts with rainbow bars, glowing bars, pill-shaped bars or uppercase day labels → use a muted grid, clear labels and one leading highlight; add distinct accessible series colors when the data genuinely requires them.
- Every chart or stack in several shades of the accent, so nothing leads → neutral steps with the accent only on the one thing that matters
- Sparklines, tallies or mini bars added to every stat card → the number, its label and its change
- Equal cards side by side, each with the same chart or layout → inspect whether they create a generic dashboard template; keep equal dimensions for genuinely parallel comparisons, or establish a clear primary chart and supporting data when hierarchy calls for it.
- Logo as a generic gradient tile with a sparkle and a gradient wordmark → prefer the product name plus a simple mark; retain a distinct approved brand mark
- Logo mark as a glossy orb, a gradient ball or a glowing dot → a flat glyph in one solid color, or the wordmark alone

## Landing pages and heroes

- A pill badge above the headline, like `✨ Introducing X 2.0` → remove, or a quiet text link if it is real news
- A headline that could fit any product, like `Supercharge your workflow with AI` → say what the product does for whom
- Gradient or shimmer on the headline → prefer solid text when decorative or hard to read; retain a deliberate, legible brand treatment
- Floating blobs, orbs, grids and glowing lines behind the hero → plain background or one real product visual
- Everything stacked and centered, headline, text, buttons and a picture below → compare it with an asymmetric split or product-led composition; keep a centered stack when the headline, content length and reference make it the clearest choice. See the Layout pass.
- Three or more buttons, or chips and avatars stacked under the buttons → one primary and at most one secondary action
- `Trusted by 10,000+ teams`, `Loved by 10,000+`, rows of avatar dots or five stars without a source → ask if it is real, then make it quiet and specific or remove it
- Parallax and elements floating on scroll → static layout, motion only with a purpose
- Feature cards with an emoji, a bold title and a vague line each → fewer features, concrete copy, line icons or none

## Visuals

- Glossy 3D blobs, orbs, liquid chrome shapes or a purple nebula as the hero visual → the product itself or one concrete metaphor for what it does
- Stock robots, glowing brains, circuit lines or holograms for anything AI → remove, or show what the AI actually produces
- Text, fake buttons or a fake logo baked into an image → real text in the page, a clean image without text
- An image that does not blend into the page, with a hard edge and a different black → background matched to the page and a soft mask at the edges
- A decorative visual on every section → remove repetition that adds no information. Landing-page feature sections and case studies may each need a distinct, truthful product visual when it helps explain the content.

## Motion

- `animate-pulse`, `animate-ping` or breathing glows on things that are not live → static
- `transition-all` and `hover:scale` on cards and buttons → color or surface step on hover, a tiny scale down on press
- Bouncy springs and overshoot on simple UI → one ease-out curve
- Everything flying in on load from different directions → remove the decorative scatter. Keep the page static unless an entrance has a clear purpose; if one is needed, describe a single coherent sequence for Motion Engineering.
- Parallax, floating loops and elements that move on scroll → static layout
- Animating width, height, top or left → flag for Motion Engineering review; prefer transform/opacity for continuous movement, and use a layout-aware technique only when the interaction requires it and performance is verified

## Template look

These are not slop, but they are what a cleaned up screen falls back to when nobody made a decision. Watch for them after the passes.

- Pure grey #161616 page, Inter, white text and the old brand color on one button, on a product whose world is warm or bright → a ramp tinted toward the world and an accent from it
- A headline that would fit another product if you swapped the name → say what this product does, with its own nouns
- A hero visual that is an empty box or a generic picture → a product preview in code or an image from the world
- Every product getting the same layout, type and palette → let the direction choose

---

Part of unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. Keep this credit in copies and adaptations.
