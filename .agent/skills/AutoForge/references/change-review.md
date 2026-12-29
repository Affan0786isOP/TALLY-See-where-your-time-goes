# Pre-Merge Change Review

Use this checklist before creating a pull request or merging. Apply [step 6, Verify with evidence, in the software lifecycle](software-lifecycle.md#operating-contract) as well.

## 1. Establish the change boundary

- Confirm the intended base branch from repository instructions and branch history; do not assume it is `main`.
- Identify the merge base and list every changed file.
- Separate intended changes from unrelated, pre-existing, generated, or user-owned changes.
- Check whether the change alters public interfaces, data formats, configuration, permissions, build behavior, or deployment behavior.

## 2. Assess blast radius

Identify direct callers and downstream consumers; shared components, schemas, and configuration; affected runtime environments and platforms; security, privacy, data-loss, and backwards-compatibility implications; and rollback complexity. A small diff does not necessarily have a small blast radius.

## 3. Inspect the diff

- Read the complete diff, not only the summary.
- Confirm every changed line serves the approved scope, including necessary supporting changes. Report unrelated pre-existing issues separately; do not edit them without authorization.
- Check for accidental deletions, debug code, secrets, credentials, local paths, unrelated formatting, and generated noise.
- Confirm tests exercise observable behavior rather than implementation details or mocks.
- Confirm documentation, manifests, and migration notes match the actual change.
- Check that no approval gate, safety check, or user-controlled decision was weakened.

## 4. Select verification

Run the full relevant test suite and applicable lint, typecheck, build, security, and integration checks. Add targeted tests for changed interfaces and high-risk boundaries. Record exact commands, exit codes, and failures. If a check cannot be run, state why; do not infer success.

## 5. Integration decision

Do not merge merely because the change is ready or CI is green. Confirm the target branch, review state, required checks, and explicit user authorization. Preserve the branch and worktree when creating a PR or while review remains outstanding.

## Review outcome

Report changed files and intended scope; base branch and blast-radius assessment; verification commands and observed results; known risks, skipped checks, and unresolved failures; and whether the change is ready for review, blocked, or authorized for integration.
