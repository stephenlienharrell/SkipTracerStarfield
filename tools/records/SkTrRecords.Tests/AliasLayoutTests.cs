// WP-206: the generator writes quest aliases in the vanilla Starfield layout. Every vanilla reference alias read in
// SF1Edit (MS04, SE_ZW08/14/15, SFBGS003_SQ_WantedPosters; tests/gates/WP-206/vanilla/) is
//   ALST ALID FNAM ALFG <fill: ALFR | ALUA | ALFA+ALRT ...> [...] VTCK ALED
// and every location alias ALLS ALID FNAM ALFG <fill> ALED, with ANAM (next alias ID = max ID + 1) before the first
// alias. The WP-021 b12 plugin had no ALFG and no VTCK (Mutagen 0.54.4 writes both only when set). These tests read
// the written bytes subrecord by subrecord (no Mutagen in the scan), and the probe layouts prove the scan sees a
// missing ALFG or VTCK (positive controls).
using System.Text;
using System.Text.Json.Nodes;
using Xunit;

namespace SkTrRecords.Tests;

[Collection(MutagenStaticState.Name)]
public class AliasLayoutTests
{
    internal record Sub(string Sig, byte[] Data);

    /// <summary>Every QUST record of an uncompressed plugin, by EditorID, as its subrecord list in file order.</summary>
    internal static Dictionary<string, List<Sub>> Quests(byte[] b)
    {
        var res = new Dictionary<string, List<Sub>>();
        void Walk(int start, int end)
        {
            var p = start;
            while (p + 24 <= end)
            {
                var sig = Encoding.ASCII.GetString(b, p, 4);
                var size = (int)BitConverter.ToUInt32(b, p + 4);
                if (sig == "GRUP") { Walk(p + 24, p + size); p += size; continue; }
                var flags = BitConverter.ToUInt32(b, p + 8);
                Assert.Equal(0u, flags & 0x00040000); // the work file is never compressed
                if (sig == "QUST")
                {
                    var subs = Subs(b, p + 24, p + 24 + size);
                    var edid = Encoding.ASCII.GetString(subs.First(s => s.Sig == "EDID").Data).TrimEnd('\0');
                    res[edid] = subs;
                }
                p += 24 + size;
            }
        }
        var hdrSize = (int)BitConverter.ToUInt32(b, 4);
        Walk(24 + hdrSize, b.Length);
        return res;
    }

    static List<Sub> Subs(byte[] b, int p, int end)
    {
        var list = new List<Sub>();
        uint big = 0;
        while (p + 6 <= end)
        {
            var sig = Encoding.ASCII.GetString(b, p, 4);
            int len = BitConverter.ToUInt16(b, p + 4);
            if (sig == "XXXX") { big = BitConverter.ToUInt32(b, p + 6); p += 6 + len; continue; }
            if (big != 0) { len = (int)big; big = 0; }
            list.Add(new Sub(sig, b[(p + 6)..(p + 6 + len)]));
            p += 6 + len;
        }
        return list;
    }

    /// <summary>The alias section: ANAM, then each alias from its ALST/ALLS to its ALED.</summary>
    internal static (uint? Anam, int AnamIndex, List<List<Sub>> Aliases) AliasSection(List<Sub> subs)
    {
        var ai = subs.FindIndex(s => s.Sig == "ANAM");
        uint? anam = ai >= 0 ? BitConverter.ToUInt32(subs[ai].Data) : null;
        var aliases = new List<List<Sub>>();
        List<Sub>? cur = null;
        foreach (var s in subs)
        {
            if (s.Sig is "ALST" or "ALLS") { cur = new List<Sub>(); aliases.Add(cur); }
            if (cur == null) continue;
            cur.Add(s);
            if (s.Sig == "ALED") cur = null;
        }
        return (anam, ai, aliases);
    }

    static JsonObject Alias(int id, string name, string type = "reference", string layout = "vanilla", string? uniqueActor = null) => new()
    {
        ["type"] = type, ["id"] = id, ["name"] = name, ["flags"] = new JsonArray(JsonValue.Create("Optional")),
        ["uniqueActor"] = uniqueActor, ["forcedReference"] = null, ["specificLocation"] = null, ["layout"] = layout,
    };

