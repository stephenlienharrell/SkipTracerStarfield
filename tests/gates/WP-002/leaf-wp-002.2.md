# Gates: leaf-wp-002.2 WP-002 PC toolchain pin and dev setup (PC, bor, batch B1)

OWNS: docs/parts/WP-002/**, tests/gates/WP-002/evidence/**, tests/gates/WP-002/leaf-wp-002.2.md

Scope: every WP-002 acceptance clause, observed on bor from the evidence the B1 session writes to E:\SkipTracerDev\evidence\WP-002\ and copies to tests/gates/WP-002/evidence/ (file names and formats: tests/gates/WP-002/EVIDENCE-SPEC.md), plus docs/parts/WP-002/toolchain.md, ck-paths.md and first-hour.md. Notes: the WP-002 block is snapshotted whole in tests/gates/WP-002/wp-002-block.md; scripts and fixtures come from leaf-wp-002.1 (cloud), which must be VERIFIED first. Run on bor from the repo checkout E:\SkipTracerDev\repo\ in the shell recorded in shell.txt (pass --shell <gate_check_shell> unless it is default): node tools/unlazy/scripts/gate-check.mjs --root . --cwd . --timeout 1800 --reverify --approve tests/gates/WP-002/leaf-wp-002.2.md . A re-verify from another shell or PATH fails G38 and is not evidence. The computer-use approval tests G28 and G29 are manual (the orchestrator reads approval-tests.md; the crash test, formerly G30, moved to WP-008); every other clause is runnable. Rev 5 (2026-12-10): G39-G41 cover the ContentCatalog.txt backup/restore rule and the Pipeline.cache record; their evidence comes from one more shell-only dev session (docs/parts/WP-002/pc-followup-2.md).

- [x] G0: this ledger has zero lint errors (manual-gate warnings expected)
  CHECK: node tools/unlazy/scripts/gate-lint.mjs tests/gates/WP-002/leaf-wp-002.2.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ed58f240e64ee134140be67a6ea692566a993f56cf81a019cb71170fdc01fc0a; exit=0; EXPECT=matched; output-sha256=6a4feaa8af8834669dc2ee8071e6c826f027f724a2522b1a295ff0dee54ff58b; output-bytes=784; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G1: acceptance: the first step records the Remote Control shell and the Python launcher as the ones every PC gate runs from, before any other gate runs (shell.txt is earlier than every other evidence time)
  CHECK: node tools/gates/wp-002/check-shell.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: SHELL RECORDED FIRST
  EVIDENCE: automatic-evidence=v1; definition-sha256=1d515d2747443677c75b67d0bd7a5bd86704e720fe9465436621b96738822428; exit=0; EXPECT=matched; output-sha256=a06c6a84f04d78a22aba1d5a6d419cb2fbaefc23452eefc95af018c5d5d59726; output-bytes=21; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G2: acceptance: Node 16 or newer is on PATH in that shell, and the Node running this gate is the recorded one
  CHECK: node tools/gates/wp-002/check-node.mjs --evidence tests/gates/WP-002/evidence --live
  EXPECT: NODE ON PATH OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=32639a208dac822b53cd6fddf6bdf2c4a04f3ee44f12f8fd51effe029665ab5a; exit=0; EXPECT=matched; output-sha256=4d138eac0239e9cc87c8a87200c8015f620005b5cf4b06eae791e516e31cbeb0; output-bytes=16; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G3: acceptance (contract rev 7): every tool in §2.11 is installed at a recorded version that meets its §2.11 target (version listing tool-versions.json, targets parsed from pins-2.11.md; SF1Edit re-hashed live); the drvictorvs MO2 Starfield plugin fix is skipped (Stephen option a, 2026-12-09), recorded as its row's object with status "skipped (option a)", the same wording as G15
  CHECK: node tools/gates/wp-002/check-tool-versions.mjs --evidence tests/gates/WP-002/evidence --live
  EXPECT: TOOL VERSIONS MATCH 2.11
  EVIDENCE: automatic-evidence=v1; definition-sha256=64a40853af5cd2d47213209cca47bcda4c1409aa3179096907e978a72b6041cd; exit=0; EXPECT=matched; output-sha256=08d401602320b7315472e7411748cf6d7a35fd253ec78cb58e79216fb625d237; output-bytes=25; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G4: acceptance: free space on E: was measured before the game copy and was enough for the copy
  CHECK: node tools/gates/wp-002/check-freespace.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: FREE SPACE MEASURED AND ENOUGH
  EVIDENCE: automatic-evidence=v1; definition-sha256=27fcc86bbf430fd1cd9c16a2683717a34d5c682427ef6ef3a7ac22cd87783d54; exit=0; EXPECT=matched; output-sha256=3b223bbf922cf7cfea501b750cf998857a68bc72ca9a826bf8a4a2d239aa08ce; output-bytes=31; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G5: acceptance: the CK launches from the dev copy through MO2 and loads Starfield.esm and SFBGS003.esm
  CHECK: node tools/gates/wp-002/check-ck-launch.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: CK LAUNCH OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=9b6ca89acc92b94f67d85eb9b2d9afad0e9aa753e858f8258ba18b587d527bed; exit=0; EXPECT=matched; output-sha256=31f61a2b253ffd1241be066d6f44a2e2c9a7a9ea62a41744cca9567cecfe6d24; output-bytes=13; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G6: acceptance: SF1Edit runs read-only (dev copy Data, load finished, nothing saved, MO2 overwrite empty after)
  CHECK: node tools/gates/wp-002/check-sf1edit-readonly.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: SF1EDIT READ-ONLY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ecc748051a1fe164bf5ae9f8ade770cd1756e53df9342bb7ec4ba3aa63df626c; exit=0; EXPECT=matched; output-sha256=99acf9170d6f9a841791a7d3d65f747f0c4862bba93c6dfbae27a4d352292075; output-bytes=21; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G7: check-sf1edit-readonly still flags fixtures/bad-sf1edit-overwrite on bor (positive control for the absence check above)
  CHECK: node tools/gates/wp-002/check-sf1edit-readonly.mjs --evidence tests/gates/WP-002/fixtures/bad-sf1edit-overwrite --must-flag E_OVERWRITE
  EXPECT: CONTROL FLAGGED E_OVERWRITE
  EVIDENCE: automatic-evidence=v1; definition-sha256=db0e8f9ce481e05a0285ed9c06fed75a9cae24892700e8a6166446e4dd259912; exit=0; EXPECT=matched; output-sha256=932a7fd153962abac3d56e42ac85a13bd108ddb0522e02bf28c0ed60395e891b; output-bytes=122; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G8: acceptance: the Spriggit CLI prints its version
  CHECK: node tools/gates/wp-002/check-spriggit.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: SPRIGGIT PRINTS VERSION
  EVIDENCE: automatic-evidence=v1; definition-sha256=96f4df76fd24d8e519ff25d18a82b65cd070eef10e25f099e5a85eab7066969f; exit=0; EXPECT=matched; output-sha256=a07e32ebf0aa373418590060a9849ba76135c927792dcf1481b85878846736d2; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G9: acceptance: the owned Creations snapshot exists and its hash list matches the files (every file re-hashed live from the mod folder)
  CHECK: node tools/gates/wp-002/check-owned-snapshot.mjs --evidence tests/gates/WP-002/evidence --live
  EXPECT: OWNED SNAPSHOT MATCHES
  EVIDENCE: automatic-evidence=v1; definition-sha256=edb2b9e4002099be547d81e8b85a9ae27f61a38f95a9eab6c3c21328528a1e52; exit=0; EXPECT=matched; output-sha256=af46f1655a9963e5bc95d622b8a4d2130bb648437e79a72999c687558fe17aef; output-bytes=23; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G10: acceptance (§1.2 O11): whether the Remote Control session survives a two-hour idle is recorded
  CHECK: node tools/gates/wp-002/check-rc-idle.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: RC IDLE RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=cca79868b9d0e51bc0e834e12c475d11d4fc9a9499f2e68b694c372379351c42; exit=0; EXPECT=matched; output-sha256=bf2ae6e8325a3d3e8c1f9b7fdadebca398c22df74b42f2aa50141ebcd232bf81; output-bytes=17; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G11: acceptance (§1.2 N8): AgentCreationKit is absent
  CHECK: node tools/gates/wp-002/check-no-ack.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: NO AGENTCREATIONKIT
  EVIDENCE: automatic-evidence=v1; definition-sha256=c5f3687eee7328393903b258349a12ac91b511e341534eda7f793b0c28dd3e7e; exit=0; EXPECT=matched; output-sha256=54d43542ad8f99f5b2170e10a3a7edeadadbf77a1fd5c1c896b4c77de6b5c7c2; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G12: check-no-ack still flags fixtures/bad-ack-present on bor (positive control for the absence check above)
  CHECK: node tools/gates/wp-002/check-no-ack.mjs --evidence tests/gates/WP-002/fixtures/bad-ack-present --must-flag E_ACK_PRESENT
  EXPECT: CONTROL FLAGGED E_ACK_PRESENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=92d948a3ceaf8e8a75de9d91928be810935875499169140753de13de416db7f3; exit=0; EXPECT=matched; output-sha256=18bfa00433c3be74fc391b6afddb26764d827da6a1989fb08c2810f25baea1f9; output-bytes=157; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G13: acceptance (D220, N7, O4): Python with the py launcher, git without git-lfs, the Spriggit CLI and CKPE are installed under the recorded paths
  CHECK: node tools/gates/wp-002/check-install-paths.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: INSTALL PATHS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=199da18c9b2b5a766bc8997ff8f034fb2bf3d8808d80bd092acf3fb3ab594811; exit=0; EXPECT=matched; output-sha256=4c1a885e1ed30a815abe4205cc6d64be1d80704d1d5cb6de3a78c49f4ceb8b76; output-bytes=17; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G14: acceptance (D220, O4): the CK was installed or updated in the Steam folder before the game copy
  CHECK: node tools/gates/wp-002/check-ck-before-copy.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: CK UPDATED BEFORE COPY
  EVIDENCE: automatic-evidence=v1; definition-sha256=b43831a1194329d9f787ec887a99c88b4ea63800324648851d9a9eb7e1473c5c; exit=0; EXPECT=matched; output-sha256=9ba6b8ba8f0bf80c662f09ebe3185b063d902a99754b0f7f8c46233b2500c1ae; output-bytes=23; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G15: acceptance (D220, O7; contract rev 6): MO2 came from a fresh download; the drvictorvs plugin fix is skipped (Stephen option a, 2026-12-09: plugins.txt restored from a template instead), recorded in mo2-download.md as plugin_fix: skipped (option a); a fix download, if one is recorded instead, must be fresh too
  CHECK: node tools/gates/wp-002/check-mo2-fresh.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: MO2 FRESH DOWNLOAD
  EVIDENCE: automatic-evidence=v1; definition-sha256=afa2cf549cdcaf874507cf08fd763a453229343e203c24cad85a51f485bd3506; exit=0; EXPECT=matched; output-sha256=2b7342e558083efc52164ccb7ace019a0dd11fa12f6b19564c0d4e7e27b97489; output-bytes=19; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G16: acceptance (D220, O6): the Steam install path is recorded
  CHECK: node tools/gates/wp-002/check-steam-path.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: STEAM PATH RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=6b715d06f32ea40ab07d248ed3a110efea9fca601fbbe743747393a346c29036; exit=0; EXPECT=matched; output-sha256=5a41f066ce6d5de1c0a6d793d4099f1b2a524d2db7848066f5deabe76b1cfd13; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G17: acceptance (D220, N10): about the free space §1.2 N10 assumes on E: is confirmed by the measurement
  CHECK: node tools/gates/wp-002/check-freespace-n10.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: N10 FREE SPACE CONFIRMED
  EVIDENCE: automatic-evidence=v1; definition-sha256=05520d49552e2bdd8ab9e018068101b2354f8fd1085adb99d0402f80704bf649; exit=0; EXPECT=matched; output-sha256=08870bde1cade30674b4ce104402991fbdc8462ee36dce741f50468e5e1d471a; output-bytes=74; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G18: acceptance (D220, N9): the game build is recorded as the milestone pin
  CHECK: node tools/gates/wp-002/check-game-build.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: GAME BUILD PINNED
  EVIDENCE: automatic-evidence=v1; definition-sha256=b939dd917f788974563c1393c5794268d4a6750ddf102fad7dbcd3fb6dda6c9b; exit=0; EXPECT=matched; output-sha256=21fdd379eaf9934ca70d52a03a89a6dec55ee3b6a0852decebf3843f52c8d6a2; output-bytes=18; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G19: acceptance (plan/03): the dev setup matches plan/03 §3.1 and §3.3: profiles with lockedorder.txt, local saves and local INIs, and Starfield (dev) points at Starfield.exe
  CHECK: node tools/gates/wp-002/check-dev-setup.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: DEV SETUP MATCHES 3.1 3.3
  EVIDENCE: automatic-evidence=v1; definition-sha256=418625ac0047a52965b64e2f14229e57799fb077192119dde92a04556b49e8ea; exit=0; EXPECT=matched; output-sha256=72bb409658fd6abed5b283497fe8bd91e5d0086baddd99247e3008487a62598b; output-bytes=26; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G20: acceptance (plan/03): no SFSE file (sfse_loader.exe, Data\SFSE\, ASI or DLL plugins) in any dev profile or its mods
  CHECK: node tools/gates/wp-002/check-no-sfse.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: NO SFSE IN DEV
  EVIDENCE: automatic-evidence=v1; definition-sha256=23bd59058ae5dd141d861220274f4eec067ecde2ee8710ba2ebff410f2096985; exit=0; EXPECT=matched; output-sha256=f3c46033ee62c30d994c7cdd90f245c1e809c7604f227ac878ea636f55a11bec; output-bytes=15; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G21: check-no-sfse still flags fixtures/bad-sfse-loader on bor (positive control for the absence check above)
  CHECK: node tools/gates/wp-002/check-no-sfse.mjs --evidence tests/gates/WP-002/fixtures/bad-sfse-loader --must-flag E_SFSE_LOADER
  EXPECT: CONTROL FLAGGED E_SFSE_LOADER
  EVIDENCE: automatic-evidence=v1; definition-sha256=74cbfaf39415c42d11e17a8d263641824544662c98a466f1a6e80732c6fab963; exit=0; EXPECT=matched; output-sha256=5e5abcc82b836744b1b78e2a7d835ed0aaaae99bc487ab390ceffd5d435e1236; output-bytes=73; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G22: acceptance (plan/03; contract rev 6): nothing written under the Wabbajack instance (before and after listings of its top level and profiles folder, MO2\profiles\ on bor, equal in names, types, sizes and times; the older 2026-12-09 listing format is normalised to the same fields)
  CHECK: node tools/gates/wp-002/check-wabbajack-unchanged.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: WABBAJACK UNCHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=074b09d94cf7de4aea0cd6c43654031f1a72658519c458ecc4086657bce9ea2d; exit=0; EXPECT=matched; output-sha256=15f6e8e5a577061c406267ad4628db14043e6d03df15fd331cd81b63f7ae01e9; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G23: check-wabbajack-unchanged still flags fixtures/bad-wabbajack-changed on bor (positive control for the absence check above)
  CHECK: node tools/gates/wp-002/check-wabbajack-unchanged.mjs --evidence tests/gates/WP-002/fixtures/bad-wabbajack-changed --must-flag E_CHANGED
  EXPECT: CONTROL FLAGGED E_CHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=43007eb0f4fb8dd52ac992901d3469ceb1666140b441b43244bb4b0c4eaa9979; exit=0; EXPECT=matched; output-sha256=bf0546fcdf7af50e2e232c34e69f8a9e9befde6e3e24f625ce0e78c0af49de0d; output-bytes=93; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G24: acceptance (P-02, B2): the CK under MO2: SkTr-ck and SkipTracer-work exist, the CK saved a throwaway plugin with a quest-stage fragment and compiled a script, where each file landed is recorded in docs/parts/WP-002/ck-paths.md, and whether to start the CK from MO2 is settled
  CHECK: node tools/gates/wp-002/check-ck-paths.mjs --evidence tests/gates/WP-002/evidence --doc docs/parts/WP-002/ck-paths.md
  EXPECT: CK PATHS RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=42f1ab5249c26022353ad44e4be4a03693eb14279febf34d94b89a8a9c00290c; exit=0; EXPECT=matched; output-sha256=060783fa85dc335bbcab6c69a76326d0f25d18c35a4b2e5643cb2487bcbafa29; output-bytes=18; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G25: acceptance (P-02; contract rev 7): CreationKitCustom.ini as plan/03 §3.3 gives it and CKPE are installed and recorded; §3.3 names no keys and no path format, so the Papyrus folders may use / or \, and FaceGen export is either a FaceGen key in the ini or, when no CK ini on bor has one, the ckpe.md finding facegen_ini_key: none (searched: ...) naming the dev copy's CreationKit.ini (docs/parts/WP-002/gate-decisions.md)
  CHECK: node tools/gates/wp-002/check-ck-ini-ckpe.mjs --evidence tests/gates/WP-002/evidence --toolchain docs/parts/WP-002/toolchain.md
  EXPECT: CK INI AND CKPE RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=df193d7f87ee48e96867e7ef5ade84dfc3c6115f94a2ba2940f3a846aade48cd; exit=0; EXPECT=matched; output-sha256=362443c3f7c6c7f9ca95b96832057e9d10498a3381a043cfbefda70d5ff93450; output-bytes=25; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G26: plan/03 §3.3 WP-002 gate: with CKPE installed, Starfield.exe started from the dev copy loads no CKPE module
  CHECK: node tools/gates/wp-002/check-ckpe-not-in-game.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: NO CKPE MODULE IN GAME
  EVIDENCE: automatic-evidence=v1; definition-sha256=2af77173c0f1a3289b0edb70e59078e713fe4f5f497093e150819a5f4f746c26; exit=0; EXPECT=matched; output-sha256=e91a8496c9d12a7c25c3bc64b15d479a9c4d7a99c4178a7802bae2718be03219; output-bytes=23; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G27: check-ckpe-not-in-game still flags fixtures/bad-ckpe-in-game on bor (positive control for the absence check above)
  CHECK: node tools/gates/wp-002/check-ckpe-not-in-game.mjs --evidence tests/gates/WP-002/fixtures/bad-ckpe-in-game --must-flag E_CKPE_LOADED
  EXPECT: CONTROL FLAGGED E_CKPE_LOADED
  EVIDENCE: automatic-evidence=v1; definition-sha256=71b35536c32e3a3d668e9fa7928513ed53db9f4f19e50de7727866b80c6befa1; exit=0; EXPECT=matched; output-sha256=1720847186a250d400387d759fca7e1e3564184ddd9f1b08baa2eb6e0488131c; output-bytes=107; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G28: acceptance (final audit, computer-use test): approvals survive Starfield and MO2 exiting and relaunching, or the record says they do not; reviewer: the orchestrator reads approval-tests.md in the evidence folder, section relaunch (what was done, UTC times, result, bor screenshot paths)
  EVIDENCE: manual-review: orchestrator 2026-12-10, docs/parts/WP-002/gate-decisions.md

- [x] G29: acceptance (final audit, computer-use test): whether a shell screenshot or only a computer-use action resets the approval idle clock is recorded; reviewer: the orchestrator reads approval-tests.md, section idle clock
  EVIDENCE: manual-review: orchestrator 2026-12-10, docs/parts/WP-002/gate-decisions.md

Note (G30): moved to WP-008 under contract rev 8; the gate text is kept in docs/parts/WP-008/carried-gates.md. A crash approval test cannot be forced, so it is recorded at the first real crash in a later PC package.

- [x] G31: acceptance (P-55, N17): Stephen's real Saves folder and INIs hash equal before and after one full dev session, and the session's save landed in the profile (saves are profile-local)
  CHECK: node tools/gates/wp-002/check-real-saves.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: REAL SAVES AND INIS UNCHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=307de8a4205922f3b246840668f2884e61dabc2e30023b45f753cffea318fb34; exit=0; EXPECT=matched; output-sha256=c8a4e03026d2627ef52a1874bd6861d80b88f70bb39a7da061bc9a9b00190ffb; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G32: check-real-saves still flags fixtures/bad-real-ini-changed on bor (positive control for the absence check above)
  CHECK: node tools/gates/wp-002/check-real-saves.mjs --evidence tests/gates/WP-002/fixtures/bad-real-ini-changed --must-flag E_CHANGED
  EXPECT: CONTROL FLAGGED E_CHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=4c2e1e9d0dd296d2e59e1fd338374b35e344949501d7a2fd0fae45524c668b36; exit=0; EXPECT=matched; output-sha256=d7847521d549d93981e3ba18d75406746077d33ad4be970fa9769901f98a489e; output-bytes=88; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G33: acceptance (N11): SF1Edit is the one file Stephen named, its SHA-256 recorded
  CHECK: node tools/gates/wp-002/check-sf1edit-source.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: SF1EDIT IS THE NAMED FILE
  EVIDENCE: automatic-evidence=v1; definition-sha256=4cf78fb7ca47142cb4c484f288107a16f4aa498f424dc9981fa966996b014903; exit=0; EXPECT=matched; output-sha256=7329c23fdfd213c56dd5bea91b39e3098b257215927d4c3436c48313835ec0b8; output-bytes=26; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G34: acceptance (N13): SFBGS050.esm (Terran Armada) is present in the dev copy and listed in the owned snapshot
  CHECK: node tools/gates/wp-002/check-terran-armada.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: TERRAN ARMADA PRESENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=ae4f7c6d9b4cd5e0bac4a700cab2c9ea5724cfe26a38966cd78080ed1053fab1; exit=0; EXPECT=matched; output-sha256=5a5b357e32151d88d443f393279655f83de71cac7f6403a60fc38621c612e9e8; output-bytes=22; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G35: acceptance (N15): the night-run settings are recorded as set
  CHECK: node tools/gates/wp-002/check-night-settings.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: NIGHT SETTINGS SET
  EVIDENCE: automatic-evidence=v1; definition-sha256=6c656b93ed10064578f2b5c313f977f6e4e0cdc63055eb40f99af86ca2d6f2ea; exit=0; EXPECT=matched; output-sha256=7b14774fb899752889c21357befd05f45a3d25b992e7e0839d4a2988a3d929de; output-bytes=19; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G36: acceptance (N14): the list of installs that would need admin is empty or done by Stephen
  CHECK: node tools/gates/wp-002/check-admin-installs.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: ADMIN LIST EMPTY OR DONE
  EVIDENCE: automatic-evidence=v1; definition-sha256=fa0df1685f9780acec46a61d5218f15ee3c985f41bac769fa7f3ef66f627a67f; exit=0; EXPECT=matched; output-sha256=fe36ff0401cfc6b512664ce17da79353251a199f087f186740145984c3b31b92; output-bytes=25; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G37: acceptance (final audit §6): every first-hour test of §3.7 B1 step 0 has a recorded result and an existing evidence path in docs/parts/WP-002/first-hour.md (m0 contract rev 5: FH-8b is outside the row check and FH-4 may be recorded as blocked, both read from the WP-002 block snapshot)
  CHECK: node tools/gates/wp-002/check-first-hour.mjs --evidence tests/gates/WP-002/evidence --table docs/parts/WP-002/first-hour.md
  EXPECT: FIRST HOUR TABLE COMPLETE
  EVIDENCE: automatic-evidence=v1; definition-sha256=5d400235b2c2c1306e09afb308c8ee744ae227381cd6bca4ae8049770065991d; exit=0; EXPECT=matched; output-sha256=49c6cdafedb142841359e21a9941fc79c63f77da86cf5dcef1ee415387582cad; output-bytes=26; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G38: Outputs and §2.11: docs/parts/WP-002/toolchain.md fills every §2.11 Pinned cell with the recorded versions and every recorded-shell item, and its PATH digest is the PATH this gate runs under (the recorded shell)
  CHECK: node tools/gates/wp-002/check-toolchain-part.mjs --evidence tests/gates/WP-002/evidence --part docs/parts/WP-002/toolchain.md --current-path
  EXPECT: TOOLCHAIN PART FILLED
  EVIDENCE: automatic-evidence=v1; definition-sha256=832f11fc03475732faa9d4c4b1f153d84ff09a2d2a0d2d85d69136c203b0e22a; exit=0; EXPECT=matched; output-sha256=e01369a76fcb30a2d3ccbb2389e5ff966a059c4881d1a6b0eb2ccd3d47433947; output-bytes=22; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G39: acceptance (m0 contract rev 5, FH-11, plan/03 §2 rule 11): the hash listings of the dev session also cover %LOCALAPPDATA%\Starfield\ContentCatalog.txt: it was copied to a folder under E:\SkipTracerBackup\ before the dev session and restored after it, and its hash after the restore equals its hash before the session
  CHECK: node tools/gates/wp-002/check-contentcatalog.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: CONTENTCATALOG BACKED UP AND RESTORED
  EVIDENCE: automatic-evidence=v1; definition-sha256=7b75201237a09b55e6cee56b7ae9c868d6d89b7bae602d3142fca83bd4bf35ba; exit=0; EXPECT=matched; output-sha256=3e5af51e8455c9e15fa64a5496ddc3efae8c64d8e37971ce1a140af946b084a9; output-bytes=89; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G40: check-contentcatalog still flags fixtures/bad-cc-restore-differs on bor (positive control: a restored hash that differs from the pre-session hash)
  CHECK: node tools/gates/wp-002/check-contentcatalog.mjs --evidence tests/gates/WP-002/fixtures/bad-cc-restore-differs --must-flag E_CHANGED
  EXPECT: CONTROL FLAGGED E_CHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=3a36affbcc60f186969b983955811b0002fd39c01a1285b24ae76dc9b50b5891; exit=0; EXPECT=matched; output-sha256=6a650a0a197afc25ce990669a441aebc8db7fdb75ba6c190b7c7c5fbc90c8ac7; output-bytes=188; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G41: acceptance (milestone-zero contract revision five): Pipeline.cache is backed up the same way (in the same E:\SkipTracerBackup\ folder, hash recorded) but not restored and left out of the equality check, because both installs rebuild it; reviewer: the orchestrator reads the localappdata session record (its pipeline_cache line) and the localappdata backup and after listings in the evidence folder
  EVIDENCE: manual-review: orchestrator 2026-12-10, docs/parts/WP-002/gate-decisions.md (G41)

