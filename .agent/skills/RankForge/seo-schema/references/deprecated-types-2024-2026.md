# Deprecated Schema.org rich result types (2024-2026)

Adapted from AgriciDaniel/claude-seo (MIT) commit `f599db7` with announcement/cutoff, tooling, and eligibility corrections.

Reference for selected rich results Google retired or deprecated (2023-2026).
This list is not exhaustive (for example, Sitelinks Search Box, retired
November 21, 2024, is outside the table below). Whenever a user asks for one of
these, the `seo-schema` skill must explain that the type is deprecated and
either redirect to an active alternative or note that no replacement exists.

## Phase-out announced June 12, 2025

Announced at
[Simplifying the search results page](https://developers.google.com/search/blog/2025/06/simplifying-search-results)
(developers.google.com/search/blog). On **June 12, 2025**, Google announced a
gradual phase-out "over the coming weeks and months" rather than an immediate
cutoff. Google's **September 8, 2025** update on the same post confirmed the
five types below (plus Special Announcement) had been phased out from Search
results.

| Type | Status / dates | Notes |
|---|---|---|
| **Vehicle Listing** (`@type: VehicleListing` / `Vehicle`) | Announced June 12, 2025; phased out by September 8, 2025 | No replacement. Google no longer renders dealer inventory rich cards. Use regular `Product` schema if the listing is sold online. |
| **Claim Review** (`@type: ClaimReview`) | Announced June 12, 2025; phased out by September 8, 2025 | No Search replacement. The fact-check rich result is gone, so the markup has no SERP effect, but Google's Fact Check Explorer still uses it; fact-checking publishers may keep it. |
| **Estimated Salary** (`@type: EstimatedSalary` / `OccupationalAggregateRating`) | Announced June 12, 2025; phased out by September 8, 2025 | No replacement. `JobPosting` remains live for individual jobs. |
| **Learning Video** | Announced June 12, 2025; phased out by September 8, 2025 | No replacement. The generic `VideoObject` rich result still renders. |
| **Course Info** (detailed single-course rich result) | Announced June 12, 2025; phased out by September 8, 2025; docs removed 2025-09-09 | The separate **Course list** rich result (`Course` + `ItemList` carousel) is still supported, but requires **at least three courses** (on separate detail pages or an all-in-one page) plus Carousel markup. When asked for "Course Info", redirect to Course list only when the publisher qualifies. |

## Deprecated July 31, 2025

Announced **April 23, 2025** in Google's changelog entry
[Deprecating the special announcement feature](https://developers.google.com/search/updates#deprecating-the-special-announcement-feature).

| Type | Status / dates | Notes |
|---|---|---|
| **Special Announcement** (`@type: SpecialAnnouncement`) | Announced April 23, 2025; deprecated July 31, 2025 | The COVID-era emergency-info card was deprecated. No replacement. |

## Earlier (pre-v2 baseline) retirements

These are listed for completeness so the LLM doesn't suggest them.

| Type | Retired | Notes |
|---|---|---|
| **HowTo** (`@type: HowTo`) | September 2023 | Rich result removed from desktop and mobile. The vocabulary remains but produces no Google rich-result effect. Do not recommend HowTo for SERP benefit; any AI citation rationale is unconfirmed. |
| **FAQ** (`@type: FAQPage`) | Aug 2023 (restricted); **May 7, 2026 (fully retired)** | Rich results fully retired for **all** sites on May 7, 2026, superseding the 2023 gov/health restriction. FAQ docs were removed 2026-06-15; Search Console API timing needs recheck. Flag existing FAQPage as Info (not Critical); any AI/LLM citation benefit is unconfirmed. Do **not** recommend removal or new FAQPage for SERP benefit. For genuine single-question pages where **users can submit answers**, use `QAPage`. |

## Tooling-removal timeline (don't send users to dead validators)

Per Google's **September 8, 2025** update, for **CourseInfo, ClaimReview,
EstimatedSalary, LearningVideo, SpecialAnnouncement, and VehicleListing**,
Search Console rich result reporting, the Rich Results Test, and applicable
Search appearance filters dropped them starting **2025-09-09** (Search Console
API through December 2025; bulk data export fields reported as `NULL` by
October 1, 2025), so don't validate them there. Documentation was removed on
**2025-09-09** for **CourseInfo, EstimatedSalary, LearningVideo,
SpecialAnnouncement, and VehicleListing** (separate from `ClaimReview`, which
remains used by Fact Check Explorer). **Practice
Problem** is the type Google explicitly ties to the January-2026 sunset: it got a
deprecation notice **2025-11-05**, with Rich Results Test, Search Console rich-result
reporting, and appearance-filter support removed starting **January 2026**.

**Dataset** is a separate case: **not discontinued**; Dataset markup is consumed only
by **Dataset Search** (still live), not by Google Search rich results (clarified
2025-11-05). Don't advise removal as if it were killed.

## Replacement decision table

When generating schema, prefer these alternatives:

| Asked for | Replacement |
|---|---|
| `ClaimReview` | None: explain rich result is dead; suggest `Article` with `dateline` if news context. |
| `EstimatedSalary` | `JobPosting` with `baseSalary` for specific roles. |
| `LearningVideo` | `VideoObject` (still live). |
| Course Info | Course list (`Course` + `ItemList` carousel, still live; requires at least three courses) |
| `SpecialAnnouncement` | `Event` if time-bounded; otherwise `Article` or `WebPage`. |
| `VehicleListing` | `Product` with vehicle-specific properties. |
| `HowTo` (for SERP) | None: explain the rich result is dead. Suggest article structure with clear `<h2>` step headings if the goal is comprehension; ranking benefit is no longer schema-driven. |
| `FAQPage` (for SERP) | None, rich results retired May 2026. Keep only if accurate for non-SERP consumers; use `QAPage` only for genuine single-question pages where users can submit answers. |

## Primary sources

- Google phase-out announcement (June 12, 2025) and tooling-removal update (September 8, 2025): https://developers.google.com/search/blog/2025/06/simplifying-search-results
- Special Announcement deprecation notice (April 23, 2025; effective July 31, 2025): https://developers.google.com/search/updates#deprecating-the-special-announcement-feature
- Course list technical guidelines (minimum three courses): https://developers.google.com/search/docs/appearance/structured-data/course#technical-guidelines
- Q&A content guidelines (user-submitted answers): https://developers.google.com/search/docs/appearance/structured-data/qapage#content-guidelines
- Sitelinks Search Box retirement (November 21, 2024; outside table): https://developers.google.com/search/blog/2024/10/sitelinks-search-box
- HowTo retirement (September 2023): https://developers.google.com/search/blog/2023/08/howto-faq-changes
- FAQ restriction (August 2023): https://developers.google.com/search/blog/2023/08/howto-faq-changes
- FAQ rich result retirement (May 7, 2026): https://developers.google.com/search/updates#removing-faq-rich-result

Last verified against developers.google.com: 2026-09-23.
