"""sktr_log.py: read Starfield's Papyrus log for Skip Tracer tests (plan/03 §4.1, §8.1, §12; WP-037).

Run through the venv path (never bare python3):
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\sktr_log.py <command> ...

Commands
    mark <ID>                 record the log's byte offset (and our SKTR|MARK|<ID> line if present)
    check <ID> [--case F]     test the case's LOG expectations from the mark (exit 0 pass, 1 fail)
    timeline [--from ID]      our lines with times
    count TEXT [--from ID]    lines containing TEXT (case-insensitive; --regex for a pattern)
    rate [--from ID]          max repeats per minute per line text (our lines; SKTR| lines ignored)
    diff-state [--from ID]    compare two complete `dbg dump` blocks (default: the last two)
    roster-diff [--from ID]   the same, roster keys only, grouped by entry
    summary [--from ID]       bad-pattern hits (after the vanilla baseline), stack dumps, our timeline
    state [--from ID]         print the last complete dump (with --wait: wait for its END line)
    wait REGEX [--from ID]    wait for a line (the log is buffered; plan/03 §12), 30 s limit
    hb [--from ID]            SKTR|HB|late_ms percentiles (G-28 latency, plan/03 §4.4)
    frametimes CSV            PresentMon CSV: average fps, 1% low, 99th percentile frame time

Matching (audit TP-25): our lines are found without case (`sktr`, `SkTr`, `SKTR`), by the SkTr:Log system
tags at the start of a line ([Core], [Ledger], [Director] ... [Debug], plan/03 §12) and by our medium
slot (`--slot FD01` or `--report <SkTr_Report output>`; FD00 is SFBGS003's fixed slot and is never ours).

Rotation: the game renames Papyrus.0.log to Papyrus.1.log (then .2 ...) at each start. A mark stores
the first line of the file it was taken in; reading from a mark follows that file to whatever index it
has now and then reads every newer file, so a mark survives quits and relaunches.

Exit codes: 0 ok/pass, 1 check failed or bad hits found, 2 usage or missing input, 3 incomplete dump.
"""

from __future__ import annotations

import argparse
import datetime as _dt
import json
import os
import re
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import SafetyError, dev_path, die, guard_write, read_lines, write_text_lf  # noqa: E402

LOG_NAME_RE = re.compile(r"^papyrus\.(\d+)\.log$", re.I)
# Two timestamp forms: "[12/09/2026 - 10:20:11PM] text" (older builds, the WP-037 fixtures) and "[16:37:29] text", which
# the retail game writes (WP-005 bor evidence, 2026-12-10; WP-006 edit). The date groups are None in the retail form.
TS_RE = re.compile(r"^\[(?:(\d{1,2})/(\d{1,2})/(\d{4}) - )?(\d{1,2}):(\d{2}):(\d{2})\s*([AP]M)?\]\s?(.*)$", re.I)
SKTR_RE = re.compile(r"SKTR\|", re.I)
OURS_RE = re.compile(r"sktr", re.I)
# The per-system tags SkTr:Log writes at the start of a line (plan/03 §12; F-02). [Proto] is the gate prototypes'.
OUR_TAGS_RE = re.compile(r"^\[(?:Core|Ledger|Director|Roster|Enc|Capture|Device|Alerts|Sides|Boards|Story|Kidnap|Debug|Proto)\]", re.I)
SUSPENDED_RE = re.compile(r"Suspended stack count is over our warning threshold", re.I)
DEFAULT_PATTERNS = Path(__file__).resolve().parent / "sktr_log_badpatterns.txt"
REPO_BASELINE = Path(__file__).resolve().parent.parent.parent / "tests" / "logs" / "vanilla-baseline.log"


# ---------------------------------------------------------------------------- reading

@dataclass
class Entry:
    file: str
    offset: int
    ts: _dt.datetime | None
    text: str
    cont: list = field(default_factory=list)  # continuation lines (stack frames) without a time stamp

    def all_text(self) -> str:
        return "\n".join([self.text] + self.cont)


