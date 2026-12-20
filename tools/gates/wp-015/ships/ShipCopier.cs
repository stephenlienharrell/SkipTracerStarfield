// WP-015 (leaf-wp-015.1): copy a vanilla ship base form (GBFM) into a test plugin as NEW records, never an override
// (D26). What a ship is, read from the SF1Edit tree of the Camulus (research/xedit-lookups/3_legendary_ships_full_dumps.txt,
// READ): a GBFM with components, among them Blueprint_Component (the module list), BGSSpaceshipAIActor_Component (the
// pilot NPC) and BGSFormLinkData_Component, whose FLFM links point at two CELLs ("BlueprintInterior<Ship>" with keyword
// SpaceshipLinkedInterior, "BlueprintExterior<Ship>" with SpaceshipLinkedExterior). In the winning version
// (BlueprintShips-Starfield.esm) those two cells carry the load index of a plugin other than Starfield.esm, so a plain
// GBFM copy that keeps the links would need that plugin as a master (RT-23). This copier therefore copies the linked
// cells too, with every reference, navmesh and snap link inside them, gives each copied record a FormID from the
// allocator (the WP-015 block), and remaps every link between the copied records. Links to anything it did not copy
// (module base forms, keywords, sounds) stay as they are; CopyResult lists which plugins they live in, which is the
// master list the written plugin needs.
using System.Collections;
using Mutagen.Bethesda;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;
using Noggog;

namespace SkTrShips015;

/// <summary>Hands out FormIDs in [first, last] of one plugin, in order; throws when the block is used up.</summary>
public sealed class IdAllocator
{
    readonly ModKey _mod;
    readonly uint _last;
    uint _next;

    public IdAllocator(ModKey mod, uint first, uint last)
    {
        if (first > last) throw new ArgumentException($"E_BLOCK: first {first:X6} > last {last:X6}");
        _mod = mod;
        _next = first;
        _last = last;
    }

    public uint Used { get; private set; }

    public FormKey Next()
    {
        if (_next > _last) throw new InvalidOperationException($"E_BLOCK_FULL: no FormID left in the block (last {_last:X6}) for {_mod}");
        Used++;
        return new FormKey(_mod, _next++);
    }
}

public sealed class CopyRequest
{
    public required IGenericBaseFormGetter Source { get; init; }
    public required string EditorId { get; init; }
    public string? Name { get; init; }
    /// <summary>Resolves a vanilla cell linked from the ship (null: the link is kept as it is and reported).</summary>
    public Func<FormKey, ICellGetter?> CellSource { get; init; } = _ => null;
    /// <summary>Resolves the vanilla pilot NPC; when it resolves, a renamed copy becomes the ship's pilot (our captain).</summary>
    public Func<FormKey, INpcGetter?> NpcSource { get; init; } = _ => null;
    public string? CaptainEditorId { get; init; }
    public string? CaptainName { get; init; }
}

public sealed class CopyResult
{
    public required FormKey Ship { get; init; }
    public FormKey? Captain { get; set; }
    public FormKey? CaptainSource { get; set; }
    public List<(FormKey Source, FormKey Copy, string Kind)> Cells { get; } = new();
    public int RefsCopied { get; set; }
    public int NavmeshesCopied { get; set; }
    public int SnapLinks { get; set; }
    public int BlueprintItems { get; set; }
    public List<string> Components { get; } = new();
    /// <summary>Links of the ship's cell links that did not resolve (kept as they are).</summary>
    public List<FormKey> UnresolvedCellLinks { get; } = new();
    public List<FormKey> Records { get; } = new();
}

public static class ShipCopier
{
    static readonly string[] ChildLists = { "Temporary", "Persistent", "NavigationMeshes" };

