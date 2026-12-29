---
name: color-expert
description: "UIForge specialist for choosing, comparing, sampling and auditing UI colour schemes, color palettes, gradients, OKLCH ramps, data visualisation and semantic theme tokens. Skip routine token substitutions, layout work, theme switching and non-UI tasks."
---

# UI colour decisions

Use the smallest applicable path. Preserve the user brief, project rules, approved palette, existing token names and explicit constraints (including Fibonacci requests). Work locally. Never change a project when asked only for advice or an audit.

## Choose a path

- **Known token** — apply the existing role in the calling workflow. No generation, research or additional routing.
- **Product examples** — use the existing [palette search](../ui-ux-pro-max/SKILL.md) only when examples are useful. Take candidates from its data, keep the project brief authoritative and avoid a second design-system pass.
- **New scheme** — follow the comparison process below.
- **Logo or screenshot** — sample a local sRGB copy with the extraction tool. Inspect regions separately for small accents. State whether a value is sampled, quantized or proposed. Preserve supplied art and approved brand values. Screenshot recreation remains opt-in.
- **Contrast or colour audit** — measure supplied pairs directly. Report failing foreground, surface, theme, state, raw result, applicable target, suggested fix and untested contexts. Preserve working colours.
- **Gradients, charts, wide gamut or naming** — open only [techniques](references/techniques.md) for the requested topic.

## Compare directions

1. Read existing tokens, brand anchors, audience, content density, media, accessibility needs and target screens. Use available context before asking for missing material constraints.
2. Specify the dominant surface, desired contrast, vividness, temperature and focal action. Vary lightness and chroma deliberately. Avoid generic industry symbolism, fixed colour percentages and mechanical inversion.
3. For an open choice offer three directions by default. Familiar uses restrained neighbours, distinctive uses a separated accent, experimental explores triadic relationships. Choose genuinely different anchors if allowed. With locked neutrals vary surface contrast, accent scope or layout of colour instead. Never invent a replacement brand. Respect a requested count or a request for a single decision.
4. Use [local tools](references/tools.md) for reproducible drafts. Adjust the role assignments to the actual design. The seed remains available verbatim. Generated roles are proposals. Where approved values conflict with readability, keep the identity intact, try another foreground, outline or surface and disclose remaining failures.
5. Validate actual pairs in both themes. Review chart collisions and non-colour cues. For each option present an SVG with light and dark examples, labelled hex values, trade-offs, measured findings and one project-specific recommendation. Honour a text-only request. A static comparison does not start the prototype picker.
6. Once implementation is in scope, reuse existing theme infrastructure. Map raw references to semantic roles then component states. Export only requested formats. Preserve project colour space and dependencies. Check default, focus, hover, selected, active, disabled, loading, empty, error and success states at actual sizes. Verify rendered screens after export.

## Ownership

Return results to the caller. UI craft owns hierarchy and polish, dark-mode engineering owns switching, persistence and flash prevention, and visual redesign preserves existing behaviour. Do not recursively invoke another design pass. Brand-kit creation, image generation and animation implementation stay outside this specialist.

[Source, adaptation notes and optional research](references/sources.md)
If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.