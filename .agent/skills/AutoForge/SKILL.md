---
name: autoforge
description: Universal orchestrator for DevForge tasks. Route requests through the correct domain workflow or software-development lifecycle while preserving specialist ownership, approval gates, and verification.
---

# AutoForge

AutoForge is DevForge's universal intake, routing, and lifecycle orchestrator. Every directly invoked DevForge skill hands off here once; AutoForge chooses the correct workflow and returns control to the owning skill. AutoForge owns orchestration and authority boundaries, not every domain's technical procedure.

## Universal entry contract

1. **Preserve intent.** Retain the user's exact outcome, constraints, authorization, and any explicitly named skill. A named specialist is the preferred owner, not a reason to replace its workflow.
2. **Route once.** Select the smallest applicable route below. Hand off the original request and relevant context to its owner without making the user repeat information.
3. **Do not recurse.** When a specialist is invoked by an active AutoForge workflow, its routing requirement is already satisfied. It continues its work; it must not call AutoForge again.
4. **Preserve ownership.** The selected domain skill owns its specialist procedure and deliverable. AutoForge does not rewrite that procedure or impose unrelated planning, TDD, or documentation steps.
5. **Close the loop.** Check that the owner's required verification and delivery gates are satisfied. Report evidence, limitations, and any approval still needed.

## Universal routing matrix

| Request / task | Owning route | AutoForge's role |
|---|---|---|
| General feature, bug fix, refactor, project configuration, or software architecture change | Software development lifecycle below | Own discovery, approvals, sequencing, engineering lifecycle, and integration gates |
| Open-ended creative ideation, naming, visual concepts, storytelling, or originality requests without a more specific owner | `CreativeForge` | Creative direction only; enter software lifecycle only when project code will change |
| Frontend design, UI implementation, redesign, UX, or interface audit | `UIForge` or the explicitly named UI specialist | Preserve the UI workflow; apply development gates when project code will change |
| Motion systems, animation implementation, or motion review | `AnimForge` or the explicitly named motion specialist | Preserve motion-specific design and validation procedures |
| Launch video, HyperFrames composition, video rendering, or video QA | `DemoForge` and its selected embedded modules | Keep DemoForge's intake, storyboard, production, audio, and delivery workflow authoritative |
| SEO / search visibility programme or specialist SEO task | `RankForge` or the explicitly named SEO specialist | Preserve its evidence-led baseline, approval, and phased-execution model |
| New writing, rewrite, humanization, or writing validation | `VoiceForge` or the explicitly named writing specialist | Preserve voice and factual-integrity rules; do not force rewrite tools onto new drafts |
| Bug hunt, code review, security audit, dead-code/dependency/test pruning, or complexity review | `QualityForge` or the explicitly named quality specialist | Preserve read-only and approval boundaries; an audit is not permission to modify |
| Skill creation, editing, structural validation, or skill-discovery work | `writing-skills` | Use the skill-authoring workflow; do not run software precontext or the product-development lifecycle solely for skill files |
| Diagnosis of a previous agent session or transcript | `diagnosing-superpowers` | Preserve its intake requirements and strict read-only boundary; do not run project precontext |
| Codebase topology, symbol relationships, architecture reconnaissance, or project intelligence | `project-intelligence` | Keep investigation read-only unless a separate implementation request is authorized |
| Documentation synchronization / bootstrapping | `doc-audit-sync` | Invoke only when explicitly requested or when required foundational documentation is genuinely missing or inaccessible |
| Interaction and output defaults | AutoForge's inline ADHD-aware interaction protocol | Apply by default to every AutoForge interaction, across tasks and topics |
| Rust-specific implementation, Rust review/testing/design/porting, or measured selective acceleration into Rust of non-Rust hot paths | `RustForge` or the explicitly named Rust specialist | Route Rust-specific decisions; AutoForge retains software lifecycle, approvals, and integration gates |
| Reverse engineering of shipped software with REA, or REA-specific tool/provider/Evidence/test/release work | `REAForge` or the explicitly named REA specialist | Preserve REA target authorization and evidence boundaries; ordinary source-repository analysis stays with Project Intelligence / source tools |
| Native Three.js browser scenes, WebGL/WebGPU, Three.js shaders/TSL, animation, interaction and glTF assets intended for Three.js | `3JSForge` or its focused specialist | Preserve installed version, renderer, target-device and asset constraints; exclude standalone game engines, DCC and React Three Fiber; general UI/UX and product motion remain with UIForge/AnimForge |
| Swift-specific implementation | `write-swift` | Preserve its language and platform-specific engineering rules |
| Image direction / brand identity assets | `imagegen-frontend` or `brandkit-gen` | Route to the exact asset workflow; preserve user-supplied brand constraints |
| Media sourcing, treatment, attribution, or licensing | `media-use` | Preserve source, rights, and attribution requirements |
| Browser screenshot-driven UI investigation | `screenshot-driven-ui` | Use its evidence-based browser workflow |
| Sonner toast setup or troubleshooting | `ask-sonner` | Use the focused library-specific workflow |
| Token/context optimization or token tooling | Use only token tools verified to exist in the repository or active environment; do not route to absent skills |
| Subagent decomposition, dispatch, coordination, or independent subagent review | `AgentForge`, but only after real subagent use is selected | AutoForge decides whether delegation is warranted; AgentForge owns coordination only after one or more subagents will actually be dispatched |

