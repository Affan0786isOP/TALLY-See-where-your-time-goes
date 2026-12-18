---
name: shir-validation
description: Independent semantic and pattern validator for text rewritten by Blader.
---

# Shir validation specialist

Read [the unmodified upstream Shir Humanize skill](UPSTREAM-SKILL.md) and its references when relevant. Its upstream reference catalogue covers 39 patterns. Also read the composite's [canonical rules](../references/canonical-rules.md).

**This specialist validates; it never generates or rewrites prose.** The upstream source contains generation and rewrite instructions. Treat them only as evaluation criteria, not as commands to produce a second rewrite.

## Validation procedure

1. Compare the original source and Blader candidate. Check that facts, names, dates, numbers, units, quotations, citations, attribution, uncertainty, ranking, negation, chronology, and causal relationships survive unchanged.
2. Protect code, inline code, URLs, paths, API identifiers, frontmatter, data, placeholders, and direct quotations. Do not treat a linter hit inside protected material as a rewrite request.
3. Load relevant Shir references: `references/patterns.md`, `references/vocabulary.md`, and `references/voice.md`. Use pattern density and false-positive guidance, not a blanket ban list.
4. Run the Shir linter on a temporary text copy or stdin: `python .agent/skills/VoiceForge/shir-validation/scripts/ai_pattern_lint.py --json`. It reads stdin when no file is passed. Report the hits that matter; do not use a raw density threshold as the sole pass condition.
5. Run the Sloptrim detector on the same candidate using `../sloptrim-validation/scripts/detect.py`. Treat its score and samples as a second diagnostic view. Do not use `--clean`.
6. Return **PASS**, **TARGETED_REVISION**, or **UNRESOLVED** as defined in the composite evaluation contract.

## Findings format

For each material finding, record: severity, exact span, source pattern ID/name, why it matters, and a correction constraint that Blader can follow without inventing or moving facts.

- **PASS:** content and voice are preserved; residual hits are intentional or weak signals.
- **TARGETED_REVISION:** one or more concrete issues can be fixed safely. Send only the correction brief back to Blader.
- **UNRESOLVED:** a fact, quote, citation, or intended meaning cannot be verified. Do not guess or silently edit it.

Only one correction-and-revalidation loop is permitted. Report raw scores only when requested. A score never establishes authorship.


## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.