def default_log_dir() -> Path:
    env = os.environ.get("SKTR_LOG_DIR")
    if env:
        return Path(env)
    home = Path(os.environ.get("USERPROFILE") or Path.home())
    return home / "Documents" / "My Games" / "Starfield" / "Logs" / "Script"


def rotation_files(log_dir: Path) -> list[Path]:
    """Papyrus.N.log files, oldest first (highest index first)."""
    found = []
    if log_dir.is_dir():
        for p in log_dir.iterdir():
            m = LOG_NAME_RE.match(p.name)
            if m and p.is_file():
                found.append((int(m.group(1)), p))
    return [p for _, p in sorted(found, key=lambda t: -t[0])]


def file_identity(path: Path) -> str:
    """The first line of a log file (the 'log opened' line with its time stamp)."""
    try:
        with open(path, "rb") as fh:
            return fh.readline(512).decode("utf-8", "replace").strip()
    except OSError:
        return ""


def parse_ts(m) -> _dt.datetime | None:
    month, day, year, hh, mm, ss, ampm = m.group(1, 2, 3, 4, 5, 6, 7)
    hh = int(hh)
    if ampm:
        ampm = ampm.upper()
        if ampm == "PM" and hh != 12:
            hh += 12
        if ampm == "AM" and hh == 12:
            hh = 0
    if year is None:
        # retail form: time of day only; dated today (a log that runs past midnight is read as one day)
        today = _dt.date.today()
        year, month, day = today.year, today.month, today.day
    try:
        return _dt.datetime(int(year), int(month), int(day), hh, int(mm), int(ss))
    except ValueError:
        return None


def read_entries(path: Path, start: int = 0) -> list[Entry]:
    """Entries from byte offset `start`. CRLF or LF; a partial last line is kept (the log is buffered)."""
    entries: list[Entry] = []
    with open(path, "rb") as fh:
        fh.seek(start)
        data = fh.read()
    pos = start
    for raw in data.splitlines(keepends=True):
        line = raw.decode("utf-8", "replace").rstrip("\r\n")
        m = TS_RE.match(line)
        if m:
            entries.append(Entry(str(path), pos, parse_ts(m), m.group(8)))
        elif entries and line.strip():
            entries[-1].cont.append(line.rstrip())
        elif line.strip():
            entries.append(Entry(str(path), pos, None, line.rstrip()))
        pos += len(raw)
    return entries


# ---------------------------------------------------------------------------- marks

def state_dir(args) -> Path:
    if getattr(args, "state_dir", None):
        return Path(args.state_dir)
    return Path(os.environ.get("SKTR_STATE_DIR") or dev_path("evidence", "marks"))


def safe_id(case_id: str) -> str:
    if not re.match(r"^[A-Za-z0-9][A-Za-z0-9_.-]*$", case_id):
        die("bad line ID %r (letters, digits, - _ . only)" % case_id)
    return case_id


def find_marker(files: list[Path], case_id: str):
    """Last SKTR|MARK|<ID> line across the rotation files: (file, offset just after it)."""
    want = "SKTR|MARK|" + case_id
    hit = None
    for f in files:
        for e in read_entries(f):
            p = e.text.upper().find("SKTR|MARK|")
            if p >= 0 and e.text[p:].strip().upper() == want.upper():
                hit = (f, e.offset)
    if not hit:
        return None
    f, off = hit
    with open(f, "rb") as fh:  # start just after the marker line
        fh.seek(off)
        fh.readline()
        return f, fh.tell()


def cmd_mark(args) -> int:
    case_id = safe_id(args.id)
    log_dir = Path(args.log_dir) if args.log_dir else default_log_dir()
    files = rotation_files(log_dir)
    current = log_dir / "Papyrus.0.log"
    rec = {"id": case_id, "time": _dt.datetime.now().isoformat(timespec="seconds"), "log_dir": str(log_dir)}
    if current.is_file():
        rec.update(identity=file_identity(current), offset=current.stat().st_size, file=current.name)
    else:
        rec.update(identity="", offset=0, file="")
    marker = find_marker(files, case_id)
    if marker:
        rec.update(marker_identity=file_identity(marker[0]), marker_offset=marker[1])
    out = state_dir(args)
    guard_write(out)
    out.mkdir(parents=True, exist_ok=True)
    write_text_lf(out / (case_id + ".json"), json.dumps(rec, indent=2) + "\n")
    print("MARK %s file=%s offset=%d marker=%s" % (case_id, rec["file"] or "-", rec["offset"], "yes" if marker else "no"))
    return 0


