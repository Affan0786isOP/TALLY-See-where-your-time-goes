# DataForSEO API Cost Reference

## Pricing (USD, live mode unless noted)

Source: the per-API pages under https://dataforseo.com/pricing, read 2026-11-15 and re-checked 2026-12-12.
Utility endpoint prices (locations, filters, model lists, and categories) are unverified.

| Category | v3 path | 2.8.10 tool name | Price | Notes |
|----------|---------|------------------|-------|-------|
| **SERP** | `/v3/serp/google/organic/live/advanced`, `.../regular` | `serp_organic_live_*` | $0.002 per started page of 10 results | Depth 10 goes from $0.002 to $0.004 on 2026-12-21 |
| **SERP Images** | `/v3/serp/google/images/live/advanced` | (no tool on 2.8.10) | $0.002 per 100 results | No `live/regular` endpoint in v3 |
| **YouTube** | `/v3/serp/youtube/organic/live/advanced`, `.../video_comments/...` | `serp_youtube_*` | $0.002 per 20 results | `video_info`, `video_subtitles`: $0.006 per task |
| **Keywords** | `/v3/keywords_data/google_ads/search_volume/live` | `kw_data_google_ads_search_volume` | $0.09 per task | Up to 1,000 keywords per task |
| **Keywords** | `/v3/keywords_data/google_trends/explore/live` | `kw_data_google_trends_explore` | $0.011 per task | Up to 5 keywords |
| **Keywords** | `/v3/keywords_data/dataforseo_trends/*/live` | `kw_data_dfs_trends_*` | $0.0012 per task (explore), $0.0024 (subregion_interests, demography) | Up to 5 keywords |
| **Labs** | `/v3/dataforseo_labs/google/*/live` | `dataforseo_labs_*` | $0.012 + $0.00012 per item | Grows with `limit`, or with the keywords or targets submitted on bulk tools: 1,000 items = $0.132 |
| **Labs** | `/v3/dataforseo_labs/google/historical_rank_overview/live` | `dataforseo_labs_google_historical_rank_overview` | $0.12 + $0.0012 per item | One item per month |
| **Labs** | `/v3/dataforseo_labs/google/historical_serps/live` | `dataforseo_labs_google_historical_serp` | $0.00012 per SERP | No task fee |
| **On-Page** | `/v3/on_page/instant_pages`, `/v3/on_page/content_parsing/live` | `on_page_instant_pages`, `on_page_content_parsing` | $0.00015 per page | JavaScript/browser rendering cost extra |
| **On-Page** | `/v3/on_page/lighthouse/live/json` | `on_page_lighthouse` | $0.005 per task | |
| **Backlinks** | `/v3/backlinks/*/live` | `backlinks_*` | $0.024 + $0.000036 per row | `backlinks_bulk_*`: one row per target submitted, up to 1,000 |
| **Content** | `/v3/content_analysis/search/live`, `.../phrase_trends/live` | `content_analysis_search`, `content_analysis_phrase_trends` | $0.024 + $0.000036 per row | Up to 1,000 rows |
| **Content** | `/v3/content_analysis/summary/live` | `content_analysis_summary` | $0.024 per task | No per-row fee |
| **Business** | `/v3/business_data/business_listings/search/live` | `business_data_business_listings_search` | $0.012 + $0.00036 per item | |
| **AI/GEO** | `/v3/ai_optimization/llm_mentions/*/live` | `ai_opt_llm_ment_*` | $0.1 + $0.001 per row | 100 rows = $0.20 |
| **AI/GEO** | `/v3/ai_optimization/chat_gpt/llm_scraper/live/advanced` | `ai_optimization_chat_gpt_scraper` | $0.004 per result page | |
| **AI/GEO** | `/v3/ai_optimization/ai_keyword_data/keywords_search_volume/live` | `ai_optimization_keyword_data_search_volume` | $0.01 per task + $0.0001 per keyword | $0.02 per task + $0.0002 per keyword from 2027-01-13 UTC |
| **AI/GEO** | `/v3/ai_optimization/{llm}/llm_responses/live` | `ai_optimization_llm_response` | $0.0006 + the LLM's own charge | The LLM's charge is not published; the provider or account quote is required before approval |
| **Merchant** | `/v3/merchant/google/products/task_post` | `merchant_google_products_search` | $0.001 per 40 products | Standard queue |
| **Merchant** | `/v3/merchant/google/sellers/task_post` | `merchant_google_sellers_search` | $0.001 per 10 sellers | Standard queue |
| **Merchant** | `/v3/merchant/amazon/products/task_post` | `merchant_amazon_products_search` | $0.0015 per 100 results | Standard queue |
| **Domain** | `/v3/domain_analytics/whois/overview/live` | `domain_analytics_whois_overview` | $0.12 + $0.0012 per item | |
| **Domain** | `/v3/domain_analytics/technologies/domain_technologies/live` | `domain_analytics_technologies_domain_technologies` | $0.012 per task | |

