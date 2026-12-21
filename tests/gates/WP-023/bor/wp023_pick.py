"""wp023_pick.py: the splice-piece picker. One delivery per line is a hard rule. Standard library only.

Stephen (b20 listening, clip 1): a splice "combines yelling and talking all into one sentence". From here on, no spliced
line is built from pieces of different deliveries. This module holds the rules and the picker; it runs the same in the
cloud (no audio: per-file delivery classes from delivery/<voice>.csv and the word timings) and on bor (wp023_delivery.py
gives it pieces measured per sentence from the audio, with the measured energy dip at every cut).

Hard rules (violations() names each one; every set that leaves the picker is checked again, and a set with any
violation is never written, built or counted):
  R_ONE     every piece of the line has the same delivery class (quiet, normal, raised, yell), and every piece is measured
  R_SPREAD  the pieces' delivery scores lie within SPREAD of each other (a class edge between two near scores is no
            reason to refuse, two far scores in one class are)
  R_TYPE    a piece that ends where the line has a question mark comes from a question in its source, and a piece from a
            question (rising pitch) never ends a statement or the middle of a phrase
  R_EDGE    a cut inside a source file (not at its start or end) is clean: the next word in the source is at least
            MIN_GAP_S away in the word timing, or the measured energy dip at the cut is at least MIN_DIP_DB. b20: every
            stray syllable the recognizer heard sat at a cut with neither (docs/parts/WP-023/tone-run.md)
  R_YELL    (pieces measured from audio) the piece's own words do not measure as a yell in a set that is not a yell
  R_SIZE    no more pieces than the line may have (3 in person, 5 behind comms, PA or a helmet)
The continuity score (pair()) ranks the sets that pass: the jump in pitch, loudness and spectral tilt at each join.

Measurement only: no generated audio, no AI voice, no ML editing. The speech recognizer only ranks finished sets on bor.

    python wp023_pick.py coverage --index <08-line-index.csv> --timing <timing dir> [--delivery <dir>] --out <json>
    python wp023_pick.py try --timing <dir> [--delivery <dir>] --voice <vt> --text "<line>" [--staging in-person]
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
WP = HERE.parent
DELIVERY = WP / "delivery"

CLASSES = ("quiet", "normal", "raised", "yell")
SPREAD = 1.2  # = 2 x NEAR of the b20 picker: every score within 0.6 of one common level
NEAR = SPREAD / 2
MIN_GAP_S = 0.030  # a pause of 30 ms between two timed words: the cut can sit in silence
MIN_DIP_DB = 6.0  # measured: the quietest 5 ms at the cut is 6 dB under the words around it [Inferred start value;
#                   bor reports the dips of b20's clean and stray-syllable edges to check it: tone-run.md T4]
PIECE_COST, CLASS_COST = 2.5, {"normal": 0.0, "raised": 1.5, "quiet": 2.0, "yell": 4.0}
FILTERED = ("comms", "PA", "helmet", "hail", "after-escape")
RADIO = {"eclipticfemale01"}  # helmet-radio recordings: no pitch can be read (classes.json may add more: "radio")
BEAM, PER_SPAN, KEEP = 200, 60, 60


# ------------------------------------------------------------------ text

def norm_word(w: str) -> str:
    return re.sub(r"[^a-z0-9']", "", w.lower().replace("\u2019", "'")).strip("'")


def stop_of(w: str) -> str:
    """'' inside a phrase, ',' at a comma, '.' at the end of a statement or exclamation, '?' at a question."""
    w = w.rstrip("\"'\u201d)")
    if not w:
        return ""
    if w[-1:] == "?":
        return "?"
    if w[-1:] in ".!":
        return "."
    if w.endswith("..."):
        return "."
    return "," if w[-1:] in ",;:-\u2014\u2026" else ""


def is_end(stop: str) -> bool:
    return stop in (".", "?")


def tokens(text: str) -> list:
    """The line's words with their stops; whisper-style split words ("white -line") stay separate tokens."""
    return [t for t in text.split() if norm_word(t)]


# ------------------------------------------------------------------ rules

def max_pieces(staging: str) -> int:
    s = (staging or "").lower()
    return 5 if any(f.lower() in s for f in FILTERED) and "in-person" not in s else 3