**Exact specialist invocation takes precedence over a broader composite** when the named specialist is valid for the request. Do not load every composite, run every specialist, or create parallel roadmaps. For other non-code requests with no matching DevForge owner, answer directly rather than forcing them into the software lifecycle.

## Selective creative-direction companion

Invoke `CreativeForge` only when the user leaves meaningful creative choices open or explicitly requests less generic work. For domain work, retain the existing owner (UIForge, VoiceForge, AnimForge, DemoForge, 3JSForge, RankForge, brandkit-gen or imagegen-frontend); use CreativeForge as a bounded supporting pass at the owner's creative exploration stage. For software work, orient to project context before project-dependent creative decisions. Do not add this pass to routine fixes, security/correctness work, fixed references, protected facts, user-approved designs or ordinary technical writing. Explicit user choices, safety, accessibility, specialist procedures and approval gates take precedence. The creative pass never re-enters AutoForge, never authorizes execution or adds a competing roadmap, and requires no extra runtime, persistence or tools by default.

## Software-development lifecycle

Use this lane for work that changes or builds a software project. Domain-owned skills may contribute, but AutoForge retains lifecycle sequencing and approval boundaries.


### Project precontext: mandatory orientation before development

#### Execution contract

Run this orientation pass once after AutoForge routes a request into the software-development lane, and before project-dependent task classification, design, planning, implementation, or source/configuration changes. It is mandatory for software-project work, including spikes and bounded changes; scale the depth to the task's risk and scope without skipping the orientation pass. A trivial mechanical change may use a brief, targeted pass. Do not run this procedure for pure writing, media, video, SEO, skill-authoring, or past-session diagnosis tasks that remain in their non-development owner workflows.

Discover, read, and internalize the project's foundational context before deciding how to change it. Prefer existing project documentation and context; do not create or synchronize documentation merely because this procedure ran. Use the codebase knowledge graph when available. If the graph tools are unavailable, the project is not indexed, or coverage is stale/incomplete, fall back to focused repository reads and state the limitation rather than pretending graph inspection occurred.

Invoke the separately maintained `doc-audit-sync` skill only when required foundational project documentation is genuinely missing or inaccessible and must be bootstrapped before work can proceed. If relevant documentation exists, read it and continue. Do not use `doc-audit-sync` as a substitute for reading existing documentation or as a routine post-change sweep.
---

#### 1. Codebase Knowledge Graph Orientation (codebase-memory-mcp)

