#!/usr/bin/env python3
"""Check trusted local static SVGs with optional rendering tools."""
import argparse
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from svg_guard import stage
from svg_runner import worker, report

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("svg")
    p.add_argument("--out")
    p.add_argument("--width",type=int,default=800)
    p.add_argument("--small",type=int,default=64)
    p.add_argument("--min-text",type=float,default=1.2)
    a = p.parse_args()
    if not (100 <= a.width <= 1600 and 8 <= a.small <= min(a.width,1024) and 0 <= a.min_text <= 100):
        p.error("invalid render dimensions or minimum text size")
    out = Path(a.out).absolute() if a.out else None
    if out is not None and (out.exists() or out.is_symlink() or not out.parent.is_dir()):
        p.error("output directory must be new, with an existing parent")
    try:
        with tempfile.TemporaryDirectory(prefix="creativeforge-check-") as d:
            source, previews = Path(d)/"input.svg", Path(d)/"preview"
            stage(a.svg,source)
            result = worker("check.py",[source,"--out",previews,"--width",a.width,
                       "--small",a.small,"--min-text",a.min_text],120,d)
            paths = [previews/n for n in ("full.png","small.png") if (previews/n).is_file()]
            if paths:
                if out is None:
                    out = Path(tempfile.mkdtemp(prefix="creativeforge-preview-"))
                else:
                    out.mkdir()
                for path in paths:
                    with path.open("rb") as src, (out/path.name).open("xb") as dst:
                        shutil.copyfileobj(src,dst)
                print(f"saved previews in {out}")
            report(result,str(previews),str(out) if out is not None else "[temporary render]")
            return result.returncode
    except (OSError, ValueError, ET.ParseError, subprocess.TimeoutExpired) as e:
        print(f"check.py: {e}",file=sys.stderr)
        return 1

if __name__ == "__main__":
    sys.exit(main())
