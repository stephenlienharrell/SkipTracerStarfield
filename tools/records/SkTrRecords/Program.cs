// SkTrRecords: the C# half of the Skip Tracer records generator (WP-141 leaf 141.3).
//   write --plan plan.json --out SkipTracer.esp [--data <game Data>]   plan -> mode-B work file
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
                        var mod = RecordWriter.Build(plan, data == null ? null : CopySource(data, plan));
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

    /// <summary>Vanilla NPC lookup for copyFrom: opens each allowed master from the game's Data folder once.</summary>
    static Func<FormKey, INpcGetter?> CopySource(string data, JsonObject plan)
    {
        var open = new Dictionary<ModKey, IStarfieldModDisposableGetter>();
        return fk =>
        {
            if (!open.TryGetValue(fk.ModKey, out var m))
            {
                var path = Path.Combine(data, fk.ModKey.FileName.String);
                if (!File.Exists(path)) return null;
                m = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(path)
                    .WithLoadOrderFromHeaderMasters().WithDataFolder(data).Construct();
                open[fk.ModKey] = m;
            }
            return m.Npcs.FirstOrDefault(n => n.FormKey == fk);
        };
    }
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
        if (data != null) choice.WithDataFolder(data).WithExtraIncludedMasters(masters).Write();
        else choice.WithKnownMasters(KnownMasters(plan)).WithExtraIncludedMasters(masters).Write();
    }

    public static IStarfieldModDisposableGetter Read(string path, JsonObject plan, string? data)
    {
        var choice = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(path).WithLoadOrder(LoadOrder(plan));
        return data != null
            ? choice.WithDataFolder(data).Construct()
            : choice.WithNoDataFolder().WithKnownMasters(KnownMasters(plan)).Construct();
    }
}
