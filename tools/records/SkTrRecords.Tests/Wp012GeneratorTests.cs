// WP-012 generator extension: placed actors (ACHR) in our cells, a quest alias forced onto one of our own cell refs,
// struct-array script properties, custom actor values (AVIF) and slates (BOOK) copied from a vanilla record.
// Fixture plan: tests/gates/WP-012/fixtures/generator/plan.json (planned from its spec by the Python planner; the cloud
// gate tools/gates/wp-012/check-generator.mjs keeps it current). The copy paths use in-memory "vanilla" records, so
// no game files are needed.
using System.Text;
using System.Text.Json.Nodes;
using Mutagen.Bethesda;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Starfield;
using Xunit;

namespace SkTrRecords.Tests;

[Collection(MutagenStaticState.Name)]
public class Wp012GeneratorTests
{
    static JsonObject FixturePlan() =>
        Plan.Load(Path.Combine(RoundTripTests.RepoRoot(), "tests", "gates", "WP-012", "fixtures", "generator", "plan.json"));

    static JsonObject Rec(JsonObject plan, string edid) =>
        plan["records"]!.AsArray().Select(r => r!.AsObject()).First(r => r["editorId"]?.GetValue<string>() == edid);

    static FormKey Own(JsonObject plan, string edid) =>
        new(ModKey.FromFileName(plan["plugin"]!.GetValue<string>()), Convert.ToUInt32(Rec(plan, edid)["formId"]!.GetValue<string>(), 16));

    [Fact]
    public void FixtureRoundTripsAndDumpEqualsPlan()
    {
        var plan = FixturePlan();
        var path = RoundTripTests.WritePlan(plan, "SkTr_Fixture012.esp");
        var dump = RoundTripTests.DumpOf(path, plan);
        Assert.Empty(RoundTripTests.Diff(plan, dump));
    }

    [Fact]
    public void PlacedActorIsAnAchrInItsCellWithFlagsAndBase()
    {
        var plan = FixturePlan();
        var path = RoundTripTests.WritePlan(plan, "SkTr_Fixture012.esp");
        var bytes = File.ReadAllBytes(path);
        Assert.Contains("ACHR", Encoding.ASCII.GetString(bytes));
        using var mod = Io.Read(path, plan, null);
        var cell = mod.Cells.Records.SelectMany(b => b.SubBlocks).SelectMany(sb => sb.Cells).Single();
        var achrs = Reflect.GetEnumerable(cell, "Persistent").Concat(cell.Temporary.Cast<object?>()).OfType<IPlacedNpcGetter>().ToList();
        Assert.Equal(2, achrs.Count);
        var a = achrs.Single(x => x.EditorID == "SkTr_F012_ActA");
        Assert.Equal(Own(plan, "SkTr_F012_Npc"), a.Base.FormKey);
        Assert.NotEqual(0, a.MajorRecordFlagsRaw & CellWriter.FlagPersistent);
        Assert.NotEqual(0, a.MajorRecordFlagsRaw & CellWriter.FlagInitiallyDisabled);
        Assert.Equal(100f, a.Position.X, 3);
        Assert.Equal(90.0, CellWriter.Deg(a.Rotation.Z), 3);
        var b = achrs.Single(x => x.EditorID == "SkTr_F012_ActB");
        Assert.Equal(FormKey.Factory("000001:Starfield.esm"), b.Base.FormKey);
        Assert.Equal(0, b.MajorRecordFlagsRaw & CellWriter.FlagInitiallyDisabled);
    }

    [Fact]
    public void ForcedAliasPointsAtOurOwnPlacedActorInTheVanillaLayout()
    {
        var plan = FixturePlan();
        var path = RoundTripTests.WritePlan(plan, "SkTr_Fixture012.esp");
        using var mod = Io.Read(path, plan, null);
        var q = mod.Quests.Single(x => x.EditorID == "SkTr_F012_Q");
        var a0 = Assert.IsAssignableFrom<IQuestReferenceAliasGetter>(q.Aliases!.OfType<IQuestReferenceAliasGetter>().Single(x => x.ID == 0));
        Assert.Equal(Own(plan, "SkTr_F012_ActA"), a0.ForcedReference.FormKey);
        Assert.Equal("vanilla", AliasLayout.Of(a0));
        var a1 = Assert.IsAssignableFrom<IQuestReferenceAliasGetter>(q.Aliases!.OfType<IQuestReferenceAliasGetter>().Single(x => x.ID == 1));
        Assert.Equal(Own(plan, "SkTr_F012_Marker"), a1.ForcedReference.FormKey);
    }

