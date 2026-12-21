// A written plugin -> JSON in the plan's shape, so tools/records/recordslib/verify.py can diff it against the plan.
// Every field of tools/records/schema/fields.json is written for every kind (check-parity.mjs).
using System.Text.Json.Nodes;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;
using Mutagen.Bethesda.Strings;

namespace SkTrRecords;

public static class RecordDumper
{
    static JsonNode? Link(IFormLinkGetter l) => l.IsNull ? null : l.FormKey.ToString();
    static JsonNode? Text(ITranslatedStringGetter? s) => s?.String;
    static string Id(IMajorRecordGetter r) => r.FormKey.ID.ToString("X6");

    static JsonObject Head(string kind, IMajorRecordGetter r) => new()
    {
        ["kind"] = kind,
        ["editorId"] = r.EditorID,
        ["formId"] = Id(r),
    };

    public static JsonObject Dump(IStarfieldModGetter mod)
    {
        var records = new List<JsonObject>();
        var known = new HashSet<FormKey>();
        void Add(JsonObject o, IMajorRecordGetter r) { records.Add(o); known.Add(r.FormKey); }

        foreach (var g in mod.Globals) Add(DumpGlobal(g), g);
        foreach (var k in mod.Keywords) Add(DumpKeyword(k), k);
        foreach (var f in mod.Factions) Add(DumpFaction(f), f);
        foreach (var m in mod.Messages) Add(DumpMessage(m), m);
        foreach (var q in mod.Quests)
        {
            Add(DumpQuest(q), q);
            foreach (var sc in q.Scenes) Add(DumpScene(sc), sc);
            foreach (var t in q.DialogTopics)
            {
                Add(DumpTopic(t), t);
                foreach (var i in t.Responses) Add(DumpInfo(i, t), i);
            }
        }
        foreach (var n in mod.Npcs) Add(DumpNpc(n), n);
        foreach (var tm in mod.TerminalMenus) Add(DumpTerminalMenu(tm), tm);
        foreach (var t in mod.Terminals) Add(DumpTerminal(t), t);
        foreach (var l in mod.LeveledNpcs) Add(DumpLeveledNpc(l), l);
        foreach (var o in mod.Outfits) Add(DumpOutfit(o), o);
        foreach (var av in mod.ActorValueInformation) Add(DumpActorValue(av), av); // WP-012
        foreach (var bk in mod.Books) Add(DumpBook(bk), bk);                         // WP-012
        foreach (var w in mod.Weapons) Add(DumpItem("Weapon", w, w.Name), w);
        foreach (var a in mod.Ingestibles) Add(DumpItem("Ingestible", a, a.Name), a);
        // WP-017: copies of vanilla records. Copied quests and keywords come back through DumpQuest/DumpKeyword
        // (verify.py compares only their EditorID and name); these four types exist only as copies.
        foreach (var m in mod.MiscItems) Add(DumpCopy("MiscItem", m, m.Name, m.VirtualMachineAdapter), m);
        foreach (var a in mod.Activators) Add(DumpCopy("Activator", a, a.Name, a.VirtualMachineAdapter), a);
        foreach (var c in mod.Containers) Add(DumpCopy("Container", c, c.Name, c.VirtualMachineAdapter), c);
        foreach (var n in mod.StoryManagerQuestNodes) Add(DumpCopy("StoryManagerQuestNode", n, null, null, n), n);
        // WP-006: our interior cells, their placed references (persistent and temporary) and the navmeshes they carry.
        foreach (var b in mod.Cells.Records)
            foreach (var sb in b.SubBlocks)
                foreach (var c in sb.Cells)
                {
                    var navIds = new List<string>();
                    foreach (var nm in Reflect.GetEnumerable(c, "NavigationMeshes"))
                        if (nm is IMajorRecordGetter n) { known.Add(n.FormKey); navIds.Add(Id(n)); }
                    Add(DumpCell(c, navIds), c);
                    var placed = Reflect.GetEnumerable(c, "Persistent").Concat(c.Temporary.Cast<object?>());
                    foreach (var pl in placed)
                    {
                        if (pl is IPlacedObjectGetter po) Add(DumpPlaced(po, c), po);
                        else if (pl is IPlacedNpcGetter pn) Add(DumpPlacedNpc(pn, c), pn); // WP-012
                    }
                }
        // Anything else in the file is reported by kind so the diff check flags it (E_RECORD_EXTRA).
        foreach (var r in mod.EnumerateMajorRecords())
            if (!known.Contains(r.FormKey)) records.Add(Head(r.GetType().Name.Replace("BinaryOverlay", ""), r));

        var sorted = records.OrderBy(o => o["formId"]!.GetValue<string>(), StringComparer.Ordinal).ToArray();
        return new JsonObject
        {
            ["format"] = "sktr-records-dump/1",
            ["plugin"] = mod.ModKey.FileName.String,
            ["headerFlags"] = ((int)mod.ModHeader.Flags).ToString("X"),
            ["author"] = mod.ModHeader.Author,
            ["masters"] = new JsonArray(mod.ModHeader.MasterReferences.Select(m => (JsonNode)JsonValue.Create(m.Master.FileName.String)!).ToArray()),
            ["records"] = new JsonArray(sorted.Cast<JsonNode>().ToArray()),
        };
    }

