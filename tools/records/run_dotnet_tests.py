#!/usr/bin/env python3
"""Build the C# generator and run its tests, then write gate evidence (WP-141 leaf 141.3 G10).

usage: python tools/records/run_dotnet_tests.py [--out tests/gates/WP-141/records/evidence/dotnet-test.json]

Runs `dotnet --version`, `dotnet build` of both projects and `dotnet test` (Release) in tools/records, and writes a
JSON record bound to the hash of the C# sources (sourceSha256, same rule as
tools/gates/wp-141/records/check-dotnet-evidence.mjs), so evidence goes stale when the code changes.
The .NET SDK comes from SKTR_DOTNET, the config's bor.dotnetRoot, or PATH. NuGet must be reachable for the
first restore (Mutagen.Bethesda.Starfield 0.54.4, xunit). No game files are needed.
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import platform
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
sys.path.insert(0, str(HERE))

SOURCE_SUFFIXES = (".cs", ".csproj")
SOURCE_NAMES = ("global.json",)


def source_files(root=HERE):
    out = []
    for p in Path(root).rglob("*"):
        rel = p.relative_to(root).as_posix()
        parts = rel.split("/")
        if not p.is_file() or "bin" in parts[:-1] or "obj" in parts[:-1] or "__pycache__" in parts[:-1]:
            continue
        if p.suffix in SOURCE_SUFFIXES or p.name in SOURCE_NAMES:
            out.append(rel)
    return sorted(out)  # plain string order, as in check-dotnet-evidence.mjs


def source_sha256(root=HERE):
    """sha256 over 'relpath\\n' + sha256(bytes with CRLF -> LF) + '\\n' for each source file, sorted by path."""
    h = hashlib.sha256()
    for rel in source_files(root):
        data = (Path(root) / rel).read_bytes().replace(b"\r\n", b"\n")
        h.update(f"{rel}\n{hashlib.sha256(data).hexdigest()}\n".encode())
    return h.hexdigest()


def run(cmd, cwd):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    return r.returncode, (r.stdout + r.stderr)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(REPO / "tests/gates/WP-141/records/evidence/dotnet-test.json"))
    a = ap.parse_args()
    import sktr_records  # noqa: E402  (resolves the SDK like the generator does)
    from recordslib import planner

    dotnet = sktr_records.dotnet_exe(planner.load_config())
    ver_exit, ver = run([dotnet, "--version"], HERE)
    b_exit, b_out = run([dotnet, "build", "SkTrRecords.Tests/SkTrRecords.Tests.csproj", "-c", "Release"], HERE)
    t_exit, t_out = (None, "")
    if b_exit == 0:
        t_exit, t_out = run([dotnet, "test", "SkTrRecords.Tests/SkTrRecords.Tests.csproj", "-c", "Release", "--no-build",
                             "--logger", "console;verbosity=normal"], HERE)
    m = re.search(r"Failed:\s*(\d+),\s*Passed:\s*(\d+),\s*Skipped:\s*(\d+),\s*Total:\s*(\d+)", t_out)
    summary = dict(zip(("failed", "passed", "skipped", "total"), map(int, m.groups()))) if m else None
    if summary is None:  # .NET SDK 10.0.405 (bor) prints "Total tests: N" then "Passed: N" / "Failed: N" lines
        tot = re.search(r"Total tests:\s*(\d+)", t_out)
        if tot:
            def count(word):
                c = re.search(rf"^\s*{word}:\s*(\d+)\s*$", t_out, re.M)
                return int(c.group(1)) if c else 0
            summary = {"failed": count("Failed"), "passed": count("Passed"), "skipped": count("Skipped"),
                       "total": int(tot.group(1))}
    tail = lambda s: "\n".join(s.strip().splitlines()[-40:])  # noqa: E731

    def test_tail(s):
        # The last 40 lines, extended back to the first per-test result line, so every "Passed/Failed <test>" line is
        # kept: several gates look up their own tests by name, and once the suite outgrew 40 tests the plain tail lost
        # some of them (wave-2 integration, 54 tests).
        lines = s.strip().splitlines()
        first = next((i for i, ln in enumerate(lines) if re.match(r"^\s*(Passed|Failed|Skipped) \S+\.Tests\.", ln)), None)
        start = max(len(lines) - 40, 0)
        return "\n".join(lines[min(start, first) if first is not None else start:])
    ev = {
        "format": "sktr-records-dotnet-evidence/1",
        "utc": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "host": f"{platform.system()} {platform.release()} {platform.machine()}",
        "dotnetVersion": ver.strip() if ver_exit == 0 else None,
        "sourceSha256": source_sha256(),
        "sourceFiles": source_files(),
        "buildExit": b_exit,
        "testExit": t_exit,
        "summary": summary,
        "buildTail": tail(b_out),
        "testTail": test_tail(t_out),
    }
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(ev, indent=1) + "\n"
    home = str(Path.home())
    text = text.replace(home.replace("\\", "\\\\"), "%USERPROFILE%").replace(home, "%USERPROFILE%")
    out.write_text(text, encoding="utf-8", newline="\n")
    ok = b_exit == 0 and t_exit == 0 and summary and summary["failed"] == 0 and summary["passed"] > 0
    print(("DOTNET TESTS PASSED " if ok else "DOTNET TESTS FAILED ") + json.dumps(summary))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
