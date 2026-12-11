"""sktr_game.py: one dev-game session from the shell, with no window input (WP-141 leaf 141.2; WP-205 P2, P2b, P3).

Called by tools\\pc\\sktr_game.ps1, or directly through the venv path:
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\sktr_game.py run --id E1-F02 --bat-line "load E1-F02-NEW"

run: the proven loop of WP-205 P2 as one command (plan/03 §6.1 step 11, §6.2, §6.4, §8.2, §11):
  1. refuses to start while ModOrganizer.exe, Starfield.exe, CreationKit.exe or SF1Edit64.exe runs (exit 6; nothing
     written);
  2. session backup (plan/03 §2 rule 11, m0 contract rev 5): a new folder
     <backup root>\\localappdata-<YYYY-MM-DD-HHMM>Z\\ (default root E:\\SkipTracerBackup) gets ContentCatalog.txt and
     Pipeline.cache from %LOCALAPPDATA%\\Starfield\\ and the profile's lists and INIs (profile-<name>\\);
  3. records for tools/gates/wp-002/check-contentcatalog.mjs in --records (default: --out): localappdata-before.txt
     (taken before the copy), localappdata-backup.txt, then after the game localappdata-after.txt (before the
     restore), localappdata-restored.txt and localappdata-session.md (sktr-listing v1, as list-tree.mjs writes);
  4. for the run, with MO2 closed: StarfieldCustom.ini [General] sStartingConsoleCommand=bat sktr_<id> (P2, P2b),
     windowed StarfieldPrefs.ini (P3 captures need a window), optional extra mods and plugins (sktr_mo2 rules),
     and the bat file <Stock Game>\\sktr_<id>.txt (CRLF; the only file written in the game root, plan/03 §2 rule 3);
  5. ModOrganizer.exe -p <profile> run -e "Starfield (dev)"; waits for the game, then watches the harness user
     log (Logs\\Script\\User\\<user log>.0.log, Debug.TraceUser) for --done; after DONE the game should quit by
     itself (the harness calls Debug.QuitGame); it is killed only after --quit-grace, or at --timeout;
  6. copies the user log and the SkTr lines of Papyrus.0.log to --out, writes exit.txt (EXIT_REASON=SELF |
     KILLED_AFTER_DONE | KILLED_AT_TIMEOUT | GAME_NEVER_STARTED);
  7. always (also after an error): restores the lists and INIs from the session folder, removes the bat, restores
     ContentCatalog.txt from the session folder and checks its hash equals the pre-session hash; Pipeline.cache is
     kept in the backup, not restored or compared; lists MO2\\overwrite (must be empty).
restore --session <dir> [--profile P]: the step-7 restore alone, from a session folder (after a crash of this tool).
check-log <user log> [--done RE] [--fail RE]: PASS/FAIL/DONE counts of a harness log (exit 0 when DONE and no FAIL).

Exit codes: 0 DONE seen, no FAIL line, the game quit by itself, restore equal, overwrite empty; 1 no DONE or a FAIL
line; 3 overwrite not empty; 4 restore hash differs; 5 the game never started; 6 busy (a program above runs);
7 killed (timeout or no quit after DONE); 9 safety refusal (modlist tree, sktr_common.py).
Paths: SKTR_DEV_ROOT (E:\\SkipTracerDev), SKTR_LOCALAPPDATA (%LOCALAPPDATA%\\Starfield), SKTR_MYGAMES
(Documents\\My Games\\Starfield), SKTR_BACKUP_ROOT (E:\\SkipTracerBackup). Test hooks (never set on bor): an --mo2
path ending in .py is run with this interpreter, and SKTR_FAKE_PROCS names a JSON list of running processes
[{"name": ..., "pid": ...}] used instead of tasklist.
"""

from __future__ import annotations

import argparse
import datetime as _dt
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import (SafetyError, dev_path, die, guard_exec, guard_write, is_windows, read_text,  # noqa: E402
                         sha256_file, unique_path, write_text_crlf, write_text_lf)
import sktr_mo2  # noqa: E402

