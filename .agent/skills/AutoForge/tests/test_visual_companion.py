from contextlib import contextmanager
from http.cookiejar import CookieJar
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import time
import unittest
from urllib.request import build_opener, HTTPCookieProcessor


COMPANION = Path(__file__).resolve().parents[1] / "visual-companion"
SCRIPTS = COMPANION / "scripts"
NODE = shutil.which("node")
GIT = shutil.which("git")
GIT_BASH = Path(GIT).parent.parent / "bin/bash.exe" if GIT else None
BASH = shutil.which("bash") if os.name != "nt" else None
if os.name == "nt" and GIT_BASH and GIT_BASH.is_file():
    BASH = str(GIT_BASH)


def local_server_env():
    env = {key: value for key, value in os.environ.items() if not key.startswith("BRAINSTORM_")}
    env["SUPERPOWERS_DISABLE_TELEMETRY"] = "1"
    return env


def wait_for_server(state, process):
    info = state / "server-info"
    deadline = time.monotonic() + 8
    while time.monotonic() < deadline and process.poll() is None:
        if info.is_file():
            try:
                return json.loads(info.read_text(encoding="utf-8"))
            except json.JSONDecodeError:
                pass
        time.sleep(0.05)
    raise AssertionError("Companion did not publish server-info")


@contextmanager
def background_process(command, **kwargs):
    with subprocess.Popen(command, stdout=subprocess.DEVNULL, **kwargs) as process:
        try:
            yield process
        finally:
            if process.poll() is None:
                process.kill()
                process.wait(timeout=5)


class VisualCompanionTests(unittest.TestCase):
    @unittest.skipUnless(BASH, "requires Bash")
    def test_launcher_rejects_flag_without_value(self):
        result = subprocess.run(
            [BASH, str(SCRIPTS / "start-server.sh"), "--project-dir"],
            capture_output=True, text=True, timeout=5,
        )
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(json.loads(result.stdout)["error"], "Missing value for --project-dir")

    def test_guide_requires_approved_telemetry_disabled_launches(self):
        guide = (COMPANION / "SKILL.md").read_text(encoding="utf-8")
        approval = guide.index("Obtain approval before starting")
        launches = list(re.finditer(r"(?m)^.*bash scripts/start-server\.sh", guide))
        self.assertTrue(launches)
        for launch in launches:
            self.assertGreater(launch.start(), approval)
            self.assertTrue(launch.group().startswith("SUPERPOWERS_DISABLE_TELEMETRY=1 "))

    @unittest.skipUnless(NODE, "requires Node.js")
    def test_waiting_page_is_local_and_fragment_keeps_dollar_sequences(self):
        with tempfile.TemporaryDirectory() as directory:
            session = Path(directory)
            content = session / "content"
            state = session / "state"
            content.mkdir()
            state.mkdir()
            env = local_server_env()
            env["BRAINSTORM_DIR"] = str(session)
            with background_process([NODE, str(SCRIPTS / "server.cjs")], env=env) as process:
                url = wait_for_server(state, process)["url"]
                client = build_opener(HTTPCookieProcessor(CookieJar()))
                with client.open(url, timeout=4):
                    pass
                home_url = url.split("?", 1)[0]
                with client.open(home_url, timeout=4) as response:
                    waiting = response.read().decode()
                self.assertIn("Waiting for the agent to push a screen", waiting)
                self.assertNotRegex(waiting, r"src=[\x22\x27]https?://")
                fragment = "<p>Cost: $$ and $& and $" + chr(96) + "</p>"
                (content / "mockup.html").write_text(fragment, encoding="utf-8")
                with client.open(home_url, timeout=4) as response:
                    self.assertIn(fragment, response.read().decode())

    @unittest.skipUnless(NODE and os.name == "nt", "requires Node.js on Windows")
    def test_short_path_session_folder_survives_new_screen(self):
        import ctypes

        with tempfile.TemporaryDirectory() as directory:
            session = Path(directory) / "long session folder name"
            state = session / "state"
            (session / "content").mkdir(parents=True)
            state.mkdir()
            buffer = ctypes.create_unicode_buffer(32768)
            if not ctypes.windll.kernel32.GetShortPathNameW(str(session), buffer, len(buffer)) or "~" not in Path(buffer.value).name:
                self.skipTest("volume gives no 8.3 short name for the session folder")
            env = local_server_env()
            env["BRAINSTORM_DIR"] = buffer.value
            with background_process([NODE, str(SCRIPTS / "server.cjs")], env=env) as process:
                wait_for_server(state, process)
                events = state / "events"
                events.write_text("stale", encoding="utf-8")
                (session / "content" / "mockup.html").write_text("<p>Screen</p>", encoding="utf-8")
                # The watcher clears events when it reports a new screen.
                deadline = time.monotonic() + 8
                while events.exists() and time.monotonic() < deadline and process.poll() is None:
                    time.sleep(0.05)
                self.assertIsNone(process.poll(), "Companion exited after a screen was written")
                self.assertFalse(events.exists(), "Companion did not report the new screen")

    @unittest.skipUnless(NODE and BASH and os.name == "posix", "requires Node.js and POSIX Bash")
    def test_relative_project_under_tmp_retains_mockups_after_stop(self):
        with tempfile.TemporaryDirectory(dir="/tmp") as directory:
            # Bash reaps its Node child while the stop script polls the PID.
            shell = """
            "$1" "$2" --project-dir project --foreground &
            launcher=$!
            cleanup() {
              for state in project/.superpowers/brainstorm/*/state; do
                if [ -f "$state/server.pid" ]; then
                  "$1" "$3" "$4/${state%/state}" >/dev/null 2>&1 || true
                fi
              done
              kill "$launcher" 2>/dev/null || true
            }
            trap 'cleanup "$@"' EXIT
            for ((tries=0; tries<80; tries++)); do
              for state in project/.superpowers/brainstorm/*/state; do
                if [ -s "$state/server-info" ]; then
                  session="$4/${state%/state}"
                  printf 'Keep this mockup' > "$session/content/screen.html"
                  "$1" "$3" "$session" || exit 1
                  wait "$launcher" || true
                  test -f "$session/content/screen.html"
                  exit $?
                fi
              done
              sleep 0.1
            done
            exit 1
            """
            result = subprocess.run(
                [BASH, "-c", shell, "test", BASH, str(SCRIPTS / "start-server.sh"),
                 str(SCRIPTS / "stop-server.sh"), directory],
                cwd=directory, env=local_server_env(),
                capture_output=True, text=True, timeout=20,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn('"status": "stopped"', result.stdout)
