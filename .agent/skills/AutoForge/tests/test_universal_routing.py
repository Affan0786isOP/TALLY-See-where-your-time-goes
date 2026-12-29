from pathlib import Path
import hashlib
import re
import unittest


ROOT = Path(__file__).resolve().parents[4]
SKILLS_ROOT = ROOT / ".agent" / "skills"
AUTOFORGE_PATH = SKILLS_ROOT / "AutoForge" / "SKILL.md"
LIFECYCLE_PATH = AUTOFORGE_PATH.parent / "references/software-lifecycle.md"
FFMPEG_UPSTREAM_SKILL_PATH = SKILLS_ROOT / "DemoForge" / "references" / "ffmpeg" / "upstream" / "SKILL.md"

MIXED_ENDING_REPAIRS = (
    ".agent/skills/ask-sonner/SKILL.md",
    ".agent/skills/brandkit-gen/SKILL.md",
    ".agent/skills/gravitas/SKILL.md",
    ".agent/skills/imagegen-frontend/SKILL.md",
    ".agent/skills/project-intelligence/SKILL.md",
    ".agent/skills/write-swift/SKILL.md",
    ".agent/skills/writing-skills/SKILL.md",
)


class UniversalRoutingContractTests(unittest.TestCase):
    def setUp(self):
        self.autoforge = AUTOFORGE_PATH.read_text(encoding="utf-8")
        self.lifecycle = LIFECYCLE_PATH.read_text(encoding="utf-8")

    def test_all_skill_entrypoints_handoff_to_autoforge(self):
        entrypoints = sorted(SKILLS_ROOT.rglob("SKILL.md"))
        self.assertGreater(len(entrypoints), 0, "No skill entrypoints were found.")

        for path in entrypoints:
            if path in (AUTOFORGE_PATH, FFMPEG_UPSTREAM_SKILL_PATH):
                continue
            with self.subTest(skill=path.relative_to(SKILLS_ROOT)):
                content = path.read_text(encoding="utf-8")
                self.assertNotIn("## DevForge Orchestration (Mandatory)", content)
                self.assertEqual(content.count("route through `AutoForge` once"), 1)
                self.assertTrue(
                    "invoke the `AutoForge` skill first" in content
                    or "route through `AutoForge` once" in content,
                    "Direct invocation must route through AutoForge exactly once.",
                )
                self.assertTrue(
                    "do not re-enter AutoForge" in content
                    or "continue without re-entering AutoForge" in content,
                    "An active AutoForge workflow must not recurse.",
                )
                owner = SKILLS_ROOT / path.relative_to(SKILLS_ROOT).parts[0] / "SKILL.md"
                # Direct specialists inherit approval and delegation rules via AutoForge.
                self.assertIn("AgentForge", owner.read_text(encoding="utf-8"))
                self.assertIn("AgentForge", self.autoforge)
                if path == owner:
                    self.assertIn("only for authorized, supported delegation", content)
                    self.assertIn("approval and verification", content)
                else:
                    self.assertIn("If called directly, route through `AutoForge` once.", content)

    def test_autoforge_is_the_non_recursive_universal_entrypoint(self):
        self.assertIn("## Universal entry contract", self.autoforge)
        self.assertIn("## Universal routing matrix", self.autoforge)
        self.assertIn("Do not recurse", self.autoforge)
        self.assertIn("Every directly invoked DevForge skill", self.autoforge)
        self.assertNotIn("autonomous-development/precontext/SKILL.md", self.autoforge)

    def test_project_precontext_is_required_only_for_the_software_lane(self):
        _, lifecycle_section = self.autoforge.split("## Software-development lifecycle\n", 1)
        gate = lifecycle_section.split("\n## ", 1)[0]
        self.assertIn("(references/software-lifecycle.md)", gate)
        self.assertIn("before\nproject-dependent decisions", gate)
        self.assertIn("Non-software routes skip the reference.", gate)
        self.assertNotIn("## Project precontext", self.autoforge)
        self.assertIn("including spikes and bounded", self.lifecycle)

        for invariant in (
            "## Project precontext", "## Pre-modification checklist",
            "codebase-memory-mcp", "get_architecture", "search_graph",
            "trace_path", "get_code_snippet", "check_index_coverage",
            "query_graph", "RULES.md", "DECISIONS.md",
            "without omitting safeguards or evidence",
            "use focused\n   repository reads and search instead and disclose the limitation",
        ):
            with self.subTest(invariant=invariant):
                self.assertIn(invariant, self.lifecycle)

        self.assertFalse((AUTOFORGE_PATH.parent / "precontext/SKILL.md").exists())
        mirror = ROOT / "claude/skills/autoforge"
        self.assertFalse((mirror / "precontext/SKILL.md").exists())
        self.assertEqual(
            (mirror / "references/software-lifecycle.md").read_text(encoding="utf-8"),
            self.lifecycle,
        )

    def test_routing_matrix_rows_and_directory_fallback(self):
        matrix = self.autoforge.split("## Universal routing matrix", 1)[1].split("\n## ", 1)[0]
        rows = [line.strip("|") for line in matrix.splitlines() if line.startswith("|")]
        self.assertGreater(len(rows), 2)
        for row in rows:
            self.assertEqual(len(row.split("|")), 3, row)
        self.assertIn("only if the selected link or invocation mode is unknown", self.autoforge)
        self.assertIn("wait for explicit user invocation", self.autoforge)

    def test_adhd_interaction_defaults_are_always_active_and_integrated_inline(self):
        required_contract = (
            "## ADHD-aware interaction defaults (always active)",
            "higher-priority instruction",
            "ayghri/i-have-adhd",
            "bc3cc3caab7f4c296ac1fc8ad6b36797bee03825",
            "(references/interaction-rationale.md)",
        )
        for invariant in required_contract:
            with self.subTest(invariant=invariant):
                self.assertIn(invariant, self.autoforge)

        rules = self.autoforge.split("### Output rules (always active)", 1)[1]
        rules = rules.split("### Exceptions and precedence", 1)[0]
        self.assertEqual(re.findall(r"(?m)^(\d+)\. ", rules), [str(i) for i in range(1, 11)])
        exceptions = " ".join(
            self.autoforge.split("### Exceptions and precedence", 1)[1]
            .split("\n## ", 1)[0]
            .split()
        )
        for exception in (
            "destructive or irreversible",
            "material ambiguity",
            "necessary substance",
            "higher-priority instruction",
        ):
            self.assertIn(exception, exceptions)

        standalone_entrypoints = (
            SKILLS_ROOT / "i-have-adhd" / "SKILL.md",
            SKILLS_ROOT / "AutoForge" / "i-have-adhd" / "SKILL.md",
        )
        for path in standalone_entrypoints:
            with self.subTest(path=path):
                self.assertFalse(path.exists())

        claude_autoforge = ROOT / "claude" / "skills" / "autoforge" / "SKILL.md"
        self.assertEqual(
            claude_autoforge.read_text(encoding="utf-8"),
            self.autoforge,
            "Claude AutoForge mirror must exactly match the canonical skill.",
        )

    def test_specialist_and_non_development_routes_are_explicit(self):
        for route in (
            "UIForge", "AnimForge", "DemoForge", "RankForge", "VoiceForge",
            "QualityForge", "writing-skills",
            "project-intelligence", "doc-audit-sync",
            "write-swift", "imagegen-frontend", "brandkit-gen", "media-use",
            "screenshot-driven-ui", "ask-sonner", "3JSForge",
            "AgentForge",
        ):
            with self.subTest(route=route):
                self.assertIn(route, self.autoforge)

    def test_autoforge_does_not_route_to_missing_token_skills(self):
        for missing_skill in ("token-coach", "token-dashboard", "token-optimizer"):
            with self.subTest(skill=missing_skill):
                self.assertNotIn(missing_skill, self.autoforge)

        for removed_route in ("fleet-auditor", "resume-checkpoint", "diagnosing-superpowers", "using-superpowers"):
            with self.subTest(skill=removed_route):
                self.assertNotIn(removed_route, self.autoforge)

    def test_3jsforge_native_only_package_and_mirrors(self):
        canonical = SKILLS_ROOT / "3JSForge"
        claude = ROOT / "claude" / "skills" / "3jsforge"
        topics = ["fundamentals","geometry","materials","lighting","textures","animation","loaders","shaders","postprocessing","interaction","performance","asset-pipeline"]
        expected = {"SKILL.md"} | {f"{topic}/SKILL.md" for topic in topics}
        actual = {p.relative_to(canonical).as_posix() for p in canonical.rglob("SKILL.md")}
        self.assertEqual(actual, expected)
        self.assertFalse((SKILLS_ROOT / "3DForge").exists())
        self.assertFalse((ROOT / "claude" / "skills" / "3dforge").exists())
        files = {p.relative_to(canonical).as_posix(): p for p in canonical.rglob("*") if p.is_file()}
        mirrored = {p.relative_to(claude).as_posix(): p for p in claude.rglob("*") if p.is_file()}
        self.assertEqual(set(files), set(mirrored))
        names = set()
        for relative in expected:
            content = files[relative].read_text(encoding="utf-8")
            name = re.search(r"^name: ([a-z0-9-]+)$", content, re.M)
            self.assertIsNotNone(name)
            self.assertEqual(name.group(1), "3jsforge" if relative == "SKILL.md" else "3jsforge-" + relative.split("/")[0])
            self.assertNotIn(name.group(1), names)
            names.add(name.group(1))
            self.assertRegex(content, r"(?m)^description: Use when ")
        for relative, path in files.items():
            with self.subTest(path=relative):
                self.assertEqual(path.read_bytes(), mirrored[relative].read_bytes())
                if path.suffix != ".md":
                    continue
                content = path.read_text(encoding="utf-8")
                for target in re.findall(r"\]\(([^)\s]+)\)", content):
                    if target.startswith(("https:", "http:", "#", "mailto:")):
                        continue
                    self.assertTrue((path.parent / target.split("#", 1)[0]).is_file(), target)
                if "/references/" in relative:
                    self.assertNotRegex(content.lower(), r"react.three.fiber|@react-three/|gltfjsx|\bdrei\b")
        self.assertIn("Copyright (c) 2026 CloudAI-X", files["LICENSE"].read_text(encoding="utf-8"))
        provenance = files["PROVENANCE.md"].read_text(encoding="utf-8")
        self.assertIn("0e181866f095b5f06d005133876e926515390d95", provenance)
        for topic in topics:
            self.assertIn(f"skills/threejs-{topic}/SKILL.md", provenance)
            for reference in ("native-api.md", "webgpu-tsl.md", "common-mistakes.md"):
                self.assertIn(f"{topic}/references/{reference}", files)

    def test_3jsforge_routing_and_domain_boundaries(self):
        router = (SKILLS_ROOT / "3JSForge" / "SKILL.md").read_text(encoding="utf-8")
        route = next(line for line in self.autoforge.splitlines() if "| `3JSForge`" in line)
        self.assertIn("Native Three.js", route)
        self.assertIn("WebGL/WebGPU", route)
        self.assertIn("exclude standalone game engines, DCC and React Three Fiber", route)
        self.assertNotIn("`3DForge`", self.autoforge)
        for term in ("UIForge owns general UI/UX", "AnimForge owns DOM/product motion", "Do not route standalone Blender, Unity, R3F", "without authorization"):
            self.assertIn(term, router)
        for skill in (SKILLS_ROOT / "3JSForge").glob("*/SKILL.md"):
            self.assertIn(skill.parent.name + "/SKILL.md", router)

    def test_3jsforge_target_specific_verification(self):
        root = SKILLS_ROOT / "3JSForge"
        lifecycle = (root / "references" / "renderer-lifecycle.md").read_text(encoding="utf-8")
        verification = (root / "references" / "verification.md").read_text(encoding="utf-8")
        performance = (root / "performance" / "SKILL.md").read_text(encoding="utf-8")
        for term in ("installed package", "last consumer", "context loss", "non-canvas fallback", "reduced-motion"):
            self.assertIn(term, lifecycle)
        for term in ("Static checks are not rendering validation", "missing GPU/hardware coverage", "target-specific"):
            self.assertIn(term, verification)
        self.assertIn("Profile representative target devices before optimizing", performance)
        self.assertIn("no universal FPS or triangle threshold", performance)

    def test_skill_authoring_and_session_diagnosis_bypass_software_precontext(self):
        self.assertIn("do not run software precontext", self.autoforge)
        self.assertIn("strict read-only boundary", self.autoforge)
        self.assertIn("Do not run this procedure for pure writing", self.lifecycle)

    def test_agentforge_is_conditional_on_actual_subagent_dispatch(self):
        self.assertIn("only after deciding that one or more subagents will actually be dispatched", self.autoforge)
        agentforge = (SKILLS_ROOT / "AgentForge" / "SKILL.md").read_text(encoding="utf-8")
        self.assertIn("Activate only after AutoForge has selected real subagent dispatch", agentforge)
        self.assertIn("one or more subagents will actually be dispatched", agentforge)

    def test_upstream_source_snapshots_do_not_receive_devforge_routing(self):
        snapshots = list(SKILLS_ROOT.rglob("*UPSTREAM-SKILL.md"))
        snapshots += list(SKILLS_ROOT.rglob("*SOURCE-SKILL.md"))
        snapshots.append(FFMPEG_UPSTREAM_SKILL_PATH)
        for path in snapshots:
            with self.subTest(snapshot=path.relative_to(SKILLS_ROOT)):
                content = path.read_text(encoding="utf-8")
                self.assertNotIn("## DevForge Orchestration (Mandatory)", content)

    def test_vendored_ffmpeg_upstream_skill_is_preserved_verbatim(self):
        content = FFMPEG_UPSTREAM_SKILL_PATH.read_bytes()
        git_blob = hashlib.sha1(
            f"blob {len(content)}\0".encode("ascii") + content
        ).hexdigest()
        self.assertEqual(git_blob, "9e54aecb5a68a18a8a8cc2a86b50bdd987f35392")

    def test_mixed_line_endings_are_removed_from_affected_skills(self):
        for relative in MIXED_ENDING_REPAIRS:
            path = ROOT / relative
            data = path.read_bytes()
            with self.subTest(path=relative):
                self.assertNotIn(b"\n", data.replace(b"\r\n", b""))

    def test_lifecycle_uses_native_capabilities_with_devforge_policy_fallbacks(self):
        for invariant in (
            "## Capability-aware workflow selection",
            "Discover, do not assume",
            "Prefer native capability",
            "Retain DevForge policy",
            "Use fallbacks selectively",
            "Avoid duplicate execution",
            "native planning capability",
            "test-first policy",
            "(change-review.md)",
            "finishing-a-development-branch",
        ):
            with self.subTest(invariant=invariant):
                self.assertIn(invariant, self.lifecycle)

        self.assertIn(
            "Native capabilities do not replace DevForge's scope classification, user approvals, "
            "test-quality expectations, workspace safety, verification evidence, or integration authorization.",
            self.lifecycle,
        )
        self.assertIn(
            "Production behavior changes and bug fixes follow the DevForge test-first policy.",
            self.lifecycle,
        )

    def test_redundant_generic_workflow_entrypoints_are_removed(self):
        removed = (
            "brainstorming/SKILL.md",
            "writing-plans/SKILL.md",
            "verification-before-completion/SKILL.md",
        )
        for suffix in removed:
            for root in (
                SKILLS_ROOT / "AutoForge",
                ROOT / "claude" / "skills" / "autoforge",
            ):
                with self.subTest(root=root, suffix=suffix):
                    self.assertFalse((root / suffix).exists())

        for retained in (
            "test-driven-development/SKILL.md",
            "using-git-worktrees/SKILL.md",
            "finishing-a-development-branch/SKILL.md",
            "visual-companion/SKILL.md",
        ):
            with self.subTest(retained=retained):
                self.assertTrue((SKILLS_ROOT / "AutoForge" / retained).is_file())

    def test_visual_companion_is_preserved_as_an_optional_skill(self):
        canonical = SKILLS_ROOT / "AutoForge" / "visual-companion"
        claude = ROOT / "claude" / "skills" / "autoforge" / "visual-companion"
        self.assertTrue((canonical / "SKILL.md").is_file())
        self.assertTrue((canonical / "scripts" / "server.cjs").is_file())
        self.assertTrue((canonical / "scripts" / "start-server.sh").is_file())
        self.assertTrue((canonical / "scripts" / "stop-server.sh").is_file())
        self.assertTrue((canonical / "scripts" / "frame-template.html").is_file())
        self.assertEqual(
            (canonical / "SKILL.md").read_text(encoding="utf-8"),
            (claude / "SKILL.md").read_text(encoding="utf-8"),
        )
        self.assertIn("Obtain approval before starting", (canonical / "SKILL.md").read_text(encoding="utf-8"))

    def test_review_templates_are_owned_by_agentforge(self):
        refs = SKILLS_ROOT / "AgentForge" / "references"
        self.assertTrue((refs / "spec-document-reviewer-prompt.md").is_file())
        self.assertTrue((refs / "plan-document-reviewer-prompt.md").is_file())
        agentforge = (SKILLS_ROOT / "AgentForge" / "SKILL.md").read_text(encoding="utf-8")
        self.assertIn("Do not dispatch a reviewer solely because a template exists", agentforge)

    def test_change_review_reference_is_owned_by_autoforge(self):
        change_review = SKILLS_ROOT / "AutoForge" / "references" / "change-review.md"
        self.assertTrue(change_review.is_file())
        self.assertFalse((SKILLS_ROOT / "AutoForge" / "verification-before-completion").exists())
        self.assertIn("(change-review.md)", self.lifecycle)
        self.assertIn("(software-lifecycle.md#operating-contract)", change_review.read_text(encoding="utf-8"))

    def test_command_guidance_is_reached_through_the_software_gate(self):
        gate = self.autoforge.split("## Software-development lifecycle", 1)[1].split("\n## ", 1)[0]
        self.assertIn("(references/software-lifecycle.md)", gate)
        self.assertIn("### Command execution", self.lifecycle)
        self.assertNotIn("### Command execution", self.autoforge)

    def test_retained_lifecycle_policy_mirrors_match(self):
        pairs = (
            ("test-driven-development/SKILL.md", "test-driven-development/SKILL.md"),
            ("using-git-worktrees/SKILL.md", "using-git-worktrees/SKILL.md"),
            ("finishing-a-development-branch/SKILL.md", "finishing-a-development-branch/SKILL.md"),
        )
        claude_root = ROOT / "claude" / "skills" / "autoforge"
        for canonical_rel, mirror_rel in pairs:
            with self.subTest(skill=canonical_rel):
                self.assertEqual(
                    (SKILLS_ROOT / "AutoForge" / canonical_rel).read_text(encoding="utf-8"),
                    (claude_root / mirror_rel).read_text(encoding="utf-8"),
                )


