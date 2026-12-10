### F-01 Plugin, repo and naming skeleton
- **Decisions:** D26, D85, D88, D131 (replaces D23), D220
- **Technically:** one medium-master ESM named `SkipTracer.esm` (D131: series-level, never a chapter subtitle; frozen in M0 when WP-039 is Done, audit P-05) with Starfield.esm and SFBGS003.esm as masters, not localized (audit P-06); authored by the mode WP-004 chooses (audit P-04); plugin kept as text in git via Spriggit, one-way (plugin to text, for diffs) until WP-004's round-trip passes; Papyrus sources under the `SkTr:` namespace; a companion `BlueprintShips-SkipTracer.esm` only if CK ship records require it (xEdit 2026-12-08: the three legendary GBFMs win from BlueprintShips-Starfield.esm, which makes a companion more likely for copies, see G-04).
- **Punch list:**
  - [ ] Create git repo layout (see MASTER-PLAN §2) at `github.com/stephenlienharrell/SkipTracerStarfield` (default branch `main`) and `.gitattributes` with no Git LFS: binaries (.esm, .ba2, .nif, .mesh, .dds, .wem, .ffxanim) stay on bor with SHA-256 hashes recorded in the repo; Scripts.zip stays on bor (MASTER-PLAN §1.2 O2, O3, O5; D220).
  - [ ] Authoring mode first (audit P-04, B4) [Src][Inf]: WP-004 tries (A) the ESM edited directly as the active file with CKPE `AllowSaveESM`, medium flag set once, and (B) an `.esp` work file converted to a same-named `.esm` on each build; for each it records whether FormIDs stay stable across two saves and two converts; the chosen mode goes into MASTER-PLAN §2.2. Voice files, FaceGen and every test save are keyed on FormIDs, so a renumbering step breaks all three silently. If mode B is chosen, dev voice testing runs on the converted `.esm` (audit P-05).
  - [ ] Create the empty medium-master ESM by that mode with masters Starfield.esm + SFBGS003.esm only; confirm the medium flag in SF1Edit.
  - [ ] Header gate after **every** CK save (harvest tool, WP-037; audit P-02, P-04, P-06; TP-02, TP-06, TP-07): masters exactly Starfield.esm and SFBGS003.esm, medium flag set, `LOCALIZED=0` (v1 is not localized, text embedded; a missing strings file is one proven cause of "LOOKUP FAILED"), every own record's object ID inside the medium range (at most `FFFF`), record count per signature.
  - [ ] Spriggit export of the empty plugin; commit the YAML. Spriggit is one-way (plugin to text, for diffs) until WP-004's round-trip passes on a medium plugin with SF1Edit reporting no bad IDs (Mutagen issue 756, open since 2026-11-18, writes a medium plugin's own records in full-master form) (audit P-04).
  - [ ] Fragment scripts (quest stage, scene, INFO, terminal, package) live under `scripts/Source/` (folder `Fragments/`, or renamed into `SkTr:Fragments:*` before first save); they are in the compile set, the archive and the script-closure gate, and every lint scans `scripts/Source/`, not only `scripts/Source/SkTr/` (audit P-03, B3, TP-03).
  - [ ] Write the naming convention file (`docs/naming.md`): prefixes, numbering of aliases, message naming.
  - [ ] Rule in code: our scripts reach our own forms through properties, never `GetFormFromFile` on our own plugin (D131). The filename is frozen when WP-039 "Title clash check and filename freeze" (Claude-run; no attorney, D211) is Done in M0, before WP-046's first FaceGen export: voice lives in `Sound\Voice\SkipTracer.esm\<voice type>\` (the folder includes the extension), and FaceGen and the archives are also named after the plugin, so a later rename means re-exporting FaceGen, re-pathing voice and the full E8 regression (audit P-05, TP-14, VO-23, M24-35) [Src].
  - [ ] Decide whether ship records need a BlueprintShips companion ESM: answered by WP-015's ship-build test (which file the CK writes each new ship record and each legendary copy to, and which masters it adds), not by G-13. If a companion is needed, its exact master list is recorded, Stephen confirms `BlueprintShips-Starfield.esm` as its master is within the masters rule, and the lints, the zero-override check, the zip and the uninstall text cover both files (audit RT-23, M24-26). [Src]: `BlueprintShips-<Plugin>.esm` auto-activates with its plugin and loads last.
  - [ ] Added 2026-12-09: vendor the unlazy skill (MIT) into `tools/unlazy/` at a pinned commit with its `LICENSE` and an `UPSTREAM` file; `tools/gates/` for Node gate scripts; `.unlazy/` in `.gitignore` (MASTER-PLAN §1.1, WP-003; `research/modding-practice/unlazy-skill.md`). Node 16+ in the cloud and on bor; one recorded shell for PC gates (WP-002, WP-004). The optional Stop hook is not installed without Stephen's consent.
- **Depends on:** Stephen's go (D215; MASTER-PLAN §1.2 O1); PC tooling (CK, SF1Edit, MO2, Spriggit, Node.js) installed at the versions pinned in MASTER-PLAN §2.11.
- **Verify first:** authoring mode and FormID stability (WP-004, audit P-04; B1 first-hour test); Spriggit Starfield support for medium masters and ship records [Unverified: `research/modding-practice/state-of-starfield-modding.md` §2 tags Spriggit [T]]; WP-004 tests the round-trip on every record signature named in these F-blocks, generated by a script (TMLM, Story Manager nodes, packages, books, armour, weapons, factions, keywords, actor values, placed refs included; audit P-07), and until it passes the binary ESM plus an SF1Edit text dump is the source of truth (MASTER-PLAN §2.2 fallback, now the default wording). SF1Edit 4.1.5s cannot parse TMLM: terminal records are reviewed from a CK export (audit RT-29). Whether ship designs must ship in a BlueprintShips companion [Inferred: same report §3].
- **Size / risk:** S / low

