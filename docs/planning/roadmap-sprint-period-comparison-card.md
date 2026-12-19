# v1.5 standalone period comparison card

Status: verified in a test fixture only. This commit does not add a Dashboard card, release v1.5, enable migration, or change existing study data.

- This is a text-first view of two adjacent local-date windows. Each row shows its exact dates and either logged time, no sessions logged, or unavailable records. Today is explicitly still in progress. There is no estimate of future study time.
- Show a difference and common-scale decorative bars only when both periods contain records. An unlogged window is not measured zero. Totals and dates are accessible without the visualization. No new tab stop or live-region announcement is introduced.
- The component receives the comparison and never reads the clock or storage. Future integration must pass confirmed records or an explicitly unavailable state. Do not attach the combined view to real data until that integration is independently reviewed.

## Verification

- Focused calendar and view cases: 18 passed (12 domain and 6 component). The complete `npm run check` passed 793 tests, lint, TypeScript, build, JS/CSS/font budgets, and the QA ID and font validators.
- `playwright.period-comparison.config.ts`: 12 tests passed with fictional data across Chromium, Firefox and WebKit at 320 px and 1280 px in light and dark. Tests checked exact ranges, explicit no-data states, keyboard tab order, 200% text, no horizontal overflow in the fixture and no automated accessibility violations. This is not a manual screen-reader, physical-device or hosted test.
- Built app CSS and JS are byte-identical to the prior branch snapshot. The dev-only card fixture does not ship in the normal app build. No GitHub Actions checks were read or started.

## Read-source eligibility is fixture-only

A reopened repaired primary with its original recovery copy can look like clean data in the current Dashboard and CSV flags. An absent primary with a leftover recovery copy can also pass the existing CSV read check. Neither means the prior period is empty. The fictional eligibility fixture requires a settled observation for the exact ordered published session view, rejects a present or unknown recovery copy and incomplete or mismatching data, and requires explicit acknowledgement of the latest modeled invalidation. A verified empty/absent primary is empty only if recovery is known absent and the ordered view is empty. The tests model observations; they do not implement a real observer, mint trustworthy evidence, guarantee a cross-tab snapshot, or change the Dashboard.

Both reopened-profile cases use the unchanged adapter through a fictional no-write port. All 29 targeted cases and 863 full local tests passed using Node 24.18.0/npm 11.16.0. Compiled output remained byte-identical to the public reflow runtime. Before mounting, integrate and independently verify real completeness/freshness observations on Dashboard entry/resume, confirmed edits and trusted relevant storage events, and test mobile and accessible behavior. Proposed placement is below Study time by subject and above Your data; it is not approved. The card remains off.
