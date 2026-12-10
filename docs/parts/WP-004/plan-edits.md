# WP-004 proposed plan edits (for the orchestrator; plan/ is not edited by builders)

Written by leaf-wp-004.1 (cloud, 2026-12-10). Each proposal names the plan text, the finding and the change.

## PE-1 FormID blocks per work package (MASTER-PLAN §1.1 rule 4, §2.2)

Finding: under records as code every record-adding leaf writes `plugin/records/formids.lock.json`, and the planner
gives a new EditorID the next free FormID. Two leaves built in parallel both take 000800, 000801, ... and their
merge holds one FormID for two EditorIDs (the planner then stops with E_LOCK). Change: either (a) give each WP a
FormID block in the config (e.g. a `blocks` map `WP-005: 000800-0008FF`, planner change in tools/records), or (b)
make the lock an orchestrator-owned file: a leaf's branch carries its specs, and the orchestrator runs
`sktr_records.py plan` once after each merge (FormIDs then change between the leaf's test build and the merge, which
is harmless before saves exist but not after the first hand-off save). (a) is safe at every stage.

## PE-2 §2.2 "Authoring mode" says "No .esp work file and no convert"

Finding: the generator (tools/records, leaf 141.3, `docs/parts/WP-141/records-generator.md` "Mode B kept") writes the
work file `SkipTracer.esp` and converts it to `SkipTracer.esm` by setting the Master and Medium flags; the H2 build on
bor did exactly that. Change: reword §2.2 to "the generator writes `SkipTracer.esp` and the same build converts it to
the medium `SkipTracer.esm` (flags only); no hand convert, no CK save", or change the tool. The WP-004 checks accept
the tool as it is.

## PE-3 Spriggit order normalisation (finding F3) and the WP-004 dump compare

Finding: Spriggit 0.41 writes VMAD properties back sorted by name; the SF1Edit dump indexes properties
(`Property[0000]`), so the record-for-record dump compare of WP-004 (H2 clause) would report the quest changed for any
spec whose properties are not in name order. The proto spec therefore lists them in name order (said in the spec).
Change: have the generator write VMAD properties (and, if wanted, records inside a group) in Spriggit's order, so the
Spriggit round trip is byte-identical again and any real plugin passes the dump compare; until then, add to §2.2:
"spec authors list script properties in name order".

## PE-4 PKIN is not in any F-block

Finding: the WP-004 H2 list names "a PKIN" but no F-block of plan/01 mentions pack-ins (record-list.json marks it
`fBlockGap`). Change: add pack-ins to the F-block that needs them (ship art F-67 or locations F-68, if a pack-in is
planned), or drop PKIN from the WP-004 list.

## PE-5 "the header gate of §2.2 runs in the harvest tool after a CK save"

Finding: with the CK retired for records, the plugin is written by the generator; the header gate now runs in the
build (the convert's header check, then `tools/build/esm-check.mjs --masters Starfield.esm,SFBGS003.esm` and the
SF1Edit `SkTr_HeaderGate.pas` report in the PC session). The harvest patch (`docs/parts/WP-004/sktr_ck_harvest.patch`)
still matters for the CK sessions that remain (navmesh, FaceGen, lips, scenes) and waits for WP-037's owner. Change:
"the header gate runs after every generator build and after every CK session (harvest tool)".

## PE-6 tools\build.ps1 step 1 and the records header check

Finding: build.ps1 step 1 speaks of "the CK-saved SkipTracer.esm against plugin\harvest-manifest.json". WP-004 writes
that manifest entry for the generator-built plugin (`tools/gates/wp-004/record-esm.mjs`), so the build runs unchanged,
but the wording and the WP-007 checks should say "the generator-built SkipTracer.esm". Also `sktr_records.py header`
(esp.check_header) accepts any subset of the allowed masters; the exact-two rule is enforced by esm-check.mjs and the
SF1Edit header gate only. Change (WP-007 / tools/records owner): make the records header check require the plan's
masters exactly.

## PE-7 WP-004 "Runs: C + PC shell"

Finding: the SF1Edit readback (acceptance "SF1Edit shows ...", the dump compare, the Mutagen-756 check) opens SF1Edit
windows, so part of the bor run needs Stephen's "PC free". Change: "Runs: C + PC shell + PC free (SF1Edit window,
about ten minutes)", and list the part B steps of `docs/parts/WP-004/bor-run.md` in the §3.7 batch.

## PE-8 Source-of-truth rule per record type

Finding: the generator writes 10 of the 41 record types the F-blocks need (`tests/gates/WP-004/proto/record-list.json`);
the other 30 (perks, spells, books, weapons, armour, packages, Story Manager nodes, cells, placed refs, ships ...) stay
CK work until the generator learns them. The §2.2 "Spriggit fallback" choice is therefore per type: generator types
have their specs as the source; CK-made types have the binary plugin plus the SF1Edit dump and the one-way Spriggit
export. Change: state this in §2.2 and give each later WP that needs a gap type either a generator leaf (kind + tests
+ a bor round trip) or a CK session in its Runs line.
