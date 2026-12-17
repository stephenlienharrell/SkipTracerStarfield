"""wp023_voice.py: WP-023 voice test on bor, text only (leaf-wp-023.2; docs/parts/WP-023/bor-run.md).

Run through the repo venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_voice.py <command> ...

Windowless commands (Stephen may use the PC):
  index       read the name tables of the vanilla voice, face-animation and '- Main' archives of the allowed sources
              (read-only) and find every source .wem and its .ffxanim; records which lip-capable archives of each
              plugin were read and which sources have no vanilla lip; evidence\\index.json
  extract     copy those entries out of the archives into <work>\\src\\ (never inside the game or Wabbajack folders);
              evidence\\extract.json (sizes and sha256 only: audio never enters git)
  decode      vgmstream-cli -o <work>\\wav\\...wav <wem> for every source; evidence\\decode.json
  playercheck G-26c pre-check: level of the decoded vanilla player files (both body types); evidence\\player-precheck.json
  cut         the WAV masters: every SPLICE and TRIM line cut and joined by the cut spec (wp023_dsp.build_line), the
              WHOLE lines in filtered stagings decoded as they are; <work>\\masters\\; evidence\\cut.json
  filter      the comms, PA and helmet chains of filters.json on every line whose staging needs one, and on the three
              filter samples; <work>\\masters\\<key>.<chain>.wav; evidence\\filter.json
  abclip      the A/B clip: a vanilla line decoded (A) against the same line WwiseConsole-encoded and decoded again (B);
              <work>\\abclip\\; evidence\\abclip.json
  convert     every encoded variant (masters) to .wem with tools\\pc\\sktr_wwise.py (WwiseConsole, unattended);
              evidence\\convert.json (time per file)
  stage       the voice files of the test plugin in <work>\\stage\\Sound\\Voice\\SkTr_Proto_WP023.esm\\<vt>\\ (encoded,
              byte copies, renamed vanilla lip files); a WHOLE comms/PA line whose vanilla source has no lip in any
              lip-capable archive is staged lipless and listed (lipless_vanilla); any other missing vanilla lip is a
              problem (exit 1); CK lips missing before the CK lip run are listed, not a problem; evidence\\stage.json
  lipstage    (MO2 closed) the WAVs the CK lip run needs, plus the empty control WAV, into the MO2 mod SkTr-Proto-WP023
  lipharvest  (after the CK lip run) the .ffxanim files the CK wrote, time per file, failures from the CK log; the WAVs
              are removed from the mod again; evidence\\lips.json
  build       the plugin from proto\\records (records generator, frozen lock, no game data); evidence\\build.json
  patch       proto\\patches.json applied to the built plugin (DNAM, TROI; wp023_esm.py); evidence\\patch.json and
              evidence\\patched-infos.txt
  compile     the harness with the CK's PapyrusCompiler (no -release); evidence\\compile.json
  deploy      (MO2 closed) plugin, harness .pex and voice files into the MO2 mod SkTr-Proto-WP023: --pack loose (default),
              main (one '<plugin> - Main.ba2', Archive2 compression Default) or voices ('- Main.ba2' for scripts and
              '- Voices_en.ba2' with compression None); evidence\\deploy-<pack>.json
Window commands (only after Stephen says "PC free"):
  run         one game session (tools\\pc\\sktr_game.py, quits itself): bat 'coc <cell>' and 'set SkTr_P023_G_Mode to
              <mode>'; while it runs, the loopback is recorded to <work>\\sessions\\<tag>.wav and a window capture is taken
              1.5 s after every 'line' log line; evidence\\session-<tag>\\
  measure     per-line sound from the session recording and the user log; evidence\\measure-<tag>.json
  status      the evidence JSON files

Paths: --data (default <dev root>\\Stock Game\\Data, read-only), --work (default E:\\SFVoiceWork\\WP023, env
SKTR_VOICE_WORK), --vgmstream (default E:\\SFVoiceWork\\tools\\vgmstream\\vgmstream-cli.exe, env SKTR_VGMSTREAM).
"""

from __future__ import annotations

import argparse
import csv
import datetime as _dt
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[3]
sys.path.insert(0, str(REPO / "tools" / "pc"))
sys.path.insert(0, str(HERE))
from sktr_common import dev_path, guard_exec, guard_write, read_text, sha256_file, write_text_lf  # noqa: E402
import wp023_ba2 as ba2  # noqa: E402
import wp023_dsp as dsp  # noqa: E402
import wp023_esm as esm  # noqa: E402
import wp023_spec as spec  # noqa: E402

WP = HERE.parent
EVIDENCE = WP / "evidence"
PROTO = HERE / "proto"
PROTO_CONFIG = PROTO / "records.config.json"
HASH_RECORD = WP / "proto" / "SkTr_Proto_WP023.esm.sha256"
FILTERS = HERE / "filters.json"
PLUGIN = spec.PLUGIN
MOD = "SkTr-Proto-WP023"
USER_LOG = "SkTr_Harness023"
DONE_RE = r"SKTR\|DONE\|P023\|"
COC_CELL = "NewAtlantisSpaceport"
INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1",
       "General:bAlwaysActive=1", "General:bPauseOnAltTab=0")
AB_LINE = "Harrow_p2"
# Lip files sit in the face-animation archives for the base game, but a Creation such as SFBGS003 has no FaceAnimation
# archive (its archives are Main, Textures and Voices_xx: WP-002's SF1Edit log), so its .ffxanim can only be in its
# '- Main' archive. bor A6 (2026-12-17) missed every SFBGS003 lip because Main was never read.
ARCHIVE_HINTS = ("voices", "faceanim", " - main")
# A WHOLE line whose vanilla source has no .ffxanim in any lip-capable archive of its plugin may be staged without a lip
# file only when its staging hides the speaker's face; any other line missing a lip is a problem.
LIPLESS_STAGING = ("comms", "PA")


def utc() -> str:
    return _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def redact(text: str) -> str:
    """The repo is public: C:\\Users\\<name> becomes C:\\Users\\USER and the login name becomes USER."""
    text = re.sub(r"([A-Za-z]:(?:\\{1,2}|/)Users(?:\\{1,2}|/))([^\\/;:\s\"'<>|*?]+)",
                  lambda m: m.group(0) if m.group(2).upper() == "USER" else m.group(1) + "USER", text, flags=re.I)
    name = os.environ.get("USERNAME", "")
    if len(name) >= 3 and name.upper() != "USER":
        text = re.sub(r"(?<![A-Za-z0-9_])" + re.escape(name) + r"(?![A-Za-z0-9_])", "USER", text)
    return text