def segments_from(log_dir: Path, identity: str, offset: int, since: _dt.datetime | None):
    """(file, start offset) pairs to read for a mark, oldest first."""
    files = rotation_files(log_dir)
    idx = None
    if identity:
        for i, f in enumerate(files):
            if file_identity(f) == identity:
                idx = i
    if idx is not None:
        return [(files[idx], offset)] + [(f, 0) for f in files[idx + 1:]]
    # Marked file gone or no log at mark time: every file opened at or after the mark.
    out = []
    for f in files:
        m = TS_RE.match(file_identity(f))
        opened = parse_ts(m) if m else None
        if since is None or (opened and opened >= since - _dt.timedelta(seconds=1)):
            out.append((f, 0))
    return out


def load_from(args) -> list[Entry]:
    """Entries to read: explicit --log files, else from the mark (--from ID), else the current log."""
    if getattr(args, "log", None):
        out = []
        for p in args.log:
            if not Path(p).is_file():
                die("no such log: %s" % p)
            out.extend(read_entries(Path(p)))
        return out
    log_dir = Path(args.log_dir) if args.log_dir else default_log_dir()
    case_id = getattr(args, "from_id", None)
    if not case_id:
        cur = log_dir / "Papyrus.0.log"
        if not cur.is_file():
            die("no log at %s (use --log or --log-dir)" % cur)
        return read_entries(cur)
    case_id = safe_id(case_id)
    rec_path = state_dir(args) / (case_id + ".json")
    if rec_path.is_file():
        rec = json.loads(rec_path.read_text(encoding="utf-8"))
        since = _dt.datetime.fromisoformat(rec["time"]) if rec.get("time") else None
        if rec.get("marker_identity"):
            segs = segments_from(log_dir, rec["marker_identity"], rec["marker_offset"], since)
        else:
            segs = segments_from(log_dir, rec.get("identity", ""), rec.get("offset", 0), since)
    else:
        marker = find_marker(rotation_files(log_dir), case_id)
        if not marker:
            die("no mark for %s: neither %s nor a SKTR|MARK|%s line" % (case_id, rec_path, case_id))
        segs = segments_from(log_dir, file_identity(marker[0]), marker[1], None)
    out = []
    for f, start in segs:
        out.extend(read_entries(f, start))
    return out


# ---------------------------------------------------------------------------- matching

def norm_slot(slot: str | None) -> str | None:
    if not slot:
        return None
    s = slot.strip().upper()
    if not re.match(r"^FD[0-9A-F]{2}$", s):
        die("bad slot %r: give FD plus two hex digits as SF1Edit reports it (SLOT=FDxx)" % slot)
    if s == "FD00":
        die("FD00 is SFBGS003.esm's fixed slot, never ours")
    return s


def slot_from_args(args) -> str | None:
    if getattr(args, "slot", None):
        return norm_slot(args.slot)
    rep = getattr(args, "report", None)
    if rep:
        for line in read_lines(rep):
            m = re.search(r"\bSLOT=(FD[0-9A-Fa-f]{2})\b", line)
            if m:
                return norm_slot(m.group(1))
        die("no SLOT=FDxx in %s" % rep)
    if os.environ.get("SKTR_SLOT"):
        return norm_slot(os.environ["SKTR_SLOT"])
    return None


def ours_matcher(slot: str | None):
    slot_re = re.compile(r"(?<![0-9A-F])%s[0-9A-F]{4}(?![0-9A-F])" % slot, re.I) if slot else None

    def is_ours(text: str) -> bool:
        if OURS_RE.search(text) or OUR_TAGS_RE.match(text):
            return True
        return bool(slot_re and slot_re.search(text))

    return is_ours


