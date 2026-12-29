---
name: voiceforge
description: Draft new audience-facing prose, edit existing writing with Blader, or review it with Shir and optional Sloptrim diagnostics. Preserve facts, voice, and protected text.
metadata:
  version: "1.0.0"
---

# VoiceForge

Use to draft, edit, or review audience-facing prose. Humanize, humanise, de-AI, and requests for less robotic or less AI-sounding wording are editing signals when they refer to prose.

## Required loading

Every run: read [canonical-rules.md](references/canonical-rules.md) and [routing-matrix.md](references/routing-matrix.md). Then load only the specialists needed:

- [Blader rewrite](blader-rewrite/SKILL.md) is the **only** primary rewriting engine.
- [Shir validation](shir-validation/SKILL.md) checks rewrites and handles review-only requests. It does not rewrite.
- [Sloptrim diagnostics](sloptrim-validation/SKILL.md) supplies a second, local detector. It does not rewrite or decide authorship.
- [Legacy Humanizer](legacy-humanizer/SKILL.md) is retained as a compatibility/reference package. Consult its catalogues and examples when useful; do not run it as another rewrite pass. New rewrites must use Blader.

## Workflow

1. Identify whether the task is a rewrite, a new draft, or a review. For review or validation only, send the text and any available source to Shir for findings and leave the files untouched. If the user asks only for Sloptrim diagnostics, load that specialist directly. Respect the requested format, audience, and voice.
2. For an existing draft that needs humanization, invoke Blader once using the original text and the canonical rules.
3. Have Shir record the claims and protected spans from the original before examining the candidate. For long or high-stakes text, use a fresh review context where the host and AutoForge workflow allow it. Label a same-agent review as a self-check. Compare meaning and run the preservation check and Shir linter. Use Sloptrim for a second diagnostic scan, comparing source and candidate when the results may affect an edit. Consider only new or worsened hits outside protected spans, and only if they matter in context.
4. If there are genuine issues, send one focused correction brief to Blader. Revalidate once. Do not enter an unlimited rewrite loop.
5. If the candidate is already natural, accurate, and suitable for its audience, leave it alone. Do not manufacture edits to lower scores.
6. For rewrites, return the final text by default. For review-only requests, return findings. Include scores only when requested, and surface any material issue that cannot be resolved safely.

For new writing, write to the brief and the user's voice; do not pretend that a rewrite engine is needed when no source draft exists. Shir and the detectors may review the final draft when humanization is part of the request.

## Hard boundaries

- No source fact, number, date, name, quote, citation, ranking, attribution, qualification, or causal/timing relationship may be invented, dropped, or reassigned.
- Blader is the sole rewrite engine. Shir, Sloptrim, and the legacy Humanizer may advise or validate, never perform a competing rewrite.
- Never optimize text to evade AI-authorship or academic-integrity detectors. Improve clarity and voice only.
- Never treat a pattern hit or score as proof of AI authorship.
- Never run Sloptrim's `--clean` automatically on source text. Character cleanup can alter meaningful script, typography, or whitespace; only use it on a copy when explicitly requested and after reviewing a diff.

See [pattern overlap](references/pattern-overlap.md), [source audit](references/source-audit.md), and [evaluation cases](references/evaluation-cases.md) for the design rationale and test contract.


## Optional creative direction

For new creative copy, names, slogans and narrative angles with open choices, CreativeForge may contribute direction before drafting. It is not a rewrite engine or detector; Blader remains the sole rewrite engine and Shir/Sloptrim keep their roles. Do not activate it to alter protected facts or fixed-format text.

**Direct invocation** — route through `AutoForge` once for approval and verification. In an active workflow, do not re-enter AutoForge. Use `AgentForge` only for authorized, supported delegation.