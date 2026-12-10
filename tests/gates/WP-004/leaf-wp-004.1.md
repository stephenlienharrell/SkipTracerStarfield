# Gates: leaf-wp-004.1 WP-004 Create the plugin (cloud: generator spec, proto specs, record list, checkers, docs)

OWNS: plugin/records/plugin.yaml, plugin/records/formids.lock.json, tools/records/recordslib/planner.py, tools/records/SkTrRecords/Program.cs, tools/records/SkTrRecords.Tests/RoundTripTests.cs, tools/records/tests/test_planner.py, tools/records/README.md, tools/gates/wp-004/**, tools/xedit/**, tests/gates/WP-004/**, docs/parts/WP-004/**

Scope: everything of WP-004 that the cloud can build and decide: the generator spec of the empty medium-master SkipTracer.esm (plugin/records/plugin.yaml, masters exactly Starfield.esm + SFBGS003.esm, no record, no override) and the generator change that makes a spec-declared master appear in the plugin header (planner + C# Io.Write, WithExtraIncludedMasters); the throwaway round-trip plugin specs SkTr_Proto_WP004 (tests/gates/WP-004/proto/, one record of every kind the generator writes) and its record list generated from the plan/01 F-blocks (gaps recorded, never faked); the SF1Edit dump script and the Node decisions every bor gate uses, each with a positive control; docs/parts/WP-004/toolchain.md, bor-run.md, handbook-notes.md and plan-edits.md. The built plugin, its SF1Edit readback, the Spriggit round trips, the first PC use of unlazy and the carried live-141.5 step 6 are leaf-wp-004.2 (bor). G6 and G7 read the live plan on the project mount, so they re-verify only in the cloud; every other gate reads committed files. Tools/records files in OWNS are WP-141's generator (Done): this leaf changes only the spec-declared masters (planner, Io.Write, one C# test, one README paragraph, four Python tests); leaf-wp-141.3 G10 (dotnet evidence bound to the C# source hash) goes stale until bor re-runs run_dotnet_tests.py (leaf-wp-004.2 B3), and the orchestrator re-verifies leaf-wp-141.3 after that.

WP-004 block (MASTER-PLAN, copied 2026-12-10; snapshot tests/gates/WP-004/snapshots/wp-004-block.md):

> **WP-004 Create the plugin**
> - F/D: F-01 · D26, D85, D214
> - Depends: 002, 003, 141 (added 2026-12-10: the authoring mode follows WP-205's records-as-code result, probe P5) · Runs: C + PC shell (B1; WP-141 retired the CK for this step, WP-141 leaf 141.1 plan edits, 2026-12-10; was: PC-CK)
> - Added 2026-12-10 (WP-141 leaf 141.1 plan edits, 2026-12-10, WP-141 brief §2): the generator mode (WP-205 P5) replaces authoring modes A/B in the CK; its Spriggit round-trip gate was already shown on bor (P5; leaf 141.5 H4 under the record-compare rule). CK-11: no `.esp` convert; the generator writes the `.esm`. The authoring-mode gate above is met by the generator mode.
> - Inputs: §2.2, §2.3, §2.11.
> - Outputs: empty medium-master ESM, Spriggit export committed under `plugin/SkipTracer/` (or, under the §2.2 fallback, the hashed ESM and `plugin/dump/`); `tools/xedit/SkTr_DumpRecords.pas` (read-only text dump, used for diffs under the fallback and for the round-trip compare); a throwaway round-trip plugin `SkTr_Proto_WP004.esm` on bor only; the Spriggit folder layout and the chosen Spriggit version in `docs/parts/WP-004/toolchain.md`, so record ownership globs can be set (§1.1 rule 4); `tools/gates/wp-004/**`, `tests/gates/WP-004/**`.
> - Acceptance: SF1Edit shows medium-master flag, masters exactly Starfield.esm + SFBGS003.esm (D214), zero records overriding masters; Spriggit import of the export reproduces a byte-identical or record-identical plugin (a failure here is a recorded result, not a block: §2.2's default mode applies); on bor, in the recorded shell, the vendored checker lints the WP-003 sample ledger (`LINT OK`) and runs one approved Node gate to `ALL MET` with `--reverify` (first PC use of unlazy).
> - Added 2026-12-09 (pre-build review H2; one gate each): a throwaway plugin holding one record of every type M0-M3 will use (QUST with a scene and aliases, INFO and DIAL, TERM, MESG, GLOB, SPEL and PERK, NPC_ with FaceGen, OMOD, a GBFM ship, a PKIN, a CELL with navmesh, a COBJ, a BlueprintShips record) survives export, import and re-export with the same SF1Edit text dump record for record (runnable: a Node compare of the two dumps, with a positive control where one changed field is flagged); the result picks the source of truth: Spriggit if every type passes, otherwise the §2.2 fallback, recorded in `docs/toolchain.md` with the failing types (manual: the orchestrator reads the compare report).
> - Added 2026-12-09 (final audit P-04, B4, P-06, P-07, RT-29, M24-34; one gate each):
>   - **first gate, authoring mode:** on a throwaway plugin, mode (A) the ESM edited directly with CKPE `AllowSaveESM` and (B) an `.esp` work file converted to a same-named `.esm` are each saved twice and converted twice; FormIDs and the header are compared in SF1Edit after each step; the mode with stable FormIDs is chosen and written into §2.2 (runnable on evidence files: the four dumps compared by a Node script, with a positive control where one FormID changed; manual: the orchestrator records the choice);
>   - the round-trip counts as passed only if SF1Edit reports no bad FormIDs on the Spriggit-imported medium plugin (Mutagen issue 756) (runnable on evidence files);
>   - the header gate of §2.2 runs in the harvest tool after a CK save and fails on a fixture with `LOCALIZED=1` and on one with a third master (runnable, with those positive controls);
>   - the round-trip record list is generated from the F-blocks of `plan/01` and includes TMLM, Story Manager nodes, packages, books, armour, weapons, factions, keywords, actor values and placed refs; TMLM is listed as a known SF1Edit gap, reviewed from a CK export (runnable: a Node check of the list against the F-blocks); custom hab records are added if WP-089 uses them (M24-34).

Acceptance clause -> gate: medium flag, masters exactly, zero overrides -> G1-G5, G15-G16 here, leaf-wp-004.2 B4-B8; Spriggit import record-identical -> leaf-wp-004.2 B9-B11; recorded shell lints the WP-003 sample -> leaf-wp-004.2 B1; one approved Node gate to ALL MET -> G25-G26 here, leaf-wp-004.2 B2; throwaway plugin of every type, dump compare with control -> G8, G10-G12 here, leaf-wp-004.2 B12-B16; source of truth recorded (manual) -> leaf-wp-004.2 B17; authoring mode -> G20 (manual, met by the generator mode); bad FormIDs on the imported plugin (Mutagen 756) -> G13-G14 here, leaf-wp-004.2 B11, B14; header gate with LOCALIZED=1 and third-master controls -> G3, G5; record list from the F-blocks with TMLM gap and hab -> G6-G9; Outputs (SkTr_DumpRecords.pas, toolchain.md) -> G17-G19, G32-G33; carried live-141.5 step 6 -> G27-G28 here, leaf-wp-004.2 B18-B19.

- [x] G0: this ledger passes strict lint with no error and no warning except the manual-gate warning of G20
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-004/leaf-wp-004.1.md --manual G20
  EXPECT: LEDGER LINT OK manual=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=c14b7986a053acadccbf9df23212ec7c253c8f2a2b05829c319734ca662109dc; exit=0; EXPECT=matched; output-sha256=955236fc6942146a3d7021742c91b255e69ea67ba9964a04629acb9a7d59a7bd; output-bytes=24; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G1: acceptance "masters exactly Starfield.esm + SFBGS003.esm", "medium-master", "zero records overriding masters" (spec half; the built plugin is leaf-wp-004.2): plugin/records/plugin.yaml declares masters exactly Starfield.esm, SFBGS003.esm and no record, and the frozen plan of plugin/records lists exactly those masters in that order for SkipTracer.esp/SkipTracer.esm with every planned record new and inside the medium range 000800-00FFFF
  CHECK: node tools/gates/wp-004/check-empty-spec.mjs
  EXPECT: EMPTY PLUGIN SPEC OK masters=Starfield.esm,SFBGS003.esm
  EVIDENCE: automatic-evidence=v1; definition-sha256=1c775dcde92dd44d5f74372c51aa36b1a80c29b356edc0e740f52c66b39ff687; exit=0; EXPECT=matched; output-sha256=1ed9a994aff94c151f331d13680e072069891ca91bce60b7d3b275d0c0ff3dd4; output-bytes=66; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G2: positive control for G1: a header spec that declares only Starfield.esm is flagged
  CHECK: node tools/gates/wp-004/check-empty-spec.mjs --specs tests/gates/WP-004/fixtures/spec-one-master --must-flag E_MASTERS
  EXPECT: CONTROL FLAGGED E_MASTERS
  EVIDENCE: automatic-evidence=v1; definition-sha256=4262807dde4646716235d2524243bd92c77de38a47866b1553d698e472337d87; exit=0; EXPECT=matched; output-sha256=3038b4bad869dc919963f5b6fb20e04167a4a2d5de28c208f3d6cad7790485a7; output-bytes=26; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G3: acceptance "the header gate ... fails on a fixture with LOCALIZED=1 and on one with a third master" (generator chain): a synthetic empty work file with the two masters converts to a .esm with flags 0x401 that the records header check and the independent Node check (tools/build/esm-check.mjs, masters exactly the two) accept, and the built-in controls are each flagged for their own reason: LOCALIZED=1, a third master (by esm-check and by the convert), one master, no medium flag
  CHECK: node tools/gates/wp-004/check-esm-pipeline.mjs
  EXPECT: ESM PIPELINE OK controls=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=4d8b0d27ca7a2b360f41fc1dbe927af2948bcd251adb17cfc778ad89fc4ff9d7; exit=0; EXPECT=matched; output-sha256=efca89d63eb017555154851da1b3f3c974e9dbc4cca93c4cbd0aeb431387bcce; output-bytes=661; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G4: acceptance "SF1Edit shows medium-master flag, masters exactly ..., zero records overriding masters" (decision half; the SF1Edit run is leaf-wp-004.2): the header gate passes a fixture SkTr_HeaderGate report of a good medium plugin
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/PREP-B1/fixtures/header/good.txt --previous tests/gates/PREP-B1/fixtures/header/previous.txt
  EXPECT: HEADER GATE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7b41b4e60ba4f44f3cd14a14b7cd5ad4a2f0402da96a4d061a0b634e7c9fb9bd; exit=0; EXPECT=matched; output-sha256=a0fb45f953f5e9add07374971a1357dd294ade742ddd35664b3f5d0bf04a741c; output-bytes=30; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G5: positive controls for G4 (acceptance "fails on a fixture with LOCALIZED=1 and on one with a third master"): every bad fixture report fails for its own reason (LOCALIZED=1 by name and by bit, a third master, a missing master, no medium flag, a wrong reference bit, an own ID above FFFF, an override, a record-count drop)
  CHECK: node tools/gates/wp-004/check-header.mjs --controls tests/gates/PREP-B1/fixtures/header
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=61ac22f05abf5b69b92e8520df7fdaba46609373891ae7bbabde901cc473363a; exit=0; EXPECT=matched; output-sha256=a88a66449802221adc30dc3060ef9f940acfe83d121f9369570c4972b9c65ad1; output-bytes=582; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G6: acceptance "the round-trip record list is generated from the F-blocks of plan/01": the committed F-block snapshot equals a fresh redacted extract of the live plan/01 (cloud only: reads the project mount)
  CHECK: node tools/gates/wp-004/fblocks.mjs --check tests/gates/WP-004/snapshots/plan01-fblocks.md
  EXPECT: FBLOCK SNAPSHOT CURRENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=c511eee0f20a23f806f51abecb607aab55df2e3b2599cbf041d0b3a63b2bbec0; exit=0; EXPECT=matched; output-sha256=6f8f015a64864b1d8a0e11f66fbeccac28b0e23ff9db6662e27c4e767859b633; output-bytes=34; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G7: the committed WP-004 block snapshot equals the live MASTER-PLAN block, so the record list and this ledger follow the current contract (cloud only)
  CHECK: node tools/gates/wp-004/fblocks.mjs --check-block tests/gates/WP-004/snapshots/wp-004-block.md
  EXPECT: WP-004 BLOCK SNAPSHOT CURRENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=e89bdbaf0eb6a3568eb385a63354a273f67375f68da035d11cee002253b5860d; exit=0; EXPECT=matched; output-sha256=04b1deff6c11c4ecd207432fcfa779d0c73cabd4cec1b3e98ffe360630b5d48b; output-bytes=39; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G8: acceptance "the round-trip record list is generated from the F-blocks ... and includes TMLM, Story Manager nodes, packages, books, armour, weapons, factions, keywords, actor values and placed refs; TMLM is listed as a known SF1Edit gap; custom hab records are added if WP-089 uses them" and the H2 list (QUST with scene and aliases, INFO, DIAL, TERM, MESG, GLOB, SPEL, PERK, NPC_ with FaceGen, OMOD, GBFM, PKIN, CELL with navmesh, COBJ, BlueprintShips): the committed list equals a fresh generation from the snapshots, holds every one of those types with its source, marks TMLM as the SF1Edit gap and the hab row as conditional on WP-089, gives every gap a route, and the SkTr_Proto_WP004 specs plan cleanly with both masters and hold a record of every kind the list marks as written by the generator
  CHECK: node tools/gates/wp-004/record-list.mjs --check tests/gates/WP-004/proto/record-list.json
  EXPECT: RECORD LIST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3fa755c37c8e7d414eac2f5b34bde68033a5174bafe926c6872991cbdde23da4; exit=0; EXPECT=matched; output-sha256=d0bfc8687bcca3e99ff63349e691b31f0a4824cf9797e4f59d883146591dbd2b; output-bytes=45; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G9: positive control for G8: a list without the TMLM row is flagged
  CHECK: node tools/gates/wp-004/record-list.mjs --check tests/gates/WP-004/fixtures/record-list-no-tmlm.json --must-flag E_REQUIRED_MISSING
  EXPECT: CONTROL FLAGGED E_REQUIRED_MISSING
  EVIDENCE: automatic-evidence=v1; definition-sha256=e91abd101324002c07de6f89ce38193d6745ecdf061f7a0192111c276868c1a3; exit=0; EXPECT=matched; output-sha256=115cc291cccb17caa41faffcec098efd7808609d70db104e7775487c700eae98; output-bytes=35; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G10: positive control for G8: proto specs without the Terminal record are flagged as missing a generator kind
  CHECK: node tools/gates/wp-004/record-list.mjs --check tests/gates/WP-004/proto/record-list.json --proto-config tests/gates/WP-004/fixtures/proto-no-terminal/records.config.json --must-flag E_PROTO_MISSING
  EXPECT: CONTROL FLAGGED E_PROTO_MISSING
  EVIDENCE: automatic-evidence=v1; definition-sha256=eaa42cbba3a2ddfa25e4b19dbfc38440f4af23433f34774d61c6cb46aa36f556; exit=0; EXPECT=matched; output-sha256=4c6d76db619ba5e08cac293d938cd8ebc5778c148e2b09e4fc1542d24da67b2b; output-bytes=32; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G11: acceptance "survives export, import and re-export with the same SF1Edit text dump record for record (runnable: a Node compare of the two dumps)": the compare reports a record-identical match for fixture dumps that differ only in record and line order
  CHECK: node tools/gates/wp-004/roundtrip.mjs --original tests/gates/PREP-B1/fixtures/dump/clean.dump.txt --imported tests/gates/PREP-B1/fixtures/dump/reimported.dump.txt
  EXPECT: ROUNDTRIP MATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=6158da62ae925aaaa04ce703f6034360a8bd33a8d7f95e4fc40521ac791936ba; exit=0; EXPECT=matched; output-sha256=3f3a35550d571c6bdeebfb3c54ff6c46e43211e80ef69c96e2bd0630c38547b3; output-bytes=492; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G12: positive control for G11 ("with a positive control where one changed field is flagged"): one changed field and one record missing after import are both reported
  CHECK: node tools/gates/wp-004/roundtrip.mjs --original tests/gates/PREP-B1/fixtures/dump/clean.dump.txt --imported tests/gates/PREP-B1/fixtures/dump/changed.dump.txt --must-differ
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=6d8a39a38763d273e37168b24be586b906620399a010bc2911d14b5699777891; exit=0; EXPECT=matched; output-sha256=3223d603c64ca3a989d67f39d908fb750d903d2689944b64009341b7731e6b6d; output-bytes=699; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G13: acceptance "the round-trip counts as passed only if SF1Edit reports no bad FormIDs on the Spriggit-imported medium plugin (Mutagen issue 756)" (decision half): the compare with a clean header report of the imported plugin still matches
  CHECK: node tools/gates/wp-004/roundtrip.mjs --original tests/gates/PREP-B1/fixtures/dump/clean.dump.txt --imported tests/gates/PREP-B1/fixtures/dump/reimported.dump.txt --header tests/gates/PREP-B1/fixtures/header/good.txt
  EXPECT: ROUNDTRIP MATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=906a44c9b281ca75f3b65e82f8e249e0eb9927e4d7c96b4fee6b05fe0698135e; exit=0; EXPECT=matched; output-sha256=3f3a35550d571c6bdeebfb3c54ff6c46e43211e80ef69c96e2bd0630c38547b3; output-bytes=492; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G14: positive control for G13: a header report of the imported plugin with an own ID out of the medium range is reported as bad FormIDs
  CHECK: node tools/gates/wp-004/roundtrip.mjs --original tests/gates/PREP-B1/fixtures/dump/clean.dump.txt --imported tests/gates/PREP-B1/fixtures/dump/reimported.dump.txt --header tests/gates/PREP-B1/fixtures/header/bad-outofrange.txt --must-flag-badids
  EXPECT: CONTROL FLAGGED BAD FORMIDS
  EVIDENCE: automatic-evidence=v1; definition-sha256=4c2128fb92f80f798dec85d7a252ec6a4af29b499ae9fca22f16c89efbe52e37; exit=0; EXPECT=matched; output-sha256=f1daa90ab61eb97a22718036bbeb75e52b61d1ce10402f43491f5a639e4abcde; output-bytes=568; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G15: acceptance "zero records overriding masters" (dump half): the zero-override check finds every record of a fixture plugin dump its own
  CHECK: node tools/gates/wp-004/check-no-overrides.mjs tests/gates/PREP-B1/fixtures/dump/clean.dump.txt
  EXPECT: NO VANILLA OVERRIDES
  EVIDENCE: automatic-evidence=v1; definition-sha256=39ab0a0a45df787897be0ca83ebf17421a6532417f0a9d7dcefc3409ada1f73e; exit=0; EXPECT=matched; output-sha256=6e3338a450a9a0bb5cad612f40ffb894154dad269a55fdbcadf332effb05b1a5; output-bytes=27; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G16: positive control for G15: a fixture dump with one override of a Starfield.esm record and one of an SFBGS003.esm record is flagged by all three tests
  CHECK: node tools/gates/wp-004/check-no-overrides.mjs tests/gates/PREP-B1/fixtures/dump/override.dump.txt --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=59d781cf4c66ed6e4356b31af6ae3a71d3c54c14735a4a4c303c977105ec2bc5; exit=0; EXPECT=matched; output-sha256=e60996244edc0cd01cd114e21d928f5ea40bb5606fddde13c5905f537551d1be; output-bytes=155; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G17: Outputs "tools/xedit/SkTr_DumpRecords.pas (read-only text dump)": the SF1Edit scripts in tools/xedit pass the read-only rules twice, are ASCII and CRLF, write only their own report and call only documented API
  CHECK: node tools/gates/wp-004/check-pas.mjs tools/xedit
  EXPECT: XEDIT DRAFTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=609c1e0eba01af9687230a32cba5fa0d5fb636f301c279d5e4dde3971e8df317; exit=0; EXPECT=matched; output-sha256=257b443e75d12e7f0e9363fc3a0f614d2cae2ef21af5e6314ac40e9170307e07; output-bytes=123; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G18: positive control for G17: a script with a write call, an undocumented call and a report outside SkTr-reports is flagged
  CHECK: node tools/gates/wp-004/check-pas.mjs tests/gates/PREP-B1/fixtures/pas-bad --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=0aade776398d7aa605049c684d2c4680f121de6f9212f176ba9b24a2db896c30; exit=0; EXPECT=matched; output-sha256=5319a71a97d2211b6d60e3c5175e937fcf73ace605a78039c04a905b08db79a7; output-bytes=762; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G19: SkTr_DumpPlugin.pas (the name the CK harvest tool looks for) is exactly the alias generated from SkTr_DumpRecords.pas
  CHECK: node tools/xedit/make-alias.mjs --check
  EXPECT: ALIAS MATCHES
  EVIDENCE: automatic-evidence=v1; definition-sha256=85a89d34654e50e732a7546fbb5b550103d54b228684debe7f22ed3afb1b0c0f; exit=0; EXPECT=matched; output-sha256=2267a5182315b5ba9549542fc9bea51d99651ce35792a1a4d136a96d62ea068e; output-bytes=14; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G20: acceptance "first gate, authoring mode": met by the records generator mode that replaced the CK authoring modes, not re-tested in the CK; reviewer: the orchestrator, evidence in the EVIDENCE line
  EVIDENCE: manual: met by the generator mode, as the WP-004 block says ("the generator mode (WP-205 P5) replaces authoring modes A/B in the CK ... The authoring-mode gate above is met by the generator mode", snapshot tests/gates/WP-004/snapshots/wp-004-block.md; MASTER-PLAN §2.2 "Authoring mode" and "Default mode: records as code"). What the A/B gate asked (stable FormIDs and header over saves and converts) is shown for the generator by: FormIDs held in a lock file, never in specs, stable over re-plans and frozen for release builds (tests/gates/WP-141/leaf-wp-141.3.md G5, RECORDS FORMIDS STABLE); the convert changes only TES4 flag bytes 8-9 (tests/gates/WP-141/evidence/bor-141.5/H2-build.txt, CONVERT OK changedOffsets [8, 9]); the converted .esm reads back with the same records (C# test ConvertedEsmReadsBackWithTheSameRecords, tests/gates/WP-141/records/evidence/dotnet-test.json, 8/8 passed on bor before this leaf); SF1Edit read the generator-built medium plugin with every planned EditorID and FormID (tests/gates/WP-141/evidence/bor-141.5/H3-readback.txt). The CK was not re-tested (orchestrator instruction 2026-12-10). Builder leaf-wp-004.1, 2026-12-10; for the orchestrator's review.

- [x] G21: the bor build-log decision (leaf-wp-004.2) passes a fixture build output of the empty plugin (PLAN, WRITE, DUMP, VERIFY, CONVERT to 0x401, HEADER, BUILD with exactly the two masters, record count equal to the lock)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs build-log tests/gates/WP-004/fixtures/bor/build-good.txt --lock plugin/records/formids.lock.json --esm SkipTracer.esm
  EXPECT: BUILD LOG OK records=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=acaf8e1433c1daf16066f644dc32a972ddf034b13d07d2560f65cafd7bbadba9; exit=0; EXPECT=matched; output-sha256=25367cad8214f497feec02b357d4176465d68019813964d76233de8ba78c9e0e; output-bytes=23; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G22: positive control for G21: a build whose plugin lists only Starfield.esm is flagged
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs build-log tests/gates/WP-004/fixtures/bor/build-one-master.txt --lock plugin/records/formids.lock.json --esm SkipTracer.esm --must-flag E_MASTERS
  EXPECT: CONTROL FLAGGED E_MASTERS
  EVIDENCE: automatic-evidence=v1; definition-sha256=2e34a6a5d0ced08733c26043020620ef20630b6779aae49d3791ffb8a9120d7c; exit=0; EXPECT=matched; output-sha256=3038b4bad869dc919963f5b6fb20e04167a4a2d5de28c208f3d6cad7790485a7; output-bytes=26; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G23: the bor Spriggit decision passes a fixture SPRIGGIT OK result whose plugin hash equals the committed record and whose committed tree equals the fresh export
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-004/fixtures/bor/spriggit-good.txt --record tests/gates/WP-004/fixtures/bor/fixture.esm.sha256 --expect-no-diff
  EXPECT: SPRIGGIT RESULT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=bbbd048e599d133bfd6c70431ac0e9230306e43f9465e6d0ba94b804306a5c55; exit=0; EXPECT=matched; output-sha256=f25a15bbee4abdb8e9ff19968f63b031cf2f8fb0a626bb4dbb9e3b4048886c62; output-bytes=46; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G24: positive control for G23: a committed tree that differs from the fresh export is flagged
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-004/fixtures/bor/spriggit-diff.txt --record tests/gates/WP-004/fixtures/bor/fixture.esm.sha256 --expect-no-diff --must-flag E_EXPORT_DIFF
  EXPECT: CONTROL FLAGGED E_EXPORT_DIFF
  EVIDENCE: automatic-evidence=v1; definition-sha256=ad085d0c9e8e70ad4c6ca970a08863890c3ef38d8f32c098b891bdc675454f98; exit=0; EXPECT=matched; output-sha256=d283470a69eec35ebb0c0a234b8a9d905cba627d90641a09dd7ad8ca9a0d4d8f; output-bytes=30; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G25: the bor first-use decision (acceptance "runs one approved Node gate to ALL MET with --reverify") passes a fixture gate-check run where every gate of tests/gates/WP-004/bor/first-use.md ran in cmd.exe, passed and the run ended ALL MET
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs first-use tests/gates/WP-004/fixtures/bor/first-use-good.txt --ledger tests/gates/WP-004/bor/first-use.md
  EXPECT: FIRST PC UNLAZY OK gates=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=6c9ba2dbbf7976a68a81f7fc4f6588d2bd22c1931810e41dde613571a7a1d453; exit=0; EXPECT=matched; output-sha256=5dd86523e9886a1ff9b520dbf8929368b79a03f34bab192d6397e1cd8f39c16f; output-bytes=27; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G26: positive control for G25: the same run in PowerShell instead of the recorded cmd.exe is flagged
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs first-use tests/gates/WP-004/fixtures/bor/first-use-powershell.txt --ledger tests/gates/WP-004/bor/first-use.md --must-flag E_SHELL
  EXPECT: CONTROL FLAGGED E_SHELL
  EVIDENCE: automatic-evidence=v1; definition-sha256=7ca56b9b06864c7d25563192c5adb3622e6fd052ac72c5a0287b409b966519f1; exit=0; EXPECT=matched; output-sha256=0e8aad54bbfc2d5f4504c55601f805babe8928fcce7804758a01683aa5ed82d0; output-bytes=24; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G27: carried live-141.5 step 6 (decision half): a fixture build output ending BUILD OK with a package listing that holds SkipTracer.esm passes, and the harness check finds no SkTr_Harness entry in that listing
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs release tests/gates/WP-004/fixtures/bor/release-build-good.txt tests/gates/WP-004/fixtures/bor/release-listing-good.txt
  EXPECT: RELEASE BUILD OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=dd20c22bf0ea970c79049934371ac14cd3519689a6dad6f808662d80ffc9f38a; exit=0; EXPECT=matched; output-sha256=1f9a5d7a5e40eb200d7e9349cf69cb0c94ec8bb760b975b9765a61f0b6a0efc2; output-bytes=27; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G28: positive control for G27: a package listing without SkipTracer.esm is flagged
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs release tests/gates/WP-004/fixtures/bor/release-build-good.txt tests/gates/WP-004/fixtures/bor/release-listing-noplugin.txt --must-flag E_NO_PLUGIN
  EXPECT: CONTROL FLAGGED E_NO_PLUGIN
  EVIDENCE: automatic-evidence=v1; definition-sha256=50f17488623d25daf2694e327b4d8baaf7619d31b5365b3930889254cdfd3d24; exit=0; EXPECT=matched; output-sha256=e00fb93ae980cd9025eccea9bf79f7f4beff9c53cdc02c6b2b03a72712c37627; output-bytes=28; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G29: the tools/records Python tests (planner incl. the new spec-declared masters, validator, lock, convert, header, verify, fragments, Spriggit step, CLI) all pass with no skip; the count is measured from the run
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 98
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=468fd0923a769969e35e1c2fefa2da35b4141ec8f142b72708f055e2d228bc44; exit=0; EXPECT=matched; output-sha256=5ca55e461e1f128ce462dd47dfcb3c37e4f85f2491db73022cfd76d870d73a28; output-bytes=27; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G30: regression for leaf-wp-141.3 after this leaf's generator change: every plan field is still read by the C# writer and written by the dumper (static parity)
  CHECK: node tools/gates/wp-141/records/check-parity.mjs --root tools/records
  EXPECT: RECORDS PARITY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ae471ef7599ddf46abcc6771f59c4b6cdfb963a3b2997f11605d27e361b28c69; exit=0; EXPECT=matched; output-sha256=cf242e85a07c341a7182a2b6eb3188ea97d5c5f13ec02296fc4c748e582e0a1e; output-bytes=37; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G31: regression for leaf-wp-141.3: the validator still rejects every bad spec fixture with its code and accepts the examples
  CHECK: node tools/gates/wp-141/records/check-validator.mjs --fixtures tests/gates/WP-141/records/fixtures/specs --good tools/records/examples
  EXPECT: RECORDS VALIDATOR OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=b3dee6ff6bf5048f0a1ee5a93e7bf65714076099627140d5f82b7c42f9eff4bc; exit=0; EXPECT=matched; output-sha256=a9e0abf86af790337073221408fb3ca62403208cdcdb8f989295ebc8356c2dc8; output-bytes=41; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G32: Outputs "the Spriggit folder layout and the chosen Spriggit version in docs/parts/WP-004/toolchain.md, so record ownership globs can be set", plus the bor run file: toolchain.md names the Spriggit version and package of tools/records/records.config.json, the export folder, the layout and an ownership glob table; bor-run.md has a windowless part and a PC-free part, and every gate of leaf-wp-004.2 is in exactly one of them with the tag its ledger line carries; handbook-notes.md and plan-edits.md hold evidence-tagged entries
  CHECK: node tools/gates/wp-004/check-docs.mjs
  EXPECT: WP004 DOCS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=03f497e54f7eb40be816635a8fe935ee729bcfeafe353998fc224c9317436d9f; exit=0; EXPECT=matched; output-sha256=62bf193942995e6c7b54ffa9f821b7e519b3eba34a3067069e4e700e1dbdf938; output-bytes=23; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G33: positive control for G32: a bor run file that leaves one bor gate out is flagged
  CHECK: node tools/gates/wp-004/check-docs.mjs --bor-run tests/gates/WP-004/fixtures/bor-run-missing-gate.md --must-flag E_GATE_NOT_LISTED
  EXPECT: CONTROL FLAGGED E_GATE_NOT_LISTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=8eb1a37667cb22afade5a822d2fc1ada7add88bc9587b2ccdccd1cb00ed92814; exit=0; EXPECT=matched; output-sha256=d6c6d90d478065a0c9151c679d42a87445397e552e14d9275a8ac1d0e85a1bb9; output-bytes=34; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G34: no file this leaf owns holds the banned word (D131), a Windows user folder other than the redacted one, a Steam ID or an e-mail address
  CHECK: node tools/gates/wp-004/check-hygiene.mjs --paths tools/gates/wp-004,tests/gates/WP-004,docs/parts/WP-004,plugin/records/plugin.yaml,plugin/records/formids.lock.json,tools/records
  EXPECT: WP004 HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=835ccc41c36b279bd55196bf937e64a147bb6fcf08f6f9e5786ace734da87942; exit=0; EXPECT=matched; output-sha256=013a6d0fd380701e0a34ce397131fa27791c03c205fd44cffc83b51e8245ea89; output-bytes=27; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G35: positive control for G34: a planted temp file with the banned word (built at run time) is flagged
  CHECK: node tools/gates/wp-004/check-hygiene.mjs --control --must-flag E_BANNED_WORD
  EXPECT: CONTROL FLAGGED E_BANNED_WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=a5047a7cf1743e798622ee71583906cf2d24377a4b34e0bf5a1ccf803ec2f3a2; exit=0; EXPECT=matched; output-sha256=feb17f7f0fb33ab04d355957459e308343b4f2c5493b4d094f594021aad3ff82; output-bytes=30; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] G36: positive control for G34: a planted temp file with a personal Windows user folder is flagged
  CHECK: node tools/gates/wp-004/check-hygiene.mjs --control --must-flag E_USER_FOLDER
  EXPECT: CONTROL FLAGGED E_USER_FOLDER
  EVIDENCE: automatic-evidence=v1; definition-sha256=6b76ff7972c78b21977343fd74fe055908375341539a40fe71e7dca802d0809e; exit=0; EXPECT=matched; output-sha256=b969d36f8da0bf5983ef37c8f2e0509eb8982bea05aaac3c2f7c8f1ea60e8834; output-bytes=30; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries
