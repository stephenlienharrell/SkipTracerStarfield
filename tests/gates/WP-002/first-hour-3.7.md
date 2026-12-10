# Snapshot: plan/MASTER-PLAN.md §3.7 "B1 step 0: first hour on bor" table

Cut by tools/gates/wp-002/check-snapshots.mjs for leaf-wp-002.1; the WP-002 gate scripts read their targets from here. Do not edit by hand.

**B1 step 0: first hour on bor** (added 2026-12-09 by the final audit §6; run right after WP-002's installs and **before WP-004 freezes anything**; each test takes minutes, uses only throwaway plugins named per §1.1 rule 4, and records its result in `docs/parts/WP-002/first-hour.md`, a WP-002 gate). The results settle the [Eng] and [Inf] items below before any package depends on them:

| # | Test | Settles |
|---|---|---|
| FH-1 | Compile one script with and without `-release`; run both; compare the log | P-01 (one build, §2.5) |
| FH-2 | Start the CK through MO2, save a throwaway plugin with one quest-stage fragment, compile; list MO2 `overwrite` | P-02, P-03 (CK paths, fragments) |
| FH-3 | Authoring mode A and B on a throwaway plugin: save twice, convert twice, compare FormIDs and the header in SF1Edit | P-04 (§2.2 mode; WP-004 then makes it a gate) |
| FH-4 | Spriggit export and import of that medium plugin; SF1Edit error check on the result | P-04 (Spriggit one-way or import) |
| FH-5 | A start-game-enabled quest that logs `OnInit` and `OnQuestInit`: new game, mid-save install, five reloads | P-12 (one bootstrap) |
| FH-6 | `Game.GetFormFromFile(0x0E93, "SFBGS003.esm")` (Agent No. 1's local ID per the lookup README) from a test script | P-39 (4-digit local IDs) |
| FH-7 | `help` on any Creation's quest; compare the slot with SF1Edit | P-39b (`FD` plus medium slot) |
| FH-8 | Pack one `.wem` and its `.ffxanim` into a compressed and an uncompressed BA2; play each with no loose file (run 2026-12-09 at a **vanilla** voice path, which a plugin's BA2 never overrode; superseded by FH-8b, results below) | P-09 (voice archive; WP-023 confirms with real lines) |
| FH-8b | (added 2026-12-10, m0 contract rev 5) A throwaway plugin's **own** INFO, voiced from the plugin's own voice folder `sound\voice\<plugin>.esm\<voice type>\` (a byte copy of a vanilla pair of a known, distinct length, renamed to the file name the CK shows for that response): play it (a) loose, (b) from `<plugin> - Main.ba2` with default compression, (c) from a separate `<plugin> - Voices_en.ba2` with compression None, (d) with no file as the baseline; each run with the speaker's face in view (lip movement) and the loopback level meter (audio length) | P-09, P-44 (what the plan ships: own-folder `.wem`/`.ffxanim`, §2.3, `plan/01` F-76); due before WP-007's voice-archive step and WP-023, not before WP-004 |
| FH-9 | Two dependent `cgf` calls in one console visit; a two-line `bat` | TP-17 (`dbg seq`) |
| FH-10 | Quit and relaunch the game and MO2 inside one approved session; a shell screenshot after 100 idle minutes | P-55 (approvals, keep-alive) |
| FH-11 | One dev session, then hash Stephen's real `Saves` folder and INIs | P-55, §1.2 N17 |
| FH-12 | Wait 1 local hour at two places; read game days before and after | P-28 (clocks) |
