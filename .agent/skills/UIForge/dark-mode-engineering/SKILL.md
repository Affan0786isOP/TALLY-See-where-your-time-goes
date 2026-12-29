---
name: dark-mode-engineering
description: Complete dark mode design and engineering system for web and mobile applications. Combines atmospheric color theory and WCAG accessibility standards (elevation tints, contrast ratios, saturation dampening, dynamic environment theming) with dual-strategy implementation architectures (Tailwind CSS utility classes vs CSS custom property tokens, dark mode flash prevention, cross-surface parity, and bug debugging). Use when designing dark themes, implementing dark mode toggles, auditing theme contrast, or resolving theme synchronization bugs.
---

# Dark Mode Engineering

Unified architecture for designing, implementing, and debugging production-grade dark mode systems.

## When to Use & Routing

Evaluate whether the task is aesthetic/thematic design or code-level implementation:

1. **Aesthetic Theming, Palette Design & WCAG Contrast**
   - **Scope:** Crafting atmospheric dark palettes (slate, deep navy, obsidian vs pure black #000000), surface elevation layering with subtle white opacity overlays, desaturating vibrant accent colors for dark surfaces, and ensuring WCAG AA/AAA contrast ratios.
   - **Reference File:** Read [design.md](references/design.md) for color models, atmospheric palettes, typography weight adjustments, and accessibility matrices.

2. **Code Implementation, Dual-Strategy Token Architectures & Bug Fixes**
   - **Scope:** Implementing dark mode via Tailwind CSS class strategy (dark:...) versus CSS Custom Properties (--bg-surface), preventing Flash of Unstyled Theme (FOUT/SSR theme mismatch), multi-surface synchronization (web, React Native, electron), and fixing hardcoded hex overrides.
   - **Reference File:** Read [implementation.md](references/implementation.md) for theme provider setup, token maps, SSR hydration scripts, and the bug troubleshooting registry.

## Core Universal Invariants
1. **Never Pure Black for Surfaces:** Use off-blacks (#0f172a, #121212, #0b0f19) to preserve depth perception and reduce eye strain. Pure black #000000 is reserved strictly for OLED battery savings when requested.
2. **Elevation via Light, Not Shadow:** Dark surfaces cannot cast dark shadows. Express depth and elevation by lightening surface background colors (1-5% white tints per elevation layer).
3. **Adapt Brand Colors Deliberately:** Evaluate each brand color on its dark surface. Adjust chroma or lightness only when contrast, legibility or visual comfort requires it; do not apply a fixed percentage or alter an approved brand color that already works.
4. **Prevent SSR Theme Flash with one initialization strategy:** Prefer the theme provider or framework mechanism already used by the project (for example, `next-themes` when it is installed and configured). Add a custom synchronous `<head>` script only when the project has no existing initializer and the chosen persistence strategy requires it. Do not create a second localStorage key, provider or source of truth. Respect the user's saved preference and the system preference according to the product's theme policy.


## UIForge colour support

Own elevation, persistence, theme switching and flash prevention here. For paired palette design or computed contrast use [color-expert](../color-expert/SKILL.md). Return the result to this workflow without restarting routing.

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.