def save_json(name: str, data: dict) -> Path:
    p = EVIDENCE / name
    p.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(p, redact(json.dumps(data, indent=1, sort_keys=True)) + "\n")
    return p


def load_json(name: str) -> dict:
    p = EVIDENCE / name
    if not p.is_file():
        raise SystemExit("ERROR: %s is missing (run the step that writes it first)" % p)
    return json.loads(read_text(p))


def cutspec() -> dict:
    return spec.spec()


def data_dir(a) -> Path:
    return Path(a.data or os.environ.get("SKTR_GAME_DATA") or dev_path("Stock Game", "Data"))


def work_dir(a) -> Path:
    return guard_write(Path(a.work or os.environ.get("SKTR_VOICE_WORK") or r"E:\SFVoiceWork\WP023"))


def vgmstream(a) -> Path:
    return guard_exec(Path(a.vgmstream or os.environ.get("SKTR_VGMSTREAM") or r"E:\SFVoiceWork\tools\vgmstream\vgmstream-cli.exe"))


def run_exe(exe: Path, args: list, **kw):
    cmd = ([sys.executable, str(exe)] if str(exe).lower().endswith(".py") else [str(exe)]) + [str(x) for x in args]
    return subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)


def sources(s: dict) -> list:
    """Every distinct vanilla source file of the cut spec: path, archive, plugin, voice type, wem."""
    seen, out = set(), []
    for ln in s["lines"]:
        for f in ln["fragments"]:
            if f["path"] not in seen:
                seen.add(f["path"])
                out.append(f)
    return out


def src_file(work: Path, f: dict, ext: str = ".wem") -> Path:
    return work / "src" / f["plugin"].lower() / f["voice_type"] / (f["wem"] + ext)


def wav_file(work: Path, f: dict) -> Path:
    return work / "wav" / f["plugin"].lower() / f["voice_type"] / (f["wem"] + ".wav")


# ------------------------------------------------------------------ archives

def allowed_extra(name: str) -> bool:
    n = name.lower()
    if not any(h in n for h in ARCHIVE_HINTS):
        return False
    if re.match(r"(sfta0\d|sfbgs050|shatteredspace|kgcdoom)", n) or re.search(r"_(de|es|fr|ja|it|pl|ptbr|zhhans)\.ba2$", n):
        return False
    return n.startswith("starfield - ") or n.startswith("sfbgs003 - ")


def cmd_index(a) -> int:
    s = cutspec()
    data = data_dir(a)
    names = sorted({f["archive"] for f in sources(s) if f.get("archive")})
    # Lip files may sit in other archives than their .wem: also read every English or language-neutral voice or face
    # animation archive of the allowed sources (never the paid sfta0x Creations or DLC, D22).
    extra = sorted(p.name for p in data.glob("*.ba2") if p.name not in names and allowed_extra(p.name))
    archives, found, problems = {}, {}, []
    for name in names + extra:
        p = data / name
        if not p.is_file():
            if name in names:
                problems.append("archive %s is not in %s" % (name, data))
            continue
        try:
            arc = ba2.open_archive(p)
        except ba2.Ba2Error as e:
            problems.append(str(e))
            continue
        archives[name] = {"version": arc.version, "method": arc.method, "files": len(arc.entries),
                          "packed": sum(1 for e in arc.entries if e.packed)}
        lookup = {ba2.norm(e.name): e for e in arc.entries}
        for f in sources(s):
            for ext in (".wem", ".ffxanim"):
                key = ba2.norm(f["path"][:-4] + ext)
                if key in lookup and key not in found:
                    e = lookup[key]
                    found[key] = {"archive": name, "size": e.size, "packed": e.packed}
    for f in sources(s):
        if ba2.norm(f["path"]) not in found:
            problems.append("no archive holds %s" % f["path"])
    lips = sum(1 for k in found if k.endswith(".ffxanim"))
    # Which lip-capable archives (face animation or Main) of each source plugin were read: the evidence that a missing
    # vanilla lip is truly absent and not just unsearched.
    lip_archives = {}
    for f in sources(s):
        stem = f["plugin"].lower()[:-4]
        lip_archives[f["plugin"].lower()] = sorted(n for n in archives if n.lower().startswith(stem + " - ")
                                                   and ("faceanim" in n.lower() or " - main" in n.lower()))
    no_lip = sorted(f["path"] for f in sources(s) if ba2.norm(f["path"][:-4] + ".ffxanim") not in found)
    rec = {"format": "sktr-wp023-index/2", "recorded_utc": utc(), "data": str(data), "archives": archives,
           "entries": found, "sources": len(sources(s)), "lips_found": lips, "lip_archives": lip_archives,
           "no_vanilla_lip": no_lip, "problems": problems}
    save_json("index.json", rec)
    print("INDEX %s sources=%d wem_found=%d ffxanim_found=%d archives=%d" % (
        "OK" if not problems else "PROBLEMS", len(sources(s)), len(found) - lips, lips, len(archives)))
    for pl, names in sorted(lip_archives.items()):
        print("LIP ARCHIVES %s: %s" % (pl, ", ".join(names) or "none"))
    for p in no_lip:
        print("NO VANILLA LIP %s" % p)
    for pr in problems:
        print("PROBLEM " + pr)
    return 0 if not problems else 1


def cmd_extract(a) -> int:
    s = cutspec()
    data, work = data_dir(a), work_dir(a)
    idx = load_json("index.json")
    files, problems = {}, []
    cache = {}
    for key, ent in sorted(idx["entries"].items()):
        arc = cache.get(ent["archive"]) or cache.setdefault(ent["archive"], ba2.open_archive(data / ent["archive"]))
        e = arc.find(key)
        if e is None:
            problems.append("%s vanished from %s" % (key, ent["archive"]))
            continue
        blob = ba2.read_entry(arc, e)
        f = next(x for x in sources(s) if ba2.norm(x["path"][:-4]) == key.rsplit(".", 1)[0])
        out = src_file(work, f, "." + key.rsplit(".", 1)[1])
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(blob)
        files[key] = {"bytes": len(blob), "sha256": sha256_file(out), "riff": blob[:4].decode("latin1", "replace")}
        if key.endswith(".wem") and blob[:4] != b"RIFF":
            problems.append("%s does not start with RIFF" % key)
    save_json("extract.json", {"format": "sktr-wp023-extract/1", "recorded_utc": utc(), "work": str(work), "files": files,
                               "problems": problems})
    print("EXTRACT %s files=%d" % ("OK" if not problems else "PROBLEMS", len(files)))
    for pr in problems:
        print("PROBLEM " + pr)
    return 0 if not problems else 1


