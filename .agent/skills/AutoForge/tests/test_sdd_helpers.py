from concurrent.futures import ThreadPoolExecutor
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest


SCRIPTS = (
    Path(__file__).resolve().parents[2] / "AgentForge/subagent-driven-development/scripts"
)
GRAVITAS_SCRIPTS = SCRIPTS.parents[2] / "gravitas/scripts"
GIT = shutil.which("git")
# git.exe sits in <Git>/cmd (PowerShell) or <Git>/mingw64/bin (Git Bash).
GIT_BASH = next((root / "bin/bash.exe" for root in Path(GIT).parents[1:3]
                 if (root / "bin/bash.exe").is_file()), None) if GIT else None
BASH = shutil.which("bash") if os.name != "nt" else None
if os.name == "nt" and GIT_BASH:
    BASH = str(GIT_BASH)


@unittest.skipUnless(GIT and BASH, "requires Git and Bash")
class SddHelperTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.repo = Path(temp.name)
        self.git("init", "--quiet")
        self.git("commit", "--allow-empty", "-m", "base")
        self.plan = self.repo / "plan.md"
        self.plan.write_text(
            "# Plan\n\n**Goal:** Exercise helpers.\n\n"
            "**Global Constraints:** Keep test data local.\n\n"
            "### Task 1: Create report\n\nRead fixture.\n\n"
            "### Task 2: Check report\n\nVerify fixture.\n",
            encoding="utf-8",
        )

    def git(self, *args):
        return subprocess.run(
            [GIT, "-c", "user.name=Test fixture", "-c", "user.email=fixture@example.com", *args],
            cwd=self.repo, check=True, capture_output=True, text=True, timeout=10,
        ).stdout.strip()

    def helper(self, name, *args):
        return subprocess.run(
            [BASH, str(SCRIPTS / name), "-C", self.repo.as_posix(), *args],
            capture_output=True, text=True, encoding="utf-8", timeout=12,
        )

    def gravitas(self, name, *args):
        return subprocess.run(
            [BASH, str(GRAVITAS_SCRIPTS / name), *args], cwd=self.repo,
            capture_output=True, text=True, encoding="utf-8", timeout=60,
        )

    def test_gravitas_records_only_passing_tasks_in_the_shared_sdd_workspace(self):
        start = self.gravitas("task-start", self.plan.name, "1")
        self.assertEqual(start.returncode, 0, start.stderr)
        base = self.git("rev-parse", "HEAD")
        self.assertIn(f"base: {base}", start.stdout)
        workspace = self.helper("sdd-workspace", self.plan.name)
        self.assertEqual(workspace.returncode, 0, workspace.stderr)
        workspace_path = self.repo / ".superpowers" / "sdd" / workspace.stdout.strip().split("/")[-1]
        self.assertTrue(any(workspace_path.glob("task-1-brief.md")), start.stdout)

        self.git("commit", "--allow-empty", "-m", "task 1")
        head = self.git("rev-parse", "HEAD")
        ledger = workspace_path / "progress.md"
        args = (self.plan.name, "1", base, "--", "bash", "-c")
        fail = self.gravitas("task-done", *args, "exit 7")
        self.assertEqual(fail.returncode, 7, fail.stderr)
        self.assertFalse(ledger.exists())

        unstarted = self.gravitas("task-done", self.plan.name, "7", base, "--", "bash", "-c", "true")
        self.assertEqual(unstarted.returncode, 2, unstarted.stderr)
        self.assertFalse(ledger.exists())

        done = self.gravitas("task-done", *args, "echo verified")
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertEqual(
            ledger.read_text(encoding="utf-8").splitlines(),
            [
                f"# SDD ledger — plan: {self.plan.name}",
                f"Task 1: complete (commits {base[:7]}..{head[:7]}, tests: "
                "bash -c 'echo verified' → exit 0 — verified (log: task-1-tests.log))",
            ],
        )
        self.assertEqual((workspace_path / "task-1-tests.log").read_text().strip(), "verified")

    def test_missing_task_preserves_preexisting_brief(self):
        brief = self.repo / "brief.md"
        command = [self.plan.name, "1", brief.name]
        result = self.helper("task-brief", *command)
        self.assertEqual(result.returncode, 0, result.stderr)
        before = brief.read_bytes()
        self.assertIn(b"Keep test data local.", before)
        self.assertIn(b"Task 1: Create report", before)
        self.assertNotIn(b"Task 2", before)
        self.plan.write_text("### Task 2: Changed plan\n\nVerify fixture.\n", encoding="utf-8")
        result = self.helper("task-brief", *command)
        self.assertEqual(result.returncode, 3, result.stderr)
        self.assertEqual(brief.read_bytes(), before)

    def test_same_named_plans_claim_distinct_workspaces(self):
        plans = [self.repo / name / self.plan.name for name in ("first", "second")]
        for plan in plans:
            plan.parent.mkdir()
            shutil.copyfile(self.plan, plan)
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(lambda plan: self.helper("sdd-workspace", plan.as_posix()), plans))
        for result in results:
            self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(len({result.stdout.strip() for result in results}), 2)

    def test_review_package_includes_full_commit_messages(self):
        self.git("add", "--", self.plan.name)
        self.git("commit", "-m", "Add the plan", "-m", "Detailed commit rationale")
        review = self.repo / "review.diff"
        result = self.helper("review-package", self.plan.name, "HEAD~1", "HEAD", review.name)
        self.assertEqual(result.returncode, 0, result.stderr)
        contents = review.read_text(encoding="utf-8")
        self.assertIn("Detailed commit rationale", contents)
        self.assertIn("diff --git a/plan.md b/plan.md", contents)
        result = self.helper("review-package", self.plan.name, "HEAD:plan.md", "HEAD", review.name)
        self.assertEqual(result.returncode, 2, result.stderr)
        self.assertEqual(review.read_text(encoding="utf-8"), contents)
