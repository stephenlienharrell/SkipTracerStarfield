// FID change: the shipped SkipTracer.esm encodes its own records the CK-native way, FD <number of medium masters>
// xxxx (FD01xxxx with Starfield.esm + SFBGS003.esm), and Mutagen itself re-encodes every FormID (Io.WriteMediumMaster,
// MediumEncoding.cs). These tests run on the PC (the cloud proxy blocks the .NET SDK): docs/parts/FID/bor-run.md.
using System.Text.Json.Nodes;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Starfield;
using Xunit;

namespace SkTrRecords.Tests;

/// <summary>Tests that touch Mutagen's static medium-plugin list run one at a time.</summary>
[CollectionDefinition(Name)]
public class MutagenStaticState
{
    public const string Name = "Mutagen static state";
}

[Collection(MutagenStaticState.Name)]
public class MediumEncodingTests
{
    const uint Fd01 = 0xFD010000;

    /// <summary>The fixture plan with both allowed masters and one link to a SFBGS003.esm record (a medium master ref).</summary>
    static JsonObject Plan2()
    {
        var plan = RoundTripTests.FixturePlan();
        plan["masters"] = new JsonArray(JsonValue.Create("Starfield.esm"), JsonValue.Create("SFBGS003.esm"));
        var npc = plan["records"]!.AsArray().Select(r => r!.AsObject())
            .First(r => r["kind"]!.GetValue<string>() == "Npc" && r["keywords"] is JsonArray);
        npc["keywords"]!.AsArray().Add(JsonValue.Create("0008AB:SFBGS003.esm"));
        return plan;
    }

    static JsonObject AsEsm(JsonObject plan) =>
        JsonNode.Parse(plan.ToJsonString().Replace(":SkipTracer.esp\"", ":SkipTracer.esm\"").Replace("\"plugin\":\"SkipTracer.esp\"", "\"plugin\":\"SkipTracer.esm\""))!.AsObject();

    /// <summary>(signature, header FormID) of every record, group labels of the FormID-labelled group types.</summary>
    static (List<(string Sig, uint FormId)> Records, List<uint> Labels) Walk(byte[] b)
    {
        var recs = new List<(string, uint)>();
        var labels = new List<uint>();
        void Go(int pos, int end)
        {
            while (pos < end)
            {
                var sig = System.Text.Encoding.ASCII.GetString(b, pos, 4);
                var size = (int)BitConverter.ToUInt32(b, pos + 4);
                if (sig == "GRUP")
                {
                    var type = BitConverter.ToInt32(b, pos + 12);
                    if (type is 1 or 6 or 7 or 8 or 9 or 10) labels.Add(BitConverter.ToUInt32(b, pos + 8));
                    Go(pos + 24, pos + size);
                    pos += size;
                }
                else
                {
                    if (sig != "TES4") recs.Add((sig, BitConverter.ToUInt32(b, pos + 12)));
                    pos += 24 + size;
                }
            }
        }
        Go(0, b.Length);
        return (recs, labels);
    }

    static (string Esp, string Esm) WriteBoth(JsonObject plan)
    {
        var esp = RoundTripTests.WritePlan(plan, "SkipTracer.esp");
        var esm = Path.Combine(Path.GetDirectoryName(esp)!, "SkipTracer.esm");
        Io.WriteMediumMaster(esp, esm, plan, null);
        return (esp, esm);
    }

    [Fact]
    public void MutagenStillHasTheMediumListField()
    {
        // Pin guard: Mutagen 0.54.4 keeps its list of medium plugins in SeparatedMasterPackage._starfieldMasters.
        var key = ModKey.FromFileName("SkTr_FieldProbe.esm");
        MediumEncoding.Register(key);
        Assert.True(MediumEncoding.IsRegistered(key));
        MediumEncoding.Unregister(key);
        Assert.False(MediumEncoding.IsRegistered(key));
    }

    [Fact]
    public void OwnRecordHeadersAreFd01InTheEsmAnd01InTheWorkFile()
    {
        var plan = Plan2();
        var (esp, esm) = WriteBoth(plan);
        var ids = plan["records"]!.AsArray().Select(r => Convert.ToUInt32(r!["formId"]!.GetValue<string>(), 16)).OrderBy(x => x).ToList();
        var e = Walk(File.ReadAllBytes(esm)).Records;
        var p = Walk(File.ReadAllBytes(esp)).Records;
        Assert.Equal(ids.Count, e.Count);
        Assert.All(e, r => Assert.Equal(Fd01, r.FormId & 0xFFFF0000));
        Assert.Equal(ids, e.Select(r => r.FormId & 0xFFFF).OrderBy(x => x).ToList());
        // The work file is a plain .esp: own index = number of full masters (01), which is right for a full plugin.
        Assert.All(p, r => Assert.Equal(0x01000000u, r.FormId & 0xFFFF0000));
        var flags = BitConverter.ToUInt32(File.ReadAllBytes(esm), 8);
        Assert.Equal(0x401u, flags & 0x501u);
    }

    [Fact]
    public void FormIdLabelledGroupsAreReencodedToo()
    {
        var (_, esm) = WriteBoth(Plan2());
        var labels = Walk(File.ReadAllBytes(esm)).Labels;
        Assert.NotEmpty(labels); // the fixture's quest has topics, the topics have INFOs
        Assert.All(labels, l => Assert.Equal(Fd01, l & 0xFFFF0000));
    }

