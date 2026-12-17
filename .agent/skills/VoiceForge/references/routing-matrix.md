# Routing matrix

| Task or signal | Primary route | Supporting material | Must not happen |
|---|---|---|---|
| Rewrite existing AI-sounding prose | Blader rewrite | Canonical rules; DevForge patterns/examples as needed | Shir or Sloptrim rewriting the draft |
| Rewrite technical, research, legal, or factual prose | Blader rewrite, conservative register | Shir patterns; Sloptrim diagnostic scan | Simplifying terms, removing necessary hedges, moving figures |
| Preserve a distinct author voice | Blader rewrite with supplied sample | Shir voice reference | Forcing a generic “human” voice or saving a profile without permission |
| Email, social post, marketing, or web copy | Blader rewrite in the requested register | Shir vocabulary/formatting references; Sloptrim scan | Applying formal/academic defaults to casual copy |
| Validate a Blader candidate | Shir validation | Shir linter; Sloptrim detector | Rewriting during validation |
| Check subtle, model-specific, formatting, or character patterns | Shir validation + Sloptrim diagnostic | Pattern catalogues and ethical-use note | Treating a score as authorship evidence |
| Already-natural text | No rewrite | Optional validation only when requested | Editing just to change detector scores |
| New writing from a brief | Draft to brief and voice; validate if humanization requested | Canonical rules; Shir references | Rewriting non-existent source text or inventing “personal” details |
| File editing | Blader on prose only | Protected-material rules | Changing code, frontmatter, data, link targets, or layout |
| Character normalization | No automatic route | Sloptrim documentation only | Running `--clean` on the original or overwriting rich documents |

## Loading order

1. Always load `references/canonical-rules.md`.
2. Load this matrix.
3. Load `blader-rewrite/SKILL.md` only for an actual rewrite.
4. Load `shir-validation/SKILL.md` for validation or when checking the relevant pattern families.
5. Load `sloptrim-validation/SKILL.md` when machine diagnostics add value; it is the default second scan after a Blader rewrite.
6. Load source references selectively. Do not preload all 39/71-pattern catalogues for ordinary short prose.

## One-pass feedback loop

Initial Blader rewrite → Shir semantic and lint validation + Sloptrim scan → at most one targeted Blader correction → both validators rerun → final text or unresolved issue. No further automatic iterations.
