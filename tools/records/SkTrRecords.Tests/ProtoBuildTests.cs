// WP-017: the two prototype plugins built end to end through the CLI (write -> esm -> dump) against stand-in game
// data: a Starfield.esm and a medium SFBGS003.esm that hold a record of the right type at every vanilla FormKey the
// specs copy (and, for copyFromProperty, a quest whose script property points at a misc item). The bor build reads the
// real masters instead; this shows in the cloud that the Copy path, the medium-master links and the dump agree with
// the committed plans (tests/gates/WP-017/fixtures/proto-plan.json, protob-plan.json; check-proto.mjs keeps them fresh).
using System.Text.Json.Nodes;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;
using Xunit;

namespace SkTrRecords.Tests;

[Collection(MutagenStaticState.Name)]
public class ProtoBuildTests
{
    static JsonObject FixturePlan(string name) =>
        Plan.Load(Path.Combine(RoundTripTests.RepoRoot(), "tests", "gates", "WP-017", "fixtures", name));

    /// <summary>Writes Starfield.esm and SFBGS003.esm stand-ins holding every source the plans copy.</summary>
    static string StandInData(params JsonObject[] plans)
    {
        // SKTR_WP017_STANDIN: also keep the stand-in Data folder there (tools/gates/wp-017/check-cloud-build.mjs builds
        // the prototype plugins through sktr_records.py against it, as bor does against the real Data folder).
        var keep = Environment.GetEnvironmentVariable("SKTR_WP017_STANDIN");
        var dir = string.IsNullOrEmpty(keep) ? Path.GetDirectoryName(RoundTripTests.Temp("x"))! : keep;
        Directory.CreateDirectory(dir);
        var sf = new StarfieldMod(ModKey.FromFileName("Starfield.esm"), StarfieldRelease.Starfield) { IsMaster = true };
        var dlc = new StarfieldMod(ModKey.FromFileName("SFBGS003.esm"), StarfieldRelease.Starfield) { IsMaster = true, IsMediumMaster = true };
        StarfieldMod Of(FormKey fk) => fk.ModKey.FileName.String == "Starfield.esm" ? sf : dlc;
        var made = new HashSet<FormKey>();
        uint spare = 0xF000;
        sf.Keywords.Add(new Keyword(new FormKey(sf.ModKey, 0x0BA5E0), StarfieldRelease.Starfield) { EditorID = "StandInBaseGameKW" });
        foreach (var plan in plans)
            foreach (var n in plan["records"]!.AsArray())
            {
                var r = n!.AsObject();
                if (Plan.Str(r, "kind") != "Copy") continue;
                var type = Plan.Str(r, "recordType")!;
                var from = Plan.Key(r, "copyFrom");
                var prop = Plan.Str(r, "copyFromProperty");
                if (prop != null)
                {
                    var target = new FormKey(from.ModKey, spare++);
                    var holder = Of(from).Quests.FirstOrDefault(q => q.FormKey == from);
                    if (holder == null)
                    {
                        holder = new Quest(from, StarfieldRelease.Starfield) { EditorID = "StandInPointer" };
                        holder.VirtualMachineAdapter = new QuestAdapter();
                        holder.VirtualMachineAdapter.Scripts.Add(new ScriptEntry { Name = "StandIn:PosterQuestScript" });
                        Of(from).Quests.Add(holder);
                    }
                    holder.VirtualMachineAdapter!.Scripts[0].Properties.Add(new ScriptObjectProperty
                    { Name = prop, Object = new FormLink<IStarfieldMajorRecordGetter>(target) });
                    from = target;
                }
                if (!made.Add(from)) continue;
                var m = Of(from);
                switch (type)
                {
                    case "Keyword": m.Keywords.Add(new Keyword(from, StarfieldRelease.Starfield) { EditorID = "StandInKW" + from.ID.ToString("X") }); break;
                    case "MiscItem":
                        var misc = new MiscItem(from, StarfieldRelease.Starfield) { EditorID = "StandInMisc" + from.ID.ToString("X"), Name = "Stand-in" };
                        misc.VirtualMachineAdapter = new VirtualMachineAdapter();
                        misc.VirtualMachineAdapter.Scripts.Add(new ScriptEntry { Name = "StandIn:PosterRefScript" });
                        m.MiscItems.Add(misc);
                        break;
                    case "Activator":
                        var a = new Mutagen.Bethesda.Starfield.Activator(from, StarfieldRelease.Starfield) { EditorID = "StandInButton" };
                        a.VirtualMachineAdapter = new VirtualMachineAdapter();
                        a.VirtualMachineAdapter.Scripts.Add(new ScriptEntry { Name = "StandIn:RotateScript" });
                        m.Activators.Add(a);
                        break;
                    case "Container": m.Containers.Add(new Container(from, StarfieldRelease.Starfield) { EditorID = "StandInDisplay" }); break;
                    case "Quest":
                        var q = new Quest(from, StarfieldRelease.Starfield) { EditorID = "StandInMission" + from.ID.ToString("X"), Name = "Wanted" };
                        q.DialogTopics.Add(new DialogTopic(new FormKey(from.ModKey, spare++), StarfieldRelease.Starfield) { EditorID = "StandInTopic" });
                        // b23: a DLC record links a Starfield.esm record, so its copy carries that link (the real
                        // SFBGS003.esm spells the master "starfield.esm": the link's ModKey comes out lower case).
                        q.VirtualMachineAdapter = new QuestAdapter();
                        q.VirtualMachineAdapter.Scripts.Add(new ScriptEntry { Name = "StandIn:MissionScript" });
                        q.VirtualMachineAdapter.Scripts[0].Properties.Add(new ScriptObjectProperty
                        { Name = "BaseGameLink", Object = new FormLink<IStarfieldMajorRecordGetter>(new FormKey(sf.ModKey, 0x0BA5E0)) });
                        m.Quests.Add(q);
                        break;
                    case "StoryManagerQuestNode":
                        var node = new StoryManagerQuestNode(from, StarfieldRelease.Starfield) { EditorID = "StandInNode" + from.ID.ToString("X") };
                        var g = new GetEventDataConditionData
                        {
                            Function = GetEventDataConditionData.EventFunction.GetIsID,
                            Member = GetEventDataConditionData.EventMember.Keyword1,
                        };
                        g.Record.SetTo(new FormKey(from.ModKey, spare++));
                        node.Conditions.Add(new ConditionFloat { CompareOperator = CompareOperator.EqualTo, ComparisonValue = 1f, Data = g });
                        m.StoryManagerQuestNodes.Add(node);
                        break;
                }
            }
        sf.WriteToBinary(Path.Combine(dir, "Starfield.esm"));
        dlc.BeginWrite.ToPath(Path.Combine(dir, "SFBGS003.esm"))
            .WithLoadOrder(ModKey.FromFileName("Starfield.esm"), ModKey.FromFileName("SFBGS003.esm"))
            .WithDataFolder(dir).Write();
        // b23: the game's SFBGS003.esm names its master "starfield.esm" (lower case); the stand-in does the same, so
        // the copies of its records carry lower-case links as on the PC (A2 E_MASTERS_DIFF, wp-017 b23).
        Assert.Equal(1, MasterCase.Respell(Path.Combine(dir, "SFBGS003.esm"), new[] { "starfield.esm" }));
        return dir;
    }

