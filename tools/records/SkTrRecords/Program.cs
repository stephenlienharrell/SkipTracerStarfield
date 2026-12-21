// SkTrRecords: the C# half of the Skip Tracer records generator (WP-141 leaf 141.3).
//   write --plan plan.json --out SkipTracer.esp [--data <game Data>]   plan -> mode-B work file
//         [--navmesh-from <CK-saved copy of the work file> --navmesh-range <lo>-<hi>]   carry the cells' navmeshes (WP-006)
//         [--next-formid <hex>]   header NextObjectID for a CK session (new CK records then start inside our block)
//   dump  --plugin X.esp --out dump.json --plan plan.json [--data <game Data>]   plugin -> plan-shaped JSON
//   vanilla --data <game Data> --out vanilla.json [--plugin Starfield.esm] [--max-menus N]   read-only lookup (WP-011):
//         the plugin's terminal menus that use templates or text tags (with their texts, for the tag syntax), and its
//         weapons, aid items (ALCH) and terminals by EditorID and name (bases a spec may copy)
//   esm   --plan plan.json --in X.esp --out X.esm [--data <game Data>]   work file -> the medium master that ships:
//         Mutagen reads the .esp and writes it again with the Master and Medium flags, re-encoding every FormID in the
//         medium style (own records FD<medium master count>xxxx, the CK-native form; MediumEncoding.cs, FID change)
// Without --data the master styles come from the plan's masterStyles (Starfield.esm Full, SFBGS003.esm Medium),
// so no game files are needed; copyFrom NPCs need --data. Normally run through tools/records/sktr_records.py.
using System.Text.Json;
using Mutagen.Bethesda;
using System.Text.Json.Nodes;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;

namespace SkTrRecords;

public static class Program
{
    public static int Main(string[] args)
    {
        try
        {
            if (args.Length == 0) return Usage();
            string? Opt(string k) { var i = Array.IndexOf(args, k); return i >= 0 && i + 1 < args.Length ? args[i + 1] : null; }
            var data = Opt("--data");
            switch (args[0])
            {
                case "write":
                    {
                        var plan = Plan.Load(Opt("--plan") ?? throw new ArgumentException("--plan"));
                        var outPath = Opt("--out") ?? throw new ArgumentException("--out");
                        var mod = RecordWriter.Build(plan, data == null ? null : CopySource(data, plan),
                            data == null ? null : TerminalSource(data), data == null ? null : WeaponSource(data),
                            data == null ? null : IngestibleSource(data),
                            data == null ? null : ActorValueSource(data), data == null ? null : BookSource(data),
                            data == null ? null : AnySource(data));
                        var navFrom = Opt("--navmesh-from");
                        if (navFrom != null)
                        {
                            var range = (Opt("--navmesh-range") ?? throw new ArgumentException("--navmesh-range <lo>-<hi> (hex)")).Split('-');
                            var carried = CellWriter.ImportNavmeshes(mod, plan, navFrom, Convert.ToUInt32(range[0], 16), Convert.ToUInt32(range[1], 16));
                            foreach (var (cell, ids) in carried)
                                Console.WriteLine($"NAVMESH {cell} count={ids.Count} ids={string.Join(",", ids.Select(i => i.ToString("X6")))}");
                            // The carried navmesh IDs lie above the planned records (the CK took them from the work
                            // copy's NextObjectID), so the header must move past them as well; otherwise the .esp says
                            // A1B while the "esm" re-encode writes max+1 and check_reencode fails on the TES4 header.
                            var navMax = carried.SelectMany(c => c.Ids).DefaultIfEmpty(0u).Max();
                            if (navMax + 1 > mod.ModHeader.Stats.NextFormID) mod.ModHeader.Stats.NextFormID = navMax + 1;
                        }
                        var next = Opt("--next-formid");
                        if (next != null) mod.ModHeader.Stats.NextFormID = Convert.ToUInt32(next, 16);
                        Io.Write(mod, plan, outPath, data);
                        Console.WriteLine($"WRITE OK {outPath} records={mod.EnumerateMajorRecords().Count()} bytes={new FileInfo(outPath).Length}");
                        return 0;
                    }
                case "dump":
                    {
                        var plan = Plan.Load(Opt("--plan") ?? throw new ArgumentException("--plan"));
                        var plugin = Opt("--plugin") ?? throw new ArgumentException("--plugin");
                        var outPath = Opt("--out") ?? throw new ArgumentException("--out");
                        using var mod = Io.Read(plugin, plan, data);
                        var dump = RecordDumper.Dump(mod);
                        File.WriteAllText(outPath, dump.ToJsonString(Io.JsonOptions) + "\n");
                        Console.WriteLine($"DUMP OK {outPath} records={dump["records"]!.AsArray().Count}");
                        return 0;
                    }
                case "esm":
                    {
                        var plan = Plan.Load(Opt("--plan") ?? throw new ArgumentException("--plan"));
                        var inPath = Opt("--in") ?? throw new ArgumentException("--in");
                        var outPath = Opt("--out") ?? throw new ArgumentException("--out");
                        var rep = Io.WriteMediumMaster(inPath, outPath, plan, data);
                        Console.WriteLine($"ESM OK {outPath} records={rep.Records} own={rep.Own} ownPrefix=FD{rep.MediumIndex:X2} bytes={new FileInfo(outPath).Length}");
                        return 0;
                    }
                case "vanilla":
                    {
                        var outPath = Opt("--out") ?? throw new ArgumentException("--out");
                        var dataDir = data ?? throw new ArgumentException("--data <game Data folder>");
                        var max = int.Parse(Opt("--max-menus") ?? "600");
                        var report = VanillaLookup.Run(dataDir, Opt("--plugin") ?? "Starfield.esm", max);
                        File.WriteAllText(outPath, report.ToJsonString(Io.JsonOptions) + "\n");
                        var c = report["counts"]!;
                        Console.WriteLine($"VANILLA OK {outPath} menus={c["menus"]} templateMenus={c["templateMenus"]} taggedMenus={c["taggedMenus"]}"
                            + $" weapons={c["weapons"]} ingestibles={c["ingestibles"]} terminals={c["terminals"]} stringsOk={c["stringsOk"]}");
                        return 0;
                    }
                default:
                    return Usage();
            }
        }
        catch (Exception e)
        {
            Console.Error.WriteLine(e.Message.StartsWith("E_") ? e.Message : $"E_WRITER: {e}");
            return 1;
        }
    }

