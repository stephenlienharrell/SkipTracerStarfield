// WP-006 generator extension on bor: our interior cells, placed references and the navmesh carry-over.
// Fixture plan: tests/gates/WP-006/fixtures/generator/plan.json (planned from cells-spec.json by make_plan.py; the
// cloud gate check-generator.mjs keeps it current). No game files: the terminal base is not a copy.
using System.Text.Json.Nodes;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Starfield;
using Xunit;

namespace SkTrRecords.Tests;

public class CellTests
{
    static string RepoRoot()
    {
        var d = new DirectoryInfo(AppContext.BaseDirectory);
        while (d != null && !File.Exists(Path.Combine(d.FullName, "tools", "records", "records.config.json"))) d = d.Parent;
        return d?.FullName ?? throw new DirectoryNotFoundException("repo root not found");
    }

    static JsonObject CellPlan() =>
        Plan.Load(Path.Combine(RepoRoot(), "tests", "gates", "WP-006", "fixtures", "generator", "plan.json"));

    static string Temp(string name)
    {
        var dir = Path.Combine(Path.GetTempPath(), "sktr-records-tests", Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(dir);
        return Path.Combine(dir, name);
    }

    static (string Path, JsonObject Dump) WriteAndDump(JsonObject plan)
    {
        var path = Temp("SkipTracer.esp");
        Io.Write(RecordWriter.Build(plan), plan, path, null);
        using var mod = Io.Read(path, plan, null);
        return (path, RecordDumper.Dump(mod));
    }

    static JsonObject Rec(JsonObject doc, string edid) =>
        doc["records"]!.AsArray().Select(r => r!.AsObject()).First(r => r["editorId"]?.GetValue<string>() == edid);

    static double[] Nums(JsonNode? a) => a!.AsArray().Select(v => double.Parse(v!.ToJsonString(), System.Globalization.CultureInfo.InvariantCulture)).ToArray();

    [Fact]
    public void ReflectedMembersExistInThisMutagenBuild()
    {
        // The members CellWriter reaches by reflection; a missing one would only fail at the first real build.
        var cell = new Cell(new FormKey(ModKey.FromFileName("SkipTracer.esp"), 0x900), StarfieldRelease.Starfield);
        Assert.NotNull(cell.GetType().GetProperty("Persistent"));
        Assert.NotNull(cell.GetType().GetProperty("NavigationMeshes"));
        Assert.NotNull(cell.GetType().GetProperty("LightingTemplate"));
        Assert.IsAssignableFrom<System.Collections.IList>(Reflect.GetValue(cell, "Persistent"));
        Assert.IsAssignableFrom<System.Collections.IList>(Reflect.GetValue(cell, "NavigationMeshes"));
        var placed = new PlacedObject(new FormKey(ModKey.FromFileName("SkipTracer.esp"), 0x901), StarfieldRelease.Starfield);
        Assert.NotNull(placed.GetType().GetProperty("Scale"));
        Assert.NotNull(typeof(Cell).Assembly.GetType("Mutagen.Bethesda.Starfield.NavigationMeshMixIn"));
    }

    [Fact]
    public void CellsAndRefsRoundTrip()
    {
        var plan = CellPlan();
        var (_, dump) = WriteAndDump(plan);
        var errors = new List<string>();
        foreach (var rn in plan["records"]!.AsArray())
        {
            var r = rn!.AsObject();
            var d = dump["records"]!.AsArray().Select(x => x!.AsObject()).FirstOrDefault(x => x["formId"]!.GetValue<string>() == r["formId"]!.GetValue<string>());
            if (d == null) { errors.Add("missing " + r["editorId"]); continue; }
            Assert.Equal(r["kind"]!.GetValue<string>(), d["kind"]!.GetValue<string>());
        }
        Assert.Empty(errors);
        var a = Rec(dump, "SkTr_Fx6_CellA");
        Assert.True(a["interior"]!.GetValue<bool>());
        Assert.Equal("Fixture Cell A", a["name"]!.GetValue<string>());
        Assert.Equal(0, a["navmeshCount"]!.GetValue<int>());
        var term = Rec(dump, "SkTr_Fx6_CellA_Term");
        Assert.Equal(Rec(plan, "SkTr_Fx6_CellA_Term")["base"]!.GetValue<string>(), term["base"]!.GetValue<string>());
        Assert.Equal(Rec(plan, "SkTr_Fx6_CellA_Term")["cell"]!.GetValue<string>(), term["cell"]!.GetValue<string>());
        Assert.Equal(new[] { 150.0, -200.5, 0.0 }, Nums(term["position"]));
        Assert.InRange(Nums(term["rotation"])[2], 89.999, 90.001);
        Assert.Equal("[\"Persistent\"]", term["flags"]!.ToJsonString());
        var off = Rec(dump, "SkTr_Fx6_CellA_Off");
        Assert.Equal("[\"InitiallyDisabled\",\"Persistent\"]", off["flags"]!.ToJsonString());
        Assert.InRange(Nums(new JsonArray(off["scale"]!.DeepClone()))[0], 1.999, 2.001);
        Assert.Equal("[]", Rec(dump, "SkTr_Fx6_CellA_Spawn01")["flags"]!.ToJsonString());
        // nothing else in the file (the diff of verify.py runs on the same dump in the build)
        Assert.Equal(plan["records"]!.AsArray().Count, dump["records"]!.AsArray().Count);
    }

    [Fact]
    public void InteriorCellsSitInTheirBlocks()
    {
        var mod = RecordWriter.Build(CellPlan());
        foreach (var c in CellWriter.AllCells(mod))
        {
            var block = mod.Cells.Records.First(b => b.SubBlocks.Any(sb => sb.Cells.Contains(c)));
            var sub = block.SubBlocks.First(sb => sb.Cells.Contains(c));
            Assert.Equal((int)(c.FormKey.ID % 10), block.BlockNumber);
            Assert.Equal((int)(c.FormKey.ID / 10 % 10), sub.BlockNumber);
        }
    }

    [Fact]
    public void NextFormIdOptionIsKept()
    {
        var plan = CellPlan();
        var mod = RecordWriter.Build(plan);
        mod.ModHeader.Stats.NextFormID = 0xA40;
        var path = Temp("SkipTracer.esp");
        Io.Write(mod, plan, path, null);
        using var back = Io.Read(path, plan, null);
        Assert.Equal(0xA40u, back.ModHeader.Stats.NextFormID);
    }

    [Fact]
    public void NavmeshImportRefusesASourceWithoutTheCell()
    {
        var plan = CellPlan();
        var mod = RecordWriter.Build(plan);
        // source: the same plan without its cells (a CK copy that lost them)
        var noCells = JsonNode.Parse(plan.ToJsonString())!.AsObject();
        var kept = new JsonArray(noCells["records"]!.AsArray().Where(r => r!["kind"]!.GetValue<string>() is not ("Cell" or "PlacedObject")).Select(r => r!.DeepClone()).ToArray());
        noCells["records"] = kept;
        var src = Temp("SkipTracer.esp");
        Io.Write(RecordWriter.Build(noCells), noCells, src, null);
        var e = Assert.Throws<InvalidDataException>(() => CellWriter.ImportNavmeshes(mod, plan, src, 0x800, 0x8FF));
        Assert.StartsWith("E_NAVMESH", e.Message);
    }

    [Fact]
    public void NavmeshImportRefusesACellWithNoNavmesh()
    {
        var plan = CellPlan();
        var (path, _) = WriteAndDump(plan); // the same plugin, no navmesh made yet
        var e = Assert.Throws<InvalidDataException>(() => CellWriter.ImportNavmeshes(RecordWriter.Build(plan), plan, path, 0x800, 0x8FF));
        Assert.Contains("has no navmesh", e.Message);
    }
}