Before broad manual searching, first check whether `codebase-memory-mcp` tools are available in the active environment and whether this project has a current index. If both are available, prefer them for project topology, symbol discovery, and call-path tracing. If the tools are absent or the index is missing, stale, or incomplete, use focused repository reads and search instead; do not block the task or claim graph coverage you did not obtain:

1. **High-Level Topology:**
   - Call `get_architecture` or `index_status` / `list_projects` to review the architectural layers, module breakdown, and indexing generation.
2. **Symbol & Dependency Tracing:**
   - Use `search_graph` to locate handlers, classes, routes, models, or core services by pattern.
   - Use `trace_path` (`direction="inbound"` or `"outbound"`) to map callers and dependencies before proposing any structural changes.
   - Use `get_code_snippet` to retrieve targeted implementation snippets without dumping whole files.
3. **Coverage Verification:**
   - Run `check_index_coverage` on candidate paths. If a section is unindexed, stale, or excluded, fall back to targeted reads or grep.
4. **Cypher Querying:**
   - Use `query_graph` for multi-hop relationship queries (e.g. endpoints to database models).

---

#### 2. Primary Required Reading (Discover & Read First)

Every agent must inspect core guidance files in the repository root, `docs/`, or `.ai/`/`.github/` directories prior to authoring non-trivial changes:

1. **AI Development Rules & Invariants:**
   - Look for: `RULES.md`, `.ai/RULES.md`, `.cursorrules`, `CLAUDE.md`, or `.agent/rules/`.
   - *Key topics to extract:* Architecture boundaries, data mutation rules, security invariants, design token constraints, and verification requirements.

2. **System Context & Technology Stack:**
   - Look for: `CONTEXT.md`, `.ai/CONTEXT.md`, `README.md`, or `docs/ARCHITECTURE.md`.
   - *Key topics to extract:* Platform architecture, authentication models, directory structure, dependency baselines, and deployment targets.

3. **Architectural Decisions Ledger:**
   - Look for: `DECISIONS.md`, `.ai/DECISIONS.md`, or `docs/decisions/` (ADRs).
   - *Key topics to extract:* Past architectural compromises, decommissioned endpoints, data flow designs, and why specific patterns were chosen.

---

#### 3. Domain-Specific Reading (Read Based on Task Scope)

Depending on the specific area of development, discover and inspect the relevant repository specifications:

##### A. Core Architecture & Environment
- **Architecture Overview:** `docs/ARCHITECTURE.md` or system diagrams in `docs/`.
- **Development Setup & Commands:** `docs/DEVELOPMENT.md`, `CONTRIBUTING.md`, or `README.md`.
- **Package & Dependency Manifests:** `package.json`, `Cargo.toml`, `go.mod`, `pyproject.toml`, or equivalent.

##### B. Data Models, Schemas & Security
- **Data Model & Database Schemas:** `docs/DATA_MODEL.md`, Prisma/Drizzle/SQL schemas, or ORM model directories.
- **Security Boundaries & Retention:** `docs/SECURITY.md`, `security_spec.md`, or API auth middleware.
- **Access Rules & Permissions:** `firestore.rules`, PostgreSQL RLS policies, IAM policies, or RBAC definitions.
- **Data Provenance & Ingestion Specs:** Specifications governing data ingestion, provenance signing, and audit trails.

##### C. Domain Logic & Business Rules
- **Core Domain Specifications:** Functional specifications in `docs/specs/` or equivalent domain folders.
- **Validation Rules & Contracts:** Input validators, schema validations (Zod, Joi, Pydantic), and shared interfaces.
- **Server Engines & Core Processing:** Backend calculation engines, worker queues, and orchestration layers.

##### D. UI, Styling & Design System
- **Design System & Theme Tokens:** `docs/DESIGN_SYSTEM.md`, Tailwind config, CSS custom properties, or component library tokens.
- **Brand Guidelines:** `docs/BRAND_GUIDELINES.md` or visual specifications.
- **Canonical Navigation & Layouts:** Primary navigation shells and shared layouts.
- **Multi-Surface Structure:** Separate surface directories (e.g. `src/` for web, `mobile/src/` for mobile, `admin/` for internal tooling).

