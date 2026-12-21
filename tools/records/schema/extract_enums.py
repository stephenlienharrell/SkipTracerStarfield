"""Extract the enum names the generator uses from a Mutagen source checkout.

usage: python extract_enums.py <mutagen-checkout> <tag> > enums.json

The checkout must be at the tag pinned in records.config.json (git clone --depth 1 --branch <tag>
https://github.com/Mutagen-Modding/Mutagen). The output lets the cloud validator check enum names in
record specs without a .NET SDK; the C# writer parses the same names with Enum.Parse at build time.
"""
import json
import re
import sys
from pathlib import Path

# (qualified C# name, file under Mutagen.Bethesda.Starfield/, enum name in that file)
WANTED = [
    ("Quest.Flag", "Records/Major Records/Quest.cs", "Flag"),
    ("Quest.TypeEnum", "Records/Major Records/Quest.cs", "TypeEnum"),
    ("QuestStage.Flag", "Records/Major Records/QuestStage.cs", "Flag"),
    ("QuestLogEntry.Flag", "Records/Major Records/QuestLogEntry.cs", "Flag"),
    ("QuestObjective.Flag", "Records/Major Records/QuestObjective.cs", "Flag"),
    ("AQuestAlias.Flag", "Records/Major Records/AQuestAlias.cs", "Flag"),
    ("Message.Flag", "Records/Major Records/Message.cs", "Flag"),
    ("Faction.FactionFlag", "Records/Major Records/Faction.cs", "FactionFlag"),
    ("CombatReaction", "Enums/CombatReaction.cs", "CombatReaction"),
    ("Keyword.TypeEnum", "Records/Major Records/Keyword.cs", "TypeEnum"),
    ("DialogTopic.TopicFlag", "Records/Major Records/DialogTopic.cs", "TopicFlag"),
    ("DialogTopic.CategoryEnum", "Records/Major Records/DialogTopic.cs", "CategoryEnum"),
    ("DialogTopic.SubtypeEnum", "Records/Major Records/DialogTopic.cs", "SubtypeEnum"),
    ("DialogTopic.SubtypeNameEnum", "Records/Major Records/DialogTopic.cs", "SubtypeNameEnum"),
    ("Npc.Flag", "Records/Major Records/Npc.cs", "Flag"),
    ("Npc.TemplateActorType", "Records/Major Records/Npc.cs", "TemplateActorType"),
    ("TerminalMenu.ShowBodyTextOption", "Records/Major Records/TerminalMenu.cs", "ShowBodyTextOption"),
    ("TerminalMenu.MenuButtonStyleOption", "Records/Major Records/TerminalMenu.cs", "MenuButtonStyleOption"),
    ("TerminalMenu.StyleOption", "Records/Major Records/TerminalMenu.cs", "StyleOption"),
    ("TerminalMenuItem.Flag", "Records/Major Records/TerminalMenuItem.cs", "Flag"),
    ("CompareOperator", "Enums/CompareOperator.cs", "CompareOperator"),
    ("Condition.RunOnType", "Records/Common Subrecords/Condition.cs", "RunOnType"),
    ("LeveledNpc.Flag", "Records/Major Records/LeveledNpc.cs", "Flag"),
    ("Scene.Flag", "Records/Major Records/Scene.cs", "Flag"),
    ("ScenePhase.Flag", "Records/Major Records/ScenePhase.cs", "Flag"),
    ("SceneActor.Flag", "Records/Major Records/SceneActor.cs", "Flag"),
    ("SceneActor.BehaviorFlag", "Records/Major Records/SceneActor.cs", "BehaviorFlag"),
    ("ASceneAction.Flag", "Records/Major Records/ASceneAction.cs", "Flag"),
]


def parse_enum(text: str, name: str):
    m = re.search(r"((?:\[Flags\]\s*)?)public enum " + re.escape(name) + r"\b[^{]*\{(.*?)\}", text, re.S)
    if not m:
        raise SystemExit(f"enum {name} not found")
    flags = bool(m.group(1).strip())
    body = re.sub(r"//[^\n]*", "", m.group(2))
    members = {}
    nxt = 0
    for part in body.split(","):
        part = part.strip()
        if not part:
            continue
        name_, _, expr = part.partition("=")
        expr = expr.strip().replace("_", "")
        value = None
        if expr:
            try:
                value = int(expr, 0)
            except ValueError:
                value = None  # symbolic value (e.g. RecordTypeInts.ACAC): name only
        else:
            value = nxt
        if value is not None:
            nxt = value + 1
        members[name_.strip()] = value
    return flags, members


def main():
    root = Path(sys.argv[1]) / "Mutagen.Bethesda.Starfield"
    tag = sys.argv[2]
    out = {"mutagenVersion": tag, "source": "Mutagen.Bethesda.Starfield at tag " + tag, "enums": {}}
    for qual, rel, name in WANTED:
        flags, members = parse_enum((root / rel).read_text(encoding="utf-8-sig"), name)
        out["enums"][qual] = {"flags": flags, "members": members}
    json.dump(out, sys.stdout, indent=1, sort_keys=False)
    sys.stdout.write("\n")


if __name__ == "__main__":
    main()
