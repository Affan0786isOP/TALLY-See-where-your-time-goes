# Browser-native scroll and view transitions

Use the shared [motion policy](../../references/motion-policy.md). Both examples have an ordinary visible state and can be used without a library.

## Scroll-linked decorative accent

The accent stays in its resting position without timeline support or when the user requests reduced motion. Keep content and controls out of the animated accent.

```css
.scroll-accent { transform: none; }

@supports (animation-timeline: view()) and (animation-range: entry) {
  @media (prefers-reduced-motion: no-preference) {
    .scroll-accent {
      animation: accent-enter 1ms linear backwards;
      animation-timeline: view();
      animation-range: entry;
    }
  }
}

@keyframes accent-enter {
  from { transform: translateY(8px); }
}
```

## Same-document view transition

Call this when a user selects a new view. Render immediately when the browser lacks the API or reduced motion is on. The render callback should update the DOM and preserve focus as it would for an ordinary view change.

```js
function changeView(render) {
  if (
    typeof document.startViewTransition === 'function' &&
    matchMedia('(prefers-reduced-motion: no-preference)').matches
  ) {
    return document.startViewTransition(render).updateCallbackDone;
  }

  return render();
}
```

Use a project timing token or a short opacity transition for the browser snapshots. Verify that the old view stops accepting input and the new view is usable immediately after the update.
