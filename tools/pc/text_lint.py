"""text_lint.py: lint player-facing text for the hard rules (plan/03 §4.1; WP-037). Runs in the cloud and on bor.

    <python> tools/pc/text_lint.py [rule flags] FILE ...
(on bor <python> is E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe; in the cloud the repo .venv.)

Inputs
  * the SF1Edit text dump (tools/pc/xedit/SkTr_DumpText.pas): tab-separated, header
    `edid sig field speaker run text`;
  * Markdown source sheets (docs/ terminal text tables, story/dialogue files, the release page): every table
    row is linted; a column named Speaker gives the speaker; a column named Line, Text, String, Message or
    Body gives the text (else the whole row); a heading holding "NG+" or "NGP" marks its rows run=ngp;
    every other line (outside code fences) is linted for typos, the banned word and the title only;
  * any other text file: line by line, typos, the banned word and the title only.
TMLM terminal text cannot be dumped (SF1Edit 4.1.5s), so it is linted from the docs/ source sheets
(plan/03 §4.1, audit P-07, TP-07).

Rules (flags; none given = every rule but --cite; --all = every rule; --rules = banned-word, title, d24,
hindsight, mantis-lore; --release = every rule but --cite)
  --typos        misspellings from the list, a doubled word, a double space
  --banned-word  the word D131 bans (carried from D23), in any case or inside a longer word. The flag
                 name plan/02 uses for it is accepted too. The word itself is never written in the repo
                 (BUILDER-COMMON, AGENTS.md); this tool builds it from ROT13 at run time.
  --title        the title "Skip Tracer: Settled Systems" and the file SkipTracer.esm (D131)
  --d24          a hunter's line that names another hunter or says an NPC changed because of another (D24, D139)
  --hindsight    Merriday's run-1 lines carry hindsight-only tells, no overt Starborn reveal (D168)
  --mantis-lore  the Mantis before the player was Doriane Voclain; the lair is hers; Leon is her son (D160)
  --cite         every Markdown table row cites a D-ID (dump rows carry none)
Rule data: tools/pc/text_lint_rules.json (hunter names: update from docs/roster.md once WP-031 writes it).
Output: one `FLAG <rule> <where> <message> | <text>` line per finding, then
`TEXT-LINT files=<n> strings=<n> flags=<n> <rule>=<n> ...`. Exit 0 clean, 1 flagged, 2 usage.
"""

from __future__ import annotations

import argparse
import codecs
import json
import re
import sys
from dataclasses import dataclass
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import die, read_lines  # noqa: E402

RULES_FILE = Path(__file__).resolve().parent / "text_lint_rules.json"
ALL_RULES = ("typos", "banned-word", "title", "d24", "hindsight", "mantis-lore", "cite")
# The plan/02 CHECK lines spell this flag with the banned word; it is decoded here so the repo never holds it.
BANNED_FLAG = "--" + codecs.decode("arzrfvf", "rot13")
TEXT_COLS = ("line", "text", "string", "message", "body", "copy")


@dataclass
class Item:
    where: str
    text: str
    speaker: str = ""
    run: str = "1"
    row: bool = False      # a table row or dump row (the story rules apply)
    raw_row: str = ""
    table: bool = False    # a Markdown table row (the cite rule applies)


def compile_list(entries) -> list:
    return [(re.compile(e["re"], re.I if "i" in e.get("flags", "") else 0), e["msg"]) for e in entries]


class Linter:
    def __init__(self, rules: dict, enabled: set):
        self.enabled = enabled
        self.hunters = rules["hunters"]
        for h in self.hunters:
            h["_re"] = [re.compile(r"(?<![\w'])%s(?![\w])" % re.escape(n)) for n in h["names"] + h["nicknames"]]
        self.d24_changed = compile_list(rules["d24_changed"])
        self.banned = compile_list(rules["banned_word"])
        self.title = compile_list(rules["title"])
        self.hindsight = compile_list(rules["hindsight"])
        self.hindsight_speakers = [s.lower() for s in rules["hindsight_speakers"]]
        self.mantis = compile_list(rules["mantis_lore"])
        self.typos = re.compile(r"\b(%s)\b" % "|".join(map(re.escape, rules["typos"])), re.I)
        self.cite = re.compile(rules["cite"]["re"])
        self.cite_msg = rules["cite"]["msg"]

    def speaker_hunter(self, speaker: str):
        s = re.sub(r"[^a-z0-9]", "", speaker.lower())
        if not s or s in ("-", "player", "text"):
            return None
        for h in self.hunters:
            if any(k in s for k in h["speaker"]):
                return h
        return None

    def lint(self, it: Item) -> list[tuple[str, str]]:
        out = []
        t = it.text
        if "typos" in self.enabled:
            for m in self.typos.finditer(t):
                out.append(("typos", "misspelling %r" % m.group(1)))
            for m in re.finditer(r"\b(\w+)\s+\1\b", t, re.I):
                if m.group(1).lower() not in ("that", "had", "is"):
                    out.append(("typos", "doubled word %r" % m.group(1)))
            if re.search(r"\S  +\S", t):
                out.append(("typos", "double space"))
        for rule, pats in (("banned-word", self.banned), ("title", self.title)):
            if rule in self.enabled:
                for rx, msg in pats:
                    if rx.search(t):
                        out.append((rule, msg))
        if "mantis-lore" in self.enabled:
            for rx, msg in self.mantis:
                if rx.search(t):
                    out.append(("mantis-lore", msg))
        if it.row:
            h = self.speaker_hunter(it.speaker)
            if "d24" in self.enabled and h:
                for other in self.hunters:
                    if other is h:
                        continue
                    if any(rx.search(t) for rx in other["_re"]):
                        out.append(("d24", "%s's line names another hunter (%s) (D24, D139)" % (h["key"], other["key"])))
                for rx, msg in self.d24_changed:
                    if rx.search(t):
                        out.append(("d24", msg))
            if "hindsight" in self.enabled and it.run == "1":
                sp = re.sub(r"[^a-z0-9]", "", it.speaker.lower())
                if any(k in sp for k in self.hindsight_speakers):
                    for rx, msg in self.hindsight:
                        if rx.search(t):
                            out.append(("hindsight", msg))
            if "cite" in self.enabled and it.table and not self.cite.search(it.raw_row or t):
                out.append(("cite", self.cite_msg))
        return out


