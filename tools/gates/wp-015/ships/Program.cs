// SkTrShips015: the WP-015 ship-record tool (leaf-wp-015.1 writes it, leaf-wp-015.2 runs it on bor). Dev-only.
//   inspect --data <game Data> --plan <ships.plan.json> --out inspect.json [--skip-refs]
//       Reads Starfield.esm, BlueprintShips-Starfield.esm and SFBGS003.esm (read-only overlays) and reports, for every
//       ship in the plan: which plugins hold a version of the GBFM, the winner, its components, the blueprint cells it
//       links and which plugin defines and holds them, and every link grouped by the plugin it comes from (the
//       masters a copy of that version would need). Also resolves the plan's EditorIDs and lists the travel and
//       landing candidates (placed refs; --skip-refs leaves the slow scan out).
//   build --data <game Data> --plan <ships.plan.json> --out-dir <dir> --report build.json [--source winner|base]
//       Writes plugin A (SkTr_Proto_WP015_Ships.esm, medium master) and plugin B (BlueprintShips-SkTr_Proto_WP015.esm,
//       medium master + blueprint flag 0x800): each holds copies of the plan's ships (GBFM + linked cells + captain NPC)
//       and a FormList the harness reads by index. FormIDs only from the plan's blocks (WP-015: 001000-0011FF).
//   mode --plan <ships.plan.json> --value <n> --out <dir>
//       Writes SkTr_Proto_WP015_Mode.esm: one Global (the harness program), no masters, no game data needed
//       (the handbook rule: a value set by a bat never reaches a script; write it into a plugin).
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Mutagen.Bethesda;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;
using Noggog;

namespace SkTrShips015;

public static class Program
{
    public const StarfieldRelease Release = StarfieldRelease.Starfield;
    public static readonly ModKey Starfield = ModKey.FromFileName("Starfield.esm");
    public static readonly ModKey Sfbgs003 = ModKey.FromFileName("SFBGS003.esm");
    public static readonly ModKey Blueprint = ModKey.FromFileName("BlueprintShips-Starfield.esm");
    public static readonly FormKey XMarker = new(Starfield, 0x00003B); // placeholder for an unresolved FormList entry
    public const uint BlueprintFlag = 0x800;
    static readonly JsonSerializerOptions Json = new() { WriteIndented = true };

    public static int Main(string[] args)
    {
        try
        {
            if (args.Length == 0) return Usage();
            string? Opt(string k) { var i = Array.IndexOf(args, k); return i >= 0 && i + 1 < args.Length ? args[i + 1] : null; }
            var plan = JsonNode.Parse(File.ReadAllText(Opt("--plan") ?? throw new ArgumentException("--plan")))!.AsObject();
            switch (args[0])
            {
                case "inspect":
                    {
                        var data = Opt("--data") ?? throw new ArgumentException("--data");
                        using var game = GameData.Open(data);
                        var rep = Inspector.Inspect(game, plan, !args.Contains("--skip-refs"));
                        Write(Opt("--out") ?? throw new ArgumentException("--out"), rep);
                        Console.WriteLine($"INSPECT OK ships={rep["ships"]!.AsArray().Count} resolved={rep["resolved"]!.AsObject().Count(kv => kv.Value is JsonObject o && o["formKey"] != null)} travel={rep["travel"]!.AsArray().Count} landing={rep["landing"]!.AsArray().Count}");
                        return 0;
                    }
                case "build":
                    {
                        var data = Opt("--data") ?? throw new ArgumentException("--data");
                        var outDir = Opt("--out-dir") ?? throw new ArgumentException("--out-dir");
                        var source = Opt("--source") ?? "winner";
                        using var game = GameData.Open(data);
                        var rep = Builder.Build(game, plan, outDir, source, data);
                        Write(Opt("--report") ?? throw new ArgumentException("--report"), rep);
                        foreach (var p in rep["plugins"]!.AsArray())
                        {
                            Console.WriteLine($"PLUGIN {p!["file"]} records={p["records"]} masters={p["masters"]!.ToJsonString()} stale={p["staleLinks"]!.AsArray().Count}");
                            foreach (var c in p["copies"]!.AsArray())
                            {
                                var other = c!["diffVsSource"]?["other"]?.AsArray().Select(x => x!.GetValue<string>()).ToList();
                                var cap = c["captainDiffVsPilot"]?["other"]?.AsArray().Select(x => x!.GetValue<string>()).ToList();
                                if (c["diffError"] != null) Console.WriteLine($"COPY {c["key"]} diff_error={c["diffError"]}");
                                if (c["cellChildren"]?.GetValue<string>() is { } cc && cc != "childless")
                                    Console.WriteLine($"CELLS {c["key"]} children={cc} refs={c["refs"]} navmeshes={c["navmeshes"]} snap_links={c["snapLinks"]} source_refs={c["sourceRefs"]} dropped_base={c["refsDroppedExternalBase"]} external_cleared={c["externalLinksCleared"]} weapon_slots=[{string.Join(" ", c["weaponSlots"]!.AsArray().Select(x => x!.ToString()))}] slot_refs={c["sourceWeaponSlotRefs"]!.ToJsonString()} part_origin_refs={c["sourcePartOriginRefs"]} file_cells=[{string.Join(" ", c["shipCellLinks"]!.AsArray().Select(l => $"{l!["refs"]}/{l["navmeshes"]}/{l["snapLinks"]}"))}]");
                                if (c["cellChildren"]?.GetValue<string>() is { } cc2 && cc2 != "childless")
                                    Console.WriteLine($"EXTERNAL {c["key"]} cleared={c["externalLinksCleared"]} locations_copied={c["locationsCopied"]!.AsArray().Count} by_type={c["externalByType"]!.ToJsonString()} targets={c["externalTargets"]!.AsArray().Count} ids={c["idsUsed"]} range={c["range"]![0]}-{c["range"]![1]}");
                                Console.WriteLine($"COPY {c["key"]} pilot={c["pilot"]} diff_other={(other == null ? "?" : other.Count + (other.Count > 0 ? " [" + string.Join(" ", other.Take(12)) + "]" : ""))}"
                                    + (cap == null ? " captain=none" : $" captain_diff_other={cap.Count}{(cap.Count > 0 ? " [" + string.Join(" ", cap.Take(12)) + "]" : "")} dropped_scripts={c["captainDroppedScripts"]!.AsArray().Count}"));
                            }
                        }
                        Console.WriteLine($"BUILD SHIPS OK plugins={rep["plugins"]!.AsArray().Count} source={source}");
                        return 0;
                    }
                case "mode":
                    {
                        var value = int.Parse(Opt("--value") ?? throw new ArgumentException("--value"));
                        var outDir = Opt("--out") ?? throw new ArgumentException("--out");
                        var file = Builder.WriteMode(plan, value, outDir);
                        Console.WriteLine($"MODE OK value={value} file={Path.GetFileName(file)}");
                        return 0;
                    }
                default:
                    return Usage();
            }
        }
        catch (Exception e)
        {
            Console.Error.WriteLine(e.Message.StartsWith("E_") ? e.Message : $"E_SHIPS: {e}");
            return 1;
        }
    }