def cmd_decode(a) -> int:
    s, work, vgm = cutspec(), work_dir(a), vgmstream(a)
    out, problems = {}, []
    for f in sources(s):
        src, dst = src_file(work, f), wav_file(work, f)
        if not src.is_file():
            problems.append("missing %s (run extract)" % src)
            continue
        dst.parent.mkdir(parents=True, exist_ok=True)
        r = run_exe(vgm, ["-o", dst, src])
        if r.returncode != 0 or not dst.is_file():
            problems.append("vgmstream failed on %s: %s" % (src.name, (r.stdout + r.stderr).strip()[-200:]))
            continue
        x, rate = dsp.read_wav(dst)
        out[f["path"]] = {"rate": rate, "seconds": round(len(x) / rate, 3), **dsp.levels(x), "wav_sha256": sha256_file(dst),
                          "timing_seconds": f.get("duration_s")}
        if f.get("duration_s") and abs(out[f["path"]]["seconds"] - f["duration_s"]) > 0.05:
            problems.append("%s decodes to %.3f s, the timing transcript says %.3f s" % (f["path"], out[f["path"]]["seconds"], f["duration_s"]))
    save_json("decode.json", {"format": "sktr-wp023-decode/1", "recorded_utc": utc(), "vgmstream": str(vgm), "files": out, "problems": problems})
    print("DECODE %s files=%d" % ("OK" if not problems else "PROBLEMS", len(out)))
    for pr in problems:
        print("PROBLEM " + pr)
    return 0 if not problems else 1


def cmd_playercheck(a) -> int:
    s, work = cutspec(), work_dir(a)
    ln = next(x for x in s["lines"] if x["kind"] == "PLAYER")
    res = {}
    for f in ln["fragments"]:
        x, rate = dsp.read_wav(wav_file(work, f))
        lv = dsp.levels(x)
        res[f["voice_type"]] = {"path": f["path"], "seconds": round(len(x) / rate, 3), **lv,
                                "audible": lv["peak_db"] > -40.0 and lv["rms_db"] > -60.0}
    verdict = "AUDIBLE" if all(v["audible"] for v in res.values()) else ("SILENT" if not any(v["audible"] for v in res.values()) else "MIXED")
    save_json("player-precheck.json", {"format": "sktr-wp023-player/1", "recorded_utc": utc(), "line": ln["line_key"],
                                       "files": res, "verdict": verdict,
                                       "rule": "audible = peak above -40 dBFS and RMS above -60 dBFS in the decoded vanilla file"})
    print("PLAYER PRECHECK %s %s" % (verdict, " ".join("%s=%s/%s" % (k, v["peak_db"], v["rms_db"]) for k, v in res.items())))
    return 0


# ------------------------------------------------------------------ masters

def master_path(work: Path, key: str, chain: str | None = None) -> Path:
    return work / "masters" / ("%s%s.wav" % (key, "." + chain if chain else ""))


def cmd_cut(a) -> int:
    s, work = cutspec(), work_dir(a)
    res, problems = {}, []
    for ln in s["lines"]:
        if ln["route"] not in ("splice", "trim") and not any(v.get("encode") for v in ln["variants"]):
            continue
        parts, frags, rate = [], [], None
        for f in ln["fragments"]:
            x, r = dsp.read_wav(wav_file(work, f))
            if rate is None:
                rate = r
            elif r != rate:
                problems.append("%s: fragments at %d and %d Hz" % (ln["line_key"], rate, r))
            if ln["route"] in ("splice", "trim"):
                seg, s0, e0 = dsp.cut(x, r, f["start_s"] or 0.0, f["end_s"], s["edge_search_ms"], f.get("pad_ms", s["pad_ms"]), f["edge"])
            else:
                seg, s0, e0 = x, 0.0, len(x) / r
            parts.append(seg)
            frags.append({"wem": f["wem"], "spec": [f["start_s"], f["end_s"]], "refined": [round(s0, 4), round(e0, 4)],
                          "moved_ms": [round((s0 - (f["start_s"] or 0.0)) * 1000, 1), None if f["end_s"] is None else round((e0 - f["end_s"]) * 1000, 1)]})
        if ln["route"] in ("splice", "trim"):
            y, joins, gains = dsp.build_line(parts, ln["joins"], rate, s["fade_ms"])
        else:
            y, joins, gains = parts[0], [], [0.0]
        mp = master_path(work, ln["line_key"])
        dsp.write_wav(mp, y, rate)
        write_text_lf(mp.with_suffix(".joins.txt"), "".join("%.4f\n" % t for t in joins))
        res[ln["line_key"]] = {"rate": rate, "seconds": round(len(y) / rate, 3), **dsp.levels(y), "joins_s": joins,
                               "gains_db": gains, "fragments": frags, "sha256": sha256_file(mp)}
    save_json("cut.json", {"format": "sktr-wp023-cut/1", "recorded_utc": utc(), "edge_search_ms": s["edge_search_ms"],
                           "pad_ms": s["pad_ms"], "fade_ms": s["fade_ms"], "lines": res, "problems": problems})
    print("CUT %s masters=%d" % ("OK" if not problems else "PROBLEMS", len(res)))
    return 0 if not problems else 1


