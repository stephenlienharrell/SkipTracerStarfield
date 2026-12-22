// In-memory tests of the WP-015 ship-record tool (leaf-wp-015.1 G3; the same tests run on bor in leaf-wp-015.2 A1).
// A synthetic "vanilla" pair stands in for the game files: Starfield.esm holds the ship GBFM, a module base form, a
// keyword and the pilot NPC; BlueprintShips-Starfield.esm holds the ship's blueprint cell (as the SF1Edit tree of the
// Camulus shows: its FLFM cells carry another plugin's load index). The tests show that a copy takes the cell along,
// remaps every inner link and so needs only Starfield.esm, and that without the cell the link (and the master) stays.
using Mutagen.Bethesda;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;
using Noggog;
using SkTrShips015;
using Xunit;

namespace SkTrShips015.Tests;

[CollectionDefinition(Name)]
public class MutagenStatic
{
    public const string Name = "Mutagen static state";
}

public sealed class Vanilla
{
    public readonly StarfieldMod Sf = new(ModKey.FromFileName("Starfield.esm"), StarfieldRelease.Starfield);
    public readonly StarfieldMod Bp = new(ModKey.FromFileName("BlueprintShips-Starfield.esm"), StarfieldRelease.Starfield);
    public readonly GenericBaseForm Ship;
    public readonly GenericBaseForm Module;
    public readonly Npc Pilot;
    public readonly Cell Interior;
    public readonly PlacedObject RefA;
    public readonly PlacedObject RefB;

    public Vanilla()
    {
        var kwInterior = new Keyword(new FormKey(Sf.ModKey, 0x0055E9), StarfieldRelease.Starfield) { EditorID = "SpaceshipLinkedInterior" };
        Sf.Keywords.Add(kwInterior);
        Module = new GenericBaseForm(new FormKey(Sf.ModKey, 0x000A01), StarfieldRelease.Starfield) { EditorID = "SMod_Cockpit" };
        Sf.GenericBaseForms.Add(Module);
        Pilot = new Npc(new FormKey(Sf.ModKey, 0x000A02), StarfieldRelease.Starfield) { EditorID = "Ship_AutopilotAI", Name = "Pilot" };
        // b24: a pilot script, so the captain copy has something to drop (the diff must name only Name and the VMAD)
        Pilot.VirtualMachineAdapter = new VirtualMachineAdapter();
        Pilot.VirtualMachineAdapter.Scripts.Add(new ScriptEntry { Name = "TestPilotScript" });
        Sf.Npcs.Add(Pilot);
        Interior = new Cell(new FormKey(Bp.ModKey, 0x000C01), StarfieldRelease.Starfield) { EditorID = "BlueprintInteriorTestShip", Flags = Cell.Flag.IsInteriorCell };
        RefA = new PlacedObject(new FormKey(Bp.ModKey, 0x000C02), StarfieldRelease.Starfield) { Position = new P3Float(1, 2, 3) };
        RefA.Base.SetTo(Module.FormKey);
        RefB = new PlacedObject(new FormKey(Bp.ModKey, 0x000C03), StarfieldRelease.Starfield) { Position = new P3Float(4, 5, 6) };
        RefB.Base.SetTo(Module.FormKey);
        RefB.XPWR.SetTo(RefA.FormKey); // a ref-to-ref link inside the cell
        Interior.Temporary.Add(RefA);
        Interior.Temporary.Add(RefB);
        Interior.ShipBlueprintSnapLinks ??= new ExtendedList<CellShipBlueprintSnapLink>();
        var snap = new CellShipBlueprintSnapLink { ParentNode = 1, LinkedNode = 2 };
        snap.ParentReference.SetTo(RefA.FormKey);
        snap.LinkedReference.SetTo(RefB.FormKey);
        Interior.ShipBlueprintSnapLinks.Add(snap);
        ShipCopier.AddInteriorCell(Bp, Interior);

        Ship = new GenericBaseForm(new FormKey(Sf.ModKey, 0x054511), StarfieldRelease.Starfield) { EditorID = "SE_ZW15LegendaryEclipticShipBuilt_Template" };
        Ship.Components.Add(new FullNameComponent { Name = "Ecliptic Battleship Camulus" });
        var bp = new BlueprintComponent();
        bp.Items ??= new ExtendedList<BlueprintComponentItem>();
        var item = new BlueprintComponentItem { PartID = 1 };
        item.BaseItem.SetTo(Module.FormKey);
        bp.Items.Add(item);
        Ship.Components.Add(bp);
        // b24: the weapon and equipment components as the SF1Edit tree of the Camulus shows them (weapon slots 225, 240,
        // 243 = blueprint part IDs; ESSF the essential flag), and a property sheet with a vanilla AV
        Ship.Components.Add(new SpaceshipWeaponBindingsComponent { Slot1 = 225, Slot2 = 240, Slot3 = 243 });
        Ship.Components.Add(new SpaceshipEquipmentComponent { ESSF = new MemorySlice<byte>(new byte[] { 0 }) });
        var av = new ActorValueInformation(new FormKey(Sf.ModKey, 0x000A03), StarfieldRelease.Starfield) { EditorID = "Invulnerable" };
        Sf.ActorValueInformation.Add(av);
        var ps = new PropertySheetComponent { Properties = new ExtendedList<ObjectProperty>() };
        var prop = new ObjectProperty { Value = 1f };
        prop.ActorValue.SetTo(av.FormKey);
        ps.Properties.Add(prop);
        Ship.Components.Add(ps);
        var ai = new SpaceshipAIActorComponent();
        ai.SpaceshipAIActor.SetTo(Pilot.FormKey);
        Ship.Components.Add(ai);
        var fl = new FormLinkDataComponent();
        fl.Links ??= new ExtendedList<FormLinkComponentLink>();
        var link = new FormLinkComponentLink();
        link.Keyword.SetTo(kwInterior.FormKey);
        link.LinkedForm.SetTo(Interior.FormKey);
        fl.Links.Add(link);
        Ship.Components.Add(fl);
        Sf.GenericBaseForms.Add(Ship);
    }

    public ICellGetter? CellOf(FormKey fk) => fk == Interior.FormKey ? Interior : null;
    public INpcGetter? Npc(FormKey fk) => fk == Pilot.FormKey ? Pilot : null;
}

[Collection(MutagenStatic.Name)]
public class CopierTests
{
    static readonly ModKey Target = ModKey.FromFileName("SkTr_Proto_WP015_Ships.esm");

    // b27 (D235): full cells are the copier's default; the b23-b26 childless tests below ask for CellChildren.None
    // explicitly (the explicit test option, the negative control of the bor boarding check)
    static (StarfieldMod Mod, CopyResult Res, Vanilla V, IdAllocator Ids) CopyWithCells(bool withCells = true, CellChildren children = CellChildren.None)
    {
        var v = new Vanilla();
        var mod = new StarfieldMod(Target, StarfieldRelease.Starfield);
        var ids = new IdAllocator(Target, 0x001100, 0x00117F);
        var res = ShipCopier.Copy(mod, new CopyRequest
        {
            Source = v.Ship,
            EditorId = "SkTr_Proto015_Camulus_A",
            Name = "Proto Camulus Copy",
            CellSource = withCells ? v.CellOf : _ => null,
            NpcSource = v.Npc,
            CaptainEditorId = "SkTr_Proto015_CaptainCamulus_A",
            CaptainName = "Proto Captain",
            Children = children,
        }, ids);
        return (mod, res, v, ids);
    }