    static void BuildAndCheck(string planName, string plugin, string data)
    {
        var plan = FixturePlan(planName);
        var planPath = RoundTripTests.Temp("plan.json");
        File.WriteAllText(planPath, plan.ToJsonString());
        var esp = Path.Combine(Path.GetDirectoryName(planPath)!, plugin + ".esp");
        var esm = Path.Combine(Path.GetDirectoryName(planPath)!, plugin + ".esm");
        var dumpPath = Path.Combine(Path.GetDirectoryName(planPath)!, "dump.json");
        Assert.Equal(0, Program.Main(new[] { "write", "--plan", planPath, "--out", esp, "--data", data }));
        Assert.Equal(0, Program.Main(new[] { "esm", "--plan", planPath, "--in", esp, "--out", esm, "--data", data }));
        Assert.Equal(0, Program.Main(new[] { "dump", "--plan", planPath, "--plugin", esm, "--out", dumpPath, "--data", data }));
        var dump = Plan.Load(dumpPath);
        // The .esm is read back under its own name: own links say <plugin>.esm where the plan says .esp (verify.py rekey).
        string K(JsonNode? v) => (v?.ToJsonString() ?? "null").Replace(":" + plugin + ".esp", ":" + plugin + ".esm");
        Assert.Equal(plan["masters"]!.ToJsonString(), dump["masters"]!.ToJsonString());
        // Our header spells every master as the config does (Starfield.esm), whatever the DLC's spelling.
        Assert.Equal(new[] { "Starfield.esm", "SFBGS003.esm" }, MasterCase.Read(esm));
        Assert.Equal(new[] { "Starfield.esm", "SFBGS003.esm" }, MasterCase.Read(esp));
        var got = dump["records"]!.AsArray().ToDictionary(r => r!["formId"]!.GetValue<string>(), r => r!.AsObject());
        Assert.Equal(plan["records"]!.AsArray().Count, got.Count); // nothing extra: no vanilla record came along
        foreach (var n in plan["records"]!.AsArray())
        {
            var r = n!.AsObject();
            var d = got[r["formId"]!.GetValue<string>()];
            Assert.Equal(r["editorId"]!.GetValue<string>(), d["editorId"]!.GetValue<string>());
            if (Plan.Str(r, "kind") != "Copy") { Assert.Equal(Plan.Str(r, "kind"), Plan.Str(d, "kind")); continue; }
            var type = Plan.Str(r, "recordType")!;
            if (type is "Quest" or "Keyword")
            {
                Assert.Equal(type, Plan.Str(d, "kind"));
                if (Plan.Str(r, "name") is { } nm) Assert.Equal(nm, Plan.Str(d, "name"));
                continue;
            }
            Assert.Equal("Copy", Plan.Str(d, "kind"));
            foreach (var f in new[] { "recordType", "name", "dropScripts", "parent", "previousSibling", "eventKeyword" })
                if (r[f] != null) Assert.Equal(K(r[f]), K(d[f]));
            Assert.Equal(K(r["quests"]), K(d["quests"]));
        }
    }

    [Fact]
    public void BothProtoPluginsBuildFromStandInGameData()
    {
        var a = FixturePlan("proto-plan.json");
        var b = FixturePlan("protob-plan.json");
        var data = StandInData(a, b);
        BuildAndCheck("proto-plan.json", "SkTr_Proto_WP017", data);
        BuildAndCheck("protob-plan.json", "SkTr_Proto_WP017b", data);
    }
}
