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
    public void CopyTakesTheBlueprintCellAlongAndRemapsEveryInnerLink()
    {
        var (mod, res, v, _) = CopyWithCells();
        var ship = mod.GenericBaseForms.Single();
        Assert.Equal(res.Ship, ship.FormKey);
        Assert.InRange(ship.FormKey.ID, 0x001100u, 0x00117Fu);
        Assert.Equal("SkTr_Proto015_Camulus_A", ship.EditorID);
        Assert.Equal("Proto Camulus Copy", ship.Components.OfType<FullNameComponent>().Single().Name?.String);
        // the vanilla ship is untouched
        Assert.Equal("Ecliptic Battleship Camulus", v.Ship.Components.OfType<FullNameComponent>().Single().Name?.String);

        var cell = mod.Cells.Records.SelectMany(b => b.SubBlocks).SelectMany(s => s.Cells).Single();
        Assert.Equal(cell.FormKey, ship.Components.OfType<FormLinkDataComponent>().Single().Links!.Single().LinkedForm.FormKey);
        Assert.Equal(2, cell.Temporary.Count);
        Assert.All(cell.Temporary, r => Assert.Equal(Target, r.FormKey.ModKey));
        var a = (PlacedObject)cell.Temporary[0];
        var b = (PlacedObject)cell.Temporary[1];
        Assert.Equal(a.FormKey, b.XPWR.FormKey);                       // ref-to-ref link remapped
        Assert.Equal(v.Module.FormKey, a.Base.FormKey);                // module base stays vanilla
        var snap = cell.ShipBlueprintSnapLinks!.Single();
        Assert.Equal(a.FormKey, snap.ParentReference.FormKey);
        Assert.Equal(b.FormKey, snap.LinkedReference.FormKey);
        Assert.Equal(1, res.SnapLinks);
        Assert.Equal(2, res.RefsCopied);
        Assert.Equal(1, res.BlueprintItems);

        var captain = mod.Npcs.Single();
        Assert.Equal(res.Captain, captain.FormKey);
        Assert.Equal("Proto Captain", captain.Name?.String);
        Assert.Equal(captain.FormKey, ship.Components.OfType<SpaceshipAIActorComponent>().Single().SpaceshipAIActor.FormKey);

        var origins = ShipCopier.LinkOrigins(mod, res.Records);
        Assert.DoesNotContain("BlueprintShips-Starfield.esm", origins.Keys);
        Assert.Contains("Starfield.esm", origins.Keys);
        Assert.Empty(ShipCopier.StaleLinks(mod, res, new[] { v.Ship.FormKey, v.Interior.FormKey, v.RefA.FormKey, v.RefB.FormKey, v.Pilot.FormKey }));
        Assert.Empty(res.UnresolvedCellLinks);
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
        var cell = mod.Cells.Records.SelectMany(b => b.SubBlocks).SelectMany(s => s.Cells).Single();
        ((PlacedObject)cell.Temporary[1]).XPWR.SetTo(v.RefA.FormKey); // undo one remap by hand
        // the cell enumerates its references' links too, so the one missed link may be reported by the ref and its cell
        var stale = ShipCopier.StaleLinks(mod, res, new[] { v.RefA.FormKey });
        Assert.NotEmpty(stale);
        Assert.All(stale, s => Assert.EndsWith("-> " + v.RefA.FormKey, s));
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
            Assert.Equal(2, back.Cells.SelectMany(b => b.SubBlocks).SelectMany(s => s.Cells).Single().Temporary.Count);
        }
        Builder.SetHeaderFlag(path, Program.BlueprintFlag);
        Assert.Equal(0xC01u, Builder.ReadHeaderFlags(path) & 0xC01u);
        dir.Delete(true);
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
