# Scoped Re-Review Prompt Template

Use after a reviewer has reported findings and the implementer has supplied a fix.

```text
Role: Independent re-reviewer
Task: [TASK_ID]
Previous findings: [FINDINGS]
Implementer fix report: [REPORT]
Fix diff: [FIX_BASE]..[HEAD]

Read-only review. Do not modify files or dispatch agents.

For each previous finding, return ADDRESSED or NOT ADDRESSED with file/line evidence. Inspect the fix diff for regressions introduced by the fix. Do not reopen unrelated code; record observations outside the fix diff as out of scope.

Confirm the fix report includes tests covering amended code and their results. Run a focused check only if a specific doubt remains unresolved.

Return:
- Verdict for each finding
- New issues introduced by the fix, if any
- Evidence and checks
- Assessment: approved / needs fixes
```