    [Fact]
    public void CopyOwnsChildlessBlueprintCellsAndRemapsTheShipLinks()
    {
        // b23: the WP-016 design PROVEN on bor b22: the copy owns a copy of each blueprint cell record, without its
        // refs, navmeshes and snap links (a whole copy needs ~13,000 IDs for the two ships), and links it.
        var (mod, res, v, ids) = CopyWithCells();
        var ship = mod.GenericBaseForms.Single();
        Assert.Equal(res.Ship, ship.FormKey);
        Assert.InRange(ship.FormKey.ID, 0x001100u, 0x00117Fu);
        Assert.Equal("SkTr_Proto015_Camulus_A", ship.EditorID);
        Assert.Equal("Proto Camulus Copy", ship.Components.OfType<FullNameComponent>().Single().Name?.String);
        // the vanilla ship and its cell are untouched
        Assert.Equal("Ecliptic Battleship Camulus", v.Ship.Components.OfType<FullNameComponent>().Single().Name?.String);
        Assert.Equal(2, v.Interior.Temporary.Count);

        var cell = mod.Cells.Records.SelectMany(b => b.SubBlocks).SelectMany(s => s.Cells).Single();
        Assert.Equal(Target, cell.FormKey.ModKey);
        Assert.InRange(cell.FormKey.ID, 0x001100u, 0x00117Fu);
        Assert.Equal("SkTr_Proto015_Camulus_A_InteriorCell", cell.EditorID);
        Assert.Equal(cell.FormKey, ship.Components.OfType<FormLinkDataComponent>().Single().Links!.Single().LinkedForm.FormKey);
        Assert.Equal(new[] { cell.FormKey }, ShipCopier.CellLinks(ship));
        Assert.Equal(v.Interior.Flags, cell.Flags);                    // the cell record itself is the vanilla one
        Assert.Empty(cell.Temporary);
        Assert.Empty(cell.Persistent);
        Assert.Empty(cell.NavigationMeshes);
        Assert.Null(cell.ShipBlueprintSnapLinks);
        Assert.Equal((0, 0, 0), (res.RefsCopied, res.NavmeshesCopied, res.SnapLinks));
        Assert.Equal((2, 0, 1), (res.SourceRefs, res.SourceNavmeshes, res.SourceSnapLinks));
        Assert.Equal(1, res.BlueprintItems);
        Assert.Equal(3u, ids.Used);                                    // ship + cell + captain, nothing per ref

        var captain = mod.Npcs.Single();
        Assert.Equal(res.Captain, captain.FormKey);
        Assert.Equal("Proto Captain", captain.Name?.String);
        Assert.Equal(captain.FormKey, ship.Components.OfType<SpaceshipAIActorComponent>().Single().SpaceshipAIActor.FormKey);

        var origins = ShipCopier.LinkOrigins(mod, res.Records);
        Assert.DoesNotContain("BlueprintShips-Starfield.esm", origins.Keys);
        Assert.Contains("Starfield.esm", origins.Keys);
        Assert.Empty(ShipCopier.StaleLinks(mod, res, new[] { v.Ship.FormKey, v.Interior.FormKey, v.RefA.FormKey, v.RefB.FormKey, v.Pilot.FormKey }));
        Assert.Empty(res.UnresolvedCellLinks);
        Assert.Empty(res.CellLinksCleared);
    }

    [Fact]
    public void CellCopyClearsItsLinksOutsideTheAllowedMasters()
    {
        // WP-016 b22: the cell record may link one more record of the blueprint plugin (its location); the copy clears
        // it and lists it, while a link to Starfield.esm stays (control).
        var v = new Vanilla();
        var bpLoc = new Location(new FormKey(v.Bp.ModKey, 0x000C10), StarfieldRelease.Starfield) { EditorID = "BlueprintLoc" };
        v.Bp.Locations.Add(bpLoc);
        v.Interior.Location.SetTo(bpLoc.FormKey);
        var sfLight = new LightingTemplate(new FormKey(v.Sf.ModKey, 0x000A10), StarfieldRelease.Starfield) { EditorID = "VanillaLighting" };
        v.Sf.LightingTemplates.Add(sfLight);
        v.Interior.LightingTemplate.SetTo(sfLight.FormKey);
        var mod = new StarfieldMod(Target, StarfieldRelease.Starfield);
        var res = ShipCopier.Copy(mod, new CopyRequest { Source = v.Ship, EditorId = "SkTr_X", CellSource = v.CellOf, Children = CellChildren.None }, new IdAllocator(Target, 0x001100, 0x00117F));
        var cell = mod.Cells.Records.SelectMany(b => b.SubBlocks).SelectMany(s => s.Cells).Single();
        Assert.Equal(new[] { bpLoc.FormKey }, res.CellLinksCleared);
        Assert.True(cell.Location.IsNull);
        Assert.Equal(sfLight.FormKey, cell.LightingTemplate.FormKey);
        Assert.DoesNotContain("BlueprintShips-Starfield.esm", ShipCopier.LinkOrigins(mod, res.Records).Keys);
    }

    [Fact]
    public void WithoutTheCellTheLinkAndItsMasterStay()
    {
        // positive control for the test above: if the cell is not copied, the copy still needs BlueprintShips-Starfield.esm
        var (mod, res, v, _) = CopyWithCells(withCells: false);
        Assert.Equal(new[] { v.Interior.FormKey }, res.UnresolvedCellLinks);
        Assert.Contains("BlueprintShips-Starfield.esm", ShipCopier.LinkOrigins(mod, res.Records).Keys);
        Assert.Empty(mod.Cells.Records);
    }

    [Fact]
    public void StaleLinkCheckFindsAMissedRemap()
    {
        var (mod, res, v, _) = CopyWithCells();
        var ship = mod.GenericBaseForms.Single();
        ship.Components.OfType<FormLinkDataComponent>().Single().Links![0].LinkedForm.SetTo(v.Interior.FormKey); // undo the remap by hand
        var stale = ShipCopier.StaleLinks(mod, res, new[] { v.Interior.FormKey });
        Assert.Equal(new[] { $"{ship.FormKey} -> {v.Interior.FormKey}" }, stale);
    }

    [Fact]
    public void AllocatorRefusesToLeaveTheBlock()
    {
        var ids = new IdAllocator(Target, 0x0011FE, 0x0011FF);
        Assert.Equal(0x0011FEu, ids.Next().ID);
        Assert.Equal(0x0011FFu, ids.Next().ID);
        var e = Assert.Throws<InvalidOperationException>(() => ids.Next());
        Assert.StartsWith("E_BLOCK_FULL", e.Message);
    }

    [Fact]
    public void WrittenPluginIsAMediumMasterOnStarfieldOnlyAndTakesTheBlueprintFlag()
    {
        var (mod, res, _, _) = CopyWithCells();
        var dir = Directory.CreateTempSubdirectory("wp015-");
        var path = Path.Combine(dir.FullName, Target.FileName.String);
        Builder.WriteMedium(mod, path, null);
        var flags = Builder.ReadHeaderFlags(path);
        Assert.Equal(0x401u, flags & 0x401u);
        Assert.Equal(0u, flags & Program.BlueprintFlag);
        using (var back = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(path)
            .WithLoadOrder(Program.Starfield, Program.Sfbgs003, Program.Blueprint)
            .WithNoDataFolder().WithKnownMasters(new KeyedMasterStyle(Program.Starfield, MasterStyle.Full), new KeyedMasterStyle(Program.Sfbgs003, MasterStyle.Medium), new KeyedMasterStyle(Program.Blueprint, MasterStyle.Full))
            .Construct())
        {
            Assert.Equal(new[] { "Starfield.esm" }, back.ModHeader.MasterReferences.Select(m => m.Master.FileName.String).ToArray());
            Assert.Contains(back.GenericBaseForms, g => g.FormKey == res.Ship);
            var cell = back.Cells.SelectMany(b => b.SubBlocks).SelectMany(s => s.Cells).Single();
            Assert.Equal(Target, cell.FormKey.ModKey);
            Assert.Empty(cell.Temporary);                              // childless in the written file too
            Assert.Equal(new[] { cell.FormKey }, ShipCopier.CellLinks(back.GenericBaseForms.Single(g => g.FormKey == res.Ship)));
        }
        Builder.SetHeaderFlag(path, Program.BlueprintFlag);
        Assert.Equal(0xC01u, Builder.ReadHeaderFlags(path) & 0xC01u);
        dir.Delete(true);
    }