    static JsonObject DumpCopy(string type, IMajorRecordGetter r, ITranslatedStringGetter? name, IVirtualMachineAdapterGetter? vmad,
        IStoryManagerQuestNodeGetter? node = null)
    {
        var o = Head("Copy", r);
        o["recordType"] = type;
        o["copyFrom"] = null; // planner-only (fields.json verifyFalse)
        o["copyFromProperty"] = null; // planner-only (fields.json verifyFalse)
        o["name"] = Text(name);
        o["dropScripts"] = node == null && (vmad == null || vmad.Scripts.Count == 0);
        o["parent"] = node == null ? null : Link(node.Parent);
        o["previousSibling"] = node == null ? null : Link(node.PreviousSibling);
        o["quests"] = node == null ? new JsonArray()
            : new JsonArray(node.Quests.Select(q => Link(q.Quest)).ToArray());
        o["eventKeyword"] = node?.Conditions.Select(c => c.Data).OfType<IGetEventDataConditionDataGetter>()
            .Where(g => g.Function == GetEventDataConditionData.EventFunction.GetIsID
                && (g.Member == GetEventDataConditionData.EventMember.Keyword1 || g.Member == GetEventDataConditionData.EventMember.Keyword2
                    || g.Member == GetEventDataConditionData.EventMember.Keyword3))
            .Select(g => Link(g.Record)).FirstOrDefault();
        return o;
    }

    static JsonObject DumpGlobal(IGlobalGetter g)
    {
        var o = Head("Global", g);
        o["value"] = g.Data ?? 0f;
        o["constant"] = g.MajorFlags.HasFlag(Global.MajorFlag.Constant);
        return o;
    }

    static JsonObject DumpKeyword(IKeywordGetter k)
    {
        var o = Head("Keyword", k);
        o["name"] = Text(k.Name);
        o["keywordType"] = (k.Type ?? Keyword.TypeEnum.None).ToString();
        o["notes"] = k.Notes;
        return o;
    }

    static JsonObject DumpFaction(IFactionGetter f)
    {
        var o = Head("Faction", f);
        o["name"] = Text(f.Name);
        o["flags"] = Plan.FlagNames(f.Flags);
        o["relations"] = new JsonArray(f.Relations.Select(r => (JsonNode)new JsonObject
        {
            ["target"] = Link(r.Target),
            ["reaction"] = r.Reaction.ToString(),
            ["modifier"] = r.Modifier,
        }).ToArray());
        o["ranks"] = new JsonArray(f.Ranks.Select(r => (JsonNode)new JsonObject
        {
            ["number"] = r.Number,
            ["male"] = Text(r.Title?.Male),
            ["female"] = Text(r.Title?.Female),
        }).ToArray());
        return o;
    }

    static JsonObject DumpMessage(IMessageGetter m)
    {
        var o = Head("Message", m);
        o["name"] = Text(m.Name);
        o["text"] = Text(m.Description);
        o["flags"] = Plan.FlagNames(m.Flags);
        o["ownerQuest"] = Link(m.OwnerQuest);
        o["displayTime"] = m.DisplayTime;
        o["buttons"] = new JsonArray(m.MenuButtons.Select(b => Text(b.Text)).ToArray());
        return o;
    }