    public static CopyResult Copy(StarfieldMod target, CopyRequest req, IdAllocator ids)
    {
        var map = new Dictionary<FormKey, FormKey>();
        var ship = target.GenericBaseForms.DuplicateInAsNewRecord(req.Source, req.EditorId, ids.Next());
        map[req.Source.FormKey] = ship.FormKey;
        var res = new CopyResult { Ship = ship.FormKey };
        res.Records.Add(ship.FormKey);

        foreach (var c in ship.Components)
        {
            res.Components.Add(c.GetType().Name);
            if (c is BlueprintComponent bp) res.BlueprintItems += bp.Items?.Count ?? 0;
            if (c is FullNameComponent fn && req.Name != null) fn.Name = req.Name;
        }

        // The linked blueprint cells (and everything in them) become our own records.
        foreach (var link in ship.Components.OfType<FormLinkDataComponent>().SelectMany(f => f.Links ?? new ExtendedList<FormLinkComponentLink>()))
        {
            var fk = link.LinkedForm.FormKeyNullable;
            if (fk == null || fk.Value.IsNull || map.ContainsKey(fk.Value)) continue;
            var src = req.CellSource(fk.Value);
            if (src == null)
            {
                res.UnresolvedCellLinks.Add(fk.Value);
                continue;
            }
            var cell = (Cell)src.Duplicate(ids.Next());
            cell.EditorID = req.EditorId + "_" + KindOf(src) + "Cell";
            map[src.FormKey] = cell.FormKey;
            res.Records.Add(cell.FormKey);
            foreach (var listName in ChildLists)
            {
                if (typeof(Cell).GetProperty(listName)?.GetValue(cell) is not IList list) continue;
                for (var i = 0; i < list.Count; i++)
                {
                    var child = (IMajorRecordGetter)list[i]!;
                    var copy = child.Duplicate(ids.Next());
                    map[child.FormKey] = copy.FormKey;
                    res.Records.Add(copy.FormKey);
                    list[i] = copy;
                    if (listName == "NavigationMeshes") res.NavmeshesCopied++;
                    else res.RefsCopied++;
                }
            }
            res.SnapLinks += cell.ShipBlueprintSnapLinks?.Count ?? 0;
            res.Cells.Add((src.FormKey, cell.FormKey, KindOf(src)));
            AddInteriorCell(target, cell);
        }

        // Our captain: a renamed copy of the ship's own pilot NPC.
        var ai = ship.Components.OfType<SpaceshipAIActorComponent>().FirstOrDefault();
        var pilot = ai?.SpaceshipAIActor.FormKeyNullable;
        if (pilot != null && !pilot.Value.IsNull && req.CaptainEditorId != null)
        {
            var npcSrc = req.NpcSource(pilot.Value);
            if (npcSrc != null)
            {
                var captain = target.Npcs.DuplicateInAsNewRecord(npcSrc, req.CaptainEditorId, ids.Next());
                if (req.CaptainName != null) captain.Name = req.CaptainName;
                CellsAndScripts.DropScripts(captain);
                map[npcSrc.FormKey] = captain.FormKey;
                res.Captain = captain.FormKey;
                res.CaptainSource = npcSrc.FormKey;
                res.Records.Add(captain.FormKey);
            }
        }

        // Remap every link among the copies (the ship's cell links and pilot, refs that link to refs, snap links).
        foreach (var rec in target.EnumerateMajorRecords().Where(r => res.Records.Contains(r.FormKey)))
            rec.RemapLinks(map);
        return res;
    }

    static string KindOf(ICellGetter cell)
    {
        var id = cell.EditorID ?? "";
        if (id.Contains("Interior", StringComparison.OrdinalIgnoreCase)) return "Interior";
        if (id.Contains("Exterior", StringComparison.OrdinalIgnoreCase)) return "Exterior";
        return "Linked";
    }

    /// <summary>Interior cells live in block (id % 10), sub-block ((id / 10) % 10), as tools/records CellWriter.AddCell
    /// (proven on bor by WP-205 P5 and WP-006).</summary>
    public static void AddInteriorCell(StarfieldMod mod, Cell cell)
    {
        var id = cell.FormKey.ID;
        int block = (int)(id % 10), sub = (int)(id / 10 % 10);
        var b = mod.Cells.Records.FirstOrDefault(x => x.BlockNumber == block);
        if (b == null)
        {
            b = new CellBlock { BlockNumber = block, GroupType = GroupTypeEnum.InteriorCellBlock };
            mod.Cells.Records.Add(b);
        }
        var sb = b.SubBlocks.FirstOrDefault(x => x.BlockNumber == sub);
        if (sb == null)
        {
            sb = new CellSubBlock { BlockNumber = sub, GroupType = GroupTypeEnum.InteriorCellSubBlock };
            b.SubBlocks.Add(sb);
        }
        sb.Cells.Add(cell);
    }

    /// <summary>Every link held by the given records of the plugin, grouped by the plugin the linked record comes from
    /// (FormKey.ModKey is the defining plugin). The keys other than the plugin itself are the masters it needs.</summary>
    public static SortedDictionary<string, int> LinkOrigins(IModGetter mod, IEnumerable<FormKey> records)
    {
        var want = records.ToHashSet();
        var by = new SortedDictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        foreach (var rec in mod.EnumerateMajorRecords().Where(r => want.Contains(r.FormKey)))
            foreach (var l in rec.EnumerateFormLinks())
            {
                if (l.FormKey.IsNull) continue;
                var k = l.FormKey.ModKey.FileName.String;
                by[k] = by.TryGetValue(k, out var n) ? n + 1 : 1;
            }
        return by;
    }

    /// <summary>Links that still point at a record this copy replaced (must be none: a missed remap).</summary>
    public static List<string> StaleLinks(IModGetter mod, CopyResult res, IEnumerable<FormKey> replaced)
    {
        var old = replaced.ToHashSet();
        var mine = res.Records.ToHashSet();
        var bad = new List<string>();
        foreach (var rec in mod.EnumerateMajorRecords().Where(r => mine.Contains(r.FormKey)))
            foreach (var l in rec.EnumerateFormLinks())
                if (old.Contains(l.FormKey)) bad.Add($"{rec.FormKey} -> {l.FormKey}");
        return bad;
    }
}

public static class CellsAndScripts
{
    /// <summary>Drop the scripts a copied vanilla record brought along (a copy must not run vanilla quest code).</summary>
    public static void DropScripts(object record)
    {
        var p = record.GetType().GetProperty("VirtualMachineAdapter");
        if (p != null && p.CanWrite) p.SetValue(record, null);
    }
}
