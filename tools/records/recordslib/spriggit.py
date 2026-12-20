"""The Spriggit export step: serialize -> deserialize -> serialize, then compare.

Same commands as the WP-205 P5 probe (tools/pc/probe/p5-spriggit.ps1), which gave a byte-identical plugin
and identical YAML trees on bor with Spriggit.CLI 0.41.0 and Spriggit.Yaml.Starfield 0.41.0.
Checks: every step exits 0; YAML tree A equals tree B byte for byte (E_ROUNDTRIP_DIFF); the rebuilt plugin
holds the same records as the input (E_ROUNDTRIP_BYTES: same size, same TES4 header, same (signature, FormID)
list per top group, compared as sets because Spriggit 0.41 puts records back in EditorID order and sorts VMAD
properties by name, bor finding F3 2026-12-10; FormIDs compared as (owner, object ID), because Spriggit's own
Mutagen writes a medium plugin's own records as 01xxxxxx where the input has the CK-native FD01xxxx, FID change); content equality is proven by tree A == tree B, since Spriggit
exports the rebuilt plugin again; optionally tree A against a committed tree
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


def records(data: bytes):
    """Top groups of a plugin as {group label: sorted [(sig, formid)]} plus the TES4 record bytes.

    Walks GRUPs recursively (24-byte record and group headers). Raises ValueError on a malformed file."""
    import struct
    if data[:4] != b"TES4" or len(data) < 24:
        raise ValueError("no TES4 header")
    end = 24 + struct.unpack_from("<I", data, 4)[0]
    if end > len(data):
        raise ValueError("TES4 runs past the end")
    out = {}

    def walk(pos, stop, label):
        while pos < stop:
            if pos + 24 > stop:
                raise ValueError(f"header runs past its group at {pos}")
            sig = data[pos:pos + 4]
            size = struct.unpack_from("<I", data, pos + 4)[0]
            if sig == b"GRUP":
                if size < 24 or pos + size > stop:
                    raise ValueError(f"bad GRUP size at {pos}")
                lab = label if label is not None else data[pos + 8:pos + 12].decode("latin-1")
                out.setdefault(lab, [])
                walk(pos + 24, pos + size, lab)
                pos += size
            else:
                if pos + 24 + size > stop:
                    raise ValueError(f"record runs past its group at {pos}")
                out.setdefault(label or "", []).append((sig.decode("latin-1"), struct.unpack_from("<I", data, pos + 12)[0]))
                pos += 24 + size

    walk(end, len(data), None)
    return data[:end], {k: sorted(v) for k, v in out.items()}


def canonical_records(data: bytes, medium_masters=("SFBGS003.esm",)):
    """records() with every FormID as (owner, object ID) (owner None = the plugin itself, as xEdit fixes it)."""
    from . import esp
    head, recs = records(data)
    info = esp.read_header(head)
    enc = esp.encoding(info["masters"], medium_masters, info["medium"])
    return head, {k: sorted(((s, esp.canonical(f, enc)) for s, f in v), key=repr) for k, v in recs.items()}


def plain_size(data: bytes) -> int:
    """File size with every compressed record counted at its decompressed size (4-byte length + zlib stream replaced
    by the data). Two writers may zlib the same NAVM data to a few bytes more or less (bor b10, WP-006: the CK's
    navmeshes, 16704 vs 16701 bytes), so compressed records are compared by content, not by their packed size."""
    import struct
    pos, total = 0, 0
    while pos + 24 <= len(data):
        sig = data[pos:pos + 4]
        size = struct.unpack_from("<I", data, pos + 4)[0]
        if sig == b"GRUP":
            total += 24
            pos += 24
            continue
        flags = struct.unpack_from("<I", data, pos + 8)[0]
        if flags & 0x00040000 and size >= 4:
            total += 24 + struct.unpack_from("<I", data, pos + 24)[0]
        else:
            total += 24 + size
        pos += 24 + size
    return total + (len(data) - pos)


def same_records(a: bytes, b: bytes, medium_masters=("SFBGS003.esm",)):
    """None when b holds the same records as a (order inside a group ignored, FormIDs by owner and object), else
    the reason."""
    if len(a) != len(b) and plain_size(a) != plain_size(b):
        return f"size {len(b)} != {len(a)} (uncompressed {plain_size(b)} != {plain_size(a)})"
    try:
        ha, ra = canonical_records(a, medium_masters)
        hb, rb = canonical_records(b, medium_masters)
    except Exception as e:  # ValueError from records(), esp.HeaderError from a broken TES4
        return f"unreadable: {e}"
    if ha != hb:
        return "TES4 header differs"
    if ra != rb:
        diff = sorted(k for k in set(ra) | set(rb) if ra.get(k) != rb.get(k))
        return "record lists differ in groups " + ", ".join(diff[:10])
    return None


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


def run(cli, plugin, work, data, version, package, compare=None, update=False, timeout=600, runner=subprocess.run,
        medium_masters=("SFBGS003.esm",)):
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
    if not rt.is_file():
        raise SpriggitError("E_ROUNDTRIP_BYTES", f"rebuilt {plugin.name} is missing")
    why = same_records(plugin.read_bytes(), rt.read_bytes(), medium_masters)
    if why:
        raise SpriggitError("E_ROUNDTRIP_BYTES", f"rebuilt {plugin.name} does not hold the input's records: {why}")
    d = tree_diff(work / "yaml-a", work / "yaml-b")
    if d:
        raise SpriggitError("E_ROUNDTRIP_DIFF", "YAML trees differ after a round trip: " + "; ".join(d[:20]))
    report = {"files": len(tree(work / "yaml-a")), "sha256": hashlib.sha256(plugin.read_bytes()).hexdigest(), "exportDiff": None,
              "byteIdentical": rt.read_bytes() == plugin.read_bytes(),
              "sameFormIdEncoding": records(rt.read_bytes())[1] == records(plugin.read_bytes())[1]}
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
