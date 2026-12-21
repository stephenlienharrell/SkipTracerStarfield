"""WP-012 generator extension: placed actors in our cells, aliases forced onto our own cell refs, struct-array script
properties, custom actor values and copied slates (planner side; the C# side is SkTrRecords.Tests/Wp012GeneratorTests.cs)."""
import unittest

from _helpers import codes_of, plan_specs

NPC = {"kind": "Npc", "editorId": "SkTr_W_Npc", "race": "000002:Starfield.esm", "template": "000001:Starfield.esm"}


def cell(*refs):
    return {"kind": "Cell", "editorId": "SkTr_W_Cell", "refs": list(refs)}


def quest_with_property(prop):
    return {"kind": "Quest", "editorId": "SkTr_W_Q", "scripts": [{"name": "SkTr_W", "properties": [prop]}]}


def rows(*structs):
    return {"name": "Rows", "type": "struct[]", "value": list(structs)}


def member(name, type_, value):
    return {"name": name, "type": type_, "value": value}


class PlacedNpc(unittest.TestCase):
    def test_placed_actor_in_our_cell_is_planned_with_flags(self):
        plan, _, _ = plan_specs([NPC, cell({"kind": "PlacedNpc", "editorId": "SkTr_W_A", "base": "SkTr_W_Npc",
                                            "persistent": True, "initiallyDisabled": True})])
        a = next(r for r in plan["records"] if r["editorId"] == "SkTr_W_A")
        self.assertEqual(a["kind"], "PlacedNpc")
        self.assertEqual(a["flags"], ["InitiallyDisabled", "Persistent"])
        self.assertTrue(a["base"].endswith(":SkipTracer.esp"))

    def test_vanilla_npc_base_is_allowed(self):
        self.assertEqual(codes_of([cell({"kind": "PlacedNpc", "editorId": "SkTr_W_A", "base": "000001:Starfield.esm"})]), [])

    def test_placed_actor_base_must_be_an_npc(self):
        self.assertIn("E_REF_KIND", codes_of([{"kind": "Keyword", "editorId": "SkTr_W_K"},
                                              cell({"kind": "PlacedNpc", "editorId": "SkTr_W_A", "base": "SkTr_W_K"})]))

    def test_top_level_placed_actor_is_refused(self):
        self.assertIn("E_PLACED_REF", codes_of([{"kind": "PlacedNpc", "editorId": "SkTr_W_A", "base": "000001:Starfield.esm"}]))

    def test_placed_object_may_stand_on_our_book(self):
        book = {"kind": "Book", "editorId": "SkTr_W_B", "text": "x", "copyFrom": "1CCFB0:Starfield.esm"}
        self.assertEqual(codes_of([book, cell({"editorId": "SkTr_W_S", "base": "SkTr_W_B", "persistent": True})]), [])

    def test_placed_object_may_not_stand_on_our_npc(self):
        self.assertIn("E_REF_KIND", codes_of([NPC, cell({"editorId": "SkTr_W_S", "base": "SkTr_W_Npc"})]))

    def test_unknown_ref_kind_is_refused(self):
        self.assertIn("E_KIND", codes_of([cell({"kind": "Door", "editorId": "SkTr_W_A", "base": "000001:Starfield.esm"})]))


class ForcedReference(unittest.TestCase):
    def test_alias_forced_onto_our_placed_actor(self):
        plan, _, _ = plan_specs([NPC, cell({"kind": "PlacedNpc", "editorId": "SkTr_W_A", "base": "SkTr_W_Npc"}),
                                 {"kind": "Quest", "editorId": "SkTr_W_Q",
                                  "aliases": [{"id": 0, "name": "P", "forcedReference": "SkTr_W_A"}]}])
        q = next(r for r in plan["records"] if r["kind"] == "Quest")
        a = next(r for r in plan["records"] if r["editorId"] == "SkTr_W_A")
        self.assertEqual(q["aliases"][0]["forcedReference"], f"{a['formId']}:SkipTracer.esp")

    def test_alias_forced_onto_a_vanilla_ref_still_works(self):
        self.assertEqual(codes_of([{"kind": "Quest", "editorId": "SkTr_W_Q",
                                    "aliases": [{"id": 0, "name": "P", "forcedReference": "012345:Starfield.esm"}]}]), [])


class StructArray(unittest.TestCase):
    def test_struct_array_is_planned_in_order(self):
        plan, _, _ = plan_specs([quest_with_property(rows([member("I", "int", 1), member("S", "string", "a")],
                                                          [member("I", "int", 2), member("S", "string", "b")]))])
        prop = plan["records"][0]["scripts"][0]["properties"][0]
        self.assertEqual(prop["type"], "struct[]")
        self.assertEqual([[m["value"] for m in st] for st in prop["value"]], [[1, "a"], [2, "b"]])

    def test_member_types_are_scalars(self):
        self.assertIn("E_ENUM", codes_of([quest_with_property(rows([member("L", "struct[]", [])]))]))

    def test_every_struct_has_the_same_shape(self):
        self.assertIn("E_STRUCT_SHAPE", codes_of([quest_with_property(rows([member("I", "int", 1)], [member("J", "int", 1)]))]))
        self.assertIn("E_STRUCT_SHAPE", codes_of([quest_with_property(rows([member("I", "int", 1)], [member("I", "float", 1.0)]))]))

    def test_empty_and_oversized_arrays_are_refused(self):
        self.assertIn("E_TYPE", codes_of([quest_with_property(rows())]))
        self.assertIn("E_RANGE", codes_of([quest_with_property(rows(*[[member("I", "int", i)] for i in range(129)]))]))

    def test_object_member_resolves_our_editor_id(self):
        plan, _, _ = plan_specs([{"kind": "Keyword", "editorId": "SkTr_W_K"},
                                 quest_with_property(rows([member("K", "object", "SkTr_W_K")]))])
        q = next(r for r in plan["records"] if r["kind"] == "Quest")
        self.assertTrue(q["scripts"][0]["properties"][0]["value"][0][0]["value"].endswith(":SkipTracer.esp"))


class ActorValueAndBook(unittest.TestCase):
    def test_actor_value_new_or_copied(self):
        self.assertEqual(codes_of([{"kind": "ActorValue", "editorId": "SkTr_W_AV", "name": "x"},
                                   {"kind": "ActorValue", "editorId": "SkTr_W_AV2", "copyFrom": "1F3C3A:Starfield.esm"}]), [])

    def test_copy_from_names_a_vanilla_form_key(self):
        self.assertIn("E_TYPE", codes_of([{"kind": "ActorValue", "editorId": "SkTr_W_AV", "copyFrom": "SkTr_W_Other"}]))

    def test_book_needs_copy_from(self):
        self.assertIn("E_REQUIRED", codes_of([{"kind": "Book", "editorId": "SkTr_W_B", "name": "x", "text": "y"}]))
        self.assertEqual(codes_of([{"kind": "Book", "editorId": "SkTr_W_B", "text": "<Alias=T>", "copyFrom": "000456:Starfield.esm"}]), [])

    def test_book_model_is_not_written(self):
        self.assertIn("E_UNSUPPORTED", codes_of([{"kind": "Book", "editorId": "SkTr_W_B", "copyFrom": "000456:Starfield.esm",
                                                   "model": "x.nif"}]))


if __name__ == "__main__":
    unittest.main()