    /// <summary>A stand-in Data folder: Starfield.esm with three landing-marker furniture records, and
    /// BlueprintShips-Starfield.esm with two ship GBFMs whose exterior blueprint cells hold refs spanning 45 m and 75 m.</summary>
    static string LandingData()
    {
        var dir = Directory.CreateTempSubdirectory("wp015-land-").FullName;
        var sf = new StarfieldMod(ModKey.FromFileName("Starfield.esm"), StarfieldRelease.Starfield) { IsMaster = true };
        uint id = 0x000E01;
        foreach (var n in new[] { "ShipLandingMarker_40m_Small", "ShipLandingMarker_60m_Medium", "ShipLandingMarker_80m_Large" })
            sf.Furniture.Add(new Furniture(new FormKey(sf.ModKey, id++), StarfieldRelease.Starfield) { EditorID = n });
        var module = new GenericBaseForm(new FormKey(sf.ModKey, 0x000E10), StarfieldRelease.Starfield) { EditorID = "SMod_Hab" };
        sf.GenericBaseForms.Add(module);
        sf.WriteToBinary(Path.Combine(dir, "Starfield.esm"));
        var bp = new StarfieldMod(ModKey.FromFileName("BlueprintShips-Starfield.esm"), StarfieldRelease.Starfield) { IsMaster = true };
        uint bid = 0x000D01;
        foreach (var (name, span) in new[] { ("Small", 45f), ("Big", 75f) })
        {
            var cell = new Cell(new FormKey(bp.ModKey, bid++), StarfieldRelease.Starfield) { EditorID = "BlueprintExterior" + name, Flags = Cell.Flag.IsInteriorCell };
            foreach (var x in new[] { 0f, span / 2, span })
            {
                var r = new PlacedObject(new FormKey(bp.ModKey, bid++), StarfieldRelease.Starfield) { Position = new P3Float(x, 3, 0) };
                r.Base.SetTo(module.FormKey);
                cell.Temporary.Add(r);
            }
            ShipCopier.AddInteriorCell(bp, cell);
            var ship = new GenericBaseForm(new FormKey(bp.ModKey, bid++), StarfieldRelease.Starfield) { EditorID = "Ship" + name };
            var fl = new FormLinkDataComponent { Links = new ExtendedList<FormLinkComponentLink>() };
            var link = new FormLinkComponentLink();
            link.LinkedForm.SetTo(cell.FormKey);
            fl.Links.Add(link);
            ship.Components.Add(fl);
            bp.GenericBaseForms.Add(ship);
        }
        bp.BeginWrite.ToPath(Path.Combine(dir, "BlueprintShips-Starfield.esm")).WithLoadOrder(sf.ModKey, bp.ModKey).WithDataFolder(dir).Write();
        return dir;
    }

    [Fact]
    public void LandingMarkerIsPickedBySizeFromTheConfigList()
    {
        // b23: no furniture is named ShipLandingMarker; the plan lists the sized markers, each is resolved in
        // Starfield.esm and the landing ship gets the smallest pad >= its footprint + margin (45 + 10 -> 60 m), a ship
        // bigger than every pad the largest (75 + 10 -> 80 m); a name that is not in the data resolves to nothing.
        var dir = LandingData();
        var plan = System.Text.Json.Nodes.JsonNode.Parse("""
            {"ships":[{"key":"small","source":"000D05:BlueprintShips-Starfield.esm"},{"key":"big","source":"000D0A:BlueprintShips-Starfield.esm"}],
             "resolve":[
              {"key":"lmSmall","type":"Furniture","master":"Starfield.esm","forShip":"small","marginMetres":10,"candidates":[
                {"editorId":"ShipLandingMarker_40m_Small","metres":40},{"editorId":"ShipLandingMarker_60m_Medium","metres":60},
                {"editorId":"ShipLandingMarker_80m_Large","metres":80},{"editorId":"ShipLandingMarker","metres":50}]},
              {"key":"lmBig","type":"Furniture","master":"Starfield.esm","forShip":"big","marginMetres":10,"candidates":[
                {"editorId":"ShipLandingMarker_40m_Small","metres":40},{"editorId":"ShipLandingMarker_80m_Large","metres":80}]}]}
            """)!.AsObject();
        using (var game = GameData.Open(dir))
        {
            var res = Inspector.Resolve(game, plan);
            var small = res["lmSmall"]!.AsObject();
            Assert.Equal("ShipLandingMarker_60m_Medium", small["editorId"]!.GetValue<string>());
            Assert.Equal("000E02:Starfield.esm", small["formKey"]!.GetValue<string>());
            Assert.Equal(45.0, small["footprintMetres"]!.GetValue<double>());
            Assert.Null(small["candidates"]![3]!["formKey"]);          // the name the PC found missing stays unresolved
            var big = res["lmBig"]!.AsObject();
            Assert.Equal("ShipLandingMarker_80m_Large", big["editorId"]!.GetValue<string>());
            Assert.StartsWith("largest", big["rule"]!.GetValue<string>());
        }
        // Temp cleanup only: on Windows Mutagen's overlay can keep the stand-in .esm open after dispose
        // (bor b23). The asserts above are the test; a failed temp delete must not fail it.
        GC.Collect(); GC.WaitForPendingFinalizers();
        try { Directory.Delete(dir, true); } catch (IOException) { } catch (UnauthorizedAccessException) { }
    }

    [Fact]
    public void ModePluginHoldsOneGlobalAndNoMasters()
    {
        var plan = System.Text.Json.Nodes.JsonNode.Parse("{\"mode\":{\"file\":\"SkTr_Proto_WP015_Mode.esm\",\"formId\":\"0011F0\",\"editorId\":\"SkTr_Proto015_Mode\"}}")!.AsObject();
        var dir = Directory.CreateTempSubdirectory("wp015-mode-");
        var path = Builder.WriteMode(plan, 4, dir.FullName);
        using (var back = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(path).WithNoLoadOrder().Construct())
        {
            Assert.Empty(back.ModHeader.MasterReferences);
            var g = back.Globals.Single();
            Assert.Equal(0x0011F0u, g.FormKey.ID);
            Assert.Equal("SkTr_Proto015_Mode", g.EditorID);
            Assert.Equal(4f, ((Global)g.DeepCopy()).Data);
        }
        dir.Delete(true);
    }

    // ------------------------------------------------------------------ b24: pilot variants and the copy-vs-vanilla diff

    static StarfieldMod WriteAndRead(StarfieldMod mod, string dir)
    {
        var path = Path.Combine(dir, mod.ModKey.FileName.String);
        Builder.WriteMedium(mod, path, null);
        using var back = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(path)
            .WithLoadOrder(Program.Starfield, Program.Sfbgs003, Program.Blueprint)
            .WithNoDataFolder().WithKnownMasters(new KeyedMasterStyle(Program.Starfield, MasterStyle.Full), new KeyedMasterStyle(Program.Sfbgs003, MasterStyle.Medium), new KeyedMasterStyle(Program.Blueprint, MasterStyle.Full))
            .Construct();
        return (StarfieldMod)back.DeepCopy();
    }

    static Dictionary<FormKey, FormKey> Back(CopyResult res, Vanilla v)
    {
        var m = new Dictionary<FormKey, FormKey> { [res.Ship] = v.Ship.FormKey };
        foreach (var c in res.Cells) m[c.Copy] = c.Source;
        if (res.Captain != null) m[res.Captain.Value] = v.Pilot.FormKey;
        return m;
    }

    [Fact]
    public void WrittenCopyDiffersFromVanillaOnlyInTheNameAndTheCaptainOnlyInNameAndScripts()
    {
        // b24 (bor): the copies fly but do no damage. Read back from the written bytes, the copy's weapon bindings,
        // equipment, property sheet, blueprint items and pilot link equal the vanilla record once our own links are
        // mapped back; the only difference is the name we gave it. The captain differs from the vanilla pilot only in
        // name and the dropped script.
        var (mod, res, v, _) = CopyWithCells();
        var dir = Directory.CreateTempSubdirectory("wp015-diff-");
        var back = WriteAndRead(mod, dir.FullName);
        var ship = back.GenericBaseForms.Single(g => g.FormKey == res.Ship);
        var diff = RecordDiff.Diff(v.Ship, ship, Back(res, v));
        Assert.Equal(new[] { "Components[0 FullNameComponent].Name" }, diff);
        var cap = back.Npcs.Single(n => n.FormKey == res.Captain);
        var capDiff = RecordDiff.Diff(v.Pilot, cap, Back(res, v));
        Assert.Equal(new[] { "Name", "VirtualMachineAdapter" }, capDiff.OrderBy(x => x, StringComparer.Ordinal).ToArray());
        Assert.Equal(new[] { "TestPilotScript" }, RecordDiff.ScriptNames(v.Pilot));
        dir.Delete(true);
    }