class AgentForgeContractTests(unittest.TestCase):
    AGENTFORGE = SKILLS_ROOT / "AgentForge"
    CLAUDE_AGENTFORGE = ROOT / "claude" / "skills" / "agentforge"

    def setUp(self):
        self.router = (self.AGENTFORGE / "SKILL.md").read_text(encoding="utf-8")
        self.parallel = (self.AGENTFORGE / "dispatching-parallel-agents" / "SKILL.md").read_text(encoding="utf-8")
        self.delegation = (self.AGENTFORGE / "references" / "delegation-and-task-decomposition.md").read_text(encoding="utf-8")
        self.handoffs = (self.AGENTFORGE / "references" / "handoff-contracts.md").read_text(encoding="utf-8")
        self.spec_prompt = (self.AGENTFORGE / "references" / "spec-document-reviewer-prompt.md").read_text(encoding="utf-8")
        self.plan_prompt = (self.AGENTFORGE / "references" / "plan-document-reviewer-prompt.md").read_text(encoding="utf-8")

    def test_autoforge_owns_dispatch_decision(self):
        self.assertIn("AutoForge** owns the decision whether subagents should be dispatched", self.router)
        self.assertIn("does not independently reopen the dispatch decision", self.router)
        self.assertIn("return the finding and recommendation to AutoForge", self.router)
        self.assertIn("Validate the approved delegation", self.delegation)
        self.assertNotIn("Decide whether to delegate", self.delegation)
        self.assertNotIn("Assess delegation value", self.router)

    def test_parallel_dispatch_requires_verified_host_concurrency(self):
        self.assertIn("active host explicitly supports concurrent dispatch", self.parallel)
        self.assertIn("Confirm that the host explicitly documents or exposes concurrent dispatch semantics", self.parallel)
        self.assertIn("Do not infer concurrency", self.parallel)
        self.assertIn("sequential topology", self.parallel)
        self.assertNotIn("Subagent (general-purpose)", self.parallel)
        self.assertNotIn("Multiple dispatch calls in one response = parallel execution", self.parallel)

    def test_parallel_dispatch_does_not_claim_serial_work_is_parallel(self):
        self.assertIn("Never label serial work as parallel", self.parallel)
        self.assertIn("return the limitation to AutoForge", self.parallel)

    def test_verification_scales_to_scope_instead_of_always_running_full_suite(self):
        self.assertIn("Run focused checks for each changed area", self.parallel)
        self.assertIn("Run the full suite only when", self.parallel)
        self.assertNotIn("- Run full test suite", self.parallel)

    def test_worker_routing_state_and_git_ownership_are_explicit(self):
        sdd = self.AGENTFORGE / "subagent-driven-development"
        marker = "DevForge routing complete; owner: [OWNER]"
        self.assertIn(marker, self.handoffs)
        self.assertIn(marker, AUTOFORGE_PATH.read_text(encoding="utf-8"))
        for path in (sdd / "prompts").glob("*-prompt.md"):
            with self.subTest(prompt=path.name):
                prompt = path.read_text(encoding="utf-8")
                self.assertIn(marker, prompt)
                self.assertIn("Do not invoke AutoForge or AgentForge", prompt)
        implementer = (sdd / "prompts/implementer-prompt.md").read_text(encoding="utf-8")
        for field in ("Worktree:", "Branch:", "Commit policy:", "Report file:"):
            self.assertIn(field, implementer)
        for guide in ((sdd / "SKILL.md").read_text(encoding="utf-8"), self.parallel):
            self.assertRegex(guide, r"separate worktrees? and branch(?:es)?")
            self.assertIn("serial", guide)

    def test_resume_and_fix_rounds_have_concrete_limits(self):
        sdd = self.AGENTFORGE / "subagent-driven-development"
        guide = (sdd / "SKILL.md").read_text(encoding="utf-8")
        ledger = (sdd / "references/task-loop-and-review.md").read_text(encoding="utf-8")
        self.assertIn("three fix/re-review rounds", guide)
        self.assertIn("Unresolved blocking findings prevent acceptance.", ledger)
        self.assertIn("Before Task 1 and whenever an executor changes", ledger)
        self.assertIn("Task <N>: complete (commits <BASE>..<HEAD>, tests: <command> → <result>)", ledger)
        for helper in ("sdd-workspace", "task-brief", "review-package", "sdd-repo"):
            with self.subTest(helper=helper):
                self.assertIn(helper, ledger)
                self.assertTrue((sdd / "scripts" / helper).is_file())

    def test_reviewer_templates_use_actual_artifacts_not_fixed_directories(self):
        self.assertIn("[ACTUAL SPEC ARTIFACT OR PROVIDED CONTENT]", self.spec_prompt)
        self.assertNotIn("docs/superpowers/specs/", self.spec_prompt)
        self.assertIn("[ACTUAL PLAN ARTIFACT OR PROVIDED CONTENT]", self.plan_prompt)
        self.assertIn("Spec reference (optional)", self.plan_prompt)
        self.assertIn("When no formal spec exists", self.plan_prompt)
        self.assertNotIn("[SPEC_FILE_PATH]", self.plan_prompt)

    def test_manifest_and_sources_reflect_current_ownership_and_adaptation(self):
        manifest = (ROOT / "IMPORT_MANIFEST.md").read_text(encoding="utf-8")
        sources = (ROOT / "SOURCES.md").read_text(encoding="utf-8")
        self.assertIn("does not decide whether to dispatch", manifest)
        self.assertNotIn("owns delegation eligibility", manifest)
        self.assertIn("host-verified concurrent dispatch", manifest)
        self.assertIn("adapted for host-verified concurrent dispatch", sources)
        self.assertNotIn("moved without content changes", sources)

    def test_changed_agentforge_files_match_claude_mirrors(self):
        mirrored = (
            "SKILL.md",
            "dispatching-parallel-agents/SKILL.md",
            "references/delegation-and-task-decomposition.md",
            "references/handoff-contracts.md",
            "references/spec-document-reviewer-prompt.md",
            "references/plan-document-reviewer-prompt.md",
        )
        for relative in mirrored:
            with self.subTest(path=relative):
                self.assertEqual(
                    (self.AGENTFORGE / relative).read_text(encoding="utf-8"),
                    (self.CLAUDE_AGENTFORGE / relative).read_text(encoding="utf-8"),
                )


if __name__ == "__main__":
    unittest.main()
