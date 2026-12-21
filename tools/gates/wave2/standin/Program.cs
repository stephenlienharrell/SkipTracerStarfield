// usage: SkTrStandIn --out <Data dir> --plan <plan.json> [--plan <plan.json> ...]
// Writes <Data dir>/Starfield.esm (a master) with one stand-in record per copyFrom FormKey of the plans' records, of
// the type the record kind copies (Npc, Terminal, Weapon, Ingestible, ActorValue, Book), and, when a plan's masters name
// SFBGS003.esm, an empty medium master of that name (the writer needs every master's style). Prints STANDIN OK records=<n>.
using System.Text.Json.Nodes;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Starfield;

var plans = new List<string>();
string? outDir = null;
for (var i = 0; i < args.Length - 1; i++)
{
    if (args[i] == "--plan") plans.Add(args[++i]);
    else if (args[i] == "--out") outDir = args[++i];
}
if (outDir == null || plans.Count == 0) { Console.Error.WriteLine("usage: SkTrStandIn --out DIR --plan PLAN.json ..."); return 2; }
var key = ModKey.FromFileName("Starfield.esm");
var sf = new StarfieldMod(key, StarfieldRelease.Starfield) { IsMaster = true };
var seen = new HashSet<string>();
var needDlc = false;
foreach (var planPath in plans)
{
    var plan = JsonNode.Parse(File.ReadAllText(planPath))!.AsObject();
    needDlc |= plan["masters"]?.AsArray().Any(m => m?.GetValue<string>() == "SFBGS003.esm") == true;
    foreach (var node in plan["records"]!.AsArray())
    {
        var r = node!.AsObject();
        var from = r["copyFrom"]?.GetValue<string>();
        if (from == null) continue;
        var kind = r["kind"]!.GetValue<string>();
        if (!seen.Add(kind + " " + from)) continue;
        var fk = FormKey.Factory(from);
        if (fk.ModKey != key) { Console.Error.WriteLine($"E_MASTER: {from} is not in Starfield.esm"); return 1; }
        var edid = "StandIn" + kind + fk.ID.ToString("X6");
        switch (kind)
        {
            case "Npc": sf.Npcs.Add(new Npc(fk, StarfieldRelease.Starfield) { EditorID = edid, Name = "Stand-in" }); break;
            case "Terminal": sf.Terminals.Add(new Terminal(fk, StarfieldRelease.Starfield) { EditorID = edid, Name = "Stand-in" }); break;
            case "Weapon": sf.Weapons.Add(new Weapon(fk, StarfieldRelease.Starfield) { EditorID = edid, Name = "Stand-in" }); break;
            case "Ingestible": sf.Ingestibles.Add(new Ingestible(fk, StarfieldRelease.Starfield) { EditorID = edid, Name = "Stand-in" }); break;
            case "ActorValue": sf.ActorValueInformation.Add(new ActorValueInformation(fk, StarfieldRelease.Starfield) { EditorID = edid, Name = "Stand-in" }); break;
            case "Book": sf.Books.Add(new Book(fk, StarfieldRelease.Starfield) { EditorID = edid, Name = "Stand-in" }); break;
            default: Console.Error.WriteLine($"E_KIND: no stand-in for {kind} ({from})"); return 1;
        }
    }
}
Directory.CreateDirectory(outDir);
sf.WriteToBinary(Path.Combine(outDir, "Starfield.esm"));
if (needDlc)
{
    var dlc = new StarfieldMod(ModKey.FromFileName("SFBGS003.esm"), StarfieldRelease.Starfield) { IsMaster = true, IsMediumMaster = true };
    dlc.BeginWrite.ToPath(Path.Combine(outDir, "SFBGS003.esm"))
        .WithLoadOrder(key, dlc.ModKey).WithDataFolder(outDir).Write();
}
Console.WriteLine($"STANDIN OK records={seen.Count}");
return 0;
