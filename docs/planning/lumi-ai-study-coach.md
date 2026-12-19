# Lumi · TALLY’s AI study coach

**Implementation in progress · 19 December 2026**  
Approved name: Lumi. Avatar reference: [Visi by joshkim456](https://github.com/joshkim456/visi). Approved architecture: Cloudflare Workers AI with GPT-OSS-20B and a local rules-based fallback. Avatar figure and final layout remain open. This plan starts from TALLY v1.3.0 on `feat/ai-study-coach`.

## Branch implementation

The Dashboard uses a local plan by default. The optional cloud path asks GPT-OSS-20B to choose a technique from three fixed options. TALLY supplies the final text. No model prose, tool calls or generated metrics enter the interface. The preview shows the exact JSON, using A for the subject. Each request requires a separate click.

Both switches default off. From workers/lumi, use Wrangler with the AI and LIMIT bindings in wrangler.jsonc. Check the rate-limit namespace is unused before deployment. For a fictional staging test set ORIGIN to the exact staging origin and ENABLED to "true" on a separate staging Worker. Build the staging client with VITE_LUMI_ENABLED=true and VITE_LUMI_ENDPOINT=https://<worker>.<subdomain>.workers.dev/coach. Keep production off pending student eligibility and privacy review, actual model output verification, quota checks and browser testing. No credentials belong in Vite.

The Worker limits each network address and the shared route to six requests per minute per Cloudflare location. This does not guarantee a daily spending cap. Disable the Worker switch to stop inference. Run Vitest for src/features/lumi and src/app/App.Revision.test.tsx to verify the mocked flow.

## Student experience

Help a student answer “What should I study next, and why?” Start with a compact Dashboard entry opening a Coach view. Offer quick questions about revision, weekly progress and upcoming exams. Keep the avatar optional and let students dismiss the coach.

> **Fictional example**  
> You’ve logged 6 h 30 min of your 10 h goal over the last seven days. Try 25 minutes of Science today. Your last Science entry was four days ago and you rated it 2/5.  
> **Log Science** · **Choose another subject**

Opening the form prefills only the subject. The student supplies the actual duration and confidence and confirms Save. Offer Start Focus only once its normal app route and review flow are available. Never credit suggested time automatically.

## Build order

1. **Read verified records.** Reuse Dashboard selectors for confirmed sessions, goals, confidence and exams. Count today and the previous six local dates. Keep the historical lowest confidence separate from the latest rating. Recompute after edits, deletions and date rollover. Withhold personalized advice on stale or unreadable data. For an empty profile, offer to log a first session.
2. **Generate local suggestions.** Start with TALLY’s existing revision priority. Explain each suggestion with a recorded date, rating or upcoming exam. Respect the student’s available time. Cap remaining goal time at zero. Never infer that an unlogged day means no study occurred. Keep these rules available offline in an already loaded app.
3. **Add optional AI explanations.** Use the Cloudflare Worker described below. Keep calculations in TALLY. Validate generated claims against the supplied facts and fall back to clearly labeled local suggestions on mismatch, timeout or failure. Treat subject names as untrusted text. The model cannot write records or trigger actions. Require explicit opt-in and a data preview before any external request. Send only necessary aggregates, omit raw notes and identifiers, and never embed provider secrets in browser code. Keep core features account-free.
4. **Connect the interface and avatar.** Use existing typography, themes and keyboard navigation. Show recommendations as accessible text. Keep one coach state across entry points. Coordinate shared Dashboard and storage changes with the roadmap branch before integration.
5. **Verify and document.** Record the tested commit, commands, results, skipped cases and screenshots in both themes. Update the README, dependency inventory and tool disclosures for components actually used. Describe rules and model-generated output accurately.

## Cloudflare setup and operating limits

1. Sign in to the [Cloudflare dashboard](https://dash.cloudflare.com/) and select Workers Free. Keep TALLY on Vercel. No DNS migration, database, OpenAI account or paid plan is needed for this design.
2. During implementation, configure a dedicated Worker named `tally-lumi` with the [Workers AI binding](https://developers.cloudflare.com/workers-ai/get-started/workers-wrangler/) named `AI`. The Wrangler JSON configuration includes `"ai": { "binding": "AI" }`. Use local Wrangler login for deployment. Never commit credentials.
3. Pin [GPT-OSS-20B](https://developers.cloudflare.com/workers-ai/models/gpt-oss-20b/) on the server with `env.AI.run("@cf/openai/gpt-oss-20b", { messages })`. Expose only a bounded POST /coach request on the Worker. Configure the public endpoint URL in TALLY after testing. Keep cloud mode off until explicitly enabled.
4. Monitor the shared [free allowance](https://developers.cloudflare.com/workers-ai/platform/pricing/) of 10,000 neurons per day. Usage varies with token counts. Keep a local answer available even when the entire quota is exhausted.

### Request and fallback behavior

Compute and display a useful local plan first. Only send a student-approved coaching intent and compact verified metrics using temporary subject aliases. Resolve names locally. Omit raw chat history, free-form labels, dates of birth and notes. Review [Cloudflare data handling](https://developers.cloudflare.com/workers-ai/platform/data-usage/) and eligibility for student use before enabling real data. Use fictional records for tests.

Allow only approved origins, validate the request schema and size, enforce independent rate limits and cap output tokens. CORS alone cannot prevent abuse. Disable prompt and response logging and caching. Return only validated final text. Never expose reasoning traces. Ignore late replies after edits or navigation.

For offline use, declined consent, timeout, 429, exhausted quota, malformed answers or provider errors, retain the local plan labeled **Local suggestions**. Do not retry automatically or send data to another provider. Test all failure paths, zero outbound calls in local mode, and successful inference with fictional data before enabling cloud mode.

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