# ---------------------------------------------------------------------------- SKTR| lines

def parse_sktr(text: str):
    """('MARK', ['E1-F02']) style tuple for a SKTR| line, else None. Case-insensitive prefix."""
    p = text.upper().find("SKTR|")
    if p < 0:
        return None
    rest = text[p + 5:].strip()
    kind, _, tail = rest.partition("|")
    kind = kind.upper()
    if kind == "STATE":
        head = tail.split("|", 1)[0].upper()
        if head in ("BEGIN", "END"):
            return kind, [head] + tail.split("|")[1:]
        key, eq, value = tail.partition("=")
        if not eq or not key or "|" in key:
            return kind, ["BAD", tail]
        return kind, ["KV", key.strip(), value]
    return kind, tail.split("|") if tail else []


@dataclass
class Dump:
    id: str
    pairs: list = field(default_factory=list)  # (key, value) in order
    declared: int = -1
    complete: bool = False
    problem: str = ""

    def as_dict(self) -> dict:
        out, seen = {}, {}
        for k, v in self.pairs:
            seen[k] = seen.get(k, 0) + 1
            out[k if seen[k] == 1 else "%s[%d]" % (k, seen[k])] = v
        # first occurrence of a repeated key also gets [1] so repeated keys line up
        for k, n in seen.items():
            if n > 1:
                out["%s[1]" % k] = out.pop(k)
        return out


def kv(fields: list, name: str) -> str | None:
    for f in fields:
        k, eq, v = f.partition("=")
        if eq and k.strip().lower() == name:
            return v.strip()
    return None


def extract_dumps(entries: list[Entry]) -> list[Dump]:
    dumps: list[Dump] = []
    cur: Dump | None = None
    for e in entries:
        parsed = parse_sktr(e.text)
        if not parsed or parsed[0] != "STATE":
            continue
        fields = parsed[1]
        if fields[0] == "BEGIN":
            if cur:
                cur.problem = "BEGIN id=%s before END" % kv(fields[1:], "id")
                dumps.append(cur)
            cur = Dump(id=kv(fields[1:], "id") or "?")
        elif fields[0] == "END":
            if not cur:
                continue
            end_id = kv(fields[1:], "id")
            lines = kv(fields[1:], "lines")
            cur.declared = int(lines) if lines and lines.isdigit() else -1
            if end_id != cur.id:
                cur.problem = "END id=%s does not match BEGIN id=%s" % (end_id, cur.id)
            elif cur.declared != len(cur.pairs):
                cur.problem = "END says lines=%s but %d key=value lines were read" % (lines, len(cur.pairs))
            else:
                cur.complete = True
            dumps.append(cur)
            cur = None
        elif fields[0] == "KV":
            if cur:
                cur.pairs.append((fields[1], fields[2]))
        elif cur:
            cur.problem = "unreadable STATE line: %s" % fields[1]
    if cur:
        cur.problem = cur.problem or "no END line yet (the log is buffered: wait for SKTR|STATE|END)"
        dumps.append(cur)
    return dumps


# ---------------------------------------------------------------------------- bad patterns

def load_patterns(path: Path) -> list[tuple[str, re.Pattern]]:
    pats = []
    for n, line in enumerate(read_lines(path), 1):
        s = line.strip()
        if not s or s.startswith("#"):
            continue
        cls, sep, rx = s.partition("|")
        if not sep or not cls.strip() or not rx.strip():
            die("%s line %d: want class|regex" % (path, n))
        pats.append((cls.strip(), re.compile(rx.strip(), re.I)))
    if not pats:
        die("no patterns in %s" % path)
    return pats


def classify(entry: Entry, pats) -> str | None:
    for cls, rx in pats:
        if rx.search(entry.text):
            return cls
    return None


_ID_RE = re.compile(r"\b(?:0x)?[0-9A-F]{8}\b", re.I)
_NUM_RE = re.compile(r"\d+")


def norm_for_baseline(text: str) -> str:
    t = _ID_RE.sub("<id>", text)
    t = _NUM_RE.sub("#", t)
    return re.sub(r"\s+", " ", t).strip().lower()