    public static JsonObject DumpScript(IScriptEntryGetter s) => new()
    {
        ["name"] = s.Name,
        ["properties"] = new JsonArray(s.Properties.Select(p => (JsonNode)DumpProperty(p)).ToArray()),
    };

    static JsonObject DumpProperty(IScriptPropertyGetter p)
    {
        (string type, JsonNode? value) = p switch
        {
            // WP-018: an Alias of 0 or more makes it an alias property, read back as {quest, alias}.
            IScriptObjectPropertyGetter x when x.Alias >= 0 => ("alias", new JsonObject { ["quest"] = Link(x.Object), ["alias"] = (int)x.Alias }),
            // WP-012: an array of structs, each a list of its members in record order
            IScriptStructListPropertyGetter x => ("struct[]", (JsonNode?)new JsonArray(x.Structs.Select(st =>
                (JsonNode)new JsonArray(st.Members.Select(m => (JsonNode)DumpProperty(m)).ToArray())).ToArray())),
            IScriptObjectPropertyGetter x => ("object", Link(x.Object)),
            IScriptIntPropertyGetter x => ("int", (JsonNode?)x.Data),
            IScriptFloatPropertyGetter x => ("float", (JsonNode?)x.Data),
            IScriptBoolPropertyGetter x => ("bool", (JsonNode?)x.Data),
            IScriptStringPropertyGetter x => ("string", (JsonNode?)x.Data),
            _ => ("unsupported:" + p.GetType().Name.Replace("BinaryOverlay", ""), (JsonNode?)null),
        };
        return new JsonObject { ["name"] = p.Name, ["type"] = type, ["value"] = value };
    }

    static JsonObject DumpQuest(IQuestGetter q)
    {
        var o = Head("Quest", q);
        o["name"] = Text(q.Name);
        o["flags"] = Plan.FlagNames(q.Data?.Flags ?? 0);
        o["priority"] = q.Data?.Priority ?? 0;
        o["questType"] = (q.Data?.Type ?? Quest.TypeEnum.None).ToString();
        var vmad = q.VirtualMachineAdapter;
        o["scripts"] = new JsonArray((vmad?.Scripts ?? Array.Empty<IScriptEntryGetter>()).Select(s => (JsonNode)DumpScript(s)).ToArray());
        var frags = vmad?.Fragments ?? Array.Empty<IQuestScriptFragmentGetter>();
        o["fragmentScript"] = frags.Count > 0 && !string.IsNullOrEmpty(vmad?.Script?.Name) ? vmad!.Script.Name : null;
        o["fragments"] = new JsonArray(frags.Select(f => (JsonNode)new JsonObject
        {
            ["stage"] = f.Stage,
            ["stageIndex"] = f.StageIndex,
            ["function"] = f.FragmentName,
        }).ToArray());
        o["stages"] = new JsonArray(q.Stages.Select(s => (JsonNode)new JsonObject
        {
            ["index"] = s.Index,
            ["flags"] = Plan.FlagNames(s.Flags),
            ["logEntries"] = new JsonArray(s.LogEntries.Select(l => (JsonNode)new JsonObject
            {
                ["flags"] = Plan.FlagNames(l.Flags ?? 0),
                ["entry"] = Text(l.Entry),
                ["note"] = l.Note,
            }).ToArray()),
        }).ToArray());
        o["objectives"] = new JsonArray(q.Objectives.Select(x => (JsonNode)new JsonObject
        {
            ["index"] = x.Index,
            ["flags"] = Plan.FlagNames(x.Flags ?? 0),
            ["text"] = Text(x.DisplayText),
        }).ToArray());
        o["aliases"] = new JsonArray((q.Aliases ?? Array.Empty<IAQuestAliasGetter>()).Select(a => (JsonNode)DumpAlias(a)).ToArray());
        return o;
    }

