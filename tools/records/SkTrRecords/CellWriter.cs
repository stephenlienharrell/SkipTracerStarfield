// Our own interior cells and the references placed in them (WP-006; MASTER-PLAN section 2.7, F-06; D26: never a ref
// in a vanilla cell): grouping, placement, the navmesh carry-over from a CK-saved copy of the work plugin, and the
// reflection helpers. The plan fields are read in RecordWriter.cs (WriteCell, WritePlaced; check-parity.mjs scans it).
// Proven by WP-205 P5 on bor: new Cell(..){Flags = IsInteriorCell}, cell.Temporary.Add(placed), Position as P3Float,
// a CellBlock/CellSubBlock pair in mod.Cells.Records. Members this file reaches by reflection (Scale, LightingTemplate,
// NavigationMeshes, VirtualMachineAdapter, the NavigationMesh DeepCopy mixin) are not yet proven for Mutagen 0.54.4
// Starfield; reflection keeps the generator compiling if a name differs, and the write fails with E_WRITER naming the
// member (tools/records/SkTrRecords.Tests/CellTests.cs checks each one on bor).
using System.Collections;
using System.Reflection;
using System.Text.Json.Nodes;
using Mutagen.Bethesda;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;
using Noggog;

namespace SkTrRecords;

public static class CellWriter
{
    const StarfieldRelease Release = StarfieldRelease.Starfield;
    public const int FlagPersistent = 0x400;       // record header flag: persistent reference
    public const int FlagInitiallyDisabled = 0x800; // record header flag: initially disabled reference

    /// <summary>Interior cells live in block (id % 10), sub-block ((id / 10) % 10) of the cell group, as the engine groups them.</summary>
    public static void AddCell(StarfieldMod mod, Cell cell)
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

    public static void Place(Cell cell, PlacedObject p)
    {
        // Temporary is proven by WP-205 P5; Persistent is reached by reflection (see the file header).
        if ((p.MajorRecordFlagsRaw & FlagPersistent) != 0) Reflect.GetList(cell, "Persistent").Add(p);
        else cell.Temporary.Add(p);
    }

    public static float Rad(float deg) => (float)(deg * Math.PI / 180.0);
    public static double Deg(float rad) => Math.Round(rad * 180.0 / Math.PI, 4);

    /// <summary>Drop the scripts a copied vanilla record brought along (a copied terminal must not run vanilla code).</summary>
    public static void DropScripts(object record) => Reflect.SetValue(record, "VirtualMachineAdapter", null, optional: true);

    // ------------------------------------------------------------ navmesh carry-over

    /// <summary>
    /// Copies the navmeshes of every planned cell that asks for one (plan "navmesh": true) from a CK-saved copy of the
    /// work plugin into the generated cells, keeping their FormIDs (the CK saved them into the same plugin name, so every
    /// link inside a navmesh still points at the same cell). Each copied FormID must lie inside lo..hi (the cell's
    /// FormID block) and must not be a planned record's. Returns (cell editorId, navmesh local IDs).
    /// </summary>
    public static List<(string Cell, List<uint> Ids)> ImportNavmeshes(StarfieldMod mod, JsonObject plan, string sourcePath, uint lo, uint hi)
    {
        var planIds = Plan.Arr(plan, "records").Select(n => Convert.ToUInt32(n!["formId"]!.GetValue<string>(), 16)).ToHashSet();
        var wanted = Plan.Arr(plan, "records").Select(n => n!.AsObject())
            .Where(r => Plan.Str(r, "kind") == "Cell" && Plan.Bool(r, "navmesh"))
            .Select(r => Convert.ToUInt32(Plan.Str(r, "formId")!, 16)).ToHashSet();
        var targets = AllCells(mod).Where(c => wanted.Contains(c.FormKey.ID)).ToDictionary(c => c.FormKey.ID);
        using var src = Io.Read(sourcePath, plan, null);
        if (src.ModKey != mod.ModKey)
            throw new InvalidDataException($"E_NAVMESH: the navmesh source is {src.ModKey.FileName}, the work plugin is {mod.ModKey.FileName} (save the CK copy under the work plugin's name)");
        var result = new List<(string, List<uint>)>();
        var sourceCells = src.Cells.Records.SelectMany(b => b.SubBlocks).SelectMany(sb => sb.Cells).ToDictionary(c => c.FormKey.ID);
        foreach (var (id, cell) in targets.OrderBy(kv => kv.Key))
        {
            if (!sourceCells.TryGetValue(id, out var srcCell))
                throw new InvalidDataException($"E_NAVMESH: cell {cell.EditorID} [{id:X6}] is not in the navmesh source");
            var ids = new List<uint>();
            var targetList = Reflect.GetList(cell, "NavigationMeshes");
            foreach (var nm in Reflect.GetEnumerable(srcCell, "NavigationMeshes"))
            {
                var rec = (IMajorRecordGetter)nm!;
                var nid = rec.FormKey.ID;
                if (rec.FormKey.ModKey != mod.ModKey)
                    throw new InvalidDataException($"E_NAVMESH: navmesh {rec.FormKey} of {cell.EditorID} belongs to another plugin");
                if (nid < lo || nid > hi)
                    throw new InvalidDataException($"E_NAVMESH: navmesh {nid:X6} of {cell.EditorID} is outside the block {lo:X6}..{hi:X6} (build the CK work copy with --next-formid)");
                if (planIds.Contains(nid))
                    throw new InvalidDataException($"E_NAVMESH: navmesh {nid:X6} of {cell.EditorID} reuses a planned record's FormID");
                targetList.Add(Reflect.DeepCopy(nm!));
                ids.Add(nid);
            }
            if (ids.Count == 0) throw new InvalidDataException($"E_NAVMESH: cell {cell.EditorID} has no navmesh in the source");
            result.Add((cell.EditorID ?? id.ToString("X6"), ids));
        }
        return result;
    }

