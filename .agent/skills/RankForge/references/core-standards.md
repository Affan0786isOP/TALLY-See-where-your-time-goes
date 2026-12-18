# Shared SEO Quality Standards

This file contains cross-specialist rules. The detailed references in this folder remain the source for their specific topic; this file supplies the common quality bar.

## Evidence quality

Prefer direct observations from the website and first-party systems. Label third-party estimates, lab simulations, heuristic scores, and inferred competitor data as such. Record date, URL, sample size, geography, device, and measurement source when available. A score produced by a skill is an internal diagnostic, not a Google ranking score.

Third-party studies and tool metrics are observational and methodology-dependent. Correlation does not establish causation. Do not turn platform-specific research, citation counts, or estimated domain metrics into universal ranking signals or guaranteed tactics.

## Search intent and content quality

- Match the real user task and the page's business purpose.
- Prefer accurate, useful, original material supported by first-hand experience, expertise, clear authorship, and trustworthy sourcing where relevant.
- Preserve useful content. Recommend a rewrite only when the evidence supports it.
- Do not use fixed keyword density, arbitrary minimum word counts, or repetitive headings as ranking recipes.
- Do not invent products, services, locations, credentials, authors, customer stories, statistics, or first-party data.
- Competitor coverage is evidence for user expectations, not permission to copy irrelevant sections.
- Character counts for titles and descriptions are display heuristics, not hard ranking limits. Word-count and text-similarity estimates are internal review aids, not Google policy thresholds.

See eeat-framework.md, eeat-scoring-guide.md, and quality-gates.md for supporting criteria.

## Technical quality

Check the actual response and rendered experience where possible. Distinguish crawlability, indexability, canonical selection, rendering, mobile usability, security, and performance rather than collapsing them into one score. Inspect robots directives, sitemap contents, redirects, status codes, internal links, and canonical consistency as relevant.

Core Web Vitals assessments must use the correct metric definitions and identify whether data is field or lab data. Prefer current field data at the appropriate percentile and device scope when available. See cwv-thresholds.md; confirm current thresholds against official documentation before using them in a live recommendation.

## Structured data

Use only types and properties that accurately describe visible page content and are currently supported for the intended search feature. Validate syntax and eligibility separately. Structured data does not guarantee a rich result or ranking lift. Never add fabricated reviews, ratings, prices, products, authors, or organisation details. Verify current feature support before recommending implementation or removal.

See schema-types.md for the restored type reference.

## Images and media

Use meaningful file names, accurate descriptive alt text, appropriate dimensions and modern formats. The alt text describes the image's purpose; it is not a keyword insertion slot. Prioritise the actual page experience and avoid adding decorative images that slow the page without helping users.

## GEO and agentic readiness

For Google Search AI features, Google's official guidance says foundational SEO best practices apply; there are no additional AI-specific technical requirements or special markup/files needed to appear in AI Overviews or AI Mode. Google does not use llms.txt as a Search visibility or ranking signal. Treat llms.txt, Markdown delivery, WebMCP, and other discovery conventions as optional interoperability experiments for explicitly identified non-Google consumers, not as Google SEO requirements.

See [Google AI features guidance](https://developers.google.com/search/docs/appearance/ai-features) and [Google's AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide). Verify these primary sources again before making current recommendations.

GEO concerns discoverability and citation in generative search surfaces. Agentic readiness concerns whether software agents can discover, interpret, and safely interact with the site. Keep these scopes distinct. Do not promise AI citations, special treatment from crawlers, or benefits from optional machine-readable files without evidence.

## Scaling safeguards

Programmatic and location pages must provide distinct, useful value. Do not create doorway pages, near-duplicates, synthetic reviews, or pages that exist only to capture query variants. Text overlap can help triage near-duplicates but is not a universal penalty threshold. Pilot a small, reviewable sample and validate before scaling.