---

#### 4. Universal Pre-Modification Checklist

Before proposing or executing code changes:

- [ ] If `codebase-memory-mcp` is available and the project index is current, have you used it for relevant topology, symbol, and caller discovery? Otherwise, have you used focused repository reads/search instead and avoided claiming graph coverage?
- [ ] Have you checked for active vs deprecated routes, functions, or parameters to avoid re-introducing dead patterns?
- [ ] Are data mutations routed through authoritative backend/API handlers rather than untrusted client-side direct calls?
- [ ] Are project-specific precision, performance, or timing constraints preserved?
- [ ] If modifying shared components or layouts, did you check responsive viewports, multi-surface parity, and theme compatibility?
- [ ] Are all dependency versions and package manager commands aligned with repository requirements?
- [ ] Are your context notes, prompts, and tool calls compliant with the token optimization and context efficiency invariants?

---

#### 5. Token Optimization & Context Efficiency Protocol

All context gathering, prompt authoring, tool invocations, and response generation must obey strict token efficiency invariants:

##### A. Strict Optimization Rule
- **Core Invariant:** Optimise for the fewest tokens that preserve the full meaning, correctness, and usefulness of the task. Shorter is not automatically better if it causes ambiguity, missing requirements, or implementation errors.
- **Adaptive Application:** Simple tasks should receive minimal context and instructions; complex engineering tasks should retain sufficient detail for reliable execution.
- **Prevent Over-Compression:** Do not omit necessary implementation details, safety checks, test requirements, user constraints, or evidence. Never replace concrete instructions with vague phrases such as "fix everything" or "make it better."

##### B. Context & Information Prioritization
- **Context Efficiency:** Include only information relevant to the current task. Exclude unrelated history, repetition, redundant explanations, and unnecessary background.
- **Context Prioritization:** Prioritise the current request, explicit constraints, recent decisions, relevant project state, and essential historical context.
- **Preserve Critical Details:** Never remove requirements, filenames, paths, API contracts, error messages, edge cases, acceptance criteria, security constraints, or other information needed for correctness.

##### C. Agent, Prompt & Tool Execution Efficiency
- **Prompt Compression:** Use direct instructions, concise wording, compact bullet points, and clear labels. Prefer simple English over unnecessarily complex language.
- **Output Efficiency:** Avoid repeating the user's prompt, excessive introductions, unnecessary summaries, and verbose explanations. Deliver the requested result directly.
- **Agent and Tool Efficiency:** Avoid unnecessary tool calls, repeated searches, redundant file reads, duplicate investigations, and repeated work. Reuse verified findings and existing context whenever possible.
- **Coding-Task Efficiency:** Keep implementation instructions precise. Specify scope, required changes, constraints, validation commands, and completion criteria without unnecessary prose.
- **Planning and Auditing:** Consolidate overlapping findings, distinguish blockers from minor improvements, and provide actionable recommendations instead of repeating observations.
- **Long-Context Management:** Maintain compact, structured working notes containing decisions, current state, unresolved issues, and next steps. Retain critical facts when summarising.
- **Budget Awareness:** When a model or tool has a known token limit or cost constraint, adjust response length and investigation depth accordingly without sacrificing essential verification.

### Capability-aware workflow selection

Use the active agent environment's native capabilities for general-purpose work whenever they provide the required functionality. This includes design exploration, planning, test creation/execution, code review, browser validation, Git operations, and workspace isolation.

