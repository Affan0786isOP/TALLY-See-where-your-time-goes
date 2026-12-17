---
name: rea-tool-design
description: Audit, investigate, design, or change REA investigation tools, CLI/MCP contracts, provider capabilities, and Evidence semantics.
---



# REA tool design

## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.

Use the [tool-design guide](https://github.com/morluto/rea/blob/9258370c14e8dd5ea11b4c9aa57843e65bd72dd9/docs/development/tool-design.md) for tool boundaries,
contract semantics, provider ownership, and discoverability. Inspect the current
contract and nearest existing tool relevant to the analyst question; source,
documentation, and live catalogs may describe different versions.

For provider-backed work, exercise the analyst's task through REA and compare
relevant native provider and independent artifact observations where available.
Check applicable partial results, recovery and session boundaries; report what
was not exercised. For failure guidance, follow [design recovery around the
failure](https://github.com/morluto/rea/blob/9258370c14e8dd5ea11b4c9aa57843e65bd72dd9/docs/development/tool-design.md#design-recovery-around-the-failure).
Use [workflow verification](https://github.com/morluto/rea/blob/9258370c14e8dd5ea11b4c9aa57843e65bd72dd9/docs/development/testing.md#provider-backed-workflow-verification)
to select evidence for the proposed contract instead of seeking provider API
parity.

For an audit, follow [audit existing tools](https://github.com/morluto/rea/blob/9258370c14e8dd5ea11b4c9aa57843e65bd72dd9/docs/development/tool-design.md#audit-existing-tools):
scope representative tasks, exercise the live workflow, and distinguish
reproduced bugs, supported limitations, design opportunities and unverified
claims. Check relevant rendered MCP prompts, guided workflows and packaged skill
advice against the live contracts and exercise their suggested handoffs. Report
working alternatives and evidence limits as well as findings.

For wording audits and agent trials, use
[focused tool-description trials](https://github.com/morluto/rea/blob/9258370c14e8dd5ea11b4c9aa57843e65bd72dd9/docs/development/client-verification.md#focused-tool-description-trials).
Start with representative workflow boundaries and repeat failures or ambiguous
outcomes; keep actual arguments and supported final claims separate. Reuse the
repository's evaluation tooling and report actual runtime/model versions and
synthetic versus production coverage rather than copying a harness into a skill.

For a design request, return the proposed boundary, input/result shape, Evidence
semantics, nearest alternative, and verification approach. Implement when
requested, preserving the user's scope and existing authorization.

When adding or revising contracts and services:

- Judge a tool by what clients receive: the served `tools/list` after compact
  presentation, not the canonical contract. A rule the served schema drops must
  appear in the tool's advertised guidance, and parity tests run against the
  served listing ([implement and evaluate](https://github.com/morluto/rea/blob/9258370c14e8dd5ea11b4c9aa57843e65bd72dd9/docs/development/tool-design.md#implement-and-evaluate)).
- Declare any prerequisite, such as an open target or session, in the
  contract's availability so the listing, `binary_session` and the refusal
  agree ([descriptions](https://github.com/morluto/rea/blob/9258370c14e8dd5ea11b4c9aa57843e65bd72dd9/docs/development/tool-design.md#write-descriptions-for-selection-and-a-valid-first-call)).
- Have the producer supply each refusal's remediation and retry semantics;
  shared projection formats them and never fills them in
  ([recovery](https://github.com/morluto/rea/blob/9258370c14e8dd5ea11b4c9aa57843e65bd72dd9/docs/development/tool-design.md#design-recovery-around-the-failure)).

- Check high-cardinality discovery and graph tools for optional per-call
  pagination (`limit`/`offset`) or traversal bounds (`max_depth`/`max_nodes`)
  that stop producer work early when supplied, preserve unpaged behavior
  when omitted, and report `partial` coverage with explicit
  continuation facts when truncated.
- Keep input schemas flat (avoid redundant root unions whose branches share
  identical fields) so compact advertised schemas stay `inline`; refresh
  advertised schemas (`npm run verify:advertised-schemas -- --update-summary`)
  and run `npm run docs:check` after contract changes.
- Reuse shared application runners (`executeArtifactInspection`,
  `executeProviderOperation`, `executeRetainedSummaryOperation`) instead of
  adding pass-through wrapper services, and migrate callers directly with zero
  re-export shims (grep `stryker*.config.mjs`, `scripts/ci/scopes.mjs`, and
  `tests/boundary/cli/cliStartupImports.test.ts` whenever moving or deleting
  files).

For implementation or verification, consult [testing](https://github.com/morluto/rea/blob/9258370c14e8dd5ea11b4c9aa57843e65bd72dd9/docs/development/testing.md)
for the affected consumer and provider lanes, and
[contributing](https://github.com/morluto/rea/blob/9258370c14e8dd5ea11b4c9aa57843e65bd72dd9/CONTRIBUTING.md) for generated-file ownership. Read
provider/workflow guides only as the task requires.