    static int Usage()
    {
        Console.Error.WriteLine("usage: SkTrShips015 inspect --data DIR --plan P --out F [--skip-refs] | build --data DIR --plan P --out-dir D --report F [--source winner|base] | mode --plan P --value N --out D");
        return 2;
    }

    public static void Write(string path, JsonNode node)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(path))!);
        File.WriteAllText(path, node.ToJsonString(Json).Replace("\r\n", "\n") + "\n");
    }

    public static uint Hex(JsonNode? n) => Convert.ToUInt32(n!.GetValue<string>(), 16);

    public static FormKey Key(string s)
    {
        var parts = s.Split(':');
        if (parts.Length != 2) throw new ArgumentException($"E_FORMKEY: {s} (want XXXXXX:Plugin.esm)");
        return new FormKey(ModKey.FromFileName(parts[1]), Convert.ToUInt32(parts[0], 16));
    }
}

/// <summary>The vanilla plugins, opened read-only (binary overlays) from the game's Data folder.</summary>
public sealed class GameData : IDisposable
{
    public required List<IStarfieldModDisposableGetter> Mods { get; init; }

    public static GameData Open(string data)
    {
        var mods = new List<IStarfieldModDisposableGetter>();
        foreach (var key in new[] { Program.Starfield, Program.Sfbgs003, Program.Blueprint })
        {
            var path = Path.Combine(data, key.FileName.String);
            if (!File.Exists(path))
            {
                if (key == Program.Starfield) throw new FileNotFoundException($"E_NO_DATA: {path}");
                continue;
            }
            mods.Add(StarfieldMod.Create(Program.Release).FromPath(path).WithLoadOrderFromHeaderMasters().WithDataFolder(data).Construct());
        }
        return new GameData { Mods = mods };
    }

    /// <summary>Load order: Starfield.esm, SFBGS003.esm, then BlueprintShips-* last (the engine loads them last; handbook).</summary>
    public IEnumerable<IStarfieldModGetter> InLoadOrder() => Mods;

    readonly Dictionary<(ModKey, Type), Dictionary<FormKey, IMajorRecordGetter>> _index = new();

    /// <summary>One pass per (plugin, record type), then lookups by FormKey (the lookups repeat for every ship and cell).</summary>
    Dictionary<FormKey, IMajorRecordGetter> Index<T>(IStarfieldModGetter m) where T : class, IMajorRecordGetter
    {
        if (!_index.TryGetValue((m.ModKey, typeof(T)), out var d))
        {
            d = new Dictionary<FormKey, IMajorRecordGetter>();
            foreach (var r in m.EnumerateMajorRecords<T>()) d.TryAdd(r.FormKey, r);
            _index[(m.ModKey, typeof(T))] = d;
        }
        return d;
    }

    public IEnumerable<(IStarfieldModGetter Mod, T Record)> Versions<T>(FormKey fk) where T : class, IMajorRecordGetter
    {
        foreach (var m in Mods)
            if (Index<T>(m).TryGetValue(fk, out var r)) yield return (m, (T)r);
    }

    public T? Winner<T>(FormKey fk) where T : class, IMajorRecordGetter => Versions<T>(fk).Select(v => v.Record).LastOrDefault();

    Dictionary<FormKey, IMajorRecordGetter>? _defined;

    /// <summary>b27: "Type EditorID" of a record defined in a plugin other than Starfield.esm (the blueprint plugin), for
    /// the external-link report; one pass over that plugin's records, then lookups. Null when it is not found.</summary>
    public string? Describe(FormKey fk)
    {
        if (fk.ModKey == Program.Starfield) return null;
        if (_defined == null)
        {
            _defined = new Dictionary<FormKey, IMajorRecordGetter>();
            foreach (var m in Mods.Where(m => m.ModKey != Program.Starfield))
                foreach (var r in m.EnumerateMajorRecords()) if (r.FormKey.ModKey == m.ModKey) _defined.TryAdd(r.FormKey, r);
        }
        return _defined.TryGetValue(fk, out var rec) ? $"{rec.GetType().Name.Replace("BinaryOverlay", "")} {rec.EditorID ?? "-"}" : null;
    }

    public T? Base<T>(FormKey fk) where T : class, IMajorRecordGetter =>
        Versions<T>(fk).Where(v => v.Mod.ModKey == fk.ModKey).Select(v => v.Record).FirstOrDefault();

    public void Dispose()
    {
        foreach (var m in Mods) m.Dispose();
    }
}

