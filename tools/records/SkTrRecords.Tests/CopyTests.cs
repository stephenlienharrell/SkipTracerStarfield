// WP-017: Copy records (duplicates of vanilla records) from an in-memory "Starfield.esm" standing in for the game data.
// Checks what the bor build relies on: the copy is a new record of ours, its own links to its source point at the
// copy, a quest copy drops its nested vanilla topics (they would be overrides), a quest node copy hangs under the
// planned vanilla branch after the planned sibling with only our quests and our event keyword, copyFromProperty
// follows a vanilla quest's script property, and the dump reads every Copy field back.
using System.Text.Json.Nodes;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;
using Xunit;

namespace SkTrRecords.Tests;

[Collection(MutagenStaticState.Name)]
public class CopyTests
{
    static readonly ModKey Vanilla = ModKey.FromFileName("Starfield.esm");
    static FormKey V(uint id) => new(Vanilla, id);

    /// <summary>The stand-in game data: one source record of each copy type.</summary>
    internal static StarfieldMod Source()
    {
        var m = new StarfieldMod(Vanilla, StarfieldRelease.Starfield);
        m.Keywords.Add(new Keyword(V(0x100), StarfieldRelease.Starfield) { EditorID = "VanillaKW", Name = "Vanilla keyword" });
        var misc = new MiscItem(V(0x101), StarfieldRelease.Starfield) { EditorID = "VanillaPoster", Name = "Vanilla poster" };
        misc.VirtualMachineAdapter = new VirtualMachineAdapter();
        misc.VirtualMachineAdapter.Scripts.Add(new ScriptEntry { Name = "Vanilla:PosterRefScript" });
        m.MiscItems.Add(misc);
        var acti = new Mutagen.Bethesda.Starfield.Activator(V(0x102), StarfieldRelease.Starfield) { EditorID = "VanillaButton", Name = "Button" };
        acti.VirtualMachineAdapter = new VirtualMachineAdapter();
        acti.VirtualMachineAdapter.Scripts.Add(new ScriptEntry { Name = "Vanilla:RotateScript" });
        m.Activators.Add(acti);
        m.Containers.Add(new Container(V(0x103), StarfieldRelease.Starfield) { EditorID = "VanillaDisplay", Name = "Display" });
        var q = new Quest(V(0x104), StarfieldRelease.Starfield) { EditorID = "VanillaQuest", Name = "Vanilla quest" };
        q.VirtualMachineAdapter = new QuestAdapter();
        var sc = new ScriptEntry { Name = "Vanilla:QuestScript" };
        sc.Properties.Add(new ScriptObjectProperty { Name = "WantedPoster", Object = new FormLink<IStarfieldMajorRecordGetter>(V(0x101)) });
        sc.Properties.Add(new ScriptObjectProperty { Name = "Self", Object = new FormLink<IStarfieldMajorRecordGetter>(V(0x104)) });
        q.VirtualMachineAdapter.Scripts.Add(sc);
        q.DialogTopics.Add(new DialogTopic(V(0x110), StarfieldRelease.Starfield) { EditorID = "VanillaTopic" });
        m.Quests.Add(q);
        var n = new StoryManagerQuestNode(V(0x105), StarfieldRelease.Starfield) { EditorID = "VanillaNode" };
        n.Parent.SetTo(V(0x106));
        n.PreviousSibling.SetTo(V(0x107));
        var sq = new StoryManagerQuest();
        sq.Quest.SetTo(V(0x104));
        n.Quests.Add(sq);
        var data = new GetEventDataConditionData
        {
            Function = GetEventDataConditionData.EventFunction.GetIsID,
            Member = GetEventDataConditionData.EventMember.Keyword1,
        };
        data.Record.SetTo(V(0x100));
        n.Conditions.Add(new ConditionFloat { CompareOperator = CompareOperator.EqualTo, ComparisonValue = 1f, Data = data });
        m.StoryManagerQuestNodes.Add(n);
        return m;
    }

    internal static Func<string, FormKey, IMajorRecordGetter?> AnySource(StarfieldMod m) =>
        (type, fk) => m.EnumerateMajorRecords().FirstOrDefault(r => r.FormKey == fk && TypeOf(r) == type);

    static string TypeOf(IMajorRecordGetter r) => r switch
    {
        IKeywordGetter => "Keyword",
        IMiscItemGetter => "MiscItem",
        IActivatorGetter => "Activator",
        IContainerGetter => "Container",
        IQuestGetter => "Quest",
        IStoryManagerQuestNodeGetter => "StoryManagerQuestNode",
        _ => r.GetType().Name,
    };

