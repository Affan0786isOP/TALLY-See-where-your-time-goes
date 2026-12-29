# DevForge SEO Dependency Catalog

Checked against DevForge main at 12b4e9d on 2026-11-17. The repository originally contained 22 SEO skill folders: the seo master plus 21 specialist entry points. This migration restores 53 referenced support files/templates across the core SEO workflow, Google API guidance, and adds local lifecycle references and structural checks.

## Available locally

- The master `/rankforge` orchestrator and four lifecycle/routing/operating references.
- Shared SEO references for quality gates, Core Web Vitals, schema, E-E-A-T, thinking methodology, and backlink quality.
- Industry templates for SaaS, local services, e-commerce, publishers, agencies, and general businesses.
- Specialist references for technical SEO, GEO, agentic readiness, SXO, clusters, content briefs, backlink research, DataForSEO costs/tools, SEO drift, Google API setup/usage, and Google report templates.
- All 21 existing specialist SKILL.md entry points.

The restored upstream reference files are documented in docs/third-party-notices.md. Do not assume that any file not listed here was imported.

## Not shipped in DevForge

- The Claude plugin launcher, CLAUDE_PLUGIN_ROOT, and scripts/claude-seo runtime.
- The upstream Python script suite, local browser/Chromium installation, or the plugin's Python environment.
- The FLOW prompt library and sync script.
- Google API helper scripts, executable API integrations, and user credentials. The Google API reference pack and report templates are bundled.
- The upstream seo-image-gen prompt pack and optional Banana/Gemini tooling. An existing host image generator can fulfill an approved request.
- Runtime agents named seo-performance, seo-visual, seo-local, seo-maps, seo-matomo, seo-ecommerce, seo-hreflang, seo-posthog, and seo-shopify.
- Automatic persistent SEO drift storage or an always-on analytics connection.

The bundled specialists use host capabilities, supplied evidence, or named local files. The offline drift utility is shipped under `seo-drift/scripts/`.

## Runtime gate

Before using any script, API, MCP, credential, agent, reference, or output path:
1. Verify that the exact file or tool is available in the active environment.
2. Use only the tools and credentials actually provided.
3. If unavailable, use a safe native alternative where possible.
4. State the limitation and what evidence is missing.
5. Never install software, authenticate an account, or modify global configuration without explicit user approval.

For Google-owned metrics, use an authorised first-party integration when available. For third-party keyword/SERP tools, identify the provider and any cost before use. Apply the [manual cost check and ledger](../seo-dataforseo/references/cost-tiers.md#manual-cost-check-and-ledger) before any paid DataForSEO call. Do not present third-party estimates as Google data.

A reference to an unavailable optional file is not permission to fabricate its contents. Use the instructions embedded in the specialist skill, the restored local references, or report the limitation.
