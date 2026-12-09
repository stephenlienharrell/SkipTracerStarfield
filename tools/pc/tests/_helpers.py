"""Shared test helpers for tools/pc (WP-037). Tests run in the cloud on fixtures and on bor through the venv path."""
import contextlib
import io
import os
import shutil
import sys
import tempfile
from pathlib import Path

PC = Path(__file__).resolve().parent.parent
REPO = PC.parent.parent
FIX = REPO / "tests" / "gates" / "WP-037" / "fixtures"
if str(PC) not in sys.path:
    sys.path.insert(0, str(PC))


def run_main(main, argv):
    """Run a tool's main(argv); return (exit code, stdout, stderr)."""
    out, err = io.StringIO(), io.StringIO()
    code = 0
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        try:
            code = main(argv)
        except SystemExit as exc:
            code = exc.code if isinstance(exc.code, int) else 1
    return code, out.getvalue(), err.getvalue()


def write(path, text, crlf=False):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    data = text.replace("\r\n", "\n")
    if crlf:
        data = data.replace("\n", "\r\n")
    with open(path, "w", encoding="utf-8", newline="") as fh:
        fh.write(data)
    return path


def read(path):
    with open(path, "r", encoding="utf-8", newline="") as fh:
        return fh.read()


class TempDir:
    def __enter__(self):
        self.path = Path(tempfile.mkdtemp(prefix="sktr-test-"))
        return self.path

    def __exit__(self, *exc):
        shutil.rmtree(self.path, ignore_errors=True)


def tree(root):
    """{relative posix path: bytes} for every file under root."""
    root = Path(root)
    return {p.relative_to(root).as_posix(): p.read_bytes() for p in sorted(root.rglob("*")) if p.is_file()}


@contextlib.contextmanager
def env(**values):
    old = {k: os.environ.get(k) for k in values}
    os.environ.update({k: v for k, v in values.items() if v is not None})
    try:
        yield
    finally:
        for k, v in old.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
