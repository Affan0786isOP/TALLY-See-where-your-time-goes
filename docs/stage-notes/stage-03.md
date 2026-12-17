# Stage 03 — Session entry

Affan explicitly requested Stage 3 while Stage 2 remains blocked on CI. Work privately on stage/03-entry from stage/02-foundation 121b920. Stack the draft PR on that branch. After Stage 2 merges, reconcile the squash with integration before merging Stage 3. No hosting, release or publication.

Read the Stage 3 row in docs/README.md, 6A, 7B layers and relevant 1.5 cases. Tests first. Use Ponytail 5.3.3 at ~/.claude/plugins/cache/ponytail/ponytail/5.3.3/AGENTS.md. Keep session drafts local and persist before publishing.

| Package | Owner | Paths |
| --- | --- | --- |
| B+ form, validation, projection, shell, app and browser tests | Sonnet | src/features/sessions, src/app, src/domain except goal files, src/styles, tests/e2e |
| Exact decimal goal parsing for later goal editor | Sol | src/domain/goal.ts and goal.test.ts |
| Mechanical F1, SEC and V case data | Hydrogen | tests/fixtures/entry.ts |
| Integration and evidence | Astra | Stage notes, docs, handoff and PR |

F1, SEC, V, ST-05, UX-18a–c, NAV-01–02, MOB-F1. Keep History filters, full Dashboard and goal editor for their stages. Independent review by Opus.

Checkpoint at 24bb133. Sol completed goal parsing at 9370676. Hydrogen extracted 39 acceptance rows and Astra checked literal persistence with a fresh adapter at 7388bf8. Sonnet implemented the drawer, full-screen form, validation, week projection and browser tests. Astra fixed a transient contrast failure, modal focus and scroll restoration, Back/Forward handling, clock rescheduling and the missing UUID path.

Local Node 24.18.0 passed npm run check (117 tests) and Playwright (78 tests at two widths). Three repeats of the entry axe and traversal tests passed all 18 runs. CI and Opus pending. F1-23/24, downstream SEC rendering, filtered NAV-02 and goal editor outcomes need later screens.

**For review by Claude** — the parser accepts .05 hours and permits separate minutes with an integral 7.000. It supplies a validation message for malformed minutes. Review these choices before the goal UI ships.

Graph Verify C-Users-affan-OneDrive-Documents-CODING-PROJECTS-UpGrad-Projects generation 10:12:56Z. Search results for App, useShell, createLocalStorage, isSession and hasConflict fit one page. Coverage checked for src and tests. Unresolved calls include App, so check actual source when editing. Storage load/save and domain/session.ts own committed records and validation. No code changes to storage expected.

Checkpoint at 3137f0a. Opus conditionally approved befc511 after a clean rerun. Astra fixed repeat announcements, date picker activation, F1-16 coverage and submit-time date feedback. Local checks passed 119 Vitest and 82 Playwright cases. Independent recheck and CI clearance pending. Both stage gates remain in place.