    [Fact]
    public void DiffNamesAChangedWeaponBindingAndAnUnmappedPilot()
    {
        // positive control of the test above: one changed weapon slot is named by its path, and without the
        // captain-to-pilot mapping the pilot link is named too
        var (mod, res, v, _) = CopyWithCells();
        var ship = mod.GenericBaseForms.Single();
        ship.Components.OfType<SpaceshipWeaponBindingsComponent>().Single().Slot2 = 241;
        var diff = RecordDiff.Diff(v.Ship, ship, Back(res, v));
        Assert.Contains(diff, d => d.EndsWith("SpaceshipWeaponBindingsComponent].Slot2"));
        Assert.DoesNotContain(diff, d => d.EndsWith("].Slot1"));
        var noCaptain = Back(res, v);
        noCaptain.Remove(res.Captain!.Value);
        Assert.Contains(RecordDiff.Diff(v.Ship, ship, noCaptain), d => d.EndsWith("SpaceshipAIActorComponent].SpaceshipAIActor"));
    }

    [Fact]
    public void VanillaPilotVariantKeepsTheVanillaPilotLink()
    {
        // b24: the pilot variant is our copy (own childless cells) whose pilot link still names the vanilla pilot: no
        // captain copy, nothing else changed; the normal copy (control) names our captain.
        var v = new Vanilla();
        var mod = new StarfieldMod(Target, StarfieldRelease.Starfield);
        var ids = new IdAllocator(Target, 0x001100, 0x00117F);
        var res = ShipCopier.Copy(mod, new CopyRequest { Source = v.Ship, EditorId = "SkTr_Proto015_CamulusVanillaPilot_A", Name = "Proto Camulus Vanilla Pilot",
            CellSource = v.CellOf, NpcSource = v.Npc, CaptainEditorId = null, Children = CellChildren.None }, ids);
        var ship = mod.GenericBaseForms.Single();
        Assert.Null(res.Captain);
        Assert.Empty(mod.Npcs);
        Assert.Equal(2u, ids.Used);                                    // ship + cell
        Assert.Equal(v.Pilot.FormKey, ship.Components.OfType<SpaceshipAIActorComponent>().Single().SpaceshipAIActor.FormKey);
        Assert.Equal(new[] { "Components[0 FullNameComponent].Name" }, RecordDiff.Diff(v.Ship, ship, Back(res, v)));
        var (mod2, res2, _, _) = CopyWithCells();
        Assert.Equal(res2.Captain, mod2.GenericBaseForms.Single().Components.OfType<SpaceshipAIActorComponent>().Single().SpaceshipAIActor.FormKey);
    }

    /// <summary>A stand-in Data folder shaped like the game: Starfield.esm holds the ship (no cell link), a module,
    /// the pilot NPC and the keyword; BlueprintShips-Starfield.esm holds the blueprint cell and the winning ship version
    /// that links it.</summary>
    static string ShipData(Action<Vanilla>? tweak = null)
    {
        var v = new Vanilla();
        tweak?.Invoke(v);
        var dir = Directory.CreateTempSubdirectory("wp015-build-").FullName;
        var sf = v.Sf;
        sf.IsMaster = true;
        var winner = (GenericBaseForm)v.Ship.DeepCopy();
        v.Ship.Components.RemoveAll(c => c is FormLinkDataComponent);   // the Starfield.esm version links no cell
        sf.WriteToBinary(Path.Combine(dir, "Starfield.esm"));
        var bp = v.Bp;
        bp.IsMaster = true;
        bp.GenericBaseForms.Add(winner);
        bp.BeginWrite.ToPath(Path.Combine(dir, "BlueprintShips-Starfield.esm")).WithLoadOrder(sf.ModKey, bp.ModKey).WithDataFolder(dir).Write();
        return dir;
    }

    static System.Text.Json.Nodes.JsonObject BuildPlan(bool variants) => System.Text.Json.Nodes.JsonNode.Parse("""
        {"pilotVariants": VARIANTS,
         "plugins": {"A": {"file": "SkTr_Proto_WP015_Ships.esm", "first": "001100", "last": "00117F", "formLists": ["SkTr_Proto015_Forms_A"],
                           "formListItems": [["camulus", "camulusCaptain", "camulusVanillaPilot"]]}},
         "ships": [
          {"key": "camulus", "source": "054511:Starfield.esm", "editorId": "SkTr_Proto015_Camulus", "name": "Proto Camulus Copy",
           "captainEditorId": "SkTr_Proto015_CaptainCamulus", "captainName": "Proto Captain Camulus", "plugins": ["A"]},
          {"key": "camulusVanillaPilot", "variant": "pilot", "pilot": "vanilla", "cells": "childless", "source": "054511:Starfield.esm",
           "editorId": "SkTr_Proto015_CamulusVanillaPilot", "name": "Proto Camulus Vanilla Pilot", "plugins": ["A"]}],
         "resolve": [], "travel": {"editorIdRegex": "ArrivalMarker"}, "landing": {"scanCap": 10}}
        """.Replace("VARIANTS", variants ? "true" : "false"))!.AsObject();

    [Fact]
    public void PilotVariantIsBuiltOnlyWithThePlanOptionAndTheBuildReportsTheDiff()
    {
        // the whole build path on stand-in game files: with "pilotVariants": true plugin A holds the variant, which the
        // read-back flies with the vanilla pilot, and the report's diff of each written ship against its vanilla source
        // lists nothing but the name; with false (control) the variant is skipped, its FormList entry is the XMarker
        // placeholder and is not counted as unresolved.
        var data = ShipData();
        try
        {
            using var game = GameData.Open(data);
            var on = Builder.Build(game, BuildPlan(true), Path.Combine(data, "on"), "winner", data);
            var a = on["plugins"]![0]!.AsObject();
            var copies = a["copies"]!.AsArray().ToDictionary(c => c!["key"]!.GetValue<string>(), c => c!.AsObject());
            Assert.Equal(new[] { "camulus", "camulusVanillaPilot" }, copies.Keys.OrderBy(k => k, StringComparer.Ordinal).ToArray());
            Assert.Equal("000A02:Starfield.esm", copies["camulusVanillaPilot"]["pilot"]!.GetValue<string>());
            Assert.Equal("pilot", copies["camulusVanillaPilot"]["variant"]!.GetValue<string>());
            Assert.Null(copies["camulusVanillaPilot"]["captain"]);
            Assert.Equal(copies["camulus"]["captain"]!.GetValue<string>(), copies["camulus"]["pilot"]!.GetValue<string>());
            foreach (var c in copies.Values)
            {
                Assert.Empty(c["diffVsSource"]!["other"]!.AsArray());
                Assert.Single(c["diffVsSource"]!["expected"]!.AsArray());
            }
            Assert.Empty(copies["camulus"]["captainDiffVsPilot"]!["other"]!.AsArray());
            Assert.Equal("TestPilotScript", copies["camulus"]["captainDroppedScripts"]![0]!.GetValue<string>());
            Assert.Empty(a["unresolved"]!.AsArray());
            Assert.Empty(a["skipped"]!.AsArray());
            Assert.Equal(new[] { "Starfield.esm" }, a["masters"]!.AsArray().Select(x => x!.GetValue<string>()).ToArray());

            var off = Builder.Build(game, BuildPlan(false), Path.Combine(data, "off"), "winner", data);
            var b = off["plugins"]![0]!.AsObject();
            Assert.Equal(new[] { "camulus" }, b["copies"]!.AsArray().Select(c => c!["key"]!.GetValue<string>()).ToArray());
            Assert.Equal(new[] { "camulusVanillaPilot" }, b["skipped"]!.AsArray().Select(x => x!.GetValue<string>()).ToArray());
            Assert.Empty(b["unresolved"]!.AsArray());
            Assert.Equal(Program.XMarker.ToString(), b["formLists"]![0]!["items"]![2]!.GetValue<string>());
        }
        finally
        {
            GC.Collect(); GC.WaitForPendingFinalizers();
            try { Directory.Delete(data, true); } catch (IOException) { } catch (UnauthorizedAccessException) { }
        }
    }

