// WP-011 generator extension: device items (Weapon and Ingestible, copies of a vanilla item) and terminal menus with
// template items and template body texts (TPLT), as the WP-011 test plugin SkTr_Proto_WP011.esm uses them.
// Fixture plan: tests/gates/WP-011/fixtures/generator/plan.json, the frozen plan of tests/gates/WP-011/bor/proto with
// the cloud fixture picks (tools/gates/wp-011/check-fixture-plan.mjs keeps it current). No game files: the vanilla
// bases the items and the terminal copy are an in-memory stand-in for Starfield.esm with the planned FormKeys.
using System.Text.Json.Nodes;
using Mutagen.Bethesda;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Starfield;
using Xunit;

namespace SkTrRecords.Tests;

[Collection(MutagenStaticState.Name)]
public class ItemTerminalTests
{
    static JsonObject ProtoPlan() =>
        Plan.Load(Path.Combine(RoundTripTests.RepoRoot(), "tests", "gates", "WP-011", "fixtures", "generator", "plan.json"));

    static JsonObject Rec(JsonObject doc, string edid) =>
        doc["records"]!.AsArray().Select(r => r!.AsObject()).First(r => r["editorId"]?.GetValue<string>() == edid);

    static FormKey Key(JsonObject plan, string edid) => FormKey.Factory(Rec(plan, edid)["copyFrom"]!.GetValue<string>());

    /// <summary>An in-memory Starfield.esm holding a scripted weapon, aid item and terminal at the planned FormKeys.</summary>
    static StarfieldMod Vanilla(JsonObject plan)
    {
        var sf = new StarfieldMod(ModKey.FromFileName("Starfield.esm"), StarfieldRelease.Starfield);
        VirtualMachineAdapter Vm() => new() { Scripts = { new ScriptEntry { Name = "VanillaItemScript" } } };
        sf.Weapons.Add(new Weapon(Key(plan, "SkTr_P011_Device_Weapon"), StarfieldRelease.Starfield) { EditorID = "VanillaWeapon", Name = "Vanilla Weapon", VirtualMachineAdapter = Vm() });
        sf.Ingestibles.Add(new Ingestible(Key(plan, "SkTr_P011_Device_Aid"), StarfieldRelease.Starfield) { EditorID = "VanillaAid", Name = "Vanilla Aid", VirtualMachineAdapter = Vm() });
        sf.Terminals.Add(new Terminal(Key(plan, "SkTr_P011_TERM_Copy"), StarfieldRelease.Starfield) { EditorID = "VanillaTerminal", Name = "Vanilla Terminal", VirtualMachineAdapter = new VirtualMachineAdapterIndexed { Scripts = { new ScriptEntry { Name = "VanillaTerminalScript" } } } });
        return sf;
    }

    static StarfieldMod Build(JsonObject plan, StarfieldMod sf) => RecordWriter.Build(plan, null,
        fk => sf.Terminals.FirstOrDefault(t => t.FormKey == fk), fk => sf.Weapons.FirstOrDefault(t => t.FormKey == fk),
        fk => sf.Ingestibles.FirstOrDefault(t => t.FormKey == fk));

    static (string Path, JsonObject Dump) WriteAndDump(JsonObject plan)
    {
        var path = RoundTripTests.Temp("SkTr_Proto_WP011.esp");
        Io.Write(Build(plan, Vanilla(plan)), plan, path, null);
        return (path, RoundTripTests.DumpOf(path, plan));
    }

    [Fact]
    public void ProtoPlanRoundTripsWithItemsAndTemplates()
    {
        var plan = ProtoPlan();
        var (_, dump) = WriteAndDump(plan);
        Assert.Empty(RoundTripTests.Diff(plan, dump));
    }

    [Fact]
    public void ItemsAreCopiesWithOurNameAndNoScripts()
    {
        var plan = ProtoPlan();
        var (path, dump) = WriteAndDump(plan);
        Assert.Equal("Weapon", Rec(dump, "SkTr_P011_Device_Weapon")["kind"]!.GetValue<string>());
        Assert.Equal("Tracker Prototype (weapon)", Rec(dump, "SkTr_P011_Device_Weapon")["name"]!.GetValue<string>());
        Assert.Equal("Ingestible", Rec(dump, "SkTr_P011_Device_Aid")["kind"]!.GetValue<string>());
        Assert.Equal("Tracker Prototype (aid)", Rec(dump, "SkTr_P011_Device_Aid")["name"]!.GetValue<string>());
        using var mod = Io.Read(path, plan, null);
        var w = Assert.Single(mod.Weapons);
        var a = Assert.Single(mod.Ingestibles);
        Assert.Null(w.VirtualMachineAdapter);
        Assert.Null(a.VirtualMachineAdapter);
        Assert.Equal(mod.ModKey, w.FormKey.ModKey);
        Assert.Equal(Convert.ToUInt32(Rec(plan, "SkTr_P011_Device_Weapon")["formId"]!.GetValue<string>(), 16), w.FormKey.ID);
        Assert.Null(mod.Terminals.First(t => t.EditorID == "SkTr_P011_TERM_Copy").VirtualMachineAdapter);
    }