    static JsonObject DumpAlias(IAQuestAliasGetter a) => a switch
    {
        IQuestReferenceAliasGetter r => new JsonObject
        {
            ["type"] = "reference",
            ["id"] = r.ID,
            ["name"] = r.Name,
            ["flags"] = Plan.FlagNames(r.Flags ?? 0),
            ["uniqueActor"] = Link(r.UniqueActor),
            ["forcedReference"] = Link(r.ForcedReference),
            ["specificLocation"] = null,
            ["layout"] = AliasLayout.Of(r),
        },
        IQuestLocationAliasGetter l => new JsonObject
        {
            ["type"] = "location",
            ["id"] = l.ID,
            ["name"] = l.Name,
            ["flags"] = Plan.FlagNames(l.Flags ?? 0),
            ["uniqueActor"] = null,
            ["forcedReference"] = null,
            ["specificLocation"] = Link(l.SpecificLocation),
            ["layout"] = AliasLayout.Of(l),
        },
        _ => new JsonObject { ["type"] = "unsupported:" + a.GetType().Name.Replace("BinaryOverlay", "") },
    };

    // WP-201: timer scenes (actors, phases with WNAM, timer actions with ALID and FNAM), in the plan's shape (RecordWriter.WriteScene). Any other action type is dumped by its
    // type name so the diff check flags it.
    static JsonObject DumpScene(ISceneGetter s)
    {
        var o = Head("Scene", s);
        o["quest"] = Link(s.Quest);
        o["flags"] = Plan.FlagNames(s.Flags ?? 0);
        var phases = new JsonArray();
        var actors = new JsonArray();
        foreach (var a in s.Actors ?? Enumerable.Empty<ISceneActorGetter>())
            actors.Add(new JsonObject { ["alias"] = a.ID, ["flags"] = Plan.FlagNames(a.Flags), ["behaviorFlags"] = Plan.FlagNames(a.BehaviorFlags) });
        o["actors"] = actors;
        foreach (var p in s.Phases ?? Enumerable.Empty<IScenePhaseGetter>())
            phases.Add(new JsonObject { ["name"] = p.Name, ["editorWidth"] = p.EditorWidth is uint ew ? (JsonNode)ew : null });
        o["phases"] = phases;
        var actions = new JsonArray();
        foreach (var a in s.Actions ?? Enumerable.Empty<IASceneActionGetter>())
        {
            var j = new JsonObject
            {
                ["type"] = a is ITimerSceneActionGetter ? "timer" : a.GetType().Name,
                ["index"] = a.Index is uint ix ? (JsonNode)ix : null,
                ["name"] = a.Name,
                ["alias"] = a.AliasID is int al ? (JsonNode)al : null,
                ["flags"] = a.Flags is ASceneAction.Flag af ? Plan.FlagNames(af) : null,
                ["startPhase"] = a.StartPhase,
                ["endPhase"] = a.EndPhase,
            };
            if (a is ITimerSceneActionGetter t)
            {
                j["minSeconds"] = t.MinSeconds is float mn ? (JsonNode)mn : null;
                j["maxSeconds"] = t.MaxSeconds is float mx ? (JsonNode)mx : null;
            }
            actions.Add(j);
        }
        o["actions"] = actions;
        o["lastActionIndex"] = s.LastActionIndex is uint li ? (JsonNode)li : null;
        return o;
    }

    static JsonObject DumpTopic(IDialogTopicGetter t)
    {
        var o = Head("DialogTopic", t);
        o["quest"] = Link(t.Quest);
        o["name"] = Text(t.Name);
        o["priority"] = t.Priority;
        o["category"] = t.Category.ToString();
        o["subtype"] = t.Subtype.ToString();
        o["subtypeName"] = t.SubtypeName.ToString();
        o["flags"] = Plan.FlagNames(t.TopicFlags);
        return o;
    }

    static JsonObject DumpInfo(IDialogResponsesGetter i, IDialogTopicGetter parent)
    {
        var o = Head("DialogResponses", i);
        o["topic"] = parent.FormKey.ToString();
        o["prompt"] = Text(i.Prompt);
        o["speaker"] = Link(i.Speaker);
        o["responses"] = new JsonArray(i.Responses.Select(r => (JsonNode)new JsonObject
        {
            ["text"] = Text(r.ResponseText),
            ["wemFile"] = r.WEMFile,
            ["emotion"] = Link(r.Emotion),
            ["scriptNotes"] = r.ScriptNotes,
        }).ToArray());
        o["conditions"] = new JsonArray(i.Conditions.Select(c => (JsonNode)Conditions.Dump(c)).ToArray());
        o["setParentQuestStage"] = i.SetParentQuestStage is { } sp
            ? new JsonObject { ["onBegin"] = sp.OnBegin, ["onEnd"] = sp.OnEnd }
            : null;
        return o;
    }