    // ------------------------------------------------------------------ b26: full-cell copies (dev-only test variants)

    /// <summary>Adds what a full-cell copy must carry: a navmesh in the interior cell whose door link names RefA, a ref
    /// that names a blueprint-plugin location (not copied: cleared), a ref whose base lives in the blueprint plugin
    /// (dropped), and an exterior cell (linked by the ship) with a weapon ref (XBPO 225 = weapon slot 1) snapped to a
    /// hull ref and linked to an interior ref (XLTW).</summary>
    public sealed class FullVanilla
    {
        public readonly Vanilla V = new();
        public readonly Cell Exterior;
        public readonly PlacedObject Weapon, Hull, BpBaseRef;
        public readonly NavigationMesh Nav;
        public readonly Location BpLoc;

        public FullVanilla()
        {
            var v = V;
            Nav = new NavigationMesh(new FormKey(v.Bp.ModKey, 0x000C20), StarfieldRelease.Starfield);
            var geo = new NavmeshGeometry { Parent = new CellNavmeshParent() };
            ((CellNavmeshParent)geo.Parent).Parent.SetTo(v.Interior.FormKey);
            var door = new DoorTriangle { TriangleBeforeDoor = 0 };
            door.Door.SetTo(v.RefA.FormKey);
            geo.DoorTriangles.Add(door);
            Nav.NavmeshGeometry = geo;
            v.Interior.NavigationMeshes.Add(Nav);
            BpLoc = new Location(new FormKey(v.Bp.ModKey, 0x000C21), StarfieldRelease.Starfield) { EditorID = "BlueprintLoc" };
            v.Bp.Locations.Add(BpLoc);
            v.RefB.PersistentLocation.SetTo(BpLoc.FormKey);
            var bpBase = new GenericBaseForm(new FormKey(v.Bp.ModKey, 0x000C22), StarfieldRelease.Starfield) { EditorID = "BlueprintOnlyPart" };
            v.Bp.GenericBaseForms.Add(bpBase);
            BpBaseRef = new PlacedObject(new FormKey(v.Bp.ModKey, 0x000C23), StarfieldRelease.Starfield);
            BpBaseRef.Base.SetTo(bpBase.FormKey);
            v.Interior.Temporary.Add(BpBaseRef);

            var kwExterior = new Keyword(new FormKey(v.Sf.ModKey, 0x00662F), StarfieldRelease.Starfield) { EditorID = "SpaceshipLinkedExterior" };
            v.Sf.Keywords.Add(kwExterior);
            Exterior = new Cell(new FormKey(v.Bp.ModKey, 0x000C30), StarfieldRelease.Starfield) { EditorID = "BlueprintExteriorTestShip", Flags = Cell.Flag.IsInteriorCell };
            Hull = new PlacedObject(new FormKey(v.Bp.ModKey, 0x000C31), StarfieldRelease.Starfield) { BlueprintPartOrigin = 1 };
            Hull.Base.SetTo(v.Module.FormKey);
            Weapon = new PlacedObject(new FormKey(v.Bp.ModKey, 0x000C32), StarfieldRelease.Starfield) { BlueprintPartOrigin = 225 };
            Weapon.Base.SetTo(v.Module.FormKey);
            Weapon.XLTW.SetTo(v.RefA.FormKey);                          // a link into the interior cell
            Exterior.Temporary.Add(Hull);
            Exterior.Temporary.Add(Weapon);
            Exterior.ShipBlueprintSnapLinks = new ExtendedList<CellShipBlueprintSnapLink>();
            var snap = new CellShipBlueprintSnapLink { ParentNode = 3, LinkedNode = 4 };
            snap.ParentReference.SetTo(Hull.FormKey);
            snap.LinkedReference.SetTo(Weapon.FormKey);
            Exterior.ShipBlueprintSnapLinks.Add(snap);
            ShipCopier.AddInteriorCell(v.Bp, Exterior);
            var link = new FormLinkComponentLink();
            link.Keyword.SetTo(kwExterior.FormKey);
            link.LinkedForm.SetTo(Exterior.FormKey);
            v.Ship.Components.OfType<FormLinkDataComponent>().Single().Links!.Add(link);
        }

        public ICellGetter? CellOf(FormKey fk) => fk == Exterior.FormKey ? Exterior : V.CellOf(fk);
    }

    static readonly ModKey FullTarget = ModKey.FromFileName("SkTr_Proto_WP015_FullCell.esm");

    static (StarfieldMod Mod, CopyResult Res, FullVanilla F, IdAllocator Ids) CopyFull(CellChildren children)
    {
        var f = new FullVanilla();
        var mod = new StarfieldMod(FullTarget, StarfieldRelease.Starfield);
        var ids = new IdAllocator(FullTarget, 0x002000, 0x00FFFF);
        var res = ShipCopier.Copy(mod, new CopyRequest { Source = f.V.Ship, EditorId = "SkTr_Proto015_CutterFullCell_C", CellSource = f.CellOf,
            NpcSource = f.V.Npc, CaptainEditorId = null, Children = children }, ids);
        return (mod, res, f, ids);
    }

    static Cell CellCopy(StarfieldMod mod, CopyResult res, string kind) =>
        mod.Cells.Records.SelectMany(b => b.SubBlocks).SelectMany(s => s.Cells).Single(c => c.FormKey == res.Cells.Single(x => x.Kind == kind).Copy);

