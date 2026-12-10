"""sktr_uia.py: UI Automation helpers for the GUI steps that are left (WP-141 leaf 141.2; WP-205 P9, PARTIAL).

Called through the venv path (pywinauto from tools\\pc\\requirements-uia.txt, Windows only):
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\sktr_uia.py dump ModOrganizer <out.txt> [--depth 8]

What P9 proved on bor: pywinauto's "uia" backend reads the control tree of the CK (menu bar) and of MO2's main
window (21 buttons with stable Qt automation ids such as ...startGroup.startButton "Run", the tabs, the mod and
plugin rows) in about 1 s, with no input. It did NOT prove invoking a control; the Wwise Launcher (Electron) shows
nothing without --force-renderer-accessibility. So UIA is a fallback for leftover CK/MO2 GUI steps, not a route.

Commands
    dump <process> <out> [--depth N]
        the control tree of every top-level window of processes whose image name contains <process>, in the
        P9 dump format (one line per element: indent, control type, name, auto_id, class). Read only.
    find <process> [--auto-id ID] [--name NAME] [--control-type TYPE] [--from-dump FILE]
        elements matching every given field (exact match), with their path from the window. With --from-dump the
        tree is read from a dump file instead of a live window (offline use, tests). Read only.
    invoke <process> --auto-id ID --unproven-invoke
        calls Invoke on the one element with that automation id. Not proven by WP-205 (P9 read only): it is
        refused (exit 4) unless --unproven-invoke is given, and the run must be recorded as a new probe.

dump and find use only the read side of the element (element_info and children()); a test checks that no input
method (invoke, click_input, type_keys, set_focus, ...) is called. Exit codes: 0 ok (find: at least one match),
1 no match, 2 usage, 3 pywinauto missing or no such window, 4 invoke refused.
"""

from __future__ import annotations

import argparse
import re
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import SafetyError, die, guard_write, read_text, write_text_lf  # noqa: E402

LINE_RE = re.compile(r"^(?P<ind>\s*)(?P<ct>\w+) name=(?P<name>'(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\") "
                     r"auto_id=(?P<aid>'(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\") class=(?P<cls>'(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\")\s*$")


class Info:
    def __init__(self, control_type, name, automation_id, class_name):
        self.control_type, self.name, self.automation_id, self.class_name = control_type, name, automation_id, class_name


class DumpNode:
    """An element read back from a dump file: the same read interface as a pywinauto wrapper."""

    def __init__(self, info: Info):
        self.element_info = info
        self._children = []

    def children(self):
        return list(self._children)


def _unq(s: str) -> str:
    import ast
    try:
        return ast.literal_eval(s)
    except (ValueError, SyntaxError):
        return s.strip("'\"")


def parse_dump(text: str) -> list[DumpNode]:
    """Windows (top-level nodes) from a P9-format dump; two spaces of indent per level."""
    roots, stack = [], []
    for line in text.splitlines():
        if line.startswith("===") or line.startswith("SUMMARY") or not line.strip():
            if line.startswith("==="):
                stack = []
            continue
        m = LINE_RE.match(line)
        if not m:
            continue
        depth = len(m.group("ind")) // 2
        node = DumpNode(Info(m.group("ct"), _unq(m.group("name")), _unq(m.group("aid")), _unq(m.group("cls"))))
        while len(stack) > depth:
            stack.pop()
        if stack:
            stack[-1]._children.append(node)
        else:
            roots.append(node)
        stack.append(node)
    return roots


def walk(elem, depth=0, max_depth=8, path=()):
    """Yield (depth, element, path of names) using only element_info and children()."""
    if depth > max_depth:
        return
    ei = elem.element_info
    here = path + ("%s:%s" % (ei.control_type, ei.automation_id or ei.name or "?"),)
    yield depth, elem, here
    for c in elem.children():
        yield from walk(c, depth + 1, max_depth, here)


def dump_lines(windows, max_depth=8) -> list[str]:
    lines = []
    for w in windows:
        ei = w.element_info
        lines.append("=== window title=%r class=%r" % (ei.name, ei.class_name))
        for d, e, _p in walk(w, 0, max_depth):
            i = e.element_info
            lines.append("%s%s name=%r auto_id=%r class=%r" % ("  " * d, i.control_type, i.name, i.automation_id, i.class_name))
    return lines


def find(windows, auto_id=None, name=None, control_type=None, max_depth=40):
    if not (auto_id or name or control_type):
        die("find needs --auto-id, --name or --control-type")
    hits = []
    for w in windows:
        for _d, e, p in walk(w, 0, max_depth):
            i = e.element_info
            if auto_id is not None and i.automation_id != auto_id:
                continue
            if name is not None and i.name != name:
                continue
            if control_type is not None and i.control_type != control_type:
                continue
            hits.append((e, p))
    return hits


def live_windows(process: str):
    try:
        from pywinauto import Desktop
        import psutil
    except ImportError:
        die("pywinauto and psutil are needed (tools\\pc\\requirements-uia.txt, Windows only)", 3)
    out = []
    for w in Desktop(backend="uia").windows():
        try:
            pname = psutil.Process(w.process_id()).name().lower()
        except Exception:  # a window that closed while listing
            continue
        if process.lower() in pname:
            out.append(w)
    if not out:
        die("no window of a process matching %r" % process, 3)
    return out


def main(argv=None, windows_for=None) -> int:
    ap = argparse.ArgumentParser(prog="sktr_uia.py")
    sub = ap.add_subparsers(dest="cmd", required=True)
    d = sub.add_parser("dump")
    d.add_argument("process")
    d.add_argument("out")
    d.add_argument("--depth", type=int, default=8)
    f = sub.add_parser("find")
    f.add_argument("process")
    f.add_argument("--auto-id")
    f.add_argument("--name")
    f.add_argument("--control-type")
    f.add_argument("--from-dump")
    i = sub.add_parser("invoke")
    i.add_argument("process")
    i.add_argument("--auto-id", required=True)
    i.add_argument("--unproven-invoke", action="store_true")
    a = ap.parse_args(argv)
    get = windows_for or live_windows
    if a.cmd == "dump":
        t0 = time.time()
        lines = dump_lines(get(a.process), a.depth)
        lines.append("SUMMARY elements=%d seconds=%.1f" % (sum(1 for l in lines if not l.startswith("===")), time.time() - t0))
        out = guard_write(Path(a.out))
        write_text_lf(out, "\n".join(lines) + "\n")
        print(lines[-1])
        return 0
    if a.cmd == "find":
        wins = parse_dump(read_text(a.from_dump)) if a.from_dump else get(a.process)
        hits = find(wins, a.auto_id, a.name, a.control_type)
        for e, p in hits:
            ei = e.element_info
            print("FOUND %s name=%r auto_id=%r path=%s" % (ei.control_type, ei.name, ei.automation_id, " > ".join(p)))
        print("MATCHES=%d" % len(hits))
        return 0 if hits else 1
    if not a.unproven_invoke:
        print("ERROR: invoking a control is not proven by WP-205 (P9 proved reads only); pass --unproven-invoke and "
              "record the run as a new probe", file=sys.stderr)
        return 4
    hits = find(get(a.process), a.auto_id)
    if len(hits) != 1:
        print("ERROR: %d elements with auto_id %r (need exactly one)" % (len(hits), a.auto_id), file=sys.stderr)
        return 1
    hits[0][0].invoke()
    print("INVOKED %s" % a.auto_id)
    return 0


def entry(argv=None) -> int:
    try:
        return main(argv)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 9


if __name__ == "__main__":
    sys.exit(entry())
