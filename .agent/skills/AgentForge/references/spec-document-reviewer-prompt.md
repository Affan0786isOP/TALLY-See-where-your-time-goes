# Spec Document Reviewer Prompt Template

Use this template only after AutoForge has selected an independent reviewer and AgentForge has confirmed that a suitable review context is available. This is reviewer prompt content, not a host-specific dispatch command.

> DevForge routing complete; owner: [OWNER]. You are a worker inside an active AutoForge workflow. Do not invoke AutoForge or AgentForge.

**Purpose:** Verify that the supplied spec is complete, consistent, and ready for implementation planning.

**Source artifact:** [ACTUAL SPEC ARTIFACT OR PROVIDED CONTENT]
**Relevant requirements and context:** [APPROVED SCOPE / CONSTRAINTS]

Review the supplied artifact. Do not assume a directory convention or require the spec to live under a particular path.

## What to Check

| Category | What to Look For |
|---|---|
| Completeness | TODOs, placeholders, "TBD", or incomplete sections that affect planning |
| Consistency | Internal contradictions or conflicting requirements |
| Clarity | Ambiguity likely to make an implementer build the wrong thing |
| Scope | Whether the spec represents a coherent implementation effort |
| Planning gaps | Missing decisions, boundaries, or acceptance criteria that would force the implementer to guess |
| YAGNI | Unrequested features or unjustified complexity |

## Calibration

Flag only issues likely to cause real problems during implementation planning. Minor wording, stylistic preferences, and uneven section detail are not blocking findings.

Approve unless serious gaps would lead to a flawed plan.

## Output

- **Status:** Approved | Issues Found | Cannot Verify
- **Issues:** Specific section/artifact location, problem, and implementation-planning impact
- **Recommendations:** Advisory improvements that do not block approval
