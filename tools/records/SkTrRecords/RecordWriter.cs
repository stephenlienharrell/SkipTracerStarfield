// Plan (tools/records/sktr_records.py plan) -> StarfieldMod with every planned record at its locked FormID.
// The plan is already validated by the Python planner; this side only maps fields onto Mutagen 0.54.4 types.
// Field names here must match tools/records/schema/fields.json (tools/gates/wp-141/records/check-parity.mjs).
using System.Text.Json.Nodes;
using Mutagen.Bethesda;
using Mutagen.Bethesda.Plugins;
using Mutagen.Bethesda.Plugins.Records;
using Mutagen.Bethesda.Starfield;
using Mutagen.Bethesda.Strings;
using Noggog;

namespace SkTrRecords;

public static class RecordWriter
{
    const StarfieldRelease Release = StarfieldRelease.Starfield;

    /// <summary>Build the mod. copySource resolves a vanilla NPC for copyFrom, terminalSource a vanilla terminal base,
    /// avSource a vanilla actor value and bookSource a vanilla book (WP-012) (all null when no game data is given).</summary>
    public static StarfieldMod Build(JsonObject plan, Func<FormKey, INpcGetter?>? copySource = null,
        Func<FormKey, ITerminalGetter?>? terminalSource = null, Func<FormKey, IWeaponGetter?>? weaponSource = null,
        Func<FormKey, IIngestibleGetter?>? ingestibleSource = null,
        Func<FormKey, IActorValueInformationGetter?>? avSource = null, Func<FormKey, IBookGetter?>? bookSource = null,
        Func<string, FormKey, IMajorRecordGetter?>? anySource = null)
    {
        var modKey = ModKey.FromFileName(Plan.Str(plan, "plugin")!);
        var mod = new StarfieldMod(modKey, Release);
        mod.ModHeader.Author = Plan.Str(plan, "author") ?? "";
        uint maxId = 0x7FF;

        var quests = new Dictionary<string, Quest>();
        var topics = new Dictionary<string, DialogTopic>();
        var cells = new Dictionary<string, Cell>();
        var records = Plan.Arr(plan, "records");
        // Pass 1: every record except topics and INFOs, so nesting can find its parent.
        foreach (var node in records)
        {
            var r = node!.AsObject();
            var kind = Plan.Str(r, "kind")!;
            var fk = Plan.Key(r, "formId", modKey);
            maxId = Math.Max(maxId, fk.ID);
            var edid = Plan.Str(r, "editorId");
            switch (kind)
            {
                case "Global": mod.Globals.Add(WriteGlobal(r, fk, edid)); break;
                case "Keyword": mod.Keywords.Add(WriteKeyword(r, fk, edid)); break;
                case "Faction": mod.Factions.Add(WriteFaction(r, fk, edid)); break;
                case "Message": mod.Messages.Add(WriteMessage(r, fk, edid)); break;
                case "Quest":
                    var q = WriteQuest(r, fk, edid);
                    quests[fk.ToString()] = q;
                    mod.Quests.Add(q);
                    break;
                case "Npc": WriteNpc(mod, r, fk, edid, copySource); break; // adds itself (DuplicateInAsNewRecord adds a copy)
                case "TerminalMenu": mod.TerminalMenus.Add(WriteTerminalMenu(r, fk, edid)); break;
                case "Terminal": WriteTerminal(mod, r, fk, edid, terminalSource); break; // adds itself (a copy is added by DuplicateInAsNewRecord)
                case "Cell":
                    var cell = WriteCell(r, fk, edid);
                    cells[fk.ToString()] = cell;
                    CellWriter.AddCell(mod, cell);
                    break;
                case "LeveledNpc": mod.LeveledNpcs.Add(WriteLeveledNpc(r, fk, edid)); break;
                case "Outfit": mod.Outfits.Add(WriteOutfit(r, fk, edid)); break;
                case "ActorValue": WriteActorValue(mod, r, fk, edid, avSource); break; // adds itself (WP-012)
                case "Book": WriteBook(mod, r, fk, edid, bookSource); break;            // adds itself (WP-012)
                case "Weapon": WriteWeapon(mod, r, fk, edid, weaponSource); break; // adds itself (a copy, WP-011)
                case "Ingestible": WriteIngestible(mod, r, fk, edid, ingestibleSource); break; // adds itself (a copy, WP-011)
                case "Copy": WriteCopy(mod, r, fk, edid, anySource); break; // adds itself (DuplicateInAsNewRecord)
                case "DialogTopic":
                case "DialogResponses":
                case "PlacedObject":
                case "Scene":
                case "PlacedNpc":
                    break;
                default: throw new InvalidDataException($"E_KIND: unknown record kind {kind} ({edid})");
            }
        }
        // Pass 2: topics into their quests, INFOs into their topics (Mutagen nests them in the quest group).
        foreach (var node in records)
        {
            var r = node!.AsObject();
            if (Plan.Str(r, "kind") != "DialogTopic") continue;
            var fk = Plan.Key(r, "formId", modKey);
            var t = WriteTopic(r, fk, Plan.Str(r, "editorId"));
            var owner = Plan.Str(r, "quest")!;
            if (!quests.TryGetValue(owner, out var q)) throw new InvalidDataException($"E_UNRESOLVED: topic {t.EditorID} quest {owner}");
            q.DialogTopics.Add(t);
            topics[fk.ToString()] = t;
        }
        // WP-201: timer-only scenes into their quests (the planner allows them only with allowSceneProbe).
        foreach (var node in records)
        {
            var r = node!.AsObject();
            if (Plan.Str(r, "kind") != "Scene") continue;
            var fk = Plan.Key(r, "formId", modKey);
            var sc = WriteScene(r, fk, Plan.Str(r, "editorId"));
            var owner = Plan.Str(r, "quest")!;
            if (!quests.TryGetValue(owner, out var q)) throw new InvalidDataException($"E_UNRESOLVED: scene {sc.EditorID} quest {owner}");
            q.Scenes.Add(sc);
        }
        foreach (var node in records)
        {
            var r = node!.AsObject();
            if (Plan.Str(r, "kind") != "DialogResponses") continue;
            var fk = Plan.Key(r, "formId", modKey);
            var info = WriteInfo(r, fk, Plan.Str(r, "editorId"));
            var owner = Plan.Str(r, "topic")!;
            if (!topics.TryGetValue(owner, out var t)) throw new InvalidDataException($"E_UNRESOLVED: INFO {info.EditorID} topic {owner}");
            t.Responses.Add(info);
        }
        // Pass 3: placed references into their cells (ours only; the planner refuses refs anywhere else, D26).
        foreach (var node in records)
        {
            var r = node!.AsObject();
            var kind = Plan.Str(r, "kind");
            if (kind != "PlacedObject" && kind != "PlacedNpc") continue;
            var fk = Plan.Key(r, "formId", modKey);
            var owner = Plan.Str(r, "cell")!;
            if (!cells.TryGetValue(owner, out var c)) throw new InvalidDataException($"E_UNRESOLVED: ref {Plan.Str(r, "editorId")} cell {owner}");
            if (kind == "PlacedObject") CellWriter.Place(c, WritePlaced(r, fk, Plan.Str(r, "editorId")));
            else CellWriter.Place(c, WritePlacedNpc(r, fk, Plan.Str(r, "editorId"))); // WP-012: a placed actor (ACHR)
        }
        mod.ModHeader.Stats.NextFormID = maxId + 1;
        // D26: records are always new. A copy that dragged a vanilla record along (a quest's nested topic, a scene)
        // would be an override; refuse the build instead of writing it.
        var foreign = mod.EnumerateMajorRecords().Where(x => x.FormKey.ModKey != modKey).Select(x => x.FormKey.ToString()).Take(5).ToList();
        if (foreign.Count > 0)
            throw new InvalidDataException($"E_OVERRIDE: the build holds records of another plugin: {string.Join(", ", foreign)}");
        return mod;
    }

