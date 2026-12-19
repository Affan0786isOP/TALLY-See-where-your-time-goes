# Lumi · TALLY study coach

## Feature branch · 20 December 2026

Dashboard → Lumi offers planning, weekly progress, lowest historical confidence, upcoming exams and focus intervals. The suggestions use existing verified Dashboard facts. A suggestion earns no study time. Logging still requires the normal form and confirmation. The coach and avatar load separately. If the panel cannot download, the Dashboard retains a basic revision and logging fallback.

### Live matching

Ask online posts the displayed English study words to the same-origin /api/lumi endpoint. It does not attach TALLY records, local storage, numeric durations or chat history. A typed word that also matches the study vocabulary can still appear in the preview. The hosting service receives network metadata. Avoid personal details. The service uses MiniLM sentence similarity against example questions and returns a topic or unknown. TALLY supplies all answer wording and numbers. This is single-question matching, with no generative text or chat memory. Pick a topic directly to override a misclassification or work offline once the panel has loaded.

The Python function uses NumPy, ONNX Runtime and Hugging Face Tokenizers. It downloads the Apache-2.0 [quantized model and tokenizer](https://huggingface.co/Xenova/all-MiniLM-L6-v2/tree/751bff37182d3f1213fa05d7196b954e230abad9) at first use, checks SHA-256 digests and caches them in temporary storage. Only fixed asset URLs go to Hugging Face. The API requires no provider key. Cold starts can exceed the 12-second browser timeout. No automatic retry. The earlier Hack Club and Cloudflare integrations are retired. The optional visitor avatar uses [visi-react 0.2.0](https://github.com/joshkim456/visi) with its MIT notice in public/licenses/visi-react.txt. Reduced motion retains the static face. No camera, microphone or voice input.

### Verification and release

Use npm ci, npm run check, and a Python environment with pip install -r requirements.txt. Run python -m unittest discover -s tests -p test_lumi.py for the model cases. Use a same-origin Vercel preview for browser requests. The Vite dev server alone serves local topics only.

Local branch checks used AI-assisted implementation and synthetic data. Focused Vitest, TypeScript, changed-file lint, build, asset budgets and six real-model cases passed in a reconstructed workspace. Chromium at 320 and 1280 px used a local Python handler and Vite proxy. The 45-minute example produced 25 minutes of study, five minutes of rest and 15 minutes of study. No production deployment was requested. Before release verify protected preview packaging, cold starts, rate limits and Hobby usage, student privacy disclosures, recovery and navigation, keyboard and cross-browser behavior, full regression tests and actual WebGL rendering. Same-origin checks alone do not stop automated requests.

## Acceptance checks

- Verify the example yields 3 h 30 min remaining. Add a recent Science session and confirm the reminder clears. Edit and delete it and confirm the advice updates immediately.
- Cover midnight, tied ratings, overachievement, no goal data, missing exams, recovery, stale tabs and canceled forms. Opening Lumi must leave study records unchanged.
- Check that local mode sends no study data externally. Exercise offline, invalid model output and unavailable avatar paths. Verify all core actions remain usable.
- Test 320 px and 1280 px, keyboard, enlarged text, reduced motion, both themes and Chromium, Firefox and WebKit. Compare initial bundle cost before and after. Run the six mandatory StudySprint journeys and repository checks before merge.