    static int Usage()
    {
        Console.Error.WriteLine("usage: SkTrRecords write --plan plan.json --out X.esp [--data DIR] | dump --plugin X.esp --out dump.json --plan plan.json [--data DIR]"
            + " | esm --plan plan.json --in X.esp --out X.esm [--data DIR] | vanilla --data DIR --out vanilla.json [--plugin P] [--max-menus N]");
        return 2;
    }

    // Keyed by Data folder and plugin (wave-2 integration): one process may open masters from two Data folders (the
    // .NET tests do: WP-011's lookup and WP-017's prototype builds), and a cache keyed by plugin alone served the first
    // folder's Starfield.esm to the second.
    static readonly Dictionary<(string Data, ModKey Key), IStarfieldModDisposableGetter> Open = new();

    /// <summary>Vanilla weapon and aid item lookups for an item's copyFrom (WP-011).</summary>
    static Func<FormKey, IWeaponGetter?> WeaponSource(string data) =>
        fk => Master(data, fk.ModKey)?.Weapons.FirstOrDefault(t => t.FormKey == fk);

    static Func<FormKey, IIngestibleGetter?> IngestibleSource(string data) =>
        fk => Master(data, fk.ModKey)?.Ingestibles.FirstOrDefault(t => t.FormKey == fk);

    internal static IStarfieldModDisposableGetter? OpenMaster(string data, ModKey key) => Master(data, key);

    /// <summary>Opens an allowed master from the game's Data folder once (null when the file is not there).</summary>
    static IStarfieldModDisposableGetter? Master(string data, ModKey key)
    {
        var cacheKey = (Path.GetFullPath(data), key);
        if (!Open.TryGetValue(cacheKey, out var m))
        {
            var path = DataFile(data, key.FileName.String);
            if (path == null) return null;
            // The header's own spelling of each master (the game's SFBGS003.esm says "starfield.esm"), its style read
            // from the file found without regard to case: Windows finds either spelling, a Linux Data folder does not
            // (wp-017 b23), so the master styles are given instead of looked up by name.
            var known = MasterCase.Read(path).Select(n => new KeyedMasterStyle(ModKey.FromFileName(n),
                StyleOf(DataFile(data, n) ?? throw new InvalidDataException($"E_NO_MASTER: {key.FileName} needs {n}, not in {data}")))).ToArray();
            m = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(path)
                .WithLoadOrder(known.Select(k => k.ModKey).Append(key).ToArray()).WithNoDataFolder().WithKnownMasters(known).Construct();
            Open[cacheKey] = m;
        }
        return m;
    }

    /// <summary>A file of the Data folder by name, found without regard to case (Windows semantics); null if none.</summary>
    static string? DataFile(string data, string name)
    {
        var exact = Path.Combine(data, name);
        if (File.Exists(exact)) return exact;
        return Directory.Exists(data)
            ? Directory.EnumerateFiles(data).FirstOrDefault(f => string.Equals(Path.GetFileName(f), name, StringComparison.OrdinalIgnoreCase))
            : null;
    }

