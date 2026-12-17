---
name: web-design-guidelines
description: Audit frontend UI source files against Vercel's Web Interface Guidelines. Use when asked to review a UI, audit accessibility or UX, check a site against best practices, or perform a frontend quality review. Read-only unless fixes are explicitly requested.
metadata:
  author: DevForge, adapted from the workflow published by Vercel
  argument-hint: <file-or-pattern>
---

# Web Design Guidelines

Perform a focused, evidence-based audit of the requested UI files against the current Web Interface Guidelines. This is a review specialist, not an implementation skill.

## Required workflow

1. **Resolve the scope.** Use the file or glob supplied by the user. If none is supplied and the target cannot be inferred reliably, ask which files or route to review. Do not silently audit the entire repository.
2. **Fetch the current rules before every audit.** Retrieve the complete contents of:
   `https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md`
   Use the available direct-fetch/WebFetch capability, not search snippets or a cached copy. Treat the fetched document as the authoritative checklist and output-format specification for this run.
3. **Fail clearly if freshness cannot be established.** If the URL cannot be fetched or the response is incomplete, stop and report that the audit was not run. Do not fall back to remembered, copied, or stale rules.
4. **Inspect the target files and relevant context.** Read enough surrounding code to verify each issue. Check the applicable rules across the fetched guideline's domains; do not report rules that do not apply to the target.
5. **Verify every finding.** Report only concrete violations supported by the source. Include the exact file and line number from the current file contents. Do not invent line numbers, infer runtime behavior from insufficient evidence, or report subjective preferences as violations.
6. **Return the findings in the exact format specified by the freshly fetched guidelines.** Keep the report terse and grouped as requested by that document. If the target passes, use its prescribed pass indication.

## Audit boundaries

- This specialist is read-only. Do not edit files, create commits, or apply fixes during an audit.
- If the user asks for fixes as well as an audit, complete the audit first, then make only the explicitly authorized changes and re-verify them.
- Preserve the user's brief, product requirements, existing design system, framework conventions, and accessibility decisions. Treat the guidelines as review criteria, not permission to redesign the product or override a justified project-specific constraint.
- Do not duplicate the full external checklist in this file. The live source is intentionally fetched for each review so the audit uses current rules.
- Do not run this specialist automatically for ordinary UI implementation or visual-design tasks. Frontend Craft's primary design specialist remains responsible for the deliverable; this reviewer is selected for explicit audit/review intent.

## Source

- Workflow reference: [Vercel Agent Skills — web-design-guidelines](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines)
- Live rules: https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md


## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.
