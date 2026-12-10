# First hour on bor (B1 step 0, MASTER-PLAN §3.7 numbering)
recorded_utc: 2026-12-10T04:19:15Z

| FH | Test | Settles | Result | Evidence | Contradicts plan |
|---|---|---|---|---|---|
| FH-1 | Compile one script with and without `-release`; run both; compare the log | P-01 (one build, §2.5) | PASS | fh/FH-01.md | no |
| FH-2 | Start the CK through MO2, save a throwaway plugin with one quest-stage fragment, compile; list MO2 `overwrite` | P-02, P-03 (CK paths, fragments) | PASS | fh/FH-02.md | no |
| FH-3 | Authoring mode A and B on a throwaway plugin: save twice, convert twice, compare FormIDs and the header in SF1Edit | P-04 (§2.2 mode; WP-004 then makes it a gate) | DONE, contradicts the plan if mode A is allowed | fh/FH-03.md | yes |
| FH-4 | Spriggit export and import of that medium plugin; SF1Edit error check on the result | P-04 (Spriggit one-way or import) | PASS (round trip is not byte-identical, but SF1Edit sees identical records) | fh/FH-04.md | no |
| FH-5 | A start-game-enabled quest that logs `OnInit` and `OnQuestInit`: new game, mid-save install, five reloads | P-12 (one bootstrap) | PASS, with a plan limit | fh/FH-05.md | yes |
| FH-6 | `Game.GetFormFromFile(0x0E93, "SFBGS003.esm")` (Agent No. 1's local ID per the lookup README) from a test script | P-39 (4-digit local IDs) | PASS | fh/FH-06.md | no |
| FH-7 | `help` on any Creation's quest; compare the slot with SF1Edit | P-39b (`FD` plus medium slot) | PASS | fh/FH-07.md | no |
| FH-8 | Pack one `.wem` and its `.ffxanim` into a compressed and an uncompressed BA2; play each with no loose file | P-09 (voice archive; WP-023 confirms with real lines) | PASS for own-plugin voice (FH-8b, loose and BA2, lips move); the file name is the response's WEM File value, not the INFO FormID (contradicts the plan's path rule); a vanilla-path override did not play (FH-8a) | fh/FH-08.md | yes |
| FH-9 | Two dependent `cgf` calls in one console visit; a two-line `bat` | TP-17 (`dbg seq`) | PASS, with a finding | fh/FH-09.md | yes |
| FH-10 | Quit and relaunch the game and MO2 inside one approved session; a shell screenshot after 100 idle minutes | P-55 (approvals, keep-alive) | DONE, finding: computer-use approvals expire after idle | fh/FH-10.md | yes |
| FH-11 | One dev session, then hash Stephen's real `Saves` folder and INIs | P-55, §1.2 N17 | PASS for Saves and INIs; finding for LOCALAPPDATA | fh/FH-11.md | no |
| FH-12 | Wait 1 local hour at two places; read game days before and after | P-28 (clocks) | PARTIAL, blocked | fh/FH-12.md | no |
