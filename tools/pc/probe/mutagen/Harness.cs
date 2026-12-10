// WP-205 P2: the dev-only harness plugin SkTr_Proto_WP205.esm (bor only, never shipped).
//   0x800 quest SkTr_Proto_WP205_Harness (start-game enabled, run once) with script SkTr_WP205Harness,
//         property SkTr_WP205_ExecGlobal -> 0x801
//   0x801 global SkTr_WP205_ExecGlobal (float, 0)
using Mutagen.Bethesda;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;

static class Harness
{
    public static int Write(string data, string outFile)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(outFile)!);
        var mod = new StarfieldMod(ModKey.FromFileName(Path.GetFileName(outFile)), StarfieldRelease.Starfield);
        mod.ModHeader.Stats.NextFormID = 0x800;
        mod.ModHeader.Author = "SkTr WP-205 dev harness (throwaway)";
        mod.ModHeader.Flags |= StarfieldModHeader.HeaderFlag.Master | StarfieldModHeader.HeaderFlag.Medium;
        var q = mod.Quests.AddNew("SkTr_Proto_WP205_Harness");
        var g = new Global(mod) { EditorID = "SkTr_WP205_ExecGlobal", Data = 0f };
        mod.Globals.Add(g);
        q.Data = new QuestData { Flags = Quest.Flag.StartGameEnabled | Quest.Flag.StartsEnabled | Quest.Flag.RunOnce };
        q.VirtualMachineAdapter = new QuestAdapter
        {
            Scripts =
            {
                new ScriptEntry
                {
                    Name = "SkTr_WP205Harness",
                    Properties = { new ScriptObjectProperty { Name = "SkTr_WP205_ExecGlobal", Object = g.ToLink<IStarfieldMajorRecordGetter>() } },
                },
            },
        };
        var sf = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(Path.Combine(data, "Starfield.esm")).WithLoadOrderFromHeaderMasters().WithDataFolder(data).Construct();
        mod.BeginWrite.ToPath(outFile).WithLoadOrder(sf).Write();
        var back = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(outFile).WithLoadOrderFromHeaderMasters().WithDataFolder(data).Construct();
        foreach (var r in back.EnumerateMajorRecords()) Console.WriteLine($"RECORD {r.FormKey} {r.GetType().Name.Replace("BinaryOverlay", "")} {r.EditorID}");
        Console.WriteLine($"WROTE {outFile} {new FileInfo(outFile).Length} bytes flags={back.ModHeader.Flags}");
        return 0;
    }
}
