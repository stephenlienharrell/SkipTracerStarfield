// Tests of the WP-016 ship tool on synthetic masters: a fake Starfield.esm (the AVIFs, the condition form, the module
// and the two ship templates under their real FormIDs and EditorIDs) and a fake BlueprintShips-Starfield.esm that
// overrides the Razorleaf template (as the real one does), written by Mutagen into a temp Data folder. The real spec
// (tests/gates/WP-016/bor/proto/ships.json) runs against them, so a spec edit that the tool cannot apply fails here
// before the PC run. No game files are needed.
using System.Text.Json.Nodes;
using Mutagen.Bethesda;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Starfield;
using Noggog;
using Proto016Ships;
using Xunit;

namespace Proto016Ships.Tests;

[CollectionDefinition(Name)]
public class MutagenStatic { public const string Name = "Mutagen static state"; }

[Collection(MutagenStatic.Name)]
public class ShipToolTests : IDisposable
{
    const StarfieldRelease R = StarfieldRelease.Starfield;
    static readonly ModKey Sf = ModKey.FromFileName("Starfield.esm");
    static readonly ModKey Bp = ModKey.FromFileName("BlueprintShips-Starfield.esm");
    static readonly ModKey Proto = ModKey.FromFileName("SkTr_Proto_WP016.esm");
    static FormKey K(uint id) => new(Sf, id);

    readonly string _tmp = Path.Combine(Path.GetTempPath(), "wp016-" + Guid.NewGuid().ToString("N"));
    string Data => Path.Combine(_tmp, "Data");
    string In => Path.Combine(_tmp, "in", "SkTr_Proto_WP016.esm");
    string Out => Path.Combine(_tmp, "out");

    public ShipToolTests()
    {
        Directory.CreateDirectory(Data);
        Directory.CreateDirectory(Path.GetDirectoryName(In)!);
    }

    public void Dispose() { try { Directory.Delete(_tmp, true); } catch { } }

    public static string RepoRoot()
    {
        var d = new DirectoryInfo(AppContext.BaseDirectory);
        while (d != null && !Directory.Exists(Path.Combine(d.FullName, "tools", "records"))) d = d.Parent;
        return d?.FullName ?? throw new DirectoryNotFoundException("repo root (tools/records) not found above " + AppContext.BaseDirectory);
    }

    static JsonObject RealSpec() =>
        JsonNode.Parse(File.ReadAllText(Path.Combine(RepoRoot(), "tests", "gates", "WP-016", "bor", "proto", "ships.json")))!.AsObject();

    static ObjectProperty Prop(FormKey av, float v) => new() { ActorValue = new FormLink<IActorValueInformationGetter>(av), Value = v };

    static GenericBaseForm Module(FormKey fk, string edid, params ObjectProperty[] props)
    {
        var g = new GenericBaseForm(fk, R) { EditorID = edid };
        g.Components.Add(new FullNameComponent { Name = edid });
        var sheet = new PropertySheetComponent { Properties = new ExtendedList<ObjectProperty>(props) };
        g.Components.Add(sheet);
        return g;
    }

    static GenericBaseForm Ship(FormKey fk, string edid, FormKey[] parts, params ObjectProperty[] props)
    {
        var g = Module(fk, edid, props);
        var bp = new BlueprintComponent { Items = new ExtendedList<BlueprintComponentItem>() };
        uint id = 0;
        foreach (var p in parts) bp.Items.Add(new BlueprintComponentItem { BaseItem = new FormLink<IGenericBaseFormGetter>(p), PartID = id++ });
        g.Components.Add(bp);
        g.Components.Add(new PapyrusScriptsComponent());
        return g;
    }

