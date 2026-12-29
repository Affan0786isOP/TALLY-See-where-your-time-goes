# Utilities and interaction finishing

For loading, empty, success, error, disabled and permission states, use [UI Craft polish](../../ui-craft/references/polish.md) and [hardening](../../ui-craft/references/harden.md). For tooltips use [component patterns](../../ui-craft/references/component-patterns.md); keep essential instructions available without hover.

- **Share:** offer only if a page/resource is genuinely shareable. Prefer native share when supported, with a keyboard-accessible copy-link fallback, user-initiated action and honest completion/cancellation feedback. Share canonical public URLs; omit sensitive parameters, credentials and private content. Do not expose third-party tracking by default.
- **Image viewer/lightbox:** only for useful image inspection. Reuse the existing accessible dialog pattern, maintain meaningful alt/caption data, close with Escape, restore focus, support touch/keyboard and preserve browser zoom. Keep ordinary links usable without the enhancement.
- **Optional easter egg:** use [UI Craft delight](../../ui-craft/references/delight.md) only if aligned with the product. It must not gate ordinary functionality, create misleading UI, rely on inaccessible gestures or add unnecessary payload.