public static class Inspector
{
    public static JsonObject Inspect(GameData game, JsonObject plan, bool scanRefs)
    {
        var ships = new JsonArray();
        foreach (var s in plan["ships"]!.AsArray())
        {
            var fk = Program.Key(s!["source"]!.GetValue<string>());
            var versions = game.Versions<IGenericBaseFormGetter>(fk).ToList();
            var o = new JsonObject
            {
                ["key"] = s["key"]!.GetValue<string>(),
                ["source"] = fk.ToString(),
                ["versions"] = new JsonArray(versions.Select(v => (JsonNode)JsonValue.Create(v.Mod.ModKey.FileName.String)).ToArray()),
                ["winner"] = versions.Count > 0 ? versions[^1].Mod.ModKey.FileName.String : null,
            };
            foreach (var (label, pick) in new[] { ("base", versions.FirstOrDefault()), ("winnerVersion", versions.LastOrDefault()) })
            {
                if (pick.Record == null) continue;
                o[label] = Describe(game, pick.Mod, pick.Record);
            }
            ships.Add(o);
        }
        var resolved = Resolve(game, plan);
        var (travel, landing) = scanRefs ? ScanRefs(game, plan, resolved) : (new JsonArray(), new JsonArray());
        return new JsonObject
        {
            ["format"] = "sktr-wp015-inspect/1",
            ["plugins"] = new JsonArray(game.Mods.Select(m => (JsonNode)JsonValue.Create(m.ModKey.FileName.String)).ToArray()),
            ["ships"] = ships,
            ["resolved"] = resolved,
            ["refsScanned"] = scanRefs,
            ["travel"] = travel,
            ["landing"] = landing,
        };
    }

    public static JsonObject Describe(GameData game, IStarfieldModGetter holder, IGenericBaseFormGetter g)
    {
        var comps = new JsonArray(g.Components.Select(c => (JsonNode)JsonValue.Create(c.GetType().Name.Replace("BinaryOverlay", ""))).ToArray());
        var cells = new JsonArray();
        foreach (var link in g.Components.OfType<IFormLinkDataComponentGetter>().SelectMany(f => f.Links ?? Array.Empty<IFormLinkComponentLinkGetter>()))
        {
            var fk = link.LinkedForm.FormKeyNullable;
            if (fk == null || fk.Value.IsNull) continue;
            var holders = game.Versions<ICellGetter>(fk.Value).ToList();
            var cell = holders.Select(h => h.Record).LastOrDefault();
            var refs = cell == null ? 0 : (cell.Temporary?.Count ?? 0) + (cell.Persistent?.Count ?? 0);
            var baseOrigins = new SortedDictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            if (cell != null)
                foreach (var p in (cell.Temporary ?? Array.Empty<IPlacedGetter>()).Concat(cell.Persistent ?? Array.Empty<IPlacedGetter>()))
                    foreach (var l in p.EnumerateFormLinks())
                    {
                        if (l.FormKey.IsNull) continue;
                        var k = l.FormKey.ModKey.FileName.String;
                        baseOrigins[k] = baseOrigins.TryGetValue(k, out var n) ? n + 1 : 1;
                    }
            cells.Add(new JsonObject
            {
                ["formKey"] = fk.Value.ToString(),
                ["keyword"] = link.Keyword.FormKeyNullable?.ToString(),
                ["definedIn"] = fk.Value.ModKey.FileName.String,
                ["heldBy"] = new JsonArray(holders.Select(h => (JsonNode)JsonValue.Create(h.Mod.ModKey.FileName.String)).ToArray()),
                ["editorId"] = cell?.EditorID,
                ["refs"] = refs,
                ["navmeshes"] = cell?.NavigationMeshes?.Count ?? 0,
                ["snapLinks"] = cell?.ShipBlueprintSnapLinks?.Count ?? 0,
                ["refLinkOrigins"] = ToJson(baseOrigins),
            });
        }
        var links = new SortedDictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        foreach (var l in g.EnumerateFormLinks())
        {
            if (l.FormKey.IsNull) continue;
            var k = l.FormKey.ModKey.FileName.String;
            links[k] = links.TryGetValue(k, out var n) ? n + 1 : 1;
        }
        var pilot = g.Components.OfType<ISpaceshipAIActorComponentGetter>().FirstOrDefault()?.SpaceshipAIActor.FormKeyNullable;
        return new JsonObject
        {
            ["heldBy"] = holder.ModKey.FileName.String,
            ["editorId"] = g.EditorID,
            ["components"] = comps,
            ["blueprintItems"] = g.Components.OfType<IBlueprintComponentGetter>().Sum(b => b.Items?.Count ?? 0),
            ["pilot"] = pilot?.ToString(),
            ["linkOrigins"] = ToJson(links),
            ["linkedCells"] = cells,
        };
    }

    static JsonObject ToJson(SortedDictionary<string, int> d)
    {
        var o = new JsonObject();
        foreach (var kv in d) o[kv.Key] = kv.Value;
        return o;
    }

    /// <summary>EditorID lookups of the plan's "resolve" list (exact match, first plugin that defines it). An entry with
    /// "candidates" (b23: the ship landing markers; there is no furniture named ShipLandingMarker) resolves every
    /// candidate in the entry's "master" only and picks one for the ship "forShip" by size (PickBySize).</summary>
    public static JsonObject Resolve(GameData game, JsonObject plan)
    {
        var res = new JsonObject();
        foreach (var r in plan["resolve"]!.AsArray())
        {
            var key = r!["key"]!.GetValue<string>();
            var type = r["type"]!.GetValue<string>();
            if (r["candidates"] is JsonArray cands)
            {
                res[key] = PickBySize(game, plan, r.AsObject(), cands, type);
                continue;
            }
            var edid = r["editorId"]!.GetValue<string>();
            IMajorRecordGetter? hit = null;
            foreach (var m in game.Mods)
            {
                hit = Group(m, type).FirstOrDefault(x => string.Equals(x.EditorID, edid, StringComparison.Ordinal));
                if (hit != null) break;
            }
            res[key] = new JsonObject { ["type"] = type, ["editorId"] = edid, ["formKey"] = hit?.FormKey.ToString() };
        }
        return res;
    }

