"""Regenerate the WP-141 leaf 141.3 gate fixtures under tests/gates/WP-141/records/fixtures/ from tools/records/examples.

usage: python tools/records/tests/make_fixtures.py [--check]
--check compares instead of writing (test_fixtures.py runs it so committed fixtures never drift from the code).
Fixtures written: verify/plan.json (examples without the copyFrom NPC, which needs game data), verify/dump-good.json
(the same records in the C# dumper's shape), verify/dump-missing-vmad-prop.json (control: one quest script property
lost), plan-no-faction.json (control for the coverage gate), fields-extra.json (control for the parity gate).
"""
import copy
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _helpers import EXAMPLES, FIXTURES, config  # noqa: E402
from recordslib import planner  # noqa: E402


def build():
    plan, _, _ = planner.make_plan(EXAMPLES, config(), None)
    plan = copy.deepcopy(plan)
    plan["records"] = [r for r in plan["records"] if not r.get("copyFrom")]
    dump = {"format": "sktr-records-dump/1", "plugin": plan["plugin"], "headerFlags": "0", "author": plan["author"],
            "masters": plan["masters"], "records": copy.deepcopy(plan["records"])}
    lost = copy.deepcopy(dump)
    quest = next(r for r in lost["records"] if r["kind"] == "Quest" and r["scripts"] and r["scripts"][0]["properties"])
    quest["scripts"][0]["properties"].pop()
    no_faction = copy.deepcopy(plan)
    no_faction["records"] = [r for r in no_faction["records"] if r["kind"] != "Faction"]
    fields = planner.load_json(planner.SCHEMA_DIR / "fields.json")
    fields["kinds"]["Quest"]["fields"].append("sktrNotAWriterField")
    return {
        "verify/plan.json": plan,
        "verify/dump-good.json": dump,
        "verify/dump-missing-vmad-prop.json": lost,
        "plan-no-faction.json": no_faction,
        "fields-extra.json": fields,
    }


def main():
    check = "--check" in sys.argv
    stale = []
    for rel, obj in build().items():
        p = FIXTURES / rel
        text = planner.dumps(obj)
        if check:
            if not p.is_file() or p.read_text(encoding="utf-8") != text:
                stale.append(rel)
        else:
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(text, encoding="utf-8", newline="\n")
    if stale:
        print("STALE " + " ".join(stale))
        return 1
    print("FIXTURES " + ("CURRENT" if check else "WRITTEN"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
