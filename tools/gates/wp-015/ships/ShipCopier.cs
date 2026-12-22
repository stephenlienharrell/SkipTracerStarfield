// WP-015 (leaf-wp-015.1): copy a vanilla ship base form (GBFM) into a test plugin as NEW records, never an override
// (D26). What a ship is, read from the SF1Edit tree of the Camulus (research/xedit-lookups/3_legendary_ships_full_dumps.txt,
// READ): a GBFM with components, among them Blueprint_Component (the module list), BGSSpaceshipAIActor_Component (the
// pilot NPC) and BGSFormLinkData_Component, whose FLFM links point at two CELLs ("BlueprintInterior<Ship>" with keyword
// SpaceshipLinkedInterior, "BlueprintExterior<Ship>" with SpaceshipLinkedExterior). In the winning version
// (BlueprintShips-Starfield.esm) those two cells carry the load index of a plugin other than Starfield.esm, so a plain
// GBFM copy that keeps the links would need that plugin as a master (RT-23).
// b23 redesign (the design WP-016 PROVED on bor, b22): the copy owns CHILDLESS copies of its blueprint cells. The cell
// records are copied (new FormIDs from the allocator, the WP-015 block), their placed refs, navmeshes and snap links are
// NOT (the Camulus cells hold 4410 + 6732 records, the Razorleaf's 891 + 1007: a whole copy cannot fit a 128-ID block),
// any link of the cell record itself to a plugin outside Starfield.esm/SFBGS003.esm (its location) is cleared and
// listed, and the ship's FLFM links are remapped to the cell copies. WP-016 b22: a copy whose cell links were dropped
// never finished PlaceShipAtMe (try 4); copies with their own childless cells spawned (tries 5+). Links to anything
// not copied (module base forms, keywords, sounds) stay as they are; CopyResult lists which plugins they live in,
// which is the master list the written plugin needs.
using Mutagen.Bethesda;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;
using Mutagen.Bethesda.Strings;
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

/// <summary>What a copied blueprint cell keeps. b27 (D235, after bor b26 PROVED that childless copies fly but do no
/// damage while copies that keep the cells' children fight): All is the DEFAULT, every placed ref, navmesh and snap link
/// of both cells under new FormIDs, plus the cells' template locations. None (childless cell records, the WP-016 b22
/// design) is only an explicit test option ("cells": "childless" in ships.plan.json, the negative control);
/// ExteriorOnly keeps the children only in the exterior cell (b26 test variant; its doors lose their interior side).
/// A full copy needs about as many IDs as the source cells hold refs (Razorleaf ~1,905, Camulus ~11,150).</summary>
public enum CellChildren { None, All, ExteriorOnly }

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
    /// <summary>b27 (D235): the blueprint cells keep their children by default (All); None only when asked for.</summary>
    public CellChildren Children { get; init; } = CellChildren.All;
    /// <summary>b27: resolves a vanilla location a kept cell links (its XLCN template location, whose Master Special
    /// References name the pilot seat, doors, crew spawn and land-deck markers among the cell's refs); when it resolves,
    /// the location is copied under a new FormID and its ref links remapped to our ref copies, instead of being cleared.</summary>
    public Func<FormKey, ILocationGetter?> LocationSource { get; init; } = _ => null;
    /// <summary>b27: describes a record a kept child links outside our plugin and the allowed masters ("Layer
    /// SomeLayer"), for the external-link report; null when unknown.</summary>
    public Func<FormKey, string?> Describe { get; init; } = _ => null;
}

