"""Helper for check-windows-portable.mjs (leaf-wp-037.1:G26, G27): prints one JSON list of findings
[{file, line, rule}] for every .py file under the folders given. Standard library only; runs on Windows."""
import ast
import json
import sys
from pathlib import Path

POSIX_MODULES = {"fcntl", "termios", "pwd", "grp", "resource", "posix", "pty", "tty", "crypt", "syslog", "spwd", "nis", "readline", "curses"}
POSIX_CALLS = {"fork", "forkpty", "setsid", "getuid", "geteuid", "getgid", "getpgid", "killpg", "uname", "mkfifo", "chown", "lchown",
               "setuid", "setgid", "getpwnam", "wait3", "wait4", "sync"}
POSIX_SIGNALS = {"SIGKILL", "SIGALRM", "SIGHUP", "SIGUSR1", "SIGUSR2", "SIGCHLD", "SIGPIPE", "SIGQUIT", "alarm", "setitimer"}
POSIX_PATHS = ("/tmp", "/dev/", "/usr/", "/home/", "/proc/", "/etc/", "/var/", "/bin/", "/opt/")
NOT_TEXT_OPEN = {"wave", "sf", "soundfile", "tarfile", "zipfile", "gzip", "bz2", "lzma", "os", "webbrowser", "Image", "codecs", "mss", "sc"}


def kw(call, name):
    return next((k for k in call.keywords if k.arg == name), None)


def const_str(node):
    return node.value if isinstance(node, ast.Constant) and isinstance(node.value, str) else None


def scan(path: Path):
    src = path.read_text(encoding="utf-8-sig")
    out = []
    add = lambda n, rule: out.append({"file": str(path), "line": getattr(n, "lineno", 1), "rule": rule})
    if src.startswith("#!"):
        out.append({"file": str(path), "line": 1, "rule": "shebang"})
    tree = ast.parse(src, filename=str(path))
    for n in ast.walk(tree):
        if isinstance(n, ast.Import):
            for a in n.names:
                if a.name.split(".")[0] in POSIX_MODULES:
                    add(n, a.name.split(".")[0])
        elif isinstance(n, ast.ImportFrom) and n.module and n.module.split(".")[0] in POSIX_MODULES:
            add(n, n.module.split(".")[0])
        elif isinstance(n, ast.Attribute) and isinstance(n.value, ast.Name):
            if n.value.id == "os" and n.attr in POSIX_CALLS:
                add(n, "os." + n.attr)
            if n.value.id == "signal" and n.attr in POSIX_SIGNALS:
                add(n, "signal." + n.attr)
        elif isinstance(n, ast.Constant) and isinstance(n.value, str):
            for p in POSIX_PATHS:
                if n.value.startswith(p):
                    add(n, p.rstrip("/") if p == "/tmp" else p)
        if isinstance(n, ast.Call):
            f = n.func
            name = f.id if isinstance(f, ast.Name) else f.attr if isinstance(f, ast.Attribute) else None
            recv = f.value.id if isinstance(f, ast.Attribute) and isinstance(f.value, ast.Name) else None
            sh = kw(n, "shell")
            if sh is not None and isinstance(sh.value, ast.Constant) and sh.value.value is True:
                add(n, "shell=True")
            if name == "open" and recv not in NOT_TEXT_OPEN:
                is_path_method = isinstance(f, ast.Attribute)
                mode_node = kw(n, "mode")
                if mode_node is None:
                    idx = 0 if is_path_method else 1
                    mode_node = n.args[idx] if len(n.args) > idx else None
                mode = const_str(mode_node) if mode_node is not None else "r"
                if mode is None or "b" not in mode:
                    if kw(n, "encoding") is None:
                        add(n, "open without encoding")
            if name in ("read_text", "write_text") and isinstance(f, ast.Attribute) and kw(n, "encoding") is None:
                limit = 0 if name == "read_text" else 1
                if len(n.args) <= limit:
                    add(n, name + " without encoding")
            if name in ("run", "Popen", "check_output", "check_call") and recv == "subprocess":
                t = kw(n, "text") or kw(n, "universal_newlines")
                if t is not None and isinstance(t.value, ast.Constant) and t.value.value and kw(n, "encoding") is None:
                    add(n, "subprocess text without encoding")
    return out


def main():
    findings = []
    for d in sys.argv[1:]:
        for p in sorted(Path(d).rglob("*.py")):
            if "__pycache__" in p.parts:
                continue
            findings.extend(scan(p))
    print(json.dumps(findings))


if __name__ == "__main__":
    main()
