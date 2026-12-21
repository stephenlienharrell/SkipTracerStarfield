# Gates: leaf-wp-019.1 cruise exit and PCM overlays (cloud: research, test plugin spec, harness, probe, lookups script, checkers, bor run sheet)

OWNS: tools/gates/wp-019/**, tests/gates/WP-019/**, docs/parts/WP-019/**, tools/pc/xedit/SkTr_WP019Lookups.pas

Scope: answer in the cloud what can be read (the vanilla cruise API and interdiction pattern, the PCM record structure, the Free Lanes Story Manager pattern; docs/parts/WP-019/research.md, re-read by runnable source and fact checks), and build everything the bor leaf needs to answer G-18 and G-30 in game: the dev-only harness plugin spec (WP-019 FormID block 001500-0015FF) and its harness script, the overlay probe script, a read-only SF1Edit lookups script, the bor runner with unit tests, the decision rules and checkers with fixtures and positive controls, the bor run sheet docs/parts/WP-019/bor-run.md and the draft ledger tests/gates/WP-019/leaf-wp-019.2.md.

WP-019 block (MASTER-PLAN, copied 2026-12-20; snapshot tests/gates/WP-019/wp-019-block.md):

> **WP-019 Gates G-18, G-30: cruise exit, PCM overlays (G-08 retired by D162)**
> - F/D: F-34, F-27, F-68 · D73, D60, D162
> - Depends: 006, 010 · Runs: PC-CK, PC-G (B3)
> - Outputs (added 2026-12-09, pre-build review H3): `tests/gates/WP-019/**` (ledger copy, evidence files, the prototype's SF1Edit text dump and hash under `proto/`), `tools/gates/wp-019/**`, `docs/parts/WP-019/gate-results.md` (merged into `docs/gate-results.md` by the orchestrator); throwaway plugin `SkTr_Proto_WP019.esm` on bor only, never committed (§1.1 rule 4).
> - Acceptance: our quest forces a cruise exit like the Starborn interdiction; a PCM overlay test location appears on a planet. Fallbacks per gate table. (The Wanted-encounter global test is dropped: D162 leaves vanilla Wanted encounters alone; removal detection is G-46 in WP-034.)

F/D read: F-34 (cruise interdiction, tier-2/3 variant of D42; punch list: find the vanilla Starborn interdiction and how it exits cruise -> research.md section 1 and bor B2; CK prototype in our own quest -> bor B1/B3, the prototype is a generated quest plus a CK overlay plugin), F-27 (hideouts: our own interiors or PCM overlays, G-30), F-68 (placement: our own exterior locations or PCM overlays). D73 Decided (cruise interdiction styled on the Starborn one, needs a CK prototype), D60 Decided (hideouts), D162 Decided (vanilla Wanted encounters left alone: G-08 retired, nothing to test). No Proposed or Open rows cited. Gate rows G-18 and G-30 (plan/01 gate table) give the fallbacks.

Acceptance clause -> gate: "our quest forces a cruise exit like the Starborn interdiction" -> G1, G2 (what vanilla does, read), G4, G5, G7 (harness and the G-18 decision rule) and leaf-wp-019.2 B8; "a PCM overlay test location appears on a planet" -> G1 (PCM records), G8 (G-30 rule), G9, G10 (lookups and CK-plugin checks), G13 (lookups script read-only) and leaf-wp-019.2 B2, B6, B9; "fallbacks per gate table" -> G11 (answer recorder writes the branch) and leaf-wp-019.2 B10. Brief items: Papyrus check -> G3; bor run sheet with exact cmd.exe commands, windowless parts marked -> G15, G15c; draft bor ledger lint -> G16; redacted gate-check -> G17 (the sheet uses tools/gates/wp-200/redact-gate-check.mjs); banned word, no binaries -> G18, G18c; FormID block -> G4 (config and lock in 001500-0015FF; no record of the shipping plugin is added, so tools/records/records.config.json "blocks" is unchanged). Every absence check has a positive control: G1c, G2c, G7c, G8c, G9c, G10c, G12, G13c, G15c, G18c.

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-019.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=fa03745ccef1a43251771f04ab3e11729419d403ac5aafdb13062420ae08c97f; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G1: the upstream sources say what research.md cites (network): the cruise natives (IsCruiseModeActive, IsCruiseModeControlsEnabled, InputEnableLayer EnableCruiseMode / SetCruiseModeRequiresFarTravel / EnableFarTravel / Create / Delete, IsPluginInstalled), no native that ends cruise, EnableWithGravJump / DisableWithGravJump / OnShipCruiseArrival, SEScript's cruise event, the tutorial's layer, the interdiction arrival (EnableWithGravJump then StartCombat), the InterdictionSat alias with no cruise call; xEdit's PCBN (child list, PRTN, PRVN), PCCN (content WRLD/LVLP/PKIN, PRTN, no child list) and PCMT
  CHECK: node tools/gates/wp-019/check-sources.mjs
  EXPECT: SOURCES CONFIRM CRUISE PCM
  EVIDENCE: automatic-evidence=v1; definition-sha256=2de9881215803bfaa45e5999ee9b19e238bada186ed68c651b2b02e07ddadb3a; exit=0; EXPECT=matched; output-sha256=fbc6c182255968ad7c5eae17d1790e0a248595690038e2a5d936c7284ca4913c; output-bytes=35; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G1c: positive control: the "no exit-cruise native" pattern flags two synthetic declarations and passes EnableCruiseMode
  CHECK: node tools/gates/wp-019/check-sources.mjs --control
  EXPECT: SOURCES CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=8c85d58835250b222eed56b8174ecff8f7cb67065c0ca2355bdc6f2e8c9e8cd1; exit=0; EXPECT=matched; output-sha256=79a39fc7ba6f4f9a4245c087f1b79c6620d794df0fb57b72ffe59caa08b16357; output-bytes=24; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G2: the vanilla Story Manager facts from the WP-010 SF1Edit run hold in the committed excerpt: the Free Lanes SE branch is SFBGS00D's child of Starfield.esm's SE_GeneralBranch with no override of it, the interdiction node lists the four SFFL interdictions and at least five Starfield.esm quests (StarbornPatrol among them), the Starborn interdiction hangs under KavnykSpecialRare, both branches test GetEventData Value1
  CHECK: node tools/gates/wp-019/check-vanilla-facts.mjs
  EXPECT: VANILLA FACTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=5965ba918f65b2beec7d113bc0d4ce3783e77756b8e4300994236d7dbef45c4e; exit=0; EXPECT=matched; output-sha256=cf5e3ae928d4935cf2913ec691de4802cf78963d09a382b99969dc5b435946d9; output-bytes=64; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G2c: positive control: the same excerpt with SE_GeneralBranch shown as overridden by SFBGS00D.esm is flagged
  CHECK: node tools/gates/wp-019/check-vanilla-facts.mjs --text tests/gates/WP-019/fixtures/sm-parent-overridden.txt --must-flag
  EXPECT: VANILLA FACTS CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=f1f323887d40eb760b036e902078b170b42c984a57e45541a76535f4722a3f6a; exit=0; EXPECT=matched; output-sha256=97a17b2fa2da65df933ce5283a9f10f0d67bdc9320a06126d62ce691bbcbb50a; output-bytes=100; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G3: the cloud Papyrus checker passes the harness and the overlay probe
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-019/bor/proto/SkTr_Proto019_Harness.psc tests/gates/WP-019/bor/proto/SkTr_Proto019_OverlayProbe.psc
  EXPECT: PAPYRUS CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=56f2eae5d25ed5b1d3f2232b0ca660983c4c04ed732020f97726ced4cd4e65fb; exit=0; EXPECT=matched; output-sha256=26261c647b7c71f3de04ba2f2f2d001b5b921063c7a2e8b0f7e06bd7825570be; output-bytes=150; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G4: the spec, its config and lock (WP-019 block 001500-0015FF, Starfield.esm only), the harness (cruise poll, the three methods in the decision rule's order, the initially disabled arrival with grav jump in and out, the layer restored and deleted, the location registration paired, every parsed line kind printed, no Notification or MessageBox), the probe and the runner agree
  CHECK: node tools/gates/wp-019/check-harness.mjs
  EXPECT: HARNESS STATIC OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=062b3eda3ef1284ab599ad097991a082fdbad337585fcf1037f60e57cfb92713; exit=0; EXPECT=matched; output-sha256=1b9446350b32a1eaa2ae0ca8696bb332ada27e8bce231b5cc0e76e3921ad792e; output-bytes=18; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G5: the generator builds the dev-only test plugin from the spec with the frozen lock and no game data (plan, write, dump, verify, esm re-encode, header: masters Starfield.esm only)
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-019/bor/proto/records.config.json build --frozen --out tools/records/out/proto019/cloud --data none
  EXPECT: BUILD OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=523264ab665ad0792eabeb9d3f28ce84b1511e3aed8a5f3feec076ce26aec648; exit=0; EXPECT=matched; output-sha256=39413d5428bb7beeff5fd0f9a20cfe20884763ba6d436d30bc3b9de0c300237d; output-bytes=1006; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G6: the bor runner's pure parts pass their unit tests (the save loads in the bat, the test mods are enabled for the session only, the PCM plugin only with --with-pcm, unsafe save names refused, compile never -release, build frozen without game data, the DONE pattern matches the harness, no FAIL word, the CK plugin is found in overwrite or the mod)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-019/bor --min 9
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=918e7e5fdb0817cd8eff96265a5cf79483aefaac43fab00bbf2bff3642189243; exit=0; EXPECT=matched; output-sha256=cc189187ea16875267db1056a98401b8c6812a1e3b9db008ebcac1e83a601565; output-bytes=26; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G7: the G-18 rule on the four fixture sessions: layer exit -> Yes, far-travel exit -> Yes, teleport only -> Partial, nothing ends cruise -> No
  CHECK: node tools/gates/wp-019/check-session.mjs --g18 --log tests/gates/WP-019/fixtures/session-yes.user.log --expect Yes && node tools/gates/wp-019/check-session.mjs --g18 --log tests/gates/WP-019/fixtures/session-fartravel.user.log --expect Yes && node tools/gates/wp-019/check-session.mjs --g18 --log tests/gates/WP-019/fixtures/session-moveto.user.log --expect Partial && node tools/gates/wp-019/check-session.mjs --g18 --log tests/gates/WP-019/fixtures/session-none.user.log --expect No
  EXPECT: G18 ANSWER No
  EVIDENCE: automatic-evidence=v1; definition-sha256=32b0e36f3a2904143e1b7d1055cfef69ee767eec3cc1cbd1d36fcd437403752e; exit=0; EXPECT=matched; output-sha256=c431419e604339cdf0237e1757c82a08a6a8820bdda637a5ba7079a0c0dbe6fa; output-bytes=1292; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G7c: positive control: a session in which the pilot never engaged cruise, and one in which cruise ended by itself during the hold, give no G-18 answer
  CHECK: node tools/gates/wp-019/check-session.mjs --g18 --log tests/gates/WP-019/fixtures/session-nocruise.user.log --must-flag && node tools/gates/wp-019/check-session.mjs --g18 --log tests/gates/WP-019/fixtures/session-holdfail.user.log --must-flag
  EXPECT: SESSION CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=1ff58be701619c63dd07068e2256020a5051f34003785f8d4c15158d902bab98; exit=0; EXPECT=matched; output-sha256=7a8e2108f55d02e1e7cc786d5131e435815800b5969d9db3959502b0368cb367; output-bytes=198; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G8: the G-30 rule on fixture sessions: probe loaded in our location -> Yes, five landings and no probe -> No, probe loaded outside our location -> Partial
  CHECK: node tools/gates/wp-019/check-session.mjs --g30 --log tests/gates/WP-019/fixtures/session-yes.user.log --expect Yes && node tools/gates/wp-019/check-session.mjs --g30 --log tests/gates/WP-019/fixtures/session-fartravel.user.log --expect No && node tools/gates/wp-019/check-session.mjs --g30 --log tests/gates/WP-019/fixtures/session-moveto.user.log --expect Partial
  EXPECT: G30 ANSWER Partial
  EVIDENCE: automatic-evidence=v1; definition-sha256=7b62fdafee675d75b829412fe36745004cac869ccf38b9d3aa88a99d333e53d0; exit=0; EXPECT=matched; output-sha256=085d7106a7155255e145e9b039c4f3adf6ad6f22e28ebae5b0abaa7757eafdd3; output-bytes=556; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G8c: positive control: one landing with no probe, and a session without the PCM plugin, give no G-30 answer
  CHECK: node tools/gates/wp-019/check-session.mjs --g30 --log tests/gates/WP-019/fixtures/session-none.user.log --must-flag && node tools/gates/wp-019/check-session.mjs --g30 --log tests/gates/WP-019/fixtures/session-nocruise.user.log --must-flag
  EXPECT: SESSION CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=a85b3889ea123606326174a17fc925b5430937bf33c599533355bfee6658e54f; exit=0; EXPECT=matched; output-sha256=d4cfb2d0a7942f8af7c5e37bf2739655a5b8b1cc3aa2df875e9ba147075407ad; output-bytes=188; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G8f: game-log tokens are read without regard to case (bor b22: the game logs a literal in the case it first met, "ref" as "Ref"): the Yes session with its topics upper-cased and every word value capitalised (Layer, Yes, Loaded) still gives G-18 Yes and G-30 Yes
  CHECK: node tools/gates/wp-019/check-session.mjs --g18 --log tests/gates/WP-019/fixtures/session-casefold.user.log --expect Yes && node tools/gates/wp-019/check-session.mjs --g30 --log tests/gates/WP-019/fixtures/session-casefold.user.log --expect Yes
  EXPECT: G30 ANSWER Yes landings=3 overlays=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=0f110a84489aaad7374e62ca9fc67a3a8a9853b8fda4c04fefd213a667a51264; exit=0; EXPECT=matched; output-sha256=0c945df138b16c88beb6ae0655e405830ab7eebb5bfed978f77446c8bac02ad9; output-bytes=490; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G8fc: positive control: the same folded session with one genuinely wrong method token (Layr for layer) gives no G-18 answer
  CHECK: node tools/gates/wp-019/check-session.mjs --g18 --log tests/gates/WP-019/fixtures/session-casefold-wrong.user.log --must-flag
  EXPECT: SESSION CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=f5f8533b2b9cc70f8376997d2c0700a4fc11eff83d84cd597bff92a201c59459; exit=0; EXPECT=matched; output-sha256=53dd32f63ccb63cc08fdb6328334a045894b060d3e664d1576606685a1ca6137; output-bytes=65; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G9: the lookups checker reads a whole report and names the insertion route: a Free Lanes content node under a Starfield.esm branch with no parent override and in no list -> prtn-only; the same with the parent overridden and listing it -> parent-list
  CHECK: node tools/gates/wp-019/check-lookups.mjs --report tests/gates/WP-019/fixtures/lookups-prtn.txt --expect-route prtn-only && node tools/gates/wp-019/check-lookups.mjs --report tests/gates/WP-019/fixtures/lookups-listed.txt --expect-route parent-list
  EXPECT: route=parent-list
  EVIDENCE: automatic-evidence=v1; definition-sha256=a1db60150d4daf8a01eb499cabadc215357dea54b9e3b1efee9540d02d71c33f; exit=0; EXPECT=matched; output-sha256=bfe20d8f30ad16993a122a74ea99daa1a20843057a0d4f3bac4953d31ff1a146; output-bytes=564; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G9c: positive control: a report cut off before its END line is refused
  CHECK: node tools/gates/wp-019/check-lookups.mjs --report tests/gates/WP-019/fixtures/lookups-truncated.txt --must-flag
  EXPECT: LOOKUPS CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=57d33e68559c91c9bec35a73fb50a61308719678d84c816cc05e33629897efc8; exit=0; EXPECT=matched; output-sha256=5074ea7016027a3969fc35d51c9edcefc34abe066604d7eaf0f95bf6e316318b; output-bytes=76; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G10: the CK-plugin checker passes a dump with our content node under a vanilla branch, our overlay location with both keywords, the probe activator and no override
  CHECK: node tools/gates/wp-019/check-pcm-dump.mjs --dump tests/gates/WP-019/fixtures/pcm-dump-good.txt
  EXPECT: PCM PLUGIN OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=614ea4d7b2aabc3ee45d3a6b6db9392336c1593d6b87b14d63bbad75973b8970; exit=0; EXPECT=matched; output-sha256=8550ab52871b994a15bf26fcb2e59b301f2c26d51d6eaa23925464a9975b0e4c; output-bytes=127; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G10c: positive control: a dump in which the CK also wrote an override of the vanilla branch (and the location lacks our keyword) is refused
  CHECK: node tools/gates/wp-019/check-pcm-dump.mjs --dump tests/gates/WP-019/fixtures/pcm-dump-override.txt --must-flag
  EXPECT: PCM PLUGIN CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=644c9d920526c3acacd2dc387efd6ca83c0de46ef31eee30c9afa470956c0438; exit=0; EXPECT=matched; output-sha256=701488afd2d612ec2d0cc7d3aba761b779f054108cfb09ab55c0ef3b8258190d; output-bytes=239; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G11: the answer recorder gives G-18 Yes, G-30 Yes and route prtn-only from the fixture evidence and equals the committed fixture answer
  CHECK: node tools/gates/wp-019/record-answer.mjs --log tests/gates/WP-019/fixtures/session-yes.user.log --lookups tests/gates/WP-019/fixtures/lookups-prtn.txt --dump tests/gates/WP-019/fixtures/pcm-dump-good.txt --answer tests/gates/WP-019/fixtures/answer-yes.json --check
  EXPECT: ANSWER RECORDED G18=Yes G30=Yes route=prtn-only
  EVIDENCE: automatic-evidence=v1; definition-sha256=71338af6399541fe332d36284d1c18b2f57426466e9af8a9edc8fa5de59ba237; exit=0; EXPECT=matched; output-sha256=daf35c3dd1913ab56acca3502e1b93f9fde8a476b7dba02476a95815d7f50011; output-bytes=48; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G12: positive control for the bor session gate: evidence of a killed session without the PCM plugin and with a Papyrus error from our script is refused
  CHECK: node tools/gates/wp-019/check-bor-evidence.mjs --session --pcm --evidence-dir tests/gates/WP-019/fixtures/evidence-killed --must-flag
  EXPECT: EVIDENCE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d21c5ed4f3b305c07a28834cc684af5b636a6d8b0eae043ae18ec68fd52b8ac3; exit=0; EXPECT=matched; output-sha256=20173c1f0dd9c1b1b11ddc0d91ef9aaf8b7cc90ef205ad6ed932ddb5ddb75f3e; output-bytes=345; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G13: the SF1Edit scripts, the new lookups script included, are read-only (the WP-037 scan and sktr_xedit.py's own rule check agree)
  CHECK: node tools/gates/wp-037/check-xedit-readonly.mjs tools/pc/xedit && python3 tools/pc/sktr_xedit.py check-script tools/pc/xedit/SkTr_WP019Lookups.pas
  EXPECT: SCRIPT tools/pc/xedit/SkTr_WP019Lookups.pas READ-ONLY
  EVIDENCE: automatic-evidence=v1; definition-sha256=bff2b371f005b1fe7611de51eefa22af65f26f206c7f850fcce2fcaab99ef293; exit=0; EXPECT=matched; output-sha256=74f5f2c2b29c97641d32d3674cabd36f0dcbf20eb0b41c3d2aa52e6843c8ad59; output-bytes=78; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G13c: positive control: the WP-037 fixture scripts that write are flagged by the same scan
  CHECK: node tools/gates/wp-037/check-xedit-readonly.mjs tests/gates/WP-037/fixtures/xedit-writes --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=af255d7d7037dbc0170f73c1a6f4565683c694e4be1ff6a02477fc1f9649a153; exit=0; EXPECT=matched; output-sha256=eca0bcd2305cc963a3639f4d701fbe1a309cb7d61e6a32ef15aa1f82c6b4fce6; output-bytes=16; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G15: the bor run sheet names every leaf-wp-019.2 gate, every script it calls exists, the game session runs only in B3 (PC free), Parts A and C and step B2 are windowless, only B1 and B3 need the screen, gate-check runs only through the redacting wrapper, no command uses grep/tail/findstr or a bare python, and it says what needs Stephen
  CHECK: node tools/gates/wp-019/check-runsheet.mjs
  EXPECT: RUNSHEET OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=95250bbb194c737e8a9233ae9854ac65dfbe44bf04a19372ca5d9b5be69e7047; exit=0; EXPECT=matched; output-sha256=2689d741cb0670d34996f1459f801ed6301bca38e31227aca8dff7f406479e45; output-bytes=33; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G15c: positive control: a run sheet with a findstr command, a direct gate-check and a game session in Part A is flagged
  CHECK: node tools/gates/wp-019/check-runsheet.mjs --sheet tests/gates/WP-019/fixtures/bad-bor-run.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=f0d9870cb35b25cb9082b0be25ac4c74610ec7c3fc3aa3e0e5c6e14d92295e18; exit=0; EXPECT=matched; output-sha256=df868c22ebb941af757b477e0158a8bf35d2814a568969b08e198693a495e7aa; output-bytes=430; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G16: the draft ledger of leaf-wp-019.2 passes strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-019/leaf-wp-019.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=841233eb8e83dd35b33faba13038135a6954b50815c128b8db09cb8f191b4b9f; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G17: the redacting gate-check wrapper the run sheet uses removes the Windows user folder and login name (its self-test, with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cc3ac6c3f016d5cef2c3803bc9a18c295ce7342eb8397112d3a8973c4462968; exit=0; EXPECT=matched; output-sha256=a4940d1ac781db35761421e4dfbf92aaed5032e24f7f6079a2ac7a3ee85d775e; output-bytes=28; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G18: no file this leaf writes holds the banned word (D131), and none is a plugin or compiled script
  CHECK: node tools/gates/wp-019/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=509209bfbbbedd17af1c5de017cdb7ff21fe08978b4527053e121b0668d3a3cc; exit=0; EXPECT=matched; output-sha256=d598ca663df3822b808c80ead87da08b212b65ddb1857b14d79a0bf8315a10c2; output-bytes=20; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G18c: positive control: a temp file with the banned word and a temp .esp are both flagged
  CHECK: node tools/gates/wp-019/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=c969e5d60350b5724c3834fbd577e6ca21149ac11056752b5c11dd9a4fd2f2c7; exit=0; EXPECT=matched; output-sha256=d72c647bf445e0d65f863d1294d77692d3a39b7677e27fecc634b61a3cd54d34; output-bytes=24; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries
