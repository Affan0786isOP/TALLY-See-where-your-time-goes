---
name: test-driven-development
description: DevForge test-first policy for production behavior changes and bug fixes; complements native testing tools.
---

# Test-Driven Development

## DevForge policy

For production behavior changes and bug fixes, establish the expected observable behavior before implementing the fix.

1. **Start from behavior.** Identify the user-visible or contract-level behavior that must hold. Test the boundary that consumers depend on, not private implementation details.
2. **Prefer test-first.** Write a focused test before implementation and run it to confirm it fails for the expected reason. For a bug fix, reproduce the original symptom in a regression test.
3. **Implement minimally.** Make the smallest production change that satisfies the test. Avoid unrelated refactors and unrequested behavior.
4. **Re-run relevant checks.** Run the focused test during the edit loop, then the appropriate regression suite at a meaningful checkpoint and before completion.
5. **Refactor safely.** Preserve observable behavior and keep relevant tests green. A behavior-preserving refactor may rely on adequate existing characterization tests; add tests where behavior or risk is not covered.

## Test quality

- Assert observable behavior and side effects using expectations derived independently from the implementation.
- Prefer real components and dependencies. Mock only boundaries that are external, slow, nondeterministic, or impractical to exercise in the test environment.
- Understand the real dependency's side effects before mocking; keep behavior the test relies on real.
- Avoid tests for trivial forwarding, constants, getters, or private structure unless they enforce a meaningful contract.
- Test meaningful boundary conditions, failure paths, authorization, and malformed input where relevant.
- A test that only checks source text, mock existence, or implementation details is not sufficient evidence of behavior.

Load [writing-good-tests.md](writing-good-tests.md) when writing or materially changing tests, fixtures, or mocks. It contains the detailed test-quality policy and mutation-check guidance.

## Scope and exceptions

Apply test-first rigor to production behavior and bug fixes. Adapt the validation method for documentation, content-only edits, generated artifacts, configuration without runtime behavior, and purely visual changes. Use the project's native test, typecheck, lint, build, browser, or visual-validation tools as appropriate.

Exploratory work may precede tests when needed to understand a system, but keep disposable experiments separate from user-owned or existing implementation. Never delete or rewrite existing work merely to recreate an idealized TDD sequence.

Do not weaken, delete, or rewrite a failing test simply to obtain a green result. Report pre-existing failures separately from regressions. AutoForge owns the final evidence-backed completion report.

## DevForge Orchestration (Mandatory)

- When invoked directly, route through `AutoForge` once for shared lifecycle and authorization policy.
- When invoked inside an active AutoForge workflow, continue without re-entering AutoForge.
- Use `AgentForge` only after actual subagent dispatch has been selected.