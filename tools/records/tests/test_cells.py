"""Cells, placed references, terminal copies and the navmesh carry-over (WP-006 generator extension)."""
import json
import sys
import unittest

from _helpers import RECORDS, codes_of, config, plan_specs, tmpdir
from recordslib import planner, verify

sys.path.insert(0, str(RECORDS))
import sktr_records  # noqa: E402

MENU = {"kind": "TerminalMenu", "editorId": "SkTr_C_Menu", "items": [{"id": 1, "text": "Dump"}]}
TERM = {"kind": "Terminal", "editorId": "SkTr_C_Term", "name": "Debug Terminal", "menu": "SkTr_C_Menu",
        "copyFrom": "01ABCD:Starfield.esm"}


def cell(refs, **extra):
    c = {"kind": "Cell", "editorId": "SkTr_C_Cell", "name": "Test", "navmesh": True, "refs": refs}
    c.update(extra)
    return c


def ref(edid, base="00003B:Starfield.esm", **kw):
    r = {"editorId": edid, "base": base}
    r.update(kw)
    return r


class Cells(unittest.TestCase):
    def test_cell_and_refs_plan(self):
        recs = [MENU, TERM, cell([ref("SkTr_C_Coc", "000032:Starfield.esm", persistent=True),
                                  ref("SkTr_C_TermRef", "SkTr_C_Term", position=[100, -50.5, 0], rotation=[0, 0, 90]),
                                  ref("SkTr_C_Off", initiallyDisabled=True, persistent=True, scale=2)])]
        plan, lock, _ = plan_specs(recs)
        by = {r["editorId"]: r for r in plan["records"]}
        c = by["SkTr_C_Cell"]
        self.assertEqual((c["kind"], c["name"], c["navmesh"], c["lightingTemplate"]), ("Cell", "Test", True, None))
        cell_key = f"{c['formId']}:{plan['plugin']}"
        coc, tr, off = by["SkTr_C_Coc"], by["SkTr_C_TermRef"], by["SkTr_C_Off"]
        for r in (coc, tr, off):
            self.assertEqual(r["kind"], "PlacedObject")
            self.assertEqual(r["cell"], cell_key)
            self.assertEqual(lock["ids"][r["editorId"]]["kind"], "PlacedObject")
        self.assertEqual(coc["base"], "000032:Starfield.esm")
        self.assertEqual(coc["flags"], ["Persistent"])
        self.assertEqual(tr["base"], f"{by['SkTr_C_Term']['formId']}:{plan['plugin']}")
        self.assertEqual((tr["position"], tr["rotation"], tr["scale"], tr["flags"]), ([100.0, -50.5, 0.0], [0.0, 0.0, 90.0], 1.0, []))
        self.assertEqual((off["flags"], off["scale"]), (["InitiallyDisabled", "Persistent"], 2.0))
        self.assertEqual(by["SkTr_C_Term"]["copyFrom"], "01ABCD:Starfield.esm")
        self.assertIn("Starfield.esm", plan["masters"])
        # every planned field is a fields.json field
        kinds = planner.load_schema()["fields"]["kinds"]
        for r in plan["records"]:
            self.assertEqual(sorted(k for k in r if k != "kind"), sorted(kinds[r["kind"]]["fields"]), r["kind"])

    def test_top_level_placed_refs_rejected(self):
        for kind in ("PlacedObject", "PlacedNpc", "Worldspace", "ExteriorCell"):
            self.assertIn("E_PLACED_REF", codes_of([{"kind": kind, "editorId": "SkTr_C_X"}]), kind)

    def test_ref_base_must_be_vanilla_or_our_terminal(self):
        recs = [{"kind": "Keyword", "editorId": "SkTr_C_K"}, cell([ref("SkTr_C_R", "SkTr_C_K")])]
        self.assertIn("E_REF_KIND", codes_of(recs))
        self.assertIn("E_REQUIRED", codes_of([cell([{"editorId": "SkTr_C_R"}])]))

    def test_cell_fields_checked(self):
        self.assertIn("E_UNSUPPORTED", codes_of([cell([], worldspace="000001:Starfield.esm")]))
        self.assertIn("E_UNSUPPORTED", codes_of([cell([ref("SkTr_C_R", teleport={"door": "x"})])]))
        self.assertIn("E_UNKNOWN_FIELD", codes_of([cell([ref("SkTr_C_R", colour=1)])]))
        self.assertIn("E_RANGE", codes_of([cell([ref("SkTr_C_R", rotation=[0, 0, 400])])]))
        self.assertIn("E_RANGE", codes_of([cell([ref("SkTr_C_R", scale=0)])]))
        self.assertIn("E_TYPE", codes_of([cell([ref("SkTr_C_R", position=[1, 2])])]))
        self.assertIn("E_TYPE", codes_of([cell("not a list")]))
        self.assertIn("E_RANGE", codes_of([cell([ref(f"SkTr_C_R{i}") for i in range(planner.MAX_CELL_REFS + 1)])]))
        self.assertIn("E_PREFIX", codes_of([cell([ref("Bad_Ref")])]))

    def test_terminal_copy_from_must_be_vanilla_formkey(self):
        bad = dict(TERM, copyFrom="SkTr_C_Term2")
        self.assertIn("E_TYPE", codes_of([MENU, bad, dict(TERM, editorId="SkTr_C_Term2", copyFrom=None)]))
        self.assertEqual(codes_of([MENU, dict(TERM, copyFrom=None)]), [])

    def test_refs_keep_formids_when_a_ref_is_added(self):
        p1, lock, _ = plan_specs([cell([ref("SkTr_C_A"), ref("SkTr_C_B")])])
        p2, _, _ = plan_specs([cell([ref("SkTr_C_A"), ref("SkTr_C_New"), ref("SkTr_C_B")])], lock=lock)
        f = lambda p: {r["editorId"]: r["formId"] for r in p["records"]}  # noqa: E731
        for e in ("SkTr_C_Cell", "SkTr_C_A", "SkTr_C_B"):
            self.assertEqual(f(p1)[e], f(p2)[e])

    def test_verify_ignores_navmesh_and_compares_refs(self):
        plan, _, _ = plan_specs([cell([ref("SkTr_C_A", rotation=[0, 0, 90])])])
        dump = {"masters": plan["masters"], "records": json.loads(json.dumps(plan["records"]))}
        for r in dump["records"]:
            if r["kind"] == "Cell":
                r["navmesh"] = False  # no navmesh carried yet: not a diff (verifyFalse)
            if r["kind"] == "PlacedObject":
                r["rotation"] = [0.0, 0.0, 90.0000025]  # float32 radians back to degrees
        self.assertEqual(verify.verify(plan, dump), [])
        for r in dump["records"]:
            if r["kind"] == "PlacedObject":
                r["position"] = [1.0, 0.0, 0.0]
        self.assertTrue(any(c == "E_VALUE_DIFF" for c, *_ in verify.verify(plan, dump)))


