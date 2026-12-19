# Keep CSV from exporting stale study records

Both entry points refuse export when an observed change from another tab alters the study sessions or clears the origin. Keep the current screen and dirty forms intact; ask for reload. An unrelated key or a theme update with the same sessions does not invalidate CSV. A fresh read-only comparison immediately before building the file is a second check if an event was missed; it does not repair or write storage, and is not atomic across browsers or tabs.

On the combined source, lint, typecheck, **647 unit/component tests**, build, asset budgets, 229 QA IDs and font checks passed. **72 focused CSV browser cases** passed, 12 each at 320 and 1280 in Chromium 158, Firefox 162 and WebKit 27.2. Covered real peer Clear all with a draft, dropped-event fallback after peer add, observed origin clear with identical bytes restored, unrelated keys, same-tab save, exact CSV bytes and filtering. For narrow layouts the test opens the actually visible Filters button instead of assuming browser mobile emulation labels. No physical-phone or full cross-tab coherence claim. The separate known-red v1.2.1 write race remains gated.

[CSV import guide](../csv-import.md) · [Roadmap sprint](roadmap-sprint-2026-12-19.md)