    [Fact]
    public void FullCellCopyKeepsEveryChildUnderNewKeysAndRemapsInnerLinks()
    {
        // b26 (bor b25: our copies fly but do no damage; their blueprint cells were childless): with CellChildren.All the
        // copy keeps every ref, navmesh and snap link of both cells, each under a new FormID of its own block; ref-to-ref,
        // snap, navmesh door and parent links point at the copies; a blueprint-plugin location is cleared and counted, a
        // ref whose base lives in the blueprint plugin is dropped and counted; the vanilla pilot link stays.
        var (mod, res, f, ids) = CopyFull(CellChildren.All);
        var v = f.V;
        var inner = CellCopy(mod, res, "Interior");
        var outer = CellCopy(mod, res, "Exterior");
        Assert.Equal(2, inner.Temporary.Count);                        // RefA, RefB (the blueprint-base ref dropped)
        Assert.Single(inner.NavigationMeshes);
        Assert.Equal(2, outer.Temporary.Count);
        Assert.Equal((4, 1, 2), (res.RefsCopied, res.NavmeshesCopied, res.SnapLinks));
        Assert.Equal(1, res.RefsDroppedExternalBase);
        Assert.Equal(8u, ids.Used);                                    // ship + 2 cells + 5 children (no captain: vanilla pilot)
        var all = inner.Temporary.Concat(outer.Temporary).Select(r => r.FormKey).Concat(inner.NavigationMeshes.Select(n => n.FormKey)).ToList();
        Assert.All(all, k => { Assert.Equal(FullTarget, k.ModKey); Assert.InRange(k.ID, 0x002000u, 0x00FFFFu); });
        Assert.Equal(all.OrderBy(x => x.ID), res.Children.OrderBy(x => x.ID));
        var a = (PlacedObject)inner.Temporary[0];
        var b = (PlacedObject)inner.Temporary[1];
        Assert.Equal(a.FormKey, b.XPWR.FormKey);                       // ref-to-ref inside the cell
        Assert.Equal(v.Module.FormKey, a.Base.FormKey);                // a Starfield.esm base stays
        Assert.True(b.PersistentLocation.IsNull);                      // the blueprint location: cleared
        var snap = inner.ShipBlueprintSnapLinks!.Single();
        Assert.Equal((a.FormKey, b.FormKey), (snap.ParentReference.FormKey, snap.LinkedReference.FormKey));
        var nav = inner.NavigationMeshes.Single();
        Assert.Equal(a.FormKey, nav.NavmeshGeometry!.DoorTriangles.Single().Door.FormKey);
        Assert.Equal(inner.FormKey, ((CellNavmeshParent)nav.NavmeshGeometry.Parent).Parent.FormKey);
        var weapon = (PlacedObject)outer.Temporary.Single(r => ((PlacedObject)r).BlueprintPartOrigin == 225);
        Assert.Equal(a.FormKey, weapon.XLTW.FormKey);                  // exterior -> interior, both kept
        Assert.Equal(1, res.ExternalLinksCleared);
        Assert.Equal(new[] { "BlueprintShips-Starfield.esm" }, res.ExternalByPlugin.Keys.ToArray());
        Assert.Equal(new[] { 225, 240, 243 }, res.WeaponSlots);
        Assert.Equal(2, res.SourcePartOriginRefs);
        Assert.Equal(1, res.SourceWeaponSlotRefs[225]);
        Assert.Equal(v.Pilot.FormKey, mod.GenericBaseForms.Single().Components.OfType<SpaceshipAIActorComponent>().Single().SpaceshipAIActor.FormKey);
        var origins = ShipCopier.LinkOrigins(mod, res.Records.Concat(res.Children));
        Assert.DoesNotContain("BlueprintShips-Starfield.esm", origins.Keys);
        var replaced = new[] { v.Ship.FormKey, v.Interior.FormKey, f.Exterior.FormKey, v.RefA.FormKey, v.RefB.FormKey, f.Nav.FormKey, f.Hull.FormKey, f.Weapon.FormKey };
        Assert.Empty(ShipCopier.StaleLinks(mod, res, replaced));
        // the vanilla cells are untouched
        Assert.Equal(3, v.Interior.Temporary.Count);
        Assert.Equal(v.RefA.FormKey, f.Weapon.XLTW.FormKey);
        // written and read back: a medium master on Starfield.esm only, the children in the file
        var dir = Directory.CreateTempSubdirectory("wp015-full-");
        var back = WriteAndRead(mod, dir.FullName);
        Assert.Equal(new[] { "Starfield.esm" }, back.ModHeader.MasterReferences.Select(m => m.Master.FileName.String).ToArray());
        var cells = back.Cells.SelectMany(x => x.SubBlocks).SelectMany(x => x.Cells).ToDictionary(c => c.FormKey);
        Assert.Equal(2, cells[inner.FormKey].Temporary.Count);
        Assert.Single(cells[inner.FormKey].NavigationMeshes);
        Assert.Equal(2, cells[outer.FormKey].Temporary.Count);
        Assert.Single(cells[outer.FormKey].ShipBlueprintSnapLinks!);
        dir.Delete(true);
    }

    [Fact]
    public void ExteriorOnlyCopyKeepsTheExteriorChildrenAndClearsLinksIntoTheChildlessInterior()
    {
        // b26: the second variant keeps only the exterior cell's children (the ship's modules: hull and the weapon ref
        // whose part origin is weapon slot 1); the interior stays childless, so the weapon's link into it is cleared and
        // counted. Control: the default (None) copy stays childless with nothing cleared.
        var (mod, res, f, ids) = CopyFull(CellChildren.ExteriorOnly);
        var inner = CellCopy(mod, res, "Interior");
        var outer = CellCopy(mod, res, "Exterior");
        Assert.Empty(inner.Temporary);
        Assert.Empty(inner.NavigationMeshes);
        Assert.Equal(2, outer.Temporary.Count);
        Assert.Single(outer.ShipBlueprintSnapLinks!);
        Assert.Equal(5u, ids.Used);                                    // ship + 2 cells + 2 exterior refs
        var weapon = (PlacedObject)outer.Temporary.Single(r => ((PlacedObject)r).BlueprintPartOrigin == 225);
        Assert.True(weapon.XLTW.IsNull);
        Assert.Contains($"{weapon.FormKey} -> {f.V.RefA.FormKey}", res.ExternalSamples);
        Assert.Equal(1, res.SourceWeaponSlotRefs[225]);
        var (mod0, res0, _, ids0) = CopyFull(CellChildren.None);
        Assert.All(mod0.Cells.Records.SelectMany(b => b.SubBlocks).SelectMany(s => s.Cells), c => { Assert.Empty(c.Temporary); Assert.Null(c.ShipBlueprintSnapLinks); });
        Assert.Equal((0, 0, 3u), (res0.Children.Count, res0.ExternalLinksCleared, ids0.Used));
    }

    [Fact]
    public void FullCellVariantsAreBuiltOnlyWithThePlanOptionIntoTheirOwnPlugin()
    {
        // the whole build path: "fullCellVariants": true writes plugin C (its own block 002000-00FFFF) with the full and
        // the exterior-only copy flown by the vanilla pilot; plugin A is the same as without the option; with false
        // (control) plugin C is not written at all and its ships are not copied anywhere.
        var f = new FullVanilla();
        var dir = Directory.CreateTempSubdirectory("wp015-fullbuild-").FullName;
        var sf = f.V.Sf;
        sf.IsMaster = true;
        var winner = (GenericBaseForm)f.V.Ship.DeepCopy();
        f.V.Ship.Components.RemoveAll(c => c is FormLinkDataComponent);
        sf.WriteToBinary(Path.Combine(dir, "Starfield.esm"));
        f.V.Bp.IsMaster = true;
        f.V.Bp.GenericBaseForms.Add(winner);
        f.V.Bp.BeginWrite.ToPath(Path.Combine(dir, "BlueprintShips-Starfield.esm")).WithLoadOrder(sf.ModKey, f.V.Bp.ModKey).WithDataFolder(dir).Write();
        System.Text.Json.Nodes.JsonObject Plan(bool on) => System.Text.Json.Nodes.JsonNode.Parse("""
            {"fullCellVariants": ON,
             "plugins": {"A": {"file": "SkTr_Proto_WP015_Ships.esm", "first": "001100", "last": "00117F", "formLists": ["SkTr_Proto015_Forms_A"], "formListItems": [["camulus"]]},
                         "C": {"file": "SkTr_Proto_WP015_FullCell.esm", "first": "002000", "last": "00FFFF", "devOnly": true, "requires": "fullCellVariants",
                               "formLists": ["SkTr_Proto015_Forms_C"], "formListItems": [["shipFullCell", "shipExteriorCell"]]}},
             "ships": [
              {"key": "camulus", "source": "054511:Starfield.esm", "editorId": "SkTr_Proto015_Camulus", "captainEditorId": "SkTr_Proto015_CaptainCamulus", "plugins": ["A"]},
              {"key": "shipFullCell", "variant": "cells", "cells": "full", "pilot": "vanilla", "source": "054511:Starfield.esm", "editorId": "SkTr_Proto015_FullCell", "plugins": ["C"]},
              {"key": "shipExteriorCell", "variant": "cells", "cells": "exterior", "pilot": "vanilla", "source": "054511:Starfield.esm", "editorId": "SkTr_Proto015_ExteriorCell", "plugins": ["C"]}],
             "resolve": [], "travel": {"editorIdRegex": "ArrivalMarker"}, "landing": {"scanCap": 10}}
            """.Replace("ON", on ? "true" : "false"))!.AsObject();
        try
        {
            using var game = GameData.Open(dir);
            var on = Builder.Build(game, Plan(true), Path.Combine(dir, "on"), "winner", dir);
            var plugins = on["plugins"]!.AsArray().ToDictionary(p => p!["label"]!.GetValue<string>(), p => p!.AsObject());
            Assert.Equal(new[] { "A", "C" }, plugins.Keys.OrderBy(k => k, StringComparer.Ordinal).ToArray());
            var c = plugins["C"];
            Assert.True(c["devOnly"]!.GetValue<bool>());
            Assert.Equal(new[] { "Starfield.esm" }, c["masters"]!.AsArray().Select(x => x!.GetValue<string>()).ToArray());
            Assert.Empty(c["staleLinks"]!.AsArray());
            Assert.Empty(c["unresolved"]!.AsArray());
            var copies = c["copies"]!.AsArray().ToDictionary(x => x!["key"]!.GetValue<string>(), x => x!.AsObject());
            Assert.Equal("full", copies["shipFullCell"]["cellChildren"]!.GetValue<string>());
            Assert.Equal(4, copies["shipFullCell"]["refs"]!.GetValue<int>());
            Assert.Equal(2, copies["shipExteriorCell"]["refs"]!.GetValue<int>());
            Assert.Equal("000A02:Starfield.esm", copies["shipFullCell"]["pilot"]!.GetValue<string>());
            var fileRefs = copies["shipFullCell"]["shipCellLinks"]!.AsArray().Select(l => l!["refs"]!.GetValue<int>()).OrderBy(x => x).ToArray();
            Assert.Equal(new[] { 2, 2 }, fileRefs);
            var extRefs = copies["shipExteriorCell"]["shipCellLinks"]!.AsArray().Select(l => l!["refs"]!.GetValue<int>()).OrderBy(x => x).ToArray();
            Assert.Equal(new[] { 0, 2 }, extRefs);
            Assert.Equal("002000:SkTr_Proto_WP015_FullCell.esm", c["formLists"]![0]!["formKey"]!.GetValue<string>());
            var off = Builder.Build(game, Plan(false), Path.Combine(dir, "off"), "winner", dir);
            Assert.Equal(new[] { "A" }, off["plugins"]!.AsArray().Select(p => p!["label"]!.GetValue<string>()).ToArray());
            Assert.False(File.Exists(Path.Combine(dir, "off", "SkTr_Proto_WP015_FullCell.esm")));
            var a1 = plugins["A"]; var a0 = off["plugins"]![0]!.AsObject();
            Assert.Equal(a0["records"]!.GetValue<int>(), a1["records"]!.GetValue<int>());
            Assert.Equal(a0["sha256"]!.GetValue<string>(), a1["sha256"]!.GetValue<string>());
        }
        finally
        {
            GC.Collect(); GC.WaitForPendingFinalizers();
            try { Directory.Delete(dir, true); } catch (IOException) { } catch (UnauthorizedAccessException) { }
        }
    }