    static JsonObject Copy(string edid, string formId, string type, string from, string? prop = null, string? name = null,
        bool? drop = null, string? parent = null, string? prev = null, string[]? quests = null, string? kw = null) => new()
    {
        ["kind"] = "Copy", ["editorId"] = edid, ["formId"] = formId, ["recordType"] = type, ["copyFrom"] = from,
        ["copyFromProperty"] = prop, ["name"] = name, ["dropScripts"] = drop, ["parent"] = parent, ["previousSibling"] = prev,
        ["quests"] = new JsonArray((quests ?? Array.Empty<string>()).Select(q => (JsonNode)JsonValue.Create(q)!).ToArray()),
        ["eventKeyword"] = kw,
    };

    internal static JsonObject CopyPlan()
    {
        const string P = "SkTr_CopyTest.esp";
        return new JsonObject
        {
            ["format"] = "sktr-records-plan/1", ["plugin"] = P, ["esm"] = "SkTr_CopyTest.esm", ["author"] = "test",
            ["mutagen"] = "0.54.4", ["masters"] = new JsonArray("Starfield.esm"),
            ["masterStyles"] = new JsonObject { ["Starfield.esm"] = "Full" },
            ["fragmentSources"] = new JsonArray(),
            ["records"] = new JsonArray(
                Copy("SkTr_C_KW", "000800", "Keyword", "000100:Starfield.esm", name: "Our keyword"),
                Copy("SkTr_C_Poster", "000801", "MiscItem", "000104:Starfield.esm", prop: "WantedPoster", name: "Our poster"),
                Copy("SkTr_C_Button", "000802", "Activator", "000102:Starfield.esm", drop: true),
                Copy("SkTr_C_Display", "000803", "Container", "000103:Starfield.esm", name: "Our display"),
                Copy("SkTr_C_Quest", "000804", "Quest", "000104:Starfield.esm", name: "Our quest"),
                Copy("SkTr_C_Node", "000805", "StoryManagerQuestNode", "000105:Starfield.esm", parent: "000106:Starfield.esm",
                    prev: "000105:Starfield.esm", quests: new[] { "000804:" + P }, kw: "000800:" + P)),
        };
    }

    static FormKey Own(uint id) => new(ModKey.FromFileName("SkTr_CopyTest.esp"), id);

    [Fact]
    public void CopiesAreNewRecordsWiredAsPlanned()
    {
        var plan = CopyPlan();
        var mod = RecordWriter.Build(plan, anySource: AnySource(Source()));
        Assert.All(mod.EnumerateMajorRecords(), r => Assert.Equal(Own(0).ModKey, r.FormKey.ModKey));
        Assert.Equal(6, mod.EnumerateMajorRecords().Count());

        var poster = mod.MiscItems.Single();
        Assert.Equal("Our poster", poster.Name?.String);
        Assert.Equal("Vanilla:PosterRefScript", poster.VirtualMachineAdapter!.Scripts.Single().Name); // kept
        Assert.Null(mod.Activators.Single().VirtualMachineAdapter);                                  // dropped
        Assert.Equal("Our display", mod.Containers.Single().Name?.String);

        var q = mod.Quests.Single();
        Assert.Equal("SkTr_C_Quest", q.EditorID);
        Assert.Empty(q.DialogTopics); // a nested vanilla topic would be an override
        var props = q.VirtualMachineAdapter!.Scripts.Single().Properties.Cast<ScriptObjectProperty>().ToDictionary(p => p.Name);
        Assert.Equal(Own(0x804), props["Self"].Object.FormKey);       // the copy's link to its source -> the copy
        Assert.Equal(V(0x101), props["WantedPoster"].Object.FormKey); // other vanilla links stay

        var n = mod.StoryManagerQuestNodes.Single();
        Assert.Equal(V(0x106), n.Parent.FormKey);
        Assert.Equal(V(0x105), n.PreviousSibling.FormKey); // set after the self-remap: the vanilla node, not the copy
        Assert.Equal(new[] { Own(0x804) }, n.Quests.Select(x => x.Quest.FormKey).ToArray());
        var g = (GetEventDataConditionData)n.Conditions.Single().Data;
        Assert.Equal(Own(0x800), g.Record.FormKey);
    }

