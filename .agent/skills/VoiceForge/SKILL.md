---
name: voiceforge
description: Route humanization through Blader for rewriting and Shir for independent validation, with Sloptrim as a local diagnostic detector. Preserve facts, voice, and protected text.
metadata:
  version: "1.0.0"
---

# VoiceForge

Use for explicit humanization, de-AI editing, or polishing audience-facing prose. This is a router, not a fourth rewrite engine.

## Required loading

Every run: read [canonical-rules.md](references/canonical-rules.md) and [routing-matrix.md](references/routing-matrix.md). Then load only the specialists needed:

- [Blader rewrite](blader-rewrite/SKILL.md) is the **only** primary rewriting engine.
- [Shir validation](shir-validation/SKILL.md) independently checks the rewrite. It does not rewrite.
- [Sloptrim diagnostics](sloptrim-validation/SKILL.md) supplies a second, local detector. It does not rewrite or decide authorship.
- [Legacy Humanizer](legacy-humanizer/SKILL.md) is retained as a compatibility/reference package. Consult its catalogues and examples when useful; do not run it as another rewrite pass. New rewrites must use Blader.

## Workflow

1. Identify whether the task is a rewrite, a new draft, or a review. Respect the user's requested format, audience, and voice.
2. For an existing draft that needs humanization, invoke Blader once using the original text and the canonical rules.
3. Give both the original and Blader's candidate to Shir. Check factual preservation semantically, then run Shir's linter and Sloptrim's detector on the candidate. Treat tool output as diagnostic evidence, not a verdict.
4. If there are genuine issues, send one focused correction brief to Blader. Revalidate once. Do not enter an unlimited rewrite loop.
5. If the candidate is already natural, accurate, and suitable for its audience, leave it alone. Do not manufacture edits to lower scores.
6. Return only the final text by default. Include findings or scores only when requested or when a material issue cannot be resolved safely.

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

## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.