def cmd_filter(a) -> int:
    s, work = cutspec(), work_dir(a)
    chains = dsp.load_chains(FILTERS)
    sel = json.loads(read_text(WP / "testset" / "selection.json"))
    todo = [(ln["line_key"], ln["filter"]) for ln in s["lines"] if ln.get("filter")]
    todo += [(k, c) for c, k in sel.get("filterSamples", {}).items() if (k, c) not in todo]
    res, problems = {}, []
    for key, chain in todo:
        src = master_path(work, key)
        if not src.is_file():
            problems.append("no master %s (run cut)" % src.name)
            continue
        x, rate = dsp.read_wav(src)
        y = dsp.apply_chain(x, rate, chains[chain])
        out = master_path(work, key, chain)
        dsp.write_wav(out, y, rate)
        band = [st for st in chains[chain]["steps"] if st["type"] in ("highpass", "lowpass")]
        lo = min([st["f"] for st in band if st["type"] == "highpass"] or [0])
        hi = max([st["f"] for st in band if st["type"] == "lowpass"] or [rate / 2])
        res["%s.%s" % (key, chain)] = {"chain": chains[chain]["name"], "seconds": round(len(y) / rate, 3), **dsp.levels(y),
                                       "outside_band_share": round(dsp.band_share(y, rate, lo * 0.5, hi * 1.5), 4),
                                       "outside_band_share_raw": round(dsp.band_share(x, rate, lo * 0.5, hi * 1.5), 4),
                                       "sha256": sha256_file(out)}
    save_json("filter.json", {"format": "sktr-wp023-filter/1", "recorded_utc": utc(), "chains": {k: v["name"] for k, v in chains.items()},
                              "files": res, "problems": problems})
    print("FILTER %s files=%d" % ("OK" if not problems else "PROBLEMS", len(res)))
    return 0 if not problems else 1


def wwise_args(a) -> list:
    out = []
    if a.wwise_console:
        out += ["--wwise-console", a.wwise_console]
    if a.project:
        out += ["--project", a.project]
    return out


def convert_dir(a, wav_dir: Path, out: Path):
    if out.exists():
        shutil.rmtree(out)
    t0 = time.time()
    r = subprocess.run([sys.executable, str(REPO / "tools" / "pc" / "sktr_wwise.py"), "convert", "--wav-dir", str(wav_dir),
                        "--out", str(out)] + wwise_args(a), capture_output=True, text=True, encoding="utf-8", errors="replace")
    return r, round(time.time() - t0, 2)


def cmd_abclip(a) -> int:
    s, work, vgm = cutspec(), work_dir(a), vgmstream(a)
    ln = next(x for x in s["lines"] if x["line_key"] == AB_LINE)
    f = ln["fragments"][0]
    d = work / "abclip"
    if d.exists():
        shutil.rmtree(d)
    (d / "wav").mkdir(parents=True)
    x, rate = dsp.read_wav(wav_file(work, f))
    dsp.write_wav(d / "wav" / "A.wav", x, rate)
    r, secs = convert_dir(a, d / "wav", d / "conv")
    wem = next(iter(sorted((d / "conv" / "wem").rglob("A.wem"))), None)
    problems = [] if r.returncode == 0 and wem else ["WwiseConsole step failed: " + (r.stdout + r.stderr)[-300:]]
    rec = {"format": "sktr-wp023-abclip/1", "recorded_utc": utc(), "line": AB_LINE, "source": f["path"], "convert_seconds": secs}
    if wem:
        rb = run_exe(vgm, ["-o", d / "B.wav", wem])
        if rb.returncode == 0:
            y, rate_b = dsp.read_wav(d / "B.wav")
            n = min(len(x), len(y))
            import numpy as np
            corr = float(np.corrcoef(x[:n], y[:n])[0, 1]) if n > 10 else 0.0
            diff = dsp.levels(x[:n] - y[:n])
            ab = np.concatenate([x, np.zeros(int(rate)), y if rate_b == rate else x * 0])
            dsp.write_wav(d / "A-then-B.wav", ab, rate)
            rec.update({"a": {"seconds": round(len(x) / rate, 3), **dsp.levels(x)}, "b": {"seconds": round(len(y) / rate_b, 3), "rate": rate_b, **dsp.levels(y)},
                        "correlation": round(corr, 4), "difference": diff, "listen": str(d / "A-then-B.wav"),
                        "a_sha256": sha256_file(d / "wav" / "A.wav"), "b_sha256": sha256_file(d / "B.wav"),
                        "vanilla_wem_sha256": sha256_file(src_file(work, f)), "reencoded_wem_sha256": sha256_file(wem)})
        else:
            problems.append("vgmstream could not decode the re-encoded file")
    rec["problems"] = problems
    save_json("abclip.json", rec)
    print("ABCLIP %s %s" % ("OK" if not problems else "PROBLEMS", "corr=%s" % rec.get("correlation")))
    return 0 if not problems else 1


def variant_rows() -> list:
    with open(spec.VOICE_FILES, "r", encoding="utf-8", newline="") as fh:
        return list(csv.DictReader(fh))


def cmd_convert(a) -> int:
    work = work_dir(a)
    d = work / "convert"
    if d.exists():
        shutil.rmtree(d)
    (d / "wav").mkdir(parents=True)
    wanted = {}
    for row in variant_rows():
        if row["source"].startswith("master:"):
            key, _, chain = row["source"][7:].partition(".")
            src = master_path(work, key, chain or None)
            if not src.is_file():
                raise SystemExit("ERROR: no master %s (run cut and filter)" % src)
            shutil.copy2(src, d / "wav" / (row["wem_file"] + ".wav"))
            wanted[row["wem_file"]] = row
    r, secs = convert_dir(a, d / "wav", d / "conv")
    wems = {p.stem: p for p in (d / "conv" / "wem").rglob("*.wem")} if (d / "conv" / "wem").exists() else {}
    problems = [] if r.returncode == 0 else ["sktr_wwise.py exit %d: %s" % (r.returncode, (r.stdout + r.stderr)[-300:])]
    problems += ["no .wem for %s" % k for k in wanted if k not in wems]
    write_text_lf(EVIDENCE / "convert-console.txt", redact("EXIT=%d\n%s%s" % (r.returncode, r.stdout, r.stderr)))
    save_json("convert.json", {"format": "sktr-wp023-convert/1", "recorded_utc": utc(), "files": len(wanted), "seconds": secs,
                               "seconds_per_file": round(secs / max(1, len(wanted)), 3), "unattended": True,
                               "tool": "tools/pc/sktr_wwise.py convert (WwiseConsole convert-external-source)",
                               "wem": {k: {"sha256": sha256_file(p), "bytes": p.stat().st_size} for k, p in sorted(wems.items())},
                               "problems": problems})
    print("CONVERT %s files=%d seconds=%s" % ("OK" if not problems else "PROBLEMS", len(wems), secs))
    return 0 if not problems else 1


def voice_dir(root: Path, vt: str) -> Path:
    return root / "Sound" / "Voice" / PLUGIN / vt