    /// <summary>Resolves each candidate {editorId, metres} in the entry's master and picks the smallest whose size is at
    /// least the ship's footprint plus the margin; the largest resolved one when the footprint is unknown or bigger than
    /// all (a larger pad is the safe side). The footprint is INFERRED: the larger horizontal span of the placed refs'
    /// positions in the ship's exterior blueprint cell (module origins, so the margin covers the module half-sizes).</summary>
    static JsonObject PickBySize(GameData game, JsonObject plan, JsonObject r, JsonArray cands, string type)
    {
        var master = ModKey.FromFileName(r["master"]?.GetValue<string>() ?? "Starfield.esm");
        var mod = game.Mods.FirstOrDefault(m => m.ModKey == master);
        var list = new JsonArray();
        var found = new List<(string Edid, int Metres, FormKey Fk)>();
        foreach (var c in cands)
        {
            var edid = c!["editorId"]!.GetValue<string>();
            var metres = c["metres"]!.GetValue<int>();
            var hit = mod == null ? null : Group(mod, type).FirstOrDefault(x => string.Equals(x.EditorID, edid, StringComparison.Ordinal));
            list.Add(new JsonObject { ["editorId"] = edid, ["metres"] = metres, ["formKey"] = hit?.FormKey.ToString() });
            if (hit != null) found.Add((edid, metres, hit.FormKey));
        }
        var forShip = r["forShip"]?.GetValue<string>();
        var margin = r["marginMetres"]?.GetValue<double>() ?? 10.0;
        double? foot = forShip == null ? null : Footprint(game, plan, forShip);
        var fits = found.Where(f => foot != null && f.Metres >= foot.Value + margin).OrderBy(f => f.Metres).ToList();
        var pick = fits.Count > 0 ? fits[0] : found.OrderByDescending(f => f.Metres).FirstOrDefault();
        return new JsonObject
        {
            ["type"] = type,
            ["master"] = master.FileName.String,
            ["editorId"] = found.Count > 0 ? pick.Edid : null,
            ["formKey"] = found.Count > 0 ? pick.Fk.ToString() : null,
            ["forShip"] = forShip,
            ["footprintMetres"] = foot == null ? null : Math.Round(foot.Value, 1),
            ["marginMetres"] = margin,
            ["rule"] = fits.Count > 0 ? "smallest >= footprint+margin" : "largest (footprint unknown or larger than every candidate)",
            ["candidates"] = list,
        };
    }

    /// <summary>The larger horizontal span (max X - min X, max Y - min Y) of the placed refs in the ship's exterior
    /// blueprint cell (all its linked cells when none is named Exterior); null when nothing is read.</summary>
    public static double? Footprint(GameData game, JsonObject plan, string shipKey)
    {
        var s = plan["ships"]!.AsArray().FirstOrDefault(x => x!["key"]!.GetValue<string>() == shipKey);
        if (s == null) return null;
        var g = game.Winner<IGenericBaseFormGetter>(Program.Key(s["source"]!.GetValue<string>()));
        if (g == null) return null;
        var cells = ShipCopier.CellLinks(g).Select(k => game.Winner<ICellGetter>(k)).Where(c => c != null).Select(c => c!).ToList();
        var ext = cells.Where(c => (c.EditorID ?? "").Contains("Exterior", StringComparison.OrdinalIgnoreCase)).ToList();
        var pos = (ext.Count > 0 ? ext : cells)
            .SelectMany(c => (c.Temporary ?? Array.Empty<IPlacedGetter>()).Concat(c.Persistent ?? Array.Empty<IPlacedGetter>()))
            .OfType<IPlacedObjectGetter>().Select(p => p.Position).ToList();
        if (pos.Count == 0) return null;
        return Math.Max(pos.Max(p => p.X) - pos.Min(p => p.X), pos.Max(p => p.Y) - pos.Min(p => p.Y));
    }

    static IEnumerable<IMajorRecordGetter> Group(IStarfieldModGetter m, string type) => type switch
    {
        "Furniture" => m.Furniture,
        "Keyword" => m.Keywords,
        "ActorValueInformation" => m.ActorValueInformation,
        "Quest" => m.Quests,
        "Static" => m.Statics,
        "Npc" => m.Npcs,
        _ => throw new ArgumentException($"E_RESOLVE_TYPE: {type} (Furniture, Keyword, ActorValueInformation, Quest, Static, Npc)"),
    };

