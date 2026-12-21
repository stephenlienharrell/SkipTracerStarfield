// WP-011: read-only lookup in a vanilla plugin (bor, --data): which terminal menus use template items, template body
// texts or text tags (the tag syntax is read from these texts), and the weapons, aid items and terminals a spec may
// copy (copyFrom), by EditorID and name. Writes nothing but the report; never opens a plugin for writing.
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;
using Mutagen.Bethesda.Strings;

namespace SkTrRecords;

public static class VanillaLookup
{
    static readonly Regex Tag = new("<[^<>\\r\\n]{1,80}>", RegexOptions.Compiled);

    public static JsonObject Run(string data, string pluginName, int maxMenus)
    {
        var mod = Program.OpenMaster(data, ModKey.FromFileName(pluginName))
            ?? throw new FileNotFoundException($"E_NO_DATA: {pluginName} not found in {data}");
        int stringsOk = 0, stringsFailed = 0;
        string? firstStringsError = null;
        string? Str(ITranslatedStringGetter? t)
        {
            if (t == null) return null;
            try { var s = t.String; stringsOk++; return s; }
            catch (Exception e) { stringsFailed++; firstStringsError ??= e.Message; return null; }
        }
        bool Tagged(string? s) => s != null && Tag.IsMatch(s);

        var menus = new JsonArray();
        int menuCount = 0, templateMenus = 0, taggedMenus = 0;
        foreach (var tm in mod.TerminalMenus)
        {
            menuCount++;
            var bodies = (tm.BodyTexts ?? Enumerable.Empty<ITerminalMenuBodyTextGetter>()).Select(b => (b, text: Str(b.Text))).ToList();
            var items = (tm.MenuItems ?? Enumerable.Empty<ITerminalMenuItemGetter>()).Select(it => (it, text: Str(it.Text),
                display: it.Target is ITerminalMenuItemDisplayTextGetter d ? Str(d.DisplayText) : null)).ToList();
            var template = bodies.Any(x => x.b.UseTemplatedText == true) || items.Any(x => x.it.Flags.HasFlag(TerminalMenuItem.Flag.TemplateItem));
            var tagged = bodies.Any(x => Tagged(x.text)) || items.Any(x => Tagged(x.text) || Tagged(x.display));
            if (template) templateMenus++;
            if (tagged) taggedMenus++;
            if (!(template || tagged) || menus.Count >= maxMenus) continue;
            menus.Add(new JsonObject
            {
                ["formKey"] = Key(tm),
                ["editorId"] = tm.EditorID,
                ["name"] = Str(tm.Name),
                ["scripted"] = tm.VirtualMachineAdapter?.Scripts.Select(sc => (JsonNode)sc.Name).ToArray() is { Length: > 0 } names ? new JsonArray(names) : null,
                ["bodyTexts"] = new JsonArray(bodies.Select((x, i) => (JsonNode)new JsonObject
                {
                    ["index"] = i,
                    ["template"] = x.b.UseTemplatedText == true,
                    ["conditions"] = x.b.Conditions.Count,
                    ["text"] = x.text,
                }).ToArray()),
                ["items"] = new JsonArray(items.Select((x, i) => (JsonNode)new JsonObject
                {
                    ["index"] = i,
                    ["id"] = x.it.ID,
                    ["flags"] = Plan.FlagNames(x.it.Flags),
                    ["action"] = x.it.Target?.GetType().Name.Replace("BinaryOverlay", "").Replace("TerminalMenuItem", ""),
                    ["conditions"] = x.it.Conditions.Count,
                    ["text"] = x.text,
                    ["displayText"] = x.display,
                }).ToArray()),
            });
        }
        JsonArray List<T>(IEnumerable<T> recs, Func<T, ITranslatedStringGetter?> name, Func<T, bool> scripted) where T : IMajorRecordGetter =>
            new(recs.Select(r => (JsonNode)new JsonObject
            {
                ["formKey"] = Key(r),
                ["editorId"] = r.EditorID,
                ["name"] = Str(name(r)),
                ["scripted"] = scripted(r),
            }).ToArray());
        var weapons = List(mod.Weapons, w => w.Name, w => w.VirtualMachineAdapter?.Scripts.Count > 0);
        var aids = List(mod.Ingestibles, a => a.Name, a => a.VirtualMachineAdapter?.Scripts.Count > 0);
        var terms = List(mod.Terminals, t => t.Name, t => t.VirtualMachineAdapter?.Scripts.Count > 0);
        return new JsonObject
        {
            ["format"] = "sktr-wp011-vanilla/1",
            ["plugin"] = pluginName,
            ["counts"] = new JsonObject
            {
                ["menus"] = menuCount, ["templateMenus"] = templateMenus, ["taggedMenus"] = taggedMenus, ["menusListed"] = menus.Count,
                ["weapons"] = weapons.Count, ["ingestibles"] = aids.Count, ["terminals"] = terms.Count,
                ["stringsOk"] = stringsOk, ["stringsFailed"] = stringsFailed,
            },
            ["stringsError"] = firstStringsError,
            ["menus"] = menus,
            ["weapons"] = weapons,
            ["ingestibles"] = aids,
            ["terminals"] = terms,
        };
    }

    // The plugin-local ID and the plugin name, as specs write vanilla FormKeys (XXXXXX:Starfield.esm).
    static string Key(IMajorRecordGetter r) => $"{r.FormKey.ID:X6}:{r.FormKey.ModKey.FileName}";
}
