---
name: seo-drift
description: >
  SEO drift monitoring: capture baselines of SEO-critical elements, detect changes,
  and track regressions over time. Git for SEO: baseline, diff, and track changes
  to your on-page SEO. Use when user says "SEO drift", "baseline", "track changes",
  "did anything break", "SEO regression", "compare SEO", "before and after",
  "monitor SEO changes", or "deployment check".
user-invocable: true
argument-hint: "baseline|compare|history <url>"
license: MIT
metadata:
  author: AgriciDaniel
  original_author: "Dan Colta (Pro Hub Challenge)"
  version: "2.5.0"
  category: seo
---

## DevForge Runtime & Dependency Gate

Check the [dependency catalog](../references/dependency-catalog.md) before using integrations, scripts, external evidence, or output paths. Verify prerequisites, use only authorized capabilities, and report unavailable evidence. Apply the [URL evidence policy](../references/operating-rules.md#url-evidence) whenever collecting remote data.

# SEO Drift Monitor

Compare dated observations of the same page before and after a release, or track changes over time. This workflow works offline with saved evidence and Python 3.10+.

| Request | Action |
| --- | --- |
| /rankforge drift baseline | Record a dated observation and mark it as the reference snapshot. |
| /rankforge drift compare | Compare a new dated observation against an explicitly chosen snapshot. |
| /rankforge drift history | List saved snapshots and comparisons for the recorded URL and scope. |

## Capture and compare

1. Collect the supplied response status, headers, HTML and optional measurement export. For a live capture use the [URL evidence policy](../references/operating-rules.md#url-evidence); offline work uses supplied files only. Record the exact requested URL and a consistent capture scope, such as `served desktop` or `rendered mobile`. Record the UTC capture time and evidence source for each observation. Preserve the query string and trailing slash because they can select different pages.
2. From the evidence, write a JSON object with `url`, `scope`, `observed_at`, `source` and `fields`. Use the field names below. An omitted field is unobserved. A recorded empty value means you checked the field and found it absent. An error response or challenge can establish the HTTP status but cannot establish removal of content or metadata behind the block.
3. Choose an authorized directory for each site and capture scope. Give captures unique UTC timestamps within that archive. The examples use `drift-records`. Run from the DevForge root and substitute the actual observation file names and archive path. Baseline saves a new snapshot, compare saves the current snapshot and report together, and history reads the archive. Commands print the saved record and refuse to overwrite an existing one.

```shell
python .agent/skills/RankForge/seo-drift/scripts/drift.py baseline before.json --archive drift-records
python .agent/skills/RankForge/seo-drift/scripts/drift.py compare after.json --baseline drift-records/snapshot-2026-12-22T100000Z.json --archive drift-records
python .agent/skills/RankForge/seo-drift/scripts/drift.py history https://example.com/ --scope "served desktop" --archive drift-records
```

Without permission to write files, keep both observations in the conversation and apply the [comparison rules](references/comparison-rules.md) manually. Report the dates, evidence sources, rule IDs, before and after values, and skipped rules. A history exists only as far back as evidence actually retained. A comparison never changes which baseline was chosen.

### Observation example

```json
{
  "url": "https://example.com/",
  "scope": "served desktop",
  "observed_at": "2026-12-22T10:00:00Z",
  "source": "before.html and saved response headers",
  "fields": {
    "status_code": 200,
    "title": "Example Store",
    "meta_description": "Browse our products.",
    "canonical": "https://example.com/",
    "meta_robots": ["index", "follow"],
    "h1": ["Example Store"],
    "h2": [],
    "schema": [],
    "open_graph": {}
  }
}
```

### Field notes

- Record absent observed scalars as `null`, such as a checked page with no canonical. Use an empty array or object for checked collections with no entries. Leave all unknown fields out.
- `meta_robots` is a list of directive tokens for the audited crawler. Record the crawler and whether headers are included in the scope. Resolve relative canonicals against the response URL and use a consistent URL representation on both sides.
- `schema` is the parsed list of JSON-LD blocks in document order. Retain copied evidence separately. If parsing fails, omit the field and record why. `html_hash` is optional and must use matching body boundaries and the same digest method on both sides.
- Optional `cwv` uses p75 `lcp` and `inp` in milliseconds and unitless `cls`. Only compare the same measurement origin, device, aggregation scope and provider. Optional `lighthouse_score` runs from 0 to 100. Keep Lighthouse settings consistent and record them in the scope.
- Report critical and warning findings with their evidence and an appropriate installed specialist, such as `seo-technical` for an unexpected HTTP error or canonical change. The severity describes the rule's triage order. Measured search effects require separate evidence.

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.