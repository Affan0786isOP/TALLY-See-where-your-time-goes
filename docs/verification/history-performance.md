# Dense History recovery check

This opt-in measurement covers one interaction missing from the existing small browser fixtures and load-oriented checks: clearing a one-result History search and restoring the complete list. It adds no app behavior, traffic, dependencies, or CI task.

## Reproduce

Build once in an isolated, clean checkout using the locked dependencies. To reproduce measurements of a retained build, copy its `dist/` without rebuilding. The test fingerprints every file it serves in `dist/` and prints the Chromium build and host CPU model.

```sh
npm ci
npm run build
# Omit the override to use Playwright's installed Chromium; record its version.
PW_CHROME_PATH=/path/to/chromium PW_PORT=4227 \
  npx playwright test -c playwright.history-performance.config.ts
```

Use a quiet host and a free loopback port; do not put real data in the fixture. Run twice, sequentially, for cross-run confirmation. Default setup: one worker, fresh isolated context per sample, headless Chromium, CDP 4× CPU slowdown, 320×640 touch/mobile layout at DPR 1, light/reduced motion, IST and fixed test date. The test uses the actual browser click, no network shaping, one discarded warm-up per workload, five recorded samples each, alternating order within pairs.

The control has 61 sessions and the dense fixture has 1,499. Each has two 20-minute sessions per day for the prior 30 days; the control adds one uniquely searchable one-minute session today and the dense workload has 1,439 individual one-minute sessions today, just below the 1,440-minute daily cap. These are fictional stress cases, not typical activity, limits on row count, or an estimate of storage quota. Each sample verifies exact restored row count, keyboard focus back on Search, row actions at both ends, unchanged `tally.data` bytes, correct accessible Dashboard week total (241 / 1,679 minutes), and no browser errors.

**Interpretation:** The interval is browser click capture to the expected result-count DOM update plus two animation frames, an opportunity to paint. It excludes Playwright transport and locating the button. It is **not actual paint timing, INP, or a physical-phone measurement**. The longest overlapping Long Task is a separate main-thread signal; a supported API reporting no observed overlap yields 0, unsupported yields null. Record medians and maxima, not p95 or pass/fail thresholds from five samples. Only correctness failures fail this check.

## Retained build fingerprint

- Tested on headless Chromium 158.0.8127.0, Playwright 1.66.0 and Node 24.24.0. Host reported Linux x86-64 with AMD EPYC 9V74. CPU contention and actual hardware speeds are not controlled by CDP's rate.
- Chromium binary SHA-256: `78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121`
- `dist/index.html` SHA-256: `147ba2dde99d3fb9b0ab41c11be553f92a97e06b804db90e7f0405b420e0e246`
- `dist/assets/index-Duk75HNL.js` SHA-256: `9c2ff19efc561166146523c59ee8d5c48a9814b7f3d30f525b9dcd82ccbb5376`
- `dist/assets/index-CCTyF0mn.css` SHA-256: `2d65a57bfc5163814f961a48bf00126545efbffed06be59418d273e09645c16e`

## Results

Both independent browser runs passed every assertion (12 samples per run, including warm-up). Timings in milliseconds; the five retained click-to-paint-opportunity samples are in execution order within each workload.

| Run | Rows | Retained samples | Median | Worst | Longest overlapping task |
|---|---:|---|---:|---:|---:|
| A | 61 | 197, 240, 110, 89, 109 | 110 | 240 | 222 |
| A | 1,499 | 2022, 2177, 2061, 2045, 1644 | 2,045 | 2,177 | 2,108 |
| B | 61 | 463, 113, 117, 116, 115 | 116 | 463 | 429 |
| B | 1,499 | 1852, 1978, 2004, 2723, 2416 | 2,004 | 2,723 | 2,658 |

Restoring a highly concentrated dense history repeatedly created a roughly two-second browser task under this stress setup. The control shows noticeable host/run variance too. This justifies diagnosing the dense path, not treating these numbers as a phone benchmark or a regression against a prior release.

## Diagnostic follow-up: dense restoration is layout-heavy

A separate local DevTools trace used the same compiled build, 320×640 Chromium fixture and artificial CPU setting. After warming each case, capture only the click through the second animation frame with native timeline timestamps. Sort renderer main-thread intervals and assign nested time exclusively rather than summing it twice. Do not compare trace-on milliseconds directly to the untraced benchmark.

| Fixture | Style/layout/prepaint/hit testing | Script/events | Paint/layers | Other |
| --- | ---: | ---: | ---: | ---: |
| 61 rows | ~60 ms (52%) | ~33 ms | ~8 ms | Remaining interval |
| 1,499 rows | ~1,499 ms (80%) | ~318 ms (17%) | ~13 ms | ~18 ms garbage collection, ~22 ms untraced |

