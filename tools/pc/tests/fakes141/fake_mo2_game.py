"""Fake `ModOrganizer.exe -p <profile> run -e "Starfield (dev)"` for the sktr_game.py tests (WP-141 leaf 141.2).

It plays MO2 and the game in one process, like the dev game of WP-205 P2 does in sequence:
  * registers itself as Starfield.exe in the SKTR_FAKE_PROCS list (what tasklist would show);
  * reads the profile's StarfieldCustom.ini, StarfieldPrefs.ini and plugins.txt and the startup bat the INI names,
    and writes what it saw to <SKTR_FAKE_STATE>/seen.json (so a test can prove the edits were there during the run);
  * rewrites ContentCatalog.txt's Timestamp line and Pipeline.cache (as a save load does, FH-11) and plugins.txt
    (the game rewrites it on exit);
  * writes the harness user log (Logs/Script/User/SkTr_Harness.0.log) and a Papyrus.0.log;
  * SKTR_FAKE_MODE: self-quit (default: DONE, then exit 0), hang (DONE never written, never exits),
    fail (a FAIL line, DONE, exit 0), no-start (exits at once without starting the game).
"""
import json
import os
import re
import sys
import time
from pathlib import Path


def procs(update):
    f = os.environ.get("SKTR_FAKE_PROCS")
    if not f:
        return
    try:
        with open(f, "r", encoding="utf-8") as fh:
            cur = json.load(fh)
    except (OSError, ValueError):
        cur = []
    cur = update(cur)
    with open(f, "w", encoding="utf-8") as fh:
        json.dump(cur, fh)


def main():
    args = sys.argv[1:]
    mode = os.environ.get("SKTR_FAKE_MODE", "self-quit")
    if mode == "no-start":
        return 0
    profile = args[args.index("-p") + 1]
    dev = Path(os.environ["SKTR_DEV_ROOT"])
    prof = dev / "MO2" / "profiles" / profile
    lad = Path(os.environ["SKTR_LOCALAPPDATA"])
    mg = Path(os.environ["SKTR_MYGAMES"])
    pid = os.getpid()
    procs(lambda c: c + [{"name": "Starfield.exe", "pid": pid}])
    custom = (prof / "StarfieldCustom.ini").read_text(encoding="utf-8")
    m = re.search(r"(?mi)^sStartingConsoleCommand=(.*?)\r?$", custom)
    cmd = m.group(1) if m else ""
    bat_text = ""
    if cmd.lower().startswith("bat "):
        bat = dev / "Stock Game" / (cmd[4:].strip() + ".txt")
        bat_text = bat.read_bytes().decode("utf-8") if bat.is_file() else "MISSING"
    prefs = (prof / "StarfieldPrefs.ini").read_text(encoding="utf-8") if (prof / "StarfieldPrefs.ini").is_file() else ""
    state = Path(os.environ.get("SKTR_FAKE_STATE", str(dev)))
    state.mkdir(parents=True, exist_ok=True)
    seen = {"argv": args, "ini_cmd": cmd, "bat_text": bat_text,
            "fullscreen_off": bool(re.search(r"(?mi)^bFull Screen=0\r?$", prefs)),
            "plugins": (prof / "plugins.txt").read_bytes().decode("utf-8"),
            "modlist": (prof / "modlist.txt").read_bytes().decode("utf-8")}
    (state / "seen.json").write_text(json.dumps(seen, indent=1), encoding="utf-8")
    cat = lad / "ContentCatalog.txt"
    cat.write_text(re.sub(r"Timestamp\": \d+", "Timestamp\": 1799999999", cat.read_text(encoding="utf-8")), encoding="utf-8")
    (lad / "Pipeline.cache").write_bytes(b"rebuilt shader cache " * 50)
    user = mg / "Logs" / "Script" / "User"
    user.mkdir(parents=True, exist_ok=True)
    lines = ["SKTR|HARNESS|START case=FAKE version=1.16.244.0 config=Release Final",
             "SKTR|FAKE|3d|PASS cell=qasmoke"]
    if mode == "fail":
        lines.append("SKTR|FAKE|core|FAIL quest=0 not running")
    if mode != "hang":
        lines.append("SKTR|DONE|FAKE|pass=1 fail=%d" % (1 if mode == "fail" else 0))
    (user / "SkTr_Harness.0.log").write_text("".join("[12/10/2026 - 05:20:0%d] %s\n" % (i, l) for i, l in enumerate(lines)), encoding="utf-8")
    pap = mg / "Logs" / "Script" / "Papyrus.0.log"
    pap.write_text("[12/10/2026 - 05:20:00] Papyrus log opened (PC)\n[12/10/2026 - 05:20:01] SkTr_Harness OnQuestInit\n", encoding="utf-8")
    (prof / "plugins.txt").write_text("# rewritten by the game on exit\r\n*Starfield.esm\r\n", encoding="utf-8")
    if mode == "hang":
        while True:
            time.sleep(0.2)
    time.sleep(0.3)
    procs(lambda c: [e for e in c if e.get("pid") != pid])
    return 0


if __name__ == "__main__":
    sys.exit(main())
