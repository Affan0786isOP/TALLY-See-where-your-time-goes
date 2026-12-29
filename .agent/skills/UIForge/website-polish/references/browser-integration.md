# Browser integration

- **Adaptive favicon:** reuse the approved brand mark; supply an ordinary default icon and optional light/dark variants. Check actual tab rendering and fallback at small sizes, direct routes and browser theme changes. Keep existing theme initialization authoritative; don't add a second theme store. [Dark Mode Engineering](../../dark-mode-engineering/SKILL.md) owns the theme system.
- **Text selection:** use existing semantic tokens; preserve legibility and ordinary text selection. [Visual Redesign states](../../visual-redesign/references/04-states.md) owns the styling pattern.
- **Context-aware menu:** prefer the native menu. When a custom context menu serves a specific surface, expose equivalent visible/keyboard actions, support Escape and return focus, handle viewport edges, and keep a documented native-menu bypass (for example Shift + right-click where supported). Never blanket-intercept right-click, editable controls, link/image browser actions or selection.
- **Keyboard shortcuts:** use a discoverable list with non-shortcut equivalents; avoid browser/OS/assistive technology conflicts, editable fields and composition events. For single-character shortcuts provide disable/remap or focus-only activation. Use [UI Craft polish](../../ui-craft/references/polish.md) for focus and interaction-state checks.

Verify with keyboard only, mouse and touch; unsupported optional capabilities fall back without breaking the primary task.
