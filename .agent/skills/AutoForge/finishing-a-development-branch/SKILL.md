---
name: finishing-a-development-branch
description: Use when implementation is ready for review or integration; protects user authorization and workspace state.
---

# Finishing a Development Branch

## Purpose

Coordinate review readiness, integration, and cleanup without assuming that technical completion authorizes publication, merging, deletion, or workspace removal.

## 1. Establish the actual state

Before proposing an action, inspect:

- Current repository root, branch, and whether this is a normal checkout, submodule, native workspace, or linked Git worktree.
- Complete working-tree status, including untracked files, non-regenerable ignored files, and changes that predate the task.
- Intended base branch from the approved plan, branch history, upstream, or repository instructions. Never assume `main`.
- Relevant commit range and full diff, including generated files and cross-cutting effects.
- Fresh verification evidence for the current tree, with exact commands and failures.

If the working tree contains changes not clearly owned by this task, preserve them and distinguish them from the implementation. Do not switch branches, reset, stash, clean, or remove a workspace to make the finish procedure easier.

## 2. Assess readiness

Report one of these states:

- **Ready for review:** relevant checks completed and no known blocking issue; review/integration may still be pending.
- **Blocked:** a relevant check failed, a requirement is unmet, or a material risk remains unresolved.
- **Partially verified:** some checks could not be run; list them and explain why.
- **Ready for integration:** requirements and applicable checks have evidence, the change has been reviewed as required, and the user has authorized the intended integration action.

A pre-existing baseline failure does not automatically require abandoning the branch or prevent presenting a PR option. Identify it explicitly and distinguish it from new failures. Never describe a failing or unverified change as green.

## 3. Present the relevant choices

Use the active platform's native review/integration flow when it provides an equivalent choice interface. Otherwise present only applicable options, clearly distinguishing:

1. Keep the branch/workspace for further work.
2. Push the branch and create/update a PR (publishes work externally).
3. Merge locally into the confirmed base branch.
4. Discard the work (destructive; only on an explicit user request and separate confirmation).

Ask for authorization before each consequential action. Approval to create a PR is not approval to merge it. Approval to merge is not automatically approval to delete the branch or remove a worktree. Do not force the user through a fixed menu when their request already clearly authorizes one specific action.

## 4. Execute only the authorized action

If a commit is authorized, stage and commit only explicit task-owned paths. Inspect the staged diff first.

### Push or create a PR

- Confirm the target remote, branch name, base branch, and PR conventions.
- Inspect remote divergence before pushing. Never force-push to resolve a rejected push unless explicitly authorized.
- Create or update the PR only when authorized. Include any deferred findings in the PR description. Report the URL and the checks/review state accurately.
- Preserve the branch and its workspace while PR feedback is pending.

### Merge locally

- Confirm the base branch and inspect its current local and remote state.
- Do not run `git pull` or merge remote changes automatically. Fetch and inspect remote divergence when required; obtain authorization before incorporating unrelated remote changes.
- Confirm the merge action is explicitly authorized.
- Merge using the repository's established strategy, then verify the merged result with relevant checks.
- If integration fails, stop and preserve the branch and workspace for recovery. Do not clean up a failed merge.

### Keep the branch

Preserve the branch and workspace. State the current branch, worktree path when applicable, verification status, and remaining steps.

### Discard

Discard only after an explicit user request and a separate clear confirmation that identifies the branch, commits, and workspace contents at risk. Inspect all user-owned, untracked, and ignored files first. Never use forced cleanup as a shortcut.

## 5. Cleanup is a separate decision

Before cleanup, establish that the workspace was created by the current workflow or is otherwise explicitly user-authorized for removal. Do not infer ownership from a directory name.

Before removing the worktree, inspect tracked, untracked and ignored files there (for example, `git status --porcelain -uall --ignored`). Git can remove ignored files without warning. Never delete or revert never-committed work, including non-regenerable ignored files, without the user explicitly deciding what to do with the identified files. General cleanup approval is insufficient. If no answer is available, keep the files and workspace.

Remove only the specific owned worktree and branch that the user authorized for cleanup. Preserve host-managed, detached-HEAD, externally managed, and user-created workspaces. If removal is refused because files remain, report those files and ask what to do. Never use `--force` automatically.

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.