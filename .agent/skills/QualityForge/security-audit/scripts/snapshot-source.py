"""Build a bounded copy for audit-repo.sh's read-only source checks."""

import os
from pathlib import Path
import stat
import sys
import unicodedata

MAX_FILES = 8000
MAX_FILE_BYTES = 2 * 1024 * 1024
MAX_SOURCE_BYTES = 128 * 1024 * 1024
PRUNED = {
    ".git", "node_modules", ".venv", "venv", "__pycache__", ".turbo",
    ".cache", "vendor", "coverage", ".svelte-kit", ".nuxt", ".output",
    "target", "Pods", ".terraform",
}
# Retain built map filenames for the scanner's source-map check.
PRUNED_NAMES = {name.casefold() for name in PRUNED}
BUILD_DIRS = {".next", "dist", "build", "out"}
BINARY_SUFFIXES = {
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".svg", ".pdf", ".zip",
    ".gz", ".tgz", ".mp4", ".mov", ".mp3", ".wav", ".woff", ".woff2", ".ttf",
    ".otf", ".eot", ".jsonl",
}


def safe_name(name):
    return ":" not in name and all(
        unicodedata.category(char) not in {"Cc", "Cf", "Cs", "Zl", "Zp"} for char in name
    )


def reparse_point(metadata):
    return bool(getattr(metadata, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT)


def file_stamp(metadata):
    return metadata.st_dev, metadata.st_ino, metadata.st_size, metadata.st_mtime_ns


def regular_source(metadata, root_device):
    return (
        stat.S_ISREG(metadata.st_mode)
        and not reparse_point(metadata)
        and metadata.st_nlink == 1
        and metadata.st_dev == root_device
    )


def windows_handle_matches(fd, path):
    """Check the opened file, without resolving the expected path through a junction."""
    import ctypes
    from ctypes import wintypes
    import msvcrt

    final_path = ctypes.WinDLL("kernel32", use_last_error=True).GetFinalPathNameByHandleW
    final_path.argtypes = (wintypes.HANDLE, wintypes.LPWSTR, wintypes.DWORD, wintypes.DWORD)
    final_path.restype = wintypes.DWORD
    buf = ctypes.create_unicode_buffer(32768)
    size = final_path(msvcrt.get_osfhandle(fd), buf, len(buf), 0)
    if not 0 < size < len(buf):
        return False
    expected = os.path.abspath(path)
    if expected.startswith("\\\\"):
        expected = "\\\\?\\UNC\\" + expected[2:]
    else:
        expected = "\\\\?\\" + expected
    return buf.value == expected


def copy_source(path, parent_fd, destination, expected, root_device):
    flags = os.O_RDONLY | getattr(os, "O_BINARY", 0)
    flags |= getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0)
    fd = os.open(path, flags, dir_fd=parent_fd)
    with os.fdopen(fd, "rb") as source:
        if os.name == "nt" and not windows_handle_matches(fd, path):
            return False
        current = os.fstat(source.fileno())
        if not regular_source(current, root_device) or file_stamp(current) != file_stamp(expected):
            return False
        data = source.read(expected.st_size + 1)
        if os.name == "nt" and not windows_handle_matches(fd, path):
            return False
        current = os.fstat(source.fileno())
        if (
            len(data) != expected.st_size
            or not regular_source(current, root_device)
            or file_stamp(current) != file_stamp(expected)
        ):
            return False
    destination.write_bytes(data)
    return True


def source_directories(root, on_error):
    if hasattr(os, "fwalk"):
        yield from os.fwalk(root, onerror=on_error, follow_symlinks=False)
    else:
        for directory, dirs, files in os.walk(root, onerror=on_error, followlinks=False):
            yield directory, dirs, files, None


def snapshot(root, destination):
    remaining_bytes = MAX_SOURCE_BYTES
    remaining_files = MAX_FILES
    skipped = 0
    root_device = root.stat().st_dev

    def on_error(_error):
        nonlocal skipped
        skipped += 1

    def source_stat(directory, name, dir_fd):
        if dir_fd is None:
            return (directory / name).lstat()
        return os.stat(name, dir_fd=dir_fd, follow_symlinks=False)

    for directory, dirs, files, dir_fd in source_directories(root, on_error):
        directory = Path(directory)
        relative = directory.relative_to(root)
        target_dir = destination / relative
        in_build = any(part in BUILD_DIRS for part in relative.parts)
        kept_dirs = []
        for name in sorted(dirs):
            if name.casefold() in PRUNED_NAMES:
                continue
            try:
                metadata = source_stat(directory, name, dir_fd)
            except OSError as error:
                on_error(error)
                continue
            if (
                not safe_name(name)
                or not stat.S_ISDIR(metadata.st_mode)
                or reparse_point(metadata)
                or metadata.st_dev != root_device
            ):
                skipped += 1
                continue
            kept_dirs.append(name)
        dirs[:] = kept_dirs
        for name in sorted(files):
            if name.casefold() in PRUNED_NAMES:
                continue
            if name.endswith(".js.map"):
                if not safe_name(name):
                    skipped += 1
                    continue
            elif in_build or Path(name).suffix.lower() in BINARY_SUFFIXES or name.endswith(
                (".map", ".min.js", ".min.css")
            ):
                continue
            try:
                metadata = source_stat(directory, name, dir_fd)
                if not safe_name(name) or not regular_source(metadata, root_device):
                    skipped += 1
                    continue
                if not remaining_files:
                    skipped += 1
                    continue
                if name.endswith(".js.map"):
                    # The scanner uses only the path of a built source map.
                    target_dir.mkdir(parents=True, exist_ok=True)
                    (target_dir / name).touch()
                    remaining_files -= 1
                    continue
                if metadata.st_size > min(MAX_FILE_BYTES, remaining_bytes):
                    skipped += 1
                    continue
                target_dir.mkdir(parents=True, exist_ok=True)
                path = name if dir_fd is not None else directory / name
                if copy_source(path, dir_fd, target_dir / name, metadata, root_device):
                    remaining_files -= 1
                    remaining_bytes -= metadata.st_size
                else:
                    skipped += 1
            except OSError as error:
                on_error(error)
        # Empty source directories are also relevant to architecture checks.
        if not in_build:
            target_dir.mkdir(parents=True, exist_ok=True)
    return skipped


if __name__ == "__main__":
    source = Path(sys.argv[1]).resolve(strict=True)
    destination = Path(sys.argv[2]).resolve(strict=True)
    if source == destination or source in destination.parents:
        sys.exit("Audit scratch must be outside the target.")
    print(snapshot(source, destination))
