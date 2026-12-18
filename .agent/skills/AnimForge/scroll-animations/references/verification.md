# Verify cinematic scroll

Use the active browser tool and screenshot-driven-ui first when it can provide equivalent evidence. Use the MIT-derived optional [scrollshot runner](../scripts/scrollshot.mjs) when a repeatable checkpoint report is needed. Run it from the authorized project's working directory with Playwright installed in that project or an isolated test workspace. Do not install into a product repo or access authenticated/sensitive routes without approval. Run only against the intended public/local test target; reports and screenshots can contain sensitive application content.

```sh
node <skill>/scripts/scrollshot.mjs http://127.0.0.1:3000 shots --reduced --reverse
node <skill>/scripts/scrollshot.mjs dist shots --stops 0,10,20,30,40,50,60,70,80,90,100 --moving-ranges 20:40,60:80
node <skill>/scripts/scrollshot.mjs dist shots-webkit --browser webkit --reduced
```

Select global percentage windows where movement really must occur; identical screenshots in those windows are blocking, while holds and ordinary sections are advisory. Use additional stops around beat boundaries and inspect the rendered screenshots; hashes alone cannot prove correct motion. Default stops are 0/25/50/75/100 on 1440x900 and 390x844; reduced passes cover both selected viewports. Reverse pass revisits checkpoints. WebKit emulation is not physical Safari certification.

Block on page/console/request errors, HTTP errors, missing media/fonts, root overflow and missed checkpoints. Investigate foreign media, first paint, deliberate holds and any justified exceptions. Inspect contrast, focal point, readable text, stage handoffs, focus order, touch, keyboard, fast flings, direct anchor/deep links, resize and no-JS/static fallback. Verify reduced motion in both views; a CSS query alone is not proof. Profile frame timing, long tasks, memory, network and load on representative hardware via animation-performance; scrollshot does not measure these. Review screenshots in context and rerun after fixes. Report test commands, actual coverage, failures, chosen fallbacks and unverified devices; never claim visual or device checks without evidence.
