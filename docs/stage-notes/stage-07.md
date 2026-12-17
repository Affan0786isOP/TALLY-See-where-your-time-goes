# Stage 7 — Dashboard

Branch stage/07-dashboard from Stage 6 at 6342b6e. Affan requested all branches pushed to the private repository, one branch per stage. Astra owns Git writes. No PRs, watches, merges, deployment or publication.

Use 4.1 A (phase-04/README.md), 4.6 A, 4.7 A+B, 5.2 goal input, 5.3–5.5 and 5.7. Test 1.5 and 7B F5, V, DT, MOB-F5, MOB-09 and applicable earlier cases. Reminders are Stage 8. Sample loading is Stage 9. Use codebase-memory and Ponytail 5.3.3 from ~/.claude/plugins/cache/ponytail/ponytail/5.3.3/AGENTS.md.

- Sol owns domain analytics, week, entry and their unit tests. analytics(sessions, today) in analytics.ts returns { rows: {subject:string, minutes:number, daily:number[]}[], lowest: {subject:string, rating:number, date:string}[] }. Daily minutes run oldest first. Lowest contains the winner and other tied minima in order. goalProgress(minutes, goal) in week.ts returns {percent:string, fill:number, remaining:number, reached:boolean}. Percent includes grouping and %. Fill is 0–100.
- Hydrogen owns tests/fixtures/dashboard.ts. Export dashboardExample for 4.1, maxWeek for MOB-09 ending 16 Dec 2026 and confidenceCases for F5-16–20, 32 as Record<string, Session[]> keyed by acceptance ID. Use deterministic Session[] values. Reuse sampleS elsewhere.
- Sonnet owns src outside domain, dashboard unit and browser tests and adjustments to existing tests. Use the domain API above, the existing parseGoal and shared calendar. Cover layout, chart details, lowest confidence, goal persistence, failures, projections, validation, midnight and accessibility.
- Astra owns tests/e2e/dashboard-integration.spec.ts for mutations and History filter isolation, integration and docs. Opus reviews independently.

Graph generation 15:50:20Z checked App, state, week, entry and goal. Existing projectWeek, parseGoal, subjectSuggestions and useShell located. Sol used the graph directly when the skill file was inaccessible.

Checkpoint 99209af. Domain and fixture checks passed including 44 scoped unit tests, six confidence winners and MOB-09 maths.

Checkpoint d77e0d4. Dashboard, goal editing, storage and browser integration shipped to the private branch. Both subject suggestion callers pass today. F5-33 passed in both layouts. Fixed a stale edit after navigating away and discarding, verified by reopening Add session. Goal conflict coverage uses two tabs. Weekly totals and charts stay independent of History filters. Midnight removes expired time without dropping all-time confidence.

The local check passed 248 tests, lint, types, build, budgets, QA IDs and fonts. Playwright passed 254 with zero retries and four desktop skips for phone-only cases. After the phone layout adjustment, 10 targeted mobile checks passed. Inspected the desktop Light and phone Dark renders. **For review by Claude** — secondary confidence ties use an expandable list. Opus review of the final commit is pending. Physical phone and manual screen-reader testing are outstanding.
