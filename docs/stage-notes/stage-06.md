# Stage 6 — History filters

Local stage/06-filters from 28a6d66. Opus approved Stage 5 at 53745a5. No remote operations, PRs, watches, deployment or publication.

Use approved 4.5 C, 1.2 F4, 5.2 range rules, 1.5 and 7B F4-01–14, MOB-F4, NAV-02 and V-05. Keep all stored sessions available for validation, projections and the dashboard. Preserve matching subtotals, focus and count announcements. Test resizing with unapplied edits. Defer only metrics and alerts whose UI is not built. Use Ponytail 5.3.3 from ~/.claude/plugins/cache/ponytail/ponytail/5.3.3/AGENTS.md.

- Hydrogen owns tests/fixtures/filters.ts for the five fictional 4.3 records. Reuse existing historyH elsewhere.
- Sonnet owns src and tests/e2e/filters.spec.ts plus necessary existing browser test adjustments. Write tests first. Use historyH and the five-record filterExample from tests/fixtures/filters.ts.
- Astra owns docs, integration and separate cross-feature browser tests for NAV-02 and V-05 in tests/e2e/filter-integration.spec.ts. Opus reviews the integrated commit.

Graph coverage checked for App, History, group and History fixtures at generation 15:15:56Z. Verify wiring in source.

Checkpoint 83beee3. Hydrogen validated five records and daily totals of 75, 85 and 40 minutes. Maths on 16–17 December totals 70 minutes. Before implementation, all four NAV-02 and V-05 browser cases in 8ddee90 stopped at the missing desktop Subject selector or phone Filters button. Rerun against the integrated build.

Opus approved 4f3263d for local integration. Integrated desktop fields, phone preview and matched daily time. Editing the last match previously lost keyboard focus at both widths. History search now receives focus when the edited row disappears. Deletion uses visible focus order and all records for daily totals.

Opus confirmed npm run check on a clean archive with 175 unit tests, lint, types, build, budgets, 229 QA IDs and fonts. Playwright passed 189 tests without retries, including all eight integration cases. Three phone-only cases skipped desktop and passed mobile. The weekly totals of 135 and 165 minutes were verified in entry. Dashboard and alert UI assertions await those features. Real phone and manual screen-reader checks remain open.

Opus accepted the retained native subject option, polite live region and unfiltered count. **For review by Claude** — 4.3 applies to a trip to Dashboard and back. Preserve the filters in memory until reload. Resizing alone retains a phone draft. Editing inline replaces it.

Follow-up d000642. Separated search and sheet styles and restored focus to search on sheet-to-desktop resize. Added browser cases for draft replacement, invalid dates across layouts, Dashboard return and last-match deletion. Four of eight failed before the fixes. Final local npm run check passed with 175 unit tests. Playwright passed 197 with three desktop skips and no retries.