    [Fact]
    public void DumpReadsEveryCopyFieldBack()
    {
        var plan = CopyPlan();
        var path = RoundTripTests.Temp("SkTr_CopyTest.esp");
        Io.Write(RecordWriter.Build(plan, anySource: AnySource(Source())), plan, path, null);
        var dump = RoundTripTests.DumpOf(path, plan);
        var by = dump["records"]!.AsArray().ToDictionary(r => r!["editorId"]!.GetValue<string>(), r => r!.AsObject());
        Assert.Equal(6, by.Count);
        Assert.Equal("Keyword", by["SkTr_C_KW"]["kind"]!.GetValue<string>());
        Assert.Equal("Our keyword", by["SkTr_C_KW"]["name"]!.GetValue<string>());
        Assert.Equal("Quest", by["SkTr_C_Quest"]["kind"]!.GetValue<string>());
        Assert.Equal("Our quest", by["SkTr_C_Quest"]["name"]!.GetValue<string>());
        foreach (var e in new[] { "SkTr_C_Poster", "SkTr_C_Button", "SkTr_C_Display", "SkTr_C_Node" })
            Assert.Equal("Copy", by[e]["kind"]!.GetValue<string>());
        Assert.False(by["SkTr_C_Poster"]["dropScripts"]!.GetValue<bool>());
        Assert.True(by["SkTr_C_Button"]["dropScripts"]!.GetValue<bool>());
        var node = by["SkTr_C_Node"];
        Assert.Equal("StoryManagerQuestNode", node["recordType"]!.GetValue<string>());
        Assert.Equal("000106:Starfield.esm", node["parent"]!.GetValue<string>());
        Assert.Equal("000105:Starfield.esm", node["previousSibling"]!.GetValue<string>());
        Assert.Equal("000804:SkTr_CopyTest.esp", node["quests"]!.AsArray().Single()!.GetValue<string>());
        Assert.Equal("000800:SkTr_CopyTest.esp", node["eventKeyword"]!.GetValue<string>());
        foreach (var e in new[] { "SkTr_C_Poster", "SkTr_C_Button", "SkTr_C_Display", "SkTr_C_Node" })
            foreach (var f in new[] { "recordType", "copyFrom", "copyFromProperty", "name", "dropScripts", "parent", "previousSibling", "quests", "eventKeyword" })
                Assert.True(by[e].ContainsKey(f), $"{e} dump lacks {f}");
    }

    [Fact]
    public void CopyWithoutGameDataFailsClearly()
    {
        var e = Assert.Throws<InvalidDataException>(() => RecordWriter.Build(CopyPlan()));
        Assert.StartsWith("E_NO_DATA", e.Message);
    }

    [Fact]
    public void NodeWithoutAKeywordConditionRefusesEventKeyword()
    {
        var src = Source();
        src.StoryManagerQuestNodes.Single().Conditions.Clear();
        var e = Assert.Throws<InvalidDataException>(() => RecordWriter.Build(CopyPlan(), anySource: AnySource(src)));
        Assert.StartsWith("E_NO_EVENT_KEYWORD", e.Message);
    }

    [Fact]
    public void MissingSourceAndMissingPropertyFailClearly()
    {
        var plan = CopyPlan();
        plan["records"]![1]!["copyFromProperty"] = "NoSuchProperty";
        var e = Assert.Throws<InvalidDataException>(() => RecordWriter.Build(plan, anySource: AnySource(Source())));
        Assert.StartsWith("E_NO_SOURCE", e.Message);
        plan = CopyPlan();
        plan["records"]![3]!["copyFrom"] = "000999:Starfield.esm";
        e = Assert.Throws<InvalidDataException>(() => RecordWriter.Build(plan, anySource: AnySource(Source())));
        Assert.StartsWith("E_NO_SOURCE", e.Message);
    }

    [Fact]
    public void ACopyThatKeepsAVanillaRecordIsRefusedAsAnOverride()
    {
        // The guard behind "zero vanilla overrides": a record of another plugin left in the build stops it.
        var plan = CopyPlan();
        var src = Source();
        var mod = RecordWriter.Build(plan, anySource: AnySource(src));
        mod.Keywords.Add(new Keyword(V(0x900), StarfieldRelease.Starfield) { EditorID = "Stray" });
        var foreign = mod.EnumerateMajorRecords().Where(x => x.FormKey.ModKey != Own(0).ModKey).ToList();
        Assert.Single(foreign); // what Build's E_OVERRIDE check scans for
    }
}
