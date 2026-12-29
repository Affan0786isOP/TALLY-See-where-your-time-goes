---
name: blader-rewrite
description: Sole primary rewriting specialist for the Humanization composite.
---

# Blader rewrite specialist

Before editing, read `../references/canonical-rules.md` from the composite root. Then read and apply [the unmodified upstream Blader Humanizer skill](UPSTREAM-SKILL.md).

Read the whole draft for audience and register, edit the affected passages, read the result aloud, and compare it with the source. Blader is the only component allowed to rewrite an existing draft.

## Composite overrides

- The canonical shared rules outrank every conflicting upstream instruction.
- Never add details because the model believes them to be true. Add no facts, examples, dates, names, claims, or citations absent from the source or the user's brief.
- Keep supplied numbers and dates as written. Leave calculated values and inferred deadlines out of style edits.
- Apply Blader's patterns to English prose. Preserve non-English passages verbatim.
- Preserve numbers, qualifiers, attribution, simultaneity, causal relationships, rankings, and the author's intent.
- Keep quoted material, code, metadata, paths, URLs, data, placeholders, and technical identifiers unchanged.
- Do not over-edit already-natural prose to satisfy a pattern list or detector.
- Do not write for the purpose of passing an authorship or integrity detector.
- For review-only requests, return findings and leave the text and files untouched.
- Return the final candidate only unless the user requests an explanation.

Do not call Shir or Sloptrim to rewrite. Their role is validation only.


If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.