    public static IEnumerable<Cell> AllCells(StarfieldMod mod) =>
        mod.Cells.Records.SelectMany(b => b.SubBlocks).SelectMany(sb => sb.Cells);
}

/// <summary>Reflection helpers for Mutagen members not yet proven for Starfield 0.54.4 (see the file header).</summary>
public static class Reflect
{
    static PropertyInfo Prop(object o, string name, bool optional = false)
    {
        var p = o.GetType().GetProperty(name, BindingFlags.Public | BindingFlags.Instance);
        if (p == null && !optional) throw new InvalidDataException($"E_WRITER: {o.GetType().Name} has no property {name} in this Mutagen build");
        return p!;
    }

    public static void SetValue(object o, string name, object? value, bool optional = false)
    {
        var p = Prop(o, name, optional);
        if (p == null) return;
        var t = Nullable.GetUnderlyingType(p.PropertyType) ?? p.PropertyType;
        p.SetValue(o, value == null ? null : (t.IsInstanceOfType(value) ? value : Convert.ChangeType(value, t)));
    }

    public static object? GetValue(object o, string name, bool optional = false)
    {
        var p = Prop(o, name, optional);
        return p?.GetValue(o);
    }

    /// <summary>Sets a form link property (IFormLink or IFormLinkNullable) through its SetTo(FormKey) method.</summary>
    public static void SetLink(object o, string name, FormKey key)
    {
        var link = GetValue(o, name) ?? throw new InvalidDataException($"E_WRITER: {o.GetType().Name}.{name} is null");
        var m = link.GetType().GetMethod("SetTo", new[] { typeof(FormKey) })
            ?? throw new InvalidDataException($"E_WRITER: {o.GetType().Name}.{name} has no SetTo(FormKey)");
        m.Invoke(link, new object[] { key });
    }

    /// <summary>The FormKey of a link property, or null when it is null or absent.</summary>
    public static string? LinkText(object o, string name)
    {
        var link = GetValue(o, name, optional: true);
        if (link is IFormLinkGetter l) return l.IsNull ? null : l.FormKey.ToString();
        return null;
    }

    public static IEnumerable<object?> GetEnumerable(object o, string name) =>
        GetValue(o, name) is IEnumerable e ? e.Cast<object?>() : Array.Empty<object?>();

    public static IList GetList(object o, string name)
    {
        var v = GetValue(o, name);
        if (v is IList l) return l;
        throw new InvalidDataException($"E_WRITER: {o.GetType().Name}.{name} is not a list in this Mutagen build");
    }

    /// <summary>record.DeepCopy() through the generated "&lt;Type&gt;MixIn" class of the record's getter interface.</summary>
    public static object DeepCopy(object record)
    {
        var asm = typeof(Cell).Assembly;
        var name = record.GetType().Name.Replace("BinaryOverlay", "");
        var mixin = asm.GetType($"Mutagen.Bethesda.Starfield.{name}MixIn")
            ?? throw new InvalidDataException($"E_WRITER: no {name}MixIn in this Mutagen build");
        var m = mixin.GetMethods(BindingFlags.Public | BindingFlags.Static)
            .Where(x => x.Name == "DeepCopy" && x.GetParameters().Length >= 1 && x.GetParameters()[0].ParameterType.IsInstanceOfType(record)
                        && !x.GetParameters().Any(p => p.IsOut || p.ParameterType.IsByRef))
            .OrderBy(x => x.GetParameters().Length).FirstOrDefault()
            ?? throw new InvalidDataException($"E_WRITER: no {name}MixIn.DeepCopy in this Mutagen build");
        var args = m.GetParameters().Select((p, i) => i == 0 ? record : (p.HasDefaultValue ? p.DefaultValue : Type.Missing)).ToArray();
        return m.Invoke(null, args) ?? throw new InvalidDataException($"E_WRITER: {name}MixIn.DeepCopy returned null");
    }
}
