#!/usr/bin/env python3
import argparse
import sys

import history


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser()
    ap.add_argument("action", nargs="?", default="show", choices=["show", "add"])
    ap.add_argument("text", nargs="*")
    ap.add_argument("--last", type=int, default=12)
    ap.add_argument("--history", help="opt in to an absolute, project-specific SQLite path outside the checkout")
    args = ap.parse_args()
    try:
        history.configure(args.history)
    except ValueError as exc:
        ap.error(str(exc))
    if args.last < 1:
        ap.error("--last must be 1 or more")
    if args.action == "add":
        text = " ".join(args.text).strip()
        if not args.history:
            ap.error("add requires an explicitly authorized --history path")
        if len(text) > 160 or any(ord(c) < 32 for c in text):
            ap.error("use a short abstract move label of at most 160 characters")
        if not text:
            sys.exit("add needs the move, for example: moves.py add \"poster: x-ray method, deep blue ground\"")
        try:
            history.add({"type": "move", "move": text})
        except OSError as e:
            sys.exit(f"could not save the move: {e}")
        print(f"saved: {text}")
        return
    rows = [r for r in history.load("move") if isinstance(r.get("move"), str)][-args.last:]
    if not rows:
        print("no moves saved yet")
        return
    for row in reversed(rows):
        print(f"{row.get('date', '?')}  {row['move']}")


if __name__ == "__main__":
    main()
