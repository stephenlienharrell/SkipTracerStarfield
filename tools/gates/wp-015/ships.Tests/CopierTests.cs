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

    static (StarfieldMod Mod, CopyResult Res, Vanilla V, IdAllocator Ids) CopyWithCells(bool withCells = true)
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
        var res = ShipCopier.Copy(mod, new CopyRequest { Source = v.Ship, EditorId = "SkTr_X", CellSource = v.CellOf }, new IdAllocator(Target, 0x001100, 0x00117F));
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
}
