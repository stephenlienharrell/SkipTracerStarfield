# tools/records: records as code (WP-141 leaf 141.3)

The generator writes Skip Tracer's plugin records from text specs instead of the Creation Kit. It grew out of the
WP-205 P5 probe (`tools/pc/probe/mutagen/`), where Mutagen.Bethesda.Starfield 0.54.4 wrote a quest with a script,
a property and a stage fragment, a dialogue topic and INFO, a message, a terminal and an NPC; Spriggit 0.41.0
round-tripped the file byte for byte; SF1Edit read it back; and the game ran it (`tests/gates/WP-205/evidence/P5/`).

```
specs (YAML/JSON, plugin/records/)        python sktr_records.py plan
  -> plan.json + formids.lock.json        (validated, deterministic, FormIDs locked)
  -> SkipTracer.esp                       C# SkTrRecords write (Mutagen)          authoring mode B work file
  -> dump.json -> verify                  C# SkTrRecords dump + the diff check    every planned field read back
  -> SkipTracer.esm                       C# SkTrRecords esm (Mutagen re-encode)  the medium master that ships:
                                          flags 0x401, own FormIDs FD01xxxx         (docs/parts/FID/research.md)
  -> check_reencode, dump, verify         only flags and own FormIDs changed; the .esm reads back equal to the plan
  -> header check                         masters only Starfield.esm, SFBGS003.esm
  -> fragments (.psc)                     stage fragments, one call each           then PapyrusCompiler
  -> Spriggit round trip + diff           plugin/SkipTracer/ review text
```

`python tools/records/sktr_records.py build` runs the whole chain. Each step also runs on its own (see the module
docstring of `sktr_records.py`).

## Setup

- Python 3.12+ with `pip install -r tools/records/requirements.txt` (PyYAML 6.0.3). On bor use the repo venv.
- .NET 10 SDK for the C# half (`global.json` pins 10.0.100, roll forward within 10.0). The generator finds it from
  `SKTR_DOTNET`, the config's `bor.dotnetRoot`, or `PATH`. The first build restores Mutagen.Bethesda.Starfield
  0.54.4 from NuGet (exact pins: `[x.y.z]`).
- Game data is optional: without it the master styles come from the config (Starfield.esm full, SFBGS003.esm
  medium). It is needed only to copy a vanilla NPC (`copyFrom`). The default path is the config's `bor.gameData`;
  `--data none` turns it off.
- Spriggit.CLI 0.41.0 with the `Spriggit.Yaml.Starfield` 0.41.0 package for the export step (`bor.spriggitCli`).

`records.config.json` holds the plugin names, the spec folder (`plugin/records/`), the lock file, the allowed
masters and their styles, the FormID range of a medium master (`000800`-`00FFFF`), and the pinned versions.

## Specs