# ---------------------------------------------------------------------------- readers

def split_row(line: str) -> list[str]:
    s = line.strip()
    if s.startswith("|"):
        s = s[1:]
    if s.endswith("|"):
        s = s[:-1]
    return [c.strip() for c in re.split(r"(?<!\\)\|", s)]


def read_dump(path: Path, lines: list[str]) -> list[Item]:
    items = []
    for n, line in enumerate(lines[1:], 2):
        if not line.strip():
            continue
        cols = line.split("\t")
        if len(cols) < 6:
            items.append(Item("%s:%d" % (path.name, n), line, row=True, raw_row=line))
            continue
        edid, sig, field, speaker, run = cols[:5]
        text = "\t".join(cols[5:]).replace("\\n", "\n")
        items.append(Item("%s:%d %s/%s" % (path.name, n, edid, field), text, speaker=speaker, run=run.strip().lower() or "1",
                          row=True, raw_row=line))
    return items


def read_markdown(path: Path, lines: list[str]) -> list[Item]:
    items, header, run, fence = [], None, "1", False
    for n, line in enumerate(lines, 1):
        s = line.strip()
        if s.startswith("```"):
            fence = not fence
            continue
        if fence:
            continue
        if s.startswith("#"):
            run = "ngp" if re.search(r"\bNG\+|\bNGP\b", s) else "1"
            header = None
            items.append(Item("%s:%d" % (path.name, n), s.lstrip("#").strip()))
            continue
        if s.startswith("|"):
            cells = split_row(s)
            if header is None:
                header = [c.lower().strip("* ") for c in cells]
                items.append(Item("%s:%d" % (path.name, n), " ".join(cells)))
                continue
            if all(re.match(r"^:?-{2,}:?$", c) for c in cells if c):
                continue
            row = dict(zip(header, cells))
            text_col = next((c for c in TEXT_COLS if c in row), None)
            text = row[text_col] if text_col else " ".join(cells)
            items.append(Item("%s:%d" % (path.name, n), text, speaker=row.get("speaker", ""), run=run, row=True,
                              raw_row=s, table=True))
            continue
        header = None
        if s:
            items.append(Item("%s:%d" % (path.name, n), s))
    return items


def read_plain(path: Path, lines: list[str]) -> list[Item]:
    return [Item("%s:%d" % (path.name, n), l) for n, l in enumerate(lines, 1) if l.strip()]


def read_any(path: Path) -> list[Item]:
    lines = read_lines(path)
    if lines and [c.strip().lower() for c in lines[0].split("\t")][:6] == ["edid", "sig", "field", "speaker", "run", "text"]:
        return read_dump(path, lines)
    if path.suffix.lower() in (".md", ".markdown"):
        return read_markdown(path, lines)
    return read_plain(path, lines)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="text_lint.py")
    ap.add_argument("files", nargs="+")
    for r in ALL_RULES:
        if r == "banned-word":
            ap.add_argument("--banned-word", BANNED_FLAG, dest="banned_word", action="store_true")
        else:
            ap.add_argument("--" + r, action="store_true")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--rules", action="store_true")
    ap.add_argument("--release", action="store_true")
    ap.add_argument("--rules-file", default=str(RULES_FILE))
    args = ap.parse_args(argv)
    chosen = {r for r in ALL_RULES if getattr(args, r.replace("-", "_"))}
    if args.all:
        chosen |= set(ALL_RULES)
    if args.rules:
        chosen |= {"banned-word", "title", "d24", "hindsight", "mantis-lore"}
    if args.release or not chosen:
        chosen |= set(ALL_RULES) - {"cite"}
    with open(args.rules_file, "r", encoding="utf-8") as fh:
        linter = Linter(json.load(fh), chosen)
    counts = {r: 0 for r in sorted(chosen)}
    n_strings = 0
    for f in args.files:
        p = Path(f)
        if not p.is_file():
            die("no such file: %s" % f)
        for it in read_any(p):
            n_strings += 1
            for rule, msg in linter.lint(it):
                counts[rule] += 1
                print("FLAG %s %s %s | %s" % (rule, it.where, msg, it.text[:160].replace("\n", " ")))
    total = sum(counts.values())
    print("TEXT-LINT files=%d strings=%d flags=%d %s" % (len(args.files), n_strings, total,
                                                         " ".join("%s=%d" % kv for kv in counts.items())))
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main())