def bad_hits(entries: list[Entry], pats, is_ours):
    """[(class, ours, entry)] for every entry whose head line matches a bad pattern."""
    out = []
    for e in entries:
        cls = classify(e, pats)
        if cls:
            out.append((cls, is_ours(e.all_text()), e))
    return out


def subtract_baseline(hits, baseline_entries, pats, is_ours):
    """Remove hits that are not ours and whose normalised text also occurs in the baseline."""
    base = {norm_for_baseline(e.text) for cls, ours, e in bad_hits(baseline_entries, pats, is_ours)}
    kept, removed = [], 0
    for cls, ours, e in hits:
        if not ours and norm_for_baseline(e.text) in base:
            removed += 1
        else:
            kept.append((cls, ours, e))
    return kept, removed


def baseline_entries(args) -> list[Entry]:
    if getattr(args, "no_baseline", False):
        return []
    path = Path(args.baseline) if getattr(args, "baseline", None) else REPO_BASELINE
    if not path.is_file():
        if getattr(args, "baseline", None):
            die("no baseline at %s" % path)
        print("NOTE: no vanilla baseline at %s; nothing subtracted" % path)
        return []
    return read_entries(path)


# ---------------------------------------------------------------------------- commands

def fmt_ts(e: Entry) -> str:
    return e.ts.strftime("%H:%M:%S") if e.ts else "--:--:--"


def cmd_timeline(args) -> int:
    is_ours = ours_matcher(slot_from_args(args))
    n = 0
    for e in load_from(args):
        if is_ours(e.all_text()):
            print("%s  %s" % (fmt_ts(e), e.text))
            n += 1
    print("TIMELINE lines=%d" % n)
    return 0


def cmd_count(args) -> int:
    rx = re.compile(args.text if args.regex else re.escape(args.text), re.I)
    is_ours = ours_matcher(slot_from_args(args))
    n = sum(1 for e in load_from(args) if rx.search(e.text) and (not args.ours or is_ours(e.all_text())))
    print("COUNT %d" % n)
    return 0


def max_per_window(times: list[_dt.datetime], window: float) -> int:
    best, j = 0, 0
    for i in range(len(times)):
        while (times[i] - times[j]).total_seconds() >= window:
            j += 1
        best = max(best, i - j + 1)
    return best


def cmd_rate(args) -> int:
    is_ours = ours_matcher(slot_from_args(args))
    entries = load_from(args)
    groups: dict[str, list] = {}
    for e in entries:
        if not e.ts or SKTR_RE.search(e.text) or not is_ours(e.all_text()):
            continue
        groups.setdefault(e.text.strip(), []).append(e.ts)
    stacks = sum(1 for e in entries if SUSPENDED_RE.search(e.text))
    rows = sorted(((max_per_window(sorted(t), args.window), txt) for txt, t in groups.items()), reverse=True)
    over = [r for r in rows if r[0] > args.max]
    for r, txt in rows[: args.top]:
        print("%4d/min  %s%s" % (r, txt, "   <-- over" if r > args.max else ""))
    print("RATE texts=%d max=%d over=%d stack_dumps=%d" % (len(rows), rows[0][0] if rows else 0, len(over), stacks))
    return 1 if over or stacks else 0


def two_dumps(args):
    dumps = extract_dumps(load_from(args))
    bad = [d for d in dumps if not d.complete]
    for d in bad:
        print("INCOMPLETE dump id=%s: %s" % (d.id, d.problem))
    good = [d for d in dumps if d.complete]
    if args.a or args.b:
        pick = {d.id: d for d in good}
        if args.a not in pick or args.b not in pick:
            die("dump ids %s/%s not both complete (have: %s)" % (args.a, args.b, ",".join(pick) or "none"), 3)
        return pick[args.a], pick[args.b]
    if len(good) < 2:
        die("need two complete dumps after the mark, found %d" % len(good), 3)
    return good[-2], good[-1]


