// WP-201: the generator writes timer-only scenes (config allowSceneProbe; the dev-only lifecycle test plugin). A scene
// goes into its quest's child group (type 10) and links back to the quest (PNAM); its phases and timer actions are
// written as Mutagen 0.54.4 writes them (the bor run compares the bytes with vanilla timer scenes,
// tools/gates/wp-201/scene-layout.mjs). These tests read the written bytes and the read-back dump.
using System.Text;
using System.Text.Json.Nodes;
using Xunit;

namespace SkTrRecords.Tests;

[Collection(MutagenStaticState.Name)]
public class SceneTests
{
    static JsonObject Quest(string edid, string formId) => new()
    {
        ["kind"] = "Quest", ["editorId"] = edid, ["formId"] = formId, ["name"] = edid, ["flags"] = new JsonArray(),
        ["priority"] = 50, ["questType"] = "None", ["scripts"] = new JsonArray(), ["fragmentScript"] = null,
        ["fragments"] = new JsonArray(), ["stages"] = new JsonArray(), ["objectives"] = new JsonArray(),
        ["aliases"] = new JsonArray(),
    };

    static JsonObject Scene(string edid, string formId, string questKey, params string[] flags) => new()
    {
        ["kind"] = "Scene", ["editorId"] = edid, ["formId"] = formId, ["quest"] = questKey,
        ["flags"] = new JsonArray(flags.Select(f => (JsonNode)JsonValue.Create(f)!).ToArray()),
        ["phases"] = new JsonArray(new JsonObject { ["name"] = "Hold" }),
        ["actions"] = new JsonArray(new JsonObject
        {
            ["type"] = "timer", ["index"] = 1, ["name"] = "Hold", ["startPhase"] = 0, ["endPhase"] = 0,
            ["minSeconds"] = 3600.0, ["maxSeconds"] = 3600.0,
        }),
        ["lastActionIndex"] = 1,
    };

    internal static JsonObject ScenePlan()
    {
        var plan = RoundTripTests.FixturePlan();
        var recs = plan["records"]!.AsArray();
        var plugin = plan["plugin"]!.GetValue<string>();
        recs.Add(Quest("SkTr_Test_SceneQuest", "000F10"));
        recs.Add(Scene("SkTr_Test_Scene", "000F11", "000F10:" + plugin));
        recs.Add(Scene("SkTr_Test_Scene2", "000F12", "000F10:" + plugin, "Interruptable", "StopOnQuestEnd"));
        return plan;
    }

    /// <summary>Every SCEN of an uncompressed plugin: EditorID, the group type it sits in, its subrecord signatures.</summary>
    static List<(string Edid, int GroupType, List<AliasLayoutTests.Sub> Subs)> Scenes(byte[] b)
    {
        var res = new List<(string, int, List<AliasLayoutTests.Sub>)>();
        void Walk(int start, int end, int gtype)
        {
            var p = start;
            while (p + 24 <= end)
            {
                var sig = Encoding.ASCII.GetString(b, p, 4);
                var size = (int)BitConverter.ToUInt32(b, p + 4);
                if (sig == "GRUP") { Walk(p + 24, p + size, BitConverter.ToInt32(b, p + 12)); p += size; continue; }
                if (sig == "SCEN")
                {
                    var subs = SubsOf(b, p + 24, p + 24 + size);
                    res.Add((Encoding.ASCII.GetString(subs.First(s => s.Sig == "EDID").Data).TrimEnd('\0'), gtype, subs));
                }
                p += 24 + size;
            }
        }
        Walk(24 + (int)BitConverter.ToUInt32(b, 4), b.Length, -1);
        return res;
    }

    static List<AliasLayoutTests.Sub> SubsOf(byte[] b, int p, int end)
    {
        var list = new List<AliasLayoutTests.Sub>();
        while (p + 6 <= end)
        {
            var sig = Encoding.ASCII.GetString(b, p, 4);
            int len = BitConverter.ToUInt16(b, p + 4);
            list.Add(new AliasLayoutTests.Sub(sig, b[(p + 6)..(p + 6 + len)]));
            p += 6 + len;
        }
        return list;
    }

    [Fact]
    public void TimerSceneIsWrittenInItsQuestsChildGroup()
    {
        var plan = ScenePlan();
        var bytes = File.ReadAllBytes(RoundTripTests.WritePlan(plan, plan["plugin"]!.GetValue<string>()));
        var scenes = Scenes(bytes);
        Assert.Equal(2, scenes.Count);
        var s = scenes.Single(x => x.Edid == "SkTr_Test_Scene");
        Assert.Equal(10, s.GroupType);                              // a quest's child group, as vanilla
        Assert.Equal("EDID FNAM HNAM NAM0 NEXT NEXT HNAM ANAM NAM0 INAM SNAM ENAM SNAM TNAM ANAM PNAM INAM",
            string.Join(" ", s.Subs.Select(x => x.Sig)));
        var anams = s.Subs.Where(x => x.Sig == "ANAM").ToList();
        Assert.Equal(new byte[] { 2, 0 }, anams[0].Data);           // action type 2 = Timer
        Assert.Empty(anams[1].Data);                                // the closing ANAM
        Assert.Equal(0x000F10u, BitConverter.ToUInt32(s.Subs.Single(x => x.Sig == "PNAM").Data) & 0x00FFFFFFu);
        var timer = s.Subs.SkipWhile(x => x.Sig != "ENAM").Skip(1).ToList();
        Assert.Equal(3600f, BitConverter.ToSingle(timer[0].Data));  // SNAM max seconds
        Assert.Equal(3600f, BitConverter.ToSingle(timer[1].Data));  // TNAM min seconds
        var flags = scenes.Single(x => x.Edid == "SkTr_Test_Scene2").Subs.Single(x => x.Sig == "FNAM");
        Assert.Equal(0x12u, BitConverter.ToUInt32(flags.Data));     // StopOnQuestEnd 0x2 | Interruptable 0x10
    }

    [Fact]
    public void SceneReadsBackEqualToThePlan()
    {
        var plan = ScenePlan();
        var path = RoundTripTests.WritePlan(plan, plan["plugin"]!.GetValue<string>());
        Assert.Empty(RoundTripTests.Diff(plan, RoundTripTests.DumpOf(path, plan)));
    }

    [Fact]
    public void ALostActionIsCaughtByTheDiff()
    {
        var plan = ScenePlan();
        var path = RoundTripTests.WritePlan(plan, plan["plugin"]!.GetValue<string>());
        var dump = RoundTripTests.DumpOf(path, plan);
        var s = dump["records"]!.AsArray().First(r => r!["editorId"]!.GetValue<string>() == "SkTr_Test_Scene")!;
        s["actions"] = new JsonArray();
        Assert.NotEmpty(RoundTripTests.Diff(plan, dump));
    }
}
