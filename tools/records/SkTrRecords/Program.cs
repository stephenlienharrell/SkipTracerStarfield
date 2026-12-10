// SkTrRecords: the C# half of the Skip Tracer records generator (WP-141 leaf 141.3).
//   write --plan plan.json --out SkipTracer.esp [--data <game Data>]   plan -> mode-B work file
//         [--navmesh-from <CK-saved copy of the work file> --navmesh-range <lo>-<hi>]   carry the cells' navmeshes (WP-006)
//         [--next-formid <hex>]   header NextObjectID for a CK session (new CK records then start inside our block)
//   dump  --plugin X.esp --out dump.json --plan plan.json [--data <game Data>]   plugin -> plan-shaped JSON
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
                            data == null ? null : TerminalSource(data));
                        var navFrom = Opt("--navmesh-from");
                        if (navFrom != null)
                        {
                            var range = (Opt("--navmesh-range") ?? throw new ArgumentException("--navmesh-range <lo>-<hi> (hex)")).Split('-');
                            var carried = CellWriter.ImportNavmeshes(mod, plan, navFrom, Convert.ToUInt32(range[0], 16), Convert.ToUInt32(range[1], 16));
                            foreach (var (cell, ids) in carried)
                                Console.WriteLine($"NAVMESH {cell} count={ids.Count} ids={string.Join(",", ids.Select(i => i.ToString("X6")))}");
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
        Console.Error.WriteLine("usage: SkTrRecords write --plan plan.json --out X.esp [--data DIR] | dump --plugin X.esp --out dump.json --plan plan.json [--data DIR]");
        return 2;
    }

    static readonly Dictionary<ModKey, IStarfieldModDisposableGetter> Open = new();

    /// <summary>Opens an allowed master from the game's Data folder once (null when the file is not there).</summary>
    static IStarfieldModDisposableGetter? Master(string data, ModKey key)
    {
        if (!Open.TryGetValue(key, out var m))
        {
            var path = Path.Combine(data, key.FileName.String);
            if (!File.Exists(path)) return null;
            m = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(path)
                .WithLoadOrderFromHeaderMasters().WithDataFolder(data).Construct();
            Open[key] = m;
        }
        return m;
    }

    /// <summary>Vanilla NPC lookup for copyFrom.</summary>
    static Func<FormKey, INpcGetter?> CopySource(string data, JsonObject plan) =>
        fk => Master(data, fk.ModKey)?.Npcs.FirstOrDefault(n => n.FormKey == fk);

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
    }

    public static IStarfieldModDisposableGetter Read(string path, JsonObject plan, string? data)
    {
        var choice = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(path).WithLoadOrder(LoadOrder(plan));
        return data != null
            ? choice.WithDataFolder(data).Construct()
            : choice.WithNoDataFolder().WithKnownMasters(KnownMasters(plan)).Construct();
    }
}
