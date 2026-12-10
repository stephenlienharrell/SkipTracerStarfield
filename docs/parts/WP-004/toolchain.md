# WP-004 part of docs/toolchain.md: plugin authoring, Spriggit and record ownership

Written by leaf-wp-004.1 (cloud, 2026-12-10) for the orchestrator to merge into `docs/toolchain.md` (MASTER-PLAN
§1.1 rule 4). Evidence levels: PROVEN (run on bor, evidence path given), READ (read in source or docs), INFERRED.
Items marked "bor fills" are written by leaf-wp-004.2 from its evidence (docs/parts/WP-004/bor-run.md).

## Authoring mode

| Item | Value | Evidence |
|---|---|---|
| Mode | Records as code: `tools/records` (Mutagen.Bethesda.Starfield 0.54.4, .NET SDK 10.0.405 on bor) writes the work file `SkipTracer.esp`, the build sets the Master and Medium header flags to make `SkipTracer.esm` (no other byte changes) | MASTER-PLAN §2.2 default mode; WP-205 P5; `tests/gates/WP-141/evidence/bor-141.5/H2-build.txt` (PROVEN) |
| CK modes A/B | Not used for records: the generator mode replaces them (WP-004 block, 2026-12-10). CK sessions remain only for navmesh, FaceGen, lips, scenes and a final open check | MASTER-PLAN §2.2 |
| Header spec | `plugin/records/plugin.yaml`: masters exactly Starfield.esm, SFBGS003.esm; no record | this leaf; `tools/gates/wp-004/check-empty-spec.mjs` |
| Masters rule | A spec file's top-level `masters:` list is passed to Mutagen's `WithExtraIncludedMasters`, so the plugin lists both masters from the first build, before any record refers to SFBGS003.esm | `tools/records/SkTrRecords/Program.cs` `Io.Write` (READ in Mutagen 0.54.4 source: `BinaryWriteBuilder.WithExtraIncludedMasters`); C# test `DeclaredMastersAreWrittenWithNoRecords` runs on bor (bor-run A1) |
| Source of truth | The specs under `plugin/records/` and `plugin/records/formids.lock.json`. The built `SkipTracer.esm` stays on bor; its SHA-256 is `plugin/SkipTracer.esm.sha256` (bor fills) | MASTER-PLAN §2.1, §2.2 |
| Build input record | `plugin/harvest-manifest.json` `files["SkipTracer.esm"]`, written by `tools/gates/wp-004/record-esm.mjs`, read by `tools\build.ps1` step 1 (`tools/build/verify-inputs.mjs --harvest`) | this leaf |

## Spriggit

| Item | Value | Evidence |
|---|---|---|
| CLI | Spriggit.CLI 0.41.0 (`E:\SkipTracerDev\Tools\Spriggit\Spriggit.CLI.exe`, build 0.41.0+5a68e919) | `tests/gates/WP-141/evidence/bor-141.5/H4-spriggit-log-2.txt` (PROVEN) |
| Package | `Spriggit.Yaml.Starfield` 0.41.0 (`-p Spriggit.Yaml.Starfield -v 0.41.0`, `-d <Stock Game>\Data` for master styles) | same; `tools/records/records.config.json` `spriggit` |
| Chosen version | 0.41.0: the only version run; it passed the record-compare round trip on the generator's plugin (H4 re-run) | same (PROVEN); WP-004's own round trip on the empty plugin and on SkTr_Proto_WP004 is bor-run A4/A6 + X2-X4 |
| Round-trip rule | Records, not bytes: Spriggit 0.41 writes records back sorted by EditorID inside each group and VMAD script properties sorted by name (finding F3), so the rebuilt plugin can differ in bytes; the YAML trees of export 1 and export 2 must be identical and the rebuilt plugin must hold the same records | `tools/records/recordslib/spriggit.py`; F3 in `tests/gates/WP-141/evidence/bor-141.5/RESULTS.md` (PROVEN) |
| Direction | One way for review (plugin to YAML) in the default mode; the specs are the source, so a Spriggit import is never the build path | MASTER-PLAN §2.2 |
| Export folder | `plugin/SkipTracer/` (committed), written by `sktr_records.py spriggit --compare plugin\SkipTracer --update` after a build | `tools/records/records.config.json` `spriggit.exportDir` |

### Spriggit 0.41 folder layout (what `plugin/SkipTracer/` holds)

Seen in the WP-205 P5 export of a Mutagen plugin (`tests/gates/WP-205/evidence/P5/yaml-a/`, PROVEN for the kinds
listed there; the other group folder names follow Mutagen's group property names, INFERRED until a record of that
kind is exported):

```
plugin/SkipTracer/
  spriggit-meta.json                       package, version, release, ModKey
  RecordData.yaml                          the mod header (flags Master + Medium, author, MasterReferences)
  <Group>/<EditorID> - <FormID>_<Plugin>.yaml              a record without child records
        e.g. Messages/, Npcs/, Terminals/, Globals/, Keywords/, Factions/, TerminalMenus/ (last four INFERRED)
  Quests/<EditorID> - <FormID>_<Plugin>/RecordData.yaml    a quest (records with children get a folder)
  Quests/<EditorID> - <FormID>_<Plugin>/DialogTopics/<EditorID> - <FormID>_<Plugin>/RecordData.yaml
  Quests/<...>/DialogTopics/<...>/Responses/<EditorID or nothing> - <FormID>_<Plugin>.yaml   (an INFO)
  Cells/<block>/<sub-block>/GroupRecordData.yaml and Cells/<...>/<EditorID> - <FormID>_<Plugin>/RecordData.yaml
```

