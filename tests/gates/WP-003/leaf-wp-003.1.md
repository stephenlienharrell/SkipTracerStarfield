# Gates: leaf-wp-003.1 repo scaffold, rule docs and unlazy tools (cloud)

OWNS: README.md, CHANGELOG.md, .gitattributes, .gitignore, docs/naming.md, docs/save-rules.md, docs/runtime-changes.md, docs/gate-results.md, docs/toolchain.md, docs/approvals.md, docs/design-around-log.md, tools/unlazy/**, tools/gates/wp-003/**, tests/gates/WP-003/**, docs/parts/WP-003/**, assets/geometries/.gitkeep, assets/materials/.gitkeep, assets/meshes/.gitkeep, assets/sound/voice/.gitkeep, assets/textures/.gitkeep, docs/parts/.gitkeep, packaging/.gitkeep, plugin/dump/.gitkeep, scripts/Source/Fragments/.gitkeep, scripts/Source/SkTr/Alerts/.gitkeep, scripts/Source/SkTr/Boards/.gitkeep, scripts/Source/SkTr/Capture/.gitkeep, scripts/Source/SkTr/Compat/.gitkeep, scripts/Source/SkTr/Core/.gitkeep, scripts/Source/SkTr/Debug/.gitkeep, scripts/Source/SkTr/Device/.gitkeep, scripts/Source/SkTr/Director/.gitkeep, scripts/Source/SkTr/Encounters/.gitkeep, scripts/Source/SkTr/Ledger/.gitkeep, scripts/Source/SkTr/Log/.gitkeep, scripts/Source/SkTr/Mantis/.gitkeep, scripts/Source/SkTr/Memory/.gitkeep, scripts/Source/SkTr/OpenSeason/.gitkeep, scripts/Source/SkTr/Roster/.gitkeep, scripts/Source/SkTr/Settings/.gitkeep, scripts/Source/SkTr/Sides/.gitkeep, scripts/Source/SkTr/Story/.gitkeep, scripts/Source/SkTr/Test/.gitkeep, tests/pc/cases/.gitkeep, tools/pc/.gitkeep, tools/voice/.gitkeep

Scope: the §2.1 layout, the rule docs and the vendored unlazy tools, each checked from the files.

- [x] G0: this ledger states outcomes that can fail
  CHECK: node tools/unlazy/scripts/gate-lint.mjs .unlazy/m0/gates/leaf-wp-003.1.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=de26e2b6511e4d408a5dfec60e820f3319422cfc09bc5805125ddca955e6b133; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G1: every folder of MASTER-PLAN §2.1 and every file in this leaf's OWNS line exists in the repo (files other WPs create are not checked here)
  CHECK: node tools/gates/wp-003/check-layout.mjs
  EXPECT: LAYOUT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=601b418b306be334204b9713e3676a0ef886ae2c77fd993c8e8a4dd06ada5c9d; exit=0; EXPECT=matched; output-sha256=9e8a276e564d2b5c5b951199bfef626c07d23a8a103ba2a09ddb37c375fe6dbe; output-bytes=64; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G2: .gitignore keeps .unlazy/, .claude/settings.local.json and .unlazy-hook-state.json untracked
  CHECK: node tools/gates/wp-003/check-ignore.mjs
  EXPECT: IGNORE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=b3379aee54958de3d9692b97f3361d94ddeb9277715eaf12ed4bf096a570050c; exit=0; EXPECT=matched; output-sha256=985eca65ee36b221ef1983eadba9f18ebd542c7fa6c40801addad8c629479ccc; output-bytes=69; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G3: docs/design-around-log.md lists each D24 rule with a date and a reason
  CHECK: node tools/gates/wp-003/check-design-log.mjs tests/gates/WP-003/d24-rules.txt
  EXPECT: DESIGN LOG OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=79b18be55c511b5b7867eca0f075f8257e7d83191538f4f0835685aafb0fb520; exit=0; EXPECT=matched; output-sha256=8b26925cae03faf3f783a23bddd2ef107c0352c160ea4335f397f7a7fa95ff7a; output-bytes=68; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G4: no Bethesda file is tracked in git
  CHECK: node tools/gates/wp-003/check-no-vanilla.mjs
  EXPECT: NO VANILLA FILES
  EVIDENCE: automatic-evidence=v1; definition-sha256=073d4e3e0218d59dc113093ef333c25e0225f4cc393656eae316ea81a74907e2; exit=0; EXPECT=matched; output-sha256=31726f2ae6ababa2166e60c761c31e9680097f94faa308b5a69d559d0c669785; output-bytes=42; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G5: the same check flags a fixture that holds one vanilla script (positive control for G4)
  CHECK: node tools/gates/wp-003/check-no-vanilla.mjs --fixture tests/gates/WP-003/fixtures/has-vanilla --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d1f53477f2f10f065d174f2a6f87d064bab9d17556009feb66efecdc481d24c3; exit=0; EXPECT=matched; output-sha256=84b3d30142195c51ae43afb83c8f87d949c020188a7acf181c26e2d650a6aa5e; output-bytes=360; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G6: every file in tools/unlazy matches the SHA-256 listed for it in tools/unlazy/UPSTREAM, LICENSE included, and no file is missing or extra (offline)
  CHECK: node tools/gates/wp-003/check-unlazy-vendor.mjs --offline
  EXPECT: VENDOR MATCHES UPSTREAM 16671491f6679ad9378f52604d3bc2415b4120c7
  EVIDENCE: automatic-evidence=v1; definition-sha256=a18260569d984f85d8cb5a30623760a8956d755b5ea2e9b1d696a36a1dfe9f78; exit=0; EXPECT=matched; output-sha256=ff4a693d1a32d96ec1e7fe512eb2522e73cf228d3b14eced621582ebd84b3b78; output-bytes=121; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G6n: the hashes in tools/unlazy/UPSTREAM equal the upstream files at the pinned commit (network; run in the cloud by the builder and by the orchestrator's re-verify, never on bor)
  CHECK: node tools/gates/wp-003/check-unlazy-vendor.mjs --network
  EXPECT: UPSTREAM MATCHES 16671491f6679ad9378f52604d3bc2415b4120c7
  EVIDENCE: automatic-evidence=v1; definition-sha256=f0d45504dcad61effed8edf90221bcfa66e4530bca2a7662ce84ef16d23b38c6; exit=0; EXPECT=matched; output-sha256=173f55eb40320d62fc5890beb89a7ecc8da174236e5216a5da7af25108390142; output-bytes=114; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G7: Node 16 or newer in the cloud parses a ledger with the vendored checker
  CHECK: node tools/gates/wp-003/check-node.mjs
  EXPECT: NODE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=99c5c0d690086e723ae7d5b5709e6f90306d10d97a3c18f4bc78e03ffad520b2; exit=0; EXPECT=matched; output-sha256=5dd306d86c9205abf2c392275e151518efeb161cf9f385521d9a7a1de907bf4f; output-bytes=35; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G8: the sample ledger passes strict lint
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-003/sample/GATES.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=8eaee231a5ea0f8748025fc8ee728bff646e504f8eca4abe0796c7f590e11e1d; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G9: strict lint rejects a weak sample (positive control for G8)
  CHECK: node tools/gates/wp-003/expect-lint-fails.mjs tests/gates/WP-003/sample/WEAK.md
  EXPECT: LINT CONTROL OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=10cb83f8bfab024c8fb31470e08cf18a4c08b2d99fecdd12d87c8aa4e0fdc971; exit=0; EXPECT=matched; output-sha256=586ee322a72bfcb742654412b1574556caacbd31cb54dcf02d9e6d0d86213ed5; output-bytes=139; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G10: docs/approvals.md holds every item of MASTER-PLAN §1.2 with the same status and answer
  CHECK: node tools/gates/wp-003/check-approvals.mjs tests/gates/WP-003/plan-1.2-snapshot.md
  EXPECT: APPROVALS MATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=40770468ad6b1e06feb2b728c383a2abe7d647c6f43d4c73f1a1421a6870ae43; exit=0; EXPECT=matched; output-sha256=9636a3b1523533836eb5ca5c3d86b37a58b8a656d4edf991825befce572299d5; output-bytes=73; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G11: no binary is tracked in git (.esm, .ba2, .nif, .mesh, .dds, .wem, .ffxanim, .mkv, .png, by extension or by file signature) and no path resolves to a Git LFS filter (D220)
  CHECK: node tools/gates/wp-003/check-no-binary.mjs
  EXPECT: NO TRACKED BINARY
  EVIDENCE: automatic-evidence=v1; definition-sha256=e9afbb102e051d6b928f7482f5fca3e565ce2ec1b83015f17952103fd5135b76; exit=0; EXPECT=matched; output-sha256=9a78e8e12f33b3a96249f3f68e8a0e733b08971da9ceba5e73991b631f78bcad; output-bytes=43; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G12: the same check flags a tiny fake .esm force-added to a throwaway repo that uses this repo's .gitignore (positive control for G11)
  CHECK: node tools/gates/wp-003/check-no-binary.mjs --control
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=a3a2ecb94a2964b1148826e531ce5a4ebba8cca8e06cbfc910a7665bae468472; exit=0; EXPECT=matched; output-sha256=c296adaaf41631bce9d197f3f1ac71f10cf95ae644ea0069fada450a605b9084; output-bytes=352; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries

- [x] G13: the first commit of github.com/stephenlienharrell/SkipTracerStarfield is on main, main is the default branch, and it is the first commit of the work checked out here (network; cloud only, D220)
  CHECK: node tools/gates/wp-003/check-first-commit.mjs
  EXPECT: /FIRST COMMIT ON MAIN [0-9a-f]{40}/
  EVIDENCE: automatic-evidence=v1; definition-sha256=d1d84dcbb05ceefe343f52ae933c27d627ba6665d7c28a58aa5013d06303162b; exit=0; EXPECT=matched; output-sha256=efc2df341448344f0b6ed0f2c75148f023f46131854ae37e04c72856a1fc676c; output-bytes=174; shell=/bin/sh; cwd=/home/user/repo; path=5fd2dd24cc46/16 entries
