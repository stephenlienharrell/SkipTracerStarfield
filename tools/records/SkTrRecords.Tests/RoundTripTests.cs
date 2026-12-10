// In-memory round trips of the generator: plan -> Mutagen -> .esp bytes -> Mutagen read -> dump == plan.
// No game files: master styles come from the plan (KnownMasters). Fixture plan: built by
// tools/records/tests/make_fixtures.py from tools/records/examples (the copyFrom NPC dropped, it needs game data).
using System.Text.Json.Nodes;
using Mutagen.Bethesda.Plugins;
using Xunit;

namespace SkTrRecords.Tests;

public class RoundTripTests
{
    static string RepoRoot()
    {
        var d = new DirectoryInfo(AppContext.BaseDirectory);
        while (d != null && !File.Exists(Path.Combine(d.FullName, "tools", "records", "records.config.json"))) d = d.Parent;
        return d?.FullName ?? throw new DirectoryNotFoundException("repo root (tools/records/records.config.json) not found");
    }

    static JsonObject FixturePlan() =>
        Plan.Load(Path.Combine(RepoRoot(), "tests", "gates", "WP-141", "records", "fixtures", "verify", "plan.json"));

    static string Temp(string name)
    {
        var dir = Path.Combine(Path.GetTempPath(), "sktr-records-tests", Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(dir);
        return Path.Combine(dir, name);
    }

    static string WritePlan(JsonObject plan, string fileName)
    {
        var path = Temp(fileName);
        Io.Write(RecordWriter.Build(plan), plan, path, null);
        return path;
    }

    static JsonObject DumpOf(string path, JsonObject plan)
    {
        using var mod = Io.Read(path, plan, null);
        return RecordDumper.Dump(mod);
    }

    /// <summary>Every field of every planned record equals the dump (floats to float32 precision).</summary>
    static List<string> Diff(JsonObject plan, JsonObject dump)
    {
        var errors = new List<string>();
        var got = dump["records"]!.AsArray().ToDictionary(r => r!["formId"]!.GetValue<string>(), r => r!.AsObject());
        foreach (var rn in plan["records"]!.AsArray())
        {
            var r = rn!.AsObject();
            var id = r["formId"]!.GetValue<string>();
            if (!got.Remove(id, out var d)) { errors.Add($"missing record {id}"); continue; }
            foreach (var (k, v) in r)
            {
                if (k == "copyFrom") continue;
                Same($"{r["editorId"]}.{k}", v, d[k], errors);
            }
        }
        errors.AddRange(got.Keys.Select(k => $"extra record {k}"));
        return errors;
    }

    static void Same(string path, JsonNode? want, JsonNode? got, List<string> errors)
    {
        switch (want)
        {
            case null:
                if (got != null) errors.Add($"{path}: want null, got {got.ToJsonString()}");
                return;
            case JsonObject wo:
                if (got is not JsonObject go) { errors.Add($"{path}: want object, got {got?.ToJsonString()}"); return; }
                foreach (var (k, v) in wo) Same($"{path}.{k}", v, go[k], errors);
                return;
            case JsonArray wa:
                if (got is not JsonArray ga || ga.Count != wa.Count) { errors.Add($"{path}: want {wa.ToJsonString()}, got {got?.ToJsonString()}"); return; }
                for (var i = 0; i < wa.Count; i++) Same($"{path}[{i}]", wa[i], ga[i], errors);
                return;
            case JsonValue wv when AsNumber(wv) is { } wd && got is JsonValue gv && AsNumber(gv) is { } gd:
                // Plan numbers are parsed text, dump numbers are CLR values (uint, float...): compare as doubles.
                if (Math.Abs(wd - gd) > 1e-6 * Math.Max(1, Math.Abs(wd))) errors.Add($"{path}: want {wd}, got {gd}");
                return;
            default:
                if (got?.ToJsonString() != want.ToJsonString()) errors.Add($"{path}: want {want.ToJsonString()}, got {got?.ToJsonString()}");
                return;
        }
    }

    static double? AsNumber(JsonValue v) =>
        v.GetValueKind() == System.Text.Json.JsonValueKind.Number
            ? double.Parse(v.ToJsonString(), System.Globalization.CultureInfo.InvariantCulture)
            : null;

    [Fact]
    public void FixturePlanCoversEveryKind()
    {
        var kinds = FixturePlan()["records"]!.AsArray().Select(r => r!["kind"]!.GetValue<string>()).ToHashSet();
        foreach (var k in new[] { "Global", "Keyword", "Faction", "Message", "Quest", "DialogTopic", "DialogResponses", "Npc", "TerminalMenu", "Terminal" })
            Assert.Contains(k, kinds);
    }

    [Fact]
    public void WriteThenReadEqualsPlan()
    {
        var plan = FixturePlan();
        var path = WritePlan(plan, plan["plugin"]!.GetValue<string>());
        var dump = DumpOf(path, plan);
        Assert.Empty(Diff(plan, dump));
        Assert.Equal(plan["masters"]!.ToJsonString(), dump["masters"]!.ToJsonString());
    }

    [Fact]
    public void DeclaredMastersAreWrittenWithNoRecords()
    {
        // WP-004: the empty SkipTracer.esm lists exactly Starfield.esm and SFBGS003.esm (plugin/records/plugin.yaml
        // declares them; no record refers to either), in load order.
        var plan = FixturePlan();
        plan["records"] = new JsonArray();
        plan["fragmentSources"] = new JsonArray();
        plan["masters"] = new JsonArray(JsonValue.Create("Starfield.esm"), JsonValue.Create("SFBGS003.esm"));
        var path = WritePlan(plan, "SkipTracer.esp");
        var dump = DumpOf(path, plan);
        Assert.Equal("[\"Starfield.esm\",\"SFBGS003.esm\"]", dump["masters"]!.ToJsonString());
        Assert.Empty(dump["records"]!.AsArray());
    }

    [Fact]
    public void WorkFileHeaderIsPlainEspWithAllowedMasters()
    {
        var plan = FixturePlan();
        var bytes = File.ReadAllBytes(WritePlan(plan, plan["plugin"]!.GetValue<string>()));
        Assert.Equal("TES4", System.Text.Encoding.ASCII.GetString(bytes, 0, 4));
        var flags = BitConverter.ToUInt32(bytes, 8);
        Assert.Equal(0u, flags & 0x1);   // Master: set only by the mode-B convert
        Assert.Equal(0u, flags & 0x400); // Medium: likewise
        Assert.Equal(0u, flags & 0x100); // never Light
    }

    [Fact]
    public void WritingTwiceGivesIdenticalBytes()
    {
        var plan = FixturePlan();
        var a = File.ReadAllBytes(WritePlan(plan, "SkipTracer.esp"));
        var b = File.ReadAllBytes(WritePlan(plan, "SkipTracer.esp"));
        Assert.Equal(a, b);
    }

    [Fact]
    public void ConvertedEsmReadsBackWithTheSameRecords()
    {
        // Mode B convert (tools/records/recordslib/esp.py): set Master + Medium in the TES4 flags, nothing else.
        var plan = FixturePlan();
        var esp = WritePlan(plan, "SkipTracer.esp");
        var bytes = File.ReadAllBytes(esp);
        var flags = BitConverter.ToUInt32(bytes, 8) | 0x1u | 0x400u;
        BitConverter.GetBytes(flags).CopyTo(bytes, 8);
        var esm = Path.Combine(Path.GetDirectoryName(esp)!, "SkipTracer.esm");
        File.WriteAllBytes(esm, bytes);
        var asEsm = JsonNode.Parse(plan.ToJsonString().Replace(":SkipTracer.esp\"", ":SkipTracer.esm\""))!.AsObject();
        var dump = DumpOf(esm, asEsm);
        Assert.Empty(Diff(asEsm, dump));
        Assert.Equal("401", dump["headerFlags"]!.GetValue<string>());
    }

    [Fact]
    public void LostVmadPropertyIsCaughtByTheDiff()
    {
        // Positive control for the diff: drop one script property from the written mod, expect a difference.
        var plan = FixturePlan();
        var mod = RecordWriter.Build(plan);
        var quest = mod.Quests.First(q => q.VirtualMachineAdapter?.Scripts.Count > 0);
        quest.VirtualMachineAdapter!.Scripts[0].Properties.RemoveAt(0);
        var path = Temp("SkipTracer.esp");
        Io.Write(mod, plan, path, null);
        Assert.NotEmpty(Diff(plan, DumpOf(path, plan)));
    }

    [Fact]
    public void FragmentsMatchTheP5Shape()
    {
        var plan = FixturePlan();
        var mod = RecordWriter.Build(plan);
        var quest = mod.Quests.First(q => q.VirtualMachineAdapter?.Fragments.Count > 0);
        var vmad = quest.VirtualMachineAdapter!;
        Assert.StartsWith("Fragments:Quests:QF_", vmad.Script.Name);
        Assert.All(vmad.Fragments, f =>
        {
            Assert.Equal(vmad.Script.Name, f.ScriptName);
            Assert.Equal($"Fragment_Stage_{f.Stage:0000}_Item_00", f.FragmentName);
            Assert.Equal(1, f.Unknown2);
        });
    }

    [Fact]
    public void CopyFromWithoutGameDataFailsClearly()
    {
        var plan = FixturePlan();
        var recs = plan["records"]!.AsArray();
        recs.Add(new JsonObject
        {
            ["kind"] = "Npc", ["editorId"] = "SkTr_Test_Copy", ["formId"] = "00FFF0", ["name"] = null, ["shortName"] = null,
            ["race"] = null, ["template"] = null, ["useTemplateActors"] = null, ["copyFrom"] = "06631A:Starfield.esm",
            ["flags"] = null, ["factions"] = null, ["keywords"] = null, ["voice"] = null,
        });
        var e = Assert.Throws<InvalidDataException>(() => RecordWriter.Build(plan));
        Assert.StartsWith("E_NO_DATA", e.Message);
    }
}