    [Fact]
    public void OnlyFlagsAndOwnFormIdsChange()
    {
        // Every byte that differs between the work file and the .esm is in the TES4 flags or is the top half of an own
        // FormID: 00 01 (01xxxxxx) -> 01 FD (FD01xxxx). Same length; the SFBGS003.esm link (FD0008AB) and every
        // Starfield.esm link (00xxxxxx) are unchanged. Mirrors tools/records/recordslib/esp.py check_reencode.
        var (espPath, esmPath) = WriteBoth(Plan2());
        var a = File.ReadAllBytes(espPath);
        var b = File.ReadAllBytes(esmPath);
        Assert.Equal(a.Length, b.Length);
        int pairs = 0;
        for (int i = 0; i < a.Length; i++)
        {
            if (a[i] == b[i]) continue;
            if (i >= 8 && i < 12) continue; // TES4 flags
            Assert.True(i + 1 < a.Length && a[i] == 0x00 && a[i + 1] == 0x01 && b[i] == 0x01 && b[i + 1] == 0xFD,
                $"unexpected byte change at offset {i}: {a[i]:X2} -> {b[i]:X2}");
            pairs++;
            i++;
        }
        var headers = Walk(b).Records.Count;
        Assert.True(pairs > headers, $"{pairs} re-encoded FormIDs, want more than the {headers} record headers (field links too)");
        var medLink = BitConverter.GetBytes(0xFD0008ABu);
        Assert.True(IndexOf(b, medLink) >= 0, "the SFBGS003.esm link FD0008AB is missing from the .esm");
        Assert.True(IndexOf(a, medLink) >= 0, "the SFBGS003.esm link FD0008AB is missing from the work file");
    }

    static int IndexOf(byte[] hay, byte[] needle)
    {
        for (int i = 0; i + needle.Length <= hay.Length; i++)
            if (hay.AsSpan(i, needle.Length).SequenceEqual(needle)) return i;
        return -1;
    }

    [Fact]
    public void EsmReadsBackEqualToThePlan()
    {
        var plan = Plan2();
        var (_, esm) = WriteBoth(plan);
        var asEsm = AsEsm(plan);
        var dump = RoundTripTests.DumpOf(esm, asEsm);
        Assert.Empty(RoundTripTests.Diff(asEsm, dump));
        Assert.Equal("401", dump["headerFlags"]!.GetValue<string>());
        Assert.Equal("[\"Starfield.esm\",\"SFBGS003.esm\"]", dump["masters"]!.ToJsonString());
    }

    [Fact]
    public void WritingTheEsmTwiceGivesIdenticalBytes()
    {
        var plan = Plan2();
        var (_, a) = WriteBoth(plan);
        var (_, b) = WriteBoth(plan);
        Assert.Equal(File.ReadAllBytes(a), File.ReadAllBytes(b));
    }

    [Fact]
    public void WithoutRegistrationMutagenWritesTheFullStyle()
    {
        // The finding behind the change (Mutagen 0.54.4, unregistered plugin): a medium-flagged write still puts own
        // records under the full index 01, the form SF1Edit reports as a HITME. A key no other test registers.
        var plan = JsonNode.Parse(Plan2().ToJsonString().Replace(":SkipTracer.esp\"", ":SkTr_Unregistered.esp\""))!.AsObject();
        plan["plugin"] = "SkTr_Unregistered.esp";
        var path = RoundTripTests.Temp("SkTr_Unregistered.esp");
        var mod = RecordWriter.Build(plan);
        mod.IsMaster = true;
        mod.IsMediumMaster = true;
        Assert.False(MediumEncoding.IsRegistered(mod.ModKey));
        Io.Write(mod, plan, path, null);
        Assert.All(Walk(File.ReadAllBytes(path)).Records, r => Assert.Equal(0x01000000u, r.FormId & 0xFF000000));
    }

    [Fact]
    public void OwnObjectIdAboveFfffIsRefused()
    {
        var plan = Plan2();
        var g = plan["records"]!.AsArray().Select(r => r!.AsObject()).First(r => r["kind"]!.GetValue<string>() == "Global");
        g["formId"] = "010000";
        var esp = RoundTripTests.WritePlan(plan, "SkipTracer.esp");
        var esm = Path.Combine(Path.GetDirectoryName(esp)!, "SkipTracer.esm");
        var e = Assert.Throws<InvalidDataException>(() => Io.WriteMediumMaster(esp, esm, plan, null));
        Assert.StartsWith("E_RANGE", e.Message);
        Assert.False(File.Exists(esm));
    }

    [Fact]
    public void NameRuleAndPlainWorkFileAreEnforced()
    {
        var plan = Plan2();
        var esp = RoundTripTests.WritePlan(plan, "SkipTracer.esp");
        var dir = Path.GetDirectoryName(esp)!;
        Assert.StartsWith("E_CONVERT_NAME", Assert.Throws<ArgumentException>(() => Io.WriteMediumMaster(esp, Path.Combine(dir, "Other.esm"), plan, null)).Message);
        var esm = Path.Combine(dir, "SkipTracer.esm");
        Io.WriteMediumMaster(esp, esm, plan, null);
        var again = Path.Combine(dir, "again", "SkipTracer.esp");
        Directory.CreateDirectory(Path.GetDirectoryName(again)!);
        File.Copy(esm, again);
        Assert.StartsWith("E_FLAGS", Assert.Throws<InvalidDataException>(() => Io.WriteMediumMaster(again, Path.Combine(dir, "again", "SkipTracer.esm"), plan, null)).Message);
    }
}
