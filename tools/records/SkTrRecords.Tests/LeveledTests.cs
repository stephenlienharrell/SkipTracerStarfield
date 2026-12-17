// WP-044: leveled NPC lists (LVLN) and outfits (OTFT) as the game reads them, from the bytes Mutagen 0.54.4 wrote.
// The fixture plan (tools/records/examples/wp044_leveled.yaml) has two lists (one nested in the other), an NPC
// templated on a list, and an outfit of one ARMO and one LVLI.
using System.Text;
using System.Text.Json.Nodes;
using Xunit;

namespace SkTrRecords.Tests;

[Collection(MutagenStaticState.Name)]
public class LeveledTests
{
    record Sub(string Sig, byte[] Data);
    record Rec(string Sig, uint FormId, List<Sub> Subs);

    // Every record in the plugin's top groups (no compressed records in a generator file: Mutagen writes them plain).
    static List<Rec> Records(byte[] b)
    {
        var recs = new List<Rec>();
        int pos = 24 + (int)BitConverter.ToUInt32(b, 4); // skip TES4
        void Walk(int start, int end)
        {
            var p = start;
            while (p < end)
            {
                var sig = Encoding.ASCII.GetString(b, p, 4);
                var size = (int)BitConverter.ToUInt32(b, p + 4);
                if (sig == "GRUP") { Walk(p + 24, p + size); p += size; continue; }
                var flags = BitConverter.ToUInt32(b, p + 8);
                Assert.Equal(0u, flags & 0x40000); // not compressed
                var subs = new List<Sub>();
                var q = p + 24;
                while (q < p + 24 + size)
                {
                    var ss = Encoding.ASCII.GetString(b, q, 4);
                    var sl = BitConverter.ToUInt16(b, q + 4);
                    subs.Add(new Sub(ss, b[(q + 6)..(q + 6 + sl)]));
                    q += 6 + sl;
                }
                recs.Add(new Rec(sig, BitConverter.ToUInt32(b, p + 12), subs));
                p += 24 + size;
            }
        }
        Walk(pos, b.Length);
        return recs;
    }

    static uint Id(JsonObject plan, string edid) =>
        Convert.ToUInt32(plan["records"]!.AsArray().First(r => r!["editorId"]!.GetValue<string>() == edid)!["formId"]!.GetValue<string>(), 16);

    [Fact]
    public void LeveledListsOutfitAndTemplateAreWrittenAsPlanned()
    {
        var plan = RoundTripTests.FixturePlan();
        var bytes = File.ReadAllBytes(RoundTripTests.WritePlan(plan, "SkipTracer.esp"));
        var recs = Records(bytes);
        // master index of the plugin's own records = number of masters (1 in the fixture: Starfield.esm)
        uint own(uint local) => ((uint)plan["masters"]!.AsArray().Count << 24) | local;

        var crew = recs.Single(r => r.Sig == "LVLN" && r.FormId == own(Id(plan, "SkTr_Example_LL_Crew")));
        var sigs = crew.Subs.Select(s => s.Sig).ToList();
        Assert.Contains("LVLD", sigs);
        Assert.Contains("LVLF", sigs);
        var llct = crew.Subs.Single(s => s.Sig == "LLCT");
        Assert.Equal(3, llct.Data[0]);
        var lvlo = crew.Subs.Where(s => s.Sig == "LVLO").ToList();
        Assert.Equal(3, lvlo.Count);
        Assert.True(sigs.IndexOf("LLCT") < sigs.IndexOf("LVLO")); // the counter comes before the entries
        // LVLO: level (int16), unused (int16), reference (FormID), count (int16), chance none (byte), unused (byte)
        Assert.Equal(1, BitConverter.ToInt16(lvlo[0].Data, 0));
        Assert.Equal(0x001691E5u, BitConverter.ToUInt32(lvlo[0].Data, 4)); // Starfield.esm is master 0
        Assert.Equal(1, BitConverter.ToInt16(lvlo[0].Data, 8));
        Assert.Equal(own(Id(plan, "SkTr_Example_LL_CrewNested")), BitConverter.ToUInt32(lvlo[2].Data, 4));
        Assert.Equal(5, BitConverter.ToInt16(lvlo[2].Data, 0));
        Assert.Equal((ushort)1, BitConverter.ToUInt16(crew.Subs.Single(s => s.Sig == "LVLF").Data, 0));

        var nested = recs.Single(r => r.Sig == "LVLN" && r.FormId == own(Id(plan, "SkTr_Example_LL_CrewNested")));
        var nlvlo = nested.Subs.Single(s => s.Sig == "LVLO");
        Assert.Equal(2, BitConverter.ToInt16(nlvlo.Data, 8));   // count
        Assert.Equal(25, nlvlo.Data[10]);                        // chance none, percent
        Assert.Equal(2, nested.Subs.Single(s => s.Sig == "LVLM").Data[0]);
        Assert.Equal(10f, BitConverter.ToSingle(nested.Subs.Single(s => s.Sig == "LVLD").Data, 0));

        var npc = recs.Single(r => r.Sig == "NPC_" && r.FormId == own(Id(plan, "SkTr_Example_Npc_FromList")));
        Assert.Equal(crew.FormId, BitConverter.ToUInt32(npc.Subs.Single(s => s.Sig == "TPLT").Data, 0));

        var outfit = recs.Single(r => r.Sig == "OTFT" && r.FormId == own(Id(plan, "SkTr_Example_Outfit_Crew")));
        var inam = outfit.Subs.Single(s => s.Sig == "INAM").Data;
        Assert.Equal(8, inam.Length);
        Assert.Equal(0x0022766Bu, BitConverter.ToUInt32(inam, 0));
        Assert.Equal(0x00322256u, BitConverter.ToUInt32(inam, 4));
    }
}
