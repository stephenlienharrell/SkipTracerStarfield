"""Parser for case files tests\\pc\\cases\\<line ID>.txt (plan/03 §4.2; format in tools/pc/CASE-FORMAT.md).

A case file is plain text, CRLF or LF, one directive per line, `KEY: value`. Keys are case-insensitive.
Lines starting with # and blank lines are ignored. Used by sktr_log.py check and sktr_bat.py.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

from sktr_common import read_lines

SINGLE_KEYS = {"id", "title", "tag", "save", "profile", "verified", "pass", "confidence", "slot"}
MULTI_KEYS = {"step", "console", "wait", "shot", "clip", "log", "manual", "note", "uses"}

# LOG: <op> [n] /regex/flags   or   LOG: errors <n>   or   LOG: state <key>=<value>
_LOG_RE = re.compile(r"^(exactly|at-least|at-most|none)\s+(?:(\d+)\s+)?/(.*)/([is]*)\s*$", re.I)
_ERR_RE = re.compile(r"^errors\s+(\d+)\s*$", re.I)
_STATE_RE = re.compile(r"^state\s+([^=\s]+)=(.*)$", re.I)


@dataclass
class LogExpect:
    op: str  # exactly | at-least | at-most | none | errors | state
    count: int = 0
    pattern: str = ""
    flags: str = ""
    key: str = ""
    value: str = ""
    raw: str = ""


@dataclass
class Case:
    id: str = ""
    fields: dict = field(default_factory=dict)
    steps: list = field(default_factory=list)  # ordered (key, value) for step/console/wait/shot/clip/manual
    logs: list = field(default_factory=list)
    errors: list = field(default_factory=list)

    def console_visits(self) -> list[list[str]]:
        """Consecutive CONSOLE lines form one console visit; any other step closes the visit."""
        visits: list[list[str]] = []
        current: list[str] = []
        for key, value in self.steps:
            if key == "console":
                current.append(value)
            elif current:
                visits.append(current)
                current = []
        if current:
            visits.append(current)
        return visits


def parse_log_expect(text: str) -> LogExpect:
    raw = text.strip()
    m = _LOG_RE.match(raw)
    if m:
        op = m.group(1).lower()
        if op != "none" and m.group(2) is None:
            raise ValueError("LOG %s needs a count: %r" % (op, raw))
        count = int(m.group(2) or 0)
        re.compile(m.group(3))  # fail early on a bad pattern
        return LogExpect(op=op, count=count, pattern=m.group(3), flags=m.group(4).lower(), raw=raw)
    m = _ERR_RE.match(raw)
    if m:
        return LogExpect(op="errors", count=int(m.group(1)), raw=raw)
    m = _STATE_RE.match(raw)
    if m:
        return LogExpect(op="state", key=m.group(1), value=m.group(2).strip(), raw=raw)
    raise ValueError("unreadable LOG line: %r" % raw)


def parse_case_text(lines: list[str]) -> Case:
    case = Case()
    for n, line in enumerate(lines, 1):
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        m = re.match(r"^([A-Za-z][A-Za-z-]*)\s*:\s?(.*)$", stripped)
        if not m:
            case.errors.append("line %d: not KEY: value: %r" % (n, stripped))
            continue
        key, value = m.group(1).lower(), m.group(2).strip()
        if key in SINGLE_KEYS:
            if key in case.fields:
                case.errors.append("line %d: %s given twice" % (n, key.upper()))
            case.fields[key] = value
        elif key == "log":
            try:
                case.logs.append(parse_log_expect(value))
            except (ValueError, re.error) as exc:
                case.errors.append("line %d: %s" % (n, exc))
        elif key in MULTI_KEYS:
            case.steps.append((key, value))
        else:
            case.errors.append("line %d: unknown key %s" % (n, key.upper()))
    case.id = case.fields.get("id", "")
    if not case.id:
        case.errors.append("no ID line")
    return case


def parse_case(path) -> Case:
    return parse_case_text(read_lines(path))