    // ------------------------------------------------------------ copies of vanilla records (WP-017)

    /// <summary>The record types a Copy may duplicate (tools/records/recordslib/planner.py COPY_TYPES).</summary>
    public static readonly string[] CopyTypes = { "Keyword", "MiscItem", "Activator", "Container", "Quest", "StoryManagerQuestNode" };

    /// <summary>The object a vanilla quest's script property points at (copyFromProperty), or null.</summary>
    public static FormKey? PropertyTarget(IQuestGetter q, string property)
    {
        foreach (var sc in q.VirtualMachineAdapter?.Scripts ?? Enumerable.Empty<IScriptEntryGetter>())
            foreach (var p in sc.Properties)
                if (string.Equals(p.Name, property, StringComparison.OrdinalIgnoreCase) && p is IScriptObjectPropertyGetter o && !o.Object.IsNull)
                    return o.Object.FormKey;
        return null;
    }

    static void WriteCopy(StarfieldMod mod, JsonObject r, FormKey fk, string? edid, Func<string, FormKey, IMajorRecordGetter?>? source)
    {
        var type = Plan.Str(r, "recordType") ?? throw new InvalidDataException($"E_REQUIRED: {edid} recordType");
        if (!CopyTypes.Contains(type)) throw new InvalidDataException($"E_ENUM: {edid} recordType {type}");
        var from = Plan.Key(r, "copyFrom");
        if (source == null)
            throw new InvalidDataException($"E_NO_DATA: {edid} copies {from}; give --data <game Data folder> (bor) to copy a vanilla record");
        var prop = Plan.Str(r, "copyFromProperty");
        if (prop != null)
        {
            var holder = source("Quest", from) as IQuestGetter
                ?? throw new InvalidDataException($"E_NO_SOURCE: {edid}: quest {from} (copyFrom.record) not found in the game data");
            from = PropertyTarget(holder, prop)
                ?? throw new InvalidDataException($"E_NO_SOURCE: {edid}: quest {from} has no object property {prop}");
        }
        var src = source(type, from) ?? throw new InvalidDataException($"E_NO_SOURCE: {edid}: {type} {from} not found in the game data");
        var name = Plan.Str(r, "name");
        var remap = new Dictionary<FormKey, FormKey> { [from] = fk }; // the copy's links to its own source point at the copy
        switch (type)
        {
            case "Keyword":
                {
                    var k = mod.Keywords.DuplicateInAsNewRecord((IKeywordGetter)src, edid, fk);
                    k.RemapLinks(remap);
                    if (name != null) k.Name = name;
                    break;
                }
            case "MiscItem":
                {
                    var m = mod.MiscItems.DuplicateInAsNewRecord((IMiscItemGetter)src, edid, fk);
                    m.RemapLinks(remap);
                    if (name != null) m.Name = name;
                    if (Plan.Bool(r, "dropScripts")) m.VirtualMachineAdapter = null;
                    break;
                }
            case "Activator":
                {
                    var a = mod.Activators.DuplicateInAsNewRecord((IActivatorGetter)src, edid, fk);
                    a.RemapLinks(remap);
                    if (name != null) a.Name = name;
                    if (Plan.Bool(r, "dropScripts")) a.VirtualMachineAdapter = null;
                    break;
                }
            case "Container":
                {
                    var c = mod.Containers.DuplicateInAsNewRecord((IContainerGetter)src, edid, fk);
                    c.RemapLinks(remap);
                    if (name != null) c.Name = name;
                    if (Plan.Bool(r, "dropScripts")) c.VirtualMachineAdapter = null;
                    break;
                }
            case "Quest":
                {
                    var q = mod.Quests.DuplicateInAsNewRecord((IQuestGetter)src, edid, fk);
                    // Nested records keep their vanilla FormIDs in a deep copy: dropped, never written as overrides.
                    q.DialogTopics.Clear();
                    q.DialogBranches.Clear();
                    q.Scenes.Clear();
                    q.RemapLinks(remap);
                    if (name != null) q.Name = name;
                    break;
                }
            case "StoryManagerQuestNode":
                {
                    var n = mod.StoryManagerQuestNodes.DuplicateInAsNewRecord((IStoryManagerQuestNodeGetter)src, edid, fk);
                    n.RemapLinks(remap);
                    // Our node is a new child of a vanilla branch, chained after the branch's last child: the record
                    // names its parent and previous sibling, so no vanilla node is edited (G-02).
                    n.Parent.SetTo(Plan.Key(r, "parent"));
                    n.PreviousSibling.SetTo(Plan.Key(r, "previousSibling"));
                    n.Quests.Clear();
                    foreach (var qn in Plan.Arr(r, "quests"))
                    {
                        var sq = new StoryManagerQuest();
                        sq.Quest.SetTo(FormKey.Factory(qn!.GetValue<string>()));
                        n.Quests.Add(sq);
                    }
                    var kw = Plan.KeyOrNull(r, "eventKeyword");
                    if (kw != null)
                    {
                        var hit = 0;
                        foreach (var c in n.Conditions)
                            if (c.Data is GetEventDataConditionData g && IsKeywordMember(g.Member) && g.Function == GetEventDataConditionData.EventFunction.GetIsID)
                            {
                                g.Record.SetTo(kw.Value);
                                hit++;
                            }
                        if (hit == 0)
                            throw new InvalidDataException($"E_NO_EVENT_KEYWORD: {edid}: the source node {from} has no GetEventData(GetIsID) keyword condition to point at {kw}");
                    }
                    break;
                }
        }
    }