    // ------------------------------------------------------------------ b27: full copies are the default (D235)

    /// <summary>The Razorleaf's interior blueprint cell links a template location in the blueprint plugin whose Master
    /// Special References name the cell's pilot seat (and its initially-disabled list a chair): READ in the SF1Edit dump of
    /// BlueprintInteriorMantisShip_TemplateLocation. Here: the interior cell's location names RefA (special ref) and RefB
    /// (initially disabled).</summary>
    static Location AddTemplateLocation(Vanilla v)
    {
        var pilotSeatType = new LocationReferenceType(new FormKey(v.Sf.ModKey, 0x00B7BA), StarfieldRelease.Starfield) { EditorID = "Ship_PilotSeat_RefType" };
        v.Sf.LocationReferenceTypes.Add(pilotSeatType);
        var loc = new Location(new FormKey(v.Bp.ModKey, 0x000C40), StarfieldRelease.Starfield) { EditorID = "BlueprintInteriorTestShip_TemplateLocation" };
        var sr = new LocationCellStaticReference();
        sr.LocationRefType.SetTo(pilotSeatType.FormKey);
        sr.Marker.SetTo(v.RefA.FormKey);
        sr.Location.SetTo(v.Interior.FormKey);
        loc.MasterSpecialReferences ??= new ExtendedList<LocationCellStaticReference>();
        loc.MasterSpecialReferences.Add(sr);
        loc.MasterInitiallyDisabledReferences ??= new ExtendedList<IFormLinkGetter<IPlacedGetter>>();
        loc.MasterInitiallyDisabledReferences.Add(new FormLink<IPlacedGetter>(v.RefB.FormKey));
        v.Bp.Locations.Add(loc);
        v.Interior.Location.SetTo(loc.FormKey);
        return loc;
    }

    [Fact]
    public void DefaultCopyKeepsFullCellsAndCopiesTheTemplateLocation()
    {
        // b27 (bor b26: copies that keep the blueprint cells' children fight, childless ones do not; D235): with no
        // Children named the copy keeps every ref and snap link, and the cell's template location is copied under a new
        // key with its special reference (pilot seat) and initially-disabled ref remapped to our ref copies, so no link
        // is cleared. Control: without a location source the same link is cleared and counted as a Location.
        var v = new Vanilla();
        var loc = AddTemplateLocation(v);
        var mod = new StarfieldMod(Target, StarfieldRelease.Starfield);
        var ids = new IdAllocator(Target, 0x00C000, 0x00C7FF);
        var res = ShipCopier.Copy(mod, new CopyRequest { Source = v.Ship, EditorId = "SkTr_Hunter_Tier1", CellSource = v.CellOf, NpcSource = v.Npc,
            CaptainEditorId = "SkTr_Hunter_Tier1_Captain", LocationSource = k => k == loc.FormKey ? loc : null }, ids);
        var cell = mod.Cells.Records.SelectMany(b => b.SubBlocks).SelectMany(s => s.Cells).Single();
        Assert.Equal(2, cell.Temporary.Count);
        Assert.Single(cell.ShipBlueprintSnapLinks!);
        Assert.Equal((2, 0, 1), (res.RefsCopied, res.NavmeshesCopied, res.SnapLinks));
        Assert.Equal(6u, ids.Used);                                    // ship + cell + 2 refs + location + captain
        var copyLoc = mod.Locations.Single();
        Assert.Equal(new[] { (loc.FormKey, copyLoc.FormKey) }, res.LocationsCopied);
        Assert.InRange(copyLoc.FormKey.ID, 0x00C000u, 0x00C7FFu);
        Assert.Equal("SkTr_Hunter_Tier1_InteriorLocation", copyLoc.EditorID);
        Assert.Equal(copyLoc.FormKey, cell.Location.FormKey);
        var a = cell.Temporary[0].FormKey;
        var b = cell.Temporary[1].FormKey;
        Assert.Equal(a, copyLoc.MasterSpecialReferences!.Single().Marker.FormKey);
        Assert.Equal(cell.FormKey, copyLoc.MasterSpecialReferences!.Single().Location.FormKey);
        Assert.Equal(b, copyLoc.MasterInitiallyDisabledReferences!.Single().FormKey);
        Assert.Equal(0, res.ExternalLinksCleared);
        Assert.Empty(res.CellLinksCleared);
        Assert.DoesNotContain("BlueprintShips-Starfield.esm", ShipCopier.LinkOrigins(mod, res.Records.Concat(res.Children)).Keys);
        Assert.Empty(ShipCopier.StaleLinks(mod, res, new[] { v.Ship.FormKey, v.Interior.FormKey, v.RefA.FormKey, v.RefB.FormKey, loc.FormKey, v.Pilot.FormKey }));
        Assert.Equal(v.RefA.FormKey, loc.MasterSpecialReferences!.Single().Marker.FormKey);   // the vanilla location is untouched
        // control: no location source -> the link is cleared, counted as a Location, and named with its Describe text
        var v2 = new Vanilla();
        var loc2 = AddTemplateLocation(v2);
        var mod2 = new StarfieldMod(Target, StarfieldRelease.Starfield);
        var res2 = ShipCopier.Copy(mod2, new CopyRequest { Source = v2.Ship, EditorId = "SkTr_X", CellSource = v2.CellOf,
            Describe = k => k == loc2.FormKey ? "Location " + loc2.EditorID : null }, new IdAllocator(Target, 0x00C000, 0x00C7FF));
        Assert.Empty(res2.LocationsCopied);
        Assert.Equal(1, res2.ExternalLinksCleared);
        Assert.Equal(1, res2.ExternalByType["Location"]);
        Assert.Equal((loc2.FormKey, "Location", "Location BlueprintInteriorTestShip_TemplateLocation", 1), res2.ExternalTargets.Single());
        Assert.True(mod2.Cells.Records.SelectMany(x => x.SubBlocks).SelectMany(x => x.Cells).Single().Location.IsNull);
    }

