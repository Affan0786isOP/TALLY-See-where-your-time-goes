---
name: qualityforge
description: Route engineering quality work to focused specialists for bug hunting, code review, proof-first pruning of dead code, dependencies, docs/comments and tests, over-engineering assessment, and security auditing.
---

# QualityForge

Use this entrypoint to identify the smallest relevant quality workflow. This is a router, not a replacement for specialist procedures.

## Routing

| User intent or observed problem | Specialist |
|---|---|
| Unexpected behavior, suspected defects or root-cause investigation | [Systematic debugging](bug-hunt/references/systematic-debugging.md) for routine diagnosis. Offer the nested `$bug-hunt` or `/bug-hunt` for the three-stage investigation, which requires explicit user invocation. |
| Prepare or request a review, evaluate incoming feedback, review a branch or patch, or review interface changes introduced by a PR or diff | `code-review-workflow` |
| Find unreachable code or unused files/exports | `prune-dead-code` |
| Find unused packages or dependency entries | `prune-dependencies` |
| Remove stale, redundant, or misleading docs/comments | `prune-docs-and-comments` |
| Evaluate obsolete, duplicate, or non-assertive tests | `prune-tests` |
| Assess whether a change or codebase is unnecessarily complex | `over-engineering-review` |
| Assess vulnerabilities, trust boundaries, authorization, application security, or request a security audit | `security-audit` |

Load only the selected specialist and the supporting files it explicitly requires. Do not run every specialist by default.

## Multi-specialist routing

For a broad engineering-quality review, first establish the change scope and the user's acceptance criteria, then select only the workflows that answer the actual question:

- Review readiness: Code Review; add Over-Engineering Review when complexity is a stated concern or the change is unusually broad.
- For defect investigations, open the systematic debugging guide directly. Offer `$bug-hunt` when the user wants deeper, staged investigation.
- Security-sensitive change: Security Audit; add Code Review only for a separate review-readiness assessment.
- Maintenance assessment: route each requested cleanup to its matching prune specialist; use Over-Engineering Review for unnecessary complexity.
- Broad cleanup: select only explicitly requested prune domains; do not run all pruning skills by default.

Do not conflate a diagnostic finding with permission to modify code. Present findings and proposed changes first unless the user has explicitly authorized implementation.

## Shared orchestration

Use the **AgentForge** composite for task decomposition, delegation contracts, coordination, and independent verification when a specialist workflow needs delegated work. Do not copy its generic orchestration rules into this composite.

Bug Hunt retains its discovery → challenge → decision sequence and its own triage threshold. Preserve the separation and independence of those stages; use shared orchestration capabilities to execute the delegation where supported.

AutoForge owns the overall development lifecycle. QualityForge supplies focused review and audit capabilities; it does not replace lifecycle planning, implementation, or branch completion.

## Authority and safety boundaries

- **Bug Hunt:** Investigate and report verified, actionable defects. Do not silently implement fixes or elevate speculative low-risk cases.
- **Code Review Workflow:** Review and verify. Do not blindly accept review feedback or modify code unless the user asks.
- **Prune Dead Code:** Follow `prune-dead-code`'s proof-first workflow. Treat detector output as candidates, account for dynamic/conventional/external uses, and keep uncertain or public-API candidates. Require a clean tree, baseline checks, workspace-wide textual search, relevant builds/tests/runtime checks, and a complete evidence report. Never change behavior, add suppressions, or delete without the user's authorization.
- **Prune Dependencies:** Follow `prune-dependencies`; inspect hidden/runtime/build/tooling uses, lockfile and workspace semantics, and transitive effects. Keep uncertain dependencies; validate package-manager and build/test results.
- **Prune Docs and Comments:** Follow `prune-docs-and-comments`; verify claims against implementation, preserve load-bearing intent/directives/license/runtime text, and do not change code.
- **Prune Tests:** Follow `prune-tests`; prove a test is non-load-bearing before removal, preserve regression/policy/contract coverage, and never weaken tests, alter gates, or change production code.
- **Over-Engineering Review:** Read-only. Compare implementation with the actual requirement, scale facts, and architecture decisions. Do not modify code unless asked.
- **Security Audit:** Retain its source-first, defensive-only scope, sandbox requirements, write isolation, authorization boundaries, evidence standards, and six-phase audit procedure. Never claim the application is completely secure. If required sandbox controls cannot be enforced, do not execute target-controlled code; record the validation blocker.

## Direct specialist invocation

The nested specialist names and frontmatter are preserved. They remain independently invocable:

- `bug-hunt`
- `code-review-workflow`
- `prune-dead-code`
- `prune-dependencies`
- `prune-docs-and-comments`
- `prune-tests`
- `over-engineering-review`
- `security-audit`

Bug Hunt remains explicitly user-invoked according to its existing `disable-model-invocation` setting. Security Audit remains a dedicated specialist workflow and is not automatically included in generic quality reviews.


**Direct invocation** — route through `AutoForge` once for approval and verification. In an active workflow, do not re-enter AutoForge. Use `AgentForge` only for authorized, supported delegation.

For reusable frontend dependency, accessibility and performance checks, reuse the owning workflow's [ComponentForge selection](../AutoForge/references/componentforge.md). Skip unrelated lookups.