A separate first trace, restricted to the click dispatch itself, saw about 842 ms of style/layout out of 1,327 ms. The marked trace showed a single ~992 ms full-document layout with roughly 45,000 dirty layout objects. Both traced fixtures satisfied the row, focus, totals and unchanged-data assertions. The trace does not attribute the cost to a source line or prove that SVG drawing, a particular element, or filter math is responsible. It is not real-phone or INP evidence.

Try one semantics-preserving change first: reduce the decorative confidence icon's node count while preserving all visible dots, text labels, ordered rows and record controls. Compare against the trace-off baseline; keep only a repeatable gain without regression. Bounded rendering is a separate product decision because browser Find and assistive technology may not see unrendered rows. No pagination or virtualizer is implied.

## Rejected experiment: fewer confidence-dot SVG nodes

The isolated candidate replaced per-dot elements with geometrically equivalent grouped paths; no other changes were compared. Measured all five ratings at both widths in both themes, with and without forced colors (40 actual glyph comparisons). Size, computed color and accessible labels were unchanged; arc antialiasing differed by at most 2/255 at some edge pixels. The normal History, filters, CSV and edit regression subset passed **114**, with four expected viewport skips. The candidate was not committed.

Four fresh trace-off runs in original/candidate/candidate/original order yielded paired dense medians of 2,418→2,043 ms and 2,257→2,088 ms. Pooled medians were 2,338→2,075 ms (11% lower), but sample ranges overlapped (original 1,501–2,837 ms and candidate 1,737–2,606 ms); an earlier original-only run also reached ~2,004 ms median. The small fixture was nearly unchanged (roughly 109→113 ms median). The effect was directionally positive but not clear enough to justify keeping a visual implementation change, and the synthetic dense interaction still took around two seconds. Retain the original glyph and test a larger layout change separately. No real-phone or INP claim.

## Offscreen row layout: faster in stress, not enabled

This was a local-only CSS experiment on the original glyph and exact same compiled JS (`9c2ff19e…`). Apply the following only in a disposable copy of `src/styles/app.css`, rebuild it and run the unchanged trace-off benchmark against the rebuilt original and candidate in serial. Keep the single-day concentration of 1,439 rows in the 1,499-row fixture. The two height estimates came from ordinary row interiors in the uncontained build; they do not bound long wrapping rows.

```css
@supports (content-visibility: auto) and (contain-intrinsic-block-size: auto 136px) {
  .history-day > ul > li {
    content-visibility: auto;
    contain-intrinsic-block-size: auto 136px;
  }
  @media (min-width: 768px) {
    .history-day > ul > li { contain-intrinsic-block-size: auto 44px; }
  }
}
```

| Trace-off probe under 4× artificial Chromium CPU throttle | Original median / worst | Candidate median / worst |
| --- | ---: | ---: |
| Clear filters, 61 rows | 111 / 124 ms | 77 / 253 ms |
| Clear filters, 1,499 rows | 2,142 / 2,551 ms | 708 / 839 ms |
| Separate scripted jump to dense row 951 through two frames | 80 / 83 ms | 125 / 138 ms |

Five measured samples per workload after a warm-up, one loopback browser worker. The dense restore median was about 67% lower and the longest overlapping task moved from 2,448 to 707 ms. The extra 45 ms on the separate scripted deep jump is deferred layout work, not a direct measurement of swiping. Do not claim an improvement on ordinary small lists or interpret this as INP or a real-phone result. Candidate built CSS SHA-256 `9a2958ad0791b7ddefd330a9392c35d790c032d9ba3569a8c4af70befbbe7c46`; JS bytes remained identical.

Both builds passed **12/12** targeted cases at 320 and 1280 px across Chromium 158, Firefox 162 and WebKit 27.2. Cases exercised wrapped rows, focus outline clearance, offscreen accessibility snapshots, keyboard activation, exact study and CSV bytes, and Edit/More/Delete focus. Distant More → Cancel kept the same visible button focused, with viewport and button top within 4 px. Playwright mobile WebKit used a programmatic scroll fallback, not a wheel/screen gesture.

**Decision:** Do not add it to the normal stylesheet yet. Native browser Find was not verified (headless evidence and DOM labels do not establish it). A real headed check should search for a unique offscreen topic via the actual Find bar, close it and reach or activate the row by keyboard; also check physical phone swipes with tall mixed rows, scrollbar changes, and spoken assistive technology on the engines that matter. The [CSS Containment specification](https://www.w3.org/TR/css-contain-2/#content-visibility) explains why `auto` can retain document access, and why size estimates can still shift scroll. The feature guard's non-supporting fallback is unmodified but wasn't exercised in an actual non-supporting browser. No pagination, DOM removal or runtime change was accepted.