    static bool IsKeywordMember(GetEventDataConditionData.EventMember m) =>
        m == GetEventDataConditionData.EventMember.Keyword1 || m == GetEventDataConditionData.EventMember.Keyword2
        || m == GetEventDataConditionData.EventMember.Keyword3;

    static Global WriteGlobal(JsonObject r, FormKey fk, string? edid)
    {
        var g = new Global(fk, Release) { EditorID = edid, Data = (float)Plan.Num(r, "value") };
        if (Plan.Bool(r, "constant")) g.MajorFlags |= Global.MajorFlag.Constant;
        return g;
    }

    static Keyword WriteKeyword(JsonObject r, FormKey fk, string? edid)
    {
        var k = new Keyword(fk, Release) { EditorID = edid, Notes = Plan.Str(r, "notes") };
        k.Type = Plan.Enum<Keyword.TypeEnum>(r, "keywordType");
        var name = Plan.Str(r, "name");
        if (name != null) k.Name = name;
        return k;
    }

    static Faction WriteFaction(JsonObject r, FormKey fk, string? edid)
    {
        var f = new Faction(fk, Release) { EditorID = edid, Flags = Plan.Flags<Faction.FactionFlag>(r, "flags") };
        var name = Plan.Str(r, "name");
        if (name != null) f.Name = name;
        foreach (var n in Plan.Arr(r, "relations"))
        {
            var o = n!.AsObject();
            var rel = new Relation { Reaction = Plan.Enum<CombatReaction>(o, "reaction"), Modifier = (int)Plan.Int(o, "modifier") };
            rel.Target.SetTo(Plan.Key(o, "target"));
            f.Relations.Add(rel);
        }
        foreach (var n in Plan.Arr(r, "ranks"))
        {
            var o = n!.AsObject();
            var male = Plan.Str(o, "male");
            var female = Plan.Str(o, "female");
            var rank = new Rank { Number = (uint)Plan.Int(o, "number") };
            if (male != null || female != null)
                rank.Title = new GenderedItem<TranslatedString?>(male, female);
            f.Ranks.Add(rank);
        }
        return f;
    }

    static Message WriteMessage(JsonObject r, FormKey fk, string? edid)
    {
        var m = new Message(fk, Release)
        {
            EditorID = edid,
            Description = Plan.Str(r, "text") ?? "",
            Flags = Plan.Flags<Message.Flag>(r, "flags"),
        };
        var name = Plan.Str(r, "name");
        if (name != null) m.Name = name;
        if (Plan.HasValue(r, "displayTime")) m.DisplayTime = (uint)Plan.Int(r, "displayTime");
        var owner = Plan.KeyOrNull(r, "ownerQuest");
        if (owner != null) m.OwnerQuest.SetTo(owner.Value);
        foreach (var b in Plan.Arr(r, "buttons")) m.MenuButtons.Add(new MessageButton { Text = b!.GetValue<string>() });
        return m;
    }