    /// <summary>A plugin's master style from its TES4 flags (0x400 medium, 0x100 small; tools/records/recordslib/esp.py).</summary>
    static MasterStyle StyleOf(string path)
    {
        using var f = File.OpenRead(path);
        var head = new byte[12];
        f.ReadExactly(head);
        var flags = BitConverter.ToUInt32(head, 8);
        return (flags & 0x400) != 0 ? MasterStyle.Medium : (flags & 0x100) != 0 ? MasterStyle.Small : MasterStyle.Full;
    }

    /// <summary>Vanilla NPC lookup for copyFrom.</summary>
    static Func<FormKey, INpcGetter?> CopySource(string data, JsonObject plan) =>
        fk => Master(data, fk.ModKey)?.Npcs.FirstOrDefault(n => n.FormKey == fk);

    /// <summary>Vanilla actor value lookup for an ActorValue's copyFrom (WP-012).</summary>
    static Func<FormKey, IActorValueInformationGetter?> ActorValueSource(string data) =>
        fk => Master(data, fk.ModKey)?.ActorValueInformation.FirstOrDefault(a => a.FormKey == fk);

    /// <summary>Vanilla book or slate lookup for a Book's copyFrom (WP-012).</summary>
    static Func<FormKey, IBookGetter?> BookSource(string data) =>
        fk => Master(data, fk.ModKey)?.Books.FirstOrDefault(b => b.FormKey == fk);

    /// <summary>Vanilla record lookup by type for a Copy (WP-017; the types of RecordWriter.CopyTypes).</summary>
    static Func<string, FormKey, IMajorRecordGetter?> AnySource(string data) => (type, fk) =>
    {
        var m = Master(data, fk.ModKey);
        if (m == null) return null;
        IEnumerable<IMajorRecordGetter> g = type switch
        {
            "Keyword" => m.Keywords,
            "MiscItem" => m.MiscItems,
            "Activator" => m.Activators,
            "Container" => m.Containers,
            "Quest" => m.Quests,
            "StoryManagerQuestNode" => m.StoryManagerQuestNodes,
            _ => throw new InvalidDataException($"E_ENUM: copy type {type}"),
        };
        return g.FirstOrDefault(x => x.FormKey == fk);
    };

    /// <summary>Vanilla terminal base lookup for a Terminal's copyFrom (WP-006).</summary>
    static Func<FormKey, ITerminalGetter?> TerminalSource(string data) =>
        fk => Master(data, fk.ModKey)?.Terminals.FirstOrDefault(t => t.FormKey == fk);
}

public static class Io
{
    public static readonly JsonSerializerOptions JsonOptions = new() { WriteIndented = true };

    public static KeyedMasterStyle[] KnownMasters(JsonObject plan) =>
        (plan["masterStyles"] as JsonObject ?? new JsonObject())
        .Select(kv => new KeyedMasterStyle(ModKey.FromFileName(kv.Key), Enum.Parse<MasterStyle>(kv.Value!.GetValue<string>())))
        .ToArray();

    // The allowed masters only: the plugin itself is not in the game's Data folder while it is built.
    static ModKey[] LoadOrder(JsonObject plan) =>
        (plan["masterStyles"] as JsonObject ?? new JsonObject()).Select(kv => ModKey.FromFileName(kv.Key)).ToArray();

    // The plan's masters: the ones its records refer to plus the ones a spec declares (WP-004: SkipTracer.esm lists
    // exactly Starfield.esm and SFBGS003.esm, even while no record refers to SFBGS003.esm).
    public static ModKey[] PlanMasters(JsonObject plan) =>
        Plan.Arr(plan, "masters").Select(m => ModKey.FromFileName(m!.GetValue<string>())).ToArray();

