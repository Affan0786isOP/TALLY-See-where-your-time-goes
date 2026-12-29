# Scroll and navigation finishing

Start from native scrolling; audit root versus nested containers, route restoration, anchor targets, sticky headers and keyboard scrolling. For platform scroll and gesture pitfalls use [Mobile Native](../../mobile-native/SKILL.md); for scroll choreography, transitions and decorative overscroll use [AnimForge](../../../AnimForge/SKILL.md). Do not replace native pull-to-refresh by default.

- **Scrollbar:** prefer native styling and theme tokens, leaving platform preferences and forced colours usable. If a custom draggable indicator is justified, make the scroll container the single source of truth; sync after resize/content changes and use a native scroll fallback. A decorative indicator is not a replacement scrollbar. Test wheel, touch, trackpad, keyboard, drag and non-scrollable content.
- **Progress:** use the active scroll container's reachable range (scroll extent minus viewport); handle zero range, dynamic content, nested scrolling and route changes. Avoid redundant announcement of continuous updates.
- **Back-to-top:** useful on lengthy pages; leave short pages uncluttered. Do not steal focus or obscure controls. Respect reduced motion and ensure keyboard users can reach the destination.
- **Pull-to-refresh:** a real refresh action must have a reachable non-gesture equivalent, clear busy/outcome feedback, single-flight behaviour and unsaved-work protection. If native refresh is welcome, do not globally suppress overscroll. Test conflicts with drawers and nested lists.
- **Navigation:** use glass or transitions only when they serve the approved visual direction and preserve contrast, focus, history, deep links and scroll restoration. Route visual changes to [UI Craft polish](../../ui-craft/references/polish.md).
