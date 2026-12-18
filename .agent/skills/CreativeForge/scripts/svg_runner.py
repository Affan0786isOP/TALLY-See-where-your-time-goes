"""Bounded worker invocation for trusted local SVGs."""
from pathlib import Path
import subprocess
import sys

def worker(name, args, timeout, cwd):
    path = Path(__file__).resolve().parent / "upstream" / name
    return subprocess.run([sys.executable, str(path), *map(str,args)], cwd=cwd,
                          timeout=timeout, capture_output=True, text=True,
                          encoding="utf-8", errors="replace", check=False)

def report(result, old="", new=""):
    print(result.stdout.replace(old,new) if old else result.stdout, end="")
    if result.stderr:
        print(result.stderr, end="", file=sys.stderr)