    /// <summary>Writes the fake masters and the generator-like proto plugin. extraPartFrom: a module of another
    /// plugin put into the Razorleaf override (the E_MASTER case).</summary>
    void WriteFixtures(ModKey? extraPartFrom = null)
    {
        var sf = new StarfieldMod(Sf, R) { IsMaster = true };
        foreach (var (id, e) in new[] { (0x057F53u, "MS04_MantisShip_PartCount"), (0x0C55B1u, "SpaceshipRegistration"), (0x278988u, "SpaceshipEnginePartMaxForwardSpeed"), (0x00ACDBu, "SpaceshipPartMass") })
            sf.ActorValueInformation.Add(new ActorValueInformation(K(id), R) { EditorID = e, Name = e });
        sf.ConditionRecords.Add(new ConditionRecord(K(0x057F54), R) { EditorID = "MS04_Player_MantisCheck" });
        var hold = K(0x26512F); var brace = K(0x233186);
        sf.GenericBaseForms.Add(Module(hold, "SMS_CargoShielded_Sextant_100CM_Ballast", Prop(K(0x00ACDB), 40f)));
        sf.GenericBaseForms.Add(Module(brace, "SMS_Struct_Stroud_EngBrace_A", Prop(K(0x00ACDB), 5f)));
        sf.GenericBaseForms.Add(Ship(K(0x02CC6C), "MantisShip_Template", new[] { brace }, Prop(K(0x057F53), 1f)));
        sf.GenericBaseForms.Add(Ship(K(0x054511), "SE_ZW15LegendaryEclipticShipBuilt_Template", new[] { brace, hold }));
        sf.BeginWrite.ToPath(Path.Combine(Data, "Starfield.esm")).WithNoLoadOrder().Write();

        var bp = new StarfieldMod(Bp, R) { IsMaster = true };
        var parts = new List<FormKey> { brace, hold, brace };
        if (extraPartFrom is ModKey ok)
        {
            var o = new StarfieldMod(ok, R) { IsMaster = true };
            o.GenericBaseForms.Add(Module(new FormKey(ok, 0x000800), "OtherModule"));
            o.BeginWrite.ToPath(Path.Combine(Data, ok.FileName.String)).WithLoadOrder(Sf, ok).WithDataFolder(Data).Write();
            parts.Add(new FormKey(ok, 0x000800));
        }
        bp.GenericBaseForms.Add(Ship(K(0x02CC6C), "MantisShip_Template", parts.ToArray(), Prop(K(0x057F53), 1f), Prop(K(0x00ACDB), 9f)));
        var lo = extraPartFrom is ModKey ek ? new[] { Sf, ek, Bp } : new[] { Sf, Bp };
        bp.BeginWrite.ToPath(Path.Combine(Data, Bp.FileName.String)).WithLoadOrder(lo).WithDataFolder(Data).Write();

        var proto = new StarfieldMod(Proto, R) { IsMaster = true, IsMediumMaster = true };
        proto.Quests.Add(new Quest(new FormKey(Proto, 0x001200), R) { EditorID = "SkTr_Proto016_Harness" });
        proto.ModHeader.Stats.NextFormID = 0x1201;
        SkTrRecords.MediumEncoding.Register(Proto);
        proto.BeginWrite.ToPath(In).WithLoadOrder(Sf).WithDataFolder(Data).WithExtraIncludedMasters(Sf).NoNextFormIDProcessing().Write();
    }

    static IStarfieldModDisposableGetter ReadOut(string path, string data) =>
        StarfieldMod.Create(R).FromPath(path).WithLoadOrder(Sf).WithDataFolder(data).Construct();