    /// <summary>Travel destinations (placed refs whose EditorID matches the plan's travel regex) and landing sites
    /// (placed refs of the resolved landing-marker furniture), each with its worldspace or cell EditorID and position.</summary>
    public static (JsonArray Travel, JsonArray Landing) ScanRefs(GameData game, JsonObject plan, JsonObject resolved)
    {
        var travelRe = new Regex(plan["travel"]!["editorIdRegex"]!.GetValue<string>(), RegexOptions.IgnoreCase);
        // landing sites: placed refs of any resolved landing-marker size (b23), else of the one resolved marker
        var landingBases = new HashSet<FormKey>();
        if (resolved["landingMarker"]?["candidates"] is JsonArray lc)
            foreach (var c in lc) if (c?["formKey"]?.GetValue<string>() is { } f) landingBases.Add(FormKey.Factory(f));
        if (resolved["landingMarker"]?["formKey"]?.GetValue<string>() is { } one) landingBases.Add(FormKey.Factory(one));
        int cap = plan["landing"]?["scanCap"]?.GetValue<int>() ?? 600;
        var travel = new JsonArray();
        var landing = new JsonArray();
        // One candidate per worldspace (or per interior cell), first seen in file order: travel and landing tests want
        // different places, not five markers of one system.
        var travelSpaces = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var landingSpaces = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        void Visit(string space, ICellGetter cell)
        {
            foreach (var p in (cell.Persistent ?? Array.Empty<IPlacedGetter>()).Concat(cell.Temporary ?? Array.Empty<IPlacedGetter>()))
            {
                if (p is not IPlacedObjectGetter po) continue;
                var row = new JsonObject
                {
                    ["formKey"] = po.FormKey.ToString(),
                    ["editorId"] = po.EditorID,
                    ["space"] = space,
                    ["cell"] = cell.EditorID,
                    ["pos"] = new JsonArray(Math.Round(po.Position.X, 1), Math.Round(po.Position.Y, 1), Math.Round(po.Position.Z, 1)),
                };
                var place = space == "interior" ? "interior:" + (cell.EditorID ?? cell.FormKey.ToString()) : space;
                if (po.EditorID != null && travelRe.IsMatch(po.EditorID) && travelSpaces.Add(place)) travel.Add(row);
                else if (landingBases.Contains(po.Base.FormKey) && landing.Count < cap && space != "interior" && landingSpaces.Add(place)) landing.Add(row);
            }
        }
        foreach (var m in game.Mods.Where(m => m.ModKey == Program.Starfield))
        {
            foreach (var ws in m.Worldspaces)
            {
                var name = ws.EditorID ?? ws.FormKey.ToString();
                if (ws.TopCell != null) Visit(name, ws.TopCell);
                foreach (var b in ws.SubCells ?? Array.Empty<IWorldspaceBlockGetter>())
                    foreach (var sb in b.Items ?? Array.Empty<IWorldspaceSubBlockGetter>())
                        foreach (var c in sb.Items ?? Array.Empty<ICellGetter>())
                            Visit(name, c);
            }
            foreach (var b in m.Cells)
                foreach (var sb in b.SubBlocks)
                    foreach (var c in sb.Cells)
                        Visit("interior", c);
        }
        return (travel, landing);
    }
}

