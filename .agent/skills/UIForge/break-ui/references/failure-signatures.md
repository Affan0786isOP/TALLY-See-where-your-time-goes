# UI Failure Signatures and Content-Fitting Rules

This is a DevForge-authored diagnostic reference for `break-ui`. The upstream repository does not publish a file at this path. Use it with the upstream `CATALOG.md`; the catalog supplies adversarial values, while this guide helps identify the resulting layout failure and choose a safe correction.

## Diagnose the failure before proposing a fix

| Signature | What it looks like | Likely causes to inspect |
|---|---|---|
| Horizontal escape | Text, cards, or controls extend beyond the component or viewport | Flex/grid children retaining intrinsic minimum width; long unbroken tokens; fixed widths; missing wrapping constraints |
| Silent clipping | Text or controls are cut off without an affordance | Fixed heights; `overflow: hidden`; line-height mismatch; clipped focus rings; ancestor clipping |
| Unstable wrapping | One row becomes much taller, labels split awkwardly, or nearby controls jump | Content-dependent heights; narrow text columns; flex shrink; unbounded labels; inconsistent line clamping |
| Misleading truncation | Different records look identical, or the important suffix disappears | End ellipsis on IDs/filenames/versions; missing full-value access; truncation applied to action labels or critical status |
| Column collapse | An avatar, icon, action, or badge becomes narrow or distorted | Flex items allowed to shrink; missing fixed flex-basis; no separation between text and action columns |
| Grid blowout | One long value widens a whole grid or forces horizontal scrolling | Grid tracks using intrinsic `auto` minimums; missing `minmax(0, 1fr)`; descendants lacking `min-width: 0` |
| Control displacement | Actions become unreachable, overlap text, or move outside the row | Long content without a bounded text column; absolute positioning tied to the wrong ancestor; insufficient space allocation |
| State mismatch | Empty, loading, error, or one-item states leave holes or broken alignment | Only the populated state was designed; conditional content has no reserved layout or fallback |
| Density/performance failure | Large collections become slow, noisy, or unusable | Unbounded rendering; no pagination/virtualization; repeated expensive formatting or media work |
| Locale/direction failure | Text or punctuation appears in the wrong order; translations collide with icons | Assumed left-to-right order; fixed label widths; no bidirectional isolation; hard-coded English lengths |
| Zoom/text-scale failure | Controls overlap or text clips at 200% zoom or larger text settings | Fixed pixel heights; non-wrapping labels; absolute dimensions; layout not allowed to grow |
| Media failure | Broken avatars, distorted crops, layout shift, or invisible logos | No fallback; missing intrinsic dimensions/aspect ratio; wrong `object-fit`; color contrast depends on background |
| Interaction failure | Hover-only controls, hidden focus, or tiny action targets | Hover-only visibility; clipped focus indicators; insufficient target size; disabled state communicates no reason |

## Content fitting decisions

Choose the least destructive behavior for the meaning of the field. Do not apply one truncation rule to every string.

- **Names and human-readable titles:** allow wrapping where the surrounding layout can grow. Preserve the full value.
- **Emails, URLs, long identifiers, and opaque tokens:** allow emergency wrapping when readability permits. For dense single-line rows, use deliberate middle truncation only when the complete value remains accessible and copyable.
- **Filenames and version labels:** avoid end truncation when the suffix or extension distinguishes the item. Prefer middle truncation or a responsive second line.
- **Status text and badges:** keep the meaning visible. Let badges wrap or move to a secondary line before shrinking the primary content to nothing.
- **Counts and numeric values:** use locale-aware formatting and tabular numerals where values update. Test zero, one, negative, very large, and fractional values.
- **Optional fields:** define an intentional fallback or omit the slot without leaving unexplained separators, empty labels, or phantom spacing.
- **Images and avatars:** reserve their dimensions, prevent unintended flex shrink, preserve aspect ratio, and provide a deliberate fallback for missing or failed media. For initials, segment graphemes, ignore name suffixes such as Jr. and III, and use the fallback icon when usable initials are missing.
- **Actions:** keep essential actions reachable at narrow widths and keyboard focus visible. Do not solve text overflow by covering, clipping, or hiding an action.

## Structural checks

When the symptom points to layout sizing, inspect the actual containing layout before changing CSS:

- Flex row: text-bearing children often need `min-width: 0`; non-text icons and actions usually need `flex-shrink: 0`.
- Grid: use a zero-minimum flexible track (for example, `minmax(0, 1fr)`) when content must not dictate the column width.
- Wrapping: use `overflow-wrap: anywhere` for genuinely unbreakable user-controlled strings when breaking within the token is acceptable. Do not apply it indiscriminately to normal prose.
- Clipping: remove unnecessary fixed heights and ancestor clipping; preserve visible focus rings and reachable controls.
- Truncation: make it an explicit product decision, not a side effect of `overflow: hidden`. Ensure the complete value can be inspected or copied.
- Large lists: distinguish a visual layout issue from an unbounded rendering/performance issue; test the real supported limit and use the project's established pagination or virtualization pattern.

These are diagnostic starting points, not automatic prescriptions. Confirm the data shape, component semantics, container width, and existing design conventions before recommending a change.

## Verification matrix

Test the same fixture in the component's real container and at:

1. The supported narrow width (include 320px where the product supports it).
2. The widest supported layout.
3. 200% browser zoom and larger text settings where applicable.
4. Dark mode and RTL when the product supports them.
5. Keyboard-only interaction and touch, including actions normally revealed on hover.
6. Empty, one-item, partially populated, and realistic large-collection states.

Record whether each finding was observed in a rendered browser or inferred from the code. Do not claim visual verification without rendering the affected state.