BUSY = ("ModOrganizer.exe", "Starfield.exe", "CreationKit.exe", "SF1Edit64.exe")


def dev_tools_at(mo2=None) -> dict:
    """The dev copies of MO2 and SF1Edit: only these count as busy (Stephen's own modlist MO2/SF1Edit may run)."""
    return {"ModOrganizer.exe": [str(mo2 or dev_path("MO2", "ModOrganizer.exe"))],
            "SF1Edit64.exe": [str(dev_path("Tools", "SF1Edit", "SF1Edit64.exe"))]}
GAME = "Starfield.exe"
CATALOG = "ContentCatalog.txt"
CACHE = "Pipeline.cache"
DEFAULT_DONE = r"SKTR\|DONE\|"
DEFAULT_FAIL = r"SKTR\|[^|\r\n]*\|[^\r\n]*\bFAIL\b"
ID_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$")


# ------------------------------------------------------------------ paths

def localappdata() -> Path:
    if os.environ.get("SKTR_LOCALAPPDATA"):
        return Path(os.environ["SKTR_LOCALAPPDATA"])
    return Path(os.environ.get("LOCALAPPDATA", str(Path.home() / "AppData" / "Local"))) / "Starfield"


def documents() -> Path:
    """The shell's Documents folder: on bor it is redirected to OneDrive (%USERPROFILE%\\OneDrive\\Documents), where
    the game writes My Games; %USERPROFILE%\\Documents does not exist there (WP-141 leaf 141.5, bor finding F7)."""
    if is_windows():
        try:
            import ctypes
            buf = ctypes.create_unicode_buffer(260)
            if ctypes.windll.shell32.SHGetFolderPathW(None, 5, None, 0, buf) == 0 and buf.value:  # CSIDL_PERSONAL
                return Path(buf.value)
        except (OSError, AttributeError):
            pass
    return Path(os.environ.get("USERPROFILE", str(Path.home()))) / "Documents"


def mygames() -> Path:
    if os.environ.get("SKTR_MYGAMES"):
        return Path(os.environ["SKTR_MYGAMES"])
    return documents() / "My Games" / "Starfield"


def backup_root() -> Path:
    return Path(os.environ.get("SKTR_BACKUP_ROOT", r"E:\SkipTracerBackup"))


def redact(text: str) -> str:
    """Records go to a public repo: the user's profile folder becomes C:\\Users\\USER (as WP-205's launch-lib did)."""
    prof = os.environ.get("USERPROFILE")
    if prof and len(prof) > 3:
        text = re.sub(re.escape(prof.rstrip("\\/")), lambda m: "C:\\Users\\USER", text, flags=re.I)
    return text


def utc_now() -> str:
    return _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"


# ------------------------------------------------------------------ processes

