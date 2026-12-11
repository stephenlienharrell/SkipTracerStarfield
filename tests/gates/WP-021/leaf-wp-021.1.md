# Gates: leaf-wp-021.1 WP-021 Gate G-15 plugin removal behaviour (cloud: harness, stand-in encounter, run driver, gate tools, run sheet, bor ledger, results skeleton)

OWNS: tests/gates/WP-021/**, tools/gates/wp-021/**, docs/parts/WP-021/**

Scope: everything of WP-021 the cloud can build and decide, so that one bor sitting (docs/parts/WP-021/bor-run.md, ledger tests/gates/WP-021/leaf-wp-021.2.md) answers G-15 ("removing the plugin after cleanup leaves a stable save"). Built here: the dev-only harness SkTr_Harness021 (vanilla script types only, so it survives the removal; saves by Game.RequestSaveByName as WP-005 proved on bor; logs a 30-second heartbeat, the spawned actors and every check; quits the game itself) and its record spec; the stand-in for a running encounter, the dev-only plugin SkTr_Proto_WP021.esm (MASTER-PLAN section 1.1 rule 4; a quest with timers, event registrations, two alias slots holding spawned actors, a faction, a struct array, and a stand-down that is the cleanup stand-in), because SkipTracer.esm has no encounter yet; the run driver wp021_runs.py (compile, build, deploy the stored WP-007 tag zip as the v0 build, the seven-session chain with the removal done in the dev MO2 profile's files, live heartbeat watch, window captures, crash and hang detection) with unit tests against a fake game; the evidence checkers and their planted fixtures; the run sheet; the bor ledger; and the results skeleton. Nothing here ran the game: the PC was not available, so every in-game outcome is leaf-wp-021.2's. The WP-021 block and the clause map are in tests/gates/WP-021/wp-021-block.md. No manual gate. b11 follow-up (2026-12-11, cloud): bor batch b11 stopped at setup (GetAlias(1) of the encounter quest gave None, so the own-base actor was never placed); the stand-in now keeps that actor in alias 0 of a second quest SkTr_Proto021_Slot and logs an alias-probe facts line, the run sheet runs gate-check through a user-folder-redacting wrapper, B22 ignores untracked files outside the WP-021 paths, b11's evidence is archived under tests/gates/WP-021/runs/b11/ and the bor ledger is reset for a clean re-run (G16-G18). b12 follow-up (2026-12-11, cloud): bor batch b12 ran the whole chain; keep-a's harness aliases-same failed because created (FF) references get new runtime FormIDs on load, so check-sessions judges KEEP by aliases-persist from the evidence (G19, controls in G13); the alias-probe facts line is parsed field by field (G20); the results doc now holds the b12 results, so G9 checks the skeleton as handed to bor at commit 0e07cd9 (check-results --at; the filled doc is B18's) and the good fixture's results doc is built from that skeleton.

- [x] G0: this ledger passes strict lint with no error and no warning
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-021.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=eea3d369e205b233362f185bb7a00dd701f203253379297527c918e2b3273906; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G1: the bor ledger leaf-wp-021.2 passes strict lint with only its one manual gate (B17, the load message read from the captures)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-021/leaf-wp-021.2.md --manual B17
  EXPECT: LEDGER LINT OK manual=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=d545337ad6a0470b835d3cd22b99e6f71f10c03e23d07860637bd668dc5e62e9; exit=0; EXPECT=matched; output-sha256=955236fc6942146a3d7021742c91b255e69ea67ba9964a04629acb9a7d59a7bd; output-bytes=24; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G2: the run sheet and the bor ledger agree: every bor gate is tagged windowless or PC free and named in a Gates line, every script and flag the sheet and the CHECK lines call exists, every session of the chain is in the sheet (control: runsheet-bad in G13)
  CHECK: node tools/gates/wp-021/check-runsheet.mjs
  EXPECT: /^RUNSHEET OK gates=23 commands=\d+/m
  EVIDENCE: automatic-evidence=v1; definition-sha256=9fcc9cd8d52d1c3ba0c21c050fd648b7898294a442a967a4594e339728b6737f; exit=0; EXPECT=matched; output-sha256=e14a7811eb70f5b47ceb8514da0d75c7db1c6918d834f1b3d62d2ae31d613986; output-bytes=33; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G3: acceptance "plus a running test encounter" (static): the harness names no SkTr type, neither script calls a message box, notification or console command, every spec property is declared and in name order, the FormIDs match the core and stand-in locks, and the vanilla IDs match the evidence files named for them (control: harness-bad in G13)
  CHECK: node tools/gates/wp-021/check-harness.mjs
  EXPECT: HARNESS STATIC OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ce19c9b54e46cedd3b3567ae36fee0ee3bb1e3e6afbfe522063bd2cf329f7d31; exit=0; EXPECT=matched; output-sha256=1b9446350b32a1eaa2ae0ca8696bb332ada27e8bce231b5cc0e76e3921ad792e; output-bytes=18; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G4: acceptance "with the v0 build": the stored WP-007 tag build's plugin hash equals plugin/SkipTracer.esm.sha256, its commit is an ancestor of HEAD and no script, record or packaging file changed since (control: v0-bad in G13)
  CHECK: node tools/gates/wp-021/check-v0.mjs
  EXPECT: /^V0 IS BASE 18bfb95 [0-9a-f]{12}/m
  EVIDENCE: automatic-evidence=v1; definition-sha256=5decde7c123897487c294d3ceaf13f901e1a131a896e1bd6a7c5e3b0171a755d; exit=0; EXPECT=matched; output-sha256=431a927d1095cdf1ce958f00ee737d4b10e3504135eaf43ca7320277d218e4e6; output-bytes=32; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G5: acceptance "save, remove plugin, load" (driver): the run driver's unit tests pass: variant specs, frozen plans, the startup bat, each session's profile lists (removal = mods and plugins off in the profile files), the live watch, the full chain against a fake game, a crash, a hang, a missing save and stop-on-fail
  CHECK: node tools/gates/wp-021/run-py-tests.mjs
  EXPECT: /^PY TESTS OK wp021=\d+/m
  EVIDENCE: automatic-evidence=v1; definition-sha256=9429d6f491b50ac5620a980f8ff50a10177e3de55d7cb4ec28f5a6fa2f75d5ac; exit=0; EXPECT=matched; output-sha256=b62fc987009443e5398a8425c7567eec72a2e8a75fd021bd468e414f5f43fd34; output-bytes=21; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G6: the session checker accepts the full good fixture chain in strict mode (make-a, keep-a, removed-a, reload-a, make-b with the cleanup stand-in, removed-b, reload-b) (controls in G13)
  CHECK: node tools/gates/wp-021/check-sessions.mjs --evidence tests/gates/WP-021/fixtures/good/evidence --session make-a,keep-a,removed-a,reload-a,make-b,removed-b,reload-b
  EXPECT: SESSIONS OK make-a,keep-a,removed-a,reload-a,make-b,removed-b,reload-b
  EVIDENCE: automatic-evidence=v1; definition-sha256=95fc2d8e344c55931f39de3cf21444eea8dc84df9785e3a872891a8c428062c4; exit=0; EXPECT=matched; output-sha256=50cdf29d92caae06cc12aa1b0f913bed7a870a52e543a5bed53e053566cf475d; output-bytes=523; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G7: acceptance "30 minutes of stability": the stability checker accepts both 1800-second holds of the good fixture (controls for crash, hang, short hold, gap and a short configured hold in G13)
  CHECK: node tools/gates/wp-021/check-stability.mjs --evidence tests/gates/WP-021/fixtures/good/evidence --session removed-a,removed-b --min-seconds 1800
  EXPECT: STABILITY OK removed-a,removed-b min=1800
  EVIDENCE: automatic-evidence=v1; definition-sha256=3db858784440a44d6156e33aa0a3c4da7b076108a9d3e215ea713108c7ac9169; exit=0; EXPECT=matched; output-sha256=83a21311a48b2d30822f97d7c5d273ce55e4db1b86efe662465f47ea29f6ec3c; output-bytes=198; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G8: the preparation checker accepts the good fixture's compile, builds, deploy and stand-in dump records (controls: bad-prep in G13)
  CHECK: node tools/gates/wp-021/check-prep.mjs --compile --builds --deploy --dump --evidence tests/gates/WP-021/fixtures/good/evidence --proto tests/gates/WP-021/fixtures/good/proto
  EXPECT: PREP OK compile,builds,deploy,dump
  EVIDENCE: automatic-evidence=v1; definition-sha256=81dea3715f7d5395fdaed9b1c6dcc92f8dc70961bbb02f1eef10b60cb45a7297; exit=0; EXPECT=matched; output-sha256=dc88592ab091ab16ac162250d9faf1ddfa9b781506cb1cb80c24cbf3db9dfb85; output-bytes=35; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G9: docs/parts/WP-021/gate-results.md as this leaf handed it to bor (commit 0e07cd9, the base of batch b12) is a skeleton whose measured tables are exactly what the evidence readers give for no evidence, with the answer not recorded and the cleanup gap line present (after the bor run the filled doc is checked by leaf-wp-021.2 B18; control: the filled doc at 975eb30 in G13)
  CHECK: node tools/gates/wp-021/check-results.mjs --skeleton --at 0e07cd9
  EXPECT: RESULTS SKELETON OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=060ce0937a1a1c48dd538f12f4046aacddffac37c25b3b13a4d1c062549cfa13; exit=0; EXPECT=matched; output-sha256=fda094d2f3f66ae8de29837c7ce277dbc63e1a7044dee5293e46113318898a61; output-bytes=20; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G10: acceptance "record the message, Papyrus log errors and 30 minutes of stability": the results doc filled from the good fixture by check-results --fill matches its evidence table by table (controls: bad-results in G13)
  CHECK: node tools/gates/wp-021/check-results.mjs --check --doc tests/gates/WP-021/fixtures/good/gate-results.md --evidence tests/gates/WP-021/fixtures/good/evidence
  EXPECT: RESULTS MATCH EVIDENCE
  EVIDENCE: automatic-evidence=v1; definition-sha256=7d2401d5a11a254462ae3ff8da251ca28e2d204314c8d316d682ffe633d1fa33; exit=0; EXPECT=matched; output-sha256=8c66b74917080664881c902c5cc4f3f204e72f906d081de5b2a9ee28bde30c21; output-bytes=23; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G11: "Output feeds WP-030 (decision) and WP-137": the answer rule reads a Yes with the documented uninstall path branch from the good fixture (controls: wrong answer, wrong branch, missing answer in G13)
  CHECK: node tools/gates/wp-021/check-results.mjs --answer --doc tests/gates/WP-021/fixtures/good/gate-results.md --evidence tests/gates/WP-021/fixtures/good/evidence
  EXPECT: G15 ANSWER RECORDED Yes
  EVIDENCE: automatic-evidence=v1; definition-sha256=ec8778c3d3bc4e9102ad54d38482681e4cae1159f09c40794d59f61e9fc5bf38; exit=0; EXPECT=matched; output-sha256=d11f5c8de2596a0eac27d08173d0d443e7728ca44196263e7d22b1302106450c; output-bytes=24; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G12: acceptance "repeat with the cleanup routine run first": no Prepare to uninstall or Go to ground routine is merged (scripts/Source scanned), SkTr:CoreQuest.StopSystems exists for the stand-in to call, and the gap is recorded in the results doc (control: gap-src in G13)
  CHECK: node tools/gates/wp-021/check-gap.mjs
  EXPECT: /^CLEANUP GAP RECORDED \(\d+ scripts scanned\)/m
  EVIDENCE: automatic-evidence=v1; definition-sha256=002af38bf5e9d58e0d87fd623ac5a83706cc46606c4dd3f04d0f195b37f51183; exit=0; EXPECT=matched; output-sha256=6eb0d99226250393e5490b5c24046b9ecf7d0e3ac012e9948f13fc03f712caf8; output-bytes=42; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G13: every checker raises its codes on its planted fixture and accepts a crash or hang as a measurement in measured mode
  CHECK: node tools/gates/wp-021/prove-controls.mjs
  EXPECT: /^ALL CONTROLS FLAGGED n=\d+/m
  EVIDENCE: automatic-evidence=v1; definition-sha256=1a722aaa41c26439efaf09f3839fbc20211620f334c3b130f2516fd74db5d2ca; exit=0; EXPECT=matched; output-sha256=f67c1d5f401021f63aada0454a75d529b7e2807e43c2aa20dd497a2aaedd8253; output-bytes=5636; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G14: no WP-021 file holds the banned word, a user folder other than C:\Users\USER, a Steam ID or an e-mail address (control: the hygiene rows of G13)
  CHECK: node tools/gates/wp-004/check-hygiene.mjs --paths tests/gates/WP-021,tools/gates/wp-021,docs/parts/WP-021
  EXPECT: /^WP004 HYGIENE OK files=\d+/m
  EVIDENCE: automatic-evidence=v1; definition-sha256=1815f7cfa76e1f42e471e203101a1bddab3b8b1fc773183834aa8330d56e061d; exit=0; EXPECT=matched; output-sha256=edb8f1fdeb92ece5d95da43a75385ea4bd950392a9d9d3aed595297782db7929; output-bytes=27; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G15: every file the branch adds or changes lies under the OWNS paths (control: a planted shared file in G13)
  CHECK: node tools/gates/wp-021/check-owns.mjs
  EXPECT: /^OWNS OK files=\d+/m
  EVIDENCE: automatic-evidence=v1; definition-sha256=315e8b3568260254d1fe1ed7fcbc06685e9d69b773bf85b63653e814044cb65c; exit=0; EXPECT=matched; output-sha256=3cee1f163ef63ef181bf084b8a4eec369d8ebfc0931f23337a6ef4b03b300188; output-bytes=18; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G16: (b11 follow-up) the redacting gate-check wrapper the run sheet uses turns every Windows user folder into C:\Users\USER in its console output, its --out file and the ledger, keeps the Public and Default folders, and passes gate-check's exit code through (planted fake gate-check)
  CHECK: node tools/gates/wp-021/gate-check-redacted.mjs --control --must-flag E_REDACTED
  EXPECT: CONTROL FLAGGED E_REDACTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d520668a7143443c809f57213650da37530f178fa947f0fc982762e1978d7194; exit=0; EXPECT=matched; output-sha256=694277c7088a81b5aec7f776160b2d83a4b9b3c998ebec64de562428da35714a; output-bytes=27; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G17: (b11 follow-up) B22's ownership check lists and ignores untracked files outside the WP-021 paths (a planted WP-002 raw yaml path), so old untracked output in the bor working copy no longer fails it (the strict side, E_UNTRACKED_OUTSIDE, is a G13 row)
  CHECK: node tools/gates/wp-021/check-owns.mjs --extra-untracked tests/gates/WP-002/evidence/fh/raw/planted-yaml/a.yaml
  EXPECT: /^NOTE \d+ untracked file\(s\) outside the OWNS paths ignored[\s\S]*^OWNS OK files=\d+/m
  EVIDENCE: automatic-evidence=v1; definition-sha256=b4358ddc0a4a0e0637f5bb4d8fc7d6e11e9906f7e4ef54350ff0b8ca2d59af14; exit=0; EXPECT=matched; output-sha256=f623c652ff4f7c248ded0c30b9d2ba2d6abed5157913a6080ddd6df1a8126a7c; output-bytes=157; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G18: (b11 follow-up) the session checker, run on the archived b11 evidence, flags exactly the b11 setup failure: encounter-live and aliases-filled not PASS, the stand-in's slot-start, live and spawn-1 not PASS and no alias-probe line, no save (so a re-run that repeats b11 cannot pass B7)
  CHECK: node tools/gates/wp-021/check-sessions.mjs --evidence tests/gates/WP-021/runs/b11/evidence --session make-a,make-b --must-flag E_REQUIRED,E_STANDIN,E_SAVE
  EXPECT: CONTROL FLAGGED E_REQUIRED,E_STANDIN,E_SAVE
  EVIDENCE: automatic-evidence=v1; definition-sha256=40cd488635dc64ff452c82e865362b478b6f7f4dd35e662de9847b8b5e92e4a6; exit=0; EXPECT=matched; output-sha256=38a926e2d28f1d4e1b51e46992b11fa20270e36f739b7536f89a0b965ed1640a; output-bytes=44; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G19: (b12 follow-up) the session checker judges keep-a by alias persistence, not by pre-save FormIDs: on the real b12 evidence it accepts keep-a, naming both renumbered refs (FF020545 to FF016F93, FF02054E to FF016F95) and the beat counter restored from the save, and not counting the harness's aliases-same FAIL (controls bad-keep-respawn, bad-keep-empty, bad-keep-drift and the good fixture in G13)
  CHECK: node tools/gates/wp-021/check-sessions.mjs --session keep-a
  EXPECT: /^ALIASES PERSIST keep-a vanilla FF020545->FF016F93 own FF02054E->FF016F95 beats_at_load=12 beats_here=60 [^\n]*not counted\)\n(?:[^\n]*\n)*SESSIONS OK keep-a$/m
  EVIDENCE: automatic-evidence=v1; definition-sha256=a11a39fab2cb69fe08bcf3986d56a43c8111930b384d643e91ed5764077fd06a; exit=0; EXPECT=matched; output-sha256=4cac817f4c15891631e358e6939843cb0de80c9565ebea19d82ae49a68309bff; output-bytes=227; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries

- [x] G20: (b12 follow-up) the alias-probe facts line of make-a and make-b is parsed field by field and holds slot0 (it was always in the log; a display cut at about 300 characters hid it); a line without slot0 is flagged (bad-probe in G13)
  CHECK: node tools/gates/wp-021/check-sessions.mjs --session make-a,make-b
  EXPECT: /^PROBE make-a enc0=ProbeSecondAlias\/ProbeSecondAlias enc1=None\/None enc2=None\/None slot0=StandInOwnBase\/StandInOwnBase\n(?:[^\n]*\n)*PROBE make-b [^\n]*slot0=StandInOwnBase\/StandInOwnBase\n(?:[^\n]*\n)*SESSIONS OK make-a,make-b$/m
  EVIDENCE: automatic-evidence=v1; definition-sha256=729f03fd4faff1f157cdd98e391495c49f29b4c7c7770cb69ca7bc2c011e5fec; exit=0; EXPECT=matched; output-sha256=322c381756d6eff544c771fdac39cf5a823eb4a5996b2da88db604158b33cfca; output-bytes=262; shell=/bin/sh; cwd=/home/user/wp-021c/repo; path=1ae1ba58680a/16 entries
