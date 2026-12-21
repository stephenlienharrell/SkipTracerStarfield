"""Record specs (YAML/JSON) -> a validated, deterministic plan for the C# Mutagen writer.

The plan is the generator's single source of truth: the C# writer turns it into records, the C#
dumper reads a written plugin back into the same shape, and verify.py compares the two.

Spec folder: every *.yaml, *.yml and *.json file under it (recursive, sorted by path). Each file
holds {"records": [ ... ]} and may declare {"masters": [ ... ]}: masters the plugin lists even when no record
refers to them (MASTER-PLAN section 2.3: SkipTracer.esm has exactly Starfield.esm and SFBGS003.esm; WP-004). A record names its kind and EditorID; references to our own records use
EditorIDs, references to vanilla records use "XXXXXX:Starfield.esm" or "XXXX:SFBGS003.esm"
(plugin-local ID + plugin name, never a load-order FormID).

FormIDs come from the lock file (EditorID -> local FormID). New EditorIDs get the next free ID; an
EditorID that leaves the specs is moved to "retired" and its ID is never given to another record.

FormID blocks (MASTER-PLAN section 1.1 rule 4 and section 2.2, PE-1; WP-005): the config's "blocks" map gives each
work package that adds records its own range of the medium-master IDs, e.g. {"WP-005": {"first": "000800",
"last": "0009FF"}}. A spec file names its block with a top-level "block": "WP-005"; its new EditorIDs take the next
free ID inside that block, and a locked ID outside the file's block is an error (E_BLOCK). When the planned spec
folder is the config's own specDir (the shipped plugin), every file with records must name a block, so branches
built in parallel never hand one FormID to two EditorIDs. Other spec folders (examples, fixtures, dev-only
harness plugins with their own lock) may leave the block out and keep the plain next-free rule.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

SCHEMA_DIR = Path(__file__).resolve().parent.parent / "schema"
PLAN_FORMAT = "sktr-records-plan/1"
LOCK_FORMAT = "sktr-records-lock/1"

# Assembled at run time so the word never appears in the repo (AGENTS.md, D131).
_BANNED = ("".join(("ne", "mesis")),)  # join, not "+": CPython folds "a" + "b" into one constant in the .pyc

KNOWN_KINDS = ("Global", "Keyword", "Faction", "Message", "Quest", "Npc", "TerminalMenu", "Terminal", "LeveledNpc", "Outfit",
               "Cell", "ActorValue", "Book", "Weapon", "Ingestible", "Copy")
# Copy (WP-017): a new record duplicated from a vanilla record of one of these types (needs --data on bor, like a
# copied NPC); the copy keeps the source's data except the fields the spec sets. Story Manager quest nodes are
# written only as copies, re-parented as the last child of a vanilla branch (no parent or sibling is overridden).
COPY_TYPES = ("Keyword", "MiscItem", "Activator", "Container", "Quest", "StoryManagerQuestNode")
COPY_NAMED = ("Keyword", "MiscItem", "Activator", "Container", "Quest")
COPY_SCRIPTED = ("MiscItem", "Activator", "Container")
NESTED_KINDS = ("DialogTopic", "DialogResponses")
# Placed references exist only inside one of our own interior Cell specs ("refs"; WP-006, D26: never in a vanilla
# cell). A placed reference at the top level, an exterior cell or a worldspace is rejected. Inside a cell a ref is a
# PlacedObject (REFR, the default) or, with "kind: PlacedNpc", a placed actor (ACHR; WP-012: the holding cell's parked
# actors are placed refs, MASTER-PLAN section 2.7).
PLACED_KINDS = ("PlacedNpc", "PlacedObject", "Worldspace", "PlacedRef", "ExteriorCell")
CELL_REF_KINDS = ("PlacedObject", "PlacedNpc")
# Script property types (WP-012 adds "struct[]": an array of structs, each a list of typed members, filled in the
# record as the CK fills a struct-array property; MASTER-PLAN WP-012 "CK fills a struct-array property").
SCALAR_PROPERTY_TYPES = ("object", "int", "float", "bool", "string")
# Highest number of refs one of our cells may hold (a test or holding cell, not a level).
MAX_CELL_REFS = 512

FORMKEY_RE = re.compile(r"^([0-9A-Fa-f]{1,8}):([^:/\\]+\.(?:esm|esp|esl))$")
EDID_RE = re.compile(r"^SkTr_[A-Za-z0-9_]+$")
SCRIPT_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*(:[A-Za-z_][A-Za-z0-9_]*)*$")


class PlanError(Exception):
    def __init__(self, errors):
        self.errors = sorted(set(errors))
        super().__init__("\n".join(self.errors))

    def codes(self):
        return sorted({e.split(":", 1)[0] for e in self.errors})


def load_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8-sig"))


def load_schema():
    return {
        "fields": load_json(SCHEMA_DIR / "fields.json"),
        "enums": load_json(SCHEMA_DIR / "enums.json")["enums"],
        "unsupported": load_json(SCHEMA_DIR / "unsupported.json")["items"],
    }


def load_config(path=None):
    p = Path(path) if path else Path(__file__).resolve().parent.parent / "records.config.json"
    return load_json(p)


# ---------------------------------------------------------------- spec loading

def load_specs(spec_dir, declared_masters=None, file_blocks=None):
    """Return [(source, record_dict)] from every spec file under spec_dir, sorted by path.
    declared_masters: a list that receives (source, value) for every top-level "masters" key.
    file_blocks: a dict that receives {source file: block name or None} for every file that holds records."""
    root = Path(spec_dir)
    if not root.is_dir():
        raise PlanError([f"E_NO_SPECS: spec folder {spec_dir} not found"])
    files = sorted(
        (p for p in root.rglob("*") if p.is_file() and p.suffix.lower() in (".yaml", ".yml", ".json")),
        key=lambda p: p.relative_to(root).as_posix(),
    )
    out, errors = [], []
    for f in files:
        rel = f.relative_to(root).as_posix()
        if f.name.endswith(".lock.json"):
            continue
        text = f.read_text(encoding="utf-8-sig")
        try:
            if f.suffix.lower() == ".json":
                doc = json.loads(text)
            else:
                import yaml  # PyYAML, pinned in tools/records/requirements.txt

                doc = yaml.safe_load(text)
        except Exception as e:  # noqa: BLE001 - report any parse failure as a spec error
            errors.append(f"E_PARSE: {rel}: {e}")
            continue
        if doc is None:
            continue
        if not isinstance(doc, dict) or not isinstance(doc.get("records"), list):
            errors.append(f"E_PARSE: {rel}: top level must be a mapping with a 'records' list")
            continue
        extra = set(doc) - {"records", "notes", "masters", "block"}
        if "masters" in doc and declared_masters is not None:
            declared_masters.append((rel, doc["masters"]))
        if "block" in doc and not (isinstance(doc["block"], str) and doc["block"]):
            errors.append(f"E_PARSE: {rel}: block must be a work-package name such as WP-005")
        elif file_blocks is not None and (doc["records"] or "block" in doc):
            file_blocks[rel] = doc.get("block")
        if extra:
            errors.append(f"E_UNKNOWN_FIELD: {rel}: top-level keys {sorted(extra)}")
        for i, r in enumerate(doc["records"]):
            if not isinstance(r, dict):
                errors.append(f"E_PARSE: {rel}#{i}: record must be a mapping")
                continue
            out.append((f"{rel}#{i}", r))
    if errors:
        raise PlanError(errors)
    return out


# ---------------------------------------------------------------- planner

class Planner:
    def __init__(self, config, schema=None):
        self.cfg = config
        self.schema = schema or load_schema()
        self.enums = self.schema["enums"]
        self.plugin = config["plugin"]
        self.allowed_masters = config["allowedMasters"]  # name -> Full|Medium|Small
        self.errors = []
        self.records = []  # flattened (kind, src, spec, parent_edid)
        self.by_edid = {}
        self.file_blocks = {}  # spec file -> block name (None: the file names no block)
        self.require_blocks = False
        self.alias_props = []  # (where, quest as written, alias ID) of every alias script property (WP-018)

    # -- error helpers
    def err(self, code, where, msg):
        self.errors.append(f"{code}: {where}: {msg}")

    # -- generic checks
    def check_keys(self, where, kind, spec, allowed, unsupported_keys=()):
        for k in spec:
            if k in unsupported_keys:
                self.err("E_UNSUPPORTED", where, f"{kind}.{k} is not supported by the generator (see tools/records/README.md)")
            elif k not in allowed:
                self.err("E_UNKNOWN_FIELD", where, f"{kind} has no field '{k}'")

    def text(self, where, value, field, required=False):
        if value is None:
            if required:
                self.err("E_REQUIRED", where, f"{field} is required")
            return None
        if not isinstance(value, str):
            self.err("E_TYPE", where, f"{field} must be a string")
            return None
        low = value.lower()
        for w in _BANNED:
            if w in low:
                self.err("E_BANNED_WORD", where, f"{field} contains a banned word (AGENTS.md, D131)")
        return value

    def integer(self, where, value, field, default=None, lo=None, hi=None):
        if value is None:
            return default
        if isinstance(value, bool) or not isinstance(value, int):
            self.err("E_TYPE", where, f"{field} must be an integer")
            return default
        if (lo is not None and value < lo) or (hi is not None and value > hi):
            self.err("E_RANGE", where, f"{field}={value} outside {lo}..{hi}")
        return value

    def number(self, where, value, field, default=0.0):
        if value is None:
            return default
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            self.err("E_TYPE", where, f"{field} must be a number")
            return default
        return float(value)

    def boolean(self, where, value, field, default=False):
        if value is None:
            return default
        if not isinstance(value, bool):
            self.err("E_TYPE", where, f"{field} must be true or false")
            return default
        return value

    def enum(self, where, value, enum_name, field, default=None):
        if value is None:
            return default
        members = self.enums[enum_name]["members"]
        if not isinstance(value, str) or value not in members:
            self.err("E_ENUM", where, f"{field}: '{value}' is not a {enum_name} name (Mutagen {self.cfg['mutagen']})")
            return default
        return value

    def flags(self, where, value, enum_name, field):
        if value is None:
            return []
        if not isinstance(value, list):
            self.err("E_TYPE", where, f"{field} must be a list of {enum_name} names")
            return []
        members = self.enums[enum_name]["members"]
        out = []
        for v in value:
            if not isinstance(v, str) or v not in members:
                self.err("E_ENUM", where, f"{field}: '{v}' is not a {enum_name} name")
                continue
            val = members[v]
            if val is None or val == 0 or (val & (val - 1)) != 0:
                self.err("E_ENUM", where, f"{field}: '{v}' is not a single-bit flag (value {val})")
                continue
            out.append(v)
        return sorted(set(out))

    def edid(self, where, value):
        v = self.text(where, value, "editorId", required=True)
        if v is None:
            return None
        if not EDID_RE.match(v):
            self.err("E_PREFIX", where, f"editorId '{v}' must start with SkTr_ and use letters, digits and _")
        return v

    def script_name(self, where, value, field):
        v = self.text(where, value, field, required=True)
        if v is not None and not SCRIPT_RE.match(v):
            self.err("E_SCRIPT_NAME", where, f"{field} '{v}' is not a Papyrus script name")
        vanilla = self.cfg.get("vanillaScripts") or []
        if v is not None and not (v.startswith("SkTr") or v.startswith("Fragments:") or v in vanilla):
            self.err("E_PREFIX", where, f"{field} '{v}' must use the SkTr prefix or namespace (a vanilla script reused "
                     "on our own record must be listed in the config's vanillaScripts)")
        return v

    # -- references: resolved after FormIDs are assigned (second pass)
    def ref(self, where, value, field, kinds=None, nullable=True):
        """Return a deferred reference marker; resolved in resolve_refs()."""
        if value is None:
            if not nullable:
                self.err("E_REQUIRED", where, f"{field} is required")
            return None
        if not isinstance(value, str):
            self.err("E_TYPE", where, f"{field} must be an EditorID or 'XXXXXX:Plugin.esm'")
            return None
        return {"$ref": value, "where": where, "field": field, "kinds": kinds}

    # ------------------------------------------------------------ flatten specs
    def add(self, kind, where, spec, parent=None):
        self.records.append({"kind": kind, "where": where, "spec": spec, "parent": parent})

    def collect(self, specs):
        unsupported_kinds = {p["kind"] for item in self.schema["unsupported"] for p in item["probe"]
                             if p.get("kind") not in KNOWN_KINDS}
        for where, spec in specs:
            kind = spec.get("kind")
            if kind in PLACED_KINDS:
                self.err("E_PLACED_REF", where, f"{kind}: placed references are written only inside one of our own "
                         "interior Cell specs (refs), never at the top level, in an exterior or in a vanilla cell (D26)")
                continue
            if kind in NESTED_KINDS:
                self.err("E_NESTING", where, f"{kind} records go inside their quest spec (topics/responses)")
                continue
            if kind not in KNOWN_KINDS:
                if kind in unsupported_kinds:
                    self.err("E_UNSUPPORTED", where, f"kind {kind} is not supported by the generator (see README)")
                else:
                    self.err("E_KIND", where, f"unknown kind '{kind}'")
                continue
            for k in ("formId", "formKey", "override", "overrides"):
                if k in spec:
                    self.err("E_OVERRIDE", where, f"'{k}' is not allowed: records are always new (D26, no vanilla overrides); "
                             "FormIDs come from the lock file")
            self.add(kind, where, spec)
            if kind == "Quest" and spec.get("scenes") is not None and self.cfg.get("allowSceneProbe"):
                # WP-201: timer-only scenes, for the dev-only lifecycle test plugin until a scene is proven in game
                # (config allowSceneProbe; the real config leaves "scenes" E_UNSUPPORTED).
                scenes = spec.get("scenes")
                if not isinstance(scenes, list):
                    self.err("E_TYPE", f"{where}.scenes", "scenes must be a list")
                    scenes = []
                for si, sc in enumerate(scenes):
                    sw = f"{where}.scenes[{si}]"
                    if not isinstance(sc, dict):
                        self.err("E_TYPE", sw, "scene must be a mapping")
                        continue
                    self.add("Scene", sw, sc, parent=spec.get("editorId"))
            if kind == "Quest":
                for ti, t in enumerate(spec.get("topics") or []):
                    tw = f"{where}.topics[{ti}]"
                    if not isinstance(t, dict):
                        self.err("E_TYPE", tw, "topic must be a mapping")
                        continue
                    self.add("DialogTopic", tw, t, parent=spec.get("editorId"))
                    for ri, r in enumerate(t.get("responses") or []):
                        rw = f"{tw}.responses[{ri}]"
                        if not isinstance(r, dict):
                            self.err("E_TYPE", rw, "response must be a mapping")
                            continue
                        self.add("DialogResponses", rw, r, parent=t.get("editorId"))
            if kind == "Cell":
                refs = spec.get("refs") or []
                if not isinstance(refs, list):
                    self.err("E_TYPE", f"{where}.refs", "refs must be a list")
                    refs = []
                if len(refs) > MAX_CELL_REFS:
                    self.err("E_RANGE", f"{where}.refs", f"{len(refs)} refs; one cell holds at most {MAX_CELL_REFS}")
                for ri, r in enumerate(refs):
                    rw = f"{where}.refs[{ri}]"
                    if not isinstance(r, dict):
                        self.err("E_TYPE", rw, "ref must be a mapping")
                        continue
                    rkind = r.get("kind", "PlacedObject")
                    if rkind not in CELL_REF_KINDS:
                        self.err("E_KIND", rw, f"a cell ref is a PlacedObject (default) or a PlacedNpc, not '{rkind}'")
                        continue
                    self.add(rkind, rw, r, parent=spec.get("editorId"))

    # ------------------------------------------------------------ FormIDs
    def assign_ids(self, lock, frozen):
        first = int(self.cfg["firstFormId"], 16)
        last = int(self.cfg["lastFormId"], 16)
        lock = json.loads(json.dumps(lock)) if lock else {"format": LOCK_FORMAT, "plugin": self.plugin, "ids": {}, "retired": {}}
        if lock.get("format") != LOCK_FORMAT:
            self.err("E_LOCK", "lock", f"lock format must be {LOCK_FORMAT}")
        if lock.get("plugin") != self.plugin:
            self.err("E_LOCK", "lock", f"lock is for {lock.get('plugin')}, config plugin is {self.plugin}")
        ids, retired = lock.setdefault("ids", {}), lock.setdefault("retired", {})
        # "reserved": FormIDs the generator does not plan but the plugin holds (the navmeshes a CK session made inside
        # a block, WP-006); they are never handed to a record.
        reserved = lock.get("reserved") or {}
        used = {}
        for e, v in reserved.items():
            used[int(e, 16)] = f"reserved {v}"
        for table in (ids, retired):
            for e, v in table.items():
                fid = int(v["formId"], 16)
                if fid in used:
                    self.err("E_LOCK", "lock", f"FormID {v['formId']} held by both {used[fid]} and {e}")
                used[fid] = e
        seen = {}
        for r in self.records:
            e = r["spec"].get("editorId")
            if not isinstance(e, str):
                continue
            if e in seen:
                self.err("E_DUPLICATE", r["where"], f"editorId {e} also defined at {seen[e]}")
                continue
            seen[e] = r["where"]
        before = json.dumps(lock, sort_keys=True)
        # revive retired EditorIDs, retire missing ones
        for e in sorted(seen):
            if e in retired and e not in ids:
                ids[e] = retired.pop(e)
        for e in sorted(set(ids) - set(seen)):
            retired[e] = ids.pop(e)
        nxt = max([first - 1] + list(used)) + 1
        blocks = self.parse_blocks(first, last)
        for r in self.records:
            e = r["spec"].get("editorId")
            if not isinstance(e, str) or seen.get(e) != r["where"]:
                continue
            src = r["where"].split("#", 1)[0]
            bname = self.file_blocks.get(src)
            block = blocks.get(bname) if bname is not None else None
            if bname is not None and block is None:
                self.err("E_BLOCK", r["where"], f"block '{bname}' is not in the config's blocks "
                         f"({', '.join(sorted(blocks)) or 'none'}; MASTER-PLAN section 1.1 rule 4)")
                continue
            if block is None and self.require_blocks:
                self.err("E_BLOCK", r["where"], f"{src} names no FormID block: add a top-level 'block: WP-NNN' "
                         "(the block the orchestrator allocated to the work package; MASTER-PLAN section 1.1 rule 4)")
                continue
            if e in ids:
                if ids[e]["kind"] != r["kind"]:
                    self.err("E_KIND_CHANGED", r["where"], f"{e} was a {ids[e]['kind']} in the lock; a FormID never changes kind "
                             "(retire the old EditorID and use a new one)")
                if block is not None and not block[0] <= int(ids[e]["formId"], 16) <= block[1]:
                    self.err("E_BLOCK", r["where"], f"{e} is locked at {ids[e]['formId']}, outside block {bname} "
                             f"({block[0]:06X}..{block[1]:06X}); a FormID never moves (retire it and use a new EditorID)")
            elif block is not None:
                bnext = max([block[0] - 1] + [f for f in used if block[0] <= f <= block[1]]) + 1
                if bnext > block[1]:
                    self.err("E_RANGE", r["where"], f"block {bname} ({block[0]:06X}..{block[1]:06X}) is full; ask the orchestrator for another block")
                    continue
                ids[e] = {"formId": f"{bnext:06X}", "kind": r["kind"]}
                used[bnext] = e
            else:
                if nxt > last:
                    self.err("E_RANGE", r["where"], f"no FormID left in {self.cfg['firstFormId']}..{self.cfg['lastFormId']} (medium master)")
                    continue
                ids[e] = {"formId": f"{nxt:06X}", "kind": r["kind"]}
                used[nxt] = e
                nxt = max(nxt, max(used)) + 1
            fid = int(ids[e]["formId"], 16)
            if not first <= fid <= last:
                self.err("E_RANGE", r["where"], f"locked FormID {ids[e]['formId']} outside the medium-master range")
            r["formId"] = ids[e]["formId"]
            self.by_edid[e] = r
        lock["ids"] = dict(sorted(ids.items()))
        lock["retired"] = dict(sorted(retired.items()))
        changed = json.dumps(lock, sort_keys=True) != before
        if frozen and changed:
            self.err("E_LOCK_CHANGED", "lock", "the specs need new or retired FormIDs but --frozen was given")
        return lock, changed

    def next_free(self, lock, block_name):
        """The next FormID of a block not held by the lock (ids, retired or reserved): the header NextObjectID for a CK
        session, so the records the CK adds (navmeshes) start inside the block (WP-006)."""
        first, last = int(self.cfg["firstFormId"], 16), int(self.cfg["lastFormId"], 16)
        blocks = self.parse_blocks(first, last)
        if block_name not in blocks:
            raise PlanError([f"E_BLOCK: config: block '{block_name}' is not in the config's blocks"])
        lo, hi = blocks[block_name]
        taken = set()
        for table in ("ids", "retired"):
            taken |= {int(v["formId"], 16) for v in (lock or {}).get(table, {}).values()}
        taken |= {int(k, 16) for k in (lock or {}).get("reserved", {})}
        inside = [f for f in taken if lo <= f <= hi]
        nxt = (max(inside) + 1) if inside else lo
        if nxt > hi:
            raise PlanError([f"E_RANGE: block {block_name} ({lo:06X}..{hi:06X}) is full"])
        return nxt, lo, hi

    def parse_blocks(self, first, last):
        """{name: (first, last)} from the config's "blocks" map; ranges inside the medium-master range, no overlaps."""
        raw = self.cfg.get("blocks") or {}
        out = {}
        if not isinstance(raw, dict):
            self.err("E_BLOCK", "config", "blocks must map a work package to {first, last}")
            return out
        for name, b in sorted(raw.items()):
            try:
                lo, hi = int(b["first"], 16), int(b["last"], 16)
            except (TypeError, KeyError, ValueError):
                self.err("E_BLOCK", "config", f"block {name}: want {{\"first\": \"XXXXXX\", \"last\": \"XXXXXX\"}} (hex)")
                continue
            if not first <= lo <= hi <= last:
                self.err("E_BLOCK", "config", f"block {name} {lo:06X}..{hi:06X} is not inside {first:06X}..{last:06X}")
                continue
            for other, (olo, ohi) in out.items():
                if lo <= ohi and olo <= hi:
                    self.err("E_BLOCK", "config", f"blocks {other} and {name} overlap")
            out[name] = (lo, hi)
        return out

    # ------------------------------------------------------------ per-kind builders
    def build_global(self, w, s):
        self.check_keys(w, "Global", s, {"kind", "editorId", "value", "constant", "notes"})
        return {"value": self.number(w, s.get("value"), "value"), "constant": self.boolean(w, s.get("constant"), "constant")}

    def build_keyword(self, w, s):
        self.check_keys(w, "Keyword", s, {"kind", "editorId", "name", "keywordType", "notes"})
        return {"name": self.text(w, s.get("name"), "name"),
                "keywordType": self.enum(w, s.get("keywordType"), "Keyword.TypeEnum", "keywordType", "None"),
                "notes": self.text(w, s.get("notes"), "notes")}

    def build_faction(self, w, s):
        self.check_keys(w, "Faction", s, {"kind", "editorId", "name", "flags", "relations", "ranks", "notes"},
                        unsupported_keys={"vendor", "crimeValues", "prisons", "vendorList", "merchantContainer"})
        rel = []
        for i, r in enumerate(s.get("relations") or []):
            rw = f"{w}.relations[{i}]"
            self.check_keys(rw, "Relation", r, {"target", "reaction", "modifier"})
            rel.append({"target": self.ref(rw, r.get("target"), "target", ("Faction",), nullable=False),
                        "reaction": self.enum(rw, r.get("reaction"), "CombatReaction", "reaction", "Neutral"),
                        "modifier": self.integer(rw, r.get("modifier"), "modifier", 0)})
        ranks = []
        for i, r in enumerate(s.get("ranks") or []):
            rw = f"{w}.ranks[{i}]"
            self.check_keys(rw, "Rank", r, {"number", "male", "female"})
            ranks.append({"number": self.integer(rw, r.get("number"), "number", i, 0),
                          "male": self.text(rw, r.get("male"), "male"), "female": self.text(rw, r.get("female"), "female")})
        return {"name": self.text(w, s.get("name"), "name"),
                "flags": self.flags(w, s.get("flags"), "Faction.FactionFlag", "flags"),
                "relations": rel, "ranks": ranks}

    def build_message(self, w, s):
        self.check_keys(w, "Message", s, {"kind", "editorId", "name", "text", "flags", "ownerQuest", "displayTime", "buttons", "notes"})
        buttons = []
        for i, b in enumerate(s.get("buttons") or []):
            bw = f"{w}.buttons[{i}]"
            if isinstance(b, dict):
                self.check_keys(bw, "MessageButton", b, {"text"}, unsupported_keys={"conditions"})
                b = b.get("text")
            buttons.append(self.text(bw, b, "button", required=True))
        flags = self.flags(w, s.get("flags"), "Message.Flag", "flags")
        if buttons and "MessageBox" not in flags:
            self.err("E_MESSAGE", w, "a message with buttons needs the MessageBox flag (console-safe player text)")
        return {"name": self.text(w, s.get("name"), "name"),
                "text": self.text(w, s.get("text"), "text", required=True),
                "flags": flags,
                "ownerQuest": self.ref(w, s.get("ownerQuest"), "ownerQuest", ("Quest",)),
                "displayTime": self.integer(w, s.get("displayTime"), "displayTime", None, 0),
                "buttons": buttons}

    def build_scripts(self, w, scripts):
        out = []
        for i, sc in enumerate(scripts or []):
            sw = f"{w}.scripts[{i}]"
            if not isinstance(sc, dict):
                self.err("E_TYPE", sw, "script must be a mapping")
                continue
            self.check_keys(sw, "Script", sc, {"name", "properties"})
            props = []
            for j, p in enumerate(sc.get("properties") or []):
                pw = f"{sw}.properties[{j}]"
                self.check_keys(pw, "ScriptProperty", p, {"name", "type", "value"})
                t = p.get("type")
                v = p.get("value")
                if t in SCALAR_PROPERTY_TYPES:
                    v = self.scalar_value(pw, t, v)
                elif t == "alias":
                    v = self.alias_property(pw, v)
                elif t == "struct[]":
                    v = self.struct_list(pw, v)
                else:
                    self.err("E_ENUM" if t is not None else "E_REQUIRED", pw,
                             f"property type '{t}' must be object, alias, int, float, bool, string or struct[] (scalar arrays "
                             "and single structs are not supported yet)")
                props.append({"name": self.text(pw, p.get("name"), "name", required=True), "type": t, "value": v})
            names = [p["name"] for p in props]
            if len(names) != len(set(names)):
                self.err("E_DUPLICATE", sw, "duplicate property names")
            out.append({"name": self.script_name(sw, sc.get("name"), "name"), "properties": props})
        return out

    def alias_property(self, where, value):
        """A ReferenceAlias / LocationAlias script property (WP-018): {quest: <our quest EditorID or a vanilla
        'XXXXXX:Plugin.esm'>, alias: <alias ID>}. Written as a VMAD object property whose Alias field is the alias ID
        (an object property carries Alias = -1, as every vanilla object property does). For one of our own quests the
        alias ID must be one of that quest's aliases (checked after all records are read: check_alias_properties)."""
        if not isinstance(value, dict):
            self.err("E_TYPE", where, "an alias property value must be a mapping {quest, alias}")
            return None
        self.check_keys(where, "AliasProperty", value, {"quest", "alias"})
        if value.get("alias") is None:
            self.err("E_REQUIRED", where, "alias property: alias (the alias ID) is required")
        out = {"quest": self.ref(where, value.get("quest"), "value.quest", ("Quest",), nullable=False),
               "alias": self.integer(where, value.get("alias"), "value.alias", 0, 0, 32767)}
        self.alias_props.append((where, value.get("quest"), out["alias"]))
        return out

    def check_alias_properties(self):
        """Every alias property that names one of our own quests names an alias ID that quest has."""
        for where, quest, alias_id in self.alias_props:
            if not isinstance(quest, str) or FORMKEY_RE.match(quest) or alias_id is None:
                continue
            r = self.by_edid.get(quest)
            if r is None or r.get("kind") != "Quest":
                continue  # E_UNRESOLVED / E_REF_KIND are reported by resolve()
            ids = [a.get("id") for a in (r.get("spec", {}).get("aliases") or []) if isinstance(a, dict)]
            if alias_id not in ids:
                self.err("E_ALIAS_ID", where, f"alias property: quest {quest} has no alias with ID {alias_id} "
                         f"(its aliases: {', '.join(str(i) for i in ids) or 'none'})")

    def scalar_value(self, pw, t, v):
        if t == "object":
            return self.ref(pw, v, "value", None, nullable=False)
        if t == "int":
            return self.integer(pw, v, "value", 0, -2**31, 2**31 - 1)
        if t == "float":
            return self.number(pw, v, "value")
        if t == "bool":
            return self.boolean(pw, v, "value")
        return self.text(pw, v, "value", required=True)

    # Papyrus arrays hold at most 128 elements (handbook 5.2; WP-012 measures the cap); a filled property stays below.
    MAX_STRUCT_ELEMENTS = 128

    def struct_list(self, pw, value):
        """A struct-array property (WP-012): a list of structs, each a list of {name, type, value} members with a scalar
        type. Members keep the spec's order; every struct names the same members (the struct definition is one type)."""
        if not isinstance(value, list) or not value:
            self.err("E_TYPE", pw, "a struct[] value is a non-empty list of structs, each a list of {name, type, value} members")
            return []
        if len(value) > self.MAX_STRUCT_ELEMENTS:
            self.err("E_RANGE", pw, f"{len(value)} structs; a Papyrus array holds at most {self.MAX_STRUCT_ELEMENTS}")
        out, shape = [], None
        for i, st in enumerate(value):
            sw = f"{pw}.value[{i}]"
            if not isinstance(st, list) or not st:
                self.err("E_TYPE", sw, "a struct is a non-empty list of {name, type, value} members")
                out.append([])
                continue
            members = []
            for j, m in enumerate(st):
                mw = f"{sw}[{j}]"
                if not isinstance(m, dict):
                    self.err("E_TYPE", mw, "a struct member is a mapping {name, type, value}")
                    continue
                self.check_keys(mw, "StructMember", m, {"name", "type", "value"})
                mt = m.get("type")
                if mt not in SCALAR_PROPERTY_TYPES:
                    self.err("E_ENUM" if mt is not None else "E_REQUIRED", mw,
                             f"member type '{mt}' must be object, int, float, bool or string")
                    continue
                members.append({"name": self.text(mw, m.get("name"), "name", required=True), "type": mt,
                                "value": self.scalar_value(mw, mt, m.get("value"))})
            names = [(m["name"], m["type"]) for m in members]
            if len({n for n, _ in names}) != len(names):
                self.err("E_DUPLICATE", sw, "duplicate struct member names")
            if shape is None:
                shape = names
            elif names != shape:
                self.err("E_STRUCT_SHAPE", sw, "every struct of one property names the same members with the same types, in one order")
            out.append(members)
        return out

    def build_quest(self, w, s, form_id):
        self.check_keys(w, "Quest", s, {"kind", "editorId", "name", "flags", "priority", "questType", "scripts", "fragmentCastTo",
                                         "stages", "objectives", "aliases", "topics", "notes"}
                        | ({"scenes"} if self.cfg.get("allowSceneProbe") else set()),
                        unsupported_keys=({"branches", "storyManager", "dialogConditions"} if self.cfg.get("allowSceneProbe")
                                          else {"scenes", "branches", "storyManager", "dialogConditions"}))
        edid = s.get("editorId")
        stages, fragments, frag_src = [], [], []
        for i, st in enumerate(s.get("stages") or []):
            sw = f"{w}.stages[{i}]"
            self.check_keys(sw, "QuestStage", st, {"index", "flags", "log", "note", "completeQuest", "failQuest", "fragment"})
            idx = self.integer(sw, st.get("index"), "index", 0, 0, 65535)
            lflags = []
            if self.boolean(sw, st.get("completeQuest"), "completeQuest"):
                lflags.append("CompleteQuest")
            if self.boolean(sw, st.get("failQuest"), "failQuest"):
                lflags.append("FailQuest")
            stages.append({"index": idx, "flags": self.flags(sw, st.get("flags"), "QuestStage.Flag", "flags"),
                           "logEntries": [{"flags": sorted(lflags), "entry": self.text(sw, st.get("log"), "log"),
                                           "note": self.text(sw, st.get("note"), "note")}]})
            call = st.get("fragment")
            if call is not None:
                call = self.text(sw, call, "fragment")
                if call is not None and ("\n" in call or ";" in call or not re.match(r"^[A-Za-z_][A-Za-z0-9_.]*\(.*\)$", call.strip())):
                    self.err("E_FRAGMENT", sw, "a fragment holds one call, e.g. 'OnStage10()' (MASTER-PLAN B3)")
                fn = f"Fragment_Stage_{idx:04d}_Item_00"
                fragments.append({"stage": idx, "stageIndex": 0, "function": fn})
                frag_src.append({"function": fn, "call": (call or "").strip()})
        idxs = [st["index"] for st in stages]
        if len(idxs) != len(set(idxs)):
            self.err("E_DUPLICATE", w, "duplicate stage index")
        stages.sort(key=lambda x: x["index"])
        fragments.sort(key=lambda x: x["stage"])
        objectives = []
        for i, o in enumerate(s.get("objectives") or []):
            ow = f"{w}.objectives[{i}]"
            self.check_keys(ow, "QuestObjective", o, {"index", "flags", "text"}, unsupported_keys={"targets"})
            objectives.append({"index": self.integer(ow, o.get("index"), "index", 0, 0, 65535),
                               "flags": self.flags(ow, o.get("flags"), "QuestObjective.Flag", "flags"),
                               "text": self.text(ow, o.get("text"), "text", required=True)})
        aliases = []
        for i, a in enumerate(s.get("aliases") or []):
            aw = f"{w}.aliases[{i}]"
            if not isinstance(a, dict):
                self.err("E_TYPE", aw, "alias must be a mapping")
                continue
            self.check_keys(aw, "Alias", a, {"id", "name", "type", "flags", "uniqueActor", "forcedReference", "specificLocation",
                                             "layoutProbe"},
                            unsupported_keys={"scripts", "conditions", "packages", "createReference", "external", "findMatchingRef", "items"})
            t = a.get("type", "reference")
            if t not in ("reference", "location"):
                self.err("E_UNSUPPORTED", aw, f"alias type '{t}' is not supported (reference or location only)")
                continue
            al = {"type": t, "id": self.integer(aw, a.get("id"), "id", None, 0, 2**31 - 1),
                  "name": self.text(aw, a.get("name"), "name", required=True),
                  "flags": self.flags(aw, a.get("flags"), "AQuestAlias.Flag", "flags"),
                  "uniqueActor": None, "forcedReference": None, "specificLocation": None,
                  "layout": self.alias_layout(aw, a.get("layoutProbe"), t)}
            if al["id"] is None:
                self.err("E_REQUIRED", aw, "alias id is required (scripts and saves bind to it)")
            if t == "reference":
                if a.get("specificLocation") is not None:
                    self.err("E_UNKNOWN_FIELD", aw, "specificLocation belongs to location aliases")
                al["uniqueActor"] = self.ref(aw, a.get("uniqueActor"), "uniqueActor", ("Npc",))
                fr = a.get("forcedReference")
                if fr is not None and not isinstance(fr, str):
                    self.err("E_PLACED_REF", aw, "forcedReference names a vanilla placed reference by FormKey or one of our "
                             "cell refs by EditorID")
                    fr = None
                # A vanilla ref by FormKey, or one of our own cell refs by EditorID (WP-012: a forced alias on a parked
                # actor placed in our holding cell); never any other kind of our records.
                own_kinds = None if fr is not None and FORMKEY_RE.match(fr) else CELL_REF_KINDS
                al["forcedReference"] = self.ref(aw, fr, "forcedReference", own_kinds)
            else:
                for k in ("uniqueActor", "forcedReference"):
                    if a.get(k) is not None:
                        self.err("E_UNKNOWN_FIELD", aw, f"{k} belongs to reference aliases")
                al["specificLocation"] = self.ref(aw, a.get("specificLocation"), "specificLocation")
            aliases.append(al)
        ids_ = [a["id"] for a in aliases]
        if len(ids_) != len(set(ids_)):
            self.err("E_DUPLICATE", w, "duplicate alias id")
        scripts = self.build_scripts(w, s.get("scripts"))
        frag_script = None
        if fragments:
            frag_script = f"Fragments:Quests:QF_{edid}_{int(form_id, 16):08X}"
            cast = s.get("fragmentCastTo") or (scripts[0]["name"] if scripts else None)
            if not cast:
                self.err("E_FRAGMENT", w, "stage fragments call the quest script: add a script or fragmentCastTo")
            self.fragment_sources.append({"quest": edid, "script": frag_script, "castTo": cast, "fragments": frag_src})
        return {"name": self.text(w, s.get("name"), "name"),
                "flags": self.flags(w, s.get("flags"), "Quest.Flag", "flags"),
                "priority": self.integer(w, s.get("priority"), "priority", 0, 0, 255),
                "questType": self.enum(w, s.get("questType"), "Quest.TypeEnum", "questType", "None"),
                "scripts": scripts, "fragmentScript": frag_script, "fragments": fragments,
                "stages": stages, "objectives": sorted(objectives, key=lambda o: o["index"]), "aliases": aliases}

    def alias_layout(self, where, probe, alias_type):
        """The alias subrecord layout the writer emits (WP-206). "vanilla" (the default, the only one a real plugin may
        use): every alias carries ALFG (Orbit Altitude Mult, 0.0) after FNAM and every reference alias carries VTCK
        (Voice Types, NULL) before ALED, as in every vanilla Starfield quest. The other values recreate a broken
        layout for the WP-206 in-game test only ("b12" = neither, the WP-021 b12 layout; "noVtck"; "noAlfg") and need
        "allowAliasLayoutProbe": true in the config (the dev-only test plugin's config; never records.config.json)."""
        if probe is None:
            return "vanilla"
        if not self.cfg.get("allowAliasLayoutProbe"):
            self.err("E_UNSUPPORTED", where, "layoutProbe is for the WP-206 dev-only test plugin (config allowAliasLayoutProbe)")
            return "vanilla"
        allowed = ("b12", "noVtck", "noAlfg") if alias_type == "reference" else ("b12",)  # a location alias has no VTCK
        if probe not in allowed:
            self.err("E_ENUM", where, f"layoutProbe: '{probe}' is not one of {', '.join(allowed)} for a {alias_type} alias")
            return "vanilla"
        return probe

    SCENE_ACTION_TYPES = ("timer",)
    PHASE_EDITOR_WIDTH = 350  # WNAM, the CK's phase width in the scene editor (editor-only; vanilla phases always hold one)

    def quest_alias_ids(self, quest_edid):
        """Alias names and IDs of the quest spec named quest_edid (a scene's actors bind to them by name)."""
        for r in self.records:
            if r["kind"] == "Quest" and r["spec"].get("editorId") == quest_edid:
                return {a.get("name"): a.get("id") for a in (r["spec"].get("aliases") or []) if isinstance(a, dict)}
        return {}

    def build_scene(self, w, s, parent):
        """A timer scene of its quest (WP-201; config allowSceneProbe), shaped as vanilla scenes are (b22: every vanilla
        timer action holds ALID and FNAM, every vanilla phase WNAM, and no vanilla scene is without actors):
        flags (Scene.Flag); actors [{alias: <name of a reference alias of the owning quest>, flags (SceneActor.Flag),
        behaviorFlags (SceneActor.BehaviorFlag)}], at least one; phases [{name, editorWidth (WNAM, default 350)}];
        actions [{type: timer, index, name, alias: <a scene actor's alias name>, flags (ASceneAction.Flag; FNAM is
        always written), startPhase, endPhase, minSeconds, maxSeconds}]. No dialogue, packages, conditions or fragments:
        those stay in the CK until a scene of this shape is proven in game."""
        self.check_keys(w, "Scene", s, {"editorId", "flags", "actors", "phases", "actions", "notes"},
                        unsupported_keys={"fragments", "scripts", "conditions", "template", "setParentQuestStage"})
        alias_ids = self.quest_alias_ids(parent)
        actors = []
        for i, ac in enumerate(s.get("actors") or []):
            cw = f"{w}.actors[{i}]"
            if not isinstance(ac, dict):
                self.err("E_TYPE", cw, "actor must be a mapping")
                continue
            self.check_keys(cw, "SceneActor", ac, {"alias", "flags", "behaviorFlags"}, unsupported_keys={"packages"})
            name = ac.get("alias")
            if not isinstance(name, str) or name not in alias_ids or not isinstance(alias_ids.get(name), int):
                self.err("E_UNRESOLVED", cw, f"actor alias '{name}' is not an alias (with an id) of quest {parent}")
                continue
            actors.append({"alias": alias_ids[name],
                           "flags": self.flags(cw, ac.get("flags"), "SceneActor.Flag", "flags"),
                           "behaviorFlags": self.flags(cw, ac.get("behaviorFlags"), "SceneActor.BehaviorFlag", "behaviorFlags")})
        if not actors:
            self.err("E_REQUIRED", w, "a scene needs at least one actor bound to a quest alias (no vanilla scene has none, b22)")
        if len({a["alias"] for a in actors}) != len(actors):
            self.err("E_DUPLICATE", w, "duplicate scene actor alias")
        actor_ids = {a["alias"] for a in actors}
        phases = []
        for i, ph in enumerate(s.get("phases") or []):
            pw = f"{w}.phases[{i}]"
            if not isinstance(ph, dict):
                self.err("E_TYPE", pw, "phase must be a mapping")
                continue
            self.check_keys(pw, "ScenePhase", ph, {"name", "editorWidth"}, unsupported_keys={"startConditions", "completionConditions", "flags"})
            phases.append({"name": self.text(pw, ph.get("name"), "name", required=True),
                           "editorWidth": self.integer(pw, ph.get("editorWidth"), "editorWidth", self.PHASE_EDITOR_WIDTH, 1, 100000)})
        if not phases:
            self.err("E_REQUIRED", w, "a scene needs at least one phase")
        actions = []
        for i, a in enumerate(s.get("actions") or []):
            aw = f"{w}.actions[{i}]"
            if not isinstance(a, dict):
                self.err("E_TYPE", aw, "action must be a mapping")
                continue
            self.check_keys(aw, "SceneAction", a, {"type", "index", "name", "alias", "flags", "startPhase", "endPhase", "minSeconds", "maxSeconds"},
                            unsupported_keys={"topic", "packages"})
            t = a.get("type")
            if t not in self.SCENE_ACTION_TYPES:
                self.err("E_UNSUPPORTED", aw, f"scene action type '{t}' is not supported (timer only)")
                continue
            an = a.get("alias")
            if an is None:
                self.err("E_REQUIRED", aw, "action alias is required (vanilla timer actions always hold ALID, b22)")
                aid = None
            elif not isinstance(an, str) or alias_ids.get(an) not in actor_ids:
                self.err("E_UNRESOLVED", aw, f"action alias '{an}' is not one of the scene's actors")
                aid = None
            else:
                aid = alias_ids[an]
            act = {"type": t, "index": self.integer(aw, a.get("index"), "index", None, 1, 2**31 - 1),
                   "name": self.text(aw, a.get("name"), "name") or "",
                   "alias": aid,
                   "flags": self.flags(aw, a.get("flags"), "ASceneAction.Flag", "flags"),
                   "startPhase": self.integer(aw, a.get("startPhase"), "startPhase", 0, 0, max(len(phases) - 1, 0)),
                   "endPhase": self.integer(aw, a.get("endPhase"), "endPhase", 0, 0, max(len(phases) - 1, 0)),
                   "minSeconds": self.number(aw, a.get("minSeconds"), "minSeconds", 0.0),
                   "maxSeconds": self.number(aw, a.get("maxSeconds"), "maxSeconds", 0.0)}
            if act["index"] is None:
                self.err("E_REQUIRED", aw, "action index is required (the scene's IsActionComplete and INAM bind to it)")
            elif act["endPhase"] < act["startPhase"]:
                self.err("E_RANGE", aw, "endPhase before startPhase")
            if not 0 <= act["minSeconds"] <= act["maxSeconds"]:
                self.err("E_RANGE", aw, "want 0 <= minSeconds <= maxSeconds")
            actions.append(act)
        if not actions:
            self.err("E_REQUIRED", w, "a scene needs at least one action")
        idx = [a["index"] for a in actions]
        if len(idx) != len(set(idx)):
            self.err("E_DUPLICATE", w, "duplicate action index")
        return {"quest": self.ref(w, parent, "quest", ("Quest",), nullable=False),
                "flags": self.flags(w, s.get("flags"), "Scene.Flag", "flags"),
                "actors": actors, "phases": phases, "actions": sorted(actions, key=lambda a: a["index"] or 0),
                "lastActionIndex": max([a["index"] or 0 for a in actions] or [0])}

    def build_topic(self, w, s, parent):
        self.check_keys(w, "DialogTopic", s, {"editorId", "name", "priority", "category", "subtype", "subtypeName", "flags",
                                              "responses", "notes"}, unsupported_keys={"branch", "keyword", "scenes"})
        return {"quest": self.ref(w, parent, "quest", ("Quest",), nullable=False),
                "name": self.text(w, s.get("name"), "name"),
                "priority": self.number(w, s.get("priority"), "priority", 50.0),
                "category": self.enum(w, s.get("category"), "DialogTopic.CategoryEnum", "category", "Misc"),
                "subtype": self.enum(w, s.get("subtype"), "DialogTopic.SubtypeEnum", "subtype", "Custom"),
                "subtypeName": self.enum(w, s.get("subtypeName"), "DialogTopic.SubtypeNameEnum", "subtypeName", "Custom"),
                "flags": self.flags(w, s.get("flags"), "DialogTopic.TopicFlag", "flags")}

    def build_conditions(self, w, conds):
        allowed = self.schema["fields"]["conditionFunctions"]
        out = []
        for i, c in enumerate(conds or []):
            cw = f"{w}.conditions[{i}]"
            self.check_keys(cw, "Condition", c, {"function", "runOn", "op", "value", "or", "quest", "stage", "global", "ref", "faction"})
            fn = c.get("function")
            if fn not in allowed:
                self.err("E_UNSUPPORTED", cw, f"condition function '{fn}' is not supported (supported: {', '.join(allowed)})")
                continue
            p1_field = {"GetStage": "quest", "GetStageDone": "quest", "GetQuestRunning": "quest", "GetGlobalValue": "global",
                        "GetIsID": "ref", "GetInFaction": "faction"}[fn]
            p1_kinds = {"quest": ("Quest",), "global": ("Global",), "ref": None, "faction": ("Faction",)}[p1_field]
            for k in ("quest", "stage", "global", "ref", "faction"):
                if k in c and k != p1_field and not (fn == "GetStageDone" and k == "stage"):
                    self.err("E_UNKNOWN_FIELD", cw, f"{fn} takes no '{k}'")
            p2 = None
            if fn == "GetStageDone":
                p2 = self.integer(cw, c.get("stage"), "stage", None, 0, 65535)
                if p2 is None:
                    self.err("E_REQUIRED", cw, "GetStageDone needs stage")
            out.append({"function": fn, "runOn": self.enum(cw, c.get("runOn"), "Condition.RunOnType", "runOn", "Subject"),
                        "op": self.enum(cw, c.get("op"), "CompareOperator", "op", "EqualTo"),
                        "value": self.number(cw, c.get("value"), "value", 1.0 if fn != "GetStage" else 0.0),
                        "or": self.boolean(cw, c.get("or"), "or"),
                        "param1": self.ref(cw, c.get(p1_field), p1_field, p1_kinds, nullable=False), "param2": p2})
        return out

    def build_info(self, w, s, parent):
        self.check_keys(w, "DialogResponses", s, {"editorId", "prompt", "speaker", "lines", "conditions", "setStageOnBegin",
                                                  "setStageOnEnd", "notes"},
                        unsupported_keys={"fragments", "scripts", "startScene", "sharedInfo", "speechChallenge"})
        lines = []
        for i, l in enumerate(s.get("lines") or []):
            lw = f"{w}.lines[{i}]"
            if isinstance(l, str):
                l = {"text": l}
            self.check_keys(lw, "ResponseLine", l, {"text", "wemFile", "emotion", "scriptNotes"},
                            unsupported_keys={"lipFile", "animation", "headTracking"})
            lines.append({"text": self.text(lw, l.get("text"), "text", required=True),
                          "wemFile": self.integer(lw, l.get("wemFile"), "wemFile", 0, 0, 2**32 - 1),
                          "emotion": self.ref(lw, l.get("emotion"), "emotion", ("Keyword",)),
                          "scriptNotes": self.text(lw, l.get("scriptNotes"), "scriptNotes") or ""})
        if not lines:
            self.err("E_REQUIRED", w, "an INFO needs at least one line")
        on_b = self.integer(w, s.get("setStageOnBegin"), "setStageOnBegin", -1, -1, 32767)
        on_e = self.integer(w, s.get("setStageOnEnd"), "setStageOnEnd", -1, -1, 32767)
        return {"topic": self.ref(w, parent, "topic", ("DialogTopic",), nullable=False),
                "prompt": self.text(w, s.get("prompt"), "prompt"),
                "speaker": self.ref(w, s.get("speaker"), "speaker", ("Npc",)),
                "responses": lines, "conditions": self.build_conditions(w, s.get("conditions")),
                "setParentQuestStage": None if on_b == -1 and on_e == -1 else {"onBegin": on_b, "onEnd": on_e}}

    def build_npc(self, w, s):
        self.check_keys(w, "Npc", s, {"kind", "editorId", "name", "shortName", "race", "template", "useTemplateActors", "copyFrom",
                                       "flags", "factions", "keywords", "voice", "notes"},
                        unsupported_keys={"faceMorphs", "headParts", "faceGen", "tints", "packages", "inventory", "scripts",
                                          "morphs", "bodyMorphs"})
        tpl, copy = s.get("template"), s.get("copyFrom")
        if (tpl is None) == (copy is None):
            self.err("E_NPC_MODE", w, "give exactly one of template (no game data needed) or copyFrom (needs --data on bor)")
        if tpl is not None and s.get("race") is None:
            self.err("E_REQUIRED", w, "a templated NPC needs race")
        uta = s.get("useTemplateActors")
        if tpl is not None and uta is None:
            uta = list(self.enums["Npc.TemplateActorType"]["members"])
        facs = []
        for i, f in enumerate(s.get("factions") or []):
            fw = f"{w}.factions[{i}]"
            self.check_keys(fw, "RankPlacement", f, {"faction", "rank"})
            facs.append({"faction": self.ref(fw, f.get("faction"), "faction", ("Faction",), nullable=False),
                         "rank": self.integer(fw, f.get("rank"), "rank", 0, -128, 127)})
        kws = [self.ref(f"{w}.keywords[{i}]", k, "keyword", ("Keyword",), nullable=False) for i, k in enumerate(s.get("keywords") or [])]
        rec = {"name": self.text(w, s.get("name"), "name"),
               "shortName": self.text(w, s.get("shortName"), "shortName"),
               "race": self.ref(w, s.get("race"), "race"),
               "template": self.ref(w, tpl, "template", ("Npc", "LeveledNpc")),
               "useTemplateActors": self.flags(w, uta, "Npc.TemplateActorType", "useTemplateActors") if tpl is not None else [],
               "copyFrom": self.ref(w, copy, "copyFrom", ("Npc",)),
               "flags": self.flags(w, s.get("flags"), "Npc.Flag", "flags"),
               "factions": facs, "keywords": kws,
               "voice": self.ref(w, s.get("voice"), "voice")}
        if copy is not None:
            # copyFrom keeps the source NPC's data for every field the spec leaves out (null = keep);
            # the writer and the diff check both skip null fields of a copied NPC.
            if s.get("useTemplateActors") is not None:
                self.err("E_NPC_MODE", w, "useTemplateActors goes with template, not copyFrom")
            for k, src in (("flags", "flags"), ("factions", "factions"), ("keywords", "keywords")):
                if s.get(src) is None:
                    rec[k] = None
            rec["useTemplateActors"] = None
        return rec

    def build_leveled_npc(self, w, s):
        """LVLN (WP-044): a plain leveled actor list; entries name our NPCs or lists by EditorID or vanilla ones by FormKey.
        Entry conditions, a chance-none global, filter keyword chances, an override name and a model are not written."""
        self.check_keys(w, "LeveledNpc", s, {"kind", "editorId", "chanceNone", "maxCount", "flags", "entries", "notes"},
                        unsupported_keys={"conditions", "useGlobal", "filterKeywordChances", "overrideName", "model", "scripts"})
        raw = s.get("entries")
        if not isinstance(raw, list) or not raw:
            self.err("E_REQUIRED", w, "a leveled NPC list needs at least one entry (entries)")
            raw = raw if isinstance(raw, list) else []
        entries = []
        for i, e in enumerate(raw):
            ew = f"{w}.entries[{i}]"
            if not isinstance(e, dict):
                self.err("E_TYPE", ew, "entry must be a mapping")
                continue
            self.check_keys(ew, "LeveledNpcEntry", e, {"reference", "level", "count", "chanceNone"}, unsupported_keys={"conditions"})
            entries.append({"reference": self.ref(ew, e.get("reference"), "reference", ("Npc", "LeveledNpc"), nullable=False),
                            "level": self.integer(ew, e.get("level"), "level", 1, 1, 32767),
                            "count": self.integer(ew, e.get("count"), "count", 1, 1, 32767),
                            "chanceNone": self.integer(ew, e.get("chanceNone"), "chanceNone", 0, 0, 100)})
        cn = self.number(w, s.get("chanceNone"), "chanceNone")
        if not 0.0 <= cn <= 100.0:
            self.err("E_RANGE", w, f"chanceNone={cn} outside 0..100")
        return {"chanceNone": cn,
                "maxCount": self.integer(w, s.get("maxCount"), "maxCount", 0, 0, 255),
                "flags": self.flags(w, s.get("flags"), "LeveledNpc.Flag", "flags"),
                "entries": entries}

    def build_outfit(self, w, s):
        """OTFT (WP-044): an outfit of vanilla apparel (ARMO) or leveled item lists (LVLI), named by FormKey; the generator
        writes no armour or leveled item records, so an EditorID here is refused (E_REF_KIND)."""
        self.check_keys(w, "Outfit", s, {"kind", "editorId", "items", "notes"}, unsupported_keys={"scripts"})
        raw = s.get("items")
        if not isinstance(raw, list) or not raw:
            self.err("E_REQUIRED", w, "an outfit needs at least one item (items)")
            raw = raw if isinstance(raw, list) else []
        return {"items": [self.ref(f"{w}.items[{i}]", it, "item", ("Armor", "LeveledItem"), nullable=False) for i, it in enumerate(raw)]}

    def build_copy(self, w, s):
        """Copy (WP-017): duplicate a vanilla record as a new record of ours (Mutagen DuplicateInAsNewRecord; needs --data
        on bor). copyFrom is the source's FormKey, or {record: <a vanilla quest>, property: <script property>} for the
        object a vanilla quest's script property points at (the SFTA00 poster of the Trackers' prerequisite quest).
        The writer drops a copied quest's nested topics, branches and scenes (they would be vanilla overrides), remaps
        the copy's links to its source onto the copy, and refuses any record of another plugin in the output. Off unless
        the config sets "allowCopy": true."""
        self.check_keys(w, "Copy", s, {"kind", "editorId", "recordType", "copyFrom", "name", "dropScripts", "parent",
                                        "previousSibling", "quests", "eventKeyword", "notes"},
                        unsupported_keys={"scripts", "conditions", "model", "keywords", "flags", "aliases", "stages"})
        if not self.cfg.get("allowCopy"):
            self.err("E_UNSUPPORTED", w, "kind Copy needs \"allowCopy\": true in the config (WP-017: only the prototype configs "
                     "set it until a WP that ships copies turns it on in records.config.json)")
        rtype = s.get("recordType")
        if rtype not in COPY_TYPES:
            self.err("E_ENUM" if rtype is not None else "E_REQUIRED", w, f"recordType '{rtype}' must be one of {', '.join(COPY_TYPES)}")
        raw, prop = s.get("copyFrom"), None
        if isinstance(raw, dict):
            self.check_keys(f"{w}.copyFrom", "CopyFrom", raw, {"record", "property"})
            prop = self.text(f"{w}.copyFrom", raw.get("property"), "copyFrom.property", required=True)
            if prop is not None and not re.match(r"^[A-Za-z_][A-Za-z0-9_]*$", prop):
                self.err("E_TYPE", w, f"copyFrom.property '{prop}' is not a Papyrus property name")
            raw = raw.get("record")
        if not (isinstance(raw, str) and FORMKEY_RE.match(raw)):
            self.err("E_TYPE" if raw is not None else "E_REQUIRED", w,
                     "copyFrom names a vanilla record by FormKey ('XXXXXX:Starfield.esm'), or {record, property}")
        name = self.text(w, s.get("name"), "name")
        if name is not None and rtype not in COPY_NAMED:
            self.err("E_UNKNOWN_FIELD", w, f"a {rtype} copy has no name")
        drop = True if self.boolean(w, s.get("dropScripts"), "dropScripts") else None  # None: keep the source's scripts
        if drop and rtype not in COPY_SCRIPTED:
            self.err("E_UNKNOWN_FIELD", w, f"dropScripts is for {', '.join(COPY_SCRIPTED)} copies")
        sm = rtype == "StoryManagerQuestNode"
        for f in ("parent", "previousSibling", "quests", "eventKeyword"):
            if not sm and s.get(f) is not None:
                self.err("E_UNKNOWN_FIELD", w, f"{f} is for StoryManagerQuestNode copies")
        quests = []
        if sm:
            qs = s.get("quests")
            if not isinstance(qs, list) or not qs:
                self.err("E_REQUIRED", w, "a quest node copy needs its own quests (quests: [our quest EditorIDs]); vanilla quests stay on vanilla nodes")
                qs = qs if isinstance(qs, list) else []
            quests = [self.ref(f"{w}.quests[{i}]", q, "quest", ("Quest", "Copy"), nullable=False) for i, q in enumerate(qs)]
            for i, q in enumerate(qs):
                if isinstance(q, str) and FORMKEY_RE.match(q):
                    self.err("E_REF_KIND", f"{w}.quests[{i}]", "a node of ours starts only our own quests (EditorIDs)")
        return {"recordType": rtype,
                "copyFrom": self.ref(w, raw if isinstance(raw, str) and FORMKEY_RE.match(raw) else None, "copyFrom"),
                "copyFromProperty": prop, "name": name, "dropScripts": drop,
                "parent": self.ref(w, s.get("parent"), "parent", ("Copy",), nullable=not sm),
                "previousSibling": self.ref(w, s.get("previousSibling"), "previousSibling", ("Copy",), nullable=not sm),
                "quests": quests,
                "eventKeyword": self.ref(w, s.get("eventKeyword"), "eventKeyword", ("Keyword", "Copy"))}

    def check_copies(self, plan_records):
        """After references resolve: a Copy's own-record links name records of the right type."""
        by_fk = {f"{r['formId']}:{self.plugin}": r for r in plan_records}

        def own_type(fk):
            r = by_fk.get(fk)
            if r is None:
                return None
            return r["recordType"] if r["kind"] == "Copy" else r["kind"]
        for r in plan_records:
            if r["kind"] != "Copy" or r.get("recordType") != "StoryManagerQuestNode":
                continue
            w = f"Copy {r['editorId']}"
            for f, want in (("parent", ("StoryManagerQuestNode",)), ("previousSibling", ("StoryManagerQuestNode",)),
                            ("eventKeyword", ("Keyword",))):
                t = own_type(r.get(f))
                if t is not None and t not in want:
                    self.err("E_REF_KIND", w, f"{f} names our {t}, expected {' or '.join(want)}")
            if r.get("parent") in by_fk:
                self.err("E_REF_KIND", w, "parent must be a vanilla branch: our nodes hang under vanilla branches only")
            for q in r.get("quests") or []:
                t = own_type(q)
                if t is not None and t != "Quest":
                    self.err("E_REF_KIND", w, f"quests names our {t}, expected a Quest")
            if r.get("previousSibling") == f"{r['formId']}:{self.plugin}":
                self.err("E_REF_KIND", w, "a node cannot be its own previous sibling")

    def build_terminal_menu(self, w, s):
        self.check_keys(w, "TerminalMenu", s, {"kind", "editorId", "name", "style", "showBodyText", "buttonStyle", "bodyTexts",
                                                "items", "notes"}, unsupported_keys={"scripts", "fragments"})
        items = []
        for i, it in enumerate(s.get("items") or []):
            iw = f"{w}.items[{i}]"
            self.check_keys(iw, "TerminalMenuItem", it, {"id", "text", "shortText", "flags", "action", "displayText", "submenu"},
                            unsupported_keys={"conditions", "lock", "dataslate"})
            action = it.get("action", "displayText")
            if action not in ("displayText", "submenu", "returnToPrevious", "returnToDesktop", "forceRedraw"):
                self.err("E_ENUM", iw, f"action '{action}' must be displayText, submenu, returnToPrevious, returnToDesktop or forceRedraw")
            if action != "displayText" and it.get("displayText") is not None:
                self.err("E_UNKNOWN_FIELD", iw, "displayText belongs to displayText items")
            if action != "submenu" and it.get("submenu") is not None:
                self.err("E_UNKNOWN_FIELD", iw, "submenu belongs to submenu items")
            items.append({"id": self.integer(iw, it.get("id"), "id", i + 1, 0, 65535),
                          "text": self.text(iw, it.get("text"), "text", required=True),
                          "shortText": self.text(iw, it.get("shortText"), "shortText"),
                          "flags": self.flags(iw, it.get("flags"), "TerminalMenuItem.Flag", "flags"),
                          "action": action,
                          "displayText": self.text(iw, it.get("displayText"), "displayText") if action == "displayText" else None,
                          "submenu": self.ref(iw, it.get("submenu"), "submenu", ("TerminalMenu",), nullable=action != "submenu")})
        ids_ = [x["id"] for x in items]
        if len(ids_) != len(set(ids_)):
            self.err("E_DUPLICATE", w, "duplicate terminal menu item id")
        bodies = [self.body_text(f"{w}.bodyTexts[{i}]", b) for i, b in enumerate(s.get("bodyTexts") or [])]
        return {"name": self.text(w, s.get("name"), "name"),
                "style": self.enum(w, s.get("style"), "TerminalMenu.StyleOption", "style", "Windows"),
                "showBodyText": self.enum(w, s.get("showBodyText"), "TerminalMenu.ShowBodyTextOption", "showBodyText", "Folder"),
                "buttonStyle": self.flags(w, s.get("buttonStyle"), "TerminalMenu.MenuButtonStyleOption", "buttonStyle"),
                "bodyTexts": bodies, "items": items}

    def body_text(self, w, b):
        """A TMLM body text: a string, or {text, template} (WP-011). A template body text (TPLT, Mutagen
        UseTemplatedText) is shown only when a script adds it with TerminalMenu.AddDynamicBodyTextItem. The plan keeps a
        plain string for a plain body text, so plans without templates are unchanged."""
        if isinstance(b, dict):
            self.check_keys(w, "TerminalMenuBodyText", b, {"text", "template"}, unsupported_keys={"conditions"})
            text = self.text(w, b.get("text"), "text", required=True)
            template = b.get("template", False)
            if not isinstance(template, bool):
                self.err("E_TYPE", w, "template must be true or false")
                template = False
            return {"text": text, "template": True} if template else text
        return self.text(w, b, "bodyText", required=True)

    def build_item(self, kind):
        """Weapon and Ingestible (WP-011): a copy of a vanilla item (copyFrom, a FormKey; needs --data on bor) with our
        EditorID and name; the copy's scripts are dropped. Everything else (model, data, effects, keywords) stays the
        source's: the generator writes no item data of its own."""
        def build(w, s):
            self.check_keys(w, kind, s, {"kind", "editorId", "name", "copyFrom", "notes"},
                            unsupported_keys={"scripts", "model", "keywords", "effects", "value", "weight"})
            copy = s.get("copyFrom")
            if not (isinstance(copy, str) and FORMKEY_RE.match(copy)):
                self.err("E_REQUIRED", w, f"copyFrom names the vanilla {kind.lower()} to copy by FormKey ('XXXXXX:Starfield.esm'); "
                         "the generator writes no item data of its own")
                copy = None
            return {"name": self.text(w, s.get("name"), "name", required=True),
                    "copyFrom": self.ref(w, copy, "copyFrom", (kind,), nullable=False)}
        return build

    def build_terminal(self, w, s):
        # copyFrom: duplicate a vanilla terminal base (model, sounds, keywords) and set our menu and name; the copy's
        # own scripts are dropped (needs --data on bor, like a copied NPC). Our own model paths are not supported.
        self.check_keys(w, "Terminal", s, {"kind", "editorId", "name", "menu", "copyFrom", "notes"},
                        unsupported_keys={"scripts", "fragments", "model", "keywords"})
        copy = s.get("copyFrom")
        if copy is not None and not (isinstance(copy, str) and FORMKEY_RE.match(copy)):
            self.err("E_TYPE", w, "copyFrom names a vanilla terminal by FormKey ('XXXXXX:Starfield.esm')")
        return {"name": self.text(w, s.get("name"), "name"), "menu": self.ref(w, s.get("menu"), "menu", ("TerminalMenu",), nullable=False),
                "copyFrom": self.ref(w, copy, "copyFrom", ("Terminal",))}

    def build_cell(self, w, s):
        """One of our own interior cells (WP-006; D26: we never place refs in a vanilla cell). Its refs are flattened
        into PlacedObject records with their own locked FormIDs. navmesh: true asks the build to carry the cell's
        navmesh from a CK-saved copy of the work plugin (sktr_records.py build --navmesh-from); the plan cannot know
        its content, so the field is planner-only (fields.json verifyFalse); the dump reports navmesh (any carried) and
        navmeshCount, which tools/gates/wp-006/check-cells.mjs reads."""
        self.check_keys(w, "Cell", s, {"kind", "editorId", "name", "lightingTemplate", "navmesh", "refs", "notes"},
                        unsupported_keys={"worldspace", "grid", "exterior", "water", "location", "encounterZone",
                                          "acousticSpace", "music", "regions", "ownership", "landscape"})
        return {"name": self.text(w, s.get("name"), "name"),
                "lightingTemplate": self.ref(w, s.get("lightingTemplate"), "lightingTemplate"),
                "navmesh": self.boolean(w, s.get("navmesh"), "navmesh")}

    def copy_from(self, w, value, kind_label):
        if value is not None and not (isinstance(value, str) and FORMKEY_RE.match(value)):
            self.err("E_TYPE", w, f"copyFrom names a vanilla {kind_label} by FormKey ('XXXXXX:Starfield.esm')")
            return None
        return self.ref(w, value, "copyFrom", ())

    def build_actor_value(self, w, s):
        """AVIF (WP-012): a custom actor value. Without copyFrom a new AVIF with a name (Mutagen's defaults for the
        rest); with copyFrom a duplicate of a vanilla AVIF (needs --data on bor) under our EditorID, its scripts
        dropped, and a null name keeps the source's."""
        self.check_keys(w, "ActorValue", s, {"kind", "editorId", "name", "copyFrom", "notes"},
                        unsupported_keys={"scripts", "flags", "defaultValue", "min", "max", "type"})
        return {"name": self.text(w, s.get("name"), "name"), "copyFrom": self.copy_from(w, s.get("copyFrom"), "actor value")}

    def build_book(self, w, s):
        """BOOK (WP-012): a slate or book duplicated from a vanilla one (copyFrom, needed for its model; --data on bor)
        with our name and text; a null field keeps the source's. Alias and token tags stay in the text as written."""
        self.check_keys(w, "Book", s, {"kind", "editorId", "name", "text", "copyFrom", "notes"},
                        unsupported_keys={"scripts", "model", "keywords", "teaches", "value", "weight", "description"})
        copy = s.get("copyFrom")
        if copy is None:
            self.err("E_REQUIRED", w, "a Book needs copyFrom (a vanilla slate or book by FormKey: the generator writes no models)")
        return {"name": self.text(w, s.get("name"), "name"), "text": self.text(w, s.get("text"), "text"),
                "copyFrom": self.copy_from(w, copy, "book")}

    def vec3(self, w, value, field, default):
        if value is None:
            return list(default)
        if not (isinstance(value, list) and len(value) == 3 and all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in value)):
            self.err("E_TYPE", w, f"{field} must be a list of three numbers [x, y, z]")
            return list(default)
        return [float(v) for v in value]

    def build_placed(self, w, s, parent, kind="PlacedObject"):
        self.check_keys(w, kind, s, {"kind", "editorId", "base", "position", "rotation", "scale", "persistent",
                                     "initiallyDisabled", "notes"},
                        unsupported_keys={"linkedRefs", "teleport", "door", "mapMarker", "lock", "ownership",
                                          "enableParent", "scripts", "keywords", "count", "packIn"})
        rot = self.vec3(w, s.get("rotation"), "rotation", (0.0, 0.0, 0.0))
        for v in rot:
            if not -360.0 <= v <= 360.0:
                self.err("E_RANGE", w, f"rotation {v} is outside -360..360 degrees")
        scale = self.number(w, s.get("scale"), "scale", 1.0)
        if not 0.01 <= scale <= 10.0:
            self.err("E_RANGE", w, f"scale {scale} outside 0.01..10")
        flags = []
        if self.boolean(w, s.get("persistent"), "persistent"):
            flags.append("Persistent")
        if self.boolean(w, s.get("initiallyDisabled"), "initiallyDisabled"):
            flags.append("InitiallyDisabled")
        # PlacedObject bases: our Terminal or Book (a slate on a shelf, WP-012) or a vanilla base; PlacedNpc bases: our
        # Npc or a vanilla NPC (WP-012).
        base_kinds = ("Npc",) if kind == "PlacedNpc" else ("Terminal", "Book")
        return {"cell": self.ref(w, parent, "cell", ("Cell",), nullable=False),
                "base": self.ref(w, s.get("base"), "base", base_kinds, nullable=False),
                "position": self.vec3(w, s.get("position"), "position", (0.0, 0.0, 0.0)),
                "rotation": rot, "scale": scale, "flags": sorted(flags)}

    # ------------------------------------------------------------ references
    def resolve(self, value, masters_used):
        if isinstance(value, dict) and "$ref" in value:
            raw, where, field, kinds = value["$ref"], value["where"], value["field"], value["kinds"]
            m = FORMKEY_RE.match(raw)
            if m:
                local, plug = int(m.group(1), 16), m.group(2)
                if plug.lower() in (self.plugin.lower(), self.cfg["esm"].lower()):
                    self.err("E_SELF_FORMKEY", where, f"{field}: refer to our own records by EditorID, not FormKey")
                    return None
                plug = self.canonical_master(plug)
                if plug not in self.allowed_masters:
                    self.err("E_MASTER_NOT_ALLOWED", where, f"{field}: {plug} is not an allowed master "
                             f"({', '.join(self.allowed_masters)}; D214, runtime detection for everything else)")
                    return None
                style = self.allowed_masters[plug]
                limit = {"Full": 0xFFFFFF, "Medium": 0xFFFF, "Small": 0xFFF}[style]
                if local > limit:
                    self.err("E_FORMKEY_RANGE", where, f"{field}: {raw}: {plug} is a {style.lower()} master, local IDs go to {limit:X}")
                    return None
                masters_used.add(plug)
                return f"{local:06X}:{plug}"
            r = self.by_edid.get(raw)
            if r is None:
                self.err("E_UNRESOLVED", where, f"{field}: no record with EditorID '{raw}' in the specs "
                         "(vanilla records are named 'XXXXXX:Starfield.esm')")
                return None
            if kinds and r["kind"] not in kinds:
                self.err("E_REF_KIND", where, f"{field}: {raw} is a {r['kind']}, expected {' or '.join(kinds)}")
                return None
            return f"{r['formId']}:{self.plugin}"
        if isinstance(value, dict):
            return {k: self.resolve(v, masters_used) for k, v in value.items()}
        if isinstance(value, list):
            return [self.resolve(v, masters_used) for v in value]
        return value

    def canonical_master(self, name):
        """The config's spelling of an allowed master named in any case (Windows file names; wp-017 b23), else the name."""
        return next((a for a in self.allowed_masters if a.lower() == name.lower()), name)

    # ------------------------------------------------------------ main
    def declared(self, declared_masters):
        """Masters declared by spec files (top-level "masters"); each must be an allowed master."""
        out = set()
        for src, value in declared_masters or ():
            if not isinstance(value, list) or not all(isinstance(m, str) for m in value):
                self.err("E_TYPE", src, "masters must be a list of plugin file names")
                continue
            for m in value:
                m = self.canonical_master(m)
                if m not in self.allowed_masters:
                    self.err("E_MASTER_NOT_ALLOWED", src, f"masters: {m} is not an allowed master "
                             f"({', '.join(self.allowed_masters)}; D214, runtime detection for everything else)")
                else:
                    out.add(m)
        return out

    def plan(self, specs, lock=None, frozen=False, declared_masters=None, file_blocks=None, require_blocks=False):
        self.fragment_sources = []
        self.alias_props = []
        self.file_blocks = dict(file_blocks or {})
        self.require_blocks = require_blocks
        masters_declared = self.declared(declared_masters)
        self.collect(specs)
        lock, changed = self.assign_ids(lock, frozen)
        builders = {"Global": self.build_global, "Keyword": self.build_keyword, "Faction": self.build_faction,
                    "Message": self.build_message, "Npc": self.build_npc, "TerminalMenu": self.build_terminal_menu,
                    "Terminal": self.build_terminal, "LeveledNpc": self.build_leveled_npc, "Outfit": self.build_outfit,
                    "Cell": self.build_cell, "ActorValue": self.build_actor_value, "Book": self.build_book,
                    "Weapon": self.build_item("Weapon"), "Ingestible": self.build_item("Ingestible"),
                    "Copy": self.build_copy}
        out = []
        for r in self.records:
            w, s, kind = r["where"], r["spec"], r["kind"]
            edid = self.edid(w, s.get("editorId"))
            if edid is None or "formId" not in r:
                continue
            if kind == "Quest":
                body = self.build_quest(w, s, r["formId"])
            elif kind == "DialogTopic":
                body = self.build_topic(w, s, r["parent"])
            elif kind == "Scene":
                body = self.build_scene(w, s, r["parent"])
            elif kind == "DialogResponses":
                body = self.build_info(w, s, r["parent"])
            elif kind in CELL_REF_KINDS:
                body = self.build_placed(w, s, r["parent"], kind)
            else:
                body = builders[kind](w, s)
            rec = {"kind": kind, "editorId": edid, "formId": r["formId"], **body}
            expected = self.schema["fields"]["kinds"][kind]["fields"]
            assert sorted(k for k in rec if k != "kind") == sorted(expected), (kind, sorted(rec), expected)
            out.append(rec)
        self.check_alias_properties()
        masters_used = set(masters_declared)
        out = [self.resolve(rec, masters_used) for rec in out]
        self.fragment_sources = [self.resolve(f, masters_used) for f in self.fragment_sources]
        self.check_copies(out)
        if self.errors:
            raise PlanError(self.errors)
        order = list(self.allowed_masters)
        out.sort(key=lambda r: r["formId"])
        plan = {
            "format": PLAN_FORMAT,
            "plugin": self.plugin,
            "esm": self.cfg["esm"],
            "author": self.cfg.get("author", ""),
            "mutagen": self.cfg["mutagen"],
            "masters": [m for m in order if m in masters_used],
            "masterStyles": {m: self.allowed_masters[m] for m in order},
            "records": out,
            "fragmentSources": sorted(self.fragment_sources, key=lambda f: f["script"]),
        }
        return plan, lock, changed


def dumps(obj):
    """Canonical JSON text (stable bytes, LF, trailing newline)."""
    return json.dumps(obj, indent=1, ensure_ascii=False, sort_keys=False) + "\n"


REPO_ROOT = Path(__file__).resolve().parent.parent.parent.parent


def is_config_spec_dir(spec_dir, config):
    """True when spec_dir is the config's own specDir (the plugin the config builds), where FormID blocks are required."""
    own = Path(config.get("specDir", ""))
    own = own if own.is_absolute() else REPO_ROOT / own
    try:
        return Path(spec_dir).resolve() == own.resolve()
    except OSError:
        return False


def make_plan(spec_dir, config, lock_path=None, frozen=False):
    declared, file_blocks = [], {}
    specs = load_specs(spec_dir, declared, file_blocks)
    lock = load_json(lock_path) if lock_path and Path(lock_path).exists() else None
    if frozen and lock is None:
        raise PlanError([f"E_LOCK_CHANGED: lock: --frozen needs an existing lock file ({lock_path})"])
    require = bool(config.get("blocks")) and is_config_spec_dir(spec_dir, config)
    return Planner(config).plan(specs, lock, frozen, declared, file_blocks, require)
