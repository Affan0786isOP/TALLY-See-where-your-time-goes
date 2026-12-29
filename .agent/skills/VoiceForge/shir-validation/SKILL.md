---
name: shir-validation
description: Review prose for meaning, voice, and writing patterns. Compare Blader candidates with their sources and report findings for validation-only requests.
---

# Shir validation specialist

Read the composite's [canonical rules](../references/canonical-rules.md) and start with the checks below.

**This specialist validates; it never generates or rewrites prose.**

## Validation procedure

1. With a source available, record its claims and protected spans before seeing the candidate. Include names, dates, numbers and units, quotations, citations, attribution, uncertainty, ranking, negation, chronology, and causal relationships. For long or high-stakes text, use a fresh review context where available within the authorized AutoForge workflow. Give it the source first, then the candidate without the writer's rationale. Label a same-agent review as a self-check.
2. Compare meaning and verify the protected material specified in the canonical rules. Use the exact-text checker to flag added or removed numeric tokens, quotations, URLs, code, and common placeholders. It returns JSON with occurrence counts. Exit 0 means no literal differences were found, exit 1 means findings to inspect, and exit 2 means the check could not run. A clean report does not establish semantic preservation. If the source is unavailable, report only what can be checked in the supplied prose.
3. Run these commands from this specialist's folder, substituting the actual UTF-8 file paths. Omit the linter's file argument to read UTF-8 stdin.

   ```bash
   python scripts/check_preservation.py source.md candidate.md
   python scripts/ai_pattern_lint.py --json candidate.md
   ```

4. Open [patterns.md](references/patterns.md) at the flagged pattern ID if a linter hit needs interpretation. Open [vocabulary.md](references/vocabulary.md) or [voice.md](references/voice.md) only for a specific question. When a source exists, compare its linter results with the candidate. Flag only new or worsened hits that matter in context. Preserve protected and intentional wording.
5. If Sloptrim diagnostics could affect an edit, follow the [Sloptrim specialist](../sloptrim-validation/SKILL.md) and compare both scans when a source is available.
6. Return **PASS**, **TARGETED_REVISION**, or **UNRESOLVED**. For a review-only request, return the findings to the user. If a rewrite is in progress, relay a targeted brief to Blader once.

## Findings format

For each material finding, record: severity, exact span, source pattern ID/name, why it matters, and a correction constraint that Blader can follow without inventing or moving facts.

- **PASS:** content and voice are preserved; residual hits are intentional or weak signals.
- **TARGETED_REVISION:** one or more concrete issues can be fixed safely. Send only the correction brief back to Blader.
- **UNRESOLVED:** a fact, quote, citation, or intended meaning cannot be verified. Do not guess or silently edit it.

Only one correction-and-revalidation loop is permitted. Report raw scores only when requested. A score never establishes authorship.


If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.