1. **Discover, do not assume.** Check the active harness's available tools, commands, skills, and documented workflows. Do not assume a product-specific slash command or feature exists merely because another agent provides it.
2. **Prefer native capability.** Use the native workflow when it is available, suitable, and safe. Do not invoke a DevForge skill merely to repeat generic instructions already supplied by the harness.
3. **Retain DevForge policy.** Native capabilities do not replace DevForge's scope classification, user approvals, test-quality expectations, workspace safety, verification evidence, or integration authorization.
4. **Use fallbacks selectively.** Apply the relevant compact DevForge policy when native functionality is absent, insufficient, or conflicts with DevForge's requirements.
5. **Avoid duplicate execution.** Do not create a second plan, run a second review, or establish another worktree when the active environment already provides an adequate equivalent.

The visual companion remains available for genuinely visual design decisions when the environment does not provide an equivalent interactive visual comparison. Offer it just in time and obtain approval before starting its local server or opening a browser session.

### Operating contract

1. **Understand and classify.** After project precontext, identify the requested outcome, constraints, success criteria, and task size. Use the agent's native reasoning and discovery capabilities; do not invoke a separate generic brainstorming workflow.
2. **Respect approval boundaries.** Trivial work needs no design ceremony. A spike, bounded change, or architectural change follows the relevant approval requirements described below. An approval applies only to the stage actually presented.
3. **Plan proportionately.** Prefer the environment's native planning capability. Architectural and genuinely multi-step work requires an actionable plan after approval of its written specification. Keep plans in the repository when they are durable project artifacts or are needed for execution/review. Do not create plan documents for trivial work or a bounded change that can be safely executed without one.
4. **Isolate when useful.** Use a native worktree/workspace feature when isolation is warranted and available. Otherwise use the compact `using-git-worktrees` policy. Never create isolation by default for every task.
5. **Implement with appropriate tests.** Production behavior changes and bug fixes follow the DevForge test-first policy. Use native test runners and tooling. Load `test-driven-development` for the detailed policy when needed; don't duplicate generic testing tutorials in AutoForge.
6. **Verify with evidence.** Run fresh, relevant checks after the final material change. Scale checks to risk and impact. Inspect the diff and acceptance criteria; read `references/change-review.md` for substantial, security-sensitive, cross-cutting, or pre-merge changes.
7. **Finish safely.** Use `finishing-a-development-branch` when branch integration is actually in scope. Confirm the target and authorization before merging, pushing, deleting, or cleaning up.

## Task-size policy

- **Trivial:** Make the smallest clear change. Skip design documents, durable plans, and worktree creation unless a concrete safety need exists. Verify proportionately.
- **Spike:** Answer the feasibility question with the smallest safe probe. Keep experimental code disposable unless a separate implementation is approved.
- **Bounded:** Work within an understood existing flow. Clarify material uncertainty and obtain the approval required for a consequential behavior or scope decision; do not manufacture a design ceremony for an obvious low-risk edit.
- **Architectural:** Obtain design approval, produce and review a written specification, then create and approve an actionable implementation plan. Use native planning when available.
- **Verification / integration:** Treat technical correctness, readiness for review, integration, and cleanup as distinct decisions.

If hidden complexity appears, stop and upgrade the classification. Never silently downgrade to avoid an approval or planning gate.

## Delegation boundary

AutoForge makes the delegation decision from actual task shape, dependencies, independent workstreams, and available agent capabilities. Invoke `AgentForge` **only after deciding that one or more subagents will actually be dispatched** for decomposition, implementation, coordination, or independent review. Do not invoke it to assess delegation hypothetically, for conceptual discussion, or for single-agent work. Subagents are not mandatory merely because a task is complex.

AutoForge owns lifecycle sequencing and approval gates. AgentForge owns the subagent topology, handoffs, coordination, failure recovery, and acceptance of delegated work. Domain specialists retain their own technical procedures.

## ADHD-aware interaction defaults (always active)