    static JsonObject Quest(string edid, string formId, params JsonObject[] aliases) => new()
    {
        ["kind"] = "Quest", ["editorId"] = edid, ["formId"] = formId, ["name"] = edid, ["flags"] = new JsonArray(),
        ["priority"] = 50, ["questType"] = "None", ["scripts"] = new JsonArray(), ["fragmentScript"] = null,
        ["fragments"] = new JsonArray(), ["stages"] = new JsonArray(), ["objectives"] = new JsonArray(),
        ["aliases"] = new JsonArray(aliases.Select(a => (JsonNode)a).ToArray()),
    };

    /// <summary>The fixture plan with four test quests added: the vanilla layout (4 reference aliases, one with a unique
    /// actor, and one location alias) and the three broken layouts (4 reference aliases each).</summary>
    internal static JsonObject LayoutPlan()
    {
        var plan = RoundTripTests.FixturePlan();
        var recs = plan["records"]!.AsArray();
        var npc = recs.First(r => r!["kind"]!.GetValue<string>() == "Npc" && r["copyFrom"] == null)!;
        var npcKey = npc["formId"]!.GetValue<string>() + ":" + plan["plugin"]!.GetValue<string>();
        recs.Add(Quest("SkTr_Test_AliasVanilla", "000F00", Alias(0, "R0"), Alias(1, "R1", uniqueActor: npcKey), Alias(2, "R2"),
            Alias(3, "R3"), Alias(4, "L4", type: "location")));
        foreach (var (layout, fid) in new[] { ("b12", "000F01"), ("noVtck", "000F02"), ("noAlfg", "000F03") })
            recs.Add(Quest("SkTr_Test_Alias_" + layout, fid, Enumerable.Range(0, 4).Select(i => Alias(i, "R" + i, layout: layout)).ToArray()));
        return plan;
    }

    static Dictionary<string, List<Sub>> WrittenQuests(JsonObject plan) =>
        Quests(File.ReadAllBytes(RoundTripTests.WritePlan(plan, plan["plugin"]!.GetValue<string>())));

    static string Sigs(List<Sub> a) => string.Join(" ", a.Select(s => s.Sig));

    [Fact]
    public void VanillaLayoutIsWrittenForEveryAlias()
    {
        var q = WrittenQuests(LayoutPlan())["SkTr_Test_AliasVanilla"];
        var (anam, anamIndex, aliases) = AliasSection(q);
        Assert.Equal(5u, anam);                                   // max alias ID 4, plus 1 (vanilla MS04: 27 for max 26)
        Assert.Equal("ALST", q[anamIndex + 1].Sig);               // ANAM directly before the first alias
        Assert.Equal(5, aliases.Count);
        Assert.Equal("ALST ALID FNAM ALFG VTCK ALED", Sigs(aliases[0]));
        Assert.Equal("ALST ALID FNAM ALFG ALUA VTCK ALED", Sigs(aliases[1]));
        Assert.Equal("ALLS ALID FNAM ALFG ALED", Sigs(aliases[4]));
        for (var i = 0; i < 5; i++)
        {
            Assert.Equal((uint)i, BitConverter.ToUInt32(aliases[i][0].Data));
            var alfg = aliases[i].Single(s => s.Sig == "ALFG");
            Assert.Equal(new byte[4], alfg.Data);                 // 0.0 as in every vanilla alias
            if (i < 4) Assert.Equal(new byte[4], aliases[i].Single(s => s.Sig == "VTCK").Data); // NULL voice types
        }
    }

    [Fact]
    public void ProbeLayoutsLackWhatTheyName()
    {
        var qs = WrittenQuests(LayoutPlan());
        foreach (var a in AliasSection(qs["SkTr_Test_Alias_b12"]).Aliases) Assert.Equal("ALST ALID FNAM ALED", Sigs(a));
        foreach (var a in AliasSection(qs["SkTr_Test_Alias_noVtck"]).Aliases) Assert.Equal("ALST ALID FNAM ALFG ALED", Sigs(a));
        foreach (var a in AliasSection(qs["SkTr_Test_Alias_noAlfg"]).Aliases) Assert.Equal("ALST ALID FNAM VTCK ALED", Sigs(a));
    }

    [Fact]
    public void LayoutReadsBackEqualToThePlan()
    {
        var plan = LayoutPlan();
        var path = RoundTripTests.WritePlan(plan, plan["plugin"]!.GetValue<string>());
        Assert.Empty(RoundTripTests.Diff(plan, RoundTripTests.DumpOf(path, plan)));
    }
}