public sealed class CopyResult
{
    public required FormKey Ship { get; init; }
    public FormKey? Captain { get; set; }
    public FormKey? CaptainSource { get; set; }
    public List<(FormKey Source, FormKey Copy, string Kind)> Cells { get; } = new();
    /// <summary>Children of the copied cells: always 0 (childless copies, the WP-016 design).</summary>
    public int RefsCopied { get; set; }
    public int NavmeshesCopied { get; set; }
    public int SnapLinks { get; set; }
    /// <summary>What the source cells held and the copies leave out (refs, navmeshes, snap links).</summary>
    public int SourceRefs { get; set; }
    public int SourceNavmeshes { get; set; }
    public int SourceSnapLinks { get; set; }
    /// <summary>Links of the copied cell records to plugins outside the allowed masters, cleared (WP-016: the location).</summary>
    public List<FormKey> CellLinksCleared { get; } = new();
    public int BlueprintItems { get; set; }
    public List<string> Components { get; } = new();
    /// <summary>Links of the ship's cell links that did not resolve (kept as they are).</summary>
    public List<FormKey> UnresolvedCellLinks { get; } = new();
    public List<FormKey> Records { get; } = new();
    /// <summary>b26: the children (refs, navmeshes) copied with a kept cell, under new FormIDs.</summary>
    public List<FormKey> Children { get; } = new();
    /// <summary>b26: source refs left out because their base record lives outside the allowed masters.</summary>
    public int RefsDroppedExternalBase { get; set; }
    public List<string> DroppedBaseSamples { get; } = new();
    /// <summary>b26: links of the kept children that still pointed outside our plugin and the allowed masters after the
    /// remap (a record of BlueprintShips-Starfield.esm not copied, or a child of a cell kept childless): cleared.</summary>
    public int ExternalLinksCleared { get; set; }
    public SortedDictionary<string, int> ExternalByPlugin { get; } = new(StringComparer.OrdinalIgnoreCase);
    public List<string> ExternalSamples { get; } = new();
    /// <summary>b27: the cleared external links grouped by what they point at: the link's target type (Mutagen's
    /// declared link type, e.g. Layer, PlacedGeneric) or "child_of_childless_cell" when the target is a placed ref or
    /// navmesh of one of the ship's own blueprint cells that was kept childless (the exterior-only copy's door links).</summary>
    public SortedDictionary<string, int> ExternalByType { get; } = new(StringComparer.Ordinal);
    /// <summary>b27: each distinct cleared target with its kind, the Describe text and how many links named it (first 40).</summary>
    public List<(FormKey Target, string Kind, string? What, int Links)> ExternalTargets { get; } = new();
    /// <summary>b27: template locations copied with kept cells (source -> copy).</summary>
    public List<(FormKey Source, FormKey Copy)> LocationsCopied { get; } = new();
    /// <summary>b26 evidence for the weapon hypothesis: the ship's weapon-binding slots (blueprint part IDs) and, in the
    /// SOURCE cells, how many placed refs carry a Blueprint Part Origin (XBPO) and how many of them name each slot.</summary>
    public List<int> WeaponSlots { get; } = new();
    public int SourcePartOriginRefs { get; set; }
    public SortedDictionary<int, int> SourceWeaponSlotRefs { get; } = new();
}

public static class ShipCopier
{
    /// <summary>Masters a copy may link (D214); everything else a copied cell record links is cleared.</summary>
    public static readonly ModKey[] AllowedMasters = { ModKey.FromFileName("Starfield.esm"), ModKey.FromFileName("SFBGS003.esm") };