    [Fact]
    public void StructArrayPropertyHoldsEveryStructAndMemberInOrder()
    {
        var plan = FixturePlan();
        var path = RoundTripTests.WritePlan(plan, "SkTr_Fixture012.esp");
        using var mod = Io.Read(path, plan, null);
        var q = mod.Quests.Single(x => x.EditorID == "SkTr_F012_Q");
        var rows = Assert.IsAssignableFrom<IScriptStructListPropertyGetter>(q.VirtualMachineAdapter!.Scripts.Single().Properties.Single(p => p.Name == "Rows"));
        Assert.Equal(2, rows.Structs.Count);
        foreach (var st in rows.Structs)
            Assert.Equal(new[] { "Index", "Label", "Weight", "Flag", "Who" }, st.Members.Select(m => m.Name).ToArray());
        Assert.Equal(1, Assert.IsAssignableFrom<IScriptIntPropertyGetter>(rows.Structs[1].Members[0]).Data);
        Assert.Equal("second", Assert.IsAssignableFrom<IScriptStringPropertyGetter>(rows.Structs[1].Members[1]).Data);
        Assert.Equal(Own(plan, "SkTr_F012_ActA"), Assert.IsAssignableFrom<IScriptObjectPropertyGetter>(rows.Structs[0].Members[4]).Object.FormKey);
    }

    static JsonObject CopyPlan() => JsonNode.Parse("""
        {"format": "sktr-records-plan/1", "plugin": "SkTr_Copy012.esp", "esm": "SkTr_Copy012.esm", "author": "t", "mutagen": "0.54.4",
         "masters": ["Starfield.esm"], "masterStyles": {"Starfield.esm": "Full"}, "fragmentSources": [],
         "records": [
          {"kind": "ActorValue", "editorId": "SkTr_C012_AV", "formId": "000800", "name": "SkTr copied value", "copyFrom": "000123:Starfield.esm"},
          {"kind": "ActorValue", "editorId": "SkTr_C012_AVKeep", "formId": "000801", "name": null, "copyFrom": "000123:Starfield.esm"},
          {"kind": "Book", "editorId": "SkTr_C012_Slate", "formId": "000802", "name": "Contract: <Alias=Target>", "text": "Owed: <Token.Name=Target>", "copyFrom": "000456:Starfield.esm"}
         ]}
        """)!.AsObject();

    static ActorValueInformation VanillaAv()
    {
        var av = new ActorValueInformation(FormKey.Factory("000123:Starfield.esm"), StarfieldRelease.Starfield) { EditorID = "VanillaAV", Name = "Vanilla AV" };
        av.VirtualMachineAdapter = new VirtualMachineAdapter();
        av.VirtualMachineAdapter.Scripts.Add(new ScriptEntry { Name = "VanillaScript" });
        return av;
    }

    static Book VanillaSlate()
    {
        var b = new Book(FormKey.Factory("000456:Starfield.esm"), StarfieldRelease.Starfield)
        {
            EditorID = "VanillaSlate", Name = "Vanilla Slate", Text = "vanilla text", Model = new Model { File = "Items/Slate/Slate01.nif" },
        };
        b.VirtualMachineAdapter = new VirtualMachineAdapter();
        b.VirtualMachineAdapter.Scripts.Add(new ScriptEntry { Name = "VanillaScript" });
        return b;
    }

    [Fact]
    public void CopiedActorValueAndSlateKeepTheSourceTakeOurFieldsAndDropScripts()
    {
        var plan = CopyPlan();
        var av = VanillaAv();
        var slate = VanillaSlate();
        var mod = RecordWriter.Build(plan, avSource: fk => fk == av.FormKey ? av : null, bookSource: fk => fk == slate.FormKey ? slate : null);
        var a = mod.ActorValueInformation.Single(x => x.EditorID == "SkTr_C012_AV");
        Assert.Equal(0x800u, a.FormKey.ID);
        Assert.Equal("SkTr copied value", a.Name?.String);
        Assert.Null(a.VirtualMachineAdapter);
        Assert.Equal("Vanilla AV", mod.ActorValueInformation.Single(x => x.EditorID == "SkTr_C012_AVKeep").Name?.String);
        var b = mod.Books.Single();
        Assert.Equal("Contract: <Alias=Target>", b.Name?.String);
        Assert.Equal("Owed: <Token.Name=Target>", b.Text?.String);
        Assert.EndsWith("Items/Slate/Slate01.nif", b.Model!.File.ToString().Replace('\\', '/')); // Mutagen shows the path under Meshes/
        Assert.Null(b.VirtualMachineAdapter);
        Assert.Equal("Vanilla Slate", slate.Name?.String); // the source is not changed
        var path = RoundTripTests.Temp("SkTr_Copy012.esp");
        Io.Write(mod, plan, path, null);
        // A null field of a copied record keeps the source's value; verify.py skips it (skip_null), this strict diff
        // names it, and nothing else differs.
        var diff = RoundTripTests.Diff(plan, RoundTripTests.DumpOf(path, plan));
        Assert.Equal(new[] { "SkTr_C012_AVKeep.name: want null, got \"Vanilla AV\"" }, diff.ToArray());
    }

    [Fact]
    public void CopyWithoutGameDataFailsWithENoData()
    {
        var e = Assert.Throws<InvalidDataException>(() => RecordWriter.Build(CopyPlan()));
        Assert.StartsWith("E_NO_DATA", e.Message);
    }
}