def diff_dicts(a: dict, b: dict, keep=lambda k: True):
    added = {k: b[k] for k in b if k not in a and keep(k)}
    removed = {k: a[k] for k in a if k not in b and keep(k)}
    changed = {k: (a[k], b[k]) for k in a if k in b and a[k] != b[k] and keep(k)}
    return added, removed, changed


def cmd_diff_state(args) -> int:
    a, b = two_dumps(args)
    added, removed, changed = diff_dicts(a.as_dict(), b.as_dict())
    for k in sorted(changed):
        print("~ %s: %s -> %s" % (k, changed[k][0], changed[k][1]))
    for k in sorted(added):
        print("+ %s=%s" % (k, added[k]))
    for k in sorted(removed):
        print("- %s=%s" % (k, removed[k]))
    print("DIFF a=%s b=%s changed=%d added=%d removed=%d" % (a.id, b.id, len(changed), len(added), len(removed)))
    return 0


ROSTER_RE = re.compile(r"^roster(?:[._\[]|$)", re.I)


def roster_entry(key: str) -> str:
    m = re.match(r"^roster[._]([^._=\[]+)", key, re.I)
    return m.group(1) if m else key


def cmd_roster_diff(args) -> int:
    a, b = two_dumps(args)
    added, removed, changed = diff_dicts(a.as_dict(), b.as_dict(), keep=lambda k: bool(ROSTER_RE.match(k)))
    by_entry: dict[str, list[str]] = {}
    for k, (x, y) in changed.items():
        by_entry.setdefault(roster_entry(k), []).append("~ %s: %s -> %s" % (k, x, y))
    for k, v in added.items():
        by_entry.setdefault(roster_entry(k), []).append("+ %s=%s" % (k, v))
    for k, v in removed.items():
        by_entry.setdefault(roster_entry(k), []).append("- %s=%s" % (k, v))
    for entry in sorted(by_entry):
        print("[%s]" % entry)
        for line in sorted(by_entry[entry]):
            print("  " + line)
    print("ROSTER-DIFF a=%s b=%s entries_changed=%d" % (a.id, b.id, len(by_entry)))
    return 0


def summarize(entries, args):
    pats = load_patterns(Path(args.patterns) if getattr(args, "patterns", None) else DEFAULT_PATTERNS)
    is_ours = ours_matcher(slot_from_args(args))
    hits = bad_hits(entries, pats, is_ours)
    kept, removed = subtract_baseline(hits, baseline_entries(args), pats, is_ours)
    stacks = sum(1 for e in entries if SUSPENDED_RE.search(e.text))
    return kept, removed, stacks, is_ours


def cmd_summary(args) -> int:
    entries = load_from(args)
    kept, removed, stacks, is_ours = summarize(entries, args)
    ours_lines = [e for e in entries if is_ours(e.all_text())]
    tags: dict[str, int] = {}
    for e in ours_lines:
        m = re.match(r"^\[(\w+)\]", e.text) or re.match(r"^SKTR\|(\w+)", e.text, re.I)
        tag = m.group(1) if m else "other"
        tags[tag] = tags.get(tag, 0) + 1
    for cls, ours, e in kept:
        print("HIT %s %s %s  %s" % (cls, "sktr" if ours else "vanilla", fmt_ts(e), e.text))
        for c in e.cont[:6]:
            print("      " + c.strip())
    print("TAGS " + " ".join("%s=%d" % kv_ for kv_ in sorted(tags.items())))
    print("SUMMARY entries=%d sktr_lines=%d bad_hits=%d sktr_bad_hits=%d baseline_removed=%d stack_dumps=%d"
          % (len(entries), len(ours_lines), len(kept), sum(1 for h in kept if h[1]), removed, stacks))
    return 1 if kept else 0


def cmd_state(args) -> int:
    deadline = time.monotonic() + (args.wait or 0)
    while True:
        dumps = extract_dumps(load_from(args))
        good = [d for d in dumps if d.complete and (not args.id or d.id == args.id)]
        if good or time.monotonic() >= deadline:
            break
        time.sleep(0.5)
    if not good:
        for d in dumps:
            print("INCOMPLETE dump id=%s: %s" % (d.id, d.problem))
        print("STATE none complete")
        return 3
    d = good[-1]
    for k, v in d.pairs:
        print("%s=%s" % (k, v))
    print("STATE id=%s lines=%d complete" % (d.id, len(d.pairs)))
    return 0


