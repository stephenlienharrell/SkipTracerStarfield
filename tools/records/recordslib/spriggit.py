"""The Spriggit export step: serialize -> deserialize -> serialize, then compare.

Same commands as the WP-205 P5 probe (tools/pc/probe/p5-spriggit.ps1), which gave a byte-identical plugin
and identical YAML trees on bor with Spriggit.CLI 0.41.0 and Spriggit.Yaml.Starfield 0.41.0.
Checks: every step exits 0; YAML tree A equals tree B byte for byte (E_ROUNDTRIP_DIFF); the rebuilt plugin
equals the input byte for byte (E_ROUNDTRIP_BYTES); optionally tree A against a committed tree
(E_EXPORT_DIFF, the review diff for a commit) or copy tree A there (update).
"""
from __future__ import annotations

import hashlib
import shutil
import subprocess
from pathlib import Path


class SpriggitError(Exception):
    def __init__(self, code, msg):
        self.code = code
        super().__init__(f"{code}: {msg}")


def tree(d):
    d = Path(d)
    if not d.is_dir():
        return {}
    return {p.relative_to(d).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(d.rglob("*")) if p.is_file()}


def tree_diff(a, b):
    ta, tb = tree(a), tree(b)
    out = []
    for k in sorted(set(ta) | set(tb)):
        if k not in tb:
            out.append(f"only in first: {k}")
        elif k not in ta:
            out.append(f"only in second: {k}")
        elif ta[k] != tb[k]:
            out.append(f"differs: {k}")
    return out


def commands(cli, plugin, work, data, version, package):
    cli = list(cli) if isinstance(cli, (list, tuple)) else [str(cli)]
    work = Path(work)
    name = Path(plugin).name
    common = ["-p", package, "-v", version, "-d", str(data)]
    return [
        ("serialize-1", cli + ["serialize", "-i", str(plugin), "-o", str(work / "yaml-a"), "-g", "Starfield"] + common),
        ("deserialize-1", cli + ["deserialize", "-i", str(work / "yaml-a"), "-o", str(work / "rt" / name)] + common),
        ("serialize-2", cli + ["serialize", "-i", str(work / "rt" / name), "-o", str(work / "yaml-b"), "-g", "Starfield"] + common),
    ]


def run(cli, plugin, work, data, version, package, compare=None, update=False, timeout=600, runner=subprocess.run):
    plugin, work = Path(plugin), Path(work)
    if work.exists():
        shutil.rmtree(work)
    (work / "rt").mkdir(parents=True)
    log = []
    for name, cmd in commands(cli, plugin, work, data, version, package):
        r = runner(cmd, capture_output=True, text=True, timeout=timeout)
        log.append(f"=== {name} EXIT={r.returncode}\n{' '.join(cmd)}\n{r.stdout}{r.stderr}")
        if r.returncode != 0:
            raise SpriggitError("E_SPRIGGIT_EXIT", f"{name} exited {r.returncode}\n" + "\n".join(log))
    (work / "spriggit-log.txt").write_text("\n".join(log), encoding="utf-8")
    if not tree(work / "yaml-a"):
        raise SpriggitError("E_SPRIGGIT_EMPTY", "serialize wrote no files")
    rt = work / "rt" / plugin.name
    if not rt.is_file() or rt.read_bytes() != plugin.read_bytes():
        raise SpriggitError("E_ROUNDTRIP_BYTES", f"rebuilt {plugin.name} is not byte-identical to the input")
    d = tree_diff(work / "yaml-a", work / "yaml-b")
    if d:
        raise SpriggitError("E_ROUNDTRIP_DIFF", "YAML trees differ after a round trip: " + "; ".join(d[:20]))
    report = {"files": len(tree(work / "yaml-a")), "sha256": hashlib.sha256(plugin.read_bytes()).hexdigest(), "exportDiff": None}
    if compare is not None:
        compare = Path(compare)
        if update:
            if compare.exists():
                shutil.rmtree(compare)
            shutil.copytree(work / "yaml-a", compare)
            report["exportDiff"] = []
        else:
            report["exportDiff"] = tree_diff(compare, work / "yaml-a")
    return report
