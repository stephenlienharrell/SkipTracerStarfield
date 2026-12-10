# Gates: leaf-wp-205.1 WP-205 text-only toolchain proof (PC shell only, bor, batch B1)

OWNS: docs/parts/WP-205/**, tests/gates/WP-205/**, tools/gates/wp-205/**, tools/pc/probe/**, tests/gates/WP-002/evidence/contentcatalog-*.txt, tests/gates/WP-002/evidence/pipeline-cache.md

Scope: every WP-205 acceptance clause (MASTER-PLAN v1.5 WP-205 block): one gate per probe P1-P11 with P2b-P2d, the results table with fallbacks, INI/ContentCatalog restore and empty overwrite around every dev launch, the research evidence column, no computer use, handbook lessons. Evidence lives in tests/gates/WP-205/evidence/<probe>/ (result.json + raw files). A probe that would need the screen is recorded FAILED or NEEDS-EYES with its fallback, never worked around. Run on bor from E:\SkipTracerDev\repo in a fresh cmd shell: set "PATH=E:\SkipTracerDev\Tools\node;E:\SkipTracerDev\Tools\PortableGit\cmd;%PATH%"&& node tools/unlazy/scripts/gate-check.mjs --root . --cwd E:\SkipTracerDev\repo --timeout 1800 --reverify --approve tests/gates/WP-205/leaf-wp-205.1.md . G18 reads the WP-205 session transcripts on bor (C:\Users\USER\.claude\projects\E--SFVoiceWork\), and G6 (capture PNGs), G7 (gzipped CK strings dump), G9 (.pex) and G22/G23 (fixture PNGs) read binaries that the repo does not track (D220; their sha256 are in tests/gates/WP-205/evidence/untracked-binaries.sha256), so those gates re-verify only on bor. G16 was rewritten on 2026-12-10 to the m0 contract rev 5 rule (backed up before, restored after, restored hash equal to the pre-session hash), with controls G31-G33; G16 and G31-G33 read only committed files, so the orchestrator ran them in the cloud (node tools/unlazy/scripts/gate-check.mjs --root . --cwd . --approve tests/gates/WP-205/leaf-wp-205.1.md, which runs only unmet gates); the next bor re-verify replaces that evidence. G18 was stale at c16494d (its CHECK was redacted to USER after it ran on bor, so its definition digest no longer matched); its second transcript path now uses %USERPROFILE% like the first, and it re-runs on bor only (docs/parts/WP-002/pc-followup-2.md).

- [x] G0: this ledger has zero lint findings in strict mode
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-205/leaf-wp-205.1.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=842c59503e5e0af7aea14c32951645570b64e09065cfd8c899792408d28dc367; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G1: acceptance: probe P1 has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: the Remote Control shell session vs Explorer's session and the input desktop
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P1
  EXPECT: PROBE P1 RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=662589cb9e9e7db196f321ec8d4953f7688b84172020fff327ba32e13e17dca6; exit=0; EXPECT=matched; output-sha256=31860a3649fc596fe18addda1ca7a68f4d72c86c4cc1437497d4f7a97cc21415; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G2: acceptance: probe P2 has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: the dev game test loop (bat start, harness PASS line in the user log, self quit)
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P2
  EXPECT: PROBE P2 RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=815aae3d11cc587116b2ba478a102f7297905be85db1a25a9048a6eefb413d5d; exit=0; EXPECT=matched; output-sha256=a3a5c240f8072af3c1edc9777e6d763ce26a1d3a607ee50457f0a483c6644a11; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G3: acceptance: probe P2b has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: load of a library save from the startup bat
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P2b
  EXPECT: PROBE P2b RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=cb0ef1b8b16a51cae07ba5f94943b7b0a0fbe953a738dacba59657de7db29684; exit=0; EXPECT=matched; output-sha256=bf9f9cbf1f2afd3d9d41a884f4f85f5bd2a0bf9ee9302ea30afac08a9ab67bf4; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G4: acceptance: probe P2c has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: Debug.ExecuteConsole in the retail build
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P2c
  EXPECT: PROBE P2c RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=769ac4cacc660fec26bfdf983b89f9b4d3b7c3bc01c43623c69ad3f5e559837b; exit=0; EXPECT=matched; output-sha256=8fb73d76f9de853f4a35c2f22b2a80f009e2eb257ede96b1e44947f924c85173; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G5: acceptance: probe P2d has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: game time passing from Papyrus with no input
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P2d
  EXPECT: PROBE P2d RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=fd320809ada9e092b147835806c7c9c7a7f73e5ebd74d8174ff432ec63d26708; exit=0; EXPECT=matched; output-sha256=8fb0dee16a68c0cb97c700c87f10745b3bb2afa4be0c467eb9d18ddfda4fd30b; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G6: acceptance: probe P3 has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: shell-only capture of the running game to a non-black PNG
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P3
  EXPECT: PROBE P3 RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=437b75b84a1cbc392326b952acd00cbce9650d8116cac3099834a48a85dba6ee; exit=0; EXPECT=matched; output-sha256=959aea2c37902d786a5f0ea4b8c3ccd29cf413dbb6f23bcd9b759be9cc83e007; output-bytes=63; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G7: acceptance: probe P4 has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: CK strings dump and the five headless CK switches
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P4
  EXPECT: PROBE P4 RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=7a24d4db2f8b6148ebf0eebdf7f101c809caf51308dffb99d4c9e024ffbe3517; exit=0; EXPECT=matched; output-sha256=ed98195a94776d41c5c6b206bc7a8b9f7800cef97b8c0960cac9b3c085fafc65; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G8: acceptance: probe P5 has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: records as code (Spriggit zero-diff round trip, Mutagen write + xEdit readback)
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P5
  EXPECT: PROBE P5 RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=411a566cbe67eae16f9d4ec9fbb1e6a0916398922ddc0b5e9b6a7033b6b1ffd6; exit=0; EXPECT=matched; output-sha256=1740564334acd12033f53e83682563b885c0142e6a385472b18ac2078a11c2c8; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G9: acceptance: probe P6 has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: PapyrusCompiler from the shell with the flags file, no -release
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P6
  EXPECT: PROBE P6 RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=bbc92285f0e2506c0f1a3bbfb7ef21d55e0b8586ce5d4b7c5a2f0cc3781fc7b6; exit=0; EXPECT=matched; output-sha256=199d46eeccae7e321a00eb168b9618f9438e773c954af72d8100d44f15e89330; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G10: acceptance: probe P7 has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: WwiseConsole help and convert-external-source of 1 then 250 WAVs
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P7
  EXPECT: PROBE P7 RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=c5589219dc229562b6e8b9fb790a42f89345e660f2f4cc3d1b8bfcb7aadbd5ce; exit=0; EXPECT=matched; output-sha256=d01ddacdf3f6178ae77940f9bc67cc320e8ff18396c697f4df89bb701cf8e41e; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G11: acceptance: probe P8 has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: LipGenerator/ffxc and -CompileFaceFXAnims .ffxanim output
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P8
  EXPECT: PROBE P8 RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=bdf019f75818196c331be2db804d7f0e43be3870c37efc7777e0a24903b8ac5d; exit=0; EXPECT=matched; output-sha256=7dd13957a4f3f44757724c5097d9a0c1616dc979811d411c41646f26098d5aad; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G12: acceptance: probe P9 has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: pywinauto UIA control-tree dumps of CK, MO2 and Wwise Launcher
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P9
  EXPECT: PROBE P9 RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=1c9ab6686d99cb49c1efb2b0aa4736ed791a645264d3781908ac5b76f30550a0; exit=0; EXPECT=matched; output-sha256=b789c8addf66b0df6e8b54794359c5f854f4e0425f7281005eb7a8490019c4cd; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G13: acceptance: probe P10 has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: MO2 run -e with MO2 closed, and the file-edit packed-clean install load order
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P10
  EXPECT: PROBE P10 RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=fca320f4197ef99cfc1ad7fc981898dbe2a6ee7fb24c3fa64b4eaf8955d9e170; exit=0; EXPECT=matched; output-sha256=f9fb7729102182b1c9fe4cb8278bfb811e66c03e33bbbc01540681836d02b6c7; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G14: acceptance: probe P11 has a recorded result (PROVEN/PARTIAL/FAILED/NEEDS-EYES), a command, its evidence files, a fallback unless PROVEN, and any PROVEN claim re-derived from the evidence: xEdit -autoexit exit code and -R log under a timeout wrapper
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/evidence --probe P11
  EXPECT: PROBE P11 RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=ce769df5629ae93c034334460e4359c7515984f9c8c696e706f1a2f374761a9f; exit=0; EXPECT=matched; output-sha256=a99582b26be834e3d94c63803b9d1fb7f20c15889a6bbb5542edd0eba6ba44b5; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G15: acceptance: docs/parts/WP-205/text-only-results.md has one row per probe equal to its result.json, with command and evidence path, and every PARTIAL/FAILED/NEEDS-EYES row names its fallback
  CHECK: node tools/gates/wp-205/check-table.mjs --doc docs/parts/WP-205/text-only-results.md --evidence tests/gates/WP-205/evidence
  EXPECT: RESULTS TABLE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=b0d183c461bdd3ed5d02e6476c22755814f8a1ff88ed0cfcb667b1fded3caf07; exit=0; EXPECT=matched; output-sha256=ab335c110bc13bc38b855dba71a2308bb78a397966511d5b5ea440c261cff9cc; output-bytes=29; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G16: acceptance (rule of m0 contract rev 5, plan/03 §2 rule 11): around every dev launch the dev profile INIs and lists and the real My Games INIs hash the same before and after, MO2 overwrite is empty after, and ContentCatalog.txt is either unchanged or, when a launch rewrote it, restored from the E:\SkipTracerBackup\ copy taken before its session with the restored hash equal to the pre-session hash (backed up before, restored after, equal hash; not "never changed")
  CHECK: node tools/gates/wp-205/check-restore.mjs --evidence tests/gates/WP-205/evidence/restore
  EXPECT: CATALOG RESTORED TO PRE-SESSION HASH, OTHER FILES UNCHANGED, OVERWRITE EMPTY
  EVIDENCE: automatic-evidence=v1; definition-sha256=c91e9c218ea4ae6330a7bc305a7791a51ee023d010c03c562da4eb25caa6ed63; exit=0; EXPECT=matched; output-sha256=85db4f4cd9aa0f5fed8f61dbd9220c499fa06147c8ae4cc20b6c1464bc5cad19; output-bytes=136; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G17: acceptance: the bor copy of the research file carries a bor result on every row a probe covers and on every section-4 check, equal to the probe result
  CHECK: node tools/gates/wp-205/check-research.mjs --doc docs/parts/WP-205/text-only-alternatives.bor.md --evidence tests/gates/WP-205/evidence
  EXPECT: RESEARCH EVIDENCE UPDATED
  EVIDENCE: automatic-evidence=v1; definition-sha256=909f9916972bf55a85997d0bcc50f3a07100b96978e63eef3c3b1279288a87c6; exit=0; EXPECT=matched; output-sha256=01072caedec8eb365dacbd46da57934de8ed4c9b3bbcd952bc41c79bbd75b2a0; output-bytes=46; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G18: acceptance: no computer-use tool call was made in this WP (both WP-205 session transcripts on bor: the first run and the windowless resume)
  CHECK: node tools/gates/wp-205/check-no-cu.mjs --transcript %USERPROFILE%/.claude/projects/E--SFVoiceWork/55e6524e-4167-459d-a85c-6610ffde4402.jsonl --transcript %USERPROFILE%/.claude/projects/E--SFVoiceWork/7aa4ab9d-5aec-45ee-87b9-8f4e539fa24a.jsonl
  EXPECT: NO COMPUTER USE IN WP
  EVIDENCE: automatic-evidence=v1; definition-sha256=5083d9c5d3468702c89582be413f62d39327a736dc983bd8d93ba700e18759e0; exit=0; EXPECT=matched; output-sha256=b0d356eb5cc08a56ec409055c96c83ce5a4268935ff232dac16d6842d2710ba0; output-bytes=44; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G19: acceptance: the general lessons of the WP are written for the handbook, at least one per probe group
  CHECK: node tools/gates/wp-205/check-lessons.mjs --doc docs/parts/WP-205/handbook-lessons.md
  EXPECT: LESSONS WRITTEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=bd0a661164f9bcd4cc2120cf3c8247053dd9f2974f010225c2e5f9b0c58a0097; exit=0; EXPECT=matched; output-sha256=e0e972f92a9170937fd1442176630a93d6b39e24523b9abb50324fecfbf9c85e; output-bytes=29; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G20: positive control: check-probe flags a FAILED probe with no fallback
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/fixtures/bad-no-fallback --probe P7 --must-flag E_NO_FALLBACK
  EXPECT: CONTROL FLAGGED E_NO_FALLBACK
  EVIDENCE: automatic-evidence=v1; definition-sha256=860de92c1de153e407019005732244ee439dbb8cea7d3d5d57efa36258c81f70; exit=0; EXPECT=matched; output-sha256=89c4747c3a97a75d88df499fb0f6d9b5d7cca0e91ce1e2121923cb1d7a185cca; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G21: positive control: check-probe flags a PROVEN game loop whose log lacks the PASS line
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/fixtures/bad-claim --probe P2 --must-flag E_CLAIM
  EXPECT: CONTROL FLAGGED E_CLAIM
  EVIDENCE: automatic-evidence=v1; definition-sha256=07d427057496627910e676a874e445b9b8b35f188c4f1e4541895c2eaad4215a; exit=0; EXPECT=matched; output-sha256=55a754d304f39f6d1ae8e7ccb6b3454668c11d887912e38051226d1b3c9145d3; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G22: positive control: check-probe flags an all-black capture PNG
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/fixtures/bad-black-png --probe P3 --must-flag E_CLAIM
  EXPECT: CONTROL FLAGGED E_CLAIM
  EVIDENCE: automatic-evidence=v1; definition-sha256=7a951707bc8b28132119de1ee6ea6da9a20ab5a55b17610d96fddf8ce6bdae63; exit=0; EXPECT=matched; output-sha256=55a754d304f39f6d1ae8e7ccb6b3454668c11d887912e38051226d1b3c9145d3; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G23: decoder control: check-probe passes a lit PNG (the black-PNG control is not a decoder failure)
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/fixtures/good-lit-png --probe P3
  EXPECT: P3 non-black fractions: 1.000
  EVIDENCE: automatic-evidence=v1; definition-sha256=39052fc093820695fb6499fbabe8aa19241df8e4106054aacb36dda72fa150a8; exit=0; EXPECT=matched; output-sha256=7f510ef1cad81715e9a62512d465cee96d585861c9ba7d31cc707cc028c2195e; output-bytes=57; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G24: positive control: check-probe flags a YAML round trip with a diff
  CHECK: node tools/gates/wp-205/check-probe.mjs --evidence tests/gates/WP-205/fixtures/bad-yaml-diff --probe P5 --must-flag E_CLAIM
  EXPECT: CONTROL FLAGGED E_CLAIM
  EVIDENCE: automatic-evidence=v1; definition-sha256=a42a3413ebf4cda5161e5f4d4654c380091469dbd3310d7399b8577dee62bf2a; exit=0; EXPECT=matched; output-sha256=55a754d304f39f6d1ae8e7ccb6b3454668c11d887912e38051226d1b3c9145d3; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G25: positive control: check-restore flags a ContentCatalog hash that changed and was never restored
  CHECK: node tools/gates/wp-205/check-restore.mjs --evidence tests/gates/WP-205/fixtures/bad-restore --must-flag E_CHANGED
  EXPECT: CONTROL FLAGGED E_CHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=69e78b38b7109dd6dc677e5da7851a53f57769d57b33c78a7de51200235e604b; exit=0; EXPECT=matched; output-sha256=f921f3e7ed4119da5b31e201ab7d2ac0b681451e780444bd41dfc4ea514c97bf; output-bytes=26; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G26: positive control: check-restore flags a non-empty overwrite
  CHECK: node tools/gates/wp-205/check-restore.mjs --evidence tests/gates/WP-205/fixtures/bad-restore --must-flag E_OVERWRITE
  EXPECT: CONTROL FLAGGED E_OVERWRITE
  EVIDENCE: automatic-evidence=v1; definition-sha256=6dc02247b4935ae43dc7e7905dd14e0cf4aed1c8ac740764812a645d122f8f2a; exit=0; EXPECT=matched; output-sha256=313d54117ff5285810451434184a9b3b9350ece1d49cef03c83e232f490d052e; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G27: positive control: check-table flags a FAILED row with no fallback
  CHECK: node tools/gates/wp-205/check-table.mjs --doc tests/gates/WP-205/fixtures/bad-table/results.md --evidence tests/gates/WP-205/fixtures/bad-table/evidence --must-flag E_NO_FALLBACK
  EXPECT: CONTROL FLAGGED E_NO_FALLBACK
  EVIDENCE: automatic-evidence=v1; definition-sha256=114741108d0ed611aedab55c4bd54080161765157b9f488646819a0871e1322c; exit=0; EXPECT=matched; output-sha256=89c4747c3a97a75d88df499fb0f6d9b5d7cca0e91ce1e2121923cb1d7a185cca; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G28: positive control: check-research flags a covered row with no bor result
  CHECK: node tools/gates/wp-205/check-research.mjs --doc tests/gates/WP-205/fixtures/bad-research/doc.md --evidence tests/gates/WP-205/evidence --must-flag E_NOT_UPDATED
  EXPECT: CONTROL FLAGGED E_NOT_UPDATED
  EVIDENCE: automatic-evidence=v1; definition-sha256=cc67ce1a8004cb6659e3a26fb583cfaf5e2af308552ee9743ee753010ecfe47e; exit=0; EXPECT=matched; output-sha256=f5c0d5c3a0e119ae89f4feb19a5346cb84ff9ffb56bd1d2a880295861d815107; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G29: positive control: check-no-cu flags a transcript with a computer-use call
  CHECK: node tools/gates/wp-205/check-no-cu.mjs --transcript tests/gates/WP-205/fixtures/bad-cu/session.jsonl --must-flag E_CU_CALL
  EXPECT: CONTROL FLAGGED E_CU_CALL
  EVIDENCE: automatic-evidence=v1; definition-sha256=a4bf1c95408926448df9d42221e12738a73061330f68355e269c95a4204969fa; exit=0; EXPECT=matched; output-sha256=b251c2a5987474b22bb70d809808b761ebb05b7b1ab539f3856b291ac4ea000f; output-bytes=26; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G30: positive control: check-lessons flags a lessons file that cites no probe
  CHECK: node tools/gates/wp-205/check-lessons.mjs --doc tests/gates/WP-205/fixtures/bad-lessons/lessons.md --must-flag E_NO_LESSON
  EXPECT: CONTROL FLAGGED E_NO_LESSON
  EVIDENCE: automatic-evidence=v1; definition-sha256=55e9a6a61dc9895c4786129d199c4dc1c1b88f14cc34e3f142192e49c5823603; exit=0; EXPECT=matched; output-sha256=1ca5010d779fdb47e35147d7d38356d256289b2d5ed682b35b5d3737191a334e; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G31: positive control (rev 5 rule): check-restore flags a session whose restored ContentCatalog hash differs from the pre-session hash
  CHECK: node tools/gates/wp-205/check-restore.mjs --evidence tests/gates/WP-205/fixtures/bad-restore-hash --must-flag E_RESTORE_HASH
  EXPECT: CONTROL FLAGGED E_RESTORE_HASH
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cd986366ba4d2300bf49ed64d4fc847fee2106833460ab07c2db96fd4694d1b; exit=0; EXPECT=matched; output-sha256=a21b2849a11f98b9790a2acc81433dfcd42c30a63448838ddd00eddefd4b51b6; output-bytes=31; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G32: positive control (rev 5 rule): check-restore still flags a changed profile INI when the catalog was restored correctly (only ContentCatalog.txt may change)
  CHECK: node tools/gates/wp-205/check-restore.mjs --evidence tests/gates/WP-205/fixtures/bad-restore-ini --must-flag E_CHANGED
  EXPECT: CONTROL FLAGGED E_CHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=313bf3c577c22bdfa55d0fd39abfda03c73a8328cf4d48abab6e36eb756a7600; exit=0; EXPECT=matched; output-sha256=f921f3e7ed4119da5b31e201ab7d2ac0b681451e780444bd41dfc4ea514c97bf; output-bytes=26; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G33: positive control (rev 5 rule): check-restore flags a restore record that does not name the E:\SkipTracerBackup\ copy
  CHECK: node tools/gates/wp-205/check-restore.mjs --evidence tests/gates/WP-205/fixtures/bad-restore-no-backup --must-flag E_NO_BACKUP
  EXPECT: CONTROL FLAGGED E_NO_BACKUP
  EVIDENCE: automatic-evidence=v1; definition-sha256=7aee0f9887c08573cbc1ea7e4ff60e59b61cbf2f0afd2ea66c1d6ee965d7969a; exit=0; EXPECT=matched; output-sha256=1f82c53d72c3621d10234a9a4f3373369f730c046955f46c0aa75c0a83093cf0; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries
