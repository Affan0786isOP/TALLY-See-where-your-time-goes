# Tally v1.7 Appearance preview

A development fixture, not an installed preference or new production route. It mounts the real Dashboard with fictional records and reuses the [Dashboard spacing fixture](../density-preview/README.md)'s section margins. Standard matches the ordinary gaps. Compact changes only gaps between Dashboard sections, not content, typography, controls, safe areas or the shell. Palette and density are independent; reset returns only those two preview values to System and Standard.

System is applied before first paint. This candidate follows later OS color-scheme changes while System is selected; Light and Dark are explicit overrides. Unknown input falls back per preference, without accepting or copying unrelated data. The preview intentionally has no localStorage, sessionStorage or IndexedDB adapter and no runtime setting.

## Reproduce locally

Start Vite on `127.0.0.1:4251` and open `/tests/fixtures/appearance-preview/index.html`. Run `node tests/fixtures/appearance-preview/verify.mjs` against that server, optionally with `PW_CHROME_PATH` for a local browser. The harness closes each isolated context before launching the next one.

Local Chromium verification: nine appearance normalizations and four mounted cases. Each passed System/Standard defaults, manual palette, OS change, keyboard use, reset focus and scope, reload without retention, zero browser storage access, unchanged Dashboard contents and target dimensions, reduced motion, and no horizontal overflow. Axe was scoped to the new Appearance controls; it was **not** a whole-app accessibility pass.

| Viewport | OS colors | Forced colors | Text | Vertical space saved |
| --- | --- | --- | --- | ---: |
| 320px | Light | Off | 100% | 20px |
| 320px | Dark | On | 200% | 20px |
| 1280px | Light | On | 100% | 23px |
| 1280px | Dark | Off | 200% | 24px |

The harness doubles computed text and line height, not native OS or browser zoom. Physical devices, spoken screen readers, Firefox and WebKit were not exercised for this preview. Persistence failures, backup/restore round-trip, and compatibility of real appearance writes are still outstanding. Do not turn this into a default or stored preference based on fixture results alone.
