// WP-018: a quest script property can name a quest alias (ReferenceAlias / LocationAlias property, plan type "alias",
// value {quest, alias}). In VMAD that is an object property whose Alias field is the alias ID; a plain object property
// carries Alias = -1 (SF1Edit shows "Alias = None" on every vanilla object property, e.g. SFBGS003_MB_EliteBounty02's
// SFBGS003_SQ_Bounty_QuestScript: BountyTargetAlias = the quest + "003 PrimaryRef", Credits = MISC 0000000F + None).
// Vanilla scripts reused on our quests (SFBGS003_SQ_Bounty_QuestScript, G-25) need these: their alias properties are
// Const and cannot be set from a script.
using System.Text.Json.Nodes;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Starfield;
using Xunit;

namespace SkTrRecords.Tests;

[Collection(MutagenStaticState.Name)]
public class ScriptAliasPropertyTests
{
    const string QuestId = "SkTr_Test_AliasProps";
    const string OtherId = "SkTr_Test_AliasPropsOther";

    static JsonObject Alias(int id, string name, string type = "reference") => new()
    {
        ["type"] = type, ["id"] = id, ["name"] = name, ["flags"] = new JsonArray(JsonValue.Create("Optional")),
        ["uniqueActor"] = null, ["forcedReference"] = null, ["specificLocation"] = null, ["layout"] = "vanilla",
    };

    static JsonObject Prop(string name, string type, JsonNode? value) => new() { ["name"] = name, ["type"] = type, ["value"] = value };

    static JsonObject Quest(string edid, string formId, JsonArray scripts, params JsonObject[] aliases) => new()
    {
        ["kind"] = "Quest", ["editorId"] = edid, ["formId"] = formId, ["name"] = edid, ["flags"] = new JsonArray(),
        ["priority"] = 50, ["questType"] = "None", ["scripts"] = scripts, ["fragmentScript"] = null,
        ["fragments"] = new JsonArray(), ["stages"] = new JsonArray(), ["objectives"] = new JsonArray(),
        ["aliases"] = new JsonArray(aliases.Select(a => (JsonNode)a).ToArray()),
    };

    /// <summary>The fixture plan plus two quests: one whose script has an object property, alias properties to two of
    /// its own aliases (a reference and a location alias) and one to an alias of the other quest.</summary>
    internal static JsonObject AliasPropPlan()
    {
        var plan = RoundTripTests.FixturePlan();
        var plugin = plan["plugin"]!.GetValue<string>();
        var recs = plan["records"]!.AsArray();
        var global = recs.First(r => r!["kind"]!.GetValue<string>() == "Global")!;
        var globalKey = global["formId"]!.GetValue<string>() + ":" + plugin;
        var questKey = "000F10:" + plugin;
        var otherKey = "000F11:" + plugin;
        var props = new JsonArray(
            Prop("AnObject", "object", globalKey),
            Prop("OwnLocation", "alias", new JsonObject { ["quest"] = questKey, ["alias"] = 2 }),
            Prop("OwnTarget", "alias", new JsonObject { ["quest"] = questKey, ["alias"] = 1 }),
            Prop("OtherFirst", "alias", new JsonObject { ["quest"] = otherKey, ["alias"] = 0 }));
        var scripts = new JsonArray(new JsonObject { ["name"] = "SkTr:Test:AliasProps", ["properties"] = props });
        recs.Add(Quest(QuestId, "000F10", scripts, Alias(0, "Furniture"), Alias(1, "Target"), Alias(2, "Where", "location")));
        recs.Add(Quest(OtherId, "000F11", new JsonArray(), Alias(0, "First")));
        return plan;
    }

    [Fact]
    public void AliasPropertyCarriesTheAliasId()
    {
        var plan = AliasPropPlan();
        var plugin = plan["plugin"]!.GetValue<string>();
        var path = RoundTripTests.WritePlan(plan, plugin);
        using var mod = Io.Read(path, plan, null);
        var q = mod.Quests.Single(x => x.EditorID == QuestId);
        var props = q.VirtualMachineAdapter!.Scripts.Single().Properties.ToDictionary(p => p.Name, p => (IScriptObjectPropertyGetter)p);
        var self = FormKey.Factory("000F10:" + plugin);
        Assert.Equal((short)1, props["OwnTarget"].Alias);
        Assert.Equal(self, props["OwnTarget"].Object.FormKey);
        Assert.Equal((short)2, props["OwnLocation"].Alias);
        Assert.Equal(self, props["OwnLocation"].Object.FormKey);
        Assert.Equal((short)0, props["OtherFirst"].Alias);
        Assert.Equal(FormKey.Factory("000F11:" + plugin), props["OtherFirst"].Object.FormKey);
    }

    [Fact]
    public void ObjectPropertyCarriesNoAlias()
    {
        var plan = AliasPropPlan();
        var path = RoundTripTests.WritePlan(plan, plan["plugin"]!.GetValue<string>());
        using var mod = Io.Read(path, plan, null);
        var q = mod.Quests.Single(x => x.EditorID == QuestId);
        var p = (IScriptObjectPropertyGetter)q.VirtualMachineAdapter!.Scripts.Single().Properties.Single(x => x.Name == "AnObject");
        Assert.Equal((short)-1, p.Alias);
        Assert.False(p.Object.IsNull);
    }

    [Fact]
    public void AliasPropertiesReadBackEqualToThePlan()
    {
        var plan = AliasPropPlan();
        var path = RoundTripTests.WritePlan(plan, plan["plugin"]!.GetValue<string>());
        var dump = RoundTripTests.DumpOf(path, plan);
        Assert.Empty(RoundTripTests.Diff(plan, dump));
        var q = dump["records"]!.AsArray().Single(r => r!["editorId"]!.GetValue<string>() == QuestId)!;
        var own = q["scripts"]![0]!["properties"]!.AsArray().Single(p => p!["name"]!.GetValue<string>() == "OwnTarget")!;
        Assert.Equal("alias", own["type"]!.GetValue<string>());
        Assert.Equal(1, own["value"]!["alias"]!.GetValue<int>());
    }
}