class Procs:
    """Running processes: image name, pid and executable path (PowerShell CIM on Windows, tasklist as a fallback
    with no paths; a JSON file under the SKTR_FAKE_PROCS test hook, entries {name, pid, path?}).

    A check can be path-aware: running(names, at={name: [exe paths]}) then counts a process of a listed name only
    when its executable is one of those paths, so Stephen's own Mod Organizer or SF1Edit (his Wabbajack modlist)
    never blocks or gets killed by a dev run. A process whose path cannot be read still counts for a refusal
    check (safe side) but never for a kill (owned())."""

    def __init__(self, fake=None):
        self.fake = fake or os.environ.get("SKTR_FAKE_PROCS")

    def _all(self) -> list[tuple[str, int, str | None]]:
        if self.fake:
            try:
                with open(self.fake, "r", encoding="utf-8") as fh:
                    return [(e["name"], int(e["pid"]), e.get("path")) for e in json.load(fh)]
            except (OSError, ValueError):
                return []
        if not is_windows():
            return []
        ps = ("Get-CimInstance Win32_Process | ForEach-Object { '{0}|{1}|{2}' -f $_.ProcessId, $_.Name, "
              "$_.ExecutablePath }")
        try:
            res = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", ps], capture_output=True,
                                 text=True, encoding="utf-8", errors="replace", check=False, timeout=60)
            rows = []
            for line in res.stdout.splitlines():
                parts = line.strip().split("|", 2)
                if len(parts) == 3 and parts[0].isdigit():
                    rows.append((parts[1], int(parts[0]), parts[2] or None))
            if res.returncode == 0 and rows:
                return rows
        except (OSError, subprocess.TimeoutExpired):
            pass
        out = subprocess.run(["tasklist", "/FO", "CSV", "/NH"], capture_output=True, text=True, encoding="utf-8",
                             errors="replace", check=False).stdout
        rows = []
        for line in out.splitlines():
            m = re.match(r'^"([^"]+)","(\d+)"', line.strip())
            if m:
                rows.append((m.group(1), int(m.group(2)), None))
        return rows

    @staticmethod
    def _norm(path) -> str:
        return os.path.normcase(str(path).strip().strip('"').replace("/", "\\")).lower()

    def _match(self, names, at, unknown: bool) -> list[tuple[str, int]]:
        keys = {n.lower() for n in names}
        where = {k.lower(): {self._norm(x) for x in v} for k, v in (at or {}).items()}
        hits = []
        for n, p, path in self._all():
            k = n.lower()
            if k not in keys:
                continue
            if k in where:
                if path is None:
                    if not unknown:
                        continue
                elif self._norm(path) not in where[k]:
                    continue
            hits.append((n, p))
        return hits

    def running(self, names, at=None) -> list[tuple[str, int]]:
        """Processes with one of these image names; for a name in `at`, only those running from a listed path
        (or whose path is unreadable: refuse on the safe side)."""
        return self._match(names, at, unknown=True)

    def owned(self, names, at=None) -> list[tuple[str, int]]:
        """Like running(), but a process whose path is unreadable is left out: the list of what a run may kill."""
        return self._match(names, at, unknown=False)

    def kill_tree(self, pid: int, popen=None) -> None:
        if popen is not None and popen.pid == pid:
            popen.kill()
            return
        if is_windows():
            subprocess.run(["taskkill", "/PID", str(pid), "/T", "/F"], capture_output=True, check=False)


# ------------------------------------------------------------------ INI and listing helpers

def ini_set(text: str, section: str, key: str, value: str) -> str:
    """Set key=value in [section] (case-insensitive names), keeping every other line; adds what is missing."""
    lines = text.replace("\r\n", "\n").split("\n")
    if lines and lines[-1] == "":
        lines.pop()
    cur, sec_end, sec_found = None, None, False
    for i, line in enumerate(lines):
        m = re.match(r"^\s*\[([^\]]+)\]\s*$", line)
        if m:
            if cur is not None and cur.lower() == section.lower():
                sec_end = i
            cur = m.group(1)
            if cur.lower() == section.lower():
                sec_found, sec_end = True, None
            continue
        if cur is not None and cur.lower() == section.lower():
            k = re.match(r"^\s*([^=;#]+?)\s*=", line)
            if k and k.group(1).lower() == key.lower():
                lines[i] = "%s=%s" % (k.group(1), value)
                return "\n".join(lines) + "\n"
    if not sec_found:
        if lines and lines[-1].strip():
            lines.append("")
        lines += ["[%s]" % section, "%s=%s" % (key, value)]
    else:
        at = sec_end if sec_end is not None else len(lines)
        while at > 0 and not lines[at - 1].strip():
            at -= 1
        lines.insert(at, "%s=%s" % (key, value))
    return "\n".join(lines) + "\n"