    public static ScriptEntry WriteScript(JsonObject s)
    {
        var entry = new ScriptEntry { Name = Plan.Str(s, "name")! };
        foreach (var pn in Plan.Arr(s, "properties")) entry.Properties.Add(WriteProperty(pn!.AsObject()));
        return entry;
    }

    /// <summary>One typed property {name, type, value}; "struct[]" (WP-012) holds a list of structs, each a list of
    /// scalar {name, type, value} members, written as Mutagen's ScriptStructListProperty.</summary>
    static ScriptProperty WriteProperty(JsonObject p)
    {
        var type = Plan.Str(p, "type");
        ScriptProperty prop;
        if (type == "struct[]")
        {
            var list = new ScriptStructListProperty();
            foreach (var sn in Plan.Arr(p, "value"))
            {
                var st = new ScriptEntryStructs();
                foreach (var mn in sn!.AsArray()) st.Members.Add(WriteProperty(mn!.AsObject()));
                list.Structs.Add(st);
            }
            prop = list;
        }
        else
        {
            prop = type switch
            {
                // Alias = -1 on a plain object property, as in every vanilla object property ("Alias = None" in SF1Edit).
                "object" => new ScriptObjectProperty { Object = new FormLink<IStarfieldMajorRecordGetter>(Plan.Key(p, "value")), Alias = -1 },
                // WP-018: a ReferenceAlias/LocationAlias property: the owning quest plus the alias ID (value {quest, alias}).
                "alias" => new ScriptObjectProperty
                {
                    Object = new FormLink<IStarfieldMajorRecordGetter>(Plan.Key(p["value"]!.AsObject(), "quest")),
                    Alias = (short)Plan.Int(p["value"]!.AsObject(), "alias"),
                },
                "int" => new ScriptIntProperty { Data = (int)Plan.Int(p, "value") },
                "float" => new ScriptFloatProperty { Data = (float)Plan.Num(p, "value") },
                "bool" => new ScriptBoolProperty { Data = Plan.Bool(p, "value") },
                "string" => new ScriptStringProperty { Data = Plan.Str(p, "value") ?? "" },
                var t => throw new InvalidDataException($"E_ENUM: script property type {t}"),
            };
        }
        prop.Name = Plan.Str(p, "name")!;
        return prop;
    }

    static Quest WriteQuest(JsonObject r, FormKey fk, string? edid)
    {
        var q = new Quest(fk, Release) { EditorID = edid };
        var name = Plan.Str(r, "name");
        if (name != null) q.Name = name;
        q.Data = new QuestData
        {
            Flags = Plan.Flags<Quest.Flag>(r, "flags"),
            Priority = (byte)Plan.Int(r, "priority"),
            Type = Plan.Enum<Quest.TypeEnum>(r, "questType"),
        };
        var scripts = Plan.Arr(r, "scripts");
        var fragments = Plan.Arr(r, "fragments");
        if (scripts.Count > 0 || fragments.Count > 0)
        {
            var vmad = new QuestAdapter();
            foreach (var s in scripts) vmad.Scripts.Add(WriteScript(s!.AsObject()));
            var fragScript = Plan.Str(r, "fragmentScript");
            if (fragments.Count > 0)
            {
                vmad.Script = new ScriptEntry { Name = fragScript! };
                foreach (var fn in fragments)
                {
                    var f = fn!.AsObject();
                    // Same field values as the WP-205 P5 probe, which the game ran (stage 10).
                    vmad.Fragments.Add(new QuestScriptFragment
                    {
                        Stage = (ushort)Plan.Int(f, "stage"),
                        StageIndex = (int)Plan.Int(f, "stageIndex"),
                        Unknown2 = 1,
                        ScriptName = fragScript!,
                        FragmentName = Plan.Str(f, "function")!,
                    });
                }
            }
            q.VirtualMachineAdapter = vmad;
        }
        foreach (var sn in Plan.Arr(r, "stages"))
        {
            var s = sn!.AsObject();
            var stage = new QuestStage { Index = (ushort)Plan.Int(s, "index"), Flags = Plan.Flags<QuestStage.Flag>(s, "flags") };
            foreach (var ln in Plan.Arr(s, "logEntries"))
            {
                var l = ln!.AsObject();
                var entry = new QuestLogEntry { Flags = Plan.Flags<QuestLogEntry.Flag>(l, "flags"), Note = Plan.Str(l, "note") };
                var text = Plan.Str(l, "entry");
                if (text != null) entry.Entry = text;
                stage.LogEntries.Add(entry);
            }
            q.Stages.Add(stage);
        }
        foreach (var on in Plan.Arr(r, "objectives"))
        {
            var o = on!.AsObject();
            q.Objectives.Add(new QuestObjective
            {
                Index = (ushort)Plan.Int(o, "index"),
                Flags = Plan.Flags<QuestObjective.Flag>(o, "flags"),
                DisplayText = Plan.Str(o, "text"),
            });
        }
        var aliases = Plan.Arr(r, "aliases");
        if (aliases.Count > 0)
        {
            q.Aliases = new ExtendedList<AQuestAlias>();
            foreach (var an in aliases)
            {
                var a = an!.AsObject();
                var flags = Plan.Flags<AQuestAlias.Flag>(a, "flags");
                var layout = AliasLayout.Parse(Plan.Str(a, "layout"));
                if (Plan.Str(a, "type") == "location")
                {
                    var la = new QuestLocationAlias { ID = (uint)Plan.Int(a, "id"), Name = Plan.Str(a, "name")!, Flags = flags };
                    if (layout.Alfg) la.ALFG = 0;
                    var loc = Plan.KeyOrNull(a, "specificLocation");
                    if (loc != null) la.SpecificLocation.SetTo(loc.Value);
                    q.Aliases.Add(la);
                }
                else
                {
                    var ra = new QuestReferenceAlias { ID = (uint)Plan.Int(a, "id"), Name = Plan.Str(a, "name")!, Flags = flags };
                    if (layout.Alfg) ra.ALFG = 0;
                    var ua = Plan.KeyOrNull(a, "uniqueActor");
                    if (ua != null) ra.UniqueActor.SetTo(ua.Value);
                    var fr = Plan.KeyOrNull(a, "forcedReference");
                    if (fr != null) ra.ForcedReference.SetTo(fr.Value);
                    if (layout.Vtck) ra.VoiceTypes.SetTo(FormKey.Null);
                    q.Aliases.Add(ra);
                }
            }
        }
        return q;
    }

