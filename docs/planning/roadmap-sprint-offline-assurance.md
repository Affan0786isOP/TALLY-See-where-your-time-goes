# Offline and study-record ownership assurance

This is an opt-in, local browser check of the sprint's Vite production build. It does not add a PWA, service worker, new network policy, storage writer, account or migration. The browsers use disposable synthetic profiles and serve the unmodified production assets on loopback. No hosted build, real data or real account is used.

## What was checked

- Start connected. Capture requests before the app loads. Permit only the exact loopback document, shipped built script/style/font paths, bundled DM Sans and favicon, each with its expected resource type, GET/HEAD, and no query, credentials or body. Report and block anything outside that set and WebSocket attempts. Fail on the fictional subject, topic or exam markers in the visible request URL, body or headers. These are harness checks, not application network controls.
- Seed one fictional session, exam and recovery string. After the connected app and its fonts load, turn off the browser context's network. Use the actual navigation from Dashboard to History to Study tools and back. Confirm the original subject, topic and exam, the exact downloaded CSV bytes, no observed network attempts during the offline flow, and exact unchanged study/recovery bytes. No study writes, reset, restore or timer recording is tested.
- In **separate** unrouted browsers, record whether a fresh first visit, warm page reload and full browser reopen render with the network emulated offline. Do not fail merely because an offline launch does or does not render: this is diagnostic. After reconnecting, require the live app to render and the warm profile to retain its exact original fixture bytes. Unrouted diagnostics avoid changing the HTTP cache as a side effect of interception.

## Local evidence

Node 24.24.0, Vite 8.4.4, Playwright 1.66.0, one worker. The test source passed TypeScript and scoped ESLint. The matrix ran first on a fresh build, then on the exact later exam-validation sprint candidate (88c3d99 checkpoint) with identical outcomes. Current candidate build SHA-256:

- `dist/index.html`: `147ba2dde99d3fb9b0ab41c11be553f92a97e06b804db90e7f0405b420e0e246`
- `dist/assets/index-Duk75HNL.js`: `9c2ff19efc561166146523c59ee8d5c48a9814b7f3d30f525b9dcd82ccbb5376`
- `dist/assets/index-CCTyF0mn.css`: `2d65a57bfc5163814f961a48bf00126545efbffed06be59418d273e09645c16e`

Earlier build: `dist/index.html` was `92c36aebe34552e628f8626b3c60ba02b1f0afa7e656423ad70484caa498a204`, `dist/assets/index-CEmvkcud.js` was `bec8964a1f5e1b5e83f7fddc230024efea7c93dd880409b17429f8a92422d03a`, and CSS was unchanged.

| Browser | Already-open read/export gate | Cold load offline | Warm reload offline | Full reopen offline | Exact retained bytes online |
| --- | --- | --- | --- | --- | --- |
| Chromium 158.0.8127.0 desktop | Pass | Did not render | Did not render | Did not render | Pass |
| Chromium 158.0.8127.0, 320px mobile emulation | Pass | Did not render | Did not render | Did not render | Pass |
| Firefox 162.0 desktop | Pass | Did not render | Rendered | Rendered | Pass |
| WebKit 27.2 desktop | Pass | Did not render | Did not render | Did not render | Pass |

Twelve checks passed on each of the two builds (four already-open gates and eight diagnostic tests; rendering offline is not the criterion for passing a diagnostic). Firefox's rendered warm cases also showed the exact stored fixture bytes. That observation is specific to this browser, loopback server, cached profile and offline emulator; it is not proof of an installed app shell, other caches or hosted offline reload support.

## Safe claim

> Your study records stay in this browser profile. Open Tally while connected. In an already-open tab, you can view records and export a CSV without a connection. Don't count on reloading or reopening Tally offline.

Only the listed routes and export path were exercised. Browser request/WebSocket observations cover the scoped application activity, not packets, browser internals, extensions, manually clicked external links, hosting logs or all possible operations. Existing external Portfolio/GitHub links were not followed. An ordinary asset request is not a study-record upload. A downloaded CSV is a readable spreadsheet copy, not a full backup. Neither this test nor cached HTML can establish data recovery after clearing the browser profile, prevent older tabs from writing, or make concurrent Save, Focus-to-History, Restore, Undo or migration safe. Those release gates remain separate.

## Reproduce

```sh
npm run build
npx playwright install chromium firefox webkit
npx playwright test --config tests/qa/offline-assurance.config.ts
```

The opt-in configuration uses `127.0.0.1:4217` by default, accepts `TALLY_OFFLINE_QA_PORT` to avoid collisions and respects `PW_CHROME_PATH` for a supported Chromium executable. Run from the repository root.
