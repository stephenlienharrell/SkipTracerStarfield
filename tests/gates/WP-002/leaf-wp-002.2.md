# Gates: leaf-wp-002.2 WP-002 PC toolchain pin and dev setup (PC, bor, batch B1)

OWNS: docs/parts/WP-002/**, tests/gates/WP-002/evidence/**, tests/gates/WP-002/leaf-wp-002.2.md

Scope: every WP-002 acceptance clause, observed on bor from the evidence the B1 session writes to E:\SkipTracerDev\evidence\WP-002\ and copies to tests/gates/WP-002/evidence/ (file names and formats: tests/gates/WP-002/EVIDENCE-SPEC.md), plus docs/parts/WP-002/toolchain.md, ck-paths.md and first-hour.md. Notes: the WP-002 block is snapshotted whole in tests/gates/WP-002/wp-002-block.md; scripts and fixtures come from leaf-wp-002.1 (cloud), which must be VERIFIED first. Run on bor from the repo checkout E:\SkipTracerDev\repo\ in the shell recorded in shell.txt (pass --shell <gate_check_shell> unless it is default): node tools/unlazy/scripts/gate-check.mjs --root . --cwd . --timeout 1800 --reverify --approve .unlazy/m0/gates/leaf-wp-002.2.md . A re-verify from another shell or PATH fails G38 and is not evidence. The three computer-use approval tests are manual (the orchestrator reads approval-tests.md); every other clause is runnable.

- [ ] G0: this ledger has zero lint errors (manual-gate warnings expected)
  CHECK: node tools/unlazy/scripts/gate-lint.mjs .unlazy/m0/gates/leaf-wp-002.2.md
  EXPECT: LINT OK
  EVIDENCE: pending

- [ ] G1: acceptance: the first step records the Remote Control shell and the Python launcher as the ones every PC gate runs from, before any other gate runs (shell.txt is earlier than every other evidence time)
  CHECK: node tools/gates/wp-002/check-shell.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: SHELL RECORDED FIRST
  EVIDENCE: pending

- [ ] G2: acceptance: Node 16 or newer is on PATH in that shell, and the Node running this gate is the recorded one
  CHECK: node tools/gates/wp-002/check-node.mjs --evidence tests/gates/WP-002/evidence --live
  EXPECT: NODE ON PATH OK
  EVIDENCE: pending

- [ ] G3: acceptance: every tool in §2.11 is installed at a recorded version that meets its §2.11 target (version listing tool-versions.json, targets parsed from pins-2.11.md; SF1Edit re-hashed live)
  CHECK: node tools/gates/wp-002/check-tool-versions.mjs --evidence tests/gates/WP-002/evidence --live
  EXPECT: TOOL VERSIONS MATCH 2.11
  EVIDENCE: pending

- [ ] G4: acceptance: free space on E: was measured before the game copy and was enough for the copy
  CHECK: node tools/gates/wp-002/check-freespace.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: FREE SPACE MEASURED AND ENOUGH
  EVIDENCE: pending

- [ ] G5: acceptance: the CK launches from the dev copy through MO2 and loads Starfield.esm and SFBGS003.esm
  CHECK: node tools/gates/wp-002/check-ck-launch.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: CK LAUNCH OK
  EVIDENCE: pending

- [ ] G6: acceptance: SF1Edit runs read-only (dev copy Data, load finished, nothing saved, MO2 overwrite empty after)
  CHECK: node tools/gates/wp-002/check-sf1edit-readonly.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: SF1EDIT READ-ONLY OK
  EVIDENCE: pending

- [ ] G7: check-sf1edit-readonly still flags fixtures/bad-sf1edit-overwrite on bor (positive control for the absence check above)
  CHECK: node tools/gates/wp-002/check-sf1edit-readonly.mjs --evidence tests/gates/WP-002/fixtures/bad-sf1edit-overwrite --must-flag E_OVERWRITE
  EXPECT: CONTROL FLAGGED E_OVERWRITE
  EVIDENCE: pending

- [ ] G8: acceptance: the Spriggit CLI prints its version
  CHECK: node tools/gates/wp-002/check-spriggit.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: SPRIGGIT PRINTS VERSION
  EVIDENCE: pending

- [ ] G9: acceptance: the owned Creations snapshot exists and its hash list matches the files (every file re-hashed live from the mod folder)
  CHECK: node tools/gates/wp-002/check-owned-snapshot.mjs --evidence tests/gates/WP-002/evidence --live
  EXPECT: OWNED SNAPSHOT MATCHES
  EVIDENCE: pending

- [ ] G10: acceptance (§1.2 O11): whether the Remote Control session survives a two-hour idle is recorded
  CHECK: node tools/gates/wp-002/check-rc-idle.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: RC IDLE RECORDED
  EVIDENCE: pending

- [ ] G11: acceptance (§1.2 N8): AgentCreationKit is absent
  CHECK: node tools/gates/wp-002/check-no-ack.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: NO AGENTCREATIONKIT
  EVIDENCE: pending

- [ ] G12: check-no-ack still flags fixtures/bad-ack-present on bor (positive control for the absence check above)
  CHECK: node tools/gates/wp-002/check-no-ack.mjs --evidence tests/gates/WP-002/fixtures/bad-ack-present --must-flag E_ACK_PRESENT
  EXPECT: CONTROL FLAGGED E_ACK_PRESENT
  EVIDENCE: pending

- [ ] G13: acceptance (D220, N7, O4): Python with the py launcher, git without git-lfs, the Spriggit CLI and CKPE are installed under the recorded paths
  CHECK: node tools/gates/wp-002/check-install-paths.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: INSTALL PATHS OK
  EVIDENCE: pending

- [ ] G14: acceptance (D220, O4): the CK was installed or updated in the Steam folder before the game copy
  CHECK: node tools/gates/wp-002/check-ck-before-copy.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: CK UPDATED BEFORE COPY
  EVIDENCE: pending

- [ ] G15: acceptance (D220, O7): MO2 and the plugin fix came from a fresh download
  CHECK: node tools/gates/wp-002/check-mo2-fresh.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: MO2 FRESH DOWNLOAD
  EVIDENCE: pending

- [ ] G16: acceptance (D220, O6): the Steam install path is recorded
  CHECK: node tools/gates/wp-002/check-steam-path.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: STEAM PATH RECORDED
  EVIDENCE: pending

- [ ] G17: acceptance (D220, N10): about the free space §1.2 N10 assumes on E: is confirmed by the measurement
  CHECK: node tools/gates/wp-002/check-freespace-n10.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: N10 FREE SPACE CONFIRMED
  EVIDENCE: pending

- [ ] G18: acceptance (D220, N9): the game build is recorded as the milestone pin
  CHECK: node tools/gates/wp-002/check-game-build.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: GAME BUILD PINNED
  EVIDENCE: pending

- [ ] G19: acceptance (plan/03): the dev setup matches plan/03 §3.1 and §3.3: profiles with lockedorder.txt, local saves and local INIs, and Starfield (dev) points at Starfield.exe
  CHECK: node tools/gates/wp-002/check-dev-setup.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: DEV SETUP MATCHES 3.1 3.3
  EVIDENCE: pending

- [ ] G20: acceptance (plan/03): no SFSE file (sfse_loader.exe, Data\SFSE\, ASI or DLL plugins) in any dev profile or its mods
  CHECK: node tools/gates/wp-002/check-no-sfse.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: NO SFSE IN DEV
  EVIDENCE: pending

- [ ] G21: check-no-sfse still flags fixtures/bad-sfse-loader on bor (positive control for the absence check above)
  CHECK: node tools/gates/wp-002/check-no-sfse.mjs --evidence tests/gates/WP-002/fixtures/bad-sfse-loader --must-flag E_SFSE_LOADER
  EXPECT: CONTROL FLAGGED E_SFSE_LOADER
  EVIDENCE: pending

- [ ] G22: acceptance (plan/03): nothing written under the Wabbajack instance (before and after listings of its top level and profiles equal)
  CHECK: node tools/gates/wp-002/check-wabbajack-unchanged.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: WABBAJACK UNCHANGED
  EVIDENCE: pending

- [ ] G23: check-wabbajack-unchanged still flags fixtures/bad-wabbajack-changed on bor (positive control for the absence check above)
  CHECK: node tools/gates/wp-002/check-wabbajack-unchanged.mjs --evidence tests/gates/WP-002/fixtures/bad-wabbajack-changed --must-flag E_CHANGED
  EXPECT: CONTROL FLAGGED E_CHANGED
  EVIDENCE: pending

- [ ] G24: acceptance (P-02, B2): the CK under MO2: SkTr-ck and SkipTracer-work exist, the CK saved a throwaway plugin with a quest-stage fragment and compiled a script, where each file landed is recorded in docs/parts/WP-002/ck-paths.md, and whether to start the CK from MO2 is settled
  CHECK: node tools/gates/wp-002/check-ck-paths.mjs --evidence tests/gates/WP-002/evidence --doc docs/parts/WP-002/ck-paths.md
  EXPECT: CK PATHS RECORDED
  EVIDENCE: pending

- [ ] G25: acceptance (P-02): CreationKitCustom.ini as plan/03 §3.3 gives it and CKPE are installed and recorded
  CHECK: node tools/gates/wp-002/check-ck-ini-ckpe.mjs --evidence tests/gates/WP-002/evidence --toolchain docs/parts/WP-002/toolchain.md
  EXPECT: CK INI AND CKPE RECORDED
  EVIDENCE: pending

- [ ] G26: plan/03 §3.3 WP-002 gate: with CKPE installed, Starfield.exe started from the dev copy loads no CKPE module
  CHECK: node tools/gates/wp-002/check-ckpe-not-in-game.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: NO CKPE MODULE IN GAME
  EVIDENCE: pending

- [ ] G27: check-ckpe-not-in-game still flags fixtures/bad-ckpe-in-game on bor (positive control for the absence check above)
  CHECK: node tools/gates/wp-002/check-ckpe-not-in-game.mjs --evidence tests/gates/WP-002/fixtures/bad-ckpe-in-game --must-flag E_CKPE_LOADED
  EXPECT: CONTROL FLAGGED E_CKPE_LOADED
  EVIDENCE: pending

- [ ] G28: acceptance (final audit, computer-use test): approvals survive Starfield and MO2 exiting and relaunching, or the record says they do not; reviewer: the orchestrator reads approval-tests.md in the evidence folder, section relaunch (what was done, UTC times, result, bor screenshot paths)
  EVIDENCE: pending

- [ ] G29: acceptance (final audit, computer-use test): whether a shell screenshot or only a computer-use action resets the approval idle clock is recorded; reviewer: the orchestrator reads approval-tests.md, section idle clock
  EVIDENCE: pending

- [ ] G30: acceptance (final audit, computer-use test): approvals after a game crash are recorded at the first real crash, not forced; reviewer: the orchestrator reads approval-tests.md, section crash
  EVIDENCE: pending

- [ ] G31: acceptance (P-55, N17): Stephen's real Saves folder and INIs hash equal before and after one full dev session, and the session's save landed in the profile (saves are profile-local)
  CHECK: node tools/gates/wp-002/check-real-saves.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: REAL SAVES AND INIS UNCHANGED
  EVIDENCE: pending

- [ ] G32: check-real-saves still flags fixtures/bad-real-ini-changed on bor (positive control for the absence check above)
  CHECK: node tools/gates/wp-002/check-real-saves.mjs --evidence tests/gates/WP-002/fixtures/bad-real-ini-changed --must-flag E_CHANGED
  EXPECT: CONTROL FLAGGED E_CHANGED
  EVIDENCE: pending

- [ ] G33: acceptance (N11): SF1Edit is the one file Stephen named, its SHA-256 recorded
  CHECK: node tools/gates/wp-002/check-sf1edit-source.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: SF1EDIT IS THE NAMED FILE
  EVIDENCE: pending

- [ ] G34: acceptance (N13): SFBGS050.esm (Terran Armada) is present in the dev copy and listed in the owned snapshot
  CHECK: node tools/gates/wp-002/check-terran-armada.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: TERRAN ARMADA PRESENT
  EVIDENCE: pending

- [ ] G35: acceptance (N15): the night-run settings are recorded as set
  CHECK: node tools/gates/wp-002/check-night-settings.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: NIGHT SETTINGS SET
  EVIDENCE: pending

- [ ] G36: acceptance (N14): the list of installs that would need admin is empty or done by Stephen
  CHECK: node tools/gates/wp-002/check-admin-installs.mjs --evidence tests/gates/WP-002/evidence
  EXPECT: ADMIN LIST EMPTY OR DONE
  EVIDENCE: pending

- [ ] G37: acceptance (final audit §6): every first-hour test of §3.7 B1 step 0 has a recorded result and an existing evidence path in docs/parts/WP-002/first-hour.md
  CHECK: node tools/gates/wp-002/check-first-hour.mjs --evidence tests/gates/WP-002/evidence --table docs/parts/WP-002/first-hour.md
  EXPECT: FIRST HOUR TABLE COMPLETE
  EVIDENCE: pending

- [ ] G38: Outputs and §2.11: docs/parts/WP-002/toolchain.md fills every §2.11 Pinned cell with the recorded versions and every recorded-shell item, and its PATH digest is the PATH this gate runs under (the recorded shell)
  CHECK: node tools/gates/wp-002/check-toolchain-part.mjs --evidence tests/gates/WP-002/evidence --part docs/parts/WP-002/toolchain.md --current-path
  EXPECT: TOOLCHAIN PART FILLED
  EVIDENCE: pending