class NavmeshLock(unittest.TestCase):
    BLOCKS = {"WP-005": {"first": "000800", "last": "0009FF"}, "WP-006": {"first": "000A00", "last": "000AFF"}}

    def test_next_free_skips_ids_retired_and_reserved(self):
        lock = {"ids": {"SkTr_A": {"formId": "000A00", "kind": "Global"}},
                "retired": {"SkTr_B": {"formId": "000A01", "kind": "Global"}},
                "reserved": {"000A02": "NavigationMesh of SkTr_C_Cell"}}
        p = planner.Planner(config(blocks=self.BLOCKS))
        self.assertEqual(p.next_free(lock, "WP-006"), (0xA03, 0xA00, 0xAFF))
        self.assertEqual(p.next_free({}, "WP-006")[0], 0xA00)
        with self.assertRaises(planner.PlanError):
            p.next_free(lock, "WP-999")

    def test_reserved_ids_never_planned(self):
        d = tmpdir()
        (d / "specs").mkdir()
        (d / "specs" / "a.json").write_text(json.dumps({"block": "WP-006", "records": [{"kind": "Global", "editorId": "SkTr_N_G"}]}))
        lock = {"format": planner.LOCK_FORMAT, "plugin": "SkipTracer.esp", "ids": {}, "retired": {},
                "reserved": {"000A00": "NavigationMesh of SkTr_C_Cell"}}
        (d / "lock.json").write_text(json.dumps(lock))
        plan, newlock, _ = planner.make_plan(d / "specs", config(blocks=self.BLOCKS, specDir=str(d / "specs")), d / "lock.json")
        self.assertEqual(plan["records"][0]["formId"], "000A01")
        self.assertEqual(newlock["reserved"], lock["reserved"])

    def test_writer_navmesh_lines_and_reserve(self):
        out = "WRITE OK x\nNAVMESH SkTr_TestCell count=2 ids=000A20,000A21\nNAVMESH SkTr_HoldingCell count=1 ids=000A22\n"
        ids = sktr_records.navmesh_ids(out)
        self.assertEqual(ids, {"000A20": "NavigationMesh of SkTr_TestCell", "000A21": "NavigationMesh of SkTr_TestCell",
                               "000A22": "NavigationMesh of SkTr_HoldingCell"})
        d = tmpdir()
        lp = d / "lock.json"
        lp.write_text(json.dumps({"format": planner.LOCK_FORMAT, "plugin": "SkipTracer.esp", "ids": {}, "retired": {}}))
        with self.assertRaises(SystemExit):
            sktr_records.reserve_navmeshes(config(), lp, ids, frozen=True)
        sktr_records.reserve_navmeshes(config(), lp, ids, frozen=False)
        self.assertEqual(json.loads(lp.read_text())["reserved"], dict(sorted(ids.items())))
        sktr_records.reserve_navmeshes(config(), lp, ids, frozen=True)  # already reserved: no change, no failure


if __name__ == "__main__":
    unittest.main()
