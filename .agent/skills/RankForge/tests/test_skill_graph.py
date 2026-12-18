from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[4]
SKILLS = ROOT / ".agent" / "skills"
SEO = SKILLS / "RankForge"


class SearchVisibilitySkillGraphTests(unittest.TestCase):
    def setUp(self):
        self.master = (SEO / "SKILL.md").read_text(encoding="utf-8")
        self.matrix = (SEO / "references" / "routing-matrix.md").read_text(encoding="utf-8")
        self.lifecycle = (SEO / "references" / "lifecycle.md").read_text(encoding="utf-8")
        self.operating = (SEO / "references" / "operating-rules.md").read_text(encoding="utf-8")
        self.dependencies = (SEO / "references" / "dependency-catalog.md").read_text(encoding="utf-8")

    def test_master_is_the_rankforge_entry_point(self):
        self.assertRegex(self.master, r"(?m)^name:\s*rankforge$")
        self.assertRegex(self.master, r"(?m)^user-invocable:\s*true$")
        self.assertIn("# RankForge", self.master)
        self.assertIn("/rankforge", self.master)

    def test_master_references_exist(self):
        for name in ("lifecycle.md", "routing-matrix.md", "operating-rules.md", "dependency-catalog.md", "core-standards.md"):
            self.assertTrue((SEO / "references" / name).is_file(), name)

    def test_lifecycle_has_eight_ordered_phases(self):
        phases = re.findall(r"(?m)^## Phase ([0-7]):", self.lifecycle)
        self.assertEqual(phases, list("01234567"))

    def test_all_routes_exist(self):
        names = re.findall(r"(?m)^- (seo-[a-z0-9-]+)$", self.matrix)
        self.assertEqual(len(set(names)), 21)
        for name in set(names):
            self.assertTrue((SEO / name / "SKILL.md").is_file(), name)

    def test_every_installed_specialist_has_runtime_gate(self):
        names = re.findall(r"(?m)^- (seo-[a-z0-9-]+)$", self.matrix)
        for name in names:
            skill = (SEO / name / "SKILL.md").read_text(encoding="utf-8")
            self.assertIn("DevForge Runtime & Dependency Gate", skill, name)

    def test_routing_uses_only_installed_specialists(self):
        for name in ("seo-performance", "seo-visual", "seo-local", "seo-maps", "seo-matomo", "seo-ecommerce", "seo-hreflang", "seo-posthog", "seo-shopify"):
            self.assertNotIn(name, self.matrix)
            self.assertNotIn(name, (SEO / "seo-audit" / "SKILL.md").read_text(encoding="utf-8"))

    def test_master_does_not_assume_claude_runtime(self):
        self.assertNotIn("CLAUDE_PLUGIN_ROOT", self.master)
        self.assertNotIn("scripts/claude-seo", self.master)

    def test_dependency_limitations_are_explicit(self):
        for phrase in ("CLAUDE_PLUGIN_ROOT", "scripts/claude-seo", "FLOW prompt library", "optional Banana/Gemini"):
            self.assertIn(phrase, self.dependencies)

    def test_single_page_requests_bypass_full_programme(self):
        self.assertIn("A narrow request", self.master)
        self.assertIn("must be handled directly", self.master)
        self.assertIn("Do not force the user through all phases", self.master)

    def test_strategy_follows_a_verified_baseline(self):
        baseline = self.lifecycle.index("## Phase 1: Baseline audit")
        strategy = self.lifecycle.index("## Phase 2: Strategy")
        self.assertLess(baseline, strategy)
        self.assertIn("Run a baseline before proposing broad changes", self.master)
        self.assertIn("must consume the verified baseline", (SEO / "seo-plan" / "SKILL.md").read_text(encoding="utf-8"))

    def test_phase_completion_requires_validation(self):
        self.assertIn("measurable exit gate", self.master)
        self.assertIn("task is complete only when the change is checked", self.operating)
        self.assertIn("task cannot become complete without validation evidence", self.operating)

    def test_measurement_and_missing_capabilities_are_honest(self):
        self.assertIn("Never invent measurements", self.master)
        self.assertIn("Never substitute guessed data", self.operating)
        self.assertIn("Not shipped in DevForge", self.dependencies)

    def test_generative_search_and_agentic_scopes_are_distinct(self):
        self.assertIn("GEO", self.matrix)
        self.assertIn("agentic", self.matrix)
        self.assertIn("Do not conflate the two", self.matrix)

    def test_first_party_and_third_party_data_are_distinct(self):
        self.assertIn("Google-owned first-party data and APIs", self.matrix)
        self.assertIn("third-party keyword, SERP", self.matrix)
        self.assertIn("Never present the latter as Google first-party data", self.matrix)

    def test_restored_support_files_exist(self):
        paths = [
            ".agent/skills/RankForge/references/quality-gates.md",
            ".agent/skills/RankForge/references/cwv-thresholds.md",
            ".agent/skills/RankForge/references/schema-types.md",
            ".agent/skills/RankForge/references/eeat-framework.md",
            ".agent/skills/RankForge/references/eeat-scoring-guide.md",
            ".agent/skills/RankForge/references/thinking-framework.md",
            ".agent/skills/RankForge/references/thinking-framework-validate-act.md",
            ".agent/skills/RankForge/references/backlink-quality.md",
            ".agent/skills/RankForge/references/free-backlink-sources.md",
            ".agent/skills/RankForge/seo-technical/references/stack-cve-exposure.md",
            ".agent/skills/RankForge/seo-geo/references/google-ai-optimization-guide.md",
            ".agent/skills/RankForge/seo-geo/references/llmstxt-evidence.md",
            ".agent/skills/RankForge/seo-agentic/references/access-policy.md",
            ".agent/skills/RankForge/seo-agentic/references/agent-friendly-pages.md",
            ".agent/skills/RankForge/seo-agentic/references/discovery-and-markdown.md",
            ".agent/skills/RankForge/seo-agentic/references/lighthouse-agentic-category.md",
            ".agent/skills/RankForge/seo-agentic/references/vendor-matrix.md",
            ".agent/skills/RankForge/seo-agentic/references/webmcp.md",
            ".agent/skills/RankForge/seo-sxo/references/page-type-taxonomy.md",
            ".agent/skills/RankForge/seo-sxo/references/persona-scoring.md",
            ".agent/skills/RankForge/seo-sxo/references/user-story-framework.md",
            ".agent/skills/RankForge/seo-sxo/references/wireframe-templates.md",
            ".agent/skills/RankForge/seo-cluster/references/execution-workflow.md",
            ".agent/skills/RankForge/seo-cluster/references/hub-spoke-architecture.md",
            ".agent/skills/RankForge/seo-cluster/references/serp-overlap-methodology.md",
            ".agent/skills/RankForge/seo-cluster/templates/cluster-map.html",
            ".agent/skills/RankForge/seo-plan/assets/saas.md",
            ".agent/skills/RankForge/seo-plan/assets/local-service.md",
            ".agent/skills/RankForge/seo-plan/assets/ecommerce.md",
            ".agent/skills/RankForge/seo-plan/assets/publisher.md",
            ".agent/skills/RankForge/seo-plan/assets/agency.md",
            ".agent/skills/RankForge/seo-plan/assets/generic.md",
            ".agent/skills/RankForge/seo-content-brief/references/excluded-domains.md",
            ".agent/skills/RankForge/seo-content-brief/references/keyword-density.md",
            ".agent/skills/RankForge/seo-content-brief/references/page-type-templates.md",
            ".agent/skills/RankForge/seo-dataforseo/references/cost-tiers.md",
            ".agent/skills/RankForge/seo-dataforseo/references/tool-catalog.md",
            ".agent/skills/RankForge/seo-drift/references/comparison-rules.md",
            ".agent/skills/RankForge/seo-google/references/auth-setup.md",
            ".agent/skills/RankForge/seo-google/references/crux-history-api.md",
            ".agent/skills/RankForge/seo-google/references/dma-consent-mode-v2.md",
            ".agent/skills/RankForge/seo-google/references/ga4-data-api.md",
            ".agent/skills/RankForge/seo-google/references/indexing-api.md",
            ".agent/skills/RankForge/seo-google/references/keyword-planner-api.md",
            ".agent/skills/RankForge/seo-google/references/nlp-api.md",
            ".agent/skills/RankForge/seo-google/references/pagespeed-crux-api.md",
            ".agent/skills/RankForge/seo-google/references/rate-limits-quotas.md",
            ".agent/skills/RankForge/seo-google/references/search-console-api.md",
            ".agent/skills/RankForge/seo-google/references/supplementary-apis.md",
            ".agent/skills/RankForge/seo-google/references/youtube-api.md",
            ".agent/skills/RankForge/seo-google/assets/templates/cwv-audit-report.md",
            ".agent/skills/RankForge/seo-google/assets/templates/gsc-performance-report.md",
            ".agent/skills/RankForge/seo-google/assets/templates/indexation-status-report.md",
        ]
        for relative in paths:
            self.assertTrue((ROOT / relative).is_file(), relative)

    def test_no_unbundled_schema_template_is_claimed(self):
        schema = (SEO / "seo-schema" / "SKILL.md").read_text(encoding="utf-8")
        self.assertNotIn("See `schema/templates.json` for ready-to-use", schema)
        self.assertIn("Do not rely on an unbundled `schema/templates.json`", schema)


    def test_inherited_numeric_seo_rules_are_not_hard_gates(self):
        quality = (SEO / "references" / "quality-gates.md").read_text(encoding="utf-8")
        brief = (SEO / "seo-content-brief" / "SKILL.md").read_text(encoding="utf-8")
        keyword = (SEO / "seo-content-brief" / "references" / "keyword-density.md").read_text(encoding="utf-8")
        programmatic = (SEO / "seo-programmatic" / "SKILL.md").read_text(encoding="utf-8")
        self.assertIn("not Google policy", quality)
        self.assertIn("optional editorial heuristics", brief.lower())
        self.assertNotIn("5-8 closely related", brief)
        self.assertNotIn("10-15 broader semantic", brief)
        self.assertNotIn("60 chars max", brief)
        self.assertNotIn("150 chars max", brief)
        self.assertIn("Suggested Placement (Not Mandatory)", keyword)
        self.assertNotIn("MUST appear in all of these", keyword)
        self.assertIn("No universal percentage", programmatic)

    def test_google_ai_guidance_is_not_mixed_with_optional_geo_experiments(self):
        standards = (SEO / "references" / "core-standards.md").read_text(encoding="utf-8")
        geo = (SEO / "seo-geo" / "SKILL.md").read_text(encoding="utf-8")
        self.assertIn("Google does not use llms.txt", standards)
        self.assertIn("third-party, sample-specific observations", geo)

    def test_optional_flow_does_not_claim_missing_prompt_pack(self):
        flow = (SEO / "seo-flow" / "SKILL.md").read_text(encoding="utf-8")
        self.assertIn("not bundled in DevForge", flow)
        self.assertIn("no source prompt text is bundled here", flow)


if __name__ == "__main__":
    unittest.main()