    [Fact]
    public void RealSpecBuildsEveryRecordFromTheWinningTemplate()
    {
        WriteFixtures();
        var res = ShipTool.Build(Spec.Parse(RealSpec()), In, Out, Data);
        Assert.Equal(new[] { "Starfield.esm" }, res.Masters);
        Assert.Equal(6, res.Added);
        Assert.Equal(7, res.Records);
        using var o = ReadOut(Path.Combine(Out, "SkTr_Proto_WP016.esm"), Data);
        Assert.True(o.ModHeader.Flags.HasFlag(StarfieldModHeader.HeaderFlag.Medium));
        var g = o.GenericBaseForms.ToDictionary(x => x.EditorID!);
        var modAv = new FormKey(Proto, 0x1210);
        // the module copies: our AV / the Mantis AV set to 1 next to the vanilla mass entry
        var m1 = g["SkTr_Proto016_ModTestAV"].Components.OfType<IPropertySheetComponentGetter>().Single().Properties!;
        Assert.Contains(m1, p => p.ActorValue.FormKey == modAv && p.Value == 1f);
        Assert.Contains(m1, p => p.ActorValue.FormKey == K(0x00ACDB) && p.Value == 40f);
        var m2 = g["SkTr_Proto016_ModMantis"].Components.OfType<IPropertySheetComponentGetter>().Single().Properties!;
        Assert.Contains(m2, p => p.ActorValue.FormKey == K(0x057F53) && p.Value == 1f);
        // ship copies: from the BlueprintShips override (4 parts, mass 9), Mantis entry gone, one hold swapped
        foreach (var e in new[] { "SkTr_Proto016_ShipPlain", "SkTr_Proto016_ShipModAV", "SkTr_Proto016_ShipModMantis" })
        {
            var s = g[e];
            var sheet = s.Components.OfType<IPropertySheetComponentGetter>().Single().Properties!;
            Assert.DoesNotContain(sheet, p => p.ActorValue.FormKey == K(0x057F53));
            Assert.Contains(sheet, p => p.ActorValue.FormKey == K(0x00ACDB) && p.Value == 9f);
            Assert.Equal(3, s.Components.OfType<IBlueprintComponentGetter>().Single().Items!.Count);
            Assert.Empty(s.Components.OfType<IPapyrusScriptsComponentGetter>());
            Assert.StartsWith("SkTr Proto016", s.Components.OfType<IFullNameComponentGetter>().Single().Name?.String);
        }
        var items = g["SkTr_Proto016_ShipModAV"].Components.OfType<IBlueprintComponentGetter>().Single().Items!;
        Assert.Single(items, i => i.BaseItem.FormKey == new FormKey(Proto, 0x1211));
        Assert.Equal(0, items.Count(i => i.BaseItem.FormKey == K(0x26512F))); // the override's one hold is swapped; the rest are braces
        Assert.DoesNotContain(g["SkTr_Proto016_ShipPlain"].Components.OfType<IBlueprintComponentGetter>().Single().Items!, i => i.BaseItem.FormKey.ModKey == Proto);
        var mm = g["SkTr_Proto016_ShipModMantis"].Components.OfType<IBlueprintComponentGetter>().Single().Items!;
        Assert.Single(mm, i => i.BaseItem.FormKey == new FormKey(Proto, 0x1212));
        // our AVIF copy
        var av = o.ActorValueInformation.Single();
        Assert.Equal("SkTr_Proto016_ModuleAV", av.EditorID);
        Assert.Equal(modAv, av.FormKey);
        // the report names the winning source of each ship copy and the facts
        var recs = res.Report["records"]!.AsArray().Select(x => x!.AsObject()).ToList();
        Assert.All(recs.Where(r => r["op"]!.GetValue<string>() == "copyShip"), r => Assert.Equal("BlueprintShips-Starfield.esm", r["winner"]!.GetValue<string>()));
        Assert.Equal(7, res.Report["facts"]!.AsArray().Count);
        Assert.All(res.Report["facts"]!.AsArray(), f => Assert.True(f!["ok"]!.GetValue<bool>()));
    }

    /// <summary>End to end with the records generator's real output (the harness quest built from
    /// tests/gates/WP-016/bor/proto by sktr_records.py build --data none): tools/gates/wp-016/run-shiptool-tests.mjs
    /// builds it and passes its path in WP016_GENERATED_ESM; without it the test fails, so the gate cannot skip it.</summary>
    [Fact]
    public void GeneratorOutputTakesTheShipRecords()
    {
        var gen = Environment.GetEnvironmentVariable("WP016_GENERATED_ESM");
        Assert.False(string.IsNullOrEmpty(gen), "WP016_GENERATED_ESM is not set (run tools/gates/wp-016/run-shiptool-tests.mjs)");
        Assert.True(File.Exists(gen), gen);
        WriteFixtures();
        File.Copy(gen!, In, true);
        var res = ShipTool.Build(Spec.Parse(RealSpec()), In, Out, Data);
        Assert.Equal(6, res.Added);
        Assert.Equal(7, res.Records);
        using var o = ReadOut(Path.Combine(Out, "SkTr_Proto_WP016.esm"), Data);
        var q = Assert.Single(o.Quests);
        Assert.Equal("SkTr_Proto016_Harness", q.EditorID);
        Assert.Equal(0x1200u, q.FormKey.ID);
        var script = Assert.Single(q.VirtualMachineAdapter!.Scripts);
        Assert.Equal("SkTr_Proto016_Harness", script.Name);
        Assert.Equal(22, script.Properties.Count);
        Assert.True(o.ModHeader.Stats.NextFormID >= 0x1216);
    }