    public static CopyResult Copy(StarfieldMod target, CopyRequest req, IdAllocator ids)
    {
        var map = new Dictionary<FormKey, FormKey>();
        var ship = target.GenericBaseForms.DuplicateInAsNewRecord(req.Source, req.EditorId, ids.Next());
        map[req.Source.FormKey] = ship.FormKey;
        var res = new CopyResult { Ship = ship.FormKey };
        res.Records.Add(ship.FormKey);

        var kept = new List<Cell>();
        // b27: every child of every linked source cell, kept or not, to name links into a cell left childless
        var srcChildren = new HashSet<FormKey>();
        foreach (var c in ship.Components)
        {
            if (c is SpaceshipWeaponBindingsComponent wb) res.WeaponSlots.AddRange(new[] { wb.Slot1, wb.Slot2, wb.Slot3 }.Where(x => x >= 0));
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
            res.SourceRefs += (src.Temporary?.Count ?? 0) + (src.Persistent?.Count ?? 0);
            res.SourceNavmeshes += src.NavigationMeshes?.Count ?? 0;
            res.SourceSnapLinks += src.ShipBlueprintSnapLinks?.Count ?? 0;
            foreach (var ch in (src.Temporary ?? Array.Empty<IPlacedGetter>()).Concat(src.Persistent ?? Array.Empty<IPlacedGetter>())) srcChildren.Add(ch.FormKey);
            foreach (var nm in src.NavigationMeshes ?? Array.Empty<INavigationMeshGetter>()) srcChildren.Add(nm.FormKey);
            foreach (var po in (src.Temporary ?? Array.Empty<IPlacedGetter>()).Concat(src.Persistent ?? Array.Empty<IPlacedGetter>()).OfType<IPlacedObjectGetter>())
            {
                if (po.BlueprintPartOrigin is not uint part) continue;
                res.SourcePartOriginRefs++;
                if (res.WeaponSlots.Contains((int)part)) res.SourceWeaponSlotRefs[(int)part] = res.SourceWeaponSlotRefs.TryGetValue((int)part, out var n) ? n + 1 : 1;
            }
            if (req.Children == CellChildren.All || (req.Children == CellChildren.ExteriorOnly && KindOf(src) == "Exterior"))
            {
                // b26/b27: keep the children, each under a new FormID from the ship's own range
                KeepChildren(src, cell, map, ids, res);
                kept.Add(cell);
                res.Cells.Add((src.FormKey, cell.FormKey, KindOf(src)));
                AddInteriorCell(target, cell);
                continue;
            }
            // childless: the record only (WP-016 OwnBlueprintCells, PROVEN to spawn on bor b22)
            cell.Temporary.Clear();
            cell.Persistent.Clear();
            cell.NavigationMeshes.Clear();
            cell.ShipBlueprintSnapLinks = null;
            var own = target.ModKey;
            var outside = cell.EnumerateFormLinks().Select(x => x.FormKey)
                .Where(x => !x.IsNull && x.ModKey != own && x != src.FormKey && !AllowedMasters.Contains(x.ModKey)).Distinct().ToList();
            if (outside.Count > 0) cell.RemapLinks(outside.ToDictionary(x => x, _ => FormKey.Null));
            res.CellLinksCleared.AddRange(outside);
            res.RefsCopied += cell.Temporary.Count + cell.Persistent.Count;
            res.NavmeshesCopied += cell.NavigationMeshes.Count;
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

        // Remap every link among the copies (the ship's cell links to the cell copies, its pilot to our captain).
        var mine = res.Records.Concat(res.Children).ToHashSet();
        foreach (var rec in target.EnumerateMajorRecords().Where(r => mine.Contains(r.FormKey)))
            rec.RemapLinks(map);
        // b26: what a kept cell (and its children) still links outside our plugin and the allowed masters is cleared and
        // counted: a record of the blueprint plugin we did not copy, or a child of a cell that stayed childless
        // b27: a kept cell's template location is copied (its special-reference list names the cell's refs), then
        // whatever still points outside is cleared and classified
        foreach (var cell in kept) CopyLocations(target, cell, map, req, ids, res);
        var targets = new Dictionary<FormKey, (string Kind, int Links)>();
        foreach (var cell in kept) ClearExternal(target.ModKey, cell, res, srcChildren, targets);
        foreach (var (k, t) in targets.OrderByDescending(x => x.Value.Links).ThenBy(x => x.Key.ToString(), StringComparer.Ordinal).Take(40))
            res.ExternalTargets.Add((k, t.Kind, req.Describe(k), t.Links));
        return res;
    }

    /// <summary>b26: copies the source cell's refs (Temporary, Persistent) and navmeshes into the cell copy, each under a
    /// new FormID (map: source child -> copy, so the final remap rewires ref-to-ref, snap and navmesh door links); snap
    /// links stay on the cell (the Duplicate kept them) and are remapped with it. A ref whose base lives outside the
    /// allowed masters (it could not load without that master) is left out and counted.</summary>
    static void KeepChildren(ICellGetter src, Cell cell, Dictionary<FormKey, FormKey> map, IdAllocator ids, CopyResult res)
    {
        cell.Temporary.Clear();
        cell.Persistent.Clear();
        cell.NavigationMeshes.Clear();
        void Refs(IReadOnlyList<IPlacedGetter>? from, IList<IPlaced> to)
        {
            foreach (var p in from ?? Array.Empty<IPlacedGetter>())
            {
                var b = p is IPlacedObjectGetter po ? po.Base.FormKeyNullable : p is IPlacedNpcGetter pn ? pn.Base.FormKeyNullable : null;
                if (b is { } bk && !bk.IsNull && !AllowedMasters.Contains(bk.ModKey))
                {
                    res.RefsDroppedExternalBase++;
                    if (res.DroppedBaseSamples.Count < 20) res.DroppedBaseSamples.Add($"{p.FormKey} base {bk}");
                    continue;
                }
                var copy = (IPlaced)((IMajorRecordGetter)p).Duplicate(ids.Next());
                map[p.FormKey] = copy.FormKey;
                res.Children.Add(copy.FormKey);
                to.Add(copy);
                res.RefsCopied++;
            }
        }
        Refs(src.Temporary, cell.Temporary);
        Refs(src.Persistent, cell.Persistent);
        foreach (var n in src.NavigationMeshes ?? Array.Empty<INavigationMeshGetter>())
        {
            var copy = (NavigationMesh)((IMajorRecordGetter)n).Duplicate(ids.Next());
            map[n.FormKey] = copy.FormKey;
            res.Children.Add(copy.FormKey);
            cell.NavigationMeshes.Add(copy);
            res.NavmeshesCopied++;
        }
        res.SnapLinks += cell.ShipBlueprintSnapLinks?.Count ?? 0;
    }

    /// <summary>b27: the template location (LCTN) a kept cell links in the blueprint plugin is copied under a new FormID
    /// (EditorID ship + "_" + kind + "Location"), its links remapped with the copy map (its Master Special References and
    /// initially-disabled refs name the cells' refs: pilot seat, cockpit, doors, crew spawn and land-deck markers, READ in
    /// the SF1Edit dump of the Razorleaf's BlueprintInteriorMantisShip_TemplateLocation), and every kept record that named
    /// the vanilla location (the cell's XLCN, persistent-location links of its refs) names the copy.</summary>
    static void CopyLocations(StarfieldMod target, Cell cell, Dictionary<FormKey, FormKey> map, CopyRequest req, IdAllocator ids, CopyResult res)
    {
        var own = target.ModKey;
        var locs = new Dictionary<FormKey, FormKey>();
        void Visit(IMajorRecordGetter rec)
        {
            foreach (var l in rec.EnumerateFormLinks())
            {
                var k = l.FormKey;
                if (k.IsNull || k.ModKey == own || AllowedMasters.Contains(k.ModKey) || locs.ContainsKey(k)) continue;
                if (map.TryGetValue(k, out var done)) { locs[k] = done; continue; }
                var src = req.LocationSource(k);
                if (src == null) continue;
                var copy = (Location)src.Duplicate(ids.Next());
                copy.EditorID = req.EditorId + "_" + KindOfCell(cell) + "Location";
                target.Locations.Add(copy);
                map[k] = copy.FormKey;
                locs[k] = copy.FormKey;
                copy.RemapLinks(map);
                res.LocationsCopied.Add((k, copy.FormKey));
                res.Records.Add(copy.FormKey);
            }
        }
        var self = (Cell)cell.DeepCopy();
        self.Temporary.Clear(); self.Persistent.Clear(); self.NavigationMeshes.Clear();
        Visit(self);
        foreach (var p in cell.Temporary.Concat(cell.Persistent)) Visit(p);
        if (locs.Count == 0) return;
        cell.RemapLinks(locs);
        foreach (var p in cell.Temporary.Concat(cell.Persistent)) p.RemapLinks(locs);
        foreach (var n in cell.NavigationMeshes) n.RemapLinks(locs);
        // a location copied for one cell may name refs of another kept cell: they were in the map before the copy
    }

    static string KindOfCell(Cell cell)
    {
        var id = cell.EditorID ?? "";
        return id.EndsWith("_InteriorCell", StringComparison.Ordinal) ? "Interior" : id.EndsWith("_ExteriorCell", StringComparison.Ordinal) ? "Exterior" : "Linked";
    }

    static string LinkKind(IFormLinkGetter l)
    {
        var n = l.Type.Name;
        if (n.StartsWith("I") && n.Length > 1 && char.IsUpper(n[1])) n = n.Substring(1);
        if (n.EndsWith("Getter")) n = n.Substring(0, n.Length - 6);
        return n;
    }

    static void ClearExternal(ModKey own, Cell cell, CopyResult res, HashSet<FormKey> srcChildren, Dictionary<FormKey, (string Kind, int Links)> targets)
    {
        var outside = new Dictionary<FormKey, FormKey>();
        void Visit(IMajorRecordGetter rec)
        {
            foreach (var l in rec.EnumerateFormLinks())
            {
                var k = l.FormKey;
                if (k.IsNull || k.ModKey == own || AllowedMasters.Contains(k.ModKey)) continue;
                outside[k] = FormKey.Null;
                res.ExternalLinksCleared++;
                var pk = k.ModKey.FileName.String;
                res.ExternalByPlugin[pk] = res.ExternalByPlugin.TryGetValue(pk, out var n) ? n + 1 : 1;
                var kind = srcChildren.Contains(k) ? "child_of_childless_cell" : LinkKind(l);
                res.ExternalByType[kind] = res.ExternalByType.TryGetValue(kind, out var m) ? m + 1 : 1;
                targets[k] = targets.TryGetValue(k, out var t) ? (t.Kind, t.Links + 1) : (kind, 1);
                if (res.ExternalSamples.Count < 20) res.ExternalSamples.Add($"{rec.FormKey} -> {k}");
            }
        }
        foreach (var p in cell.Temporary.Concat(cell.Persistent)) Visit(p);
        foreach (var n in cell.NavigationMeshes) Visit(n);
        var self = (Cell)cell.DeepCopy();
        self.Temporary.Clear(); self.Persistent.Clear(); self.NavigationMeshes.Clear();
        Visit(self);
        if (outside.Count == 0) return;
        cell.RemapLinks(outside);
        foreach (var p in cell.Temporary.Concat(cell.Persistent)) p.RemapLinks(outside);
        foreach (var n in cell.NavigationMeshes) n.RemapLinks(outside);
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

    /// <summary>The FLFM links of a ship GBFM (its blueprint cells), as stored.</summary>
    public static List<FormKey> CellLinks(IGenericBaseFormGetter g) =>
        g.Components.OfType<IFormLinkDataComponentGetter>()
            .SelectMany(f => f.Links ?? (IReadOnlyList<IFormLinkComponentLinkGetter>)Array.Empty<IFormLinkComponentLinkGetter>())
            .Select(l => l.LinkedForm.FormKey).Where(k => !k.IsNull).ToList();

    /// <summary>Links that still point at a record this copy replaced (must be none: a missed remap).</summary>
    public static List<string> StaleLinks(IModGetter mod, CopyResult res, IEnumerable<FormKey> replaced)
    {
        var old = replaced.ToHashSet();
        var mine = res.Records.Concat(res.Children).ToHashSet();
        var bad = new List<string>();
        foreach (var rec in mod.EnumerateMajorRecords().Where(r => mine.Contains(r.FormKey)))
            foreach (var l in rec.EnumerateFormLinks())
                if (old.Contains(l.FormKey)) bad.Add($"{rec.FormKey} -> {l.FormKey}");
        return bad;
    }
}

/// <summary>b24 (bor): our copies fly but do no damage while the vanilla Camulus kills the target in 7 s. Field-level
/// differences between a record as written (read back from the file) and its vanilla source, after mapping the copy's
/// own links back to the records they replace (cell copies to the vanilla cells, our captain to the vanilla pilot), so
/// only what the copy or the write really changed is listed. Paths only (e.g.
/// "Components[12 SpaceshipWeaponBindingsComponent].Slot1"), never values.</summary>
public static class RecordDiff
{
    static readonly HashSet<string> Skip = new() { "FormKey", "EditorID", "TitleString", "Registration", "StaticRegistration" };

    public static List<string> Diff(IMajorRecordGetter source, IMajorRecordGetter copy, IReadOnlyDictionary<FormKey, FormKey> copyToSource)
    {
        var b = (IMajorRecord)copy.DeepCopy();
        b.RemapLinks(copyToSource);
        var a = (IMajorRecord)source.DeepCopy();
        var res = new List<string>();
        Compare("", a, b, res, 0);
        return res;
    }

    static void Compare(string path, object? x, object? y, List<string> res, int depth)
    {
        if (x == null && y == null) return;
        if (x == null || y == null) { res.Add(path == "" ? "(record)" : path); return; }
        switch (x)
        {
            case string or Enum or FormKey or P3Float or System.Drawing.Color:
                if (!x.Equals(y)) res.Add(path);
                return;
            case IFormLinkGetter fx:
                if (y is not IFormLinkGetter fy || fx.FormKeyNullable != fy.FormKeyNullable) res.Add(path);
                return;
            case ITranslatedStringGetter tx:
                if (y is not ITranslatedStringGetter ty || tx.String != ty.String) res.Add(path);
                return;
            case System.Collections.IEnumerable ex when y is System.Collections.IEnumerable ey:
                {
                    var la = ex.Cast<object?>().ToList();
                    var lb = ey.Cast<object?>().ToList();
                    if (la.Count != lb.Count) { res.Add($"{path}.Count"); return; }
                    for (var i = 0; i < la.Count; i++)
                    {
                        var name = la[i]?.GetType().Name.Replace("BinaryOverlay", "");
                        var label = la[i] == null || la[i]!.GetType().IsPrimitive ? $"{i}" : $"{i} {name}";
                        if (la[i]?.GetType() != lb[i]?.GetType()) { res.Add($"{path}[{label}].Type"); continue; }
                        Compare($"{path}[{label}]", la[i], lb[i], res, depth + 1);
                    }
                    return;
                }
        }
        var t = x.GetType();
        if (t.IsPrimitive || t.IsValueType || depth > 8)
        {
            if (!x.Equals(y)) res.Add(path);
            return;
        }
        foreach (var p in t.GetProperties(System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance))
        {
            if (Skip.Contains(p.Name) || p.GetIndexParameters().Length > 0 || !p.CanRead) continue;
            if (typeof(Type).IsAssignableFrom(p.PropertyType) || p.PropertyType.Name.Contains("Registration")) continue;
            Compare(path == "" ? p.Name : $"{path}.{p.Name}", p.GetValue(x), p.GetValue(y), res, depth + 1);
        }
    }

    /// <summary>The script names a record's VMAD carries (the captain copy drops them: CellsAndScripts.DropScripts).</summary>
    public static List<string> ScriptNames(IMajorRecordGetter r) =>
        r.GetType().GetProperty("VirtualMachineAdapter")?.GetValue(r) is IAVirtualMachineAdapterGetter vm
            ? vm.Scripts.Select(s => s.Name).ToList() : new List<string>();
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