def lipless_reason(ln: dict, f: dict, idx: dict):
    """None when a line may be staged with no lip file because vanilla ships none; else why it may not.

    Allowed only for a WHOLE line (vanilla audio, whole) staged where the speaker's face is not seen (comms, PA), and
    only when the index read the source plugin's lip-capable archives (face animation or Main) and found no .ffxanim.
    """
    if ln.get("kind") != "WHOLE":
        return "a %s line needs its lip: only a WHOLE line may go lipless" % ln.get("kind")
    if ln.get("staging") not in LIPLESS_STAGING:
        return "staged %s, the face is seen: an in-person line needs a lip" % ln.get("staging")
    if idx.get("format") != "sktr-wp023-index/2":
        return "index.json predates the lip-archive search: re-run index and extract"
    if not idx.get("lip_archives", {}).get(f["plugin"].lower()):
        return "no face-animation or Main archive of %s was read: the lip may be unsearched" % f["plugin"]
    if ba2.norm(f["path"][:-4] + ".ffxanim") in idx.get("entries", {}):
        return "the index found a vanilla lip but it was not extracted: re-run extract"
    if f["path"] not in idx.get("no_vanilla_lip", []):
        return "the index does not list it as having no vanilla lip"
    return None


def cmd_stage(a) -> int:
    s, work = cutspec(), work_dir(a)
    stage = work / "stage"
    if stage.exists():
        shutil.rmtree(stage)
    conv = {p.stem: p for p in (work / "convert" / "conv" / "wem").rglob("*.wem")} if (work / "convert").exists() else {}
    files, problems, missing_lips, lipless = {}, [], [], []
    by_key = {ln["line_key"]: ln for ln in s["lines"]}
    idx = load_json("index.json") if (EVIDENCE / "index.json").is_file() else {}
    for row in variant_rows():
        vt, wem = row["voice_type"], row["wem_file"]
        dst = voice_dir(stage, vt)
        dst.mkdir(parents=True, exist_ok=True)
        if row["source"].startswith("master:"):
            if wem not in conv:
                problems.append("no converted .wem for %s %s" % (row["line_key"], row["variant"]))
                continue
            shutil.copy2(conv[wem], dst / (wem + ".wem"))
        elif row["source"].startswith("bytecopy:"):
            f = next(x for x in by_key[row["line_key"]]["fragments"] if x["path"] == row["source"][9:])
            shutil.copy2(src_file(work, f), dst / (wem + ".wem"))
        else:
            continue
        if row["lip"] == "ck":
            lip = work / "lips" / vt / (wem + ".ffxanim")
            if lip.is_file():
                shutil.copy2(lip, dst / (wem + ".ffxanim"))
            else:
                missing_lips.append("%s %s" % (row["line_key"], row["variant"]))
        if row["lip"] == "vanilla-renamed":
            f = by_key[row["line_key"]]["fragments"][0] if row["source"].startswith("master:") else \
                next(x for x in by_key[row["line_key"]]["fragments"] if x["path"] == row["source"][9:])
            lip = src_file(work, f, ".ffxanim")
            if lip.is_file():
                shutil.copy2(lip, dst / (wem + ".ffxanim"))
            else:
                why = lipless_reason(by_key[row["line_key"]], f, idx)
                if why is None:
                    lipless.append({"line_key": row["line_key"], "variant": row["variant"], "voice_type": vt,
                                    "wem_file": wem, "source": f["path"], "staging": by_key[row["line_key"]]["staging"],
                                    "searched": idx["lip_archives"][f["plugin"].lower()]})
                else:
                    problems.append("no vanilla .ffxanim for %s (%s)" % (f["path"], why))
    for p in sorted(stage.rglob("*")):
        if p.is_file():
            files[p.relative_to(stage).as_posix()] = {"bytes": p.stat().st_size, "sha256": sha256_file(p)}
    save_json("stage.json", {"format": "sktr-wp023-stage/2", "recorded_utc": utc(), "files": files, "problems": problems,
                             "ck_lips_missing": missing_lips, "lipless_vanilla": lipless})
    print("STAGE %s files=%d ck_lips_missing=%d%s lipless_vanilla=%d" % (
        "OK" if not problems else "PROBLEMS", len(files), len(missing_lips),
        " (expected before the CK lip run)" if missing_lips else "", len(lipless)))
    for x in lipless:
        print("LIPLESS %s %s %s (%s; vanilla has no lip in %s)" % (x["line_key"], x["variant"], x["wem_file"], x["staging"],
                                                                  ", ".join(x["searched"])))
    for pr in problems:
        print("PROBLEM " + pr)
    return 0 if not problems else 1


def mod_dir() -> Path:
    return guard_write(dev_path("MO2", "mods", MOD))


def require_mo2_closed():
    import sktr_mo2
    sktr_mo2.require_closed(None)


def cmd_lipstage(a) -> int:
    require_mo2_closed()
    work = work_dir(a)
    mod = mod_dir()
    staged = {}
    for row in variant_rows():
        if row["lip"] not in ("ck", "ck-fail-expected"):
            continue
        dst = voice_dir(mod, row["voice_type"])
        dst.mkdir(parents=True, exist_ok=True)
        wav = dst / (row["wem_file"] + ".wav")
        if row["lip"] == "ck-fail-expected":
            dsp.write_wav(wav, [], 44100)  # a valid header with no samples: the control the FaceFX compiler must reject
        else:
            key = row["source"][7:].partition(".")[0]
            shutil.copy2(master_path(work, key), wav)  # the unfiltered master: same timing, clearer phonemes
        staged[wav.relative_to(mod).as_posix()] = {"line_key": row["line_key"], "variant": row["variant"], "sha256": sha256_file(wav)}
    save_json("lipstage.json", {"format": "sktr-wp023-lipstage/1", "recorded_utc": utc(), "mod": MOD, "wavs": staged,
                                "control": "%s.wav (empty)" % spec.LIPFAIL["wem_file"]})
    print("LIPSTAGE OK wavs=%d (CK lip run next: bor-run.md step C1, a window)" % len(staged))
    return 0


