// Proto016Ships: the ship records of the WP-016 throwaway test plugin SkTr_Proto_WP016.esm (leaf-wp-016.2).
//
// The records generator (tools/records) writes no ship records (README "Not supported"), and SF1Edit scripts are
// read-only on bor (tools/pc/xedit/readonly-rules.json). So this dev-only tool adds them with Mutagen 0.54.4 (the
// generator's pin), text only, after the generator has built the plugin's harness quest:
//
//   Proto016Ships build --spec ships.json --in <generator out>\SkTr_Proto_WP016.esm --out-dir <dir> --data <game Data>
//                       [--report report.json]
//
// 1. opens the source masters of the spec (default Starfield.esm, then BlueprintShips-Starfield.esm, which holds the
//    winning ship templates) read-only from --data and checks every "facts" row (FormKey -> signature + EditorID);
// 2. reads the generator's medium plugin, adds each spec record as a NEW record (never an override, D26) with the
//    spec's FormID inside the WP-016 block: copyAvif (an actor value copied from a vanilla one), copyModule and
//    copyShip (GBFM copies: own name, scripts dropped, property sheet entries set or removed, blueprint parts
//    swapped to our module copies);
// 3. refuses any link of a new record to a plugin outside allowedMasters (E_MASTER), writes the plugin again with the
//    generator's medium encoding (SkTrRecords.MediumEncoding), reads it back and checks every record; prints
//    SHIPS OK records=<n> added=<n> masters=<list> and writes the report JSON.
// Nothing here is shipped; the plugin lives only in the MO2 mod SkTr-Proto-WP016 on bor (MASTER-PLAN 1.1 rule 4).
using System.Text.Json;
using System.Text.Json.Nodes;
using Mutagen.Bethesda;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Cache;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;
using Noggog;

namespace Proto016Ships;

public static class Program
{
    public static int Main(string[] args)
    {
        try
        {
            if (args.Length == 0 || args[0] != "build") return Usage();
            string? Opt(string k) { var i = Array.IndexOf(args, k); return i >= 0 && i + 1 < args.Length ? args[i + 1] : null; }
            var spec = Spec.Load(Opt("--spec") ?? throw new ArgumentException("--spec"));
            var result = ShipTool.Build(spec, Opt("--in") ?? throw new ArgumentException("--in"),
                Opt("--out-dir") ?? throw new ArgumentException("--out-dir"), Opt("--data") ?? throw new ArgumentException("--data"));
            var report = Opt("--report");
            if (report != null) File.WriteAllText(report, result.Report.ToJsonString(new JsonSerializerOptions { WriteIndented = true }) + "\n");
            foreach (var line in result.Lines) Console.WriteLine(line);
            Console.WriteLine($"SHIPS OK records={result.Records} added={result.Added} masters={string.Join(",", result.Masters)}");
            return 0;
        }
        catch (Exception e)
        {
            Console.Error.WriteLine(e.Message.StartsWith("E_") ? e.Message : $"E_SHIPTOOL: {e}");
            return 1;
        }
    }

    static int Usage()
    {
        Console.Error.WriteLine("usage: Proto016Ships build --spec ships.json --in X.esm --out-dir DIR --data <game Data> [--report r.json]");
        return 2;
    }
}

/// <summary>The ship spec (tests/gates/WP-016/bor/proto/ships.json), validated on load.</summary>
public sealed class Spec
{
    public required string Plugin { get; init; }
    public required List<ModKey> Sources { get; init; }
    public required HashSet<ModKey> AllowedMasters { get; init; }
    public required uint BlockLo { get; init; }
    public required uint BlockHi { get; init; }
    public required List<JsonObject> Facts { get; init; }
    public required List<JsonObject> Records { get; init; }

    static readonly string[] Ops = { "copyAvif", "copyModule", "copyShip" };
    // the word the project never uses (AGENTS.md, D131), assembled so this file does not hold it
    static readonly string Banned = new string("sisemen".Reverse().ToArray());

    public static Spec Load(string path) => Parse(JsonNode.Parse(File.ReadAllText(path))!.AsObject());

