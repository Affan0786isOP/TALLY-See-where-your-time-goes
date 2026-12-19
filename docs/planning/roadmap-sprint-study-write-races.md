# Study write safety gate

Exact main baseline v1.2.1 `24e5a4f`. Three repetitions of four actual form cases per engine: **33/36 passed**. Chromium 158: 11/12 (parallel add/add failed). Firefox 162: 10/12 (parallel add/add and near daily cap failed). WebKit 27.2: 12/12 sampled, not a proof of freshness. In each failure both actual forms acknowledged while only one fictional new row was durable in a fresh third tab. No personal records. Near-cap failure was acknowledged data loss, not retained minutes above the cap.

Opt-in reproduction: build and run `npx playwright test --config playwright.storage-race.config.ts --repeat-each=3` with supported engines and a free `PW_PORT`. Default QA remains unchanged. This is expected red on baseline; the required gate is to preserve all acknowledged records or surface a conflict with the unsaved draft retained. Add mixed version, reset/repair, and crash tests before accepting shared writes. Focus-to-History and restore remain closed.