    [Fact]
    public void TemplateItemsAndBodyTextsAreWritten()
    {
        var plan = ProtoPlan();
        var (path, _) = WriteAndDump(plan);
        using var mod = Io.Read(path, plan, null);
        var home = mod.TerminalMenus.First(t => t.EditorID == "SkTr_P011_TMLM_Home");
        var bodies = home.BodyTexts!.ToList();
        Assert.Equal(new bool[] { false, true, true, false, false }, bodies.Select(b => b.UseTemplatedText == true).ToArray());
        var items = home.MenuItems!.ToList();
        // Template items sit at the position equal to their ID (the template index means the same either way).
        Assert.True(items[0].Flags.HasFlag(TerminalMenuItem.Flag.TemplateItem));
        Assert.True(items[1].Flags.HasFlag(TerminalMenuItem.Flag.TemplateItem));
        Assert.Equal(0, items[0].ID);
        Assert.Equal(1, items[1].ID);
        Assert.False(items[2].Flags.HasFlag(TerminalMenuItem.Flag.TemplateItem));
        // The bytes carry one 1-byte TPLT subrecord per template body text of the home menu and of the dossier (2 + 2);
        // the locker NPC's TPLT (its template, a 4-byte FormID) is not one of them.
        var bytes = File.ReadAllBytes(path);
        var sizes = new List<int>();
        for (int i = 0; i + 6 <= bytes.Length; i++)
            if (bytes[i] == (byte)'T' && bytes[i + 1] == (byte)'P' && bytes[i + 2] == (byte)'L' && bytes[i + 3] == (byte)'T') sizes.Add(BitConverter.ToUInt16(bytes, i + 4));
        Assert.Equal(4, sizes.Count(n => n == 1));
        Assert.Equal(1, sizes.Count(n => n == 4));
    }

    [Fact]
    public void VanillaLookupListsTemplateMenusAndItems()
    {
        // A stand-in Starfield.esm in a temp Data folder: one menu with a template item and a tagged template body,
        // one plain menu (not listed), a scripted and a plain weapon, an aid item and a terminal.
        var dir = Path.GetDirectoryName(RoundTripTests.Temp("x"))!;
        var data = Path.Combine(dir, "Data");
        Directory.CreateDirectory(data);
        var key = ModKey.FromFileName("Starfield.esm");
        var sf = new StarfieldMod(key, StarfieldRelease.Starfield);
        var tm = new TerminalMenu(new FormKey(key, 0x0F0001), StarfieldRelease.Starfield) { EditorID = "FixtureDynamicMenu" };
        tm.BodyTexts = new() { new TerminalMenuBodyText { Text = "Downloading data for <0.Name>...", UseTemplatedText = true } };
        tm.MenuItems = new() { new TerminalMenuItem { ID = 1, Text = "Entry <0>", Flags = TerminalMenuItem.Flag.TemplateItem, Target = new TerminalMenuItemDisplayText { DisplayText = "<Global=X>" } } };
        sf.TerminalMenus.Add(tm);
        var plain = new TerminalMenu(new FormKey(key, 0x0F0002), StarfieldRelease.Starfield) { EditorID = "FixturePlainMenu" };
        plain.BodyTexts = new() { new TerminalMenuBodyText { Text = "No tags here." } };
        sf.TerminalMenus.Add(plain);
        sf.Weapons.Add(new Weapon(new FormKey(key, 0x0F1002), StarfieldRelease.Starfield) { EditorID = "Cutter", Name = "Cutter" });
        sf.Weapons.Add(new Weapon(new FormKey(key, 0x0F1004), StarfieldRelease.Starfield) { EditorID = "CutterScripted", VirtualMachineAdapter = new() { Scripts = { new ScriptEntry { Name = "S" } } } });
        sf.Ingestibles.Add(new Ingestible(new FormKey(key, 0x0F2001), StarfieldRelease.Starfield) { EditorID = "MedPack", Name = "Med Pack" });
        sf.Terminals.Add(new Terminal(new FormKey(key, 0x19F266), StarfieldRelease.Starfield) { EditorID = "TerminalDesk" });
        sf.IsMaster = true;
        sf.WriteToBinary(Path.Combine(data, "Starfield.esm"));
        var report = VanillaLookup.Run(data, "Starfield.esm", 600);
        var c = report["counts"]!;
        Assert.Equal(2, c["menus"]!.GetValue<int>());
        Assert.Equal(1, c["templateMenus"]!.GetValue<int>());
        Assert.Equal(1, c["menusListed"]!.GetValue<int>());
        var m = report["menus"]![0]!;
        Assert.Equal("0F0001:Starfield.esm", m["formKey"]!.GetValue<string>());
        Assert.True(m["bodyTexts"]![0]!["template"]!.GetValue<bool>());
        Assert.Equal("Downloading data for <0.Name>...", m["bodyTexts"]![0]!["text"]!.GetValue<string>());
        Assert.Equal("TemplateItem", m["items"]![0]!["flags"]![0]!.GetValue<string>());
        Assert.Equal("<Global=X>", m["items"]![0]!["displayText"]!.GetValue<string>());
        var weapons = report["weapons"]!.AsArray();
        Assert.Equal(2, weapons.Count);
        Assert.Contains(weapons, w => w!["editorId"]!.GetValue<string>() == "CutterScripted" && w["scripted"]!.GetValue<bool>());
        Assert.Equal("MedPack", report["ingestibles"]![0]!["editorId"]!.GetValue<string>());
        Assert.Equal("19F266:Starfield.esm", report["terminals"]![0]!["formKey"]!.GetValue<string>());
    }

    [Fact]
    public void ItemWithoutGameDataIsRefused()
    {
        var plan = ProtoPlan();
        var e = Assert.Throws<InvalidDataException>(() => RecordWriter.Build(plan));
        Assert.StartsWith("E_NO_DATA", e.Message);
    }
}