def cmd_wait(args) -> int:
    rx = re.compile(args.regex, re.I)
    deadline = time.monotonic() + args.timeout
    while True:
        n = sum(1 for e in load_from(args) if rx.search(e.text))
        if n >= args.count:
            print("WAIT found=%d" % n)
            return 0
        if time.monotonic() >= deadline:
            print("WAIT timeout found=%d want=%d" % (n, args.count))
            return 1
        time.sleep(0.5)


def percentile(values: list[float], p: float) -> float:
    v = sorted(values)
    if not v:
        return float("nan")
    k = (len(v) - 1) * p / 100.0
    lo, hi = int(k), min(int(k) + 1, len(v) - 1)
    return v[lo] + (v[hi] - v[lo]) * (k - lo)


def cmd_hb(args) -> int:
    vals = []
    for e in load_from(args):
        parsed = parse_sktr(e.text)
        if parsed and parsed[0] == "HB":
            v = kv(parsed[1], "late_ms")
            if v is not None and re.match(r"^-?\d+(\.\d+)?$", v):
                vals.append(float(v))
    if not vals:
        print("HB none")
        return 1
    print("HB n=%d median=%.0f p95=%.0f max=%.0f" % (len(vals), percentile(vals, 50), percentile(vals, 95), max(vals)))
    return 0