    [Fact]
    public void OwnRecordsAreEncodedMediumInTheBytes()
    {
        WriteFixtures();
        ShipTool.Build(Spec.Parse(RealSpec()), In, Out, Data);
        var b = File.ReadAllBytes(Path.Combine(Out, "SkTr_Proto_WP016.esm"));
        // every GBFM/AVIF/QUST record header FormID of ours is FD00xxxx (no medium master before us) in 1200-12FF
        var ids = new List<uint>();
        void Go(int pos, int end)
        {
            while (pos < end)
            {
                var sig = System.Text.Encoding.ASCII.GetString(b, pos, 4);
                var size = (int)BitConverter.ToUInt32(b, pos + 4);
                if (sig == "GRUP") { Go(pos + 24, pos + size); pos += size; }
                else { if (sig is "GBFM" or "AVIF" or "QUST") ids.Add(BitConverter.ToUInt32(b, pos + 12)); pos += 24 + size; }
            }
        }
        Go(0, b.Length);
        Assert.Equal(7, ids.Count);
        Assert.All(ids, id => Assert.InRange(id, 0xFD001200u, 0xFD0012FFu));
    }

    [Fact]
    public void LinkToAPluginOutsideTheAllowedMastersIsRefused()
    {
        WriteFixtures(ModKey.FromFileName("OtherShips.esm"));
        var spec = RealSpec();
        spec["sources"] = new JsonArray("Starfield.esm", "OtherShips.esm", "BlueprintShips-Starfield.esm");
        var e = Assert.Throws<InvalidDataException>(() => ShipTool.Build(Spec.Parse(spec), In, Out, Data));
        Assert.StartsWith("E_MASTER", e.Message);
        Assert.Contains("OtherShips.esm", e.Message);
    }

    [Fact]
    public void FormIdOutsideTheBlockIsRefused()
    {
        var spec = RealSpec();
        spec["records"]![0]!["formId"] = "001300";
        var e = Assert.Throws<InvalidDataException>(() => Spec.Parse(spec));
        Assert.StartsWith("E_BLOCK", e.Message);
    }

    [Fact]
    public void SwapOfAMissingPartIsRefused()
    {
        WriteFixtures();
        var spec = RealSpec();
        spec["records"]![4]!["swapPart"]!["count"] = 5;
        var e = Assert.Throws<InvalidDataException>(() => ShipTool.Build(Spec.Parse(spec), In, Out, Data));
        Assert.StartsWith("E_SWAP", e.Message);
    }

    [Fact]
    public void WrongFactIsRefused()
    {
        WriteFixtures();
        var spec = RealSpec();
        spec["facts"]![2]!["editorId"] = "SpaceshipRegistrationX";
        var e = Assert.Throws<InvalidDataException>(() => ShipTool.Build(Spec.Parse(spec), In, Out, Data));
        Assert.StartsWith("E_FACT", e.Message);
    }

    [Fact]
    public void UnknownFieldAndBannedWordAreRefused()
    {
        var spec = RealSpec();
        spec["records"]![1]!["colour"] = "red";
        Assert.StartsWith("E_SPEC", Assert.Throws<InvalidDataException>(() => Spec.Parse(spec)).Message);
        var spec2 = RealSpec();
        spec2["records"]![1]!["editorId"] = "SkTr_" + "Nem" + "esisModule";
        Assert.Contains("D131", Assert.Throws<InvalidDataException>(() => Spec.Parse(spec2)).Message);
    }
}