def cmd_lipharvest(a) -> int:
    require_mo2_closed()
    mod, work = mod_dir(), work_dir(a)
    st = load_json("lipstage.json")
    roots = [mod, dev_path("MO2", "overwrite")] + ([Path(a.extra_root)] if a.extra_root else [])
    started = None
    found, problems = {}, []
    for rel, info in st["wavs"].items():
        stem = Path(rel).stem
        hits = [p for r in roots if r.exists() for p in r.rglob(stem + ".ffxanim")]
        if hits:
            p = max(hits, key=lambda q: q.stat().st_mtime)
            found[stem] = {"line_key": info["line_key"], "from": str(p), "bytes": p.stat().st_size, "mtime": p.stat().st_mtime,
                           "sha256": sha256_file(p)}
            dst = work / "lips" / Path(rel).parent.name
            dst.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, dst / (stem + ".ffxanim"))
    times = sorted(v["mtime"] for v in found.values())
    per_file = round((times[-1] - times[0]) / max(1, len(times) - 1), 2) if len(times) > 1 else None
    log_hits = []
    if a.ck_log:
        for lp in a.ck_log:
            p = Path(lp)
            if p.is_file():
                for line in read_text(p).splitlines():
                    if any(Path(r).stem in line for r in st["wavs"]):
                        log_hits.append(redact(line.strip())[:300])
    failed_from_log = sorted({Path(r).stem for r in st["wavs"] for l in log_hits if Path(r).stem in l and re.search(r"(?i)fail|error|could not|unable", l)})
    for rel in st["wavs"]:  # the WAVs never stay in the mod (no .wav in any package, MASTER-PLAN 2.5 step 4b)
        w = mod / rel
        if w.is_file():
            w.unlink()
    rec = {"format": "sktr-wp023-lips/1", "recorded_utc": utc(), "staged": len(st["wavs"]), "generated": len(found),
           "seconds_per_file_from_mtimes": per_file, "files": found, "ck_log_lines": log_hits, "failed_from_log": failed_from_log,
           "control": spec.LIPFAIL["wem_file"], "control_failed_in_log": spec.LIPFAIL["wem_file"] in failed_from_log,
           "control_has_lip": spec.LIPFAIL["wem_file"] in found, "problems": problems}
    save_json("lips.json", rec)
    print("LIPHARVEST generated=%d of %d control_failed_in_log=%s" % (len(found), len(st["wavs"]), rec["control_failed_in_log"]))
    return 0


# ------------------------------------------------------------------ plugin

def scratch() -> Path:
    return guard_write(dev_path("scratch", "WP023"))


def build_config(path) -> dict:
    p = Path(path) if path else dev_path("build.config.json")
    if not p.is_file():
        raise SystemExit("ERROR: no build config at %s (docs/parts/WP-004/bor-run.md C2 makes it)" % p)
    return json.loads(read_text(p))