From 2026-12-21 UTC, Google Organic alone enables `resolve_poisoned_results` by default.
Every task costs one extra page of 10 results, even for clean results. Live depth 100
goes from $0.020 to $0.022. At depth 10, Standard normal goes from $0.0006 to
$0.0012 and Standard high from $0.0012 to $0.0024. Send `"resolve_poisoned_results": false`
to keep the old price. DataForSEO recommends leaving it on for rank tracking because
poisoned results can show other sites.

Check provider pricing for additional fees from search operators (5x), pixel rankings or AI
Overview (+1 base) and `people_also_ask_click_depth` (extra per click) on SERP,
`include_clickstream_data` (2x) on Labs. The billed
amount is the `cost` field of the real response; the `.ai` response format that
dataforseo-mcp-server 3.x uses by default omits it, `noAiMode: true` returns it.

## Scope

Use pricing to set a user-approved ceiling before paid operations. Account
limits, current billing, depth, prioritization and add-ons can affect the total.

## Cost Reduction Tips

- Set `depth` on SERP calls to what you need: each further 10 results costs another base price
- Set `limit` on Labs, Backlinks and LLM Mentions calls: these bill per returned item or row
- Batch keywords into single `search_volume` calls (up to 1,000 per task) instead of individual SERP lookups
- Use the standard task queue instead of live for non-urgent analysis
- Avoid search operators such as `site:` and `filetype:` in SERP queries (5x cost multiplier)
- Cache session results: don't re-fetch the same keyword/domain within a session

## Manual cost check and ledger

1. Record endpoint, billable units, price, currency, depth, priority and extras.
   Check live provider pricing and relevant account terms against the dated table.
2. Deduplicate identical requests and estimate an upper bound including known
   surcharges. Include the per-task and per-item components where applicable.
3. Check the estimate against the user's authorized scope and remaining budget.
   Before any unapproved charge or scope increase, present the estimate and
   obtain approval. If pricing or remaining budget is unknown, pause paid use.
4. For each attempt, record time, endpoint, units, estimate, provider-reported
   charge when available and remaining budget. Reserve the estimate until a
   billed total is available. Check the remaining budget before each retry or
   new batch. Use an authorized workspace or a copyable conversation ledger.

## Warn Endpoints

These endpoints always require user confirmation regardless of approval mode:
- `/v3/backlinks/backlinks/live` (`backlinks_backlinks`; can generate large result sets)
- `/v3/backlinks/domain_intersection/live` (`backlinks_domain_intersection`; multi-domain comparison)
- `/v3/ai_optimization/chat_gpt/llm_scraper/live/advanced` (`ai_optimization_chat_gpt_scraper`; ChatGPT web scraping)
- `/v3/ai_optimization/llm_mentions/search/live` (`ai_opt_llm_ment_search`; LLM mention tracking)
- `/v3/merchant/amazon/products/task_post` (`merchant_amazon_products_search`; Amazon product data)
- `/v3/ai_optimization/{llm}/llm_responses/live` for chat_gpt, claude, gemini and perplexity (`ai_optimization_llm_response`; the LLM's charge is not published)
