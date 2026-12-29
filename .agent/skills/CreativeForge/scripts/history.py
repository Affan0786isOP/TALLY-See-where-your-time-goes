"""Opt-in bounded SQLite history; adapted from AntiAlgorithm."""
import contextlib
import json
import os
from pathlib import Path
import sqlite3
import sys
import time

LIMIT = 300
PATH = None


def configure(path=None):
    global PATH
    PATH = None
    if path is None:
        return
    p = Path(path).expanduser()
    if not p.is_absolute() or p.suffix not in (".sqlite", ".sqlite3"):
        raise ValueError("history requires an absolute .sqlite or .sqlite3 path")
    if not p.parent.is_dir() or p.is_symlink() or (p.exists() and not p.is_file()):
        raise ValueError("history requires a regular file in an existing private directory")
    parent = p.parent
    for candidate in (parent, parent.resolve()):
        for directory in (candidate, *candidate.parents):
            marker = directory / ".git"
            if marker.exists() or marker.is_symlink():
                raise ValueError("history requires a project-specific SQLite path outside the checkout")
    PATH = p


def load(kind=None):
    if PATH is None or not PATH.is_file():
        return []
    try:
        with contextlib.closing(sqlite3.connect(PATH.as_uri()+"?mode=ro", uri=True, timeout=10)) as db:
            rows = db.execute("SELECT payload FROM history ORDER BY id DESC LIMIT ?", (LIMIT,)).fetchall()
        result = []
        for (payload,) in reversed(rows):
            try:
                entry = json.loads(payload)
            except (ValueError, TypeError):
                continue
            if isinstance(entry, dict) and (kind is None or entry.get("type") == kind):
                result.append(entry)
        return result
    except (OSError, sqlite3.Error) as exc:
        print(f"could not read creative history: {exc}", file=sys.stderr)
        return []


def add(entry):
    if PATH is None:
        raise OSError("history disabled; supply an explicitly authorized --history path")
    payload = json.dumps({"date": time.strftime("%Y-%m-%d"), **entry}, ensure_ascii=False)
    if len(payload.encode("utf-8")) > 16384:
        raise OSError("history entry exceeds 16 KiB")
    try:
        try:
            fd = os.open(PATH, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        except FileExistsError:
            pass
        else:
            os.close(fd)
        if PATH.is_symlink() or not PATH.is_file():
            raise OSError("history path must be a regular file")
        with contextlib.closing(sqlite3.connect(PATH, timeout=10)) as db, db:
            db.execute("CREATE TABLE IF NOT EXISTS history (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)")
            db.execute("INSERT INTO history(payload) VALUES (?)", (payload,))
            db.execute("DELETE FROM history WHERE id NOT IN (SELECT id FROM history ORDER BY id DESC LIMIT ?)", (LIMIT,))
    except sqlite3.Error as exc:
        raise OSError(f"could not save history: {exc}") from exc