def edge_clean(p: dict, side: str, mode: str = "measured") -> bool:
    """side 'in' or 'out'. A file edge is always clean. mode 'measured': gap or measured dip; 'gap': gap only (the
    cloud's lower bound, no audio); 'off': not checked (the cloud's upper bound)."""
    if mode == "off":
        return True
    gap = p.get("gap_before_s") if side == "in" else p.get("gap_after_s")
    if gap is None:  # start or end of the source file
        return True
    if gap >= MIN_GAP_S:
        return True
    dip = p.get("dip_in_db") if side == "in" else p.get("dip_out_db")
    return mode == "measured" and dip is not None and dip >= MIN_DIP_DB


def type_ok(p: dict, want: str) -> bool:
    """want: the line's stop after this piece ('', ',', '.', '?')."""
    src = p.get("src_stop", "")
    if want == "?":
        return src == "?"
    return src != "?"


def piece_violations(p: dict, want_stop: str, set_class: str | None, yell_cut: float | None, mode: str) -> list:
    out = []
    if p.get("cls") not in CLASSES:
        out.append("R_ONE unmeasured piece %r" % p.get("text"))
    if not type_ok(p, want_stop):
        out.append("R_TYPE %r: source ends %r, the line wants %r" % (p.get("text"), p.get("src_stop"), want_stop))
    for side in ("in", "out"):
        if not edge_clean(p, side, mode):
            out.append("R_EDGE %r: cut %s with gap %s s and dip %s dB" % (p.get("text"), side, p.get("gap_before_s" if side == "in" else "gap_after_s"),
                                                                       p.get("dip_in_db" if side == "in" else "dip_out_db")))
    if yell_cut is not None and set_class != "yell" and p.get("span_score") is not None and p["span_score"] >= yell_cut:
        out.append("R_YELL %r: its own words measure as a yell (%.2f)" % (p.get("text"), p["span_score"]))
    return out


def violations(path: list, text: str, staging: str = "in-person", yell_cut: float | None = None, mode: str = "measured") -> list:
    """Every hard rule a finished set breaks (empty = the set may be built). path: pieces in line order, each with
    'text' (the line's words it gives)."""
    out = []
    if not path:
        return ["R_ONE no pieces"]
    cls = {p.get("cls") for p in path}
    if len(cls) != 1 or not cls <= set(CLASSES):
        out.append("R_ONE classes %s" % sorted(str(c) for c in cls))
    sc = [p.get("score") for p in path]
    if all(isinstance(s, (int, float)) for s in sc) and max(sc) - min(sc) > SPREAD + 1e-9:
        out.append("R_SPREAD scores %.2f..%.2f" % (min(sc), max(sc)))
    if len(path) > max_pieces(staging):
        out.append("R_SIZE %d pieces for a %s line (most %d)" % (len(path), staging, max_pieces(staging)))
    want = tokens(text)
    got = [t for p in path for t in tokens(p["text"])]
    if [norm_word(t) for t in got] != [norm_word(t) for t in want]:
        out.append("R_ONE the pieces say %r, the line is %r" % (" ".join(got), text))
    k = 0
    one = next(iter(cls)) if len(cls) == 1 else None
    for p in path:
        k += len(tokens(p["text"]))
        out += piece_violations(p, stop_of(want[k - 1]) if 0 < k <= len(want) else "", one, yell_cut, mode)
    return out


# ------------------------------------------------------------------ costs

def unary(p: dict, starts: bool, ends: str) -> float:
    """Cost of one piece in its place: clean edges, sentence position, recognition probability, own-words delivery."""
    c = 0.0
    for side in ("in", "out"):
        gap = p.get("gap_before_s") if side == "in" else p.get("gap_after_s")
        dip = p.get("dip_in_db") if side == "in" else p.get("dip_out_db")
        q = 30.0 if gap is None else dip if dip is not None else (12.0 if gap >= MIN_GAP_S else 0.0)
        c += max(0.0, 12.0 - q) / 12.0
    src_end = p.get("src_stop", "")
    c += 0.8 * (starts != p.get("starts", True)) + (0.0 if ends == src_end or (is_end(ends) and is_end(src_end)) else 0.3 if ends and src_end else 0.8)
    c += max(0.0, 0.9 - p.get("prob", 1.0))
    if p.get("span_score") is not None:
        c += 0.25 * abs(p["span_score"] - p["score"])
    return c


