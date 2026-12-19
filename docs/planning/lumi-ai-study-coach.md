# Lumi · TALLY’s AI study coach

**Implementation in progress · 19 December 2026**  
Approved name: Lumi. Avatar reference: [Visi by joshkim456](https://github.com/joshkim456/visi). Hack Club AI replaces the Cloudflare prototype. Avatar figure and final layout remain open. This plan starts from TALLY v1.3.0 on `feat/ai-study-coach`.

## Hack Club AI

[Hack Club AI](https://ai.hackclub.com/) offers a free API for eligible teens through age 18. Review its [rules](https://docs.ai.hackclub.com/guide/rules.html) and [authentication guide](https://docs.ai.hackclub.com/guide/authentication.html). Never share a key, use a public proxy, resell access or expose the live mode over a tunnel. Use a trusted personal computer. Never put credentials in VITE_ variables, repository files or chat.

An eligible teen can set HACKCLUB_AI_KEY privately in their shell. Run `npm run dev -- --mode lumi` and open http://127.0.0.1:5173 on the same computer. In Dashboard → Lumi, preview a request and choose whether to send it. The server accepts only local requests at most once every ten seconds. It sends a fixed prompt, revision category, alias A and suggested minutes to Hack Club AI for openai/gpt-4o-mini. No student name, subject label or session history is included. Requests can consume the daily allowance. The app accepts only recall, correct or practice and supplies its own wording.

For public builds, run `node --experimental-strip-types scripts/lumi-generate.mjs` with Node 24 and the key set in the local shell. This explicitly requests eight decisions using fictional scenarios, independently of any student. Review src/features/lumi/techniques.json before building. Only complete results replace the table. An empty table means no model output has been generated. Unmatched durations use local coaching. A public build never exposes the live API. No key is needed for building, testing or using local suggestions.

## Student experience

Help a student answer “What should I study next, and why?” Start with a compact Dashboard entry opening a Coach view. Offer quick questions about revision, weekly progress and upcoming exams. Keep the avatar optional and let students dismiss the coach.

> **Fictional example**  
> You’ve logged 6 h 30 min of your 10 h goal over the last seven days. Try 25 minutes of Science today. Your last Science entry was four days ago and you rated it 2/5.  
> **Log Science** · **Choose another subject**

Opening the form prefills only the subject. The student supplies the actual duration and confidence and confirms Save. Offer Start Focus only once its normal app route and review flow are available. Never credit suggested time automatically.

## Build order

1. **Read verified records.** Reuse Dashboard selectors for confirmed sessions, goals, confidence and exams. Count today and the previous six local dates. Keep the historical lowest confidence separate from the latest rating. Recompute after edits, deletions and date rollover. Withhold personalized advice on stale or unreadable data. For an empty profile, offer to log a first session.
2. **Generate local suggestions.** Start with TALLY’s existing revision priority. Explain each suggestion with a recorded date, rating or upcoming exam. Respect the student’s available time. Cap remaining goal time at zero. Never infer that an unlogged day means no study occurred. Keep these rules available offline in an already loaded app.
3. **Optional AI selection.** Follow the private and public modes above. Keep calculations local and retain the plan on any failure.
4. **Connect the interface and avatar.** Use existing typography, themes and keyboard navigation. Show recommendations as accessible text. Keep one coach state across entry points. Coordinate shared Dashboard and storage changes with the roadmap branch before integration.
5. **Verify and document.** Record the tested commit, commands, results, skipped cases and screenshots in both themes. Update the README, dependency inventory and tool disclosures for components actually used. Describe rules and model-generated output accurately.

## Visi integration reference

Use the [upstream React documentation](https://github.com/joshkim456/visi#usage) and [MIT license](https://github.com/joshkim456/visi/blob/main/LICENSE). The package is `visi-react`. It supplies the animated face. Coaching logic lives in TALLY. Confirm the selected package version, dependencies and bundle impact before installation. Keep the upstream copyright and permission notice with distributed copies.

- Lazy-load the WebGL canvas only when Coach opens. Create one stable `createVisi` store per mounted coach. Stop rendering when hidden and release resources on unmount.
- Use warm on greeting, thinking during a request, a gentle nod on acknowledgement and delighted on goal completion. Return to idle after errors or cancellation. Avoid judgmental reactions to missed goals.
- Provide a static fallback for reduced motion, unavailable WebGL or context loss. Keep the decorative canvas out of keyboard navigation and screen-reader output. No camera, microphone or voice processing is needed.

## Acceptance checks

- Verify the example yields 3 h 30 min remaining. Add a recent Science session and confirm the reminder clears. Edit and delete it and confirm the advice updates immediately.
- Cover midnight, tied ratings, overachievement, no goal data, missing exams, recovery, stale tabs and canceled forms. Opening Lumi must leave study records unchanged.
- Check that local mode sends no study data externally. Exercise offline, invalid model output and unavailable avatar paths. Verify all core actions remain usable.
- Test 320 px and 1280 px, keyboard, enlarged text, reduced motion, both themes and Chromium, Firefox and WebKit. Compare initial bundle cost before and after. Run the six mandatory StudySprint journeys and repository checks before merge.
