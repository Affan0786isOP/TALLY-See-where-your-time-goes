# Safe Visual Redesign & Verification

## Non-negotiable behavior boundary

A visual redesign preserves the product's behavior. Do not change state handling, form validation, event handlers, API contracts, authentication, routing, data semantics or business logic as part of aesthetic work.

Before editing a complex component:

1. Read the complete component and the files that define its state, handlers and data dependencies.
2. Identify selectors, classes, IDs and data attributes referenced by scripts, tests, analytics or automation.
3. Record the existing behavior and important states.
4. Keep the change set limited to the user's authorized visual scope.

## Preferred implementation strategy

1. Inspect and record the baseline before changing styles.
2. Translate the approved decision sheet into project-specific tokens.
3. Prefer the existing styling system and theme architecture. Add a separate override layer only when it is safer and easier to remove than editing existing styles.
4. Change classes only after checking for selector dependencies and runtime references. Keep conditional expressions and event wiring unchanged.
5. Change DOM structure only when required for semantics, accessibility or responsive presentation. Preserve component contracts, state and behavior.
6. Keep every change reversible where practical. Do not remove existing stylesheets or dependencies merely to make the new visual layer cleaner.

There is no mandatory seven-layer recipe. Work in small, testable groups that fit the codebase; tokens, typography, layout, components, states and optional motion may need different orders in different projects.

## Motion and atmosphere are opt-in

Do not add `data-reveal` attributes, scroll observers, entry animations, grain, glows, glass, shadows or section alternation as automatic surgery layers. Add a treatment only when the decision sheet gives it a job and the user-approved scope permits it.

- Keep content visible by default. JavaScript may enhance an entrance but must not gate content visibility.
- Never add a new script or library just to make a static page feel more animated.
- Use [`05-motion.md`](05-motion.md) for named purpose, interruptibility and reduced-motion behavior.
- Hover styling must not be the only feedback; preserve keyboard focus and touch feedback.

## Verification gate

After each coherent change group, verify the relevant checks:

| Area | Verify |
|---|---|
| Routes and navigation | Existing pages and destinations still work |
| Forms | Validation, submit behavior, loading and error states remain intact |
| Data | API requests, displayed values and empty states retain their meaning |
| Interaction | Toggles, menus, dialogs, keyboard actions and event handlers still work |
| Accessibility | Semantic controls, keyboard access, focus visibility, contrast and reduced motion |
| Responsive behavior | No overflow or obscured content at supported mobile, tablet and desktop sizes |
| Rendering | No console/runtime errors; compare before/after screenshots when available |

If a behavior regression appears, revert or repair the last change group before proceeding. Do not call the redesign complete based only on a screenshot.

## Rollback

Prefer small commits or isolated style layers that can be reverted without removing unrelated project work. A single override stylesheet is one option, not a requirement. The rollback boundary must match the actual architecture.
