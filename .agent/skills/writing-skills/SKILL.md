---
name: writing-skills
description: Use when creating new skills, editing existing skills, or verifying skills work before deployment
---

# Writing Skills

Architecture and quality standards for designing, testing, and maintaining DevForge skills across supported AI agent environments.

## When to Use & Routing

Load specialized guidance based on the work being performed:

1. **Native-Capability-First Skill Design**
   - Audit native agent capabilities, remove duplicated generic instructions, preserve DevForge-specific policies, define ownership, and optimize total context and execution cost.
   - **Canonical Guideline:** Read [skill-design-guidelines.md](../../../docs/skill-design-guidelines.md).

2. **Skill Discovery Optimization (SDO)**
   - Description field engineering, keyword coverage, descriptive naming, token-efficient examples, and trigger formatting.
   - **Reference File:** Read [skill-discovery-optimization.md](references/skill-discovery-optimization.md).

3. **Skill Testing & Anti-Patterns**
   - Testing discipline-enforcing vs technique skills, closing rationalization loopholes, micro-testing, and common anti-patterns.
   - **Reference File:** Read [testing-and-anti-patterns.md](references/testing-and-anti-patterns.md).

## Core Universal Invariants

1. **Trigger clarity:** The `description` field states exact activation conditions and does not summarize the workflow.
2. **Progressive disclosure:** Keep `SKILL.md` focused; move heavy catalogs, recipes, and edge cases into references. Treat the 1,500-token target as a loading guideline, not permission to remove necessary constraints or expertise.
3. **Native capability awareness:** Verify what the active agent environment actually supports. Prefer suitable native capabilities, retain DevForge-specific policy, and provide portable fallbacks.
4. **Single ownership:** Keep shared policies in one authoritative owner and avoid duplicate mandatory procedures across skills.
5. **Preservation:** Do not remove unique behavior, safety boundaries, user authorization, provenance, or dependencies without tracing and migrating them.
6. **Verification:** Every new or edited skill must pass relevant structural, dependency, routing, and behavioral checks before completion is claimed.

## DevForge Orchestration (Mandatory)

- When invoked directly, route through `AutoForge` once for shared lifecycle and authorization policy.
- When invoked inside an active AutoForge workflow, continue without re-entering AutoForge.
- Use `AgentForge` only after actual subagent dispatch has been selected.