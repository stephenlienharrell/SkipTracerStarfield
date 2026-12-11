// SkTrRecords: the C# half of the Skip Tracer records generator (WP-141 leaf 141.3).
//   write --plan plan.json --out SkipTracer.esp [--data <game Data>]   plan -> mode-B work file
//   dump  --plugin X.esp --out dump.json --plan plan.json [--data <game Data>]   plugin -> plan-shaped JSON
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
                case "esm":
                    {
                        var plan = Plan.Load(Opt("--plan") ?? throw new ArgumentException("--plan"));
                        var inPath = Opt("--in") ?? throw new ArgumentException("--in");
                        var outPath = Opt("--out") ?? throw new ArgumentException("--out");
                        var rep = Io.WriteMediumMaster(inPath, outPath, plan, data);
                        Console.WriteLine($"ESM OK {outPath} records={rep.Records} own={rep.Own} ownPrefix=FD{rep.MediumIndex:X2} bytes={new FileInfo(outPath).Length}");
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
            + " | esm --plan plan.json --in X.esp --out X.esm [--data DIR]");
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
        var medium = masters.Count(m => MediumStyle(plan, m));
        return new MediumReport(mod.EnumerateMajorRecords().Count(), own.Count, medium);
    }

    static bool MediumStyle(JsonObject plan, ModKey master) =>
        (plan["masterStyles"] as JsonObject)?[master.FileName.String] is JsonValue v && v.GetValue<string>() == "Medium";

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
