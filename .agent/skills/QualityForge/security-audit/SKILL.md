---
name: security-audit
description: Comprehensive security guidance, vulnerability review, and full-stack defense for web applications, APIs, services, CLI tools, libraries, and daemons. Covers end-to-end security posture, architecture lanes, stage gates, threat vectors, authz verification, and deep vulnerability audits.
---

# Security Audit & Defense

Find vulnerabilities that violate a real trust boundary, audit architecture and deployment posture, and provide owners with source evidence, bounded defensive evidence, priority, and the smallest effective fix. This defensive, source-first workflow integrates end-to-end application defense from conception through deployment and incident response.

## Governing Invariants

1. **Audit before you advise. Every time. No exceptions.**
   Never answer a security question from priors. The user's description of their app is often unreliable — inspect the files first. A verified finding beats ten predicted ones.
2. **Never claim an application is completely secure.**
   State specifically which gate passed or which exact check found no defects.
3. **Flag the missing control, not the visible key.**
   Do not flag public/publishable client tokens (e.g. NEXT_PUBLIC_SUPABASE_ANON_KEY, Firebase web config, Stripe/Clerk pk_, Sentry DSN). An exposed public key is only an issue when the backing boundary control (e.g. Row Level Security, storage rules, API validation) is missing.
4. **Order findings by attack chain, not isolated severity.**
   Real-world breaches are chains of compounding weaknesses. Composite risk behaves like the product of exploitabilities.

---

## Operating Modes

- **Guidance & Web App Posture Mode (default).** Inspect the minimum relevant source and load references by question. For architecture or stack choices, use [stage detection](references/stage-detection.md) or [stack and lanes](references/stack-and-lanes.md). For release readiness, use [stage gates](references/gates.md). For hardening and triage, start at [Handling the common asks](references/web-defense-and-hardening.md#handling-the-common-asks). Open only the section that answers the question in each reference, including the applicable stage gate or [false-positive check](references/false-positives.md#the-governing-rule). Expand to related sections when the source shows they affect the finding. Give the owner source-backed findings and an ordered remediation plan.
- **Full Audit Mode.** Use [the six-phase workflow](FULL-AUDIT.md) for an explicitly requested comprehensive defensive source audit or formal report. Confirm the scope and execution limits in its setup before any audit work. If the requested mode is unclear, ask whether the user wants focused guidance or a full audit.

## Platform terminology

This skill is agent-neutral:

- **Parent** is the agent that coordinates the run and owns shared state.
- **Task tool** is the platform's delegation or sub-agent mechanism.
- **`research` agent** is a delegated agent for focused source exploration and factual verification.
- **`general` agent** is a delegated agent for broad investigation and bounded local execution.
- **`subagent_type:`** in a heading names which of these two delegated agent roles runs that work.

Use equivalent platform capabilities while preserving role, write-isolation, prompt, and independence boundaries.

## Universal execution safety

These rules apply in both operating modes. Source inspection is read-only. Use local, source-based assessment by default. When deployment behavior matters, ask for owner-provided evidence and explain the exact check it supports. Run target-controlled builds, tests, processes, browsers, emulators, fuzzers, and fixture processing only inside an OS-enforced sandbox that provides all of these controls:

- no external network; use only an isolated loopback namespace when the check needs local client/server traffic;
- an empty environment populated from an explicit allowlist with safe values, with scratch-local `HOME`, temporary directories, and caches;
- a read-only target and toolchain, with the target-controlled process able to write only inside its assigned `scratch/` directory; and
- explicit low CPU, memory, process, file-size, disk, and wall-clock limits.

The agent, outside the target-controlled process, may make a disposable source copy in an assigned `scratch/` directory when a build must write beside source. In guidance mode, do not retain target-controlled files. In full audit mode, only trusted parent-side code may promote the minimum non-secret result to retained `artifacts/` using the procedure under Write isolation. Never expose a retained output directory (other than the agent's own assigned `scratch/`), another agent's directory, the host home directory, credentials, sockets, or shared services to target code. Do not install dependencies or let builds fetch them. Use only tools and dependencies already available locally. If every control cannot be enforced, do not execute target code: report the missing sandbox capability as a needs-validation blocker and give a safe validation plan.

Use dummy principals, fixtures, and secrets. Do not run live probes, contact external services, or test shared infrastructure, production identities, other users' data, or live control planes. Ownership or target approval alone does not change this workflow's local-only boundary. Do not test availability against a live or shared process, publish artifacts, alter releases, spend paid API quota, or continue beyond the minimum local effect needed to establish a defect. If the decisive fact is outside source or the sandboxed fixture, report it as needing validation.

## Anti-patterns

1. Checklist deviations presented as vulnerabilities.
2. Defense-in-depth advice with no reachable boundary violation.
3. Live or shared-environment testing where bounded local evidence is insufficient.
4. Guessing provider, proxy, browser, identity, or deployment behavior not present in source.
5. Treating intended same-principal authority or self-impact as a cross-boundary result.
6. Reporting a parser or runtime effect stronger than the observed effect.
7. Emitting prose-only hunter results that cannot be deduplicated or verified.
8. Re-reporting carried same-source prior confirmed records or using them as exemplars that anchor the hunt.
9. Assigning severity to `needs_validation` records.
10. Writing the report before independent verification or letting prose and JSON disagree.


---

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.