    [Fact]
    public void ExternalLinksAreClassifiedByTargetType()
    {
        // b27: bor b26 cleared 584/61/12 links of the Camulus, Razorleaf and exterior-only copies to blueprint-plugin
        // records that were not copied, reported only as samples. Now each cleared link is classified by what it names:
        // a Layer (editor grouping), a Location (copied instead when it resolves), or a ref of the ship's own cell that
        // was kept childless (the exterior-only copy's link into the interior: child_of_childless_cell).
        var f = new FullVanilla();
        var layer = new Layer(new FormKey(f.V.Bp.ModKey, 0x000C50), StarfieldRelease.Starfield) { EditorID = "TestShipLayer" };
        f.V.Bp.Layers.Add(layer);
        f.V.RefA.Layer.SetTo(layer.FormKey);
        f.Hull.Layer.SetTo(layer.FormKey);
        string? Describe(FormKey k) => k == layer.FormKey ? "Layer TestShipLayer" : k == f.BpLoc.FormKey ? "Location BlueprintLoc" : null;
        var mod = new StarfieldMod(FullTarget, StarfieldRelease.Starfield);
        var res = ShipCopier.Copy(mod, new CopyRequest { Source = f.V.Ship, EditorId = "SkTr_T", CellSource = f.CellOf, Describe = Describe,
            LocationSource = k => k == f.BpLoc.FormKey ? f.BpLoc : null }, new IdAllocator(FullTarget, 0x00C000, 0x00C7FF));
        Assert.Equal(new[] { (f.BpLoc.FormKey, mod.Locations.Single().FormKey) }, res.LocationsCopied);   // RefB's persistent location: copied
        Assert.Equal(2, res.ExternalLinksCleared);
        Assert.Equal(new[] { "Layer" }, res.ExternalByType.Keys.ToArray());
        Assert.Equal((layer.FormKey, "Layer", "Layer TestShipLayer", 2), res.ExternalTargets.Single());
        var ext = new StarfieldMod(FullTarget, StarfieldRelease.Starfield);
        var resExt = ShipCopier.Copy(ext, new CopyRequest { Source = f.V.Ship, EditorId = "SkTr_E", CellSource = f.CellOf, Describe = Describe,
            Children = CellChildren.ExteriorOnly }, new IdAllocator(FullTarget, 0x00C000, 0x00C7FF));
        Assert.Equal(1, resExt.ExternalByType["child_of_childless_cell"]);   // the weapon's XLTW into the interior
        Assert.Equal(1, resExt.ExternalByType["Layer"]);                     // the hull's layer
        Assert.Contains(resExt.ExternalTargets, t => t.Target == f.V.RefA.FormKey && t.Kind == "child_of_childless_cell");
    }

    [Fact]
    public void ShipsTakeIdsFromTheirPlanRangesAndChildlessIsOnlyExplicit()
    {
        // b27: the build gives a ship listed in the plugin's shipRanges its own allocator (the shipping slot layout:
        // FormLists and explicit childless copies stay in the plugin's own small range); a ship without "cells" is a full
        // copy (cellsDefault), "childless" only when named; a range too small stops the build with E_BLOCK_FULL, a range
        // overlapping the plugin's own one or an unknown cells value with E_PLAN.
        var data = ShipData(v => AddTemplateLocation(v));
        System.Text.Json.Nodes.JsonObject Plan(string range, string cells) => System.Text.Json.Nodes.JsonNode.Parse("""
            {"cellsDefault": "full",
             "plugins": {"A": {"file": "SkTr_Proto_WP015_Ships.esm", "first": "001100", "last": "00117F", "shipRanges": {"cutter": RANGE},
                               "formLists": ["SkTr_Proto015_Forms_A"], "formListItems": [["cutter", "cutterChildless"]]}},
             "ships": [
              {"key": "cutter", "source": "054511:Starfield.esm", "editorId": "SkTr_Proto015_Cutter", "captainEditorId": "SkTr_Proto015_CaptainCutter", "plugins": ["A"]},
              {"key": "cutterChildless", "cells": "CELLS", "source": "054511:Starfield.esm", "editorId": "SkTr_Proto015_CutterChildless",
               "captainEditorId": "SkTr_Proto015_CaptainCutterChildless", "plugins": ["A"]}],
             "resolve": [], "travel": {"editorIdRegex": "ArrivalMarker"}, "landing": {"scanCap": 10}}
            """.Replace("RANGE", range).Replace("CELLS", cells))!.AsObject();
        try
        {
            using var game = GameData.Open(data);
            var rep = Builder.Build(game, Plan("[\"00C000\", \"00C7FF\"]", "childless"), Path.Combine(data, "ok"), "winner", data);
            var a = rep["plugins"]![0]!.AsObject();
            var copies = a["copies"]!.AsArray().ToDictionary(c => c!["key"]!.GetValue<string>(), c => c!.AsObject());
            var full = copies["cutter"];
            Assert.Equal("full", full["cellChildren"]!.GetValue<string>());
            Assert.Equal(new[] { "00C000", "00C7FF" }, full["range"]!.AsArray().Select(x => x!.GetValue<string>()).ToArray());
            Assert.Equal(6, full["idsUsed"]!.GetValue<int>());           // ship + cell + 2 refs + location + captain
            Assert.Single(full["locationsCopied"]!.AsArray());
            Assert.Equal(0, full["externalLinksCleared"]!.GetValue<int>());
            Assert.All(new[] { full["ship"], full["captain"], full["cells"]![0]!["copy"], full["locationsCopied"]![0]!["copy"] },
                k => Assert.InRange(Convert.ToUInt32(k!.GetValue<string>().Split(':')[0], 16), 0x00C000u, 0x00C7FFu));
            Assert.Equal(2, full["shipCellLinks"]![0]!["refs"]!.GetValue<int>());
            var bare = copies["cutterChildless"];
            Assert.Equal("childless", bare["cellChildren"]!.GetValue<string>());
            Assert.Equal(new[] { "001100", "00117F" }, bare["range"]!.AsArray().Select(x => x!.GetValue<string>()).ToArray());
            Assert.Equal(0, bare["shipCellLinks"]![0]!["refs"]!.GetValue<int>());
            Assert.InRange(Convert.ToUInt32(bare["ship"]!.GetValue<string>().Split(':')[0], 16), 0x001100u, 0x00117Fu);
            Assert.Equal(1 + 6 + 3, a["idsUsed"]!.GetValue<int>());      // the FormList + the full copy + the childless ship, cell and captain
            Assert.Empty(a["staleLinks"]!.AsArray());
            Assert.Equal(new[] { "Starfield.esm" }, a["masters"]!.AsArray().Select(x => x!.GetValue<string>()).ToArray());
            var small = Assert.Throws<InvalidOperationException>(() => Builder.Build(game, Plan("[\"00C000\", \"00C002\"]", "childless"), Path.Combine(data, "small"), "winner", data));
            Assert.StartsWith("E_BLOCK_FULL", small.Message);
            var overlap = Assert.Throws<ArgumentException>(() => Builder.Build(game, Plan("[\"001170\", \"0011FF\"]", "childless"), Path.Combine(data, "overlap"), "winner", data));
            Assert.StartsWith("E_PLAN", overlap.Message);
            var bogus = Assert.Throws<ArgumentException>(() => Builder.Build(game, Plan("[\"00C000\", \"00C7FF\"]", "none"), Path.Combine(data, "bogus"), "winner", data));
            Assert.StartsWith("E_PLAN", bogus.Message);
        }
        finally
        {
            GC.Collect(); GC.WaitForPendingFinalizers();
            try { Directory.Delete(data, true); } catch (IOException) { } catch (UnauthorizedAccessException) { }
        }
    }
}