def cmd_build(a) -> int:
    out = scratch() / "out"
    if out.exists():
        shutil.rmtree(out)
    cmd = [sys.executable, str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(PROTO_CONFIG), "build",
           "--frozen", "--out", str(out), "--data", "none"]
    r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
    write_text_lf(EVIDENCE / "build.txt", redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    p = out / PLUGIN
    rec = {"format": "sktr-wp023-build/1", "recorded_utc": utc(), "exit": r.returncode, "esm": PLUGIN,
           "sha256": sha256_file(p) if p.is_file() else "MISSING"}
    save_json("build.json", rec)
    if r.returncode != 0 or not p.is_file():
        print("BUILD FAILED (see tests\\gates\\WP-023\\evidence\\build.txt)")
        return 1
    print("BUILD OK %s %s" % (PLUGIN, rec["sha256"]))
    return 0


def cmd_patch(a) -> int:
    src = scratch() / "out" / PLUGIN
    dst = scratch() / "patched" / PLUGIN
    dst.parent.mkdir(parents=True, exist_ok=True)
    done = esm.patch_file(src, dst, PROTO / "patches.json")
    items = esm.load(dst)
    write_text_lf(EVIDENCE / "patched-infos.txt", "\n".join(esm.dump_infos(items, "SkTr_P023_")) + "\n")
    rec = {"format": "sktr-wp023-patch/1", "recorded_utc": utc(), "built_sha256": sha256_file(src), "patched_sha256": sha256_file(dst),
           "ops": done, "patches_sha256": sha256_file(PROTO / "patches.json")}
    save_json("patch.json", rec)
    HASH_RECORD.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(HASH_RECORD, "%s  %s\n" % (rec["patched_sha256"], PLUGIN))
    print("PATCH OK ops=%d %s" % (len(done), rec["patched_sha256"]))
    return 0


def cmd_compile(a) -> int:
    cfg = build_config(a.config)
    vanilla = [Path(v) for v in cfg.get("vanillaSourceDirs", [])]
    out = scratch() / "pex"
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    psc = spec.HARNESS
    args = [psc.name, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in [PROTO] + vanilla), "-o=" + str(out)]
    r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(PROTO), capture_output=True, text=True, encoding="utf-8", errors="replace")
    pex = out / psc.with_suffix(".pex").name
    write_text_lf(EVIDENCE / "compile.txt", redact("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr)))
    rec = {"format": "sktr-wp023-compile/1", "recorded_utc": utc(), "release_flag": False, "exit": r.returncode,
           "psc_sha256": sha256_file(psc), "pex": sha256_file(pex) if pex.is_file() else "MISSING"}
    save_json("compile.json", rec)
    ok = r.returncode == 0 and pex.is_file()
    print("COMPILE OK" if ok else "COMPILE FAILED (see tests\\gates\\WP-023\\evidence\\compile.txt)")
    return 0 if ok else 1


def cmd_deploy(a) -> int:
    require_mo2_closed()
    work = work_dir(a)
    esm_p = scratch() / "patched" / PLUGIN
    pex = scratch() / "pex" / "SkTr_Proto023_Harness.pex"
    stage = work / "stage"
    for f in (esm_p, pex, stage):
        if not f.exists():
            raise SystemExit("ERROR: missing %s (run patch, compile and stage first)" % f)
    recorded = read_text(HASH_RECORD).split()[0] if HASH_RECORD.is_file() else ""
    if sha256_file(esm_p) != recorded:
        raise SystemExit("ERROR: %s does not hash to the recorded patched build: run build and patch again" % esm_p)
    mod = mod_dir()
    if mod.exists():
        shutil.rmtree(mod)
    (mod / "Scripts").mkdir(parents=True)
    shutil.copy2(esm_p, mod / PLUGIN)
    commands = []
    content = scratch() / "pack"
    if content.exists():
        shutil.rmtree(content)
    (content / "Scripts").mkdir(parents=True)
    shutil.copy2(pex, content / "Scripts" / pex.name)
    shutil.copytree(stage / "Sound", content / "Sound")
    if a.pack == "loose":
        shutil.copytree(content, mod, dirs_exist_ok=True)
    else:
        cfg = build_config(a.config)
        a2 = guard_exec(Path(cfg["archive2"]))
        stem = PLUGIN[:-4]
        if a.pack == "main":
            jobs = [("Main", content, "Default")]
        else:
            main_root = scratch() / "pack-main"
            voice_root = scratch() / "pack-voices"
            for d in (main_root, voice_root):
                if d.exists():
                    shutil.rmtree(d)
            shutil.copytree(content / "Scripts", main_root / "Scripts")
            shutil.copytree(content / "Sound", voice_root / "Sound")
            jobs = [("Main", main_root, "Default"), ("Voices_en", voice_root, "None")]
        for name, root, comp in jobs:
            ba = mod / ("%s - %s.ba2" % (stem, name))
            args = [str(root), "-create=" + str(ba), "-root=" + str(root), "-format=General", "-compression=" + comp]
            commands.append(subprocess.list2cmdline([str(a2)] + args))
            r = subprocess.run([str(a2)] + args, capture_output=True, text=True, encoding="utf-8", errors="replace")
            if r.returncode != 0 or not ba.is_file():
                raise SystemExit("ERROR: Archive2 failed for %s: %s" % (name, (r.stdout + r.stderr)[-300:]))
            arc = ba2.open_archive(ba)
            commands.append("# read back: version=%d method=%d files=%d packed=%d" % (arc.version, arc.method, len(arc.entries), sum(1 for e in arc.entries if e.packed)))
    files = {p.relative_to(mod).as_posix(): sha256_file(p) for p in sorted(mod.rglob("*")) if p.is_file()}
    loose_voice = [f for f in files if f.lower().startswith("sound/")]
    wavs = [f for f in files if f.lower().endswith(".wav")]
    rec = {"format": "sktr-wp023-deploy/1", "recorded_utc": utc(), "mod": MOD, "pack": a.pack, "files": files,
           "loose_voice_files": len(loose_voice), "wav_files": len(wavs), "archive2": [redact(c) for c in commands],
           "plugin_sha256": files.get(PLUGIN)}
    save_json("deploy-%s.json" % a.pack, rec)
    print("DEPLOY OK %s pack=%s files=%d loose_voice=%d" % (MOD, a.pack, len(files), len(loose_voice)))
    return 0


# ------------------------------------------------------------------ session

class Recorder(threading.Thread):
    """Loopback recording of the default output while the game runs (soundcard, as tools/pc/sktr_audio.py)."""

    def __init__(self, path: Path, sr: int = 48000):
        super().__init__(daemon=True)
        self.path, self.sr, self.stop_ev, self.started_local, self.error = path, sr, threading.Event(), None, None

    def run(self):
        try:
            import numpy as np
            import soundcard as sc
            spk = sc.default_speaker()
            mic = sc.get_microphone(id=str(spk.name), include_loopback=True)
            chunks = []
            with mic.recorder(samplerate=self.sr) as rec:
                self.started_local = _dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")
                while not self.stop_ev.is_set():
                    chunks.append(rec.record(numframes=self.sr // 2))
            x = np.concatenate(chunks) if chunks else np.zeros((0, 1))
            dsp.write_wav(self.path, x.mean(axis=1) if x.ndim > 1 else x, self.sr)
        except Exception as e:  # recorded, never fatal: the session still runs
            self.error = repr(e)


class Watcher(threading.Thread):
    """Polls the harness user log; 1.5 s after each 'line' line, takes a window capture (tools/pc/sktr_shot.py)."""

    def __init__(self, log: Path, out_root: Path, tag: str):
        super().__init__(daemon=True)
        self.log, self.out_root, self.tag, self.stop_ev, self.shots = log, out_root, tag, threading.Event(), []

    def run(self):
        seen = 0
        while not self.stop_ev.is_set():
            time.sleep(0.5)
            try:
                lines = self.log.read_text(encoding="utf-8", errors="replace").splitlines() if self.log.is_file() else []
            except OSError:
                continue
            for line in lines[seen:]:
                m = re.search(r"SKTR\|P023\|line\|sec=(\w) key=(\S+) v=(\S+)", line)
                if m:
                    time.sleep(1.5)
                    name = "%s-%s-%s-%d" % (m.group(1), m.group(2), m.group(3).replace("/", "_"), len(self.shots))
                    r = subprocess.run([sys.executable, str(REPO / "tools" / "pc" / "sktr_shot.py"), "WP023", name, "--epoch", self.tag,
                                        "--out-root", str(self.out_root), "--window", "Starfield.exe"],
                                       capture_output=True, text=True, encoding="utf-8", errors="replace")
                    self.shots.append({"name": name, "exit": r.returncode, "out": redact(r.stdout.strip()[-200:])})
            seen = len(lines)


def user_log_path() -> Path:
    import sktr_game
    return Path(sktr_game.mygames()) / "Logs" / "Script" / "User" / (USER_LOG + ".0.log")


def cmd_run(a) -> int:
    work = work_dir(a)
    out = EVIDENCE / ("session-" + a.tag)
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    sess = work / "sessions"
    sess.mkdir(parents=True, exist_ok=True)
    wav = sess / (a.tag + ".wav")
    shots = sess / ("shots-" + a.tag)
    rec = Recorder(wav)
    watch = Watcher(user_log_path(), shots, a.tag)
    rec.start()
    watch.start()
    time.sleep(1.0)
    cmd = [sys.executable, str(REPO / "tools" / "pc" / "sktr_game.py"), "run", "--id", "wp023-" + a.tag, "--profile", a.profile,
           "--user-log", USER_LOG, "--done", DONE_RE, "--timeout", str(a.timeout), "--out", str(out),
           "--bat-line", "coc " + a.cell, "--bat-line", "set SkTr_P023_G_Mode to %d" % a.mode, "--mod", MOD, "--plugin", PLUGIN]
    for kv in INI:
        cmd += ["--ini", kv]
    r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
    watch.stop_ev.set()
    rec.stop_ev.set()
    rec.join(30)
    watch.join(10)
    write_text_lf(EVIDENCE / ("run-console-%s.txt" % a.tag), redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    for p in out.rglob("*"):
        if p.is_file() and p.suffix.lower() in (".log", ".txt", ".md", ".json"):
            write_text_lf(p, redact(read_text(p)))
    meta = {"format": "sktr-wp023-session/1", "recorded_utc": utc(), "tag": a.tag, "mode": a.mode, "exit": r.returncode,
            "recording": {"wav": str(wav), "started_local": rec.started_local, "error": rec.error,
                          "sha256": sha256_file(wav) if wav.is_file() else None},
            "shots": watch.shots, "shots_dir": str(shots)}
    save_json("session-%s/meta.json" % a.tag, meta)
    print("RUN EXIT %d tag=%s recording=%s shots=%d" % (r.returncode, a.tag, "yes" if wav.is_file() else "NO (" + str(rec.error) + ")", len(watch.shots)))
    return r.returncode


def parse_user_log(path: Path) -> list:
    out = []
    for line in read_text(path).splitlines():
        m = re.match(r"^\[(\d{1,2}):(\d{2}):(\d{2})\]\s*(.*)$", line)
        if m:
            out.append((int(m.group(1)) * 3600 + int(m.group(2)) * 60 + int(m.group(3)), m.group(4)))
    return out


def cmd_measure(a) -> int:
    meta = load_json("session-%s/meta.json" % a.tag)
    logp = next(iter(sorted((EVIDENCE / ("session-" + a.tag)).rglob(USER_LOG + "*.log"))), None)
    if logp is None:
        raise SystemExit("ERROR: no %s user log in the session evidence" % USER_LOG)
    wav = Path(a.wav or meta["recording"]["wav"])
    started = meta["recording"]["started_local"]
    if not wav.is_file() or not started:
        raise SystemExit("ERROR: no session recording (%s)" % meta["recording"].get("error"))
    x, sr = dsp.read_wav(wav)
    t0 = _dt.datetime.strptime(started, "%Y-%m-%d %H:%M:%S.%f")
    base_s = t0.hour * 3600 + t0.minute * 60 + t0.second + t0.microsecond / 1e6
    ev = parse_user_log(logp)

    def seg(a_s, b_s):
        i, j = int(max(0, (a_s - base_s) * sr)), int(max(0, (b_s - base_s) * sr))
        return x[i:j]

    lines, ready, first = [], None, None
    for k, (t, msg) in enumerate(ev):
        if "|ready|" in msg:
            ready = t
        if "|line|" in msg:
            first = first if first is not None else t
            end = next((t2 for t2, m2 in ev[k + 1:] if "|said|" in m2), t + 10)
            m = re.search(r"sec=(\w) key=(\S+) v=(\S+)", msg)
            s_ = seg(t - 0.5, end + 1.5)
            pre = seg(t - 1.5, t - 0.5)
            lv, bl = dsp.levels(s_), dsp.levels(pre)
            lines.append({"sec": m.group(1), "key": m.group(2), "v": m.group(3), "t": t, "end": end, **lv,
                          "baseline_rms_db": bl["rms_db"], "rise_db": round(lv["rms_db"] - bl["rms_db"], 2),
                          "played": lv["peak_db"] > -45.0 and lv["rms_db"] - bl["rms_db"] >= 6.0})
    amb = dsp.levels(seg(ready + 1, first - 1)) if ready is not None and first is not None and first - ready > 3 else {"peak_db": None, "rms_db": None}
    control = amb.get("rms_db") is not None and amb["rms_db"] > -70.0
    rec = {"format": "sktr-wp023-measure/1", "recorded_utc": utc(), "tag": a.tag, "ambience": amb,
           "ambience_above_floor": control, "floor_rms_db": -70.0,
           "rule": "played = peak above -45 dBFS and the line's RMS at least 6 dB above the second before it; the "
                   "ambience between 'ready' and the first line must be above -70 dBFS RMS first (positive control, "
                   "docs/parts/WP-023/carried-gates.md), else every 'not played' is untrustworthy",
           "lines": lines}
    save_json("measure-%s.json" % a.tag, rec)
    print("MEASURE tag=%s ambience=%s lines=%d played=%d" % (a.tag, amb.get("rms_db"), len(lines), sum(1 for l in lines if l["played"])))
    return 0


def cmd_status(a) -> int:
    for p in sorted(EVIDENCE.glob("*.json")):
        try:
            d = json.loads(read_text(p))
        except ValueError:
            d = {}
        print("%s: %s" % (p.name, d.get("recorded_utc", "?")))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--data")
    ap.add_argument("--work")
    ap.add_argument("--vgmstream")
    ap.add_argument("--wwise-console")
    ap.add_argument("--project")
    ap.add_argument("--config", help="build config (default <dev root>\\build.config.json)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("index", "extract", "decode", "playercheck", "cut", "filter", "abclip", "convert", "stage", "lipstage",
                 "build", "patch", "compile", "status"):
        sub.add_parser(name)
    h = sub.add_parser("lipharvest")
    h.add_argument("--ck-log", action="append", help="a CK log file to search for our file names (repeatable)")
    h.add_argument("--extra-root", help="one more folder to search for the .ffxanim files")
    d = sub.add_parser("deploy")
    d.add_argument("--pack", choices=("loose", "main", "voices"), default="loose")
    r = sub.add_parser("run")
    r.add_argument("--tag", required=True)
    r.add_argument("--mode", type=int, default=7)
    r.add_argument("--profile", default="SkTr-dev")
    r.add_argument("--cell", default=COC_CELL)
    r.add_argument("--timeout", type=float, default=1500.0)
    m = sub.add_parser("measure")
    m.add_argument("--tag", required=True)
    m.add_argument("--wav")
    a = ap.parse_args(argv)
    fn = {"index": cmd_index, "extract": cmd_extract, "decode": cmd_decode, "playercheck": cmd_playercheck, "cut": cmd_cut,
          "filter": cmd_filter, "abclip": cmd_abclip, "convert": cmd_convert, "stage": cmd_stage, "lipstage": cmd_lipstage,
          "lipharvest": cmd_lipharvest, "build": cmd_build, "patch": cmd_patch, "compile": cmd_compile, "deploy": cmd_deploy,
          "run": cmd_run, "measure": cmd_measure, "status": cmd_status}[a.cmd]
    return fn(a)


if __name__ == "__main__":
    sys.exit(main())