public static class Builder
{
    public static JsonObject Build(GameData game, JsonObject plan, string outDir, string source, string data)
    {
        Directory.CreateDirectory(outDir);
        var resolved = Inspector.Resolve(game, plan);
        var (travel, landing) = Inspector.ScanRefs(game, plan, resolved);
        var plugins = new JsonArray();
        foreach (var (label, pj) in plan["plugins"]!.AsObject())
        {
            var p = pj!.AsObject();
            // b26: a plugin that needs a plan option (the dev-only full-cell plugin C: "requires": "fullCellVariants") is
            // not written at all without it
            if (p["requires"]?.GetValue<string>() is { } needs && plan[needs]?.GetValue<bool>() != true) continue;
            var file = p["file"]!.GetValue<string>();
            var mod = new StarfieldMod(ModKey.FromFileName(file), Program.Release);
            var ids = new IdAllocator(mod.ModKey, Program.Hex(p["first"]), Program.Hex(p["last"]));
            // b27 (D235): a full copy takes about as many IDs as its source cells hold refs, so each ship can have its own
            // range ("shipRanges": {"<key>": ["first", "last"]}); the plugin's own range keeps the FormLists and the ships
            // without one. Ranges may not overlap each other or the plugin's own range (E_PLAN).
            var shipIds = new Dictionary<string, IdAllocator>();
            var rangeOf = new Dictionary<string, (uint First, uint Last)>();
            if (p["shipRanges"] is JsonObject sr)
            {
                var spans = new List<(string Key, uint First, uint Last)> { ("(plugin)", Program.Hex(p["first"]), Program.Hex(p["last"])) };
                foreach (var (k, v) in sr)
                {
                    var a = v!.AsArray();
                    var span = (k, Program.Hex(a[0]), Program.Hex(a[1]));
                    if (span.Item2 > span.Item3 || span.Item3 > 0xFFFF) throw new ArgumentException($"E_PLAN: plugin {label} shipRanges.{k} {a[0]}-{a[1]} is not a range inside 000000-00FFFF");
                    foreach (var o in spans)
                        if (span.Item2 <= o.Last && o.First <= span.Item3) throw new ArgumentException($"E_PLAN: plugin {label} shipRanges.{k} overlaps {o.Key}");
                    spans.Add(span);
                    shipIds[k] = new IdAllocator(mod.ModKey, span.Item2, span.Item3);
                    rangeOf[k] = (span.Item2, span.Item3);
                }
            }
            var cellsDefault = plan["cellsDefault"]?.GetValue<string>() ?? "full";
            var lists = new List<FormList>();
            foreach (var flName in p["formLists"]!.AsArray())
            {
                var fl = new FormList(ids.Next(), Program.Release) { EditorID = flName!.GetValue<string>() };
                mod.FormLists.Add(fl);
                lists.Add(fl);
            }
            var copies = new JsonArray();
            var entries = new Dictionary<string, FormKey>();
            var replaced = new List<FormKey>();
            var allResults = new List<CopyResult>();
            var sources = new Dictionary<string, (IGenericBaseFormGetter Src, CopyResult Res)>();
            var skipped = new HashSet<string>();
            foreach (var s in plan["ships"]!.AsArray())
            {
                if (!s!["plugins"]!.AsArray().Any(x => x!.GetValue<string>() == label)) continue;
                var key = s["key"]!.GetValue<string>();
                // b24: dev-only test variants (e.g. our copy flown by the vanilla pilot) only with "pilotVariants": true
                // b26: full-cell variants ("variant": "cells") only with "fullCellVariants": true
                var option = s["variant"]?.GetValue<string>() == "cells" ? "fullCellVariants" : "pilotVariants";
                if (s["variant"] != null && plan[option]?.GetValue<bool>() != true) { skipped.Add(key); continue; }
                // b27 (D235): a ship without "cells" takes the plan's cellsDefault (full); "childless" only when named
                var cellsMode = s["cells"]?.GetValue<string>() ?? cellsDefault;
                var children = cellsMode switch
                {
                    "childless" => CellChildren.None,
                    "full" => CellChildren.All,
                    "exterior" => CellChildren.ExteriorOnly,
                    var x => throw new ArgumentException($"E_PLAN: ship {key} cells={x} (childless, full, exterior)"),
                };
                var shipAlloc = shipIds.TryGetValue(key, out var ownIds) ? ownIds : ids;
                var usedBefore = shipAlloc.Used;
                var vanillaPilot = s["pilot"]?.GetValue<string>() == "vanilla";
                var fk = Program.Key(s["source"]!.GetValue<string>());
                var src = (source == "base" ? game.Base<IGenericBaseFormGetter>(fk) : game.Winner<IGenericBaseFormGetter>(fk))
                    ?? throw new InvalidDataException($"E_NO_SHIP: {fk} not found in {string.Join(", ", game.Mods.Select(m => m.ModKey))}");
                var res = ShipCopier.Copy(mod, new CopyRequest
                {
                    Source = src,
                    EditorId = s["editorId"]!.GetValue<string>() + "_" + label,
                    Name = s["name"]?.GetValue<string>(),
                    CellSource = c => game.Winner<ICellGetter>(c),
                    NpcSource = n => game.Winner<INpcGetter>(n),
                    // no captain copy: the ship keeps the vanilla pilot link unchanged (pilot variant)
                    CaptainEditorId = vanillaPilot || s["captainEditorId"] == null ? null : s["captainEditorId"]!.GetValue<string>() + "_" + label,
                    CaptainName = s["captainName"]?.GetValue<string>(),
                    Children = children,
                    LocationSource = l => game.Winner<ILocationGetter>(l),
                    Describe = game.Describe,
                }, shipAlloc);
                allResults.Add(res);
                replaced.Add(src.FormKey);
                replaced.AddRange(res.Cells.Select(c => c.Source));
                replaced.AddRange(res.LocationsCopied.Select(c => c.Source));
                if (res.CaptainSource != null) replaced.Add(res.CaptainSource.Value);
                // b26: a kept cell's source children are replaced too (a link left on one is a missed remap)
                if (res.Children.Count > 0)
                    foreach (var (cs, _, _) in res.Cells)
                        if (game.Winner<ICellGetter>(cs) is { } sc)
                            foreach (var ch in (sc.Temporary ?? Array.Empty<IPlacedGetter>()).Concat(sc.Persistent ?? Array.Empty<IPlacedGetter>()).Select(x => x.FormKey)
                                .Concat((sc.NavigationMeshes ?? Array.Empty<INavigationMeshGetter>()).Select(x => x.FormKey)))
                                replaced.Add(ch);
                sources[key] = (src, res);
                entries[key] = res.Ship;
                if (res.Captain != null) entries[key + "Captain"] = res.Captain.Value;
                copies.Add(new JsonObject
                {
                    ["key"] = key,
                    ["variant"] = s["variant"]?.GetValue<string>(),
                    ["source"] = src.FormKey.ToString(),
                    ["sourceVersion"] = source,
                    ["ship"] = res.Ship.ToString(),
                    ["captain"] = res.Captain?.ToString(),
                    ["captainSource"] = res.CaptainSource?.ToString(),
                    ["cells"] = new JsonArray(res.Cells.Select(c => (JsonNode)new JsonObject { ["source"] = c.Source.ToString(), ["copy"] = c.Copy.ToString(), ["kind"] = c.Kind }).ToArray()),
                    ["refs"] = res.RefsCopied,
                    ["navmeshes"] = res.NavmeshesCopied,
                    ["snapLinks"] = res.SnapLinks,
                    ["sourceRefs"] = res.SourceRefs,
                    ["sourceNavmeshes"] = res.SourceNavmeshes,
                    ["sourceSnapLinks"] = res.SourceSnapLinks,
                    ["cellLinksCleared"] = new JsonArray(res.CellLinksCleared.Select(c => (JsonNode)JsonValue.Create(c.ToString())).ToArray()),
                    ["blueprintItems"] = res.BlueprintItems,
                    ["components"] = new JsonArray(res.Components.Select(c => (JsonNode)JsonValue.Create(c)).ToArray()),
                    ["unresolvedCellLinks"] = new JsonArray(res.UnresolvedCellLinks.Select(c => (JsonNode)JsonValue.Create(c.ToString())).ToArray()),
                    // b26: what the blueprint cells keep (childless by default) and the weapon evidence from the source cells
                    ["cellChildren"] = cellsMode,
                    // b27: the ship's own ID range (shipRanges) or the plugin's, and how many IDs this copy took
                    ["range"] = rangeOf.TryGetValue(key, out var rg) ? new JsonArray(rg.First.ToString("X6"), rg.Last.ToString("X6")) : new JsonArray(p["first"]!.GetValue<string>(), p["last"]!.GetValue<string>()),
                    ["idsUsed"] = (int)(shipAlloc.Used - usedBefore),
                    ["locationsCopied"] = new JsonArray(res.LocationsCopied.Select(l => (JsonNode)new JsonObject { ["source"] = l.Source.ToString(), ["copy"] = l.Copy.ToString() }).ToArray()),
                    ["externalByType"] = ToJson(new SortedDictionary<string, int>(res.ExternalByType, StringComparer.Ordinal)),
                    ["externalTargets"] = new JsonArray(res.ExternalTargets.Select(t => (JsonNode)new JsonObject { ["formKey"] = t.Target.ToString(), ["kind"] = t.Kind, ["what"] = t.What, ["links"] = t.Links }).ToArray()),
                    ["childRecords"] = res.Children.Count,
                    ["refsDroppedExternalBase"] = res.RefsDroppedExternalBase,
                    ["droppedBaseSamples"] = new JsonArray(res.DroppedBaseSamples.Select(x => (JsonNode)JsonValue.Create(x)).ToArray()),
                    ["externalLinksCleared"] = res.ExternalLinksCleared,
                    ["externalByPlugin"] = ToJson(res.ExternalByPlugin),
                    ["externalSamples"] = new JsonArray(res.ExternalSamples.Select(x => (JsonNode)JsonValue.Create(x)).ToArray()),
                    ["weaponSlots"] = new JsonArray(res.WeaponSlots.Select(x => (JsonNode)JsonValue.Create(x)).ToArray()),
                    ["sourcePartOriginRefs"] = res.SourcePartOriginRefs,
                    ["sourceWeaponSlotRefs"] = ToJson(new SortedDictionary<string, int>(res.SourceWeaponSlotRefs.ToDictionary(kv => kv.Key.ToString(), kv => kv.Value))),
                });
            }
            // FormList contents: plan order; an entry that did not resolve gets the XMarker placeholder (the harness
            // treats XMarker as "missing" and logs it).
            var unresolved = new JsonArray();
            for (var i = 0; i < lists.Count; i++)
            {
                var spec = p["formListItems"]![i]!.AsArray();
                foreach (var item in spec)
                {
                    var name = item!.GetValue<string>();
                    FormKey? fk = null;
                    if (entries.TryGetValue(name, out var mine)) fk = mine;
                    else if (name.StartsWith("vanilla:")) fk = Program.Key(name.Substring(8));
                    else if (name.StartsWith("resolved:"))
                    {
                        var r = resolved[name.Substring(9)]?["formKey"]?.GetValue<string>();
                        if (r != null) fk = FormKey.Factory(r);
                    }
                    else if (name.StartsWith("travel:") || name.StartsWith("landing:"))
                    {
                        var arr = name.StartsWith("travel:") ? travel : landing;
                        var idx = int.Parse(name.Substring(name.IndexOf(':') + 1));
                        if (idx < arr.Count) fk = FormKey.Factory(arr[idx]!["formKey"]!.GetValue<string>());
                    }
                    if (fk == null && !skipped.Contains(name)) unresolved.Add(name);
                    lists[i].Items.Add(new FormLink<IStarfieldMajorRecordGetter>(fk ?? Program.XMarker));
                }
            }
            var path = Path.Combine(outDir, file);
            var blueprint = p["blueprint"]?.GetValue<bool>() ?? false;
            WriteMedium(mod, path, data);
            if (blueprint) SetHeaderFlag(path, Program.BlueprintFlag);
            // Read back: what Mutagen wrote, independent of the in-memory mod.
            using var back = StarfieldMod.Create(Program.Release).FromPath(path).WithLoadOrderFromHeaderMasters().WithDataFolder(data).Construct();
            var records = back.EnumerateMajorRecords().ToList();
            var own = records.Count(r => r.FormKey.ModKey == back.ModKey);
            var mine2 = allResults.SelectMany(r => r.Records.Concat(r.Children)).ToList();
            var stale = allResults.SelectMany(r => ShipCopier.StaleLinks(back, r, replaced)).Distinct().ToList();
            // b26: the build line reads the counts of the copies' cells from the written file (below)
            // b23: what the written file says about each copy's blueprint cells (the evidence checker reads these):
            // the ship's FLFM links, and for each linked cell whether it is our own record and how many children it has.
            var backCells = back.Cells.SelectMany(b => b.SubBlocks).SelectMany(sb => sb.Cells).ToDictionary(c => c.FormKey);
            foreach (var cj in copies)
            {
                var shipKey = FormKey.Factory(cj!["ship"]!.GetValue<string>());
                var g = back.GenericBaseForms.FirstOrDefault(x => x.FormKey == shipKey);
                var links = g == null ? new List<FormKey>() : ShipCopier.CellLinks(g);
                cj["shipCellLinks"] = new JsonArray(links.Select(l =>
                {
                    backCells.TryGetValue(l, out var bc);
                    return (JsonNode)new JsonObject
                    {
                        ["formKey"] = l.ToString(),
                        ["own"] = l.ModKey == back.ModKey,
                        ["inFile"] = bc != null,
                        ["refs"] = bc == null ? null : (bc.Temporary?.Count ?? 0) + (bc.Persistent?.Count ?? 0),
                        ["navmeshes"] = bc == null ? null : bc.NavigationMeshes?.Count ?? 0,
                        ["snapLinks"] = bc == null ? null : bc.ShipBlueprintSnapLinks?.Count ?? 0,
                    };
                }).ToArray());
                // b24: who flies the written ship, and every field of the written ship (and captain) that differs from its
                // vanilla source once our own links are mapped back (expected: the name; anything else is a finding)
                var (src, res) = sources[cj["key"]!.GetValue<string>()];
                cj["pilot"] = g?.Components.OfType<ISpaceshipAIActorComponentGetter>().FirstOrDefault()?.SpaceshipAIActor.FormKeyNullable?.ToString();
                var back2 = new Dictionary<FormKey, FormKey> { [res.Ship] = src.FormKey };
                foreach (var c in res.Cells) back2[c.Copy] = c.Source;
                if (res.Captain != null && res.CaptainSource != null) back2[res.Captain.Value] = res.CaptainSource.Value;
                // a diagnostic only: a failure to compare is reported in the build report, it never stops the build
                try
                {
                    if (g != null) cj["diffVsSource"] = Split(RecordDiff.Diff(src, g, back2), d => d.Contains("FullNameComponent]"));
                    if (res.Captain != null && res.CaptainSource != null && game.Winner<INpcGetter>(res.CaptainSource.Value) is { } pilotSrc
                        && back.Npcs.FirstOrDefault(n => n.FormKey == res.Captain.Value) is { } capBack)
                    {
                        cj["captainDiffVsPilot"] = Split(RecordDiff.Diff(pilotSrc, capBack, back2), d => d == "Name" || d.StartsWith("VirtualMachineAdapter"));
                        cj["captainDroppedScripts"] = new JsonArray(RecordDiff.ScriptNames(pilotSrc).Select(n => (JsonNode)JsonValue.Create(n)).ToArray());
                    }
                }
                catch (Exception e)
                {
                    cj["diffError"] = e.GetType().Name + ": " + e.Message;
                }
            }
            plugins.Add(new JsonObject
            {
                ["label"] = label,
                ["file"] = file,
                ["blueprint"] = blueprint,
                ["devOnly"] = p["devOnly"]?.GetValue<bool>() ?? false,
                ["first"] = p["first"]!.GetValue<string>(),
                ["last"] = p["last"]!.GetValue<string>(),
                ["records"] = records.Count,
                ["own"] = own,
                ["idsUsed"] = (int)(ids.Used + shipIds.Values.Sum(x => (long)x.Used)),
                ["shipRanges"] = p["shipRanges"]?.DeepClone(),
                ["masters"] = new JsonArray(back.ModHeader.MasterReferences.Select(m => (JsonNode)JsonValue.Create(m.Master.FileName.String)).ToArray()),
                ["headerFlags"] = $"0x{ReadHeaderFlags(path):X}",
                ["linkOrigins"] = ToJson(ShipCopier.LinkOrigins(back, mine2)),
                ["staleLinks"] = new JsonArray(stale.Select(x => (JsonNode)JsonValue.Create(x)).ToArray()),
                ["formLists"] = new JsonArray(lists.Select(l => (JsonNode)new JsonObject { ["editorId"] = l.EditorID, ["formKey"] = l.FormKey.ToString(), ["items"] = new JsonArray(l.Items.Select(x => (JsonNode)JsonValue.Create(x.FormKey.ToString())).ToArray()) }).ToArray()),
                ["unresolved"] = unresolved,
                ["skipped"] = new JsonArray(skipped.Select(x => (JsonNode)JsonValue.Create(x)).ToArray()),
                ["copies"] = copies,
                ["sha256"] = Sha256(path),
            });
        }
        return new JsonObject
        {
            ["format"] = "sktr-wp015-build/1",
            ["source"] = source,
            ["resolved"] = resolved,
            ["travel"] = travel,
            ["landing"] = landing,
            ["plugins"] = plugins,
        };
    }

