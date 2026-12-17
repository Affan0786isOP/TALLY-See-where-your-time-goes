#!/usr/bin/env python3
"""Roughen a trusted local static SVG without overwriting files."""
import argparse
from pathlib import Path
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from svg_guard import stage, validate
from svg_runner import worker, report

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("src")
    p.add_argument("dst")
    p.add_argument("--amount", type=float, default=1.0)
    p.add_argument("--seed", type=int)
    a = p.parse_args()
    dst = Path(a.dst).absolute()
    if not 0 <= a.amount <= 3:
        p.error("amount must be 0–3")
    if dst.suffix.lower() != ".svg" or dst.exists() or dst.is_symlink() or not dst.parent.is_dir():
        p.error("destination must be a new .svg file in an existing directory")
    try:
        with tempfile.TemporaryDirectory(prefix="creativeforge-rough-") as d:
            source, output = Path(d)/"input.svg", Path(d)/"output.svg"
            stage(a.src, source)
            cmd = [source, output, "--amount", a.amount]
            if a.seed is not None:
                cmd += ["--seed", a.seed]
            result = worker("rough.py", cmd, 30, d)
            if result.returncode:
                report(result)
                return result.returncode
            validate(output)
            with dst.open("xb") as f:
                f.write(output.read_bytes())
            report(result, str(output), str(dst))
        return 0
    except (OSError, ValueError, ET.ParseError, subprocess.TimeoutExpired) as e:
        print(f"rough.py: {e}", file=sys.stderr)
        return 1

if __name__ == "__main__":
    sys.exit(main())
