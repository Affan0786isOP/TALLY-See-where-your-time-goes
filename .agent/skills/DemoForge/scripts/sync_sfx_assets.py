#!/usr/bin/env python3
"""Restore and fully verify DemoForge's pinned CC0 SFX inventory."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path, PurePosixPath
from typing import Callable

SOURCE_REPO = "latent-spaces/brag"
SOURCE_COMMIT = "06379432a9243c951dfcc051153be18d2d261044"
SOURCE_PATH = "skills/brag/assets/sfx"
EXPECTED_ASSET_COUNT = 260
MANIFEST_PATH = Path(__file__).resolve().parents[1] / "assets" / "sfx" / "source-manifest.json"
SHA_RE = re.compile(r"^[0-9a-f]{40}$")


def git_blob_sha(data: bytes) -> str:
    """Return Git's SHA-1 for a blob, including the canonical object header."""
    return hashlib.sha1(b"blob " + str(len(data)).encode("ascii") + b"\0" + data).hexdigest()


def validate_manifest(manifest: dict, expected_asset_count: int | None = EXPECTED_ASSET_COUNT) -> list[dict]:
    """Validate the complete pinned inventory before touching the destination."""
    if manifest.get("source_repository") != SOURCE_REPO:
        raise ValueError(f"Manifest source_repository must be {SOURCE_REPO!r}.")
    if manifest.get("source_commit") != SOURCE_COMMIT:
        raise ValueError(f"Manifest source_commit must be the pinned commit {SOURCE_COMMIT!r}.")
    if manifest.get("source_path") != SOURCE_PATH:
        raise ValueError(f"Manifest source_path must be {SOURCE_PATH!r}.")

    assets = manifest.get("assets")
    if not isinstance(assets, list) or not assets:
        raise ValueError("Manifest assets must be a non-empty list.")
    if manifest.get("asset_count") != len(assets):
        raise ValueError(
            f"Manifest asset_count is {manifest.get('asset_count')!r}, "
            f"but the inventory contains {len(assets)} entries."
        )
    if expected_asset_count is not None and len(assets) != expected_asset_count:
        raise ValueError(
            f"Expected the complete {expected_asset_count}-file SFX inventory; found {len(assets)} entries."
        )

    seen: set[str] = set()
    for index, item in enumerate(assets):
        if not isinstance(item, dict):
            raise ValueError(f"Manifest entry {index} must be an object.")
        raw_path = item.get("path")
        if not isinstance(raw_path, str) or not raw_path or "\\" in raw_path:
            raise ValueError(f"Manifest entry {index} has an invalid POSIX path.")
        rel = PurePosixPath(raw_path)
        if not rel.parts or rel.is_absolute() or any(part in ("", ".", "..") for part in rel.parts):
            raise ValueError(f"Unsafe manifest path: {raw_path!r}")
        normalized = rel.as_posix()
        if normalized != raw_path:
            raise ValueError(f"Manifest path must be normalized POSIX form: {raw_path!r}")
        if normalized in seen:
            raise ValueError(f"Duplicate manifest path: {normalized}")
        seen.add(normalized)

        digest = item.get("git_blob_sha")
        if not isinstance(digest, str) or not SHA_RE.fullmatch(digest):
            raise ValueError(f"Manifest entry {normalized!r} has an invalid Git blob SHA.")
        size = item.get("size_bytes")
        if not isinstance(size, int) or isinstance(size, bool) or size < 0:
            raise ValueError(f"Manifest entry {normalized!r} has an invalid size_bytes value.")

    return assets


def safe_target(root: Path, relative_path: str) -> Path:
    """Resolve a manifest path and reject symlinks/path traversal outside the destination."""
    root_resolved = root.resolve()
    candidate = root_resolved.joinpath(*PurePosixPath(relative_path).parts)
    resolved = candidate.resolve()
    try:
        common = Path(os.path.commonpath((str(root_resolved), str(resolved))))
    except ValueError as exc:
        raise ValueError(f"Unsafe destination path: {relative_path}") from exc
    if common != root_resolved:
        raise ValueError(f"Destination path escapes the SFX directory: {relative_path}")
    return candidate