Every `*.yaml`, `*.yml` and `*.json` file under the spec folder (recursive, sorted by path) holds
`records: [...]`. A file may also declare `masters: [...]`: allowed masters the plugin lists even when no record
refers to them; the plan's masters are these plus the ones records use, in the config's order (WP-004:
`plugin/records/plugin.yaml` declares Starfield.esm and SFBGS003.esm, so SkipTracer.esm always lists exactly both,
MASTER-PLAN section 2.3; the C# writer passes them to Mutagen's `WithExtraIncludedMasters`). A record names its `kind` and `editorId` (`SkTr_` prefix, letters, digits, `_`). References to
our own records use EditorIDs; references to vanilla records use the plugin-local ID and the plugin name, for
example `2BBC09:Starfield.esm` or `052D:SFBGS003.esm` (never a load-order `FD...` ID). `tools/records/examples/`
has one of everything. Unknown fields are errors, so a typo never silently drops data.

| Kind | Fields (all optional unless marked) |
|---|---|
| `Global` | `value` (number), `constant` |
| `Keyword` | `name`, `keywordType` (Keyword.TypeEnum, default None), `notes` |
| `Faction` | `name`, `flags`, `relations` [{`target`*, `reaction`, `modifier`}], `ranks` [{`number`, `male`, `female`}] |
| `Message` | `text`*, `name` (title), `flags` (`MessageBox` needed with `buttons`), `ownerQuest`, `displayTime`, `buttons` |
| `Quest` | `name`, `flags`, `priority`, `questType`, `scripts` [{`name`*, `properties` [{`name`*, `type`* object/alias/int/float/bool/string or struct[] (WP-012: `value` a list of 1-128 structs, each a list of {`name`, `type` scalar, `value`} members), `value`}]}], `fragmentCastTo`, `stages` [{`index`*, `flags`, `log`, `note`, `completeQuest`, `failQuest`, `fragment` (one call, e.g. `OnStage10()`)}], `objectives` [{`index`*, `text`*, `flags`}], `aliases`, `topics` |
| `Scene` | WP-201, only with `"allowSceneProbe": true` in the config (the dev-only test plugin `tests/gates/WP-201/bor/proto`): in a quest's `scenes`: `editorId`*, `flags` (Scene.Flag), `actors`* [{`alias`* (name of an alias of the quest), `flags` (SceneActor.Flag), `behaviorFlags` (SceneActor.BehaviorFlag)}], `phases`* [{`name`*, `editorWidth` (WNAM, default 350)}], `actions`* [{`type`* `timer`, `index`*, `name`, `alias`* (a scene actor's alias name), `flags` (ASceneAction.Flag; FNAM always written), `startPhase`, `endPhase`, `minSeconds`, `maxSeconds`}]: the vanilla shape b22 measured (no vanilla scene is without actors; vanilla timer actions hold ALID and FNAM, phases WNAM); no dialogue, packages, conditions or fragments. A script property may name the scene by EditorID |
| `QuestReferenceAlias` | in `aliases`: `id`*, `name`*, `flags`, `uniqueActor`, `forcedReference` (a vanilla placed ref by FormKey, or our PlacedObject/PlacedNpc by EditorID, WP-012); `layoutProbe` (WP-206 test plugins only, below) |
| `QuestLocationAlias` | in `aliases` with `type: location`: `id`*, `name`*, `flags`, `specificLocation`; `layoutProbe` (as above) |
| `DialogTopic` | in a quest's `topics`: `editorId`*, `name`, `priority` (50), `category` (Misc), `subtype` (Custom), `subtypeName` (Custom), `flags`, `responses` |
| `DialogResponses` | in a topic's `responses` (one INFO each): `editorId`*, `lines`* [text, or {`text`*, `wemFile`, `emotion`, `scriptNotes`}], `prompt`, `speaker`, `conditions`, `setStageOnBegin`, `setStageOnEnd` |
| `Npc` | `name`, `shortName`, `flags`, `factions` [{`faction`*, `rank`}], `keywords`, `voice`, and either `template`* (an NPC or a `LeveledNpc`, ours or vanilla) + `race`* (+ `useTemplateActors`, default all) or `copyFrom`* (needs game data; null fields keep the source's values) |
| `TerminalMenu` | `name`, `style`, `showBodyText`, `buttonStyle`, `bodyTexts` [text, or {`text`*, `template` (true: a template body text that `AddDynamicBodyTextItem` fills, the 1-byte TPLT subrecord; WP-011)}], `items` [{`id`, `text`*, `shortText`, `flags` (`TemplateItem`: a template for `AddDynamicMenuItem`), `action` displayText/submenu/returnToPrevious/returnToDesktop/forceRedraw, `displayText`, `submenu`}] |
| `Weapon`, `Ingestible` | a copy of one vanilla item (WP-011): `name`*, `copyFrom`* (`XXXXXX:Starfield.esm` of that kind; needs game data); the copy keeps the source's model, data and effects, drops its scripts and gets our name; `notes`. Scripts, keywords, effects, value and weight are refused (E_UNSUPPORTED) |
| `Terminal` | `name`, `menu`*, `copyFrom` (a vanilla terminal `XXXXXX:Starfield.esm`: keeps its model, sounds and keywords; needs game data) |
| `LeveledNpc` | `entries`* [{`reference`* (our `Npc`/`LeveledNpc` by EditorID or a vanilla NPC or list by FormKey), `level` (1), `count` (1), `chanceNone` (0-100, 0)}], `chanceNone` (0-100, 0.0), `maxCount` (0), `flags` (LeveledNpc.Flag) (WP-044) |
| `Outfit` | `items`* [vanilla ARMO or LVLI FormKeys; the generator writes no armour or leveled item records, so an EditorID is refused] (WP-044) |
| `Cell` | one of our own interior cells (WP-006): `name`, `lightingTemplate`, `navmesh` (true: the build carries a CK navmesh, see FormIDs), `refs` [PlacedObject, PlacedNpc] |
| `PlacedObject` | only in a cell's `refs`: `editorId`*, `base`* (a vanilla base by FormKey or our Terminal or Book), `position` [x, y, z], `rotation` [degrees], `scale` (0.01-10), `persistent`, `initiallyDisabled` |
| `PlacedNpc` | only in a cell's `refs`, with `kind: PlacedNpc` (an ACHR, WP-012: parked hunters in the holding cell): the PlacedObject keys, `base`* our `Npc` or a vanilla NPC by FormKey |
| `ActorValue` | `name`, `copyFrom` (a vanilla AVIF by FormKey: keeps its data, drops its scripts; needs game data) (WP-012) |
| `Book` | `name`, `text`* (slate body; alias and token tags pass through), `copyFrom`* (a vanilla BOOK by FormKey: keeps its model and data, drops its scripts; needs game data) (WP-012) |
| `Copy` | (WP-017; refused unless the config sets `"allowCopy": true`, which only the WP-017 prototype configs do) a new record duplicated from a vanilla one (needs `--data` on bor): `recordType`* (`Keyword`, `MiscItem`, `Activator`, `Container`, `Quest`, `StoryManagerQuestNode`), `copyFrom`* (a vanilla FormKey, or {`record`: a vanilla quest, `property`: a script property name} for the object that property points at), `name`, `dropScripts` (MiscItem/Activator/Container), and for a quest node `parent`* (a vanilla branch), `previousSibling`* (the branch's last child, vanilla or our own node copy), `quests`* (our quests only), `eventKeyword` (our keyword replaces every GetEventData(GetIsID) keyword of the copied conditions). The writer drops a copied quest's nested topics, branches and scenes, points the copy's links to its own source at the copy, and refuses any record of another plugin in the build (E_OVERRIDE) |

**Alias layout (WP-206).** Every alias is written in the vanilla Starfield layout: `ALST`/`ALLS`, `ALID`, `FNAM`,
`ALFG` (Orbit Altitude Mult, 0.0) right after `FNAM`, the fill subrecords, and for a reference alias `VTCK` (Voice
Types, NULL) just before `ALED`; `ANAM` (next alias ID = largest ID + 1) comes before the first alias. Every vanilla
alias read has both (`docs/parts/WP-206/bor-run.md`, background); Mutagen 0.54.4 writes `ALFG` and `VTCK` only when they are set,
and without them (WP-021 b12) the game resolved a 2-alias quest wrongly (`GetAlias(0)` gave the alias with ID 1,
`GetAlias(1)` None). The plan records each alias's `layout` (`vanilla`) and the dump reads it back from the bytes, so
the diff check catches a layout regression. `layoutProbe: b12 | noVtck | noAlfg` rebuilds a broken layout for the
WP-206 in-game test; the planner refuses it unless the config sets `"allowAliasLayoutProbe": true` (only
`tests/gates/WP-206/bor/proto/records.config.json` does). Byte-level check of any built plugin:
`node tools/gates/wp-206/qust-alias-layout.mjs --plugin <file> --check`.

**Alias script properties and vanilla scripts (WP-018).** A script property of `type: alias` names a quest alias:
`value: {quest: <our Quest EditorID>, alias: <alias id>}` (the alias must exist on that quest, else E_ALIAS_ID). It is
written as an object property carrying the quest and the alias ID (VMAD object format 2: unused, alias, FormID); every
`object` property carries alias -1, and the dump reads both back, so the diff check sees a lost alias ID. This is how a
script's `ReferenceAlias`/`LocationAlias` properties are filled (for example the `Const ReferenceAlias` properties of
`SFBGS003_SQ_Bounty_QuestScript`). A script name must start with our prefix, unless the config lists it in
`vanillaScripts`: then that vanilla script is attached to our own record (a reused script, not an override). The real
config lists none; only the WP-018 test plugin's config (`tests/gates/WP-018/bor/proto/records.config.json`) lists
`SFBGS003_SQ_Bounty_QuestScript`. Byte-level read of every script property of a built plugin against its plan:
`node tools/gates/wp-018/check-plugin.mjs --plugin <file>` (the WP-018 test plugin's plan).

**Vanilla scripts (WP-017).** The same `vanillaScripts` list (above) also admits
`SFBGS003:SFBGS003_WantedPosterQuestScript` (the Trackers' additive poster hook) on a quest of ours in the WP-017
prototype configs. Copies of vanilla records keep their source's scripts unless `dropScripts` is set.

Enum and flag names are Mutagen's (`schema/enums.json`, extracted from Mutagen 0.54.4 by
`schema/extract_enums.py`). Flags are lists of single-bit names. Conditions (INFO only): `function` one of
GetStage, GetStageDone (+`stage`), GetGlobalValue, GetIsID, GetQuestRunning, GetInFaction, with the matching
`quest` / `global` / `ref` / `faction`, plus `op` (CompareOperator), `value`, `runOn`, `or`.

## FormIDs

`plugin/records/formids.lock.json` maps every EditorID to its local FormID and kind. A new EditorID gets the next
free ID; one that leaves the specs moves to `retired` and its ID is never given to another record; if it comes
back it gets its old ID. A FormID never changes kind. `plan --frozen` (use it in release builds) fails instead
of changing the lock. Commit the lock with the specs: saves, voice files and FaceGen are keyed on FormIDs.

Navmesh (WP-006): the CK generates a cell's navmesh in a GUI step. `next-free --block WP-NNN` prints the block's
next free ID; `build --next-formid <hex>` writes it into the work file header so the records the CK adds get IDs
inside the block. After the CK saved a copy of the work `.esp`, `build --navmesh-from <that copy> --navmesh-block
WP-NNN` carries the NAVM records of the planned cells (`navmesh: true`) into the new build (the writer prints one
`NAVMESH <cell> count=<n> ids=...` line per cell) and records their IDs in the lock under `reserved`, so no record
ever takes them; `--frozen` then needs them already reserved. Only NAVM records of our own cells are carried,
nothing else the CK wrote.

## Rules the validator enforces

`SkTr_` prefix; never the banned word of AGENTS.md (D131); records are always new (no `formKey`/`override`, D26);
masters only Starfield.esm and SFBGS003.esm (D214) with local IDs in range for each master's style; placed
references only inside our own interior Cell specs, never at the top level, in an exterior or in a vanilla cell, and
no doors, teleports, map markers or locations on them (D26); fragments hold one call (B3); message
boxes for player text with buttons (console-safe UI); unknown fields, kinds and enum names are errors.

## Not supported (rejected with E_UNSUPPORTED)

| id | What | Route |
|---|---|---|
| `scenes` | Scenes (SCEN) | first unproven case: WP-201 writes timer scenes for its dev-only test plugin (config `allowSceneProbe`) and its bor session shows whether they play (b22: the timer-only shape without an actor never played; since 2026-12-21 the vanilla shape with an actor); the real config refuses them until then; the CK for anything with actors or dialogue |
| `quest-scenes-field` | `scenes` inside a quest spec | as scenes |
| `dialog-branches` | Dialogue branches (DLBR), player topic trees | the CK until a leaf proves branch + player topic in game |
| `info-fragments` | INFO script fragments (TIF_) and INFO scripts | `setStageOnBegin`/`setStageOnEnd` plus a quest stage fragment; INFO fragments stay in the CK |
| `terminal-scripts` | Scripts and fragments on terminals and terminal menus | later leaf; the CK meanwhile |
| `alias-scripts` | Scripts on quest aliases | later leaf; script on the quest with GetAlias, or the CK |
| `alias-other-kinds` | Collection, external and created-reference alias fills | later leaf or the CK |
| `objective-targets` | Quest objective targets (QSTA) | later leaf; the CK meanwhile |
| `other-conditions` | Condition functions outside the six above | add the function to `Conditions.cs` with a test, or the CK |
| `packages` | AI packages (PACK) | the CK |
| `story-manager` | Story Manager nodes written from scratch (kind `StoryManagerQuestNode`), branch and event nodes | quest nodes as a `Copy` of a vanilla node (WP-017); the rest a later leaf or the CK |
| `leveled-npcs` | Leveled NPC list parts beyond plain entries: entry conditions, a chance-none global, filter keyword chances, an override name, a model (plain lists: kind `LeveledNpc`, WP-044) | later leaf; the CK meanwhile |
| `faction-crime-vendor` | Faction crime values, vendor data, prisons | later leaf; the CK meanwhile |
| `message-button-conditions` | Conditions on message buttons | later leaf; the CK meanwhile |
| `navmesh` | Navmesh generation and finalize | CK GUI in a PC-free block (WP-205 P4: the switches never exit); the build then carries it (`--navmesh-from`, WP-006) |
| `facegen` | Face morphs, FaceGen, head parts | CK bake (WP-205 P4) or a templated NPC that needs no bake |
| `lip-files` | Lip files for INFO lines | CK GUI FaceFX compiler (WP-205 P8 failed) or ship without lips |

Also outside the generator: exterior cells, worldspaces, placed NPCs and placed references outside our own interior
cells (rejected with E_PLACED_REF), list script properties and single (non-array) struct properties (struct arrays
are supported, WP-012), ship records, and anything else not in the table of kinds. A voiced INFO is written (WEM File number)
but its playback from our own voice folder is still to be shown in game (leaf 141.5, WP-023).

## Tests

- Cloud: `python -m unittest discover -s tools/records/tests -t tools/records/tests` (planner, validator, lock,
  convert, header, verify, re-encode check (`test_fid.py`), fragments, Spriggit step with `tests/fake_spriggit.py`, CLI, fixture freshness).
  `tests/make_fixtures.py` regenerates the gate fixtures under `tests/gates/WP-141/records/fixtures/`.
- .NET host: `python tools/records/run_dotnet_tests.py` builds both projects, runs the in-memory Mutagen round-trip
  tests (`SkTrRecords.Tests`: write, read back, dump equals plan; work-file header; byte-identical rewrite;
  `MediumEncodingTests`: the `.esm` has own records FD01xxxx, changes only flags and own FormIDs, reads back equal to
  the plan, and Mutagen still has the medium list the build registers in; a lost VMAD property is caught; fragment shape as in P5; `AliasLayoutTests`: the written bytes hold the vanilla alias layout, the probe layouts lack what they name, the layout reads back equal to the plan; `ScriptAliasPropertyTests`: alias properties carry their alias ID, object properties -1, both read back equal to the plan), and writes
  `tests/gates/WP-141/records/evidence/dotnet-test.json` bound to the C# source hash.
- `ItemTerminalTests` (WP-011): the Weapon and Ingestible copies (our name, no scripts, refused without game data),
  template items and template body texts in the written bytes, and the `vanilla` lookup on a written test master.
- Vanilla lookup (WP-011, read-only): `dotnet run --project tools/records/SkTrRecords -c Release -- vanilla --data
  <game Data> --out <file> [--plugin Starfield.esm] [--max-menus N]` lists the terminal menus that use template items
  or text tags (their texts), the weapons, aid items and terminals by EditorID; prints `VANILLA OK ...`. Its report
  holds game text: keep it out of git (WP-011 keeps it in `E:\SkipTracerDev\scratch\WP011\`).
- Gates: `tests/gates/WP-141/leaf-wp-141.3.md` (scripts in `tools/gates/wp-141/records/`).
