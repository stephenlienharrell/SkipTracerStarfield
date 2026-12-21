"""Plan the WP-006 generator fixture (cells-spec.json) into plan.json for SkTrRecords.Tests/CellTests.cs.

usage: python tests/gates/WP-006/fixtures/generator/make_plan.py [--check]
--check compares instead of writing (tools/gates/wp-006/check-generator.mjs runs it, so the committed plan never
drifts from the planner). Plans with a fresh lock (FormIDs from 000800, as the C# tests need no block).
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[4]
sys.path.insert(0, str(REPO / "tools" / "records"))
from recordslib import planner  # noqa: E402


def build():
    doc = json.loads((HERE / "cells-spec.json").read_text(encoding="utf-8"))
    specs = [(f"cells-spec.json#{i}", r) for i, r in enumerate(doc["records"])]
    cfg = planner.load_config()
    plan, _, _ = planner.Planner(cfg).plan(specs, None, False, [("cells-spec.json", doc["masters"])])
    return planner.dumps(plan)


def main():
    text = build()
    out = HERE / "plan.json"
    if "--check" in sys.argv:
        if not out.is_file() or out.read_text(encoding="utf-8") != text:
            print("STALE tests/gates/WP-006/fixtures/generator/plan.json (run make_plan.py)")
            return 1
        print("GENERATOR FIXTURE CURRENT")
        return 0
    out.write_text(text, encoding="utf-8", newline="\n")
    print("GENERATOR FIXTURE WRITTEN")
    return 0


if __name__ == "__main__":
    sys.exit(main())
