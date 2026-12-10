// WP-205 P5: records as code with Mutagen.Bethesda.Starfield.
// Writes the throwaway medium master SkTr_Proto_WP205M.esm (bor only, never shipped):
//   0x800 quest (start-game enabled, script + VMAD object property, stage 10 with a fragment)
//   0x801 dialogue topic, 0x802 INFO with a WEM File number, 0x803 message, 0x804 terminal,
//   0x805 NPC (copy of a vanilla NPC), 0x806 interior cell holding a placed NPC (0x807).
// Then reads the file back with Mutagen and prints what it finds (MUTAGEN_READBACK_OK on success).
// usage: SkTrWp205Gen <dataFolder> <outFile> [npcEditorId]
using Mutagen.Bethesda;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;
using Noggog;

if (args.Length > 0 && args[0] == "harness") return Harness.Write(args.Length > 1 ? args[1] : @"E:\SkipTracerDev\Stock Game\Data", args.Length > 2 ? args[2] : @"E:\SkipTracerDev\scratch\WP205\harness-out\SkTr_Proto_WP205.esm");
var data = args.Length > 0 ? args[0] : @"E:\SkipTracerDev\Stock Game\Data";
var outFile = args.Length > 1 ? args[1] : @"E:\SkipTracerDev\scratch\WP205\mutagen-out\SkTr_Proto_WP205M.esm";
var npcEdid = args.Length > 2 ? args[2] : "";
var modKey = ModKey.FromFileName(Path.GetFileName(outFile));
Directory.CreateDirectory(Path.GetDirectoryName(outFile)!);

var mod = new StarfieldMod(modKey, StarfieldRelease.Starfield);
mod.ModHeader.Stats.NextFormID = 0x800;
mod.ModHeader.Author = "SkTr WP-205 throwaway (Mutagen)";
mod.ModHeader.Flags |= StarfieldModHeader.HeaderFlag.Master | StarfieldModHeader.HeaderFlag.Medium;

// 0x800 quest
var quest = mod.Quests.AddNew("SkTr_Proto_WP205M_Quest");
// 0x801 topic, 0x802 info
var topic = new DialogTopic(mod) { EditorID = "SkTr_Proto_WP205M_Topic" };
var info = new DialogResponses(mod);
// 0x803 message, 0x804 terminal
var msg = mod.Messages.AddNew("SkTr_Proto_WP205M_Message");
var term = mod.Terminals.AddNew("SkTr_Proto_WP205M_Terminal");

quest.Data = new QuestData { Flags = Quest.Flag.StartGameEnabled | Quest.Flag.StartsEnabled | Quest.Flag.RunOnce };
const string fragScript = "Fragments:Quests:QF_SkTr_Proto_WP205M_Quest_00000800";
quest.VirtualMachineAdapter = new QuestAdapter
{
    Script = new ScriptEntry { Name = fragScript },
    Scripts =
    {
        new ScriptEntry
        {
            Name = "SkTr_WP205MQuest",
            Properties = { new ScriptObjectProperty { Name = "SkTr_Msg", Object = msg.ToLink<IStarfieldMajorRecordGetter>() } },
        },
    },
    Fragments = { new QuestScriptFragment { Stage = 10, StageIndex = 0, Unknown2 = 1, ScriptName = fragScript, FragmentName = "Fragment_Stage_0010_Item_00" } },
};
quest.Stages.Add(new QuestStage { Index = 10, LogEntries = { new QuestLogEntry() } });

topic.Quest.SetTo(quest);
topic.Category = DialogTopic.CategoryEnum.Scene;
topic.Subtype = DialogTopic.SubtypeEnum.CustomScene;
topic.SubtypeName = DialogTopic.SubtypeNameEnum.CustomScene;
quest.DialogTopics.Add(topic);
info.Responses.Add(new DialogResponse
{
    WEMFile = 0x0031BBE8,
    ResponseText = "SkTr WP-205 Mutagen INFO line.",
});
topic.Responses.Add(info);

msg.Name = "SkTr WP-205 probe message";
msg.Description = "Written by Mutagen from the shell.";
term.Name = "SkTr WP-205 probe terminal";

// 0x805 NPC copied from vanilla, 0x806 cell, 0x807 placed NPC
var sf = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(Path.Combine(data, "Starfield.esm")).WithLoadOrderFromHeaderMasters().WithDataFolder(data).Construct();
var src = sf.Npcs.FirstOrDefault(n => n.EditorID == npcEdid) ?? sf.Npcs.Where(n => n.EditorID?.StartsWith("Crowd") == true && n.Name?.String is { Length: > 0 }).OrderBy(n => n.EditorID).First();
var npc = mod.Npcs.DuplicateInAsNewRecord(src, "SkTr_Proto_WP205M_Npc");
npc.Name = "SkTr WP-205 Probe NPC";
var cell = new Cell(mod) { EditorID = "SkTr_Proto_WP205M_Cell", Flags = Cell.Flag.IsInteriorCell };
cell.Temporary.Add(new PlacedNpc(mod) { Base = npc.ToLink<INpcGetter>(), Position = new P3Float(0, 0, 0) });
mod.Cells.Records.Add(new CellBlock { BlockNumber = 6, GroupType = GroupTypeEnum.InteriorCellBlock, SubBlocks = { new CellSubBlock { BlockNumber = 0, GroupType = GroupTypeEnum.InteriorCellSubBlock, Cells = { cell } } } });

mod.BeginWrite.ToPath(outFile).WithLoadOrder(sf).Write();
Console.WriteLine($"WROTE {outFile} {new FileInfo(outFile).Length} bytes; source NPC {src.EditorID} {src.FormKey}");

// read back
var back = StarfieldMod.Create(StarfieldRelease.Starfield).FromPath(outFile).WithLoadOrderFromHeaderMasters().WithDataFolder(data).Construct();
Console.WriteLine($"HEADER flags={back.ModHeader.Flags} masters={string.Join(",", back.ModHeader.MasterReferences.Select(m => m.Master.FileName))}");
foreach (var r in back.EnumerateMajorRecords())
    Console.WriteLine($"RECORD {r.FormKey} {r.GetType().Name.Replace("BinaryOverlay", "")} {r.EditorID}");
var q = back.Quests.First();
Console.WriteLine($"QUEST vmad scripts={q.VirtualMachineAdapter?.Scripts.Count} props={string.Join(",", q.VirtualMachineAdapter?.Scripts.SelectMany(s => s.Properties).Select(p => p.Name) ?? [])} fragments={q.VirtualMachineAdapter?.Fragments.Count} stages={string.Join(",", q.Stages.Select(s => s.Index))}");
var wem = back.Quests.First().DialogTopics.First().Responses.First().Responses.First().WEMFile;
Console.WriteLine($"INFO WEMFile=0x{wem:X8}");
bool ok = back.ModHeader.Flags.HasFlag(StarfieldModHeader.HeaderFlag.Medium) && back.ModHeader.Flags.HasFlag(StarfieldModHeader.HeaderFlag.Master)
    && q.VirtualMachineAdapter?.Fragments.Count == 1 && wem == 0x0031BBE8 && back.Messages.Count == 1 && back.Terminals.Count == 1 && back.Npcs.Count == 1;
Console.WriteLine(ok ? "MUTAGEN_READBACK_OK" : "MUTAGEN_READBACK_MISMATCH");
return ok ? 0 : 1;