    // WP-201: a timer scene shaped as vanilla scenes are (b22: every vanilla timer action holds ALID and FNAM, every
    // vanilla phase WNAM, and no vanilla scene is without actors). Flags (FNAM); the phases (HNAM NAM0 NEXT NEXT WNAM
    // HNAM); the actors (ALID = a quest alias ID, LNAM flags, DNAM behaviour flags); each action (ANAM type 2 = Timer,
    // NAM0, ALID = a scene actor's alias, INAM, FNAM, SNAM/ENAM phases, SNAM/TNAM max/min seconds, closing ANAM);
    // PNAM = the owning quest and INAM = the last action index. No dialogue, packages, conditions or fragments. bor
    // compares the bytes with the vanilla scenes that hold a timer action (tools/gates/wp-201/scene-layout.mjs).
    static Scene WriteScene(JsonObject r, FormKey fk, string? edid)
    {
        // Mutagen 0.54.4 leaves the lists of a new Scene null (as TerminalMenu's, handbook) and they are init-only:
        // create them in the initializer.
        var sc = new Scene(fk, Release)
        {
            EditorID = edid,
            Flags = Plan.Flags<Scene.Flag>(r, "flags"),
            Phases = new ExtendedList<ScenePhase>(),
            Actors = new ExtendedList<SceneActor>(),
            Actions = new ExtendedList<ASceneAction>(),
        };
        sc.Quest.SetTo(Plan.Key(r, "quest"));
        foreach (var pn in Plan.Arr(r, "phases"))
        {
            var p = pn!.AsObject();
            sc.Phases.Add(new ScenePhase { Name = Plan.Str(p, "name"), EditorWidth = (uint)Plan.Int(p, "editorWidth") });
        }
        foreach (var an in Plan.Arr(r, "actors"))
        {
            var a = an!.AsObject();
            sc.Actors.Add(new SceneActor
            {
                ID = (uint)Plan.Int(a, "alias"),
                Flags = Plan.Flags<SceneActor.Flag>(a, "flags"),
                BehaviorFlags = Plan.Flags<SceneActor.BehaviorFlag>(a, "behaviorFlags"),
            });
        }
        foreach (var an in Plan.Arr(r, "actions"))
        {
            var a = an!.AsObject();
            if (Plan.Str(a, "type") != "timer") throw new InvalidDataException($"E_UNSUPPORTED: scene {edid} action type {Plan.Str(a, "type")}");
            sc.Actions.Add(new TimerSceneAction
            {
                Name = Plan.Str(a, "name") ?? "",
                AliasID = (int)Plan.Int(a, "alias"),
                Index = (uint)Plan.Int(a, "index"),
                Flags = Plan.Flags<ASceneAction.Flag>(a, "flags"),
                StartPhase = (uint)Plan.Int(a, "startPhase"),
                EndPhase = (uint)Plan.Int(a, "endPhase"),
                MinSeconds = (float)Plan.Num(a, "minSeconds"),
                MaxSeconds = (float)Plan.Num(a, "maxSeconds"),
            });
        }
        sc.LastActionIndex = (uint)Plan.Int(r, "lastActionIndex");
        return sc;
    }

    static DialogTopic WriteTopic(JsonObject r, FormKey fk, string? edid)
    {
        var t = new DialogTopic(fk, Release)
        {
            EditorID = edid,
            Priority = (float)Plan.Num(r, "priority"),
            Category = Plan.Enum<DialogTopic.CategoryEnum>(r, "category"),
            Subtype = Plan.Enum<DialogTopic.SubtypeEnum>(r, "subtype"),
            SubtypeName = Plan.Enum<DialogTopic.SubtypeNameEnum>(r, "subtypeName"),
            TopicFlags = Plan.Flags<DialogTopic.TopicFlag>(r, "flags"),
        };
        var name = Plan.Str(r, "name");
        if (name != null) t.Name = name;
        t.Quest.SetTo(Plan.Key(r, "quest"));
        return t;
    }

