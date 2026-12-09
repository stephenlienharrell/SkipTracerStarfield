# Gates: leaf-prep-b1-tooling cloud drafts for PC batch B1 (WP-004 plugin tooling, WP-007 build and packaging v0)

OWNS: tools/xedit/**, tools/gates/wp-004/**, tools/gates/wp-007/**, tools/build.ps1, tools/build.config.example.json, tools/build/**, tools/lint/**, tests/patch-watch.md, tests/gates/PREP-B1/**, docs/parts/WP-004/**, docs/parts/WP-007/**

Scope: draft material that the WP-004 and WP-007 leaves adopt (read-only SF1Edit dump and header-gate scripts, the per-record splitter, Node checks on dumps and header reports, the round-trip and FormID-stability compares, tools/build.ps1 with its config and Node helpers, the console-safety lint, the independent ESM header check, the BA2 entry check, and tests/patch-watch.md v0), each proven here on fixtures; nothing here runs SF1Edit, the CK, the compiler or Archive2, which stay PC gates of WP-004 and WP-007 on bor. Notes: the WP-004 and WP-007 blocks of MASTER-PLAN §3.2 are copied whole into tests/gates/PREP-B1/wp-004-block.md and wp-007-block.md; D26, D85, D88, D205, D214, D216, D219 are Decided; pwsh is not in this container, so build.ps1 is checked statically here and on bor by WP-007's PC leaf.

- [x] G0: this ledger states outcomes that can fail
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict .unlazy/m0/gates/leaf-prep-b1-tooling.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=4335d6fca4eb4b65ae18535e0fb8e274ba28d980acd6500921a28a63bab7a7a2; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G1: the three SF1Edit scripts (SkTr_DumpRecords.pas, its alias SkTr_DumpPlugin.pas, SkTr_HeaderGate.pas) pass the WP-037 read-only rules (sktr_xedit.py check-script and an independent scan), are ASCII and CRLF, balance begin/end, write only their own report under SkTr-reports, and call only functions listed in docs/parts/WP-004/xedit-api.md or declared in the script
  CHECK: node tools/gates/wp-004/check-pas.mjs tools/xedit
  EXPECT: XEDIT DRAFTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=609c1e0eba01af9687230a32cba5fa0d5fb636f301c279d5e4dde3971e8df317; exit=0; EXPECT=matched; output-sha256=257b443e75d12e7f0e9363fc3a0f614d2cae2ef21af5e6314ac40e9170307e07; output-bytes=123; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G2: the same check flags a fixture script that holds a write call, an undocumented API call and a report outside SkTr-reports (positive control for G1)
  CHECK: node tools/gates/wp-004/check-pas.mjs tests/gates/PREP-B1/fixtures/pas-bad --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=0aade776398d7aa605049c684d2c4680f121de6f9212f176ba9b24a2db896c30; exit=0; EXPECT=matched; output-sha256=dcadef590e05c605d2bebe2e4da45ac9635969ce14b13a69285993bcc7c4457b; output-bytes=758; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G3: SkTr_DumpPlugin.pas (the name tools/pc/sktr_ck_harvest.py looks for) is exactly the alias generated from SkTr_DumpRecords.pas, differing only in the unit name and the report name
  CHECK: node tools/xedit/make-alias.mjs --check
  EXPECT: ALIAS MATCHES
  EVIDENCE: automatic-evidence=v1; definition-sha256=85a89d34654e50e732a7546fbb5b550103d54b228684debe7f22ed3afb1b0c0f; exit=0; EXPECT=matched; output-sha256=2267a5182315b5ba9549542fc9bea51d99651ce35792a1a4d136a96d62ea068e; output-bytes=14; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G4: the splitter turns a fixture dump stream into one file per record plus a header file, with lines sorted, byte-identical on a second run, no version-control or timestamp fields, references written by file and local ID (no load-order slot), and stale record files removed
  CHECK: node tools/gates/wp-004/check-split.mjs tests/gates/PREP-B1/fixtures/dump/clean.dump.txt
  EXPECT: SPLIT DUMP OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=dd13dec00b10b198f259adf2d9514f133c367f5be30e4ca809f0534ffea06c3b; exit=0; EXPECT=matched; output-sha256=37b88aff66a7f8c454079d25e335e3fbc1a1e517552c2ea6ae8653e819f78d32; output-bytes=64; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G5: the header gate passes a fixture SkTr_HeaderGate report of a good medium plugin (masters exactly Starfield.esm and SFBGS003.esm, medium, LOCALIZED=0, own IDs in range, no override, counts not lower than the previous report)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/PREP-B1/fixtures/header/good.txt --previous tests/gates/PREP-B1/fixtures/header/previous.txt
  EXPECT: HEADER GATE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7b41b4e60ba4f44f3cd14a14b7cd5ad4a2f0402da96a4d061a0b634e7c9fb9bd; exit=0; EXPECT=matched; output-sha256=a0fb45f953f5e9add07374971a1357dd294ade742ddd35664b3f5d0bf04a741c; output-bytes=30; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G6: the header gate fails each bad fixture report for its own reason: LOCALIZED=1, a third master, a missing master, no medium flag, an own ID above FFFF, one override, a record-count drop (positive controls for G5)
  CHECK: node tools/gates/wp-004/check-header.mjs --controls tests/gates/PREP-B1/fixtures/header
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=61ac22f05abf5b69b92e8520df7fdaba46609373891ae7bbabde901cc473363a; exit=0; EXPECT=matched; output-sha256=a88a66449802221adc30dc3060ef9f940acfe83d121f9369570c4972b9c65ad1; output-bytes=582; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G7: the zero-override check on a fixture dump of our plugin finds every record owned by the plugin and none overriding a master record
  CHECK: node tools/gates/wp-004/check-no-overrides.mjs tests/gates/PREP-B1/fixtures/dump/clean.dump.txt
  EXPECT: NO VANILLA OVERRIDES
  EVIDENCE: automatic-evidence=v1; definition-sha256=39ab0a0a45df787897be0ca83ebf17421a6532417f0a9d7dcefc3409ada1f73e; exit=0; EXPECT=matched; output-sha256=6e3338a450a9a0bb5cad612f40ffb894154dad269a55fdbcadf332effb05b1a5; output-bytes=27; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G8: the same zero-override check flags a fixture dump that holds one override of a Starfield.esm record and one of an SFBGS003.esm record (positive control for G7)
  CHECK: node tools/gates/wp-004/check-no-overrides.mjs tests/gates/PREP-B1/fixtures/dump/override.dump.txt --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=59d781cf4c66ed6e4356b31af6ae3a71d3c54c14735a4a4c303c977105ec2bc5; exit=0; EXPECT=matched; output-sha256=65c2baea25d0daf4a96aad57ef31fffd7bf773872a791b82f85cd64173ee8552; output-bytes=201; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G9: the round-trip helper reports a record-identical match for a fixture original dump and a fixture re-imported dump that differ only in record order and line order, and its per-signature table names every signature
  CHECK: node tools/gates/wp-004/roundtrip.mjs --original tests/gates/PREP-B1/fixtures/dump/clean.dump.txt --imported tests/gates/PREP-B1/fixtures/dump/reimported.dump.txt
  EXPECT: ROUNDTRIP MATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=6158da62ae925aaaa04ce703f6034360a8bd33a8d7f95e4fc40521ac791936ba; exit=0; EXPECT=matched; output-sha256=3f3a35550d571c6bdeebfb3c54ff6c46e43211e80ef69c96e2bd0630c38547b3; output-bytes=492; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G10: the round-trip helper flags one changed field and one record missing after import (positive control for G9)
  CHECK: node tools/gates/wp-004/roundtrip.mjs --original tests/gates/PREP-B1/fixtures/dump/clean.dump.txt --imported tests/gates/PREP-B1/fixtures/dump/changed.dump.txt --must-differ
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=6d8a39a38763d273e37168b24be586b906620399a010bc2911d14b5699777891; exit=0; EXPECT=matched; output-sha256=3223d603c64ca3a989d67f39d908fb750d903d2689944b64009341b7731e6b6d; output-bytes=699; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G11: the FormID-stability compare finds mode A stable over two fixture saves and mode B stable over save, convert, save, convert (each convert of the save before it), comparing EditorID to local ID and the header
  CHECK: node tools/gates/wp-004/formid-stability.mjs --mode A tests/gates/PREP-B1/fixtures/stability/A-save1.dump.txt tests/gates/PREP-B1/fixtures/stability/A-save2.dump.txt --mode B tests/gates/PREP-B1/fixtures/stability/B-save1.dump.txt tests/gates/PREP-B1/fixtures/stability/B-convert1.dump.txt tests/gates/PREP-B1/fixtures/stability/B-save2.dump.txt tests/gates/PREP-B1/fixtures/stability/B-convert2.dump.txt
  EXPECT: STABLE MODES=A,B
  EVIDENCE: automatic-evidence=v1; definition-sha256=d23acba9184b4159a6bd2f0b5af157eb65a39311d7cf60b2e400d5d6016a0f84; exit=0; EXPECT=matched; output-sha256=ca9431aba079337747e4e3963037b137657f8babeba00078059d8e222a79217a; output-bytes=382; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G12: the same compare marks a mode unstable when one FormID changed between two converts (positive control for G11)
  CHECK: node tools/gates/wp-004/formid-stability.mjs --mode B tests/gates/PREP-B1/fixtures/stability/B-save1.dump.txt tests/gates/PREP-B1/fixtures/stability/B-renumbered.dump.txt --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=9790b332a99038e63bda717d04ef539a642f71e4fbf7100fdee1d4d9fb43218b; exit=0; EXPECT=matched; output-sha256=e1117c72918cfffb4a378d78d7da39265b7a755258227dabda58e9d0f03bd12c; output-bytes=358; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G13: the console-safety lint passes a clean fixture source tree (SkTr scripts with Debug.Trace only, one-call fragments with CK autocast lines, guards that only touch own variables in Ledger-Memory-Roster-Director order, TryLockGuard in menu functions, refs only in aliases, SetLinkedRef with promote false)
  CHECK: node tools/gates/wp-007/check-lint.mjs --clean tools/lint/fixtures/clean
  EXPECT: LINT CLEAN OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=9e705ae374ce1c9d9fb4abe3cec6637518f8894ded7b3d92c3f8f40ed9cf1328; exit=0; EXPECT=matched; output-sha256=69523cea951890c4cab319178be73158dc7604e1e3f7b285cec329867ffe84d6; output-bytes=24; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G14: the console-safety lint flags every bad fixture with exactly the rule ids its expected.json names: Debug.Notification, Debug.MessageBox, Import Debug, another Debug call, fragment logic, a two-call fragment, latent call and cross-script call and Show inside a guard, wrong lock order, LockGuard in a menu function, a script-level Actor array, a ref variable in an encounter script, SetLinkedRef without promote false, an SFSE call (positive controls for G13)
  CHECK: node tools/gates/wp-007/check-lint.mjs --controls tools/lint/fixtures/bad
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d2aa12f20cb981f3688c7e7419f1a1c73de9ddd7e9ba72e7300c773856a0d72f; exit=0; EXPECT=matched; output-sha256=865f927f708524cfce655428d056e07f0bc93f2ffd8ecf80ad644400f6870502; output-bytes=861; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G15: the package lint passes a generated clean package (SkipTracer.esm with the two masters, SkipTracer - Main.ba2 and SkipTracer - Textures.ba2 with BC-compressed DDS) and flags each generated bad package: a DLL, an ASI, an INI, an SFSE loader, a third master, a PNG texture, a non-BC DDS, a WAV, an .animset, a log file, an archive entry starting with Data\, a wrongly named archive, a voice file without its .ffxanim
  CHECK: node tools/gates/wp-007/check-package-lint.mjs
  EXPECT: PACKAGE LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=cc280246b64aa767eee013b68a43dec5445fe707a31735bd9a9b6fe7f6487e90; exit=0; EXPECT=matched; output-sha256=178c78485602b8460e99d93f07df83b8164f174d99ecc51d60ff9246b74136f5; output-bytes=699; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G16: the independent Node ESM header check passes a generated medium plugin with only its own records and fails generated plugins with one override of Starfield.esm, one of SFBGS003.esm, LOCALIZED set, no medium flag, a third master and an own object ID above FFFF, also inside a compressed record and a nested group
  CHECK: node tools/gates/wp-007/check-esm.mjs
  EXPECT: ESM CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ed9811ea501febae9a95f380ab38c4308ef6e29c4adcd452e53bccd46bd1d29c; exit=0; EXPECT=matched; output-sha256=61fb29469882dfecebcf0bf4d28878a3dc21d7274bef2d993e85c580b5041f3c; output-bytes=291; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G17: tools/build.ps1 uses only PowerShell 5.1 syntax, is ASCII and CRLF (kept so by .gitattributes), refuses -release and -final from its arguments and from the config, never passes either to the compiler, names the archives SkipTracer - Main.ba2 and SkipTracer - Textures.ba2 from the frozen SkipTracer.esm, runs the lint, the input-hash check, the ESM check and the manifest, zips only from a tag and only once, has no Xbox archive and no upload step and targets Nexus only; built-in positive controls must each be flagged first
  CHECK: node tools/gates/wp-007/check-build-ps1.mjs tools/build.ps1
  EXPECT: BUILD PS1 STATIC OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1e2891999b7c8bc02cf88f3344a2cab01880ed0874a57e9436afd64914c52b46; exit=0; EXPECT=matched; output-sha256=67ad2652456a75bc8e20c0b7a884fbfddbc5f124c75f956e08a68f212a14d660; output-bytes=33; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G18: tools/build.config.example.json parses, holds every key build.ps1 reads and no key it does not, has no -release or -final in any compiler argument, and every bor path in it is under E:\SkipTracerDev
  CHECK: node tools/gates/wp-007/check-build-config.mjs tools/build.config.example.json tools/build.ps1
  EXPECT: BUILD CONFIG OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2707695de54789514b413be6622b672e414b5ff30ceb77f76fd0b5a8c6ee0186; exit=0; EXPECT=matched; output-sha256=e9698a152eaa53d3506ef724a4e3e378cf155cf072d8a14cd40fa96b5221cc2f; output-bytes=43; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G19: the Node build helpers work on generated fixtures: the input-hash check fails on a missing, a changed and an unlisted file and passes a good tree; the package manifest lists every file with its SHA-256; the zip writer gives byte-identical zips on two runs, with forward-slash entries that Python's zipfile reads back with the same bytes
  CHECK: node tools/gates/wp-007/check-build-helpers.mjs
  EXPECT: BUILD HELPERS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ba973a081640c26d251fa85afb8b2c97a4b6481156710f18147f1ba729b0d06b; exit=0; EXPECT=matched; output-sha256=5934cacfbf0821b5e0dfbb2cb68344d334af63beeed6f5855a37fbc2c4731640; output-bytes=17; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G20: the script-closure check passes a fixture where every SkTr and fragment script the dump names has a .psc and a .pex and fails fixtures with one fragment source removed and one stray .pex
  CHECK: node tools/gates/wp-007/check-closure.mjs
  EXPECT: CLOSURE CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=28784a56fb18515e37d617b7519e29a0a1e41b447b73a383b0832735865bc5fa; exit=0; EXPECT=matched; output-sha256=d0352ede351a04b95b701f3b71a8d2aafd1c96d20186ac21a13f1de976176a66; output-bytes=97; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G21: tests/patch-watch.md v0 lists the version check against §2.11, a zero-override build, the smoke test, re-runs of G-01, G-02, G-04, G-18 and G-24, and the voice reference-integrity check, each with a CHECK line, the WP that owns it and when it becomes runnable
  CHECK: node tools/gates/wp-007/check-patch-watch.mjs tests/patch-watch.md
  EXPECT: PATCH WATCH OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6787a7e1d0cda660b76bdb95accd31157c1a759f979468c78dae5a06c7d762d4; exit=0; EXPECT=matched; output-sha256=a9767e9be65a2a277e4a114fada18732429da22a12b53ce6df11203b63e3a662; output-bytes=23; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G22: the same patch-watch check flags a fixture list that lacks the G-18 row and has one row without a CHECK (positive control for G21)
  CHECK: node tools/gates/wp-007/check-patch-watch.mjs tests/gates/PREP-B1/fixtures/patch-watch-bad.md --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=7531448b2a1d25ca21b76c20c572cd263e7bd7668cc567a10560208ccf9824a0; exit=0; EXPECT=matched; output-sha256=8b1f5d009a742c12f08b2670e38d1618e8bc6bb610d7bd49ea5e0016eed72f36; output-bytes=73; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G23: no file this leaf owns holds the banned word (D131)
  CHECK: node tools/gates/wp-007/check-banned-word.mjs
  EXPECT: BANNED WORD ABSENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=0678d33ba3901edc4d3af2d043ec39ad2bd6fabc6eed4f13eb1872f8c27ed708; exit=0; EXPECT=matched; output-sha256=5b912200c46671a5b2d8f9020318267fbb3aee68e031fa2f7291a622a7685b1d; output-bytes=37; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries

- [x] G24: the banned-word scan flags a planted temp file (positive control for G23)
  CHECK: node tools/gates/wp-007/check-banned-word.mjs --control
  EXPECT: CONTROL FLAGGED BANNED WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=a40198c5888faa16f30f34762fb61a2e97c53c2b5631edb513eedd1e5adf396f; exit=0; EXPECT=matched; output-sha256=92faa647c5ad225d7cca81a0cf8e2489185a2fe6ce0ff0716547765b737dde75; output-bytes=28; shell=/bin/sh; cwd=/home/user/prep-b1-tooling; path=87817bc0e3a4/16 entries
