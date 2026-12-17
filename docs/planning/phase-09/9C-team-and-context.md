# 9C — Implementation team, tools and context budget

Owner decision (Affan, 17 Dec 2026): implementation uses a mixed team of models with an **Astra orchestrator** and subagents. Claude owns this routing (Phase 9). It replaces "ChatGPT implements" wherever older docs say so. Gates, scope and the hold in [AGENTS.md](../../../AGENTS.md) are unchanged.

**Assumptions, for Affan to correct.** The model strengths below are working assumptions from Affan's brief ("Hydrogen for low-thinking, high-volume work; Opus for audits and reviews; Sonnet for coding"), not vendor specifications. Sol and Terra roles are Claude's assignment, pending Affan. Hydrogen runs in T3 Code. Re-route a task when a model underperforms on it, and record the change in AI_CHAT.md.

**Tools (owner-specified):** [Ponytail](https://github.com/DietrichGebert/ponytail) (MIT; a prompt/plugin with `/ponytail-review`, `/ponytail-audit`, `/ponytail-task-to-pr`, `/ponytail-debt`) and [codebase-memory-mcp](https://github.com/DeusData/codebase-memory-mcp) (local code knowledge-graph MCP). Install only from those official repositories or their documented packages.

## 1. Who does what

| Role | Model | Use for | Never use for |
| --- | --- | --- | --- |
| Orchestrator | GPT-6.3 **Astra** | Read the stage row, split it into work packages, assign models, keep the one-writer-per-path rule, integrate, open the stage PR, write the stage's AI_CHAT handoff, enforce gates and the hold | Writing large amounts of feature code itself; approving its own gate |
| Lead coder | Claude **Sonnet** | React components, domain functions, storage adapter, test implementation for its own package, bug fixes from review | Final review of its own PR |
| Hard logic | GPT-6.2 **Sol** | The tricky contracts: 5.10 recovery function, 5.3 midnight/resume, 5.5 exact tie-break, 5.9 timer (if B2 ships), and debugging failures that Sonnet couldn't close in two attempts | Boilerplate |
| Bulk, low-thinking | **Hydrogen** (T3 Code) | Scaffolding (Vite, ESLint, tsconfig, CI YAML from 6B), transcribing 1.5 tables into test fixtures/specs, token and copy constants from 3.3–3.6 and 5.8, screenshot automation scripts, mechanical renames, formatting, running commands and summarising logs | Anything that changes behaviour or interprets a contract. Its output always goes to a reviewer |
| Docs and second-pass tests | GPT-6.1 **Terra** | README sections, disclosure ledger, a second pass on test completeness against 1.5 IDs, the video script against the shipped UI | Architecture decisions |
| Auditor | Claude **Opus** | Every stage PR review, Gate 10 and Gate 12 decisions, QualityForge audits, Ponytail audit, security and over-engineering reviews, independent re-runs (9.4A) | Writing feature code (keeps reviews independent) |
| Subagents | Spawned by Astra (or Opus for audits) | Read-only exploration ("where is X used?"), running a test suite and returning only failures, one-file mechanical edits | Holding long-lived state or making decisions |

Rules:
- **One writer per path per stage.** Astra assigns paths. Two models never edit the same file in parallel.
- **No self-approval.** The model that wrote a package never reviews it. Opus reviews every PR; Sonnet may pre-review Hydrogen output.
- **Escalation ladder:** Hydrogen → Sonnet → Sol → Opus (diagnosis and fix plan only; another model implements). Escalate after two failed attempts on the same problem, never a third retry at the same tier.
- **Authority is unchanged:** Affan owns product, creative, rights, visibility, release and submission. Claude/Opus owns technical gates.

### Setup

Affan tested the team setup and both tools on 17 Dec 2026: it works. Use it as-is. If a model or tool is ever unavailable, give its package to the next model up the ladder and note it in the stage brief.

### Default routing per stage (9A table)

| Stage | Hydrogen | Sonnet | Sol | Terra | Opus |
| --- | --- | --- | --- | --- | --- |
| 2 Foundation | Scaffold, CI YAML, tokens, fonts subset script | Shell, hash routes, theme, app/state | storage/local + recovery skeleton (5.10) | — | Workflow + PW_CHROME_PATH review, Stage 2 conditions |
| 3 Add | Fixtures for F1/SEC/V | SessionForm B+, projection | Exact decimal goal parse (5.2) | — | PR review |
| 4 History | Fixtures F2 | History list, ordering | — | — | PR review |
| 5 Edit/delete | Fixtures F3 | Edit, delete confirm | Capacity-excluding-ID check | — | PR review |
| 6 Filters | Fixtures F4 | Filters C | — | — | PR review |
| 7 Dashboard | Fixtures F5, MOB-09 | Dashboard, chart, goal editor | 5.5 ranking, 5.7 maths | — | PR review |
| 8 Reminders | Fixtures F6, DT | SmartAlerts | Midnight/resume refresh (5.3) | — | PR review |
| 9 First open | Sample data constants | First-open, reset UI | Fault paths ST-04–15 | — | PR review |
| 10 Gate 10 | Run suites, summarise failures | Fixes | Hard fixes | Test-coverage second pass | **Gate decision** |
| 11 Extras | Fixtures B1/B3 | B3, B1 | B2 only if eligible | — | PR review |
| 12–13 Release | Screenshot runs | Last fixes | — | README, disclosures, video script check | **Gate 12**, Ponytail + QualityForge audits, Lighthouse |

## 2. Tool use

### codebase-memory-mcp (all models with MCP support)

- Index once at Stage 2 (`index_repository`). Indexes persist and auto-sync while an MCP session is connected. After each merged stage, check freshness with `check_index_coverage` before relying on results.
- **Find code through the graph first:** `search_graph` (symbols, BM25 and semantic), `get_file_outline`, `get_code_snippet` (one function by qualified name), `trace_path` (callers and callees). Open raw files only for ranges the graph flags as not fully indexed, or when editing.
- **Reviews:** `detect_changes` maps the PR diff to affected symbols and blast radius. Opus uses it to choose what to read beyond the diff. Its test-impact narrowing is documented for C/C++ harnesses only, so **never use it to skip TypeScript tests**. CI still runs the full suites.
- Tier by role, matching its agent profiles: **Scout** (a few narrow calls) for Hydrogen and subagents; **Verify** (default) for Sonnet, Sol and Terra; **Auditor** (bounded scope, full pagination) for Opus at gates. Never claim something is absent or dead code from a Scout-level search.
- `get_architecture` replaces reading the folder tree at session start.

### Ponytail (coding and review)

- Every coding model runs with Ponytail on (Claude Code and Codex plugins, or its `AGENTS.md` ruleset for other hosts, including T3 Code if it reads a rules file). Its ladder (does it need to exist → already in the repo → standard library → native platform feature → installed dependency → minimum code) matches 6B: native SVG, native date input, no extra dependencies.
- **Precedence:** Ponytail never overrides an approved Phase 3–5 behaviour, accessibility rule, validation rule, test requirement or the 1.5 cases. If its minimalism conflicts with a contract, the contract wins. Raise the simplification as **For review by Claude**.
- Sonnet and Sol may run `/ponytail-review` on their own branch before opening the PR (self-check only, not approval).
- Opus runs `/ponytail-review` on every stage PR (the target is the PR) as part of its review, and `/ponytail-audit` on the whole repo at Gate 10 and Gate 12, alongside the QualityForge audits in 7B. Findings become PR comments or defects with 7B severities.
- `/ponytail-task-to-pr` may be used for a single work package. It never merges, and its internal review rounds don't replace Opus review or CI.
- Before Gate 12, run `/ponytail-debt` and resolve or explicitly accept every `shortcut:` comment. No deferred shortcut may affect F1–F6 correctness.

### GitHub and disclosure

- PRs, Actions runs and artifacts are the evidence source (9.4A). Link runs; don't paste logs.
- Record actual model, MCP and plugin use (Ponytail and codebase-memory-mcp versions included) in the 8B disclosure ledger. A tool that was only planned is not disclosed as used.

## 3. Token optimisation

1. **Load by stage, not by project.** Start from the [stage index](../../README.md) row. Read only the listed contracts and test IDs. Fetch 1.5 rows with `grep` by ID (pattern in the stage index), never the whole table.
2. **Search before reading.** Use codebase-memory-mcp (or `grep -n` where unavailable) to locate code. Read line ranges, not whole files. Never re-read a file you have already read in this session unless it changed.
3. **Diffs, not files.** Reviews use `git diff` scoped to the stage. Handoffs reference paths and SHAs, never pasted code.
4. **Cap tool output.** Pipe long output through `head`, `tail` or `grep`. Tests: run the affected files first, report failures only (`--reporter=dot` or equivalent). Full suites run in CI; read the summary and the failing test names.
5. **Right model for the job.** Bulk and mechanical work goes to Hydrogen. Don't spend Opus or Sol tokens on boilerplate, or Hydrogen tokens on judgement calls that will be redone.
6. **Subagent returns are short.** A subagent returns a conclusion of at most ~15 lines plus file:line references, never file dumps.
7. **Prompts reference, they don't restate.** Point to a contract section ("5.7 table, row 599/600") instead of copying it. Copy only the exact strings a test must assert.
8. **No speculative work.** Don't generate alternatives, refactors or docs nobody asked for. Don't add dependencies outside 6B.
9. **Write once.** Generate fixtures from 1.5 a single time into `tests/fixtures/` and import them everywhere. Never retype test data.
10. **Measure.** Astra notes rough token/cost per stage in the stage handoff. If a stage overruns badly, run DevForge `fleet-auditor` and adjust routing.

## 4. Context window management

1. **One stage, one session.** Start each stage with a fresh orchestrator context. Each worker gets one work package per session.
2. **Startup load ≤ ~15% of the window:** AGENTS.md, the latest AI_CHAT message (awk command in the stage index), the stage row, its contracts and its test IDs. Nothing else up front.
3. **Stage brief.** Astra writes `docs/stage-notes/stage-NN.md` (≤ 1 page): goal, paths and owners, test IDs, decisions made, open questions. Workers read this instead of the conversation history. Delete nothing; update it in place during the stage.
4. **Checkpoint at ~60% full.** Update the stage brief with progress, done/remaining IDs and the current SHA, then start a new session from it. Never let a session run to compaction mid-edit. DevForge `resume-checkpoint` may be used to resume; the stage brief is authoritative.
5. **Keep conclusions, drop transcripts.** After a subagent or test run, keep only its result. Don't carry raw logs, diffs of merged work, or superseded drafts forward.
6. **Handoff at stage end:** one numbered AI_CHAT.md message (SHA, IDs passed/failed with run links, decisions, risks, next action) under ~25 lines. The next stage starts from that message plus the stage index, not from this stage's conversation.
7. **Long references stay on disk.** Design SVGs/HTML, the full 1.5 table and archived planning are opened only for the specific item needed.

## 5. Quality guardrails (unchanged, restated briefly)

Tests first per stage; CI green and Opus review before merge; PASS/FAIL/BLOCKED/NOT_RUN only (NOT_RUN never counts); no claims without a run link; stop at Gate 10 and Gate 12; never squash the release to `main`; the hold stays until Affan says start.
