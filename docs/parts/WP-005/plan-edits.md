# WP-005 proposed plan edits (for the orchestrator; plan/ is not edited by builders)

Written by leaf-wp-005.1 (cloud, 2026-12-10). Each proposal names the plan text, the finding and the change.

## P5-1 `.gitignore` hides Spriggit record folders and the split dump (orchestrator-owned file)

Finding: the rule `*.esm` also matches folders. Spriggit 0.41 writes records with children as folders named
`<EditorID> - <FormID>_SkipTracer.esm/` (WP-004 handbook note; WP-205 P5 evidence), and the SF1Edit split dump goes to
`plugin/dump/SkipTracer.esm/`. A plain `git add` skips both without a word. `git ls-files plugin/dump` shows only
`plugin/dump/.gitkeep`: WP-004's split dump never reached git, although `tools/build.ps1`'s closure check reads it
(it exists on bor only). Change: add `!*.esm/` right after `*.esm` in `.gitignore` (binaries are files, so they stay
ignored). Until then leaf-wp-005.2 adds those trees with `git add -f` and checks with `check-tracked.mjs` (B26).

## P5-2 `tools/pc/sktr_log.py` reads only the old timestamp form

Finding: retail Starfield writes `[hh:mm:ss] text` (run 141.5, WP-205 P2 logs); `sktr_log.py`'s `TS_RE` matches only
`[MM/DD/YYYY - hh:mm:ssPM]`, so on a real log every line after the first is read as a continuation of it. WP-005's
own checks accept both forms. Change (WP-037/WP-141 owner): accept both forms in `TS_RE`, plus a fixture in the
retail form. Also compare text case-insensitively (the string table folds case).

## P5-3 WP-005 acceptance: scratch start cell and "five reloads"

Finding: the scratch start is written `coc SkTr_TestCell`, but the test cell is WP-006's and does not exist yet;
`QASmoke` refuses saves (WP-002). Retail `Debug.ExecuteConsole` does nothing (P2c), so a reload inside one session
needs window input; every scripted reload is a fresh launch that loads the save. Change: "a `coc` start from the main
menu (SkTr_TestCell once WP-006 has built it; NewAtlantisSpaceport until then) is a scratch start ... five reloads (five
launches that each load the same save)". leaf-wp-005.2 runs it that way.

## P5-4 WP-005 Outputs: repo paths and Runs

Finding: Outputs list `scripts/Source/SkTr/{Core,Log,Settings,...}/` folders, but the section 2.4 path rule (contract
rev 2) puts `SkTr:<Name>` at `scripts/Source/SkTr/<Name>.psc` and only helpers in `SkTr/<System>/`
(`SkTr:Core:ManagerQuest`); the WP-004 dev build on bor compiled exactly that layout (17 .pex). "Runs: PC-CK (records,
compile)" predates records as code: no CK step remains. Change: Outputs "scripts/Source/SkTr/*.psc and
scripts/Source/SkTr/Core/ManagerQuest.psc; plugin/records/core.yaml"; Runs "C (scripts, specs) + PC shell (build,
compile, text-only game runs)".

## P5-5 FormID block sizes (section 1.1 rule 4, PE-1)

Finding: WP-005 holds 28 records in its 512-ID block 000800-0009FF; the planner now enforces blocks per spec file
(`block:` key, config `blocks`, refusal outside). Change: record the convention in section 2.2: one block per
record-adding WP, allocated at dispatch, 0x200 IDs by default (larger for the voice and cast WPs), never moved or reused;
a spec file under `plugin/records/` without a `block:` key is refused. Dev-only plugins (harnesses, throwaway protos)
have their own config and lock and need no block.

## P5-6 Core waits for the home ship; a scratch start may have none (section 2.10)

Finding: Core initialises only after `Game.GetPlayerHomeSpaceShip()` is set (section 2.10, like MQ101's polling). A
`coc` start skips MQ101, so the scratch start may never initialise (untested; the harness logs the home-ship state).
Change, if the run shows it: decide whether scratch starts are made from a save with the Frontier (the `NEW` save of
WP-008) or whether a dev-only path sets a home ship. leaf-wp-005.2 reports the result; the driver already takes
`--fallback-ship <ref>` for a re-run if the orchestrator chooses that.

Result and fix (2026-12-10): the first bor run proved it: scratch and the session loading the coc-made vanilla save
logged `homeship=None` and Core never initialised. Fix (dev-only, nothing shipped): the harness gives every coc
session the vanilla Frontier through `SQ_PlayerShip.ResetHomeShip`, the call MQ101 makes (`GiveShip`, cites in the
harness and in `tests/gates/WP-005/vanilla-homeship-excerpt.md`), before the vanilla session makes the base save; the
`--fallback-ship` option is gone. If the PC shows the call does not take, the base save comes from Stephen's own game
past the Frontier hand-over (`run --base-save`, N25). Core's wait is kept: section 2.10 asks for it, and for a real
player who installs before MQ101 it only defers Skip Tracer (one log line, a 5-second timer, nothing else blocked).
Suggested plan text for section 2.10, unchanged in meaning: "Dev and test starts by `coc` have no home ship; test
harnesses give one through SQ_PlayerShip (dev-only)."

## P5-7 Player-facing system text to confirm

`plugin/records/core.yaml` holds two Message texts written for WP-005 (system text, no story):
`SkTr_MSG_VersionMismatch` ("Skip Tracer has paused itself: its plugin and its scripts come from different versions.
Reinstall the mod so both come from the same download, then load this save again.") and the debug notice. Confirm or
replace them; player-facing text is for the orchestrator or Stephen to approve.

## P5-8 The CK build sheet is superseded

`docs/parts/WP-005/records.md` was the prep's CK build sheet. Records are code now; the sheet carries a superseded
note and stays only because leaf-prep-b1.1 checks it. Plan text that points at a WP-005 CK session can go.

## P5-9 WP-004 gates bound to the live lock and the shared plugin record go stale (orchestrator-owned ledgers)

Finding: leaf-wp-004.1 G21 checks a fixture build log of the empty plugin against the live
`plugin/records/formids.lock.json`; with WP-005's 28 records in the lock it now fails (`E_COUNT: VERIFY OK records=0,
the lock holds 28`). The same holds on bor for leaf-wp-004.2 B4 (build-empty.txt against the live lock), and after
leaf-wp-005.2 A2/A3 for B5 (plugin/SkipTracer.esm.sha256) and B9-B10 (the plugin/SkipTracer export), which then
describe the WP-005 plugin, not the empty one. Change: point those WP-004 checks at frozen copies (an empty-lock fixture
next to build-good.txt; the empty plugin's hash and export kept under tests/gates/WP-004/evidence/), or mark them as
history that later WPs supersede. WP-005 does not edit WP-004's ledgers or fixtures (not its files).
