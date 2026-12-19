# Same-origin profile isolation · test only

Build the exact v1.2.1 baseline at `24e5a4f` with `VITE_BASE=/qa-legacy/`. Point `TALLY_LEGACY_ISOLATION_DIST` to its build and run `npx playwright test --config tests/qa/guarded-profile-isolation.config.ts` with supported test engines. The legacy source is unchanged except the asset URL base. Its bundled JS fingerprint matched the exact baseline build. No public endpoints or users' existing profiles are used.

**3/3** in Chromium 158, Firefox 162 and WebKit 27.2. The new fixture confirmed a fictional save using its separate raw and receipt keys. On the same loopback origin/browser context, the exact old app produced its legacy recovery copy and performed native Add and Clear all on its own synthetic keys. Fresh new-app observers saw unchanged exact raw and receipt values after both actions; a fresh/reloaded candidate then confirmed a second fictional save. Whole candidate lint and type checks passed.

This establishes isolation from the tested v1.2.1 Add/Clear paths only. It does **not** test clearing all origin storage, other legacy code, physical crash, real keyboards/phones, a migration, cross-origin import, rollback, source deletion, or production readiness. It adds no default writer or app entry. Any real explicit copy needs separate review under the [rollout proposal](roadmap-sprint-profile-rollout.md).