### F-02 Console-safe logging and debug harness
- **Decisions:** D88 (console-safe), D205, technical constraint from `research/creations-store/selling-on-creations.md` §4
- **Technically:** a small `SkTr:Log` script (Trace to the Papyrus log on PC; silent on console) in one build compiled without `-release` and `-final`, so the tested `.pex` is the shipped `.pex` and `Debug.Trace` writes only when a player turns Papyrus logging on (audit P-01, B1, TP-01, E-11; the two-flavour alternative of RT-17 is not chosen, because it doubles the test load), plus a debug-only Message channel gated by global `SkTr_G_DebugMode`; a debug terminal in the test cell to read and set ledger, band, side, roster status and to fire encounters.
- **Punch list:**
  - [ ] `SkTr:Log` with levels (Error, Warn, Info, Trace) and a per-system tag; no player-facing text through Debug functions.
  - [ ] `SkTr:Log` checks a cached level before it builds any string; no caller builds text outside that check (Node scan with a positive control); the build fails on any `Debug.` call other than `Trace` (audit P-01). `Debug.psc` is `Scriptname Debug Native DebugOnly Hidden` [Src].
  - [ ] Debug verbs the tests rely on (definitions in `plan/03` §8.1, built in WP-006): `dbg audit` in a script that shares no state with the encounter code (counts loaded refs carrying `SkTr_KW_Spawned`, filled encounter aliases and running encounter quests; audit P-29), `dbg verify-mirrors` (F-19, audit P-19), `dbg say <line ID>` (one chosen voiced line, F-76, audit VO-16), `dbg seq <name>` (a sequence with its own waits, run inside Papyrus, because the console pauses scripts; audit TP-17; it runs from the `SkTr_Debug` quest script's timer event, because `Utility.Wait` inside a global function called by `cgf` never resumes, B1 step 0 FH-9, m0 contract rev 5: `SkTr:Debug.Run` only hands the verb over and returns, and no console-called global waits or calls a latent function), `dbg wait <hours>` (`Game.PassTime` from that timer event, kept only if WP-008 shows it works; FH-12; time jumps use `GameHour.SetValue` from Papyrus, proven by WP-205 P2d, GM-07, WP-141 leaf 141.1 plan edits, 2026-12-10), and a heartbeat `SKTR|HB|late_ms=<n>` for G-28 (audit P-29b). Every verb refuses unless `SkTr_G_DebugMode` is 1 (audit P-01).
  - [ ] (WP-141 leaf 141.1 plan edits, 2026-12-10) Claude-run lines start from a startup `bat` and the dev-only harness quest (`SkTr_Harness*`, MASTER-PLAN §2.6), which replace `dbg seq` typed from the console; the harness writes `SKTR|` lines and quits the game. `Debug.ExecuteConsole` is never used: it does nothing in the retail build (WP-205 P2c FAILED).
  - [ ] `SkTr_MSG_Debug_*` Message forms with text-replacement slots for numbers; shown only when `SkTr_G_DebugMode` = 1.
  - [ ] Debug terminal (TMLM) in the test cell: set band, add price, set side, force director phase, spawn a named hunter by index, force capture, dump roster to log.
  - [ ] Release check: `SkTr_G_DebugMode` defaults to 0 and the debug terminal exists only in the test cell (unreachable in normal play); no `SkTr_Test_*` or debug-command quest is start-game-enabled, and no script outside `Debug/` and `Test/` refers to them (Node scan with a positive control; audit TP-35).
- **Depends on:** F-01; G-27 (Message text replacement) for numeric display.
- **Verify first:** whether Message forms resolve alias tokens and `%.0f`-style numbers in game (tested on PC; consoles untested, D205) [Unverified: `research/tracker-device-ui.md` §3c].
- **Size / risk:** S / low

### F-03 Save versioning and migration (DataVersion)
- **Decisions:** D80 (uninstall concern), D205, technical proposal T10 in `research/hunter-memory/00-synthesis.md`
- **Technically:** `SkTr_Core` is the one bootstrap (E-01, audit P-12): a hidden start-game-enabled quest that does its one-time setup in `OnQuestInit`, initialises the other core quests in a fixed order, and alone handles the remote `OnPlayerLoadGame`, which runs stepwise migrations. `DataVersion` lives on `SkTr_Memory` with the hunter records (F-19, audit P-10); struct changes are append-only; restartable alias quests are kept separate from the memory quest (`SkTr_Roster`, encounter quests).
- **Punch list:**
  - [ ] `SkTr_Core` start-game-enabled, hidden quest with `Migrate(from, to)` steps; `DataVersion` on `SkTr_Memory` (never stopped).
  - [ ] Core registers once: `RegisterForRemoteEvent(PlayerREF, "OnPlayerLoadGame")` in `OnQuestInit`, handler `Event Actor.OnPlayerLoadGame(Actor akActor)` [Src]; the same version check also runs from `OnQuestInit` (first install mid-save); nothing that must run once is in `OnInit` (audit P-12).
  - [ ] Init order: Core calls `Init()` on Settings, Compat, Ledger, Memory, Roster, Sides, Director, Device, Alerts, Debug in that order, and retries on a short timer until the player and the home ship exist; load events fan out in the same order (audit P-12).
  - [ ] Fail-safe guard: if expected forms are None (plugin/archive mismatch "LOOKUP FAILED" case), log and stop systems instead of erroring. Also a plugin-version global compared with a script-version constant on load: a mismatch (new plugin with old scripts, or the reverse) stops the systems with one Message (audit RT-30).
  - [ ] Update matrix (WP-059, audit P-13, TP-22, RT-30): on a throwaway `DataVersion` step, add an alias to `SkTr_Roster`, add a start-game-enabled quest, add a property, remove a property, grow the struct array (new elements are None until `Migrate()` creates them) and change one tuning value; each result becomes a rule in `docs/save-rules.md`. New aliases on old saves are filled by script in `Migrate()`. A fix build that changes properties, structs, aliases or quest start flags raises `DataVersion`.
  - [ ] Save tests this feature owes (cases in `plan/02`, owned there): New Game from the menu with the plugin active, to leaving Vectera, one init line per quest and nothing of ours before the tutorial ends (D167) (audit P-15); save, quit and load mid-encounter and mid-capture (audit P-14).
  - [ ] Document the append-only rule for structs and the "never rename a property" rule in `docs/save-rules.md`.
- **Depends on:** F-01, F-02; G-12.
- **Verify first:** `OnPlayerLoadGame` behaviour (PC; no Xbox check, D205; the signature is now read in source [Src], audit web-engine-facts 3) [Unverified: `research/hunter-memory/part-b-saves-ngplus-uninstall.md` §8 test 4]; `OnInit` against `OnQuestInit` on a new game, a mid-save install and five reloads (B1 first-hour test, audit §6); struct-member addition mid-save [Unverified: same §3; no Starfield source found, audit web-engine-facts 1].
- **Size / risk:** S / med

### F-04 Settings and feature flags
- **Decisions:** D54, D80 (revised), D88, D126
- **Technically:** `SkTr_Settings` quest owning globals for hunt frequency, cooldown, "not before" start milestone, pause, quest-safe mode, a "Prepare to uninstall" entry outside the story (D126; routine in F-72), plus one internal feature flag per content layer (space hunts, Open Season, kidnapping, city shadows, Mantis, voice) so unfinished layers can ship off; UI is a page of the tracker device terminal (F-43) and, if it works, vanilla Gameplay Options.
- **Punch list:**
  - [ ] Globals `SkTr_G_Freq`, `SkTr_G_Cooldown`, `SkTr_G_StartMilestone`, `SkTr_G_Paused`, `SkTr_G_QuestSafe`, `SkTr_G_Flag_<Layer>`.
  - [ ] Settings terminal page with current values and toggles.
  - [ ] "Not before" milestones list (for example: after leaving Vectera, after MQ "One Small Step" done, after level N) [Inferred list].
  - [ ] All systems read flags through one `SkTr:Settings` API.
  - [ ] "Prepare to uninstall" entry on the settings page with a two-step confirm (D126); it calls F-72. Go to ground stays the in-story pause (D80, F-58).
  - [ ] Turning a layer's flag off while that layer holds state (a kidnap, a city relation, an Open Season) runs that layer's `Shutdown()`, and the `docs/runtime-changes.md` rows it owns return to default (audit M24-31).
  - [ ] Gameplay Options: the pinned SF1Edit does not know the gameplay-option records, and adding an option may need a vanilla list edit; if so it is out (D26) and the terminal page is the only settings UI (audit RT-34).
- **Depends on:** F-01, F-43 (UI); F-72 for the uninstall entry.
- **Verify first:** `OnGameplayOptionChanged` and adding mod gameplay options [Unverified: `research/modding-practice/state-of-starfield-modding.md` §7 lists it as [S], but not tested].
- **Size / risk:** S / low

### F-05 Build and packaging pipeline
- **Decisions:** D85, D88, D205, D214, D216, D219
- **Technically:** a repeatable PC build: compile Papyrus (PapyrusCompiler from the CK, without `-release` and `-final`, audit P-01), produce the plugin by the authoring mode WP-004 chose (Spriggit import only once its round-trip passes, audit P-04), pack Archive2 BA2s for PC (Main, Textures, and voice by the WP-023 packing rule, audit P-09), run the console-safety lint, assemble a Nexus zip. No Xbox archives and no console upload step (D205: no console testing). Nexus is the only release venue; there is no Bethesda.net mirror (D216). Spliced and trimmed audio is packaged like any other voice file; Bethesda's published rules allow splicing (D219). The build also carries the patch-watch list v0 (WP-007).
- **Punch list:**
  - [ ] `tools/build.ps1`: compile every `.psc` under `scripts/Source/`, fragments included, with the CK flags file and without `-release`/`-final`; fail on any compile error (audit P-01, P-03).
  - [ ] Archive2 manifests for PC Main/Textures. Voice packing is chosen by WP-023's test (the test lines played from a BA2 with no loose file: (a) in Main with default compression, (b) in a separate archive with compression None; vanilla keeps voice in its own archives and Fallout 4 needed sound uncompressed) and written with the exact Archive2 command line per archive (audit P-09, VO-11, TP-05) [Inf]. Voice files always sit under our own folder `sound\voice\SkipTracer.esm\`: B1 step 0 FH-8 showed that a plugin's BA2 never overrides a vanilla voice path (the vanilla line played every time), and FH-8b tests our own folder loose and in both archive settings before this choice (MASTER-PLAN §3.7, m0 contract rev 5).
  - [ ] Build gates (WP-007; audit P-01, P-03, P-07, P-08, P-09; TP-01, TP-03, TP-04, TP-07, M24-33): the report line `MASTERS= MEDIUM=1 LOCALIZED=0 OVERRIDES=0 ITM=0 DELETED=0 ERRORS= SKIPPED_SIGS= RECORDS=`; a second, independent override check (a Node script walks the ESM's record headers and fails on any FormID outside the plugin's own range; positive control: one override of each master); **script closure** (every script named in the ESM has a `.psc` in the repo and a `.pex` in the archive, and no `.pex` lacks a source); **FaceGen closure** (every non-template NPC has its files in the archive); **voice closure** (every voiced response has a `.wem` and a `.ffxanim`); no archive entry starts with `Data\`; no `.wav`, `.animset` or log file in any archive; the `.pex` hashes in the release zip equal those of the zip the last epoch pass ran on. Terminal text (TMLM, which SF1Edit cannot parse) is linted from its source sheet and from screenshots. A BlueprintShips companion, if WP-015 needs one, is covered by every lint (audit M24-26).
  - [ ] (WP-141 leaf 141.1 plan edits, 2026-12-10) The build chain of MASTER-PLAN §2.5: the records generator writes `SkipTracer.esm` -> PapyrusCompiler (WP-205 P6) -> Archive2 -> `sktr_xedit.ps1` gate (P11), all from the shell; no CK save and no `.esp` convert.
  - [ ] Version stamp: plugin version global + `CHANGELOG.md` entry per build.
  - [ ] Nexus package layout (plugin + BA2s at Data root), readme with install/uninstall text; every epoch starts with a packed-clean install of the tagged zip on a fresh profile (case owned by `plan/02`, audit P-08).
  - [ ] Console-safety lint (static, on PC; replaces every Xbox check, D205): no SFSE call or SFSE-only script, DLL, ASI or INI in the package; masters only Starfield.esm and SFBGS003.esm; BA2 archives from Archive2, BC-compressed DDS textures, `.wem` voice with `.ffxanim`; the build fails on a hit; positive-control fixtures for each rule.
- **Depends on:** F-01.
- **Verify first:** which file types and archive formats Creations use, for the lint rules (read from vanilla and SFBGS003 archives on PC; console packing itself is untested, D205) [Unverified: `research/modding-practice/state-of-starfield-modding.md` §2; `research/creations-store/selling-on-creations.md` §4].
- **Size / risk:** M / med

### F-06 Test cell, holding cell and test quests
- **Decisions:** D24 (holding-cell pattern), D88
- **Technically:** our own interior cells: `SkTr_TestCell` (debug terminal, spawn markers, a landing pad stand-in) and `SkTr_HoldingCell` (parked named hunters and signature-ship markers), plus a set of `SkTr_Test_*` quests that script repeatable scenarios.
- **Punch list:**
  - [ ] Build both cells with navmesh and markers.
  - [ ] Holding cell never resets (audit P-25, RT-15) [Inf]: WP-012 changes an AV, a keyword, the outfit and the inventory of a parked hunter, kills a second, passes 30 game days away, saves, quits and loads; everything must be intact and the dead one still dead. If anything reverts, the cell or actors get the CK's no-reset setting and the test re-runs; if it still reverts, loadout and mirrors are re-applied from the record on every bring-in (F-20, F-21) and a Dead hunter is never enabled by script.
  - [ ] `SkTr_Test_*` quests: band ramp, ground strike, space strike, capture, escape, kidnap, Open Season wave, migration; none is start-game-enabled (audit TP-35).
  - [ ] A written test checklist per scenario in `tests/`.
  - [ ] (WP-141 leaf 141.1 plan edits, 2026-12-10) The cells, refs, debug terminal TMLM and test quests are written by the generator from a spec (CK-05, CK-06a); checks read harness log lines (`SKTR|`). The holding-cell navmesh stays a CK step.
- **Depends on:** F-01, F-02.
- **Size / risk:** S / low

### F-07 Optional-content detection (soft dependencies)
- **Decisions:** D22, D26, D44, D49, D51, D82 (post-v1), D83, D153
- **Technically:** `SkTr_Compat` quest that on load checks `Game.IsPluginInstalled(string asName)` and then `Game.GetFormFromFile(int aiFormID, string asFilename)` [Src] for sfta01-06, ShatteredSpace.esm, Terran Armada (SFBGS00D/047/050 per research), and stores booleans; no master on any of them.
- **Punch list:**
  - [ ] Table of plugin filenames and one probe FormID each (from `research/xedit-lookups/README.md` §4, e.g. the sfta wanted-poster MISCs).
  - [ ] Every probe is guarded by `IsPluginInstalled` first (audit P-39). Probe IDs: medium master = low 4 hex digits of the local ID, small master = low 3; each plugin's type is read from its header in SF1Edit and written in the probe table; a probe passes only if the form is not None, casts to the expected type and its name matches the table; a deliberately wrong ID is the control (audit RT-31). `research/xedit-lookups/README.md`'s "last 3 hex digits" is wrong for the `FD` plugins it lists (SFBGS003 and sfta01-06).
  - [ ] Minimum game version 1.14.70: `GetFormFromFile` was broken for small and medium masters before it [Src]; stated in the readme (F-70, audit P-39).
  - [ ] Our own records are never reached or stored by an `FDxx` FormID: the medium slot moves when the load order changes (audit P-39b); only properties and EditorIDs.
  - [ ] Recheck on every load (owners can add or remove Creations); a paid Trackers mission installed after Agent No. 1's removal is detected on load and the player is told once, by Message, that it cannot be started (audit M24-05, F-49).
  - [ ] Expose `IsOwned(id)` to other systems.
  - [ ] Paid Trackers mission completion (D153): for each installed sfta01-06, its mission quest through `Game.GetFormFromFile` and its completion stage (G-44); expose `AllInstalledPaidMissionsDone()` to F-49. No master on any sfta plugin.
- **Depends on:** F-01, F-03.
- **Verify first:** exact plugin filenames of Terran Armada and paid sfta files on all platforms; local FormIDs (xEdit showed load-order `FD` IDs) [Unverified: `research/xedit-lookups/README.md` header note]. Which ID to pass for an `FD` plugin is confirmed by no Starfield source: WP-034 (G-44) passes `GetFormFromFile(<4-digit local ID>, "<sfta file>")` for one owned sfta plugin, and the same call after the load order is shifted; B1 first-hour test `Game.GetFormFromFile(0x0E93, "SFBGS003.esm")` (audit P-39, §6).
- **Size / risk:** S / low

### F-08 Quest-safe mode and hunt suppression
- **Decisions:** D54, D94 (held companion release), D36
- **Technically:** a suppression check the director calls before any strike: vanilla quest stages for MQ204, Entangled, Revelation, Unity, Kryx's Legacy assaults, Scaled Citadel (if Shattered Space owned), plus "in dialogue", "in flagged interior", and our own story set pieces.
- **Punch list:**
  - [ ] List of vanilla quest EditorIDs and stage windows to block (xEdit lookup).
  - [ ] `SkTr:Suppress.IsBlocked()` used by director, kidnapping and Open Season.
  - [ ] When suppression trips during a kidnap, release the companion (D94).
- **Depends on:** F-07 (Shattered Space check); a read-only xEdit pass for the stage windows (G-23).
- **Size / risk:** S / low

### F-09 Uninstall safety (runtime-change inventory, restore paths, removal testing)
- **Decisions:** D126 (answer, 2026-12-09: "Prepare to uninstall" in the settings terminal, outside the story), D80 (go to ground stays in-story only), D54, D195, D205
- **Technically:** decided by D126. This feature is the groundwork: every runtime change to vanilla state is inventoried with a restore path, and removal is tested; the player-facing routine is F-72. Design rule kept from option (b): a removed plugin should leave nothing harmful (no permanent vanilla changes). Readme also keeps option (c), "revert to a pre-install save", as the safest advice. Consoles have no save cleaner, so some script data may remain (D126).
- **Punch list:**
  - [ ] Verify package: what a save shows and does after removal with our quests running (PC log and stability; no console test, D205).
  - [ ] Inventory every runtime change we make to vanilla state (faction relations, disabled refs, quest stages set, globals set) in `docs/runtime-changes.md`, per E-08: mechanism, gate, the vanilla default read in SF1Edit, the restore call, and "irreversible" where it is (audit §3). Known rows from the audit: relations between vanilla factions and our factions (F-23, F-37, F-48; P-33), the Key guest faction (F-73; P-35), the Trackers lockout block (F-47; P-34), leader kill or arrest (F-49; P-32), the scripted SFTA00 join (F-74; M24-20), the crime-gold clear at *Sworn* (F-74; M24-21), the mission-board registration (F-51; P-37), runtime-placed objects through the placement registry (E-09; M24-24), a hostage companion (F-42; M24-28), reward ships and converted crew in vanilla lists (F-72; M24-15).
  - [ ] A restore function per inventory row, callable by F-72 (and by F-58 / F-62 where they share cleanup).
  - [ ] Readme uninstall text for PC (run Prepare to uninstall, save, remove), with the list of reward records you lose (D195), the console residue note and a line that console behaviour is untested (D205).
- **Depends on:** G-15; F-72.
- **Verify first:** uninstall behaviour [Unverified: `research/hunter-memory/part-b-saves-ngplus-uninstall.md` §2, §8 test 7].
- **Size / risk:** M / med (decision settled by D126; console residue remains a known limit)

---

## B. Bounty ledger and prices

### F-10 Bounty ledger and bands
- **Decisions:** D06, D86, D102, D98, D63, D104, D128, D146, D158, D213, D220, D226
- **Technically:** `SkTr_Ledger` quest holding: highest vanilla bounty (max of crime-faction gold, read on each wake), Fleet price, Tracker price, and derived band 0-4 with hysteresis; band = vanilla bounty + the enemy side's price (D102); for a neutral or independent player, vanilla bounty + the higher of the two prices (D128, D226); story climax can force band 4 (D06). The Tracker price is our own ledger number, never vanilla crime gold (D158): it is not counted twice, and vanilla jail or The Key's bounty clearing does not wipe it. A story floor holds until the story confrontation resolves (D146), or until the player has been away from an unresolved confrontation for 3 in-game days (D213: the floor lifts, the confrontation stays open to come back to; timeout is a tunable global; MASTER-PLAN §6 N40 for what "away" means). Mirrored to globals for conditions.
- **Punch list:**
  - [ ] D213's "away" (D220): the 3-day clock starts when the player leaves the confrontation's location without resolving it (and starts again if they come back and leave again); when it runs out the floor lifts and a story Open Season on that floor ends (F-39); the confrontation stays open.
  - [ ] The 3-day clock stores its absolute due time in universal game days and is checked on every wake and on load, never restarted (E-06, audit P-28); "left the location" is evaluated on every director wake by comparing the current location, not only on a location-change event, which is unreliable (Cydonia) (audit RT-26). Open for Stephen (MASTER-PLAN §1.2 N20; audit P-28, M24-19): one rest on a slow planet can spend all 3 days; lean: add a play-time floor (and a fixed grace with a warning on waking when the clock runs out during a wait or sleep). Not applied until he answers.
  - [ ] List of vanilla crime factions to read (UC, Freestar, Neon/Ryujin, Akila, Dazra, Va'ruun...) from xEdit.
  - [ ] `RecomputeBand()`: band edges 1,000 / 15,000 / 50,000 / 100,000; move down only 10% below an edge.
  - [ ] Define "enemy price" per side state: Tracker member = Fleet price; Fleet member = Tracker price; neutral = the higher of the two prices (D128); independent = higher of the two prices (D226: banded like the neutral player in D128; covers D11 and anyone dropped to independent by D92, D100, D101, D148 or a failed probation).
  - [ ] Globals `SkTr_G_Band`, `SkTr_G_PriceFleet`, `SkTr_G_PriceTracker`, `SkTr_G_VanillaMax` for conditions and text.
  - [ ] Band-up announcements through the device and a Message (outline §5).
  - [ ] Story floor/override hook (`SetStoryBandFloor(n, timeoutDays)`); the floor stays until the confrontation stage clears it or the 3-day away timeout runs out (D213), and pay-down cannot go under it (D146).
  - [ ] Tracker price kept only in our ledger (D158): we read vanilla crime gold but never write it for the Tracker price; test that vanilla jail and The Key's clearing leave our prices unchanged.
- **Depends on:** F-03; G-12 (crime-gold API).
- **Verify first:** `Faction.GetCrimeGold` signature in Starfield, `OnStoryCrimeGold` node availability [Unverified: `research/hunter-memory/part-c-director-and-open-season.md` §1; `research/trackers-alliance/03-faction-lockout-technical.md` "Crime-gold functions"].
- **Size / risk:** M / med

### F-11 Price sources (kills, heists, story stages, warrants)
- **Decisions:** D04, D10, D11, D114, D118, D121, D158, D167, D228 (D02 superseded by D228)
- **Technically:** price per mission, not per kill (D228, supersedes D02; patent design-around DR-5, self-check §7). Switch `SkTr_G_PriceModel`: **0 = per mission (default)**, 1 = per kill. Per mission: the price rises by an authored amount when (1) a board contract or side job completes (the `ContractCompleted` event, F-54), (2) one of our heist quest stages completes, (3) a story stage completes; (4) for Fleet players, heists add to the Tracker price in our ledger (D118 as refined by D158: the "warrants" are our own number, not vanilla crime gold). Free-roam kills add nothing. Per kill (switch = 1 only): kills of Fleet NPCs or Trackers, caught by a player-alias kill event or an SM Kill Actor node filtered on faction, also add price. In either model, killing one of our named hunters adds 0 (D228), and nothing stores which hunter died (D24). Fleet kills inside main-quest scenes never count (D167). The first-mark seed (F-12) opens the file in both models.
- **Punch list:**
  - [ ] Kill hook (price only when `SkTr_G_PriceModel` = 1; in both models it still feeds the F-12 first-mark trigger): any victim that is one of our named hunters adds 0 (D228). Prefer `Event OnKill(ObjectReference akVictim)` on the player alias [Src], filtered by `CrimsonFleetFaction` / `SFBGS003_TrackersAllianceFaction` membership, and crime-gold reads on wake; an SM Kill Actor node under a vanilla event root only if WP-013 shows zero overrides and no starvation of vanilla quests on that event. WP-013 also records which event reaches us when the player destroys a Crimson Fleet ship in space, and that the price is added once (audit RT-20).
  - [ ] Price table per mission (board contract, side job, heist, arc stage) and, for the per-kill switch, per kill (tuning sheet `docs/tuning.md`).
  - [ ] `AddPrice(side, amount, reason)` API; reason stored only as a player-side tally (for D62 readback).
  - [ ] (D228) price model switch `SkTr_G_PriceModel`: 0 = per mission (default), 1 = per kill; both modes built and tested (WP-041, WP-071); in both, a named hunter's death adds 0 and the price write never records who died (DR-5).
  - [ ] Main-quest exclusion (D167): Fleet kills during *One Small Step*, *Back to Vectera* or any other main-quest scene add no price and do not start a Fleet bounty; method per G-45 (F-85).
- **Depends on:** F-10, F-46 (side state), F-85 (G-45).
- **Verify first:** `OnStoryKillActor` / player `OnKill` in Starfield [Unverified: `research/events-and-hunt/events-and-feeling-hunted.md` A1 lists names only].
- **Size / risk:** M / med

### F-12 First-mark triggers
- **Decisions:** D03, D04, D67, D68, D98, D121, D162, D167, D228, D232
- **Technically:** `SkTr_FirstMark` quest that wakes the system when band 1 is first reached, on the first Fleet kill outside main-quest scenes (D167), on the Wanted trait (seed 1,000), on killing Ernesto (Captain's Bounty) or the Exorcism pair, and on the authored main-quest beats (Slayton, Scow hunters); also seeds a Tracker price on vanilla Fleet-captain saves (D121). A first mark only changes player-side numbers (file opened, seed price); it never sends a hunter itself: the first hunter comes on the director's normal player-state schedule as a fresh template (D232, DR-5).
- **Punch list:**
  - [ ] Read vanilla quest IDs and stages for Captain's Bounty, Exorcism, All That Money Can Buy, No Sudden Moves (xEdit).
  - [ ] Wanted-trait detection (trait perk) and seed (D98); removal of the trait anywhere (The Well, other brokers, The Minister; D162) clears it and hands the file to the Trackers (D67); detection per G-46 (F-14).
  - [ ] (D232) the first-mark dossier names the player's warrant (for example "killing of an Alliance agent"), never the victim; a fresh tier-template hunter on the director's normal schedule, no partner revenge (D68).
  - [ ] First-mark slate and device handover (outline §1).
- **Depends on:** F-10, F-11, F-43, F-45, F-14.
- **Size / risk:** M / low

### F-13 Pay-down kiosk activator and Fleet fixer
- **Decisions:** D05, D72, D93, D66, D157, D158, D180, D183, D185, D187
- **Technically:** our own activator placed at runtime beside the Trackers-branded bounty kiosks (no CK refs in vanilla cells); menu (Message or terminal) to pay vanilla bounty, Fleet price and Tracker price as separate lines (D158: paying one never changes the others); Fleet fixer NPC launders at about 25% fee and sells the forged Tracker credential for *Top of the Board* (D157). Discounts (one price formula for kiosk, fixer and contact): side rank 2 takes 5% off paydowns and laundering (D180); the Alliance Commendation (ending T4) takes 10% off paydowns for good (D187); the escape contact The Fixer launders at 15% (D185). The Key's fixer also buys Astra at 3,000 each (D183, F-87).
- **Punch list:**
  - [ ] Find kiosk refs (xEdit) and pick runtime placement offsets.
  - [ ] Activator base object (kitbash of a vanilla kiosk) + script; pay-down using `ModCrimeGold` for vanilla bounty.
  - [ ] Fixer NPC (our own) at The Key with laundering menu and the credential sale (D157). Place him on the D132 early-access route (dock to Shinya Voss), because D147 lets players who have not done *Rook Meets King* reach *Top of the Board* (MASTER-PLAN §6 N11).
  - [ ] Discounts read from player perks and flags (F-90); one shared price function.
  - [ ] Astra fence at the Key's fixer: buy list on our own vendor; Astra FormID per G-58.
  - [ ] (m0 rev 3, DR-7) the menus list only the player's own prices; pay-down and laundering change player-side prices and heat only and never write the state of the fixer or of any NPC the player dealt with (patent self-check §6 DR-7).
- **Depends on:** F-10; G-29 (runtime placement in vanilla cells).
- **Size / risk:** M / low

### F-14 Wanted trait handling (was "takeover"; changed by D162)
- **Decisions:** D67, D98, D162
- **Technically:** D162 drops the takeover. Vanilla Wanted-trait encounters are left alone and may stack with ours; we edit no vanilla records and change no vanilla globals for them. What remains: detect the trait (seed 1,000 on our ledger, D98) and detect its removal anywhere (The Well, other brokers, The Minister), which clears our Wanted entry and hands the file to the Trackers (D67).
- **Punch list:**
  - [ ] xEdit: the Wanted trait perk and every vanilla script, dialogue or vendor that removes it (G-46).
  - [ ] Removal detection: HasPerk check on load, location change and director wake (no perk-removed event assumed) [Inferred]; one-shot handover slate.
  - [x] Runtime suppression of vanilla Wanted encounters: dropped (D162); G-08 retired.
  - [ ] Known-issues note: a vanilla Wanted encounter and one of ours can arrive close together (accepted, D162).
- **Depends on:** F-12, F-85 (G-46).
- **Verify first:** removal sources and how to notice removal (G-46).
- **Size / risk:** S / low

---

## C. Hunt director and pacing

### F-15 Hunt director
- **Decisions:** D07, D24, D36, D40, D54, D57, D104, D229, D232
- **Technically:** `SkTr_Director` start-game-enabled quest with the player alias and a home-ship alias; phases Quiet, Foreshadow, Strike, Relax; heat recomputed from player state only (band, story stage, time since last strike, location type); wakes on grav jump, landing, dock, location change, crime-gold event, load, and a game-time fallback timer; one encounter of each type at a time. All wakes go through one entry point (audit P-16): one grav jump raises `OnShipGravJump` once per state, then a location change, sometimes a load, each on its own thread, so two handlers could otherwise both pass "nothing is running" and both start a strike [Src][Eng].
- **Punch list:**
  - [ ] Single entry `Wake(reason)` (audit P-16, RT-03): handlers only set a pending-reason bit and restart one debounce timer (`StartTimer(debounce, WAKE_ID)`, so a burst folds into one evaluation); all decisions run in `OnTimer` under one guard with an "evaluating" flag (E-02); a grav jump counts only at its arrival state (`aState` 2, Completed); nothing spawns until the debounce has passed and the player is loaded. WP-047 acceptance: 50 grav jumps and 20 fast travels at maximum heat give never two encounter quests of one type running and exactly one roll per arrival; a save made mid-jump gives one roll on load.
  - [ ] Phase machine with `StartTimerGameTime` quiet windows per band plus a real-time floor; every window stores its absolute due time (E-06).
  - [ ] Trigger registrations (signatures [Src]): `OnShipGravJump(Location aDestination, int aState)` (0 Initiated, 1 AnimStarted, 2 Completed, 3 Failed), `OnShipLanding(bool abComplete)`, `OnShipDock(bool abComplete, SpaceshipReference akDocking, SpaceshipReference akParent)` (no `OnShipDocking` exists), the player's `OnLocationChange(Location akOldLoc, Location akNewLoc)`, `OnEnterShipInterior` / `OnExitShipInterior`, crime-gold read (F-11), `OnPlayerLoadGame` (through Core, E-01), timer. The player's `OnLocationChange` is reported broken in Cydonia since 1.14.74, so no wake depends on it alone (E-07); WP-013 counts misses and duplicates per event over 20 trials, and the timer fallback must fire within its period when a debug flag mutes the others (audit RT-35).
  - [ ] Ship events come through one home-ship alias on `SkTr_Director`, re-pointed on the player's `OnHomeShipSet(SpaceshipReference akShip, SpaceshipReference akPrevious)` (an Actor event) and checked against the game's home ship on every load and wake (audit P-27, RT-18) [Src]. WP-013: jump, landing and dock each reach the director after buying a ship, after taking a captured ship and after switching back, with no duplicate from the old ship.
  - [ ] Location classifier: wilds, POI, spaceport/settlement, city fringe, city centre, non-aligned orbit, jurisdiction orbit (keywords). The classifier is data (FormLists of keywords and of vanilla Location forms in our plugin, keyword table from WP-010); an unknown or unkeyworded location gets the most cautious class; nothing is keyed on a cell or location name (audit RT-26).
  - [ ] Tier choice `tier = min(effectiveTier, reachCap[location])`.
  - [ ] (D229, DR-1) Picks: fixed slots, no priority fill. The director picks a slot from player state only (band, story stage, location, player-side counters); each named hunter owns one fixed slot; a slot whose hunter is not Active (Dead, Retired, Recruited, Escaped-pending-return) or not eligible gets a fresh template crew. Eligibility (band >= authored tier and the player-side story gate) is computed when read, never written by the director. No hunter's chance of being picked depends on another hunter's status, so named strikes get rarer as hunters are closed out. The first-mark hunter comes on this normal schedule too (D232).
  - [ ] Counterfactual unit test written as a checklist: change hunter A's history with player state fixed, hunter B's selection must not change; and (m0 rev 3) kill or close out hunter A, then hunter B's slot and selection are unchanged (WP-045, WP-047, WP-107; logged to `docs/design-around-log.md`).
  - [ ] Watchdog for any encounter quest older than N hours: it only asks for the quest's cleanup stage and never stops a quest whose `CanCleanup()` is false (F-22, F-30; audit P-20).
- **Depends on:** F-04, F-08, F-10, F-16, F-19.
- **Verify first:** event reliability and the grav-jump states in game (the signatures are now read in source [Src], audit web-engine-facts 4); `OnLocationChange` Cydonia bug (reported from 1.14.74, no fix found) [Unverified: `research/events-and-hunt/events-and-feeling-hunted.md` A4]; WP-201 quest lifecycle (E-04).
- **Size / risk:** L / med

### F-16 Effective reach tier modifiers (heat tied to identity and ship)
- **Decisions:** D45, D57, D99, D17
- **Technically:** `effectiveTier = band - modifiers`, where modifiers come from wearing the full Mantis set (-1, swaps pools, D45), flying a swapped/unregistered ship, a spoofed registration or jammer module, or having scrubbed a beacon (timed). Lethality (D17) and capture rules read the effective tier (D99).
- **Punch list:**
  - [ ] Read player home ship and compare with the ship the hunters "know" (stored ship ref per player, not per hunter).
  - [ ] Jammer ship module (our part) carrying an AV; read it on the home ship.
  - [ ] Beacon: a hull tag added at a strike (player state), removable at a ship tech or by an item.
  - [ ] Timer for temporary reductions.
- **Depends on:** F-10, F-59 (Mantis detection), G-21, G-22.
- **Verify first:** detecting a stolen/unregistered ship and reading module AVs on the home ship [Unverified: `research/ships/ship-building.md` §8; module AV approach Inferred].
- **Size / risk:** M / med

### F-17 Foreshadowing and tells
- **Decisions:** D35, D36, D57, D56, D75
- **Technically:** a Foreshadow step before tier-2+ strikes: informant message, gossip, wanted poster placed at runtime, calling card added to the ship; each strike records a "tell" (beacon, informant, hacked door) shown on the device with its counter. Betty Howser on crew gives an extra warning (D75).
- **Punch list:**
  - [ ] Tell table (tell, counter, text) and selection from player state.
  - [ ] Calling-card MISC and wanted-poster object placed at runtime in the ship or location.
  - [ ] Gossip via Message forms (text) and, if spliced voice is approved, a few lines.
  - [ ] Betty Howser crew check (vanilla actor, condition only).
- **Depends on:** F-15, F-43, F-66 (props).
- **Size / risk:** M / low

### F-18 Crossfire while neutral
- **Decisions:** D64, D03, D04
- **Technically:** when the player is neutral and both pools are eligible, the director can schedule a Tracker crew and a Fleet crew in the same strike; their factions are already hostile, so they fight each other.
- **Punch list:**
  - [ ] Dual-crew encounter variant with separate alias sets.
  - [ ] Check vanilla faction relation TA vs Crimson Fleet (no edit; if not hostile, our hunter factions carry the enmity).
- **Depends on:** F-22, F-23.
- **Size / risk:** S / low

---

## D. Hunters: roster, memory, looks

### F-19 Roster quest and self-only memory
- **Decisions:** D19, D24, D37, D41, D61, D91, D103, D129, D205, D229
- **Technically:** (split by audit P-10, B5; MASTER-PLAN §2.10 holds the quest table.) `SkTr_Memory`, a start-game-enabled quest that is never stopped or restarted and has **no aliases**, holds `DataVersion` and the struct array (status, authored tier, encounters, last outcome, scar stage, tactic, hull stage, flags such as spared/bribed/beaten), each record written only by that hunter's own encounter; the D129 story hunters (outside the 20) get records in the same array. `SkTr_Roster` holds only the aliases (one ReferenceAlias per named hunter) and their scripts and is safe to stop and start. Records are mirrored to custom AVs and keywords on the actor for dialogue and AI conditions by one repeatable `SyncMirrors(index)` (audit P-19). If MASTER-PLAN §2.10 keeps one quest instead, the rule is: new aliases are filled by script in `Migrate()`, never by CK fill (audit P-10, the alternative); decided before WP-005.
- **Punch list:**
  - [ ] Struct definition `SkTr:HunterRecord` (append-only).
  - [ ] AVs `SkTr_AV_Encounters`, `SkTr_AV_LastOutcome`, `SkTr_AV_ScarStage`, `SkTr_AV_Tactic`, `SkTr_AV_NextTaunt`; keywords for spared, bribed, beaten, recruited.
  - [ ] Write API callable only from the hunter's own encounter script (code review rule + log check).
  - [ ] Alias flags (audit P-10, E-05): every alias that can hold a named hunter (roster, encounter, wave, story, kidnap) is Optional, Allow Disabled, Allow Dead and Allow Reserved, and none Reserves its ref; roster aliases carry no packages (encounter aliases own behaviour); quest priority order Encounter > Story > Roster, written in `docs/naming.md`. WP-012 acceptance: a start-enabled quest with a forced alias on a CK-placed, initially disabled actor starts and fills; the same with the actor dead; the same with the flags off (the failure recorded); then a second plugin version adds an alias to the running quest.
  - [ ] `SyncMirrors(index)` (audit P-19, RT-16, VO-14): reads the record, sets every AV with `SetValue` (never a Mod call) and adds or removes each keyword to match; safe to repeat; called before `Enable` on every bring-in, after every record write while the hunter is enabled, after `Migrate()` and on load for any enabled hunter. Mirrors are never read back into the record; mirror values are small non-negative whole numbers. WP-045: `dbg verify-mirrors` reports 0 mismatches after 50 random writes; with a debug flag that skips the mirror write, a save and load repairs it.
  - [ ] Status set: Dormant, Active, Retired, Dead, Recruited, Escaped-pending-return.
  - [ ] (D229, DR-1) each named hunter's record holds its fixed director slot and Open Season seat (authored data); a hunter's status only decides whether its own slot or seat goes to a template crew, never which other hunter is picked.
  - [ ] Outcomes the record must cover (self-only, D24): "stunned" (an EM weapon knocks a human NPC out without death or bleedout, so neither event the plan listens for fires; detected by `Event OnUnconscious(ObjectReference akAttacker)` on the hunter alias [Src], written as beaten-and-escaped with its own callback line; audit P-23, RT-08) and "player fled" (the player leaves mid-fight; written to that hunter's record and the normal send-back runs; audit P-21, RT-06).
  - [ ] Delayed-consequence flags (D37) stored as player-side tallies where they affect story.
- **Depends on:** F-03; G-11 (persistence of AVs, keywords, structs).
- **Verify first:** struct-array property filled in the CK (vanilla practice [Src]); the 128-element cap still exists for script-built arrays [Src], so no array of ours passes 100 and WP-012 records the cap (any cap of 64 or more passes; roster design limit 40 records; audit §2.7, RT-34); AV/keyword survival across save/load (PC; no Xbox check, D205) [Unverified: `research/hunter-memory/00-synthesis.md` "Top CK tests" 1-2]; alias fill on parked, disabled or dead hunters (WP-012, audit P-10).
- **Size / risk:** M / med

### F-20 Named hunter actors (roster content)
- **Decisions:** D20, D31, D49, D60, D78, D91, D103, D110, D124, D129, D134, D135, D136, D138, D145, D156, D166, D168, D181, D190, D192, D193, D212, D217, D220
- **Technically:** 20 unique NPC_ records placed disabled in `SkTr_HoldingCell` (4 minor + 1 boss per tier; tier bosses Bram "Tick" Tolliver, Ines Harrow, Augustin Pell, Lasko Rhee, D135) plus the story hunters, all **outside the 20** (D129): rivals "Patience" (Odile Varrick) and Captain Teodor "Tally" Brask (separate from the tier bosses, D135), the Mantis's Shadow Joss Marrick (D138), betrayed-ally hunters Plumb and Mags Coyle (D124), the Starborn hunter Hollis Merriday (D103); plus Captain Juno Sayle, the authored leader of the regrouped Fleet on SysDef saves (D212, replacing D134's placeholder; not a hunter; her looks, voice type and writing come from `story/content/`, D217). Each with its own faction set, outfit sets per stage, combat style, name and the voice type from `story/dialogue/README.md` (no two named hunters share one; D136).
- **Punch list:**
  - [ ] (D220) the 16 minors use 8 shared vanilla face presets (one male and one female per tier); bosses and story characters keep unique faces (D78); no minor is in the Mantis pool; Juno Sayle's voice type is `crimsonfleetfemale03`, whole lines only; Repo (Lazlo Ardanza) is the Fleet-side kidnapper (F-42).
  - [ ] Roster sheet `docs/roster.md`: name, tier, minor/boss, archetype (D31; Tick = Relentless, Harrow = Code-bound, Pell = Ideological, Rhee = Mercenary, D135), side pool, voice type (from `story/dialogue/README.md`, which follows `research/vanilla-voices/07-character-voice-casting.md`; Merriday's `genericmale03` confirmed for v1, MASTER-PLAN §6 N7), weakness (D55), signature ship (bosses: *Dog Days*, *Fair Warning*, *Remembrance*, the *Camulus* copy; rivals: Brask's *Bad Penny*), client/reason.
  - [x] Roster slots resolved (2026-12-09): story hunters are extras outside the 20 (D129); rivals are separate characters from the tier bosses (D135). The 16 minor hunters still need names (roster sheet, WP-031).
  - [ ] First slice: 8 actors (1 minor + 1 boss per tier); then fill to 20.
  - [ ] Story protection for Brask, Patience, Plumb and Mags until their authored ending (D145, F-83); a closing beat for every named hunter (D156, F-84); only the 4 tier bosses and the 2 rivals are recruitable, never Plumb, Mags or Marrick (D192, D166); Merriday can be bought off (D168).
  - [ ] Bring-in / send-back routine: `MoveTo` + `Enable`, `Disable` + `MoveTo(holding)`; never Delete, never PlaceActorAtMe. Bring-in runs `SyncMirrors` before `Enable` (F-19).
  - [ ] `RestoreForNextEncounter()` on send-back (audit P-23, RT-08) [Eng]: stop combat and alarms, clear unconscious and bleedout (`SetUnconscious(false)`), restore health and limbs, remove everything not in the authored loadout and re-add the loadout, then `SyncMirrors`. Never call `Reset()` on a named hunter until WP-012 shows what it wipes. WP-046 acceptance: 20 bring-in/send-back cycles, each ending in bleedout, an EM stun or the player fleeing; the hunter comes back at full health with only the authored loadout.
  - [ ] Dead named hunter (audit P-21, RT-06) [Eng]: the engine never removes a persistent actor's corpse. At cleanup (F-22 `CanCleanup()`) any signature item still on the body moves to a recoverable container (F-88), then `Disable()` and `MoveTo` the holding marker; status Dead; never enabled again. Decided (D225): the player loots the body as normal; what is left goes to a "Recovered effects" container opened from the device.
  - [ ] Never two bodies of one hunter enabled (audit RT-24, G-11 fallback).
  - [ ] The M2 story cast (Plumb, Mags, Brask, Patience, Juno Sayle and the walk-ons) is built by WP-094 "Story cast actors": record, FaceGen, voice type and holding-cell ref; final looks stay in WP-100 (audit P-49).
  - [ ] FaceGen export for every actor (CK, `CreationKitCustom.ini` fix).
  - [ ] Bosses and story hunters wear their signature set at its current stage (D181, F-88): helmet, suit and pack where possible, plus the weapon. Minors wear vanilla-based outfits and never get a unique item, in v1 or later (D193).
- **Depends on:** F-19, F-21, F-65 (art).
- **Verify first:** FaceGen export issues [Unverified: `research/npcs/README.md` open questions].
- **Size / risk:** L / med

### F-21 Self-only upgrades and visible memory
- **Decisions:** D41, D55, D60, D78
- **Technically:** when a hunter survives, only that hunter's record changes: scar stage (CopyAppearance from scar template actors or ChangeHeadPart), outfit tier (SetOutfit), counter-tactic (SetCombatStyle, AddPerk), new taunt index; the authored weakness is never removed.
- **Punch list:**
  - [ ] 2-3 scar/dirt template actors per boss; shared stages for minors.
  - [ ] Counter-tactic table: how the player won last time -> next tactic.
  - [ ] Appearance changes (scar stage, outfit, combat style) apply on bring-in, not at encounter end (keeps changes local and cheap); AV and keyword mirrors follow F-19's `SyncMirrors` order (audit P-19 settles the earlier F-19/F-21 difference).
  - [ ] Appearance calls only after `WaitFor3dLoad()` (vanilla calls `CopyAppearance` in a first `OnLoad` after it [Src]); outfit, essential/protected and combat style are re-asserted in the actor's `OnLoad` until WP-012 shows which persist (audit web-engine-facts 13). Signatures [Src]: `Actor.SetOutfit(Outfit akOutfit, bool abSleepOutfit = false)`, `Actor.CopyAppearance(Actor akSourceToCopyFrom)`, `Actor.ChangeHeadPart(headpart apHeadPart, bool abRemovePart = false, bool abRemoveExtraParts = false)`, `Actor.SetCombatStyle(CombatStyle akCombatStyle)`.
- **Depends on:** F-19, F-20; G-11.
- **Verify first:** `CopyAppearance`, `ChangeHeadPart` for scars, `SetOutfit` exist and persist [Unverified: `research/hunter-memory/00-synthesis.md` tests 1, 3; `research/npcs/README.md` open questions].
- **Size / risk:** M / med

### F-22 Grunt tier templates and spawn pools
- **Decisions:** D07, D24, D41, D91
- **Technically:** leveled NPC lists and template actors per tier and per pool (Tracker freelancers, Fleet crews, Spacer Mantis pool, Starborn excluded); spawned with `PlaceActorAtMe` / `PlaceAtMe(..., akAliasToFill)` into fixed alias slots with `abForcePersist = false` and `abDeleteWhenAble = true` (E-10); every spawned template carries `SkTr_KW_Spawned` (audit P-29); ship pools via our own leveled ship lists; counts come from the fixed slots or our own counters, never `RefCollectionAlias.GetCount` (audit RT-34).
- **Punch list:**
  - [ ] Our own LVLN lists per tier/pool (no edits to vanilla lists).
  - [ ] Tier-1/2/3/4 outfit and weapon sets (recoloured vanilla suits, D78).
  - [ ] Cleanup (audit P-21, RT-06, replaces "Disable + Delete unseen grunts at encounter end"): encounter end sets stage "cleanup pending". `CanCleanup()` = the player has left the encounter's area, is in no scene or menu with an alias actor, and no capture is running. Then living grunts are disabled and deleted, aliases cleared, the quest stopped; dead grunts are left to the engine once the alias is cleared (delete-when-able); a script `Delete` on a body happens only in the watchdog path. Bodies and contract slates stay lootable while the player stays. All ship removal goes through `CanReleaseShip` (F-32, audit P-11). WP-048 acceptance: the four cases of RT-06, including "50 strikes, then travel, save, quit, load: save size within the G-13 tolerance".
- **Depends on:** F-23, F-65.
- **Size / risk:** M / low

### F-23 Hunter factions and relations
- **Decisions:** D01, D11, D12, D26, D50, D64
- **Technically:** our own factions (Tracker-side hunters, Fleet-side hunters, freelancers, Spacer Mantis pool, recruited) with relations set to vanilla factions at runtime; player-side factions of ours (`SkTr_Fac_FleetMarked` for the D176 hostility, F-48; a Key guest faction for early access, F-73) that the player gains or loses; no vanilla faction record edits. Rule (E-08, audit P-33): we only write relations between a vanilla faction and one of **our** factions; no call takes `PlayerFaction`, and `SetPlayerEnemy` is never used (lint in WP-070). Papyrus stores no "previous" relation and vanilla quest and crime scripts write vanilla-player pairs themselves, which is why we never write those [Eng].
- **Punch list:**
  - [ ] Faction records and default relations.
  - [ ] Runtime `SetEnemy` / `SetAlly` routines with a restore routine (F-09 inventory): one row per pair in `docs/runtime-changes.md` with the vanilla default read in SF1Edit and the exact restore call (audit M24-09).
- **Depends on:** F-01.
- **Size / risk:** S / low

### F-24 Hunter names
- **Decisions:** D38, D91, D135 (names); "never [banned word]" rule (formerly D23, superseded; see MASTER-PLAN §6 N8)
- **Technically:** each named hunter has an authored base name; optional variants via `SetOverrideName(Message)`; text slots via alias tokens.
- **Punch list:**
  - [ ] Authored name list; no generated free text.
  - [ ] Test name shows on HUD, scanner, dialogue and terminal after save/load. `SetOverrideName(Message akText)` exists and SFBGS003 uses it for bounty targets [Src]; there is no "clear override name" function, so a variant is replaced, never cleared (audit web-engine-facts 12).
- **Depends on:** G-06.
- **Verify first:** `SetOverrideName` with alias tokens and persistence [Unverified: `research/modding-practice/state-of-starfield-modding.md` §9 item 3].
- **Size / risk:** S / low

### F-25 Signature ships and hull stages
- **Decisions:** D43, D60, D91, D184, D181
- **Technically:** each boss has a persistent signature ship ref in the holding area with 2-3 pre-built hull records (enable one), minors share one design per tier; the ship grav-jumps in with `EnableWithGravJump`; if stolen (escape reward), a replacement hull ref is used. Reward rules (D184, F-89): boss signature ships taken on the final raid come registered; captor and minor ships come unregistered; Rhee's Camulus copy is never ownable or sold (F-35).
- **Punch list:**
  - [ ] Ship records built in the CK Spaceship Editor from vanilla parts (4 boss ships x 2-3 stages + 1 replacement; 4 shared minor designs).
  - [ ] Keep vanilla boarding and door markers; boarding test.
  - [ ] Stage swap routine and "stolen" flag on the hunter record.
  - [ ] Lifecycle per G-60 (audit P-26, RT-12) [Inf]: park a disabled ship ref in the holding area, bring it in with `EnableWithGravJump()`, escape as an Essential ship at low hull, return, stage swap, save and load in between; record who is aboard when the player boards (a vanilla boarding quest may fill the ship with generic crew) and whether our captain can be placed in the cockpit. G-60 fallback: signature ships are spawned per encounter from the stage's ship form and released like template ships; "persistent" then lives only in the hunter's record (hull stage, stolen flag).
  - [ ] All ship removal goes through `CanReleaseShip` (F-32, audit P-11): a ship the player is docked with, inside, piloting, or owns is never disabled or deleted.
  - [ ] Reward-ship hand-off through F-89 (registration, fleet cap, piloting class); only that hunter gets a replacement hull, and only while still active (D60).
- **Depends on:** F-19, F-65, G-13, G-60.
- **Verify first:** ship records in a medium master vs BlueprintShips companion (WP-015 ship-build test, F-01); crew assignment and the persistent-ship lifecycle (G-60) [Unverified: `research/ships/ship-building.md` §3, §8].
- **Size / risk:** L / med

### F-26 Boss resolution and recruitment
- **Decisions:** D20, D31, D60, D156, D166, D181, D190, D178, D192, D202, D220
- **Technically:** each boss resolves dead, converted (recruitable as crew/follower), or broken (retired) based on that hunter's own record; recruitment through an authored dialogue or text scene; recruitable are the four tier bosses and the two rivals, Patience and Brask (D192, refines D20); never Plumb, Mags or Marrick (D192, D166, F-79); the rivals end per F-55. Each resolution is that boss's closing beat (D156, F-84). The coin follows D181: dead = signature set + purse + raid (F-27); broken = the signature weapon as a trophy + the ship's registration or a stash code (Rhee: his stash code and the Camulus Fire Control module, D202); converted = elite crew who keeps their gear (F-92); bought off = nothing.
- **Punch list:**
  - [ ] (D220) a converted Rhee also hands over Camulus Fire Control (F-89).
  - [ ] Resolution rules per archetype from the hunter's own tallies.
  - [ ] Recruit as crew: follower/crew setup on our actor (crew faction, crew alias pattern); a recruit option only on the 4 tier bosses and the 2 rivals (D192).
  - [ ] Retirement: final slate, status Retired, actor stays parked.
  - [ ] Ending coin per resolution (D181) through F-88 drops and F-89 ships; recruitment hands off to F-92.
  - [ ] Harrow's trophy (the item she takes when you surrender) is always on her: on her body, in her hideout, or handed back if she is broken or converted (D178).
- **Depends on:** F-19, F-20, F-30.
- **Verify first:** adding a custom crew member without vanilla edits [Unverified: crew assignment page not read, `research/events-and-hunt/events-and-feeling-hunted.md` A5].
- **Size / risk:** M / med

### F-27 Boss escape and hideout raid
- **Decisions:** D60, D41, D145, D156, D181, D184, D178, D220
- **Technically:** beaten bosses grav-jump out (ship) or take an escape pod (ground: scripted run to a marker plus fade/disable); ending them for good needs a raid on their hideout (our own interior or a reused POI via our own location) or their signature ship. The same escape always fires for protected story characters before their ending (F-83, D145); raids are reused for other hunters' closing beats (F-84, D156).
- **Punch list:**
  - [ ] (D220) a boss's closing raid opens only after their 2nd escape; no permanent kill before that.
  - [ ] Escape trigger at bleedout with rarity rules, by the G-59 mechanism (audit P-22, RT-07): the hunter is Essential through its alias (`Actor.SetEssential(bool abEssential)` overrides the base record [Src]), `Event OnEnterBleedout()` on the alias script fires, the hunter leaves (walks off or fades) and nothing can kill it first. G-59 fallback: a health-threshold exit with a short damage-immune window (player-facing: Stephen pre-approves, N20). WP-014: 20 defeats give 20 escapes; 5 with explosives; 5 with a companion landing the last hit.
  - [ ] 4 boss hideouts: our own interiors or PCM-placed overlays (one per boss); built functional with placeholder art in WP-126 "M3 functional cells and modules", final art in WP-115 (audit P-50).
  - [ ] Raid quest template (owned by WP-109, audit M24-13); on completion status Dead/Retired.
  - [ ] Raid loot: an authored stash (credits and tier gear, never random legendaries), the boss's books (Broker lot numbers, D108), the signature set at the stage reached (F-88), and the signature ship, registered (F-89); Rhee gives the Camulus Fire Control module instead.
- **Depends on:** F-20, F-25, F-30, G-30 (PCM overlays), G-59 (hunter survival).
- **Size / risk:** L / med

### F-28 Callbacks and taunt selection
- **Decisions:** D61, D81, D136, D139
- **Technically:** lines come from `story/dialogue/` (per-character callback and taunt tables); each hunter's next taunt/hail/slate line is picked from their own record (place, weapon, fled/paid/won) via conditions on AVs; lines play once and are rate-capped; no line mentions another hunter's changed state. Write order (audit P-19, VO-14): the callback values (last outcome, bought-off count, same-place flag) are written to the hunter's actor values by `SyncMirrors` when the previous encounter ends, and the same-place flag when the next encounter's location is chosen, before the actor is enabled; the hail starts only from a quest stage set after those writes, because dialogue conditions are evaluated by the engine apart from Papyrus and would otherwise fall to the neutral line.
- **Punch list:**
  - [ ] Condition scheme on dialogue INFOs and Message variants. Every non-scene voiced INFO (taunt, callback, hello, crew line) carries a speaker restriction (the hunter's alias or ID) as its **first** condition, or any vanilla NPC with the same voice type can say it; a scan gate in every package that adds voiced INFOs (audit P-38, VO-13) [Eng].
  - [ ] Played-once flags per line and the global rate cap are our own values (resettable by `dbg`), not the engine's once-only flag, so QA can replay a line (audit VO-16).
  - [ ] A callback is spoken before the hunter is made hostile, or by the comms proxy of F-76's speaker model, never by the fighting body at combat start, where engine barks cut it off (audit VO-17) [Inf].
  - [ ] Debug dump of the values read at selection time; a case repeats each of the five outcomes 5 times and expects the matching callback 5 of 5 (audit VO-14).
  - [ ] Vanilla barks on our hunters follow `docs/bark-policy.md` (WP-033; per voice type and subtype: inherit, mask with our own INFO, or accept silence, from the transcripts' CONDITIONS column); M1 exit "the 8 slice hunters are heard in combat" (audit P-38, VO-12).
  - [ ] Writing lint: a checklist grep for other hunter names in each hunter's lines (now part of F-78, D139).
- **Depends on:** F-19, F-76 (dialogue records), F-63 (voice).
- **Size / risk:** M / low

### F-29 Intel and fixed weakness
- **Decisions:** D55, D30
- **Technically:** intel items (slates, captor's books, interrogation outcomes) set player-side "known" flags per hunter field; the device dossier shows habits, employer and the authored weakness once known; the weakness is a fixed mechanic (damage type, perk, AI behaviour) never removed by upgrades.
- **Punch list:**
  - [ ] Intel flags (player-side) per hunter: habit, employer, weakness.
  - [ ] Weakness implementation per boss (combat style gap, damage vulnerability via perk/spell).
- **Depends on:** F-19, F-43, F-45.
- **Size / risk:** M / low

---

## E. Encounters

### F-30 Ground encounters by reach tier
- **Decisions:** D07, D17, D19, D36, D99
- **Technically:** encounter quests cloned in structure (not edited) from `OE_KMK_HostileHumans_Ship`: tier 1 ship lands at a new POI or in the wilds; tier 2 professionals at spaceports/settlements/outposts with a warning; tier 3 reckless on city fringes; tier 4 anywhere including city centres. Fixed alias slots `Crew01..Crew06`, one named hunter alias.
- **Punch list:**
  - [ ] Encounter quest template `SkTr_Enc_Ground_T<n>` with stages: setup, arrive, hail/warn, fight, buy-off, defeat-player (capture), win (escape/kill), cleanup pending, cleanup.
  - [ ] Lifecycle rules (audit P-20, RT-05; E-04; shared by every repeatable quest): `ResetState()` is the first call of the startup stage and sets every variable; the shutdown stage cancels every timer id and unregisters every event; every timer and event handler returns at once unless the quest is running and its run counter matches; the result of `Start()` is checked and a failed start is reported to the director; the watchdog only asks for the cleanup stage. The behaviour table comes from verify WP-201 "Quest lifecycle" (50 stop and start cycles of a quest holding an alias, a timer, a remote registration and a scene); fallback: two identical encounter quests used in turn.
  - [ ] Start path (audit RT-21): script `Start()` (no Story Manager); the named hunter and markers are forced into their aliases in the startup stage; grunt slots are Optional and filled by `PlaceAtMe(..., akAliasToFill)`; `VerifyFill()` checks hunter, ship and a minimum crew; on failure the quest cleans up, tells the director "not started", and the director sends a template crew or skips with a log line. The debug terminal starts encounters by the same path.
  - [ ] Landing via `EnableWithLanding()` of a hunter ship at a spot chosen at runtime near the player, per G-61 (audit P-26, RT-13; vanilla lands ships at authored landing areas in overlays); G-61 fallback: the crew arrives on foot from a marker 100-300 m away with a fly-over sound (player-facing: Stephen pre-approves, N20).
  - [ ] Defending against a tier-2 strike with guards and civilians in view adds no vanilla crime gold when the player hits only hunters (WP-048; audit RT-22), so our own strike never raises the band by itself.
  - [ ] Navmesh fallback (`MoveToNearestNavmeshLocation`).
  - [ ] Budget: 1 named + 4-6 grunts (normal strike).
- **Depends on:** F-15, F-19, F-22, F-31, G-19, G-59, G-61; verify WP-201.
- **Verify first:** spawn pathing on procedural planets [Inferred risk: `research/modding-practice/state-of-starfield-modding.md` §8 pitfall 5].
- **Size / risk:** L / med

### F-31 Buy-off and talk-down
- **Decisions:** D19, D36, D168 (Merriday too)
- **Technically:** a mid-fight surrender/parley option (hail in space, Message menu or dialogue on the ground) with bribe amount from band and a Persuasion-style check; outcome written to that hunter's record only.
- **Punch list:**
  - [ ] Trigger: hunter health threshold or player request via device.
  - [ ] Bribe formula; credits removed; ceasefire packages; hunter leaves.
  - [ ] Talk-down check (skill or speech challenge pattern from vanilla).
  - [ ] Yield state before any dialogue (audit VO-18) [Eng]: a hostile actor in combat does not open dialogue, so the hunter and crew stop combat and ignore hits for the length of the scene; the capture intercept and other strikes are held while a talk scene runs; if the scene ends without a choice (player walks off, 30 s timeout) combat resumes. Gate question for WP-014: can the player open dialogue with a just-yielded hunter while other hostiles are alive? Fallback: the Message-menu route above.
- **Depends on:** F-19, F-30, F-32.
- **Size / risk:** M / med

### F-32 Space encounters by tier
- **Decisions:** D42, D17, D57
- **Technically:** in non-aligned orbits only: tier 1 one ship drops in; tier 2 interdiction (hail, warning, attack) cloned from `SE_Player_KT_Trait_Wanted` stage pattern; tier 3 a wing plus a boarding attempt (can lead to capture); tier 4 flagship (F-35). Ships via `PlaceShipAtMe(..., akAliasToFill)` or named ship refs with `EnableWithGravJump`.
- **Punch list:**
  - [ ] Non-aligned system detection (location keywords / jurisdiction).
  - [ ] `SkTr_Enc_Space_T<n>` quests with hail scenes (Message or spliced voice).
  - [ ] Boarding attempt: hunter ship docks with player (`bool InstantDock(ObjectReference akTarget)` [Src] or AI) and crew boards; defeat -> capture (F-40). No Papyrus function to "board the player's ship" was found by name [Src]; G-20 stays open with its fallback ready.
  - [ ] Ship release guard (audit P-11, RT-01, B8) [Eng][Inf]: `CanReleaseShip(ship)` is false while the player is docked with it (`IsDockedWith`), inside its interior, in its pilot seat, or it is the home ship or in the owned list (`Game.GetPlayerOwnedShips`). While false the quest waits in "cleanup pending" with hostile packages cleared and retries on undock, location change and a timer. A player-owned ship is never disabled or deleted: it leaves our aliases and is treated as an unregistered captured ship (D57, F-89); if it is a signature ship, only that hunter's "stolen" flag is set (D60). All ship removal in F-22, F-25, F-35, F-58 and F-72 goes through it. WP-015 acceptance: the player disables, boards and takes the pilot seat of a spawned hunter ship; cleanup, the watchdog and the shutdown routine leave it intact with its cargo, save and load clean; docked-only and aboard-only, cleanup waits, then completes after undock. Fallback: template hunter ships get the no-pilot-seat treatment of the Camulus copy (G-52 method); signature ships stay takeable only through F-89.
  - [ ] Cleanup, once `CanReleaseShip` passes, by the vanilla pattern [Src]: `DisableWithGravJump()`, remove the ship from every alias, `Delete()` linked refs, then `Delete()` the ship.
  - [ ] On arrival with a vanilla hail scene running, our hail waits until the player is out of the scene or the strike is re-queued; 10 trials, no overlapping hails (audit RT-22).
- **Depends on:** F-15, F-22, F-25, G-13, G-20, G-60.
- **Verify first:** commandeering a spawned hunter ship (WP-015, audit P-11); hail dialogue setup (WP-015: our quest hails the player in space with a text-only line and three replies; fallback a Message-form hail, audit RT-33), boarding of the player's ship by NPCs [Unverified: `research/events-and-hunt/events-and-feeling-hunted.md` A3 gaps; `research/ships/ship-building.md` §3 Better Boarding Encounters pattern].
- **Size / risk:** L / high

### F-33 Scan sweep and hiding
- **Decisions:** D58, D57
- **Technically:** at tier 2+ in non-aligned space, a probe object appears on the scanner with a radius and countdown; the player hides by landing/docking, grav-jumping out, running silent (engines at zero power, if readable), or a jammer that shrinks the radius; caught = strike.
- **Punch list:**
  - [ ] Probe as a small ship/space object with a map marker and a timer.
  - [ ] Distance check on a timer; radius from settings and jammer.
  - [ ] Run-silent check if G-05 passes; else omit the option.
- **Depends on:** F-32, F-16, G-05.
- **Verify first:** reading ship speed and power allocation in Papyrus [Unverified: TODO item; `GetPartPower` listed in `research/ships/ship-building.md` §3 but untested].
- **Size / risk:** M / high

### F-34 Cruise-mode interdiction
- **Decisions:** D73, D42
- **Technically:** tier-2/3 variant that drops the player out of in-system cruise (Free Lanes) like the vanilla Starborn interdiction.
- **Punch list:**
  - [ ] xEdit: find the vanilla Starborn interdiction quest and how it exits cruise.
  - [ ] CK prototype in our own quest.
- **Depends on:** G-18.
- **Verify first:** whether cruise exit is scriptable without vanilla edits [Unverified: D73 "needs a CK prototype"].
- **Size / risk:** M / high

### F-35 Tier-4 legendary flagship
- **Decisions:** D43, D42, D60, D184, D205
- **Technically:** copies (new records) of the vanilla legendary ship forms SE_ZW15 Camulus (GBFM 00054511), SE_ZW14 Shroudbearer (0005450F), SE_ZW08 Blattodea (0004430F) in our plugin, renamed and re-crewed with our tier-4 hunter and faction; spawned with `PlaceShipAtMe`. D184: the Camulus copy is never ownable and never sold, even with other mods installed; its reward is the Camulus Fire Control module (F-89).
- **Punch list:**
  - [ ] Duplicate the GBFM records in the CK (or BlueprintShips companion) without touching the originals.
  - [ ] Crew and captain assignment; hunter faction.
  - [ ] Spawn test on PC; performance with escorts (no console test, D205).
  - [ ] Ownership guard (G-52): no boarding or pilot-seat access on the copy; delete it when the encounter ends, through `CanReleaseShip` (F-32); on load, remove it with `Game.RemovePlayerOwnedShip` if any other mod made the player its owner; never listed at a vendor.
- **Depends on:** G-04, F-25.
- **Verify first:** spawning a copied legendary GBFM on PC [Unverified: `research/ships/legendary-ships.md` "needs CK check"; `research/xedit-lookups/README.md` §3].
- **Size / risk:** M / high

### F-36 City shadows
- **Decisions:** D59, D07
- **Technically:** in bands 2-4, a disguised hunter (civilian outfit) follows the player in a city using follow packages; if the player scans them with the vanilla bounty scanner (red silhouette, `SetBountyWantedAV` pattern) the player gets the first move; otherwise an ambush in a quiet spot.
- **Punch list:**
  - [ ] Shadow encounter quest with a follow package at distance.
  - [ ] Scanner tag on the shadow using the vanilla bounty-target mechanism (no edits).
  - [ ] "Spotted" detection (scanner event or activation) and ambush trigger.
- **Depends on:** F-30, G-24.
- **Verify first:** reusing the Trackers scanner red-silhouette on our actor; scan event [Unverified: `research/tracker-device-ui.md` §3c; `research/trackers-alliance/05-bounty-boards.md` SetBountyWantedAV note].
- **Size / risk:** M / med

### F-37 City security takes sides
- **Decisions:** D50 (patent form Proposed; passes with DR-2, self-check §8), D24, D158, D170
- **Technically:** while a hunt is scheduled in a settlement with its own security, our hunter factions are set allied with that settlement's security faction (Trackers hunting the player) or the security faction is set enemy to our Fleet-side hunter factions (Tracker player hunted by Fleet); no relation to the player is written (E-08; audit P-33 removed "allied with the player": guards enemy to the Fleet hunters is enough); faction-level only, set from player state only (DR-2, m0 rev 3): set while the player is in that jurisdiction with a real vanilla bounty there (D170) and the director has a hunt scheduled from player state; cleared when the player leaves, pays the bounty or drops in band; never set or cleared because an encounter ended or a hunter died, fled or was bought off. D158: city guards react only to real vanilla bounties, so our Tracker price alone must not make guards hostile; D170 settles how this fits D50: the alliance applies only where the player has a real vanilla bounty in that jurisdiction; otherwise guards stay out (independents included).
- **Punch list:**
  - [ ] Security faction list (UC, Freestar/Akila, Neon, Ryujin, Paradiso...) from xEdit.
  - [ ] Set and restore relations on the DR-2 player-state conditions only (set: in the jurisdiction, real vanilla bounty, hunt scheduled; restore: left, bounty paid or band dropped), never on an encounter's end or a hunter's death, flight or buy-off; never per-NPC; one row per pair in `docs/runtime-changes.md` with the vanilla default; an on-load watchdog: when the DR-2 conditions are not met, every security pair is at its default (audit M24-09).
  - [ ] Test on each city.
- **Depends on:** G-07; the patent self-check's view on D50 (WP-028, D211: D50 passes with DR-2).
- **Verify first:** faction alliance changes on security at runtime [Unverified: TODO "Prototype city security joining a hunt"].
- **Size / risk:** M / med

### F-38 Sanctuaries (The Key through tier 3)
- **Decisions:** D72, D105, D59, D130, D132
- **Technically:** director never schedules inside The Key until tier 4 or Fleet arc step 3; Fleet-ending saves that join the Trackers make The Key hostile (faction relation at runtime).
- **Punch list:**
  - [ ] Location check in suppression.
  - [ ] Key-hostile switch for D105, through our own player-side faction (F-23, E-08), never a relation on the player.
  - [ ] Early-access limits (F-73) do not change sanctuary rules: the whole Key stays hunter-free through tier 3.
- **Depends on:** F-08, F-46, F-48.
- **Size / risk:** S / low

### F-39 Open Season
- **Decisions:** D40, D63, D93, D104, D114, D24, D145, D146, D189, D205, D213, D220, D229
- **Technically:** `SkTr_OpenSeason` quest scheduled only by player state (entering band 3/4, authored story stages, time at band 3+) at band 3+ only; 24-game-hour Broker warning; seats fixed (3 at band 3, 5 at band 4) on an authored seat map per band, seat k belonging to one named hunter (the map may rotate only by a player-side counter, such as the number of Open Seasons the player has had); a seat whose hunter is not Active gets a fresh template crew, no priority fill (D229, DR-1); wave membership is fixed by the snapshot at the start (DR-8); staggered waves with at most 2 named on screen; grav-jump ends the current wave; the gap before the next wave is the same whatever ended the last one (hunters killed, fled, bought off, or the player jumping away; DR-8); ends when seats are spent, a timer runs out, or the player pays below band 3. A story Open Season (the lead-in to each finale, D114) cannot be cancelled by paying down, and the band-4 floor holds until the confrontation resolves (D146). Protected story characters in seats cannot die there (D145, F-83).
- **Punch list:**
  - [ ] (D220) a story Open Season ends when its floor lifts (D213 "away" per F-10).
  - [ ] Scheduler and one-shot flags; warning hail/poster. The 24-hour warning stores its absolute due time (E-06); a time jump larger than the window makes it due once, not several times (audit P-28, RT-19). Open for Stephen (MASTER-PLAN §1.2 N20; audit P-28): one rest on a slow planet can spend the whole warning; lean: a play-time floor (default 20 minutes of play). Not applied until he answers.
  - [ ] Snapshot membership from the seat map (D229, DR-1, DR-8); counterfactual check as in F-15: kill or close out hunter A, hunter B's seat and selection are unchanged; the next wave's gap is identical whether the last wave ended by kills, flight, buy-off or a grav jump (WP-107).
  - [ ] Wave sub-quest with alias slots, following F-30's lifecycle rules (E-04); wave end on `OnShipGravJump` heard through the director's home-ship alias (F-15, audit P-27).
  - [ ] Cancel and timeout handling (pay-down cancels only non-story Open Seasons, D146; a story Open Season ends when its floor lifts, 3 in-game days after the player leaves the confrontation's location without resolving it, D213 as defined by D220); cleanup.
  - [ ] PC soak with 2 named + 8-10 hostiles ground, 4-5 ships space, within the G-28 pass lines measured on PC with the full roster placed in holding; keep a margin, since console headroom is untested (D205) (audit P-29b).
  - [ ] Rewards (D189): no extra payout; named hunters drop their normal drop (F-88), crews their vanilla loot; one Commendation and a stamped "Lot closed" poster for the Ledger Wall (F-91).
- **Depends on:** F-15, F-19, F-30, F-32, G-28.
- **Verify first:** Papyrus budget and spawn cost, measured on PC (G-28; consoles untested, D205) [Unverified: `research/hunter-memory/part-c-director-and-open-season.md` §3].
- **Size / risk:** L / high

---

## F. Capture, escape, kidnapping

### F-40 Player capture (defeat handling)
- **Decisions:** D17, D34, D94, D99
- **Technically:** in tiers 1-3 (effective tier), when the player would be defeated by a hunter, the game fades out and the player is moved to a captor's cell or ship brig with gear stored in a container; in tier 4 normal death applies. One capture or kidnap at a time. No opened source shows a working on-foot "defeated, not dead" recipe in Starfield; vanilla proves only the essential-ship version (`UC01_ShipSimAliasScript`, `OnEnterBleedout` on a ship) [Src] (audit P-24).
- **Punch list:**
  - [ ] Defeat detection without SFSE: method per the G-19 result (audit P-24, RT-09). WP-014 compares (A) the player alias flagged Essential only while a tier 1-3 strike is live, with defeat taken from the player's bleedout event, against (B) a conditioned ability that fires at a health threshold (no timer polling; a threshold cannot catch a one-hit kill), recording which survives a grenade at full health, a long fall, 3 hostiles and a boss one-shot; plus a damage-immune window during the fade (`Actor.SetGhost(bool abIsGhost = true)` [Src]). Defeat in space (hull at zero: ship Essential then boarding then capture, or normal death in space) is decided by WP-014 and written here.
  - [ ] Control lock: one input layer (`InputEnableLayer.Create()` [Src]) owned by `SkTr_Core`, released on load when no capture is live and released first by the shutdown routine (F-72), so a lock saved while active can never leave dead controls (audit P-24).
  - [ ] Transport: fade, `MoveTo` cell marker, strip gear to a container, restore on escape.
  - [ ] Capture locations: 2-3 reusable brig/cell interiors (our own cells) and a captor ship brig.
  - [ ] Lock: only one capture/kidnap quest running.
- **Depends on:** G-19, F-30, F-32.
- **Verify first:** a reliable "player defeated" hook and safe teleport in combat [Unverified: not covered by research; inferred from FO4 practice; audit web-engine-facts 18 could not verify one]. High-priority gate; G-19 now lists the hard cases.
- **Size / risk:** L / high

### F-41 Escape quest and rewards
- **Decisions:** D18, D94, D123, D108, D157, D185, D186, D184, D57, D55, D204
- **Technically:** escape quest template (break out of cell/brig, recover gear, leave). You always get your gear back from the evidence locker; a failed escape = release with a fine, gear returned. Then you take **1 of the 4** (D185, D204, refines D18): the captor's ship (unregistered, D184; it lowers your effective tier until registered, D57); the captor's books (a Broker clue, D108, that captor's fixed weakness on the device, D55, and a stash location with credits); a contact, each kept for the game and offered once (**The Fixer**: launders your price at 15%; **The Dock Clerk**: scrubs one ship's registration free once per band; **The Informant**: one extra warning before every tier-2+ strike, stacks with Betty Howser, D75); or a rank of the escape perk **Slipped the Cuffs** (Holdout, Cell Reader, Ghost Out; it carries into NG+, D186). All four are player-side only. Used-up options (each contact once, the perk at rank 3, a full fleet) are not offered; if none is left, credits from the captor's purse. Ships and books stay on offer every escape, and captures have no cap: every loss at tiers 1-3, one at a time (D204, D94).
- **Punch list:**
  - [ ] Escape quest stages and fail state (release + fine).
  - [ ] Captor-ship reward through F-89: `Game.AddPlayerOwnedShip` with registration left unset; flag that hunter "stolen" (F-25); full fleet or low piloting greys the option out.
  - [ ] Slipped the Cuffs: 3 ranked perk records (Holdout: a hidden sidearm stays on you through capture; Cell Reader: our cell doors and cuffs open one lock tier lower; Ghost Out: effective tier -1 for 24 hours after an escape, F-16).
  - [ ] Three contacts: The Fixer, The Dock Clerk, The Informant (real names from WP-079), as our own NPCs or slate contacts; services read by F-13 and F-15.
  - [ ] One-of-four pick (Message form, confirm per F-86 style; D204); used-up options (all contacts taken, perk at rank 3, full fleet) are not offered; if none is left, credits from the captor's purse through F-87 (D204).
  - [ ] Playtest: Stephen checks the four options feel worth about the same and the names read well.
  - [ ] (m0 rev 3, DR-7) the contacts' services (laundering, registration scrub, warnings) change player-side state only, never the contact's or any hunter's state.
  - [ ] Captor's books are no longer the only source of story items (D157): the midpoint books also drop from any beaten boss or Dace Orrin, and the forged credential is sold by the Key's fixer (F-80, F-13).
- **Depends on:** F-40, F-25, F-16, F-87, F-89, F-90; G-14, G-52, G-54.
- **Verify first:** granting a hunter ship to the player without vanilla edits [Unverified: inferred from vanilla ship takeover].
- **Size / risk:** L / med

### F-42 Companion kidnapping
- **Decisions:** D15, D71, D94, D107, D120, D135, D189, D220, D231
- **Technically:** at tier 3+, a hunter takes a companion who is not the current follower from a ship, outpost or errand (Lodge only at tier 4); the companion is disabled/moved to a hostage cell, a ransom slate arrives; options pay (Constellation ransom insurance covers part), trade yourself, or track the hunter to the hostage (rescue modelled on *Matters of the Hart*); the companion is released only by the player's act on the hostage (opening the cell, talking to them), by paying, by a trade, or by the time limit (plus quest-safe mode or a vanilla quest needing them), never automatically because the kidnapper died or was beaten (D231, DR-4); the kidnapper's outcome goes into the kidnapper's own record only; timeout release drops affinity toward Dislike.
- **Punch list:**
  - [ ] (D220) a Fleet-side player's companions are taken by the freelancer Repo (Lazlo Ardanza, tier 3); Tracker-side kidnaps keep the template kidnapper; other kidnap crews use a spacer voice type no named hunter uses.
  - [ ] Eligible cast list with exclusions (children, the Emissary, dead, quest-locked) as FormList + conditions; includes Aja Mamasa (PD_AjaMamasa 002BACF8, xEdit 2026-12-08).
  - [ ] Hostage move and restore (never kill; set Essential/Protected via alias flags on our alias; alias flags per E-05). The companion is never disabled for longer than the fade; an on-load watchdog releases any hostage whose kidnap quest is not running; crew assignment is recorded at the take and restored at release (audit M24-28). The readme gives PC recovery steps for a plugin removed mid-kidnap without the routine.
  - [ ] Ransom: price global read by the vanilla-style pay option (D107 says vanilla reads a global we can set); Constellation's ransom insurance covers 75% of the first ransom, then 50%, then 25%, with the player's share also scaled by band (D135).
  - [ ] Reused vanilla lines referenced by INFO (Sarah's insurance line etc.; scene list in `story/dialogue/vanilla-characters.md`).
  - [ ] Affinity drop via CompanionAffinityScript or `COM_Affinity` AV (000A1B80; level AV `COM_AffinityLevel` 002B5EC8; xEdit 2026-12-08); function names per G-34.
  - [ ] Prototype on Vasco; Barrett repeat Fleet hostage.
  - [ ] Kidnap timeout and ransom deadline store absolute due times (E-06; audit RT-19).
  - [ ] Rescue by force (beat the kidnapper, then free the hostage yourself) pays the kidnapper's purse (F-87) and raises that companion's affinity (G-34); paying uses the insurance (D135, D189).
  - [ ] (D231) no release stage is set by the kidnapper's death or defeat; test: beat or kill the kidnapper and walk away, the companion stays held until freed, paid, traded or timed out.
- **Depends on:** F-40 (lock), F-08, G-09, G-16, G-34, F-64 (vanilla line references), F-72 (uninstall frees companions).
- **Verify first:** companion quest-lock detection; affinity function names [Unverified: TODO "CK check (D94)"; `research/xedit-lookups/README.md` §6].
- **Size / risk:** L / high

---

## G. Device, text and UI

### F-43 Tracker device
- **Decisions:** D55, D56, D57, D117, D54, D38, D182, D180, D179, D196, D208, D229, D222
- **Technically:** a hotkeyable item whose equip/use script rebuilds dynamic terminal entries and activates a hidden persistent terminal ref; screens: home (band, hunt phase, clock lines like "Vey is 2 jumps out" / "Open Season in 18h", the client > Broker > hunter chain, Track button), hunters/targets list, dossier (history, intel, weakness), archive, settings.
- **Punch list:**
  - [ ] Device item (weapon-type or aid-type) with mesh (F-66).
  - [ ] Hidden terminal ref in the holding cell; TMLM pages with `AddDynamicMenuItem` / `AddDynamicBodyTextItem` and text replacement.
  - [ ] Track: quest objective + marker on the hunter's last-known location.
  - [ ] Fallback UI if G-10 fails: chained Message forms.
  - [ ] WP-011 sizes the test to the real list: 40 dynamic entries (paging if a limit is found), the terminal ref in a different, unloaded interior cell, also opened while captured and aboard a hunter ship; tag syntax read from vanilla TMLM in the CK, since the pinned SF1Edit cannot parse TMLM; terminal text linted from its source sheet and screenshots (audit RT-29, P-07). Terminal API [Src]: `AddDynamicMenuItem(ObjectReference aTerminalRef, int aiTemplateIndex, int aiItemID, Form[] akTagReplacementForms)`, `AddDynamicBodyTextItem`, `ClearDynamicMenuItems`, `OnTerminalMenuItemRun(int auiMenuItemID, TerminalMenu akTerminalBase, ObjectReference akTerminalRef)`.
  - [ ] (m0 rev 3, DR-7) every screen lists only the player's own acts, prices and intel and each hunter's own record; no screen shows another NPC's resulting state (no "X took Y's place"); the clock line names only the hunter the director picked from player state (D229).
  - [ ] Commendations page (D182): the first list in `story/rewards/item-names-v1.md` (8 entries; the finish-your-arc Commendation under its D196 name, and "Top of the Board" renamed per D208, awarded on your own band 4), from our own globals; home screen shows the side rank (D180) and the Venator title (D179). Names per D222: band-4 Commendation **Six-Figure Head**, finish-your-arc **Settled Account**; Harrow's crew perk **Bring 'Em Breathing**.
- **Depends on:** G-10, G-27, F-19, F-10.
- **Verify first:** item-triggered `Activate` on a hidden terminal (in combat, in ship, zero-g); TMLM tag syntax; dynamic item limits [Unverified: `research/tracker-device-ui.md` §6].
- **Size / risk:** L / high

### F-44 Alerts and messages
- **Decisions:** D35, D36, D56, D111, D136
- **Technically:** a central `SkTr:Alerts` script that shows Message forms (with text replacement) for band changes, warnings, Broker hails, Burned beats; rate-limited; never Debug functions.
- **Punch list:**
  - [ ] Message form set and an alert queue with cooldown.
  - [ ] Ship-comms style hails (Message or scene). Broker hails stay text (D136 narrative device); Burned-beat messengers speak whole vanilla lines (`story/dialogue/vanilla-characters.md`), through F-76 and its speaker model (audit P-31).
  - [ ] Every `Message.Show` blocks its thread until the player answers: never inside a guard (E-02; audit P-17, P-18).
- **Depends on:** G-27.
- **Size / risk:** S / low

### F-45 Slates, contract slates and dossiers
- **Decisions:** D30, D35, D62, D69, D109, D117, D135, D151, D212, D217, D220, D227, D230, D232
- **Technically:** text from `story/dialogue/broker.md` (B-1 onward) and the [TEXT] rows of the character files; book/slate items (BOOK records) carried by every hunter (issuer, client, reason, Broker stamp), personal logs for bosses and targets, finale invoice slate; live text via alias/text replacement where supported, else pre-authored variants selected by conditions.
- **Punch list:**
  - [ ] (D220) the Broker's invoices say "listing fees", never "replacement fees" (patent wording); where the player has no *Starjacker* callsign, slates and the invoice use the callsign picked from Mags at *Buy-In*, or `Unknown` for independents (G-48).
  - [ ] Slate templates; client and reason text chosen from the save-keyed list (F-53; text only, D230).
  - [ ] (D232) the first-mark dossier names the player's warrant, never the victim (F-12).
  - [ ] (D227) the Broker's slate to every betrayer when the betrayal applies, naming the Counting Room's orbit: debt-slate text for a debtor, receipt text for a payer (never "paid in full"); both texts from WP-079 (F-57).
  - [ ] (m0 rev 3, DR-7) the invoice and every dossier list only the player's own acts, prices and intel, never another NPC's resulting state.
  - [ ] Check live text replacement in slates (G-27); else variant sets.
  - [ ] Finale readback slate built from player-side tallies (D62), laid out as the Broker's invoice (Lot 0001, D109).
  - [ ] Juno Sayle's finale slate and invoice (D212 replaces D151's per-leader slates for Estelle and Rokov); text from `story/content/` (D217) through WP-079.
  - [ ] Broker house style (D135): scale stamp, "- B." signature, lot numbers falling with band (4000s at band 0-1, 3000s at band 2, 2000s or lower at band 3, under 1000 at band 4); gender never stated (lint in F-78).
- **Depends on:** G-27, F-19, F-53.
- **Verify first:** live alias replacement in Starfield books/slates [Unverified: `research/tracker-device-ui.md` §3c, §6 q4].
- **Size / risk:** M / med

---

## H. Sides, lockout, boards, save-state

### F-46 Side state machine
- **Decisions:** D177, D01, D04, D05, D11, D12, D28, D29, D92, D95, D100, D101, D106, D119, D121, D127, D128, D133, D141, D144, D148, D149, D150, D153, D154, D159, D173, D175, D180, D188, D220
- **Technically:** `SkTr_Sides` quest holding side state: Neutral, Tracker, Fleet, Independent, Expelled, plus flags (betrayed once, Trackers door shut, debt owed); join flows apply ledger clears; transitions drive lockout, hunter pools and boards.
- **Punch list:**
  - [ ] (D220) only Patience and Plumb count as Tracker boss hunters for the D106 door-shut rule, and only the Trackers' own price counts toward its band 4, never the story floor (D146); the D101 deadline is 7 in-game days; a failed probation job gets one retry, then expulsion to independent; the D92 one-time Tracker offer uses the D172 scripted join (F-74); a rejoin after expulsion gives membership and board work only, unless the door is shut.
  - [ ] State diagram in `docs/sides.md` covering every D-ID above.
  - [ ] One writer (audit P-18, M24-10; E-03): all side writes go through `SkTr:SidesQuest.RequestTransition(reason)`, which queues requests and applies them one at a time; the F-86 confirm box is shown outside any guard and the request is re-validated after it returns, and a request no longer valid is dropped and logged. WP-070 scans that no other script writes side properties (positive-control fixture) and fires a door-shut event while a *Sworn* confirm is open. Vanilla stage changes reach this feature only as `SkTr:VanillaState` events (F-85; audit M24-22).
  - [ ] Side-state timers (the D101 7-day clock, the D100 debt) store absolute due times (E-06) and are listed in `docs/timers.md` with their cancel points (go to ground, the D154 pause, Prepare to uninstall) (audit M24-19).
  - [ ] Join Trackers: the real join is the vanilla one (intro + SFTA00, D133); finishing it offers our side quest *Sworn* whatever the vanilla bounty (D141, F-74; the old 15k bar no longer gates the Tracker side); accepting *Sworn* sets our Tracker side and clears vanilla bounty under 15k (larger bounties stay and count toward the band; the call and factions per F-74, audit M24-21); a vanilla Tracker who declines *Sworn* is Neutral in our system (D141); door shut rule (D106; a shut door blocks *Sworn*, D173); a betrayal at the climax skips it (D127).
  - [ ] Join Fleet: clears Fleet price (D04); Mantis higher buy-in and loyalty test (D48).
  - [ ] Member warnings/expulsion at 15k+ (D101); for a player who accepts *Sworn* already at 15k+, the warning clock starts at acceptance (D144); SysDef siding drops to independent with one-time Tracker offer (D92; its 15k exemption is moot, D141).
  - [ ] Tracker side in the vanilla Fleet questline (D148): our hunters stay in our own factions and never change the vanilla Crimson Fleet's stance to the player; taking the Fleet ending in *Legacy's End* while on our Tracker side drops you to independent with a one-time Fleet offer (detection G-40).
  - [ ] Betrayal to a side never joined in vanilla (D149): to the Trackers without SFTA00 done, a script completes the join and sets membership (G-41, F-74); to the Fleet before *Rook Meets King*, D132 limited Key access (F-73).
  - [ ] One story arc per playthrough (D150): a player-side flag set when an arc finishes or is left; rejoining the other side then gives membership and board work only; NG+ resets it (F-62).
  - [ ] Drop to independent mid-arc (D154): arc quests pause, rejoining resumes them (subject to D150), the rival goes dormant (F-55).
  - [ ] Fleet door (D159): Mags's hail fires once on the first Tracker kill or at band 2, whichever comes first (F-82), only while Neutral or independent (D175).
  - [ ] A dead Agent No. 1 shuts the Trackers door for good (D153), like D106.
  - [ ] Betrayal transition, debt deadline (D100): premium = current price + 10% per band, a debt due in 7 in-game days (D188).
  - [ ] Side rank per side in our own factions (D180, F-90); kept on the side you leave, never transferred.
- **Depends on:** F-10, F-11, F-74, F-82, F-85 (G-40, G-41) (D106 vs D29 gap answered by D127).
- **Size / risk:** M / med

### F-47 Trackers lockout (incl. paid missions)
- **Decisions:** D26, D83, D95, D12, D133
- **Technically:** for Fleet players: no new paid-mission starts; in-progress Trackers missions may finish first (D95). (Audit P-34, M24-07: "runtime control of SFBGS003 quests (`SFBGS003_MiscPointer` stages)" and "TA hostile" are deleted; D133 and D95 rule them out.) The mechanism is chosen by verify WP-203 "Trackers lockout mechanism": how each sfta01-06 mission and each `SFBGS003_MB_*` job starts (poster taken, display activated, board terminal), and whether a runtime blocker object or `BlockActivation` on the display stops new starts while turn-ins still work, including after the plugin is removed without preparing [Inf]. No faction relation between the Trackers faction and the player is changed (E-08).
- **Punch list:**
  - [ ] Read stage fragments of `SFBGS003_MiscPointer`, `SFTA00`, `SFBGS003_SQ_WantedPosters` (read-only).
  - [ ] Block new paid-mission starts by the WP-203 mechanism, without masters; the block is one row in `docs/runtime-changes.md` with a restore call; removed-without-prep leaves the display usable (evidence: the WP-203 test). WP-203 fallback: no hard block; our Fleet side only withholds our own Tracker content and the Broker marks any new Trackers job as a price event (player-facing: Stephen pre-approves, MASTER-PLAN §1.2 N20).
  - [ ] Restore path on betrayal back to the Trackers (D83).
  - [ ] Test with and without each sfta plugin.
  - [ ] The vanilla join path (intro, SFTA00) is never edited (D133); the lockout only blocks it for Fleet-side players.
- **Depends on:** F-46, F-07, G-01; verify WP-203.
- **Verify first:** how to keep paid missions from starting without editing or mastering them: WP-203 (audit P-34) [Unverified: `research/trackers-alliance/03-faction-lockout-technical.md` approaches A-C].
- **Size / risk:** L / high

### F-48 Fleet-side lockout and The Key reactions
- **Decisions:** D12, D84, D105, D72, D48, D130, D132, D142, D147, D148, D176
- **Technically:** Tracker players lose our Fleet services and quests; SysDef saves close the Fleet side; Fleet-ending saves that accept *Sworn* turn the vanilla Crimson Fleet hostile at runtime (D176); Mantis players draw text comments in Fleet territory.
- **Punch list:**
  - [ ] Gate our Fleet content on side state.
  - [ ] Runtime faction relation for The Key hostility through our own player-side faction (F-23); restore on exit.
  - [ ] Never change the vanilla Fleet's relation to the player's own faction (D148; audit P-33, M24-08, M24-09); our guest and hostile states go through our own player-side factions (F-23). D176: on a Fleet-ending save, accepting *Sworn* adds the player to `SkTr_Fac_FleetMarked`, which is enemy to the vanilla Crimson Fleet (no record edits), for the rest of that playthrough; removing the player from it is the restore.
  - [ ] D176 warning: *Sworn* states the cost (The Key, kiosk, Fleet missions, vendors) and needs a confirm before it applies.
  - [ ] D176 test (WP-073, audit M24-09): after hostility, confirm nothing outside The Key breaks (main quest, ship services elsewhere) and the NG+ reset clears it; the expected result is written before the test for The Key, Kryx patrols, Fleet crew already on the player's ship or outposts, and random Fleet ships elsewhere. A faction-wide state may not leave "Fleet pirates in space unchanged"; if the test shows they change, that difference from D176 goes to Stephen.
  - [ ] Before *Rook Meets King*, our Fleet jobs and the Delgado arc jobs come from Mags at the dock (D142, D147, F-82).
  - [ ] Mantis suspicion triggers (F-59); lines per `story/dialogue/` (voiced where written, D136).
  - [ ] Early-access limits for Fleet players who joined before *Rook Meets King* (F-73), lifted when vanilla grants full access.
- **Depends on:** F-46, F-49, F-73.
- **Size / risk:** M / low

### F-49 Save-state adaptation and the finale leader
- **Decisions:** D08, D96, D97, D105, D113, D121, D92, D135, D153, D165, D169, D212, D220
- **Technically:** (rewritten 2026-12-09: D212 replaces D84's fallback chain, D134's placeholder and D151's per-leader slates.) On install read vanilla Crimson Fleet questline state (not started / in progress / Fleet ending / SysDef ending). At the finale (narrative §6, D135) the Fleet leader is Delgado (or Mags in his seat, D152); **on SysDef-ending saves the regrouped Fleet is always led by Captain Juno Sayle**, a new authored character with her own writing and slates (D212, drafted in `story/content/`, D217), never picked from whoever survived, so nothing reads whether Naeva, Estelle or Rokov is alive, jailed or removed. This avoids the patent's vacancy-filling pattern (D24). **No Tracker fallback** (D134): Agent No. 1 is Essential with no brig route. Before a leader's vanilla questline is resolved no kill is offered: the leader buys his way out with a deal and a truce and stays at his vanilla post (D165, replacing D97's fugitive). Agent No. 1's questline is resolved when SFTA00 is done and every installed paid Trackers mission is complete (D153, G-44). Arrest before resolution also ends in the deal and truce (D169, replacing D113's escaped custody); ending T2 is "The Deal". Juno's own end state on SysDef saves (kill, deal) follows `story/content/` [Inferred: D212 does not say whether D165's deal applies to her, since she has no vanilla questline; see MASTER-PLAN §6 N38].
- **Punch list:**
  - [ ] (D220) Delgado counts as resolved after the Deal, an arrest or his death (in our scene or by vanilla); Fleet vendors and The Key's radiant missions stay open after the Deal and the arrest; Juno Sayle stays disabled and Essential until her finale; at mod start the vanilla stages our arcs key on are scanned and our flags set.
  - [ ] xEdit: CF quest IDs and ending stages.
  - [ ] Juno Sayle actor: our own NPC_ (face, outfit, voice type per `story/content/`), placed disabled in `SkTr_HoldingCell`, Essential until her authored ending (D212).
  - [ ] Leader at the finale (not at install): Delgado or Mags in his seat; Juno on SysDef saves; no chain, no skip rules (D212; G-17, G-33, G-42, G-43 retired).
  - [ ] "Questline resolved" checks: Delgado (vanilla Fleet questline ended, G-23, G-40); Agent No. 1 = SFTA00 done and every installed paid Trackers mission complete (D153, F-07, G-44).
  - [ ] Before resolution: deal-and-truce outcome; the leader stays at his vanilla post; no text says he disappears (D165).
  - [ ] Leader removal (audit P-32, M24-05) [Inf]: Delgado and Agent No. 1 are Essential on their base records (G-17 and G-33 are retired). Verify WP-202 "Leader removal and Deal staging" asks (1) can our script make them killable (`Actor.SetEssential(false)` on the ref), or disable and park them, with no errors in SFBGS003 or the Fleet quests over 60 minutes of play, and (2) can each be moved into our cell for one scene by a forced alias and returned to their vanilla package? Each leader outcome is a row in `docs/runtime-changes.md`, marked irreversible where it is; an arrested leader is restored by Prepare to uninstall; the kill confirm (F-86) names what stops working (new Trackers bounties from Agent No. 1, Delgado's services). WP-202 fallbacks (player-facing: Stephen pre-approves, MASTER-PLAN §1.2 N20): kill and arrest both become disable-and-park with a restore path; the Deal is held over comms (F-56).
- **Depends on:** G-23, F-46, F-07, F-85 (G-40, G-44); verify WP-202.
- **Verify first:** G-23, G-40, G-44 and WP-202 (leader removal and Deal staging, audit P-32); the Essential-script and Vigilance brig questions, G-17 and G-33, stay retired by D212.
- **Size / risk:** M / med

### F-50 Boss contracts on the Wanted Poster Display (and the copy at The Key)
- **Decisions:** D52, D12, D28, D130, D133
- **Technically:** our quest carries `SFBGS003:SFBGS003_WantedPosterQuestScript` with properties pointing at `SFBGS003_SQ_WantedPosters` and our own display-screen MISC, the same additive hook sfta01-06 use (needs SFBGS003.esm master, allowed); the Fleet copy at The Key is our own display object placed at runtime near Shinya Voss and carries the Broker's contracts on named Trackers (the Fleet side's boss hunts, D130). xEdit 2026-12-08: the display (CONT SFBGS003_BountyBoard01_ FD00F8ED, REFR FD00F9CE in TA HQ) has no script of its own; the system quest SFBGS003_SQ_WantedPosters FD007A0E gates on SFTA00 and SFBGS003_MiscPointer stage 400 (completed 1000), so our HQ posters can only show after the vanilla join, which fits D133.
- **Punch list:**
  - [ ] Read the `SFBGS003_WantedPosterQuestScript` and system quest script sources (PC, CK Scripts.zip): gate G-35.
  - [ ] Our display-screen MISC per boss contract + completed variant.
  - [ ] Our display copy (new CONT from the vanilla base) with our own carousel script for The Key; runtime placement through the placement registry (E-09): the container and both cycle buttons are placed, linked at runtime and survive save/load, and cycling works (audit M24-37).
  - [ ] Side visibility: HQ entries only for Trackers; Key copy only for Fleet.
- **Depends on:** G-01, G-29, G-35, F-46.
- **Verify first:** script behaviour of the additive hook [Unverified: `research/xedit-lookups/README.md` §4 "script source not read"; narrowed to G-35].
- **Size / risk:** M / med

### F-51 Mission-board jobs (Story Manager nodes)
- **Decisions:** D53, D12, D130, D132, D142
- **Technically:** our own SMQN nodes under vanilla branches (FormIDs from `research/xedit-lookups/README.md` §5): Trackers board via `MissionBranch_TA` with keyword `MissionStoryKeywordBounty_TA` / `MissionStoryKeywordBountySpace_TA`; Fleet jobs on the vanilla Crimson Fleet mission kiosk at The Key (D130) under `MissionBranch` (SMBN 00015302) gated by `MB_PlayerInTheKey` (CNDF 001E03D4); the kiosk itself is gated by CNDF `MB_PlayerCanAccessCFMissionBoard` 00368BEF (GLOB `MissionBoardAccessAllowed_CF` 00368BF1, CF02 *Rook Meets King* completed, CF03-CF07 running, CF08_Fleet completed), so an early-access Fleet player (D132) cannot use it yet; D142: it stays locked until *Rook Meets King* and we never set the vanilla global early; until then Mags hands out our small Fleet missions at the dock (F-82), afterwards they move to the kiosk; our mission quests copied in structure from `SFBGS003_MB_*` and `MB_*_CFR*`; conditioned on side and band.
- **Punch list:**
  - [ ] Confirm new child nodes need no parent override (SF1Edit check of a test plugin: zero vanilla overrides). Our nodes are the last child of each branch (a node records its parent and previous sibling); SF1Edit shows no sibling touched; with a second test plugin that also appends a node to `MissionBranch_TA` and `MissionBranch`, both plugins' jobs appear in either load order over 20 refreshes (audit M24-27).
  - [ ] Runtime board registration if G-02 needs it (audit P-37) [Src]: the one open-source board mod read (Astroneer, zero vanilla overrides, December 2023, unconfirmed on 1.16.244) adds one Story Manager node parented to the vanilla node **and** registers its mission at runtime with `MB_Parent.MissionTypes.Add(...)` and `MB_Parent.missionQuests.Add(...)`, guarded by an "already there" check and redone in `OnQuestInit` and on every load. If needed: one registration function called from Core on init and load (E-01), a row in `docs/runtime-changes.md`, removal in Prepare to uninstall (F-72), and the 128-entry array cap respected.
  - [ ] Mission quest templates (dead/alive bounty, space bounty, piracy, steal, smuggle) using `SFBGS003_SQ_Bounty_QuestScript` pattern where possible.
  - [ ] Starvation test (our nodes vs vanilla).
  - [ ] Early-access players (D132, D142): our small Fleet jobs come from Mags at the dock (F-82) until CF02 completes, then from the kiosk; we never set `MissionBoardAccessAllowed_CF`.
- **Depends on:** G-02, G-32, G-39, F-46, F-82.
- **Verify first:** node insertion without overriding the parent branch; starvation [Unverified: `research/trackers-alliance/05-bounty-boards.md`; FO4 precedent only].
- **Size / risk:** M / med

### F-52 Side contract mechanics
- **Decisions:** D32, D47, D65, D66, D10, D135, D138, D163, D183, D178
- **Technically:** Tracker side: trait-list deduction with the scanner, surrender scene for the alive bonus, sympathetic targets (our own NPCs incl. the Eleos Retreat ex-convict Lio Barras, D135); the Mantis contract against Hollow Wake crews is F-79; Fleet side: heists (our own quests) that raise the price, pay scaling with price, laundering fixer, jobs that avoid killing fellow pirates.
- **Punch list:**
  - [ ] Deduction contract template: candidate NPCs, trait tags, scanner confirmation.
  - [ ] Surrender scene (vanilla bounty surrender pattern) and alive bonus.
  - [ ] Heist quest template; price increase on stages.
  - [ ] Pay per F-87 (D183): vanilla level-scaled tiers about 15% higher; a live capture on the Tracker board pays +50% and 1 Astra (D32); Fleet pay grows with your price (D66).
  - [ ] Eleos contract coin (spec §11): letting Lio Barras go pays nothing and gives a contact or a unique note; bringing him in pays the board rate.
  - [ ] Eleos contract state check against *Peacemaker* (D163, G-47): offered or worded so it never contradicts the vanilla outcome.
- **Depends on:** F-51, F-11, G-25.
- **Size / risk:** L / med

### F-53 Save-keyed clients and seeded crews
- **Decisions:** D69, D117, D230 (D70 superseded by D230)
- **Technically:** a one-time read of vanilla outcomes (Ron Hope spared, Ryujin executive fired, Hephaestus, sabotage victims; Burden of Proof evidence, Mathis expelled, Rake spared/killed, Estelle blamed) chooses contract clients and the slate's client and reason text only (D230, DR-6): it never switches on associate crews and never enables, spawns, buffs or times any NPC; the hunters on those contracts are ordinary template crews sent by the director from player state; vanilla NPCs never appear. (The heading's "seeded crews" is kept for the WP-078 link; there are none since D230.)
- **Punch list:**
  - [ ] xEdit: quest stages for each vanilla outcome.
  - [ ] Client table and slate text keys.
  - [x] Associate crews: dropped (D230, supersedes D70); those contracts use ordinary template crews and the slate names the client and reason.
- **Depends on:** G-23, F-45.
- **Size / risk:** M / low

---

## I. Story quests

### F-54 Arc quest framework (both arcs, 3 quests each)
- **Decisions:** D21, D114, D123, D37, D77, D133, D135, D147, D150, D154, D220
- **Technically:** six authored quests (Tracker: Sworn, Counter-Contract, Follow the Money; Fleet: Buy-In, Big Score, Top of the Board) as written in `story/narrative/v1-narrative.md` §6-§7 (content list in F-80); Sworn is our side quest offered after the vanilla SFTA00 join (F-74, D133); later quests gated on board contracts completed; story stages can raise price; Open Season leads into each finale; midpoint reveal (Broker sells to both sides).
- **Punch list:**
  - [ ] (D220) arc gates: arc quest 2 opens after 3 board contracts completed since quest 1 ended, quest 3 after 5 more, on both sides; contracts from Mags or Plumb count, failed, abandoned or pre-join ones do not (tunable globals); *Sworn* is given in person by Plumb; the parley fires after the 2nd contract of the quest-3 wait and lapses after 7 in-game days; quest 3 waits while a capture or kidnap is active.
  - [ ] Quest skeletons with stages, objectives, aliases, gating conditions; WP-080 outputs a stage map and a `SkTr:ArcQuest` script API, and every stage can be advanced through that API from the debug terminal. Dialogue and scenes live in separate `SkTr_Dlg_<Arc>` quests (WP-088) that advance the arc only through the API, so no record file has two owners (audit P-51, M24-14).
  - [ ] Board contracts are counted from one custom event `ContractCompleted(side, giver, result)`; arc gates (here) and side ranks (F-90) keep their own tallies from it (audit M24-36).
  - [ ] Branch-and-bottleneck flags (D37) as player-side globals.
  - [ ] Hooks to ledger (price), director (story floor), Open Season (story trigger).
  - [ ] Fleet-arc givers for early players (D147): until *Rook Meets King*, *Big Score*, *Top of the Board* and *Delivery* start from Mags at the dock (F-82); afterwards from Delgado.
  - [ ] One arc per playthrough (D150) and pause/resume on a drop to independent (D154), shared with F-46.
- **Depends on:** F-46, F-50, F-51, F-39, F-74, F-81, F-82.
- **Size / risk:** L / med

### F-55 Rival fight, parley and arc-3 set piece
- **Decisions:** D33, D34, D77, D99, D110, D116, D81, D135, D136, D145, D154, D181, D192
- **Technically:** rivals per the narrative: Tally Brask (Tracker arc) and Patience (Fleet arc), separate from the tier bosses (D135). Stacked but winnable early fight (always a capture fight, D99; loss = Brask's *Bad Penny* brig / a Tracker holding cell in a Freestar outpost); one non-violent parley, voiced (D136): Brask at a noodle counter at The Well (vanilla location, our actors placed at runtime), Patience ship to ship on comms; one hand-built hunted set piece per arc: Ridgeback Relay (Brask, PA/intercom) and Stillwater Listening Post (Patience, long-range comms); the rival's ending (kill, break, convert) plays in the room before the confrontation, so the voiced rival carries the finale's first half (D135).
- **Punch list:**
  - [ ] Two set-piece locations (F-81), navmesh, intercom/PA scene system.
  - [ ] Early-fight encounter variant forcing capture on loss.
  - [ ] Parley scenes with lines from `story/dialogue/tally-brask.md` and `patience-varrick.md`; parley choice flagged for the climax (D37).
  - [ ] Rivals protected until their authored ending (D145, F-83): no death to crossfire, city security, Open Season or the player before it; beaten early, the escape always fires.
  - [ ] Rival dormant while the player is independent mid-arc; wakes on resume (D154).
  - [ ] Rival ending coin (D181, F-88): dead = set + purse, with the raid loot in the set-piece room (Brask's *Bad Penny* registered, F-89); broken = weapon trophy + ship registration or stash code; converted = crew per F-92 (the rivals are recruitable, D192).
- **Depends on:** F-30, F-40, F-54, F-76, F-81, F-83.
- **Size / risk:** L / med

### F-56 Finale confrontation and betrayal
- **Decisions:** D13, D29, D62, D96, D97, D100, D106, D113, D119, D127, D134, D140, D149, D152, D165, D169, D171, D188, D212, D213, D220, D221
- **Technically:** dialogue-driven confrontation with the chosen leader at Ridgeback Relay (Tracker arc) or Stillwater (Fleet arc): vanilla leaders speak whole or trimmed existing lines (`story/dialogue/vanilla-characters.md`, D140; Naeva's [TRIM 00207ED5] is retired for this finale, D220) plus slates; on SysDef saves the leader is always Captain Juno Sayle, our authored character, with her own scenes, finale slate and invoice (D212, replacing D151's per-leader slates; text from `story/content/`, D217); leaving an unresolved confrontation lifts the band-4 floor after 3 in-game days away, and the confrontation stays open (D213); Delgado's lines that assume history play only if *Rook Meets King* is done, otherwise Mags takes his seat (D152, G-39); Naeva is not a leader in our story (D212; D161 now covers only a possible cameo, and her D140 trim for this finale is retired, D220); options kill/spare/arrest/betray, all authored stages that change faction state at faction level; betrayal = pay price + intel, file stamped "collected", debt with deadline; no betrayal on SysDef saves.
- **Punch list:**
  - [ ] (D220) the Deal scenes play at the leader's vanilla post; a vanilla actor is moved for a scene only where it truly needs it, then restored with quest-safe checks; the Deal is offered at most once per confrontation; Deal truces last 30 in-game days and the Deal's text panel says it does not settle things with Mags; Delgado's optional counter-offer (Persuasion, +15,000, one try) is text only and the first cut if scope is tight; Mags takes Delgado's seat also when Delgado is dead or The Key is hostile by vanilla events (CK check), standing at the desk; Juno Sayle can be killed behind the kill confirm (F-86) and arrested with no persuasion check; Agent No. 1's "So you have returned." only after *The Starjacker*.
  - [ ] Confrontation scene staging without new vanilla voice (text, existing lines).
  - [ ] Staging table (audit P-32, M24-06): for each of the 6 leader cases (Delgado, Mags in his seat, Agent No. 1, Juno Sayle; resolved and unresolved), the scene's cell, how the player gets there without a fight (The Key is hostile to a player the vanilla Fleet has not admitted; TA HQ may be barred to Fleet players), and how the vanilla actor is moved and returned, per WP-202's second question; written in `docs/parts/WP-082/staging.md` and each played once. Aliases on the leaders follow E-05. Fallback (player-facing: Stephen pre-approves, MASTER-PLAN §1.2 N20): the Deal is held over comms from our cell (whole vanilla lines, filter per G-38), no actor moved. This feature's first sentence is corrected to the staging the test selects.
  - [ ] Outcome stages: kill (only if the vanilla questline is resolved); before that, deal and truce in place of kill (D165, replaces the fugitive outcome); arrest (before resolution it also ends in the deal, D169); spare; betray.
  - [ ] Betrayal to a side never joined in vanilla (D149): Trackers join completed by script (G-41); Fleet betrayers before *Rook Meets King* get D132 access (F-73).
  - [ ] Delgado/Mags seat switch on CF02 state (D152); in that seat Mags speaks for Delgado; kill is not offered and arrest resolves as the deal, so she survives (D171; endings T2, T3, T5).
  - [ ] Betrayal price = current price + 10% per band (D188, settles D29's premium), carried as a debt due in 7 in-game days (D100); a Fleet player at band 4 can still betray to the Trackers (D127 skips D106).
  - [ ] The Broker's invoice prints at the confrontation (`story/dialogue/broker.md`).
  - [ ] (m0 rev 3, DR-3) the betrayal stage is set by the D177 confirmation Message (a menu), not by a dialogue line with the leader or by a fight; it writes only player-side state (side, debt, flags); nothing about the leader's own record, faction, rank or alias changes; the leader endings (kill, deal, spare, arrest) stay authored stages chosen in dialogue that act at faction level (DA-04).
- **Depends on:** F-49, F-54, F-46, F-45, F-73, F-83, F-85 (G-39, G-41); verify WP-202.
- **Size / risk:** L / high

### F-57 Betrayal aftermath, Burned beat, Broker endpoint, epilogues
- **Decisions:** D100, D108, D109, D111, D112, D124, D35, D27, D135, D136, D145, D154, D155, D156, D174, D183, D187, D188, D203, D220, D227
- **Technically:** probation job quest per side ("Delivery": Tracker turned pirate hands the Fleet a deserter held in a Tracker cell; "Cache": pirate turned Tracker leads the raid on Mags's cache); betrayed-ally hunter enabled by the betrayal stage (Plumb or Mags Coyle; the stage is set by the D177 confirm menu and writes player-side state only, DR-3); Burned beat (Broker slate + whole vanilla lines from Inevitable or Shinya Voss, D136); Broker drop-site raid at each arc end (the Counting Room, our own location in a different orbit per arc); epilogue per ending (the flat finale pay 115,000, the side's room, one ending-specific reward and a band reset per D187, built in F-93; band after: Tracker kill 1, deal 2, mercy 1, arrest 0; Fleet kill 2, deal 2, records kept 1; T5 and F4 2, then 1 once the debt is paid (D155, D187); post-ending hunt state; Broker slate).
- **Punch list:**
  - [ ] (D220) failed probation: one retry, then expulsion; Mags's own liability is separate from the D100 debt, equal to the betrayal premium capped at 50,000, paid only to her in person, and paying it ends her hunt; the epilogue plays right after the confrontation resolves and the Broker card one in-game day later; Shinya's no-way-back line "If there was another way... Forget it. I'm done.", or the Broker-only card when Shinya is not available.
  - [ ] Probation quests (2), betrayed-ally hunter entries (2).
  - [ ] Burned beat quest triggered by side transitions (D92, D100, D101); when the Trackers door is shut, the message comes from Shinya Voss or uses the "no way back" variant (D174).
  - [ ] Broker drop site (1 interior, used by both arcs) and last slate.
  - [ ] Epilogue stage sets; each grants its F-93 reward bundle. X1 Burned and X2 Unsigned are not endings and grant no bundle (D203).
  - [ ] Counting Room loot (spec §11): the Broker's float (25,000 credits), **The Broker's Scale** (wall trophy) and **Your Lot File** (burn it once: band -1).
  - [ ] Betrayal endings T5 and F4: reward and band reset (D155); betrayers reach the Counting Room through the Broker's slate (`story/narrative/v1-narrative.md` §8 "Betrayers and the Counting Room", D155, D227): every betrayer gets it when the betrayal applies, payer or debtor; it names the Counting Room's orbit (debt-slate text for a debtor, "he buys his own paper back"; the Broker's receipt for a payer, never the words "paid in full"); the Counting Room is open from then on whatever the debt or probation state; WP-079 drafts both texts (D217) for Stephen's review.
  - [ ] A mid-arc drop to independent also pauses arc quests (D154, F-46).
  - [ ] Plumb and Mags: protected until their last beat (D145, F-83), then a closing beat (D156, F-84).
  - [ ] Broker calling cards, hails, posters (props + Messages).
- **Depends on:** F-56, F-20, F-45, F-87, F-91, F-93.
- **Size / risk:** L / med

### F-58 Go to ground
- **Decisions:** D80 (revised), D74, D94, D135, D189, D220
- **Technically:** a story option (by default a fee of 25% of your current price, at least 10,000 (D189), or the cheaper quest "Dead Letter": stage your own death with a borrowed body and a burned ship, D135) that seals the file: pauses the director for a period, ends active captures/kidnaps/Open Season first and frees companions, then resumes at a lower band.
- **Punch list:**
  - [ ] (D220) *Dead Letter* is given by Abram Lusk at The Well and its decoy ship is blown in Kryx; going to ground is blocked in arc step 3 and while a capture or kidnap is active.
  - [ ] Fee option (fixer) and quest "Dead Letter"; Broker card "File sealed. Not closed." on return.
  - [ ] (m0 rev 3, DR-7) the fee, *Dead Letter* and the pause change player-side heat only; they never write the state of the NPC the player dealt with (Abram Lusk, the fixer, any hunter).
  - [ ] Pause state in director; cleanup routine shared with F-72 (minus the uninstall-only steps); ship removal through `CanReleaseShip` (F-32, audit P-11); every listed game-time timer is cancelled or frozen (`docs/timers.md`, audit M24-19).
- **Depends on:** F-15, F-40, F-42, F-39.
- **Size / risk:** M / low

---

## J. Content layers

### F-59 Mantis detection and reactions
- **Decisions:** D44, D45, D46, D47, D48, D49, D138, D160, D220
- **Technically:** detection reads AV `MS04_MantisShip_PartCount` (AVIF 00057F53) >= 1 on the player home ship or player (same as vanilla condition forms MS04_Player_MantisCheck 00057F54), fallback home ship built from `MantisShip_Template` 0002CC6C; suit check via keywords `ma_Spacesuit_MS04_Mantis_Body/_Helmet/_Backpack` (0030C1BE-C0); reactions: pool swap and -1 tier (D45), tier-1 flee/pay (D46), Tracker side: the callsign the player picked in vanilla *The Starjacker* instead of our own codename prompt (D160, G-48), surrender bonus, unique contract (D47), Fleet buy-in and loyalty test (D48), boss "the Mantis's Shadow" Joss Marrick of the Hollow Wake (D49, D138; built in F-79); optional transponder module that adds the same AV.
- **Punch list:**
  - [ ] (D220) no minor hunter is in the Mantis pool (Spacer crews plus Marrick only); callsign fallback per F-45 and G-48.
  - [ ] `SkTr:Mantis.IsMantisShip()`, `IsWearingFullSet()` using condition forms or direct AV reads.
  - [ ] Spacer Mantis pool (F-22).
  - [ ] Transponder module (ship part) carrying the AV.
  - [ ] Fallen Hero (sfta) optional nod via F-07.
  - [ ] Callsign read (D160, G-48); Mantis lore per vanilla: the lair is Doriane Voclain's and Leon is her son (text fixes in WP-079).
- **Depends on:** G-03, F-16, F-22, F-07.
- **Verify first:** reading the AV on the home ship from Papyrus; a module adding to it [Unverified: `research/xedit-lookups/README.md` §2; module part Inferred].
- **Size / risk:** M / med

### F-60 Challenge contracts
- **Decisions:** D76, D41, D178, D181, D193, D206
- **Technically:** Death Threat (player raises own price or challenges a named hunter, who upgrades only themselves; bigger payout) and Elusive contracts (rare, timed board postings, one committed attempt, permanent outcome). Rewards (spec §11): Death Threat pays the challenged hunter's top-stage set (F-88) and a double purse; an Elusive contract pays a unique cosmetic and "Wow"-tier pay, and failing it never costs gear.
- **Punch list:**
  - [ ] Board entries and contract quests; timers; permanent outcome flags.
  - [ ] Elusive cosmetic: name drafted in WP-036 (D196); it sits outside the 18 uniques.
  - [ ] Death Threat on a minor: minors have no set (D193), so it pays the double purse plus "Wow" pay, no item (D206).
- **Depends on:** F-50, F-51, F-19.
- **Size / risk:** M / low

### F-61 Small vanilla touches
- **Decisions:** D74, D75, D51, D135, D179, D191, D194, D196, D198, D222
- **Technically:** Badger Little lore in slates; **Venator** title given on first reaching band 4 from your own price, never from the story floor (D194), plus the Venator perk (new name per D196; was "Top of the Board", which stays the Fleet arc quest title) and the **Venator Mask** and **Venator Longcoat**, worn as one look (D179, D191; built in F-90 and F-88); Betty Howser warning (crew check; her two whole lines plus a cockpit note, `story/dialogue/vanilla-characters.md`); *Unearthed* Hunter-side note in dossier (quest stage read); optional reactions to owned sfta missions (F-07 flags).
- **Punch list:**
  - [ ] xEdit stage reads for Unearthed; sfta completion checks.
  - [ ] Text variants.
  - [ ] Venator grant (perk name **Not Worth the Bounty**, D222) on first reaching band 4 from your own price; the story floor that every finale applies (D146) never counts (D194).
- **Depends on:** F-07, F-45, F-88, F-90.
- **Size / risk:** S / low

### F-62 NG+ and the Starborn hunter nod
- **Decisions:** D79, D90, D103, D122, D129, D136, D137, D150, D164, D168, D186, D220
- **Technically:** detect entering the Unity (vanilla final MQ stage) and stop the hunt cleanly; NG+ restarts at neutral; the Starborn hunter Hollis Merriday is an ordinary roster actor outside the 20 in every run (D129), voiced `genericmale03` (confirmed for v1, MASTER-PLAN §6 N7), with NG+-only reveal lines gated on a readable NG+ value (or a hidden mod perk if it carries); in run 1 his lines may carry hindsight-only tells that read as hunter swagger and only click in NG+ ("You're early", D168), and he can be bought off like any hunter ("Keep it, I'll see you again.", D168); arrival gated on 7 player-collected Artifacts (D137; counting method D164, decided as planned in F-75).
- **Punch list:**
  - [ ] (D220) Merriday's client defaults to "Private survey firm" where the save cannot key Hephaestus (D69).
  - [ ] xEdit: MQ305 choice stage; Unity count storage; Artifact count source (G-37).
  - [ ] NG+-only reveal lines; run-1 lines limited to hindsight tells (D168), checked in the lint (F-78).
  - [ ] NG+ resets the one-arc flag (D150).
  - [ ] Stop-on-Unity routine (shared cleanup), run from the stage event of the last pre-Unity stage (stage ID from WP-010; remote `OnStageSet` registration per the WP-024 result), not from a director wake: no wake happens between that stage and the reset (audit RT-32).
  - [ ] Engine facts [Src] (audit §2.7, web-engine-facts 7): actor value `PlayerUnityTimesEntered` (0x00219529) is +1 per Unity, read with `Game.GetPlayer().GetValue(PlayerUnityTimesEntered)`; NG+ is `> 0`. Player actor values and perks carry over; globals, quests and script arrays do not; `OnQuestInit` runs again in the new universe, so Core's bootstrap (E-01) also handles NG+ and resets the placement registry (E-09).
  - [ ] WP-020 checks that our world state really resets: a placed persistent actor killed in run 1 is alive at editor state, a runtime-placed object is gone and the registry empty, the struct array is at defaults, a game-time timer does not fire (audit RT-28).
  - [ ] NG+ carry (D186): only Merriday's hidden recognition perk (D79) and the Slipped the Cuffs ranks; items, ships, rooms, crew, ranks, titles and Commendations reset with the universe; perk effects re-applied by script at NG+ start (G-14).
- **Depends on:** G-14, F-20, F-75, F-76.
- **Verify first:** what carries over into NG+ (mod perk, AV, QED item), readable Unity count [Unverified: `research/hunter-memory/part-b-saves-ngplus-uninstall.md` §4, §8 tests 5-6].
- **Size / risk:** M / med

---

## K. Voice and audio

### F-63 Spliced vanilla voice lines
- **Decisions:** D25, D81, D116, D125 (Decided via D136), D136, D139, D140, D143, D16 (Open), D33, D34, D201, D205
- **Technically:** voice over text (D136): every new character except the Broker speaks. The lines are written: `story/dialogue/` holds the spliced lines with build sheets (cuts and source INFO_FORMIDs) across the rivals, betrayed allies, Marrick, Merriday and the tier bosses (159 SPLICE at the synced README revision of 2026-12-09; the README totals are the count, audit P-30). For each, the line is built by a deterministic builder from the cut list (non-ML signal processing, audit P-45), converted to .wem, FaceFX `.ffxanim` built in the CK, placed under `sound\voice\SkipTracer.esm\<voicetype>\`; the comms filter is baked into the audio (no engine-side comms filter was found in any source [Src], audit P-31, G-38); vanilla barks on our hunters follow `docs/bark-policy.md` (audit P-38). Work split (audit P-41, B10): WP-114 "Voice masters" builds every SPLICE and TRIM as a WAV named by index line ID (depends 023 and 033 only; can start in M1; Stephen's first audition is here); WP-125 "Voice attach" does manifest, conversion, lip files, packing and coverage, in two waves.
- **Punch list:**
  - [ ] Splice test (G-26a, WP-023; audit P-46, VO-08): a stratified set of about 16 lines from the build sheets in place of 10 filtered comms taunts: 4 in-person unfiltered 3-cut lines (one "one take only", one with a LISTEN cut), 2 in-person 2-cut lines and 1 one-cut line, 2 comms lines including one 4+-cut, 1 PA line, 1 sealed-helmet line, the two TRIM rows of F-77, 1 WHOLE by reference, 1 player line, and at least one line from the smallest voice (`eclipticfemale01`). A mark per line (pass / re-cut / rewrite) and a decision rule for a partial result (for example: if more than a quarter of the in-person lines need a rewrite, the in-person cut limit drops from 3 to 2 before WP-114 builds the rest, and the writer restages those lines first).
  - [ ] Builder (WP-114, audit P-45, VO-07): `tools/voice/build_splices.py`, plain signal processing, no ML, driven by the cut list plus a `cut-adjust.csv` in git (offsets, gain, crossfade), so every re-cut is a data edit and a rebuild, never a hand edit of audio; it snaps each cut to the lowest-energy point near the transcript time, joins with a short equal-power crossfade, matches levels and pads with room tone from the same source; 2 or 3 candidates where a join is ambiguous; Stephen picks on an audition sheet. His listening time (about 170 built lines plus re-cuts) is his to give: MASTER-PLAN §1.2 N19 (needs Stephen). The builder refuses a source WAV whose hash is not in `docs/voice-sources.csv` (audit VO-29).
  - [ ] Re-pick fragments for matching emotion from `research/vanilla-voices/transcripts/timing/<voicetype>_words.csv` before cutting (build-sheet caveat in the dialogue README).
  - [ ] Failed splice = rewrite the line around WHOLE or TRIM vanilla lines first (D143, D136); text only as a last resort, and only with Stephen's OK per character (D143); listening QA per line (F-78). Bethesda allows spliced vanilla audio (Stephen, 2026-12-09), so only a technical failure triggers this.
  - [ ] Source log per line (source file IDs; no paid-Creation audio).
  - [ ] Dialogue INFOs on our quests with our voice-type assignment.
  - [ ] Conversion with the Wwise build pinned in MASTER-PLAN §2.11 (community practice [Src]: Wwise 2021.1.14.8108 with the CK's own project; installing it needs an Audiokinetic account and launcher, MASTER-PLAN §1.2 N18, needs Stephen); WP-023 shows conversion runs unattended for a folder of files, or records the per-file manual time, which is added to the voice package's size (audit P-47, VO-10, TP-10). Lip files from the CK's `Audio > Run FaceFX Compiler` with the `.wav` beside the `.wem` [Src]; no CK command-line switch was found, so batch lip generation is unproven until WP-023 runs 12 files in one unattended pass. PC playback test from the packed BA2 (F-05, audit P-09); file types checked by the console-safety lint (F-05; no console test, D205); no `.wav` ships in an archive.
  - [ ] Convert crew sets (D201): a short crew set per convert from their voice type's vanilla lines (whole, trim, splice), built here like every other line.
- **Depends on:** voice splice test result; G-26a, G-26b, G-38; F-76 (records), F-78 (QA).
- **Verify first:** splice quality [Unverified: TODO]. (Console audio in archives is not tested: D205.)
- **Size / risk:** L / high

### F-64 Vanilla line reuse (reference, no copy)
- **Decisions:** D107, D111, D124, D125, D25, D136, D140
- **Technically:** new INFOs that point at existing vanilla responses, conditioned in our own quests; no vanilla record edits. Scope from the dialogue files (README totals at the synced revision; 2026-12-09: 252 [WHOLE] lines and 60 [PLAYER] lines, audit P-30): [WHOLE] lines from vanilla characters (Agent No. 1, Delgado, Inevitable, Shinya, Sarah, Barrett, Betty, the template kidnapper, Walter, Andreja, Sam, Roach; Naeva was removed from v1 dialogue by D212) and generic-voice whole lines for our hunters; [PLAYER] lines reuse vanilla player responses for both player voices only if G-26c passes: the vanilla player does not speak in dialogue [Eng], so if G-26c fails every player choice is a text prompt and the [PLAYER] tag only records that the wording matches vanilla (audit P-42). Trimmed vanilla lines are F-77.
- **Punch list:**
  - [ ] Confirm the "shared response / reference" mechanism in the Starfield CK (G-26b). WP-023 first looks in SF1Edit at how a vanilla or SFBGS003 INFO that repeats another INFO's line is stored, and tests whether one response of a multi-response INFO can be referenced alone. One Starfield mod reuses vanilla lines through shared dialogue info with no copied audio, same speaker only [Src]. G-26b fallback: **byte-copy** the vanilla `.wem` and `.ffxanim` into our voice folder under our file name, no decode or re-encode; WP-023 tests that a renamed vanilla lip file still drives the face (audit P-43, VO-09).
  - [ ] Reference integrity check on every re-pin and before each release build: for every WHOLE and PLAYER row, the vanilla INFO exists in the pinned masters, has one response, the same text hash and a voice file for the character's voice type (WP-007 patch-watch list; audit VO-26).
  - [ ] Open for Stephen (audit VO-15): a WHOLE line by reference plays the installed audio language, while our SPLICE and TRIM files are English, so a non-English-audio player hears a character change language between lines. Options: (a) English audio only, said on the release page, or (b) byte copies of every WHOLE line (the G-26b route), so our characters are English everywhere. Not decided.
  - [ ] Compatibility note for the release page: voice replacers for our voice types change WHOLE lines but not our splices (audit VO-27).
  - [ ] Line list from `story/dialogue/` ([WHOLE] and [PLAYER] tags; earlier sources `research/vanilla-voices/story-lines/`, `07-character-voice-casting.md`); source check (only Starfield.esm / SFBGS003 free files).
- **Depends on:** G-26b, G-26c.
- **Verify first:** how a new INFO reuses a vanilla response's audio in Starfield (G-26b) [Inferred from SkinnyPig2 mods, `research/vanilla-voices/00-summary.md` §1].
- **Size / risk:** M / med

---

## L. Art and assets

### F-65 Hunter looks
- **Decisions:** D78, D91, D181, D179, D191, D193, D196
- **Technically:** kitbashed boss helmets/masks from vanilla meshes, recoloured faction suits (material swaps), 6-12 hero faces (chargen presets on NPC records), 2-3 scar/dirt stages via template actors.
- **Punch list:**
  - [ ] 4 boss silhouettes plus the D129 extras: rivals Patience and Brask (Brask's helmet with scratched codenames: a fixed list of backstory names, never roster hunters, never changed by play, D196), Plumb (grey helmet, level bubble), Mags Coyle, Marrick (sealed Spacer helmet), Merriday (ordinary freelancer look, D90).
  - [ ] Material swaps per pool; texture work (BC7/BC5).
  - [ ] Faces and FaceGen export.
  - [ ] Signature sets (D181): helmet, suit and pack where possible (coat-style outfit where the look is a coat) for the 4 tier bosses and 5 story hunters, kitbashed from Starfield.esm/SFBGS003.esm meshes only (G-50), with 2-3 visible stages each; the Venator Mask and Longcoat; the Hollow Wake Raider set. Minors get no signature set (D193). No AI-made meshes or textures.
- **Depends on:** F-20 roster sheet.
- **Size / risk:** L / med

### F-66 Props and items
- **Decisions:** D35, D44, D52, D56, D57, D72, D182, D184, D187
- **Technically:** device mesh, slate variants, calling card, wanted poster, kiosk activator, board copy, jammer and transponder ship modules, beacon item.
- **Punch list:**
  - [ ] Kitbash from vanilla; collision for placed objects.
  - [ ] Every new non-voice sound (fly-over, comms static, device tones) reuses a vanilla sound form: adding new sound events is documented in no source read (E-13, audit §4.4) [Src].
  - [ ] Ship modules in the ship builder lists (our own lists, not vanilla edits).
  - [ ] Reward props: The Broker's Scale, the Mantis Plaque, Warrant Stock, The Leader's Marker, Your Lot File, stamped wanted posters (DEAD / RETIRED / TURNED / BOUGHT OFF) and the Ledger Wall stands (F-91); the Camulus Fire Control module (F-89).
- **Depends on:** F-01.
- **Verify first:** adding a ship module to the player's builder without editing vanilla vendor/part lists [Unverified: `research/ships/ship-building.md` §8].
- **Size / risk:** M / med

### F-67 Ship art
- **Decisions:** D42, D43, D60, D91
- **Technically:** tier ship designs (one shared per tier for minors), 4 boss signature ships with hull stages, Tracker/Fleet liveries, legendary copies.
- **Punch list:**
  - [ ] Designs in CK Spaceship Editor from vanilla parts only.
- **Depends on:** F-25.
- **Size / risk:** L / med

### F-68 Locations
- **Decisions:** D27, D60, D77, D108, D17, D135
- **Technically:** generic location work (the narrative's named story locations are F-81); our own interiors: holding cell, test cell, 2-3 capture cells/brigs, 2 set-piece interiors, 4 boss hideouts, Broker drop site, hostage cell; optional PCM overlays for hideouts.
- **Punch list:**
  - [ ] Build interiors from vanilla kits; navmesh; map markers only inside our own locations (audit P-52). CK checklist per cell (audit M24-12): navmesh finalized, a Location set, no-reset where the cell holds story state, lighting and acoustics. Papyrus has no setter for a door's destination [Src] and one 2025 report has CK-linked doors dead in game [Inf]: script-moved entry uses the "fade and `MoveTo`" path (G-55).
  - [ ] Placement: our own exterior locations or PCM overlays (G-30).
- **Depends on:** F-01.
- **Size / risk:** L / med

---

## M. Testing, release, external

### F-69 Test program
- **Decisions:** D38, D88, D205
- **Technically:** test matrices for PC only (D88 amended, D205: no Xbox or PS5 testing; the console-safety lint in F-05 is the only console check), save tests (new game, mid-save install, CF states, NG+, update with DataVersion bump, removal), compatibility (sfta owned/not, Shattered Space, Terran Armada, a transponder-moving ship mod, TA HQ mods), soak, playtest bar.
- **Punch list:**
  - [ ] `tests/matrix.md`, save library (tagged test saves on Stephen's PC). Save cases added by the audit live in `plan/02`: New Game from the menu with the mod on (P-15), save and load mid-encounter and mid-capture (P-14), an update applied mid-strike (P-14), the update matrix (P-13), a load-order shift (P-39b).
  - [ ] Playtest script for D38 (can testers name a hunter and who/why).
  - [ ] Console-safety lint result in every release candidate's evidence pack (D205).
- **Depends on:** F-05, F-06.
- **Size / risk:** M / med

### F-70 Release packaging and page
- **Decisions:** D131 (title, replaces D23), D85, D200, D205, D211, D216; "never [banned word]" rule (was in D23, now superseded: see MASTER-PLAN §6 new gap N8)
- **Technically:** title "Skip Tracer: Settled Systems", plugin `SkipTracer.esm` (D131), frozen at release; Nexus page text; AI disclosure per D200 (text drafted with AI help and edited by Stephen; art and audio vanilla-derived; Stephen picks the wording before release); release notes say console behaviour is untested (D205); v1 is released on Nexus only, with no Bethesda.net mirror (D216; D89 superseded).
- **Punch list:**
  - [x] Title decided (D131). [ ] Title clash check, run by Claude (no attorney, D211): public trademark records and game and mod titles, incl. the old SKIPTRACERS mark; check Nexus Starfield mod 3617 by hand (D131); Stephen's OK; filename frozen. Moved to M0 as WP-039 "Title clash check and filename freeze" (before WP-046's first FaceGen export); WP-138 keeps the release page (audit P-05).
  - [ ] Page copy lint for "[banned word]"; uninstall guidance.
  - [ ] Readme lines (audit P-39, RT-34, VO-27): minimum game version 1.14.70; any plugin flags the save as modded and achievements may be off; voice replacers for our voice types make our characters sound inconsistent; the audio-language note once Stephen picks (F-64).
  - [ ] AI disclosure in Stephen's words (D200); a "console behaviour untested" line in the release notes (D205).
- **Depends on:** F-05, F-69; Stephen decisions.
- **Size / risk:** S / low

### F-71 External answers
- **Decisions:** D24, D25, D50, D61, D84, D228 (D02 superseded by D228), D40, D41, D85, D131, D138, D139, D140, D211, D212, D214, D216, D219
- **Technically:** not code. **Patent self-check, Claude-run** (D211: no attorney; not legal advice; risk accepted by Stephen): claim by claim against the D24 rules and `research/[banned word]-catalog/06-patent-claims-and-design-guide.md` (the three granted patents and the pending US 2025/0108303 claims), grey areas G1-G6, Q1-Q12, D02, D40, D41, D50, D61, D84 and D212 (Juno always leads, so there is no vacancy filling); v0 early (WP-028), final with a re-check of the pending application's status before release (WP-135). No questions go to Bethesda (D219; WP-027 and WP-136 cancelled): Bethesda's published rules allow splicing and trimming vanilla audio (D140). Title clash check by Claude (D131, WP-039 in M0, audit P-05) and the dialogue patent guard (D138, D139); design-around log.
- **Punch list:**
  - [ ] `docs/patent-self-check.md` v0 (WP-028) and final (WP-135); `docs/design-around-log.md`.
- **Depends on:** nothing outside the project.
- **Size / risk:** M / high (a self-check finding can force design changes)

---

## N. Added 2026-12-09 (decisions D126-D140, v1 narrative and dialogue)

### F-72 Prepare to uninstall (settings terminal)
- **Decisions:** D126, D54, D80, D94, D178, D195, D205
- **Technically:** a "Prepare to uninstall" option on the settings page (F-04), outside the story. It runs one shutdown routine in `SkTr_Core`: ends every active hunt, capture, kidnap and Open Season; frees held companions (back to where they were taken from); despawns our actors and ships (grunts deleted, named hunters disabled back to the holding cell, spawned ships deleted only through `CanReleaseShip`, F-32, audit P-11); releases the capture input lock and any Essential flag on the player (F-40); stops our quests, cancels every timer and unregisters every event (E-04); runs every restore path from the F-09 inventory (faction relations, vanilla globals, runtime-placed objects, barriers); then shows a Message saying it is safe to save and remove the plugin. A flag keeps the director from re-arming until the player cancels. Go to ground (F-58) and the Unity stop (F-62) reuse the shared part of the routine.
- **Punch list:**
  - [ ] Two-step confirm (Message forms); cancel path that re-arms systems.
  - [ ] `Shutdown()` contract on every system quest, each returning done/failed to `SkTr_Core`; a status page listing what was stopped.
  - [ ] Companion release without the D94 affinity drop (the drop is for timeout or vanilla need, not uninstall) [Inferred; confirm with Stephen].
  - [ ] Readme and in-game text: what the routine does; consoles have no save cleaner, so some script data may remain (D126); console behaviour is untested (D205).
  - [ ] Test: run it mid-capture, mid-kidnap, mid-Open-Season and mid-arc; save; remove plugin; load; 30 minutes stable (G-15 method).
  - [ ] Reward records live in our plugin: removing it deletes reward ships, uniques, perks, crew and room contents. The routine warns first, lists every reward record you will lose (ships, uniques, perks, ranks, crew, room contents), and will not finish while your home ship is one of ours (D195).
  - [ ] Pre-checks that stop the routine with a plain message (audit RT-14, M24-15) [Inf]: the player is in any SkTr cell or aboard any SkTr ship; any owned ship carries an SkTr module (jammer, transponder, Camulus Fire Control; read the module AV on each owned ship, G-22): "remove these parts at a ship technician first".
  - [ ] Added steps (audit RT-14, M24-15): every SkTr ship is taken off the owned list with `Game.RemovePlayerOwnedShip` after its cargo moves to the home ship; converted crew are unassigned and removed with `Game.RemoveFromAvailableCrew` (call per the G-57 source read); room, wall and crate contents that are vanilla items move to the player's ship cargo; SkTr perks, AVs and items are removed from the player; a mission-board registration (F-51) is removed. Removal tests per item are WP-137's; the readme gives a PC console recovery line for a plugin pulled mid-kidnap and says the routine is the only supported path.
- **Depends on:** F-04, F-09, F-15, F-23, F-39, F-40, F-42.
- **Verify first:** G-15 (removal behaviour after cleanup).
- **Size / risk:** M / med

### F-73 Limited early Key access (D132)
- **Decisions:** D132, D26, D72, D130, D48, D08, D142, D147, D149, D157
- **Technically:** if the player joins our Fleet side through Mags Coyle before the vanilla questline has brought them to The Key (CF02 *Rook Meets King*, QUST 000192D2, not completed), they get only a narrow slice of The Key: the dock, the route to Shinya Voss and the few vendors on it. Everything else is closed by our own barrier objects and locked-door activators placed at runtime (G-29) plus script, never by editing vanilla records (D26). Limits lift when the vanilla questline grants full access. Mags's "join for real" lines come from `story/dialogue/plumb-and-mags.md`. How the player docks at The Key at all before *Deep Cover* / *Rook Meets King*, and how vanilla gates entry, is gate G-32.
- **Punch list:**
  - [ ] Read how vanilla gates The Key: location discovery, docking permission, load doors, faction checks, DialogueCFTheKey 00015358 stages, writers of `MissionBoardAccessAllowed_CF` (G-32).
  - [ ] Non-hostility (audit P-35, M24-08) [Inf]: before the vanilla questline admits the player, The Key's crew, turrets and Kryx patrols are hostile, so G-32 also asks what makes them non-hostile and which vanilla stages write that state. Mechanism: our own guest faction (F-23), given a friend relation to the vanilla Crimson Fleet, which the player gains on entering the Kryx location and loses on leaving; never membership of the vanilla faction; a row in `docs/runtime-changes.md`; *Deep Cover* can still start by arrest and by volunteering; after CF02 our relation is removed and vanilla's stands alone; Fleet ships outside Kryx behave as in vanilla.
  - [ ] Barrier and door-blocker list placed through the placement registry (E-09, WP-095) relative to vanilla anchors; open/close routine on CF02 completion (the `SkTr:VanillaState` event, F-85). Runtime-placed collision does not cut the navmesh, so (audit M24-23): each barrier fills its opening floor to ceiling; a trigger behind each returns the player and any follower to the dock side; 30 minutes of idle watching shows no vanilla NPC walking in place at a barrier; barriers are deleted, not disabled, when CF02 completes, and the registry count returns to its pre-join value.
  - [ ] Our small Fleet jobs and the Delgado arc jobs for early-access players come from Mags at the dock (D142, D147, F-82); the vanilla kiosk stays locked until *Rook Meets King* and we never set `MissionBoardAccessAllowed_CF`.
  - [ ] The fixer (F-13) sits on the route, since he sells the *Top of the Board* credential (D157).
  - [ ] Fleet betrayers before *Rook Meets King* get the same slice (D149).
  - [ ] Regression: on `CF-NS`, join early, then play *Deep Cover* and *Rook Meets King*: both run normally and our limits lift.
  - [ ] Restore path for F-72.
- **Depends on:** F-46, F-48, F-23, F-82, G-29, G-32, G-39.
- **Size / risk:** M / high

### F-74 Vanilla Trackers join hook and the Sworn offer (D133)
- **Decisions:** D133, D05, D102, D101, D106, D26, D141, D144, D149, D153, D172, D173, D220
- **Technically:** joining the Trackers in our mod is the vanilla join: the free intro and *Bounty: The Starjacker* (SFTA00, QUST FD00492D in SFBGS003.esm, done at stage 1900) stay untouched. When SFTA00 completes (or on mod start if it already has), our side quest *Sworn* is offered (in person by Plumb, WP-087; a slate as the reminder; an entry on a vanilla HQ terminal would be an override, audit M24-37), whatever the vanilla bounty (D141, replacing the D05 15,000 bar for the Tracker side), as long as the Trackers door is not shut (D106, D153, D173). Accepting *Sworn* sets our Tracker side and clears vanilla bounty under 15,000 (D102); a larger bounty stays and counts toward the band, and the D101 warning clock starts at acceptance (D144). A vanilla Tracker who declines *Sworn* is Neutral in our system (D141). Plumb is *Sworn*'s handler; Roach (vanilla evaluator) is untouched.
- **Punch list:**
  - [ ] (D220) the D92 one-time Tracker offer also uses the scripted join (same G-41 test); a save that finished *The Starjacker* before install is offered *Sworn* at once; Agent No. 1's "So you have returned." only after *The Starjacker*, others get a neutral whole line.
  - [ ] SFTA00 as a property on our quest (SFBGS003.esm is a master); stage-1900 event plus a load-time check for saves where it is already done (G-36).
  - [x] ~~Offer re-check when the bounty drops below 15,000~~: dropped, D141 removes the bounty gate.
  - [ ] Side state while a vanilla Tracker has not taken *Sworn*: Neutral for our systems (D141; settles §6 N4).
  - [ ] At acceptance with a vanilla bounty of 15,000+: start the D101 warning clock (D144).
  - [ ] The bounty clear at acceptance (audit M24-21): the set-to-zero call confirmed by G-12 (not `PlayerPayCrimeGold`, which charges credits and can jail the player and strip stolen goods), on a listed set of base-game crime factions held as properties, plus any DLC crime faction reached through `SkTr_Compat` when present; violent and non-violent gold both; credits and inventory unchanged; a row in `docs/runtime-changes.md` marked irreversible.
  - [ ] Script-completed join for Fleet-to-Tracker betrayers who never did SFTA00 (D149, G-41): the only case where our script sets SFTA00 stages (D172 amends D133 for this path only); logged in `docs/runtime-changes.md` as irreversible. If G-41 fails, betrayal to the Trackers needs *The Starjacker* done, after Stephen agrees (D172). Consequences written down (audit M24-20): every item, perk, faction change and alias the skipped stages would have given is given by script or recorded as lost; the F-86 betrayal warning says *The Starjacker* will be marked done and cannot be played; the join runs only when the player is not in dialogue or a scene and SFTA00 is not mid-stage.
  - [ ] No edits to SFTA00, SFBGS003_MiscPointer or the poster system (D26).
  - [ ] *Sworn* reward (spec §11): Tracker rank 1 (F-90), a Tracker field kit of vanilla SFBGS003 gear, and 1 Astra (F-87).
- **Depends on:** F-46, F-10, G-36, G-41.
- **Size / risk:** S / med (G-41)

### F-75 Starborn hunter Artifact trigger (D137; counting method D164, Open)
- **Decisions:** D137, D122, D103, D90, D24, D164 (Decided 2026-12-09)
- **Technically:** Hollis Merriday becomes eligible for the director once the player has collected 7 Artifacts in the current universe (player state, D24; N = 7, D137), normally after *Further Into the Unknown*. Counting method (D164 lean, `research/xedit-lookups/artifact-count.md`): vanilla keeps no Artifact counter, so a script tallies the vanilla main-quest stages where the player gets each Artifact (`GetStageDone` on quest properties for MQ101..MQ302b; reads vanilla quests only, edits nothing, back-fills on a mid-game install), with an inventory watch on the 24 `Artifact_*` items as a backup (our FLST `SkTr_FLST_ArtifactItems`, `AddInventoryEventFilter` + `OnItemAdded` on the player alias); count = the higher of the two; player-collected only (Constellation's starting 2 excluded). NG+ jumps from at most 6 to all 24 at once at the MQ402 hand-over, so NG+ has its own trigger: when that hand-over happens (lean). Threshold in a global (`SkTr_G_StarbornArtifacts` = 7). Stage numbers are Reported only and need the G-37 xEdit check.
- **Punch list:**
  - [ ] Stage table per MQ quest (one stage set always and only when the player has the Artifact, on every branch): MQ101, MQ102, MQ103, MQ104A, MQ105, MQ201, MQ202, MQ301 (or MQ207), MQ207B, MQ207C, MQ302b (Hunter's and Emissary's split), MQ402 (110-160, 510), MQ401a-j hand-overs; MQ404 *Foreknowledge* path checked (G-37).
  - [ ] FLST of the 24 `Artifact_*` MISC (00216F85-00216F9C, Reported; confirm in xEdit) and the inventory watcher; distinct items kept in our own player-side record.
  - [ ] Re-count on the main quests' stage events (remote registration `RegisterForRemoteEvent(<quest>, "OnStageSet")` by `SkTr:VanillaState`, per the WP-024 result), with load, location change and the watcher's event as the backstop. (Corrected by audit RT-32, M24-22: the research claim "no OnStageSet on vanilla quests without editing them" contradicts G-36, G-39 and G-40; in this engine family a script can register for another quest's stage event [Eng], to be confirmed by WP-024.)
  - [ ] NG+ trigger at the MQ402 hand-over (D164); variant-universe hand-overs caught by the watcher.
  - [ ] Player-side eligibility flag; one-shot arrival scheduling via the director (no reaction to any hunter's encounter).
  - [ ] NG+: count restarts with the new run; reveal lines only in NG+ (F-62).
  - [ ] Tests: run-1 saves at 6 and 7; a mid-game install past MQ201 reads >= 7 on first load; NG+ replay route and MQ402 skip route.
- **Depends on:** F-15, F-19, F-62, G-37; Stephen's answer on D164 (plan follows the lean until then).
- **Size / risk:** M / med

### F-76 Dialogue implementation pipeline (D136, D139, D140)
- **Decisions:** D136, D125, D81, D25, D139, D140, D116, D61, D24, D201, D220
- **Technically:** turns `story/dialogue/` into records: per character file, dialogue quests and scenes (story order as in the files), INFOs with conditions (callbacks keyed only to the speaker's own encounter record, D61, D139), player-choice topics. Routing by tag: **[WHOLE id]** = new INFO that references the existing vanilla response and audio, no file copy (F-64); **[TRIM id]** = vanilla character line cut at a sentence break into a new file (F-77, D140); **[SPLICE]** = new audio built from the build sheet's cuts (F-63); **[PLAYER id]** = reuse the player INFO for both player voices; **[SILENT CHOICE]** and **[TEXT]** = text only (props via F-45). Lines with 4+ cuts are always staged on comms, PA or helmet with the filter. Who speaks a line in each staging is fixed by the speaker model below (audit P-31, B7). Lip sync: FaceFX `.ffxanim` generated in the CK for every new audio file, from the clean, unfiltered WAV and the exact response text; a WAV or text change in the manifest forces regeneration (audit VO-21). Our NPCs get the vanilla voice types from the README table. Counts: the README totals at the synced revision (422 voiced lines on 2026-12-09, audit P-30).
- **Punch list:**
  - [ ] (D220) Juno Sayle: `crimsonfleetfemale03`, whole lines only; the 27 LISTEN cuts and 8 TRIM breaks are checked by ear in splice QA (F-78); where Rhee's b4/b6 audio differs from the script, the subtitles follow the audio; Marrick's tip-offs speak only of the player's own danger.
  - [ ] `docs/dialogue-index.csv` generated by script from the files: line ID, speaker, voice type, tag, source INFO IDs, scene/quest/stage, conditions, `staging` (in person, sealed helmet, ship hail, ground comms, PA, after-escape comms; replaces "filter yes/no", since one line can be in person in one scene and on the PA in another; audit P-31, VO-22), `emotion` (filled by script from the source fragments, editable; audit VO-30), QA status. The script's totals equal the README table; the check fails on any difference (no literal numbers; audit P-30).
  - [ ] Speaker model (audit P-31, VO-02, B7) [Eng]: a disabled or unloaded actor does not voice a line, and a far-away actor speaks from where he stands. One row per staging: in person; sealed helmet; ship-to-ship hail; ground comms; PA; after-escape comms. For each: which reference speaks (the hunter, a hidden proxy near the player carrying the same vanilla voice type, or a talking activator in our own cell for the PA), how the subtitle shows the hunter's name, and where the filter comes from (baked into the audio). Tested by G-38 for a WHOLE-by-reference line and a spliced file. Fallback (player-facing: Stephen pre-approves, MASTER-PLAN §1.2 N20): those lines become in-person lines or text, case by case.
  - [ ] Row to record to file (audit P-44, VO-06): every voiced INFO's EditorID contains its index line ID (for example `SkTr_INFO_Brask_c1`), one response per INFO for SPLICE and TRIM lines; a read-only SF1Edit script dumps EditorID, FormID, response number, file number and voice type; a join writes `docs/voice-manifest.csv` (line ID, INFO, response, file number, voice type, path, staging, hashes). Gate: exactly one file per SPLICE/TRIM row, no orphan, no two rows sharing a file number in one voice-type folder. The digits a medium plugin's voice file name uses were found in no source; WP-023 records them. Audio is keyed by build-sheet hash and staging, so a sentence used in two scenes is built once (audit VO-28).
  - [ ] Scenes never stall (audit VO-19) [Inf]: no stage the quest needs is set only by a scene phase; each scene has an owner script that sets the result stage on scene end, on speaker death or unload and on a timeout, and stops the scene before its speaker is disabled or deleted. The owner script also writes `SKTR|SCENE|<scene>|<phase>`, which with `dbg say`'s `SKTR|SAY|<line ID>` is how voice coverage counts a line as fired; no per-INFO logging fragments (audit VO-25).
  - [ ] Every non-scene voiced INFO carries a speaker condition first (F-28, audit P-38); the scan gate runs in every package that adds voiced INFOs.
  - [ ] Every voiced INFO in a shared topic has an OR condition on a debug global so `dbg say <line ID>` can play that one response; played-once and the rate cap are our own values (audit VO-16, TP-27).
  - [ ] Source check: base game plus SFBGS003 only; no paid sfta, no DLC voice (D22, D26).
  - [ ] Voice file layout `sound\voice\SkipTracer.esm\<voicetype>\` (keyed on the filename, frozen by WP-039, audit P-05); never a vanilla voice path: a plugin BA2 does not override one (B1 step 0 FH-8), WHOLE lines play by reference with no file, and every file we ship (SPLICE, TRIM, G-26b byte copies) is ours under this folder; FH-8b checks it plays loose and from a BA2 with lip sync (MASTER-PLAN §3.7); Wwise conversion settings in `docs/voice-conversion.md` (F-63); archive placement per the WP-023 packing test (F-05, audit P-09).
  - [ ] Filter (audit P-31, VO-22): no engine-side comms filter was found in any source [Src], so the plan bakes it into the audio: three fixed chains (comms, PA, helmet) of standard signal processing, approved by Stephen once on three sample lines in WP-023; the builder emits one file per (line, staging) pair when baking, so WHOLE lines staged filtered need filtered copies (WP-033 reports how many). G-38 still tests whether an engine route exists. Played-once and rate-cap flags shared with F-28.
  - [ ] (WP-141 leaf 141.1 plan edits, 2026-12-10) WAV to `.wem` by WwiseConsole (`sktr_wwise.ps1`, WP-205 P7) into our own voice folder; each INFO's WEM File number comes from the generator's record (CK-04a, CK-12); lip files by the CK GUI or none, because LipGenerator output is editor data (P8).
  - [ ] Convert crew sets (D201): rows in `docs/dialogue-index.csv` for each recruitable hunter's crew lines (recruit, assignment, idle), tagged WHOLE, TRIM or SPLICE.
  - [ ] Placeholder path for M2 builds: INFOs with final text and WHOLE audio first; spliced and trimmed audio built by WP-114 "Voice masters" and attached by WP-125 "Voice attach" (wave 1 after WP-088, wave 2 after the M3 packages that add voiced INFOs; audit P-41). Where WP-114's first unreviewed builder output exists, it is attached for M2 marked "v0, unheard", so scenes run at true length; silence is the fallback, and WP-023 records how long a line with no audio holds and that the scene advances (audit VO-20). Each record package that adds voiced INFOs states "voiced INFOs for <character> exist, one per index row" (MASTER-PLAN).
- **Depends on:** F-63, F-64, F-77, F-28, F-45, G-26a, G-26b, G-26c, G-38.
- **Verify first:** INFO reuse of vanilla audio (G-26b), player lines (G-26c), FaceFX for new files and the speaker model (G-38). M1 exit includes "G-26 and G-38 have a result" (MASTER-PLAN, audit P-41); `docs/dialogue-records.md` is a draft until then.
- **Size / risk:** L / high

### F-77 Trimmed vanilla lines ([TRIM], D140)
- **Decisions:** D140, D25, D139
- **Technically:** a vanilla character's recorded line may be cut only at a sentence break: whole sentences dropped from the start or end; never word-level splicing. The result is a new audio file and FaceFX for that vanilla voice type in our voice folder, played from our INFO, with the source INFO logged. Whole lines stay preferred. Count: 11 [TRIM] rows at the synced README revision (2026-12-09). Whole-response TRIM rows (start+end, no sentence cut) are references or byte copies of the vanilla `.wem` and `.ffxanim` (G-26b route), never decoded and re-encoded; only real sentence trims are cut and re-encoded (audit P-43, VO-09). (The old first use, Naeva CF03 00207ED5, was removed by D212 and D220; audit P-30.)
- **Punch list:**
  - [ ] Collect every [TRIM] tag from the dialogue files.
  - [ ] Gate rows (WP-023, audit P-30, VO-01): one sentence trim with word timing (Agent No. 1 a16, FD000E0A r2) and one whole-response copy without timing (Delgado d10, 0024EB0F r2).
  - [ ] Cut at the silence between sentences (word timing files); regenerate lip sync; source log.
  - [ ] Bethesda question on vanilla audio editing answered 2026-12-09: allowed (Stephen). Still in the splice QA pass (F-78).
- **Depends on:** G-26a, G-26b, F-63.
- **Size / risk:** S / med

### F-78 Splice QA pass and dialogue patent lint (D139)
- **Decisions:** D139, D24, D61, D138, D135, D136, D143, D160, D168, D201
- **Technically:** (a) every spliced and trimmed line gets a listening QA pass in game, in context and with its filter, before it ships, on top of the 10-line splice test; result per line in `tests/splice-qa.csv` (pass / re-cut / rewrite); a failed line is rewritten around what the actor recorded (D136), never dropped to text. (b) Patent and canon lint over all dialogue and text: no hunter line mentions another hunter, or another NPC changed by what happened to someone else (D24, D61); Marrick never refers to the Hollow Wake contract or its targets (D138); no text states the Broker's gender (D135). (c) The two recorded slips (Mags 00312355, Agent No. 1 FD004BF6) are kept as recorded and listed as known in the QA sheet.
- **Punch list:**
  - [ ] QA sheet and session plan (about 159 spliced lines plus 11 trims at the synced README revision, audit P-30; listener is Stephen or someone he names; his listening time is MASTER-PLAN §1.2 N19, needs Stephen). Stephen's first audition happens on raw WAVs in WP-114, so a rewrite lands before the scene is built (audit P-41, P-45).
  - [ ] Lint scope: inherited vanilla barks are outside the per-line lint; `docs/bark-policy.md` is where the D24 guard is applied to them (a subtype whose vanilla lines speak of another NPC's fate is masked, or accepted on the record by Stephen) (audit P-38, VO-12).
  - [ ] Lint script (names, pronouns for the Broker, contract references in Marrick's lines) plus a human read.
  - [ ] Re-QA after any re-cut; QA complete is a release gate (M4). The converts' crew sets go through the same QA (D201).
  - [ ] Failed lines follow D143: rewrite around WHOLE or TRIM vanilla lines first; text only with Stephen's OK per character, logged in the QA sheet.
  - [ ] Lint adds: Merriday's run-1 lines carry only hindsight tells (D168); Marrick's line and the Mantis lore match vanilla (D160).
- **Depends on:** F-76, F-77.
- **Size / risk:** M / med

### F-79 The Hollow Wake and Joss Marrick, the Mantis's Shadow (D138)
- **Decisions:** D138, D49, D47, D45, D46, D24, D129, D139, D156, D160, D166, D181, D178
- **Technically:** one Spacer clan, the Hollow Wake (renamed from "Gutter Saints"). (1) The Tracker board contract for Mantis players targets Hollow Wake crews (our own NPC crews and faction), with the easier Spacer surrender (D47). (2) Joss Marrick, the clan's captain and the Mantis's Shadow, is a story boss outside the 20 (D129), active only while the player is the Mantis (suit on the ground, ship marker in space, D45), voice `genericmalerough` with helmet filter (`story/dialogue/marrick.md`). (3) Marrick is not recruitable (D166): if spared he leaves a last message and becomes an occasional tip-off contact (slates or messages), never crew; that is his closing beat (D156). Patent guard: the contract's outcome never changes Marrick; the contract quest never reads or writes his record; his slate's client is "own account".
- **Punch list:**
  - [ ] Hollow Wake faction and crew templates (ours); contract quest on the HQ board (F-50) with surrender scenes (F-52).
  - [ ] Marrick actor, signature ship, slates and dossier; avoid the paid "Fallen Hero" premise (D49).
  - [ ] Spared-Marrick path: last message, tip-off contact flag; no crew or follower setup (D166).
  - [ ] Mantis lore and Marrick's line fixed per D160 (Doriane Voclain's lair; Leon her son).
  - [ ] Counterfactual check: complete and fail the contract with player state fixed; Marrick's record and selection unchanged (logged in the design-around log).
  - [ ] Rewards (spec §11, D181): the contract pays board "Wow" pay, the **Hollow Wake Raider** set (Epic) and the **Mantis Plaque**; a dead Marrick drops **Inheritance** and the **Wake Captain** set (F-88); a spared Marrick gives the tip-off contact only. The contract reward never reads or changes Marrick (D24).
- **Depends on:** F-59, F-50, F-52, F-19, F-20, F-76.
- **Size / risk:** M / med

### F-80 Story quest content from the v1 narrative (D135)
- **Decisions:** D135, D133, D114, D115, D124, D80, D108, D112, D123, D65, D10, D118, D147, D150, D155, D157, D165, D169, D171, D183, D187, D220
- **Technically:** the quests and authored contracts fixed by `story/narrative/v1-narrative.md`, built on the F-54..F-58 frameworks and the dialogue files:
  - Tracker arc: *Sworn* (offered after SFTA00, F-74; Plumb handler; a Fleet quartermaster selling stolen Aurora as the deduction target), *Counter-Contract* (Brask's early fight; *Bad Penny* brig escape; midpoint in his books; parley at The Well), *Follow the Money* (bagman Dace Orrin's laundry in Neon; the meeting at Ridgeback Relay; Open Season; set piece; confrontation).
  - Fleet arc: *Buy-In* (Mags Coyle; the *Due Process* impound-tender heist, D10), *Big Score* (Patience at the staging moon; the Astra convoy boarding; midpoint; ship-to-ship parley), *Top of the Board* (heist on the Wanted Poster Display records in TA HQ, D115, with the forged Tracker credential sold by the Key's fixer, D157; Stillwater Listening Post set piece; Agent No. 1 confrontation).
  - Givers: before *Rook Meets King*, Mags at the dock hands out *Big Score*, *Top of the Board* and *Delivery* (D147, F-82).
  - Betrayal: probation jobs "Delivery" and "Cache"; betrayed-ally hunters (D124); T5 and F4 get a reward and band reset, and betrayers reach the Counting Room by another route (D155).
  - Leaders before their vanilla questline is resolved: deal and truce, no kill (D165); early arrest ends the same way (D169); Mags in Delgado's seat (D171).
  - Quest rewards (D183, D187, spec §11): *Sworn* gives Tracker rank 1, a Tracker field kit and 1 Astra; *Buy-In* gives Fleet rank 1 and the *Due Process* cargo cut; *Big Score* a 5-Astra cut (fenced at The Key for Fleet players); story quests pay per F-87; each arc finale pays a flat 115,000 and its ending reward (F-93).
  - Go to ground quest "Dead Letter" (F-58); hand-built contracts: Eleos (Lio Barras, D65) and the Hollow Wake contract (F-79); Burned beat; epilogues per ending (endings map T1-T5, S1-S3, F1-F4, X1-X2).
- **Punch list:**
  - [ ] (D220) *Top of the Board* steals copies of the records; the vanilla Wanted Poster Display stays untouched and keeps working for F4 betrayers; arc gates per F-54.
  - [ ] Stage map per quest citing narrative sections and dialogue line IDs.
  - [ ] Beats in vanilla places (Neon laundry, The Well noodle counter, Freestar settlement target, TA HQ heist) use our aliases and runtime placement (G-29), never CK refs in vanilla cells (D26).
  - [ ] TA HQ heist while the Fleet lockout is active (F-47): entry route, security reaction (F-37), and no change to SFBGS003 records. Owned by WP-081 as a third set piece (audit M24-17): vanilla HQ staff are held in a protected collection alias for the heist and released after (no deaths possible); no vanilla crime gold is added by scripted heist events; afterwards an F4 betrayer can hand in a vanilla bounty at the HQ; props through the placement registry (E-09). Fallback (player-facing: Stephen pre-approves, MASTER-PLAN §1.2 N20): the heist plays in our own copy of the HQ interior (new cell, SFBGS003 assets by reference), entered by the runtime door.
  - [ ] Guaranteed story items (D157): the credential from the Key's fixer (F-13); the midpoint books from any beaten boss or Dace Orrin (not only escape loot).
  - [ ] One arc per playthrough (D150): a second side gives membership and board work only.
- **Depends on:** F-54, F-55, F-56, F-57, F-58, F-74, F-79, F-81, F-76, F-82.
- **Size / risk:** L / high

### F-81 Story locations and ships (D135)
- **Decisions:** D135, D77, D108, D26, D60, D134, D205, D221
- **Technically:** our own cells, space objects and ships from the narrative: **Ridgeback Relay** (derelict customs relay in a non-aligned system; PA/intercom on every deck; last pressurised ring with meeting table and printer), **Stillwater Listening Post** (dead Freestar signals relay on a moon: antenna field exterior, service tunnels, relay hall), **the Counting Room** (cargo-container office moored in orbit; a different orbit per arc), **the *Due Process*** (UC impound tender), **the Astra convoy** (boardable Freestar convoy), Brask's ***Bad Penny*** (with brig), a Tracker holding cell at a Freestar outpost (capture and "Delivery"), Mags's Fleet cache ("Cache"), the *Big Score* staging moon pad. Boss ships *Dog Days*, *Fair Warning*, *Remembrance* and the *Camulus* copy are F-25/F-35; Juno Sayle's *Unpaid Debt* is not built while she is a placeholder (D134).
- **Punch list:**
  - [ ] For each: interior, space object, or exterior (our own location or PCM overlay, G-30); navmesh; reachable by quest target; map markers only inside our own locations (a runtime object in vanilla space cannot carry a placed map marker; audit P-52, M24-12). CK checklist per cell as in F-68.
  - [ ] (D224) If a planet orbit fails, a station in orbit around a star reached by Free Lanes cruise; the fade is last. (D221) When The Key is hostile, Mags meets a Tracker at Ridgeback Relay's meeting table; a Fleet player may betray after killing Patience.
  - [ ] Stations in vanilla orbits (Ridgeback Relay, the Counting Room) per verify WP-204 "Runtime station in a vanilla orbit" (audit P-52) [Inf]: a station-type ship of ours, enabled by our quest on arrival, docks, loads our interior, keeps its state over save and load and 10 revisits, and takes a quest target. Fallback (player-facing: Stephen pre-approves, MASTER-PLAN §1.2 N20): the location is reached by a travel choice on the device or a courier slate (fade and move), with no object in vanilla space.
  - [ ] Boardable story ships (*Bad Penny* brig, the *Due Process*, the Astra convoy): a ship's interior is generated from its modules, so each story space is either a custom hab module or a separate hand-built cell entered by a scripted transition; `docs/parts/WP-089/ship-interiors.md` says which, and the escape and boarding scenes are walked in it (audit M24-34) [Inf].
  - [ ] Frame-time check on the set pieces vs similar vanilla interiors, on PC (no console check, D205).
- **Depends on:** F-68, F-25, F-32, G-13, G-30; verify WP-204.
- **Size / risk:** L / med

---

## O. Added 2026-12-09 (decisions D141-D168, third story audit)

### F-82 Mags at the dock: early Fleet jobs, arc hand-off, the Fleet door
- **Decisions:** D142, D147, D159, D132, D130, D124, D152, D171, D175, D220
- **Technically:** Mags Coyle (our actor, F-20) works The Key's dock on the D132 route. Until CF02 *Rook Meets King* completes, she hands out our small Fleet missions (D142) and the Delgado arc jobs *Big Score*, *Top of the Board* and *Delivery* (D147) through her own dialogue topics, which start our mission quests directly (not through the SM board). When CF02 completes, small missions move to the vanilla Crimson Fleet kiosk (F-51) and arc jobs to Delgado (F-54). We never set `MB_PlayerCanAccessCFMissionBoard` / `MissionBoardAccessAllowed_CF` early (D142). Her hail, the Fleet door, fires once on the player's first Tracker kill or at band 2, whichever comes first (D159). She can also take Delgado's seat at the Tracker finale (D152, D171, F-56).
- **Punch list:**
  - [ ] (D220) a third Fleet-door trigger: finishing *Rook Meets King* also opens the Fleet door, with a captain's version of *Buy-In* (no sponsor terms); Mags offers the callsign pick at *Buy-In* (G-48).
  - [ ] Dock dialogue quest: job topics, job pool, one active job at a time.
  - [ ] Hand-off switch on CF02 completion (G-39): her topics close, the kiosk and Delgado take over; a job in progress finishes where it started.
  - [ ] Fleet-door hail: player-state trigger (first Tracker kill or band 2), one-shot flag (D24-safe); only while the player is Neutral or independent (D175).
  - [ ] Lines from `story/dialogue/plumb-and-mags.md`; missing hand-off lines go to WP-079.
  - [ ] Protected while she still has story beats (F-83); restore path for F-72.
- **Depends on:** F-20, F-46, F-51, F-54, F-73, F-76, F-83, G-39.
- **Size / risk:** M / med

### F-83 Story character protection and guaranteed escape (D145)
- **Decisions:** D145, D146, D64, D50, D63, D110, D116, D124, D152, D171
- **Technically:** the rivals Brask and Patience, Plumb and Mags Coyle (also when Mags sits in Delgado's seat, D152) cannot die before their authored ending: they are kept Essential through their story alias on our own quest (our actors, so no base-record edit) until that character's ending stage. When beaten before then (bleedout), their escape always fires, with no rarity roll (F-27 pattern: fade, disable, back to the holding cell). This covers crossfire (D64), city security (D50), Open Season seats (D63) and the player. The ending stage clears the flag and the authored ending plays.
- **Punch list:**
  - [ ] Story-protection aliases on `SkTr_Story`; per-character "ending reached" stage that clears protection.
  - [ ] Bleedout escape, always (no rarity roll); escape blocked only inside the authored ending scene.
  - [ ] Tests per character before the ending: crossfire, city security, an Open Season wave, the player; each ends in an escape, never a death.
- **Depends on:** F-19, F-20, F-27, F-39, F-55, F-57, G-59.
- **Verify first:** Essential set by alias plus an `OnEnterBleedout` escape on our actors: gate G-59 (same test as F-27; audit P-22).
- **Size / risk:** S / med

### F-84 Closing beats for every named hunter (D156)
- **Decisions:** D156, D166, D168, D31, D60, D20, D124, D129, D24, D181, D193, D220
- **Technically:** every named hunter's story closes with a short beat: a hideout raid or ship raid (bosses reuse F-27; minors use their tier ship or a slate-marked hideout) or a "break" line (D31). Covers the 16 minor hunters, the four tier bosses (their F-26 resolution), and the story hunters Merriday, Marrick (spared = last message and tip-off contact, D166), Plumb and Mags. The trigger reads only that hunter's own record (D24): for example beaten a set number of times, bought off, spared. The beat sets the hunter's roster status (Retired or Dead).
- **Punch list:**
  - [ ] (D220) a minor escapes after the 1st and 2nd defeat and is ended on the 3rd; a buy-off or talk-down is not a defeat.
  - [ ] Closing-beat column per hunter in `docs/roster.md` (beat type, trigger, location).
  - [ ] Ship-raid variant of the F-27 raid quest; break-line slates and voice lines (missing lines to WP-079).
  - [ ] Merriday's beat keeps D90 and D168: no reveal in run 1.
  - [ ] Counterfactual check: closing one hunter changes no other hunter's record or selection.
  - [ ] The closing beat hands over the drop (D181): bosses and story hunters, the signature set at the stage that hunter reached (F-88) and the purse; minors, their purse, contract slate and the vanilla-based gear they wore, never a legendary roll and never signature gear, in v1 or later (D193).
- **Depends on:** F-19, F-20, F-26, F-27, F-62, F-79, F-76.
- **Size / risk:** M / low

### F-85 Vanilla state reads for the third-audit decisions
- **Decisions:** D142, D147, D148, D152, D153, D160, D162, D163, D167, D212
- **Technically:** extends `SkTr:VanillaState` (F-49, G-23) with read-only checks, each run on load and on the matching event where one exists, never editing vanilla records: CF02 *Rook Meets King* done (G-39); *Legacy's End* Fleet ending (G-40); (G-42 *Absolute Power* and G-43 *Naeva's Revenge* retired 2026-12-09 by D212); every installed paid Trackers mission complete (G-44, through F-07); "in a main-quest scene" for the D167 kill exclusion (G-45); Wanted trait present or removed (G-46); *Peacemaker* outcome (G-47); the callsign picked in *The Starjacker* (G-48). The SFTA00 join completion by script (G-41) is the one write, used only on the D149 betrayal path (F-74).
- **Punch list:**
  - [ ] One function per read, with its source quest and stage listed in `docs/vanilla-reads.md`.
  - [ ] `SkTr:VanillaState` is the only script that registers for or polls vanilla quests; it sends one custom event per state change, and every other feature (F-46, F-73, F-74, F-75, F-82) listens to that event in place of "stage event or load check"; registrations are dropped in `Shutdown()`; a Node scan finds no `RegisterForRemoteEvent` on a vanilla quest outside it (positive-control fixture) (audit M24-22). Whether `RegisterForRemoteEvent(vanillaQuest, "OnStageSet")` fires in Starfield is asked in WP-024, with one Starfield.esm quest besides SFTA00 (audit RT-32).
  - [ ] Quest properties only on Starfield.esm and SFBGS003.esm forms; sfta through `Game.GetFormFromFile` (F-07).
  - [ ] Test saves for each state (save library additions in `plan/02-playtest-epochs.md` §1.7).
  - [ ] Fallback per gate if a read fails (gate table).
- **Depends on:** F-07, F-49, G-23, G-39..G-48.
- **Size / risk:** M / med

### F-86 Point-of-no-return warnings
- **Decisions:** D177, D176, D12, D29, D92, D100, D106, D153, D165, D220
- **Technically:** one shared `SkTr:Warnings` helper: a Message box (vanilla Message form with Yes/No buttons, no SFSE) that states the consequence in plain words before any permanent choice applies; the calling quest only advances on Yes. For choices made in combat or vanilla scenes we can't interrupt, the helper instead posts an early heads-up (dossier line or slate) once, when the risk first appears.
- **Punch list:**
  - [ ] (D220) the door-shut heads-up counts only Patience and Plumb as Tracker boss hunters; Juno Sayle's kill gets the kill confirm.
  - [ ] Message forms and text per choice: side pick, betrayal, Sworn on Fleet-ending saves (D176), leader kill, door-shut risk (first time a Tracker boss hunter is hostile and on reaching band 3 of the Trackers' price), SysDef risk while on our Fleet side (when the Kryx data core choice becomes reachable).
  - [ ] Every permanent transition in F-46 routes through the helper; lint check: no side-state write without a confirmed warning or a logged heads-up.
  - [ ] `Message.Show` blocks its thread until the player answers: the box is shown outside any guard, and the caller re-validates its request after it returns (F-46 `RequestTransition`; audit P-18, M24-10).
  - [ ] Text follows the plain-language style; reviewed by Stephen in the playtest punch list.
- **Depends on:** F-46.
- **Size / risk:** S / low

## P. Added 2026-12-09 (rewards: decisions D178-D191, `story/rewards/`)

### F-87 Reward ledger and pay scale
- **Decisions:** D178, D183, D188, D189, D32, D66, D24, D41, D204, D198
- **Technically:** one `SkTr_Rewards` quest pays every reward through one function, so each payment is logged and tunable. Credits follow vanilla's level-scaled quest-reward steps (Small, Medium, Large, "Wow"), read by reference from vanilla reward records where possible (G-58), about 15% above the spec's §2 table (D183). Named hunters carry a purse by tier; each arc finale pays a flat 115,000. Tracker live captures pay +50% and 1 Astra (a vanilla SFBGS003 item); *Big Score* gives 5 Astra; the Key's fixer buys Astra at 3,000. Costs use the same module: the betrayal premium (D188), the go-to-ground fee of 25% of your price, at least 10,000 (D189), and ransoms (D135). Template crews drop vanilla loot only, with no bonus credits (no farming, D178). Rewards go to the player only; nothing here reads or writes another hunter's record (D24). No injection into any vanilla leveled list or FormList: `Revert()` removes every script-added entry, other mods' included, and there is no single-entry remove [Src], so G-51's fallback is taken now (E-07, audit §2.7, P-37).
- **Punch list:**
  - [ ] `docs/rewards.md` (WP-036): every reward source, its amount at L10, L30 and L60, the item or perk, and the decision.
  - [ ] Pay function with a level lookup; a global for every number, so tuning needs no rebuild.
  - [ ] Astra by FormID from SFBGS003.esm (G-58); the fixer's buy list (F-13).
  - [ ] Open Season pays no bonus (D189); a forced kidnap rescue pays the kidnapper's purse (D189); an escape with no option left pays credits from the captor's purse (D204); the Venator tier-1 payoff goes through the same function, at most once per in-game day (D198).
  - [ ] Lint: no template-crew script grants credits or uniques.
  - [ ] Playtest: Stephen rates pay against vanilla quests at about L10, L30 and L60 (balance).
- **Depends on:** F-10, F-13, F-19, G-58.
- **Size / risk:** M / low

### F-88 Signature uniques and hunter drops
- **Decisions:** D181, D191, D178, D179, D24, D41, D31, D55, D60, D156, D139, D193, D196
- **Technically:** 18 uniques in v1: a weapon and an armour set (helmet, suit and pack where possible; a coat-style outfit where the look is a coat) for the 4 tier bosses and the 5 story hunters (Patience, Brask, Marrick, Plumb, Mags), named as in `story/rewards/item-names-v1.md` (D191). Our own WEAP/ARMO records copied from vanilla bases, with vanilla legendary effects (OMODs) referenced, never edited; Legendary means 3 effects. Each set has 2-3 stages that follow that hunter's own self-only upgrades (D41, F-21): the hunter wears the stage they reached, and that is what drops ("you get what they became"). The quality tier (Calibrated, Refined, Advanced, Superior) is picked by player level at the drop; name and effects stay the same. Preferred method: one record per stage, quality OMOD attached at hand-off; fallback: tier copies in our own leveled list (G-49). The drop comes only at the hunter's final defeat, their closing beat (D156): dead = set + purse + raid; broken = the weapon as a trophy; converted = they keep it. Also built here: the Venator Mask and Venator Longcoat (D179), the Hollow Wake Raider set (Epic), and the Death Threat top-stage set. Anything a hunter takes from you (Harrow's trophy) can always be got back. Minor hunters never get a unique, in v1 or later (D193).
- **Punch list:**
  - [ ] Base record and legendary effects per item, all from Starfield.esm or SFBGS003.esm (G-50); FormIDs logged in `docs/rewards.md`.
  - [ ] Record count before building: 9 weapons + 9 sets (up to 27 armour pieces), times 2-3 stages; tier copies only if G-49 fails (that multiplies the count by 4).
  - [ ] Names exactly as approved; FULL name with no INNR prefix; description through OMOD text or a note slate (G-49).
  - [ ] Never on a vanilla legendary list or vanilla leveled list; never handed to another hunter (D24); named hunters never drop random legendaries (D178).
  - [ ] Hand-off in the closing beat (F-84) and the raids (F-27); Harrow's trophy item tracked on her alias. A signature item still on a dead hunter's body at cleanup moves to the recoverable container of F-20, so a unique is never lost to an unlooted corpse (audit P-21).
  - [ ] Display keywords so every piece fits the Ledger Wall stands (F-91).
  - [ ] Name lint: no "[banned word]"; no name refers to another hunter or to what happened to someone else (D139); Brask's scratched codenames are a fixed list of backstory names, never our roster hunters and never changed by play (D196, D24).
  - [ ] Playtest: Stephen checks each item's balance at its tier, and that the names read well in the inventory, on the item card and on the wall.
- **Depends on:** F-20, F-21, F-27, F-65, F-84, G-49, G-50, G-51.
- **Size / risk:** L / med

### F-89 Reward ships and the Camulus module
- **Decisions:** D184, D18, D43, D57, D60, D181, D185, D202
- **Technically:** boss signature ships taken on the final raid come registered as trophies (Tick's *Dog Days*, Harrow's *Fair Warning*, Pell's *Remembrance*, Brask's *Bad Penny*). Captor ships (escape) and minor-hunter ships (boarding) come unregistered, which lowers your effective tier until you register them (D57, F-16). Recipe from the MS04 Razorleaf reward: set or leave unset the `SpaceshipRegistration` value, then `Game.AddPlayerOwnedShip` (G-52). A full fleet or too little Piloting gives credits or a part instead. Rhee's Camulus copy is never ownable and never sold, even with other mods (D184); his reward is the **Camulus Fire Control** module, a new ship part unlocked by our condition (G-53). A broken boss gives the ship's registration or a stash code (D181); a broken Rhee gives his stash code and the Camulus Fire Control module, since the Camulus is never ownable (D202).
- **Punch list:**
  - [ ] Ship hand-off function: clears our aliases and hunter faction, sets that hunter's "stolen" flag only (D60, self-only). A hunter ship the player commandeers outside the hand-off is caught by `CanReleaseShip` (F-32, audit P-11): never disabled or deleted, treated as an unregistered captured ship.
  - [ ] Fleet-size and piloting checks with a fallback reward.
  - [ ] Boss ship classes kept to A-C (never Class M).
  - [ ] Camulus Fire Control: our COBJ/GBFM with an unlock condition, no vanilla builder list edit (G-53).
  - [ ] Camulus ownership guard (F-35, G-52).
  - [ ] Playtest: does an unregistered ship feel like a heat tool rather than free money?
- **Depends on:** F-16, F-25, F-27, F-35, F-41, G-21, G-52, G-53.
- **Size / risk:** M / med

### F-90 Perks, titles and side ranks
- **Decisions:** D179, D180, D185, D186, D187, D191, D46, D74, D114, D24, D194, D196, D197, D198, D208, D209, D222
- **Technically:** perks are our own PERK records given with `AddPerk`; ranks live in our own factions (`ModFactionRank`); titles are authored text picked by globals. **Venator** (D179, D191): on first reaching band 4 from your own price, never from the story floor (D194), you get the title (device home screen, Broker slates, band-4 hails), the Venator perk (new name per D196, drafted in WP-036; tier-1 opportunists flee or pay you off, read from player state only, like D46; a payoff is small, only from a strike the director sends anyway, at most once per in-game day, D198) and the Venator Mask and Longcoat (F-88). **Side ranks** (D180): Trackers Sworn, Agent, Senior Agent, Collector; Fleet Rook, Raider, Captain, Corsair; ranks 1-3 rise with board contracts done (D114); rank 4 comes only at your own side's finale; a side joined later tops out at rank 3; a betrayer gets rank 3 after probation (D197); each rank has a small service perk (spec §7.2: rank 1 board or kiosk jobs; rank 2 paydown and laundering 5% cheaper; rank 3 one free "who's hunting me" ping per band; rank 4 the side's room, F-91). **Slipped the Cuffs** (D185): 3 ranks. Ending perks (D187): **Alliance Commendation** (10% off paydowns for good) and **The Fleet's Copy** (the device shows the next named hunter coming). One-use items: **Warrant Stock** and **Your Lot File** (burn: band -1), **The Leader's Marker** (one-time wipe of the Fleet's price). NG+ keeps only Slipped the Cuffs and Merriday's perk (D186).
- **Punch list:**
  - [ ] Perk records with hidden/playable flags; check what shows under Status (G-54).
  - [ ] Contracts per rank counted from the `ContractCompleted(side, giver, result)` event (F-54, audit M24-36); contracts per rank in `docs/rewards.md` for ranks 1-3; rank 4 only at your own side's finale; a side joined after an arc caps at rank 3; betrayers get rank 3 after the probation job (D197). Rank 4 gives a title plus a small perk; the room is an ending reward (D209).
  - [ ] Burn items and the price wipe: one-use, each with a plain confirm (F-86 helper).
  - [ ] Tier-1 "pay you off": small, only from a strike the director sends anyway, at most once per in-game day (D198).
  - [ ] Patent lint: every perk reads player state only and changes only the player (D24).
  - [ ] Playtest: Stephen checks perk strength and that rank and perk names read well.
- **Depends on:** F-10, F-13, F-43, F-46, F-51, F-86, G-14, G-54.
- **Size / risk:** M / low

### F-91 Side rooms and the Ledger Wall
- **Decisions:** D182, D187, D180, D26, D83, D176, D199, D207, D209
- **Technically:** the **Collector's Office** (Trackers) and the **Captain's Berth** (Fleet) are our own interior cells. A door activator our script places at runtime in Trackers HQ (SFBGS003) and at The Key moves the player in and out (G-55); no CK refs in vanilla cells (D26). **The Ledger Wall**: our own display cases, weapon racks and mannequins with our own filter FormLists (G-56), for signature items, outcome-stamped wanted posters (DEAD / RETIRED / TURNED / BOUGHT OFF), The Broker's Scale, the Mantis Plaque and the Commendations. Trophies give no stat bonus (D182). An outpost-buildable version (our COBJ with the outpost decor keyword and a learn condition) unlocks after your first named hunter is closed.
- **Punch list:**
  - [ ] Two interior cells: navmesh, storage, bed, wall; a return door to the vanilla spot. Room containers, racks, mannequins and display cases are non-respawning and the cell's location never resets (items still present after a 30-day wait and 10 cell reloads) (audit M24-16).
  - [ ] Runtime door activators held in aliases and placed through the placement registry (E-09); restore paths in `docs/runtime-changes.md` (F-09, F-72). A script move does not bring followers the way a load door does: the active companion and any follower arrive with the player both ways; the door refuses with a Message while the player is in combat; if the vanilla side is hostile or the anchor fails validation, the exit goes to the player's ship (audit M24-25) [Eng].
  - [ ] Display cases and stands; poster stamp from roster status (F-19).
  - [ ] Outpost recipe and unlock condition.
  - [ ] A room you can no longer reach (D176 hostility, lockout): the D176/D177 warning names the room; the outpost Ledger Wall unlocks at once and the room's trophies arrive there in a crate (D199). With no outpost yet, the crate waits in our storage cell until the wall is built (D207). The crate holds every item from every container, display and mannequin in the room, instance data intact, not only trophies (a legendary-modded test item is the positive control); the outpost wall's own object script fetches the crate when it loads, so no event is registered on a vanilla outpost (audit M24-16).
  - [ ] Playtest: Stephen checks that the wall reads well and every trophy fits its stand.
- **Depends on:** F-19, F-66, F-88, G-29, G-55, G-56.
- **Size / risk:** M / med

### F-92 Converted hunters as elite crew
- **Decisions:** D190, D181, D20, D31, D24, D139, D136, D140, D166, D192, D196, D201, D143, D222
- **Technically:** each convert gets a `SkTr_Crew_<Hunter>` quest (alias, recruit scene, crew dialogue conditions) modelled on `CREW_EliteCrew_MathisCastillo`, then `Game.AddToAvailableCrew` (G-57). Each keeps their signature gear, gets 2-3 vanilla crew skills that match their archetype, and one unique crew perk that changes only the player, the player's ship or the player's pay (D190): Tick "Doesn't Come Off" (earlier scan-sweep warning), Harrow's crew perk (live captures pay 10% more; new name per D196, drafted in WP-036; "The Code" stays her armour set), Pell "Old Soldier" (ship shields up while he is crew), Rhee "Outbid" (job pay 10% higher), Patience or Brask (once per band, the next named hunter coming). Who can be recruited: the four tier bosses and the two rivals (D192); never Plumb, Mags or Marrick (D192, D166), so the spec's Plumb/Mags crew perk is not built.
- **Punch list:**
  - [ ] xEdit: copy the elite crew setup (factions, packages, crew keyword, `Companion_Crew_Elite_BalanceDataTemplate`).
  - [ ] Crew perks as abilities on our NPCs; effects reach the player only while that hunter is crew.
  - [ ] Patent lint: no crew perk changes how another hunter acts, fights, flees or prices a buy-off (D24); lines speak only of the player and their own past (D139).
  - [ ] Crew lines (D201): each convert gets a short crew set built from their voice type's vanilla lines (whole, trim, splice; F-76, F-63), through splice QA (D139, F-78); text only with Stephen's OK (D143); missing lines to WP-079.
  - [ ] The convert leaves the roster pool for good (status Recruited, F-19).
  - [ ] Prepare to uninstall unassigns each convert and removes them with `Game.RemoveFromAvailableCrew` (F-72, audit M24-15).
  - [ ] Playtest: perk numbers balanced; each convert sounds like themselves as crew.
- **Depends on:** F-19, F-20, F-26, F-76, F-88, G-57.
- **Size / risk:** M / med

### F-93 Ending rewards and band after
- **Decisions:** D187, D112, D155, D135, D183, D165, D169, D100, D188, D197, D203, D220, D222
- **Technically:** every ending's epilogue stage grants one bundle through `SkTr_Rewards`: the side's flat finale pay (115,000, D183), the side's room (F-91), one ending-specific reward, a band reset and the Broker slate (D187). Ending rewards per spec §12: T1 Collected (the leader's war-chest key to our cache; your codename on the board); T2 The Deal (buyout money +50,000 and a truce: the Fleet's price stops growing for a while); T3 Mercy (The Leader's Marker, a one-time wipe of the Fleet's price); T4 Brought In (Alliance Commendation); S1-S3 as T1, T3, T4; F1 Records Burned (Warrant Stock); F2 the buyout (+50,000 and a truce); F3 Leverage (The Fleet's Copy); T5 and F4 (the new side's room and rank 3 after the probation job; the finale pay is held until the debt is paid). Band after: Tracker kill 1, deal 2, mercy 1, arrest 0; Fleet kill 2, deal 2, records kept 1; T5 and F4 2, then 1 once the debt is paid. X1 and X2 are not endings and get no bundle; rejoining can still earn one (D203, D150). Rank 4 comes only with your own side's finale bundle (T1-T4, S1-S3, F1-F3); T5 and F4 give rank 3 after probation (D197).
- **Punch list:**
  - [ ] (D220) band after any ending, T4 included, is the higher of the ending band and the band from the vanilla bounty.
  - [ ] Reward table per ending in `docs/rewards.md`; one stage fragment per ending calls it.
  - [ ] Band reset through the ledger (F-10), with the debt flag for T5 and F4.
  - [ ] Truce timer for T2 and F2 (price growth paused; length in tuning).
  - [ ] Debt-paid event releases the held finale pay and lowers the band from 2 to 1.
  - [ ] Playtest: do the endings feel equal in value, in different coin?
- **Depends on:** F-10, F-56, F-57, F-87, F-90, F-91.
- **Size / risk:** M / med

---