def cmd_frametimes(args) -> int:
    import csv
    with open(args.csv, "r", encoding="utf-8-sig", errors="replace", newline="") as fh:
        rows = list(csv.DictReader(fh))
    col = next((c for c in ("MsBetweenPresents", "FrameTime", "msBetweenPresents") if rows and c in rows[0]), None)
    if not col:
        die("no MsBetweenPresents or FrameTime column in %s" % args.csv)
    ms = [float(r[col]) for r in rows if r.get(col) not in (None, "", "NA")]
    if not ms:
        die("no frame times in %s" % args.csv)
    avg_fps = 1000.0 / (sum(ms) / len(ms))
    worst = sorted(ms, reverse=True)[: max(1, len(ms) // 100)]
    low1 = 1000.0 / (sum(worst) / len(worst))
    print("FRAMES n=%d avg_fps=%.1f low1_fps=%.1f p99_ms=%.2f" % (len(ms), avg_fps, low1, percentile(ms, 99)))
    return 0


def evaluate(case_logs, entries, args) -> list[tuple[bool, str]]:
    results = []
    kept = None
    for x in case_logs:
        if x.op in ("exactly", "at-least", "at-most", "none"):
            flags = re.I if "i" in x.flags else 0
            rx = re.compile(x.pattern, flags)
            n = sum(1 for e in entries if rx.search(e.text))
            ok = {"exactly": n == x.count, "at-least": n >= x.count, "at-most": n <= x.count, "none": n == 0}[x.op]
            results.append((ok, "%s (found %d)" % (x.raw, n)))
        elif x.op == "errors":
            if kept is None:
                kept, _, _, _ = summarize(entries, args)
            results.append((len(kept) <= x.count, "%s (found %d bad-pattern hits after the baseline)" % (x.raw, len(kept))))
        elif x.op == "state":
            dumps = [d for d in extract_dumps(entries) if d.complete]
            got = dumps[-1].as_dict().get(x.key) if dumps else None
            results.append((got == x.value, "%s (last complete dump: %s)" % (x.raw, "none" if not dumps else got)))
    return results


def cmd_check(args) -> int:
    from sktr_case import parse_case, parse_log_expect

    logs = []
    if args.case:
        case = parse_case(args.case)
        if case.errors:
            die("case file %s: %s" % (args.case, "; ".join(case.errors)))
        if case.id != args.id:
            die("case file ID %s is not %s" % (case.id, args.id))
        logs.extend(case.logs)
        if not args.slot and case.fields.get("slot"):
            args.slot = case.fields["slot"]
    for spec in args.expect or []:
        logs.append(parse_log_expect(spec))
    if not logs:
        die("no LOG expectations (give --case or --expect)")
    args.from_id = args.id
    entries = load_from(args)
    results = evaluate(logs, entries, args)
    for ok, msg in results:
        print("%s  %s" % ("PASS" if ok else "FAIL", msg))
    passed = all(ok for ok, _ in results)
    print("CHECK %s %s" % (args.id, "PASS" if passed else "FAIL"))
    return 0 if passed else 1


# ---------------------------------------------------------------------------- CLI

def build_parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(prog="sktr_log.py", description=__doc__.split("\n")[0])
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--log-dir", help="folder with Papyrus.N.log (default: Documents\\My Games\\Starfield\\Logs\\Script)")
    common.add_argument("--state-dir", help="where marks are kept (default E:\\SkipTracerDev\\evidence\\marks)")
    common.add_argument("--log", action="append", help="read these files instead of the live log (repeatable)")
    common.add_argument("--slot", help="our medium slot, FDxx, as SF1Edit reports it")
    common.add_argument("--report", help="a SkTr_Report output holding SLOT=FDxx")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("mark", parents=[common]); p.add_argument("id"); p.set_defaults(fn=cmd_mark)
    p = sub.add_parser("check", parents=[common]); p.add_argument("id"); p.add_argument("--case")
    p.add_argument("--expect", action="append", help='a LOG spec, e.g. "exactly 1 /\\[Core\\] init/"')
    p.add_argument("--baseline"); p.add_argument("--no-baseline", action="store_true"); p.add_argument("--patterns")
    p.set_defaults(fn=cmd_check)
    p = sub.add_parser("timeline", parents=[common]); p.add_argument("--from", dest="from_id"); p.set_defaults(fn=cmd_timeline)
    p = sub.add_parser("count", parents=[common]); p.add_argument("text"); p.add_argument("--from", dest="from_id")
    p.add_argument("--regex", action="store_true"); p.add_argument("--ours", action="store_true"); p.set_defaults(fn=cmd_count)
    p = sub.add_parser("rate", parents=[common]); p.add_argument("from_id", nargs="?")
    p.add_argument("--max", type=int, default=1); p.add_argument("--window", type=float, default=60.0)
    p.add_argument("--top", type=int, default=15); p.set_defaults(fn=cmd_rate)
    for name, fn in (("diff-state", cmd_diff_state), ("roster-diff", cmd_roster_diff)):
        p = sub.add_parser(name, parents=[common]); p.add_argument("--from", dest="from_id")
        p.add_argument("--a"); p.add_argument("--b"); p.set_defaults(fn=fn)
    p = sub.add_parser("summary", parents=[common]); p.add_argument("--from", dest="from_id")
    p.add_argument("--baseline"); p.add_argument("--no-baseline", action="store_true"); p.add_argument("--patterns")
    p.set_defaults(fn=cmd_summary)
    p = sub.add_parser("state", parents=[common]); p.add_argument("--from", dest="from_id"); p.add_argument("--id")
    p.add_argument("--wait", type=float, default=0.0); p.set_defaults(fn=cmd_state)
    p = sub.add_parser("wait", parents=[common]); p.add_argument("regex"); p.add_argument("--from", dest="from_id")
    p.add_argument("--timeout", type=float, default=30.0); p.add_argument("--count", type=int, default=1); p.set_defaults(fn=cmd_wait)
    p = sub.add_parser("hb", parents=[common]); p.add_argument("--from", dest="from_id"); p.set_defaults(fn=cmd_hb)
    p = sub.add_parser("frametimes"); p.add_argument("csv"); p.set_defaults(fn=cmd_frametimes)
    return ap


def main(argv=None) -> int:
    args = build_parser().parse_args(argv)
    return args.fn(args)


def entry(argv=None) -> int:
    try:
        return main(argv)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 9


if __name__ == "__main__":
    sys.exit(entry())