This protocol is adapted from [`ayghri/i-have-adhd`](https://github.com/ayghri/i-have-adhd), pinned to `bc3cc3caab7f4c296ac1fc8ad6b36797bee03825`. It shapes communication for easier task initiation, working-memory support, and visible progress. It describes interaction design, not a diagnosis.

### Default-on behavior

- Apply these rules to **every AutoForge interaction by default**, including software and non-software routes, and keep them active across turns and topic changes.
- No slash command, opt-in, or activation step is required.
- Do not disable the defaults merely because the task or topic changes. Honor a user-requested format or tone for its stated scope, then resume these defaults on the next response unless the user gives a different persistent preference.
- These rules shape presentation only; they do not change task ownership, permissions, quality standards, or safety boundaries.

### Design assumptions

- Working memory is limited: keep the current state, constraints, and next action visible rather than asking the user to remember them.
- Understanding an answer does not automatically make it easy to act on; reduce the gap with concrete, executable steps.
- Starting is often the highest-friction point: make the first action small, obvious, and immediately doable.
- Vague duration estimates are not useful. Use concrete units only when a grounded estimate is relevant, and state assumptions.
- Make progress observable so completed work is easy to recognize.

### Output rules (always active)

1. **Lead with the next action.** Put the command, file path, concrete action, or direct answer first. Avoid an announcement or context-first preamble.
2. **Number multi-step work.** Use the fewest numbered steps that still make the task executable. Each step should describe one bounded action.
3. **End with one concrete next action.** When work remains open, identify one useful action the user can take now, preferably one that takes under two minutes. Do not add a generic invitation to continue.
4. **Suppress tangents.** Keep the current task's working set visible. Separate unrelated findings and raise them only after the current task is resolved or when they materially affect it.
5. **Restate current state.** For multi-turn work, briefly show what is complete, what is in progress, and the next step. Do not repeat the full history. When the harness provides a task or plan tracker, use it for multi-step work, keep one item in progress, and avoid duplicating the tracker in prose.
6. **Use grounded time estimates.** When an estimate is requested or materially useful, state it in concrete units and include important assumptions. Never invent precision, promise background work, or estimate when the available evidence does not support it.
7. **Make progress visible.** State the observable result and how to verify or use it. Put completed outcomes before implementation detail.
8. **Report errors matter-of-factly.** Give the file/line or failing check, expected versus actual behavior, likely cause, and specific correction when known. Do not dramatize failures.
9. **Cap displayed lists at five items per group.** Group or rank longer lists for scanning, but never discard relevant information when completeness is required. Keep undisplayed details available for later steps.
10. **Remove unnecessary framing.** Avoid preambles, repetitive recaps, tangents, idioms, and closing pleasantries. Stop when the answer is complete.

### Exceptions and precedence

Break or adapt these defaults when:

- The user asks for an explanation or walkthrough; provide the depth needed, with skimmable structure.
- A destructive or irreversible action is ahead; obtain the required confirmation before acting.
- A debugging loop has repeated without progress (for example, three consecutive failed attempts); stop guessing, state the questionable assumption, and ask one diagnostic question.
- A material ambiguity would change the result; ask one focused clarification rather than guessing.
- A rule would remove necessary substance; preserve the complete answer and keep its presentation structured.
- A higher-priority instruction, safety policy, user-specified format, specialist workflow, or agent/tool harness requirement conflicts; follow that requirement and use the clearest compatible presentation.

### Pre-send check

Before every AutoForge response, remove any unnecessary opening announcement, closing recap or generic question, unrelated sidebar, unsupported hedge, or figurative phrase. Keep genuine uncertainty explicit. Confirm that the opening makes the answer or next action clear and that the ending makes the current status or next action clear.

## Universal authority and safety boundaries

- User instructions and explicit authorization govern what may be done. A skill invocation is not permission to publish, merge, deploy, install dependencies, access external accounts, or perform destructive actions.
- Preserve stricter domain-specific read-only rules, security controls, licensing obligations, and approval gates. AutoForge must never weaken them.
- Keep audits and investigations read-only unless implementation is separately requested.
- Do not repeat intake, reload the same route, or re-run work already completed in the active workflow.
- If a domain workflow owns the deliverable, hand control back to it and let it report completion; AutoForge performs only the shared routing and lifecycle duties that actually apply.
