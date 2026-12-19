# Dashboard spacing fixture

This is a development-only layout proof for the proposed Tally v1.7 Comfortable / Compact preference. It mounts the existing Dashboard and Navbar with fictional sessions and an exam, but it does not mount the App, change a route, provision a preference, or call storage. Never publish this as an app page.

**Source baseline:** sprint ref `051dab7e6f54b542d17b4786ac0da7291b8bcee6`; fixture imports match the Dashboard (`8730403`), Navbar (`cd53de6`), app stylesheet (`84b0f74`), tokens (`92ecfb8`), and fictional Dashboard records (`bd4df8e`) on that ref.

## Decision

Comfortable uses the real Dashboard margins. Compact changes only the top margin of the surrounding Dashboard sections after the first card: 16 to 12 pixels at 320px, and 20 to 14 pixels at 1280px. It keeps the first card margin, section interiors, typography, hit areas, Navbar, dock and page/safe-area padding unchanged. Both radio choices are page-local and reset on reload. The fixture's `?theme=dark` is only a render input for testing; Tally's default System behavior is not changed.

## Reproduce

1. Start Vite with `npm run dev -- --host 127.0.0.1 --port 4243 --strictPort`.
2. Open `http://127.0.0.1:4243/tests/fixtures/density-preview/index.html`; add `?theme=dark` for the dark fixture.
3. In a second terminal run `node tests/fixtures/density-preview/verify.mjs`. A configured local Chromium binary can be selected with `PW_CHROME_PATH`. `DENSITY_ORIGIN` overrides the test origin.

## Local verification · Chromium 158.0.8127.0

Heights are measured on the actual Dashboard content, not the entire page. Both themes matched for these measurements.

| Width | Text scale | Comfortable | Compact | Saved |
| --- | ---: | ---: | ---: | ---: |
| 320px | 100% | 1,708px | 1,688px | 20px (~1.2%) |
| 320px | 200% | 4,018px | 3,998px | 20px (~0.5%) |
| 1280px | 100% | 1,110px | 1,087px | 23px (~2.1%) |
| 1280px | 200% | 1,824px | 1,800px | 24px (~1.3%) |

Eight width/theme/scale combinations passed with reduced motion, plus one normal-motion case at each width. The verification doubles each element's computed text size (and numeric line height) in the fixture for the 200% cases; a root-font change alone does not scale existing CSS-pixel text. The resulting text size was checked before comparing modes. At each width, 69 computed typographic styles and 12 desktop or 13 mobile visible control boxes and paddings stayed identical. Minimum measured target was 44px. No overflow or Axe violations were found. Keyboard arrows selected Compact, Tab reached Edit goal, and Shift+Tab returned to Compact. Header/dock dimensions and page padding did not change. The browser recorded no calls to localStorage, sessionStorage or IndexedDB. The fixture passed scoped ESLint and whole copied-code TypeScript.

Two default Vite builds, with and without the fixture files, produced the same nine relative paths and SHA-256s byte-for-byte (hash of both sorted manifests: `5be08499f307e1fbc6a40f412c1934cf8c5a6be79f838c7aaac6af9c93169163`). The fixture has no default build output.

**Recommendation:** The saving is real but small; keep this as a proof rather than adding a stored setting now. Native text-only zoom, physical phones, screen readers, Firefox and WebKit were not exercised. A persistent preference would still need agreed backup, reset and Undo behavior and coordination across writers; this fixture tests none of that.