    static JsonObject DumpNpc(INpcGetter n)
    {
        var o = Head("Npc", n);
        o["name"] = Text(n.Name);
        o["shortName"] = Text(n.ShortName);
        o["race"] = Link(n.Race);
        o["template"] = Link(n.DefaultTemplate);
        o["useTemplateActors"] = Plan.FlagNames(n.UseTemplateActors);
        o["copyFrom"] = null; // planner-only (fields.json verifyFalse)
        o["flags"] = Plan.FlagNames(n.Flags);
        o["factions"] = new JsonArray(n.Factions.Select(f => (JsonNode)new JsonObject
        {
            ["faction"] = Link(f.Faction),
            ["rank"] = f.Rank,
        }).ToArray());
        o["keywords"] = new JsonArray((n.Keywords ?? Array.Empty<IFormLinkGetter<IKeywordGetter>>()).Select(k => Link(k)).ToArray());
        o["voice"] = Link(n.Voice);
        return o;
    }

    static JsonObject DumpTerminalMenu(ITerminalMenuGetter tm)
    {
        var o = Head("TerminalMenu", tm);
        o["name"] = Text(tm.Name);
        o["style"] = (tm.Style ?? TerminalMenu.StyleOption.Windows).ToString();
        o["showBodyText"] = (tm.ShowBodyText ?? TerminalMenu.ShowBodyTextOption.Folder).ToString();
        o["buttonStyle"] = Plan.FlagNames(tm.MenuButtonStyle ?? 0);
        // As planned: a string, or {text, template: true} for a template body text (TPLT; WP-011).
        o["bodyTexts"] = new JsonArray((tm.BodyTexts ?? Enumerable.Empty<ITerminalMenuBodyTextGetter>()).Select(b => b.UseTemplatedText == true
            ? (JsonNode)new JsonObject { ["text"] = Text(b.Text), ["template"] = true }
            : Text(b.Text)).ToArray());
        o["items"] = new JsonArray((tm.MenuItems ?? Enumerable.Empty<ITerminalMenuItemGetter>()).Select(it =>
        {
            (string action, JsonNode? display, JsonNode? submenu) = it.Target switch
            {
                ITerminalMenuItemDisplayTextGetter d => ("displayText", Text(d.DisplayText), (JsonNode?)null),
                ITerminalMenuItemSubmenuGetter s => ("submenu", null, Link(s.Submenu)),
                ITerminalMenuItemReturnToPreviousGetter => ("returnToPrevious", null, null),
                ITerminalMenuItemReturnToDesktopGetter => ("returnToDesktop", null, null),
                ITerminalMenuItemForceRedrawGetter => ("forceRedraw", null, null),
                var t => ("unsupported:" + t?.GetType().Name.Replace("BinaryOverlay", ""), (JsonNode?)null, (JsonNode?)null),
            };
            return (JsonNode)new JsonObject
            {
                ["id"] = it.ID,
                ["text"] = Text(it.Text),
                ["shortText"] = Text(it.ShortText),
                ["flags"] = Plan.FlagNames(it.Flags),
                ["action"] = action,
                ["displayText"] = display,
                ["submenu"] = submenu,
            };
        }).ToArray());
        return o;
    }

    static JsonObject DumpTerminal(ITerminalGetter t)
    {
        var o = Head("Terminal", t);
        o["name"] = Text(t.Name);
        o["menu"] = Link(t.Menu);
        o["copyFrom"] = null; // planner-only (fields.json verifyFalse)
        return o;
    }

    // WP-011: a copy of a vanilla item; only our EditorID and name are ours.
    static JsonObject DumpItem(string kind, IMajorRecordGetter r, ITranslatedStringGetter? name)
    {
        var o = Head(kind, r);
        o["name"] = Text(name);
        o["copyFrom"] = null; // planner-only (fields.json verifyFalse)
        return o;
    }

