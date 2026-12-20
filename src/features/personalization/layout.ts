import type { Layout } from '../../domain/preferences';

// personalization.css reads this attribute. Call it from the same place the theme is applied,
// before first paint when a saved layout is known.
export function applyLayout(layout: Layout, root: HTMLElement = document.documentElement): void {
  root.dataset.layout = layout;
}