def listing(root: Path, out: Path, max_depth: int = 1) -> None:
    """Write a listing of root in the sktr-listing v1 format of tools/gates/wp-002/list-tree.mjs (hashes on)."""
    rows = []

    def iso(t):
        return _dt.datetime.fromtimestamp(t, _dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"

    def walk(d: Path, rel: str, depth: int):
        try:
            ents = sorted(d.iterdir(), key=lambda p: p.name.lower())
        except OSError as exc:
            rows.append(["D", rel or ".", "-", "-", "ERR:%s" % type(exc).__name__])
            return
        for p in ents:
            r = (rel + "\\" + p.name) if rel else p.name
            if p.resolve() == out.resolve():
                continue
            st = p.lstat()
            if p.is_symlink():
                rows.append(["F", r, str(st.st_size), iso(st.st_mtime), "LINK"])
            elif p.is_dir():
                rows.append(["D", r, "-", iso(st.st_mtime), "-"])
                if depth + 1 < max_depth:
                    walk(p, r, depth + 1)
            elif p.is_file():
                rows.append(["F", r, str(st.st_size), iso(st.st_mtime), sha256_file(p)])

    walk(root, "", 0)
    head = ["# format: sktr-listing v1", "# root: %s" % redact(str(root.resolve())), "# recorded_utc: %s" % utc_now(), "# hashes: yes",
            "# max_depth: %d" % max_depth, "# full: -", "# host: %s" % ("win32" if is_windows() else sys.platform)]
    guard_write(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(out, "\n".join(head) + "\n" + "".join("\t".join(r) + "\n" for r in rows))


def count_log(text: str, done_re: str, fail_re: str) -> dict:
    lines = text.splitlines()
    return {
        "done": sum(1 for l in lines if re.search(done_re, l)),
        "fail": sum(1 for l in lines if re.search(fail_re, l)),
        "pass": sum(1 for l in lines if re.search(r"SKTR\|[^\r\n]*\bPASS\b", l)),
        "lines": len(lines),
    }


def read_maybe(path: Path) -> str:
    try:
        return read_text(path)
    except OSError:
        return ""


# ------------------------------------------------------------------ the session

class Session:
    def __init__(self, a, procs: Procs):
        self.a = a
        self.procs = procs
        self.profile = sktr_mo2.profile_dir(a.profile)
        self.game_root = dev_path("Stock Game")
        self.overwrite = dev_path("MO2", "overwrite")
        self.mo2 = guard_exec(Path(a.mo2) if a.mo2 else dev_path("MO2", "ModOrganizer.exe"))
        self.out = guard_write(Path(a.out) if a.out else dev_path("evidence", "runs", a.id))
        self.records = guard_write(Path(a.records) if a.records else self.out)
        self.lad = localappdata()
        self.user_dir = mygames() / "Logs" / "Script" / "User"
        self.papyrus = mygames() / "Logs" / "Script" / "Papyrus.0.log"
        self.bat = self.game_root / ("sktr_%s.txt" % a.id)
        self.session_dir = None
        self.before_sha = None
        self.user_log = self.user_dir / ("%s.0.log" % a.user_log)
        self.kv = {}
        self.code = 0

    # --- 2./3. backup and records
    def backup(self):
        root = guard_write(backup_root())
        stamp = _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%d-%H%MZ")
        self.session_dir = guard_write(unique_path(root / ("localappdata-%s" % stamp)))
        listing(self.lad, self.records / "localappdata-before.txt")
        self.session_dir.mkdir(parents=True)
        for n in (CATALOG, CACHE):
            if (self.lad / n).is_file():
                shutil.copy2(self.lad / n, self.session_dir / n)
        if not (self.session_dir / CATALOG).is_file():
            raise RuntimeError("no %s in %s to back up" % (CATALOG, self.lad))
        self.before_sha = sha256_file(self.lad / CATALOG)
        if sha256_file(self.session_dir / CATALOG) != self.before_sha:
            raise RuntimeError("the backup copy of %s does not hash like the original" % CATALOG)
        sktr_mo2.copy_profile(self.profile, self.session_dir / ("profile-%s" % self.a.profile))
        listing(self.session_dir, self.records / "localappdata-backup.txt")
        write_text_lf(self.session_dir / "session.txt", "run %s profile %s started by sktr_game.py\n" % (self.a.id, self.a.profile))

    # --- 4. edits for the run
    def prepare(self):
        bat_lines = list(self.a.bat_line or [])
        if self.a.bat_file:
            bat_lines += [l for l in read_text(self.a.bat_file).splitlines() if l.strip()]
        if not bat_lines:
            die("no startup bat line: give --bat-line or --bat-file (P2: the run starts from a bat)")
        guard_write(self.bat)
        write_text_crlf(self.bat, "\n".join(bat_lines) + "\n")
        self.kv["bat"] = " | ".join(bat_lines)
        ci = self.profile / "StarfieldCustom.ini"
        text = ini_set(read_maybe(ci), "General", "sStartingConsoleCommand", "bat sktr_%s" % self.a.id)
        for kv in self.a.ini or []:
            m = re.match(r"^([^:=]+):([^=]+)=(.*)$", kv)
            if not m:
                die("--ini wants Section:key=value, got %r" % kv)
            text = ini_set(text, m.group(1), m.group(2), m.group(3))
        write_text_crlf(ci, text)
        if self.a.windowed:
            pi = self.profile / "StarfieldPrefs.ini"
            t = read_maybe(pi)
            for k, v in (("bFull Screen", "0"), ("bBorderless", "0"), ("iSize W", "1280"), ("iSize H", "720")):
                t = ini_set(t, "Display", k, v)
            write_text_crlf(pi, t)
        if self.a.mod or self.a.plugin:
            ml = sktr_mo2.read_list(self.profile / "modlist.txt")
            for m in self.a.mod or []:
                ml = sktr_mo2.set_mod(ml, m, True)
            sktr_mo2.write_list(self.profile / "modlist.txt", ml)
            pl = sktr_mo2.read_list(self.profile / "plugins.txt")
            for p in self.a.plugin or []:
                pl = sktr_mo2.set_plugin(pl, p, True)
            sktr_mo2.write_list(self.profile / "plugins.txt", pl)
        if self.user_log.is_file():  # an old log would show an old DONE line; kept, never deleted
            self.out.mkdir(parents=True, exist_ok=True)
            shutil.move(str(self.user_log), str(unique_path(self.out / ("%s.before-run.log" % self.a.user_log))))

    # --- 5. launch and wait
    def launch_and_wait(self):
        cmd = sktr_mo2.run_command(self.mo2, self.a.profile, exe_title=self.a.exe_title)
        self.kv["command"] = subprocess.list2cmdline(cmd)
        self.kv["started_utc"] = utc_now()
        t0 = time.monotonic()
        popen = subprocess.Popen(cmd, stdin=subprocess.DEVNULL)
        self.popen = popen
        game_pid, done_at, reason = None, None, None
        while True:
            el = time.monotonic() - t0
            g = self.procs.running([GAME])
            if g and game_pid is None:
                game_pid = g[0][1]
                self.kv["game_started_s"] = "%.1f" % el
            if game_pid is not None and not any(p == game_pid for _, p in g):
                reason = "SELF"
                self.kv["game_exit_s"] = "%.1f" % el
                break
            if game_pid is None and el > self.a.start_timeout:
                reason = "GAME_NEVER_STARTED"
                break
            if done_at is None and self.user_log.is_file():
                c = count_log(read_maybe(self.user_log), self.a.done, self.a.fail)
                if c["done"]:
                    done_at = el
                    self.kv["done_seen_s"] = "%.1f" % el
            if done_at is not None and el - done_at > self.a.quit_grace:
                reason = "KILLED_AFTER_DONE"
                break
            if el > self.a.timeout:
                reason = "KILLED_AT_TIMEOUT"
                break
            time.sleep(self.a.poll)
        if reason.startswith("KILLED") and game_pid is not None:
            self.procs.kill_tree(game_pid, popen)
        # MO2 may stay after the game (P2): give it a moment, then end it.
        end = time.monotonic() + self.a.mo2_grace
        mine = {"ModOrganizer.exe": [str(self.mo2)]}
        while time.monotonic() < end and (popen.poll() is None or self.procs.owned(["ModOrganizer.exe"], mine)):
            time.sleep(self.a.poll)
        for _, pid in self.procs.owned(["ModOrganizer.exe"], mine):
            self.procs.kill_tree(pid)
            self.kv["mo2_killed"] = "yes"
        if popen.poll() is None:
            popen.kill()
        popen.wait()
        self.kv["finished_utc"] = utc_now()
        self.kv["exit_reason"] = reason
        return reason

    # --- 6. logs
    def collect(self, reason):
        self.out.mkdir(parents=True, exist_ok=True)
        text = read_maybe(self.user_log)
        if self.user_log.is_file():
            shutil.copy2(self.user_log, self.out / ("%s.user.log" % self.a.user_log))
        pap = [l for l in read_maybe(self.papyrus).splitlines() if re.search(r"sktr|error|warning", l, re.I)]
        write_text_lf(self.out / "papyrus-sktr-lines.log", "\n".join(pap[-400:]) + "\n")
        c = count_log(text, self.a.done, self.a.fail)
        self.kv.update({"log_done": c["done"], "log_pass": c["pass"], "log_fail": c["fail"]})
        return c

    # --- 7. restore (also after an error)
    def restore(self):
        if self.session_dir is None or self.before_sha is None:
            return
        if not self.kv.get("finished_utc"):
            self.kv["finished_utc"] = utc_now()
        listing(self.lad, self.records / "localappdata-after.txt")
        restore_from(self.session_dir, self.a.profile, self.profile)
        if self.bat.exists():
            self.bat.unlink()
        restored_sha = sha256_file(self.lad / CATALOG)
        self.kv["restored_utc"] = utc_now()
        listing(self.lad, self.records / "localappdata-restored.txt")
        self.kv["restore_ok"] = "yes" if restored_sha == self.before_sha else "NO"
        ow = sorted(p.relative_to(self.overwrite).as_posix() for p in self.overwrite.rglob("*") if p.is_file()) if self.overwrite.is_dir() else []
        self.out.mkdir(parents=True, exist_ok=True)
        write_text_lf(self.out / "overwrite-after.txt", ("\n".join(ow) if ow else "EMPTY") + "\n")
        self.kv["overwrite_after"] = "EMPTY" if not ow else "%d file(s)" % len(ow)
        sess = [
            "recorded_utc: %s" % utc_now(),
            "profile: %s" % self.a.profile,
            "backup_dir: %s" % self.session_dir.resolve(),
            "started_utc: %s" % self.kv.get("started_utc", self.kv["finished_utc"]),
            "finished_utc: %s" % self.kv["finished_utc"],
            "restored_utc: %s" % self.kv["restored_utc"],
            "pipeline_cache: backed up, not restored, not compared (both installs rebuild it)",
            "restore_source: %s" % (self.session_dir / CATALOG).resolve(),
            "before_sha256: %s" % self.before_sha,
            "restored_sha256: %s" % restored_sha,
            "run_id: %s" % self.a.id,
            "exit_reason: %s" % self.kv.get("exit_reason", "ERROR"),
            "what: one dev session by tools/pc/sktr_game.py (bat start, harness log, quit, restore)",
        ]
        write_text_lf(self.records / "localappdata-session.md", redact("\n".join(sess) + "\n"))

    def write_exit(self):
        self.out.mkdir(parents=True, exist_ok=True)
        body = "".join("%s=%s\n" % (k, v) for k, v in self.kv.items())
        write_text_lf(self.out / "exit.txt", redact(body + "EXIT_REASON=%s\n" % self.kv.get("exit_reason", "ERROR")))


def restore_from(session_dir: Path, profile_name: str, profile: Path) -> None:
    """Put back the profile files and ContentCatalog.txt from a session folder (Pipeline.cache stays as it is)."""
    src = session_dir / ("profile-%s" % profile_name)
    if src.is_dir():
        sktr_mo2.copy_profile(src, profile)
    cat = session_dir / CATALOG
    if not cat.is_file():
        raise RuntimeError("no %s in the session folder %s" % (CATALOG, session_dir))
    dst = guard_write(localappdata() / CATALOG)
    shutil.copy2(cat, dst)


def cmd_run(a, procs: Procs) -> int:
    if not ID_RE.match(a.id):
        die("bad --id %r (letters, digits, - and _; it names the bat file sktr_<id>.txt)" % a.id)
    busy = procs.running(BUSY, dev_tools_at(a.mo2))
    if busy:
        print("ERROR: not starting: %s running (MO2, the game, the CK and SF1Edit must be closed; plan/03 §2 rule 5)"
              % ", ".join("%s pid %d" % b for b in busy), file=sys.stderr)
        return 6
    s = Session(a, procs)
    reason = None
    try:
        s.backup()
        s.prepare()
        reason = s.launch_and_wait()
        c = s.collect(reason)
    finally:
        try:
            s.restore()
        finally:
            s.write_exit()
    print(read_text(s.out / "exit.txt"), end="")
    if s.kv.get("restore_ok") != "yes":
        print("ERROR: %s after the restore differs from the pre-session hash" % CATALOG, file=sys.stderr)
        return 4
    if reason == "GAME_NEVER_STARTED":
        return 5
    if s.kv.get("overwrite_after") != "EMPTY":
        return 3
    if reason in ("KILLED_AT_TIMEOUT", "KILLED_AFTER_DONE"):
        return 7
    if not c["done"] or c["fail"]:
        return 1
    return 0


def main(argv=None, procs=None) -> int:
    ap = argparse.ArgumentParser(prog="sktr_game.py")
    sub = ap.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("run")
    r.add_argument("--id", required=True, help="run id; names the bat sktr_<id>.txt and the evidence folder")
    r.add_argument("--profile", default="SkTr-dev")
    r.add_argument("--bat-line", action="append", help="a console line for the startup bat (repeatable)")
    r.add_argument("--bat-file", help="a file of console lines (sktr_bat.py output)")
    r.add_argument("--done", default=DEFAULT_DONE, help="regex of the harness line that ends the run")
    r.add_argument("--fail", default=DEFAULT_FAIL, help="regex of a failing harness line")
    r.add_argument("--user-log", default="SkTr_Harness", help="Debug.OpenUserLog name of the harness")
    r.add_argument("--timeout", type=float, default=600.0)
    r.add_argument("--start-timeout", type=float, default=180.0)
    r.add_argument("--quit-grace", type=float, default=90.0, help="seconds after DONE before the game is killed")
    r.add_argument("--mo2-grace", type=float, default=15.0)
    r.add_argument("--poll", type=float, default=2.0)
    r.add_argument("--windowed", action="store_true", default=True)
    r.add_argument("--no-windowed", dest="windowed", action="store_false")
    r.add_argument("--ini", action="append", help="extra StarfieldCustom.ini line for the run: Section:key=value")
    r.add_argument("--mod", action="append", help="enable this MO2 mod for the run (restored after)")
    r.add_argument("--plugin", action="append", help="enable this plugin for the run (restored after)")
    r.add_argument("--exe-title", default="Starfield (dev)")
    r.add_argument("--mo2")
    r.add_argument("--out", help="evidence folder (default <dev root>\\evidence\\runs\\<id>)")
    r.add_argument("--records", help="folder for the localappdata-* records (default --out)")
    rs = sub.add_parser("restore")
    rs.add_argument("--session", required=True)
    rs.add_argument("--profile", default="SkTr-dev")
    cl = sub.add_parser("check-log")
    cl.add_argument("log")
    cl.add_argument("--done", default=DEFAULT_DONE)
    cl.add_argument("--fail", default=DEFAULT_FAIL)
    a = ap.parse_args(argv)
    procs = procs or Procs()
    if a.cmd == "run":
        return cmd_run(a, procs)
    if a.cmd == "restore":
        if procs.running(BUSY, dev_tools_at()):
            print("ERROR: close MO2, the game, the CK and SF1Edit first", file=sys.stderr)
            return 6
        restore_from(Path(a.session), a.profile, sktr_mo2.profile_dir(a.profile))
        print("RESTORED %s and the %s lists and INIs from %s" % (CATALOG, a.profile, a.session))
        return 0
    c = count_log(read_text(a.log), a.done, a.fail)
    print("DONE=%(done)d PASS=%(pass)d FAIL=%(fail)d LINES=%(lines)d" % c)
    return 0 if c["done"] and not c["fail"] else 1


def entry(argv=None) -> int:
    try:
        return main(argv)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 9


if __name__ == "__main__":
    sys.exit(entry())