    static JsonObject ToJson(SortedDictionary<string, int> d)
    {
        var o = new JsonObject();
        foreach (var kv in d) o[kv.Key] = kv.Value;
        return o;
    }

    /// <summary>{expected: [...], other: [...]}: "other" lists differences the copy was not meant to make.</summary>
    static JsonObject Split(List<string> diffs, Func<string, bool> expected) => new()
    {
        ["expected"] = new JsonArray(diffs.Where(expected).Select(x => (JsonNode)JsonValue.Create(x)).ToArray()),
        ["other"] = new JsonArray(diffs.Where(d => !expected(d)).Select(x => (JsonNode)JsonValue.Create(x)).ToArray()),
    };

    /// <summary>Write as a medium master (the real SkipTracer.esm's format): Mutagen re-encodes own records as
    /// FD&lt;medium masters&gt;xxxx once the plugin is registered (MediumEncoding.cs). Masters are what the links need.</summary>
    public static void WriteMedium(StarfieldMod mod, string path, string? data)
    {
        mod.IsMaster = true;
        mod.IsMediumMaster = true;
        MediumEncoding.Register(mod.ModKey);
        var lo = new[] { Program.Starfield, Program.Sfbgs003, Program.Blueprint };
        var choice = mod.BeginWrite.ToPath(path).WithLoadOrder(lo);
        if (data != null) choice.WithDataFolder(data).NoModKeySync().Write();
        else choice.WithKnownMasters(new KeyedMasterStyle(Program.Starfield, MasterStyle.Full), new KeyedMasterStyle(Program.Sfbgs003, MasterStyle.Medium),
            new KeyedMasterStyle(Program.Blueprint, MasterStyle.Full)).NoModKeySync().Write();
    }

