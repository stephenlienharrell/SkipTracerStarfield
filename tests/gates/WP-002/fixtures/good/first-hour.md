# First hour on bor (fixture)
recorded_utc: 2026-12-10T12:00:00Z

| FH | Test | Settles | Result | Evidence | Contradicts plan |
|---|---|---|---|---|---|
| FH-1 | Compile one script with and without `-release`; run both; compare the log | P-01 (one build, §2.5) | recorded (fixture result FH-1) | fh/FH-01.md | no |
| FH-2 | Start the CK through MO2, save a throwaway plugin with one quest-stage fragment, compile; list MO2 `overwrite` | P-02, P-03 (CK paths, fragments) | recorded (fixture result FH-2) | fh/FH-02.md | no |
| FH-3 | Authoring mode A and B on a throwaway plugin: save twice, convert twice, compare FormIDs and the header in SF1Edit | P-04 (§2.2 mode; WP-004 then makes it a gate) | recorded (fixture result FH-3) | fh/FH-03.md | no |
| FH-4 | Spriggit export and import of that medium plugin; SF1Edit error check on the result | P-04 (Spriggit one-way or import) | blocked: no .NET SDK (§1.2 N24), §2.2 default mode | fh/FH-04.md | no |
| FH-5 | A start-game-enabled quest that logs `OnInit` and `OnQuestInit`: new game, mid-save install, five reloads | P-12 (one bootstrap) | recorded (fixture result FH-5) | fh/FH-05.md | no |
| FH-6 | `Game.GetFormFromFile(0x0E93, "SFBGS003.esm")` (Agent No. 1's local ID per the lookup README) from a test script | P-39 (4-digit local IDs) | recorded (fixture result FH-6) | fh/FH-06.md | no |
| FH-7 | `help` on any Creation's quest; compare the slot with SF1Edit | P-39b (`FD` plus medium slot) | recorded (fixture result FH-7) | fh/FH-07.md | no |
| FH-8 | Pack one `.wem` and its `.ffxanim` into a compressed and an uncompressed BA2; play each with no loose file (run 2026-12-09 at a **vanilla** voice path, which a plugin's BA2 never overrode; superseded by FH-8b, results below) | P-09 (voice archive; WP-023 confirms with real lines) | recorded (fixture result FH-8) | fh/FH-08.md | no |
| FH-9 | Two dependent `cgf` calls in one console visit; a two-line `bat` | TP-17 (`dbg seq`) | recorded (fixture result FH-9) | fh/FH-09.md | no |
| FH-10 | Quit and relaunch the game and MO2 inside one approved session; a shell screenshot after 100 idle minutes | P-55 (approvals, keep-alive) | recorded (fixture result FH-10) | fh/FH-10.md | no |
| FH-11 | One dev session, then hash Stephen's real `Saves` folder and INIs | P-55, §1.2 N17 | recorded (fixture result FH-11) | fh/FH-11.md | no |
| FH-12 | Wait 1 local hour at two places; read game days before and after | P-28 (clocks) | recorded (fixture result FH-12) | fh/FH-12.md | no |