def restore_assets(
    manifest: dict,
    destination: Path,
    *,
    only: list[str] | None = None,
    overwrite: bool = False,
    dry_run: bool = False,
    verify_only: bool = False,
    timeout: int = 45,
    opener: Callable | None = None,
    expected_asset_count: int | None = EXPECTED_ASSET_COUNT,
) -> dict:
    """Restore missing clips and verify every selected manifest item again from disk.

    Downloads are accepted only when their Git blob hash and byte size match
    the pinned manifest. Writes use a temporary file in the destination
    directory and an atomic replace; the written file is re-read and hashed.
    """
    if verify_only and overwrite:
        raise ValueError("--overwrite cannot be combined with --verify-only.")
    if timeout <= 0:
        raise ValueError("timeout must be greater than zero.")
    assets = validate_manifest(manifest, expected_asset_count)
    if only is not None:
        selected = set(only)
        unknown = selected.difference(item["path"] for item in assets)
        if not selected or unknown:
            raise ValueError(f"--only requires known manifest paths: {', '.join(sorted(unknown)) or 'none supplied'}")
        assets = [item for item in assets if item["path"] in selected]
    root = destination.resolve()
    open_url = opener or urllib.request.urlopen

    report = {
        "ok": False,
        "source_repository": SOURCE_REPO,
        "source_commit": SOURCE_COMMIT,
        "expected_assets": len(assets),
        "verified_existing_before": 0,
        "missing_before": 0,
        "invalid_existing_before": 0,
        "restored": 0,
        "verified_final": 0,
        "missing_final": [],
        "invalid_final": [],
        "failed": [],
    }

    if not dry_run and not verify_only:
        try:
            root.mkdir(parents=True, exist_ok=True)
        except OSError as exc:
            report["failed"].append(f"Could not create destination {root}: {exc}")

    for item in assets:
        rel = item["path"]
        expected = item["git_blob_sha"]
        try:
            target = safe_target(root, rel)
        except (OSError, ValueError) as exc:
            report["failed"].append(str(exc))
            continue

        if target.is_file():
            try:
                existing_sha = git_blob_sha(target.read_bytes())
            except OSError as exc:
                report["failed"].append(f"Could not read existing file {rel}: {exc}")
                continue
            if existing_sha == expected:
                report["verified_existing_before"] += 1
                continue
            report["invalid_existing_before"] += 1
            if not overwrite or dry_run or verify_only:
                continue
        else:
            if target.exists():
                report["failed"].append(f"Destination exists but is not a regular file: {rel}")
                continue
            report["missing_before"] += 1
            if dry_run or verify_only:
                continue

        encoded_path = urllib.parse.quote(PurePosixPath(rel).as_posix(), safe="/-_.")
        url = f"https://raw.githubusercontent.com/{SOURCE_REPO}/{SOURCE_COMMIT}/{SOURCE_PATH}/{encoded_path}"
        request = urllib.request.Request(
            url,
            headers={"User-Agent": "DevForge-DemoForge-SFX-sync/2.0"},
        )
        try:
            with open_url(request, timeout=timeout) as response:
                data = response.read()
            downloaded_sha = git_blob_sha(data)
            if downloaded_sha != expected:
                report["failed"].append(
                    f"Source blob hash mismatch for {rel}: expected {expected}, got {downloaded_sha}"
                )
                continue
            if len(data) != item["size_bytes"]:
                report["failed"].append(
                    f"Source size mismatch for {rel}: expected {item['size_bytes']}, got {len(data)}"
                )
                continue

            target.parent.mkdir(parents=True, exist_ok=True)
            fd, tmp_name = tempfile.mkstemp(prefix=".demoforge-sfx-", dir=target.parent)
            try:
                with os.fdopen(fd, "wb") as output:
                    output.write(data)
                    output.flush()
                    os.fsync(output.fileno())
                os.replace(tmp_name, target)
            finally:
                if os.path.exists(tmp_name):
                    os.unlink(tmp_name)

            written_sha = git_blob_sha(target.read_bytes())
            if written_sha != expected:
                report["failed"].append(
                    f"Post-write blob hash mismatch for {rel}: expected {expected}, got {written_sha}"
                )
                continue
            report["restored"] += 1
        except (OSError, urllib.error.URLError, TimeoutError) as exc:
            report["failed"].append(f"{rel}: {exc}")

    # Independent final pass: every manifest entry is read from disk and
    # checked, including files that were present before restoration.
    for item in assets:
        rel = item["path"]
        expected = item["git_blob_sha"]
        try:
            target = safe_target(root, rel)
            if not target.is_file():
                if target.exists():
                    report["invalid_final"].append(rel)
                else:
                    report["missing_final"].append(rel)
                continue
            actual = git_blob_sha(target.read_bytes())
            if actual != expected:
                report["invalid_final"].append(rel)
            else:
                report["verified_final"] += 1
        except (OSError, ValueError) as exc:
            report["invalid_final"].append(rel)
            report["failed"].append(str(exc))

    report["ok"] = (
        not report["failed"]
        and not report["missing_final"]
        and not report["invalid_final"]
        and report["verified_final"] == report["expected_assets"]
    )
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--destination",
        type=Path,
        default=None,
    )
    parser.add_argument("--only", nargs="+", metavar="PATH", help="Restore and verify only these manifest paths")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true", help="Report missing/invalid files without downloading")
    mode.add_argument("--verify-only", action="store_true", help="Verify all files on disk; never download")
    parser.add_argument("--overwrite", action="store_true", help="Replace mismatched files only after source hash verification")
    parser.add_argument("--timeout", type=int, default=45)
    args = parser.parse_args()

    if args.only and args.destination is None:
        parser.error("--only requires an explicit run-local --destination")
    destination = args.destination or MANIFEST_PATH.parent
    try:
        manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        result = restore_assets(
            manifest,
            destination,
            only=args.only,
            overwrite=args.overwrite,
            dry_run=args.dry_run,
            verify_only=args.verify_only,
            timeout=args.timeout,
        )
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(json.dumps({"ok": False, "failed": [str(exc)]}, indent=2))
        return 1

    print(json.dumps(result, indent=2, sort_keys=True))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