    public static uint ReadHeaderFlags(string path)
    {
        using var f = File.OpenRead(path);
        var b = new byte[12];
        f.ReadExactly(b, 0, 12);
        return BitConverter.ToUInt32(b, 8);
    }

    /// <summary>The blueprint bit has no name in Mutagen 0.54.4's HeaderFlag enum, so it is set in the TES4 record
    /// header after the write (bytes 8-11, little-endian). Nothing else changes.</summary>
    public static void SetHeaderFlag(string path, uint flag)
    {
        var b = File.ReadAllBytes(path);
        if (b.Length < 24 || b[0] != (byte)'T' || b[1] != (byte)'E' || b[2] != (byte)'S' || b[3] != (byte)'4')
            throw new InvalidDataException($"E_HEADER: {path} does not start with a TES4 record");
        var flags = BitConverter.ToUInt32(b, 8) | flag;
        BitConverter.GetBytes(flags).CopyTo(b, 8);
        File.WriteAllBytes(path, b);
    }

    public static string Sha256(string path)
    {
        using var s = File.OpenRead(path);
        return Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(s)).ToLowerInvariant();
    }

    /// <summary>The program selector: one Global, no masters.</summary>
    public static string WriteMode(JsonObject plan, int value, string outDir)
    {
        var m = plan["mode"]!.AsObject();
        var file = m["file"]!.GetValue<string>();
        var mod = new StarfieldMod(ModKey.FromFileName(file), Program.Release) { IsMaster = true };
        mod.Globals.Add(new Global(new FormKey(mod.ModKey, Program.Hex(m["formId"])), Program.Release)
        {
            EditorID = m["editorId"]!.GetValue<string>(),
            Data = value,
        });
        Directory.CreateDirectory(outDir);
        var path = Path.Combine(outDir, file);
        mod.BeginWrite.ToPath(path).WithNoLoadOrder().NoModKeySync().Write();
        return path;
    }
}
