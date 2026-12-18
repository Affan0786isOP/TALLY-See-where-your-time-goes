# Pattern catalogue overlap

The four sources contain 168 catalogue entries in their current numbered versions (32 DevForge, 26 Blader, 39 Shir, 71 Sloptrim). That is a count of entries, not unique behaviours. Many entries are near-duplicates, and several are genre-specific or statistical signals rather than rewrite rules.

The table below maps overlapping families. Source IDs remain in their own numbering systems; never transfer an ID from one source to another.

| Shared family | DevForge 32 | Blader 26 | Shir 39 | Sloptrim 71 | Canonical treatment |
|---|---:|---:|---:|---:|---|
| Negative parallelism, “not X but Y”, false contrast, tailing negation | 1, 21 | 1, 5 | P1–P2 | 17–18, 26 | Remove fake contrasts; preserve real corrections and meaningful distinctions |
| Staged intros, empty pivots, announcements, arguing with no one | 4, 29 | 4–5 | P14, P20, P22 | 20, 22–24, 27–32 | Start with the useful claim; retain signposting when the structure needs it |
| Repeated point, dramatic closer, conclusion echo | 2–3, 20, 32 | 2–3, 24–25 | P8, P12–P13 | 21, 25, 38–39 | Cut only material that adds no new fact or consequence |
| Forced triads, list inflation, false ranges | 6, 19 | 6 | P3–P4 | 6–7, 15 | Keep genuine enumerations and valid ranges; remove decorative lists |
| Repetitive rhythm, opener repetition, synonym cycling | 7 | 7 | P7, P11–P12 | 8, 40–45, 71 | Improve monotonous or mechanically patterned passages; do not ban purposeful repetition |
| Dash, hyphen, quote, heading, bold, list, table, Markdown formatting | 8, 10, 23–26 | 8, 10, 19–21 | P27–P34, P39 | 4, 56–61, 70 | Follow the user's style and genre; fix only mechanical or confusing formatting |
| AI vocabulary, stock idioms, promotional/corporate phrasing | 12, 16 | 12, 16 | P18, P35–P36 | 1–5, 69 | Replace a cliché only when its use is generic or inflated; keep literal/domain uses |
| Significance inflation, puffery, shallow participles, borrowed authority, attribution | 13–17, 22 | 13, 15–17 | P5, P15–P19, P37 | 10–14, 16, 21–22, 36 | Keep evidence and attribution; remove unsupported interpretation and vague authority |
| Copula avoidance, passive voice, missing subjects | 11, 18 | 11, 18 | P6 | 51–53 | Choose active/passive voice by genre and actor clarity, not by a blanket ban |
| Chatbot residue, sycophancy, cutoff disclaimers, placeholders | 27–30 | 22–23 | P21–P26 | 47–50, 63 | Strip accidental chat wrappers; preserve intentional placeholders exactly |
| Exposed source markup and tracking artefacts | 31 | 22–23 (partial) | P25–P26 (partial) | 62–68 | Treat as a separate character/markup QA layer, with explicit preservation safeguards |
| Writing about the draft, title, or update instead of the subject | 32 | 24–25 | P20 | 13, 29–30, 35 | Rewrite toward the subject only when the source contains the needed facts |

## Patterns that should not be collapsed into a generic “AI tell”

- **Shir P10 (wordiness):** explicitly a concision preference, not an AI sign. Do not use as a detector rule.
- **Shir P16 (overgeneralization):** retain as a claim-support check; it is distinct from vague attribution.
- **Shir P32–P33:** title case and section-skeleton overuse are separate layout signals.
- **Shir P34:** mixed quote styles are typography consistency, not evidence of authorship.
- **Shir P37–P39:** media-coverage claims, vague association, and unnecessary small tables need separate semantic checks.
- **Sloptrim 2, 5–6, 9, 13–14, 25–26:** model-dialect vocabulary, “simple yet” cliché, stacked adjectives, character naming, article-title entities, conservation padding, and rhetorical defence phrases add coverage beyond the shared core.
- **Sloptrim 28–30, 32, 35, 41, 44–46, 49, 53, 55, 61–71:** semantic, genre-specific, statistical, and character-layer checks. They are not all rewrite triggers. In particular, contraction absence, semicolon underuse, passive-voice ratios, paragraph statistics, and character cleaning require context.
- **Blader 26 (re-explaining what the reader already knows):** applies mainly to conversational replies and must use conversation context; it is not a standalone-document rule.
- **DevForge 29 (self-conscious policy/procedural assurances):** keep genuine legal, safety, or process disclosures. Remove only unnecessary assurances that talk about the writing process instead of the subject.
- **DevForge 19 (false ranges):** validate that a claimed range is real. Do not remove correct “from X to Y” constructions merely because the catalogue lists them.

## Deduplication rule

The canonical policy is the only source of shared behavioural requirements. Specialist catalogues remain source-specific evidence and examples. Do not copy entire rules into multiple specialist wrappers; point to this mapping and the canonical policy instead.