    static DialogResponses WriteInfo(JsonObject r, FormKey fk, string? edid)
    {
        var info = new DialogResponses(fk, Release) { EditorID = edid };
        var prompt = Plan.Str(r, "prompt");
        if (prompt != null) info.Prompt = prompt;
        var speaker = Plan.KeyOrNull(r, "speaker");
        if (speaker != null) info.Speaker.SetTo(speaker.Value);
        foreach (var ln in Plan.Arr(r, "responses"))
        {
            var l = ln!.AsObject();
            var resp = new DialogResponse
            {
                WEMFile = (uint)Plan.Int(l, "wemFile"),
                ResponseText = Plan.Str(l, "text") ?? "",
                ScriptNotes = Plan.Str(l, "scriptNotes") ?? "",
            };
            var emotion = Plan.KeyOrNull(l, "emotion");
            if (emotion != null) resp.Emotion.SetTo(emotion.Value);
            info.Responses.Add(resp);
        }
        foreach (var cn in Plan.Arr(r, "conditions")) info.Conditions.Add(Conditions.Write(cn!.AsObject()));
        if (r["setParentQuestStage"] is JsonObject sp)
            info.SetParentQuestStage = new DialogSetParentQuestStage { OnBegin = (short)Plan.Int(sp, "onBegin"), OnEnd = (short)Plan.Int(sp, "onEnd") };
        return info;
    }

    static Npc WriteNpc(StarfieldMod mod, JsonObject r, FormKey fk, string? edid, Func<FormKey, INpcGetter?>? copySource)
    {
        Npc npc;
        var copyFrom = Plan.KeyOrNull(r, "copyFrom");
        if (copyFrom != null)
        {
            var src = copySource?.Invoke(copyFrom.Value)
                ?? throw new InvalidDataException($"E_NO_DATA: {edid} copies {copyFrom}; give --data <game Data folder> (bor) to copy a vanilla NPC");
            npc = mod.Npcs.DuplicateInAsNewRecord(src, edid, fk);
        }
        else
        {
            npc = new Npc(fk, Release) { EditorID = edid };
            mod.Npcs.Add(npc);
        }
        // For a copied NPC a null plan field keeps the source's value (planner rule).
        var name = Plan.Str(r, "name");
        if (name != null) npc.Name = name;
        var shortName = Plan.Str(r, "shortName");
        if (shortName != null) npc.ShortName = shortName;
        var race = Plan.KeyOrNull(r, "race");
        if (race != null) npc.Race.SetTo(race.Value);
        var template = Plan.KeyOrNull(r, "template");
        if (template != null)
        {
            npc.DefaultTemplate.SetTo(template.Value);
            npc.UseTemplateActors = Plan.Flags<Npc.TemplateActorType>(r, "useTemplateActors");
        }
        if (r["flags"] is JsonArray) npc.Flags = Plan.Flags<Npc.Flag>(r, "flags");
        if (r["factions"] is JsonArray facs)
        {
            npc.Factions.Clear();
            foreach (var fn in facs)
            {
                var f = fn!.AsObject();
                var rp = new RankPlacement { Rank = (sbyte)Plan.Int(f, "rank") };
                rp.Faction.SetTo(Plan.Key(f, "faction"));
                npc.Factions.Add(rp);
            }
        }
        if (r["keywords"] is JsonArray kws)
        {
            npc.Keywords = kws.Count == 0 ? null : new ExtendedList<IFormLinkGetter<IKeywordGetter>>();
            foreach (var k in kws) npc.Keywords!.Add(new FormLink<IKeywordGetter>(FormKey.Factory(k!.GetValue<string>())));
        }
        var voice = Plan.KeyOrNull(r, "voice");
        if (voice != null) npc.Voice.SetTo(voice.Value);
        return npc;
    }

    static TerminalMenu WriteTerminalMenu(JsonObject r, FormKey fk, string? edid)
    {
        var tm = new TerminalMenu(fk, Release)
        {
            EditorID = edid,
            Style = Plan.Enum<TerminalMenu.StyleOption>(r, "style"),
            ShowBodyText = Plan.Enum<TerminalMenu.ShowBodyTextOption>(r, "showBodyText"),
            MenuButtonStyle = Plan.Flags<TerminalMenu.MenuButtonStyleOption>(r, "buttonStyle"),
        };
        var name = Plan.Str(r, "name");
        if (name != null) tm.Name = name;
        // Mutagen 0.54.4 leaves BodyTexts and MenuItems null on a new TerminalMenu (bor, leaf 141.5): create on first use
        // A body text is a string, or {text, template: true} for a template body text (TPLT; WP-011), which the game
        // shows only when a script adds it with AddDynamicBodyTextItem.
        foreach (var b in Plan.Arr(r, "bodyTexts"))
        {
            var bt = b is JsonObject bo
                ? new TerminalMenuBodyText { Text = Plan.Str(bo, "text") ?? "", UseTemplatedText = Plan.Bool(bo, "template") ? true : null }
                : new TerminalMenuBodyText { Text = b!.GetValue<string>() };
            (tm.BodyTexts ??= new ExtendedList<TerminalMenuBodyText>()).Add(bt);
        }
        foreach (var itn in Plan.Arr(r, "items"))
        {
            var it = itn!.AsObject();
            ATerminalMenuItemTarget target;
            switch (Plan.Str(it, "action"))
            {
                case "displayText": target = new TerminalMenuItemDisplayText { DisplayText = Plan.Str(it, "displayText") }; break;
                case "submenu":
                    var sm = new TerminalMenuItemSubmenu();
                    sm.Submenu.SetTo(Plan.Key(it, "submenu"));
                    target = sm;
                    break;
                case "returnToPrevious": target = new TerminalMenuItemReturnToPrevious(); break;
                case "returnToDesktop": target = new TerminalMenuItemReturnToDesktop(); break;
                case "forceRedraw": target = new TerminalMenuItemForceRedraw(); break;
                case var a: throw new InvalidDataException($"E_ENUM: terminal item action {a}");
            }
            var item = new TerminalMenuItem
            {
                ID = (ushort)Plan.Int(it, "id"),
                Text = Plan.Str(it, "text") ?? "",
                Flags = Plan.Flags<TerminalMenuItem.Flag>(it, "flags"),
                Target = target,
            };
            var shortText = Plan.Str(it, "shortText");
            if (shortText != null) item.ShortText = shortText;
            (tm.MenuItems ??= new ExtendedList<TerminalMenuItem>()).Add(item);
        }
        return tm;
    }