def jumps(a: dict, b: dict) -> dict:
    """The continuity measures at one join (absolute differences)."""
    f_out = a.get("f0_out", a.get("f0_st"))
    f_in = b.get("f0_in", b.get("f0_st"))
    return {"score": abs(a["score"] - b["score"]), "pitch_st": abs((f_out or 0.0) - (f_in or 0.0)),
            "loud_db": abs(a.get("loud_db", 0.0) - b.get("loud_db", 0.0)), "tilt_db": abs(a.get("tilt_db", 0.0) - b.get("tilt_db", 0.0))}


def pair(a: dict, b: dict, radio: bool, sentence_break: bool) -> float:
    """Continuity cost of a join (lower = smoother): delivery score, tilt and loudness always; pitch where it can be read."""
    j = jumps(a, b)
    c = j["score"] + 0.1 * j["tilt_db"] + 0.08 * max(0.0, j["loud_db"] - 3)
    if not radio:
        c += (0.4 if sentence_break else 1.0) * 0.25 * max(0.0, j["pitch_st"] - 1.5) + 0.12 * abs(a.get("f0_st", 0.0) - b.get("f0_st", 0.0))
    if contiguous(a, b):
        return c - PIECE_COST - 0.7  # the next words of the same file: no join at all (merge_contiguous makes them one cut)
    return c - (0.7 if a["wem"] == b["wem"] else 0.0)


def continuity(path: list, radio: bool) -> dict:
    """Worst jump over the joins of a set (reported with every set)."""
    js = [jumps(a, b) for a, b in zip(path, path[1:])]
    out = {k: round(max([j[k] for j in js], default=0.0), 2) for k in ("score", "pitch_st", "loud_db", "tilt_db")}
    if radio:
        out["pitch_st"] = None
    return out


# ------------------------------------------------------------------ the picker

