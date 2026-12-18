# Tally version history

This integration branch reconstructs twelve product milestones from the original development branches in this repository. The PR dates record the migration. Original commits, authors and review records remain on the source branches. Each version identifies its source revision in the changelog and commit trailers.

The integration target is private. Passing a milestone does not authorize deployment or publication.

The Dashboard source at c6ed3de contains two milestones. Version 0.6.0 includes weekly goals and their regression tests. Version 0.7.0 restores the subject charts, confidence rankings and their test cases.

## Source records

The original main branch is preserved at legacy/main-before-versions. The original v0.1.0 through v0.7.0 tags are under legacy/. The [source handoff](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/bff7ff43a689f7153cad7db89dc7154fdc40cc7d/AI_CHAT.md) and [QA record](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/bff7ff43a689f7153cad7db89dc7154fdc40cc7d/docs/stage-notes/stage-12.md) retain the earlier development timeline. Version branches were prepared in sequence and integrated with merge commits. The owner excluded GitHub Actions from the migration decision after both jobs on PR #3 stopped before their first step. Local results are recorded in the pull requests.