    public static Spec Parse(JsonObject o)
    {
        if (o["format"]?.GetValue<string>() != "sktr-wp016-ships/1") throw new InvalidDataException("E_SPEC: format must be sktr-wp016-ships/1");
        var block = o["block"]!.AsArray().Select(v => Convert.ToUInt32(v!.GetValue<string>(), 16)).ToArray();
        var spec = new Spec
        {
            Plugin = o["plugin"]!.GetValue<string>(),
            Sources = o["sources"]!.AsArray().Select(v => ModKey.FromFileName(v!.GetValue<string>())).ToList(),
            AllowedMasters = o["allowedMasters"]!.AsArray().Select(v => ModKey.FromFileName(v!.GetValue<string>())).ToHashSet(),
            BlockLo = block[0],
            BlockHi = block[1],
            Facts = (o["facts"] as JsonArray ?? new JsonArray()).Select(v => v!.AsObject()).ToList(),
            Records = o["records"]!.AsArray().Select(v => v!.AsObject()).ToList(),
        };
        var seenIds = new HashSet<uint>();
        var seenEdids = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var r in spec.Records)
        {
            var op = r["op"]?.GetValue<string>() ?? "";
            var edid = r["editorId"]?.GetValue<string>() ?? "";
            if (!Ops.Contains(op)) throw new InvalidDataException($"E_SPEC: unknown op '{op}' ({edid})");
            if (!System.Text.RegularExpressions.Regex.IsMatch(edid, "^SkTr_[A-Za-z0-9_]+$")) throw new InvalidDataException($"E_SPEC: EditorID '{edid}' needs the SkTr_ prefix");
            if (edid.Contains(Banned, StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException("E_SPEC: banned word (D131)");
            var id = Convert.ToUInt32(r["formId"]!.GetValue<string>(), 16);
            if (id < spec.BlockLo || id > spec.BlockHi) throw new InvalidDataException($"E_BLOCK: {edid} {id:X6} is outside {spec.BlockLo:X6}-{spec.BlockHi:X6}");
            if (!seenIds.Add(id)) throw new InvalidDataException($"E_SPEC: FormID {id:X6} used twice");
            if (!seenEdids.Add(edid)) throw new InvalidDataException($"E_SPEC: EditorID {edid} used twice");
            foreach (var k in r.Select(kv => kv.Key))
                if (!new[] { "op", "editorId", "formId", "from", "name", "setProperties", "removeProperties", "swapPart", "note" }.Contains(k))
                    throw new InvalidDataException($"E_SPEC: unknown field '{k}' in {edid}");
        }
        return spec;
    }

    public FormKey OwnKey(string edidOrKey, Dictionary<string, FormKey> own) =>
        own.TryGetValue(edidOrKey, out var fk) ? fk : FormKey.Factory(edidOrKey);
}

public sealed record BuildResult(int Records, int Added, List<string> Masters, List<string> Lines, JsonObject Report);

public static class ShipTool
{
    const StarfieldRelease Release = StarfieldRelease.Starfield;

    /// <summary>Opens a source master read-only from the Data folder (null when absent).</summary>
    static IStarfieldModDisposableGetter? OpenSource(string data, ModKey key)
    {
        var path = Path.Combine(data, key.FileName.String);
        if (!File.Exists(path)) return null;
        return StarfieldMod.Create(Release).FromPath(path).WithLoadOrderFromHeaderMasters().WithDataFolder(data).Construct();
    }

    sealed class Sources : IDisposable
    {
        public readonly List<(ModKey Key, IStarfieldModDisposableGetter Mod, ILinkCache Cache)> List = new();
        public void Dispose() { foreach (var s in List) s.Mod.Dispose(); }

        /// <summary>The winning version of a record: the last source that holds it, and which source that was.</summary>
        public (IStarfieldMajorRecordGetter Rec, ModKey From) Resolve(FormKey fk, string what)
        {
            for (var i = List.Count - 1; i >= 0; i--)
                if (List[i].Cache.TryResolve<IStarfieldMajorRecordGetter>(fk, out var rec) && rec != null)
                    return (rec, List[i].Key);
            throw new InvalidDataException($"E_SOURCE: {what} {fk} was not found in {string.Join(", ", List.Select(s => s.Key.FileName.String))}");
        }
    }

