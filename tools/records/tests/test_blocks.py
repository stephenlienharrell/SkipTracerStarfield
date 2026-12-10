"""FormID blocks per work package (MASTER-PLAN section 1.1 rule 4, section 2.2, PE-1; WP-005 planner change)."""
import json
import unittest

from _helpers import config, tmpdir
from recordslib import planner


def spec(d, name, records, block=None):
    doc = {"records": records}
    if block is not None:
        doc["block"] = block
    p = d / name
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(doc), encoding="utf-8")
    return p


def glob(e, v=0):
    return {"kind": "Global", "editorId": e, "value": v}


BLOCKS = {"WP-005": {"first": "000800", "last": "0009FF"}, "WP-006": {"first": "000A00", "last": "000A02"}}


class Blocks(unittest.TestCase):
    def setUp(self):
        self.d = tmpdir()
        self.specs = self.d / "specs"
        self.specs.mkdir()
        self.cfg = config(specDir=str(self.specs), blocks=BLOCKS)

    def plan(self, lock=None, frozen=False, cfg=None, specs=None):
        lp = self.d / "lock.json"
        if lock is not None:
            lp.write_text(json.dumps(lock), encoding="utf-8")
        elif lp.exists():
            lp.unlink()
        return planner.make_plan(specs or self.specs, cfg or self.cfg, lp, frozen)

    def codes(self, **kw):
        try:
            self.plan(**kw)
        except planner.PlanError as e:
            return e.codes(), e.errors
        return [], []

    def test_ids_come_from_each_files_block(self):
        spec(self.specs, "core.yaml", [glob("SkTr_A"), glob("SkTr_B")], "WP-005")
        spec(self.specs, "test.yaml", [glob("SkTr_C")], "WP-006")
        plan, lock, _ = self.plan()
        ids = {r["editorId"]: r["formId"] for r in plan["records"]}
        self.assertEqual(ids, {"SkTr_A": "000800", "SkTr_B": "000801", "SkTr_C": "000A00"})

    def test_two_branches_merge_without_collision(self):
        # branch 1 adds WP-005 records, branch 2 (same base, empty lock) adds WP-006 records; the union is collision-free
        spec(self.specs, "core.yaml", [glob("SkTr_A")], "WP-005")
        _, lock1, _ = self.plan()
        other = self.d / "other"
        spec(other, "test.yaml", [glob("SkTr_C")], "WP-006")
        _, lock2, _ = planner.make_plan(other, config(specDir=str(other), blocks=BLOCKS), None)
        merged = {**lock1["ids"], **lock2["ids"]}
        fids = [v["formId"] for v in merged.values()]
        self.assertEqual(len(fids), len(set(fids)))
        spec(self.specs, "test.yaml", [glob("SkTr_C")], "WP-006")
        plan, _, changed = self.plan(lock={"format": planner.LOCK_FORMAT, "plugin": self.cfg["plugin"], "ids": merged, "retired": {}}, frozen=True)
        self.assertFalse(changed)
        self.assertEqual(len(plan["records"]), 2)

    def test_file_without_block_is_refused_in_the_plugin_spec_dir(self):
        spec(self.specs, "core.yaml", [glob("SkTr_A")])
        codes, errors = self.codes()
        self.assertEqual(codes, ["E_BLOCK"])
        self.assertIn("names no FormID block", errors[0])

    def test_other_spec_dirs_keep_the_plain_rule(self):
        other = self.d / "examples"
        spec(other, "x.yaml", [glob("SkTr_A")])
        plan, _, _ = planner.make_plan(other, self.cfg, None)
        self.assertEqual(plan["records"][0]["formId"], "000800")

    def test_unknown_block(self):
        spec(self.specs, "core.yaml", [glob("SkTr_A")], "WP-999")
        self.assertEqual(self.codes()[0], ["E_BLOCK"])

    def test_locked_id_outside_the_block(self):
        spec(self.specs, "test.yaml", [glob("SkTr_C")], "WP-006")
        lock = {"format": planner.LOCK_FORMAT, "plugin": self.cfg["plugin"], "ids": {"SkTr_C": {"formId": "000801", "kind": "Global"}}, "retired": {}}
        codes, errors = self.codes(lock=lock)
        self.assertEqual(codes, ["E_BLOCK"])
        self.assertIn("outside block WP-006", errors[0])

    def test_full_block(self):
        spec(self.specs, "test.yaml", [glob(f"SkTr_C{i}") for i in range(4)], "WP-006")
        self.assertEqual(self.codes()[0], ["E_RANGE"])

    def test_retired_ids_in_a_block_are_never_reused(self):
        spec(self.specs, "core.yaml", [glob("SkTr_A"), glob("SkTr_B")], "WP-005")
        _, lock, _ = self.plan()
        spec(self.specs, "core.yaml", [glob("SkTr_A"), glob("SkTr_D")], "WP-005")
        plan, lock2, _ = self.plan(lock=lock)
        ids = {r["editorId"]: r["formId"] for r in plan["records"]}
        self.assertEqual(ids["SkTr_D"], "000802")
        self.assertEqual(lock2["retired"]["SkTr_B"]["formId"], "000801")

    def test_overlapping_or_outside_blocks_in_the_config(self):
        spec(self.specs, "core.yaml", [glob("SkTr_A")], "WP-005")
        bad = config(specDir=str(self.specs), blocks={"WP-005": {"first": "000800", "last": "0009FF"}, "WP-006": {"first": "0009F0", "last": "000A10"}})
        self.assertIn("E_BLOCK", self.codes(cfg=bad)[0])
        out = config(specDir=str(self.specs), blocks={"WP-005": {"first": "000700", "last": "0009FF"}})
        self.assertIn("E_BLOCK", self.codes(cfg=out)[0])

    def test_block_must_be_a_name(self):
        spec(self.specs, "core.yaml", [glob("SkTr_A")], 5)
        self.assertEqual(self.codes()[0], ["E_PARSE"])

    def test_the_real_plugin_specs_use_only_their_blocks(self):
        # WP-006 edit (2026-12-10): WP-006 added its block; every real record sits in one of the allocated blocks.
        cfg = planner.load_config()
        self.assertEqual(cfg["blocks"]["WP-005"]["first"], "000800")
        self.assertEqual(cfg["blocks"]["WP-005"]["last"], "0009FF")
        self.assertEqual(cfg["blocks"]["WP-006"]["first"], "000A00")
        self.assertEqual(cfg["blocks"]["WP-006"]["last"], "000AFF")
        ranges = [(int(b["first"], 16), int(b["last"], 16)) for b in cfg["blocks"].values()]
        lock = planner.load_json(planner.REPO_ROOT / cfg["lockFile"])
        plan, _, changed = planner.make_plan(planner.REPO_ROOT / cfg["specDir"], cfg, planner.REPO_ROOT / cfg["lockFile"], True)
        self.assertFalse(changed)
        for r in plan["records"]:
            fid = int(r["formId"], 16)
            self.assertTrue(any(lo <= fid <= hi for lo, hi in ranges), r["editorId"])
        self.assertEqual(set(lock["ids"]), {r["editorId"] for r in plan["records"]})

if __name__ == "__main__":
    unittest.main()
