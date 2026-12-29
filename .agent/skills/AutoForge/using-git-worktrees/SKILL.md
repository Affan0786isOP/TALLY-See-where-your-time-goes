---
name: using-git-worktrees
description: DevForge workspace-isolation policy; prefer native worktree features and use Git worktrees only when needed.
---

# Workspace Isolation and Git Worktrees

## Decision

Isolation is useful when work is long-running, risky, parallel, plan-driven, or likely to conflict with existing user changes. It is not mandatory for every task.

1. Inspect the current workspace and repository state before creating anything.
2. Detect whether the environment already placed the task in an isolated workspace. Do not create nested worktrees.
3. Prefer a native worktree or workspace-isolation feature when the active harness provides one.
4. Use Git worktrees only when native isolation is unavailable or unsuitable.
5. Work in place when the task is small and isolation provides no material benefit, or when the user declines isolation.

Do not assume a native command, slash command, or tool exists. Check the active environment's actual capabilities.

## Preflight

Inspect the repository root, current branch, starting commit, worktree state, and all tracked, untracked, and ignored changes before switching directories or creating another workspace.

For Git-based detection, distinguish a linked worktree from a submodule. A differing Git directory alone is not sufficient: check whether the current repository belongs to a superproject before classifying it as a worktree.

If already isolated, reuse the current workspace. Report its path and branch (or detached-HEAD state) and do not create another one.

Before creating isolation, check for a user-declared preference. Ask for consent when creating a new workspace would change the user's workspace layout and no preference has been given.

## Native-first creation and Git fallback

When using a native capability, let the harness manage its workspace placement, branch association, and lifecycle. Do not create a parallel manual worktree behind its back. Pass the agreed base revision if the tool accepts one. Run setup and subsequent work in the returned workspace path. Verify it contains the agreed base commit. If the workspace is behind, fast-forward only with `git merge --ff-only` once the base and workspace ownership are confirmed. If it diverged or the fast-forward fails, preserve it and clarify the intended base before proceeding.

For a Git fallback:

- Use the project's declared worktree location when present; otherwise prefer an existing `.worktrees/` or `worktrees/` directory, then a project-appropriate external location.
- Verify that the exact project-local directory selected for use is ignored by Git with its trailing slash, for example `git check-ignore -q -- .worktrees/`. For an external directory, this check does not apply.
- If the selected project-local directory is not ignored, do not modify `.gitignore` or commit that change automatically. Ask for authorization or choose a safe external location.
- Use a collision-safe worktree path and branch name. Confirm the intended base branch; do not assume it is `main`.
- Create the worktree from the correct base and verify the resulting path, branch, and Git registration. When a plan spans repositories, use matching branch names for its worktrees where permitted and verify the base independently in each repository.

If native or Git isolation fails, do not silently continue in a shared workspace when isolation is important. Explain the blocker and obtain authorization for a safe fallback.

## Project setup and baseline

Read the repository's setup instructions and package-manager/lockfile conventions. Do not run generic dependency installation commands automatically. Install or download dependencies only when required by the project and authorized in the current environment.

Run the project's documented baseline checks when useful. Report existing failures before implementation. Do not attribute pre-existing failures to the new change or hide them; proceeding in the presence of a known failure requires an explicit, informed decision when it affects the task's verification.

## Ownership and cleanup

Record which mechanism created the workspace and which branch/path it owns. A directory name such as `.worktrees/` does not establish ownership.

- Do not remove host-managed or user-created workspaces.
- Do not clean up while a PR or review is active.
- Before removing a Git worktree, inspect all tracked, untracked, and ignored user data in it.
- Never use forced removal or force-delete a branch as routine cleanup.
- Preserve any workspace containing uncommitted or untracked work until the user decides how to handle it.
- Keep branch integration and cleanup decisions under `finishing-a-development-branch`.

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.