# Routing matrix

| Task or signal | Primary route | Supporting material | Must not happen |
|---|---|---|---|
| Humanize, humanise, de-AI, or make supplied prose sound less robotic | Blader rewrite | Canonical rules; DevForge patterns/examples as needed | Shir or Sloptrim rewriting the draft |
| Rewrite technical, research, legal, or factual prose | Blader rewrite, conservative register | Shir patterns; Sloptrim diagnostic scan | Simplifying terms, removing necessary hedges, moving figures |
| Preserve a distinct author voice | Blader rewrite with supplied sample | Shir voice reference | Forcing a generic “human” voice or saving a profile without permission |
| Email, social post, marketing, or web copy | Blader rewrite in the requested register | Shir vocabulary/formatting references; Sloptrim scan | Applying formal/academic defaults to casual copy |
| Review only, validation against the original, or a named Shir request | Shir validation | Source when available, canonical rules, and targeted linter findings | Loading Blader or writing changes |
| Named Sloptrim scan | Sloptrim diagnostics | Original for comparison when available | Rewriting or applying automatic cleanup |
| Validate a Blader candidate | Shir validation | Shir linter; Sloptrim detector | Rewriting during validation |
| Check subtle, model-specific, formatting, or character patterns | Shir validation + Sloptrim diagnostic | Pattern catalogues and ethical-use note | Treating a score as authorship evidence |
| Already-natural text | No rewrite | Optional validation only when requested | Editing just to change detector scores |
| New writing from a brief | Draft to brief and voice; validate if humanization requested | Canonical rules; Shir references | Rewriting non-existent source text or inventing “personal” details |
| File editing | Blader on prose only | Protected-material rules | Changing code, frontmatter, data, link targets, or layout |
| Character normalization | No automatic route | Sloptrim documentation only | Running `--clean` on the original or overwriting rich documents |

Use writing intent to interpret words such as “message” and “article.” A message queue, webhook payload, or article page layout is a software or design task. Apply VoiceForge only to a request about the actual wording.

## Loading order

1. Always load `references/canonical-rules.md`.
2. Load this matrix.
3. Load `blader-rewrite/SKILL.md` only for an actual rewrite of existing English prose.
4. Load `shir-validation/SKILL.md` for validation or when checking the relevant pattern families.
5. Load `sloptrim-validation/SKILL.md` when machine diagnostics add value; it is the default second scan after a Blader rewrite.
6. For Shir, start with the canonical rules and linter results. Consult the matching pattern ID when a hit needs explanation. Other references are available for a specific voice or vocabulary question.

## One-pass feedback loop

Initial Blader rewrite → Shir semantic and lint validation + Sloptrim scan → at most one targeted Blader correction → both validators rerun → final text or unresolved issue. No further automatic iterations.