    static Terminal WriteTerminal(StarfieldMod mod, JsonObject r, FormKey fk, string? edid, Func<FormKey, ITerminalGetter?>? source)
    {
        Terminal t;
        var copyFrom = Plan.KeyOrNull(r, "copyFrom");
        if (copyFrom != null)
        {
            // WP-006: a vanilla terminal base gives the model, sounds and keywords; its own scripts are dropped.
            var src = source?.Invoke(copyFrom.Value)
                ?? throw new InvalidDataException($"E_NO_DATA: {edid} copies {copyFrom}; give --data <game Data folder> (bor) to copy a vanilla terminal");
            t = mod.Terminals.DuplicateInAsNewRecord(src, edid, fk);
            CellWriter.DropScripts(t);
        }
        else
        {
            t = new Terminal(fk, Release) { EditorID = edid };
            mod.Terminals.Add(t);
        }
        var name = Plan.Str(r, "name");
        if (name != null) t.Name = name;
        t.Menu.SetTo(Plan.Key(r, "menu"));
        return t;
    }

    // WP-011: an item is always a copy of a vanilla item (copyFrom; needs --data on bor). The copy keeps the source's
    // model, data, effects and keywords; it gets our EditorID and name, and the source's own scripts are dropped.
    static void WriteWeapon(StarfieldMod mod, JsonObject r, FormKey fk, string? edid, Func<FormKey, IWeaponGetter?>? source)
    {
        var copyFrom = Plan.KeyOrNull(r, "copyFrom") ?? throw new InvalidDataException($"E_REQUIRED: {edid} needs copyFrom (a vanilla weapon)");
        var src = source?.Invoke(copyFrom)
            ?? throw new InvalidDataException($"E_NO_DATA: {edid} copies {copyFrom}; give --data <game Data folder> (bor) to copy a vanilla weapon");
        var w = mod.Weapons.DuplicateInAsNewRecord(src, edid, fk);
        CellWriter.DropScripts(w);
        w.Name = Plan.Str(r, "name") ?? throw new InvalidDataException($"E_REQUIRED: {edid} needs a name");
    }

    static void WriteIngestible(StarfieldMod mod, JsonObject r, FormKey fk, string? edid, Func<FormKey, IIngestibleGetter?>? source)
    {
        var copyFrom = Plan.KeyOrNull(r, "copyFrom") ?? throw new InvalidDataException($"E_REQUIRED: {edid} needs copyFrom (a vanilla aid item)");
        var src = source?.Invoke(copyFrom)
            ?? throw new InvalidDataException($"E_NO_DATA: {edid} copies {copyFrom}; give --data <game Data folder> (bor) to copy a vanilla aid item");
        var a = mod.Ingestibles.DuplicateInAsNewRecord(src, edid, fk);
        CellWriter.DropScripts(a);
        a.Name = Plan.Str(r, "name") ?? throw new InvalidDataException($"E_REQUIRED: {edid} needs a name");
    }

    // WP-044: a plain leveled NPC list. Entry level/count/chance-none as planned; no conditions, global or filters.
    static LeveledNpc WriteLeveledNpc(JsonObject r, FormKey fk, string? edid)
    {
        var l = new LeveledNpc(fk, Release)
        {
            EditorID = edid,
            ChanceNone = (float)Plan.Num(r, "chanceNone"),
            MaxCount = (byte)Plan.Int(r, "maxCount"),
            Flags = Plan.Flags<LeveledNpc.Flag>(r, "flags"),
        };
        foreach (var en in Plan.Arr(r, "entries"))
        {
            var e = en!.AsObject();
            var entry = new LeveledNpcEntry
            {
                Level = (short)Plan.Int(e, "level"),
                Count = (short)Plan.Int(e, "count"),
                ChanceNone = new Percent(Plan.Int(e, "chanceNone") / 100.0),
            };
            entry.Reference.SetTo(Plan.Key(e, "reference"));
            (l.Entries ??= new ExtendedList<LeveledNpcEntry>()).Add(entry); // null on a new LeveledNpc (Mutagen 0.54.4)
        }
        return l;
    }

    // WP-044: an outfit of vanilla apparel or leveled item lists (FormKeys only; the planner refuses own EditorIDs).
    static Outfit WriteOutfit(JsonObject r, FormKey fk, string? edid)
    {
        var o = new Outfit(fk, Release) { EditorID = edid };
        foreach (var it in Plan.Arr(r, "items"))
            (o.Items ??= new ExtendedList<IFormLinkGetter<IOutfitTargetGetter>>()).Add(new FormLink<IOutfitTargetGetter>(FormKey.Factory(it!.GetValue<string>())));
        return o;
    }