def choose(src, text: str, classes=CLASSES, staging: str = "in-person", mode: str = "measured", keep: int = KEEP,
           class_cost: dict | None = None):
    """The cheapest sets of pieces for text, all of one delivery class (Viterbi per level of the delivery score).
    src: .find(list of normalised words) -> pieces; .cuts (the three class cuts); .radio.
    Returns (sets, have): sets = [(cost, class, path)] cheapest first, every one with no violation; have = for each
    phrase of the line, how many pieces of each class exist (before the edge and type rules)."""
    toks = tokens(text)
    n = len(toks)
    ws, stops = [norm_word(w) for w in toks], [stop_of(w) for w in toks]
    cost_of = dict(CLASS_COST, **(class_cost or {}))
    spans, have = {}, {}
    for i in range(n):
        for j in range(i, n):
            if any(is_end(s) or s == "," for s in stops[i:j]):  # a piece never crosses the line's own punctuation
                break
            found = src.find(ws[i:j + 1])
            if found:
                have[" ".join(toks[i:j + 1])] = {c: sum(p["cls"] == c for p in found) for c in CLASSES}
            ok = [p for p in found if not piece_violations(p, stops[j], None, None, mode) and p["cls"] in CLASSES]
            if ok:
                spans[(i, j)] = ok
    cuts = src.cuts
    yell_cut = cuts[2] if getattr(src, "audio", False) else None
    most = max_pieces(staging)
    lo, hi = min(cuts[0] - 1.5, -1.5), cuts[2] + 2.5
    found = {}
    level = lo
    while level < hi:
        for cl in classes:
            if not (cuts_class(level - NEAR, cuts) <= CLASSES.index(cl) <= cuts_class(level + NEAR, cuts)):
                continue
            add = cost_of.get(cl, 0.0)
            state = {-1: [(add, None, [])]}
            for j in range(n):
                outs = []
                for i in range(j + 1):
                    prev = state.get(i - 1)
                    if not prev:
                        continue
                    cand = [(unary(p, i == 0 or stops[i - 1] != "", stops[j]) + 1.5 * abs(p["score"] - level) + PIECE_COST, p)
                            for p in spans.get((i, j), []) if p["cls"] == cl and abs(p["score"] - level) <= NEAR
                            and (yell_cut is None or cl == "yell" or p.get("span_score") is None or p["span_score"] < yell_cut)]
                    if not cand:
                        continue
                    cand.sort(key=lambda q: q[0])
                    cand = cand[:PER_SPAN]
                    for u, p in cand:
                        ways = sorted(((c0 + (pair(l0, p, src.radio, is_end(stops[i - 1])) if l0 else 0.0), path0) for c0, l0, path0 in prev
                                       if n_cuts(path0) + (0 if path0 and contiguous(path0[-1], p) else 1) <= most), key=lambda q: q[0])
                        for c, path in ways[:max(6, BEAM // len(cand))]:
                            outs.append((c + u, p, path + [dict(p, text=" ".join(toks[i:j + 1]), stop=stops[j])]))
                if outs:
                    outs.sort(key=lambda q: q[0])
                    state[j] = outs[:BEAM]
            for c, _p, path in state.get(n - 1, []):
                k = tuple((p["wem"], p["i"], p["j"]) for p in path)
                if k not in found or c < found[k][0]:
                    found[k] = (c, cl, path)
        level += 0.2
    # Every set is checked against the hard rules once more; a set with a violation is a bug, never output.
    good = []
    for c, cl, path in sorted(found.values(), key=lambda q: q[0]):
        path = merge_contiguous(path)
        v = violations(path, text, staging, yell_cut, mode)
        if v:
            raise AssertionError("picker produced a set that breaks %s" % v)
        good.append((c, cl, path))
    # Each piece held to its share, so one badly cut piece cannot sink all kept sets.
    best, uses, alts = [], {}, {}
    for _c, _cl, path in good:
        for p in path:
            alts.setdefault(p["text"], set()).add((p["wem"], p["i"], p["j"]))
    cap = {k: max(1, keep // 4, 2 * keep // len(v)) for v in alts.values() for k in v}
    for c, cl, path in good:
        ks = [(p["wem"], p["i"], p["j"]) for p in path]
        if len(best) < keep and (len(good) <= keep or all(uses.get(k, 0) < cap[k] for k in ks)):
            best.append((c, cl, path))
            for k in ks:
                uses[k] = uses.get(k, 0) + 1
    return best, have


def contiguous(a: dict, b: dict) -> bool:
    return a["wem"] == b["wem"] and b.get("i") == a.get("j", -9) + 1


def n_cuts(path: list) -> int:
    return sum(1 for k, p in enumerate(path) if k == 0 or not contiguous(path[k - 1], p))


def merge_contiguous(path: list) -> list:
    """Neighbouring pieces that are neighbouring words of one source file are one cut: the file's own pause is kept."""
    out = []
    for p in path:
        q = out[-1] if out else None
        if q and contiguous(q, p):
            m = dict(q, j=p["j"], end_s=p["end_s"], text=q["text"] + " " + p["text"], stop=p.get("stop", ""), src_stop=p.get("src_stop", ""),
                     gap_after_s=p.get("gap_after_s"), dip_out_db=p.get("dip_out_db"), prob=min(q.get("prob", 1.0), p.get("prob", 1.0)),
                     score=(q["score"] + p["score"]) / 2, edge=("both" if q["edge"] in ("start", "both") and p["edge"] in ("end", "both") else
                                                           "start" if q["edge"] in ("start", "both") else "end" if p["edge"] in ("end", "both") else "mid"))
            for k in ("f0_out", "span_score"):
                if k in p:
                    m[k] = p[k] if k == "f0_out" else max(q.get(k, p[k]), p[k])
            out[-1] = m
        else:
            out.append(dict(p))
    return out


def cuts_class(score: float, cuts: list) -> int:
    return sum(score >= c for c in cuts)


def klass(score: float, cuts: list) -> str:
    return CLASSES[cuts_class(score, cuts)]


# ------------------------------------------------------------------ the corpus without audio (cloud, and bor's coverage)

def rows(path: Path) -> list:
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


class Corpus:
    """One voice: its timed words (base-game files only) and the delivery of each file (delivery/<voice>.csv), or of
    each sentence where bor measured it (delivery/sentences/<voice>.csv), and the measured dip at each word edge
    (delivery/edges/<voice>.csv). Without the per-sentence table every sentence of a file has the file's class."""
    audio = False

    def __init__(self, vt: str, timing: Path, delivery: Path = DELIVERY, meta: dict | None = None):
        self.vt = vt
        meta = meta if meta is not None else json.loads((delivery / "classes.json").read_text(encoding="utf-8"))
        v = meta["voices"].get(vt)
        if not v:
            raise KeyError("voice %s is not measured (delivery/classes.json)" % vt)
        self.cuts = v["cuts"]
        self.radio = vt in RADIO or bool(v.get("radio"))
        self.file = {r["wem"]: r for r in rows(delivery / (vt + ".csv")) if r.get("cls") in CLASSES and r.get("info")}  # as wp023_delivery.Voice
        self.sent = {}
        sp = delivery / "sentences" / (vt + ".csv")
        if sp.is_file():
            for r in rows(sp):
                self.sent[(r["wem"], int(r["a"]))] = r
        self.dips = {}
        ep = delivery / "edges" / (vt + ".csv")
        if ep.is_file():
            for r in rows(ep):
                self.dips[(r["wem"], int(r["i"]))] = float(r["dip_db"])  # the dip between word i and word i + 1
        self.level = "sentence" if self.sent else "file"
        self.words = {}
        for r in rows(timing / (vt + "_words.csv")):
            if r["WEM_FILE"] in self.file:
                self.words.setdefault(r["WEM_FILE"], []).append((int(r["WORD_INDEX"]), r["WORD"], float(r["START_S"]), float(r["END_S"]), float(r["PROB"])))
        self.index = {}
        for wem, ws in self.words.items():
            ws.sort()
            self.words[wem] = [w[1:] for w in ws]
            for k, w in enumerate(self.words[wem]):
                self.index.setdefault(norm_word(w[0]), []).append((wem, k))

    def delivery(self, wem: str, i: int) -> dict:
        ws = self.words[wem]
        a = i
        while a > 0 and not is_end(stop_of(ws[a - 1][0])):
            a -= 1
        r = self.sent.get((wem, a)) or self.file[wem]
        return {"score": float(r["score"]), "cls": r["cls"], "f0_st": float(r["f0_st"]), "tilt_db": float(r["tilt_db"]), "loud_db": float(r["loud_db"])}

    def piece(self, wem: str, i: int, j: int) -> dict:
        ws = self.words[wem]
        d = self.delivery(wem, i)
        if self.delivery(wem, j)["cls"] != d["cls"]:  # a piece across two sentences of different classes is no piece
            return None
        return dict(d, wem=wem, i=i, j=j, start_s=ws[i][1], end_s=ws[j][2], prob=min(w[3] for w in ws[i:j + 1]),
                    starts=i == 0 or stop_of(ws[i - 1][0]) != "", src_stop=stop_of(ws[j][0]) or ("." if j == len(ws) - 1 else ""),
                    gap_before_s=None if i == 0 else round(ws[i][1] - ws[i - 1][2], 3),
                    gap_after_s=None if j == len(ws) - 1 else round(ws[j + 1][1] - ws[j][2], 3),
                    dip_in_db=None if i == 0 else self.dips.get((wem, i - 1)), dip_out_db=None if j == len(ws) - 1 else self.dips.get((wem, j)),
                    edge="both" if i == 0 and j == len(ws) - 1 else "start" if i == 0 else "end" if j == len(ws) - 1 else "mid")

    def find(self, phrase: list) -> list:
        n, out = len(phrase), []
        for wem, i in self.index.get(phrase[0], []):
            ws = self.words[wem]
            if i + n > len(ws):
                continue
            if [norm_word(w[0]) for w in ws[i:i + n]] != phrase or any(stop_of(w[0]) for w in ws[i:i + n - 1]):
                continue
            p = self.piece(wem, i, i + n - 1)
            if p and p["prob"] >= 0.6 and p["end_s"] - p["start_s"] >= 0.08 * n:
                out.append(p)
        return out


# ------------------------------------------------------------------ coverage of the whole line index

KEEP_FIELDS = ("text", "wem", "start_s", "end_s", "edge", "cls", "score", "src_stop", "gap_before_s", "gap_after_s", "dip_in_db", "dip_out_db")


def slim(p: dict) -> dict:
    return {k: (round(p[k], 3) if isinstance(p[k], float) else p[k]) for k in KEEP_FIELDS if k in p}


def plan_line(src, row: dict, mode: str) -> dict:
    sets, have = choose(src, row["text"], CLASSES, row["staging"], mode, keep=8)
    rec = {"pieces_allowed": max_pieces(row["staging"])}
    if sets:
        c, cl, path = sets[0]
        rec.update(result="single", delivery=cl, cost=round(c, 2), pieces=[slim(p) for p in path], continuity=continuity(path, src.radio),
                   classes_possible=sorted({s[1] for s in sets}, key=CLASSES.index))
    else:
        rec.update(result="none", delivery=None, pieces=[])
        toks = tokens(row["text"])
        rec["missing_words"] = [t for t in toks if not any(norm_word(t) in [norm_word(x) for x in k.split()] for k in have)]
        rec["available"] = have
    return rec


def old_classes(src, cut_rows: list, source_infos: str = "") -> list:
    """The delivery class of each piece of the line's current cut (07-resolved-cut-list.csv rows when given, else the
    INFOs of the index's source_infos column: the class when every measured file of that INFO has the same one)."""
    out = []
    if cut_rows:
        for c in cut_rows:
            w = c["wem"].replace(".wem", "")
            out.append(src.file[w]["cls"] if w in src.file else "not measured")
        return out
    by_info = {}
    for r in src.file.values():
        by_info.setdefault(r.get("info", ""), set()).add(r["cls"])
    for part in [x.strip() for x in source_infos.split("+") if x.strip()]:
        c = by_info.get(part.split("#")[0], set())
        out.append(next(iter(c)) if len(c) == 1 else "not measured" if not c else "ambiguous")
    return out


def coverage(index: Path, timing: Path, delivery: Path, cutlist: Path | None = None) -> dict:
    meta = json.loads((delivery / "classes.json").read_text(encoding="utf-8"))
    li = rows(index)
    for r in li:
        r["kind"] = r.get("kind") or r.get("tag")
    # the voiced lines of story/dialogue/README.md (the minor hunters' MIN<nn> rows are not in its count)
    voiced = [r for r in li if r["kind"] in ("WHOLE", "TRIM", "SPLICE") and not r["line_key"].startswith("MIN")]
    cl = {}
    if cutlist and cutlist.is_file():
        for r in rows(cutlist):
            cl.setdefault(r["line_key"], []).append(r)
    corp, lines = {}, []
    for r in voiced:
        # WHOLE and TRIM rows are vanilla text: only the line key goes out (the repo is public); SPLICE text is our own
        rec = {"line_key": r["line_key"], "kind": r["kind"], "voice_type": r["voice_type"], "staging": r["staging"],
               "cuts": int(r["cuts"]) if r["cuts"] else None}
        if r["kind"] == "SPLICE":
            rec["text"] = r["text"]
        if r["kind"] in ("WHOLE", "TRIM"):
            rec.update(result="single", why="one recording (no join)")
        else:
            vt = r["voice_type"]
            if vt not in corp:
                corp[vt] = Corpus(vt, timing, delivery, meta) if vt in meta["voices"] else None
            src = corp[vt]
            if src is None:
                rec.update(result="not measured", why="voice not in delivery/classes.json yet (bor: features, classify)")
            else:
                rec["level"] = src.level
                rec["old_classes"] = old_classes(src, sorted(cl.get(r["line_key"], []), key=lambda q: int(q["cut_no"])), r.get("source_infos", ""))
                for mode in (("measured",) if src.dips else ("off",)):
                    rec[mode] = plan_line(src, r, mode)
                best = rec.get("measured") or rec["off"]
                rec["result"] = best["result"]
        lines.append(rec)
    sp = [x for x in lines if x["kind"] == "SPLICE"]
    meas = [x for x in sp if x["result"] != "not measured"]
    tot = {"voiced": len(lines), "whole": sum(x["kind"] == "WHOLE" for x in lines), "trim": sum(x["kind"] == "TRIM" for x in lines),
           "splice": len(sp), "splice_measured": len(meas), "splice_not_measured": len(sp) - len(meas),
           "splice_old_mixed": sum(len({c for c in x.get("old_classes", []) if c in CLASSES}) > 1 for x in meas)}
    for mode in ("measured", "off"):
        got = [x[mode] for x in meas if mode in x]
        if got:
            tot["splice_single_" + mode] = sum(g["result"] == "single" for g in got)
            tot["splice_none_" + mode] = sum(g["result"] == "none" for g in got)
            tot["splice_single_no_yell_" + mode] = sum(g["result"] == "single" and any(c != "yell" for c in g["classes_possible"]) for g in got)
    tot["single_today"] = tot["whole"] + tot["trim"] + sum(x["result"] == "single" for x in sp)
    tot["basis"] = ("measured: sentence delivery and measured cut dips (R_EDGE)" if any("measured" in x for x in meas) else
                    "estimate: file-level delivery classes, R_EDGE not measured (bor measures it)")
    return {"format": "sktr-wp023-tone-coverage/1", "rules": {"SPREAD": SPREAD, "MIN_GAP_S": MIN_GAP_S, "MIN_DIP_DB": MIN_DIP_DB},
            "voices": {vt: (c.level if c else "not measured") for vt, c in sorted(corp.items())}, "totals": tot, "lines": lines}


def check_options(file: Path, timing: Path, delivery: Path) -> int:
    """Every rewrite option is buildable in one delivery by the same estimate the file states (class rule, mode off)."""
    rw = json.loads(file.read_text(encoding="utf-8"))
    bad, n = [], 0
    for line in rw["lines"]:
        src = Corpus(line["voice_type"], timing, delivery)
        for o in line["options"]:
            n += 1
            sets, _have = choose(src, o["text"], CLASSES, line["staging"], "off", keep=3)
            if not sets:
                bad.append("%s %s %r: no single-delivery set" % (line["line_key"], o["option"], o["text"]))
                continue
            c, cl, path = sets[0]
            if cl not in o["classes"] or {"delivery": cl, "pieces": len(path)} != o["estimate"]:
                bad.append("%s %s: estimate %s, the picker gives %s/%d" % (line["line_key"], o["option"], o["estimate"], cl, len(path)))
    for b in bad:
        print("FAIL: " + b)
    if not bad:
        print("OPTIONS OK options=%d" % n)
    return 1 if bad else 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="wp023_pick.py")
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("coverage")
    c.add_argument("--index", default=str(WP.parent.parent.parent / "docs" / "dialogue-index.csv"))
    c.add_argument("--timing", required=True)
    c.add_argument("--delivery", default=str(DELIVERY))
    c.add_argument("--cutlist")
    c.add_argument("--out", required=True)
    t = sub.add_parser("try")
    t.add_argument("--timing", required=True)
    t.add_argument("--delivery", default=str(DELIVERY))
    t.add_argument("--voice", required=True)
    t.add_argument("--text", required=True, action="append")
    t.add_argument("--staging", default="in-person")
    t.add_argument("--mode", default="off", choices=("measured", "gap", "off"))
    o = sub.add_parser("options")
    o.add_argument("--file", default=str(DELIVERY / "rewrite-options.json"))
    o.add_argument("--timing", required=True)
    o.add_argument("--delivery", default=str(DELIVERY))
    a = ap.parse_args(argv)
    if a.cmd == "options":
        return check_options(Path(a.file), Path(a.timing), Path(a.delivery))
    if a.cmd == "coverage":
        res = coverage(Path(a.index), Path(a.timing), Path(a.delivery), Path(a.cutlist) if a.cutlist else None)
        Path(a.out).write_text(json.dumps(res, indent=1, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
        t_ = res["totals"]
        print("COVERAGE OK voiced=%d whole=%d trim=%d splice=%d measured=%d single_today=%d %s" % (
            t_["voiced"], t_["whole"], t_["trim"], t_["splice"], t_["splice_measured"], t_["single_today"],
            " ".join("%s=%s" % (k, v) for k, v in t_.items() if k.startswith("splice_single") or k.startswith("splice_none") or k == "splice_old_mixed")))
        print("BASIS " + t_["basis"])
        return 0
    src = Corpus(a.voice, Path(a.timing), Path(a.delivery))
    for text in a.text:
        sets, have = choose(src, text, CLASSES, a.staging, a.mode, keep=5)
        print("%s  [%s]" % (text, "%d sets" % len(sets) if sets else "NONE"))
        for c_, cl, path in sets[:3]:
            print("   %-6s %.2f %s  %s" % (cl, c_, " + ".join("[%s]%s@%.2f" % (p["text"], p["wem"], p["start_s"]) for p in path), continuity(path, src.radio)))
        if not sets:
            print("   have: " + "; ".join("%s %s" % (k, {c: n for c, n in v.items() if n}) for k, v in have.items()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
