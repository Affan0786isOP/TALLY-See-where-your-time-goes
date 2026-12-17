# Stage 03 — Session entry

Affan explicitly requested Stage 3 while Stage 2 remains blocked on CI. Work privately on stage/03-entry from stage/02-foundation 121b920. Stack the draft PR on that branch. After Stage 2 merges, reconcile the squash with integration before merging Stage 3. No hosting, release or publication.

Read the Stage 3 row in docs/README.md, 6A, 7B layers and relevant 1.5 cases. Tests first. Use Ponytail 5.3.3 at ~/.claude/plugins/cache/ponytail/ponytail/5.3.3/AGENTS.md. Keep session drafts local and persist before publishing.

| Package | Owner | Paths |
| --- | --- | --- |
| B+ form, validation, projection, shell, app and browser tests | Sonnet | src/features/sessions, src/app, src/domain except goal files, src/styles, tests/e2e |
| Exact decimal goal parsing for later goal editor | Sol | src/domain/goal.ts and goal.test.ts |
| Mechanical F1, SEC and V case data | Hydrogen | tests/fixtures/entry.ts |
| Integration and evidence | Astra | Stage notes, docs, handoff and PR |

F1, SEC, V, ST-05, UX-18a–c, NAV-01–02, MOB-F1. Keep History filters, full Dashboard and goal editor for their stages. All checks initially NOT_RUN. Independent review by Opus.

Graph Verify C-Users-affan-OneDrive-Documents-CODING-PROJECTS-UpGrad-Projects generation 10:12:56Z. Search results for App, useShell, createLocalStorage, isSession and hasConflict fit one page. Coverage checked for src and tests. Unresolved calls include App, so check actual source when editing. Storage load/save and domain/session.ts own committed records and validation. No code changes to storage expected.
