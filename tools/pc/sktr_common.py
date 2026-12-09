"""Shared helpers for the Skip Tracer PC test tools (tools\\pc\\, WP-037).

Run every tool through the venv path that WP-002 records in docs/toolchain.md:
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\<tool>.py ...
never through a bare python3 (on Windows that may be the Microsoft Store stub).

Safety rules enforced here (plan/03 §2):
  * nothing is ever written, run or copied from under E:\\Wabbajack\\ (any subfolder, including  (sktr-guard)
    E:\\Wabbajack\\My Starfield List\\_project\\); every tool that writes calls guard_write() and  (sktr-guard)
    every tool that runs a program calls guard_exec();
  * the save library (E:\\SkipTracerDev\\SaveLibrary\\) is never a restore target
    (sktr_save.py adds its own check on top of guard_write).

Portable: pathlib/os.path only, no POSIX-only modules; text files are read CRLF-tolerant.
"""

from __future__ import annotations

import datetime as _dt
import hashlib
import ntpath
import os
import re
import sys
from pathlib import Path, PureWindowsPath

# The repo root is two folders up from this file (tools/pc/sktr_common.py).
REPO_ROOT = Path(__file__).resolve().parent.parent.parent

# Dev instance on bor (plan/03 §3.1). Override with SKTR_DEV_ROOT for tests.
DEFAULT_DEV_ROOT = r"E:\SkipTracerDev"
# The venv path WP-002 records (MASTER-PLAN §1.1 "PC gates and Windows"; docs/toolchain.md).
VENV_PYTHON = r"E:\SkipTracerDev\repo\.venv\Scripts\python.exe"

# sktr-guard: the one tree no tool may write into, run from or copy from (plan/03 §2 rule 1, pre-build review L8).
FORBIDDEN_ROOT_NAME = "wabbajack"  # sktr-guard


class SafetyError(RuntimeError):
    """A hard safety rule (plan/03 §2) refused the action."""


def dev_root() -> str:
    return os.environ.get("SKTR_DEV_ROOT", DEFAULT_DEV_ROOT)


def dev_path(*parts: str) -> Path:
    """A path inside the dev root, built for the host OS."""
    return Path(dev_root()).joinpath(*parts)


def _components(path_text: str) -> list[str]:
    """Lower-cased path components of a Windows or POSIX path, after resolving . and .."""
    text = str(path_text).strip().strip('"')
    # Strip extended-length and device prefixes (\\?\E:\..., \\.\E:\...).
    text = re.sub(r"^[\\/]{2}[?.][\\/]", "", text)
    if not os.path.isabs(text) and not ntpath.isabs(text):
        text = os.path.join(os.getcwd(), text)
    if re.match(r"^[A-Za-z]:", text) or "\\" in text:
        norm = ntpath.normpath(text.replace("/", "\\"))
        parts = PureWindowsPath(norm).parts
    else:
        norm = os.path.normpath(os.path.realpath(text))
        parts = Path(norm).parts
    return [p.strip("\\/").lower() for p in parts if p.strip("\\/")]


def is_under_forbidden(path_text: str) -> bool:
    # sktr-guard: True if the path lies in a Wabbajack tree (any drive, any depth, any case).
    comps = _components(path_text)
    return any(c == FORBIDDEN_ROOT_NAME or c.startswith(FORBIDDEN_ROOT_NAME + " ") for c in comps)  # sktr-guard


def guard_write(path_text) -> Path:
    """Refuse any write target under the forbidden tree. Returns the path as a Path."""
    if is_under_forbidden(str(path_text)):
        raise SafetyError("refused: %s is inside the Wabbajack tree; no tool writes there (plan/03 §2 rule 1)" % path_text)  # sktr-guard
    return Path(path_text)


def guard_exec(path_text) -> Path:
    """Refuse to run, copy or read a program or script from the forbidden tree."""
    if is_under_forbidden(str(path_text)):
        raise SafetyError("refused: %s is inside the Wabbajack tree; no tool runs or reuses anything from there" % path_text)  # sktr-guard
    return Path(path_text)


def is_inside(child, parent) -> bool:
    """True if child is parent or lies under it (case-insensitive, after normalising)."""
    c = _components(str(child))
    p = _components(str(parent))
    return len(c) >= len(p) and c[: len(p)] == p


def read_text(path) -> str:
    """Read a text file as UTF-8 (BOM accepted), CRLF or LF, never failing on stray bytes."""
    with open(path, "r", encoding="utf-8-sig", errors="replace", newline=None) as fh:
        return fh.read()


def read_lines(path) -> list[str]:
    return read_text(path).splitlines()


def write_text_crlf(path, text: str) -> None:
    """Write a text file with CRLF line ends (files that Windows tools and the game read)."""
    guard_write(path)
    data = text.replace("\r\n", "\n").replace("\n", "\r\n")
    with open(path, "w", encoding="utf-8", newline="") as fh:
        fh.write(data)


def write_text_lf(path, text: str) -> None:
    guard_write(path)
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)


def sha256_file(path, chunk: int = 1 << 20) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        while True:
            block = fh.read(chunk)
            if not block:
                break
            h.update(block)
    return h.hexdigest()


def timestamp() -> str:
    return _dt.datetime.now().strftime("%Y%m%d-%H%M%S")


def unique_path(path: Path) -> Path:
    """Never overwrite: add -2, -3 ... before the suffix until the name is free."""
    path = Path(path)
    if not path.exists():
        return path
    k = 2
    while True:
        cand = path.with_name("%s-%d%s" % (path.stem, k, path.suffix))
        if not cand.exists():
            return cand
        k += 1


def die(message: str, code: int = 2) -> "NoReturn":  # type: ignore[name-defined]
    print("ERROR: " + message, file=sys.stderr)
    raise SystemExit(code)


def is_windows() -> bool:
    return os.name == "nt"