    static JsonObject DumpCell(ICellGetter c, List<string> navIds)
    {
        var o = Head("Cell", c);
        o["name"] = Text(c.Name);
        o["lightingTemplate"] = Reflect.LinkText(c, "LightingTemplate");
        o["navmesh"] = navIds.Count > 0;     // planner-only in the diff (verifyFalse); read by check-cells.mjs
        o["navmeshCount"] = navIds.Count;
        o["navmeshIds"] = new JsonArray(navIds.Select(i => (JsonNode)JsonValue.Create(i)!).ToArray());
        o["interior"] = (Convert.ToInt64((object?)c.Flags ?? 0) & (long)Cell.Flag.IsInteriorCell) != 0;
        return o;
    }

    static JsonObject DumpPlaced(IPlacedObjectGetter p, ICellGetter cell)
    {
        var o = Head("PlacedObject", p);
        o["cell"] = cell.FormKey.ToString();
        o["base"] = Link(p.Base);
        o["position"] = new JsonArray(p.Position.X, p.Position.Y, p.Position.Z);
        o["rotation"] = new JsonArray(CellWriter.Deg(p.Rotation.X), CellWriter.Deg(p.Rotation.Y), CellWriter.Deg(p.Rotation.Z));
        o["scale"] = Reflect.GetValue(p, "Scale", optional: true) is float s ? s : 1f;
        var flags = new List<string>();
        if ((p.MajorRecordFlagsRaw & CellWriter.FlagInitiallyDisabled) != 0) flags.Add("InitiallyDisabled");
        if ((p.MajorRecordFlagsRaw & CellWriter.FlagPersistent) != 0) flags.Add("Persistent");
        o["flags"] = new JsonArray(flags.Select(f => (JsonNode)JsonValue.Create(f)!).ToArray());
        return o;
    }

    static JsonObject DumpPlacedNpc(IPlacedNpcGetter p, ICellGetter cell)
    {
        var o = Head("PlacedNpc", p);
        o["cell"] = cell.FormKey.ToString();
        o["base"] = Link(p.Base);
        o["position"] = new JsonArray(p.Position.X, p.Position.Y, p.Position.Z);
        o["rotation"] = new JsonArray(CellWriter.Deg(p.Rotation.X), CellWriter.Deg(p.Rotation.Y), CellWriter.Deg(p.Rotation.Z));
        o["scale"] = p.Scale ?? 1f;
        var flags = new List<string>();
        if ((p.MajorRecordFlagsRaw & CellWriter.FlagInitiallyDisabled) != 0) flags.Add("InitiallyDisabled");
        if ((p.MajorRecordFlagsRaw & CellWriter.FlagPersistent) != 0) flags.Add("Persistent");
        o["flags"] = new JsonArray(flags.Select(f => (JsonNode)JsonValue.Create(f)!).ToArray());
        return o;
    }

    static JsonObject DumpActorValue(IActorValueInformationGetter av)
    {
        var o = Head("ActorValue", av);
        o["name"] = Text(av.Name);
        o["copyFrom"] = null; // planner-only (fields.json verifyFalse)
        return o;
    }

    static JsonObject DumpBook(IBookGetter b)
    {
        var o = Head("Book", b);
        o["name"] = Text(b.Name);
        o["text"] = Text(b.Text);
        o["copyFrom"] = null; // planner-only (fields.json verifyFalse)
        return o;
    }

    static JsonObject DumpLeveledNpc(ILeveledNpcGetter l)
    {
        var o = Head("LeveledNpc", l);
        o["chanceNone"] = l.ChanceNone;
        o["maxCount"] = (int)l.MaxCount;
        o["flags"] = Plan.FlagNames(l.Flags);
        o["entries"] = new JsonArray((l.Entries ?? (IReadOnlyList<ILeveledNpcEntryGetter>)Array.Empty<ILeveledNpcEntryGetter>()).Select(e => (JsonNode)new JsonObject
        {
            ["reference"] = Link(e.Reference),
            ["level"] = (int)e.Level,
            ["count"] = (int)e.Count,
            ["chanceNone"] = (int)Math.Round(e.ChanceNone.Value * 100.0),
        }).ToArray());
        return o;
    }

    static JsonObject DumpOutfit(IOutfitGetter o)
    {
        var d = Head("Outfit", o);
        d["items"] = new JsonArray((o.Items ?? (IReadOnlyList<IFormLinkGetter<IOutfitTargetGetter>>)Array.Empty<IFormLinkGetter<IOutfitTargetGetter>>()).Select(i => Link(i)).ToArray());
        return d;
    }
}