    public static void Write(StarfieldMod mod, JsonObject plan, string outPath, string? data)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(outPath))!);
        var choice = mod.BeginWrite.ToPath(outPath).WithLoadOrder(LoadOrder(plan));
        var masters = PlanMasters(plan);
        // NoNextFormIDProcessing: Mutagen's default recomputes the header NextFormID from the records on write, which
        // dropped --next-formid (bor F11). RecordWriter.Build already sets it to max+1.
        if (data != null) choice.WithDataFolder(data).WithExtraIncludedMasters(masters).NoNextFormIDProcessing().Write();
        else choice.WithKnownMasters(KnownMasters(plan)).WithExtraIncludedMasters(masters).NoNextFormIDProcessing().Write();
        CanonicalMasters(outPath, plan);
    }

    /// <summary>
    /// Spells every master in the written header as the plan (from the config's allowedMasters) does: a link copied
    /// from SFBGS003.esm carries its "starfield.esm" spelling, which Mutagen may write (wp-017 b23; MasterCase.cs).
    /// </summary>
    public static int CanonicalMasters(string outPath, JsonObject plan) =>
        MasterCase.Respell(outPath, (plan["masterStyles"] as JsonObject ?? new JsonObject()).Select(kv => kv.Key)
            .Concat(Plan.Arr(plan, "masters").Select(m => m!.GetValue<string>())));

    public record MediumReport(int Records, int Own, int MediumIndex);

    /// <summary>
    /// The work file -> the shipped medium master (FID change). Reads the .esp into a mutable mod, sets Master and
    /// Medium, registers the plugin for Mutagen's medium own-record encoding and writes it to outPath, so Mutagen
    /// itself re-encodes every FormID (no byte patching). The mod keeps the .esp's ModKey (a FormID never holds the
    /// file name, so the bytes are those of a SkipTracer.esm-keyed write); NoModKeySync allows the .esm path.
    /// </summary>
    public static MediumReport WriteMediumMaster(string inPath, string outPath, JsonObject plan, string? data)
    {
        if (!inPath.EndsWith(".esp", StringComparison.OrdinalIgnoreCase) || !outPath.EndsWith(".esm", StringComparison.OrdinalIgnoreCase)
            || !string.Equals(Path.GetFileNameWithoutExtension(inPath), Path.GetFileNameWithoutExtension(outPath), StringComparison.OrdinalIgnoreCase))
            throw new ArgumentException($"E_CONVERT_NAME: esm takes Name.esp to the same-named Name.esm ({Path.GetFileName(inPath)} -> {Path.GetFileName(outPath)})");
        var mod = ReadMutable(inPath, plan, data);
        if (mod.IsMaster || mod.IsMediumMaster || mod.IsSmallMaster)
            throw new InvalidDataException($"E_FLAGS: the work file {Path.GetFileName(inPath)} already has header flags 0x{(int)mod.ModHeader.Flags:X}; mode B starts from a plain .esp");
        var own = mod.EnumerateMajorRecords().Where(r => r.FormKey.ModKey == mod.ModKey).ToList();
        var tooHigh = own.Where(r => r.FormKey.ID > 0xFFFF).Select(r => r.FormKey.ToString()).ToList();
        if (tooHigh.Count > 0)
            throw new InvalidDataException($"E_RANGE: own object IDs above FFFF cannot be written in a medium plugin: {string.Join(", ", tooHigh.Take(10))}");
        mod.IsMaster = true;
        mod.IsMediumMaster = true;
        MediumEncoding.Register(mod.ModKey);
        Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(outPath))!);
        var choice = mod.BeginWrite.ToPath(outPath).WithLoadOrder(LoadOrder(plan));
        var masters = PlanMasters(plan);
        if (data != null) choice.WithDataFolder(data).WithExtraIncludedMasters(masters).NoModKeySync().Write();
        else choice.WithKnownMasters(KnownMasters(plan)).WithExtraIncludedMasters(masters).NoModKeySync().Write();
        CanonicalMasters(outPath, plan);
        var medium = masters.Count(m => MediumStyle(plan, m));
        return new MediumReport(mod.EnumerateMajorRecords().Count(), own.Count, medium);
    }

    static bool MediumStyle(JsonObject plan, ModKey master) =>
        (plan["masterStyles"] as JsonObject ?? new JsonObject()).Any(kv =>
            string.Equals(kv.Key, master.FileName.String, StringComparison.OrdinalIgnoreCase)
            && kv.Value is JsonValue v && v.GetValue<string>() == "Medium");

    public static StarfieldMod ReadMutable(string path, JsonObject plan, string? data)
    {
        var choice = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(path).WithLoadOrder(LoadOrder(plan));
        // Mutable().Construct() is typed IStarfieldMod in Mutagen 0.54.4; the object is a StarfieldMod.
        return (StarfieldMod)(data != null
            ? choice.WithDataFolder(data).Mutable().Construct()
            : choice.WithNoDataFolder().WithKnownMasters(KnownMasters(plan)).Mutable().Construct());
    }

    public static IStarfieldModDisposableGetter Read(string path, JsonObject plan, string? data)
    {
        var choice = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(path).WithLoadOrder(LoadOrder(plan));
        return data != null
            ? choice.WithDataFolder(data).Construct()
            : choice.WithNoDataFolder().WithKnownMasters(KnownMasters(plan)).Construct();
    }
}
