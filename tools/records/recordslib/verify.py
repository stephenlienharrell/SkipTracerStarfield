"""The diff check: a plugin read back by the C# dumper must equal the plan, field by field.

The dump has the plan's shape (tools/records/schema/fields.json). Records are matched by FormID. Floats are
compared with float32 tolerance because the plugin stores single-precision values.
"""
from __future__ import annotations

import math
import re

from .planner import load_schema

# "XXXXXX:Plugin.esm": the plugin part is a Windows file name, so it compares without case (wp-017 b23: the game's
# SFBGS003.esm spells its master "starfield.esm" and copied records carried that spelling).
_FORMKEY = re.compile(r"^([0-9A-Fa-f]{1,8}):([^:/\\]+\.(?:esm|esp|esl))$", re.I)


def fold_formkey(v):
    """A FormKey string with the object ID upper case and the plugin name lower case; other values unchanged."""
    if isinstance(v, str):
        m = _FORMKEY.match(v)
        if m:
            return f"{int(m.group(1), 16):06X}:{m.group(2).lower()}"
    return v


def fold_masters(masters):
    return [m.lower() if isinstance(m, str) else m for m in masters] if isinstance(masters, list) else masters


def _num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool)


def _cmp(path, want, got, out, skip_null):
    if want is None and skip_null:
        return
    if isinstance(want, dict):
        if not isinstance(got, dict):
            out.append(("E_FIELD_MISSING" if got is None else "E_VALUE_DIFF", path, want, got))
            return
        for k, v in want.items():
            if k not in got:
                out.append(("E_FIELD_MISSING", f"{path}.{k}", v, None))
            else:
                _cmp(f"{path}.{k}", v, got[k], out, skip_null)
        return
    if isinstance(want, list):
        if not isinstance(got, list):
            out.append(("E_FIELD_MISSING" if got is None else "E_VALUE_DIFF", path, want, got))
            return
        for i, v in enumerate(want):
            if i >= len(got):
                out.append(("E_FIELD_MISSING", f"{path}[{i}]", v, None))
            else:
                _cmp(f"{path}[{i}]", v, got[i], out, skip_null)
        if len(got) > len(want):
            out.append(("E_VALUE_DIFF", f"{path}[{len(want)}:]", None, got[len(want):]))
        return
    if _num(want) and _num(got):
        if not math.isclose(float(want), float(got), rel_tol=1e-6, abs_tol=1e-6):
            out.append(("E_VALUE_DIFF", path, want, got))
        return
    if isinstance(want, str) and isinstance(got, str) and fold_formkey(want) == fold_formkey(got):
        return
    if want != got:
        out.append(("E_FIELD_MISSING" if got is None and want is not None else "E_VALUE_DIFF", path, want, got))


def rekey(obj, src, dst):
    """A dump of SkipTracer.esm read as one of SkipTracer.esp: every "XXXXXX:<src>" link and the plugin name become
    <dst>. FormIDs inside the files never hold the name, so the two files hold the same records (FID change)."""
    suffix = ":" + src
    if isinstance(obj, dict):
        return {k: (dst if k == "plugin" and v == src else rekey(v, src, dst)) for k, v in obj.items()}
    if isinstance(obj, list):
        return [rekey(v, src, dst) for v in obj]
    if isinstance(obj, str) and obj.endswith(suffix):
        return obj[:-len(suffix)] + ":" + dst
    return obj


def verify(plan, dump, schema=None):
    """Return a list of (code, path, want, got); empty means the dump equals the plan."""
    schema = schema or load_schema()
    kinds = schema["fields"]["kinds"]
    out = []
    if fold_masters(dump.get("masters")) != fold_masters(plan.get("masters")):
        out.append(("E_MASTERS_DIFF", "masters", plan.get("masters"), dump.get("masters")))
    got = {r.get("formId"): r for r in dump.get("records", [])}
    for rec in plan["records"]:
        fid, kind = rec["formId"], rec["kind"]
        where = f"{kind} {rec['editorId']} [{fid}]"
        d = got.pop(fid, None)
        if d is None:
            out.append(("E_RECORD_MISSING", where, fid, None))
            continue
        if kind == "Copy" and rec.get("recordType") in ("Quest", "Keyword"):
            # WP-017: a copied quest or keyword is read back by the dumper's Quest/Keyword reader; only the copy's
            # EditorID and (when the spec sets one) its name are ours, the rest is the vanilla source's data.
            if d.get("kind") != rec["recordType"]:
                out.append(("E_KIND_DIFF", where, rec["recordType"], d.get("kind")))
                continue
            for field in ("editorId", "name"):
                _cmp(f"{where}.{field}", rec.get(field), d.get(field), out, skip_null=True)
            continue
        if d.get("kind") != kind:
            out.append(("E_KIND_DIFF", where, kind, d.get("kind")))
            continue
        skip = set(kinds[kind].get("verifyFalse", []))
        copied = bool(rec.get("copyFrom"))
        for field in kinds[kind]["fields"]:
            if field in skip:
                continue
            if field not in d:
                out.append(("E_FIELD_MISSING", f"{where}.{field}", rec.get(field), None))
                continue
            _cmp(f"{where}.{field}", rec.get(field), d[field], out, skip_null=copied)
    for fid, d in sorted(got.items(), key=lambda kv: str(kv[0])):
        out.append(("E_RECORD_EXTRA", f"{d.get('kind')} {d.get('editorId')} [{fid}]", None, fid))
    return out
