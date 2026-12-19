# Contributing to Tally

For standalone releases outside the v1.2 series, use **one version branch, one pull request into `main`, and one tag on the merge commit**. Copy the branch name exactly into both the PR title and the merge commit title. Keep the branch after merging.

## v1.2 release train

The following rules override the standalone base and tag steps below for v1.2.x. Keep the branch, PR title and merge subject identical at both levels. Use merge commits and retain the branches so reviewers can follow each change.

| Source | Target | When |
| --- | --- | --- |
| `v1.2.0-home-and-about` | `v1.2-integration` | After visual review, version preparation and checks |
| `v1.2.1-short-description` and later patches | `v1.2-integration` | Replace the example suffix with actual scope. Start each from the previous verified integration tip. |
| `v1.2-integration` | `main` | Once, after the full series passes review |

1. Keep existing v1.2.0 history. For subsequent patches fetch origin and create the named branch from `origin/v1.2-integration`. Prefix work commits with the exact branch name and a colon. Reserve integration commits for coordination and conflict resolution.
2. Open one PR at a time. Link the change, screenshots, tests and unresolved findings. Update HISTORY.md, CHANGELOG.md, tool disclosures and package versions on the version branch. Keep each candidate marked unreleased until publication.
3. Run the checks below against the proposed merge. Resolve conflicts on the source branch without rewriting history. After each merge verify both parents, the exact subject and local test results for the integrated SHA before branching again. Record the PR, SHA, environment, commands and outcomes in the series PR. GitHub Actions is optional for v1.2.
4. Before the final PR is ready, reconcile any new main commits and repeat all checks, including cross-browser and upgrade checks. Verify the final package, lockfile and changelog agree. List each included version and its evidence. Merge only after review.
5. After verifying main, tag each earlier milestone on its corresponding two-parent integration merge now reachable from main. Tag the last version only on the final main merge. Never move an existing tag or create a floating v1.2 tag. Publish only the final build. If a regression appears, use a reviewed revert PR and rerun checks.

Inspect the series with `git log --first-parent --merges --oneline origin/v1.2-integration` and the complete history with `git log --graph --decorate --oneline --all`.

## Choose the version

Start from the latest release on `main`. Check the [changelog](CHANGELOG.md), tags and open PRs so two changes do not claim the same version.

```sh
git status --short
git fetch origin --prune --tags
git tag --merged origin/main --list 'v*' --sort=-version:refname
git branch -r --list 'origin/v*'
```

Use `MAJOR.MINOR.PATCH`. If several changes ship together, choose the largest applicable increase. These examples each start from `1.0.0` and describe hypothetical changes.

| Change | Next version | Example branch |
| --- | --- | --- |
| Fix existing behavior without breaking compatibility | 1.0.1 | `v1.0.1-fix-goal-rounding` |
| Add a backward-compatible feature | 1.1.0 | `v1.1.0-export-study-history` |
| Introduce a breaking change, such as dropping support for an older file format | 2.0.0 | `v2.0.0-replace-import-format` |

For documentation-only maintenance, a short-lived branch such as `docs/git-workflow` can be removed after integration. Leave the package version and release tags unchanged.

## Name the work

Use `vMAJOR.MINOR.PATCH-short-description`. Choose a few lowercase words that describe what changes for the student. Separate words with hyphens. Prefer `fix-goal-rounding` over `misc-fixes`. Keep the project name and tagline in the README.

| Where | Example |
| --- | --- |
| Branch, PR title and merge commit title | `v1.0.1-fix-goal-rounding` |
| First work commit | `v1.0.1-fix-goal-rounding: reproduce the 599-minute boundary` |
| Next work commit | `v1.0.1-fix-goal-rounding: floor the displayed percentage` |
| Package and lockfile version | `1.0.1` |
| Git tag | `v1.0.1` |

## Work on an open version

Keep related changes on the same version branch until the release is ready. Add each change to the unreleased section of the [changelog](CHANGELOG.md) and record the work commits in [version history](HISTORY.md). Push work in progress without tagging it. At release time, update the package and lockfile, then follow the merge steps below.

For agent-assisted changes, start with the [agent guide](.agent/README.md). Review scripts before running them and keep the license and provenance files with each collection. Record the tools you actually used in the [tool ledger](docs/submission/tool-disclosures.md).

## Build the version

1. Start with a clean working tree. Replace the example name and number throughout these commands with the version you chose.

   ```sh
   git switch main
   git pull --ff-only origin main
   git switch -c v1.0.1-fix-goal-rounding
   ```

2. Use Node 24.18.0 and run `npm ci`. Add a regression test for each fix. Use fictional records in fixtures and screenshots. Commit each coherent change separately with the branch prefix above.
3. Run `npm version 1.0.1 --no-git-tag-version` to update the package and lockfile together. Add a [changelog](CHANGELOG.md) entry describing the user-visible result. Commit these changes before pushing.
4. Run `npm run check`. For UI changes, also run `npm run test:e2e` at both configured widths and the separate cross-browser suite in the [README](README.md#verify). Record failures, reruns and outstanding checks.
5. Run `git push -u origin v1.0.1-fix-goal-rounding`. Open a PR into `main`, copy the branch name into the title, and complete the template. Include the reason for the change, test evidence and screenshots for visual changes.

## Merge and tag

After review and the applicable checks, select **Create a merge commit** on GitHub. Replace the generated commit title with the exact branch name, including the version and excluding the PR number. This keeps the individual commits visible. Confirm the PR shows **Merged** and retain the version branch.

Fetch the merge and inspect its title and two parents. Copy the merge SHA shown on the PR. Using that SHA keeps the tag on the right commit even if another PR has since merged.

```sh
git switch main
git pull --ff-only origin main
git log --first-parent --merges --format="%H %P %s" -5
```

Replace `MERGE_SHA` below with the verified hash. If the tag already exists, stop and reconcile the version before pushing.

```sh
git tag v1.0.1 MERGE_SHA
git push origin refs/tags/v1.0.1
git ls-remote origin refs/tags/v1.0.1
```

Check that the remote tag points to the PR merge SHA. A version tag does not authorize deployment, publication or submission.
