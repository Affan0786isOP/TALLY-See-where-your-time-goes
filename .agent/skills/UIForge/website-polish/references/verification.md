# Finishing pass acceptance

Record one row per selected feature: feature | applicable route/state | initial status | decision | verification method/result | residual limitation. For missing features outside authorized scope, report rather than install. Use existing project test tooling, [UI Craft polish](../../ui-craft/references/polish.md) and [Mobile Native](../../mobile-native/SKILL.md) for shared verification rather than repeat their full audits.

Minimum targeted evidence for changed surfaces:
- Direct 404 and controlled failure/recovery; distinguish HTTP status, client boundary and network state.
- Desktop and mobile viewport, zoom, supported themes, keyboard navigation and reduced motion; scroll and gesture changes also need supported touch hardware where possible.
- Browser controls and fallbacks (including no share API, blocked clipboard, dismissal, native menu bypass); print preview for print changes, served metadata for preview changes.
- Regression checks for route history, form/unsaved state, focus, console errors, layout overflow and new payload/runtime costs where affected.

Unsupported, not applicable, not run, and failed are distinct from pass. Report hardware/hosting limits honestly. Do not activate unrelated audits or claim production completeness when only source was inspected.