    // WP-012: a custom actor value, new or duplicated from a vanilla AVIF (copyFrom; its scripts are dropped).
    static void WriteActorValue(StarfieldMod mod, JsonObject r, FormKey fk, string? edid, Func<FormKey, IActorValueInformationGetter?>? source)
    {
        ActorValueInformation av;
        var copyFrom = Plan.KeyOrNull(r, "copyFrom");
        if (copyFrom != null)
        {
            var src = source?.Invoke(copyFrom.Value)
                ?? throw new InvalidDataException($"E_NO_DATA: {edid} copies {copyFrom}; give --data <game Data folder> (bor) to copy a vanilla actor value");
            av = mod.ActorValueInformation.DuplicateInAsNewRecord(src, edid, fk);
            CellWriter.DropScripts(av);
        }
        else
        {
            av = new ActorValueInformation(fk, Release) { EditorID = edid };
            mod.ActorValueInformation.Add(av);
        }
        var name = Plan.Str(r, "name");
        if (name != null) av.Name = name;
    }

    // WP-012: a slate or book duplicated from a vanilla one (copyFrom gives the model); name and text as planned.
    static void WriteBook(StarfieldMod mod, JsonObject r, FormKey fk, string? edid, Func<FormKey, IBookGetter?>? source)
    {
        var copyFrom = Plan.KeyOrNull(r, "copyFrom") ?? throw new InvalidDataException($"E_REQUIRED: {edid} needs copyFrom");
        var src = source?.Invoke(copyFrom)
            ?? throw new InvalidDataException($"E_NO_DATA: {edid} copies {copyFrom}; give --data <game Data folder> (bor) to copy a vanilla book");
        var b = mod.Books.DuplicateInAsNewRecord(src, edid, fk);
        CellWriter.DropScripts(b);
        var name = Plan.Str(r, "name");
        if (name != null) b.Name = name;
        var text = Plan.Str(r, "text");
        if (text != null) b.Text = text;
    }

    // ------------------------------------------------------------ cells and placed references (WP-006)

    /// <summary>"navmesh" (planner-only) is honoured by CellWriter.ImportNavmeshes after Build, from a CK-saved copy.</summary>
    public static bool WantsNavmesh(JsonObject r) => Plan.Bool(r, "navmesh");

    static Cell WriteCell(JsonObject r, FormKey fk, string? edid)
    {
        var c = new Cell(fk, Release) { EditorID = edid, Flags = Cell.Flag.IsInteriorCell };
        var name = Plan.Str(r, "name");
        if (name != null) c.Name = name;
        var lt = Plan.KeyOrNull(r, "lightingTemplate");
        if (lt != null) Reflect.SetLink(c, "LightingTemplate", lt.Value);
        return c;
    }

    static PlacedObject WritePlaced(JsonObject r, FormKey fk, string? edid)
    {
        var p = new PlacedObject(fk, Release) { EditorID = edid };
        p.Base.SetTo(Plan.Key(r, "base"));
        var pos = Vec(r, "position");
        var rot = Vec(r, "rotation"); // degrees in the plan, radians in the record
        p.Position = new P3Float(pos[0], pos[1], pos[2]);
        p.Rotation = new P3Float(CellWriter.Rad(rot[0]), CellWriter.Rad(rot[1]), CellWriter.Rad(rot[2]));
        var scale = Plan.HasValue(r, "scale") ? (float)Plan.Num(r, "scale") : 1f;
        if (Math.Abs(scale - 1f) > 1e-6) Reflect.SetValue(p, "Scale", scale);
        foreach (var f in Plan.Arr(r, "flags"))
        {
            switch (f!.GetValue<string>())
            {
                case "Persistent": p.MajorRecordFlagsRaw |= CellWriter.FlagPersistent; break;
                case "InitiallyDisabled": p.MajorRecordFlagsRaw |= CellWriter.FlagInitiallyDisabled; break;
                case var x: throw new InvalidDataException($"E_ENUM: placed reference flag {x}");
            }
        }
        return p;
    }

    // WP-012: a placed actor (ACHR) in one of our cells, e.g. a parked hunter in the holding cell.
    static PlacedNpc WritePlacedNpc(JsonObject r, FormKey fk, string? edid)
    {
        var p = new PlacedNpc(fk, Release) { EditorID = edid };
        p.Base.SetTo(Plan.Key(r, "base"));
        var pos = Vec(r, "position");
        var rot = Vec(r, "rotation");
        p.Position = new P3Float(pos[0], pos[1], pos[2]);
        p.Rotation = new P3Float(CellWriter.Rad(rot[0]), CellWriter.Rad(rot[1]), CellWriter.Rad(rot[2]));
        var scale = Plan.HasValue(r, "scale") ? (float)Plan.Num(r, "scale") : 1f;
        if (Math.Abs(scale - 1f) > 1e-6) p.Scale = scale;
        foreach (var f in Plan.Arr(r, "flags"))
        {
            switch (f!.GetValue<string>())
            {
                case "Persistent": p.MajorRecordFlagsRaw |= CellWriter.FlagPersistent; break;
                case "InitiallyDisabled": p.MajorRecordFlagsRaw |= CellWriter.FlagInitiallyDisabled; break;
                case var x: throw new InvalidDataException($"E_ENUM: placed reference flag {x}");
            }
        }
        return p;
    }

    static float[] Vec(JsonObject r, string k)
    {
        var a = Plan.Arr(r, k);
        if (a.Count != 3) throw new InvalidDataException($"E_REQUIRED: {k} needs three numbers");
        return a.Select(v => (float)v!.GetValue<double>()).ToArray();
    }
}