    public static BuildResult Build(Spec spec, string inPath, string outDir, string data)
    {
        if (!string.Equals(Path.GetFileName(inPath), spec.Plugin, StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException($"E_NAME: --in must be {spec.Plugin}");
        var lines = new List<string>();
        var report = new JsonObject { ["format"] = "sktr-wp016-ships-report/1", ["plugin"] = spec.Plugin };
        using var src = new Sources();
        foreach (var key in spec.Sources)
        {
            var m = OpenSource(data, key) ?? throw new InvalidDataException($"E_SOURCE: {key.FileName} is not in {data}");
            src.List.Add((key, m, m.ToImmutableLinkCache()));
        }

        // 1. facts
        var facts = new JsonArray();
        foreach (var f in spec.Facts)
        {
            var fk = FormKey.Factory(f["formKey"]!.GetValue<string>());
            var (rec, from) = src.Resolve(fk, "fact");
            var sig = SigOf(rec);
            var ok = sig == f["sig"]!.GetValue<string>() && rec.EditorID == f["editorId"]!.GetValue<string>();
            facts.Add(new JsonObject { ["formKey"] = fk.ToString(), ["sig"] = sig, ["editorId"] = rec.EditorID, ["from"] = from.FileName.String, ["ok"] = ok });
            lines.Add($"FACT {fk} {sig} {rec.EditorID} from={from.FileName} {(ok ? "ok" : "MISMATCH")}");
            if (!ok) throw new InvalidDataException($"E_FACT: {fk} is {sig} {rec.EditorID}, spec says {f["sig"]} {f["editorId"]}");
        }
        report["facts"] = facts;

        // 2. the generator's plugin, mutable; records added as new
        var ownKey = ModKey.FromFileName(spec.Plugin);
        var mod = (StarfieldMod)StarfieldMod.Create(Release).FromPath(inPath).WithLoadOrder(spec.AllowedMasters.ToArray())
            .WithDataFolder(data).Mutable().Construct();
        var before = mod.EnumerateMajorRecords().Count();
        var own = new Dictionary<string, FormKey>(StringComparer.OrdinalIgnoreCase);
        foreach (var r in spec.Records)
            own[r["editorId"]!.GetValue<string>()] = new FormKey(ownKey, Convert.ToUInt32(r["formId"]!.GetValue<string>(), 16));
        foreach (var existing in mod.EnumerateMajorRecords())
            if (own.Values.Contains(existing.FormKey)) throw new InvalidDataException($"E_BLOCK: {existing.FormKey} is already used by {existing.EditorID}");

        var recReport = new JsonArray();
        var nextCell = 0x001220u;
        foreach (var r in spec.Records)
        {
            var op = r["op"]!.GetValue<string>();
            var edid = r["editorId"]!.GetValue<string>();
            var fk = own[edid];
            var fromKey = FormKey.Factory(r["from"]!.GetValue<string>());
            var (srcRec, winner) = src.Resolve(fromKey, edid + " source");
            var row = new JsonObject { ["editorId"] = edid, ["formId"] = fk.ID.ToString("X6"), ["op"] = op, ["from"] = fromKey.ToString(), ["winner"] = winner.FileName.String };
            switch (op)
            {
                case "copyAvif":
                    {
                        var s = srcRec as IActorValueInformationGetter ?? throw new InvalidDataException($"E_KIND: {edid} copies {fromKey}, which is not an AVIF");
                        var av = mod.ActorValueInformation.DuplicateInAsNewRecord(s, edid, fk);
                        av.Name = r["name"]?.GetValue<string>() ?? edid;
                        av.Abbreviation = null;
                        av.VirtualMachineAdapter = null;
                        break;
                    }
                case "copyModule":
                case "copyShip":
                    {
                        var s = srcRec as IGenericBaseFormGetter ?? throw new InvalidDataException($"E_KIND: {edid} copies {fromKey}, which is not a GBFM");
                        var g = mod.GenericBaseForms.DuplicateInAsNewRecord(s, edid, fk);
                        g.VirtualMachineAdapter = null;
                        var comps = g.Components;
                        comps.RemoveAll(c => c is PapyrusScriptsComponent);
                        var full = comps.OfType<FullNameComponent>().FirstOrDefault();
                        if (full == null) { full = new FullNameComponent(); comps.Add(full); }
                        full.Name = r["name"]?.GetValue<string>() ?? edid;
                        EditSheet(g, r, spec, own, row);
                        if (op == "copyShip") nextCell = OwnBlueprintCells(mod, g, spec, src, ownKey, nextCell, row, lines);
                        if (op == "copyShip") SwapParts(g, r, spec, own, row);
                        else if (r["swapPart"] != null) throw new InvalidDataException($"E_SPEC: swapPart is for copyShip only ({edid})");
                        var bp = g.Components.OfType<BlueprintComponent>().FirstOrDefault();
                        row["blueprintItems"] = bp?.Items?.Count ?? 0;
                        if (op == "copyShip" && bp == null) throw new InvalidDataException($"E_KIND: {edid} copies {fromKey}, which has no blueprint (not a ship)");
                        break;
                    }
            }
            recReport.Add(row);
            lines.Add($"ADDED {fk.ID:X6} {edid} {op} from={fromKey} winner={winner.FileName}");
        }

        // 3. masters, write, read back
        var added = mod.EnumerateMajorRecords().Where(x => own.Values.Contains(x.FormKey)).ToList();
        var bad = added.SelectMany(x => x.EnumerateFormLinks().Select(l => (x.EditorID, l.FormKey)))
            .Where(t => !t.FormKey.IsNull && t.FormKey.ModKey != ownKey && !spec.AllowedMasters.Contains(t.FormKey.ModKey)).ToList();
        if (bad.Count > 0)
            throw new InvalidDataException("E_MASTER: links outside the allowed masters: " + string.Join("; ", bad.Take(12).Select(t => $"{t.EditorID} -> {t.FormKey}")) + (bad.Count > 12 ? $" (+{bad.Count - 12} more)" : ""));
        mod.ModHeader.Stats.NextFormID = Math.Max(mod.ModHeader.Stats.NextFormID, mod.EnumerateMajorRecords().Where(x => x.FormKey.ModKey == ownKey).Max(x => x.FormKey.ID) + 1);
        SkTrRecords.MediumEncoding.Register(ownKey);
        Directory.CreateDirectory(outDir);
        var outPath = Path.Combine(outDir, spec.Plugin);
        if (Path.GetFullPath(outPath) == Path.GetFullPath(inPath)) throw new InvalidDataException("E_NAME: --out-dir must differ from the folder of --in");
        mod.BeginWrite.ToPath(outPath).WithLoadOrder(spec.AllowedMasters.ToArray()).WithDataFolder(data).NoNextFormIDProcessing().Write();

        using var back = StarfieldMod.Create(Release).FromPath(outPath).WithLoadOrder(spec.AllowedMasters.ToArray()).WithDataFolder(data).Construct();
        var masters = back.ModHeader.MasterReferences.Select(m => m.Master.FileName.String).ToList();
        foreach (var m in masters)
            if (!spec.AllowedMasters.Contains(ModKey.FromFileName(m))) throw new InvalidDataException($"E_MASTER: the written plugin lists {m}");
        foreach (var row in recReport.Select(x => x!.AsObject()))
        {
            var fk = own[row["editorId"]!.GetValue<string>()];
            var rec = back.EnumerateMajorRecords().FirstOrDefault(x => x.FormKey == fk)
                ?? throw new InvalidDataException($"E_READBACK: {fk} missing after the write");
            if (rec.EditorID != row["editorId"]!.GetValue<string>()) throw new InvalidDataException($"E_READBACK: {fk} has EditorID {rec.EditorID}");
            row["readBack"] = true;
            if (rec is IGenericBaseFormGetter g)
            {
                var sheet = g.Components.OfType<IPropertySheetComponentGetter>().FirstOrDefault();
                row["sheetAfter"] = new JsonArray((sheet?.Properties ?? (IReadOnlyList<IObjectPropertyGetter>)Array.Empty<IObjectPropertyGetter>())
                    .Select(p => (JsonNode)new JsonObject { ["av"] = p.ActorValue.FormKey.ToString(), ["value"] = p.Value }).ToArray());
                var bp = g.Components.OfType<IBlueprintComponentGetter>().FirstOrDefault();
                row["partsAfter"] = bp?.Items?.Count ?? 0;
                row["ownPartsAfter"] = bp?.Items?.Count(i => i.BaseItem.FormKey.ModKey == ownKey) ?? 0;
            }
        }
        report["records"] = recReport;
        report["masters"] = new JsonArray(masters.Select(m => (JsonNode)JsonValue.Create(m)!).ToArray());
        report["recordsTotal"] = back.EnumerateMajorRecords().Count();
        report["added"] = added.Count;
        report["sha256"] = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(File.ReadAllBytes(outPath))).ToLowerInvariant();
        return new BuildResult(back.EnumerateMajorRecords().Count(), added.Count, masters, lines, report);
    }

    static string SigOf(IStarfieldMajorRecordGetter rec) => rec switch
    {
        IActorValueInformationGetter => "AVIF",
        IGenericBaseFormGetter => "GBFM",
        IConditionRecordGetter => "CNDF",
        IQuestGetter => "QUST",
        IKeywordGetter => "KYWD",
        _ => rec.GetType().Name,
    };

    static FormKey AvKey(JsonNode? v, Dictionary<string, FormKey> own) =>
        own.TryGetValue(v!.GetValue<string>(), out var fk) ? fk : FormKey.Factory(v.GetValue<string>());

    /// <summary>Property sheet: removeProperties drops every entry of those AVs (error if none was there);
    /// setProperties replaces the value of an existing entry or adds one (a sheet is added if the record has none).</summary>
    static void EditSheet(GenericBaseForm g, JsonObject r, Spec spec, Dictionary<string, FormKey> own, JsonObject row)
    {
        var sheet = g.Components.OfType<PropertySheetComponent>().FirstOrDefault();
        var before = new JsonArray((sheet?.Properties ?? new ExtendedList<ObjectProperty>())
            .Select(p => (JsonNode)new JsonObject { ["av"] = p.ActorValue.FormKey.ToString(), ["value"] = p.Value }).ToArray());
        row["sheetBefore"] = before;
        foreach (var rm in r["removeProperties"] as JsonArray ?? new JsonArray())
        {
            var av = AvKey(rm, own);
            var n = sheet?.Properties?.RemoveAll(p => p.ActorValue.FormKey == av) ?? 0;
            if (n == 0) throw new InvalidDataException($"E_SHEET: {g.EditorID} has no {av} entry to remove");
        }
        foreach (var set in (r["setProperties"] as JsonArray ?? new JsonArray()).Select(x => x!.AsObject()))
        {
            var av = AvKey(set["av"], own);
            var value = (float)set["value"]!.GetValue<double>();
            if (sheet == null) { sheet = new PropertySheetComponent(); g.Components.Add(sheet); }
            sheet.Properties ??= new ExtendedList<ObjectProperty>();
            var hit = sheet.Properties.Where(p => p.ActorValue.FormKey == av).ToList();
            if (hit.Count == 0) sheet.Properties.Add(new ObjectProperty { ActorValue = new FormLink<IActorValueInformationGetter>(av), Value = value });
            else foreach (var p in hit) p.Value = value;
        }
    }

    /// <summary>The winning template links its two blueprint cells (BlueprintInterior/BlueprintExterior<Ship>), which live
    /// in BlueprintShips-Starfield.esm. Linking them needs a second master, a whole copy does not fit the WP-016 block
    /// (the Razorleaf's exterior cell alone holds 1007 refs), and a ship with no linked cells never finishes spawning
    /// (bor b22, try 4). So each copy gets its own copy of the two cell records WITHOUT their child records (refs,
    /// navmeshes, snap links); IDs from 001220 up. Every one is listed in the report (cellCopies) and in ships.txt.</summary>
    static uint OwnBlueprintCells(StarfieldMod mod, GenericBaseForm g, Spec spec, Sources src, ModKey ownKey, uint next, JsonObject row, List<string> lines)
    {
        var made = new JsonArray();
        foreach (var l in g.Components.OfType<FormLinkDataComponent>().SelectMany(c => c.Links ?? new ExtendedList<FormLinkComponentLink>()))
        {
            var from = l.LinkedForm.FormKey;
            if (from.IsNull || spec.AllowedMasters.Contains(from.ModKey) || from.ModKey == ownKey) continue;
            // a link that does not resolve to a vanilla cell stays as it is, and the E_MASTER check below refuses it
            ICellGetter? cg = null;
            for (var n = src.List.Count - 1; n >= 0 && cg == null; n--)
                if (src.List[n].Cache.TryResolve<ICellGetter>(from, out var found)) cg = found;
            if (cg == null) continue;
            if (next > spec.BlockHi) throw new InvalidDataException("E_BLOCK: no FormID left for a blueprint cell");
            var cell = (Cell)cg.Duplicate(new FormKey(ownKey, next++));
            cell.EditorID = $"{g.EditorID}_Cell{made.Count}";
            cell.Temporary.Clear();
            cell.Persistent.Clear();
            cell.NavigationMeshes.Clear();
            cell.ShipBlueprintSnapLinks = null;
            // the cell record itself may link one more record of the blueprint plugin (its location): cleared and listed
            var outside = cell.EnumerateFormLinks().Where(x => !x.FormKey.IsNull && !spec.AllowedMasters.Contains(x.FormKey.ModKey) && x.FormKey.ModKey != ownKey).Select(x => x.FormKey).Distinct().ToList();
            cell.RemapLinks(outside.ToDictionary(x => x, _ => FormKey.Null));
            int block = (int)(cell.FormKey.ID % 10), sub = (int)(cell.FormKey.ID / 10 % 10);
            var b = mod.Cells.Records.FirstOrDefault(x => x.BlockNumber == block);
            if (b == null) { b = new CellBlock { BlockNumber = block, GroupType = GroupTypeEnum.InteriorCellBlock }; mod.Cells.Records.Add(b); }
            var sb = b.SubBlocks.FirstOrDefault(x => x.BlockNumber == sub);
            if (sb == null) { sb = new CellSubBlock { BlockNumber = sub, GroupType = GroupTypeEnum.InteriorCellSubBlock }; b.SubBlocks.Add(sb); }
            sb.Cells.Add(cell);
            l.LinkedForm.SetTo(cell.FormKey);
            made.Add(new JsonObject { ["from"] = from.ToString(), ["formId"] = cell.FormKey.ID.ToString("X6"), ["editorId"] = cell.EditorID });
            lines.Add($"CELL {cell.FormKey.ID:X6} {cell.EditorID} from={from} children=none cleared={string.Join(",", outside)}");
        }
        row["cellCopies"] = made;
        return next;
    }

    /// <summary>swapPart {from, to, count}: the first `count` blueprint items whose base is `from` get base `to`
    /// (our module copy); positions, rotations and part IDs stay, so the ship's snap data still matches.</summary>
    static void SwapParts(GenericBaseForm g, JsonObject r, Spec spec, Dictionary<string, FormKey> own, JsonObject row)
    {
        if (r["swapPart"] is not JsonObject sw) { row["swapped"] = 0; return; }
        var from = AvKey(sw["from"], own);
        var to = AvKey(sw["to"], own);
        var count = sw["count"]?.GetValue<int>() ?? 1;
        var bp = g.Components.OfType<BlueprintComponent>().FirstOrDefault() ?? throw new InvalidDataException($"E_KIND: {g.EditorID} has no blueprint");
        var hits = (bp.Items ?? new ExtendedList<BlueprintComponentItem>()).Where(i => i.BaseItem.FormKey == from).Take(count).ToList();
        if (hits.Count < count) throw new InvalidDataException($"E_SWAP: {g.EditorID} has {hits.Count} parts {from}, spec swaps {count}");
        foreach (var i in hits) i.BaseItem.SetTo(to);
        row["swapped"] = hits.Count;
        row["swappedPartIds"] = new JsonArray(hits.Select(i => (JsonNode)JsonValue.Create(i.PartID)!).ToArray());
    }
}