`<FormID>` is the six-digit local ID and `<Plugin>` is `SkipTracer.esm`, e.g.
`Quests/SkTr_Core - 000800_SkipTracer.esm/RecordData.yaml`. A record whose EditorID changes moves to a new path.

## Record ownership globs (MASTER-PLAN §1.1 rule 4)

Under records as code a leaf owns **spec files**, not binary records; the Spriggit tree and the SF1Edit dump are
build outputs derived from the specs.

| Path | Owner | Glob a leaf puts in OWNS |
|---|---|---|
| Header spec | WP-004 | `plugin/records/plugin.yaml` |
| Record specs | the WP that creates the records, one file (or folder) per area | `plugin/records/<area>.yaml` or `plugin/records/<area>/**` (e.g. WP-005: `plugin/records/core.yaml`) |
| FormID lock | shared: every plan run that adds an EditorID writes it | `plugin/records/formids.lock.json` is listed by every record-adding leaf, so those leaves never run in parallel without the range rule proposed in `plan-edits.md` PE-1 |
| Spriggit review text | the record's creator, by EditorID prefix | `plugin/SkipTracer/*/<Prefix>* - *_SkipTracer.esm.yaml` and `plugin/SkipTracer/*/<Prefix>* - *_SkipTracer.esm/**` (e.g. `plugin/SkipTracer/*/SkTr_Ledger* - *`); the header files `plugin/SkipTracer/RecordData.yaml` and `spriggit-meta.json` are WP-004's |
| SF1Edit review dump | the record's creator, by EditorID prefix | `plugin/dump/SkipTracer.esm/<SIG>/<Prefix>*.txt` (tools/xedit/split-dump.mjs layout); `plugin/dump/SkipTracer.esm/_header.txt` is WP-004's |
| Plugin hash | whoever builds; written by `record-esm.mjs` | `plugin/SkipTracer.esm.sha256`, `plugin/harvest-manifest.json` |

## SF1Edit (readback)

| Item | Value | Evidence |
|---|---|---|
| Scripts | `tools/xedit/SkTr_DumpRecords.pas` (one SKTR_DUMP v1 stream; alias `SkTr_DumpPlugin.pas`), `tools/xedit/SkTr_HeaderGate.pas` (masters, flags, OWN/OVERRIDES/HITME/OUTOFRANGE, counts per signature) | leaf-prep-b1-tooling (fixtures); first real run is bor-run X1-X4 |
| Runner | `tools\pc\sktr_xedit.ps1 <script> -ProfileName SkTr-dev -Short [-Extra <plugin>] -Out <file>`: opens an SF1Edit window, so it runs only when Stephen says "PC free" | WP-205 P11, MASTER-PLAN §2.2 |
| Known gap | 4.1.5s cannot parse TMLM: the dump writes `BODY = <skipped: ...>` for TMLM; terminal menus are compared through the generator's Mutagen readback (`VERIFY OK`) and the Spriggit YAML instead | MASTER-PLAN §2.11, `tests/gates/WP-004/proto/record-list.json` |

## Round-trip record list

`tests/gates/WP-004/proto/record-list.json`, generated by `tools/gates/wp-004/record-list.mjs` from the plan/01
F-block snapshot: 41 types, 10 written by the generator and put into `SkTr_Proto_WP004`, 30 gaps with their routes,
1 conditional (custom hab, WP-089). Source-of-truth choice: bor fills after X4 and C1 (manual gate leaf-wp-004.2:B17).

## Source of truth per record type (B17, orchestrator review 2026-12-10 21:15Z)

Read: `tests/gates/WP-004/evidence/proto-roundtrip.md` (9 types identical record for record after Spriggit import;
TMLM not compared, SF1Edit 4.1.5s cannot parse it, so it is checked through the Mutagen readback and the Spriggit
YAML), `tests/gates/WP-004/evidence/proto-headergate.txt` (14 own records, 0 overrides, 0 HITME) and
`tests/gates/WP-004/proto/record-list.json` (41 types: 10 written by the generator, 31 gaps with routes).

Choice (MASTER-PLAN §2.2 PE-8 rule):
- The 10 generator types (GLOB, KYWD, FACT, MESG, NPC_ templated, TMLM, TERM, QUST with VMAD/fragment/aliases, DIAL,
  INFO): the specs under `plugin/records/` plus `formids.lock.json` are the source of truth; Spriggit YAML is the
  diff text; the ESM is a build product (hash recorded).
- The 31 gap types: no record of them exists yet. Each later WP that needs one adds a generator leaf, or a CK
  session in a "PC free" window, and until then the hashed plugin plus the SF1Edit dump and the Spriggit export are
  the source for that type (the §2.2 fallback, per type). Spriggit is not the import source for any type.
