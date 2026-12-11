# Gates: leaf-wp-007.2 WP-007 build and packaging pipeline v0 (bor: real build, override build, SF1Edit, tag zip, packed-clean install, VO-26 export)

OWNS: tests/gates/WP-007/leaf-wp-007.2.md, tests/gates/WP-007/evidence/**, docs/parts/WP-007/bor-results.md

Scope: on bor (E:\SkipTracerDev\repo, cmd.exe as WP-002 recorded, Node from PATH, Python only through .venv\Scripts\python.exe), the run of docs/parts/WP-007/bor-run.md: the real tools/build.ps1 with PapyrusCompiler, Archive2 and SF1Edit from bor's E:\SkipTracerDev\build.config.json (updated once with tools/build/config-update.mjs), two dev builds from the same commit, the refusal and the deliberate override build, the SF1Edit report on the override plugin, a local test tag built once into E:\SkipTracerDev\dist (the tag is never pushed; release tags are the orchestrator's), the packed-clean install of that stored zip into a recreated SkTr-fresh with one game session (tests/gates/WP-007/bor/wp007_fresh.py; the WP-005 harness gives the home ship and quits the game), and the VO-26 SF1Edit INFO export with the voice listing of the game's voice archives. Captured outputs come from tools/gates/wp-007/capture.mjs (last line EXIT=<code>). Each gate's description starts with its window class: "(windowless)" runs from a shell while Stephen uses the PC; "(PC free)" needs evidence from a session that opens SF1Edit or the game, which runs only after Stephen says "PC free" (the CHECK itself only reads evidence files). The WP-007 block and the clause-to-gate map are in .unlazy/m0/gates/leaf-wp-007.1.md and tests/gates/WP-007/wp-007-block.md. No manual gates.

- [x] B0: (windowless) this ledger passes strict lint with no error and no warning
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-007/leaf-wp-007.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=fe4fdc0c3a2328291d061b02ef58359befaafa33b65877349ddb404c046e6f1f; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B1: (windowless) bor's build config E:\SkipTracerDev\build.config.json holds every key tools/build.ps1 reads (python, esmFrom and harvestManifest added by config-update.mjs), no -release or -final argument, every path under E:\SkipTracerDev (bor-run A1)
  CHECK: node tools/gates/wp-007/check-build-config.mjs E:\SkipTracerDev\build.config.json tools/build.ps1
  EXPECT: BUILD CONFIG OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=5ddede1c3dfd50b299b2929fa41c2eefc3921104811aa9b17c594a1f7bfbbca8; exit=0; EXPECT=matched; output-sha256=4707b4d8243589c7c4e338ec488f15e2fb0d827e2414f0fcff282c4f738345ca; output-bytes=294; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B2: (windowless) the Node BA2 reader the read-back and the package lint use reads every SFBGS003*.ba2 of the game (known version, GNRL or DX10, a name table), the bor confirmation of tools/build/ba2.mjs's format assumption (bor-run A2)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs vanilla-ba2 --data "E:\SkipTracerDev\Stock Game\Data"
  EXPECT: /VANILLA BA2 OK archives=[1-9]/
  EVIDENCE: automatic-evidence=v1; definition-sha256=1ae230b148d2fc2d93e9072e11101aded12f0ebc65038087da821bf0cb8ddc4b; exit=0; EXPECT=matched; output-sha256=b5cbd46d4162f0d33fda65b6e87e82078d4be546f6bb85970c0ad2fbc910525a; output-bytes=399; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B3: (windowless) build.ps1 -Release on bor stops with exit 3 before anything is compiled (P-01; bor-run A3)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs exit tests/gates/WP-007/evidence/build-refusal.txt --code 3 --expect refused
  EXPECT: EXIT OK code=3
  EVIDENCE: automatic-evidence=v1; definition-sha256=53d0e6fdd0eb2d1ec811998a6f5689bae556219a162ae08fa3c295e7af3529d1; exit=0; EXPECT=matched; output-sha256=ff358d878eec9e7a7b2359c84edbaf6e3d8866eaaba5e63c55e20ee500461b8f; output-bytes=15; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B4: (windowless) a dev build from a clean checkout with the real PapyrusCompiler and Archive2 (-SkipXEdit) runs every step and ends BUILD OK: generator ESM, input hashes, compile without -release or -final, Node header check, lint, closure, debug records gate, staging lint, asset closures, Archive2 with read-back, package lint and manifest (bor-run A4)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs build-log tests/gates/WP-007/evidence/build-dev1.txt
  EXPECT: /BUILD LOG OK version=dev-[0-9a-f]{7}/
  EVIDENCE: automatic-evidence=v1; definition-sha256=555f071459785ce84bada18cd982cdd451cba50f017bd16c0146ebcd1fc87e4b; exit=0; EXPECT=matched; output-sha256=6c80131ec00f8a374f49493497af9b23fcec59a05afab97e1b48da0d0a6a803c; output-bytes=44; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B5: (windowless) the generator is deterministic on bor: a second dev build of the same commit gives the same SkipTracer.esm SHA-256 as the first, equal to plugin/SkipTracer.esm.sha256 (bor-run A4, A5)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs determinism tests/gates/WP-007/evidence/build-summary-dev1.json tests/gates/WP-007/evidence/build-summary-dev2.json --record plugin/SkipTracer.esm.sha256
  EXPECT: GENERATOR DETERMINISTIC sha256=
  EVIDENCE: automatic-evidence=v1; definition-sha256=2fe516dca145c39b709e42dcc4bf1a18449226973e863288041509b72e26b1c3; exit=0; EXPECT=matched; output-sha256=0ee0678553e871d283ec4a0053adc0b43f73720c38ca27ea6ea00fc5b27ef514; output-bytes=44; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B6: (windowless) acceptance "the build fails on purpose when a test record overrides a vanilla record": a build of SkipTracer.esm with one copied Starfield.esm GLOB record (prepare-override.mjs; esmFrom folder, its own harvest manifest) stops with exit 6 at the Node header check, which names the override (bor-run A6)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs override-build tests/gates/WP-007/evidence/build-override.txt
  EXPECT: OVERRIDE BUILD STOPPED code=6
  EVIDENCE: automatic-evidence=v1; definition-sha256=fa3f0755bbd8f06b8edd67f8ea15bdbcad73b6b449dd80eb1cec0c4f0b9dad7d; exit=0; EXPECT=matched; output-sha256=b1314f602fe3427f7ad24cc9717889280eb9822e2d13148d52461bc0b73f4c21; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B7: (PC free) the SF1Edit report gate also fails on that override: sktr_xedit.py --gate on SkTr_Proto_WP007.esm (the same bytes, in the MO2 mod SkTr-Proto-WP007, on for this run only) exits 8 and the report counts OVERRIDES of 1 or more (bor-run B1)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs xedit-override tests/gates/WP-007/evidence/xedit-override-run.txt tests/gates/WP-007/evidence/xedit-override-report.txt --file SkTr_Proto_WP007.esm
  EXPECT: /XEDIT OVERRIDE SEEN overrides=[1-9]/
  EVIDENCE: automatic-evidence=v1; definition-sha256=ba3cdf7d55930140292dba00508690acc1a4c5fe691ab304020f04d5941bb875; exit=0; EXPECT=matched; output-sha256=4289cae37bc079b840693a0761d6015732744aaf02f6a6fb338df58f5aee9f69; output-bytes=32; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B8: (PC free) acceptance "from a clean checkout one command produces the zip": build.ps1 -Tag wp007-build-test-1 (a git worktree of the tag) runs every step including the SF1Edit report gate (REPORT LINE OK) and writes the zip into E:\SkipTracerDev\dist\wp007-build-test-1 (bor-run B2)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs build-log tests/gates/WP-007/evidence/build-tag.txt --tag wp007-build-test-1 --xedit
  EXPECT: BUILD LOG OK version=wp007-build-test-1
  EVIDENCE: automatic-evidence=v1; definition-sha256=8facbc2ed6fff4b17b90f50d5cd07154823b6b3ed97d81e0bac6609e0c2219cb; exit=0; EXPECT=matched; output-sha256=761bbad0aff62fc1fd2288bb5c7a94789a1a7c0f0efe96354abce41d046c1b51; output-bytes=51; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B9: (windowless) every Archive2 call of the tag build was PC only: -create= a .ba2, -root=, -format=General or DDS, -compression=Default or None (D205; bor-run B3)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs archive2-commands tests/gates/WP-007/evidence/archive2-commands.txt
  EXPECT: /ARCHIVE2 COMMANDS OK lines=[1-9]/
  EVIDENCE: automatic-evidence=v1; definition-sha256=ebec62e4a0750b8c5f9190eb669fe3543b1f51bc3ec0e0f2a56596a90e865a6b; exit=0; EXPECT=matched; output-sha256=e4b1d18a0538472427528875badfeab577f04a0af2bd55aedbe174ac95d36510; output-bytes=29; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B10: (windowless) the stored zip in the dist folder has the name and SHA-256 its build-summary.json records and holds only the plugin and its BA2s (TP-13; bor-run B3)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs zip E:\SkipTracerDev\dist\wp007-build-test-1\SkipTracer-wp007-build-test-1.zip --summary tests/gates/WP-007/evidence/build-summary-tag.json
  EXPECT: /STORED ZIP OK entries=[2-9]/
  EVIDENCE: automatic-evidence=v1; definition-sha256=12b32e6915586d30448386c9a5cbb81aac3b246e0db737d7057123a047fa00ef; exit=0; EXPECT=matched; output-sha256=39b420d6592ede47c0e9021a35ece16ae6f23d17755cc412082149c653f15de1; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B11: (windowless) a second build of the same tag stops with exit 9 before any step and leaves the stored zip as it was (tag-once rule, TP-13; bor-run B3)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs tag-once tests/gates/WP-007/evidence/build-tag-again.txt --tag wp007-build-test-1
  EXPECT: TAG ONCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0de5c372b225b78f7655600b7ab95106d1df8cb108f3c831f9f4e76633a3f299; exit=0; EXPECT=matched; output-sha256=63154d483ed10243b99ae2c364492722412ccea366b5434c1c570bfa3331e4ec; output-bytes=12; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B12: (windowless) SkTr-fresh is recreated from SkTr-vanilla with no dev mod, an empty overwrite and a StarfieldCustom.ini of only the three [Papyrus] lines, and the stored tagged zip (hash equal to its build-summary.json) is installed through tools/pc/sktr_mo2.py with every plugin of the zip active (plan/03 section 6.6; bor-run B4)
  CHECK: node tools/gates/wp-007/check-fresh.mjs tests/gates/WP-007/evidence/fresh --only profile
  EXPECT: FRESH PROFILE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ac7fa2f5cf15bee9ffe5592bfa45aa4306753025c60bf1418085981fed68d171; exit=0; EXPECT=matched; output-sha256=ec6320893229443393768ecbf7716fe9fe679d86216fb80ebcbd067654135391; output-bytes=17; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B13: (PC free) acceptance "the zip installed through MO2 loads with no errors": one game session in SkTr-fresh (coc start, WP-005 harness for the home ship) quits by itself after DONE with core-ready PASS and no FAIL, one [Core] init line per section 2.10 quest from the packed scripts, no missing-master, archive or SkTr script error, lists restored and overwrite empty (bor-run B5)
  CHECK: node tools/gates/wp-007/check-fresh.mjs tests/gates/WP-007/evidence/fresh
  EXPECT: FRESH INSTALL OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e8458cd5e597ef815bbc6a27d00485c99b21d50f95060dbaf98de5ac3e2d7ad9; exit=0; EXPECT=matched; output-sha256=f704d9eeba4e90e48c07cc476edf5e5f63461a79b44002778c598f77496d0ec5; output-bytes=17; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B14: (windowless) the console-safety lint passes the real scripts/Source on bor (Windows paths; bor-run A7)
  CHECK: node tools/gates/wp-007/check-lint.mjs --real scripts/Source
  EXPECT: LINT REAL OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=eac0141081367d856d191e865a8cae7e7734bca31903c320242af88be0d6321e; exit=0; EXPECT=matched; output-sha256=d278d94eac1c3b873f6a5f253f435817920f0bc4ef52a19bd3613d99c1f9e8ff; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B15: (PC free) VO-26: the read-only SF1Edit export of the reused vanilla INFOs (tools/xedit/SkTr_InfoExport.pas) and the voice listing of the game's voice archives pass the voice reference-integrity check for every WHOLE and PLAYER row of docs/dialogue-index.csv; the first run writes the baseline hashes the patch-watch row PW-VO26 compares against (bor-run B6)
  CHECK: node tools/build/voice-integrity.mjs --export tests/gates/WP-007/evidence/SkTr_InfoExport.txt --voices tests/gates/WP-007/evidence/voices-used.txt --baseline tests/gates/WP-007/evidence/vo26-baseline.json
  EXPECT: VOICE INTEGRITY OK rows=392
  EVIDENCE: automatic-evidence=v1; definition-sha256=37d46bd6d3cd0a608c659432478848e82dc53f1733633e7de2340c224ec5ce77; exit=0; EXPECT=matched; output-sha256=4cb87048a54f04991ab202c143ab17a4fd2573a1e8296fe660f6d178f6123985; output-bytes=53; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B16: (windowless) after every run: MO2 overwrite is empty and no profile enables the mod SkTr-Proto-WP007 or the plugin SkTr_Proto_WP007.esm (bor-run B7)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs hygiene --dev-root E:\SkipTracerDev
  EXPECT: /HYGIENE OK profiles=[1-9]/
  EVIDENCE: automatic-evidence=v1; definition-sha256=ace2ed2636bc54fb05a583a806f15b3e2bf1d5beb0367c52eda610ff4773ac2b; exit=0; EXPECT=matched; output-sha256=8fda277d161bc6d2ff7d8e4fa74ff32a996282f911b22e777071eb716e6c71f7; output-bytes=22; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B17: (windowless) the Python suites WP-007 touches pass on bor through the venv: tools/records, tools/pc, the WP-005 run driver, the WP-007 fresh-install runner and the PE-6 tests (bor-run A6)
  CHECK: node tools/gates/wp-007/run-py-tests.mjs
  EXPECT: /PY TESTS OK records=[0-9]+ pc=[0-9]+ wp005=[0-9]+ wp007=[0-9]+ pe6=[0-9]+/
  EVIDENCE: automatic-evidence=v1; definition-sha256=d0a31194ecee7fbb6675de35d687f856bfe03ea0492b52e711e963c77417d970; exit=0; EXPECT=matched; output-sha256=0a4a114b33efb935a5311fe3bf8befd73d2ee47ca72f7efd11b07f537454db92; output-bytes=55; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B18: (windowless) PE-6 on bor: sktr_records.py header through the venv refuses a one-master and a no-master plugin with E_MASTERS_EXACT and accepts the exact pair (bor-run A6)
  CHECK: node tools/gates/wp-007/check-records-header.mjs
  EXPECT: RECORDS HEADER EXACT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=14fc28ebcd9e7e86f5483533d05dda301c6600d9b9cafda70eb7f1723c486826; exit=0; EXPECT=matched; output-sha256=03adf379733511486e1489d38e195c2af5bd4f0fa5008b4970a68f991f8a2bf6; output-bytes=362; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries
