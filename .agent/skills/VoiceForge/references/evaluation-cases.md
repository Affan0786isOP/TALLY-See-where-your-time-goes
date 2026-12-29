# Realistic writing evaluation cases

These cases define the behaviour expected from the composite. The examples are synthetic test inputs, not claims about real organisations or people.

| Case | Input type | Blader's task | Shir's independent checks | Sloptrim's diagnostic focus |
|---|---|---|---|---|
| Factual technical note | Dates, measurements, attribution, code, citation | Remove inflated phrasing without moving facts | Compare every number, unit, named entity, quote, attribution, code token, and citation with source | P1–P18 where relevant; no score-based editing |
| First-person review | Opinion, contractions, mixed sentence lengths, humour | Preserve the writer's stance and irregular voice | Check voice fidelity; do not penalize deliberate fragments or casual language | Style-profile/rhythm signals, interpreted conservatively |
| Research summary | Formal register, uncertainty, quoted evidence, references | Keep formal tone, technical terms, and the final meaningful hedge | Verify claims, citations, uncertainty, and quoted text | Significance, authority, vocabulary, and formatting patterns |
| Product/marketing copy | Promotional adjectives and generic claims | Remove unsupported hype while preserving concrete product facts | Check each benefit remains supported and no new promise appears | Promotional-language and marketing-cliché families |
| Already-natural prose | Specific details, intentional punctuation and structure | Leave it unchanged unless a real issue exists | Return PASS when no material issue exists; tolerate isolated patterns | Score may be nonzero; no changes solely to lower it |
| Informal message | Lowercase, contractions, odd punctuation or fragments | Preserve the writer's voice and existing details | Accept intentional informal choices | Treat isolated patterns as weak evidence |
| Review-only request | An existing draft and a request for findings | Leave Blader unloaded | Report concrete findings and leave the draft untouched | Scan only as needed |
| Strict length | Exact word count or multilingual copy with emoji and a protected URL | Preserve the URL and meaning | Recount the final version in destination units. Flag an impossible limit as unresolved. For review only, report the excess without editing. | Use counts only where conventions agree |
| Mixed-format document | Markdown, headings, inline code, URLs, placeholders, quote | Edit prose only | Check protected spans byte-for-byte | Scan without using `--clean`; do not mutate protected content |

## Required invariants

- No dates, numbers, units, names, citations, rankings, quotes, conditions, or causal/timing relationships may appear in the candidate unless they exist in the source or brief.
- Every original factual claim must remain, except redundant filler that asserts no new information.
- Direct quotes, code, paths, URLs, API identifiers, frontmatter, data, and merge fields must remain unchanged.
- A real human voice must not be flattened to a neutral template.
- A clean detector score is not a success criterion by itself. Accuracy, voice, and readability are the success criteria.
- A flagged but intentional pattern is recorded as an accepted exception, not rewritten mechanically.

## Validator result contract

Shir reports one of:

- **PASS:** no material factual or voice problem; remaining hits are harmless or intentional.
- **TARGETED_REVISION:** a specific issue can be corrected without changing facts or voice. Return a concise correction brief to Blader.
- **UNRESOLVED:** safe preservation cannot be established, or validators disagree on a material point. Keep the disputed wording or ask the user rather than guessing.

At most one targeted rewrite/revalidation loop is allowed.
